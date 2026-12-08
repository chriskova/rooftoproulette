const {chromium,devices}=require('playwright');const fs=require('fs'),ROOT=require('path').resolve(__dirname,'../..');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const c=await b.newContext({...devices['Pixel 7'],viewport:{width:360,height:740}});
await c.route('http://rr.local/**',r=>{let f=ROOT+decodeURIComponent(new URL(r.request().url()).pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const e=f.split('.').pop();r.fulfill({status:200,headers:{'content-type':{html:'text/html',js:'application/javascript',json:'application/json',svg:'image/svg+xml'}[e]||'application/octet-stream'},body:fs.readFileSync(f)})});
await c.route(/googleapis|gstatic|posthog/,r=>r.abort());
const p=await c.newPage();await p.goto('http://rr.local/play/index.html');await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.age=true;save();
 const L=[];for(let i=0;i<30;i++)L.push({id:'x'+i,city:'Sydney',mode:'rush',len:60,startedAt:Date.now()-864e5*(i+1),endsAt:Date.now()-864e5*i,endedAt:Date.now()-864e5*i,started:true,ended:true,center:{lat:-33.86,lng:151.2},startPos:{lat:-33.86,lng:151.2},areas:['CBD'],visits:[],trail:[],moves:[]});writeTab(L);H=readH(HKEY);go('hist')});
await p.waitForTimeout(600);

await p.evaluate(()=>{window.LOG=[];const el=$('v-hist');const k=el.children[1];const f=t=>{LOG.push([Math.round(t),k.style.transform,getComputedStyle(k).transform.replace(/matrix\(1, 0, 0, ([\d.]+).*/,'$1')]);requestAnimationFrame(f)};requestAnimationFrame(f)});
const cdp=await c.newCDPSession(p);const T=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:180,y}]});
console.log('scrollable',await p.evaluate(()=>$('v-hist').scrollHeight-$('v-hist').clientHeight));
// 1: pull down at top, release
await T('touchStart',200);for(let y=200;y<=440;y+=12){await T('touchMove',y);await p.waitForTimeout(16)}
await p.evaluate(()=>LOG.push(['RELEASE']));await T('touchEnd');await p.waitForTimeout(200);
// 2: re-touch mid-settle and pull again
await p.evaluate(()=>LOG.push(['RETOUCH']));await T('touchStart',200);for(let y=200;y<=320;y+=12){await T('touchMove',y);await p.waitForTimeout(16)}
await p.evaluate(()=>LOG.push(['RELEASE2']));await T('touchEnd');await p.waitForTimeout(700);

await p.waitForTimeout(500);if(process.env.NOOSX)await p.evaluate(()=>document.documentElement.classList.remove('osx'));await p.evaluate(()=>settingsSheet());await p.waitForTimeout(600);
const sb=()=>p.evaluate(()=>document.querySelector('#setPage .spbody').scrollTop);
await T('touchStart',600);for(let y=600;y>=250;y-=25){await T('touchMove',y);await p.waitForTimeout(16)}await T('touchEnd');await p.waitForTimeout(800);
await T('touchStart',600);for(let y=600;y>=250;y-=25){await T('touchMove',y);await p.waitForTimeout(16)}await T('touchEnd');await p.waitForTimeout(800);console.log('2nd drag',await sb());
console.log('settings scrolled by drag to',await sb(),'stretch left over:',await p.evaluate(()=>!!document.querySelector('#setPage .spbody')._os));
// fling up fast to the bottom
await T('touchStart',650);for(let y=650;y>=150;y-=100){await T('touchMove',y);await p.waitForTimeout(8)}await T('touchEnd');
await p.evaluate(()=>{window.L2=[];const k=document.querySelector('#setPage .spbody').lastElementChild;const f=t=>{L2.push(k.style.transform);if(L2.length<90)requestAnimationFrame(f)};requestAnimationFrame(f)});
await p.waitForTimeout(1600);console.log('after fling scrollTop',await sb(),'max',await p.evaluate(()=>{const b=document.querySelector('#setPage .spbody');return b.scrollHeight-b.clientHeight}));
console.log('fling pulse frames:',(await p.evaluate(()=>L2)).filter(Boolean).slice(0,40).join(' | '));
await b.close()})();
