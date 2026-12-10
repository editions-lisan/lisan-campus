// Espace Anglais : produit site/data/anglais.js (parcours des niveaux et des mini-romans) et les mini-exercices
// « ang…/leçon » dans site/data/mini.js (seule la ligne qui suit le repère est remplacée).
// node outils/anglais/build.js
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '../../site/');
const has = f => fs.existsSync(path.join(__dirname, f));

// couleurs des personnages, les mêmes dans tout l'espace
const COL = { Awa: '#c44a2d', Grace: '#5a3fc0', Koffi: '#23468f', 'Mrs. Bamba': '#0f6b5f', 'Mr. Diallo': '#6b4a12', 'Aunt Adjo': '#9e2e46',
  'Uncle Yao': '#3a5f1c', Ama: '#c0612e', 'Dr. Kouadio': '#1f5f7a', Seller: '#6b4a12', 'The boy': '#1f5f7a' };
const PAL = ['#1f5f7a', '#7a3d8f', '#a3501c', '#0f6b5f', '#8b1d3f', '#3a5f1c', '#2b3f8f', '#6b4a12'];
const color = who => COL[who] || (COL[who] = PAL[Object.keys(COL).length % PAL.length]);
// voix des personnages pour les enregistrements (f : voix de femme, m : voix d'homme)
const FEM = new Set(['Awa', 'Grace', 'Mrs. Bamba', 'Aunt Adjo', 'Ama', 'Seller', 'Receptionist', 'Nurse', 'Mrs. Mensah', 'Fatou', 'Bintou', 'Mariama', 'Waitress', 'Ms. Asante', 'Ms. Traoré', 'Pharmacist', 'Journalist']);
const voiceOf = who => FEM.has(who) ? 'f' : 'm';

const shuffle3 = (a) => a;   // la bonne réponse reste en premier : l'ordre est mélangé à l'affichage
const Q = ([q, a, e]) => ({ q, a, c: 0, e: e || '' });

function levelLesson(L) {
  const body = [{ p: L.intro },
    { h: 'Les mots · Words to know' }, { envocab: L.words },
    { h: 'Le dialogue' }, { endialog: { situation: L.dialog.situation, play: true, lines: L.dialog.lines.map(([w, en, fr]) => [w, color(w), en, fr]) } },
    { h: 'La grammaire' }, ...L.grammar,
    { h: 'La prononciation' }, { p: `**${L.sound.title}.** ${L.sound.tip}` }, { pairs: L.sound.pairs },
    { h: 'Écouter et répéter' }, { repeat: L.repeat },
    { h: 'La dictée' }, { dictee: L.dictee },
    { h: 'À vous' }, { p: L.practice.consigne }, { ol: L.practice.items }, { corrige: [{ ol: L.practice.answers }] }];
  return { id: L.id, title: L.title, body };
}
function lexLesson(R) {
  const X = R.lex, body = [{ p: X.intro }];
  X.themes.forEach(([t, w]) => body.push({ h: t }, { envocab: w }));
  body.push({ h: 'Les personnages' }, { table: { h: ['Personnage', 'Qui est-ce ?'], r: X.people.map(([n, d]) => [`**${n}**`, d]) } });
  body.push({ box: 'Pour chaque chapitre : écoutez d’abord le chapitre entier en suivant le texte, sans vous arrêter sur chaque mot ; relisez ensuite en touchant les paragraphes difficiles (le bouton **Traduction** affiche le français) ; répondez aux questions ; répétez les phrases à voix haute.', title: 'Comment lire', kind: 'cle' });
  return { id: 'lex', title: 'Avant de lire · Le champ lexical', body };
}
function lexMini(R) {          // « uncle » veut dire… : distracteurs pris parmi les autres mots du livre
  const all = R.lex.themes.flatMap(([, w]) => w);
  return all.filter((_, i) => i % 3 === 0).slice(0, 6).map((w, i) => {
    const others = all.filter(x => x !== w), a = others[(i * 5 + 1) % others.length], b = others[(i * 7 + 3) % others.length];
    return { q: `« ${w[1]} » veut dire…`, a: [w[2], a[2] === b[2] ? others[(i + 2) % others.length][2] : a[2], b[2]], c: 0, e: w[3] };
  });
}
// BD des mini-romans (outils/anglais/bd/) : chaque chapitre qui a son épisode s'ouvre sur la bande dessinée
const BD = {}; for (const f of ['r1', 'r2', 'r3']) { const p = path.join(__dirname, 'bd', f + '.js'); if (fs.existsSync(p)) Object.assign(BD, require(p)); }
function chapterLesson(C) {
  const listen = C.story.map(p => p[0]).join(' ');
  const body = [{ p: C.intro }, ...(BD[C.id] ? [{ h: 'L’épisode en bande dessinée' }, { comic: C.id }, { h: 'Le chapitre à lire et à écouter' }] : []), { listen, label: 'Écouter le chapitre' },
    { h: 'Les mots du chapitre' }, { envocab: C.words },
    { h: 'Le récit' }, { enstory: C.story },
    { h: 'Did you understand? · Avez-vous compris ?' }, { ol: C.questions.map(q => q[0]) },
    { corrige: [{ ol: C.questions.map(q => `${q[1]} *(${q[2]})*`) }] },
    { h: 'Écouter et répéter' }, { repeat: C.repeat }];
  return { id: C.id, title: C.title, body };
}

