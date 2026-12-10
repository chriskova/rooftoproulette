// Last orders: only when the spun rooftop is further than the clock allows. Tops up to the walk + 2 min, arriving ends
// the crawl with the "Made it" finale. Also: time running out at a bar gets the "Time's up" finale.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
const setup=async(left)=>{await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
  await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=S.tips||{};save();go('home')});
  await p.evaluate(left=>{const t=now();S.game={id:"lc"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-60*60000+left,endsAt:t+left,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")},left);
  await p.waitForTimeout(1200)};
const spin=async()=>{await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForTimeout(8200)};
const state=()=>p.evaluate(()=>{const g=S.game,v=g&&g.target&&byId(g.target);return {lo:!!(g&&g.lastOrders),add:g&&g.loAdd/60000,walk:v?walkMin(g.targetFrom,v):null,left:g?Math.round((g.endsAt-now())/1000):null,ov:(document.querySelector(".lo-ov")||{}).innerText,tag:(document.querySelector(".lotag")||{}).textContent,label:$("clockL").textContent,clock:$("clockT").textContent}});
// A: 9 minutes left, plenty close by: no last orders
await setup(9*60000);await spin();console.log('A 9 min',JSON.stringify(await state()));
// B: 2 minutes left: nothing that close, so last orders
await setup(2*60000);await spin();const sB=await state();console.log('B 2 min (moment)',JSON.stringify(sB));
await p.screenshot({path:'/home/claude/mock/lc-moment.png'});
await p.waitForTimeout(3600);console.log('B after',JSON.stringify(await state()));await p.screenshot({path:'/home/claude/mock/lc-after.png'});
await p.evaluate(()=>{const v=byId(S.game.target);S.fake={lat:v.lat+.0002,lng:v.lng};logArrival(true)});await p.waitForTimeout(900);
console.log('B arrived',await p.evaluate(()=>({game:!!S.game,route:S.route,ov:(document.querySelector(".lo-ov")||{}).innerText})));
await p.screenshot({path:'/home/claude/mock/lc-made.png'});await p.waitForTimeout(3500);
console.log('B card',await p.evaluate(()=>({route:S.route,ov:!!document.querySelector(".lo-ov")})));
// C: time runs out while at a bar
await setup(4000);await p.waitForTimeout(5500);
console.log('C time up',await p.evaluate(()=>({route:S.route,ov:(document.querySelector(".lo-ov")||{}).innerText})));
await p.screenshot({path:'/home/claude/mock/lc-timeup.png'});
console.log('errors',e);await b.close()})();
