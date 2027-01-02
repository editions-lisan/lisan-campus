# Mots français ou arabes transcrits que le phonétiseur des voix Piper (espeak, « fr-fr ») lit à l'anglaise ou déforme.
# pip install espeakng-loader phonemizer-fork ; node outils/audio/extract.js jobs.json ; python3 controle_prononciation.py jobs.json
# Chaque mot signalé se corrige dans DIT_FR (site/app.js), puis les leçons dont le texte parlé change se réenregistrent.
import json, re, collections, sys, espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
b = EspeakBackend('fr-fr', with_stress=False, language_switch='keep-flags')
C = collections.Counter(); K = collections.defaultdict(set)
for j in json.load(open(sys.argv[1])):
    for c in j['chunks']:
        if c['lang'] == 'fr':
            for w in re.findall(r"[A-Za-zÀ-ÿœŒ‘’'-]+", c['text']): C[w] += 1; K[w].add(j['key'])
W = list(C)
for n, w, p in sorted(((C[w], w, p.strip()) for w, p in zip(W, b.phonemize(W)) if '(en)' in p or 'iɡʁɛk' in p or (re.search('ill[aâ]h', w, re.I) and 'mij' in p)), reverse=True):
    print(n, w, p, sorted(K[w])[:3])
