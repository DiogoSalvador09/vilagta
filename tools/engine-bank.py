"""Engine sound banks from real recordings (offline tool; numpy + ffmpeg).

  py tools/engine-bank.py track <file> <rpmMin> <rpmMax>
      prints, every 0.1 s: time, RPM (from the engine's cycle frequency, rpm/120 Hz for any four-stroke: the V4's
      firing pattern and a single both repeat every two revolutions), confidence, loudness (dB), brightness (Hz).
  py tools/engine-bank.py cut <file> <t0> <t1> <rpmMin> <rpmMax> <out.ogg>
      cuts t0..t1, tracks its RPM, TIME-WARPS it so the engine cycle advances evenly, writes the audio and
      <out>.json = the RPM at every 10 ms of the cut (what the game's granular player indexes by RPM).
"""
import json, subprocess, sys
import numpy as np

SR = 44100


def load(path, t0=None, t1=None):
    cmd = ['ffmpeg', '-v', 'error']
    if t0 is not None: cmd += ['-ss', str(t0)]
    if t1 is not None: cmd += ['-to', str(t1)]
    cmd += ['-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).copy()


def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[f > fc] *= np.exp(-((f[f > fc] - fc) / (fc * 0.3)) ** 2)
    return np.fft.irfft(X, len(x))


def track(x, rmin, rmax, hop=0.05, win=0.25):
    """Cycle frequency per frame: normalised autocorrelation (by FFT) of the signal low-passed and decimated to 4 kHz,
    parabolic peak interpolation; octave errors resolved by continuity (a jump of more than ~25 % needs 3 frames)."""
    fmin, fmax = rmin / 120, rmax / 120
    D = 11; sr = SR / D                                   # ~4 kHz
    y = lowpass(x, min(sr * 0.45, fmax * 8))[::D]
    n, h = int(win * sr), int(hop * sr)
    lo, hi = max(2, int(sr / fmax)), int(sr / fmin) + 2
    N = 1 << int(np.ceil(np.log2(2 * (n + hi))))
    w = np.hanning(n)
    out, prev, pend = [], None, []
    for s0 in range(0, len(y) - n, h):
        seg = y[s0:s0 + n] - y[s0:s0 + n].mean()
        F = np.fft.rfft(seg * w, N); ac = np.fft.irfft(F * np.conj(F), N)[:hi + 1]
        norm = np.fft.irfft(np.abs(np.fft.rfft(w * w, N)) ** 0 * 0 + np.fft.rfft(np.ones(n) * w * w, N) * np.conj(np.fft.rfft(np.ones(n) * w * w, N)) / max(1e-9, (w * w).sum()), N)[:hi + 1] if False else None
        if ac[0] <= 1e-12: out.append((s0 / sr + win / 2, None, 0.0)); continue
        ac = ac / ac[0]
        seg_ac = ac[lo:hi]
        peaks = [k for k in range(1, len(seg_ac) - 1) if seg_ac[k] >= seg_ac[k - 1] and seg_ac[k] >= seg_ac[k + 1] and seg_ac[k] > 0.2]
        if not peaks: out.append((s0 / sr + win / 2, None, 0.0)); continue
        best = max(seg_ac[k] for k in peaks)
        cands = [k for k in peaks if seg_ac[k] > 0.85 * best]
        def freq(k):
            a, b, c = seg_ac[k - 1], seg_ac[k], seg_ac[k + 1]; d = 0.5 * (a - c) / (a - 2 * b + c + 1e-12)
            return sr / (lo + k + d)
        fs = [freq(k) for k in cands]
        if prev is None: f = fs[-1] if len(fs) > 1 and fs[0] > 2.2 * fs[-1] else fs[0]
        else:
            f = min(fs, key=lambda v: abs(np.log(v / prev)))
            if abs(np.log(f / prev)) > 0.22:
                pend.append(f)
                if len(pend) < 3: f = prev
                else: pend = []
            else: pend = []
        prev = f
        out.append((s0 / sr + win / 2, f * 120, float(best)))
    return out


def stats(x, t, win=0.1):
    s = int(max(0, (t - win / 2) * SR)); e = int(min(len(x), (t + win / 2) * SR)); seg = x[s:e]
    if len(seg) < 64: return -99, 0
    db = 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)
    S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); f = np.fft.rfftfreq(len(seg), 1 / SR)
    return db, float((S * f).sum() / (S.sum() + 1e-9))


