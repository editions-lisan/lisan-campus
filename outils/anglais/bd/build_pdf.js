// BD à télécharger : deux PDF par épisode, à partir de site/data/bd.js, des images site/img/bd/ et du style du lecteur (bd.js, styles.css)
//   livres/bd/<épisode>-telephone.pdf : une case par page, à lire sur le téléphone ; livres/bd/<épisode>-a4.pdf : quatre cases par page, à imprimer
// Contenu : couverture, cases avec leurs bulles, traduction française, dernière page (écouter les voix, code QR, épisode suivant).
// Usage (après build_bd.js) : node outils/anglais/bd/build_pdf.js [épisode…]   puis la ligne « const PDF = » de site/bd.js est mise à jour.
// Il faut playwright (PLAYWRIGHT=<dossier du module>), Python avec Pillow, qrcode et pymupdf.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const ROOT = path.join(__dirname, '../../..'), SITE = path.join(ROOT, 'site'), OUT = path.join(SITE, 'livres/bd'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-'));
global.window = {}; require(path.join(SITE, 'data/bd.js')); const BD = window.BD;
// une BD = un mini-roman : titre sur deux lignes, et la case qui sert de couverture à chaque épisode
const SERIES = { r1: { titre: ['A New Life', 'in Yopougon'], sub: 'BD en anglais facile · niveau 1' } };
const COUV = { r1c1: [13, 47], r1c2: [11, 22] };     // case en couverture (sinon la dernière) et cadrage vertical de l'image, en %
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const fr = s => md(s).replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const U = p => 'file://' + p;
const jpg = f => { const o = path.join(TMP, f.replace(/\.webp$/, '.jpg')); if (!fs.existsSync(o)) execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=88,subsampling=0)', path.join(SITE, 'img/bd', f), o]); return U(o); };
const qr = t => { const o = path.join(TMP, 'qr-' + crypto.createHash('md5').update(t).digest('hex') + '.png'); execFileSync('python3', ['-c', 'import sys,qrcode;q=qrcode.QRCode(border=1,box_size=14);q.add_data(sys.argv[1]);q.make();q.make_image(fill_color="#1d1a26",back_color="white").save(sys.argv[2])', t, o]); return U(o); };
const panel = p => `<figure class="bdp" style="aspect-ratio:${p.w}/${p.h}"><img class="bdi" src="${jpg(p.img)}" alt="">${p.b.map(b => { const k = b.k || (b.who ? 'say' : 'cap');
  return `<div class="bb bb-${k}${b.tail ? ' t-' + b.tail : ''}" style="left:${b.x}%;${b.yb != null ? `bottom:${b.yb}%` : `top:${b.y}%`};${b.w ? `width:${b.w}%` : ''}"><span class="bt">${md(b.t)}</span></div>`; }).join('')}</figure>`;
