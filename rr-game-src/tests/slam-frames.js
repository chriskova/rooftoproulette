// Frames of Let's go: the number slamming into the clock (real time, screenshots of the top of the screen)
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1,pmap:1});save();go('home')});
await p.evaluate(()=>{const t=now();S.game={id:"sf"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-58*60000,endsAt:t+2*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")});
await p.waitForTimeout(1200);await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector('#loGo',{timeout:15000});await p.waitForTimeout(600);
await p.evaluate(()=>document.querySelectorAll('.tipb,.tip').forEach(x=>x.remove()));
// slow everything down 8x so screenshots catch each stage
const cdp=await ctx.newCDPSession(p);await cdp.send('Animation.setPlaybackRate',{playbackRate:.125});
await p.evaluate(()=>{const o=window.setTimeout;window.setTimeout=(f,d,...a)=>o(f,(d||0)*8,...a);const D=Date.now.bind(Date),t0=D();Date.now=()=>t0+(D()-t0)/8});
await p.click('#loGo');const t0=Date.now();
for(const ms of [800,1800,3200,4400,4900,5600,7000,9500]){const w=ms-(Date.now()-t0);if(w>0)await p.waitForTimeout(w);await p.screenshot({path:`/home/claude/mock/sl-${ms}.png`,clip:{x:0,y:0,width:412,height:520}})}
console.log('errors',e);await b.close()})();
