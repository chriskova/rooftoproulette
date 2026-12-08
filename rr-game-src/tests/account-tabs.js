// Each account keeps its own tab: crawls played signed out join the first account, signing out puts the tab away,
// another account starts empty, and signing back in brings the first account's tab back. Also the email sign-up sheet.
// node fakecloud-server.js 8790 &   then   node account-tabs.js $(realpath ../../index.html)
const {chromium,devices}=require('playwright');
const FC='http://127.0.0.1:8790';
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});
await c.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
const url='file://'+process.argv[2]+'?fakecloud='+encodeURIComponent(FC);
const dump=async()=>(await fetch(FC+'/dump')).json();
const crawls=(D,uid)=>Object.keys(D).filter(k=>k.startsWith(`users/${uid}/crawls/`)&&!k.includes('~p')).map(k=>k.split('/').pop()).sort().join(',');
const tab=()=>p.evaluate(()=>readH(HKEY).map(r=>r.id).sort().join(','));
const rec=id=>({id,city:'Sydney',mode:'rush',len:60,startedAt:Date.now()-864e5,endsAt:Date.now()-864e5+36e5,endedAt:Date.now()-864e5+36e5,started:true,ended:true,center:{lat:-33.86,lng:151.2},startPos:{lat:-33.86,lng:151.2},areas:['CBD'],visits:[],trail:[],moves:[]});
await p.goto(url);
await p.evaluate(r=>{localStorage.clear();sessionStorage.setItem('rrfake-uid','uaaa');localStorage.setItem('rr-history-v2',JSON.stringify([r]));localStorage.setItem('rr-app-v3',JSON.stringify({onboarded:true,ob:2,test:false,myName:'Chris',want:{'the-glenmore':1}}))},rec('guest1'));
await p.goto(url);await p.waitForTimeout(500);await p.evaluate(()=>{S.want={'the-glenmore':1};save()});
// sign up A through the sheet: eye toggle, 8-character rule
const signUp=async(mail,pw)=>{await p.evaluate(()=>{cloud();emailSheet('up','sheet')});await p.waitForTimeout(400);
  await p.fill('#aeName','Chris');await p.fill('#aeMail',mail);await p.fill('#aePw',pw);return p};
await signUp('a@x.com','short');await p.screenshot({path:'out/acct-signup.png'});
await p.click('#aeEye');const shown=await p.getAttribute('#aePw','type');await p.screenshot({path:'out/acct-signup-shown.png'});
await p.click('#aeGo');await p.waitForTimeout(300);const shortErr=await p.textContent('#aeErr');
await p.fill('#aePw','longenough');await p.click('#aeGo');await p.waitForTimeout(3500);
let D=await dump();
console.log('eye shows password:',shown==='text','| short password:',JSON.stringify(shortErr));
console.log('A signed in, owner:',await p.evaluate(()=>tabOwner()),'| A cloud crawls:',crawls(D,'uaaa'),'| tab:',await tab());
// a crawl played while signed in as A
await p.evaluate(r=>{const L=readH(HKEY);L.unshift(r);writeTab(L);H=readH(HKEY)},rec('a2'));await p.evaluate(()=>tabPush());await p.waitForTimeout(800);
console.log('hit list before sign out:',await p.evaluate(()=>JSON.stringify(S.want)));
// sign out through the account sheet
await p.evaluate(()=>accountPage());await p.waitForTimeout(400);await p.click('#apOut');await p.waitForTimeout(400);await p.screenshot({path:'out/acct-signout.png'});
await p.click('#soY');await p.waitForTimeout(1500);
console.log('after sign out: tab:',JSON.stringify(await tab()),'| owner:',JSON.stringify(await p.evaluate(()=>tabOwner())),'| hit list:',await p.evaluate(()=>Object.keys(S.want).length),'| put away:',await p.evaluate(()=>!!localStorage.getItem('rr-tab:uaaa')));
// account B on the same phone
await p.evaluate(()=>sessionStorage.setItem('rrfake-uid','ubbb'));await p.goto(url);await p.waitForTimeout(500);
await signUp('b@x.com','longenough');await p.click('#aeGo');await p.waitForTimeout(3500);D=await dump();
console.log('B signed in: tab:',JSON.stringify(await tab()),'| B cloud crawls:',JSON.stringify(crawls(D,'ubbb')),'| A cloud crawls still:',crawls(D,'uaaa'));
await p.evaluate(()=>signOutNow());await p.waitForTimeout(1200);
// back to A: its tab and Hit list come straight back
await p.evaluate(()=>sessionStorage.setItem('rrfake-uid','uaaa'));await p.goto(url);await p.waitForTimeout(500);
await p.evaluate(()=>{cloud();emailSheet('in','sheet')});await p.waitForTimeout(300);await p.fill('#aeMail','a@x.com');await p.fill('#aePw','secret1');await p.click('#aeGo');await p.waitForTimeout(3000);
console.log('stash before A back gone:',await p.evaluate(()=>localStorage.getItem('rr-tab:uaaa')===null));console.log('A back: tab:',await tab(),'| hit list:',await p.evaluate(()=>Object.keys(S.want).join(',')),'| owner:',await p.evaluate(()=>tabOwner()));
console.log(e);await b.close()})();
