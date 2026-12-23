# Espace « Écrire mon dioula en N’ko »

`python3 outils/nko/build.py` produit `site/data/nko.js` (parcours `M_NKO1`) et le bloc « ESPACE N'KO » de `site/data/mini.js` ; ne jamais les modifier à la main ; changer ensuite `VERSION` dans `site/sw.js`.

- Public : des locuteurs du dioula. On part de l'écriture latine du dioula avec ses tons pour arriver au N’ko.
- Les lettres sont tirées de leurs points de code (bloc Unicode NKo) ; le N’ko s'écrit `{{...}}` dans les textes.
- Un mot n'apparaît avec ses signes que s'il est publié tel quel dans une source (en-tête du script). Ne jamais inventer la graphie tonale d'un mot dioula : c'est l'élève qui donne ses tons dans l'atelier.
- Mots à écouter : blocs `{ nkw: [[n’ko, lecture, sens]] }`. **Pas de voix de synthèse** : essai du 18 décembre 2026 avec MMS-TTS de Meta pour le dioula (`voix.py`, gardé pour mémoire), sons jugés inacceptables à l'écoute (lettres et syllabes isolées déformées) et retirés le jour même ; seules des voix réelles. Ils s'enregistrent dans le Studio (onglet « N’ko 1 ») ; le lot « Préparer pour Claude » s'intègre avec `python3 outils/audio/studio.py <lot> [--essai]` (dossier `audio/nko/`).
- Atelier : `site/nko-atelier.js` (règles de la Library of Congress) ; tout changement se vérifie sur les graphies publiées du script (Sòlòmànà Kántɛ́ → ߛߟߏ߬ߡߣߊ߬ ߞߊ߲ߕߍ߫, Bàbá Màmádí Jàanɛ́ → ߓߊ߬ߓߊ߫ ߡߊ߬ߡߊߘߌ߫ ߖߊ߰ߣߍ߫, kàbà → ߞߓߊ߬…).
- Prochain niveau : `M_NKO2` dans le même script, ajouté à `window.NKO`.

## Niveau 2 · Les mots des livres (`M_NKO2`, identifiant `nko2`)

Pour lire et écrire le N’ko commun des livres (kangbè), même sans parler dioula : onze leçons (`intro2`, `famille`, `corps`, `maison`, `manger`, `animaux`, `temps`, `nombres`, `verbes`, `ecole`, `phrases`), un mini-exercice de cinq questions par leçon, une évaluation et des cartes.

- Source des mots et des phrases : dictionnaire Malidaba (V. Vydrin, avec K. Maslinsky, J.-J. Méric et A. Rovenchak, 2ᵉ éd., Paris, 2026), qui reprend le dictionnaire français-n’ko de Solomana Kanté (le même que l’application Kodofolan), licence CC BY-NC-SA 4.0 : la source est citée dans l’introduction et au bas de chaque leçon.
- Les mots retenus sont dans `malidaba_n2.json` (graphie N’ko et sens français recopiés du dictionnaire ; mots douteux écartés). La lecture affichée sous chaque mot est calculée à partir du N’ko avec les règles du cours (`lcNko.nkoVersLatin()` de `site/nko-atelier.js`, lancé par Node), non recopiée de la transcription latine du dictionnaire, pour rester cohérente avec le niveau 1.
- `niveau2.py` construit les leçons, les questions (`MINI2`, `QUIZ2`) et les cartes ; `build.py` l’importe et écrit `M_NKO2` dans `site/data/nko.js` et ses mini-exercices dans `site/data/mini.js`.
- Sons : onglet « N’ko 2 » du Studio (`#studio~nk2`), lot intégré par `outils/audio/studio.py` comme celui du niveau 1. Pas de voix de synthèse.
