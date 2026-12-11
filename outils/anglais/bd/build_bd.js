// Produit site/data/bd.js (window.BD) à partir des scénarios outils/anglais/bd/r1.js, r2.js, r3.js
// Usage : node outils/anglais/bd/build_bd.js
const fs = require('fs'), path = require('path');
const BD = {};
for (const f of ['r1', 'r2', 'r3']) { const p = path.join(__dirname, f + '.js'); if (fs.existsSync(p)) Object.assign(BD, require(p)); }
// cases illustrées : images.json = { épisode: [fichier de la case 1, …] } (site/img/bd/) ; une case sans image garde le dessin vectoriel
const IMG = fs.existsSync(path.join(__dirname, 'images.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'images.json'), 'utf8')) : {};
for (const [ep, list] of Object.entries(IMG)) if (BD[ep]) list.forEach((f, i) => { const p = BD[ep].panels[i]; if (p && f) { p.img = f; if (fs.existsSync(path.join(__dirname, '../../../site/img/bd', f)) === false) console.warn('image absente :', f); } });
const out = '// ===== Lisân Campus · scénarios des BD des mini-romans (épisodes). Produit par outils/anglais/bd/build_bd.js : ne pas modifier.\nwindow.BD = ' + JSON.stringify(BD) + ';\n';
fs.writeFileSync(path.join(__dirname, '../../../site/data/bd.js'), out);
console.log(Object.keys(BD).length, 'épisodes,', Object.values(BD).reduce((n, e) => n + e.panels.length, 0), 'cases,', (out.length / 1024).toFixed(0), 'Ko');
