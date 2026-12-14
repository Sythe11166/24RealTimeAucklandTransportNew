# "Outside": rain on the other side of a closed window, heard from bed in a small bedroom.
# One sound, designed for falling asleep (owner, 14 Dec 2026). Rendered offline, so the iPad only plays a file.
#
#   outside                      the window                          your room
#   rain field (recording, wide) ─┐                                   ┌ direct sound from the window (to your left)
#   far rain (spectral clone)  ───┼─ slow gusts ─ glass + frame leak ─┤
#   drops ticking on the glass  ──┘ (radiate straight into the room)  └ early reflections + short damped tail
#
# Sleep rules (see docs/rain-outside.md): nothing stands out from the bed (emergence limit), no events that carry
# information (no cars, thunder, rhythmic drips), a pink-ish tilt, slow shallow swells, a long loop with nothing to recognise.
# Usage: ffmpeg -i data/rain-window.m4a -f f32le -ac 2 -ar 44100 /tmp/window.raw && python3 scripts/rain-outside.py
import numpy as np, subprocess, sys
from numpy.fft import rfft, irfft, rfftfreq
sr = 44100
rng = np.random.default_rng(2026)
raw = np.fromfile(sys.argv[1] if len(sys.argv) > 1 else '/tmp/window.raw', np.float32).reshape(-1, 2).astype(np.float64)
n0 = len(raw) - 460                                   # the recording's own loop (AAC padding trimmed)
src = raw[:n0]
REP = 2; N = REP * n0                                 # 132 s: long enough that nothing repeats noticeably, small enough to decode
f = rfftfreq(N, 1 / sr)
t = np.arange(N) / sr

def filt(x, H):                                       # zero-phase, circular (the loop stays seamless)
    x = np.atleast_2d(x.T).T
    return np.stack([irfft(rfft(x[:, c]) * H, N) for c in range(x.shape[1])], 1)
def interp_db(pts):                                   # a curve given as {Hz: dB}, interpolated on log frequency
    k = np.array(sorted(pts)); v = np.array([pts[x] for x in k])
    return np.interp(np.log10(np.maximum(f, 20)), np.log10(k), v)
hp = lambda fc, o=2: 1 / np.sqrt(1 + (fc / np.maximum(f, 1)) ** (2 * o))
lp = lambda fc, o=2: 1 / np.sqrt(1 + (f / fc) ** (2 * o))

# ---- slow gusts: shallow (about ±1.5 dB), whole cycles per loop, periods 12-66 s; drops on the glass follow them more strongly
def slow(depth_db, kmin=2, kmax=11, seed=1):
    r = np.random.default_rng(seed); g = np.zeros(N)
    for k in range(kmin, kmax + 1): g += r.normal() / k ** .6 * np.sin(2 * np.pi * k * t / t[-1] + r.uniform(0, 6.283))
    return depth_db * g / np.abs(g).max()
G = slow(1.6)                                         # dB

