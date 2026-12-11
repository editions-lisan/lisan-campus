# Prononciation soignée de l'arabe entièrement vocalisé, pour la voix Piper ar_JO-kareem-medium.
# Le texte arabe est converti en phonèmes (API) par des règles explicites, puis lu directement par le modèle
# (sans passer par espeak, qui rend ص ط ظ comme س ت ذ, oublie le tanwîn après la chadda et la hamza de liaison
# en début de phrase). Chaque son est écrit : hamza, emphatiques, gutturales, voyelles longues, chadda, tanwîn.
import re, json, numpy as np, onnxruntime as ort

C = {'ء': 'ʔ', 'أ': 'ʔ', 'إ': 'ʔ', 'ؤ': 'ʔ', 'ئ': 'ʔ', 'ب': 'b', 'ت': 't', 'ث': 'θ', 'ج': 'dʒ', 'ح': 'ħ', 'خ': 'χ',
     'د': 'd', 'ذ': 'ð', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ʃ', 'ص': 'sˤ', 'ض': 'dˤ', 'ط': 'tˤ', 'ظ': 'ðˤ', 'ع': 'ʕ',
     'غ': 'ɣ', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'j', 'ة': 't'}
SUN = set('تثدذرزسشصضطظلن')
FA, DA, KA, SU, SH = 'َ', 'ُ', 'ِ', 'ْ', 'ّ'
TF, TD, TK = 'ً', 'ٌ', 'ٍ'
DAG = 'ٰ'  # alif suscrite
V = {FA: 'a', DA: 'u', KA: 'i'}
TAN = {TF: 'an', TD: 'un', TK: 'in'}
MARKS = set([FA, DA, KA, SU, SH, TF, TD, TK, DAG, 'ٓ', 'ٔ', 'ٕ', 'ۡ', 'ࣰ', 'ࣱ', 'ࣲ'])

def norm(t):
    t = t.replace('ـ', '').replace('ࣰ', TF).replace('ࣱ', TD).replace('ࣲ', TK).replace('ۡ', SU)
    t = t.replace('آ', 'ءَا').replace('ٱ', 'ا').replace('ى', 'ا​').replace('ی', 'ي')
    # chadda toujours avant la voyelle
    t = re.sub('([' + FA + DA + KA + TF + TD + TK + '])' + SH, SH + r'\1', t)
    return t

def word_units(w):
    # découpe un mot en (lettre, [signes])
    u = []
    for ch in w:
        if ch in MARKS and u: u[-1][1].append(ch)
        elif ch == '​' and u: u[-1][1].append('MAQ')
        elif ch not in MARKS: u.append([ch, []])
    return u

def g2p_word(w, first):
    """first : le mot commence la phrase (la hamza de liaison se prononce)."""
    u = word_units(w); out = []
    n = len(u); i = 0
    while i < n:
        ch, mk = u[i]; nxt = u[i + 1] if i + 1 < n else None
        vow = next((V[m] for m in mk if m in V), None); tan = next((TAN[m] for m in mk if m in TAN), None)
        gem = SH in mk; suk = SU in mk; dag = DAG in mk
        if ch == 'ا':
            if i == 0:  # hamza de liaison / article : prononcée seulement en tête de phrase
                if first:
                    v = vow or ('a' if nxt and nxt[0] == 'ل' else 'u' if len(u) > 2 and DA in u[2][1] else 'i')
                    out.append('ʔ' + v)
                i += 1; continue
            if tan:  # ـًا : l'alif porte seulement le tanwîn
                out.append(tan); i += 1; continue
            if vow is None and not mk:  # alif d'allongement (ou alif muette après wâw du pluriel)
                if out and out[-1].endswith('a'): out[-1] += 'ː'
                i += 1; continue
            if 'MAQ' in mk:
                if out and out[-1].endswith('a'): out[-1] += 'ː'
                i += 1; continue
            out.append('ʔ' + (vow or '')); i += 1; continue
        if ch == 'ل' and i == 1 and u[0][0] == 'ا' and not vow and not suk and nxt and nxt[0] in SUN and SH in nxt[1]:
            i += 1; continue  # lam solaire assimilée (ٱلشَّمْسُ)
        if ch == 'ة':
            out.append(('t' + vow) if vow else ('t' + tan) if tan else 'h'); i += 1; continue
        if ch in 'وي' and not vow and not tan and not gem:
            prev = out[-1] if out else ''
            if ch == 'و' and prev.endswith('u') and not suk: out[-1] += 'ː'; i += 1; continue
            if ch == 'ي' and prev.endswith('i') and not suk: out[-1] += 'ː'; i += 1; continue
            if prev.endswith('a') and (suk or not mk):  # diphtongues ay / aw
                out[-1] += 'i' if ch == 'ي' else 'u'; i += 1; continue
        if ch not in C:
            i += 1; continue
        c = C[ch]
        seg = c + ('ː' if gem else '')
        if vow: seg += vow
        if tan: seg += tan
        if dag: seg += 'aː' if not vow else 'ː'
        out.append(seg); i += 1
    return ''.join(out)

