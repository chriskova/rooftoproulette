const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.city='Sydney';S.been={'the-bristol':1,'hotel-sweeney-s':1,'taylor-s-rooftop':1};window.barPhoto=()=>Promise.resolve(null);save();go('bars');listSheet('been')});
await p.waitForTimeout(700);await p.screenshot({path:'out/bh1.png',clip:{x:0,y:0,width:412,height:460}});
await p.evaluate(()=>{closeSheet();S.been={};listSheet('been')});await p.waitForTimeout(600);await p.screenshot({path:'out/bh2.png',clip:{x:0,y:0,width:412,height:460}});
console.log(await p.evaluate(()=>$('lsSpin').hidden),e);await b.close()})();
