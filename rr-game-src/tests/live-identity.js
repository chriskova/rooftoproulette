const {chromium,devices}=require('playwright');const CL='fakecloud=http://127.0.0.1:8787';let bad=0;
const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'PASS ':'FAIL ')+n+(x!==undefined?'  ['+x+']':''))};
(async()=>{const b=await chromium.launch();
const mk=async(name,dark)=>{const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:dark?'dark':'light'});await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());const p=await c.newPage();p.on('pageerror',x=>{bad++;console.log(name,'ERR',x.message,String(x.stack).split('\n')[1])});await p.addInitScript(n=>sessionStorage.setItem('rrfake-name',n),name);
 await p.goto('file://'+process.argv[2]+'?test&'+CL);await p.waitForTimeout(700);await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.tips={cam:1,map2:1,night:1};S.testLive=true;S.sound=false;save();go('home')});await p.waitForTimeout(1500);return p};
const w=(p,ms)=>p.waitForTimeout(ms),shot=(p,n)=>p.screenshot({path:'/tmp/f-'+n+'.png'});
const h3=p=>p.evaluate(()=>$('sheet').open&&(document.querySelector('#sheetBody h3')||{}).textContent);
const A=await mk('Chris Kova'),B=await mk('Brad Pitt'),C=await mk('Sam Kerr',1);
await A.evaluate(async()=>{const x=await cloud();await x.google();S.game={id:"g1",mode:"rush",len:60,visits:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:3,cz:{type:"me",r:3},areas:["CBD"],city:"Sydney",started:true,startedAt:now()-20*60000,endsAt:now()+40*60000,test:false,jpAt:9};S.fake={lat:-33.8688,lng:151.2093};S.game.visits.push({id:"the-glenmore",arrivedAt:now()-12*60000,leftAt:null,_ans:true,counted:true});save();go('play');await startLive()});await w(A,1200);
const id=await A.evaluate(()=>S.game.live);
// 1 guest joins via prompt, then signs in mid-crawl (same uid)
await B.evaluate(id=>{followLive(id)},id);await w(B,500);ok('join asks to sign in',await h3(B)==='Join the crawl',await h3(B));await shot(B,'join');
await B.click('#jnGuest');await w(B,500);await B.fill('#nmIn','Big Dog');await shot(B,'name');await B.click('#nmOk');const t0=Date.now();
await B.waitForFunction(()=>fv&&/Brad|Chris/.test($('fvWho').textContent)&&liveDoc);console.log('follow screen filled in',Date.now()-t0,'ms');await w(B,1500);
ok('guest on crawl',await A.evaluate(()=>Object.values(liveDoc.members).map(m=>m.n).join())==='Big Dog');
await B.evaluate(async()=>{const x=await cloud();await x.google()});await w(B,2500);
ok('name updates after signing in',await A.evaluate(()=>Object.values(liveDoc.members).map(m=>m.n).join())==='Brad Pitt',await A.evaluate(()=>JSON.stringify(liveDoc.members)));
await B.evaluate(()=>{localStorage.setItem(PIC_KEY+ME.uid,'data:image/gif;base64,R0lGODlhAQABAPAAAPW4PQAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==');picPaint()});await w(B,2500);
ok('picture reaches host',await A.evaluate(()=>!!document.querySelector('#pPile img')));ok('crew updated',await A.evaluate(()=>Object.values(S.game.crew).map(x=>x.n+!!x.p).join()),await A.evaluate(()=>Object.values(S.game.crew).map(x=>x.n+' '+!!x.p).join()));
// 2 guest who signs in to an account they already had (different uid)
await C.evaluate(id=>{S.myName='Sammy';followLive(id,true)},id);await w(C,2500);const cOld=await C.evaluate(()=>ME.uid);
await A.evaluate(u=>{S.game.spunBy={[u]:2}},cOld);
await C.evaluate(()=>{const was=ME;ME={uid:'acct-sam',anon:false,name:'Sam Kerr',photo:'',email:'s@x.com'};onUserChange(was,ME)});await w(C,3500);
const mem=await A.evaluate(()=>liveDoc.members);ok('old guest entry replaced',!mem[cOld]&&mem['acct-sam']&&mem['acct-sam'].n==='Sam Kerr',Object.keys(mem).join());ok('spins carried over',await A.evaluate(()=>S.game.spunBy['acct-sam'])===2);
ok('host sees two followers',await A.evaluate(()=>memN(liveDoc))===2);ok('Sam still following',await C.evaluate(()=>!!fv&&!!S.follow));
// 3 passing: menu
await A.evaluate(()=>openMenu());await w(A,500);await shot(A,'menu');await A.click('#mPass');await w(A,500);await shot(A,'pass');
await A.click('#sheetBody [data-ps="'+await B.evaluate(()=>ME.uid)+'"]');await w(B,2500);ok('friend gets the wheel',await h3(B)==='Your spin');await shot(A,'waiting');await shot(B,'yourspin');
await B.mouse.click(200,40);await w(B,400);ok('stray tap leaves it up',await h3(B)==='Your spin');
await B.evaluate(()=>closeSheet());await w(B,1500);ok('closed by accident: Spin button',await B.evaluate(()=>!!$('fvSpin')));await shot(B,'spinagain');await B.click('#fvSpin');await w(B,600);ok('wheel comes back',await h3(B)==='Your spin');
await B.click('#gsNo');await w(A,2500);ok('Not now returns the spin',await A.evaluate(()=>!S.game.turn));await shot(A,'row');await w(A,1500);
await A.evaluate(()=>passTurn('acct-sam'));await w(A,1200);await A.click('#wsBack');await w(A,800);ok('Take the spin works',await A.evaluate(()=>!S.game.turn));await w(C,1500);ok('their wheel closes',!(await h3(C)));
await A.evaluate(()=>{passTurn('acct-sam');S.game.turn.at-=0;clearTimeout(turnT);turnEnd(S.game.turn.at,'late')});await w(A,500);ok('timeout returns the spin',await A.evaluate(()=>!S.game.turn));await w(C,1500);
// real guest spin
await A.evaluate(()=>passTurn('acct-sam'));await C.waitForSelector('#gsReel .row');await w(C,700);const r=await (await C.$('#gsReel')).boundingBox();await C.mouse.move(r.x+r.width/2,r.y+r.height*.75);await C.mouse.down();await C.mouse.move(r.x+r.width/2,r.y+r.height*.2,{steps:4});await C.mouse.up();await w(A,9000);
ok('guest spin lands on host',await A.evaluate(()=>!!S.game.target),await A.evaluate(()=>S.game.target));
await A.evaluate(()=>openMenu());await w(A,400);ok('menu row waits while travelling',await A.evaluate(()=>$('mPass')&&$('mPass').disabled));await A.evaluate(()=>closeSheet());
// 4 hand-over ask outlasts 30 s
await A.evaluate(u=>offerSpin(u),await B.evaluate(()=>ME.uid));await w(B,36000);ok('hand-over ask still up after 36s',await h3(B)==='Take over the crawl?');ok('host still waiting',/Waiting/.test(await h3(A)));
await A.click('#ofX');await w(B,1800);ok('host cancels: ask goes',!(await h3(B)));
await A.evaluate(u=>offerSpin(u).then(()=>setTimeout(closeSheet,50)),await B.evaluate(()=>ME.uid));await w(B,2500);ok('cancelled straight away: ask goes',!(await h3(B)));
await A.evaluate(u=>offerSpin(u),await B.evaluate(()=>ME.uid));await w(B,1800);await B.click('#ofY');await w(B,4000);ok('accept works',await B.evaluate(()=>!!(S.game&&S.game.live)));ok('old host follows',await A.evaluate(()=>!!S.follow));
await B.evaluate(()=>{endGame(now())});await w(A,4000);ok('crawl lands for Sam',await C.evaluate(()=>H.length)===1);
console.log(bad?bad+' PROBLEMS':'ALL GOOD');await b.close()})();
