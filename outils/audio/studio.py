# Intègre au site les prises du Studio arabe (fichier studio-arabe-<niveau>-<date>.json, bouton « Préparer pour Claude » de #studio).
# Chaque prise est nettoyée (bruit grave coupé, silences du début et de la fin retirés, volume égalisé), convertie en MP3 dans
# site/audio/arabe/<empreinte>.mp3, puis déclarée dans site/data/audio.js (clé arabe/<empreinte>) : le site la joue partout où
# ce texte arabe est écouté. L'empreinte est recalculée à partir du texte : une prise dont le texte a changé depuis est écartée.
# Usage : python3 outils/audio/studio.py studio-arabe-a0-2026-12-12.json [autres fichiers…]  (puis changer VERSION dans site/sw.js)
import json, sys, os, base64, subprocess, tempfile, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'site'))
OUT = os.path.join(ROOT, 'audio', 'arabe'); os.makedirs(OUT, exist_ok=True)
def h36(t):
    h = 5381
    for ch in t:
        h = ((h * 33) ^ ord(ch)) & 0xFFFFFFFF
    n, s = h, ''
    while True:
        n, r = divmod(n, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
        if not n: return s
def utf16(t):  # même calcul que audioHash() du site (unités UTF-16)
    return ''.join(chr(c) for c in __import__('array').array('H', t.encode('utf-16-le')))
CLEAN = ('highpass=f=70,'
         'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,'
         'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,'
         'loudnorm=I=-16:TP=-1.5:LRA=11,adelay=120|120,apad=pad_dur=0.25')
def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip() or 0)
P = os.path.join(ROOT, 'data', 'audio.js'); src = open(P, encoding='utf-8').read()
i = src.index('window.AUDIO = ') + len('window.AUDIO = '); A = json.loads(src[i:].rstrip().rstrip(';'))
ok = bad = 0
for path in sys.argv[1:]:
    data = json.load(open(path, encoding='utf-8'))
    assert data.get('format') == 'lisan-studio-arabe', path + ' : ce n’est pas un lot du Studio arabe'
    for it in data['items']:
        h = h36(utf16(it['t']))
        if h != it['h']: print('écartée (texte modifié) :', it['t']); bad += 1; continue
        with tempfile.NamedTemporaryFile(suffix='.in', delete=False) as tmp: tmp.write(base64.b64decode(it['b64'])); raw = tmp.name
        out = os.path.join(OUT, h + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-fflags', '+genpts', '-i', raw, '-af', CLEAN, '-ac', '1', '-ar', '44100', '-b:a', '64k', out], check=True)
        os.unlink(raw); d = round(dur(out), 2)
        A['arabe/' + h] = {'f': 'audio/arabe/' + h + '.mp3', 'h': h, 'd': d, 't': [0]}
        ok += 1; print('✓', it['t'], d, 's')
open(P, 'w', encoding='utf-8').write(src[:i] + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(ok, 'prises intégrées,', bad, 'écartées')
