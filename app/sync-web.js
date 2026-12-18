// Copies the built game (repo root) into www/ so the store and test apps carry it inside.
// The layout matches the website: the game at play/, shared files (scripts, icons, fonts, vendor) beside it.
// Run rr-game-src/build.py first, then: npm run sync
const fs=require("fs"),path=require("path");
const ROOT=path.resolve(__dirname,".."),OUT=path.join(__dirname,"www");
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(path.join(OUT,"play"),{recursive:true});
fs.copyFileSync(path.join(ROOT,"play","index.html"),path.join(OUT,"play","index.html"));
for(const f of ["browser-config.js","rooftop-app.js","manifest.webmanifest","venues.json"])fs.copyFileSync(path.join(ROOT,f),path.join(OUT,f));
for(const d of ["icons","fonts","vendor"])fs.cpSync(path.join(ROOT,d),path.join(OUT,d),{recursive:true});
// iPhone builds (RR_IOS=1, set by the iOS workflows) carry their own wording from ios-copy.json: "tour" instead of
// "crawl", "rooftop" instead of "bar", and no 18+ safety sheet. Android, RR Dev and the website keep the original text.
// Every phrase on the list must still be in the game, so a reworded line in the template fails the build instead of
// quietly slipping back to the old wording on iPhone.
if(process.env.RR_IOS==="1"){
  const pairs=JSON.parse(fs.readFileSync(path.join(__dirname,"ios-copy.json"),"utf8")).sort((a,b)=>b[0].length-a[0].length);
  const files=[path.join(OUT,"rooftop-app.js"),path.join(OUT,"play","index.html")],txt=files.map(f=>fs.readFileSync(f,"utf8"));
  const missing=[];
  for(const [a,b] of pairs){let hit=0;for(let i=0;i<txt.length;i++){const n=txt[i].split(a).length-1;if(n){hit+=n;txt[i]=txt[i].split(a).join(b)}}if(!hit)missing.push(a)}
  if(missing.length){console.error("ios-copy.json phrases no longer in the game:\n  "+missing.join("\n  "));process.exit(1)}
  files.forEach((f,i)=>fs.writeFileSync(f,txt[i]));
  console.log("iPhone wording applied ("+pairs.length+" phrases)");
}
// The app opens www/index.html: hand straight over to the game, keeping any link details.
// The target must name the file. Inside the app, Capacitor answers any address without a file extension
// (like "play/") with the root index.html, so "play/" would loop back here forever and the app never opens.
const GAME="play/index.html";
fs.writeFileSync(path.join(OUT,"index.html"),'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html{background:#FBF7F0}@media(prefers-color-scheme:dark){html{background:#000}}</style><script>location.replace("'+GAME+'"+location.search+location.hash)</script></head><body></body></html>\n');
if(!/\.html$/.test(GAME)||!fs.existsSync(path.join(OUT,GAME))){console.error("The start page must point at an existing .html file inside the app.");process.exit(1)}
// Store builds must never point at the website. Only the RR Dev build (RR_DEV=1) loads the live game.
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,"capacitor.config.json"),"utf8"));
if(cfg.server&&cfg.server.url&&process.env.RR_DEV!=="1"){console.error("capacitor.config.json has server.url set: store and test builds must carry the game inside.");process.exit(1)}
console.log(cfg.server&&cfg.server.url?"RR Dev: the app loads "+cfg.server.url:"game copied to www/ (bundled)");
