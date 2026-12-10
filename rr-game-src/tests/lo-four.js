// 4 minutes left, bar about 4 minutes away: last orders (getting off the rooftop takes time too)
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
for(const left of [4,8,12]){await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;save();go('home')});
await p.evaluate(left=>{const t=now();S.game={id:"lf"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-60*60000+left*60000,endsAt:t+left*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")},left);
await p.waitForTimeout(1200);await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForTimeout(9000);
console.log(left+' min left',JSON.stringify(await p.evaluate(()=>{const g=S.game,v=byId(g.target);return {walk:walkMin(g.targetFrom,v),lo:!!g.lastOrders,add:g.loAdd/60000||0,clock:$("clockT").textContent}})))}
console.log('errors',e);await b.close()})();
