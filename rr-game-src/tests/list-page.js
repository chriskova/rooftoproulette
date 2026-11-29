// List pages: slide in, Add rooftops pulls the picker up over the page, Done drops it with the list updated; back closes.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.test=true;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));S.ff=((19-d.getHours()+24)%24)*36e5;S.fake={lat:-33.8688,lng:151.2093};
 S.city='Sydney';S.want={};['the-bristol','hotel-sweeney-s','taylor-s-rooftop','jimmy-s-rooftop'].forEach((id,i)=>S.want[id]=Date.now()-i*1e6);S.nfu={'untied':1};window.barPhoto=()=>Promise.resolve(null);save();go('bars')});
await p.waitForTimeout(400);
await p.click('[data-l="want"]');await p.waitForTimeout(500);await p.screenshot({path:'out/lp1.png'});
await p.click('#lsAdd');await p.waitForTimeout(250);await p.screenshot({path:'out/lp2.png'});
await p.click('#lsItems [data-t]:not(:has(.pl.on))');await p.waitForTimeout(200);
const behind=await p.evaluate(()=>document.querySelectorAll('#lpItems [data-m]').length);
await p.click('#lsDone');await p.waitForTimeout(400);
const after=await p.evaluate(()=>({rows:document.querySelectorAll('#lpItems [data-m]').length,sheet:$('sheet').open}));
await p.click('#lpItems [data-m]');await p.waitForTimeout(400);const card=await p.evaluate(()=>$('sheet').open);
await p.evaluate(()=>closeSheet());await p.waitForTimeout(300);
await p.click('#lpBack');await p.waitForTimeout(400);const gone=await p.evaluate(()=>!$('lsPage'));
await p.click('[data-l="nfu"]');await p.waitForTimeout(500);await p.screenshot({path:'out/lp3.png'});
console.log({behind,after,card,gone},e);await b.close()})();
