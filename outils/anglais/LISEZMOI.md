# Espace « Parler anglais »

Six parcours, dans l'ordre (chacun s'ouvre quand le précédent est réussi) :

| Parcours | Identifiant | Fichiers source |
|---|---|---|
| Niveau 1 · Premiers pas (A1, 12 leçons) | `ang1` | `n1a.js`, `n1b.js` |
| Mini-roman 1 · *A New Life in Yopougon* | `angr1` | `r1.js` |
| Niveau 2 · Se débrouiller (A2, 10 leçons) | `ang2` | `n2a.js`, `n2b.js` |
| Mini-roman 2 · *A Saturday in Grand-Bassam* | `angr2` | `r2.js` |
| Niveau 3 · S’exprimer (B1, 10 leçons) | `ang3` | `n3a.js`, `n3b.js` |
| Mini-roman 3 · *A Voice for the Lagoon* | `angr3` | `r3.js` |

`node outils/anglais/build.js` écrit `site/data/anglais.js` (`window.ANGLAIS`) et remplace, dans `site/data/mini.js`, la ligne qui suit le repère `// ===== ESPACE ANGLAIS (outils/anglais/build.js) =====`. Ne jamais modifier ces deux sorties à la main.

## Écrire une leçon de niveau
`{ id, title, intro, words, dialog, grammar, sound, repeat, dictee, practice, mini, quiz }` :
- `words` : `[émoticône, mot, sens, exemple]` (bloc `envocab`, mots de cartes de révision) ;
- `dialog` : `{ situation, lines: [[personnage, anglais, français]] }` — couleur et voix selon le personnage (`FEM` dans `build.js` pour les voix de femme) ; le dialogue se joue au micro (`play`) ;
- `grammar` : blocs de leçon ordinaires (`p`, `table`, `ul`, `box`…) ;
- `sound` : `{ title, tip, pairs: [[a, b]] }` (prononciation : paires à écouter) ;
- `repeat` et `dictee` : `[anglais, français]` ;
- `practice` : `{ consigne, items, answers }` (exercice et corrigé à déplier) ;
- `mini` (au moins trois questions, la bonne réponse en premier) et `quiz` (questions de l'évaluation) : `[question, [réponses], explication]`.

## Écrire un mini-roman
`{ id, title, subtitle, cast: {personnage: 'f'|'m'}, lex: { intro, themes: [[titre, mots]], people }, chapters: [...] }` ; chaque chapitre : `{ id, title, intro, words, story: [[anglais, français]], questions: [[question, réponse, traduction]], repeat, mini, quiz }`. Le roman n'emploie que la grammaire et les mots du niveau qu'il suit ; sa première leçon, « Avant de lire · Le champ lexical », regroupe les mots par thème et présente les personnages. Personnages fictifs, communs aux trois romans (Awa, Grace, Koffi, la famille de Yopougon…).

## Après une modification
1. `node outils/anglais/build.js` ;
2. émoticônes nouvelles : `outils/emoji/scan.js` puis `build.js` ;
3. enregistrements : `node outils/audio/extract.js <dossier>/jobs.json anglais`, puis `synth.py` (voir `outils/audio/LISEZMOI.md`) et fusion dans `site/data/audio.js` ;
4. livres : `DEPS=… node outils/cours/build_cours.js ang1 ang2 ang3`, puis `node outils/cours/versions.js` ;
5. `VERSION` de `site/sw.js`.
