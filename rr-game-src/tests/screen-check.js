// Screen check: opens every screen and sheet and holds each one to the published standards, so layout and state bugs show up here first.
// Based on Android's core app quality checklist (the T- names below are Google's own test names) plus the layout rules in CLAUDE.md.
//   node screen-check.js $(realpath ../../play/index.html) [filter]      SHOTS=1 keeps a screenshot of every screen in out/sc/
// Rules
//   TARGET    T-Touch_Target_Size   everything tappable reacts within a 48 x 48 area (or right up to its neighbour)
//   CONTRAST  T-Visual_Contrast     4.5:1 for text, 3:1 for large text
//   NAME      T-Content_Description every button says what it is to a screen reader
//   CUT       T-Line_Length         no text cut off or running out of its box
//   WIDE      T-Line_Length         nothing runs off the side of the screen
//   OVERLAP   UI standards          the clock and titles never run into the buttons beside them
//   SMALL     UI standards          no text under 11px
//   GAP       CLAUDE.md             a heading never sits tight on what follows
//   BACK      T-Back_Nav            back always leads home within a few presses, never stuck
//   STATE     T-State_Preservation  closing the app and reopening it comes back to the same screen
//   OPEN                            a sheet that was asked for is really on screen (and stays there)
//   ERROR     T-Stability_ANR       no errors
const {chromium,devices}=require('playwright');const fs=require('fs');
const FILE=process.argv[2],ONLY=process.argv[3]||'';
const CONFIGS=[['light',360,640,100],['dark',360,640,100],['light',412,915,100],['light',360,740,130]];
const photo='data:image/jpeg;base64,'+fs.readFileSync(__dirname+'/fixtures/crew.jpg').toString('base64');
const night=`(()=>{const d=new Date();const s=sydAt(Date.now());let m=19*60-s.min;if(m<0)m+=1440;S.ff=m*60000})()`;
const crawl=`S.game={id:'g1',mode:'rush',len:60,visits:[],skipped:[],center:{lat:-33.8662,lng:151.2059},radius:1,cz:{type:'me',r:1},areas:['CBD'],city:'Sydney',started:true,startedAt:now()-600000,endsAt:now()+3000000,startPos:{lat:-33.8662,lng:151.2059},moves:[],trail:[],jp:{k:'spins',claimed:true,leg:9}};`;
const past=`(()=>{const t0=now()-864e5,ids=['the-glenmore','harbour-view-hotel','the-mercantile','henry-deane','smoke-bar'];const st={lat:-33.859,lng:151.207};H.length=0;for(let k=0;k<3;k++){const t=t0-k*3*864e5;H.push({id:'h'+k,city:'Sydney',mode:'rush',len:60,radius:.8,startedAt:t,endsAt:t+36e5,endedAt:t+36e5,started:true,ended:true,startPos:st,center:st,areas:['The Rocks'],visits:ids.slice(0,5-k).map((id,i)=>({id,arrivedAt:t+i*9*6e4+24e4,leftAt:t+i*9*6e4+66e4,counted:true})),trail:[],moves:[]})}saveH()})();`;
// name, how to get there, options: state=route that must survive a restart
const SCREENS=[
 ['intro',`S.onboarded=false;S.intro=0;go('intro')`,{first:1}],
 ['intro-2',`S.onboarded=false;S.intro=1;go('intro')`,{first:1}],
 ['intro-3',`S.onboarded=false;S.intro=2;go('intro')`,{first:1}],
 ['home',`go('home')`,{state:'home'}],
 ['home-tab',past+`go('home')`,{state:'home'}],
 ['location',`go('perm')`,{}],
 ['setup-1',`$('newGame').click()`,{state:'wiz'}],
 ['setup-2',`$('newGame').click();setTimeout(()=>$('wNext').click(),500)`,{state:'wiz',wait:2200}],
 ['setup-3',`$('newGame').click();setTimeout(()=>$('wNext').click(),500);setTimeout(()=>{const b=$('wNext')||$('wStart')||document.querySelector('#cta button');b.click()},2200)`,{state:'play',wait:4200}],
 ['rr-setup',`S.quick={step:0,from:null};save();go('quick')`,{state:'quick'}],
 ['play-ready',crawl+`save();go('play')`,{state:'play'}],
 ['play-bar',crawl+`setTarget(byId('the-glenmore'),{lat:-33.8662,lng:151.2059});save();go('play')`,{state:'play',wait:1500}],
 ['play-at-bar',crawl+`S.game.visits.push({id:'the-glenmore',arrivedAt:now()-3e5,leftAt:null});S.fake={lat:byId('the-glenmore').lat,lng:byId('the-glenmore').lng};save();go('play')`,{state:'play',wait:1500}],
 ['play-menu',crawl+`save();go('play');setTimeout(()=>openMenu(),300)`,{state:'play'}],
 ['practice',`startDemo()`,{}],
 ['mini-bar',crawl+`save();go('home')`,{state:'play'}],
 ['summary',past+`S.lastEnd='h0';S.rackEnd='h0';save();go('end')`,{state:'end',wait:1500}],
 ['rooftops',`go('bars')`,{state:'bars',wait:1500}],
 ['rooftop-card',`go('bars');barSheet(byId('the-glenmore'))`,{state:'bars',wait:1300}],
 ['my-tab-empty',`H.length=0;saveH();go('hist')`,{state:'hist'}],
 ['my-tab',past+`go('hist')`,{state:'hist'}],
 ['stat-visits',past+`go('hist');visitsSheet()`,{state:'hist'}],
 ['stat-crawls',past+`go('hist');crawlsSheet()`,{state:'hist'}],
 ['list-favs',past+`go('hist');listSheet('fav')`,{state:'hist'}],
 ['settings',`settingsSheet()`,{}],
 ['permissions',`settingsSheet();setTimeout(()=>permSheet(),400)`,{wait:2000}],
 ['contact',`settingsSheet();setTimeout(()=>$('stSup').click(),300)`,{}],
 ['how',`howSheet()`,{}],
 ['city',`citySheet()`,{}],
 ['sign-in',`signInSheet()`,{}],
 ['sign-in-email',`emailSheet('in')`,{}],
 ['sign-up-email',`emailSheet('up')`,{}],
 ['name',`nameSheet(()=>{})`,{}],
 ['join',`joinSheet('abc')`,{}],
 ['no-location',`noLocSheet(()=>{})`,{}],
 ['far-city',`farCitySheet()`,{}],
 ['decks',crawl+`save();packsSheet()`,{}],
 ['deck-cards',`packSheet(PACKS[0].id)`,{}],
].filter(s=>!ONLY||s[0].includes(ONLY));

