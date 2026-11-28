// Wildcards: the switch panel, the full Wildcards page, decks, buying in test mode, and the centred card pop-up
// node wcpage.js $(realpath ../../play/index.html) [dark]
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(process.env.X?{executablePath:process.env.X}:{});const e=[];
const c=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:process.argv[3]==='dark'?'dark':'light'});await c.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
const p=await c.newPage();p.on('pageerror',x=>e.push(x.message));await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(700);
const shot=async n=>{await p.waitForTimeout(450);await p.screenshot({path:`/tmp/wc-${n}.png`})};
const st=()=>p.evaluate(()=>({page:!!$("wcPage"),title:$("wcPage")&&$("wcPage").querySelector(".sphead b").textContent,sheet:$("sheet").open,pop:!!($("cpop")&&$("cpop").open)}));
await p.evaluate(()=>{S.onboarded=true;S.ob=2;S.seenHow={rush:1,rr:1};S.tpacks={spin:1};S.twplayed={};WILDS.slice(0,4).forEach(t=>S.twplayed[t]=1);PACKS[1].cards.forEach(c=>S.twplayed[c.t]=1);save();go('hist')});await p.waitForTimeout(500);
// My Tab → page
await p.evaluate(()=>wcPage());await shot('1-page');console.log('page',await st());
await p.click('#wcPage [data-dv="free"]');await shot('2-deck');console.log('deck',await st());
await p.click('#wcPage [data-dt]');await shot('3-pop');console.log('pop',await st());
console.log('efp',await p.evaluate(()=>{const el=document.elementFromPoint(20,40);const r=$('cpop').getBoundingClientRect();return [el&&el.tagName,el&&el.id,r.top,r.left,r.width,r.height,getComputedStyle($('cpop')).position]}));await p.mouse.click(20,40);await p.waitForTimeout(300);console.log('pop closed',await st());
await p.click('#wpBack');await p.waitForTimeout(300);console.log('back to list',await st());
await p.click('#wcPage [data-wp="house"]');await shot('4-preview');console.log('preview',await st());
await p.click('#pkBuy');await shot('5-afterbuy');console.log('after buy',await st());
await p.click('#abMix');await p.waitForTimeout(400);console.log('bought',await st(),await p.evaluate(()=>packOwned("house")));
await p.click('#wpBack');await p.waitForTimeout(300);console.log('list again',await st());
await p.click('#wpBack');await p.waitForTimeout(500);console.log('closed',await st());
await p.evaluate(()=>{delete S.tpacks.house;save()});
// pre-crawl pill → switch panel
await p.evaluate(()=>{S.game={id:"g1",mode:"rush",len:60,visits:[],skipped:[],center:{lat:-33.8688,lng:151.2093},radius:2,cz:{type:"me",r:2},areas:["CBD"],city:"Sydney",started:false,test:true,target:"the-glenmore",wild:{id:"the-glenmore",text:WILDS[0],leg:0,shown:1}};S.fake={lat:-33.8688,lng:151.2093};save();go('play')});await p.waitForTimeout(800);
const pill=await p.$('[data-mx="deck"]');console.log('pill',!!pill);
{if(pill)await pill.click();else await p.evaluate(()=>deckSheet());await shot('6-panel');const h0=await p.evaluate(()=>$("sheet").getBoundingClientRect().height);
  await p.click('#sheetBody [data-dv="spin"]');await p.waitForTimeout(400);console.log('row toggles',await p.evaluate(()=>packOn("spin")),'panel h same',h0===await p.evaluate(()=>$("sheet").getBoundingClientRect().height));
  await p.click('#dsMore');await shot('7-store');console.log('store',await st());
  await p.click('#wpBack');await p.waitForTimeout(500);console.log('store back closes',await st())}
// bar card wildcard → pop-up → See all decks
const w=await p.$('#v-play .wild');console.log('wild on card',!!w);
if(w){await w.click();await shot('8-cardpop');console.log('card pop',await st());await p.click('#cpMore');await p.waitForTimeout(500);console.log('see all',await st());await p.evaluate(()=>appBack());await p.waitForTimeout(400);console.log('appBack',await st())}
console.log('errors',e);await b.close()})();