# ---- 1. rain field outside: the recording, the two channels offset half a loop so left and right are independent (wide)
A = np.stack([np.tile(src[:, 0], REP), np.roll(np.tile(src[:, 1], REP), n0 // 2 + 7919)], 1)
A = A * (10 ** (slow(1.0, 1, 6, seed=3) / 20))[:, None]          # the recording itself drifts a little so its two passes differ
# ---- 2. far rain: random-phase clone of the recording's average spectrum (never repeats within the loop), a little darker with distance
S = np.sqrt((np.abs(rfft(A[:, 0])) ** 2 + np.abs(rfft(A[:, 1])) ** 2) / 2)
S = np.convolve(S, np.ones(401) / 401, 'same')                   # smooth: the shape only, no detail from the recording
B = np.stack([irfft(S * np.exp(2j * np.pi * rng.random(len(S))), N) for _ in range(2)], 1)
B = filt(B, lp(5000, 1))
B *= np.sqrt((A ** 2).mean() / (B ** 2).mean())
out_rain = (0.72 * A + 0.55 * B) * (10 ** (G / 20))[:, None]

# ---- 3. the window: single 4 mm glass in an aluminium frame (a typical Auckland flat).
# Glass: mass law below coincidence, a dip near 12500/4 ≈ 3.1 kHz. Frame gaps: a small, nearly flat leak that keeps a faint
# airy hiss (what makes it sound like rain out there rather than a muffled recording). Energy adds: tau = 10^(-Rg/10) + 10^(-Rl/10).
Rg = interp_db({63: 16, 125: 20, 250: 24, 500: 27, 1000: 31, 2000: 33, 2500: 31, 3150: 27, 4000: 30, 6300: 36, 10000: 42, 16000: 48})
Rl = interp_db({63: 46, 250: 41, 1000: 39, 4000: 37, 10000: 38, 16000: 40})
T = np.sqrt(10 ** (-Rg / 10) + 10 ** (-Rl / 10))
# Curtains drawn and a furnished room (it's night): heavy fabric over the glass soaks up the treble, about 5 dB per octave above
# 800 Hz, up to 16 dB. This, not a flat low-pass, is what makes it soft: the glass's own shape and the frame's faint hiss survive.
Cur = 10 ** (-np.minimum(16, 5 * np.log2(np.maximum(f, 800) / 800)) / 20)
W = filt(out_rain, T * Cur)

# ---- 4. drops on the glass: the pane is struck on the outside and radiates straight into the room (no insulation on this path).
# Short impacts (0.08-0.25 ms: a 2-4 mm drop meeting glass) ringing the pane's dense modes (decays 3-10 ms, faster for higher partials). Many tiny, few larger,
# never a loud one; their rate follows the gusts (heavier squalls, more drops). Spread across the pane's width.
D = np.zeros((N, 2))
rate = 4.0 * (10 ** (G / 20)) ** 3                    # drops a second
cum = np.cumsum(rate) / sr; n_ev = int(cum[-1]); times = np.searchsorted(cum, rng.uniform(0, cum[-1], n_ev))
L = int(.05 * sr); tt = np.arange(L) / sr; F = rfftfreq(L, 1 / sr)
for t0 in times:
    tau = rng.uniform(.08e-3, .25e-3); dec = rng.uniform(.003, .010)
    exc = np.exp(-(F * tau * 2.2) ** 2)                                 # softer, longer impacts carry less treble
    ring = rng.standard_normal(L) * np.exp(-tt / dec)
    s = irfft(rfft(ring) * exc * (1 / np.sqrt(1 + (F / 5500) ** 4)) * (1 / np.sqrt(1 + (350 / np.maximum(F, 1)) ** 4)), L)
    s *= min(rng.pareto(3.5) * .35 + .25, 1.2)
    p = rng.uniform(.15, .85); idx = (t0 + np.arange(L)) % N
    D[idx, 0] += s * np.sqrt(1 - p); D[idx, 1] += s * np.sqrt(p)
D *= 0.20 * np.sqrt((W ** 2).mean() / max((D ** 2).mean(), 1e-12))    # a gentle patter: about 2 ticks a second you could pick out, none sudden overall

# ---- 5. the room: you're in bed ~2.7 m from the window, which is to your left. Small furnished bedroom (3.6 x 3.2 x 2.5 m).
# Direct sound reaches the left ear first and a little brighter (time and level differences); then reflections from the walls
# (image sources, order 2) and a short tail that darkens as it decays (soft furnishings). Room sound comes from all around.
win = W + filt(D, np.sqrt(Cur))                      # the drops are heard through the curtain too (it hangs off the glass, so less of it)
def ear_mix(x):                                      # window on the left: right ear 0.27 ms later, treble shadowed by the head
    shadow = 10 ** (-(4.5 * np.clip(np.log2(np.maximum(f, 1) / 700), 0, 3) / 3) / 20)
    L_ = 0.82 * x[:, 0] + 0.45 * x[:, 1]
    R_ = filt(np.roll(0.45 * x[:, 0] + 0.70 * x[:, 1], 12), shadow)[:, 0]
    return np.stack([L_, R_], 1)
direct = ear_mix(win)
room_dim = np.array([3.6, 3.2, 2.5]); srcp = np.array([0.05, 1.6, 1.4]); lis = np.array([2.7, 1.9, 0.7])
irL = np.zeros(int(.6 * sr)); irR = np.zeros_like(irL); beta = 0.84
for ex in (-0.09, 0.09):
    ear = lis + np.array([0, ex, 0]); ir = irL if ex < 0 else irR
    for nx in range(-2, 3):
        for ny in range(-2, 3):
            for nz in range(-1, 2):
                order = abs(nx) + abs(ny) + abs(nz)
                if order == 0 or order > 2: continue
                img = np.array([(nx if nx % 2 == 0 else nx + 1) * room_dim[0] + (-1) ** nx * srcp[0],
                                (ny if ny % 2 == 0 else ny + 1) * room_dim[1] + (-1) ** ny * srcp[1],
                                (nz if nz % 2 == 0 else nz + 1) * room_dim[2] + (-1) ** nz * srcp[2]])
                r = np.linalg.norm(img - ear); k = int(r / 343 * sr)
                if k < len(ir): ir[k] += beta ** order / r
r_dir = np.linalg.norm(srcp - lis)
for ir, seed in ((irL, 11), (irR, 12)):                                  # diffuse tail from 25 ms, RT60 0.38 s, darker as it goes
    rr = np.random.default_rng(seed); n = len(ir); tq = np.arange(n) / sr
    tail = rr.standard_normal(n) * np.exp(-6.91 * tq / .38) * (tq > .025)
    lo = irfft(rfft(tail) * (1 / np.sqrt(1 + (rfftfreq(n, 1 / sr) / 1800) ** 2)), n)
    tail = np.where(tq < .12, tail * (1 - tq / .12) + lo * tq / .12, lo)
    ir += tail * (1.5 / r_dir) * np.sqrt(np.sum((1 / r_dir) ** 2)) / np.sqrt((tail ** 2).sum())
def conv(x, ir):
    irp = np.zeros(N); irp[:len(ir)] = ir; return irfft(rfft(x) * rfft(irp), N)
mono = win.mean(1)
room = np.stack([conv(mono, irL), conv(mono, irR)], 1)
x = direct * (2.4 / r_dir) + room                    # the window keeps a place to your left: direct about level with the room's sound

# ---- 6. made for sleep: keep the bass out of the walls (flatmate), an even pink-ish tilt, and nothing that stands out
x = filt(x, hp(130, 3))
def soften(x, ratio, thr_db, att=.008, rel=.35):     # slow, gentle: tames the bigger drops without pumping
    m = np.sqrt(np.convolve(np.concatenate([x[-sr:, :].mean(1), x.mean(1), x[:sr, :].mean(1)]) ** 2, np.ones(int(.01 * sr)) / int(.01 * sr), 'same'))[sr:-sr]
    db = 20 * np.log10(m + 1e-9); med = np.median(db); over = np.maximum(0, db - (med + thr_db))
    g = 10 ** (-(over * (1 - 1 / ratio)) / 20); k = int(rel * sr)
    g = np.minimum(g, np.convolve(np.concatenate([g[-k:], g, g[:k]]), np.ones(k) / k, 'same')[k:-k])
    return x * g[:, None]
x = soften(x, 3, 3.0)
def limit(x, over_db=12):                            # stricter than the other sounds (14 dB): peaks are what wake people
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = np.sqrt((x ** 2).mean()) * 10 ** (over_db / 20); m = np.abs(x).max(1); g = np.minimum(1, c / np.maximum(m, 1e-9))
    k = int(.006 * sr); g = minimum_filter1d(g, 2 * k + 1, mode='wrap'); g = uniform_filter1d(g, 2 * k + 1, mode='wrap'); return x * g[:, None]
x = limit(x)
w = filt(x, hp(300, 1) * lp(3500, 1)); r = 20 * np.log10(np.sqrt((w ** 2).mean()))
x = x * 10 ** ((-27 - r) / 20)                       # the same loudness as the other rain sounds
pk = np.abs(x).max(); x = x * (.7 / pk) if pk > .7 else x
x.astype(np.float32).tofile('/tmp/outside.raw')
out = sys.argv[2] if len(sys.argv) > 2 else 'data/rain-outside.m4a'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '/tmp/outside.raw',
                '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], check=True)
print('wrote', out, '%.1f s' % (N / sr), 'drops %d' % n_ev)
