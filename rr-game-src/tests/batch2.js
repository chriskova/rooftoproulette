const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.tips.mapOpened=1;S.tips.map2=1;
 const t0=now()-20*6e4;S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:t0,endsAt:t0+36e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:[{id:'the-bristol',arrivedAt:t0+60e3,leftAt:t0+6*6e4,counted:true}],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5}};save();go('play')});
await p.waitForTimeout(800);
const dot1=await p.evaluate(()=>$('pMap').classList.contains('hasdot'));
await p.evaluate(()=>{crawlMap()});await p.waitForTimeout(800);await p.evaluate(()=>{closeSheet();document.querySelectorAll('.mf,.crawlmapov,[class*="mapov"]').forEach(x=>x.remove());renderPlay()});
const dot2=await p.evaluate(()=>$('pMap').classList.contains('hasdot'));
// end crawl dialog
await p.evaluate(()=>openMenu());await p.waitForTimeout(500);await p.click('#mEnd');await p.waitForTimeout(400);await p.screenshot({path:'out/b2-end.png'});
const dlg=await p.evaluate(()=>!!($('askDlg')&&$('askDlg').open));await p.click('#adN');
// shrink: counter -> bar
await p.evaluate(()=>nightSheet());await p.waitForTimeout(900);const h1=await p.evaluate(()=>$('sheet').getBoundingClientRect().height);
await p.click('.ngrow');await p.waitForTimeout(900);const h2=await p.evaluate(()=>$('sheet').getBoundingClientRect().height),bh=await p.evaluate(()=>$('sheetBody').getBoundingClientRect().height);
await p.screenshot({path:'out/b2-bar.png'});
const pill=await p.evaluate(()=>{S.game.started=false;save();renderPlay();return [...document.querySelectorAll('.mixline.pre .mixp')].map(x=>x.textContent.trim()).join(' | ')});
console.log({dot1,dot2,dlg,h1,h2,bh,pill},e);await b.close()})();
