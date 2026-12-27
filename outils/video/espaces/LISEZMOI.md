# Films de présentation des espaces (série)

Un film vertical 1080 × 1920 par espace : N’ko (24 décembre 2026), Arabe (27 décembre 2026), les autres à suivre.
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

## Mots en matière
`mask.js` (tracé juste, tiré d’une vraie police), `compose.py` (ébauche posée sur le décor), puis `zi2i.py <sortie> <ébauche> <scène> <force> <graine>` : force 0,47 à 0,60 ; au-delà de 0,65 le générateur déforme les lettres. Toujours relire le mot obtenu. `fx2.py` anime la matière de droite à gauche.

## Voix et montage
`say.py` (Qwen3-TTS VoiceDesign, voix inventée d’après une description, jamais la copie d’une personne), écrire « Lissane » pour Lisân ; `montage2.py` resserre les silences et écrit les repères `cues.json` ; `depth.py`, `plates2.py run <k> 2 [début fin]` (fonds), `cap.js` (écrans du site), `film2.html` + `render2.js <k> 2 <images>`, `music.c` et `audio2.py` (mixage).
Voix arabe : jamais de synthèse. `audio2.py` ajoute `arabe/bayt.wav` (بَيْتُنَا بَيْتُكَ, 44,1 kHz) dès qu’une vraie voix l’a enregistré ; un silence de 2,6 s lui est réservé.
