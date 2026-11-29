// "Your local" bar sheet: no gap under the photo once it arrives.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(300);
await p.evaluate(()=>{S.onboarded=true;const st={lat:-33.865,lng:151.207};
 H.length=0;for(let k=0;k<3;k++){const t0=Date.now()-864e5*(1+k);let t=t0+3e5;const visits=['the-bristol','hotel-sweeney-s'].map((x,i)=>{const v={id:x,arrivedAt:t,leftAt:t+(9+i)*6e4,counted:true};t+=9e5;return v});
  H.push({id:'c'+k,city:'Sydney',mode:'rush',len:60,radius:1,startedAt:t0,endsAt:t0+36e5,endedAt:t0+36e5,started:true,ended:true,startPos:st,center:st,areas:['CBD'],visits,trail:[],moves:[],bodDone:true})}
 saveH();save();
 const c=document.createElement('canvas');c.width=800;c.height=560;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,800,560);gr.addColorStop(0,'#d9a066');gr.addColorStop(1,'#5b6f86');g.fillStyle=gr;g.fillRect(0,0,800,560);const u=c.toDataURL();
 window.barPhoto=(v)=>new Promise(r=>setTimeout(()=>{phMem[v.id]={url:u,by:'A Google user',byUri:'#',gm:'#'};r(phMem[v.id])},700));
 window.phAllowed=()=>true;window.gBad=false;
 go('hist')});
await p.waitForTimeout(500);
await p.click('.rec[data-bar]');await p.waitForTimeout(250);console.log(await p.evaluate(()=>{const c=document.querySelector('.sheetbar');return c.className+' '+c.getBoundingClientRect().height+' body '+$('sheetBody').getBoundingClientRect().height}));await p.screenshot({path:'out/lp1.png'});
await p.waitForTimeout(1500);console.log(await p.evaluate(()=>{const c=document.querySelector('.sheetbar');return c.className+' '+c.getBoundingClientRect().height}));await p.screenshot({path:'out/lp2.png'});
console.log(await p.evaluate(()=>{const d=$('sheet');return {minH:d.style.minHeight,h:d.getBoundingClientRect().height,body:$('sheetBody').getBoundingClientRect().height}}),e);await b.close()})();
