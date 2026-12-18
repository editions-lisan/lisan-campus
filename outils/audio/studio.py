# Intègre au site les prises du Studio arabe (fichier studio-arabe-<niveau>-<date>.json, bouton « Préparer pour Claude » de #studio).
# Chaque prise est nettoyée (bruit grave coupé, silences du début et de la fin retirés, volume égalisé), convertie en MP3 dans
# site/audio/arabe/<empreinte>.mp3 (lots de l'espace N’ko : audio/nko/), puis déclarée dans site/data/audio.js (clé arabe/ ou nko/<empreinte>) : le site la joue partout où
# ce texte arabe est écouté. L'empreinte est recalculée à partir du texte : une prise dont le texte a changé depuis est écartée.
# Traitement de la voix (la voix reste la même ; seule la qualité du son change) : bruit grave coupé, souffle de fond réduit avec
# modération (pour ne pas abîmer les sifflantes ni les emphatiques), clics retirés, « s » adoucis, médium clarifié, niveau rendu
# régulier (compression douce), silences du début et de la fin retirés, volume égalisé d'une prise à l'autre.
# Contrôle avant intégration : prise saturée, trop faible, bruit de fond trop fort, début ou fin coupés, prise vide ; la liste
# des prises à refaire est affichée (et écrite dans a-refaire.txt à côté du lot) ; elles sont quand même intégrées sauf « vide ».
# Usage : python3 outils/audio/studio.py studio-arabe-a0-2026-12-12.json [autres fichiers…]  (puis changer VERSION dans site/sw.js)
# Essai sans rien changer au site : ajouter --essai (les MP3 traités et bruts sont écrits dans un dossier à côté du lot).
import json, sys, os, base64, subprocess, tempfile, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'site'))
SITE_AUDIO = os.path.join(ROOT, 'audio')   # dossier de l'espace : audio/arabe ou audio/nko (champ « espace » du lot)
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
TRIM = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,'
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse')
CLEAN = ('highpass=f=80,afftdn=nr=10:nf=-50:tn=1,adeclick,deesser=i=0.35,'
         'equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1.2:g=2,'
         'acompressor=threshold=-22dB:ratio=2.5:attack=8:release=140:makeup=2,'
         + TRIM + ',loudnorm=I=-16:TP=-1.5:LRA=7,adelay=120|120,apad=pad_dur=0.25')
def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip() or 0)
def check(f):
    # analyse par tranches de 20 ms : niveau de la parole (95e centile), bruit de fond (10e centile), bords du fichier
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'fatal', '-fflags', '+genpts', '-i', f, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; pb = []
    if len(x) < 4800: return ['vide (aucune parole entendue)'], {}
    fr = x[: len(x) // 320 * 320].reshape(-1, 320); db = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    speech, noise, peak = np.percentile(db, 95), np.percentile(db, 10), 20 * np.log10(np.abs(x).max() + 1e-9)
    if peak > -0.3: pb.append('saturée (trop fort ou trop près du micro)')
    if speech < -36: pb.append('trop faible (parler plus près ou plus fort)')
    elif speech - noise < 28: pb.append('bruit de fond fort (pièce plus calme)')
    if speech > -50:
        if db[:3].max() > speech - 18: pb.append('début coupé (attendre « Parlez »)')
        if db[-3:].max() > speech - 18: pb.append('fin coupée (toucher ■ après la fin du mot)')
    return pb, {'parole': round(float(speech), 1), 'bruit': round(float(noise), 1), 'crête': round(float(peak), 1)}
ESSAI = '--essai' in sys.argv; files = [x for x in sys.argv[1:] if x != '--essai']
ok = bad = 0; redo = []
for path in files:
    data = json.load(open(path, encoding='utf-8'))
    assert data.get('format') == 'lisan-studio-arabe', path + ' : ce n’est pas un lot du Studio arabe'
    esp = data.get('espace', 'arabe'); assert esp in ('arabe', 'nko'), esp
    dest = os.path.splitext(path)[0] + '-essai' if ESSAI else os.path.join(SITE_AUDIO, esp); os.makedirs(dest, exist_ok=True)
    for it in data['items']:
        h = h36(utf16(it['t']))
        if h != it['h']: print('écartée (texte modifié) :', it['t']); bad += 1; continue
        with tempfile.NamedTemporaryFile(suffix='.in', delete=False) as tmp: tmp.write(base64.b64decode(it['b64'])); raw = tmp.name
        pb, st = check(raw)
        out = os.path.join(dest, h + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'fatal', '-y', '-fflags', '+genpts', '-i', raw, '-af', CLEAN, '-ac', '1', '-ar', '44100', '-b:a', '64k', out], check=True)
        if ESSAI: subprocess.run(['ffmpeg', '-v', 'fatal', '-y', '-fflags', '+genpts', '-i', raw, '-af', TRIM, '-ac', '1', '-ar', '44100', '-b:a', '64k', os.path.join(dest, h + '-brut.mp3')], check=True)
        os.unlink(raw); d = round(dur(out), 2)
        if d < 0.35: pb.append('vide (aucune parole entendue)')
        if pb: redo.append((it['t'], it.get('kind', ''), pb))
        if 'vide (aucune parole entendue)' in pb: os.unlink(out); bad += 1; continue
        if not ESSAI: A[esp + '/' + h] = {'f': f'audio/{esp}/' + h + '.mp3', 'h': h, 'd': d, 't': [0]}
        ok += 1; print('✓' if not pb else '!', it['t'], d, 's', st, ' ; '.join(pb))
    if redo:
        with open(os.path.splitext(path)[0] + '-a-refaire.txt', 'w', encoding='utf-8') as fh:
            for t, k, pb in redo: fh.write(f'{t}\t{k}\t{" ; ".join(pb)}\n')
if not ESSAI: open(P, 'w', encoding='utf-8').write(src[:i] + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(ok, 'prises traitées,', bad, 'écartées,', len(redo), 'à refaire' + (' (essai : site inchangé)' if ESSAI else ''))
