# Lisân Campus · Mouss-haf en couleurs (lecture de Ḥafṣ ‘an ‘Âṣim)
# Produit site/data/mushaf.js (window.MUSHAF) à partir de deux sources, recopiées dans sources/ :
#  - le texte coranique Tanzil Uthmani 1.0.2 (tanzil.net, CC BY 3.0, recopié tel quel : aucune lettre n'est changée) ;
#  - les annotations de tajwîd de cpfair/quran-tajweed (CC BY 4.0) : pour chaque verset, la règle et sa place
#    exacte (indices de caractères) dans ce même texte.
# La basmala, écrite par Tanzil au début du premier verset de chaque sourate (sauf Al-Fâtiḥa, où elle est le
# verset 1, et At-Tawba, qui n'en a pas), est séparée du verset pour s'afficher en tête de sourate, sans numéro.
# Usage : python3 outils/mushaf/build.py
import json, os, re
H = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(H, '..', '..', 'site')
SRC = os.path.join(H, 'sources')
TXT = os.path.join(SRC, 'tanzil-quran-uthmani-1.0.2.txt')
ANN = os.path.join(SRC, 'tajweed.hafs.uthmani-pause-sajdah.json')
META = os.path.join(SRC, 'suras.json')   # nom arabe, révélation, nombre de versets

RULES = ['hamzat_wasl', 'lam_shamsiyyah', 'silent', 'madd_2', 'madd_246', 'madd_munfasil', 'madd_muttasil', 'madd_6',
         'ghunnah', 'ikhfa', 'ikhfa_shafawi', 'iqlab', 'idghaam_ghunnah', 'idghaam_no_ghunnah', 'idghaam_shafawi',
         'idghaam_mutajanisayn', 'idghaam_mutaqaribayn', 'qalqalah']
# début de chaque juz’ (sourate, verset), découpage usuel du Mouss-haf de Médine
JUZ = [(1, 1), (2, 142), (2, 253), (3, 93), (4, 24), (4, 148), (5, 82), (6, 111), (7, 88), (8, 41), (9, 93), (11, 6), (12, 53),
       (15, 1), (17, 1), (18, 75), (21, 1), (23, 1), (25, 21), (27, 56), (29, 46), (33, 31), (36, 28), (39, 32), (41, 47),
       (46, 1), (51, 31), (58, 1), (67, 1), (78, 1)]

head, T = [], {}
for line in open(TXT, encoding='utf-8'):
    line = line.rstrip('\n')
    if line.startswith('#'): head.append(line); continue
    p = line.split('|')
    if len(p) == 3 and p[0].isdigit(): T[(int(p[0]), int(p[1]))] = p[2]
assert len(T) == 6236, len(T)
A = {(x['surah'], x['ayah']): x['annotations'] for x in json.load(open(ANN))}
M = json.load(open(META))
L = 'ء-يٱ'

def ann(lst, shift=0, lo=0, hi=10 ** 9):
    out = []
    for a in sorted(lst, key=lambda a: (a['start'], a['end'])):
        if a['start'] < lo or a['end'] > hi: continue
        out += [RULES.index(a['rule']), a['start'] - shift, a['end'] - shift]
    return out

S, nb, total = [], 0, 0
for s in range(1, 115):
    n = M[s - 1]['verses']
    sura = {'n': M[s - 1]['name'], 't': M[s - 1]['type'], 'b': '', 'bt': [], 'a': []}
    for a in range(1, n + 1):
        t, an = T[(s, a)], A.get((s, a), [])
        total += len(an)
        if a == 1 and s not in (1, 9):
            w = t.split(' ')
            b = ' '.join(w[:4]); assert re.sub('[^' + L + ']', '', b) == 'بسمٱللهٱلرحمنٱلرحيم', (s, b)
            k = len(b) + 1
            sura['b'] = b; sura['bt'] = ann(an, 0, 0, len(b))
            t2 = t[k:]; sura['a'].append([t2, ann(an, k, k)]); nb += 1
            # aucune annotation ne doit chevaucher la limite basmala / verset
            assert not [x for x in an if x['start'] < k and x['end'] > len(b)], s
        else:
            sura['a'].append([t, ann(an)])
    S.append(sura)
kept = sum(len(v[1]) // 3 for x in S for v in x['a']) + sum(len(x['bt']) // 3 for x in S)
assert kept == total, (kept, total)

notice = '\n'.join('// ' + h.lstrip('#').rstrip() for h in head)
out = ('// ===== Lisân Campus · le Mouss-haf en couleurs (lecture de Ḥafṣ ‘an ‘Âṣim). Produit par outils/mushaf/build.py : ne pas modifier.\n'
       '// Texte coranique : Tanzil Uthmani 1.0.2 (https://tanzil.net), recopié sans aucun changement ; voici sa notice :\n' + notice + '\n'
       '// Annotations de tajwîd : cpfair/quran-tajweed (https://github.com/cpfair/quran-tajweed), licence Creative Commons Attribution 4.0.\n'
       '// s[i] : n nom arabe, t révélation, b basmala de tête (sans numéro), bt ses règles, a versets [texte, [règle, début, fin, …]].\n'
       'window.MUSHAF = ' + json.dumps({'r': RULES, 'j': JUZ, 's': S}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(SITE, 'data', 'mushaf.js'), 'w', encoding='utf-8').write(out)
print('versets', sum(len(x['a']) for x in S), 'basmala de tête', nb, 'règles', total, 'taille', len(out.encode()) // 1024, 'Ko')
