const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:process.argv[3]||'light'});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
const cdp=await ctx.newCDPSession(p);await cdp.send('Animation.enable');
await cdp.send('Animation.setPlaybackRate',{playbackRate:0.25});
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.tips.mapOpened=1;S.tips.map2=1;
 const c=document.createElement('canvas');c.width=800;c.height=560;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,800,560);gr.addColorStop(0,'#c9915a');gr.addColorStop(1,'#3b4a5c');g.fillStyle=gr;g.fillRect(0,0,800,560);phMem['hotel-sweeney-s']={url:c.toDataURL(),by:'x',byUri:'#',gm:'#'};
 const t0=now()-20*6e4;S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:t0,endsAt:t0+36e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:[{id:'the-bristol',arrivedAt:t0+60e3,leftAt:t0+6*6e4,counted:true}],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5},target:'hotel-sweeney-s',targetAt:now(),wild:{text:WILDS[0],id:'hotel-sweeney-s',at:now()}};save();go('play')});

for(let i=0;i<16;i++){await p.waitForTimeout(160);await p.screenshot({path:`out/wf${String(i).padStart(2,'0')}.png`})}
console.log(e);await b.close()})();
