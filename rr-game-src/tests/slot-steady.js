// Set your zone: the slider stays put whether Skip visited is greyed, live, or swapped for the nothing-open note
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const e=[];const p=await (await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:860}})).newPage();p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(300);const T=(f,a)=>p.evaluate(f,a);
const setup=async(hour,visit,skip)=>{await T(([hour,visit,skip])=>{const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));const t=new Date(d);t.setHours(hour,0,0,0);S.onboarded=true;S.test=true;S.ff=t-d;S.seenHow={rush:1,rr:1};S.fake={lat:-33.8688,lng:151.2093};
  H.length=0;const near=playable(inCircle({lat:-33.8688,lng:151.2093},1),false).filter(v=>openOK(v,now()));if(visit)H.push({id:'hx',city:'Sydney',mode:'rush',len:60,visits:(visit==='all'?near:near.slice(0,3)).map(v=>({id:v.id,arrivedAt:now()-86400000,leftAt:now()-86300000,counted:true}))});
  S.quick=null;S.wiz={step:1,len:60,rr:false,newOnly:skip,z:{lat:-33.8688,lng:151.2093,r:.5}};save();go('wiz')},[hour,visit,skip]);await p.waitForTimeout(1800)};
const st=()=>T(()=>({slider:Math.round($('rrR').getBoundingClientRect().top),pill:$('rrN').textContent,row:$('zSkipC').innerText.replace(/\n/g,' / '),dis:$('zSkipC').classList.contains('dis'),warn:!$('zWarn').hidden&&$('zWarnT').textContent,btn:document.querySelector('#cta .btn').textContent+(document.querySelector('#cta .btn').disabled?' (off)':'')}));
await setup(17,null,false);console.log('fresh  ',await st());await p.screenshot({path:'out/slot-fresh.png',clip:{x:0,y:480,width:412,height:380}});
await setup(17,'some',false);console.log('visited',await st());await p.screenshot({path:'out/slot-visited.png',clip:{x:0,y:480,width:412,height:380}});
await setup(4,'some',false);console.log('closed ',await st());await p.screenshot({path:'out/slot-closed.png',clip:{x:0,y:480,width:412,height:380}});
await setup(17,'all',true);console.log('allskip',await st());await p.screenshot({path:'out/slot-allskip.png'});
// while sliding the slot keeps what it showed, then settles on release
await setup(4,'some',false);await T(()=>{zSliding=true;S.ff+=13*3600000;wizRepaint()});console.log('sliding',await st());await T(()=>{zSliding=false;wizRepaint()});console.log('release',await st());
console.log('errors',e);await b.close()})();
