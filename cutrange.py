#!/usr/bin/env python3
"""Local, deterministic frame-range comparison; not an aesthetic quality score."""
import argparse,base64,hashlib,html,json,subprocess,sys
from fractions import Fraction
from pathlib import Path

def run(*args):
    return subprocess.check_output(args,stderr=subprocess.PIPE)
def probe(path):
    result=json.loads(run("ffprobe","-v","error","-select_streams","v:0","-show_streams","-show_frames","-of","json",str(path)))
    stream=result["streams"][0]; frames=result["frames"]
    if any(f.get("width")!=stream["width"] or f.get("height")!=stream["height"] or f.get("pix_fmt")!=stream["pix_fmt"] for f in frames): raise ValueError("Variable frame dimensions or pixel format are unsupported")
    if not frames: raise ValueError("No decoded video frames")
    tb=Fraction(stream["time_base"])
    pts=[int(f["best_effort_timestamp"])*tb for f in frames]
    if any(b<=a for a,b in zip(pts,pts[1:])): raise ValueError("Non-increasing frame timestamps")
    duration=frames[-1].get("duration",frames[-1].get("pkt_duration"))
    end=pts[-1]+int(duration)*tb if duration not in (None,"N/A") else None
    return stream,pts,end

def hashes(path):
    # passthrough avoids frame insertion/dropping; RGBA preserves alpha in comparison.
    result=run("ffmpeg","-v","error","-xerror","-noautorotate","-i",str(path),"-map","0:v:0","-an","-sn","-dn","-pix_fmt","rgba","-c:v","rawvideo","-threads","1","-fps_mode","passthrough","-f","framehash","-hash","sha256","-").decode()
    return [line.split(",")[-1].strip() for line in result.splitlines() if line and not line.startswith("#")]

def intervals(indices):
    out=[]
    for i in indices:
        if out and out[-1][1]==i: out[-1][1]=i+1
        else: out.append([i,i+1])
    return out

def parse_ranges(values,units,pts,end):
    n=len(pts); result=set()
    for value in values:
        try:
            a,b=value.split(":")
            if units=="frames":
                x,y=int(a),int(b)
                if not 0<=x<y<=n: raise ValueError()
                selected=set(range(x,y))
            else:
                x,y=Fraction(a),Fraction(b)
                if end is None or not 0<=x<y<=end-pts[0]: raise ValueError()
                selected={i for i,p in enumerate(pts) if x<=p-pts[0]<y}
            if not selected or result&selected: raise ValueError()
            result|=selected
        except (ValueError,ZeroDivisionError):
            raise ValueError("Invalid, empty, overlapping or out-of-bounds range: "+value)
    return result

def still(path,i):
    raw=run("ffmpeg","-v","error","-noautorotate","-i",str(path),"-map","0:v:0","-vf",f"select=eq(n\\,{i}),scale=520:-2","-frames:v","1","-c:v","png","-threads","1","-f","image2pipe","-")
    if not raw.startswith(b"\x89PNG"): raise ValueError("Could not extract sample frame")
    return "data:image/png;base64,"+base64.b64encode(raw).decode()

def metadata(s):
    return {k:s.get(k,"unknown") for k in ("width","height","pix_fmt","avg_frame_rate","sample_aspect_ratio","color_space","color_transfer","color_primaries","color_range","field_order")}
def orientation(s):
    return [x for x in s.get("side_data_list",[]) if "rotation" in x or "displaymatrix" in x],s.get("tags",{}).get("rotate")

def required_results(windows,changed,checked):
    changed=set(changed)
    return [dict(requested=value,frames=intervals(sorted(ix)),
                 changed_count=len(ix&changed) if checked else None,
                 changed_frames=intervals(sorted(ix&changed)) if checked else None,
                 status=("CHANGED" if ix&changed else "UNTOUCHED") if checked else "NOT CHECKED")
            for value,ix in windows]

