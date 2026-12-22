"""Build a single-file, offline Art Direction Trials demo from the original sources."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
license_text = (root / "LICENSE").read_text(encoding="utf-8")
def replace_once(old, new):
    global html
    assert html.count(old) == 1, old
    html = html.replace(old, new, 1)

css = (root / "studio.css").read_text(encoding="utf-8")
assert "</style" not in css.lower()
replace_once('<link rel="stylesheet" href="studio.css">', "<style>\n" + css + "\n</style>")
for name in ("directions.js", "fixture-style.js", "studio.js"):
    script = (root / name).read_text(encoding="utf-8")
    assert "</script" not in script.lower()
    replace_once(f'<script src="{name}"></script>', "<script>\n" + script + "\n</script>")
replace_once('href="./" class="wordmark"', 'href="#" class="wordmark"')
assert "-->" not in license_text
html = "<!--\n" + license_text + "\nGenerated from original Art Direction Trials sources.\n-->\n" + html
out = root / "art-direction-trials.html"
out.write_text(html, encoding="utf-8")
print(out)
