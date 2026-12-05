# steady engine-sim clips -> seamless loops: drop the first 0.4 s, cut a whole number of engine cycles (~2.5 s),
# equal-power crossfade the 0.25 s past the end into the start, RMS-normalise, write ogg + a manifest.
import sys, os, json, wave, subprocess, numpy as np
src, dst, prefix, cyl = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
os.makedirs(dst, exist_ok=True)
SR = 44100; man = {'on': [], 'off': [], 'idle': None}
for fn in sorted(os.listdir(src)):
    if not fn.endswith('.wav'): continue
    kind, rpm = fn[:-4].split('_'); rpm = int(rpm)
    w = wave.open(os.path.join(src, fn)); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
    x = x[int(0.4 * SR):]
    cycle = 120.0 / rpm                       # one 4-stroke cycle (two turns)
    n_cyc = max(1, round(2.5 / cycle)); L = int(round(n_cyc * cycle * SR)); XF = int(0.25 * SR)
    if L + XF > len(x): n_cyc = int((len(x) - XF) / SR / cycle); L = int(round(n_cyc * cycle * SR))
    body = x[:L].copy(); tail = x[L:L + XF]
    t = np.linspace(0, 1, XF)
    body[:XF] = body[:XF] * np.sin(t * np.pi / 2) + tail * np.cos(t * np.pi / 2)
    body *= 0.22 / np.sqrt((body ** 2).mean())
    body = np.clip(body, -0.98, 0.98)
    name = f'{prefix}_{kind}_{rpm:05d}'
    tmp = os.path.join(dst, name + '.wav')
    with wave.open(tmp, 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((body * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(dst, name + '.ogg')], check=True)
    os.remove(tmp)
    entry = {'rpm': rpm, 'file': name, 'len': L / SR}
    if kind == 'off' and rpm == min(int(f[:-4].split('_')[1]) for f in os.listdir(src) if f.startswith('off_')): man['idle'] = entry
    else: man[kind].append(entry)
json.dump(man, open(os.path.join(dst, prefix + '.json'), 'w'), indent=1)
print(prefix, 'on', len(man['on']), 'off', len(man['off']), 'idle', man['idle']['rpm'])
