// Store builds (bundled native app) never enter test mode: ?test, a saved test flag and the 10-tap logo all do nothing. The website still can.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const f='file://'+process.argv[2];
async function run(native){const ctx=await b.newContext({...devices['Pixel 7']});
  if(native)await ctx.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,Plugins:{},getPlatform:()=>'android'}});
  await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
  const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
  await p.goto(f+'?test');await p.waitForTimeout(800);const a=await p.evaluate(()=>S.test);
  await p.evaluate(()=>{S.test=true;S.ff=5;save()});await p.reload();await p.waitForTimeout(800);const saved=await p.evaluate(()=>S.test);
  await p.evaluate(()=>{S.test=false;save()});await p.goto(f);await p.waitForTimeout(800);
  await p.evaluate(()=>{for(let i=0;i<10;i++)$("logo").click()});await p.waitForTimeout(300);const taps=await p.evaluate(()=>S.test);
  console.log(native?'store app':'website','| ?test:',a,'| saved flag after reload:',saved,'| 10 taps:',taps,'| errors:',e.length?e:'none');await ctx.close()}
await run(false);await run(true);await b.close()})();
