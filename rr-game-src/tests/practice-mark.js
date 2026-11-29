// Practice crawl share cards carry the PRACTICE CRAWL watermark; real crawls don't.
const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(400);
const out=await p.evaluate(async()=>{S.onboarded=true;const st={lat:-33.865,lng:151.207};const t0=Date.now()-36e5*5;let t=t0+3e5;
 const visits=['the-bristol','hotel-sweeney-s','taylor-s-rooftop'].map((x,i)=>{const v={id:x,arrivedAt:t,leftAt:t+8*6e4,counted:true};t+=9e5;return v});
 const mk=demo=>({id:demo?'d1':'r1',demo,city:'Sydney',mode:'rush',len:60,radius:1,startedAt:t0,endsAt:t0+36e5,endedAt:t0+36e5,started:true,ended:true,startPos:st,center:st,areas:['CBD'],visits,trail:[],moves:[],bodDone:true});
 const res={};for(const [k,r,look] of [['demo-map',mk(true),'map'],['demo-rund',mk(true),'rund'],['real-map',mk(false),'map']]){const bl=await storyCard(r,look);
  res[k]=await new Promise(z=>{const fr=new FileReader();fr.onload=()=>z(fr.result);fr.readAsDataURL(bl)})}return res});
for(const k in out)fs.writeFileSync('out/pm-'+k+'.png',Buffer.from(out[k].split(',')[1],'base64'));
console.log(Object.keys(out),e);await b.close()})();