const G = { telephone: { w: 120, h: 187, m: 3, per: 1, tr: 6 }, a4: { w: 210, h: 297, m: 8, per: 4, tr: 14 } };
const css = (g, k) => `
@font-face { font-family: Chewy; src: url(${U(path.join(__dirname, 'fonts/chewy-latin-400-normal.woff2'))}); }
@page { size: ${g.w}mm ${g.h}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.pg { position: relative; box-sizing: border-box; width: ${g.w}mm; height: ${g.h}mm; overflow: hidden; break-after: page; font-family: 'Atkinson Hyperlegible', Arial, sans-serif; color: #1d1a26; --ink: #1d1a26; }
.pg:last-child { break-after: auto; }
.cases { padding: ${g.m}mm; display: grid; gap: ${k === 'a4' ? 3 : 0}mm; ${k === 'a4' ? 'grid-template-columns: 1fr 1fr;' : ''} align-content: ${k === 'a4' ? 'start' : 'center'}; }
.num { position: absolute; left: 0; right: 0; bottom: ${k === 'a4' ? 3.2 : 1.6}mm; text-align: center; font-size: ${k === 'a4' ? 9 : 8}pt; color: #6a6675; }
.cases.bd-strip { background: #fff; border: 0; border-radius: 0; height: ${g.h}mm; } .bb { cursor: auto; transition: none; }
.co { background: #1f3f97; } .co .im { position: absolute; left: 0; top: 0; width: 100%; height: 74%; object-fit: cover; object-position: 50% 22%; }
.co .ba { position: absolute; left: -2%; right: -2%; bottom: 0; height: 32%; background: #1f3f97; border-top: 1.1mm solid #1d1a26; clip-path: polygon(0 9%, 100% 0, 100% 100%, 0 100%); }
.co .tx { position: absolute; left: 7%; right: 5%; bottom: 3.2%; color: #fff; }
.co .t1 { font: 400 ${k === 'a4' ? 74 : 44}pt/1 Chewy; color: #ffd83d; -webkit-text-stroke: ${k === 'a4' ? 2 : 1.2}mm #1d1a26; paint-order: stroke fill; } .co .t2 { font: 400 ${k === 'a4' ? 46 : 27}pt/1.15 Chewy; -webkit-text-stroke: ${k === 'a4' ? 1.4 : .9}mm #1d1a26; paint-order: stroke fill; }
.co .ep { margin-top: ${k === 'a4' ? 3 : 1.8}mm; font-weight: 700; font-size: ${k === 'a4' ? 20 : 12.5}pt; } .co .su { font-size: ${k === 'a4' ? 14 : 9.5}pt; opacity: .92; margin-top: 1mm; }
.te { padding: ${g.tr}mm; background: #fffdf6; } .te h2 { font: 400 ${k === 'a4' ? 30 : 22}pt/1.1 Chewy; color: #1f3f97; margin: 0 0 ${k === 'a4' ? 4 : 2.5}mm; border: 0; padding: 0; background: none; } .te h2::before, .te h2::after { content: none !important; display: none !important; }
.li { display: grid; grid-template-columns: ${k === 'a4' ? '9mm 1fr 1fr' : '7mm 1fr'}; column-gap: ${k === 'a4' ? 4 : 2}mm; padding: ${k === 'a4' ? 1.7 : 1.25}mm 0; border-bottom: .25mm solid #e4dcc6; font-size: ${k === 'a4' ? 11.5 : 9.6}pt; line-height: 1.3; }
.li .n { font: 400 ${k === 'a4' ? 14 : 12}pt/1.1 Chewy; color: #c2410c; } .li .qui { font-weight: 700; color: #1f3f97; } .li .f { font-style: italic; ${k === 'a4' ? '' : 'grid-column: 2;'} }
.fi { padding: ${g.tr}mm; background: #ffd83d; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.fi h2 { font: 400 ${k === 'a4' ? 46 : 30}pt/1.1 Chewy; color: #1f3f97; margin: 0 0 3mm; border: 0; padding: 0; background: none; } .fi h2::before, .fi h2::after { content: none !important; display: none !important; }
.fi p { margin: 0 0 3mm; font-size: ${k === 'a4' ? 16 : 11.5}pt; line-height: 1.4; max-width: 88%; } .fi .code { width: ${k === 'a4' ? 62 : 42}mm; background: #fff; padding: 2mm; border: .8mm solid #1d1a26; border-radius: 3mm; margin: 2mm 0 3mm; }
.fi a { color: #1f3f97; font-weight: 700; text-decoration: none; } .fi .c { margin-top: 5mm; font-size: ${k === 'a4' ? 11 : 8.5}pt; }`;
function html(id, ep, k) {
  const g = G[k], S = SERIES[id.slice(0, 2)], url = `lisan-campus.pages.dev/#bd-${id}`, P = ep.panels; let n = 1; const pg = [];
  const [ck, cy] = COUV[id] || [P.length, 22], cov = P[ck - 1];
  pg.push(`<section class="pg co"><img class="im" style="object-position:50% ${cy}%" src="${jpg(cov.img)}" alt=""><div class="ba"></div><div class="tx"><div class="t1">${esc(S.titre[0])}</div><div class="t2">${esc(S.titre[1])}</div><div class="ep">${esc(ep.no)} · ${esc(ep.title)}</div><div class="su">${esc(S.sub)} · Lisân Campus</div></div></section>`);
  for (let i = 0; i < P.length; i += g.per) pg.push(`<section class="pg bd-strip cases">${P.slice(i, i + g.per).map(panel).join('')}<div class="num">${esc(S.titre.join(' '))} · ${esc(ep.no)} · ${++n}</div></section>`);
  const L = P.flatMap((p, i) => p.b.map((b, j) => ({ n: j ? '' : i + 1, who: b.who ? (ep.names[b.who] || b.who) : '', t: b.t, f: b.fr || '' })));
  return { head: `<meta charset="utf-8"><link rel="stylesheet" href="${U(path.join(SITE, 'styles.css'))}"><style>${css(g, k)}</style>`, pages: pg, lines: L.map(l => `<div class="li"><span class="n">${l.n}</span><span>${l.who ? `<span class="qui">${esc(l.who)} : </span>` : ''}${md(l.t)}</span><span class="f">${fr(l.f)}</span></div>`),
    fin: `<section class="pg fi"><h2>À suivre…</h2><p>${fr(ep.next || '')}</p><img class="code" src="${qr('https://' + url)}" alt=""><p><b>Écoutez les personnages</b><br>Sur Lisân Campus, touchez une bulle : elle parle. La traduction s’affiche d’un geste.</p><p><a href="https://${url}">${url}</a></p><p class="c">© Éditions Lisân · Lisân Campus<br>Conception, rédaction et direction pédagogique : Éditions Lisân</p></section>` };
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), page = await b.newPage();
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BD).filter(id => BD[id].panels.every(p => p.img));
  const F = path.join(SITE, 'bd.js'); let src = fs.readFileSync(F, 'utf8'); const PDF = JSON.parse(src.match(/const PDF = (\{.*\});/)[1]);
  for (const id of ids) for (const k of Object.keys(G)) {
    const ep = BD[id], d = html(id, ep, k), f = path.join(TMP, `${id}-${k}.html`);
    // traduction : autant de lignes par page que la page en contient, une réplique n'est jamais coupée
    fs.writeFileSync(f, `<!doctype html><html lang="fr"><head>${d.head}</head><body><section class="pg te" style="height:auto;overflow:visible"><h2>La traduction</h2>${d.lines.join('')}</section></body></html>`);
    await page.goto(U(f)); await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => { const s = document.querySelector('.te'), t = s.getBoundingClientRect().top; return [...document.querySelectorAll('.li')].map(e => [e.getBoundingClientRect().top - t, e.getBoundingClientRect().bottom - t]); });
    const mm = 96 / 25.4, H = (G[k].h - G[k].tr - 5) * mm, h0 = m[0][0]; const te = []; let cur = [], top = h0;
    m.forEach(([a, z], i) => { if (cur.length && z - top + h0 > H) { te.push(cur); cur = []; top = a; } cur.push(d.lines[i]); }); te.push(cur);
    const tp = te.map((x, i) => `<section class="pg te"><h2>La traduction${te.length > 1 ? ` (${i + 1}/${te.length})` : ''}</h2>${x.join('')}</section>`);
    fs.writeFileSync(f, `<!doctype html><html lang="en"><head>${d.head}</head><body>${d.pages.join('')}${tp.join('')}${d.fin}</body></html>`);
    await page.goto(U(f)); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.pg')].filter(p => p.scrollHeight > p.clientHeight + 1).length); if (bad) console.warn('pages qui débordent :', id, k, bad);
    const raw = path.join(TMP, 'x.pdf'), out = path.join(OUT, `${id}-${k}.pdf`); await page.pdf({ path: raw, preferCSSPageSize: true, printBackground: true });
    const n = +execFileSync('python3', ['-c', `import sys,pymupdf
d=pymupdf.open(sys.argv[1]); d.set_metadata({"title":sys.argv[3],"author":"Éditions Lisân","subject":"BD en anglais facile","creator":"Lisân Campus"}); t=int(sys.argv[4]); d.set_toc([[1,"Couverture",1],[1,"La BD",2],[1,"La traduction",t],[1,"À suivre",len(d)]]); d.save(sys.argv[2],garbage=4,deflate=True); print(len(d))`, raw, out, `${SERIES[id.slice(0, 2)].titre.join(' ')} · ${ep.no} · ${ep.title}`, String(d.pages.length + 1)]).toString();
    const buf = fs.readFileSync(out); (PDF[id] = PDF[id] || {})[k] = { v: crypto.createHash('md5').update(buf).digest('hex').slice(0, 8), mb: Math.max(.1, Math.round(buf.length / 104857.6) / 10) };
    if (n !== d.pages.length + tp.length + 1) console.warn('nombre de pages inattendu', id, k, n); console.log(id, k, n + ' pages', PDF[id][k].mb + ' Mo');
  }
  src = src.replace(/const PDF = \{.*\};/, () => `const PDF = ${JSON.stringify(PDF)};`); fs.writeFileSync(F, src); await b.close(); fs.rmSync(TMP, { recursive: true });
})().catch(e => { console.error(e); process.exit(1); });
