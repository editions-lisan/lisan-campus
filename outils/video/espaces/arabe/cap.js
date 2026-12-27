// captures de l'espace N'ko (élève de démonstration), 390×800 @2.5
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const SITE = '/home/claude/lisan-campus/site', OUT = path.join(__dirname, 'cap');
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
  if (f === '/config.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end('window.LISAN_FIREBASE = null;'); }
  const p = path.join(SITE, f); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TY[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const CSS = '#tabbar,.totop,#readbar{display:none!important} .rv,.rv *{opacity:1!important;transform:none!important;filter:none!important;transition:none!important;animation:none!important} *{caret-color:transparent!important}';
(async () => {
  await new Promise(r => srv.listen(8825, r)); const U = 'http://localhost:8825/';
  const b = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2.5, serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.addInitScript({ path: '/home/claude/lisan-campus/outils/video/guide/demo-auth.js' });
  await ctx.addInitScript(() => window.addEventListener('DOMContentLoaded', () => { __demo.login(); __demo.prof.spaces.arabe = { num: 'LC-2026-AR-4F7K2A', date: '2026-12-20T09:00:00Z', reponses: {} }; }));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const go = async h => { await p.goto(U + h); await p.waitForSelector('body.ready'); await p.addStyleTag({ content: CSS }); await p.waitForTimeout(1500); };
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log(n); };
  const box = async s => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2].map(Math.round); }, s);
  const meta = {};
  await go('#accueil');
  await p.evaluate(() => { for (const s of SUBJECTS.filter(s => s.space === 'arabe')) { const n = s.id === 'a2' ? 5 : s.id === 'a3' ? 0 : 99; s.lessons.slice(0, n).forEach(l => state.done[s.id + '/' + l.id] = 1); if (n === 99) state.quiz[s.id + '@eval'] = 100; }
    const d = new Date(); for (let k = 0; k < 6; k++) state.days[new Date(d - k * 864e5).toISOString().slice(0, 10)] = 700; save('done'); save('quiz'); save('days'); });
  const top = async (sel, off = 90, n = 0) => { const ok = await p.evaluate(([s, o, n]) => { const e = document.querySelectorAll(s)[n]; if (!e) return 0; window.scrollTo(0, e.getBoundingClientRect().top + scrollY - o); return 1; }, [sel, off, n]); if (!ok) console.log('absent', sel); await p.waitForTimeout(500); };
  await go('#espace-arabe'); await shot('espace');
  await go('#l-a0.l1'); await p.screenshot({ path: OUT + '/full_l1.png', fullPage: true });
  await go('#l-a1.u7'); await p.screenshot({ path: OUT + '/full_u7.png', fullPage: true });
  await go('#l-a1.u2'); await p.screenshot({ path: OUT + '/full_u2.png', fullPage: true });
  await p.evaluate(()=>console.log(1));
  console.log(await p.evaluate(() => [...new Set([...document.querySelectorAll('main *, #view *')].map(e => e.className).filter(c => typeof c === 'string' && c))].slice(0, 60).join(' | ')));
  console.log(errs);
  await b.close(); srv.close(); return;
  fs.writeFileSync(OUT + '/meta.json', JSON.stringify(meta)); console.log(JSON.stringify(meta), 'erreurs', errs); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
