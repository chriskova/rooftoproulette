// Last-orders card: Let's go (time flies into the clock) and Finish here (crawl ends with the counter deal)
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
const setup=async()=>{await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
  await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1,pmap:1});save();go('home')});
  await p.evaluate(()=>{const t=now();S.game={id:"lk"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-30*60000,leftAt:t-22*60000,counted:true},{id:"the-rook",arrivedAt:t-18*60000,leftAt:t-10*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-58*60000,endsAt:t+2*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")});
  await p.waitForTimeout(1200);await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector('#loGo',{timeout:15000});await p.waitForTimeout(700);
  await p.evaluate(()=>document.querySelectorAll('.tipb,.tip').forEach(x=>x.remove()))};
await setup();await p.screenshot({path:'/home/claude/mock/Last orders card.png'});
console.log('card',await p.evaluate(()=>document.querySelector('.locard').innerText.replace(/\n/g,' / ')));
await p.click('#loGo');await p.waitForTimeout(250);await p.screenshot({path:'/home/claude/mock/lo-fly.png'});await p.waitForTimeout(1600);
console.log('go',await p.evaluate(()=>({ov:!!document.querySelector('.lojpx'),clock:$("clockT").textContent,label:$("clockL").textContent})));
await p.screenshot({path:'/home/claude/mock/lo-after2.png'});
await setup();await p.click('#loEnd');await p.waitForTimeout(700);
console.log('finish',await p.evaluate(()=>({route:S.route,deal:!!document.querySelector('.endctr'),rec:(()=>{const r=readH(TKEY)[0];return {missed:r.missed,n:r.visits.filter(v=>v.counted===true).length}})()})));
await p.waitForTimeout(500);await p.screenshot({path:'/home/claude/mock/lo-finish.png'});
console.log('errors',e);await b.close()})();
