// Crawl card (end screen) fits one screen with no scrolling, with 1 and 5 rooftops, light and dark.
// node end-fit.js $(realpath ../../play/index.html) [tag]
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const tag=process.argv[3]||'x';const out=[];
for(const [w,h,dark] of [[412,860,false],[412,860,true],[412,760,false],[375,640,false]])for(const nb of [1,5]){
const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:w,height:h},colorScheme:dark?'dark':'light'});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await ctx.route('**/i/v0/e/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(300);
await p.evaluate(nb=>{S.onboarded=true;const t0=Date.now()-864e5,st={lat:-33.865,lng:151.207};
 const ids=['sky-bar-shell-house','the-bristol','hotel-sweeney-s','taylor-s-rooftop','jimmy-s-rooftop'].filter(id=>byId(id)).slice(0,nb);let t=t0+3e5;
 const visits=ids.map((x,i)=>{const v={id:x,arrivedAt:t,leftAt:t+(i==0&&nb==1?.5:8)*6e4,counted:true};t+=9e5;return v});
 H.length=0;H.push({id:'a',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:t0,endsAt:t0+36e5,endedAt:t0+36e5,started:true,ended:true,startPos:st,center:st,areas:['CBD'],visits,trail:[],moves:[],bodDone:true,barOfDay:nb>1?ids[2]:undefined});
 H.push({...H[0],id:'b'});saveH();
 try{window.cloudOn=()=>true;window.signedIn=()=>false;S.siNudged=false}catch(e){}
 S.lastEnd='a';save();go('end')},nb);
await p.waitForTimeout(1500);
const m=await p.evaluate(()=>{const v=$('v-end');return {sh:v.scrollHeight,ch:v.clientHeight,nudge:!!$('siNudge')}});
out.push(`${w}x${h} ${dark?'dark':'light'} ${nb} bars: scroll ${m.sh} vs ${m.ch} ${m.sh>m.ch+1?'SCROLLS':'fits'} nudge:${m.nudge} ${e.join(';')}`);
await p.screenshot({path:`out/end-${tag}-${w}x${h}${dark?"d":"l"}-${nb}.png`});await ctx.close()}
console.log(out.join('\n'));await b.close()})();
