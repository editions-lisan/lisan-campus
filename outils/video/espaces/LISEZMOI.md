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

## Voix et montage
`say.py` (Qwen3-TTS VoiceDesign, voix inventée d’après une description, jamais la copie d’une personne), écrire « Lissane » pour Lisân ; `montage.py` resserre les silences et écrit les repères `cues.json` ; `depth.py`, `plates.py run <k> 2` (fonds), `cap.js` (écrans du site), `film.html` + `render.js <k> 2 <images>`, `music.c` et `audio.py` (mixage).
Voix arabe : jamais de synthèse. `audio.py` ajoute `arabe/bayt.wav` (بَيْتُنَا بَيْتُكَ) et `arabe/bab.wav` (بَابٌ), 44,1 kHz, dès qu’une vraie voix les a enregistrés ; un silence leur est réservé.
