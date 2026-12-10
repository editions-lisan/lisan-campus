// Fiche de révision personnelle illustrée (PDF A4) à partir de perso-espace.json (contenu jamais versé dans le dépôt public).
// Usage : DEPS=<node_modules avec pagedjs et hyphen> node outils/perso/build_fiche.js <perso-espace.json> <logo.jpg> <sortie.pdf>
// Mise en pages : Paged.js puis Chromium (Playwright). Illustrations : illus.js (une par matière) ; carte de chaque matière ;
// encadrés en marge (pense-bête), à retenir, pièges et corrigés ; onglet de couleur de la matière en marge de chaque page.
const fs = require('fs'), path = require('path');
const DEPS = process.env.DEPS; const hy = require(path.join(DEPS, 'hyphen/fr')).hyphenateHTMLSync;
const [, , SRC, LOGO, OUT] = process.argv;
const SITE = path.join(__dirname, '../../site');
const { I, PAL } = require('./illus.js');
const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mdh = (t, h) => (h ? hy : x => x)(esc(t).replace(/\[([^\]]+)\]\(#[^)]*\)/g, '$1').replace(/\[\[(.+?)\]\]/g, '<span class="ara" lang="ar" dir="rtl">$1</span>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>'))
  .replace(/ ([:;!?»])/g, ' $1').replace(/« /g, '« ').replace(/\n/g, '<br>');
const md = t => mdh(t, true), mt = t => mdh(t, false);
const SC = ['#0f6b42', '#1f5f9e', '#8e3b8a', '#b5651d', '#2a7f8f', '#6b4fb3', '#b3364a', '#8a6d1a', '#205a8a', '#4f6d2a', '#4f6d2a', '#c9a227'];
const ICO = { marge: '📌', cle: '★', piege: '!', corr: '✓' };
function block(b) {
  if (b.imgdata) return /^data:image\/(png|jpeg|webp);base64,/.test(b.imgdata) ? `<figure class="fig"><img src="${b.imgdata}" alt=""></figure>` : '';
  if (b.corrige) return `<div class="corr"><p class="bk"><span class="bi">✓</span>Corrigé</p>${b.corrige.map(block).join('')}</div>`;
  if (b.p) return `<p>${md(b.p)}</p>`;
  if (b.h) return `<h4>${mt(b.h)}</h4>`;
  if (b.ul) return `<ul>${b.ul.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
  if (b.ol) return `<ol>${b.ol.map(x => `<li>${md(x)}</li>`).join('')}</ol>`;
  if (b.table) { const n = b.table.h.length;
    return `<table class="c${Math.min(n, 5)}"><thead><tr>${b.table.h.map(x => `<th>${mt(x)}</th>`).join('')}</tr></thead><tbody>${b.table.r.map(r => `<tr>${r.map(x => `<td>${md(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
  if (b.box) { const k = b.kind || 'marge';
    return `<div class="box ${k}"><p class="bk"><span class="bi">${ICO[k] || '★'}</span>${esc(b.title || 'À retenir')}</p><p>${md(b.box)}</p></div>`; }
  return '';
}
const ROM = s => s.num;
let html = '', toc = '';
data.subjects.forEach((s, k) => {
  const col = SC[k % SC.length], ill = (I[s.num] || I.I)(), n = s.lessons.length;
  toc += `<a class="tt" href="#s${k}" style="--c:${col}"><span class="tn">${esc(s.num)}</span><span class="ti">${ill}</span><b>${mt(s.title)}</b><small>${n} fiche${n > 1 ? 's' : ''} · p. <span class="tp" data-h="#s${k}"></span></small></a>`;
  html += `<section class="subj s${k}" style="--c:${col}">
    <div class="open" id="s${k}"><p class="onum">${esc(s.num)}</p><h1>${mt(s.title)}</h1><p class="ocount">${n} fiche${n > 1 ? 's' : ''} de révision</p>
      <div class="oill">${ill}</div>
      <div class="map"><p class="mk">La carte de la matière</p><ol>${s.lessons.map((l, i) => `<li><span>${i + 1}</span>${mt(l.title)}</li>`).join('')}</ol></div></div>
    ${s.lessons.map((l, i) => `<article class="fiche"><h2><span class="fn">${esc(s.num)}.${i + 1}</span><span class="ft">${mt(l.title)}</span></h2>${l.body.map(block).join('')}</article>`).join('')}
  </section>`;
});
const F = n => 'file://' + path.join(SITE, 'fonts', n);
const L = n => 'file://' + path.join(DEPS, '@fontsource/literata/files', n);
const logo = 'data:image/jpeg;base64,' + fs.readFileSync(LOGO).toString('base64');
const pages = data.subjects.map((s, k) => `@page s${k}{@right-middle{content:"${s.num}";font:700 11pt Atk;color:#fff;background:${SC[k % SC.length]};width:9mm;height:30mm;text-align:center;vertical-align:middle;border-radius:3mm 0 0 3mm;margin-right:-1mm}}
.s${k}{page:s${k}}`).join('\n');
const CSS = `
@font-face{font-family:Lit;font-weight:400;src:url(${L('literata-latin-400-normal.woff2')})}
@font-face{font-family:Lit;font-weight:400;src:url(${L('literata-latin-ext-400-normal.woff2')});unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:Lit;font-weight:400;font-style:italic;src:url(${L('literata-latin-400-italic.woff2')})}
@font-face{font-family:Lit;font-weight:700;src:url(${L('literata-latin-700-normal.woff2')})}
@font-face{font-family:Lit;font-weight:700;src:url(${L('literata-latin-ext-700-normal.woff2')});unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:Atk;font-weight:400;src:url(${F('atkinson-400.woff2')})}
@font-face{font-family:Atk;font-weight:700;src:url(${F('atkinson-700.woff2')})}
@font-face{font-family:Atk;font-weight:400;src:url(${F('atkinson-400-ext.woff2')});unicode-range:U+0100-02BA,U+1E00-1E9F}
@font-face{font-family:Atk;font-weight:700;src:url(${F('atkinson-700-ext.woff2')});unicode-range:U+0100-02BA,U+1E00-1E9F}
@font-face{font-family:Naskh;src:url(${F('LisanNaskh-R.woff2')})}
:root{--g:${PAL.G};--d:${PAL.D};--o:${PAL.O};--o2:${PAL.O2};--cr:${PAL.C};--ink:#17221c;--mut:#5b6a61;--line:#d8e2db}
@page{size:A4;margin:19mm 20mm 20mm 20mm;
  @top-left{content:"Ma fiche de révision · Licence 1 Droit";font:8.5pt Atk;color:var(--mut)}
  @top-right{content:string(subj);font:700 8.5pt Atk;color:var(--g)}
  @bottom-center{content:counter(page);font:700 9pt Atk;color:#fff;background:var(--g);width:10mm;height:6mm;border-radius:3mm;text-align:center}}
@page cover{margin:0;@top-left{content:none}@top-right{content:none}@bottom-center{content:none}}
@page front{@top-right{content:none}}
${pages}
html{font:10.2pt/1.5 Lit,serif;color:var(--ink)} body{margin:0}
p{margin:0 0 2.3mm;text-align:justify} b{color:#0c1f15}
.ara{font-family:Naskh,serif;font-size:1.15em}
.cover{page:cover;width:210mm;height:297mm;position:relative;overflow:hidden;background:radial-gradient(130% 90% at 80% 10%,#1d8a58 0%,#0f6b42 40%,#0a3d29 100%);color:#fff;break-after:page}
.cover .ros{position:absolute;right:-50mm;top:-40mm;width:170mm;height:170mm;opacity:.18}
.cover .logo{position:absolute;left:20mm;top:20mm;width:34mm;height:34mm;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 2mm 6mm rgba(0,0,0,.25)}
.cover .logo img{width:28mm;height:28mm;object-fit:contain}
.cover .uma{position:absolute;left:60mm;top:27mm;font:700 10pt Atk;letter-spacing:.14em;text-transform:uppercase;color:var(--o2)}
.cover .uma small{display:block;font:400 9pt Atk;letter-spacing:.04em;text-transform:none;color:#d7eadf;margin-top:1mm}
.cover h1{position:absolute;left:20mm;top:78mm;margin:0;font:700 38pt/1.05 Lit;max-width:170mm}
.cover h1 span{color:var(--o2)}
.cover .sub{position:absolute;left:20mm;top:128mm;font:400 13pt/1.4 Lit;font-style:italic;color:#e3f1e8;max-width:160mm}
.cover .gal{position:absolute;left:20mm;right:20mm;top:150mm;display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}
.cover .gal svg{width:100%;height:auto;border-radius:3mm;box-shadow:0 1.5mm 4mm rgba(0,0,0,.25)}
.cover .who{position:absolute;left:20mm;bottom:18mm;font:700 12pt Atk}.cover .who small{display:block;font:400 9.5pt Atk;color:#cfe5d8;margin-top:1mm}
.cover .band{position:absolute;right:20mm;bottom:18mm;font:700 9pt Atk;letter-spacing:.12em;text-transform:uppercase;color:var(--o2)}
.front{page:front;break-after:page}
.front h2{font:700 22pt Lit;color:var(--g);margin:0 0 2mm}.front .lead{font:400 10.5pt Atk;color:var(--mut);margin:0 0 6mm}
.toc{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.tt{display:block;text-decoration:none;color:var(--ink);border-radius:3mm;border:.4mm solid var(--line);padding:2.5mm;position:relative;break-inside:avoid;background:#fff}
.tt .tn{position:absolute;right:3mm;top:2mm;font:700 15pt Lit;color:var(--c)}
.tt .ti svg{width:100%;height:auto;border-radius:2mm}
.tt b{display:block;font:700 9.4pt/1.25 Atk;color:var(--c);margin-top:1.5mm;padding-right:6mm}.tt small{font:400 8pt Atk;color:var(--mut)}
.tp::after{content:target-counter(attr(data-h),page)}
.legend{margin-top:6mm;display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;font:400 8.4pt Atk;color:var(--mut)}
.legend span{display:flex;align-items:center;gap:2mm}.legend i{font-style:normal;display:inline-grid;place-items:center;width:6mm;height:6mm;border-radius:50%;color:#fff;font:700 8pt Atk}
.subj .open{break-before:page;break-after:page;min-height:250mm;position:relative}
.open .onum{font:700 60pt/1 Lit;color:var(--c);opacity:.25;margin:0;position:absolute;right:0;top:-4mm}
.open h1{string-set:subj content(text);font:700 25pt/1.15 Lit;color:var(--c);margin:6mm 0 1mm;max-width:140mm}
.open .ocount{font:700 9.5pt Atk;letter-spacing:.14em;text-transform:uppercase;color:var(--o);margin:0 0 5mm}
.oill svg{width:100%;height:auto;border-radius:5mm;box-shadow:0 2mm 6mm rgba(10,61,41,.15)}
.map{margin-top:6mm}.map .mk{font:700 9pt Atk;letter-spacing:.14em;text-transform:uppercase;color:var(--c);margin:0 0 2.5mm}
.map ol{list-style:none;margin:0;padding:0;columns:2;column-gap:6mm;column-rule:.4mm dashed var(--line)}
.map li{display:flex;gap:2mm;align-items:baseline;font:400 9pt/1.3 Atk;margin:0 0 1.6mm;break-inside:avoid}
.map li span{flex:0 0 auto;width:5.5mm;height:5.5mm;border-radius:50%;background:var(--c);color:#fff;font:700 7.6pt/5.5mm Atk;text-align:center}
.fiche{margin:0 0 6mm}
.fiche h2{display:flex;gap:3mm;align-items:center;margin:7mm 0 3.5mm;break-after:avoid;font:700 13.5pt/1.25 Atk;color:var(--d)}
.fiche h2 .fn{flex:0 0 auto;padding:1.2mm 2.6mm;border-radius:2.2mm;background:var(--c);color:#fff;font:700 10pt Atk}
.fiche h2 .ft{border-bottom:.6mm solid var(--o);padding-bottom:.8mm}
h4{font:700 10.6pt Atk;color:var(--c);margin:4mm 0 1.8mm;break-after:avoid}
ul,ol{margin:0 0 2.5mm;padding-left:6mm} li{margin:0 0 1mm} ul li::marker{color:var(--o)} ol li::marker{color:var(--c);font:700 9pt Atk}
table{width:100%;border-collapse:separate;border-spacing:0;margin:1.5mm 0 3.5mm;font-size:9pt;line-height:1.38;border:.35mm solid var(--line);border-radius:2mm;overflow:hidden}
th{background:var(--c);color:#fff;font:700 8.6pt Atk;text-align:left;padding:1.6mm 2mm} th b{color:#fff}
td{padding:1.4mm 2mm;vertical-align:top;border-top:.25mm solid var(--line)} tr:nth-child(even) td{background:#f5f8f6} tr{break-inside:avoid}
.box{position:relative;border-radius:2.5mm;padding:2.6mm 3.5mm 1mm 3.5mm;margin:2.5mm 0 3.5mm;break-inside:avoid}
.bk{font:700 8.6pt Atk;letter-spacing:.05em;text-transform:uppercase;margin:0 0 1.2mm;display:flex;align-items:center;gap:2mm}
.bi{display:inline-grid;place-items:center;width:5.6mm;height:5.6mm;border-radius:50%;color:#fff;font:700 8pt Atk;letter-spacing:0}
.box.marge{background:#fff6cf;box-shadow:.8mm 1.2mm 0 rgba(140,110,20,.18);border-top:2.5mm solid #f1d35b}
.box.marge .bk{color:#8a6a00}.box.marge .bi{background:#c9a227}
.box.cle{background:#eef6f1;border:.5mm solid var(--g)}.box.cle .bk{color:var(--g)}.box.cle .bi{background:var(--o)}
.box.piege{background:repeating-linear-gradient(135deg,#fdeeee 0 4mm,#fbe4e4 4mm 8mm);border-left:1.6mm solid #b3364a}.box.piege .bk{color:#9c2234}.box.piege .bi{background:#b3364a}
.corr{border:.35mm solid #9fd0b3;border-left:1.6mm solid var(--g);background:#f3faf6;border-radius:2.5mm;padding:2.5mm 3.5mm .8mm;margin:2.5mm 0 4mm}
.corr .bk{color:var(--g)}.corr .bi{background:var(--g)}
.fig{margin:3mm 0 4mm;text-align:center;break-inside:avoid}.fig img{max-width:100%;max-height:105mm;border-radius:2mm}
`;
const ROS = `<svg class="ros" viewBox="-50 -50 100 100"><g fill="none" stroke="#e8c860" stroke-width="1.2"><rect x="-30" y="-30" width="60" height="60"/><rect x="-30" y="-30" width="60" height="60" transform="rotate(45)"/><circle r="13"/><circle r="22"/><rect x="-20" y="-20" width="40" height="40" transform="rotate(22.5)"/><rect x="-20" y="-20" width="40" height="40" transform="rotate(67.5)"/></g></svg>`;
const nb = data.subjects.reduce((a, s) => a + s.lessons.length, 0);
const doc = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Ma fiche de révision · Licence 1 Droit</title><style>${CSS}</style>
<script>window.PagedConfig={auto:true,after:()=>{window.__done=true}}</script><script src="file://${path.join(DEPS, 'pagedjs/dist/paged.polyfill.js')}"></script></head><body>
<section class="cover">${ROS}<div class="logo"><img src="${logo}" alt=""></div><p class="uma">Université Musulmane Africaine<small>Licence 1 · Droit · Année universitaire 2026-2027</small></p>
<h1>Ma fiche<br>de <span>révision</span></h1><p class="sub">${data.subjects.length} matières · ${nb} fiches : cours, notes, encadrés, exercices corrigés et schémas</p>
<div class="gal">${data.subjects.slice(0, 8).map(s => (I[s.num] || I.I)()).join('')}</div>
<p class="who">Mouhamadou CISSEMA<small>Document personnel de révision</small></p><p class="band">Édition de décembre 2026</p></section>
<section class="front"><h2>Sommaire</h2><p class="lead">Chaque matière s’ouvre sur sa carte : les fiches dans l’ordre du cours. L’onglet de couleur, en marge, indique la matière de la page.</p>
<div class="toc">${toc}</div>
<div class="legend"><span><i style="background:#c9a227">📌</i>En marge : remarque, méthode</span><span><i style="background:${PAL.O}">★</i>À retenir</span><span><i style="background:#b3364a">!</i>Piège à éviter</span><span><i style="background:${PAL.G}">✓</i>Corrigé</span></div></section>
${html}</body></html>`;
(async () => {
  const W = path.join(require('os').tmpdir(), 'lisan-perso'); fs.mkdirSync(W, { recursive: true }); const hf = path.join(W, 'fiche.html'); fs.writeFileSync(hf, doc);
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + hf); await pg.waitForFunction(() => window.__done === true, null, { timeout: 600000 });
  const n = await pg.evaluate(() => document.querySelectorAll('.pagedjs_page').length);
  await pg.pdf({ path: OUT, preferCSSPageSize: true, printBackground: true }); await b.close();
  console.log(OUT, n, 'pages', (fs.statSync(OUT).size / 1048576).toFixed(1), 'Mo', errs.slice(0, 3));
})().catch(e => { console.error(e); process.exit(1); });
