// Guest spins: host passes the spin, the friend spins on their phone, it lands on the host's crawl; the crawl
// stays the starter's (bar of the day, name) even when it ended on someone else's phone.
const {chromium,devices}=require('playwright');
const CL='fakecloud=http://127.0.0.1:8787';
(async()=>{const b=await chromium.launch();const e=[];
const mk=async(name,dark)=>{const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:dark?'dark':'light'});await c.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  const p=await c.newPage();p.on('pageerror',x=>e.push(name+': '+x.message+' @ '+String(x.stack||'').split('\n').slice(1,3).join(' ')));await p.goto('file://'+process.argv[2]+'?test&'+CL);await p.waitForTimeout(600);
  await p.evaluate(n=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.tips=Object.assign(S.tips||{},{cam:1,map2:1});S.myName=n;S.testLive=true;save();go('home')},name);return p};
const A=await mk('Chris'),B=await mk('Brad'),C=await mk('Sam');
await A.evaluate(()=>{S.game={id:"g1",mode:"rush",len:60,visits:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:2,cz:{type:"me",r:2},areas:["CBD"],city:"Sydney",started:true,startedAt:now()-20*60000,endsAt:now()+40*60000,test:false,jpAt:9};
  S.game.visits.push({id:"the-glenmore",arrivedAt:now()-12*60000,leftAt:null,_ans:true});save();go("play")});
await A.waitForTimeout(500);await A.click('#pPile');await A.waitForTimeout(800);await A.click('#siG');await A.waitForTimeout(2500);
const id=await A.evaluate(()=>S.game.live);await A.evaluate(()=>closeSheet());console.log('owner on doc',await A.evaluate(()=>liveDoc.owner===ME.uid));
await B.evaluate(id=>followLive(id,true),id);await C.evaluate(id=>followLive(id,true),id);await B.waitForTimeout(3000);
await A.evaluate(()=>{S.game.reelOpen=true;save();renderPlay()});await A.waitForTimeout(800);
console.log('who row:',await A.evaluate(()=>$('whoSpin')&&!$('whoSpin').hidden&&$('whoSpin').textContent));
await A.screenshot({path:'/tmp/gs-host-row.png'});
// shuffle
await A.evaluate(()=>{S.game.spunBy={[ME.uid]:1};save()});await A.click('#wsShuf');await A.waitForTimeout(3500);
const tu=await A.evaluate(()=>S.game.turn&&S.game.turn.n);console.log('shuffle landed on',tu);
await A.screenshot({path:'/tmp/gs-host-wait.png'});
const G_=tu==='Brad'?B:C, O=tu==='Brad'?C:B;await G_.waitForTimeout(1500);
console.log('guest sheet:',await G_.evaluate(()=>$("sheet").open&&document.querySelector('#sheetBody h3').textContent));
await G_.screenshot({path:'/tmp/gs-guest.png'});
console.log('host flick blocked:',await A.evaluate(()=>doSpin()));
// spin by tapping the reel via its release: simulate a flick
const bx=await G_.$('#gsReel');const bb=await bx.boundingBox();await G_.mouse.move(bb.x+bb.width/2,bb.y+bb.height*0.75);await G_.mouse.down();await G_.mouse.move(bb.x+bb.width/2,bb.y+bb.height*0.2,{steps:4});await G_.mouse.up();
await A.waitForTimeout(9000);
console.log('host target after guest spin:',await A.evaluate(()=>S.game.target),' spunBy',await A.evaluate(()=>JSON.stringify(S.game.spunBy)),' turn',await A.evaluate(()=>!!S.game.turn));
// arrive, then pass to the other one, who says not now
await A.evaluate(()=>{const g=S.game;g.visits[0].leftAt=now()-3*60000;g.visits[0].counted=true;g.visits.push({id:g.target,arrivedAt:now()-5*60000,leftAt:null,_ans:true});g.target=null;g.reelOpen=true;save();renderPlay();liveSync(true)});await A.waitForTimeout(1500);
const ou=await O.evaluate(()=>ME.uid);await A.evaluate(u=>passTurn(u),ou);await O.waitForTimeout(2000);await O.click('#gsNo');await A.waitForTimeout(2000);
console.log('after not now: turn',await A.evaluate(()=>!!S.game.turn),'toast',await A.evaluate(()=>$('toast')&&$('toast').textContent));
// full hand-over to Brad, Brad ends it
const bu=await B.evaluate(()=>ME.uid);await A.evaluate(u=>giveSpinTo(u),bu);await A.waitForTimeout(3000);
console.log('Brad hosts',await B.evaluate(()=>!!(S.game&&S.game.live)));
await B.evaluate(()=>{S.game.visits[1].leftAt=now()-60000;S.game.visits[1].counted=true;save();endGame(now())});await B.waitForTimeout(3000);
console.log('Brad record followed=',await B.evaluate(()=>H[0].followed),' bodWait',await B.evaluate(()=>H[0].bodWait));
await B.screenshot({path:'/tmp/gs-brad-end.png'});
await A.waitForTimeout(2500);
console.log('Chris record',await A.evaluate(()=>{const r=H.find(x=>x.liveId);return JSON.stringify({followed:r.followed,own:r.ownMeta,bodDone:r.bodDone,n:r.visits.length})}));
await A.evaluate(()=>{const r=H.find(x=>x.liveId);S.endId=r.id;go('end')});await A.waitForTimeout(1500);
await A.screenshot({path:'/tmp/gs-chris-end.png'});
await A.evaluate(()=>{const r=H.find(x=>x.liveId);r.barOfDay=r.visits[0].id;r.bodDone=true;r.title="Saturday";saveH();liveMeta(r)});await A.waitForTimeout(2500);
await B.evaluate(()=>{metaAt=0;followMetaPull()});await C.evaluate(()=>{metaAt=0;followMetaPull()});await B.waitForTimeout(2500);
console.log('Brad got',await B.evaluate(()=>JSON.stringify({bod:H[0].barOfDay,t:H[0].title,w:H[0].bodWait})),' Sam got',await C.evaluate(()=>{const r=H.find(x=>x.liveId);return r&&JSON.stringify({bod:r.barOfDay,t:r.title,f:r.followed})}));
console.log('errors',e.slice(0,5));await b.close()})();
