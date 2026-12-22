const {chromium,devices}=require('playwright');const CL='fakecloud=http://127.0.0.1:8787';let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'PASS ':'FAIL ')+n+(x!==undefined?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch();
const mk=async(name)=>{const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());const p=await c.newPage();p.on('pageerror',x=>{bad++;console.log(name,'ERR',x.message)});const uid='u'+Math.random().toString(36).slice(2,8);await p.addInitScript(([n,u])=>{sessionStorage.setItem('rrfake-name',n);sessionStorage.setItem('rrfake-uid',u)},[name,uid]);   // fixed id: a reload under load can lose it
 await p.goto('file://'+process.argv[2]+'?test&'+CL);await p.waitForTimeout(700);await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.tips={cam:1,map2:1};S.testLive=true;save();go('home')});return p};
const A=await mk('Chris Kova'),B=await mk('Brad Pitt');await B.evaluate(async()=>{const x=await cloud();await x.google()});const bu=await B.evaluate(()=>ME.uid),up=()=>B.evaluate(()=>!!($('sheet').open&&$('icJoin')));
const host=()=>A.evaluate(async bu=>{const x=await cloud();await x.google();await x.set('users/'+ME.uid,{mates:{[bu]:{n:'Brad P',t:Date.now()}}},true);S.game={id:"g"+Date.now(),mode:"rush",len:60,visits:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:2,cz:{type:"me",r:2},areas:["CBD"],city:"Sydney",started:false,test:false,jpAt:9};save();go('play');await liveInvite()},bu);
await host();await A.waitForTimeout(1500);
// something else is open on Brad's phone as it arrives
await B.evaluate(()=>sheet('<h3>Busy</h3>'));await A.click('[data-mu]');await B.waitForTimeout(1500);ok('waits behind another pop-up',!(await up()));await B.evaluate(()=>closeSheet());await B.waitForTimeout(900);ok('then comes up',await up());
await B.mouse.click(200,60);await B.waitForTimeout(400);ok('stray tap leaves it up',await up());
await B.waitForTimeout(45000);ok('still up after 45s',await up());
await B.evaluate(()=>closeSheet());await B.waitForTimeout(600);ok('swiped away: banner stays',await B.evaluate(()=>!$('homeLive').hidden)&&!(await up()));await B.screenshot({path:'/tmp/f-banner.png'});
await B.reload();await B.waitForTimeout(3500);ok('app reopened: card back',await up());await B.evaluate(async()=>{const x=await cloud();await x.google()});await B.waitForTimeout(900);
await B.click('#icNo');await B.waitForTimeout(1500);ok('Not now clears it',!(await up())&&await B.evaluate(()=>$('homeLive').hidden));
await A.click('[data-mu]');await B.waitForTimeout(1800);ok('inviting again works',await up());
await B.click('#icJoin');await B.waitForTimeout(2500);ok('joins',await B.evaluate(()=>!!S.follow&&!!fv));ok('host sees them',await A.evaluate(()=>memN(liveDoc))===1);
await B.evaluate(()=>{leaveFollow();go('home')});await B.waitForTimeout(1000);ok('leaving sticks',await A.evaluate(()=>memN(liveDoc))===0);
await A.evaluate(()=>{closeSheet();liveInvite()});await A.waitForTimeout(1500);await A.click('[data-mu]');await B.waitForTimeout(1800);ok('invited after leaving',await up());
await A.evaluate(()=>{closeSheet();endGame(now())});await B.waitForTimeout(2000);ok('crawl called off: invite goes',!(await up())&&await B.evaluate(()=>!S.liveInv));
console.log(bad?bad+' PROBLEMS':'ALL GOOD');await b.close()})();
