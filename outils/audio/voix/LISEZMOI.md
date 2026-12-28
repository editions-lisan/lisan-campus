# Voix arabes de la refonte (essais du 28 décembre 2026)

Rien ici n'est encore utilisé par le site : outils préparés pour la refonte de l'espace Arabe.

- `reff.flac` (femme) et `refh.flac` (homme) : voix de référence inventées par VoxCPM2 d'après une description ; elles n'imitent personne. Texte dit : « مَرْحَبًا بِكُمْ فِي دَرْسِ الْيَوْمِ. سَنَقْرَأُ الْكَلِمَاتِ بِصَوْتٍ وَاضِحٍ، ثُمَّ نَطْلُبُ مِنْكُمْ أَنْ تُعِيدُوهَا. »
- Phrases et mots : VoxCPM2 (`outils/video/espaces/voix_vox.py`, un seul processus par lot court, sinon la mémoire sature) ou SILMA TTS (`silma.py`, Apache-2.0, environ 45 s par texte avec une référence courte, 2 min avec une longue ; ne garde pas bien la voix de référence).
- Lettres et syllabes seules : les deux générateurs échouent. Les faire dire par une vraie personne, puis harmoniser.
- `harmoniser.py` (OpenVoice V2, licence MIT) : garde la prononciation et change le timbre vers l'une des deux voix de référence ; environ 4 s de calcul pour 9 s de son. Vérifié d'une voix d'homme vers une voix de femme et l'inverse : mêmes mots reconnus, hauteur changée. Essai avec une vraie voix (28 décembre 2026) : phrase entière reconnue dans les deux voix, second formant des voyelles après ص ض ط ظ غ ق resté bas (emphase conservée) ; réglage `tau` 0.3 le meilleur (0.1 et 0.001 abîment des mots). Reste la vérification à l'oreille des lettres. Usage : `python harmoniser.py source:f:sortie` ou `source:h:sortie`. L'enregistrement de la personne n'est jamais mis dans le dépôt. N'utiliser que l'enregistrement d'une personne qui a donné son accord.
