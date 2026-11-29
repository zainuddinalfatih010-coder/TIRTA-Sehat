"""Remove CSS selectors that can never match: they use a class name that appears nowhere in the app source.

Conservative by design:
- a class counts as used if its text appears anywhere in src/**/*.ts(x), *.html or public/*.js;
- classes built with template literals are covered by their literal prefixes/suffixes (`view-${route}`);
- library classes (lucide icons) are kept;
- only whole selectors are removed from a selector list; a rule disappears only when none remain.
Usage: python scripts/prune-dead-css.py [--apply] files...
"""
import re, sys, glob, pathlib

src = ""
for pattern in ["src/**/*.ts", "src/**/*.tsx", "*.html", "public/*.js"]:
    for f in glob.glob(pattern, recursive=True):
        src += pathlib.Path(f).read_text(encoding="utf8") + "\n"
tokens = set(re.findall(r"[A-Za-z][\w-]*", src))
prefixes = set(re.findall(r"([A-Za-z][\w-]*-)\$\{", src))
suffixes = set(re.findall(r"\}(-[A-Za-z][\w-]*)", src))
KEEP = ("lucide",)

def used(cls):
    return cls in tokens or cls.startswith(KEEP) or any(cls.startswith(p) for p in prefixes) or any(cls.endswith(s) for s in suffixes)

def dead(selector):
    # Strip attribute values and strings before reading classes; :not(.x) cannot make a selector dead.
    s = re.sub(r"\[[^\]]*\]", "", selector)
    # Functional pseudo-classes hold alternatives (:is/:where) or conditions (:has/:not); a class inside
    # them never makes the whole selector dead, so drop their contents before checking.
    s = re.sub(r":(?:not|is|where|has|matches|-webkit-any)\((?:[^()]|\([^()]*\))*\)", "", s)
    return any(not used(c) for c in re.findall(r"\.(-?[_a-zA-Z][\w-]*)", s))

def split_selectors(text):
    parts, depth, cur = [], 0, ""
    for ch in text:
        if ch in "([": depth += 1
        if ch in ")]": depth -= 1
        if ch == "," and depth == 0: parts.append(cur); cur = ""
        else: cur += ch
    parts.append(cur)
    return parts

def process(css, stats):
    out, i, n = [], 0, len(css)
    while i < n:
        if css.startswith("/*", i):
            j = css.find("*/", i + 2); j = n if j < 0 else j + 2
            out.append(css[i:j]); i = j; continue
        brace = css.find("{", i); close = css.find("}", i)
        if brace < 0 or (0 <= close < brace):
            end = n if close < 0 else close + 1
            out.append(css[i:end]); i = end; continue
        prelude = css[i:brace]
        # Comments and whitespace before a rule belong to the file, not to the selector: emit them as-is,
        # otherwise trimming a selector list could cut a comment's closing "*/" and swallow later rules.
        lead = re.match(r"(?:\s|/\*.*?\*/)*", prelude, re.S).group(0)
        out.append(lead)
        prelude = prelude[len(lead):]
        # find matching close for this block
        depth, j = 0, brace
        while j < n:
            if css.startswith("/*", j):
                k = css.find("*/", j + 2); j = n if k < 0 else k + 2; continue
            if css[j] in "\"'":
                q = css[j]; j += 1
                while j < n and css[j] != q: j += 2 if css[j] == "\\" else 1
            elif css[j] == "{": depth += 1
            elif css[j] == "}":
                depth -= 1
                if depth == 0: break
            j += 1
        body = css[brace + 1:j]
        head = prelude.strip()
        if head.startswith("@"):
            if re.match(r"@(media|supports|layer|container)\b", head):
                inner = process(body, stats)
                if inner.strip(): out.append(prelude + "{" + inner + "}")
                else: stats["blocks"] += 1
            else:
                out.append(css[i:j + 1])
        else:
            leading = prelude[: len(prelude) - len(prelude.lstrip())]
            sels = split_selectors(prelude.strip())
            keep = [s for s in sels if not dead(s)]
            stats["selectors"] += len(sels) - len(keep)
            if keep:
                if len(keep) != len(sels): stats["edited"] += 1
                out.append(leading + ",".join(keep).strip() + (" " if prelude.rstrip() != prelude else "") + "{" + body + "}")
            else:
                stats["rules"] += 1
        i = j + 1
    return "".join(out)

apply = "--apply" in sys.argv
total = {"selectors": 0, "rules": 0, "edited": 0, "blocks": 0}
for f in [a for a in sys.argv[1:] if not a.startswith("--")]:
    p = pathlib.Path(f); raw = p.read_text(encoding="utf8")
    stats = {"selectors": 0, "rules": 0, "edited": 0, "blocks": 0}
    new = process(raw, stats)
    for k in total: total[k] += stats[k]
    if stats["selectors"]:
        print(f"{p.name:34s} dead selectors {stats['selectors']:4d}  rules removed {stats['rules']:4d}  lines {raw.count(chr(10))} -> {new.count(chr(10))}")
        if apply: p.write_text(new, encoding="utf8", newline="")
print("TOTAL", total, "(applied)" if apply else "(dry run)")
