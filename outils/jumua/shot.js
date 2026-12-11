// node shot.js [palette] [dossier] : quatre images (affiches 1 et 2, formats 4:5 et 9:16) + le diptyque 4:5
const { chromium } = require('playwright'); const path = require('path');
const pal = process.argv[2] || 'nuit', out = path.resolve(process.argv[3] || __dirname);
(async () => { const b = await chromium.launch(); setTimeout(() => process.exit(1), 120000);
  for (const [pp, f, h] of [['1','45',1350],['2','45',1350],['1','916',1920],['2','916',1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: 1 });
    await p.goto('file://' + __dirname + `/poster.html?p=${pp}&f=${f}&pal=${pal}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const o = await p.evaluate(() => [...document.querySelectorAll('.tr,.msg,.hero')].map(e => e.className + ':' + Math.round(e.getBoundingClientRect().right) + '/' + Math.round(e.getBoundingClientRect().bottom)).join(' '));
    console.log(pal, pp, f, o); await p.screenshot({ path: `${out}/${pal}-p${pp}-${f}.png` }); await p.close(); }
  await b.close(); process.exit(0); })();
