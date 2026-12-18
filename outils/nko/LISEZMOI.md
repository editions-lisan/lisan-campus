# Espace « Écrire mon dioula en N’ko »

`python3 outils/nko/build.py` produit `site/data/nko.js` (parcours `M_NKO1`) et le bloc « ESPACE N'KO » de `site/data/mini.js` ; ne jamais les modifier à la main ; changer ensuite `VERSION` dans `site/sw.js`.

- Public : des locuteurs du dioula. On part de l'écriture latine du dioula avec ses tons pour arriver au N’ko.
- Les lettres sont tirées de leurs points de code (bloc Unicode NKo) ; le N’ko s'écrit `{{...}}` dans les textes.
- Un mot n'apparaît avec ses signes que s'il est publié tel quel dans une source (en-tête du script). Ne jamais inventer la graphie tonale d'un mot dioula : c'est l'élève qui donne ses tons dans l'atelier.
- Mots à écouter : blocs `{ nkw: [[n’ko, lecture, sens]] }`. Voix de synthèse : `python3 outils/nko/voix.py` (MMS-TTS de Meta pour le dioula, `facebook/mms-tts-dyu`, licence CC BY-NC 4.0, crédit dans la leçon d'introduction ; le modèle lit l'écriture latine sans les tons ; entrées marquées `s: "mms"` dans `data/audio.js`), à relancer après tout nouveau bloc `nkw`. Une prise du Studio la remplace : ils s'enregistrent dans le Studio (onglet « N’ko 1 ») ; le lot « Préparer pour Claude » s'intègre avec `python3 outils/audio/studio.py <lot> [--essai]` (dossier `audio/nko/`).
- Atelier : `site/nko-atelier.js` (règles de la Library of Congress) ; tout changement se vérifie sur les graphies publiées du script (Sòlòmànà Kántɛ́ → ߛߟߏ߬ߡߣߊ߬ ߞߊ߲ߕߍ߫, Bàbá Màmádí Jàanɛ́ → ߓߊ߬ߓߊ߫ ߡߊ߬ߡߊߘߌ߫ ߖߊ߰ߣߍ߫, kàbà → ߞߓߊ߬…).
- Prochain niveau : `M_NKO2` dans le même script, ajouté à `window.NKO`.
