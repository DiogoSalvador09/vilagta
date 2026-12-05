# Offline preview of a loop set the way the game plays it: a scripted ride (idle, pull through 4 gears, shut off with
# downshift blips, idle) mixed from the two nearest loops, pitched to the rpm, on/off by throttle.
import sys, os, json, wave, subprocess, numpy as np
d, prefix, out = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 44100; m = json.load(open(os.path.join(d, prefix + '.json')))
def rd(f):
    p = os.path.join(d, f + '.ogg'); r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.int16).astype(float) / 32768
on = sorted([(e['rpm'], rd(e['file'])) for e in m['on']]); off = sorted([(e['rpm'], rd(e['file'])) for e in m['off']]); idle = (m['idle']['rpm'], rd(m['idle']['file']))
# rpm / throttle script (10 ms steps), YZ450F-ish: idle 2000, limiter 11700, upshift at ~11200, ratio steps 0.78-0.87
seg = []
def hold(r, thr, s): seg.extend([(r, thr)] * int(s * 100))
def ramp(a, b, thr, s): seg.extend([(a + (b - a) * i / int(s * 100), thr) for i in range(int(s * 100))])
hold(2000, 0, 1.2); ramp(2000, 4500, 1, 0.25); ramp(4500, 11200, 1, 1.4); ramp(8750, 11200, 1, 1.6); ramp(9400, 11200, 1, 1.9); ramp(9700, 11200, 1, 2.3)
ramp(11200, 7000, 0, 1.3); ramp(8100, 5200, 0, 1.0); ramp(6400, 4200, 0, 0.9); ramp(4200, 2000, 0, 0.9); hold(2000, 0, 1.0)
pos = {}; outbuf = []
def take(key, x, rate, n):
    p0 = pos.get(key, np.random.rand() * len(x)); idx = p0 + rate * np.arange(n); pos[key] = (p0 + rate * n) % len(x)
    return np.interp(idx % len(x), np.arange(len(x)), x)
load = 0.0
for r, thr in seg:
    n = SR // 100; load += (thr - load) * (0.3 if thr else 0.15)
    blk = np.zeros(n); rr = min(1, r / 11700)
    idleW = 1 - np.clip((r - idle[0] * 1.15) / (idle[0] * 0.45), 0, 1)
    def lad(L, g, key):
        global blk
        rpms = [a for a, _ in L]
        if r <= rpms[0]: ws = [(0, 1)]
        elif r >= rpms[-1]: ws = [(len(L) - 1, 1)]
        else:
            i = max(k for k in range(len(L) - 1) if rpms[k] <= r); t = (r - rpms[i]) / (rpms[i + 1] - rpms[i]); u = np.clip((t - .3) / .4, 0, 1); s = u * u * (3 - 2 * u)
            ws = [(i, np.cos(s * np.pi / 2)), (i + 1, np.sin(s * np.pi / 2))]
        for i, w in ws:
            if w * g > 1e-3: blk += take(key + str(i), L[i][1], r / L[i][0], n) * w * g
    lad(on, np.sin(load * np.pi / 2) * (1 - idleW) * (0.5 + 0.5 * rr), 'on')
    lad(off, np.cos(load * np.pi / 2) * (1 - idleW) * (0.32 + 0.3 * rr), 'off')
    blk += take('idle', idle[1], r / idle[0], n) * idleW * 0.42
    outbuf.append(blk)
y = np.concatenate(outbuf); y = y / max(1e-6, np.abs(y).max()) * 0.9
tmp = out + '.wav'
with wave.open(tmp, 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-b:a', '192k', out], check=True); os.remove(tmp); print('wrote', out)
