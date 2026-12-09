// Decks: My Tab shows Wildcards before the first crawl; on a store build, a deck the store returned no price for is hidden, others show their price.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 14 Pro'],viewport:{width:393,height:852}});
await ctx.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{Purchases:{configure:async()=>{},getProducts:async()=>({products:[{identifier:'house_rules',priceString:'$3.99'}]}),getCustomerInfo:async()=>({customerInfo:{entitlements:{active:{}},allPurchasedProductIdentifiers:[]}})}}}});
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(1200);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.firstPlay=1;S.safeOK=1;save();go('hist')});await p.waitForTimeout(900);
const card=await p.$('#hDeck');console.log('My Tab wildcards card before first crawl:',!!card,'| canBuy:',await p.evaluate(()=>canBuy()));
const gap=await p.evaluate(()=>{const a=$('hStart').getBoundingClientRect(),c=$('hDeck').getBoundingClientRect();return Math.round(c.top-a.bottom)});console.log('gap button→card px:',gap);
await p.screenshot({path:'out/t341-mytab.png'});
if(card){await card.click();await p.waitForTimeout(2500);console.log('Wildcards page:',JSON.stringify(await p.evaluate(()=>$('wcPage').innerText.replace(/\s+/g,' ').slice(0,200))));await p.screenshot({path:'out/t341-wc.png'})}
console.log('toBuy:',await p.evaluate(()=>toBuy().map(x=>x.id)));
console.log('errors',e);await b.close()})();
