#!/usr/bin/env python3
"""Rebuild prev/ (Settings › Diagnostics › "Go back to the previous version") from a release.

Usage: python3 tools/build-prev.py [commit]      (default: origin/main, i.e. the release now live)
Run it just before merging an update, so "go back" returns to the release the iPad had before that update.

prev/ is the release's index.html, css/ and js/ with:
  - <base href="../"> so icons, fonts, brand files, glanceos.json and the data branch resolve as on the live page
  - its own copies of css/ and js/ under prev/ (font urls one level deeper)
  - prev/js/prevbar.js (the "use the newest" pill), which lives only in prev/ and is kept as it is
The first line of js/core.js sends the root page to prev/ while LS glVer=prev; it skips paths inside /prev/, so the copy never loops.
"""
import os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
REF = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
show = lambda p: subprocess.run(['git', 'show', f'{REF}:{p}'], cwd=ROOT, capture_output=True, check=True).stdout
ls = lambda d: subprocess.run(['git', 'ls-tree', '--name-only', f'{REF}:{d}'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
sha = subprocess.run(['git', 'rev-parse', '--short=8', REF], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()

prev = os.path.join(ROOT, 'prev')
for d in ('css', 'js'):
    os.makedirs(os.path.join(prev, d), exist_ok=True)
    for f in os.listdir(os.path.join(prev, d)):
        if f != 'prevbar.js': os.remove(os.path.join(prev, d, f))

for f in ls('css'):
    b = show('css/' + f).decode()
    b = b.replace('url(../fonts/', 'url(../../fonts/')
    open(os.path.join(prev, 'css', f), 'w').write(b)
for f in ls('js'):
    open(os.path.join(prev, 'js', f), 'wb').write(show('js/' + f))

h = show('index.html').decode()
if '<base href' not in h:
    h = re.sub(r'(<head[^>]*>)', r'\1\n<base href="../">', h, count=1)
h = re.sub(r'href="css/', 'href="prev/css/', h)
h = re.sub(r'src="js/', 'src="prev/js/', h)
if 'prev/js/prevbar.js' not in h:
    h = h.replace('</body>', '<script src="prev/js/prevbar.js"></script>\n</body>', 1)
open(os.path.join(prev, 'index.html'), 'w').write(h)
open(os.path.join(prev, 'RELEASE'), 'w').write(sha + '\n')
print('prev/ rebuilt from', REF, sha)