def smooth_rpm(tr):
    t = np.array([a for a, b, c in tr if b]); r = np.array([b for a, b, c in tr if b])
    if len(r) < 3: return t, r
    k = 5; rp = np.pad(r, (k // 2, k // 2), mode='edge')
    return t, np.array([np.median(rp[i:i + k]) for i in range(len(r))])


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'track':
        x = load(sys.argv[2]); tr = track(x, float(sys.argv[3]), float(sys.argv[4]), hop=0.1)
        for t, r, c in tr:
            db, br = stats(x, t)
            print(f'{t:7.2f} {int(r) if r else "-":>6} {c:4.2f} {db:6.1f}dB {br:6.0f}Hz')
    elif cmd == 'bank':
        # bank <out.ogg> <rmin> <rmax> <up|down|const:RPM> <file:t0:t1> [<file:t0:t1> ...]
        out, rmin, rmax, mode = sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
        ys, rs, cyc = [], [], []
        for spec in sys.argv[6:]:
            f, t0, t1 = spec.rsplit(':', 2); t0, t1 = float(t0), float(t1)
            x = load(f, t0, t1)
            if mode.startswith('const'):
                ys.append(x); rs.append(np.full(len(x) // int(0.01 * SR) + 1, float(mode.split(':')[1]))); cyc.append(120 / float(mode.split(':')[1])); continue
            tt, rr = smooth_rpm(track(x, rmin, rmax))
            rr = np.maximum.accumulate(rr) if mode == 'up' else np.minimum.accumulate(rr)   # octave glitches out: strictly one way
            tg = np.arange(len(x)) / SR
            fc = np.interp(tg, tt, rr / 120); phi = np.cumsum(fc) / SR
            fmean = phi[-1] / tg[-1]
            tnew = np.interp(np.arange(0, phi[-1], fmean / SR), phi, tg)
            y = np.interp(tnew * SR, np.arange(len(x)), x)
            cyc.append(1 / fmean)   # one engine cycle lasts exactly this long everywhere in the warped bank
            ys.append(y); rs.append(np.interp(tnew[::int(0.01 * SR)], tt, rr))
        # join with 20 ms crossfades, level-match each piece
        fade = int(0.02 * SR); y = ys[0] / (np.sqrt(np.mean(ys[0] ** 2)) + 1e-9); rpm = list(rs[0])
        for z, r in zip(ys[1:], rs[1:]):
            z = z / (np.sqrt(np.mean(z ** 2)) + 1e-9); w = np.linspace(0, 1, fade)
            y = np.concatenate([y[:-fade], y[-fade:] * (1 - w) + z[:fade] * w, z[fade:]]); rpm += list(r[2:])
        Y = np.fft.rfft(y); fr = np.fft.rfftfreq(len(y), 1 / SR); Y[fr < 25] *= (fr[fr < 25] / 25) ** 2; y = np.fft.irfft(Y, len(y))
        y = y / (np.max(np.abs(y)) + 1e-9) * 0.89
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '6', out],
                       input=y.astype(np.float32).tobytes(), check=True)
        rpm = [round(float(v)) for v in rpm]
        json.dump({'rpm': rpm, 'dt': 0.01, 'cycle': float(np.median(cyc))}, open(out.rsplit('.', 1)[0] + '.json', 'w'))
        print(f'{out}: {len(y) / SR:.2f} s, rpm {min(rpm)}..{max(rpm)}, {len(rpm)} index points')
    elif cmd == 'cut':
        f, t0, t1, rmin, rmax, out = sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6]), sys.argv[7]
        x = load(f, t0, t1)
        tr = track(x, rmin, rmax)
        tt, rr = smooth_rpm(tr)
        # time-warp: engine cycle phase phi(t) = integral of f(t); resample so phi advances at the mean rate
        tg = np.arange(len(x)) / SR
        fc = np.interp(tg, tt, rr / 120)
        phi = np.cumsum(fc) / SR
        fmean = phi[-1] / tg[-1]
        tnew = np.interp(np.arange(0, phi[-1], fmean / SR), phi, tg)   # original time at evenly spaced phase
        y = np.interp(tnew * SR, np.arange(len(x)), x)
        rpm_new = np.interp(tnew, tt, rr)
        y = y / (np.max(np.abs(y)) + 1e-9) * 0.89
        # gentle rumble cut below 25 Hz
        Y = np.fft.rfft(y); fr = np.fft.rfftfreq(len(y), 1 / SR); Y[fr < 25] *= (fr[fr < 25] / 25) ** 2; y = np.fft.irfft(Y, len(y))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '6', out],
                       input=y.astype(np.float32).tobytes(), check=True)
        step = int(0.01 * SR)
        idx = [round(float(v)) for v in rpm_new[::step]]
        json.dump({'rpm': idx, 'dt': 0.01, 'src': f, 't0': t0, 't1': t1}, open(out.rsplit('.', 1)[0] + '.json', 'w'))
        print(f'{out}: {len(y) / SR:.2f} s, rpm {min(idx)}..{max(idx)}')
