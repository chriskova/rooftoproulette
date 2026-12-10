// Test menu: "2 min left" then spin -> last orders; "15 sec left" -> countdown and the counter deal
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.safeOK=1;S.tips=Object.assign(S.tips||{},{night:1,crawlmap:1,map:1,pmap:1});save();go('home')});
await p.evaluate(()=>{const t=now();S.game={id:"tj"+t,mode:"rush",len:60,visits:[{id:"the-glenmore",arrivedAt:t-20*60000,leftAt:t-12*60000,counted:true},{id:"panorama-bar",arrivedAt:t-8*60000,counted:null}],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:1,cz:{type:"me",r:1},areas:["CBD"],city:"Sydney",started:true,startedAt:t-25*60000,endsAt:t+35*60000,target:null,test:true,jp:{claimed:true},jpAt:99};S.fake={lat:-33.8688,lng:151.2093};save();go("play")});
await p.waitForTimeout(1200);
const tap=async l=>{await p.click('#testFab');await p.waitForTimeout(500);await p.screenshot({path:'/home/claude/mock/test-menu.png'});await p.click(`[data-cl="${l}"]`);await p.waitForTimeout(800)};
await tap(120);console.log('after 2 min',await p.evaluate(()=>$("clockT").textContent));
await p.evaluate(()=>{const a=atVisit();if(a){a._ans=true}doSpin(true)});await p.waitForTimeout(9000);
console.log('spun',await p.evaluate(()=>({lo:!!S.game.lastOrders,clock:$("clockT").textContent})));
await tap(15);console.log('after 15s',await p.evaluate(()=>$("clockT").textContent));
await p.waitForSelector('.endctr',{timeout:25000});console.log('deal playing',await p.evaluate(()=>S.route));
console.log('errors',e);await b.close()})();