VOW = 'aiu'
def stress(p):
    # accent : dernière syllabe surlourde, sinon pénultième lourde, sinon antépénultième
    syl = []; cur = ''; k = 0
    toks = re.findall(r'(?:dʒ|[a-zʃθðχħʕɣʔ][ˤ]?ː?)|aː|iː|uː|[aiu]', p)
    # repérage simple des noyaux vocaliques
    nuclei = [m.start() for m in re.finditer(r'a[iu](?=[^aiuː]|$)|[aiu]ː?', p)]
    if len(nuclei) <= 1: return p.replace(p[nuclei[0]] if nuclei else '', 'ˈ' + (p[nuclei[0]] if nuclei else ''), 1) if nuclei else p
    def heavy(idx):
        s = p[nuclei[idx]:]; m = re.match(r'(a[iu](?=[^aiuː]|$)|[aiu])(ː?)([^aiu]*)', s); coda = m.group(3)
        if len(m.group(1)) == 2: return True
        nxt_onset = 1 if idx + 1 < len(nuclei) else 0
        return bool(m.group(2)) or len(re.sub('ː|ˤ', '', coda)) - nxt_onset >= 1
    k = len(nuclei)
    if k >= 2 and heavy(k - 2): t = k - 2
    elif k >= 3: t = k - 3
    else: t = 0
    pos = nuclei[t]; return p[:pos] + 'ˈ' + p[pos:]

def g2p(text):
    text = norm(text); out = []; first = True
    for tok in re.findall(r'[.,!?؟،؛:;]|[^\s.,!?؟،؛:;]+', text):
        if re.match(r'[.,!?؟،؛:;]', tok):
            out.append({'؟': '?', '،': ',', '؛': ';'}.get(tok, tok)); first = True; continue
        if not re.search(r'[\u0600-\u06FF]', tok): continue
        w = g2p_word(tok, first); first = False
        if w: out.append(stress(w))
    s = ' '.join(out); s = re.sub(r' ([.,!?;:])', r'\1', s)
    return s

class Voice:
    def __init__(self, d):
        self.cfg = json.load(open(d + '/ar_JO-kareem-medium.onnx.json'))
        self.map = self.cfg['phoneme_id_map']; self.sess = ort.InferenceSession(d + '/ar_JO-kareem-medium.onnx')
        self.sr = self.cfg['audio']['sample_rate']
    def ids(self, ph):
        m = self.map; out = m['^'] + m['_']
        for ch in ph:
            if ch in m: out += m[ch] + m['_']
        return out + m['$']
    def say(self, text, length=1.0, noise=0.5, noise_w=0.6, phonemes=None):
        ph = phonemes or g2p(text); x = np.array([self.ids(ph)], dtype=np.int64)
        a = self.sess.run(None, {'input': x, 'input_lengths': np.array([x.shape[1]], dtype=np.int64), 'scales': np.array([noise, length, noise_w], dtype=np.float32)})[0]
        return a.squeeze().astype(np.float32), ph

if __name__ == '__main__':
    import sys
    for t in sys.argv[1:]: print(t, '→', g2p(t))