// runs in the page
function audit(){const out=[];const seen=new Set();
 const add=(r,el,m)=>{const id=el?((el.id&&'#'+el.id)||(typeof el.className==='string'&&el.className.trim()?'.'+el.className.trim().split(/\s+/)[0]:el.tagName.toLowerCase())):'';const t=el?(el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\s+/g,' ').slice(0,28):'';const k=r+id+t+m.split(' ')[0];if(!seen.has(k)){seen.add(k);out.push([r,`${id} "${t}" ${m}`])}};
 const dl=[...document.querySelectorAll('dialog[open]')].pop(),pg=[...document.querySelectorAll('.setpage.on')].pop();
 const root=dl||pg||document.getElementById('app')||document.body;
 const vis=e=>{const r=e.getBoundingClientRect();if(r.width<1||r.height<1||r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)return false;return e.checkVisibility?e.checkVisibility({opacityProperty:true,visibilityProperty:true}):true};
 const hitOf=(x,y)=>document.elementFromPoint(x,y);
 const TAP='button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=switch],[role=tab]';
 for(const e of root.querySelectorAll(TAP)){if(!vis(e)||e.disabled||e.getAttribute('aria-disabled')==='true'||e.closest('.cr')||e.closest('.leaflet-container,.maplibregl-map,.gm-style'))continue;const r=e.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const top=hitOf(cx,cy);const mine=n=>n&&(n===e||e.contains(n)||(n.tagName==='LABEL'&&n.contains(e)));if(!mine(top))continue;   // covered or part way off screen
  const nm=(e.getAttribute('aria-label')||e.textContent||e.title||e.placeholder||(e.labels&&e.labels[0]&&e.labels[0].textContent)||(e.querySelector&&e.querySelector('img[alt]')&&e.querySelector('img[alt]').alt)||'').trim();
  if(!nm&&!e.getAttribute('aria-labelledby'))add('NAME',e,'has no name');
  // grow outwards until a tap stops landing on it; a neighbour that takes over is fine, dead space is not
  const reach=(dx,dy)=>{for(let d=0;d<=24;d++){const x=cx+dx*d,y=cy+dy*d;if(x<0||y<0||x>=innerWidth||y>=innerHeight)return 24;const n=hitOf(x,y);if(!mine(n))return n&&(n.closest(TAP)||!n.contains(e))?24:d}return 24};
  const w=reach(-1,0)+reach(1,0),h=reach(0,-1)+reach(0,1);
  if(r.bottom<=innerHeight&&r.top>=0&&(w<46||h<46))add('TARGET',e,`${w}x${h}`)}
 // text
 const rgb=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;if(/^color\(srgb/.test(c))return [m[0]*255,m[1]*255,m[2]*255,m[3]==null?1:+m[3]];return [+m[0],+m[1],+m[2],m[3]==null?1:+m[3]]};
 const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
 for(const e of root.querySelectorAll('.sfield:empty')){if(!vis(e))continue;const c=document.createElement('canvas').getContext('2d'),cs=getComputedStyle(e);c.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const o=c.measureText(e.dataset.hint||'').width-e.clientWidth;if(o>1&&parseFloat(cs.fontSize)<18)add('CUT',e,`hint "${e.dataset.hint}" ${Math.round(o)}px too long`)}
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.data.trim();if(!t)continue;const e=n.parentElement;if(!e||!vis(e)||/^(STYLE|SCRIPT|OPTION)$/.test(e.tagName)||e.closest('[aria-hidden=true],.leaflet-container,.maplibregl-map'))continue;
  const rg=document.createRange();rg.selectNodeContents(n);const r=rg.getBoundingClientRect();if(r.width<2||r.height<2)continue;const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize);
  const x=r.left+r.width/2,y=r.top+r.height/2;const on=x>=0&&y>=0&&x<innerWidth&&y<innerHeight;const st=on?document.elementsFromPoint(x,y):[];const at=st.indexOf(e);if(on&&at>0&&!e.contains(st[0]))continue;if(on&&at<0&&!(st[0]&&(e.contains(st[0])||st[0].contains(e))))continue;
  if(fs<10.9)add('SMALL',e,fs.toFixed(1)+'px');
  if(r.right>innerWidth+1||r.left<-1){let sc=false;for(let a=e;a&&a!==root;a=a.parentElement)if(/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)){sc=true;break}if(!sc)add('WIDE',e,`runs ${Math.round(Math.max(r.right-innerWidth,-r.left))}px off the side`)}
  if(!e.closest('#reelBox'))for(let a=e,k=0;a&&k<4;a=a.parentElement,k++){const c=getComputedStyle(a);const b=a.getBoundingClientRect();if(/auto|scroll/.test(c.overflowX))break;if(/hidden|clip/.test(c.overflow+c.overflowX+c.overflowY)){if(c.textOverflow!=='ellipsis'&&c.webkitLineClamp==='none'&&(r.right>b.right+2||r.bottom>b.bottom+3)&&b.height>0&&a.scrollWidth-a.clientWidth<400)add('CUT',e,`${Math.round(Math.max(r.right-b.right,r.bottom-b.bottom))}px cut off`);break}
   if(a.matches('button,.btn')&&r.right>b.right+1){add('CUT',e,'spills out of its button');break}if(/auto|scroll/.test(c.overflowX+c.overflowY))break}
  // contrast against whatever is painted underneath; skipped over photos, maps and gradients (a screenshot has to judge those)
  let fg=rgb(cs.color);if(!fg||cs.webkitTextFillColor&&rgb(cs.webkitTextFillColor)&&rgb(cs.webkitTextFillColor)[3]===0)continue;let op=1;for(let a=e;a;a=a.parentElement)op*=+getComputedStyle(a).opacity;if(e.closest(':disabled,[aria-disabled=true]')||op<.5)continue;fg[3]*=op;
  const lay=[];let ok=false,skip=false;for(const el of (at>=0?st.slice(at):st)){if(/^(IMG|CANVAS|VIDEO|svg|path|IFRAME)$/.test(el.tagName)){skip=true;break}const c=getComputedStyle(el);if(c.backgroundImage!=='none'){skip=true;break}const b=rgb(c.backgroundColor);if(b&&b[3]>0){lay.push(b);if(b[3]>=.99){ok=true;break}}}
  if(skip||!st.length)continue;let bg=ok?lay.pop():[255,255,255,1];while(lay.length)bg=over(lay.pop(),bg);const f=over(fg,bg);const a=lum(f),b=lum(bg);const cr=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);const big=fs>=24||(fs>=18.6&&+cs.fontWeight>=700)||/^[›‹·→]$/.test(t);
  if(cr<(big?3:4.5)-.05)add('CONTRAST',e,`${cr.toFixed(2)} needs ${big?3:4.5} (${Math.round(fs)}px)`)}
 for(const h of root.querySelectorAll('h1,h2,h3,h4,.sgh,.eyebrow,.lbl')){if(!vis(h)||!h.textContent.trim()||h.closest('.bar'))continue;   // the name over a photo card's details is one block
  let s=h.nextElementSibling;while(s&&!vis(s))s=s.nextElementSibling;if(!s)continue;const R=document.createRange();R.selectNodeContents(h);const a=R.getBoundingClientRect(),c=s.getBoundingClientRect();let top=c.top;
  if(!/btn|card|row|grp|opts|seg/.test(s.className)){const R2=document.createRange();R2.selectNodeContents(s);const q=R2.getBoundingClientRect();if(q.height)top=q.top}const g=top-a.bottom;if(g<4&&g>-20&&c.left<a.right&&c.right>a.left)add('GAP',h,`${Math.round(g)}px above the next thing`)}
 for(const row of root.querySelectorAll('.ptop,.appbar,.fv-top,.sphead')){if(!vis(row))continue;const bs=[...row.querySelectorAll('button,.count')].filter(vis);for(const t of row.querySelectorAll('.clock b,.clock small,h1,h2,b')){if(!vis(t)||t.closest('button,.count'))continue;const R=document.createRange();R.selectNodeContents(t);const a=R.getBoundingClientRect();for(const x of bs){const c=x.getBoundingClientRect();const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left),oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(ox>1&&oy>6)add('OVERLAP',t,`runs ${Math.round(ox)}px into ${x.id||x.className}`)}}
  for(const c of row.querySelectorAll('.count'))if(vis(c)&&c.scrollWidth>c.clientWidth+1)add('CUT',c,'squeezed')}
 if(document.scrollingElement.scrollWidth>innerWidth+1)add('WIDE',null,`page scrolls sideways ${document.scrollingElement.scrollWidth-innerWidth}px`);
 return out}

