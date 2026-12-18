# Voix de synthèse des mots de l'espace N’ko (blocs nkw) : modèle MMS-TTS de Meta pour le dioula (facebook/mms-tts-dyu,
# licence CC BY-NC 4.0, usage non commercial, attribution). Le modèle lit l'écriture latine du dioula sans les tons
# (son alphabet n'a pas d'accents) : les sons sont justes, les tons sont ceux que la voix devine.
# Une prise du Studio (onglet N’ko 1, outils/audio/studio.py) remplace la voix de synthèse : ce script ne réécrit jamais
# une entrée qui ne vient pas de lui (marque « s »: « mms » dans data/audio.js).
# Usage : pip install torch transformers ; python3 outils/nko/voix.py   (puis changer VERSION dans site/sw.js)
import json, os, re, subprocess, tempfile, unicodedata
import torch, numpy as np, wave
from transformers import VitsModel, AutoTokenizer
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'site')
def h36(t):
    h = 5381
    for ch in t: h = ((h * 33) ^ ord(ch)) & 0xFFFFFFFF
    s = ''
    while True:
        h, r = divmod(h, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
        if not h: return s
src = open(os.path.join(ROOT, 'data/nko.js'), encoding='utf-8').read()
M = json.loads(re.search(r'const M_NKO1 = (\{.*\});\n', src).group(1))
rows = []
for l in M['lessons']:
    for b in l['body']:
        for r in b.get('nkw', []): rows.append((r[0], r[1]))
def latin(t):
    t = unicodedata.normalize('NFD', t.lower().replace('’', '').replace("'", ''))
    t = ''.join(c for c in t if not unicodedata.combining(c))
    return unicodedata.normalize('NFC', t)
P = os.path.join(ROOT, 'data/audio.js'); a = open(P, encoding='utf-8').read(); i = a.index('{', a.index('window.AUDIO')); A = json.loads(a[i:].rstrip().rstrip(';'))
tok = AutoTokenizer.from_pretrained('facebook/mms-tts-dyu'); model = VitsModel.from_pretrained('facebook/mms-tts-dyu'); model.eval()
OUT = os.path.join(ROOT, 'audio/nko'); os.makedirs(OUT, exist_ok=True)
done, seen = 0, set()
for n, lat in rows:
    h = h36(n); k = 'nko/' + h
    if h in seen: continue
    seen.add(h)
    if k in A and A[k].get('s') != 'mms': continue           # prise du Studio : on n'y touche pas
    txt = latin(lat)
    torch.manual_seed(7)
    with torch.no_grad(): w = model(**tok(txt, return_tensors='pt')).waveform[0].numpy()
    w = (np.clip(w, -1, 1) * 32767).astype(np.int16)
    tmp = tempfile.mktemp(suffix='.wav')
    with wave.open(tmp, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(model.config.sampling_rate); f.writeframes(w.tobytes())
    out = os.path.join(OUT, h + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'fatal', '-y', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5,adelay=120|120,apad=pad_dur=0.25', '-ac', '1', '-ar', '44100', '-b:a', '64k', out], check=True)
    os.unlink(tmp)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout)
    A[k] = {'f': 'audio/nko/' + h + '.mp3', 'h': h, 'd': round(d, 2), 't': [0], 's': 'mms'}
    done += 1; print('✓', n, '←', txt, round(d, 2), 's')
open(P, 'w', encoding='utf-8').write(a[:i] + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(done, 'mots enregistrés par la voix de synthèse')