function level(meta, lessons) {
  const s = { id: meta.id, space: 'anglais', title: meta.title, subtitle: meta.subtitle, color: meta.color || 'h', noLessonVoice: true,
    voices: {}, lessons: lessons.map(levelLesson), quiz: [], cards: [] };
  const mini = {};
  lessons.forEach(L => {
    L.dialog.lines.forEach(([w]) => { s.voices[w] = voiceOf(w); });
    mini[`${meta.id}/${L.id}`] = L.mini.map(Q);
    (L.quiz || []).forEach(q => s.quiz.push(Q(q)));
    L.words.forEach(w => { if (!s.cards.some(c => c[0] === w[1])) s.cards.push([w[1], w[2]]); });
  });
  return { s, mini };
}
function novel(R, color) {
  const s = { id: R.id, space: 'anglais', title: R.title, subtitle: R.subtitle, color: color || 'j', noLessonVoice: true,
    voices: Object.fromEntries(Object.entries(R.cast).map(([k, v]) => [k, v])), lessons: [lexLesson(R), ...R.chapters.map(chapterLesson)], quiz: [], cards: [] };
  const mini = { [`${R.id}/lex`]: lexMini(R) };
  R.chapters.forEach(C => {
    mini[`${R.id}/${C.id}`] = C.mini.map(Q);
    (C.quiz || []).forEach(q => s.quiz.push(Q(q)));
    C.mini.slice(0, 2).forEach(q => s.quiz.push(Q(q)));
    C.words.forEach(w => { if (!s.cards.some(c => c[0] === w[1])) s.cards.push([w[1], w[2]]); });
  });
  R.lex.themes.forEach(([, w]) => w.forEach(x => { if (!s.cards.some(c => c[0] === x[1])) s.cards.push([x[1], x[2]]); }));
  return { s, mini };
}

const OUT = [], MINI = {};
const add = ({ s, mini }, name) => { OUT.push([name, s]); Object.assign(MINI, mini); };
add(level({ id: 'ang1', title: 'Niveau 1 · Premiers pas', subtitle: 'A1 · se présenter, la famille, les nombres, le marché, la journée, la maison, les vêtements, les loisirs, la santé' },
  [...require('./n1a.js'), ...require('./n1b.js')]), 'M_ANG1');
add(novel(require('./r1.js')), 'M_ANGR1');
if (has('n2a.js')) add(level({ id: 'ang2', title: 'Niveau 2 · Se débrouiller', subtitle: 'A2 · le présent continu, le passé, les voyages, le chemin, les achats, les projets, l’invitation, les conseils, les messages' },
  [...require('./n2a.js'), ...require('./n2b.js')]), 'M_ANG2');
if (has('r2.js')) add(novel(require('./r2.js')), 'M_ANGR2');
if (has('n3a.js')) add(level({ id: 'ang3', title: 'Niveau 3 · S’exprimer', subtitle: 'B1 · le present perfect, used to, les conditions, l’opinion, l’entretien d’embauche, le passif, le récit, le discours rapporté, la présentation orale' },
  [...require('./n3a.js'), ...require('./n3b.js')]), 'M_ANG3');
if (has('r3.js')) add(novel(require('./r3.js')), 'M_ANGR3');

const head = '// Lisân Campus · espace Anglais (Éditions Lisân) : trois niveaux et un mini-roman après chacun. Généré par outils/anglais/build.js : ne pas modifier à la main.\n';
fs.writeFileSync(SITE + 'data/anglais.js', head + OUT.map(([n, s]) => `const ${n} = ${JSON.stringify(s)};`).join('\n') + `\nconst ANGLAIS = [${OUT.map(x => x[0]).join(', ')}];\n`);

const MARK = '// ===== ESPACE ANGLAIS (outils/anglais/build.js) =====\n';
const LINE = 'Object.assign(window.MINI, ' + JSON.stringify(MINI) + ');';
let m = fs.readFileSync(SITE + 'data/mini.js', 'utf8');
if (m.includes(MARK)) { const i = m.indexOf(MARK) + MARK.length, j = m.indexOf('\n', i); m = m.slice(0, i) + LINE + (j < 0 ? '\n' : m.slice(j)); }
else m = m.trimEnd() + '\n\n' + MARK + LINE + '\n';
fs.writeFileSync(SITE + 'data/mini.js', m);
OUT.forEach(([n, s]) => console.log(n, s.lessons.length, 'leçons', s.quiz.length, 'questions', s.cards.length, 'cartes'));
console.log(Object.keys(MINI).length, 'mini-exercices', OUT.map(x => x[0]).join(', '));