(async()=>{const b=await chromium.launch();if(process.env.SHOTS)fs.mkdirSync(__dirname+'/out/sc',{recursive:true});const found=new Map();
 const note=(r,scr,m,cfg)=>{const k=r+'|'+m.replace(/\d+(\.\d+)?/g,'#');if(!found.has(k))found.set(k,{r,m,scr:new Set(),cfg:new Set()});found.get(k).scr.add(scr);found.get(k).cfg.add(cfg)};
 const run=async([scheme,w,h,tz])=>{const cfg=`${scheme} ${w} ${tz}%`;
  for(const [name,js,o] of SCREENS){const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:w,height:h},colorScheme:scheme,geolocation:{latitude:-33.8662,longitude:151.2059},permissions:['geolocation']});
  await ctx.route(/^https?:/,r=>r.abort());
  const p=await ctx.newPage();let errs=[];p.on('pageerror',x=>errs.push(x.message));
   try{await p.goto('file://'+FILE+'?test');await p.waitForTimeout(250);
    if(tz!==100)await p.addStyleTag({content:`html{-webkit-text-size-adjust:${tz}%!important;text-size-adjust:${tz}%!important}`});
    await p.evaluate(([n,first])=>{S.firstPlay=1;if(!first){S.onboarded=true;S.ob=2}S.sound=false;S.city='Sydney';S.safeOK=Date.now()*2;S.seenHow={rush:1,rr:1};S.tips={swipe:1,enroute:1,night:1,cam:1};S.cam=false;S.game=null;S.wiz=null;S.quick=null;H.length=0;(0,eval)(n);S.fake={lat:-33.8662,lng:151.2059};here={lat:-33.8662,lng:151.2059,acc:8};save();if(!first)go('home')},[night,!!o.first]);
    await p.addStyleTag({content:'#testFab{display:none!important}'});await p.evaluate(ph=>VENUES.forEach(v=>phMem[v.id]={url:ph}),photo);
    await p.evaluate(c=>{(0,eval)(c)},js);await p.waitForTimeout(o.wait||1000);
    if(/\w+Sheet\(|openMenu|stSup/.test(js.replace('settingsSheet()',''))&&!await p.evaluate(()=>!!document.querySelector('dialog[open]')))note('OPEN',name,'never opened, or closed itself',cfg);
    for(const [r,m] of await p.evaluate(audit))note(r,name,m,cfg);
    if(process.env.SHOTS)await p.screenshot({path:`${__dirname}/out/sc/${name}-${scheme}-${w}-${tz}.png`});
    if(w===360&&scheme==='light'){
     if(o.state){const was=await p.evaluate(()=>[S.route,S.wiz&&S.wiz.step].join());await p.reload();await p.waitForTimeout(700);const is=await p.evaluate(()=>[S.route,S.wiz&&S.wiz.step].join());if(o.state==='play'?!is.startsWith('play'):was!==is)note('STATE',name,`was on ${was}, reopened on ${is}`,cfg);
}
     if(!o.first){let i=0,left=false;for(;i<8;i++){left=await p.evaluate(()=>appBack()===false);await p.waitForTimeout(350);if(left)break}if(!left)note('BACK',name,'still not home after 8 presses',cfg)}}
   }catch(x){errs.push('check failed: '+x.message.split('\n')[0])}
   for(const m of new Set(errs))note('ERROR',name,m,cfg);await ctx.close()}};
 await Promise.all([run(CONFIGS[0]).then(()=>run(CONFIGS[2])),run(CONFIGS[1]).then(()=>run(CONFIGS[3]))]);
 await b.close();const L=[...found.values()].sort((a,b)=>a.r.localeCompare(b.r)||b.scr.size-a.scr.size);
 for(const f of L)console.log(f.r.padEnd(9),f.m,' <-',[...f.scr].slice(0,4).join(', ')+(f.scr.size>4?` +${f.scr.size-4}`:''),'['+[...f.cfg].join('; ')+']');
 console.log(L.length?`\n${L.length} problems on ${SCREENS.length} screens`:`ALL GOOD: ${SCREENS.length} screens`);process.exit(L.length?1:0)})();
