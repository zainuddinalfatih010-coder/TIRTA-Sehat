from pathlib import Path
import json, re, shutil

root = Path("dist")
base = "/TIRTA/"
for route in ("production", "tirta"):
    route_dir = root / route
    route_dir.mkdir(exist_ok=True)
    shutil.copy2(root / "production.html", route_dir / "index.html")

sw = root / "tirta-sw.js"
if sw.exists():
    sw_text = sw.read_text(encoding="utf-8")
    paths = [base] + sorted(base + p.relative_to(root).as_posix()
      for p in root.rglob("*")
      if p.is_file() and p != sw
      and p.suffix.lower() in (".html", ".js", ".css", ".png", ".webp", ".jpg", ".jpeg", ".svg", ".woff", ".woff2", ".ttf", ".ico", ".wasm", ".json"))
    sw_text, replacements = re.subn(r"const FILES = \[[^;]*\];", "const FILES = " + json.dumps(paths) + ";", sw_text, count=1)
    assert replacements == 1, "Service worker FILES list not found"
    sw_text = sw_text.replace('new URL("/", self.location.origin)', 'new URL("/TIRTA/", self.location.origin)')
    sw.write_text(sw_text, encoding="utf-8")

prefix = re.compile(r'(?<![A-Za-z0-9_/-])/(?=(?:assets/|reference-art/|atmosphere/|fonts/|materials/|tirta-logo\.png|tirta-sw\.js|production(?:\.html)?(?:["\x27/?]|$)|tirta(?:\.html)?(?:["\x27/?]|$)|concepts\.html))')
for path in root.rglob("*"):
    if path.is_file() and path.suffix.lower() in (".html",".js",".css",".json",".svg",".webmanifest"):
        body=path.read_text(encoding="utf-8")
        updated=prefix.sub(base,body)
        if body != updated:path.write_text(updated,encoding="utf-8")

# Guard: every public/ folder or file is served under /TIRTA/ on Pages. Any root-relative
# reference left over (e.g. /materials/roof.webp) 404s on github.io and renders as a broken image.
public_dirs = sorted(p.name for p in Path("public").iterdir() if not p.name.startswith("_"))
leftover = re.compile(r'(?<![A-Za-z0-9_/.-])/(' + "|".join(re.escape(n) for n in public_dirs) + r')(?=[/"\x27`)?]|$)')
misses = sorted({f"{p.relative_to(root).as_posix()}: /{m.group(1)}" for p in root.rglob("*")
    if p.is_file() and p.suffix.lower() in (".html",".js",".css") for m in leftover.finditer(p.read_text(encoding="utf-8"))})
assert not misses, "Unprefixed public paths remain after Pages rewrite:\n" + "\n".join(misses)
(root / ".nojekyll").write_text("",encoding="utf-8")
print("Pages rewrite complete, source untouched",len(list(root.rglob("*"))),"entries")
