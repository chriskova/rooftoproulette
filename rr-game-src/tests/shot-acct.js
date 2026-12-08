// screenshots of My Tab header, Settings, Account and sign out (light + dark). node shot-acct.js <index.html> <prefix>
const {chromium,devices}=require('playwright');const FC='http://127.0.0.1:8790';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const scheme of ['light','dark']){
const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:scheme});
await c.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));await c.route(/googleapis|gstatic|google\.com/,r=>r.abort());
const ROOT=require('path').resolve(__dirname,'../..'),fs=require('fs'),D={};
await c.route('http://rr.local/**',r=>{const u=new URL(r.request().url());let f=ROOT+decodeURIComponent(u.pathname);if(f.endsWith('/'))f+='index.html';
  if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const ext=f.split('.').pop();const ct={html:'text/html',js:'application/javascript',json:'application/json',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',webmanifest:'application/manifest+json'}[ext]||'application/octet-stream';
  r.fulfill({status:200,headers:{'content-type':ct},body:fs.readFileSync(f)})});
await c.route(FC+'/**',r=>{const u=new URL(r.request().url()),pp=u.searchParams.get('p'),m=u.pathname.slice(1),bd=r.request().postData();let out=null;
  if(m==='get')out=D[pp]??null;else if(m==='set'){D[pp]=JSON.parse(bd);out=true}else if(m==='merge'){D[pp]=Object.assign(D[pp]||{},JSON.parse(bd));out=true}
  else if(m==='del'){delete D[pp];out=true}else if(m==='list')out=Object.keys(D).filter(k=>k.startsWith(pp+'/')&&!k.slice(pp.length+1).includes('/')).map(k=>Object.assign({_id:k.split('/').pop()},D[k]));else if(m==='dump')out=D;
  setTimeout(()=>r.fulfill({status:200,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:JSON.stringify(out)}),+(process.env.LAT||0))});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
const url=process.argv[2]+'?fakecloud='+encodeURIComponent(FC);const P=process.argv[3]+'-'+scheme;
await p.goto(url);await p.evaluate(()=>{localStorage.clear();sessionStorage.setItem('rrfake-uid','u'+Math.random().toString(36).slice(2,6));localStorage.setItem('rr-app-v3',JSON.stringify({onboarded:true,ob:2,test:false,myName:'Chris',sound:false}))});
await p.goto(url);await p.waitForTimeout(600);await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.age=true;S.sound=false;save();go('hist')});await p.waitForTimeout(500);
await p.screenshot({path:`out/${P}-1tab-out.png`});
await p.evaluate(()=>document.querySelector('#acctChip,[data-gear]').click());await p.waitForTimeout(600);await p.screenshot({path:`out/${P}-2set-out.png`});
await p.evaluate(()=>{if(typeof closeSettings==='function')closeSettings(true);if($('sheet').open)closeSheet()});
await p.evaluate(()=>{cloud();emailSheet('up','sheet')});await p.waitForTimeout(400);await p.fill('#aeName','Chris Kovacic');await p.fill('#aeMail','chris@rooftoproulette.com');await p.fill('#aePw','longenough');await p.click('#aeGo');await p.waitForTimeout(2500);
await p.evaluate(()=>{if($('sheet').open)closeSheet();if(typeof closeSettings==='function')closeSettings(true);go('hist')});await p.waitForTimeout(500);
await p.screenshot({path:`out/${P}-3tab-in.png`});
await p.evaluate(()=>document.querySelector('#acctChip').click());await p.waitForTimeout(600);await p.screenshot({path:`out/${P}-5set-in.png`});
await p.evaluate(()=>{const a=$('stAcct');a&&a.click()});await p.waitForTimeout(600);console.log('back test',await p.evaluate(()=>{appBack();return [!!$('acctPage'),!!$('setPage')]}));await p.waitForTimeout(400);await p.evaluate(()=>$('stAcct').click());await p.waitForTimeout(600);await p.screenshot({path:`out/${P}-6acct.png`});
await p.evaluate(()=>$('apName').click());await p.waitForTimeout(400);await p.fill('#rnIn','Chris Kova');await p.screenshot({path:`out/${P}-6b-rename.png`});await p.click('#rnY');await p.waitForTimeout(600);await p.screenshot({path:`out/${P}-6c-renamed.png`});
await p.evaluate(()=>{const L=readH(HKEY);L.unshift({id:'x'+Date.now(),city:'Sydney',mode:'rush',len:60,startedAt:Date.now()-864e5,endsAt:Date.now(),endedAt:Date.now(),started:true,ended:true,center:{lat:-33.86,lng:151.2},startPos:{lat:-33.86,lng:151.2},areas:['CBD'],visits:[],trail:[],moves:[]});writeTab(L);H=readH(HKEY)});
await p.evaluate(()=>{const o=$('apOut');o&&o.click()});await p.waitForTimeout(500);await p.screenshot({path:`out/${P}-7confirm.png`});
const t0=Date.now();await p.evaluate(()=>{const y=$('soY');y&&y.click()});await p.waitForTimeout(150);await p.screenshot({path:`out/${P}-8signing.png`});
await p.waitForFunction(()=>!signedIn(),null,{timeout:10000}).catch(()=>{});const dt=Date.now()-t0;await p.waitForTimeout(400);await p.screenshot({path:`out/${P}-9after.png`});
console.log('tab after',await p.evaluate(()=>readH(HKEY).length),'stash',await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('rr-tab:')).length));
console.log(scheme,'signout ms',dt,'sheet open after',await p.evaluate(()=>$('sheet').open),'errors',e);await c.close()}
await b.close()})();
