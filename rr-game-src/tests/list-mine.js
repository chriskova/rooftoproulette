// Lists show only your rooftops; Add rooftops opens the picker; swipe removes with undo.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.test=true;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));S.ff=((19-d.getHours()+24)%24)*36e5;S.fake={lat:-33.8688,lng:151.2093};
 S.city='Sydney';S.want={};['the-bristol','hotel-sweeney-s','taylor-s-rooftop','jimmy-s-rooftop','colombian-hotel','the-glenmore','martinez'].filter(id=>byId(id)).forEach(id=>S.want[id]=1);window.barPhoto=()=>Promise.resolve(null);save();go('bars');listSheet('want')});
await p.waitForTimeout(700);await p.screenshot({path:'out/lm1.png'});
const n1=await p.evaluate(()=>document.querySelectorAll('#lsItems [data-m]').length);
await p.click('#lsAdd');await p.waitForTimeout(400);await p.screenshot({path:'out/lm2.png'});
const n2=await p.evaluate(()=>document.querySelectorAll('#lsItems [data-t]').length);
await p.click('#lsItems [data-t]:not(:has(.pl.on))');await p.waitForTimeout(200);
await p.click('#lsDone');await p.waitForTimeout(400);
const n3=await p.evaluate(()=>document.querySelectorAll('#lsItems [data-m]').length);
await p.evaluate(()=>{closeSheet();S.want={};listSheet('want')});await p.waitForTimeout(500);await p.screenshot({path:'out/lm3.png'});
console.log({mine:n1,picker:n2,afterAdd:n3},e);await b.close()})();
