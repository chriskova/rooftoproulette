// Makes every simulated phone think it's 7pm in Sydney, so tests that need open rooftops pass at any hour.
// node -r ./evening.js live-identity.js <play/index.html>
const pw=require('playwright');
const syd=new Date(new Date().toLocaleString('en-US',{timeZone:'Australia/Sydney'}));
let min=19*60-(syd.getHours()*60+syd.getMinutes());if(min<0)min+=1440;const SHIFT=min*60000;
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async o=>{const b=await launch(o),nc=b.newContext.bind(b);
  b.newContext=async c=>{const ctx=await nc(c);await ctx.addInitScript(s=>{const D=Date,n=D.now.bind(D);
    class E extends D{constructor(...a){if(a.length)super(...a);else super(n()+s)}static now(){return n()+s}}window.Date=E},SHIFT);return ctx};return b};
