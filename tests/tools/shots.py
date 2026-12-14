# Screenshot tests (Cycle 6): renders the key screens and compares them with the approved images in tests/shots/.
#   python3 shots.py                 iPad (15 screens) + Pocket; prints "N changed" (must be 0 on main)
#   python3 shots.py ipad            only the iPad set;  python3 shots.py pocket   only Pocket
#   python3 shots.py approve [name…] after looking at the diffs, makes the new images the approved ones (all changed, or the names given)
# New images, diffs (changed pixels in orange over a dimmed copy) and a side-by-side for each change go to $OUT/shots/.
# A screen counts as changed when more than 0.05% of its pixels moved by more than 40 levels (anti-aliasing noise stays under that).
import os, sys, subprocess, shutil, glob
from PIL import Image, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(HERE, '..', 'shots')
OUT = os.path.join(os.environ.get('OUT', '/tmp/glance-shots'), 'shots')
CUR = os.path.join(OUT, 'cur')
# Pocket: every tab and state at the iPhone 17's 402 wide (pocket_shots.py); iPad: every Now moment, the cancelled-bus interrupt, night, away (weekday 1pm), Settings at the user's 1188×863 window, and portrait
IPAD_W = ['wake', 'alert', 'day', 'home', 'eve', 'wind', 'sat', 'sun', 'night', 'late', 'vlive', 'vwide', 'daywork', 'settings']
IPAD_P = ['day']
TOL, MAXFRAC = 40, 0.0005

def run_ipad():
    for sizes, names in (('w', IPAD_W), ('p', IPAD_P)):
        env = dict(os.environ, NOUT=CUR + '/ipad_', SIZES=sizes, FREEZE='1')
        r = subprocess.run([sys.executable, os.path.join(HERE, 'now_moments.py'), *names], env=env, capture_output=True, text=True)
        if r.returncode: print(r.stdout[-800:], r.stderr[-1500:]); sys.exit('iPad run failed')

def run_pocket():
    env = dict(os.environ, OUT=CUR, SHOTS='1')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'pocket_shots.py')], env=env, capture_output=True, text=True)
    if r.returncode: print(r.stdout[-800:], r.stderr[-1500:]); sys.exit('Pocket run failed')
    for f in glob.glob(os.path.join(CUR, 'pocket-*.png')):   # the boot screen is caught mid-sunrise; other widths are covered by pocket_shots' overflow check
        if 'boot' in f or f.endswith('-top.png') or ('-402-' not in f and 'pocket-pair' not in f): os.remove(f)

def shrink():   # approved images are kept at half size so the repo stays small (about 5 MB for the set)
    for f in glob.glob(os.path.join(CUR, '*.png')):
        im = Image.open(f).convert('RGB'); im.resize((im.size[0] // 2, im.size[1] // 2), Image.LANCZOS).save(f)

def diff(a, b, name):
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if A.size != B.size: return 1.0, None
    d = ImageChops.difference(A, B).convert('L').point(lambda v: 255 if v > TOL else 0)
    n = d.histogram()[255]
    frac = n / (A.size[0] * A.size[1])
    if frac > MAXFRAC:
        dim = Image.blend(B, Image.new('RGB', B.size, 'black'), .6)
        dim.paste(Image.new('RGB', B.size, (255, 138, 0)), mask=d)
        w, h = A.size; sb = Image.new('RGB', (w * 3, h), 'white'); sb.paste(A, (0, 0)); sb.paste(B, (w, 0)); sb.paste(dim, (w * 2, 0))
        sb.thumbnail((2400, 1200)); sb.save(os.path.join(OUT, name + '_compare.png'))
    return frac, d

def main():
    args = sys.argv[1:]
    if args[:1] == ['approve']:
        names = args[1:]; os.makedirs(BASE, exist_ok=True); n = 0
        for f in sorted(glob.glob(os.path.join(CUR, '*.png'))):
            k = os.path.basename(f)[:-4]
            if names and k not in names: continue
            old = os.path.join(BASE, k + '.png')
            if names or not os.path.exists(old) or diff(old, f, k)[0] > MAXFRAC:
                shutil.copy(f, old); n += 1; print('approved', k)
        print(n, 'approved'); return
    shutil.rmtree(OUT, ignore_errors=True); os.makedirs(CUR, exist_ok=True)
    which = args or ['ipad', 'pocket']
    if 'ipad' in which: run_ipad()
    if 'pocket' in which: run_pocket()
    shrink()
    changed, new = [], []
    for f in sorted(glob.glob(os.path.join(CUR, '*.png'))):
        k = os.path.basename(f)[:-4]; old = os.path.join(BASE, k + '.png')
        if not os.path.exists(old): new.append(k); continue
        frac, _ = diff(old, f, k)
        if frac > MAXFRAC: changed.append((k, frac))
    for k, fr in changed: print('changed', k, '%.2f%% of pixels' % (fr * 100), '->', os.path.join(OUT, k + '_compare.png'))
    for k in new: print('new (no approved image yet)', k)
    print(len(changed), 'changed', len(new), 'new')
    sys.exit(1 if changed or new else 0)

main()
