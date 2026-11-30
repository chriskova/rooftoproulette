const {chromium,devices}=require('playwright');const fs=require('fs');
const LOGO=fs.readFileSync('out/npin-lt.txt','utf8');
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark'])for(const v of ['and','ios']){const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:scheme});const p=await ctx.newPage();
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;
 const t0=now()-20*6e4;S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:t0,endsAt:t0+36e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:[],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5},target:'hotel-sweeney-s',targetAt:now()};save();go('home')});
await p.waitForTimeout(900);
if(v==='ios')await p.evaluate(()=>document.documentElement.classList.add('ios'));
await p.evaluate(()=>toast('<span>Rooftop removed from your hit list</span><button type=button>Undo</button>',60000));await p.waitForTimeout(700);
await p.screenshot({path:`out/toast-${scheme}-${v}.png`});await ctx.close()}
await b.close()})();
