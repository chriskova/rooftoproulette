/* The crawl simulator. Several phones on one live crawl do random things in a random order (change host, lose signal, close
   the app, sign in, film, take photos, join late, leave), then everything settles and the rules below must all hold.
   Every run has a number, so a failure can be replayed exactly:   node crawl-sim.js <play/index.html> [first] [how many] [steps]
   OLD=<older play/index.html> puts every second phone on that version (friends don't all update at once).
   Rules (add one whenever a new kind of bug turns up, so it can never come back unnoticed):
   R1 exactly one phone hosts; everyone else still on the crawl follows it
   R2 no rooftop is ever lost, repeated or out of order          R3 every follower's screen lists every earlier rooftop
   R4 every phone shows the same time left                       R5 the people list matches who's on, with their current names
   R6 nothing is left hanging (a passed spin, a hosting ask)     R7 no errors, and nothing the real database would refuse
   After the end: R8 one saved copy each, with every rooftop since they joined   R9 the starter owns it and names it for all
   R10 photos and clips stay on the phone that took them */
const {chromium,devices}=require('playwright');const CL='fakecloud=http://127.0.0.1:'+(process.env.PORT||8787),SRV='http://127.0.0.1:'+(process.env.PORT||8787);
const [,,NEW,first='1',many='10',steps='14']=process.argv,OLD=process.env.OLD;
// the app is served like a website, so each phone keeps its storage the way a real one does
const http=require('http'),fs=require('fs'),path=require('path'),WEB=8000+Math.floor(Math.random()*900),ROOT={new:path.resolve(NEW,'../..'),old:OLD&&path.resolve(OLD,'../..')};
http.createServer((q,s)=>{const [,w,...r]=decodeURIComponent(q.url.split('?')[0]).split('/'),f=path.join(ROOT[w]||'/x',r.join('/'));fs.readFile(f,(e,b)=>{if(e){s.statusCode=404;return s.end()}s.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream');s.end(b)})}).listen(WEB).unref();
const BARS=['the-glenmore','the-mercantile','the-tilbury','babylon-rooftop','old-mate-s-place','henry-deane','east-village-hotel','jacksons-on-george','monica-rooftop','sora-rooftop-bar','kings-cross-hotel','royal-hotel'];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function run(b,seed){const R=rng(seed*7919),pick=a=>a[Math.floor(R()*a.length)],log=[],bad=[],say=x=>log.push(x),P=[];let bar=0,truth=[],id=null;const cut=new Set();
  const fail=(r,x)=>bad.push(r+': '+x);
  const names=['Chris','Andrew','Sam','Jess'];
  const mk=async i=>{const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},serviceWorkers:'block'});await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
    const lag=R()<.5?0:200+R()*500;if(lag)await c.route(new RegExp(SRV),async r=>{await wait(Math.random()*lag);r.continue().catch(()=>{})});
    const file=OLD&&i%2?OLD:NEW,p=await c.newPage(),me={i,c,p,name:names[i],on:false,joined:-1,off:false,closed:false,old:file===OLD,shots:[],clips:[],guest:false,uid:'u'+seed+names[i]};
    p.on('pageerror',x=>{if(!/sessionStorage/.test(x.message))fail('R7',me.name+' error: '+x.message)});
    await p.addInitScript(([n,u])=>{try{sessionStorage.setItem('rrfake-name',n);sessionStorage.setItem('rrfake-uid',u);if(localStorage.getItem('sim-in'))window.__in=1}catch(e){}},[me.name+' Test',me.uid]);
    me.url='http://127.0.0.1:'+WEB+'/'+(me.old?'old':'new')+'/play/index.html?test&'+CL;await p.goto(me.url);await wait(500);
    await p.evaluate(()=>{S.onboarded=true;S.safeOK=1;S.ob=2;S.seenHow={rush:1,rr:1};S.tips={cam:1,map2:1,night:1};S.testLive=true;S.sound=false;S.film=false;S.fake={lat:-33.8688,lng:151.2093};save();go('home')});P.push(me);return me};
  const signIn=async m=>{await m.p.evaluate(async()=>{localStorage.setItem('sim-in','1');const x=await cloud();await x.google()});m.guest=false};
  const E=(m,f,a)=>m.p.evaluate(f,a),live=()=>P.filter(m=>m.on&&!m.closed),hostOf=async()=>{for(const m of live().sort((a,b)=>a.off-b.off))if(await E(m,()=>!!(S.game&&S.game.live&&!S.game.ended&&(typeof isHost!=='function'||isHost()||!liveDoc))))return m;return null};
  const reach=()=>live().filter(m=>!m.off);
  const A=await mk(0),n=3+(R()<.4?1:0);for(let i=1;i<n;i++)await mk(i);
  await signIn(A);
  await E(A,async()=>{const t=now();S.game={id:"g"+Date.now(),mode:"rush",len:120,visits:[],moves:[],trail:[],excluded:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:3,cz:{type:"me",r:3},areas:["CBD"],city:"Sydney",started:true,startedAt:t-20*60000,endsAt:t+100*60000,test:false,jpAt:99};save();go('play');await startLive()});
  A.on=true;A.joined=0;id=await E(A,()=>S.game.live);
  const join=async m=>{const h=await hostOf();m.guest=!m.old&&R()<.35;if(!m.guest)await signIn(m);say(m.name+' joins'+(m.guest?' as a guest':''));await E(m,([id,g])=>{if(g){S.myName='Nick '+Math.floor(Math.random()*90)}followLive(id,g)},[id,m.guest]);m.on=true;m.joined=h?await E(h,()=>S.game.visits.filter(v=>v.leftAt).length).catch(()=>0):0;await wait(1200)};
  await wait(700);await join(P[1]);if(R()<.7)await join(P[2]);
  const A_={ // what can happen
   async rooftop(){const h=await hostOf();if(!h||bar>=BARS.length)return;const v=BARS[bar++];truth.push(v);say(h.name+(h.off?' (no signal)':'')+' gets to '+v);await E(h,v=>{const g=S.game,a=g.visits.find(x=>x.leftAt==null);if(a){a.leftAt=now()-2000;a.counted=true}g.visits.push({id:v,arrivedAt:now()-1000,leftAt:null,_ans:true,_flew:1,_shown:1});g.target=null;g.reelOpen=false;save();if(S.route==='play')renderPlay();liveSync(true)},v)},
   async host(){const h=await hostOf(),to=reach().filter(m=>m!==h);if(!h||h.off||!to.length)return;const t=pick(to);say(h.name+' makes '+t.name+' host');const u=await E(t,()=>ME.uid);await E(h,u=>offerSpin(u),u);const ok=await t.p.waitForSelector('#ofY',{state:'visible',timeout:6000}).catch(()=>null);if(!ok){fail('R6',t.name+' was never asked to host');return}
     if(R()<.15){say(t.name+' says not now');await t.p.click('#ofN')}else await t.p.click('#ofY');await wait(2200)},
   async pass(){const h=await hostOf(),to=reach().filter(m=>m!==h);if(!h||h.off||h.old||!to.length)return;const t=pick(to);say(h.name+' passes '+t.name+' the spin');const u=await E(t,()=>ME.uid),ok=await E(h,u=>{const g=S.game;if(g.target||turnAway(g))return false;g.reelOpen=true;save();if(S.route!=='play')go('play');renderPlay();passTurn(u);return !!g.turn},u);if(!ok)return;
     await wait(1500);const r=R();if(r<.5){say(t.name+' says not now');const up=await t.p.waitForSelector('#gsNo',{state:'visible',timeout:6000}).catch(()=>null);if(!up){fail('R6',t.name+' never got the wheel');return}await t.p.click('#gsNo');await wait(700)}else{say(h.name+' takes it back');await E(h,()=>turnBack())}await wait(900)},
   async signal(){const m=pick(live());if(!m)return;m.off=!m.off;say(m.name+(m.off?' loses signal':' is back online'));await m.c.setOffline(m.off);await wait(500)},
   async close(){const m=pick(live());if(!m)return;m.closed=true;say(m.name+' closes the app');await m.p.goto('about:blank');await wait(700)},
   async reopen(){const L=P.filter(m=>m.closed);if(!L.length)return;await open(pick(L))},
   async takeover(){const h=await hostOf();const dead=P.find(m=>m.on&&(m.closed||m.off));if(h&&!h.off)return;const t=reach().find(m=>m!==h);if(!t)return;say('host unreachable: '+t.name+' takes over');P.filter(m=>m!==t&&(m.off||m.closed)).forEach(m=>cut.add(m.uid));
     await fetch(SRV+'/merge?p=live/'+id,{method:'POST',body:JSON.stringify({beat:Date.now()-4*60000})});await wait(1500);await E(t,()=>{if($('sheet').open)closeSheet();return takeOver()});await wait(2500)},
   async signin(){const m=pick(reach().filter(m=>m.guest)||[]);if(!m)return;say(m.name+' signs in part-way');await signIn(m);await wait(1200)},
   async film(){const h=await hostOf();if(!h)return;const k=h.name[0]+h.shots.length;h.shots.push(k);h.clips.push(k);say(h.name+' takes a photo and a clip');await E(h,async k=>{const g=S.game;(g.photos=g.photos||[]).push('data:image/jpeg;base64,'+btoa(k.repeat(9)));if(g.photos.length>3)g.photos.shift();await clipPut({id:'c'+k+Date.now(),game:g.id,at:Date.now(),type:'video/mp4',blob:new Blob([k])});save()},k)},
   async late(){const m=P.find(m=>!m.on&&m.joined<0);if(m)await join(m)},
   async leave(){const h=await hostOf(),L=reach().filter(m=>m!==h&&(m!==A||!m.old));if(L.length<2||R()<.5)return;const m=pick(L);say(m.name+' stops following');await E(m,()=>{leaveFollow();go('home')});m.on=false;m.left=true;m.joined=m===A?0:-2;await wait(700)},
   async minimise(){const h=await hostOf(),L=reach().filter(m=>m!==h&&!m.old);if(!L.length)return;const m=pick(L);say(m.name+' leaves and returns to the follow screen straight away');await m.p.reload();await wait(R()*900);await E(m,()=>{if(S.follow){openFollow();minFollow('bars')}});await wait(500);await E(m,()=>{if(S.follow)openFollow()})},
   async glitch(){const h=await hostOf();if(!h||h.old||truth.length<2||reach().filter(m=>m!==h&&!m.old).length<1)return;say('⚡ the crawl’s earlier rooftops vanish');await E(h,()=>{S.game.visits=S.game.visits.slice(-1);save();return liveSync(true)});await wait(1200)}};
  const open=async m=>{m.closed=false;if(m.off){m.off=false;await m.c.setOffline(false)}say(m.name+' reopens the app');await m.p.goto(m.url);await wait(500);if(!(await E(m,()=>S.testLive)))fail('SIM',m.name+'’s phone lost its storage');if(!m.guest)await E(m,async()=>{const x=await cloud();if(x.now&&x.now().anon)await x.google()});await wait(1200)};
  const settle=async()=>{for(const m of P){if(m.off){m.off=false;await m.c.setOffline(false);say(m.name+' is back online')}if(m.closed)await open(m)}await wait(3800);for(const m of P)if(m.on)await E(m,()=>{if($('sheet').open&&!$('ofY')&&!$('gsReel'))closeSheet()});await wait(700)};
  // everything must be right within about 10 seconds of everyone being back online
  const check=async()=>{const n=bad.length;await check1();if(bad.length>n){bad.length=n;await wait(6500);await check1()}};
  const check1=async()=>{const st=[];for(const m of P)if(m.on)st.push([m,await E(m,()=>{const d=liveDoc,g=S.game;let L=null;if(fv){L=[...document.querySelectorAll('#fvList .fv-li')].length}
      return {host:!!(g&&g.live),hv:g&&g.visits.map(v=>v.id),follow:S.follow,list:L,doc:d&&d.host,mem:d&&Object.entries(d.members||{}).filter(([u,x])=>u!==d.host&&!x.left).map(([u,x])=>x.n),hn:d&&d.hostName,uid:ME.uid,left:g?Math.round((g.endsAt-now())/1000):d?Math.round((JSON.parse(d.g).endsAt-(Date.now()+(d.off||0)))/1000):null,dv:d&&JSON.parse(d.g).visits.map(v=>v.id),turn:!!(d&&JSON.parse(d.g).turn),offer:!!(d&&d.offer),nm:crawlName()}})]);
    const hs=st.filter(([,s])=>s.host);if(hs.length!==1){fail('R1',hs.length+' hosts: '+hs.map(([m])=>m.name));return}const [hm,h]=hs[0];
    st.forEach(([m,s])=>{if(m!==hm&&s.follow!==id)fail('R1',m.name+' isn’t following any more');if(s.doc!==h.uid)fail('R1',m.name+' sees a different host')});
    if(JSON.stringify(h.hv)!==JSON.stringify(truth))fail('R2',hm.name+' has '+h.hv+' but it went '+truth);
    st.forEach(([m,s])=>{if(m!==hm){if(JSON.stringify(s.dv)!==JSON.stringify(truth))fail('R2',m.name+' sees '+s.dv+' but it went '+truth);const w=Math.max(0,truth.length-1);if(s.list!==w)fail('R3',m.name+'’s screen lists '+s.list+' earlier rooftops, should be '+w)}});
    const L=st.map(([,s])=>s.left);if(Math.max(...L)-Math.min(...L)>4)fail('R4','time left differs: '+st.map(([m,s])=>m.name+' '+s.left));
    const want=st.filter(([m])=>m!==hm).map(([,s])=>s.nm).sort().join(),got=(h.mem||[]).slice().sort().join();if(want!==got)fail('R5','people list says "'+got+'", should be "'+want+'"');
    if(h.turn)fail('R6','a passed spin is still hanging');if(h.offer)fail('R6','a hosting ask is still hanging')};
  try{const W=['rooftop','rooftop','rooftop','rooftop','host','host','host','pass','signal','signal','close','reopen','reopen','takeover','signin','film','late','leave','leave','minimise','glitch'];
    await A_.rooftop();for(let i=0;i<+steps;i++){const k=pick(W);await A_[k]();await wait(250+R()*500);if((i+1)%5===0){say('— check —');await settle();await check();if(bad.length)break}}
    if(!bad.length){await settle();await check()}
    if(!bad.length){const h=await hostOf();say(h.name+' ends the crawl');await E(h,()=>endGame(now()));await wait(4200);const own=A;
      const st=async m=>E(m,async()=>{const L=H.filter(r=>r.liveId||r.live);const r=L[0]||{};return {n:L.length,v:(r.visits||[]).map(v=>v.id),own:!r.followed,t:r.title||'',bod:r.barOfDay||'',ph:(r.photos||[]).map(x=>{try{return atob(x.split(',')[1]).slice(0,2)}catch(e){return '?'}}),clips:(await clipList(r.id||'x')).map(c=>c.id.slice(1,3)).sort()}});
      for(const m of P.filter(m=>m.on||(m===A))){const s=await st(m),w=(m===A?truth:null);if(s.n!==1){fail('R8',m.name+' has '+s.n+' saved copies');continue}
        const need=m===A||m===h?truth:truth.slice(m.joined);if(need.some(v=>!s.v.includes(v))||s.v.some((v,i)=>s.v.indexOf(v)!==i))fail('R8',m.name+' saved '+s.v+' but should have '+need);
        if(s.own!==(m===A))fail('R9',m.name+(s.own?' thinks it’s theirs':' lost ownership'));const last=m.shots.slice(-3);if(last.some(k=>!s.ph.includes(k)))fail('R10',m.name+' lost a photo: has '+s.ph+', took '+m.shots);if(m.clips.some(k=>!s.clips.includes(k)))fail('R10',m.name+' lost a clip: has '+s.clips+', filmed '+m.clips);if(s.clips.some(k=>!m.clips.includes(k)))fail('R10',m.name+' has someone else’s clip')}
      if(!bad.length){const v=truth[truth.length-1];await E(A,v=>{const r=H.find(r=>r.liveId||r.live);r.title='Big one';r.barOfDay=v;r.bodDone=true;saveH();return liveMeta(r)},v);await wait(3500);for(const m of P.filter(m=>m.on)){const s=await st(m);if(s.t!=='Big one'||s.bod!==v)fail('R9','name or Rooftop of the day never reached '+m.name+' ('+s.t+'/'+s.bod+')')}}}
    // (a host who was cut off may try one out-of-date write before hearing someone took over: the database refusing it is right)
    const den=(await (await fetch(SRV+'/denied')).json()).filter(x=>!cut.has(x.u)).filter(x=>x.p.includes(id)||x.u.startsWith('u'+seed));if(den.length)fail('R7','database would refuse: '+JSON.stringify(den.slice(0,2)));
  }catch(e){fail('SIM',String(e.message).split('\n').slice(0,2).join(' '))}
  for(const m of P)await m.c.close().catch(()=>{});return {seed,bad:[...new Set(bad)],log}}
(async()=>{const b=await chromium.launch();let q=[...Array(+many)].map((_,i)=>+first+i),badN=0;const par=+(process.env.PAR||3);
  await Promise.all([...Array(par)].map(async()=>{while(q.length){const s=q.shift(),r=await run(b,s);if(r.bad.length){badN++;console.log(`\n✗ run ${s}\n   `+r.bad.join('\n   ')+'\n   steps: '+r.log.join(' → '))}else console.log(`✓ run ${s} (${r.log.length} steps)`)}}));
  console.log('\n'+(badN?badN+' of '+many+' runs broke a rule':'All '+many+' runs held every rule'));await b.close();process.exit(badN?1:0)})();
