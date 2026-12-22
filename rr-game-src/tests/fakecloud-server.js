// A stand-in for the cloud in tests: node fakecloud-server.js [port]. Docs live in memory, keyed by path.
// Writes are checked against the same rules as firebase/firestore.rules (keep the two in step). A write that breaks one is
// refused like the real database would, and listed at /denied. Callers that don't say who they are (?u=) aren't checked.
const http=require('http'),D={},DENIED=[],port=+process.argv[2]||8787;
const dm=(o,v)=>{for(const k in v){const x=v[k];if(x&&typeof x==='object'&&!Array.isArray(x)&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))dm(o[k],x);else o[k]=x}return o};   // nested maps merge, like Firestore's merge
const cp=v=>v===undefined?null:JSON.parse(JSON.stringify(v)),same=(a,b)=>canon(a)===canon(b);
const canon=v=>v&&typeof v==='object'&&!Array.isArray(v)?'{'+Object.keys(v).sort().map(k=>k+':'+canon(v[k])).join()+'}':Array.isArray(v)?'['+v.map(canon).join()+']':JSON.stringify(v===undefined?null:v);
const changed=(a,b)=>[...new Set(Object.keys(a||{}).concat(Object.keys(b||{})))].filter(k=>!same((a||{})[k],(b||{})[k]));
function allowed(u,p,was,to){const s=p.split('/');
  if(s[0]==='users'){if(s[2]==='invites'&&s[1]!==u)return was==null&&to&&to.fromUid===u&&Object.keys(to).every(k=>['from','fromUid','at'].includes(k))&&String(to.from).length<40;return s[1]===u}
  if(s[0]!=='live')return true;if(to==null)return false;if(String(to.g||'').length>=200000)return false;if(was==null)return to.host===u;
  if(String(to.rec||'').length>=400000)return false;if(was.host===u)return true;const ch=changed(was,to);
  if(ch.every(k=>k==='members')&&changed(was.members,to.members).every(k=>k===u))return true;
  const take=to.host===u&&ch.every(k=>['host','hostName','beat','prevHost','members'].includes(k)),m=(was.members||{})[u]||{};
  return take&&(Date.now()-was.beat>150000||(m.ping>0&&(was.pongs||{})[u]!==m.ping&&Date.now()-m.ping>2500))}
http.createServer((q,s)=>{const url=new URL(q.url,'http://x'),p=url.searchParams.get('p'),u=url.searchParams.get('u'),m=url.pathname.slice(1);let b='';
  q.on('data',c=>b+=c);q.on('end',()=>{s.setHeader('Access-Control-Allow-Origin','*');s.setHeader('Content-Type','application/json');let out=null;
    const put=v=>{if(u&&!allowed(u,p,D[p]??null,v)){DENIED.push({u,p,ch:changed(D[p],v)});out={denied:true};return}if(v==null)delete D[p];else D[p]=v;out=true};
    if(m==='get')out=D[p]??null;else if(m==='set')put(JSON.parse(b));else if(m==='merge')put(dm(cp(D[p])||{},JSON.parse(b)));
    else if(m==='cas'){const x=JSON.parse(b);if(JSON.stringify(D[p]??null)===x.was)put(x.v);else out=false}   // a transaction: only lands if nobody else wrote in between
    else if(m==='del')put(null);else if(m==='list')out=Object.keys(D).filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(k=>Object.assign({_id:k.split('/').pop()},D[k]));
    else if(m==='dump')out=D;else if(m==='denied')out=DENIED;s.end(JSON.stringify(out))})}).listen(port,()=>console.log('fakecloud on',port));
