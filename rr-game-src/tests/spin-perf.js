// frame pacing of a normal spin, its landing, and the bonus spin, on a slowed-down phone-sized page
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const rate=+(process.argv[3]||4);
const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},deviceScaleFactor:3,colorScheme:process.argv[4]||'light'});await c.route(/^https?:/,r=>r.abort());
const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(1200);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.sound=false;S.seenHow={rush:1,rr:1};S.tips={cam:1,map2:1,swipe:1};S.film=false;S.lite=false;S.liteHits=-99;S.fake={lat:-33.8688,lng:151.2093};
 S.game={id:"g1",mode:"rush",len:60,visits:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:3,cz:{type:"me",r:3},areas:["CBD"],city:"Sydney",started:true,startedAt:now()-20*60000,endsAt:now()+40*60000,test:true,jpAt:9,reelOpen:true};
 S.game.visits.push({id:"the-glenmore",arrivedAt:now()-12*60000,leftAt:null,_ans:true,counted:true});save();go("play")});await p.waitForTimeout(1200);
const cdp=await c.newCDPSession(p);await cdp.send('Performance.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate});
const met=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
const run=async(name,start,ms)=>{const a=await met();const f=await p.evaluate(async([s,ms])=>{const T=[];let on=true;const t0=performance.now();const g=t=>{T.push(t);if(on)requestAnimationFrame(g)};requestAnimationFrame(g);(0,eval)(s);await new Promise(r=>setTimeout(r,ms));on=false;const D=T.slice(1).map((t,i)=>t-T[i]).sort((a,b)=>a-b);
  return {frames:D.length,fps:+(D.length/(T[T.length-1]-T[0])*1000).toFixed(1),p50:+D[D.length>>1].toFixed(1),p95:+D[Math.floor(D.length*.95)].toFixed(1),max:+D[D.length-1].toFixed(0),slow:+(D.filter(x=>x>22).length/D.length).toFixed(2)}},[start,ms]);const z=await met();
  console.log(name.padEnd(10),JSON.stringify(f),'script',(z.ScriptDuration-a.ScriptDuration).toFixed(2),'style',(z.RecalcStyleDuration-a.RecalcStyleDuration).toFixed(2),'layout',(z.LayoutDuration-a.LayoutDuration).toFixed(2),'task',(z.TaskDuration-a.TaskDuration).toFixed(2),'layouts',z.LayoutCount-a.LayoutCount)};
await run('idle','0',2500);
await run('spin','Math.random=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})();doSpin(true,-30)',5500);
if(process.argv[5]){await p.evaluate(()=>{S.game.target=null;S.game.reelOpen=true;spinning=false;save();renderPlay();closeSheet()});await p.waitForTimeout(500)}
await p.evaluate(()=>{S.game.target=null;S.game.reelOpen=true;S.game.jpAt=2;S.forceJP="freeze";spinning=false;document.querySelectorAll('.wsc,.wfly').forEach(x=>x.remove());closeSheet();save();renderPlay()});await p.waitForTimeout(900);
await run('bonus','doSpin(true,-40)',8500);
await b.close()})();
