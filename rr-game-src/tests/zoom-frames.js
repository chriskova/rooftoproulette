// Sample the last-orders animation at set times (paused), in and out
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1,pmap:1});save();go('home')});
await p.evaluate(()=>{const t=now();S.game={id:"zf"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-58*60000,endsAt:t+2*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")});
await p.waitForTimeout(1200);
await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector(".lo-ov",{state:'attached',timeout:15000});
await p.evaluate(()=>{document.querySelectorAll('.tipb,.tip').forEach(x=>x.remove());window.__A=document.getAnimations();__A.forEach(a=>a.pause())});
const at=async(ms,name)=>{await p.evaluate(ms=>{document.getAnimations().forEach(a=>{a.pause();const d=a.effect.getTiming().delay||0;a.currentTime=ms})},ms);await p.screenshot({path:`/home/claude/mock/${name}.png`})};
for(const t of [0,120,240,380,700])await at(t,'zi-'+t);
await p.evaluate(()=>{document.getAnimations().forEach(a=>{a.currentTime=2000;a.play()})});await p.click('.lo-ov');await p.evaluate(()=>document.getAnimations().forEach(a=>a.pause()));
for(const t of [0,150,300,420])await at(t,'zo-'+t);
console.log('errors',e);await b.close()})();
