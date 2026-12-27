const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1/3});p.on('pageerror',e=>console.log('ERR',e.message));p.on('requestfailed',r=>console.log('404',r.url()));await p.goto('file://'+__dirname+'/film2.html');await p.evaluate(()=>window.ready.then(()=>1));
for(const t of process.argv.slice(2)){await p.evaluate(t=>render(t),+t);await p.screenshot({path:`/tmp/f_${t}.png`});}await b.close();})();
