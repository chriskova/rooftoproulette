// Phones changing hands: photos kept on a hand-over; the host's phone dies, a friend takes over and ends it; the dead
// phone comes back after the end and gets the full crawl as its own (bar of the day prompt), not a partial copy.
const {chromium,devices}=require('playwright');
const CL='fakecloud=http://127.0.0.1:8787';
(async()=>{const b=await chromium.launch();const e=[];
const mk=async(name)=>{const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await c.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  const p=await c.newPage();p.on('pageerror',x=>e.push(name+': '+x.message+' @ '+String(x.stack||'').split('\n').slice(1,3).join(' ')));await p.goto('file://'+process.argv[2]+'?test&'+CL);await p.waitForTimeout(600);
  await p.evaluate(n=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.tips=Object.assign(S.tips||{},{cam:1,map2:1});S.myName=n;S.testLive=true;save();go('home')},name);return {p,c}};
const {p:A,c:AC}=await mk('Chris'),{p:B}=await mk('Brad');
await A.evaluate(()=>{S.game={id:"g1",mode:"rush",len:60,visits:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:2,cz:{type:"me",r:2},areas:["CBD"],city:"Sydney",started:true,startedAt:now()-20*60000,endsAt:now()+40*60000,test:false,jpAt:9,photos:["data:image/jpeg;base64,AAAA"]};
  S.game.visits.push({id:"the-glenmore",arrivedAt:now()-12*60000,leftAt:now()-4*60000,counted:true});S.game.target="the-mercantile";S.game.targetAt=now()-3*60000;S.game.targetFrom={lat:-33.8688,lng:151.2093};save();go("play")});
await A.waitForTimeout(500);await A.click('#pPile');await A.waitForTimeout(800);await A.click('#siG');await A.waitForTimeout(2500);
const id=await A.evaluate(()=>S.game.live);await A.evaluate(()=>closeSheet());
await B.evaluate(id=>followLive(id,true),id);await B.waitForTimeout(3000);
await A.evaluate(()=>{S.game.visits.push({id:"the-mercantile",arrivedAt:now()-3*60000,leftAt:null});S.game.target=null;save();liveSync(true)});await A.waitForTimeout(1200);
// Chris's phone dies: it stops syncing and answering
await A.evaluate(async()=>{window.liveSync=()=>{};window.hostAway=()=>{};const C=await cloud();await C.set('live/'+S.game.live,{beat:Date.now()-4*60000},true)});
await A.evaluate(()=>{liveDetach()});
await B.waitForTimeout(1500);await B.evaluate(()=>takeOver());await B.waitForTimeout(5000);
console.log('Brad has it',await B.evaluate(()=>!!(S.game&&S.game.live)),'turn left over',await B.evaluate(()=>!!(S.game&&S.game.turn)));
await B.evaluate(()=>{const g=S.game;const a=atVisit();if(a){a.leftAt=now()-60000;a.counted=true}g.visits.push({id:"the-tilbury",arrivedAt:now()-30000,leftAt:null});save();endGame(now())});await B.waitForTimeout(3000);
console.log('Brad copy',await B.evaluate(()=>JSON.stringify({f:H[0].followed,n:H[0].visits.length,w:H[0].bodWait})));
// Chris's phone comes back: its own clock says the crawl's over
await A.evaluate(()=>{S.game.endsAt=now()-1000;save();endGame(now())});await A.waitForTimeout(6000);
console.log('Chris tab',await A.evaluate(()=>JSON.stringify(H.filter(r=>r.liveId||r.live).map(r=>({id:r.id,f:r.followed,own:r.ownMeta,n:r.visits.length,ph:(r.photos||[]).length,photo:!!r.photo,bod:r.bodDone})))),'route',await A.evaluate(()=>S.route));
await A.screenshot({path:'/tmp/ho-chris.png'});
console.log('errors',e.slice(0,6));await b.close()})();
