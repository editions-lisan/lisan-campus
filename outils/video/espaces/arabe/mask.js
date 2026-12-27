// masques des mots : node mask.js  → v2/m_<nom>.png (blanc sur noir)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const F='/home/claude/lisan-campus/site/fonts/';
const W=[['sukkar','سكر',470,'AM',''],['qahwa','قهوة',470,'AM',''],['qutn','قطن',470,'AM',''],['arabiyya','العربية',400,'AM',''],['makhzan','مخزن',300,'AM','']];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:1400,height:900}});
for(const [n,t,s,f,x] of W){require('fs').writeFileSync('/tmp/m.html',`<style>@font-face{font-family:RQ;src:url(file://${F}ArefRuqaa-Bold.woff2)}@font-face{font-family:AM;src:url(file://${F}Amiri-Bold.woff2)}body{margin:0;background:#000}div{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:${s}px ${f};color:#fff;direction:rtl;white-space:nowrap;${x}}</style><div>${t}</div>`);await p.goto('file:///tmp/m.html');
 await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'v2/m_'+n+'.png'});}await b.close();})();
