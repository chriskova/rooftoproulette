// Frames of the last-orders zoom and the end-of-crawl counter deal
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
const setup=async(left,vis)=>{await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
  await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1});save();go('home')});
  await p.evaluate(([left,vis])=>{const t=now();S.game={id:"ea"+t,mode:"rush",len:60,visits:vis.map((id,i)=>({id,arrivedAt:t-(40-i*12)*60000,leftAt:i<vis.length-1?t-(32-i*12)*60000:undefined,counted:i<vis.length-1?true:null})),skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-60*60000+left,endsAt:t+left,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")},[left,vis]);
  await p.waitForTimeout(1200);await p.evaluate(()=>document.querySelectorAll('.tipb,.tip').forEach(x=>x.remove()))};
const shots=async(pre,ts)=>{let last=0;for(const t of ts){await p.waitForTimeout(t-last);last=t;await p.screenshot({path:`/home/claude/mock/${pre}-${t}.png`})}};
// last orders zoom
await setup(2*60000,["the-glenmore","panorama-bar"]);await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForSelector(".lo-ov",{timeout:15000});
await shots('zoom',[60,200,450,1500,2700,2850,3200]);
// time's up with 4 rooftops
await setup(2500,["the-glenmore","panorama-bar","the-rook","babylon-rooftop"]);await p.waitForSelector(".endctr",{timeout:8000});
await shots('deal',[150,500,800,1100,1700]);
console.log('end',await p.evaluate(()=>({route:S.route,ctr:!!document.querySelector('.endctr'),fly:document.querySelectorAll('.endfly').length,tiles:document.querySelectorAll('#v-end .bodt').length})));
console.log('errors',e);await b.close()})();
