# Suggestions vocales des élèves

Les élèves envoient leurs suggestions de vive voix depuis le site : bouton « 🎙️ Dire ma suggestion » en fin de leçon et dans la boîte à idées, « 🎙️ Proposer une meilleure prononciation » sous les textes de shadowing (`site/prononce.js`). Quatre genres : prononciation, erreur dans le cours, passage pas clair, idée. Chaque envoi (60 s au plus, avec le lieu, la page et le passage sélectionné ou en cours d'écoute) est rangé dans Firestore, collection `prononciations` (règles v10).

## Côté administration (#admin, onglet « 🎙️ Suggestions vocales »)

1. Écouter la suggestion.
2. Prononciation : écrire le mot et la façon de le dire, choisir la voix (anglaise ou française), puis « Appliquer tout de suite ». La règle entre dans le document `lexique/actif` (lu par tous), que le site relit au plus toutes les 6 heures (`loadLex()` dans `auth.js`) et applique aussitôt à la voix du téléphone (`setLexique()`, `lexLive()` dans `app.js`). Les enregistrements MP3 dont le texte contient ce mot ne sont plus joués (`recFor()`), sauf en shadowing, jusqu'à ce qu'ils soient refaits.
3. Erreur, passage pas clair, idée : écrire la correction à faire, puis « Valider pour correction ».
4. « 📦 Préparer pour Claude » : fichier `suggestions-lisan-AAAA-MM-JJ.json` (suggestions validées et lexique en ligne, sans nom, sans compte, sans enregistrement), à joindre à Claude.

## Côté Claude (application du lot)

1. `node outils/suggestions/appliquer.js lot.json` : les règles du lexique passent dans `LEX_FIXE` (`site/app.js`), `site/data/corrections.js` reçoit la version du jour et la liste des suggestions corrigées ; la liste des corrections de contenu à faire s'affiche. Ajouter `--sauf id1,id2` pour une suggestion qui ne peut pas être corrigée maintenant (elle reste « validée »).
2. Corriger le contenu (leçon, mini-exercices, documents de cours, actualités) en suivant les règles de fiabilité juridique de `CLAUDE.md`.
3. Refaire les enregistrements touchés : garder l'ancien `jobs.json`, relancer `node outils/audio/extract.js jobs_nouveau.json` (et `anglais` pour l'espace Parler anglais), puis `node outils/suggestions/appliquer.js refaire jobs.json jobs_nouveau.json man0.json man1.json` retire des listes les morceaux dont le texte parlé a changé ; `synth.py` les refait ; fusionner dans `site/data/audio.js` (voir `outils/audio/LISEZMOI.md`).
4. Changer `VERSION` dans `site/sw.js`, publier.

À la première ouverture de #admin après la publication, les suggestions de `corrections.js` sont marquées « corrigée » (l'enregistrement est effacé), chaque élève concerné reçoit un remerciement (`merci/{uid}`, montré une fois sur le site par `merciCheck()`), et les règles intégrées quittent le lexique en ligne : les nouveaux enregistrements sont de nouveau joués.
