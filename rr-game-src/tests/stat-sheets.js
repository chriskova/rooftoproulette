// Personal-best stat sheets: big amber number, a picture (time bar or map), rooftop rows.
// node stat-sheets.js $(realpath ../../index.html)
const {chromium,devices}=require('playwright');
(async()=>{const NODE_PATH=1;const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:900}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(300);
await p.evaluate(()=>{S.onboarded=true;const t0=Date.now()-864e5,st={lat:-33.859,lng:151.207};
 const ids=['the-bristol','hotel-sweeney-s','taylor-s-rooftop','jimmy-s-rooftop','colombian-hotel'],mins=[5,5,5,43,.5];let t=t0+3e5;
 const visits=ids.map((x,i)=>{const v={id:x,arrivedAt:t,leftAt:t+mins[i]*6e4,counted:true};t+=mins[i]*6e4+4e5;return v});
 H.length=0;H.push({id:'a',city:'Sydney',mode:'rush',len:60,radius:1,startedAt:t0,endsAt:t0+36e5,endedAt:t0+36e5,started:true,ended:true,startPos:st,center:st,areas:['CBD'],visits,trail:[],moves:[],bodDone:true});saveH();save();go('hist')});
await p.waitForTimeout(500);
const shot=async n=>{await p.waitForTimeout(1200);await p.screenshot({path:'out/'+n+'.png'})};
await p.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=300;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,400,300);gr.addColorStop(0,'#d9a066');gr.addColorStop(1,'#5b6f86');g.fillStyle=gr;g.fillRect(0,0,400,300);const u=c.toDataURL();['jimmy-s-rooftop','hotel-sweeney-s','colombian-hotel'].forEach(id=>phMem[id]={url:u,by:'A Google user',byUri:'#',gm:'#'});crawlStatSheet('time','a','Most rooftop time in a crawl')});await shot('t1');
await p.evaluate(()=>{closeSheet();const r=H[0];legSheet(r,'the-bristol','hotel-sweeney-s','Fastest changeover','7 min')});await shot('t2');
await p.evaluate(()=>{closeSheet();crawlStatSheet('bars','a','Most rooftops · 1 hr')});await shot('t3');
await p.evaluate(()=>{closeSheet();crawlStatSheet('dist','a','Furthest crawl')});await shot('t4');
// with every photo already loaded
await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=40;const g=c.getContext('2d');['#7C8F9E','#A87A55','#6E8A6A','#B98760','#8E6A5E'].forEach((col,i)=>{g.fillStyle=col;g.fillRect(0,0,40,40);phMem[H[0].visits[i].id]={url:c.toDataURL()}});closeSheet();crawlStatSheet('time','a','Most rooftop time in a crawl')});await shot('t5');
await p.evaluate(()=>{closeSheet();legSheet(H[0],'the-bristol','hotel-sweeney-s','Fastest changeover','7 min')});await shot('t6');
await p.evaluate(()=>{closeSheet();crawlStatSheet('time')});await p.waitForTimeout(400);await p.click('[data-cs="a"]');await shot('t7');
await p.click('#csPh');await shot('t8');
console.log(e);await b.close()})();
