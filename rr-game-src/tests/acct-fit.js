// Account page and Settings: do they fit without scrolling? node acct-fit.js <url> <prefix>
const {chromium,devices}=require('playwright');const fs=require('fs'),ROOT=require('path').resolve(__dirname,'../..');const FC='http://127.0.0.1:8790';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const [w,h] of [[360,780],[360,740],[412,860]]){
const c=await b.newContext({...devices['Pixel 7'],viewport:{width:w,height:h}});const D={};
await c.route('http://rr.local/**',r=>{let f=ROOT+decodeURIComponent(new URL(r.request().url()).pathname);if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f))return r.fulfill({status:404,body:''});const e=f.split('.').pop();r.fulfill({status:200,headers:{'content-type':{html:'text/html',js:'application/javascript',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2'}[e]||'application/octet-stream'},body:fs.readFileSync(f)})});
await c.route(FC+'/**',r=>{const u=new URL(r.request().url()),pp=u.searchParams.get('p'),m=u.pathname.slice(1),bd=r.request().postData();let out=null;
  if(m==='get')out=D[pp]??null;else if(m==='set'){D[pp]=JSON.parse(bd);out=true}else if(m==='merge'){D[pp]=Object.assign(D[pp]||{},JSON.parse(bd));out=true}else if(m==='del'){delete D[pp];out=true}else if(m==='list')out=Object.keys(D).filter(k=>k.startsWith(pp+'/')&&!k.slice(pp.length+1).includes('/')).map(k=>Object.assign({_id:k.split('/').pop()},D[k]));
  r.fulfill({status:200,headers:{'content-type':'application/json'},body:JSON.stringify(out)})});
await c.route(/googleapis|gstatic|posthog/,r=>r.abort());
const p=await c.newPage();const url=process.argv[2]+'?fakecloud='+encodeURIComponent(FC);
await p.goto(url);await p.evaluate(()=>sessionStorage.setItem('rrfake-uid','u'+Math.random().toString(36).slice(2,6)));await p.goto(url);await p.waitForTimeout(600);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.age=true;S.sound=false;save();go('hist')});await p.waitForTimeout(300);
await p.evaluate(()=>{cloud();emailSheet('up','sheet')});await p.waitForTimeout(400);await p.fill('#aeName','Christopher');await p.fill('#aeLast','Kovacic');await p.fill('#aeMail','chris@rooftoproulette.com');await p.fill('#aePw','longenough');await p.click('#aeGo');await p.waitForTimeout(2000);
await p.evaluate(()=>{if($('sheet').open)closeSheet();go('hist')});await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('#acctChip').click());await p.waitForTimeout(500);await p.evaluate(()=>$('stAcct').click());await p.waitForTimeout(600);
await p.evaluate(()=>{ME=Object.assign({},ME,{verified:false,via:'password'});accountPage()});await p.waitForTimeout(300);
const m=await p.evaluate(()=>{const b=document.querySelector('#acctPage .spbody'),cs=getComputedStyle(b),last=b.lastElementChild.getBoundingClientRect();return {sh:b.scrollHeight,ch:b.clientHeight,need:Math.round(last.bottom-b.getBoundingClientRect().top+b.scrollTop+parseFloat(cs.paddingBottom)),padB:cs.paddingBottom,padT:cs.paddingTop}});
console.log(w+'x'+h,'account',m,m.sh>m.ch?'SCROLLS by '+(m.sh-m.ch):'fits');
await p.screenshot({path:`out/${process.argv[3]}-${w}x${h}.png`});
if(w===360&&h===740){await p.evaluate(()=>{$('apBack').click()});await p.waitForTimeout(500);
 const cdp=await c.newCDPSession(p);const T=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:180,y}]});
 const sc=await p.evaluate(()=>{const b=document.querySelector('#setPage .spbody');b.scrollTop=b.scrollHeight;return b.scrollHeight-b.clientHeight});
 await T('touchStart',500);for(let y=500;y>=260;y-=20){await T('touchMove',y);await p.waitForTimeout(16)}
 console.log('settings scrollable by',sc,'stretch while pulling:',await p.evaluate(()=>document.querySelector('#setPage .spbody').firstElementChild.style.transform));
 await p.screenshot({path:`out/${process.argv[3]}-stretch.png`});await T('touchEnd');await p.waitForTimeout(500);
 console.log('after release:',JSON.stringify(await p.evaluate(()=>document.querySelector('#setPage .spbody').firstElementChild.style.transform)));}await c.close()}
await b.close()})();
