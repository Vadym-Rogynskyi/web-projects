"""Generate one folder per site from catalog.js: axis/<id>/index.html.
Run from the axis folder: python3 tools/build.py"""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://vadym-rogynskyi.github.io/web-projects/axis/"
src = open(os.path.join(ROOT, "catalog.js"), encoding="utf-8").read()
sites = re.findall(r"\{ id: '([^']+)', cat: '([^']+)', title: '([^']+)', blurb: '((?:[^'\\]|\\.)*)' \}", src)
if os.environ.get('PARTIAL'): sites = [x for x in sites if os.path.exists(os.path.join(ROOT, 'sites', x[0] + '.js'))]
else:
    assert len(sites) == 100, len(sites)
    for sid, *_ in sites: assert os.path.exists(os.path.join(ROOT, 'sites', sid + '.js')), sid

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Axis · 3D by Vadym Rogynskyi</title>
<meta name="description" content="{blurb}">
<meta property="og:title" content="{title} — Axis">
<meta property="og:description" content="{blurb}">
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}shots/{id}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{BASE}shots/{id}.jpg">
<meta name="author" content="Vadym Rogynskyi"><meta name="theme-color" content="#0b0e14">
<link rel="icon" href="../mark.svg"><link rel="stylesheet" href="../axis.css">
</head><body>
<div id="app"><noscript>This interactive 3D model needs JavaScript.</noscript></div>
<script type="module">
import site from '../sites/{id}.js';
import {{ run }} from '../engine.js';
run(site);
</script>
</body></html>
"""
for sid, cat, title, blurb in sites:
    blurb = blurb.replace("\\'", "'")
    d = os.path.join(ROOT, sid)
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
        f.write(PAGE.format(title=html.escape(title), blurb=html.escape(blurb), id=sid, url=BASE + sid + "/", BASE=BASE))
print("built", len(sites), "pages")
