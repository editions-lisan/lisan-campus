// node shot4.js <palette> [dossier] : l'affiche unique retenue (diptyque en une image, coins arrondis) — paysage pour la publication, vertical pour le statut
const { chromium } = require('playwright'); const path = require('path');
const pal = process.argv[2] || 'ivoire', out = path.resolve(process.argv[3] || __dirname);
(async () => { const b = await chromium.launch(); setTimeout(() => process.exit(1), 120000);
  for (const [f, w, h] of [['45', 2232, 1422], ['916', 1080, 1920]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.goto('file://' + __dirname + `/poster.html?p=4&f=${f}&pal=${pal}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/vendredi-${pal}-${f === '45' ? 'publication' : 'statut'}.png` }); await p.close(); }
  await b.close(); process.exit(0); })();
