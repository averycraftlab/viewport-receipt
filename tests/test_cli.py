import json, subprocess,sys,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
B=ROOT/"examples/baseline.mkv";P=ROOT/"examples/positive.mkv";N=ROOT/"examples/negative.mkv"
class TestCLI(unittest.TestCase):
    def setUp(self): self.temp=tempfile.TemporaryDirectory();self.dir=Path(self.temp.name)
    def tearDown(self): self.temp.cleanup()
    def check_case(self,revision,expected,*opts):
        out=self.dir/"report"
        cmd=[sys.executable,str(ROOT/"cutrange.py"),str(B),str(revision),"--out",str(out),*opts]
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
if __name__=="__main__":unittest.main()
