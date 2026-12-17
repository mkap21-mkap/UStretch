# Original ambient loops for UStretch, synthesised from scratch (no samples), so there is no third-party copyright.
import numpy as np, sys, subprocess
SR = 44100
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def env(n, a, r):
    e = np.ones(n); a = min(a, n // 2); r = min(r, n // 2)
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[n - r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2; return e
def lowpass(x, k):
    # one-pole, vectorised enough via cumulative trick is hard; do a small FIR smoothing instead
    w = np.ones(k) / k; return np.convolve(x, w, mode='same')
def delay(x, d, g, taps=6):
    y = x.copy()
    for i in range(1, taps + 1):
        s = int(d * i);  y[s:] += x[:-s] * (g ** i)
    return y
def track(seed, root, chords, bpm_chord, bell_scale, bell_rate, length, bright):
    rng = np.random.default_rng(seed)
    n = int(length * SR); tail = int(8 * SR); N = n + tail
    L = np.zeros(N); R = np.zeros(N)
    cl = int(bpm_chord * SR); t_all = np.arange(cl + int(4 * SR)) / SR
    # pads
    for ci, start in enumerate(range(0, n, cl)):
        chord = chords[ci % len(chords)]; seg = len(t_all); e = env(seg, int(3.5 * SR), int(4 * SR))
        for j, iv in enumerate(chord):
            f = hz(root + iv)
            for det, pan in ((-0.12, 0.3), (0.12, 0.7)):
                ph = rng.uniform(0, 2 * np.pi)
                v = (np.sin(2 * np.pi * f * (1 + det / 100) * t_all + ph) + bright * np.sin(4 * np.pi * f * t_all + ph) * 0.25)
                v *= e * 0.06 * (0.8 if j else 1.0)
                v *= 1 + 0.15 * np.sin(2 * np.pi * rng.uniform(0.05, 0.12) * t_all)
                end = min(N, start + seg); L[start:end] += v[:end - start] * (1 - pan); R[start:end] += v[:end - start] * pan
    # bells
    pos = int(2 * SR)
    while pos < n - SR:
        f = hz(root + 12 + rng.choice(bell_scale)); d = int(5 * SR); tt = np.arange(d) / SR
        b = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.01 * tt) * np.exp(-tt * 3)) * np.exp(-tt * 1.1) * 0.05
        b[:200] *= np.linspace(0, 1, 200)
        pan = rng.uniform(0.25, 0.75); end = min(N, pos + d)
        L[pos:end] += b[:end - pos] * (1 - pan); R[pos:end] += b[:end - pos] * pan
        pos += int(rng.uniform(*bell_rate) * SR)
    L = delay(L, 0.43 * SR, 0.45); R = delay(R, 0.51 * SR, 0.45)
    L = lowpass(L, 6); R = lowpass(R, 6)
    # wrap the tail onto the start so the loop is seamless
    L[:tail] += L[n:]; R[:tail] += R[n:]; L, R = L[:n], R[:n]
    # drone added after the wrap, with whole cycles in the loop so the end meets the start
    t = np.arange(n) / SR
    fd = round(hz(root - 12) * length) / length; fl = round(0.03 * length) / length
    dr = np.sin(2 * np.pi * fd * t) * 0.05 * (1 + 0.2 * np.sin(2 * np.pi * fl * t)); L += dr; R += dr
    peak = max(abs(L).max(), abs(R).max()); L, R = L / peak * 0.7, R / peak * 0.7
    return np.stack([L, R], 1)
specs = {
  'drift': dict(seed=1, root=50, chords=[[0, 7, 14, 16], [-3, 4, 12, 14], [-7, 0, 9, 14], [-5, 2, 11, 14]], bpm_chord=10, bell_scale=[0, 2, 4, 7, 9, 12], bell_rate=(2.5, 5), length=160, bright=0.5),
  'tide':  dict(seed=7, root=45, chords=[[0, 7, 12, 15], [-4, 3, 10, 15], [-2, 5, 12, 14], [-7, 0, 10, 15]], bpm_chord=12, bell_scale=[0, 3, 5, 7, 10, 12], bell_rate=(3.5, 7), length=168, bright=0.3),
  'glow':  dict(seed=3, root=53, chords=[[0, 4, 11, 14], [5, 9, 16, 19], [2, 9, 12, 17], [-1, 7, 14, 16]], bpm_chord=9, bell_scale=[0, 4, 7, 9, 11, 14], bell_rate=(2, 4), length=144, bright=0.6),
}
out = sys.argv[1]
for name, sp in specs.items():
    x = track(**sp); pcm = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '96k', f'{out}/{name}.m4a'], input=pcm, check=True)
    print(name, 'ok')
