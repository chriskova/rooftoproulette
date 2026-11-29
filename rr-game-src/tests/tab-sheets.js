// My Tab sheets share one layout: fixed top (label, big number, map), scrolling list, fixed button.
// node tab-sheets.js $(realpath ../../play/index.html)
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(300);
await p.evaluate(()=>{S.onboarded=true;const st={lat:-33.865,lng:151.207};const all=['the-bristol','hotel-sweeney-s','taylor-s-rooftop','jimmy-s-rooftop','colombian-hotel','the-glenmore','sky-bar-shell-house'].filter(id=>byId(id));
 H.length=0;for(let k=0;k<9;k++){const t0=Date.now()-864e5*(1+k*2);const ids=all.slice(0,2+(k%6));let t=t0+3e5;
  const visits=ids.map((x,i)=>{const v={id:x,arrivedAt:t,leftAt:t+(5+i*3)*6e4,counted:true};t+=9e5;return v});
  H.push({id:'c'+k,city:'Sydney',mode:'rush',len:60,radius:1,startedAt:t0,endsAt:t0+36e5,endedAt:t0+36e5,started:true,ended:true,startPos:st,center:st,areas:['CBD'],visits,trail:[],moves:[],bodDone:true})}
 saveH();save();go('hist')});
await p.waitForTimeout(600);
const shot=async n=>{await p.waitForTimeout(900);await p.screenshot({path:'out/'+n+'.png'});return p.evaluate(()=>{const d=$('sheet'),l=document.querySelector('.ssx-l');return {sheetScroll:d.scrollHeight>d.clientHeight+1,list:l?l.scrollHeight>l.clientHeight+1:null}})};
const r={};
await p.click('#hCrawls');r.crawls=await shot('ts1');await p.evaluate(()=>closeSheet());
await p.click('#hVisits');r.visits=await shot('ts2');await p.evaluate(()=>closeSheet());
await p.click('#hDist');r.dist=await shot('ts3');await p.click('[data-cs]');r.distOne=await shot('ts4');await p.evaluate(()=>closeSheet());
await p.evaluate(()=>{const recs=records();const x=recs.find(o=>/Most rooftops/.test(o.lbl));x.open()});r.most=await shot('ts5');
await p.evaluate(()=>{document.querySelector('.ssx-l').scrollTop=200});r.mostScrolled=await shot('ts6');await p.evaluate(()=>closeSheet());
await p.evaluate(()=>{const recs=records();recs.find(o=>/Quickest stay/.test(o.lbl)).open()});r.stay=await shot('ts7');
console.log(JSON.stringify(r),e);await b.close()})();
