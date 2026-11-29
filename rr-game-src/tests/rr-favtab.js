const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
for(const hr of [10,19]){
await p.evaluate(hr=>{S.onboarded=true;S.safeOK=true;S.test=true;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));S.ff=((hr-d.getHours()+24)%24)*36e5;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';
 S.fav={'the-bristol':Date.now(),'hotel-sweeney-s':Date.now(),'taylor-s-rooftop':Date.now()};S.want={'jimmy-s-rooftop':Date.now()};save();S.quick={step:0,from:null};go('quick')},hr);
await p.waitForTimeout(1500);
const tabs=await p.evaluate(()=>[...document.querySelectorAll('.fstabs [data-k]')].map(x=>x.textContent.trim()));
await p.click('.fstabs [data-k="fav"]');await p.waitForTimeout(700);
const fav=await p.evaluate(()=>({btn:$('qGo').textContent,dis:$('qGo').disabled}));
await p.click('.fstabs [data-k="want"]');await p.waitForTimeout(700);
const want=await p.evaluate(()=>({btn:$('qGo').textContent,dis:$('qGo').disabled}));
await p.screenshot({path:`out/rrf-${hr}.png`});
console.log(hr,tabs,fav,want);await p.evaluate(()=>{S.quick=null;go('home')})}
console.log(e);await b.close()})();
