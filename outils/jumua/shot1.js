// node shot1.js <palette> [dossier] : l'affiche unique (p=3), formats 4:5 et 9:16
const { chromium } = require('playwright'); const path = require('path');
const pal = process.argv[2] || 'ivoire', out = path.resolve(process.argv[3] || __dirname);
(async () => { const b = await chromium.launch(); setTimeout(() => process.exit(1), 120000);
  for (const [f, h] of [['45', 1350], ['916', 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: 1 });
    await p.goto('file://' + __dirname + `/poster.html?p=3&f=${f}&pal=${pal}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const o = await p.evaluate(() => { const i = document.querySelector('.in').getBoundingClientRect(), s = document.querySelector('.sig').getBoundingClientRect(); return 'bas signature ' + Math.round(s.bottom) + ' / cadre ' + Math.round(i.bottom); });
    console.log(pal, f, o); await p.screenshot({ path: `${out}/jumua-${pal}-${f}.png` }); await p.close(); }
  await b.close(); process.exit(0); })();
