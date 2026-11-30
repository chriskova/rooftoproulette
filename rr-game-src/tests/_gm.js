const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.city='Sydney';window._opened=[];window.open=(u)=>{window._opened.push(u)};go('home')});await p.waitForTimeout(500);
for(const where of ['sheet','tgt','camtgt']){}
await p.evaluate(()=>barSheet(byId('hotel-sweeney-s')));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const el=document.querySelector('[data-sc]');return el?[el.className,getComputedStyle(el).pointerEvents]:null});console.log('card',r);
await p.click('[data-sc] h2');await p.waitForTimeout(300);
console.log(await p.evaluate(()=>window._opened));console.log(e);await b.close()})();
