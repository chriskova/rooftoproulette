// Hit list / Favourites header: photo square, count, Spin this list opens R&R on the list.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.city='Sydney';S.want={};['the-bristol','hotel-sweeney-s','taylor-s-rooftop','jimmy-s-rooftop','colombian-hotel','the-glenmore'].forEach(id=>S.want[id]=1);S.fav={};
 const cols=['#7C8F9E','#A87A55','#6E8A6A','#B98760'];['the-bristol','hotel-sweeney-s','jimmy-s-rooftop','the-glenmore'].forEach((id,i)=>{const c=document.createElement('canvas');c.width=c.height=80;const g=c.getContext('2d');g.fillStyle=cols[i];g.fillRect(0,0,80,80);phMem[id]={url:c.toDataURL()}});
 window.barPhoto=()=>Promise.resolve(null);save();go('bars');listSheet('want')});
await p.waitForTimeout(700);await p.screenshot({path:'out/lh1.png'});
await p.evaluate(()=>{closeSheet();S.fav={'the-bristol':1,'hotel-sweeney-s':1};listSheet('fav')});await p.waitForTimeout(600);await p.screenshot({path:'out/lh2.png'});await p.evaluate(()=>{closeSheet();S.fav={};listSheet('fav')});await p.waitForTimeout(600);await p.screenshot({path:'out/lh3.png'});
await p.evaluate(()=>{closeSheet();listSheet('want')});await p.waitForTimeout(500);
await p.evaluate(()=>{window.firstRules=(k,h,f)=>f()});await p.click('#lsSpin');await p.waitForTimeout(400);console.log('late night:',await p.evaluate(()=>S.route+' '+($('toast')||{}).textContent));await p.evaluate(()=>{S.test=true;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));S.ff=((19-d.getHours()+24)%24)*36e5;closeSheet();listSheet('want')});await p.waitForTimeout(400);await p.click('#lsSpin');await p.waitForTimeout(800);
console.log(await p.evaluate(()=>({route:S.route,list:S.quick&&S.quick.list})));
console.log(e);await b.close()})();
