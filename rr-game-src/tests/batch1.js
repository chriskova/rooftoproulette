const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));S.ff=((19-d.getHours()+24)%24)*36e5;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';save();startDemo&&0});
// a timed crawl from the demo-style setup: use test helper to start a real game
await p.evaluate(()=>{const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:null,endsAt:null,started:false,startPos:st,center:st,areas:['Sydney CBD'],visits:[],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5}};save();go('play')});
await p.waitForTimeout(800);
const pill=await p.evaluate(()=>{const z=document.querySelector('.mixp .zt');return z?z.textContent:null});
await p.screenshot({path:'out/b1-pills.png',clip:{x:0,y:0,width:412,height:300}});
// a started crawl with visits, wildcard and jackpot
await p.evaluate(()=>{const g=S.game,t0=now()-20*6e4;g.started=true;g.startedAt=t0;g.endsAt=t0+36e5;
 g.visits=[{id:'the-bristol',arrivedAt:t0+60e3,leftAt:t0+6*6e4,counted:true},{id:'hotel-sweeney-s',arrivedAt:t0+9*6e4,leftAt:t0+15*6e4,counted:true},{id:'taylor-s-rooftop',arrivedAt:t0+18*6e4,counted:null}];
 g.wlog=[{t:Object.keys(WMETA)[0],id:'hotel-sweeney-s',at:t0}];g.jp={k:JACKPOTS[0].k,leg:1,at:t0};save();go('play')});
await p.waitForTimeout(500);
await p.evaluate(()=>nightSheet());await p.waitForTimeout(1200);await p.screenshot({path:'out/b1-night.png'});
await p.evaluate(()=>{closeSheet();openMenu()});await p.waitForTimeout(700);await p.screenshot({path:'out/b1-menu.png'});
console.log({pill},e);await b.close()})();
