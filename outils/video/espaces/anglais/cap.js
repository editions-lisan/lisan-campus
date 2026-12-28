const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const SITE = '/home/claude/lisan-campus/site', OUT = path.join(__dirname, 'cap');
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
  if (f === '/config.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end('window.LISAN_FIREBASE = null;'); }
  const p = path.join(SITE, f); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TY[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const CSS = '#tabbar,.totop,#readbar{display:none!important} .rv,.rv *{opacity:1!important;transform:none!important;filter:none!important;transition:none!important;animation:none!important} *{caret-color:transparent!important}';
(async () => {
  await new Promise(r => srv.listen(8826, r)); const U = 'http://localhost:8826/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2.6, serviceWorkers: 'block', locale: 'fr-FR' });
  await ctx.addInitScript({ path: '/home/claude/lisan-campus/outils/video/guide/demo-auth.js' });
  await ctx.addInitScript(() => { window.addEventListener('DOMContentLoaded', () => { __demo.login(); __demo.prof.spaces.anglais = { num: 'LC-2026-EN-4F7K2A', date: '2026-12-20T09:00:00Z', reponses: {} }; });
    window.__say = ''; const F = class { start() { window.__sr = this; this.t = setTimeout(() => { this.onspeechstart && this.onspeechstart(); if (window.__say) this.onresult({ results: [Object.assign([{ transcript: window.__say }], { isFinal: true })] }); }, 200); } stop() { this.onend && this.onend(); } abort() { this.stop(); } }; window.SpeechRecognition = window.webkitSpeechRecognition = F; });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  const go = async h => { await p.goto(U + h); await p.waitForSelector('body.ready'); await p.addStyleTag({ content: CSS }); await p.waitForTimeout(1200); };
  await go('#accueil');
  await p.evaluate(() => { for (const s of SUBJECTS.filter(s => s.space === 'anglais')) { const n = s.id === 'ang1' || s.id === 'angr1' ? 99 : s.id === 'ang2' ? 4 : 0; s.lessons.slice(0, n).forEach(l => state.done[s.id + '/' + l.id] = 1); if (n === 99) state.quiz[s.id + '@eval'] = 100; } save('done'); save('quiz'); });
  await go('#l-ang2.way'); console.log(await p.evaluate(() => location.hash + ' ' + (document.querySelector('h1') || {}).textContent + ' ' + document.querySelectorAll('.rep [data-t]').length + ' ' + document.querySelectorAll('.endialog [data-role]').length));
  const el = p.locator('.rep [data-t]').nth(1); await el.scrollIntoViewIfNeeded(); const S = async n => { await el.screenshot({ path: `${OUT}/${n}.png` }); console.log(n, JSON.stringify(await el.boundingBox())); };
  await S('r0'); await el.locator('[data-rep]').click(); await p.waitForTimeout(500); await S('r1');
  for (const [n, t] of [['l1', 'go'], ['l2', 'go straight on'], ['l3', 'go straight on and turn it'], ['l4', 'go straight on and turn it at the']]) { await p.evaluate(t => window.__sr.onresult({ results: [Object.assign([{ transcript: t }], { isFinal: false })] }), t); await p.waitForTimeout(150); await S(n); }
  await el.locator('[data-rep]').click(); await p.waitForTimeout(2500);
  const say = async (t, n) => { await p.evaluate(t => { window.__say = t; }, t); await el.locator('[data-rep]').click(); await p.waitForTimeout(700); await el.locator('[data-rep].listening').click().catch(() => 0); await p.waitForTimeout(2600); await S(n); };
  await say('go straight on and turn it at the traffic light', 'r2'); await say('go straight on and turn left at the traffic lights', 'r3');
  const d = p.locator('.endialog').first(); await d.locator('[data-role]').nth(1).click(); await p.waitForTimeout(900); await p.evaluate(() => window.scrollTo(0, document.querySelector('.endialog').getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/role.png' });
  await go('#espace-anglais'); await p.screenshot({ path: OUT + '/espace.png' });
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