def report_html(r,samples,path):
    esc=lambda x:html.escape(str(x))
    status=r['status']; checked=status!='INCOMPATIBLE'; allowed_count=r['allowed_changed_count'] if checked else '—'; unauthorized_count=r['unauthorized_count'] if checked else '—'; ok=status=="PASS"; color="#60d6ad" if ok else "#ff958c"
    required=r["required_windows"]
    missing=r["untouched_required_count"]
    required_rows="".join(
        f'<tr><th>{esc(w["requested"])} · {esc(r["range_units"])}</th>'
        f'<td>{esc(", ".join(f"[{a}, {b})" for a,b in w["frames"]))}</td>'
        f'<td>{esc(w["changed_count"]) if w["changed_count"] is not None else "—"}</td>'
        f'<td><strong class="gate {w["status"].lower().replace(" ","-")}">{esc(w["status"])}</strong></td></tr>'
        for w in required)
    required_summary=("Not requested" if not required else
                      "Not checked" if not checked else
                      f"{len(required)-missing} of {len(required)} changed")
    required_spans="".join(f'<i class="{w["status"].lower().replace(" ","-")}" style="left:{a/r["frame_count"]*100:.5f}%;width:{(b-a)/r["frame_count"]*100:.5f}%"></i>' for w in required for a,b in w["frames"])
    required_section=(f'<section><h2>Requested picture changes</h2>' 
                      f'<div class="required-track" role="img" aria-label="Required picture windows; details in the table below">{required_spans}</div><p>{esc(required_summary)}. At least one canonical decoded picture change is required in each specified window. This does not establish the intended edit or its quality.</p>'
                      '<table><thead><tr><th>Requested range</th><th>Frames</th><th>Changed frames</th><th>Result</th></tr></thead><tbody>'
                      f'{required_rows}</tbody></table></section>' if required else '')
    spans=[]
    for k in ("locked","allowed","unauthorized","changed_allowed"):
        for a,b in r[k]:
            spans.append(f'<i class="{k}" style="left:{a/r["frame_count"]*100:.5f}%;width:{(b-a)/r["frame_count"]*100:.5f}%"></i>')
    pairs="".join(f'<article><div class="frame-label">FRAME {i:03d} <span>{esc(kind)}</span></div><div class="pair"><figure><img alt="Baseline frame {i}" src="{a}"><figcaption>BASELINE</figcaption></figure><figure><img alt="Revision frame {i}" src="{b}"><figcaption>REVISION</figcaption></figure></div></article>' for i,kind,a,b in samples)
    rows="".join(f'<tr><th>{esc(k.replace("_"," "))}</th><td>{esc(v)}</td><td>{esc(r["revised_metadata"][k])}</td></tr>' for k,v in r["baseline_metadata"].items())
    warnings="".join(f'<li>{esc(x)}</li>' for x in r["issues"]) or '<li>No alignment or compared-metadata discrepancies detected.</li>'
    interval_text=lambda v:", ".join(f"[{a}, {b})" for a,b in v) or "None"
    path.write_text(f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CutRange Proof · Revision report</title><style>
*{{box-sizing:border-box}}:root{{font-family:ui-sans-serif,system-ui;color:#dfe8e7;background:#101817}}body{{margin:0}}main{{max-width:1200px;margin:auto;padding:40px 28px}}header{{display:flex;justify-content:space-between;border-bottom:1px solid #354442;padding:0 0 24px;align-items:center}}.brand{{letter-spacing:-1px;font-size:23px;font-weight:700}}.sub{{font:12px monospace;letter-spacing:1.5px;color:#9aada8}}.hero{{display:grid;grid-template-columns:2fr 1fr;gap:20px;padding:30px 0}}h1{{font-size:clamp(32px,5vw,59px);line-height:1;letter-spacing:-2px;margin:8px 0 15px}}p{{color:#a9bcb5;line-height:1.6}}.status{{border:1px solid #354442;background:#172321;border-radius:14px;padding:24px;display:flex;flex-direction:column;justify-content:center;color:{color}}}.status strong{{font-size:42px;line-height:1.2}}.metrics{{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:12px 0 24px}}.tile,section,article{{border:1px solid #354442;background:#172321;border-radius:12px;padding:20px}}.tile b{{font-size:32px;display:block;color:#e7f3ee}}h2{{font-size:20px;margin:0 0 15px}}section{{margin:14px 0}}.timeline{{height:42px;position:relative;background:#293733;border-radius:6px;overflow:hidden}}.timeline i{{position:absolute;height:100%;top:0;bottom:0}}.locked{{background:#315e51}}.allowed{{background:#4c6271}}.unauthorized{{background:#ec766d}}.changed_allowed{{background:#a7ccd7}}.timeline i.unauthorized,.timeline i.changed_allowed{{top:50%;height:50%}}.legend{{display:flex;flex-wrap:wrap;gap:16px;font-size:12px;margin:14px 0;color:#b6c6c1}}.legend b{{display:inline-block;width:9px;height:9px;margin-right:6px}}.pair{{display:grid;grid-template-columns:1fr 1fr;gap:12px}}figure{{margin:0}}img{{display:block;width:100%;border-radius:5px}}figcaption,.frame-label{{font:11px monospace;letter-spacing:1px;padding:8px 0;color:#adbbb5}}.frame-label span{{float:right;color:{color}}}article{{margin:10px 0;padding:12px}}table{{width:100%;border-collapse:collapse;font-size:13px}}th,td{{padding:8px;border-bottom:1px solid #354442;text-align:left;overflow-wrap:anywhere}}th{{color:#9fafa9;font-weight:400}}.required-track{{height:12px;position:relative;background:#293733;border-radius:4px;margin:12px 0 16px}}.required-track i{{position:absolute;height:100%;border:1px solid #172321;border-radius:2px}}.required-track .changed{{background:#60d6ad}}.required-track .untouched{{background:#ff958c}}.required-track .not-checked{{background:#9aada8}}.gate.changed{{color:#60d6ad}}.gate.untouched{{color:#ff958c}}.gate.not-checked{{color:#a9bcb5}}code{{color:#c3d9d0;overflow-wrap:anywhere}}li{{margin:10px 0;color:#bdd0c7}}footer{{margin:30px 0;color:#8da29a;font:12px monospace}}@media(max-width:650px){{main{{padding:20px 14px}}.hero{{grid-template-columns:1fr}}.metrics{{grid-template-columns:repeat(2,1fr);gap:6px}}.tile{{padding:10px}}.tile b{{font-size:25px}}.sub{{font-size:10px}}}}
</style><main><header><div class="brand">CutRange Proof<span style="color:#60d6ad">.</span></div><span class="sub">REVISION / FRAME VERIFICATION</span></header><div class="hero"><div><div class="sub">EDIT CONTRACT · PICTURE ONLY</div><h1>Control the change.<br>Prove what stayed.</h1><p>{esc(r['baseline'])} → {esc(r['revised'])}</p></div><div class="status"><span class="sub">COMPARISON RESULT</span><strong>{esc(status)}</strong><span>{len(r['issues'])} alignment / metadata flags</span><span>Requested changes: {esc(required_summary)}</span></div></div><div class="metrics"><div class="tile"><span class="sub">FRAME COUNT</span><b>{r['frame_count']}</b></div><div class="tile"><span class="sub">ALLOWED CHANGES</span><b>{allowed_count}</b></div><div class="tile"><span class="sub">LOCK VIOLATIONS</span><b>{unauthorized_count}</b></div><div class="tile"><span class="sub">UNTOUCHED REQUESTS</span><b>{missing if checked and required else '—'}</b></div></div>{required_section}<section><h2>Revision timeline</h2><p>Half-open, zero-indexed frame intervals. Lower stripe shows observed changes only when alignment is verified.</p><div class="timeline" role="img" aria-label="Timeline of locked and allowed frames and observed changes">{''.join(spans)}</div><div class="legend"><span><b class="locked"></b>Locked</span><span><b class="allowed"></b>Allowed</span><span><b class="changed_allowed"></b>Allowed change</span><span><b class="unauthorized"></b>Lock violation</span></div><p>Locked: <code>{interval_text(r['locked'])}</code><br>Allowed: <code>{interval_text(r['allowed'])}</code><br>Changed allowed: <code>{interval_text(r['changed_allowed'])}</code><br>Unauthorized: <code>{interval_text(r['unauthorized'])}</code></p></section><section><h2>Alignment & stream metadata</h2><ul>{warnings}</ul><table><thead><tr><th>Property</th><th>Baseline</th><th>Revision</th></tr></thead>{rows}</table><p>Presentation time (seconds): baseline {esc(r["baseline_start"])} → {esc(r["baseline_end"])}; revision {esc(r["revised_start"])} → {esc(r["revised_end"])}.</p><p>Baseline SHA-256: <code>{r['baseline_sha256']}</code><br>Revision SHA-256: <code>{r['revised_sha256']}</code></p></section><section><h2>Matched frame evidence</h2><p>Representative samples, not exhaustive imagery. Frame comparison uses full-resolution decoded RGBA hashes. No aesthetic, audio, motion-quality, semantic identity or rights assessment.</p>{pairs or '<p>No paired samples: alignment or contract could not be verified.</p>'}</section><footer>CutRange Proof · local offline report · exact decoded picture comparison, not a certification.</footer></main></html>''',encoding="utf8")

def compare(args):
    bp,rp=Path(args.baseline),Path(args.revised)
    if not bp.is_file() or not rp.is_file(): raise ValueError("Local files required")
    bs,bp_pts,bend=probe(bp);rs,rp_pts,rend=probe(rp)
    n=len(bp_pts);issues=[]
    for name,b,r in (("frame count",n,len(rp_pts)),("average frame rate",Fraction(bs["avg_frame_rate"]),Fraction(rs["avg_frame_rate"])),("presentation timestamps",bp_pts,rp_pts),("end timestamp",bend,rend),("orientation",orientation(bs),orientation(rs))):
        if b!=r: issues.append(name+" differs")
    if bend is None or rend is None: issues.append("Final frame duration unknown")
    bm,rm=metadata(bs),metadata(rs)
    for key in bm:
        if bm[key]!=rm[key]: issues.append(key+" differs")
    locked=parse_ranges(args.lock,args.units,bp_pts,bend);allowed=parse_ranges(args.allow,args.units,bp_pts,bend)
    if not locked: raise ValueError("At least one locked frame is required")
    if locked&allowed or (locked|allowed)!=set(range(n)): raise ValueError("Lock and allow must cover every baseline frame exactly once")
    windows=[(value,parse_ranges([value],args.units,bp_pts,bend)) for value in args.require_change]
    if any(not ix<=allowed for _,ix in windows):
        raise ValueError("Every required-change window must be wholly inside allowed frames")
    # Prevent overlapping required windows from counting a single changed frame
    # as evidence for separate requested shots.
    parse_ranges(args.require_change,args.units,bp_pts,bend)
    unauthorized=[];changed_allowed=[];samples=[]
    if not issues:
        bh,rh=hashes(bp),hashes(rp)
        if len(bh)!=n or len(rh)!=n: issues.append("Decoded hash count does not match probed frames")
        else:
            unauthorized=[i for i in sorted(locked) if bh[i]!=rh[i]]
            changed_allowed=[i for i in sorted(allowed) if bh[i]!=rh[i]]
            unchanged=sorted(locked-set(unauthorized))
            sample_groups=[("LOCK VIOLATION",unauthorized)]
            for value,ix in windows:
                hit=sorted(ix&set(changed_allowed))
                sample_groups.append((f"REQUIRED {value} / {'CHANGED' if hit else 'UNTOUCHED'}",hit or sorted(ix)))
            if changed_allowed and not windows:
                sample_groups.append(("ALLOWED CHANGE",changed_allowed))
            sample_groups.append(("LOCKED / EXACT",unchanged))
            for label,ix in sample_groups:
                if ix:
                    i=ix[0];samples.append((i,label,still(bp,i),still(rp,i)))
    required=required_results(windows,changed_allowed,not issues)
    missing=None if issues else sum(w["status"]=="UNTOUCHED" for w in required)
    status="INCOMPATIBLE" if issues else ("FAIL" if unauthorized or missing else "PASS")
    def digest(p):
        h=hashlib.sha256()
        with p.open("rb") as f:
            while chunk:=f.read(1048576):h.update(chunk)
        return h.hexdigest()
    r=dict(status=status,range_units=args.units,required_windows=required,untouched_required_count=missing,baseline=bp.name,revised=rp.name,baseline_sha256=digest(bp),revised_sha256=digest(rp),frame_count=n,revised_frame_count=len(rp_pts),baseline_metadata=bm,revised_metadata=rm,issues=issues,locked=intervals(sorted(locked)),allowed=intervals(sorted(allowed)),unauthorized=intervals(unauthorized),changed_allowed=intervals(changed_allowed),allowed_changed_count=None if issues else len(changed_allowed),unauthorized_count=None if issues else len(unauthorized),baseline_start=str(bp_pts[0]),revised_start=str(rp_pts[0]),baseline_end=str(bend),revised_end=str(rend))
    out=Path(args.out)
    if not out.is_dir(): out.mkdir(parents=True)
    (out/"report.json").write_text(json.dumps(r,indent=2)+"\n")
    report_html(r,samples,out/"report.html")
    print(f"{status}: {len(unauthorized)} unauthorized, {len(changed_allowed)} allowed changed frames, {missing} untouched required windows. Report: {out / 'report.html'}" if not issues else f"{status}: comparison not performed. Report: {out / 'report.html'}")
    return {"PASS":0,"FAIL":1,"INCOMPATIBLE":2}[status]
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("baseline");p.add_argument("revised");p.add_argument("--units",choices=["frames","seconds"],default="frames");p.add_argument("--lock",action="append",required=True,metavar="START:END");p.add_argument("--allow",action="append",default=[],metavar="START:END");p.add_argument("--require-change",action="append",default=[],metavar="START:END",help="Require at least one changed picture frame per non-overlapping window within allowed frames");p.add_argument("--out",default="revision-report")
    args=p.parse_args()
    try:return compare(args)
    except (ValueError,KeyError,IndexError,OSError,subprocess.CalledProcessError) as e:
        print("Cannot verify: "+str(e),file=sys.stderr);return 2
if __name__=="__main__":sys.exit(main())
