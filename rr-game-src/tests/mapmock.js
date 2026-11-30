const {chromium,devices}=require('playwright');
const CSS=``;
(async()=>{const b=await chromium.launch();
for(const scheme of ['dark','light'])for(const mock of [0]){
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:scheme,timezoneId:'Australia/Sydney'});const p=await ctx.newPage();
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
if(mock)await p.addStyleTag({content:CSS});
await p.evaluate(()=>{{const d=new Date();d.setHours(20,0,0,0);S.ff=d-Date.now()}S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.tips.mapOpened=1;S.tips.map2=1;
 const t0=now()-60*6e4;const ids=inCircle(st,.5).map(v=>v.id).filter(x=>x!=='hotel-sweeney-s').slice(0,3);
 S.game={id:'g1',city:'Sydney',mode:'rush',len:120,radius:.5,startedAt:t0,endsAt:t0+72e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:ids.map((id,i)=>({id,arrivedAt:t0+(i*15+1)*6e4,leftAt:t0+(i*15+10)*6e4,counted:true})),trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5},target:'hotel-sweeney-s',targetAt:now()};save();go('play')});
await p.waitForTimeout(800);await p.click('#pMap');await p.waitForTimeout(2200);
await p.evaluate(m=>{document.body.classList.add('v'+m);document.querySelectorAll('.npin').forEach(x=>{x.style.setProperty('--x','1')})},mock);
await p.evaluate(()=>document.getAnimations().forEach(a=>{if(a.animationName==='npulse')a.pause(),a.currentTime=300}));await p.waitForTimeout(100);await p.waitForTimeout(200);
await p.screenshot({path:`out/mk-${scheme}-${mock}.png`});await ctx.close()}
await b.close()})();
