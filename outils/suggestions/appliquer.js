// Lisân Campus · appliquer un lot de suggestions vocales (fichier « Préparer pour Claude » de #admin, onglet Suggestions vocales)
//
// 1) node outils/suggestions/appliquer.js lot.json [--sauf id1,id2]
//    - ajoute les prononciations du lexique en ligne à LEX_FIXE (site/app.js), pour qu'elles entrent dans les enregistrements ;
//    - écrit site/data/corrections.js : version du jour, suggestions corrigées (toutes celles du lot, sauf --sauf) et règles
//      intégrées (« langue:mot »), que la page #admin retirera du lexique en ligne ;
//    - affiche les suggestions d'erreur, de passage pas clair et d'idée à traiter à la main (leçon, passage, correction).
// 2) node outils/suggestions/appliquer.js refaire ancien_jobs.json nouveau_jobs.json man0.json [man1.json …]
//    - retire des listes d'enregistrements déjà faits (man*.json de synth.py) les morceaux dont le texte parlé a changé,
//      pour que synth.py les refasse (l'empreinte du texte écrit, elle, ne change pas).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), APP = path.join(ROOT, 'site/app.js'), CORR = path.join(ROOT, 'site/data/corrections.js');
const a = process.argv.slice(2);
if (a[0] === 'refaire') {
  const [, oldF, newF, ...mans] = a; const idx = f => Object.fromEntries(JSON.parse(fs.readFileSync(f, 'utf8')).map(j => [j.key, JSON.stringify(j.chunks)]));
  const o = idx(oldF), n = idx(newF), chg = Object.keys(n).filter(k => o[k] !== undefined && o[k] !== n[k]);
  for (const m of mans) { const M = JSON.parse(fs.readFileSync(m, 'utf8')); let k = 0; chg.forEach(c => { if (M[c]) { delete M[c]; k++; } }); fs.writeFileSync(m, JSON.stringify(M)); console.log(m, ':', k, 'à refaire'); }
  console.log(chg.length, 'morceaux au texte parlé changé'); chg.slice(0, 30).forEach(c => console.log('  ', c)); process.exit(0);
}
if (!a[0]) { console.log('Usage : node outils/suggestions/appliquer.js lot.json [--sauf id1,id2] | refaire ancien.json nouveau.json man*.json'); process.exit(1); }
const lot = JSON.parse(fs.readFileSync(a[0], 'utf8')), si = a.indexOf('--sauf'), sauf = new Set(si >= 0 ? String(a[si + 1] || '').split(',').filter(Boolean) : []);
// 1. LEX_FIXE
let app = fs.readFileSync(APP, 'utf8'); const integ = [];
const q = x => "'" + String(x).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
for (const l of ['en', 'fr']) {
  const ent = Object.entries((lot.lexique || {})[l] || {}); if (!ent.length) continue;
  const re = new RegExp(`(const LEX_FIXE = \\{[\\s\\S]*?\\n  ${l}: \\{)([^\\n]*)(\\},)`), m = app.match(re); if (!m) throw new Error('LEX_FIXE introuvable dans app.js');
  const cur = m[2].trim(), add = ent.filter(([k]) => !cur.includes(q(k) + ':')).map(([k, v]) => `${q(k)}: ${q(v)}`);
  app = app.replace(re, (_, p1, p2, p3) => p1 + (cur ? cur + (add.length ? ', ' : '') : '') + add.join(', ') + p3);
  ent.forEach(([k]) => integ.push(l + ':' + k));
}
fs.writeFileSync(APP, app);
// 2. corrections.js
const ids = (lot.suggestions || []).map(x => x.id).filter(id => !sauf.has(id)), ver = new Date().toISOString().slice(0, 10);
fs.writeFileSync(CORR, `// ===== Lisân Campus · suggestions vocales corrigées dans cette version (écrit par outils/suggestions/appliquer.js)
// La page #admin marque ces suggestions « corrigées » (enregistrement effacé), remercie les élèves concernés
// et retire du lexique en ligne les règles intégrées aux enregistrements (« langue:mot »).
window.LC_CORRIGES = ${JSON.stringify({ version: ver, ids, lexique: integ })};
`);
// 3. à traiter à la main
console.log(`LEX_FIXE : ${integ.length} règle(s) intégrée(s)${integ.length ? ' : ' + integ.join(', ') : ''}`);
console.log(`corrections.js : version ${ver}, ${ids.length} suggestion(s) marquée(s) corrigée(s)${sauf.size ? ', sauf ' + [...sauf].join(', ') : ''}`);
const todo = (lot.suggestions || []).filter(x => x.cat !== 'pron' || x.correction);
if (todo.length) { console.log('\nÀ corriger dans le contenu :'); todo.forEach(x => console.log(`- [${x.cat}] ${x.id} · ${x.lieu} (#${x.route})${x.mot ? '\n    concerne : ' + x.mot : ''}${x.extrait ? '\n    passage : ' + x.extrait : ''}${x.note ? '\n    élève : ' + x.note : ''}${x.correction ? '\n    correction : ' + x.correction : ''}`)); }
