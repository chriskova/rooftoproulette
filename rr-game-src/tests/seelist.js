const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));S.ff=((19-d.getHours()+24)%24)*36e5;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';save();S.quick={step:0,from:null};go('quick')});
await p.waitForTimeout(1500);await p.click('#rrNB');await p.waitForTimeout(700);await p.screenshot({path:'out/sl.png'});
console.log(e);await b.close()})();
