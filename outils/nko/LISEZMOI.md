# Espace « Lire et écrire le N’ko »

`python3 outils/nko/build.py` produit `site/data/nko.js` (parcours `M_NKO1`) et le bloc « ESPACE N'KO » de `site/data/mini.js`. Les deux sont à refaire avec ce script, jamais à la main ; changer ensuite `VERSION` dans `site/sw.js`.

- Les lettres sont tirées de leurs points de code (bloc Unicode NKo, U+07C0–07FF) : pas de faute de frappe possible.
- Dans les textes, le N’ko s'écrit `{{...}}` (affiché en police Noto Sans NKo, de droite à gauche).
- Un mot ne reçoit des signes de ton que s'il est attesté avec eux dans une source (voir l'en-tête du script). Les prénoms d'exercice restent sans signe de ton.
- Prochain niveau : nouveau parcours `M_NKO2` dans le même script, ajouté à `window.NKO`.
