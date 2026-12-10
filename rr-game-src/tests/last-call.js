// Spinning with under 10 minutes left: "Last orders" pop-up, and reaching that rooftop ends the crawl (one more bar only).
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;save();go('home')});
await p.evaluate(()=>{const t=now();S.game={id:"lc"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-54*60000,endsAt:t+6*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")});
await p.waitForTimeout(1200);
await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForTimeout(9000);
const st=await p.evaluate(()=>({lo:!!S.game.lastOrders,target:S.game.target,tag:(document.querySelector(".lotag")||{}).textContent,label:$("clockL").textContent,clock:$("clockT").textContent}));console.log('after spin',JSON.stringify(st));
await p.screenshot({path:'/tmp/lc1.png'});
await p.evaluate(()=>{if($("loOk"))$("loOk").click()});await p.waitForTimeout(500);
await p.evaluate(()=>{const v=byId(S.game.target);S.fake={lat:v.lat+.0002,lng:v.lng};logArrival(true)});await p.waitForTimeout(2000);
console.log('arrived',await p.evaluate(()=>({game:!!S.game,route:S.route,last:readH(TKEY)[0].visits.slice(-1)[0]})));
console.log('errors',e);await b.close()})();
