# Upbeat warm-up loops for UStretch: drums, bass, chords and an arpeggio, synthesised from scratch (no samples).
import numpy as np, subprocess, sys
SR = 44100
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def saw(f, n, k=8, ph=0.0):
    t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * j * t + ph * j) / j for j in range(1, k + 1)) * 0.6
def sq(f, n, k=7):
    t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * j * t) / j for j in range(1, k + 1, 2)) * 0.8
def put(buf, x, at, gain=1.0):
    at %= len(buf); e = min(len(buf), at + len(x)); buf[at:e] += x[:e - at] * gain
    if at + len(x) > len(buf): buf[:at + len(x) - len(buf)] += x[e - at:] * gain  # wrap so the loop is seamless
def kick():
    n = int(0.4 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) + 0.3 * np.exp(-t * 300) * np.random.default_rng(1).uniform(-1, 1, n)
def snare(rng):
    n = int(0.25 * SR); t = np.arange(n) / SR; noise = rng.uniform(-1, 1, n)
    return (np.diff(noise, prepend=0) * 0.5 + noise * 0.3) * np.exp(-t * 18) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * 0.4
def hat(rng, open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR; x = np.diff(rng.uniform(-1, 1, n + 1))
    return x * np.exp(-t * (12 if open_ else 70)) * 0.25
def track(seed, bpm, root, prog, bars=64):
    rng = np.random.default_rng(seed); beat = 60 / bpm; bar = 4 * beat
    n = int(round(bars * bar * SR)); L = np.zeros(n); R = np.zeros(n); duck = np.ones(n)
    K, Sn = kick(), snare(rng)
    def section(b):  # arrangement across the 64-bar loop
        if b < 8: return 'intro'
        if 48 <= b < 56: return 'break'
        return 'full'
    for b in range(bars):
        sec = section(b); chord = prog[(b // 2) % len(prog)]; t0 = b * bar
        for q in range(4):
            at = int((t0 + q * beat) * SR)
            if sec != 'break':
                for ch in (L, R): put(ch, K, at, 0.9)
                d = np.minimum(1, 0.35 + np.arange(int(0.3 * SR)) / (0.3 * SR) * 0.65); e = min(n, at + len(d)); duck[at:e] = np.minimum(duck[at:e], d[:e - at])
            if q in (1, 3) and sec == 'full': put(L, Sn, at, 0.4); put(R, Sn, at, 0.4)
            # hats: closed 16ths, open on the off-beat
            for s16 in range(4):
                a16 = int((t0 + q * beat + s16 * beat / 4) * SR)
                if s16 == 2 and sec != 'intro': h = hat(rng, True); put(L, h, a16, 0.22); put(R, h, a16, 0.22)
                elif sec != 'break': h = hat(rng); g = 0.16 if s16 % 2 else 0.08; put(L, h, a16, g * 0.8); put(R, h, a16, g)
            # off-beat bass
            if sec != 'break':
                nb = int(beat / 2 * 0.9 * SR); tb = np.arange(nb) / SR
                bs = saw(hz(root - 24 + chord[0]), nb, 6) * np.minimum(1, tb * 200) * np.exp(-tb * 4)
                ab = int((t0 + q * beat + beat / 2) * SR); put(L, bs, ab, 0.32); put(R, bs, ab, 0.32)
        # chords: pad in full and break, pumping against the kick
        if sec != 'intro':
            nc = int(bar * SR) + 2000; tc = np.arange(nc) / SR; env = np.minimum(1, tc / 0.05) * np.minimum(1, (nc - np.arange(nc)) / 2000)
            for j, iv in enumerate(chord):
                v = saw(hz(root + iv), nc, 5, ph=j) * env * 0.1
                put(L, v, int(t0 * SR), 1.0 if j % 2 else 0.7); put(R, v, int(t0 * SR), 0.7 if j % 2 else 1.0)
        # 16th arpeggio in the middle of the loop
        if 16 <= b < 48 or b >= 56:
            notes = [chord[i % len(chord)] + 12 * (i // len(chord)) for i in range(8)]
            for s in range(16):
                na = int(beat / 4 * 0.8 * SR); ta = np.arange(na) / SR
                a = sq(hz(root + 12 + notes[[0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 5, 3, 1][s]]), na, 5) * np.exp(-ta * 14) * np.minimum(1, ta * 400)
                at = int((t0 + s * beat / 4) * SR)
                put(L, a, at, 0.1); put(R, a, at + int(beat * 0.75 * SR), 0.07)  # dotted-eighth echo on the right
    x = np.stack([L, R], 1)
    # sidechain: duck everything except the kick a little; simple overall pump
    x *= (0.7 + 0.3 * duck)[:, None]
    peak = np.abs(x).max(); x = np.tanh(x / peak * 1.4) / np.tanh(1.4) * 0.85
    return x
specs = {'pulse': dict(seed=11, bpm=124, root=57, prog=[[0, 3, 7, 10], [-4, 3, 8, 12], [-7, 0, 5, 8], [-2, 2, 5, 10]]),
         'drive': dict(seed=23, bpm=128, root=55, prog=[[0, 4, 7, 11], [-3, 4, 9, 12], [5, 9, 12, 16], [7, 11, 14, 17]])}
out = sys.argv[1]
for name, sp in specs.items():
    x = track(**sp); pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '128k', f'{out}/{name}.m4a'], input=pcm, check=True)
    print(name, round(len(x) / SR, 1), 's')
