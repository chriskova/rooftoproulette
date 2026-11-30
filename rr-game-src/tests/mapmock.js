const {chromium,devices}=require('playwright');
const CSS=`
.crawlmf .num.pnum{box-shadow:0 0 0 4px rgba(245,184,61,.28),0 0 18px 2px rgba(245,184,61,.6),0 2px 6px rgba(0,0,0,.45)!important}
.crawlmf .pin:not(.big):not(.seen){width:12px!important;height:12px!important;border-width:2px!important;opacity:.8}
.crawlmf .pin.big{animation:none!important;background:none!important;border:0!important;box-shadow:none!important;width:0!important;height:0!important}
.npin{position:absolute;pointer-events:none;filter:drop-shadow(0 0 0 #fff) drop-shadow(0 2px 4px rgba(0,0,0,.45))}
html.dark .npin.tear{filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}
.nxlbl{position:absolute;left:50%;bottom:calc(100% + 46px);transform:translateX(-50%);white-space:nowrap;background:#17140f;color:#fff;border:1.5px solid #F5B83D;border-radius:999px;padding:4px 10px 4px 9px;font:700 12px/1.2 var(--ui);box-shadow:0 3px 10px rgba(0,0,0,.4);pointer-events:none}
.nxlbl b{color:#F5B83D;font-weight:800;letter-spacing:.06em;font-size:10.5px;margin-right:5px}
html:not(.dark) .nxlbl{background:#fff;color:#1a1408}
html:not(.dark) .nxlbl b{color:#B67A0A}
.crawlmf .pin.off{width:9px!important;height:9px!important;border-width:1.5px!important;opacity:.7}
`;
(async()=>{const b=await chromium.launch();
for(const scheme of ['dark','light'])for(const mock of [0]){
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860},colorScheme:scheme,timezoneId:'Australia/Sydney'});const p=await ctx.newPage();
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
if(mock)await p.addStyleTag({content:CSS});
await p.evaluate(()=>{{const d=new Date();d.setHours(20,0,0,0);S.ff=d-Date.now()}S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;S.tips.mapOpened=1;S.tips.map2=1;
 const t0=now()-60*6e4;const ids=inCircle(st,.5).map(v=>v.id).filter(x=>x!=='hotel-sweeney-s').slice(0,3);
 S.game={id:'g1',city:'Sydney',mode:'rush',len:120,radius:.5,startedAt:t0,endsAt:t0+72e5,started:true,startPos:st,center:st,areas:['Sydney CBD'],visits:ids.map((id,i)=>({id,arrivedAt:t0+(i*15+1)*6e4,leftAt:t0+(i*15+10)*6e4,counted:true})),trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5},target:'hotel-sweeney-s',targetAt:now()};save();go('play')});
await p.waitForTimeout(800);await p.click('#pMap');await p.waitForTimeout(2200);
if(mock)await p.evaluate(([mock,LOGO])=>{const pin=document.querySelector('.crawlmf .pin.big');const h=pin.parentElement;h.style.position='relative';h.style.overflow='visible';
 const dk=document.documentElement.classList.contains('dark'),edge=dk?'#0f1218':'#fff';const w=document.createElement('div');w.className='npin'+(mock===1?' tear':'');
 if(mock===1){w.innerHTML=`<svg width="32" height="42" viewBox="0 0 32 42"><path d="M16 1.5C8 1.5 1.5 7.8 1.5 15.6 1.5 26 16 40.5 16 40.5S30.5 26 30.5 15.6C30.5 7.8 24 1.5 16 1.5Z" fill="#F5B83D" stroke="${edge}" stroke-width="2.5"/><g transform="translate(7.5,7) scale(.72)" fill="none" stroke="#1a1408" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14l-7 8z"/><path d="M12 12v8M8 20h8"/></g></svg>`;Object.assign(w.style,{left:'50%',bottom:'50%',transform:'translateX(-50%)'})}
 else{w.innerHTML=`<img src="data:image/png;base64,${LOGO}" width="34" height="43">`;w.style.filter=`drop-shadow(1.5px 0 0 ${edge}) drop-shadow(-1.5px 0 0 ${edge}) drop-shadow(0 1.5px 0 ${edge}) drop-shadow(0 -1.5px 0 ${edge}) drop-shadow(0 2px 4px rgba(0,0,0,.45))`;Object.assign(w.style,{left:'calc(50% - 12px)',bottom:'50%'})}
 h.appendChild(w);const l=document.createElement('div');l.className='nxlbl';l.innerHTML='<b>NEXT</b>'+byId(G().target).name;h.appendChild(l)},[mock,require('fs').readFileSync('out/logo-lt.txt','utf8')]);await p.waitForTimeout(200);
await p.screenshot({path:`out/mk-${scheme}-${mock}.png`});await ctx.close()}
await b.close()})();
