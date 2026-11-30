const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
const t=await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.tips.mapOpened=1;S.tips.map2=1;S.own={spin:1};
 const sp=Object.keys(WMETA).find(k=>WMETA[k].spin&&!WMETA[k].multi&&!WMETA[k].seal);
 const t0=now()-20*6e4;S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:t0,endsAt:t0+36e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:[{id:'the-bristol',arrivedAt:t0+60e3,leftAt:t0+6*6e4,counted:true},{id:'hotel-sweeney-s',arrivedAt:t0+8*6e4,counted:null}],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5},wild:{text:sp,id:'hotel-sweeney-s',at:t0}};save();go('play');return sp});
await p.waitForTimeout(900);
await p.evaluate(t=>wildSpin(t),t);await p.waitForTimeout(700);
const box=await p.$('#wsBox');const bb=await box.boundingBox();
await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height*0.8);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height*0.1,{steps:5});await p.mouse.up();
const frames=[];let shot=0;for(let i=0;i<70;i++){await p.waitForTimeout(50);const f=await p.evaluate(()=>({sheet:$('sheet').open,ghost:!!document.querySelector('.punch,.flyname,.flybox'),res:(G().wild.res||[]).join()}));frames.push(f);if(f.ghost&&shot<6&&i%2==0){await p.screenshot({path:'out/b3-fly'+shot+'.png'});shot++}}
await p.screenshot({path:'out/b3-wild.png'});
console.log(t,frames.map(f=>`${f.sheet?'S':'-'}${f.ghost?'G':'-'}${f.res?'R':'-'}`).join(' '));
await p.evaluate(()=>nightSheet());await p.waitForTimeout(1000);await p.screenshot({path:'out/b3-night.png'});
await p.evaluate(()=>{closeSheet();deckSheet()});await p.waitForTimeout(500);await p.click('[data-dv="free"]');await p.waitForTimeout(500);await p.screenshot({path:'out/b3-deck.png'});
console.log(e);await b.close()})();
