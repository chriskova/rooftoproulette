// Last orders re-spins: normal rules (free if left, else -2 min off the last-orders clock), only lands within reach,
// greyed out with a toast when nothing's in reach. Plus Stay here.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
const setup=async(left,free)=>{await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
  await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1,pmap:1});save();go('home')});
  await p.evaluate(([left,free])=>{const t=now();S.game={id:"rs"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-30*60000,leftAt:t-22*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-60*60000+left,endsAt:t+left,target:null,test:true,jp:{claimed:true},jpAt:99,freeSkips:free};S.fake={lat:-33.8688,lng:151.2093};save();go("play")},[left,free]);
  await p.waitForTimeout(1200);await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector('#loGo',{timeout:15000});await p.waitForTimeout(400)};
await setup(20000,0);await p.click('#loStay');await p.waitForTimeout(600);
console.log('stay',await p.evaluate(()=>({lo:S.game.lastOrders,target:S.game.target,label:$("clockL").textContent})));
for(const free of [1,0]){await setup(2*60000,free);await p.click('#loGo');await p.waitForTimeout(1800);
  const a=await p.evaluate(()=>({lo:S.game.lastOrders,link:$("skipBtn").textContent,off:$("skipBtn").classList.contains("off"),t:S.game.target}));
  if(a.off){await p.click('#skipBtn');await p.waitForTimeout(400);console.log(free?'free':'paid','greyed',a.link,'toast:',await p.evaluate(()=>(document.querySelector('.toast')||{}).textContent));continue}
  await p.click('#skipBtn');await p.waitForTimeout(400);await p.click('#sY');await p.waitForTimeout(600);await p.evaluate(()=>doSpin(true));await p.waitForTimeout(9500);
  const bb=await p.evaluate(()=>{const g=S.game,v=byId(g.target);return {lo:g.lastOrders,t:g.target,need:(walkMin(fromPoint(),v)+LO_EXIT)*60000,left:g.lastOrders-now(),card:!!document.querySelector('.lojpx'),link:($("skipBtn")||{}).textContent}});
  console.log(free?'free':'paid',JSON.stringify({link:a.link,newBar:bb.t!==a.t,clockChange:Math.round((bb.lo-a.lo)/60000),inReach:bb.need<=bb.left,card:bb.card,after:bb.link}))}
console.log('errors',e);await b.close()})();
