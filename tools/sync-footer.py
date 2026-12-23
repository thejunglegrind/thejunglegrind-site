#!/usr/bin/env python3
"""Copy tools/footer.html into every page in public/.

The site is plain HTML, so each page carries its own copy of the footer.
Edit tools/footer.html, then run from anywhere:
    python3 tools/sync-footer.py

Pages without a site footer (404, emails) are left alone. Icons the footer
uses are added to a page's icon set if they are missing.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOOTER = (ROOT / "tools/footer.html").read_text().strip()
ICONS = {
    "i-x": '<symbol id="i-x" viewBox="0 0 24 24"><path fill="currentColor" d="M18.2 2.5h3.4l-7.4 8.4L23 21.5h-6.8l-5.3-6.5-6.1 6.5H1.4l7.9-9L1 2.5h7l4.8 5.9 5.4-5.9Zm-1.2 17h1.9L7.1 4.4h-2L17 19.5Z"/></symbol>',
}
FOOTER_RE = re.compile(r'<footer class="site">.*?</footer>', re.S)

for page in sorted((ROOT / "public").rglob("*.html")):
    old = page.read_text()
    new, count = FOOTER_RE.subn(lambda _: FOOTER, old)
    if not count:
        continue
    for icon, symbol in ICONS.items():
        if f'id="{icon}"' not in new:
            new = new.replace('<symbol id="i-li"', f'{symbol}\n    <symbol id="i-li"', 1)
    missing = [i for i in set(re.findall(r'href="#(i-\w+)"', FOOTER)) if f'id="{i}"' not in new]
    if missing:
        raise SystemExit(f"{page}: missing icons {missing}")
    if new != old:
        page.write_text(new)
        print("updated", page.relative_to(ROOT))
