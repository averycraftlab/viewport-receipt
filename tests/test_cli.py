import hashlib,json, subprocess,sys,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
B=ROOT/"examples/baseline.mkv";P=ROOT/"examples/positive.mkv";N=ROOT/"examples/negative.mkv"
class TestCLI(unittest.TestCase):
    def setUp(self): self.temp=tempfile.TemporaryDirectory();self.dir=Path(self.temp.name)
    def tearDown(self): self.temp.cleanup()
    def check_case(self,revision,expected,*opts,baseline=B):
        out=self.dir/"report"
        cmd=[sys.executable,str(ROOT/"cutrange.py"),str(baseline),str(revision),"--out",str(out),*opts]
        result=subprocess.run(cmd,capture_output=True,text=True)
        self.assertEqual(result.returncode,expected,result.stderr)
        if (out/"report.json").exists():
            obj=json.loads((out/"report.json").read_text());self.assertIn(obj["status"],["PASS","FAIL","INCOMPATIBLE"])
            self.assertIn("CutRange Proof",(out/"report.html").read_text())
            return obj
    def test_pass(self):
        r=self.check_case(P,0,"--lock","0:24","--allow","24:48","--lock","48:72")
        self.assertEqual(r["changed_allowed"],[[24,48]]);self.assertEqual(r["unauthorized"],[])
    def test_fail(self):
        r=self.check_case(N,1,"--lock","0:24","--allow","24:48","--lock","48:72")
        self.assertEqual(r["unauthorized"],[[60,65]])
    def test_seconds(self):
        r=self.check_case(P,0,"--units","seconds","--lock","0:1","--allow","1:2","--lock","2:2999/1000")
        self.assertEqual(r["changed_allowed"],[[24,48]])
    def test_no_lock(self):
        self.assertIsNone(self.check_case(P,2,"--allow","0:72"))
    def test_gap(self):
        self.assertIsNone(self.check_case(P,2,"--lock","0:23","--allow","24:72"))
    def test_overlap(self):
        self.assertIsNone(self.check_case(P,2,"--lock","0:25","--allow","24:72"))
    def test_length_mismatch(self):
        x=self.dir/"short.mkv";subprocess.run(["ffmpeg","-v","error","-i",str(P),"-c","copy","-frames:v","60",str(x)],check=True)
        r=self.check_case(x,2,"--lock","0:72")
        self.assertIn("frame count differs",r["issues"]);self.assertIsNone(r["unauthorized_count"])
    def test_fps_mismatch(self):
        x=self.dir/"fps.mkv";subprocess.run(["ffmpeg","-v","error","-i",str(P),"-r","30","-c:v","ffv1",str(x)],check=True)
        r=self.check_case(x,2,"--lock","0:72")
        self.assertIn("average frame rate differs",r["issues"])
    def test_dimensions_mismatch(self):
        x=self.dir/"small.mkv";subprocess.run(["ffmpeg","-v","error","-i",str(P),"-vf","scale=360:204","-c:v","ffv1",str(x)],check=True)
        r=self.check_case(x,2,"--lock","0:72")
        self.assertIn("width differs",r["issues"])
    def test_sound_only_edit_preserves_picture(self):
        # Mux the exact same synthetic video stream with two distinct 3-second
        # generated tones. No external fixtures or recordings are required.
        files=[]
        for frequency in (440,880):
            x=self.dir/f"tone-{frequency}.mkv"
            subprocess.run(["ffmpeg","-v","error","-i",str(B),"-f","lavfi","-i",
                            f"sine=frequency={frequency}:sample_rate=48000:duration=3",
                            "-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","pcm_s16le",
                            str(x)],check=True)
            files.append(x)
        # Independently decode audio: verify both tracks have equal nonempty
        # PCM duration but different SHA-256 samples. This is NOT a CutRange
        # audio verdict. The project only verifies picture.
        def audio_pcm(path):
            return subprocess.check_output(["ffmpeg","-v","error","-i",str(path),
                                            "-map","0:a:0","-vn","-ac","1","-ar","48000",
                                            "-c:a","pcm_s16le","-f","s16le","-"])
        a,b=map(audio_pcm,files)
        self.assertEqual(len(a),3*48000*2)
        self.assertEqual(len(b),len(a))
        self.assertNotEqual(hashlib.sha256(a).hexdigest(),hashlib.sha256(b).hexdigest())
        # Independent picture decode comparison in addition to the CLI verdict.
        def picture_hash(path):
            return subprocess.check_output(["ffmpeg","-v","error","-noautorotate","-i",str(path),
                                            "-map","0:v:0","-an","-pix_fmt","rgba","-c:v","rawvideo",
                                            "-threads","1","-fps_mode","passthrough","-f","hash","-hash","sha256","-"])
        self.assertEqual(picture_hash(files[0]),picture_hash(files[1]))
        r=self.check_case(files[1],0,"--lock","0:72",baseline=files[0])
        self.assertEqual(r["status"],"PASS")
        self.assertEqual(r["frame_count"],72)
        self.assertEqual(r["revised_frame_count"],72)
        self.assertEqual(r["unauthorized_count"],0)
        self.assertEqual(r["allowed_changed_count"],0)
        self.assertEqual(r["issues"],[])
    def test_shifted_pts_same_frame_count(self):
        x=self.dir/"shifted.mkv"
        subprocess.run(["ffmpeg","-v","error","-itsoffset","1","-i",str(B),
                        "-map","0:v:0","-c:v","copy","-copyts",
                        "-avoid_negative_ts","disabled",str(x)],check=True)
        r=self.check_case(x,2,"--lock","0:72")
        self.assertEqual(r["status"],"INCOMPATIBLE")
        self.assertEqual(r["frame_count"],r["revised_frame_count"])
        self.assertIn("presentation timestamps differs",r["issues"])
        self.assertNotEqual(r["baseline_start"],r["revised_start"])
        self.assertIsNone(r["unauthorized_count"])
if __name__=="__main__":unittest.main()
