const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;const w=WP();WILDS.slice(0,6).forEach(t=>w[t]=1);save();go('play');deckPop('free')});await p.waitForTimeout(500);
await p.click('#deckDlg [data-dt]');for(let i=0;i<3;i++){await p.waitForTimeout(110);await p.screenshot({path:`out/dp${i}.png`})}
await p.waitForTimeout(500);await p.screenshot({path:'out/dp3.png'});
await p.click('#cpX');await p.waitForTimeout(500);const st=await p.evaluate(()=>({deck:$('deckDlg').open,card:$('cpop').open}));
console.log(st,e);await b.close()})();
