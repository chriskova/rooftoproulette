const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.tips.mapOpened=1;S.tips.map2=1;
 const t0=now()-20*6e4;S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:t0,endsAt:t0+36e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:[{id:'the-bristol',arrivedAt:t0+60e3,leftAt:t0+6*6e4,counted:true}],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5},target:'hotel-sweeney-s',targetAt:now(),wild:{text:WILDS[0],id:'hotel-sweeney-s',at:now()}};save();go('play');dealWild(0)});
for(let i=0;i<10;i++){await p.waitForTimeout(90);await p.screenshot({path:`out/wl${i}.png`,clip:{x:0,y:250,width:412,height:450}})}
console.log(e);await b.close()})();
