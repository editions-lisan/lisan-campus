const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); setTimeout(()=>process.exit(1),90000);
  for (const [pp, f, h] of [['1','45',1350],['2','45',1350],['1','916',1920],['2','916',1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: 1 });
    await p.goto('file://' + __dirname + `/poster.html?p=${pp}&f=${f}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    const info = await p.evaluate(() => [...document.querySelectorAll('.kick,.hero,.tr,.msg,.sig')].map(e => { const r = e.getBoundingClientRect(); return e.className + ':' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); }).join(' | '));
    console.log(pp, f, info); await p.screenshot({ path: __dirname + `/p${pp}-${f}.png` }); await p.close(); }
  await b.close(); process.exit(0); })();
