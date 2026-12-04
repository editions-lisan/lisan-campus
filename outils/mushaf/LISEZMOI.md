# Le Mouss-haf en couleurs

Le Coran entier (lecture de Ḥafṣ ‘an ‘Âṣim), chaque règle du tajwîd dans sa couleur, dans l'espace « Lire le Coran pas à pas » du Campus (`#mushaf`).

## Les données : `python3 outils/mushaf/build.py`
Produit `site/data/mushaf.js` (`window.MUSHAF`, 1,8 Mo, chargé seulement à l'ouverture du Mouss-haf, puis gardé par le service worker) à partir de `sources/` :
- `tanzil-quran-uthmani-1.0.2.txt` : texte Tanzil Uthmani 1.0.2 (tanzil.net, licence CC BY 3.0). Il est **recopié tel quel** (aucune lettre changée, la notice de Tanzil est reprise en tête de `mushaf.js`). Tanzil écrit la basmala au début du premier verset de chaque sourate : le script la sépare pour l'afficher en tête de sourate, sans numéro (Al-Fâtiḥa : la basmala est le verset 1 ; At-Tawba : pas de basmala).
- `tajweed.hafs.uthmani-pause-sajdah.json` : annotations du projet cpfair/quran-tajweed (CC BY 4.0) : pour chaque verset, la règle et sa place exacte (indices de caractères) dans ce même texte. Le script vérifie que toutes les annotations sont gardées (60 057).
- `suras.json` : nom arabe, révélation (mecquoise, médinoise), nombre de versets.

Format : `s[i]` = `{ n, t, b, bt, a: [[texte, [règle, début, fin, …]], …] }`, `r` = noms des règles, `j` = début des trente juz’.

## Le site : `site/mushaf.js`
- Routes : `#mushaf` (juz’, 114 sourates, couleurs), `#mushaf~regles` (règles expliquées), `#mushaf~<règle>` (exemples, seule la règle colorée), `#mushaf-<sourate>`, `#mushaf-<sourate>.<verset>`, `#mushaf-<s>.<v>~<règle>`.
- Règles, couleurs et textes : `R` (nom, nom arabe, famille, explication, temps ajoutés pour le calcul du rythme, leçon de `M_QR2`) ; familles `FAM` ; jetons de couleur `--tj-<règle>` (clair et sombre) en fin de `styles.css`. Lien depuis les leçons de tajwîd : `LESSON_RULES` (`mushafLessonLinks()`), carte sur la page de l'espace Coran (`mushafCard()`).
- Écoute : verset et sourate à la suite par al-Ḥouṣarî, lecture d'enseignement (`everyayah.com/data/Husary_Muallim_128kbps/SSSAAA.mp3`) ; mot seul (`audio.qurancdn.com/wbw/SSS_AAA_MMM.mp3`, numéro du mot dans le verset, basmala comptée comme Al-Fâtiḥa 1).
- « Réciter » : reconnaissance vocale du navigateur en arabe (`ar-SA`) ; squelette des lettres (`skel()` : sans voyelles ni signes, alif et hamza retirés, ى → ي, ة → ه) comparé lettre à lettre (`matchAr()`), un mot est juste quand les trois quarts de ses lettres sont retrouvés à leur place ; rythme : temps de parole signalé par la reconnaissance vocale (début et fin de parole, sinon premier et dernier mot reconnus) divisé par les temps du verset (`harakat()` : voyelles brèves + temps des madd et des ghounna) — moins de 0,08 s par temps : trop rapide ; ḥadr, tadwîr, taḥqîq au-delà ; verset validé (`lc.mushaf.ok`, sur l'appareil) quand tous les mots sont justes et que le rythme n'est pas trop rapide ; puis le tajwîd du verset règle par règle, à comparer à l'oreille avec al-Ḥouṣarî ; « M'enregistrer » (MediaRecorder seul, jamais en même temps que la reconnaissance : sur Android, un second accès au micro la rend sourde) permet de se réécouter (en mémoire le temps de la page, jamais envoyé).
- Accès : `#mushaf`, `#mushaf~regles` et Al-Fâtiḥa sont libres ; le reste après connexion et inscription à l'espace Coran (`libAccess('coran')`).
