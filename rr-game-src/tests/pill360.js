const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();for(const w of [412,360]){const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:w,height:800}});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+process.argv[2]+'?test');await p.waitForTimeout(400);
await p.evaluate(()=>{S.onboarded=true;S.safeOK=true;S.test=true;S.fake={lat:-33.8688,lng:151.2093};S.city='Sydney';const st={lat:-33.8688,lng:151.2093};S.tips.night=1;
 S.game={id:'g1',city:'Sydney',mode:'rush',len:60,radius:.5,startedAt:null,endsAt:null,started:false,startPos:st,center:st,areas:['Sydney CBD'],visits:[],trail:[],moves:[],excluded:[],cz:{type:'me',lat:st.lat,lng:st.lng,r:.5}};S.own={house:1};save();go('play')});
await p.waitForTimeout(900);
console.log(w,await p.evaluate(()=>[...document.querySelectorAll('.mixline.pre .mixp')].map(x=>x.textContent.trim()).join(' | ')),e);
await p.screenshot({path:`out/pill${w}.png`,clip:{x:0,y:200,width:w,height:140}});await ctx.close()}
await b.close()})();
