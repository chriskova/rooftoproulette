// Last orders: Stay here (clock carries on, ends normally at zero), and the one free re-spin (never lowers the clock)
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
const setup=async(left)=>{await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
  await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1,pmap:1});save();go('home')});
  await p.evaluate(left=>{const t=now();S.game={id:"rs"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-30*60000,leftAt:t-22*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-60*60000+left,endsAt:t+left,target:null,test:true,jp:{claimed:true},jpAt:99,freeSkips:0};S.fake={lat:-33.8688,lng:151.2093};save();go("play")},left);
  await p.waitForTimeout(1200);await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector('#loGo',{timeout:15000});await p.waitForTimeout(400)};
// Stay here
await setup(20000);await p.click('#loStay');await p.waitForTimeout(600);
console.log('stay',await p.evaluate(()=>({lo:S.game.lastOrders,target:S.game.target,label:$("clockL").textContent,clock:$("clockT").textContent})));
await p.waitForSelector('.endctr',{timeout:30000});console.log('stay ends',await p.evaluate(()=>({route:S.route,n:readH(TKEY)[0].visits.filter(v=>v.counted===true).length,missed:readH(TKEY)[0].missed})));
// Add, then the free re-spin (several tries to see both closer and further)
for(let k=0;k<3;k++){await setup(2*60000);await p.click('#loGo');await p.waitForTimeout(1800);
  const a=await p.evaluate(()=>({lo:S.game.lastOrders,link:($("skipBtn")||{}).textContent,t:S.game.target}));
  await p.click('#skipBtn');await p.waitForTimeout(400);await p.click('#sY');await p.waitForTimeout(600);
  await p.evaluate(()=>doSpin(true));await p.waitForTimeout(9500);
  const bb=await p.evaluate(()=>({lo:S.game.lastOrders,t:S.game.target,link:!!$("skipBtn"),card:!!document.querySelector('.lojpx'),tag:(document.querySelector('.lotag')||{}).textContent,clock:$("clockT").textContent,label:$("clockL").textContent}));
  console.log('respin',k,JSON.stringify({before:a.link,newTarget:bb.t!==a.t,notLower:bb.lo>=a.lo,added:Math.round((bb.lo-a.lo)/60000),link:bb.link,card:bb.card,tag:bb.tag,clock:bb.clock,label:bb.label}))}
console.log('errors',e);await b.close()})();
