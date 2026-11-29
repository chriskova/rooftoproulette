const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.city='Sydney';S.want={'the-bristol':1,'hotel-sweeney-s':1};window.barPhoto=()=>Promise.resolve(null);save();go('bars');listSheet('want')});
await p.waitForTimeout(600);
const r=await p.evaluate(()=>new Promise(res=>{const d=$('sheet'),o=[];$('lsAdd').click();const t0=performance.now();(function f(){o.push(Math.round(performance.now()-t0)+':'+d.getBoundingClientRect().top.toFixed(0)+':'+d.getAnimations().length);if(performance.now()-t0<500)requestAnimationFrame(f);else res(o.filter((x,i)=>i%3==0).join(' '))})()}));
console.log(r,e);await b.close()})();
