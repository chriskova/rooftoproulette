// Buying and restoring show a centred "…ing" box that blocks taps and Back; a locked form sheet can't be closed.
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 14 Pro'],viewport:{width:393,height:852}});
await ctx.addInitScript(()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));let owned=[];const info=()=>({entitlements:{active:Object.fromEntries(owned.map(x=>[x,{productIdentifier:x}]))},allPurchasedProductIdentifiers:owned});
 window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{Purchases:{configure:async()=>{},getProducts:async()=>({products:[{identifier:'house_rules',priceString:'$3.99'},{identifier:'double_spin',priceString:'$3.99'}]}),
  getCustomerInfo:async()=>({customerInfo:info()}),purchaseStoreProduct:async({product})=>{await W(1500);owned.push(product.identifier);return{customerInfo:info()}},restorePurchases:async()=>{await W(1200);return{customerInfo:info()}}}}}});
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(1200);
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.safeOK=1;save();go('hist')});await p.waitForTimeout(500);
await p.evaluate(()=>wcPage({deck:'house'}));await p.waitForTimeout(2500);
console.log('button:',await p.evaluate(()=>$('pkBuy').textContent));
await p.click('#pkBuy');await p.waitForTimeout(500);
console.log('busy open:',await p.evaluate(()=>$('busyDlg').open),'| text:',await p.evaluate(()=>$('busyDlg').innerText),'| back held:',await p.evaluate(()=>appBack()&&$('busyDlg').open&&!!$('wcPage')));
await p.screenshot({path:'out/t-buying.png'});
await p.waitForTimeout(1600);
console.log('after: busy',await p.evaluate(()=>$('busyDlg').open),'| unlocked dlg',await p.evaluate(()=>$('unlDlg')&&$('unlDlg').open),'| owned',await p.evaluate(()=>packOwned('house')));
await p.screenshot({path:'out/t-unlocked.png'});
await p.click('#abMix');await p.waitForTimeout(500);
await p.evaluate(()=>{restorePacks()});await p.waitForTimeout(400);console.log('restore busy:',await p.evaluate(()=>$('busyDlg').open&&$('busyDlg').innerText));await p.screenshot({path:'out/t-restoring.png'});
await p.waitForTimeout(1300);console.log('restore done busy:',await p.evaluate(()=>$('busyDlg').open));
await p.evaluate(()=>{sheet('<h3>Test</h3><div class="acts"><button class="btn">x</button></div>');sheetLock(true);closeSheet()});await p.waitForTimeout(300);
console.log('locked sheet stays:',await p.evaluate(()=>$('sheet').open),'| back held:',await p.evaluate(()=>appBack()&&$('sheet').open));
await p.evaluate(()=>{sheetLock(false);closeSheet()});
console.log('errors',e);await b.close()})();
