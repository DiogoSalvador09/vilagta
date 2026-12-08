# Voices for the marina concept cutscene (src/game/marinaTalk.ts): every line spoken in pt-PT, checked, levelled,
# and its mouth envelope measured for the jaw.
#   HIM: Microsoft Duarte (pt-PT male) through edge-tts (the text goes to Microsoft's TTS service)
#   HER: Sopro v2 turbo cloning Raquel (local, Diogo's chosen video voice; ref clip in projects/voz-sopro)
# Run with the voz-sopro venv (it has sopro, edge-tts and faster-whisper):
#   C:/Users/diogo/projects/voz-sopro/.venv/Scripts/python.exe tools/talk-voices.py [--redo i,j]
# Writes public/assets/cine/marina/lNN.ogg + lines.json: [{who, text, file, dur, env}] (env: mouth opening 0..1
# at 30 per second). Raw takes are cached in data/talk-voices/ (gitignored); --redo regenerates those lines.
import asyncio, json, os, subprocess, sys, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'cine', 'marina')
RAW = os.path.join(ROOT, 'data', 'talk-voices')
REF = r'C:\Users\diogo\projects\voz-sopro\raquel-ref.wav'
os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True)

LINES = [
    ('her', 'Demoraste.'),
    ('him', 'Havia polícia na ponte.'),
    ('her', 'Nunca mudas. Sabes porque é que te chamei?'),
    ('him', 'Disseste que era urgente. Mais nada.'),
    ('her', 'Esta noite entra um barco de Ayamonte. Pequeno, sem luzes. Às três.'),
    ('him', 'E eu?'),
    ('her', 'Tu esperas. Recebes uma mala. Não a abres. Levas-ma.'),
    ('him', 'Da última vez que te fiz um favor, passei dois anos sem cá pôr os pés.'),
    ('her', 'Da última vez não te paguei. Esta cidade tem memória curta. Eu não.'),
    ('him', 'Às três.'),
    ('her', 'Às três. E vê se não te molhas.'),
]
redo = set()
if '--redo' in sys.argv: redo = {int(x) for x in sys.argv[sys.argv.index('--redo') + 1].split(',')}

def ff(*a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)

async def duarte(text, path):
    import edge_tts
    mp3 = path + '.mp3'
    await edge_tts.Communicate(text, 'pt-PT-DuarteNeural', rate='-8%', pitch='-4Hz').save(mp3)
    ff('-i', mp3, '-ar', '48000', '-ac', '1', path)

sopro = None
def raquel(text, path):
    global sopro
    from sopro import SoproTTS
    sopro = sopro or SoproTTS.from_pretrained('samuel-vitorino/sopro-v2-turbo', device='cpu')
    wav = sopro.synthesize(text, ref_audio_path=REF, lang='pt')
    tmp = path + '.sopro.wav'
    sopro.save_wav(tmp, wav)
    ff('-i', tmp, '-ar', '48000', '-ac', '1', path)

def read(path):
    with wave.open(path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        return a, w.getframerate()

from faster_whisper import WhisperModel
asr = WhisperModel('small', device='cpu', compute_type='int8')
out = []
for i, (who, text) in enumerate(LINES):
    raw = os.path.join(RAW, f'l{i:02d}_{who}.wav')
    if i in redo or not os.path.exists(raw):
        if who == 'him': asyncio.run(duarte(text, raw))
        else: raquel(text, raw)
    # trimmed (silence off both ends), levelled to dialogue loudness, a touch of room
    clean = os.path.join(RAW, f'l{i:02d}_clean.wav')
    ff('-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-58dB,areverse,silenceremove=start_periods=1:start_threshold=-58dB,areverse,adelay=50,'
       'highpass=f=80,loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.08', '-ar', '48000', '-ac', '1', clean)
    a, sr = read(clean)
    dur = len(a) / sr
    # the mouth: RMS per 1/30 s of the speech band, to 0..1, opened fast and closed a little slower
    hop = sr // 30
    rms = np.array([np.sqrt(np.mean(a[k:k + hop] ** 2)) for k in range(0, len(a), hop)])
    db = 20 * np.log10(rms + 1e-5)
    env = np.clip((db + 42) / 26, 0, 1)
    sm = np.zeros_like(env); v = 0.0
    for k, e in enumerate(env): v = v + (e - v) * (0.7 if e > v else 0.35); sm[k] = v
    ogg = os.path.join(OUT, f'l{i:02d}.ogg')
    ff('-i', clean, '-c:a', 'libvorbis', '-q:a', '5', ogg)
    heard = ' '.join(s.text.strip() for s in asr.transcribe(clean, language='pt')[0])
    print(f'{i:2d} {who:3s} {dur:4.1f}s | {text}\n          heard: {heard}', flush=True)
    out.append({'who': who, 'text': text, 'file': f'l{i:02d}.ogg', 'dur': round(dur, 3), 'env': [round(float(x), 2) for x in sm]})
json.dump(out, open(os.path.join(OUT, 'lines.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('wrote', len(out), 'lines')
