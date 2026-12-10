// Last orders runs out while you stay put (never arrive): what shows, and the crawl card result
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;save();go('home')});
await p.evaluate(()=>{const t=now();S.game={id:"le"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-58*60000,endsAt:t+2*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")});
await p.waitForTimeout(1200);
await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector(".lo-ov",{timeout:15000});await p.waitForTimeout(3500);
// jump: original clock already out, last orders 14s from now
await p.evaluate(()=>{S.tips=S.tips||{};document.querySelectorAll('.tipb,.tip').forEach(x=>x.remove())});await p.evaluate(()=>{const g=S.game,d=g.lastOrders-(now()+14000);g.endsAt-=d;g.lastOrders-=d;g.loAt-=d;save()});
const seen=[];for(let i=0;i<22;i++){seen.push(await p.evaluate(()=>({t:$("clockT")&&$("clockT").textContent,cls:$("clock")&&$("clock").className,route:S.route,ov:(document.querySelector(".lo-ov")||{}).innerText||""})));if(i==8)await p.screenshot({path:'/home/claude/mock/le-count.png'});if(i==16)await p.screenshot({path:'/home/claude/mock/le-end.png'});await p.waitForTimeout(1000)}
console.log(seen.map(x=>`${x.t} ${x.cls} ${x.route} ${x.ov.replace(/\n/g,' / ')}`).join('\n'));
console.log('rec',await p.evaluate(()=>{const r=readH(TKEY)[0];return {missed:r.missed,visits:r.visits.map(v=>[v.id,v.counted])}}));
console.log('errors',e);await b.close()})();
