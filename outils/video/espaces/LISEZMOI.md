# Films de présentation des espaces (série)

Un film vertical 1080 × 1920 par espace : N’ko (24 décembre 2026), Arabe (27 décembre 2026), Parler anglais (28 décembre 2026), les autres à suivre.
Images photoréalistes, relief animé d’après la profondeur, textes et écrans de l’application, narration, musique originale.

## Images sans crédits
Z-Image Turbo (Tongyi-MAI, licence Apache 2.0) tourne sur le processeur de l’espace de travail (AMX, bf16, couches lues au fil de l’eau) :
1. `transformer/*.safetensors` du dépôt Hugging Face, convertis au vol : `curl -sfL <url> | python conv.py zi/tr/b<n>.safetensors` ; `text_encoder` dans `zi/te/m<n>.safetensors`, `tokenizer` dans `zi/tok`, `vae` dans `zi/vae`, `scheduler` dans `zi/sch`.
2. `scenes.json` (consignes, graine, taille), `python zenc.py`, puis `KEEP=3 python zgen.py <scène>…` : 7 à 12 minutes par image ; ne rien lancer de lourd en même temps (8 Go de mémoire).
3. `python zdec.py <scène>_<graine>`, puis `python esr.py <scène>_<graine>` (Real-ESRGAN ×2, mêlé à l’original).
Versions qui marchent ensemble : torch cpu, torchvision cpu du même dépôt, diffusers 0.36.0, transformers 4.57.3.
Femmes : hijab long et opaque, robe ample, manches aux poignets ; vérifier qu’aucun cheveu n’est visible au bord du voile (sous-voile ajouté sur `eleve` et `marche`).

## Règle de la série (27 décembre 2026)
Chaque espace a sa propre idée visuelle, sa « touche magique » : ne jamais recopier le schéma d’un film précédent (ni le trait qui devient lettre, ni la grille de l’alphabet, ni le fond bleu à étoiles, écartés par l’Oustaz). Pas de fond à motifs : de vrais lieux et de vraies matières.
- N’ko : le trait et la lumière d’or.
- Arabe : « la matière devient mot » (sucre, vapeur, coton, enseigne peinte, sable), puis la racine ك ت ب et sa famille de mots.
- Parler anglais : « la bulle vide se remplit ». De vraies scènes d’Abidjan, des bulles et des cartouches de BD encrés par-dessus ; un passant demande son chemin, la bulle du héros reste vide, il s’exerce (vrais écrans de la leçon « Asking the way »), puis la même question revient et la bulle se remplit. Une photo du chauffeur bascule en case dessinée de l’épisode 1.

## Mots en matière
`mask.js` (tracé juste, tiré d’une vraie police), `compose.py` (ébauche posée sur le décor), puis `zi2i.py <sortie> <ébauche> <scène> <force> <graine>` : force 0,47 à 0,60 ; au-delà de 0,65 le générateur déforme les lettres. Toujours relire le mot obtenu. `fx2.py` anime la matière de droite à gauche.

## Voix et montage
`say.py` (Qwen3-TTS VoiceDesign, voix inventée d’après une description, jamais la copie d’une personne), écrire « Lissane » pour Lisân ; `montage2.py` resserre les silences et écrit les repères `cues.json` ; `depth.py`, `plates2.py run <k> 2 [début fin]` (fonds), `cap.js` (écrans du site), `film2.html` + `render2.js <k> 2 <images>`, `music.c` et `audio2.py` (mixage).
Voix arabe : jamais de synthèse. `audio2.py` ajoute `arabe/bayt.wav` (بَيْتُنَا بَيْتُكَ, 44,1 kHz) dès qu’une vraie voix l’a enregistré ; un silence de 2,6 s lui est réservé.

## Film « Parler anglais » (`anglais/`)
`film.html` (bulles `B`, cartouches `CT`, page de BD, carte de fin), `montage.py` (récit et répliques, repères `cues.json`, plans `SC`), `plates.py <k> 2` (fonds), `render.js <k> 2 <images>`, `music.c` et `audio.py`. Voix : `sayen.py` (récit en français, répliques en anglais, voix inventées), contrôle par `wsp.py`. Écrans : `cap.js` (reconnaissance vocale simulée, affichage réel du site).
Photo d’après une case de BD : effacer l’encre de la case (fermeture morphologique, puis retouche), la flouter légèrement, puis `zi2i.py` à la force 0,84 : même pose, vraie photo ; à 0,62 le dessin reste.
Ce que l’on entend doit correspondre à ce que l’écran affiche (le héros dit vraiment « turn it… light », l’application le relève ; il dit la phrase juste à la fin). Durée : moins de 90 s, pour tenir dans un statut WhatsApp.

## Voix arabes et phrase de fin (28 décembre 2026)
- Voix arabes du film Arabe : VoxCPM2 (openbmb, Apache-2.0 ; arabe, français, anglais…), `voix_vox.py <liste.json>`, voix inventées d’après une description (jamais la voix d’une personne réelle) ; `arabe/voix3.py` les coupe et les pose, `arabe/audio3.py` refait le mixage. Tient dans 8 Go de mémoire (poids lus dans le fichier) ; sur processeur, 5 s de calcul par seconde sans référence, 15 s avec. Un texte très court dérape : donner une phrase d’appui (« أهلا وسهلا ! … »), couper ensuite, et garder `max`. Contrôle : `voix_controle.py` (Whisper large-v3-turbo) et reconnaissance phonétique. À réserver aux films : dans les leçons d’arabe, l’audio reste celui de vraies voix (Studio).
- Formule de fin : jamais « première leçon en accès libre » (cela laisse croire que la suite est payante). Dire que c’est gratuit, avec les mots du film : « Entrez, vous êtes chez vous. Et ici, apprendre est gratuit » (Arabe), « Parler ne coûte rien. Et ici, apprendre non plus : c’est gratuit » (Parler anglais).
