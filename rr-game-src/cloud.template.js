
/* ---------- accounts and live crawls ----------
   Optional sign-in (Google) backs up My Tab and links you to the people you crawl with.
   Live crawls: the spinner’s phone sends the crawl to the cloud when something happens (spin, arrive, leave)
   and a small "still here" every 2 minutes. Anyone with the invite link follows along live.
   One spinner at a time: they can hand the spin over, and if their phone can’t be reached for 5 minutes
   a follower can take over. When the crawl ends it lands on every follower’s tab.
   Backend: Firebase (Auth + Firestore) when data/config.json has "firebase"; ?fakecloud uses a local stand-in for tests.
   Nothing here runs, and none of it shows, until one of those is set. */
const FB_CFG=(window.RR_CONFIG&&RR_CONFIG.firebase)||null,FAKE_CLOUD=/[?&]fakecloud\b/.test(location.search);
const cloudOn=()=>((!!FB_CFG&&!S.test)||FAKE_CLOUD||S.test)&&!DEMO();   // test mode: friends and live crawls are simulated on the phone (simBackend)
const BEAT_MS=40000,STALE_MS=150000;   // the host checks in every 40 s; nothing for 2½ minutes and followers are offered the spin
// the last signed-in account, kept on the phone: shown straight away on launch while Firebase confirms it
const ME_KEY="rr-me";const meCached=()=>{try{const m=JSON.parse(localStorage.getItem(ME_KEY)||"null");return m&&m.uid?Object.assign(m,{anon:false,cached:true}):null}catch(e){return null}};
const meKeep=u=>{try{if(u&&!u.anon)localStorage.setItem(ME_KEY,JSON.stringify({uid:u.uid,name:u.name||"",photo:u.photo||"",email:u.email||"",via:u.via||""}));else if(u)localStorage.removeItem(ME_KEY)}catch(e){}};
let ME=meCached(),CLP=null,liveUnsub=null,liveDoc=null,inviteUnsub=null;
// Whose crawls the phone's tab holds: an account's uid, or "" for crawls played signed out (those are yours, and join the
// first account you sign in to). Signing out puts that account's tab away on the phone; signing back in brings it out.
// Another account never picks up someone else's crawls. Phones from before this: the tab belongs to whoever's signed in.
const OWN_KEY="rr-tab-owner",STASH_KEY="rr-tab:";
try{if(localStorage.getItem(OWN_KEY)===null)localStorage.setItem(OWN_KEY,(ME&&ME.uid)||"")}catch(e){}
const tabOwner=()=>{try{return localStorage.getItem(OWN_KEY)||""}catch(e){return ""}};

// Is this account's sign-in still saved on the phone (Firebase keeps it in IndexedDB, or localStorage as a fallback)?
// true or false, or null when the phone's storage couldn't be read (then it's treated as still there).
function authStored(uid){const inLS=()=>{try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^firebase:authUser:/.test(k)&&(JSON.parse(localStorage.getItem(k))||{}).uid===uid)return true}}catch(e){}return false};
  return new Promise(res=>{const t=setTimeout(()=>res(inLS()||null),1500),no=()=>{clearTimeout(t);res(inLS()||null)};try{const q=indexedDB.open("firebaseLocalStorageDb");
    let fresh=false;q.onupgradeneeded=()=>{fresh=true;try{q.transaction.abort()}catch(e){}};q.onblocked=no;q.onerror=()=>{if(!fresh)return no();clearTimeout(t);res(inLS())};   /* no Firebase storage on the phone at all: nothing saved */
    q.onsuccess=()=>{const db=q.result;try{const g=db.transaction("firebaseLocalStorage","readonly").objectStore("firebaseLocalStorage").getAll();
      g.onsuccess=()=>{clearTimeout(t);db.close();res((g.result||[]).some(r=>r&&r.value&&r.value.uid===uid)||inLS())};g.onerror=()=>{db.close();no()}}
      catch(e){db.close();no()}}}catch(e){no()}})}
// ----- backend: Firebase -----
function fbBackend(){return new Promise((res,rej)=>{
  const go_=()=>{try{const F=window.RRFB,app=F.initializeApp(FB_CFG);
    /* sign-in kept in localStorage first: Android clears a page's IndexedDB when the phone runs low on space, not localStorage.
       A sign-in already saved in IndexedDB is found there and moved across. */
    const auth=F.initializeAuth(app,{persistence:[F.browserLocalPersistence,F.indexedDBLocalPersistence]}),db=(()=>{// keep a copy of the database on the phone (Firestore bills a reconnect within 30 min as a resume, not a fresh query); fall back to memory if the phone’s storage can’t hold it
          try{return F.initializeFirestore(app,F.persistentLocalCache?{localCache:F.persistentLocalCache()}:{})}catch(e){console.warn("firestore cache",e);return F.initializeFirestore(app,{})}})();
    const d=p=>F.doc(db,...p.split("/")),c=p=>F.collection(db,...p.split("/"));
    const linkOrIn=async(cred,P,name)=>{const u=auth.currentUser;let r;
      if(!u)return F.signInWithCredential(auth,cred);   /* no guest account on the phone right now: just sign in */
      try{r=await F.linkWithCredential(u,cred)}
      catch(e){if(e.code==="auth/credential-already-in-use"||e.code==="auth/email-already-in-use")return F.signInWithCredential(auth,P.credentialFromError(e)||cred);throw e}
      if(!r.user.displayName){const pd=(r.user.providerData||[])[0]||{},n=name||pd.displayName,o={};if(n)o.displayName=n;if(pd.photoURL)o.photoURL=pd.photoURL;
        // the account is already linked by now: a failed name/photo update must not turn a sign-in into an error
        if(n)try{await F.updateProfile(r.user,o)}catch(e){console.warn("profile",e)}}
      return r};
    const meOf=u=>{const pd=(u.providerData||[]).find(x=>x&&(x.displayName||x.email))||{};
      return {uid:u.uid,anon:u.isAnonymous,name:u.displayName||pd.displayName||"",photo:u.photoURL||pd.photoURL||"",email:u.email||pd.email||"",via:(pd.providerId||"").replace(".com",""),verified:!!u.emailVerified}};
    res({
      /* No user: normally a guest account starts. But if this phone was signed in, and the sign-in is still sitting in the phone's
         storage, Firebase just couldn't read it this time (the page reloading for an update while the old one was still writing
         it). A guest account would overwrite it and sign you out, so reload once and read it again instead. */
      onUser:cb=>F.onAuthStateChanged(auth,u=>{if(u){try{sessionStorage.removeItem("rr-auth-retry")}catch(e){}cb(meOf(u));return}
        const was=meCached(),anon=()=>F.signInAnonymously(auth).catch(e=>console.warn("anon",e));
        if(!was||signingOut)return anon();
        // Signed in on this phone, but Firebase came back with nobody. You're only ever signed out by Sign out (or uninstalling):
        authStored(was.uid).then(st=>{let tried=0;try{tried=+sessionStorage.getItem("rr-auth-retry")||0}catch(e){}
          track("auth_missing",{stored:st,retry:tried});
          if(st!==false){
            // the sign-in is still saved (or the phone's storage couldn't be checked): Firebase just couldn't read it this time,
            // usually the page reloading for an update. Read it again; never start a guest account over the top of it.
            if(tried<2){try{sessionStorage.setItem("rr-auth-retry",String(tried+1))}catch(e){}setTimeout(()=>location.reload(),tried?1200:300);return}
            cb(was);return}   // still unreadable: carry on as you, and the next launch reads it again
          // the account itself is gone (deleted or shut off from elsewhere): signed out for real, so the tab goes away with it,
          // exactly like Sign out, and comes back if that account signs in again
          if(tabOwner()===was.uid)tabPutAway(was.uid);toast("You’ve been signed out. Sign in to get your crawls back.",4500);
          anon()})}),
      // linking Google, Apple or email onto this phone’s guest account keeps the same user, so Firebase sends no sign-in event: read it back
      now:()=>auth.currentUser?meOf(auth.currentUser):null,
      current:async()=>{const u=auth.currentUser;if(!u)return null;try{await u.reload()}catch(e){}return auth.currentUser?meOf(auth.currentUser):null},
      emailUp:async(email,pass,name)=>{const cred=F.EmailAuthProvider.credential(email,pass);const r=await F.linkWithCredential(auth.currentUser,cred);if(name)await F.updateProfile(r.user,{displayName:name});
        // a confirmation email, so a typo in the address shows up now rather than when a password reset never arrives
        try{await F.sendEmailVerification(r.user)}catch(e){console.warn("verify email",e)}await r.user.reload();return r},
      verifyAgain:()=>F.sendEmailVerification(auth.currentUser),
      emailIn:(email,pass)=>F.signInWithEmailAndPassword(auth,email,pass),
      resetPw:email=>F.sendPasswordResetEmail(auth,email),
      // a new email only takes over once its link is tapped; the password proves it's you first
      changeEmail:async(to,pass)=>{const u=auth.currentUser;await F.reauthenticateWithCredential(u,F.EmailAuthProvider.credential(u.email,pass));await F.verifyBeforeUpdateEmail(u,to)},
      rename:n=>F.updateProfile(auth.currentUser,{displayName:n}),
      refresh:()=>auth.currentUser,
      tokens:async()=>{const u=auth.currentUser;if(!u)return null;return {id:await u.getIdToken(),refresh:u.refreshToken,uid:u.uid,key:FB_CFG.apiKey,project:FB_CFG.projectId}},
      // Google and Apple both end in a Firebase credential, linked onto this phone’s anonymous account so its data comes along
      // (or, if that Google/Apple account already exists, signed into instead).
      google:async(picked)=>{let cred=null;
        if(NATIVE&&IOSNAT){const o=await PLG.RRSignIn.google({clientId:RR_CONFIG.googleIosClientId});if(picked)picked();cred=F.GoogleAuthProvider.credential(o.idToken)}
        else if(NATIVE){const o=await PLG.GoogleAuth.signIn({webClientId:RR_CONFIG.googleWebClientId});if(picked)picked();cred=F.GoogleAuthProvider.credential(o.idToken)}
        if(cred)return linkOrIn(cred,F.GoogleAuthProvider,null);
        const u=auth.currentUser,p=new F.GoogleAuthProvider();try{return await F.linkWithPopup(u,p)}catch(e){if(e.code==="auth/credential-already-in-use")return F.signInWithCredential(auth,F.GoogleAuthProvider.credentialFromError(e));throw e}},
      apple:async(picked)=>{const raw=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,"0")).join("");
        const o=await PLG.RRSignIn.apple({nonce:raw});if(picked)picked();
        const cred=new F.OAuthProvider("apple.com").credential({idToken:o.idToken,rawNonce:raw});
        // Apple only shares the name the first time someone signs in to the app
        return linkOrIn(cred,F.OAuthProvider,[o.givenName,o.familyName].filter(Boolean).join(" ")||null)},
      // Apple asks apps to cut their access when an account is deleted: a fresh Apple sign-in gives the code to revoke with
      revokeApple:async()=>{const raw=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,"0")).join("");
        const o=await PLG.RRSignIn.apple({nonce:raw});if(o.authorizationCode)await F.revokeAccessToken(auth,o.authorizationCode)},
      signOut:async()=>{await F.signOut(auth);if(NATIVE)try{PLG.GoogleAuth.signOut().catch(()=>{})}catch(e){}},
      deleteMe:async()=>{await F.deleteUser(auth.currentUser)},
      get:async p=>{const s=await F.getDoc(d(p));return s.exists()?s.data():null},
      set:(p,v,merge)=>F.setDoc(d(p),v,merge?{merge:true}:{}),
      del:p=>F.deleteDoc(d(p)),
      list:async p=>(await F.getDocs(c(p))).docs.map(x=>Object.assign({_id:x.id},x.data())),
      // only docs written since a point in server time ("u" is stamped by the server, so phone clocks don’t matter)
      listSince:async(p,ms)=>(await F.getDocs(F.query(c(p),F.where("u",">",new Date(ms))))).docs.map(x=>Object.assign({_id:x.id},x.data())),
      ts:()=>F.serverTimestamp(),
      watch:(p,cb)=>F.onSnapshot(d(p),{includeMetadataChanges:true},s=>cb(s.exists()?s.data():null,!!(s.metadata&&s.metadata.fromCache)),e=>console.warn("watch",e)),
      watchList:(p,cb)=>F.onSnapshot(c(p),s=>cb(s.docs.map(x=>Object.assign({_id:x.id},x.data())),!!(s.metadata&&s.metadata.fromCache)),e=>console.warn("watchList",e)),
      tx:(p,fn)=>F.runTransaction(db,async t=>{const r=d(p),s=await t.get(r),v=fn(s.exists()?s.data():null);if(v===undefined)return false;t.set(r,v);return true})})}catch(e){rej(e)}};
  if(window.RRFB)return go_();
  const sc=document.createElement("script");sc.src=(window.RR_ROOT||"")+"vendor/firebase/rr-firebase.js";sc.onload=go_;sc.onerror=()=>rej(new Error("firebase didn’t load"));document.head.appendChild(sc)})}

// ----- backend: a stand-in for tests (?fakecloud=http://127.0.0.1:PORT, served by tests/fakecloud-server.js) -----
function fakeBackend(){
  const base=(location.search.match(/fakecloud=([^&]+)/)||[])[1];const U=decodeURIComponent(base||"http://127.0.0.1:8787");
  const req=(m,p,v)=>fetch(`${U}/${m}?p=${encodeURIComponent(p)}&u=${ME?ME.uid:uid}`,v===undefined?{}:{method:"POST",body:JSON.stringify(v)}).then(r=>r.json()).then(x=>{if(x&&x.denied)throw Object.assign(new Error("denied "+p),{code:"permission-denied"});return x});
  let uid=sessionStorage.getItem("rrfake-uid");if(!uid){uid="u"+Math.random().toString(36).slice(2,8);sessionStorage.setItem("rrfake-uid",uid)}
  let user={uid,anon:true,name:"",photo:"",email:""};const ucbs=[];
  // like the real thing, a sign-in survives closing the app
  const keep=()=>{try{localStorage.setItem("rrfake-user",JSON.stringify(user))}catch(e){}};try{const o=JSON.parse(localStorage.getItem("rrfake-user")||"null");if(o&&!o.anon&&o.uid===uid)user=o}catch(e){}ucbs.push(keep);
  const poll=(f,get)=>{let last,on=true;const t=async()=>{if(!on)return;try{const v=await get(),k=JSON.stringify(v);if(k!==last){last=k;f(v)}}catch(e){}setTimeout(t,400)};t();return()=>{on=false}};
  return Promise.resolve({
    onUser:cb=>{ucbs.push(cb);setTimeout(()=>cb(user),0)},
    now:()=>user,
    google:async()=>{user=Object.assign({},user,{anon:false,name:sessionStorage.getItem("rrfake-name")||"Test Person",email:"test@example.com"});ucbs.forEach(f=>f(user))},
    signOut:async()=>{user={uid,anon:true,name:"",photo:"",email:""};ucbs.forEach(f=>f(user))},
    verifyAgain:async()=>true,
    emailUp:async(email,pass,name)=>{if(pass.length<8)throw {code:"auth/weak-password"};user=Object.assign({},user,{anon:false,name:name||"",email,via:"password"});ucbs.forEach(f=>f(user))},
    emailIn:async(email,pass)=>{if(pass!=="secret1")throw {code:"auth/invalid-credential"};user=Object.assign({},user,{anon:false,name:"Email Person",email,via:"password"});ucbs.forEach(f=>f(user))},
    resetPw:async()=>true,
    changeEmail:async(to,pass)=>{if(pass!=="longenough"&&pass!=="secret1")throw {code:"auth/invalid-credential"};return true},
    rename:async n=>{user=Object.assign({},user,{name:n})},
    deleteMe:async()=>{user={uid,anon:true,name:"",photo:"",email:""};ucbs.forEach(f=>f(user))},
    get:p=>req("get",p),set:(p,v,merge)=>req(merge?"merge":"set",p,v),del:p=>req("del",p,null),list:p=>req("list",p),
    watch:(p,cb)=>poll(cb,()=>req("get",p)),watchList:(p,cb)=>poll(cb,()=>req("list",p)),
    tx:async(p,fn)=>{for(let i=0;i<20;i++){const o=await req("get",p),was=JSON.stringify(o),v=fn(o);if(v===undefined)return false;if(await req("cas",p,{was,v}))return true}throw new Error("tx")}})}

// ----- backend: test mode. Nothing leaves the phone. You’re signed in as "You", and two simulated friends,
// Sam and Jess, answer invites, follow your crawl, invite you to theirs and play their crawls out (a step every ~25 s).
const SIM={docs:{},w:{},wl:{},quiet:{},manual:{},B:null,t:null};
const SIMF=[{uid:"sim-sam",n:"Sam"},{uid:"sim-jess",n:"Jess"}],SIMSTEP=25000;
// a merge write merges nested maps too (members, pongs), the way Firestore does
const simMerge=(o,v)=>{for(const k in v){const x=v[k];if(x&&typeof x==="object"&&!Array.isArray(x)&&o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k]))simMerge(o[k],x);else o[k]=x}return o};
function simBackend(){
  const me={uid:"sim-me",anon:false,name:S.myName||"You",photo:"",email:"you@test",via:"google"};
  try{SIM.docs=JSON.parse(localStorage.getItem("rr-sim")||"{}")}catch(e){SIM.docs={}}
  const cp=v=>v==null?null:JSON.parse(JSON.stringify(v)),par=p=>p.split("/").slice(0,-1).join("/");
  const list=pp=>Object.keys(SIM.docs).filter(k=>par(k)===pp).map(k=>Object.assign({_id:k.split("/").pop()},cp(SIM.docs[k])));
  const fire=p=>{(SIM.w[p]||[]).forEach(cb=>setTimeout(()=>cb(cp(SIM.docs[p]||null)),0));const pp=par(p);(SIM.wl[pp]||[]).forEach(cb=>setTimeout(()=>cb(list(pp)),0))};
  const put=(p,v)=>{if(v==null)delete SIM.docs[p];else SIM.docs[p]=cp(v);try{localStorage.setItem("rr-sim",JSON.stringify(SIM.docs))}catch(e){}fire(p)};
  const sub=(m,p,cb)=>{(m[p]=m[p]||[]).push(cb);return()=>{m[p]=(m[p]||[]).filter(x=>x!==cb)}};
  put(`users/${me.uid}`,Object.assign({},SIM.docs[`users/${me.uid}`]||{},{mates:Object.fromEntries(SIMF.map(f=>[f.uid,{n:f.n,t:Date.now()}]))}));
  const B={onUser:cb=>setTimeout(()=>cb(me),0),refresh:()=>me,
    google:async()=>{},apple:async()=>{},emailUp:async()=>{},emailIn:async()=>{},resetPw:async()=>true,verifyAgain:async()=>true,deleteMe:async()=>{},revokeApple:async()=>{},
    signOut:async()=>{toast("Test mode keeps you signed in",2200)},rename:async n=>{me.name=n},
    get:async p=>cp(SIM.docs[p]||null),set:async(p,v,merge)=>put(p,merge?simMerge(cp(SIM.docs[p]||{}),v):v),del:async p=>put(p,null),list:async p=>list(p),
    watch:(p,cb)=>{setTimeout(()=>cb(cp(SIM.docs[p]||null)),0);return sub(SIM.w,p,cb)},
    watchList:(p,cb)=>{setTimeout(()=>cb(list(p)),0);return sub(SIM.wl,p,cb)},
    tx:async(p,fn)=>{const v=fn(cp(SIM.docs[p]||null));if(v===undefined)return false;put(p,v);return true}};
  SIM.B=B;if(!SIM.t)SIM.t=setInterval(simTick,2000);return Promise.resolve(B)}
const simFriend=uid=>SIMF.find(f=>f.uid===uid);
function simTick(){const B=SIM.B;if(!B)return;
  // an invite to Sam or Jess: they join that crawl a couple of seconds later
  SIMF.forEach(f=>Object.keys(SIM.docs).filter(k=>k.startsWith(`users/${f.uid}/invites/`)).forEach(k=>{B.del(k);simJoin(k.split("/").pop(),f)}));
  // their crawl moves only when you move it from the test panel; their phone still checks in so it doesn’t look gone
  Object.keys(SIM.docs).filter(k=>k.startsWith("live/")).forEach(k=>{const d=SIM.docs[k];if(d&&!d.ended&&simFriend(d.host)&&!SIM.quiet[k]&&Date.now()-(d.beat||0)>60000)B.set(k,{beat:Date.now()},true)});
  // and answers "are you there?" from a follower’s menu, the way a real phone does (not once it’s been made to go quiet)
  Object.keys(SIM.docs).filter(k=>k.startsWith("live/")).forEach(k=>{const d=SIM.docs[k];if(!d||d.ended||!simFriend(d.host)||SIM.quiet[k])return;const P=hostPongs(d);if(P)B.set(k,{pongs:P,beat:Date.now()},true)});
  // and their bar counts once they’ve been there 3 minutes, the way it does on a real phone
  Object.keys(SIM.docs).filter(k=>k.startsWith("live/")).forEach(k=>{const d=SIM.docs[k];if(!d||d.ended||!simFriend(d.host))return;let g;try{g=JSON.parse(d.g)}catch(e){return}const a=(g.visits||[]).find(v=>v.arrivedAt!=null&&!v.leftAt);
    if(a&&!a._inCount&&Date.now()+(d.off||0)-a.arrivedAt>=DWELL_MIN*60000)simAct(k,()=>{})});
  simYourSpin()}
function simYourSpin(){Object.keys(SIM.docs).filter(k=>k.startsWith("live/")).forEach(k=>{const d=SIM.docs[k];if(!d||d.ended||simFriend(d.host))return;let g;try{g=JSON.parse(d.g)}catch(e){return}
  const w=g.wild,m=w&&WMETA[w.text];if(!m||!m.multi||!wOpenNow(g,w))return;const wk=wKey(w);
  Object.entries(d.members||{}).forEach(([u,x])=>{if(!simFriend(u)||(x.ws&&x.ws.k===wk)||Math.random()>.35)return;SIM.B.set(k,{members:{[u]:Object.assign({},x,{ws:{k:wk,r:m.spin[Math.floor(Math.random()*m.spin.length)]}})}},true)})})}
function simJoin(id,f){return SIM.B.tx(`live/${id}`,d=>{if(!d||d.ended)return undefined;const m=Object.assign({},d.members||{});if(m[f.uid])return undefined;
  let gg={};try{gg=JSON.parse(d.g)}catch(e){}m[f.uid]={n:f.n,j:Date.now(),b:(gg.visits||[]).length};return Object.assign({},d,{members:m})})}
function simSpin(g,t){const c=g.center||{lat:-33.8688,lng:151.2093},been=new Set((g.visits||[]).map(v=>v.id));
  let P=VENUES.filter(v=>!been.has(v.id)&&dist(c,v)<=(g.radius||1.5)*1000);if(!P.length)P=VENUES.filter(v=>!been.has(v.id)).sort((a,b)=>dist(c,a)-dist(c,b)).slice(0,20);
  const v=P[Math.floor(Math.random()*P.length)];if(!v)return;g.target=v.id;g.tAt=t;
  g.wild=Math.random()<.5?{id:v.id,text:WILDS[Math.floor(Math.random()*WILDS.length)],shown:1}:null}
// one step of a crawl Sam or Jess is spinning: spin, walk (~25 s), arrive, stay (~35 s), leave and spin again
const simMin=(a,b)=>(a+Math.random()*(b-a))*60000;
function simDrive(k,force){const d=SIM.docs[k];let g;try{g=JSON.parse(d.g)}catch(e){return}
  let off=d.off||0;const real=Date.now(),cr=g.mode==="cruise";let ch=false;g.visits=g.visits||[];
  if(!d.simAt&&!force){SIM.B.set(k,{simAt:real,beat:real},true);return}   // just handed the spin: start their clock from now, not from the crawl’s start
  const jump=ms=>{off+=Math.max(0,ms-(real-(d.simAt||real)));t=real+off};let t=real+off;
  if(!cr&&g.started&&t>=g.endsAt){simEnd(k);return}
  const at=g.visits.find(v=>v.arrivedAt!=null&&!v.leftAt);
  if(at){if(force||real-(d.simAt||0)>=SIMSTEP*1.4){jump(simMin(15,30));if(!cr&&t>=g.endsAt){simEnd(k,g);return}at.leftAt=t;at.counted=true;simSpin(g,t);ch=true}}
  else if(g.target){if(!g.tAt){g.tAt=t;ch=true}
    else if(force||real-(d.simAt||0)>=SIMSTEP){jump(simMin(6,14));if(!cr&&g.started&&t>=g.endsAt){simEnd(k,g);return}g.visits.push({id:g.target,arrivedAt:t,counted:null});if(g.frz&&t<g.frz.until){g.endsAt-=g.frz.until-t;g.frz.until=t}
      if(g.wild&&g.wild.id!==g.target)g.wild=null;g.target=null;ch=true}}
  else{simSpin(g,t);ch=true}
  const patch={beat:real};if(ch){patch.g=JSON.stringify(g);patch.off=off;patch.simAt=real}
  if(!cr&&g.started&&t>=g.endsAt){SIM.B.set(k,patch,true).then(()=>simEnd(k));return}
  SIM.B.set(k,patch,true)}
function simEnd(k,g0){const d=SIM.docs[k];if(!d||d.ended)return;let g=g0;if(!g)try{g=JSON.parse(d.g)}catch(e){return}const t=Date.now()+(d.off||0),stop=g.mode==="cruise"?t:Math.min(t,g.endsAt||t);
  (g.visits||[]).forEach(v=>{if(v.arrivedAt!=null&&!v.leftAt){v.leftAt=Math.max(stop,v.arrivedAt+60000);v.counted=true}});
  const rec=Object.assign({},g,{id:g.id||("gsim"+t),ended:true,endedAt:stop,target:null,wild:null});
  SIM.B.set(k,{ended:true,rec:recForCloud(rec),g:JSON.stringify(rec),beat:Date.now()},true)}
// Sam or Jess starts a 1 hr crawl near you and invites you
async function simInvite(f){const B=await cloud();if(!SIM.B)return;const c=you()||{lat:-33.8688,lng:151.2093},t=Date.now(),len=60;
  // the same shape as a crawl started on a real phone, so it ends, lands on the tab and shows its card like one
  const g={id:"gsim"+t,city:S.city,test:true,mode:"rush",len,radius:1.5,newOnly:false,started:true,startedAt:t,endsAt:t+len*60000+45*60000,frz:{from:t,until:t+45*60000,start:true,zone:true,trip:true},
    center:{lat:c.lat,lng:c.lng},startPos:{lat:c.lat,lng:c.lng},areas:[nearestSuburb(c)],moves:[],voluntaryUsed:false,freeSkips:1,excluded:[],zone:{lat:c.lat,lng:c.lng,name:nearestArea(c)},
    visits:[],target:null,targetAt:null,targetFrom:null,ended:false,shownFinal:false};
  g.zoneN=playable(inCircle(c,g.radius),false).length;
  simSpin(g,t);const id="SIM"+t.toString(36);
  await B.set(`live/${id}`,{host:f.uid,hostName:f.n,g:JSON.stringify(g),beat:t,upd:t,members:{},ended:false,v:1,off:0,simAt:t});
  await B.set(`users/${ME.uid}/invites/${id}`,{from:f.n,fromUid:f.uid,at:t});return id}
// Sam or Jess follows your crawl (makes it live first if it isn’t)
async function simFollowMe(f){const g=G();if(!g||!g.started)return;await cloud();const id=await startLive();if(id)await simJoin(id,f)}
const simLiveKey=()=>{const id=S.follow||(G()&&G().live);return id?`live/${id}`:null};
function simQuiet(){const k=simLiveKey();if(!k||!SIM.docs[k])return;SIM.quiet[k]=1;SIM.B.set(k,{beat:Date.now()-STALE_MS-5000},true)}

// test mode simulates friends on this phone, unless two-phone mode is on: then live crawls go through the real backend
const testReal=()=>!!(S.test&&S.testLive&&(FB_CFG||FAKE_CLOUD));
// Test mode with Sam & Jess: crawl codes only exist on this phone, so a real phone can’t join one. Scanning a real phone’s
// code, or tapping "Invite a real phone", switches this phone to two-phone mode and carries on after the reload.
const testSimOn=()=>!!(S.test&&!testReal()&&(FB_CFG||FAKE_CLOUD));
function testGoReal(next){const g=S.game;if(g&&g.live)delete g.live;[S.wiz,S.quick].forEach(w=>{if(w&&w.live)delete w.live});   // sim crawl ids mean nothing to the real backend
  if(S.follow)S.follow=null;S.testLive=true;S.testNext=next;save();closeSheet();toast("Switching to two real phones…",1500);setTimeout(()=>location.reload(),400)}
function testNextRun(){const n=S.testNext;if(!n||!testReal())return;S.testNext=null;save();
  if(n.join)followLive(n.join);else if(n.invite&&G())setTimeout(liveInvite,600)}
function cloud(){if(!CLP){CLP=(S.test&&!testReal()?simBackend():FAKE_CLOUD?fakeBackend():fbBackend()).then(B=>new Promise(res=>{let first=true;B.onUser(u=>{const was=first&&ME&&ME.cached?null:ME;ME=u;if(first){first=false;res(B)}onUserChange(was,u)})})).catch(e=>{console.warn("cloud",e);CLP=null;throw e})}return CLP}
const signedIn=()=>!!(ME&&!ME.anon);
// after a sign-in, take the account straight from the backend rather than waiting for an event that may not come
async function syncMe(B){if(!B||!B.current)return;try{const u=await B.current();if(u&&(!ME||ME.uid!==u.uid||ME.anon!==u.anon||ME.name!==u.name||ME.email!==u.email)){const was=ME;ME=u;onUserChange(was,u)}}catch(e){console.warn("syncMe",e)}}
const myName=()=>(ME&&ME.name)||S.myName||"";
// Your account name goes with the crawl; other people see it by the naming rule (nameMap): first name, then last initial
// or full name only when someone else on the crawl shares the first name.
const crawlName=()=>String(myName()).trim().replace(/\s+/g," ");
// someone on a live crawl, named by the rule against everyone on it
const crawlWho=(d,u,n)=>(d&&nameMap(crawlPeople(d).map(([x,m])=>[x,m.n]))[u])||nFirst(n);
const nFirst=n=>String(n||"").trim().split(/\s+/)[0]||"";
// how people are shown: first name and last initial ("Sam K."). In a sentence ("Sam’s crawl") it’s just the first name.
const nShort=n=>{const p=String(n||"").trim().split(/\s+/).filter(Boolean);return p.length>1?p[0]+" "+p[p.length-1][0].toUpperCase()+".":p[0]||""};
const nIn=n=>nShort(n);
const canGoogle=()=>!!(FAKE_CLOUD||(FB_CFG&&(!NATIVE||(CAPX.getPlatform()==="android"&&RR_CONFIG.googleWebClientId)||(IOSNAT&&RR_CONFIG.googleIosClientId))));
// Sign in with Apple: on iPhone (Apple requires it next to Google there)
const canApple=()=>!!(FB_CFG&&IOSNAT);

function onUserChange(was,u){meKeep(u);if(typeof meOnCrawl==="function")setTimeout(()=>meOnCrawl(),0);
  if(u&&!u.anon&&(!was||was.anon||was.uid!==u.uid)){tabTakeOver(u.uid);tabSyncAll()}
  if(u)watchInvites();
  if($("setPage"))settingsSheet();if($("acctPage")){if(u&&!u.anon)accountPage();else closeAcct()}if(S.route==="hist")renderHist();if(u&&!u.anon){if($("siNudge"))$("siNudge").remove();if($("rcIn"))$("rcIn").remove()}
  if(S.follow||(S.game&&S.game.live))liveAttach();
}

// ----- sign in -----
const AUTH_ERR={"auth/invalid-credential":"Wrong email or password.","auth/wrong-password":"Wrong email or password.","auth/user-not-found":"No account with that email. Create one instead.","auth/email-already-in-use":"That email already has an account. Sign in instead.","auth/credential-already-in-use":"That email already has an account. Sign in instead.","auth/weak-password":"Use at least 8 characters.","auth/invalid-email":"That email doesn’t look right.","auth/too-many-requests":"Too many tries. Wait a minute and try again.","auth/network-request-failed":"No connection. Check your signal."};
const authErr=e=>AUTH_ERR[e&&e.code]||"Couldn’t sign in. Try again.";
const isCancel=e=>/cancel|popup-closed|user.?cancel/i.test(String(e&&(e.code||e.message)||e));
let signingIn=false;
// while a sign-in runs: the tapped button says so and the others can’t be tapped again
function siBusy(id){document.querySelectorAll("#sheet .acts button").forEach(b=>{if(id){b.disabled=true;if(b.id===id){b.dataset.h=b.innerHTML;b.innerHTML="Signing in…"}}else{b.disabled=false;if(b.dataset.h!=null){b.innerHTML=b.dataset.h;delete b.dataset.h}}})}
async function signIn(from,via){via=via||"google";if(signingIn)return false;signingIn=true;track("sign_in_tap",{from,via});
  siBusy(via==="apple"?"siA":"siG");let shut=false;
  // Google/Apple’s own sheet has closed: take ours down too, rather than leaving it up while Firebase finishes
  const picked=()=>{if(shut)return;shut=true;if($("sheet").open&&($("siG")||$("siA")))closeSheet();busyOn("Signing in…")};
  try{const B=await cloud();await(via==="apple"?B.apple(picked):B.google(picked));picked();
    const u=B.now&&B.now();if(u&&!u.anon&&(!ME||ME.anon||ME.uid!==u.uid)){const was=ME;ME=u;onUserChange(was,u)}
    syncMe(B);track("signed_in",{from,via});afterSignIn(from);return true}
  catch(e){console.warn("sign in",e);if(!isCancel(e)){
    // RR Dev only: show the real reason under the toast so sign-in problems can be diagnosed on the phone
    const dev=NATIVE&&/(^|\.)rooftoproulette\.com$/.test(location.hostname),why=dev?String((e&&(e.code||e.message))||e).slice(0,160):"";
    toast(esc(authErr(e))+(why?"<br><small>"+esc(why)+"</small>":""),dev?9000:3500)}return false}
  finally{signingIn=false;siBusy(null);busyOff()}}
// one sign-in sheet everywhere: Apple (iPhone), Google or email
// Signing in from Settings or the account button lists the perks; from an action, just the line that action needs.
const PERK_TAB=()=>`<div>${I.check}<span><b>Save your tab</b><small>Keep your crawls, photos and saved lists across devices</small></span></div>`;
const PERK_LIVE=()=>`<div>${I.check}<span><b>Share your crawl live</b><small>Let friends follow every spin and the timer from their own phones</small></span></div>`;
function signInSheet(why,from,title){from=from||"sheet";
  const perks=(from==="acct"||from==="settings"||from==="sheet"||from==="mytab")?PERK_TAB()+PERK_LIVE():"";
  sheet(`<h3>${title||"Sign in"}</h3>${why?`<p class="note">${why}</p>`:""}
    ${perks?`<div class="aperks">${perks}</div>`:""}
    <div class="acts">
    ${canApple()?`<button class="btn apple" type="button" id="siA">${AIC} Continue with Apple</button>`:""}
    ${canGoogle()?`<button class="btn" type="button" id="siG">${GIC} Continue with Google</button>`:""}
    <button class="btn dark" type="button" id="siE">${I.mail||MAILI} Continue with email</button></div>`,()=>{
    if($("siA"))$("siA").onclick=()=>signIn(from,"apple");if($("siG"))$("siG").onclick=()=>signIn(from);$("siE").onclick=()=>emailSheet("in",from)})}
const EYE_ON='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.5-.6 4.9-1.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
const MAILI='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg>';
function emailSheet(mode,from,em){const up=mode==="up";
  sheet(`<h3>${up?"Create an account":"Sign in with email"}</h3>
    <div class="aform">${up?`<div class="nrow"><input class="cnin" id="aeName" maxlength="24" autocomplete="given-name" autocapitalize="words" placeholder="First name"><input class="cnin" id="aeLast" maxlength="24" autocomplete="family-name" autocapitalize="words" placeholder="Last name"></div>`:""}
    <input class="cnin" id="aeMail" type="email" autocomplete="email" inputmode="email" placeholder="Email" value="${esc(em||"")}">
    <div class="pwbox"><input class="cnin" id="aePw" type="password" autocomplete="${up?"new-password":"current-password"}" placeholder="Password"><button class="pweye" type="button" id="aeEye" aria-label="Show password">${EYE_ON}</button></div>
    ${up?`<p class="pwhint">At least 8 characters</p>`:""}
    <p class="aerr" id="aeErr"></p></div>
    <div class="acts"><button class="btn" type="button" id="aeGo">${up?"Create account":"Sign in"}</button>
    <button class="txtbtn" type="button" id="aeSwap">${up?"Already have an account? Sign in":"New here? Create an account"}</button>
    ${up?"":`<button class="txtbtn" type="button" id="aeForgot">Forgot password</button>`}</div>`,()=>{
    const err=t=>{$("aeErr").textContent=t||""};
    // show/hide what you've typed (instead of a second "confirm" box), the way Google and Apple sign-up work
    $("aeEye").onclick=()=>{const f=$("aePw"),show=f.type==="password";f.type=show?"text":"password";$("aeEye").innerHTML=show?EYE_OFF:EYE_ON;$("aeEye").setAttribute("aria-label",show?"Hide password":"Show password")};
    $("aeSwap").onclick=()=>emailSheet(up?"in":"up",from,$("aeMail").value.trim());
    if($("aeForgot"))$("aeForgot").onclick=async()=>{const f=$("aeForgot"),m=$("aeMail").value.trim();if(!m){err("Type your email first.");return}if(f.disabled)return;
      const t=f.textContent;f.disabled=true;f.textContent="Sending…";
      try{const B=await cloud();await B.resetPw(m);err("");toast("Check your email for a reset link",3500)}catch(e){err(authErr(e))}finally{f.disabled=false;f.textContent=t}};
    const go=async()=>{const m=$("aeMail").value.trim(),pw=$("aePw").value,fn=up?$("aeName").value.trim().replace(/\s+/g," "):"",ln=up?$("aeLast").value.trim().replace(/\s+/g," "):"",nm=[fn,ln].filter(Boolean).join(" ");
      if(up&&!fn){err("Add your first name.");return}if(up&&!ln){err("Add your last name.");return}if(!m||!pw){err("Fill in your email and password.");return}if(up&&pw.length<8){err("Use at least 8 characters.");return}
      const b=$("aeGo"),lbl=b.innerHTML;b.disabled=true;b.classList.add("busy");b.innerHTML=`<span class="bspin" aria-hidden="true"></span>${up?"Creating account…":"Signing in…"}`;sheetLock(true);err("");
      try{const B=await cloud();if(up){await B.emailUp(m,pw,nm);S.myName=fn;save();const u=B.refresh&&B.refresh();if(u&&!FAKE_CLOUD){const was=ME;ME=Object.assign({},ME,{anon:false,name:nm,email:m,via:"password"});onUserChange(was,ME)}}else await B.emailIn(m,pw);await syncMe(B);
        sheetLock(false);track("signed_in",{from,via:"email",created:up});afterSignIn(from,up?"Account created · Confirmation email sent":null)}
      catch(e){console.warn(e);err(authErr(e));b.disabled=false;b.classList.remove("busy");b.innerHTML=lbl}finally{sheetLock(false)}};
    $("aeGo").onclick=go;$("aePw").onkeydown=e=>{if(e.key==="Enter")go()};setTimeout(()=>(up?$("aeName"):$("aeMail")).focus(),60)})}
// Your picture: one you added in the app (kept on your account), otherwise your Google/Apple photo, otherwise your initial
const PIC_KEY="rr-pic:";
const myPic=()=>{try{const p=ME&&ME.uid&&localStorage.getItem(PIC_KEY+ME.uid);if(p)return p}catch(e){}return (ME&&ME.photo)||""};
// your Google photo when there is one, otherwise your initial (also if the photo fails to load)
const meInitial=()=>esc(((ME&&(ME.name||ME.email))||"?")[0].toUpperCase());
const avatarHTML=big=>`<span class="aav${big?(big==="xl"?" xl":" big"):""}">${myPic()?`<img src="${esc(myPic())}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode(this.parentNode.dataset.i))">`:meInitial()}</span>`.replace('<span class="aav','<span data-i="'+meInitial()+'" class="aav');
// once you’re in: the account page if you came from the account button or Settings, otherwise just a toast
function afterSignIn(from,note){let k=0;const go=()=>{const first=((ME&&ME.name)||"").split(" ")[0],msg=note||(first?`Signed in as ${esc(first)}`:"Signed in"),ms=note?4000:2600;
    if(signedIn()&&from==="settings"){settingsSheet();toast(msg,ms)}
    else if(signedIn()&&from==="live"){closeSheet();toast(msg,note?4000:2000);setTimeout(liveInvite,350)}
    else if(signedIn()&&from==="join"&&joinPend){const id=joinPend;joinPend=null;closeSheet();toast(msg,ms);followLive(id)}
    else if(signedIn()){closeSheet();toast(msg,ms)}
    else toast("Couldn’t finish signing in. Try again.",3500)};
  if(signedIn())go();else{const t=setInterval(()=>{if(signedIn()||++k>25){clearInterval(t);go()}},100)}}
// Account: a full page like Settings, for when you’re signed in. Who you are, who you crawl with, your tab’s backup.
// App preferences (look, sound, creator mode) stay in Settings: they’re for this phone and work signed out too.
const fmtD=t=>new Date(t).toLocaleDateString("en-AU",{day:"numeric",month:"short",year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:"numeric"});
// Account: a full page inside Settings (One UI / Google account style). Who you are, how you sign in, privacy, sign out.
// The name comes from the account and can’t be changed here, so nobody can rename themselves on a crawl.
// App preferences (look, sound, creator mode) stay in Settings: they’re for this phone and work signed out too.
const VIA={google:"Google",apple:"Apple",password:"Email"};
function accountPage(){if(!signedIn()){signInSheet(null,"settings");return}
  let pg=$("acctPage");const fresh=!pg;
  if(fresh){pg=document.createElement("div");pg.id="acctPage";pg.className="setpage";document.body.appendChild(pg);
    try{history.pushState({acctPage:1},"")}catch(e){}requestAnimationFrame(()=>requestAnimationFrame(()=>pg.classList.add("on")))}
  if($("sheet").open)closeSheet();
  const nm=ME.name||myName()||"",via=VIA[ME.via]||"",unv=ME.via==="password"&&ME.verified===false;
  const row=(id,t,val,o)=>`<${id?"button":"div"} class="strow${id?"":" static"}${o&&o.cls?" "+o.cls:""}"${id?` type="button" id="${id}"`:""}><span class="t"><b>${t}</b></span>${val!=null?`<span class="sval">${val}</span>`:""}${id&&!(o&&o.noChev)?`<i class="chev">›</i>`:""}</${id?"button":"div"}>`;
  pg.innerHTML=`<div class="sphead"><button class="spback" type="button" id="apBack" aria-label="Back">${I.back}</button><b>Account</b></div><div class="spbody">
    <div class="aphero"><button class="appic" type="button" id="apPic" aria-label="Change profile picture">${avatarHTML("xl")}<span class="apcam">${I.camera}</span></button><h2>${esc(nm||"Your account")}</h2></div>
    <div class="sgrp">${ME.email?(unv?`<button class="strow" type="button" id="apVfy"><span class="t"><b>Email</b><small>Not confirmed</small></span><span class="sval">${esc(ME.email)}</span><i class="chev">›</i></button>`:ME.via==="password"?row("apMail","Email",esc(ME.email)):row(null,"Email",esc(ME.email))):""}${via?row(null,"Signed in with",via):""}${row("apBk","Backup",`<span id="apBkS">${bkLabel()}</span>`)}${ME.via==="password"?row("apPw","Change password"):""}</div>
    <div class="sgrp apout">${row("apOut","Sign out",null,{cls:"ctr",noChev:1})}</div>
    <div class="sgrp apdel">${row("apDel","Delete account",null,{cls:"danger ctr",noChev:1})}</div></div>`;
  pageAbove(pg);
  $("apBack").onclick=()=>{try{if(history.state&&history.state.acctPage)history.back();else closeAcct()}catch(e){closeAcct()}};
  if(typeof rcSync==="function"&&canBuy())rcInit().then(()=>rcSync());
  $("apOut").onclick=signOutSheet;$("apDel").onclick=deleteAccountSheet;$("apPic").onclick=picSheet;$("apBk").onclick=backupSheet;
  if($("apMail"))$("apMail").onclick=emailChangeSheet;
  if($("apVfy"))$("apVfy").onclick=()=>sheet(`<h3>Confirm your email</h3><p class="note">The link went to ${esc(ME.email)}.</p><div class="acts"><button class="btn" type="button" id="vfY">Resend link</button><button class="btn line" type="button" id="vfN">Cancel</button></div>`,()=>{
    $("vfN").onclick=closeSheet;$("vfY").onclick=async()=>{const b=$("vfY"),t=b.innerHTML;if(b.disabled)return;b.disabled=true;b.classList.add("busy");b.innerHTML=`<span class="bspin" aria-hidden="true"></span>Sending…`;sheetLock(true);$("vfN").disabled=true;try{const B=await cloud();await B.verifyAgain();sheetLock(false);closeSheet();toast("Confirmation email sent",2600)}catch(e){sheetLock(false);b.disabled=false;b.classList.remove("busy");b.innerHTML=t;$("vfN").disabled=false;toast(/too-many/.test(e&&e.code||"")?"Too many tries. Wait a minute and try again.":"Couldn’t send. Try again.",3000)}}});
  if($("apPw"))$("apPw").onclick=()=>sheet(`<h3>Change password?</h3><p class="note">A reset link goes to ${esc(ME.email)}.</p><div class="acts"><button class="btn" type="button" id="pwY">Send link</button><button class="btn line" type="button" id="pwN">Cancel</button></div>`,()=>{
    $("pwN").onclick=closeSheet;$("pwY").onclick=async()=>{const b=$("pwY"),t=b.innerHTML;if(b.disabled)return;b.disabled=true;b.classList.add("busy");b.innerHTML=`<span class="bspin" aria-hidden="true"></span>Sending…`;sheetLock(true);$("pwN").disabled=true;try{const B=await cloud();await B.resetPw(ME.email);sheetLock(false);closeSheet();toast("Check your email for a reset link",3500)}catch(e){sheetLock(false);b.disabled=false;b.classList.remove("busy");b.innerHTML=t;$("pwN").disabled=false;toast(esc(authErr(e)),3000)}}})}
function closeAcct(now_){const pg=$("acctPage");if(!pg)return;pg.id="";pg.classList.remove("on");setTimeout(()=>pg.remove(),now_?0:260)}
function accountSheet(){settingsSheet()}
// My Tab’s top-right button: your picture (or initial) when signed in, a person outline when not. Either way it opens Settings.
const PERSONI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>';
function acctChip(){if(!(FB_CFG||FAKE_CLOUD))return "";
  return signedIn()?`<button class="acbtn on" type="button" id="acctChip" aria-label="Settings and account">${avatarHTML()}</button>`
    :`<button class="acbtn" type="button" id="acctChip" aria-label="Settings">${PERSONI}</button>`}
function acctChipBind(){const b=$("acctChip");if(b)b.onclick=settingsSheet}
const AIC='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style="vertical-align:-2px"><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.77-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.24-.02 2.02-1.12 2.77-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.38-3.69zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.02.61-2.67 1.37-.58.68-1.1 1.77-.96 2.81 1.02.08 2.06-.52 2.69-1.29z"/></svg>';
const GIC='<svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-3px"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
const forgetPulled=()=>{try{Object.keys(localStorage).filter(k=>k.startsWith("rr-pulled:")).forEach(k=>localStorage.removeItem(k))}catch(e){}};
// Signing out: the last changes go up to the account, then its tab, lists and clips are put away on this phone
// (clips never leave the phone and come back with the tab). Signing back in brings them straight out.
function signOutSheet(){confirmDlg(`<h3>Sign out?</h3><div class="acts tb"><button class="tbb" type="button" id="soN">Cancel</button><button class="tbb act" type="button" id="soY">Sign out</button></div>`,()=>{
  $("soN").onclick=closeConfirm;$("soY").onclick=signOutNow})}
// Never holds the screen: the last changes get 1.5 s to go up (anything that misses out goes up next time this account
// signs in, since what's been backed up is put away with the tab), then everything closes at once.
let signingOut=false;const capMs=(p,ms)=>Promise.race([Promise.resolve(p).catch(e=>console.warn("sign out step",e)),new Promise(r=>setTimeout(r,ms))]);
async function signOutNow(){if(signingOut)return;signingOut=true;const y=$("soY"),n=$("soN");
  if(y){y.disabled=true;y.classList.add("busy");y.innerHTML=`<span class="bspin" aria-hidden="true"></span>Signing out…`}if(n)n.disabled=true;
  try{const B=await cloud(),uid=ME&&ME.uid;
    await capMs(tabPush(),1500);
    if(!(S.test&&!testReal())&&uid&&!tabPutAway(uid)){closeConfirm();toast("Couldn’t sign out. Try again.",3000);return}
    await capMs(B.signOut(),1500);
    closeConfirm();closeAcct();if($("setPage"))settingsSheet();toast("Signed out",2400)}
  finally{signingOut=false}}
// Put an account's tab away: its crawls, lists and what's been backed up, kept on the phone under its uid.
// Returns false if the phone's storage can't hold it (nothing is changed then).
function tabPutAway(uid){if(!uid)return true;let h="[]";try{h=localStorage.getItem(HKEY)||"[]"}catch(e){}
  const o={h,p:prefsNow(),m:localStorage.getItem("rr-synced")||"{}"};
  try{localStorage.removeItem(HKEY);localStorage.setItem(STASH_KEY+uid,JSON.stringify(o))}
  catch(e){console.warn("tab put away",e);try{localStorage.removeItem(STASH_KEY+uid);localStorage.setItem(HKEY,h)}catch(e2){}return false}
  PREF_KEYS.forEach(k=>{S[k]={}});save();localStorage.removeItem("rr-synced");try{localStorage.setItem(OWN_KEY,"")}catch(e){}
  if(!hTest)H=readH(HKEY);if(S.route==="hist")renderHist();return true}
// Signed in: the phone's tab becomes this account's. Crawls played signed out join it; another account's are put away first.
function tabTakeOver(uid){if(S.test&&!testReal())return;const own=tabOwner();if(own===uid)return;
  if(own&&!tabPutAway(own))return;
  let st=null;try{st=JSON.parse(localStorage.getItem(STASH_KEY+uid)||"null")}catch(e){}
  if(st){let mine=[];try{mine=JSON.parse(st.h||"[]")}catch(e){}const ids=new Set(mine.map(r=>r.id));
    const L=mine.concat(readH(HKEY).filter(r=>!ids.has(r.id))).sort((a,b)=>(b.startedAt||0)-(a.startedAt||0));
    try{const p=JSON.parse(st.p||"{}");PREF_KEYS.forEach(k=>{if(p[k]&&typeof p[k]==="object")S[k]=Object.assign({},p[k],S[k]||{})})}catch(e){}
    try{localStorage.removeItem(STASH_KEY+uid)}catch(e){}writeTab(L);localStorage.setItem("rr-synced",st.m||"{}")}
  // nothing put away for this account on this phone: start its backup record afresh and bring the whole tab down
  else{localStorage.removeItem("rr-synced");try{localStorage.removeItem("rr-pulled:"+uid)}catch(e){}}
  try{localStorage.setItem(OWN_KEY,uid)}catch(e){}save();if(!hTest)H=readH(HKEY);if(S.route==="hist")renderHist()}
function deleteAccountSheet(){
  confirmDlg(`<h3>Delete account?</h3><p class="note">Your tab and lists will be deleted. This can’t be undone.</p><div class="acts tb"><button class="tbb" type="button" id="daN">Cancel</button><button class="tbb red" type="button" id="daY">Delete</button></div>`,()=>{
    $("daN").onclick=closeConfirm;$("daY").onclick=async()=>{const y=$("daY"),n=$("daN");if(y.disabled)return;y.disabled=true;n.disabled=true;y.innerHTML=`<span class="bspin" aria-hidden="true"></span>Deleting…`;const B=await cloud(),uid=ME.uid;
      try{const L=await B.list(`users/${uid}/crawls`);for(const x of L)await B.del(`users/${uid}/crawls/${x._id}`);
        try{for(const x of await B.list(`users/${uid}/invites`))await B.del(`users/${uid}/invites/${x._id}`)}catch(e){}
        await B.del(`users/${uid}`);if(ME.via==="apple"&&B.revokeApple&&RR_CONFIG.appleRevoke)try{await B.revokeApple()}catch(e){console.warn("apple revoke",e)}signingOut=true;try{await B.deleteMe()}finally{setTimeout(()=>{signingOut=false},4000)}tabWipe(uid);localStorage.removeItem("rr-synced");forgetPulled();try{localStorage.setItem(OWN_KEY,"")}catch(e){}closeConfirm();closeAcct();toast("Account deleted",3000);track("account_deleted")}
      catch(e){console.warn(e);if(/recent-login/.test(e.code||"")){closeConfirm();toast("Sign in again, then delete",3500);await signIn("delete",ME.via==="apple"?"apple":"google")}else{toast("Couldn’t delete account. Try again.",3000);y.disabled=false;n.disabled=false;y.textContent="Delete"}}}})}

// A deleted account takes everything of its own off the phone (crawls, their clips and photos, lists, picture),
// so the next account signed in here never picks any of it up
function tabWipe(uid){if(S.test&&!testReal())return;let L=[];try{L=readH(HKEY)}catch(e){}
  L.forEach(r=>{try{clipList(r.id).then(C=>C.forEach(c=>clipDel(c.id))).catch(()=>{})}catch(e){}});
  try{localStorage.removeItem(HKEY);localStorage.removeItem(STASH_KEY+uid);localStorage.removeItem(PIC_KEY+uid)}catch(e){}
  PREF_KEYS.forEach(k=>{S[k]={}});save();if(!hTest)H=readH(HKEY);if(S.route==="hist")renderHist()}

// ----- profile picture -----
// one you add here replaces your Google/Apple photo (or your initial): a small square, kept on your account so it follows you
function picFromAccount(uid,pic){try{const k=PIC_KEY+uid,had=localStorage.getItem(k)||"";if((pic||"")===had)return;if(pic)localStorage.setItem(k,pic);else localStorage.removeItem(k)}catch(e){return}picPaint()}
function picPaint(){if(typeof meOnCrawl==="function")meOnCrawl();if($("acctPage")&&signedIn())accountPage();if($("setPage"))settingsSheet();if(S.route==="hist"&&typeof renderHist==="function")renderHist()}
function picSquare(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const z=Math.min(img.width,img.height),c=document.createElement("canvas");c.width=c.height=256;
  c.getContext("2d").drawImage(img,(img.width-z)/2,(img.height-z)/2,z,z,0,0,256,256);URL.revokeObjectURL(u);res(c.toDataURL("image/jpeg",.8))};img.onerror=rej;img.src=u})}
function picSheet(){if(!signedIn())return;let own=false;try{own=!!localStorage.getItem(PIC_KEY+ME.uid)}catch(e){}
  sheet(`<h3>Profile picture</h3><div class="acts"><button class="btn" type="button" id="pcCam">${I.camera} Take a photo</button><button class="btn dark" type="button" id="pcGal">Choose from gallery</button>
    ${own?`<button class="txtbtn" type="button" id="pcNo" style="color:var(--red)">Remove photo</button>`:""}</div>`,()=>{
    const put=async v=>{const uid=ME.uid;picFromAccount(uid,v);closeSheet();try{const B=await cloud();await B.set(`users/${uid}`,{pic:v||""},true);toast(v?"Profile picture updated":"Profile picture removed",2200)}catch(e){console.warn("pic",e);toast("Couldn’t save to your account. Try again.",3000)}};
    const got=f=>picSquare(f).then(put).catch(()=>toast("Couldn’t use that photo. Try another.",3000));
    $("pcCam").onclick=()=>pickPhoto(got,true);$("pcGal").onclick=()=>pickPhoto(got,false);if($("pcNo"))$("pcNo").onclick=()=>put("")})}

// ----- backup: what an account keeps -----
function backupSheet(){const r=(t,ok)=>`<div class="prow"><b>${t}</b><span class="pst ${ok?"ok":"no"}">${ok?"Backed up":"Not backed up"}</span></div>`;
  // clips live on the phone; their backup is the gallery copy. Off: one tap turns Save to gallery back on
  const gal=NATIVE&&S.clipAuto!==false,clipRow=gal?`<div class="prow"><b>Clips</b><span class="pst ok">Saved to gallery</span></div>`
    :`<${NATIVE?`button class="prow ptap" type="button" id="bkGal"`:`div class="prow"`}><b>Clips</b><span class="pst">This phone only</span>${NATIVE?`<i class="chev">›</i>`:""}</${NATIVE?"button":"div"}>`;
  sheet(`<h3>Backup</h3><p class="note pnote" id="bkSt">${bkLabel()}</p><div class="plist bklist">${r("Crawls",1)}${r("Photos",1)}${r("Saved lists",1)}${clipRow}</div>
    <div class="acts"><button class="btn line" type="button" id="bkOk">Done</button></div>`,()=>{$("bkOk").onclick=closeSheet;
    if($("bkGal"))$("bkGal").onclick=()=>{S.clipAuto=true;save();track("gallery_on",{where:"backup"});toast("Save to gallery turned on",2200);backupSheet();if($("setPage"))settingsSheet()}})}

// ----- change email (email accounts) -----
function emailChangeSheet(){if(!signedIn()||ME.via!=="password")return;
  sheet(`<h3>Change email</h3><div class="aform"><input class="cnin" id="ceMail" type="email" autocomplete="email" inputmode="email" placeholder="New email">
    <div class="pwbox"><input class="cnin" id="cePw" type="password" autocomplete="current-password" placeholder="Password"><button class="pweye" type="button" id="ceEye" aria-label="Show password">${EYE_ON}</button></div>
    <p class="aerr" id="ceErr"></p></div><div class="acts"><button class="btn" type="button" id="ceGo">Send link</button><button class="btn line" type="button" id="ceN">Cancel</button></div>`,()=>{
    const err=t=>{$("ceErr").textContent=t||""};$("ceN").onclick=closeSheet;
    $("ceEye").onclick=()=>{const f=$("cePw"),show=f.type==="password";f.type=show?"text":"password";$("ceEye").innerHTML=show?EYE_OFF:EYE_ON;$("ceEye").setAttribute("aria-label",show?"Hide password":"Show password")};
    const go=async()=>{const m=$("ceMail").value.trim(),pw=$("cePw").value;
      if(!m){err("Add your new email.");return}if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){err("That email doesn’t look right.");return}if(m.toLowerCase()===String(ME.email||"").toLowerCase()){err("That’s already your email.");return}if(!pw){err("Add your password.");return}
      const b=$("ceGo");b.disabled=true;b.textContent="Sending…";err("");
      try{const B=await cloud();await B.changeEmail(m,pw);closeSheet();track("email_change");toast(`Link sent to ${esc(m)}. Tap it to switch.`,4500)}
      catch(e){console.warn(e);err(e&&e.code==="auth/email-already-in-use"?"That email already has an account.":/invalid-credential|wrong-password/.test(e&&e.code||"")?"Wrong password.":authErr(e));b.disabled=false;b.textContent="Send link"}};
    $("ceGo").onclick=go;$("cePw").onkeydown=e=>{if(e.key==="Enter")go()};setTimeout(()=>$("ceMail").focus(),60)})}

// ----- My Tab backup (signed in) -----
const syncedMap=()=>{try{return JSON.parse(localStorage.getItem("rr-synced")||"{}")}catch(e){return {}}};
const recHash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return String(h)};
// Everything on your tab comes back when you sign in on another phone: crawls, their photos, your lists and crawl names.
// Photos (already shrunk to 1000px, 3 a crawl at most) go as their own docs next to the crawl: "<crawl id>~p0", "~p1"…
const crawlPics=r=>{const P=(r.photos||[]).slice();if(r.photo&&!P.includes(r.photo))P.push(r.photo);return P};
const recForCloud=r=>{const o=Object.assign({},r),P=crawlPics(r);delete o.photo;delete o.photos;if(P.length){o.np=P.length;o.pi=r.photo?P.indexOf(r.photo):-1}
  if(o.trail&&o.trail.length>600)o.trail=o.trail.filter((_,i)=>i%Math.ceil(o.trail.length/600)===0);return JSON.stringify(o)};
const isPicDoc=id=>/~p\d+$/.test(id);
// a photo has to fit the cloud’s size cap; most already do, the rest get re-squeezed
function fitPic(d){if(!d||d.length<380000)return Promise.resolve(d);return new Promise(res=>{const img=new Image();img.onload=()=>{let s=.85,q=.72,out=d;
  for(let k=0;k<6&&out.length>=380000;k++){const c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);out=c.toDataURL("image/jpeg",q);s*=.85;q=Math.max(.5,q-.05)}
  res(out.length<380000?out:null)};img.onerror=()=>res(null);img.src=d})}
// lists (been, not for us, hit list, favourites) and crawl names live on your account too
const PREF_KEYS=["been","nfu","want","fav","names","gone","wplayed"];   /* wplayed: which wildcards you've played, backed up and kept with your account like the lists */
const prefsNow=()=>{const o={};PREF_KEYS.forEach(k=>{if(S[k]&&typeof S[k]==="object")o[k]=S[k]});return JSON.stringify(o)};
let tabT=null,prefsSent=null;
function tabSyncSoon(){if(!signedIn())return;clearTimeout(tabT);tabT=setTimeout(tabPush,2500)}
// Backup status for the Account page: up to date, backing up, or waiting (a push that couldn't finish)
const BK={busy:0,fail:false};
function bkPaint(){const el=$("apBkS");if(el)el.textContent=bkLabel()}
const bkLabel=()=>BK.busy||tabSyncing?"Backing up…":BK.fail?"Waiting for connection":"Up to date";
async function tabPush(){if(!signedIn())return;BK.busy++;bkPaint();try{BK.fail=false;await tabPushRun()}catch(e){BK.fail=true}finally{BK.busy--;bkPaint()}}
async function tabPushRun(){const B=await cloud(),uid=ME.uid,m=syncedMap(),L=readH(HKEY),seen={};
  for(const r of L){if(r.demo)continue;seen[r.id]=1;const j=recForCloud(r),h=recHash(j);
    if(m[r.id]!==h){try{await B.set(`users/${uid}/crawls/${r.id}`,{j,at:r.startedAt||0,u:B.ts?B.ts():Date.now()});m[r.id]=h}catch(e){console.warn("tab push",e);BK.fail=true;break}}
    const P=crawlPics(r);
    for(let i=0;i<P.length;i++){const k=`${r.id}~p${i}`,ph=recHash(P[i]);seen[k]=1;if(m[k]===ph)continue;
      try{const d=await fitPic(P[i]);if(d)await B.set(`users/${uid}/crawls/${k}`,{j:d,at:r.startedAt||0,u:B.ts?B.ts():Date.now()});m[k]=ph}catch(e){console.warn("photo push",e);BK.fail=true;break}}}
  for(const id of Object.keys(m))if(!seen[id]){try{await B.del(`users/${uid}/crawls/${id}`);delete m[id]}catch(e){}}
  if(!signedIn()||ME.uid!==uid||signingOut)return;localStorage.setItem("rr-synced",JSON.stringify(m));await prefsPush()}
async function prefsPush(){if(!signedIn())return;const j=prefsNow();if(j===prefsSent)return;
  try{const B=await cloud();await B.set(`users/${ME.uid}`,{prefs:j},true);prefsSent=j}catch(e){console.warn("prefs push",e)}}
// save the whole tab, falling back to cover photos only if the phone’s storage is full
function writeTab(L){try{localStorage.setItem(HKEY,JSON.stringify(L));return}catch(e){}
  L.forEach(r=>{if(r.photos&&r.photos.length>1)r.photos=r.photo?[r.photo]:r.photos.slice(-1)});writeH(HKEY,L)}
// one sync at a time: a second call while one’s running waits for it instead of downloading everything again
let tabSyncing=null;function tabSyncAll(){if(!tabSyncing){tabSyncing=tabSyncRun().finally(()=>{tabSyncing=null;bkPaint()});bkPaint()}return tabSyncing}
async function tabSyncRun(){if(!signedIn())return;const B=await cloud(),uid=ME.uid;
  try{const u=(await B.get(`users/${uid}`))||{};B.set(`users/${uid}`,{name:ME.name||"",photo:ME.photo||"",seen:Date.now()},true);
    picFromAccount(uid,u.pic);
    // lists: merge what’s on the account with what’s on this phone
    if(u.prefs){try{const p=JSON.parse(u.prefs);PREF_KEYS.forEach(k=>{if(p[k]&&typeof p[k]==="object")S[k]=Object.assign({},p[k],S[k]||{})});save();if(typeof render==="function"&&S.route!=="play")render()}catch(e){}}
    // crawls deleted here or on another of your phones: off this phone too, and never restored
    const gone=S.gone||{};let L=readH(HKEY);const L0=L.length;L=L.filter(r=>!gone[r.id]);if(L.length!==L0){writeTab(L);if(!hTest)H=readH(HKEY);if(S.route==="hist")renderHist()}
    // the whole backup (every crawl and photo) only comes down on this phone’s first sync for this account; after that, only what another
    // phone has written since. It used to download everything, photos included, every time the app opened.
    const PK="rr-pulled:"+uid,since=+localStorage.getItem(PK)||0,full=!since||!B.listSince;
    const have=new Set(L.map(r=>r.id)),m=syncedMap(),docs=full?await B.list(`users/${uid}/crawls`):await B.listSince(`users/${uid}/crawls`,since),pics={};let added=0,picsBack=0;
    const uMs=x=>x.u&&typeof x.u.toMillis==="function"?x.u.toMillis():(typeof x.u==="number"?x.u:0);
    docs.forEach(x=>{if(gone[x._id.split("~p")[0]])m[x._id]=m[x._id]||1});   // tabPush clears these off the account
    docs.filter(x=>isPicDoc(x._id)).forEach(x=>{const [id,n]=x._id.split("~p");(pics[id]=pics[id]||[])[+n]=x.j});
    // test crawls (simulated friends' crawls, ones moved to test) don’t belong on the real tab: mark them so tabPush
    // clears them from the account, instead of bringing them back on every open
    const testIds=new Set(readH(TKEY).map(r=>r.id)),isTestRec=r=>r.test||/^SIM/.test(r.liveId||"")||testIds.has(r.id);
    for(const x of docs){if(isPicDoc(x._id)||have.has(x._id)||gone[x._id])continue;try{const r=JSON.parse(x.j);m[r.id]=recHash(x.j);
      if(isTestRec(r)){docs.filter(d=>d._id.startsWith(r.id+"~p")).forEach(d=>m[d._id]=1);continue}
      const P=(pics[r.id]||[]).filter(Boolean);if(P.length){r.photos=P;if(r.pi>=0&&P[r.pi])r.photo=P[r.pi]}delete r.np;delete r.pi;L.push(r);added++}catch(e){}}
    // crawls already on this phone that lost their photos get them back too
    L.forEach(r=>{const P=(pics[r.id]||[]).filter(Boolean);if(P.length&&!crawlPics(r).length){r.photos=P;r.photo=P[P.length-1];picsBack++}});
    localStorage.setItem("rr-synced",JSON.stringify(m));
    {const top=docs.reduce((a,x)=>Math.max(a,uMs(x)),since);try{localStorage.setItem(PK,String(top||1))}catch(e){}}
    if(added||picsBack){L.sort((a,b)=>b.startedAt-a.startedAt);writeTab(L);if(!hTest)H=readH(HKEY);localStorage.setItem("rr-synced",JSON.stringify(m));
      if(added)toast(`${added} crawl${added===1?"":"s"} back on your tab`,3000);if(S.route==="hist")renderHist()}
    await tabPush()}catch(e){console.warn("tab sync",e)}}
// lists change all over the app: check every 15 seconds and send them when they have
setInterval(()=>{if(CLP&&signedIn())prefsPush()},15000);

// ----- live crawls -----
const liveId=()=>"L"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const liveLink=id=>LIVE_BASE+"#live="+id;
const liveCode=u=>{const m=String(u||"").match(/[#?&]live=([A-Za-z0-9]+)/);return m?m[1]:null};
// what followers get: the bars and times, never your GPS trail or where you started from
const gameForCloud=g=>{const o=Object.assign({},g);["trail","photos","photo","moves","clipN","startPos","here","lastFix","gone","handedOff"].forEach(k=>delete o[k]);return JSON.stringify(o)};
const liveSig=g=>JSON.stringify([g.started,g.startedAt,g.endsAt,g.frz&&g.frz.until,g.target,g.targetAt,g.spinAt,g.reelOpen,g.jp,g.wild,g.title,g.center,g.radius,(g.visits||[]).map(v=>[v.id,v.arrivedAt,v.leftAt,v.counted,v._inCount])]);
let liveLastSig=null,liveLastPut=0,liveBusy=false;
const isHost=()=>!!(liveDoc&&ME&&liveDoc.host===ME.uid);

async function startLive(){const g=G();if(!g)return startLivePre();if(g.live)return g.live;const B=await cloud();
  const id=liveId(),me=ME.uid;g.live=id;save();
  await B.set(`live/${id}`,{host:me,hostName:crawlName(),hostPic:myPic(),owner:me,g:gameForCloud(g),beat:Date.now(),upd:Date.now(),members:{},ended:false,v:1});
  liveLastSig=liveSig(g);liveLastPut=Date.now();track("live_start");liveAttach();if(S.test)startWatch();return id}
// invited before the crawl starts: the follow link works straight away and shows "Not started" until the first spin
async function startLivePre(){const w=S.wiz||S.quick,rr=!S.wiz;if(!w||!w.z)return null;if(w.live)return w.live;const B=await cloud();
  const id=liveId();w.live=id;save();
  const pre={mode:rr?"cruise":"rush",len:rr?null:w.len,started:false,visits:[],center:{lat:w.z.lat,lng:w.z.lng},radius:rr?(w.z.r||null):(w.radius||w.z.r),city:S.city};
  await B.set(`live/${id}`,{host:ME.uid,hostName:crawlName(),hostPic:myPic(),owner:ME.uid,g:JSON.stringify(pre),beat:Date.now(),upd:Date.now(),members:{},ended:false,v:1});
  track("live_start",{pre:true});return id}
async function liveInvite(){
  if(!signedIn()){track("live_invite_gate");signInSheet("Friends don’t need an account to follow.","live","Sign in to share live");return}
  if(!myName()){nameSheet(()=>liveInvite());return}
  let id;try{id=await startLive()}catch(e){console.warn(e);toast("Couldn’t start live. Check your signal.",3000);return}if(!id)return;
  track("live_invite");const n=memN(liveDoc);
  inviteSheet(id,`<h3 tabindex="-1" autofocus style="outline:0">Invite friends</h3><p class="note" style="margin:4px 0 12px"><span id="invN">${n?`<span class="invn">${n} following.</span> `:""}</span>Friends follow along and get the recap.</p>`)}
// The invite sheet (Who’s coming? and Invite friends): friends you’ve crawled with as a row of faces up top (one tap each),
// then Send link, with the QR one tap away beside it. No friends yet: the QR shows big instead, the quickest way to get the first one in.
// The invite (Who’s coming? in setup, Invite friends from the pill or menu): crawl friends' faces up top (one tap each), the QR
// always there (smaller when the faces are), one Share link button.
async function invParts(id,onAct){const link=liveLink(id),text=`Follow our crawl on Rooftop Roulette:\n${link}`;
  let mates=[],svg="";try{[mates,svg]=await Promise.all([matesList(),qrSVG(link)])}catch(e){}
  const sent=invParts.sent[id]||(invParts.sent[id]={});invParts.mates=mates;invParts.id=id;
  const qr=svg?`<div class="qrbox ${mates.length?"xs":"sm"}">${svg}</div><p class="note qrnote">Scan to follow</p>`:"";
  const real=testSimOn()?`<button class="btn line" type="button" data-iv="real" style="margin-top:8px">Test: invite a real phone</button><p class="note" style="margin:6px 0 0">This code only works for Sam and Jess. Switches to two real phones.</p>`:"";
  return {html:`<div id="invRow">${invRowHTML(id)}</div>`+qr+`<button class="btn invshare" type="button" data-iv="send">${I.share} Share link</button>`+real+`<button class="btn invdone" type="button" data-iv="done">Done</button>`,bind:root=>{
    root.querySelector('[data-iv="done"]').onclick=closeSheet;
    const rb=root.querySelector('[data-iv="real"]');if(rb)rb.onclick=()=>testGoReal({invite:1});
    root.querySelector('[data-iv="send"]').onclick=()=>{if(onAct)onAct();if(NATIVE)PLG.Share.share({title:"Rooftop Roulette",text}).catch(()=>{});else if(navigator.share)navigator.share({text}).catch(()=>{});else{navigator.clipboard&&navigator.clipboard.writeText(link);toast("Link copied",2000)}};
    invBindRow(root,id,onAct)}}}
// The faces row: people following now (green tick, their name, "Following") first, then crawl friends to tap and invite.
// It redraws as people join, so the host watches each one tick over.
function invRowHTML(id,fresh){const mates=(invParts.mates||[]).filter(m=>m.uid!==(ME&&ME.uid)&&m.uid!==(liveDoc&&liveDoc.host)),sent=invParts.sent[id]||{},mem=(liveDoc&&liveDoc._id===id&&liveDoc.members)||{},me=ME&&ME.uid;   // only this crawl's followers: never the last crawl's
  const inn=Object.entries(mem).filter(([u])=>!memGone(liveDoc,u)&&u!==me&&u!==(liveDoc&&liveDoc.host)).sort((a,b)=>(a[1].j||0)-(b[1].j||0)),inU=new Set(inn.map(([u])=>u));
  const NM=nameMap((liveDoc&&liveDoc._id===id?[[liveDoc.host,liveDoc.hostName]]:[]).concat(inn.map(([u,m])=>[u,m.n]),mates.map(m=>[m.uid,m.n])));
  // crawl friends keep their place: when one accepts, their face ticks over where it is. Anyone who joined another way
  // (QR, a shared link) goes on the end.
  const joinedHTML=(u,m)=>`<div class="fr in${fresh&&fresh.has(u)?" pop":""}"><span class="av" style="background:${avCol(u)};color:#fff">${esc((m.n||"?")[0].toUpperCase())}<i>✓</i></span><span class="fn">${esc(NM[u]||nFirst(m.n)||"Friend")}</span><span class="st">Following</span></div>`;
  const mateRow=mates.map(m=>inU.has(m.uid)?joinedHTML(m.uid,mem[m.uid]):`<button type="button" class="fr${sent[m.uid]?" sent":""}" data-mu="${m.uid}"><span class="av"${sent[m.uid]?"":` style="background:${avCol(m.uid)};color:#fff"`}>${esc((m.n||"?")[0].toUpperCase())}<i>${sent[m.uid]?"✓":"+"}</i></span><span class="fn">${sent[m.uid]?"Invited":esc(NM[m.uid]||nFirst(m.n)||"Friend")}</span></button>`),
    newRow=inn.filter(([u])=>!mates.some(m=>m.uid===u)).map(([u,m])=>joinedHTML(u,m));   // joined by QR or link: not crawled with before, so they get their own row
  return (newRow.length?`<p class="invlbl">Following</p><div class="frow">${newRow.join("")}</div>`:"")+(mateRow.length?`<p class="invlbl">Crawled with before</p><div class="frow">${mateRow.join("")}</div>`:"")}
function invRefresh(fresh){const r=$("invRow"),id=invParts.id;if(!r||!id||!document.contains(r))return;r.innerHTML=invRowHTML(id,fresh);invBindRow($("sheetBody"),id);
  const n=$("invN"),c=memN(liveDoc);if(n)n.innerHTML=c?`<span class="invn">${c} following.</span> `:"";invFit()}
function invBindRow(root,id,onAct){const sent=invParts.sent[id]||(invParts.sent[id]={});mateHold(root,id);
    root.querySelectorAll("[data-mu]").forEach(b=>b.onclick=async()=>{const u=b.dataset.mu,again=!!sent[u];b.disabled=true;
      try{const B=await cloud();if(liveDoc&&liveDoc.kicked&&liveDoc.kicked[u]&&liveDoc.host===ME.uid)await B.tx(`live/${id}`,d=>{if(!d||!d.kicked||!d.kicked[u])return undefined;const k=Object.assign({},d.kicked);delete k[u];return Object.assign({},d,{kicked:k})});   // inviting someone you removed lets them back in
        await B.set(`users/${u}/invites/${id}`,{from:crawlName(),fromUid:ME.uid,at:Date.now()});sent[u]=1;b.classList.add("sent");b.querySelector("i").textContent="✓";b.querySelector(".fn").textContent="Invited";b.disabled=false;if(again)toast("Invited again",1800);track("live_invite_mate",{again});if(onAct)onAct()}
      catch(e){b.disabled=false;toast(again?"Already invited":"Couldn’t send that one",2500)}})}   // (again: the first one’s still waiting on their phone, and only they can clear it)
invParts.sent={};
// Holding a crawl friend's face takes them off "Crawled with before" until they join another of your crawls
function mateHold(root,id){root.querySelectorAll("[data-mu]").forEach(b=>{if(b._hold)return;b._hold=1;let T=0;
  const cancel=()=>{clearTimeout(T);T=0};
  b.addEventListener("pointerdown",()=>{cancel();T=setTimeout(()=>{T=0;b._held=Date.now();buzz(20);
    const u=b.dataset.mu,m=(invParts.mates||[]).find(x=>x.uid===u),n=nFirst(m&&m.n)||"Friend";
    rowMenu(b.querySelector(".av")||b,[{icon:I.x,label:`Remove ${esc(n)}`,red:true,act:async()=>{
      invParts.mates=(invParts.mates||[]).filter(x=>x.uid!==u);invRefresh();
      try{const B=await cloud();await B.tx(`users/${ME.uid}`,d=>{d=d||{};const mm=Object.assign({},d.mates||{});delete mm[u];return Object.assign({},d,{mates:mm,mateHide:Object.assign({},d.mateHide||{},{[u]:Date.now()})})})}
      catch(e){console.warn("mate remove",e);toast("Couldn’t remove that one",2500)}}}]);
    // the finger lifting off after the hold mustn't count as a tap outside the menu
    {const eat=e=>{e.stopPropagation();e.preventDefault()};document.addEventListener("click",eat,true);
      document.addEventListener("pointerup",()=>setTimeout(()=>document.removeEventListener("click",eat,true),300),{once:true})}},550)});
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,cancel));
  b.addEventListener("contextmenu",e=>e.preventDefault());
  // the tap that ends a hold doesn't also invite them
  b.addEventListener("click",e=>{if(b._held&&Date.now()-b._held<1500){e.stopImmediatePropagation();e.preventDefault();b._held=0}},true)})}
async function inviteSheet(id,head,foot){const P=await invParts(id);sheet(head+P.html+(foot||""),()=>{P.bind($("sheetBody"));const l=$("sheetBody").querySelector('[data-iv="later"]');if(l)l.onclick=closeSheet;invFit();requestAnimationFrame(invFit)})}
// The invite never scrolls: when the faces, QR and buttons don't all fit (a shorter screen, more people following),
// the QR gives up the space, down to a size cameras still read. Only past that does the sheet scroll.
function invFit(){const s=$("sheet"),q=s&&s.open&&s.querySelector(".qrbox");if(!q)return;q.style.width="";q.style.marginTop=q.style.marginBottom="";
  const over=s.scrollHeight-s.clientHeight;if(over>0){const w=q.getBoundingClientRect().width;q.style.width=Math.max(110,Math.floor(w-over-2))+"px"}s.scrollTop=0}

// QR code of the follow link: for when everyone’s standing together. Always black on white so cameras read it.
const QRI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><path d="M14 14h2.5v2.5H14zM18.5 18.5h2M14 20.5h2.5M20.5 14v2.5"/></svg>';
let qrP=null;
const qrLib=()=>qrP||(qrP=new Promise((res,rej)=>{if(window.qrcode)return res(window.qrcode);const sc=document.createElement("script");sc.src=(window.RR_ROOT||"")+"vendor/qr/qrcode.js";sc.onload=()=>res(window.qrcode);sc.onerror=()=>{qrP=null;rej(new Error("qr didn’t load"))};document.head.appendChild(sc)}));
async function qrSVG(link){try{const Q=await qrLib(),q=Q(0,"M");q.addData(link);q.make();return q.createSvgTag({cellSize:6,margin:3,scalable:true})}catch(e){console.warn(e);return ""}}
async function qrSheet(link,back){let svg="";
  try{const Q=await qrLib(),q=Q(0,"M");q.addData(link);q.make();svg=q.createSvgTag({cellSize:6,margin:3,scalable:true})}catch(e){console.warn(e);toast("Couldn’t make the code. Send the link instead.",3000);return}
  track("live_qr");
  sheet(`<h3>Scan to follow</h3><p class="note">Open the phone camera and point it here.</p><div class="qrbox">${svg}</div>
    <div class="acts"><button class="btn dark" type="button" id="qrBack">Back</button></div>`,()=>{$("qrBack").onclick=()=>back?back():closeSheet()})}
function nameSheet(after,why){
  sheet(`<h3>What’s your name?</h3><p class="note">${why==="follow"?"So friends know who’s following.":"So friends know whose crawl it is."}</p><input class="cnin" id="nmIn" maxlength="24" autocomplete="given-name" placeholder="First name" value="${esc(S.myName||"")}">
    <div class="acts"><button class="btn" type="button" id="nmOk">Done</button>${why==="follow"?"":`<button class="btn dark" type="button" id="nmG">Sign in instead</button>`}</div>`,()=>{
    const ok=()=>{const v=$("nmIn").value.trim();if(!v)return;S.myName=v;save();closeSheet();after&&after()};
    $("nmOk").onclick=ok;$("nmIn").onkeydown=e=>{if(e.key==="Enter")ok()};if($("nmG"))$("nmG").onclick=()=>signInSheet("So friends see your name.","live");setTimeout(()=>$("nmIn").focus(),50)})}

// host: push the crawl when something happened, plus a "still here" every 2 minutes
// Anything friends would see (a spin starting, the bar it lands on, arriving, a bar counting) goes out as soon as it
// happens, at most one write a second; otherwise a "still here" every 2 minutes.
var liveKickT=0;   // var: save() can kick a live crawl while the app is still starting, before this line has run
function liveKick(){if(liveKickT)return;liveKickT=setTimeout(()=>{liveKickT=0;liveSync(false)},120)}
async function liveSync(force){const g=G();if(!g||!g.live||g.gone||!CLP||!isHost())return;   // gone: just handed over, the crawl's update is on its way back
  if(liveBusy){liveKick();return}
  const sig=liveSig(g)+"|"+Math.round((now()-Date.now())/5000),t=Date.now();if(!force&&sig===liveLastSig&&t-liveLastPut<BEAT_MS)return;
  if(!force&&sig!==liveLastSig&&t-liveLastPut<1000){clearTimeout(liveKickT);liveKickT=setTimeout(()=>{liveKickT=0;liveSync(false)},1000-(t-liveLastPut)+20);return}
  liveBusy=true;try{const B=await cloud();if(g.gone||S.game!==g&&!g.ended)return;const patch={beat:t,upd:t,off:now()-Date.now()};if(sig!==liveLastSig||force)patch.g=gameForCloud(g);if(g.ended)patch.ended=true;
    await B.set(`live/${g.live}`,patch,true);liveLastSig=sig;liveLastPut=t;hostArm(g)}catch(e){console.warn("live sync",e)}finally{liveBusy=false}}
// Android: the app itself is handed this crawl and fresh sign-in tokens while it's open, so it can start the host's
// check-ins the instant the app's closed or the phone's locked, without the page having to wake up first
var armAt=0,armLive="";
function hostArm(g){if(!NATIVE||!g||!g.live)return;if(g.ended){if(armLive){armLive="";natCall("CrawlNotify","hostBeat",{disarm:true}).catch(()=>{})}return}
  if(document.hidden||(armLive===g.live&&Date.now()-armAt<240000))return;armAt=Date.now();armLive=g.live;
  cloud().then(B=>B.tokens&&B.tokens()).then(t=>{if(t)natCall("CrawlNotify","hostBeat",Object.assign({arm:true,live:g.live},t)).catch(()=>{})}).catch(()=>{armAt=0})}

// Your entry on a live crawl always carries who you are now. Signing in (or changing your picture) part-way through
// updates your name and face on everyone's phone. Signing in to an account you already had changes your id, so the new
// entry says which guest entry it replaces ("from") and the host's phone clears the old one.
let meSentAt=0,meSentKey="",meT=0;
function meOnCrawl(d){d=d||liveDoc;const me=ME&&ME.uid,id=d&&d._id;if(!d||!id||d.ended||!me||fvPrev||signingOut||!CLP)return;
  const n=crawlName(),p=myPic()||"",host=d.host===me,m=host?{n:d.hostName||"",p:d.hostPic||""}:(d.members||{})[me];
  if(!host&&S.follow!==id)return;if(d.kicked&&d.kicked[me])return;
  if(m&&(!n||m.n===n)&&(m.p||"")===p&&!m.left)return;
  const key=[id,me,n,p.length].join("|");if(key===meSentKey&&Date.now()-meSentAt<4000)return;meSentKey=key;meSentAt=Date.now();
  let v;if(host)v={hostName:n||m.n,hostPic:p};
  else if(m)v={members:{[me]:Object.assign({n:n||m.n,p},ME.anon?{}:{g:0},m.left?{left:0}:{})}};
  else{const o=S.followAs&&S.followAs!==me&&(d.members||{})[S.followAs],e=o&&o.g?Object.assign({},o,{from:S.followAs}):{j:Date.now(),b:(fvGame(d).visits||[]).filter(v=>v.leftAt).length};delete e.g;
    if(ME.anon)e.g=1;e.n=n||e.n||"";e.p=p;v={members:{[me]:e}};S.followAs=me;save()}
  if(m&&!host)S.followAs=me;
  clearTimeout(meT);meT=setTimeout(()=>meOnCrawl(),4500);   // look again in case it didn't land
  cloud().then(B=>B.set(`live/${id}`,v,true)).catch(e=>{meSentKey="";console.warn("me on crawl",e)})}
// the host's phone: a guest who's signed in has a new entry now; everything they'd done moves to it and the old one goes
function memSwap(d){const g=G(),L=Object.entries(d.members||{}).filter(([u,m])=>m&&m.from&&m.from!==u&&((d.members[m.from]||{}).g));if(!g||!L.length)return;
  L.forEach(([u,m])=>{const o=m.from;joinDone.add(u);if(g.crew)delete g.crew[o];if(g.spunBy&&g.spunBy[o]){g.spunBy[u]=(g.spunBy[u]||0)+g.spunBy[o];delete g.spunBy[o]}
    if(g.turn&&g.turn.u===o)g.turn.u=u;if(g.turnBy===o)g.turnBy=u;if(g.wild&&g.wild.fu&&g.wild.fu[o]){g.wild.fu[u]=1;delete g.wild.fu[o]}});save();
  cloud().then(B=>B.tx(`live/${d._id}`,x=>{if(!x||x.host!==ME.uid)return undefined;const mm=Object.assign({},x.members);L.forEach(([u,m])=>{if(mm[u])delete mm[m.from]});return Object.assign({},x,{members:mm})})).then(()=>liveSync(true)).catch(e=>console.warn("swap",e))}

// everyone in a live crawl watches its doc
async function liveAttach(){const id=(S.game&&S.game.live)||S.follow;if(!id)return;const B=await cloud();if(liveUnsub&&liveUnsub._id===id)return;if(liveUnsub)liveUnsub();
  const un=B.watch(`live/${id}`,(d,fc)=>{if(liveUnsub!==un)return;if(!fc)liveFreshAt=Date.now();liveDoc=d?Object.assign(d,{_id:id,_cache:!!fc}):d;onLive(id,d)});liveUnsub=un;liveUnsub._id=id}
/* Trust "the host's gone quiet" only from the crawl as it is now. Opening the app first shows the copy saved on the
   phone (and a phone that's been asleep is still holding the last thing it heard), where the host's last check-in is
   however old the copy is: that made the host look disconnected, and offered followers the crawl, every time they
   opened the app. So until the live copy's in (or 15 s after waking, whichever's first), the host counts as there. */
let liveFreshAt=0,liveWakeAt=Date.now();
const liveTrust=d=>!(d&&d._cache)&&!(liveWakeAt>liveFreshAt&&Date.now()-liveWakeAt<15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){liveWakeAt=Date.now();setTimeout(()=>{if(typeof paintFollow==="function"&&S.follow)try{paintFollow()}catch(e){}},15500)}});
/* A follower's phone: nothing kept the app running with it closed, so Android froze it the moment it left the screen
   and the crawl (and its notification) only caught up when it was opened again. While following, it runs the same
   background tracking the host's phone does, purely to stay awake (its locations aren't used). Only if location's
   already allowed: a follower never gets asked for it just for this. */
let fvBg=null;
function fvKeep(on){const BG=NATIVE?bgGeo():null;if(!BG)return;
  if(on){if(fvBg!==null||(S.game&&!S.game.ended))return;fvBg="pending";
    Promise.resolve().then(()=>BG.addWatcher({backgroundTitle:"Following a crawl",backgroundMessage:"Keeping the crawl up to date",requestPermissions:false,stale:true,distanceFilter:1000},()=>{}))
      .then(id=>{if(fvBg==="pending"){fvBg=id;try{localStorage.setItem("rr_fbgw",id)}catch(e){}}else BG.removeWatcher({id}).catch(()=>{})}).catch(()=>{fvBg=null})}
  else{if(fvBg&&fvBg!=="pending")BG.removeWatcher({id:fvBg}).catch(()=>{});fvBg=null;try{localStorage.removeItem("rr_fbgw")}catch(e){}}}
// one left over from before the page reloaded: let go of it (it's started again straight away if still following)
try{const o=localStorage.getItem("rr_fbgw");if(o&&NATIVE){localStorage.removeItem("rr_fbgw");const BG=bgGeo();if(BG)BG.removeWatcher({id:o}).catch(()=>{})}}catch(e){}   // a late update from a crawl you've left never lands (each doc knows its crawl)
function liveDetach(){if(liveUnsub)liveUnsub();liveUnsub=null;liveDoc=null}
function onLive(id,d){
  if(S.follow===id&&!(S.game&&S.game.live===id))fvKeep(!!d&&!d.ended);
  if(!d){if(S.follow===id){S.follow=null;save();closeFollow();if(fvNote){fvNote="";natCall("CrawlNotify","clear").catch(()=>{})}toast("That crawl’s not live any more",3000)}return}
  const me=ME&&ME.uid,g=G();
  if(g&&g.live===id&&d.host!==me){   // the spin was handed over or taken: this phone becomes a follower
    if(fv&&fvPrev)closeFollow();handStash(g);if(NATIVE&&armLive){armLive="";natCall("CrawlNotify","hostBeat",{disarm:true}).catch(()=>{})}g.handedOff=true;S.game=null;S.follow=id;save();if(!d.ended)visSend(id,g,d);stopWatch();closeSheet();
    if(d.ended){followEnded(d);return}
    toast(`${esc(crawlWho(d,d.host,d.hostName)||"Someone else")} is the host now`,3500);go("home");openFollow();return}
  if(S.follow===id&&d.host===me&&!d.ended){takeSpin(d);return}   // handed to this phone
  if(S.follow===id&&d.kicked&&me&&d.kicked[me]){leaveFollow();toast(`You’ve been removed from ${d.hostName?esc(crawlWho(d,d.host,d.hostName))+"'s":"this"} crawl`,3500);go("home");return}
  if(S.follow===id&&d.cancelled){S.follow=null;save();if(fv)closeFollow();toast(`${esc(crawlWho(d,d.host,d.hostName)||"The host")} called off the crawl`,3500);go("home");return}
  meOnCrawl(d);if(g&&g.live===id&&d.host===me)memSwap(d);
  if(S.follow===id||(g&&g.live===id))joinCheck(d,id,memFresh(d,id));
  if(S.follow===id){if(d.ended)followEnded(d);else{visGuard(id,d);offerAsk(d);guestTurn(d);
      // the host's wheel is turning and already knows where it stops: fetch that photo now, so the card lands with it
      const g_=fvGame(d),r_=g_.spinRes;if(r_&&r_.at===g_.spinAt&&r_.id!==fvPre){fvPre=r_.id;const v_=byId(r_.id);if(v_&&phMem[r_.id]===undefined)barPhoto(v_).catch(()=>{})}}paintFollow();if(!fv){let gg={};try{gg=JSON.parse(d.g)}catch(e){}followNote(d,gg,Date.now()+(d.off||0))}}
  if(g&&g.live===id){paintMembers(d,id);if(d.host===me){offerWatch(d);visTake(g,d);wMerge(g,d);turnMerge(g,d)}if(d.host===me){const P=hostPongs(d);if(P)cloud().then(B=>B.set(`live/${id}`,{pongs:P,beat:Date.now()},true)).catch(()=>{})}}}
// Your spin on a live crawl: each follower spins on their own phone and writes it to their member entry; the host’s
// phone adds it to the card with their name. The host’s own wheel stays open for anyone not following.
function wMerge(g,d){const w=g.wild,m=w&&WMETA[w.text];if(!m||!m.multi||d.ended)return;const k=wKey(w);let ch=false;w.fu=w.fu||{};
  Object.entries(d.members||{}).forEach(([u,x])=>{const s=x&&x.ws;if(u!==d.host&&s&&s.k===k&&s.r&&!w.fu[u]){w.fu[u]=1;w.res=(w.res||[]).concat([s.r]);ch=true}});if(ch)wLogRes(g);
  if(ch){save();if(S.route==="play")renderPlay()}}
const fvMine={},fvAsked={};
const fvMyDrink=(d,k)=>{const me=ME&&ME.uid,x=me&&(d.members||{})[me];return fvMine[k]||(x&&x.ws&&x.ws.k===k?x.ws.r:"")};
function fvWildSpin(){const d=liveDoc,id=S.follow,me=ME&&ME.uid;if(!d||!id||!me||d.ended)return;const g=fvGame(d),w=g.wild,m=w&&WMETA[w.text];if(!m||!m.multi)return;const k=wKey(w);
  if(fvMyDrink(d,k))return;
  wildSpin(w.text,false,null,async pick=>{fvMine[k]=pick;const el=$("fvNow");if(el)el._k="";paintFollow();
    try{const B=await cloud();await B.set(`live/${id}`,{members:{[me]:Object.assign({},(liveDoc&&liveDoc.members||{})[me],{ws:{k,r:pick}})}},true)}catch(e){console.warn(e)}})}
// A follower opening the menu asks "are you there?" (their member entry gets a ping time). The host’s phone answers
// straight away by echoing it back. No answer within a few seconds and that follower can take over the crawl.
function hostPongs(d){const P=Object.assign({},d.pongs||{});let ch=false;Object.entries(d.members||{}).forEach(([u,m])=>{if(m&&m.ping&&P[u]!==m.ping){P[u]=m.ping;ch=true}});return ch?P:null}
// A locked phone (or another app on top) can’t answer followers' "are you there?". The host’s phone says so as it goes,
// so followers see "away from the app", not "isn’t connected", and nobody takes over from someone just pocketing a phone.
function hostAway(on){const g=G();if(!g||!g.live||g.ended||!isHost())return;cloud().then(B=>B.set(`live/${g.live}`,on?{away:Date.now(),beat:Date.now()}:{away:0,beat:Date.now()},true)).catch(()=>{});
  // the phone keeps checking in from the app itself while the page sleeps (Android): starts as the app goes away, stops as it’s back
  if(NATIVE){if(on)cloud().then(B=>B.tokens&&B.tokens()).then(t=>{if(t&&document.hidden)natCall("CrawlNotify","hostBeat",Object.assign({on:true,live:g.live},t)).catch(()=>{})}).catch(()=>{});
    else natCall("CrawlNotify","hostBeat",{on:false}).catch(()=>{})}}
document.addEventListener("visibilitychange",()=>hostAway(document.hidden));
addEventListener("online",()=>{const g=G();if(!g||!g.live)return;const id=g.live;cloud().then(B=>B.get(`live/${id}`)).then(d=>{if(!d||G()!==g)return;d._id=id;liveDoc=d;if(ME&&d.host===ME.uid)liveSync(true);else onLive(id,d)}).catch(()=>{})});   // (someone may have taken over meanwhile, so look before writing)   // signal's back: catch everyone up straight away, not at the next check-in
addEventListener("pagehide",()=>hostAway(true));
const memN=d=>d?Object.keys(d.members||{}).filter(u=>u!==d.host&&!memGone(d,u)).length:0;
let memSeen=null;
// who’s appeared in the doc since this phone last saw it (for the join banner); paintMembers keeps its own copy for the invite sheet
let memPrev=null;function memFresh(d,id){const ids=Object.keys(d.members||{}),p=memPrev&&memPrev.id===id?memPrev.s:null;memPrev={id,s:new Set(ids)};return p?new Set(ids.filter(u=>!p.has(u))):null}
function peopleOpen(){const h=document.querySelector("#sheetBody h3");return $("sheet").open&&h&&h.textContent==="On this crawl"&&!document.querySelector("#sheet .fmenu,#sheet .lyalert")}
function paintMembers(d,id){const sig=Object.entries(d.members||{}).map(([u,m])=>u+":"+(m.n||"")+":"+(m.p||"").length).sort().join()+"|"+d.host;if(peopleOpen()&&paintMembers._s&&paintMembers._s!==sig)setTimeout(()=>{if(peopleOpen())peopleSheet()},0);paintMembers._s=sig;const ids=Object.keys(d.members||{}).filter(u=>u!==d.host),me=ME&&ME.uid,prev=memSeen&&memSeen.id===id?memSeen.s:null,fresh=new Set(prev?ids.filter(u=>!prev.has(u)&&u!==me&&!d.members[u].from):[]);
  memSeen={id,s:new Set(ids)};
  {const g=G();if(g&&g.live===id&&d.host===me){g.crew=g.crew||{};let ch=false;ids.forEach(u=>{const m=d.members[u];const w=g.crew[u];if(m&&!memGone(d,u)&&(!w||w.n!==(m.n||"")||w.p!==(m.p||""))){g.crew[u]={n:m.n||"",p:m.p||""};ch=true}});if(ch)save()}}
  if(fresh.size)invRefresh(fresh);
  const n=ids.length,el=$("liveN");if(el)el.textContent=n?`${n} following`:"Live";paintPeople();if(typeof paintMixInv==="function")paintMixInv()}
// the people button on the crawl screen: a plus until someone follows, then how many are following
function PEOPLEI_(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.6"/><path d="M3.5 20c1-3.7 3.6-5.6 6.5-5.6s5.5 1.9 6.5 5.6"/></svg>'}
// Top left, under the drinks count: the invite button. Faces of whoever’s following, then a + to invite more.
function paintPeople(){const b=$("pPile"),g=G();if(!b)return;const d=g&&g.live&&liveDoc&&!liveDoc.ended&&Object.keys(liveDoc.members||{}).some(u=>u!==liveDoc.host&&!joinHold.has(u))?liveDoc:null,anyone=!!(g&&g.live&&liveDoc&&!liveDoc.ended&&Object.keys(liveDoc.members||{}).some(u=>u!==liveDoc.host)),on=cloudOn()&&g&&!g.ended&&!g.demo&&((g.started&&(g.visits.length>0||(!!g.target&&!spinning)))||anyone);   // someone following: always a spot for their face, even before the first rooftop   // before the first rooftop lands, the big Invite button does the job
  const was=b._on;b._on=!!on;b.hidden=!on;if(!on)return;b.dataset.inv="1";
  if(was===false){b.classList.remove("pilein");void b.offsetWidth;b.classList.add("pilein")}   // just took over from the big button: springs in from its spot
  const early=!(g.started&&(g.visits.length>0||(!!g.target&&!spinning)));   // before the first rooftop the big Invite button’s on screen: no second invite icon, just an empty spot for the face to land in
  if(d)paintPile(b,d,false);else{const h=early?`<span class="pv inv solo" style="visibility:hidden"></span>`:invSolo();if(b._h!==h){b._h=h;b.innerHTML=h}}
  b.setAttribute("aria-label",d?"Who’s following. Invite friends":"Invite friends");b.onclick=e=>pileTap(e,liveInvite)}
// The faces as one button: nobody following yet opens the invite; once someone is, it opens who’s on the crawl,
// which has its own Invite friends button (like Spotify Jam: View guests and Invite are separate)
function pileTap(e,inv){if(liveDoc&&!liveDoc.ended&&memN(liveDoc)>0)peopleSheet();else inv()}
const invSolo=()=>`<span class="pv inv solo">${MIX_INVI}</span>`;
// Followers invite too: same link, and anyone who joins that way just follows. The host still holds the spin.
function followInvite(){const d=liveDoc,id=S.follow||(d&&d.id);if(!d||!id||d.ended){peopleSheet();return}
  if(ME&&d.host===ME.uid){liveInvite();return}track("live_invite",{follower:true});const n=memN(d);
  inviteSheet(id,`<h3 tabindex="-1" autofocus style="outline:0">Invite friends</h3><p class="note" style="margin:4px 0 12px"><span id="invN">${n?`<span class="invn">${n} following.</span> `:""}</span>Friends follow along and get the recap.</p>`)}

// ---------- who’s on the crawl ----------
// each person keeps one colour (worked out from their account), the way Google does initials
const AVC=["#C0634A","#6F8F62","#557BA3","#8A5A7C","#3C8780","#B0862C"];
const avCol=u=>{let h=0;for(const c of String(u||"?"))h=(h*31+c.charCodeAt(0))|0;return AVC[Math.abs(h)%AVC.length]};
const avHTML=(u,m,cls)=>{const n=(m&&m.n)||"";return m&&m.p?`<span class="pv ${cls||""}" data-u="${esc(u)}"><img src="${esc(m.p)}" alt="" referrerpolicy="no-referrer"></span>`
  :`<span class="pv ${cls||""}" data-u="${esc(u)}" style="background:${avCol(u)}">${esc((nFirst(n)||"?")[0].toUpperCase())}</span>`};
// everyone on it, the host first
const memGone=(d,u)=>!!((d.members||{})[u]||{}).left||!!((d.members||{})[u]||{}).g&&Object.values(d.members).some(m=>m&&m.from===u);   // a guest who's since signed in: only their account shows
const crawlPeople=d=>d?[[d.host,{n:d.hostName,p:d.hostPic,host:1}]].concat(Object.entries(d.members||{}).filter(([u])=>u!==d.host&&!memGone(d,u)).sort((a,b)=>(a[1].j||0)-(b[1].j||0))):[];
// Whose crawl it is never changes: whoever started it names it, picks bar of the day and the photo, even when someone
// else ends up spinning or the crawl was handed over. Older crawls (no owner saved): the one who handed it over at the start.
function ownerOf(d){if(!d)return null;if(d.owner)return d.owner;let st=null;try{st=JSON.parse(d.g).startedAt}catch(e){}
  const w=Object.entries(d.members||{}).find(([u,m])=>m&&m.was&&st&&m.j===st);return w?w[0]:d.host}
function ownerInfo(d){const o=ownerOf(d);if(!o)return {u:null,n:"",p:""};if(o===d.host)return {u:o,n:d.hostName||"",p:d.hostPic||""};const m=(d.members||{})[o]||{};return {u:o,n:m.n||"",p:m.p||""}}
const ownerName=d=>{const o=ownerInfo(d);return crawlWho(d,o.u,o.n)||"Friend"};
// the name, bar of the day and photo: on the crawl itself while the owner has the spin, in the owner's own entry otherwise
function metaOf(d){const o=ownerOf(d);if(o&&o!==d.host){const x=(d.members||{})[o];return (x&&x.meta)||{}}return d}
// up to three overlapping faces, then +N; never yourself
function paintPile(el,d,withHost,pop,cap){if(!el||!d)return;const me=ME&&ME.uid,L=crawlPeople(d).filter(([u,m])=>u!==me&&(withHost||!m.host)&&!joinHold.has(u)),c=cap||3,show=c===1&&L.length>1?[]:L.slice(0,L.length>c?Math.max(1,c-1):c),more=L.length-show.length;   // up to `cap` circles, the last one +N when there are more
  const h=show.map(([u,m])=>avHTML(u,m,(m.host?"host ":"")+(pop&&pop.has(u)?"pop":"")+(pileGhost&&pileGhost.has(u)?" ghost":""))).join("")+(more>0?`<span class="pv more">${show.length?"+":""}${more}</span>`:"")
    +(el.dataset.inv?(show.length||more>0?`<span class="pinvb" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>`:invSolo()):"");   // an amber + on the last face: viewing who’s on comes first, inviting is the extra
  if(el._h!==h){el._h=h;el.innerHTML=h}}
// as many faces as fit between the clock and the menu: three circles normally, fewer while the clock’s at its widest
// Roomy first (a little gap from the menu, faces less squashed); tightened only when that’s what fits more people.
function fitPile(el,d){if(!el||!d)return;const ck=$("fvClock"),row=el.parentNode;
  // the faces sit under "Following <name>", so they have the space to the left of the clock
  const fits=()=>{const a=el.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(ck);return a.right<=r.getBoundingClientRect().left-8};
  for(const c of [4,3,2,1])for(const roomy of [true,false]){row.classList.toggle("roomy",roomy);paintPile(el,d,true,null,c);if(!ck||!el.offsetParent||fits())return}}
function peopleSheet(){const d=liveDoc;if(!d)return;const me=ME&&ME.uid,L=crawlPeople(d),NM=nameMap(L.map(([u,m])=>[u,m.n])),host=d.host===me&&G()&&G().live;
  // the host taps a follower to hand over the spin; one line under the heading says so
  // the host gets a ⋮ on each follower (like the song rows in Spotify or YouTube Music); it opens that person’s panel
  const DOTS='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5.5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="18.5" r="1.9"/></svg>';
  sheet(`<h3 tabindex="-1" autofocus style="outline:0">On this crawl</h3><div class="plist">${L.map(([u,m])=>{const tap=host&&!m.host&&u!==me;return `<div class="prow${tap?" ptap":""}" ${tap?`data-gsu="${u}"`:""}>${avHTML(u,m,m.host?"host":"")}<span class="pn">${esc(NM[u]||"Friend")}${u===me?` <small>(you)</small>`:""}</span>${m.host?`<span class="ptag">Host</span>`:""}${tap?`<button class="pmore" type="button" aria-label="Options for ${esc(NM[u]||"this follower")}">${DOTS}</button>`:""}</div>`}).join("")}</div>
    ${!d.ended?`<button class="btn line" type="button" id="plInv" style="margin-top:var(--gap-section)">${I.share} Invite friends</button>`:""}`,()=>{if($("plInv"))$("plInv").onclick=()=>{closeSheet();host?liveInvite():followInvite()};document.querySelectorAll("#sheetBody [data-gsu]").forEach(b=>b.onclick=e=>personSheet(b.dataset.gsu,b.querySelector(".pmore")))})}
// The host taps a follower’s dots: a small menu floats out from them (Android/Material style), then a dialog confirms.
function layerClose(){document.querySelectorAll("#sheet .fmenu,#sheet .fmback,#sheet .lyalert").forEach(x=>x.remove())}
function rowMenu(anchor,items){layerClose();const r=anchor.getBoundingClientRect(),bk=document.createElement("div");bk.className="fmback";bk.onclick=layerClose;$("sheet").appendChild(bk);
  const M=document.createElement("div");M.className="fmenu";M.setAttribute("role","menu");
  M.innerHTML=items.map((it,i)=>`<button type="button" role="menuitem" data-i="${i}" class="${it.red?"red":""}">${it.icon}<span>${it.label}</span></button>`).join("");$("sheet").appendChild(M);
  const h=M.offsetHeight,w=M.offsetWidth,below=r.bottom+6+h<window.innerHeight-12;
  M.style.left=Math.max(12,Math.min(r.right-w,window.innerWidth-w-12))+"px";M.style.top=(below?r.bottom+4:r.top-h-4)+"px";M.style.transformOrigin=below?"top right":"bottom right";
  requestAnimationFrame(()=>M.classList.add("on"));M.querySelectorAll("[data-i]").forEach(bn=>bn.onclick=()=>{layerClose();items[+bn.dataset.i].act()})}
function layerAlert(title,body,yes,danger,onYes){const A=document.createElement("div");A.className="lyalert";
  A.innerHTML=`<div class="lyab" role="alertdialog"><h4>${title}</h4><p>${body}</p><div class="lyabt"><button type="button" data-a="n">Cancel</button><button type="button" data-a="y" class="${danger?"red":""}">${yes}</button></div></div>`;
  $("sheet").appendChild(A);requestAnimationFrame(()=>A.classList.add("on"));const shut=()=>{A.classList.remove("on");setTimeout(()=>A.remove(),180)};
  A.querySelector('[data-a="n"]').onclick=shut;A.onclick=e=>{if(e.target===A)shut()};A.querySelector('[data-a="y"]').onclick=()=>{shut();onYes()}}
function personSheet(u,anchor){const m=liveDoc&&liveDoc.members&&liveDoc.members[u];if(!m)return;const nm=esc(crawlWho(liveDoc,u,m.n)||"Friend");
  anchor=anchor||document.querySelector(`#sheetBody [data-gsu="${u}"] .pmore`);if(!anchor)return;
  const g=G();rowMenu(anchor,[...(passNow(g)?[{icon:I.reel,label:"Pass the spin",act:()=>{closeSheet();g.reelOpen=true;save();renderPlay();setTimeout(()=>passTurn(u),60)}}]:[]),
    {icon:I.redo,label:"Make host",act:()=>layerAlert(`Make ${nm} the host?`,`${nm}’s phone runs the crawl from here. You keep following.`,"Make host",false,()=>offerSpin(u))},
    ...(u===ownerOf(liveDoc)?[]:[{icon:I.x,label:"Remove from crawl",red:true,act:()=>layerAlert(`Remove ${nm}?`,`${nm} stops following. Only you can invite them back.`,"Remove",true,()=>removeFollower(u))}])])}   // (it's still the starter's crawl)
async function removeFollower(u){const g=G();if(!g||!g.live)return;const B=await cloud();
  try{await B.tx(`live/${g.live}`,d=>{if(!d||d.host!==ME.uid)return undefined;const members=Object.assign({},d.members);delete members[u];return Object.assign({},d,{members,kicked:Object.assign({},d.kicked||{},{[u]:Date.now()})})});
    if(invParts.sent[g.live])delete invParts.sent[g.live][u];joinDone.delete(u);   // they show as invitable again on the invite screen
    if(liveDoc&&liveDoc.members&&liveDoc.members[u]){liveDoc=Object.assign({},liveDoc,{members:Object.assign({},liveDoc.members)});delete liveDoc.members[u]}   // don’t wait for the doc to come back round
    track("live_remove");peopleSheet();paintPeople()}catch(e){toast("Couldn’t remove them. Check your signal.",3000)}}

// ---------- someone joined: a banner for everyone on the crawl ----------
// In the app only (no phone notification). Shown when it happens, or when you next open the app if that’s within
// 5 minutes; joins close together share one banner. Then the words fade and the faces fly up into the pile.
let joinQ=null;const joinHold=new Set(),joinDone=new Set();let pileGhost=null;
// Who to announce: anyone who’s appeared since this phone last looked (fresh, from the doc update itself, so a phone
// clock that’s off can’t hide them), or who joined in the 5 minutes before you reopened the app (joinSeen).
// Until their face has flown up, they’re held out of the pile, so it never shows them early.
function joinCheck(d,id,fresh){const me=ME&&ME.uid;if(!d||d.ended||!me)return;S.joinSeen=S.joinSeen||{};
  const all=Object.entries(d.members||{}).filter(([u,m])=>u!==me&&u!==d.host&&!m.was&&!m.from&&!m.left);   // (a guest who signed in was already here)
  if(S.joinSeen[id]==null){S.joinSeen[id]=Math.max(Date.now(),...all.map(([,m])=>m.j||0));all.forEach(([u])=>joinDone.add(u));save();return}   // first look: everyone here’s already here
  const nw=all.filter(([u,m])=>!joinDone.has(u)&&((fresh&&fresh.has(u))||(m.j&&m.j>S.joinSeen[id])));if(!nw.length)return;
  nw.forEach(([u])=>{joinDone.add(u);joinHold.add(u)});
  const list=(joinQ&&joinQ.id===id?joinQ.list:[]).concat(nw).sort((a,b)=>(a[1].j||0)-(b[1].j||0));joinQ={id,list};joinShow()}
// the invite sheet’s open: it shows the tick itself. The banner and the fly-up wait till it’s closed.
const invOpen=()=>!!($("sheet").open&&$("invRow")&&$("sheet").contains($("invRow")));
function joinRelease(uids,pop){uids.forEach(u=>joinHold.delete(u));pileGhost=null;const pile=fv?$("fvPile"):$("pPile");if(!pile)return;pile.classList.remove("landing");pile._h="";
  if(fv)fitPile(pile,liveDoc);else paintPeople();if(pop)pop.forEach(u=>{const f=pile.querySelector(`.pv[data-u="${u}"]`)||pile.querySelector(".pv.more");if(f){f.classList.remove("land");void f.offsetWidth;f.classList.add("land")}});
  const bd=pile.querySelector(".pinvb");if(bd&&pop){bd.classList.remove("land");void bd.offsetWidth;bd.classList.add("land")}}
function joinShow(){const q=joinQ;if(!q||document.hidden||invOpen())return;joinQ=null;const uids=q.list.map(([u])=>u),newest=Math.max(...q.list.map(([,m])=>m.j||0));
  S.joinSeen[q.id]=Math.max(S.joinSeen[q.id]||0,Math.min(newest,Date.now()));save();
  if(q.list.every(([,m])=>m.j&&Date.now()-m.j>5*60000&&Date.now()-m.j<864e5)){joinRelease(uids);return}   // reopened long after: no fanfare
  const first=crawlWho(liveDoc,q.list[0][0],q.list[0][1].n)||"A friend",n=q.list.length,txt=n===1?`${esc(first)} joined the crawl`:n===2?`${esc(first)} and ${esc(crawlWho(liveDoc,q.list[1][0],q.list[1][1].n)||"a friend")} joined`:`${esc(first)} + ${n-1} others joined`;
  const old=$("joinBan");if(old)old.remove();
  const ban=document.createElement("div");ban.id="joinBan";ban.className="joinban";ban.setAttribute("role","status");
  const flyers=q.list.slice(-3);ban.innerHTML=`<span class="jbav">${flyers.map(([u,m])=>avHTML(u,m)).join("")}</span><span class="jbt">${txt}</span>`;
  document.body.appendChild(ban);requestAnimationFrame(()=>requestAnimationFrame(()=>ban.classList.add("on")));setTimeout(()=>buzz([30,60,30]),120);   // the buzz lands as it pops in
  setTimeout(()=>{const pile=fv?$("fvPile"):$("pPile"),vis=pile&&pile.offsetParent!==null&&!pile.hidden;
    if(!vis){ban.classList.remove("on");setTimeout(()=>ban.remove(),300);joinRelease(uids);return}
    // lay the pile out with the newcomers in place but invisible, so each face flies to its exact spot
    uids.forEach(u=>joinHold.delete(u));pileGhost=new Set(uids);pile.classList.add("landing");pile._h="";if(fv)fitPile(pile,liveDoc);else paintPeople();
    const avs=[...ban.querySelectorAll(".pv")];ban.classList.add("fly");
    avs.forEach((a,i)=>{const u=flyers[i][0],tg=pile.querySelector(`.pv[data-u="${u}"]`)||pile.querySelector(".pv.more")||pile,T=tg.getBoundingClientRect(),r=a.getBoundingClientRect(),
        dx=T.left+T.width/2-(r.left+r.width/2),dy=T.top+T.height/2-(r.top+r.height/2),sc=T.height/r.height;
      a.animate([{transform:"none"},{transform:`translate(${dx}px,${dy}px) scale(${sc})`}],{duration:560,delay:i*70,easing:"cubic-bezier(.45,0,.2,1)",fill:"forwards"})});
    setTimeout(()=>{ban.remove();joinRelease(uids,uids)},560+(avs.length-1)*70)},2000)}
$("sheet").addEventListener("close",()=>{layerClose();setTimeout(()=>{if(joinQ)joinShow()},250)});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&joinQ)setTimeout(joinShow,400)});

// test mode: open the follow screen on your own crawl, exactly as it reaches friends' phones
async function previewFollow(){const g=G();if(!g||!g.started)return;try{await cloud();await startLive();await liveSync(true)}catch(e){console.warn(e)}closeSheet();openFollow(true);liveAttach()}
// follower
async function followLive(id,guest){if(!cloudOn()){toast("Live crawls need the latest app",3000);return}
  if(testSimOn()&&!/^SIM/.test(id)&&!(typeof SIM!=="undefined"&&SIM.docs[`live/${id}`])){testGoReal({join:id});return}
  if(S.game&&S.game.live===id){go("play");return}
  if(S.game&&S.game.started&&!S.game.ended){toast("Finish your own crawl first",3000);return}
  // sign in here, before joining, so the name and picture are right from the start. A guest can still join.
  if(!guest&&!signedIn()&&!(S.test&&!testReal())){joinSheet(id);return}
  if(!myName()){nameSheet(()=>followLive(id,guest),"follow");return}   // so the host sees who’s following, not "Friend"
  if(S.game&&!S.game.started){if(S.game.live)liveCancel(S.game.live);S.game=null;stopWatch()}   // a crawl set up but never started gives way to this one
  S.follow=id;S.followAs=null;if(guest)S.guestFol=1;invAnswered();save();track("live_follow",{guest:!signedIn()});openFollow();gload().catch(()=>{});
  liveAttach()}   // the first look at the crawl adds you to it (meOnCrawl), so there's one trip to the server, not three
let joinPend=null;
function joinSheet(id){joinPend=id;cloud().catch(()=>{});track("join_sign_in");
  sheet(`<h3>Join the crawl</h3><p class="note">Sign in to save this crawl to your account.</p>
    <div class="acts">${canApple()?`<button class="btn apple" type="button" id="siA">${AIC} Continue with Apple</button>`:""}
    ${canGoogle()?`<button class="btn" type="button" id="siG">${GIC} Continue with Google</button>`:""}
    <button class="btn dark" type="button" id="siE">${MAILI} Continue with email</button>
    <button class="txtbtn" type="button" id="jnGuest">Join as a guest</button></div>`,()=>{
    if($("siA"))$("siA").onclick=()=>signIn("join","apple");if($("siG"))$("siG").onclick=()=>signIn("join");$("siE").onclick=()=>emailSheet("in","join");
    $("jnGuest").onclick=()=>{track("join_guest");nameSheet(()=>followLive(id,true),"follow")}})}
let fv=null,fvMap=null,fvLayer=null,fvT=null,fvPrev=false;
const CHEVD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
// The same layout as the person spinning (count, clock, map up top, the bar card below), under a banner that says
// whose crawl it is and that they have the spin, so nobody (or nobody looking over a shoulder) takes it for theirs.
const EYEI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
function openFollow(prev){if(fv)return;fvPrev=!!prev;fvSig="";fvCardSig="";fvCnt=null;
  // the tabs stay under the follow screen, like they do under your own crawl
  if(!fvPrev&&S.route!=="home"){S.route="home";save();render()}   // opening it puts you back on the Play tab, wherever you opened it from
  document.body.classList.add("fvon");paintTabsFv();
  fv=document.createElement("div");fv.className="followv";document.body.appendChild(fv);requestAnimationFrame(()=>fv&&fv.classList.add("on"));
  // A status page, not a copy of the game: the clock, where the group is, the wildcard in play and the rooftops so far.
  // No reel, no animations, nothing to press that the host’s phone does, so nobody expects it to work like the host’s.
  fv.innerHTML=`<div class="fv-top"><div class="fv-l"><div class="t"><small id="fvWhoS"></small><b id="fvWho">Following</b></div><button type="button" class="fpile" id="fvPile" data-inv="1" aria-label="Who’s on this crawl. Invite friends"></button>${S.test?`<button type="button" class="fv-test" id="fvTest">TEST</button>`:""}</div>
    <div class="clock fv-clock" id="fvClockW"><b id="fvClock">--:--</b><small id="fvSub"></small></div>
    <div class="fv-r"><button type="button" class="iconbtn" id="fvMenu" aria-label="Menu">${I.more}</button></div></div>
    <div class="tbar" id="fvBar"><i id="fvBarI"></i></div>
    <div class="fv-body"><div class="fv-alert" id="fvAlert" hidden></div><div id="fvNow"></div><div id="fvList"></div><div class="fv-act" id="fvAct"></div></div>`;
  $("fvMenu").onclick=followMenu;$("fvPile").onclick=e=>pileTap(e,followInvite);if($("fvTest"))$("fvTest").onclick=()=>$("testFab").onclick();
  // travel time to the bar from where you are: only if location’s already allowed (no prompt just for following)
  if(!(S.test&&S.fake)&&!here)permState(false).then(st=>{if(st==="granted")getOnce().then(()=>{if($("fvNow"))$("fvNow")._k="";paintFollow()}).catch(()=>{})}).catch(()=>{});
  fvStretch(fv.querySelector(".fv-body"));
  clearInterval(fvT);fvT=setInterval(()=>{if(Date.now()-fvScrollAt>350)paintFollow()},500);liveAttach();paintFollow();if(!fvPrev)setTimeout(()=>pingHost(true),1500)}
// a quiet check of the host’s phone whenever a follower comes back to the app, so the menu already knows
document.addEventListener("visibilitychange",()=>{if(document.hidden||!fv)return;const id=S.follow;
  if(id)cloud().then(B=>B.get(`live/${id}`)).then(d=>{if(d&&S.follow===id&&(!liveDoc||(d.upd||0)>=(liveDoc.upd||0))){liveDoc=d;onLive(id,d)}}).catch(()=>{});
  if(!fvPrev)setTimeout(()=>pingHost(true),800)});
let fvScrollAt=0,fvPre="";
// the stretch at the ends is the app-wide one (overscroll, in app.template.js); this just notes when someone's scrolling
function fvStretch(el){if(!el)return;const t=()=>{fvScrollAt=Date.now()};["scroll","touchstart","touchmove"].forEach(ev=>el.addEventListener(ev,t,{passive:true}))}
// read once per change, not on every repaint
let fvGs=null,fvGo={};const fvGame=d=>{if(!d)return {};if(d.g!==fvGs){try{fvGo=JSON.parse(d.g)}catch(e){fvGo={}}fvGs=d.g}return fvGo};
const fvHost=d=>((d&&d.hostName)||"Friend").split(" ")[0];
// the crawl’s map, full screen, the same as the person spinning has it: zone, every bar in it, the bars so far, the next bar, you
async function followMap(){const d=liveDoc;if(!d)return;const g=fvGame(d),t=Date.now()+(d.off||0),cr=g.mode==="cruise",tgt=g.target&&byId(g.target);
  const been=(g.visits||[]).filter(v=>v.arrivedAt!=null).map(v=>v.id),inZ=!cr&&g.center&&g.radius?playable(inCircle(g.center,g.radius),false).filter(v=>!(g.excluded||[]).includes(v.id)):[];
  const left=inZ.filter(v=>!been.includes(v.id)&&openOK(v,t)).length,who=fvHost(d),area=(g.areas&&g.areas[g.areas.length-1])||(g.center?nearestSuburb(g.center):"");
  const ov=document.createElement("div");ov.className="mapfull";
  ov.innerHTML=`<div id="fvBigMap"></div>${fvPrev?"":`<div class="fv-live mf-follow" role="status"><span class="fv-eye">${EYEI}</span><span class="t"><b>Following ${esc(who)}'s crawl</b></span></div>`}<button class="shv-x mf-x" type="button" aria-label="Close">${I.x}</button>
    ${cr?"":`<div class="mf-card"><span class="mf-ring" aria-hidden="true"></span><div class="t"><b>${fvPrev?"Your zone":esc(who)+"'s zone"}</b><small>${esc(area)}${g.radius?" · "+kmTxt(g.radius):""} · ${plural(left,"rooftop")} left</small></div></div>`}`;
  document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add("on"));let m=null;
  const close=()=>{ov.classList.remove("on");setTimeout(()=>{try{m&&m.remove()}catch(e){}ov.remove()},220)};ov.querySelector(".mf-x").onclick=close;
  m=await makeMap("fvBigMap",{greedy:true});if(!m)return;
  if(!cr&&g.center&&g.radius)m.circle(g.center,g.radius);
  inZ.filter(v=>!been.includes(v.id)&&v.id!==g.target).forEach(v=>m.pin(v,openOK(v,t)?"":"off",()=>barSheet(v)));
  been.map(byId).filter(Boolean).forEach(v=>m.pin(v,"seen",()=>barSheet(v)));
  if(tgt)m.pin(tgt,"big",()=>barSheet(tgt));
  if(!fvPrev)setMe(m);
  if(!cr&&g.center&&g.radius)m.fitZone(g.center,g.radius,tgt?[tgt]:[],60);
  else{const pts=been.map(byId).filter(Boolean).concat(tgt?[tgt]:[]);if(!fvPrev&&you())pts.push(you());if(pts.length)setTimeout(()=>m.fitPts(pts,16,{top:110,left:30,right:30,bottom:60}),80)}}
// the bars so far, behind the counter: the same sheet the person spinning has (photos, map, tap a bar to see it)
function followBars(){const d=liveDoc;if(!d)return;const fresh=()=>{const dd=liveDoc||d;return {g:fvGame(dd),t:Date.now()+(dd.off||0),who:fvHost(dd),prev:fvPrev,fresh}};nightSheet(fresh())}
// clock and line under it, shared by the follow screen and the minimised bar
function fvClockTxt(d,g,t){const cr=g.mode==="cruise",fz=g.frz&&t<g.frz.until,left=g.lastOrders&&g.target?g.lastOrders-t:fz?g.endsAt-g.frz.until:g.endsAt-t,vs=(g.visits||[]).filter(v=>v.arrivedAt!=null),nb=vs.filter(v=>v.counted!==false).length;
  return {clock:d.ended?"Done":!g.started?"Not started":cr?hmm(t-g.startedAt):mmss(left),sub:d.ended?plural(nb,"rooftop"):cr?"No timer":fz&&g.frz.start?"Clock starts at the first rooftop":`${plural(nb,"rooftop")} so far`,nb}}
// the line under the clock and the bar under that, as the person spinning sees them
function fvLabel(d,g,t){const cr=g.mode==="cruise";if(d.ended)return {lbl:"Crawl over",cls:"",pct:0};if(!g.started)return {lbl:"Not started",cls:"",pct:100};if(cr)return {lbl:"R&R · no timer",cls:"",pct:0};
  const fz=g.frz&&t<g.frz.until,left=fz?g.endsAt-g.frz.until:g.endsAt-t,pct=Math.max(0,Math.min(100,left/((g.len||60)*60000)*100));
  if(g.lastOrders&&g.target){const l=Math.max(0,g.lastOrders-t);return {lbl:"Last rooftop",cls:" lastord",pct:Math.max(0,Math.min(100,l/Math.max(1,g.lastOrders-(g.loAt||g.endsAt-600000))*100))}}
  if(fz)return g.frz.start?{lbl:"Starts at first rooftop",cls:"",pct:100}:{lbl:(g.frz.trip?"Free trip · ":"Frozen · ")+mmss(g.frz.until-t),cls:" frozen",pct};
  const red=left<=10*60000,warn=left<=FINAL*60000&&!red;return {lbl:left<=FINAL*60000?"Final stretch":"Left",cls:red?" red":warn?" warn":"",pct}}
// Followers get the same ongoing notification as the person spinning (Android): where the crawl’s at and the time left
let fvNote="",fvNoteAt=0;
function followNote(d,g,t){if(!NATIVE||fvPrev)return;
  if(!d||d.ended||!g.started){if(fvNote){fvNote="";natCall("CrawlNotify","clear").catch(()=>{})}return}
  noteSetup();notifEnsure("f"+S.follow,true);
  const cr=g.mode==="cruise",vs=(g.visits||[]).filter(v=>v.arrivedAt!=null),at=vs.find(v=>!v.leftAt),tgt=g.target&&byId(g.target),who=d.hostName?crawlWho(d,d.host,d.hostName)+"'s crawl":"Live crawl";
  const hn=fvHost(d),nx=tgt&&(!at||tgt.id!==at.id)?tgt:null,spin=fvSpinning(g,t);
  const tn=g.turn&&Date.now()-g.turn.at<TURN_MS?g.turn:null,mine=tn&&ME&&tn.u===ME.uid;
  const o={follower:true,title:mine?"Your spin":tn?`${tn.n} is spinning`:spin?`${hn} is spinning`:nx?(at?`Up next: ${nx.name}`:`Heading to ${nx.name}`):at?`At ${byId(at.id).name}`:`${hn} spins next`,text:`Following ${hn}'s crawl`};
  const fz=g.frz&&t<g.frz.until;
  if(!cr&&fz&&g.frz.start)o.text=`Following ${hn}'s crawl · clock starts at the first rooftop`;
  else if(!cr&&!fz){o.endsAt=Math.round(g.endsAt-(d.off||0));o.startAt=Math.round(g.startedAt-(d.off||0));o.max=1000;o.progress=Math.round(1000*Math.max(0,g.endsAt-t)/Math.max(1,g.endsAt-g.startedAt))}
  else if(cr&&at)o.since=Math.round(at.arrivedAt);
  const key=JSON.stringify([o.title,o.text,o.endsAt,o.since]);if(key===fvNote&&Date.now()-fvNoteAt<60000)return;
  fvNote=key;fvNoteAt=Date.now();natCall("CrawlNotify","update",o).catch(()=>{})}
// the follower’s menu: the same sheet as the host’s, with only what a follower can do
const PING_WAIT=6000;   // a host phone that’s locked or on a slow connection can take a few seconds to answer: say "Checking" until it’s sure
let fmPing=0;
// where the host’s phone stands for this follower: answering, being checked, or not answering
// A locked host phone is normal (it’s in a pocket): it still checks in every 15 seconds (the native notification nudges
// it), so it counts as connected. Three missed check-ins (flat, off, no signal) and it can be taken over.
const AWAY_DEAD=45000;
const QUIET_MS=20000;   // a check-in’s overdue: probably flat, but give it until AWAY_DEAD before anyone can take over
function hostReach(d){if(d&&!d.ended&&!liveTrust(d))return "ok";if(d&&!d.ended&&d.away){const q=Date.now()-(d.beat||0);return q>AWAY_DEAD?"gone":q>QUIET_MS?"quiet":"ok"}return hostReach0(d)}
const quietLeft=d=>Math.max(1,Math.ceil((AWAY_DEAD-(Date.now()-(d.beat||0)))/1000));
// the native nudge: the host’s "still here", and an answer to anyone who asked
window.__rrBeat=async()=>{try{if(typeof liveNote==="function")liveNote()}catch(e){}   // keeps "12 min here" current with the phone locked
  const g=G();if(!g||!g.live||g.ended||!isHost()||!document.hidden)return;
  try{const B=await cloud(),id=g.live,d=await B.get(`live/${id}`).catch(()=>null),P=d?hostPongs(d):null;await B.set(`live/${id}`,Object.assign({beat:Date.now()},P?{pongs:P}:{}),true)}catch(e){console.warn("beat",e)}};
function hostReach0(d){if(!d||d.ended)return "ok";const me=ME&&ME.uid,m=me&&(d.members||{})[me];
  if(Date.now()-(d.beat||0)>STALE_MS)return "gone";
  if(fmPing&&(!m||m.ping!==fmPing))return Date.now()-fmPing<PING_WAIT?"checking":"ok";   // this phone’s ask hasn’t reached the crawl yet (or this phone’s offline)
  if(!m||!m.ping)return "ok";if((d.pongs||{})[me]===m.ping)return "ok";return Date.now()-m.ping>PING_WAIT?"gone":"checking"}
async function pingHost(quiet){const id=S.follow,me=ME&&ME.uid;if(!id||!me||!liveDoc||liveDoc.ended||liveDoc.host===me||!(liveDoc.members||{})[me])return;
  if(quiet&&Date.now()-fmPing<30000)return;fmPing=Date.now();
  try{const B=await cloud();await B.set(`live/${id}`,{members:{[me]:Object.assign({},liveDoc.members[me],{ping:fmPing})}},true)}catch(e){console.warn(e)}}
// Never greyed out: a tap while it’s still checking waits for the answer, then opens the confirm if the host’s phone is gone.
function fmTakeHTML(d){const st=hostReach(d),who=esc(fvHost(d));
  return `<button type="button" id="fmTake" class="${st==="gone"||st==="quiet"?"warn":""}">${I.dice}<span>Take over the crawl<small>${st==="gone"?`${who} isn’t connected`:st==="quiet"?`No signal from ${who} · ready in ${quietLeft(d)}s`:st==="checking"?`Checking ${who}…`:`${who} is connected`}</small></span></button>`}
let fmWant=false;
function takeTap(){const st=hostReach(liveDoc),who=esc(fvHost(liveDoc));
  if(st==="gone"||st==="away"){fmWant=false;takeOverSheet();return}
  if(st==="ok"&&Date.now()-fmPing<PING_WAIT+1500){fmWant=false;toast(`${who} is connected.<br>Ask them to make you host.`,3500);return}
  // still finding out: say so now, and the confirm opens by itself the moment it’s ready
  if(st==="quiet")toast(`No signal from ${who}.<br>Take over opens in ${quietLeft(liveDoc)}s.`,2500);else toast(`Checking ${who}…`,2000);
  if(st==="ok")pingHost();fmWant=true}   // checking (or a fresh check): the row carries on once it hears back
function followMenu(){const d=liveDoc,who=fvHost(d),mine=fvPrev;
  if(!mine&&d&&!d.ended&&Date.now()-fmPing>10000)pingHost();
  sheet(`<h3>Menu</h3><div class="menu">
    ${mine||!d||d.ended?"":`<div id="fmTakeW">${fmTakeHTML(d)}</div>`}
    <button type="button" id="fmHow">${I.help}<span>How it works</span></button>
    ${mine?"":`<button type="button" class="danger" id="fmLeave">${I.flag}<span>Stop following</span></button>`}
  </div>`,()=>{
    $("fmHow").onclick=()=>{let g={};try{g=JSON.parse(d.g)}catch(e){}(g.mode==="cruise"?cruiseHow:howSheet)()};
    // the take-over row updates itself while the menu’s open: checking → responding, or checking → not responding
    fmWant=false;const W=$("fmTakeW");if(W){const bind=()=>{const b=$("fmTake");if(b)b.onclick=takeTap};bind();
      const iv=setInterval(()=>{if(!document.contains(W)||!$("sheet").open){clearInterval(iv);fmWant=false;return}const h=fmTakeHTML(liveDoc);if(W._h!==h){W._h=h;const b=$("fmTake"),t=document.createElement("div");t.innerHTML=h;const nb=t.firstElementChild;
          if(b&&nb){b.className=nb.className;const sm=b.querySelector("small"),ns=nb.querySelector("small");if(sm&&ns)sm.textContent=ns.textContent}else{W.innerHTML=h;bind()}}
        if(fmWant&&hostReach(liveDoc)!=="checking")takeTap()},250)}
    if($("fmLeave"))$("fmLeave").onclick=()=>sheet(`<h3>Stop following?</h3><p class="note">${ME&&liveDoc&&ownerOf(liveDoc)===ME.uid?"This crawl still goes on your tab when it ends.":"This crawl won’t go on your tab."}</p>
      <div class="acts"><button class="btn" type="button" id="flY" style="background:var(--red);color:#fff">Stop following</button><button class="btn dark" type="button" id="flN">Keep following</button></div>`,()=>{
      $("flN").onclick=closeSheet;$("flY").onclick=()=>{closeSheet();leaveFollow();go("home")}})})}
function paintTabsFv(){document.querySelectorAll("#tabs button").forEach(b=>b.setAttribute("aria-selected",String(fv?b.dataset.tab==="play":b.dataset.tab===(S.route==="bars"?"bars":S.route==="hist"?"hist":"play"))))}
// minimise: the follow screen drops into the bar above the tabs, the same as leaving your own crawl
function minFollow(to){const p=fvPrev;fvMinDrop=!p;closeFollow();go(p?"play":to||"home")}
let fvMinDrop=false;
function closeFollow(){clearInterval(fvT);if(!S.follow||(liveDoc&&liveDoc.ended))fvKeep(false);fvPrev=false;document.body.classList.remove("fvon");setTimeout(paintTabsFv,0);if(fv){const el=fv;el.classList.remove("on");setTimeout(()=>el.remove(),220)}fv=null;fvMap=null;if(S.follow&&liveDoc&&liveDoc.ended){S.follow=null;save();liveDetach()}}   // (still connecting isn't the same as over)
function leaveFollow(){const lid=S.follow,me=ME&&ME.uid,own=!!(lid&&me&&liveDoc&&liveDoc._id===lid&&!liveDoc.ended&&ownerOf(liveDoc)===me);
  if(own){S.mine=S.mine||{};S.mine[lid]=Date.now()}   // it's yours: it still comes to your tab when it ends (mineWatch)
  // off the crawl's list too, so the host's phone stops showing them as following
  if(lid&&me)cloud().then(B=>B.tx&&B.tx(`live/${lid}`,d=>{if(!d||d.ended||!d.members||!d.members[me]||d.host===me)return undefined;const m=Object.assign({},d.members);if(own)m[me]=Object.assign({},m[me],{left:1});else delete m[me];return Object.assign({},d,{members:m})})).catch(e=>console.warn("leave",e));
  S.follow=null;save();liveDetach();closeFollow();fvKeep(false);if(fvNote){fvNote="";natCall("CrawlNotify","clear").catch(()=>{})}if(own)mineWatch()}
let fvSig="",fvCardSig="",fvCnt=null,fvFly=false;
// The bar card, the same one the person spinning sees: photo, name, wildcard, time there or directions
// the host’s wheel is going: their spin started after the bar they last landed on, in the last 30 seconds (60 for a jackpot)
const fvJack=g=>g.jp&&g.jp.at>(g.targetAt||0)&&g.jp.at>=(g.spinAt||0)?g.jp:null;   // a jackpot spin since the last bar landed
const fvSpinning=(g,t)=>!!g.spinAt&&(!g.targetAt||g.spinAt>g.targetAt)&&(fvJack(g)?t-g.spinAt<10*60000:t-g.spinAt<30000);
// a wheel of the zone’s bar names rolling past, until the host’s lands. Then the bar it landed on drops in, same as theirs.
// what’s going on now: the rooftop the group’s at or heading to (photo, name, time there or the walk), or a quiet
// panel while the host spins. The rooftop list and the wildcard sit under it.
function fvCard(d,g,t){fvCard0(d,g,t)}
const fvVisits=g=>(g.visits||[]).filter(v=>v.arrivedAt!=null);
const fvWildAt=(g,id)=>{const e=(g.wlog||[]).filter(x=>x&&typeof x==="object"&&x.id===id).pop();return e?e.t:(g.wild&&g.wild.id===id?g.wild.text:"")};
function fvRule(g,w){const m=WMETA[w.text];if(!m)return w.text;if(m.seal&&!wOpenNow(g,w))return "Opens at the rooftop";if(m.spin)return (w.res||[]).length?wFull(m,w.res):m.t;return wLead(m)}
function fvCard0(d,g,t){const el=$("fvNow"),who=esc(fvHost(d));if(!el)return;
  if(d.ended){if(el._k!=="end"){el._k="end";el.innerHTML=""}return}
  const vs=fvVisits(g),at=vs.find(v=>!v.leftAt),J=fvJack(g),JD=J&&JACKPOTS.find(x=>x.k===J.k);
  const spin=fvSpinning(g,t);                                        // the host’s wheel is going, from a bar or on the way
  const nx=!spin&&g.target&&(!at||g.target!==at.id)?byId(g.target):null;   // landed: the next rooftop, even before they’ve left
  const v=nx||(!spin&&at?byId(at.id):null),here=!!(at&&v&&!nx);
  const lastB=(at||vs.slice().reverse().find(x=>x.leftAt))||null,yy=fvPrev?null:S.test?(lastB?byId(lastB.id):g.startPos||g.center||null):you();
  // this rooftop’s wildcard and jackpot ride on its card
  const w=v&&g.wild&&g.wild.id===v.id&&g.wild.text&&!g.wild.locked&&(g.wild.shown||g.wild.landed)?g.wild:null;
  const jd=g.jp&&JACKPOTS.find(x=>x.k===g.jp.k),jpOn=!!(jd&&v&&(here?vs.indexOf(at)===g.jp.leg:g.jp.leg===vs.length&&(g.targetAt||0)>=g.jp.at));
  const wm=w&&WMETA[w.text],ys=!!(wm&&wm.multi&&here&&!fvPrev&&wOpenNow(g,w)),wk=ys?wKey(w):"",mine=ys?fvMyDrink(d,wk):"";
  const k=JSON.stringify([d.ended,at&&at.id,v&&v.id,spin,JD&&JD.k,!!(v&&phMem[v.id]),yy&&Math.round(yy.lat*2000),yy&&Math.round(yy.lng*2000),g.started,!!nx,w&&fvRule(g,w),jpOn,ys,mine]);
  if(el._k===k){const dw=$("fvDwell");if(dw&&here){const x=fvHere(t-at.arrivedAt);if(dw.textContent!==x)dw.textContent=x}return}
  const was=el._k?JSON.parse(el._k):null;el._k=k;
  if(was&&v&&was[2]!==v.id)buzz(here?[40,40,40]:30);    // a new rooftop picked, or arrived
  if(!v){const first=!g.started&&!vs.length&&!g.target;
    el.innerHTML=`<div class="fv-panel">${spin?`<div class="fv-dots"><i></i><i></i><i></i></div>`:""}<b>${spin?`${who} is spinning`:first?`Waiting on ${who}`:`${who} spins next`}</b><span>${first&&!spin?"The first rooftop shows here":"The next rooftop shows here"}</span></div>`;return}
  if(phMem[v.id]===undefined)barPhoto(v).then(ph=>{if(ph&&fv){el._k="";paintFollow()}});
  const cp=cardPhoto(v);
  const op=openState(v,t),cl=op&&op.open?clock12(op.closeAt):"";
  // the same lines as the host's card: the fact, then walk · distance · closing time with the same icons
  const meta=here?`<span><span id="fvDwell">${fvHere(t-at.arrivedAt)}</span></span>${cl?`<span>${I.clock} Closes ${cl}</span>`:""}`
    :`${yy?`<span>${travelHTML(yy,v)}</span><span>${I.pin} ${mOrKm(dist(yy,v))}</span>`:`<span>${esc(v.area)}</span>`}${cl?`<span>${I.clock} til ${cl}</span>`:""}`;
  el.innerHTML=`<div class="fv-ph${cp.cls?" on":""}${w?" has-w":""}"${cp.style}>${cp.cr}${jpOn?fvJTag(jd):""}<div class="fv-tx"><span class="eyebrow">${here?"At the rooftop":"Next rooftop"}</span><h2>${esc(v.name)}</h2>${v.fact?`<div class="fv-fact">${esc(v.fact)}</div>`:""}<div class="m fvfacts">${meta}</div></div>
    ${here?"":`<a class="fv-dir" href="${esc(dirURL(v))}" target="_blank" rel="noopener" aria-label="Directions">${I.nav}</a>`}${w?fvWBox(g,w,ys,mine,who):""}</div>`;
  fvFit(el.querySelector(".fv-ph"));{const ph=el.querySelector(".fv-ph");requestAnimationFrame(()=>fvFit(ph))}
  // tapping the card opens the rooftop's Google listing, same as the host's card (not the wildcard, Directions or jackpot tag)
  {const ph=el.querySelector(".fv-ph");if(ph){ph.setAttribute("role","link");ph.tabIndex=0;ph.style.cursor="pointer";ph.onclick=e=>{if(e.target.closest("a,button,.wild,.fvbar,.fv-jtag"))return;window.open(gmapsURL(v),"_blank","noopener")}}}
  // tapping the wildcard opens the card itself (just its rule and answer), like on the host's phone
  {const fb=el.querySelector(".fvbar:not([data-fws])");if(fb)fb.onclick=e=>{e.stopPropagation();fvCardPop(g,w,fb)}}
  const ysb=el.querySelector("[data-fws]");if(ysb)ysb.onclick=fvWildSpin;
  // the card opening at the rooftop pops the wheel up once
  if(ys&&!mine&&!fvAsked[wk]&&!document.hidden&&!$("sheet").open){fvAsked[wk]=1;setTimeout(()=>{if(fv&&!$("sheet").open&&!document.hidden){buzz(30);fvWildSpin()}else{fvAsked[wk]=0;el._k=""}},400)}
}
// the jackpot: a tag on the rooftop it picked, tap for what it did (the clock already says when it’s frozen)
const FVJP={call:w=>`${w} picked this rooftop from three.`,freeze:()=>"Clock frozen for 10 minutes.",spins:w=>`${w}'s next 3 re-spins are free.`,short:()=>"The closest open rooftop.",dealer:w=>`${w} picked the wildcard.`};
const JPI={call:()=>I.pin,freeze:()=>I.clock,spins:()=>I.redo,short:()=>I.nav,dealer:()=>I.dice};
const jpIcon=k=>(JPI[k]||(()=>I.trophy))();
const fvJTag=jd=>`<button type="button" class="fv-jtag" data-jk="${jd.k}">${jpIcon(jd.k)}Bonus · ${esc(jd.t)}</button>`;
// The follower's wildcard: the same strip the host sees. A spin card shows "Everyone orders…" and waits for the host's
// spin (no options listed, nothing given away), then the answer lands in big amber caps, like on the host's phone.
const fvWBox=(g,w,ys,mine,who)=>{const m=WMETA[w.text];let h=wildBox(g,w,"",{follow:true});
  const add=ys?`<small class="fv-wcap">${mine?"Your drink: "+esc(mine):"Tap to spin for your drink"}</small>`
    :m&&m.spin&&!m.multi&&!(w.res||[]).length&&(!m.seal||wOpenNow(g,w))?`<small class="fvwait"><span class="fv-dots"><i></i><i></i><i></i></span>Waiting on ${who} to spin</small>`:"";
  if(add){const i=h.lastIndexOf("</span></div>");if(i>0)h=h.slice(0,i)+add+h.slice(i)}
  return `<div class="bar photo phd fvbar${ys&&!mine?" tap":""}"${ys&&!mine?` data-fws="1" role="button" tabindex="0"`:""}>${h}</div>`};
// the photo card grows to fit its text and wildcard strip, so nothing overlaps on a long name or a two-line answer
function fvFit(ph){if(!ph)return;const fb=ph.querySelector(".fvbar"),tx=ph.querySelector(".fv-tx"),dr=ph.querySelector(".fv-dir"),h=fb?fb.offsetHeight:0;
  if(tx){tx.style.right=dr?"":"16px";fitHand(tx)}if(tx)tx.style.bottom=(fb?h+24:14)+"px";if(dr)dr.style.bottom=(fb?h+28:16)+"px";
  ph.style.height=Math.max(fb?0:200,(tx?tx.offsetHeight:0)+(fb?h+24:14)+(ph.classList.contains("fv-sph")?96:120))+"px"}
// a follower's tap on a wildcard: the card itself, its rule and what it landed on (no decks, no history, nothing unspun)
function fvCardPop(g,w,fb){const m=WMETA[w.text],sealed=m&&m.seal&&!wOpenNow(g,w)&&!(w.res||[]).length&&!w.past;
  cardPop(w.text,{view:true,res:w.res||[],shown:sealed?"Opens at the rooftop":"",from:fb.querySelector(".wmini")||fb})}
// a rooftop you've left: its wildcard as it ended, in the same strip
function fvPastBox(g,id){const e=(g.wlog||[]).filter(x=>x&&typeof x==="object"&&x.id===id).pop(),t=e?e.t:(g.wild&&g.wild.id===id?g.wild.text:"");if(!t)return "";
  const res=e&&e.res?e.res:(g.wild&&g.wild.id===id&&g.wild.res)||[],w={id,text:t,res,past:1},g2={visits:[{id,arrivedAt:1,leftAt:null}]};
  return {w,g:g2,html:`<div class="bar photo phd fvbar">${wildBox(g2,w,"",{follow:true})}</div>`}}
const fvWStrip=(w,rule)=>`<div class="fv-ws">${wFace(w)}<span><b>${esc(wNm(w))}</b>${esc(rule)}</span></div>`;
const fvYStrip=(w,mine)=>{const r=w.res||[];return `<div class="fv-ws${mine?"":" tap"}"${mine?"":` data-fws="1" role="button" tabindex="0"`}>${wFace(w.text)}<span><b>${esc(wNm(w.text))}</b>${r.length?esc(r.join(" · ")):"Everyone spins for their own drink."}<small class="fv-wcap">${mine?"Your drink: "+esc(mine):"Tap to spin for your drink"}</small></span></div>`};
const fvMin=ms=>ms<60000?"0 min":Math.floor(ms/60000)+" min";
const fvHere=ms=>ms<60000?"Just arrived":fvMin(ms)+" here";
// rooftops so far: every one you’ve left, newest first (the one you’re at is the card above). The page scrolls; a crawl
// rarely goes past five or six.
function fvListPaint(d,g,t){const el=$("fvList");if(!el)return;const vs=fvVisits(g),done=vs.filter(v=>v.leftAt).slice().reverse(),JD=g.jp&&JACKPOTS.find(x=>x.k===g.jp.k),jpAt=JD?g.jp.leg:-1;
  const rows=done.map(v=>{const i=vs.indexOf(v),b=byId(v.id),w=fvWildAt(g,v.id);return `<button type="button" class="fv-li" data-fi="${i}"><span class="n">${i+1}</span><span class="t"><b>${esc(b?b.name:"Rooftop")}</b><small>${v.cant?"No entry":v.counted===false?"Didn’t count":fvMin(v.leftAt-v.arrivedAt)+" there"} · ${clock12(sydAt(v.arrivedAt).min)}</small></span>${jpAt===i?`<span class="jpcoin" title="Bonus · ${esc(JD.t)}">${jpIcon(JD.k)}</span>`:""}${w?`<span class="wcd-card wsm">${wFace(w)}<b>${esc(wNm(w))}</b></span>`:""}</button>`}).join("");
  const h=done.length?`<div class="fv-list"><div class="fv-lh"><span class="eyebrow">Previous rooftops</span></div>${rows}</div>`:"";
  if(el._h===h)return;el._h=h;el.innerHTML=h;
  el.querySelectorAll("[data-fi]").forEach(b=>b.onclick=e=>{const i=+b.dataset.fi,v=vs[i];if(chipTap(e,g,v&&v.id,i))return;fvStopSheet(i)})}
const fvG=()=>fvGame(liveDoc);
// one stop on the crawl: its photo with the name over it, then arrived, time there and getting there, and its wildcard
function fvStopSheet(i,back){const d=liveDoc;if(!d)return;const g=fvG(),t=Date.now()+(d.off||0),vs=fvVisits(g),v=vs[i];if(!v)return;const b=byId(v.id);if(!b)return;
  const prev=i>0?vs[i-1].leftAt:g.startedAt,leg=prev?v.arrivedAt-prev:null,w=fvWildAt(g,v.id),pb=w?fvPastBox(g,v.id):null,cp=cardPhoto(b),jd=g.jp&&g.jp.leg===i&&JACKPOTS.find(x=>x.k===g.jp.k);
  if(phMem[b.id]===undefined)barPhoto(b).then(ph=>{if(ph&&$("sheet").open&&$("sheetBody").querySelector(".fv-sph"))fvStopSheet(i,back)});
  sheet(`<div class="fv-sph${cp.cls?" on":""}${w?" has-w":""}"${cp.style}>${cp.cr}${jd?fvJTag(jd):""}${back?`<button type="button" class="fv-sback" id="fsBack" aria-label="Back">${I.back}</button>`:""}<div class="fv-tx"><span class="eyebrow">Rooftop ${i+1}${v.cant?" · No entry":v.counted===false?" · Didn’t count":""}</span><h2>${esc(b.name)}</h2></div>${pb?pb.html:""}</div>
    <div class="fv-stats"><div><small>Arrived</small><b>${clock12(sydAt(v.arrivedAt).min)}</b></div><div><small>Time there</small><b>${v.cant?"No entry":fvMin((v.leftAt||t)-v.arrivedAt)}</b></div><div><small>Travel</small><b>${leg!=null&&leg>=0?fvMin(leg):"–"}</b></div></div>
`,()=>{$("sheet").classList.add("fvsh");{const sp=$("sheetBody").querySelector(".fv-sph");fvFit(sp);requestAnimationFrame(()=>fvFit(sp));setTimeout(()=>fvFit(sp),350);const fb=sp&&sp.querySelector(".fvbar");if(fb&&pb)fb.onclick=e=>{e.stopPropagation();fvCardPop(pb.g,pb.w,fb)}}if($("fsBack"))$("fsBack").onclick=back;const jt=$("sheetBody").querySelector(".fv-jtag");if(jt)jt.onclick=e=>{e.stopPropagation();jpPop(jd.k,{from:jt,at:b.name})}})}
function paintFollow(){if(!fv)return;const d=liveDoc;if(!d){$("fvSub").textContent="Connecting…";return}
  const g=fvGame(d),vs=(g.visits||[]).filter(v=>v.arrivedAt!=null),t=Date.now()+(d.off||0),cr=g.mode==="cruise";   // the host’s game clock
  const who=fvHost(d);$("fvWho").textContent=fvPrev?"Your crawl":who;$("fvWhoS").textContent=fvPrev?"What friends see":"Following";
  if(!d.ended&&!fvPrev&&!$("sheet").open){offerAsk(d);guestTurn(d)}   // anything waiting on you comes up once nothing else is open
  followNote(d,g,t);
  // the same clock as the host’s phone: held at the full length until the first bar (and through a time freeze), then counting down
  // only touch what changed: redrawing these four times a second made the page lay itself out again mid-scroll
  const set=(el,k,v)=>{if(el&&el[k]!==v)el[k]=v};
  const c=fvClockTxt(d,g,t),L=fvLabel(d,g,t);set($("fvClock"),"textContent",!d.ended&&!g.started&&!cr?mmss((g.len||60)*60000):c.clock);set($("fvSub"),"textContent",L.lbl);set($("fvClockW"),"className","clock"+L.cls);
  const tb=$("fvBar");set(tb,"hidden",!!(cr||!g.started||d.ended));set(tb,"className","tbar"+L.cls);{const bi=$("fvBarI"),w=Math.round(L.pct*10)/10+"%";if(bi._w!==w){bi._w=w;bi.style.width=w}}
  fvCard(d,g,t);fvListPaint(d,g,t);
  const stale=!d.ended&&liveTrust(d)&&Date.now()-(d.beat||0)>STALE_MS,   // before the clock’s started too: a phone can die before the first spin   // real time: a host fast-forwarding in test mode isn’t 'gone quiet'
  act=$("fvAct");
  {const al=$("fvAlert"),mine=!fvPrev&&turnMine(d)&&!$("sheet").open,hr=mine?"mine":!fvPrev&&!d.ended?hostReach(d):"ok",h=mine?`<div class="t"><b>It’s your spin</b></div><button class="btn sm" type="button" id="fvSpin">Spin</button>`:hr==="gone"?`<div class="t"><b>${esc(fvHost(d))} isn’t connected</b></div><button class="btn sm" type="button" id="fvTake">Take over</button>`
      :hr==="quiet"?`<div class="t"><b>No signal from ${esc(fvHost(d))}</b><small>Take over in ${quietLeft(d)}s</small></div><button class="btn sm wait" type="button" id="fvTake">Take over</button>`:"";

    if(al._h!==h){const sameKind=al._hr===hr&&h;al._h=h;al._hr=hr;
      if(sameKind){const sm=al.querySelector("small"),t=document.createElement("div");t.innerHTML=h;const ns=t.querySelector("small");if(sm&&ns)sm.textContent=ns.textContent}
      else{al.innerHTML=h;al.hidden=!h;al.classList.toggle("mine",hr==="mine");if($("fvSpin"))$("fvSpin").onclick=()=>{guestSeen=0;guestTurn(liveDoc)};if($("fvTake"))$("fvTake").onclick=()=>hostReach(liveDoc)==="gone"?takeOverSheet():takeTap()}}}
  {const k=[crawlPeople(d).map(([u,m])=>u+(m.n||"")+(m.p||"").length).join(),[...joinHold].join(),pileGhost?1:0,$("fvClock").textContent.length,innerWidth].join("|"),pl=$("fvPile");if(pl._fk!==k){pl._fk=k;fitPile(pl,d)}}   // measuring the row again only when it could have changed
  const want=fvPrev?"prev":d.ended?"end":"none";if(act.dataset.k!==want){act.dataset.k=want;
    act.innerHTML=want==="prev"?`<button class="btn dark" type="button" id="fvBack">Back to your crawl</button>`:want==="end"?`<button class="btn" type="button" id="fvDone">See the crawl</button>`:"";
    if($("fvBack"))$("fvBack").onclick=()=>{closeFollow();go("play")};if($("fvLeave"))$("fvLeave").onclick=()=>{leaveFollow();go("home")};
    if($("fvDone"))$("fvDone").onclick=()=>{const id=S.follow;leaveFollow();const r=H.find(x=>x.liveId===id);if(r){S.lastEnd=r.id;S.endBack="home";save();go("end")}else go("home")}}}
function takeOverSheet(){const who=esc(fvHost(liveDoc)),away=hostReach(liveDoc)==="away";
  sheet(`<h3>Take over the crawl?</h3><p class="note">${away?`${who} is away from the app.`:`${who} isn’t connected.`} You’ll be the host, and the crawl runs from your phone.</p>
    <div class="acts"><button class="btn" type="button" id="toY">Take over</button><button class="btn dark" type="button" id="toN">Cancel</button></div>`,()=>{
    $("toN").onclick=closeSheet;$("toY").onclick=()=>{closeSheet();takeOver()}})}
async function takeOver(){const id=S.follow,B=await cloud();let ok=false;
  // a locked phone gone quiet: the crawl’s rules also want an unanswered "are you there?", so send one and give it a moment
  {const myP=((liveDoc&&liveDoc.members||{})[ME.uid]||{}).ping||0,pend=!!myP&&((liveDoc.pongs||{})[ME.uid]!==myP);
    if(!pend||Date.now()-myP<2600){toast("Taking over…",3000);if(!pend)await pingHost();await new Promise(r=>setTimeout(r,2800))}}
  try{ok=await B.tx(`live/${id}`,d=>{if(!d||d.ended||!["gone","away"].includes(hostReach(d)))return undefined;const m=Object.assign({},d.members||{}),me=m[ME.uid];delete m[ME.uid];let gg={};try{gg=JSON.parse(d.g)}catch(e){}
    m[d.host]={n:d.hostName||"",j:(me&&me.j)||Date.now(),b:0,was:1,p:d.hostPic||""};
    return Object.assign({},d,{host:ME.uid,hostName:crawlName(),beat:Date.now(),prevHost:d.host,members:m})})}catch(e){console.warn(e)}   // (the face follows once it's ours: the take-over itself may only change who has it)
  if(!ok){toast("Someone else got there first",2500);return}track("live_takeover");B.set(`live/${id}`,{hostPic:myPic()||""},true).catch(()=>{})}
function takeSpin(d){let g;try{g=JSON.parse(d.g)}catch(e){return}
  const id=S.follow;closeFollow();S.follow=null;delete g.turn;delete g.turnBy;delete g.gone;delete g.handedOff;g.live=id;
  ["moves","excluded","skipped","areas","visits","trail","photos"].forEach(k=>{if(!Array.isArray(g[k]))g[k]=[]});if(visSeen[id])visMerge(g,visSeen[id]);   // the crawl's copy in the cloud leaves some of these out
  {const o=S.handed&&S.handed[id];if(o){g.photos=(o.photos||[]).slice(-3);g.trail=(o.trail||[]).slice();delete S.handed[id]}
    if(g.id)clipList(g.id).then(L=>{if(L.length&&S.game===g){g.clipN=L.length;save()}}).catch(()=>{})}
  g.id=g.id||("g"+Date.now());g.test=!!S.test;if(S.test)S.ff=d.off||0;
  S.game=g;save();liveLastSig=liveSig(g);startWatch();buzz(30);go("play");toast("You’re the host now",2500);liveSync(true)}
// host hands the spin to a follower
function giveSpinSheet(){const d=liveDoc,ms=Object.entries((d&&d.members)||{}).filter(([u])=>u!==(d&&d.host)&&!memGone(d,u));
  sheet(`<h3>Make someone the host</h3><p class="note">Their phone runs the crawl from here. You keep following.</p><div class="mates">${ms.length?ms.map(([u,m])=>`<button type="button" class="mate" data-gs="${u}"><span class="mav" style="background:${avCol(u)};color:#fff">${esc((m.n||"?")[0])}</span><span class="mn">${esc(crawlWho(liveDoc,u,m.n)||"Friend")}</span><span class="mst">Make host</span></button>`).join(""):`<p class="note">Nobody’s following yet. Invite someone first.</p>`}</div>`,()=>{
    document.querySelectorAll("[data-gs]").forEach(b=>b.onclick=()=>offerSpin(b.dataset.gs))})}
// from the invite sheet: tap a follower’s face, confirm, then the usual offer goes to their phone
function giveOneSheet(u){const m=liveDoc&&liveDoc.members&&liveDoc.members[u];if(!m)return;const nm=esc(crawlWho(liveDoc,u,m.n)||"them");
  sheet(`<h3>Make ${nm} the host?</h3><p class="note">${nm}’s phone runs the crawl from here. You keep following.</p><div class="acts"><button class="btn" type="button" id="goY">Make host</button><button class="btn dark" type="button" id="goN">Cancel</button></div>`,
    ()=>{$("goN").onclick=()=>personSheet(u);$("goY").onclick=()=>offerSpin(u)})}
// the offer: their phone asks them; it’s only handed over once they say yes (30 seconds, or Cancel)
const OFFER_MS=30*60000;let offerT=0;   // only a stale one left behind by a phone that died
/* Guest spins. The crawl stays on the host's phone (clock, tracking, the ending, the crawl card); only the spin moves.
   At each rooftop the host's wheel shows who's on the crawl: tap a face to pass them the next spin, or Shuffle to let it
   land on someone (at random among whoever's spun least, so everyone gets a go before anyone gets two). Their phone gets
   the wheel with the host's rooftops in play; where it lands goes back to the host's phone, which carries on as if it
   had spun it. Not spun within a minute (or "Not now"): the spin's back with the host. */
const TURN_MS=60000;let turnT=0;
const turnAway=g=>!!(g&&g.turn&&ME&&g.turn.u!==ME.uid&&Date.now()-g.turn.at<TURN_MS+5000);
const SHUFI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h4v4M4 20 20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/></svg>';
function turnPeople(d){return crawlPeople(d).filter(([u])=>!joinHold.has(u))}
function paintWho(){const el=$("whoSpin"),g=G();if(!el)return;const d=liveDoc,me=ME&&ME.uid,rdy=el.closest(".ready");
  const L=g&&g.live&&g.started&&d&&!d.ended&&isHost()&&!spinning?turnPeople(d):[];
  if(L.length<2){const was=!el.hidden;el.hidden=true;el.innerHTML="";el._h="";if(rdy)rdy.classList.remove("turnaway");if(was)fitPlay();return}
  el.hidden=false;const t=turnAway(g)?g.turn:null,NM=nameMap(L.map(([u,m])=>[u,m.n]));if(rdy)rdy.classList.toggle("turnaway",!!t);
  let h;if(t){const m=(L.find(([u])=>u===t.u)||[])[1]||{n:t.n};
    h=`<div class="ws-wait">${avHTML(t.u,m)}<b>${esc(NM[t.u]||t.n||"Friend")} is spinning</b><button class="txtbtn amber" type="button" id="wsBack">Take the spin</button></div>`}
  else h=`<div class="ws-lbl">Tap a friend to pass the spin</div><div class="ws-row">${L.map(([u,m])=>`<button type="button" class="ws-p${u===me?" on":""}" data-wsu="${esc(u)}">${avHTML(u,m)}<span>${u===me?"You":esc(NM[u]||"Friend")}</span></button>`).join("")}<button type="button" class="ws-p ws-shuf" id="wsShuf"><span class="pv">${SHUFI}</span><span>Shuffle</span></button></div>`;
  if(el._h===h)return;const fresh=!el._h;el._h=h;el.innerHTML=h;if(fresh)fitPlay();
  if($("wsBack"))$("wsBack").onclick=()=>turnBack();
  el.querySelectorAll("[data-wsu]").forEach(b=>b.onclick=()=>{if(el._busy)return;const u=b.dataset.wsu;if(u===me){buzz(10);return}passTurn(u)});
  if($("wsShuf"))$("wsShuf").onclick=()=>shuffleTurn()}
// Shuffle: the faces light up in turn, slowing, and stop on whoever's spun least (random among ties)
function shuffleTurn(){const g=G(),d=liveDoc,me=ME&&ME.uid,el=$("whoSpin");if(!g||!d||!el||el._busy||spinning)return;
  const L=turnPeople(d).map(([u])=>u),c=g.spunBy||{},lo=Math.min(...L.map(u=>c[u]||0)),pool=L.filter(u=>(c[u]||0)===lo),win=pool[Math.floor(Math.random()*pool.length)];
  const bs=[...el.querySelectorAll("[data-wsu]")],n=bs.length,wi=bs.findIndex(b=>b.dataset.wsu===win);if(!n||wi<0)return;
  const steps=Math.max(2,Math.ceil(10/n))*n+wi;let i=0,wait=55;el._busy=true;el.classList.add("shuffling");
  const tick=()=>{if(!$("whoSpin")||G()!==g){return}bs.forEach(b=>b.classList.remove("on"));const b=bs[i%n];b.classList.add("on");buzz(6);
    if(i>=steps){b.classList.add("won");buzz(25);setTimeout(()=>{el._busy=false;el.classList.remove("shuffling");if(win!==me)passTurn(win);else{el._h="";paintWho()}},650);return}
    i++;wait*=1.11;setTimeout(tick,wait)};tick()}
function passTurn(u){const g=G(),d=liveDoc;if(!g||!d||spinning||g.ended)return;const m=(d.members||{})[u];if(!m)return;
  const a0=atVisit();if(a0&&a0._ans===undefined&&now()-a0.arrivedAt<ASKW()){askDrink(a0,()=>passTurn(u));return}   // same question the wheel asks first
  const P=spinPool().pool;if(!P.length){if(CR(g))noneLeft();else openMove(true);return}
  const NM=nameMap(turnPeople(d).map(([x,mm])=>[x,mm.n]));
  g.turn={u,n:NM[u]||nFirst(m.n)||"Friend",at:Date.now(),pool:P.map(v=>v.id),jp:jpNext(g)?1:0};save();renderPlay();liveSync(true);track("guest_spin_pass");
  clearTimeout(turnT);turnT=setTimeout(()=>turnEnd(g.turn&&g.turn.at,"late"),TURN_MS)}
function turnEnd(at,why){const g=G();clearTimeout(turnT);if(!g||!g.turn||(at&&g.turn.at!==at))return;
  if(why==="late"&&liveDoc){const x=(liveDoc.members||{})[g.turn.u];if(x&&x.gs&&x.gs.at===g.turn.at){turnMerge(g,liveDoc);return}}   // the phone was asleep: their spin's already in
  const n=g.turn.n;delete g.turn;save();if(S.route==="play"&&!spinning)renderPlay();liveSync(true);
  if(why==="late")toast(`${esc(n)} didn’t spin.<br>The spin’s back with you.`,3500);else if(why==="no")toast(`${esc(n)} said not now`,3000);else if(why==="left")toast(`${esc(n)} stopped following.<br>The spin’s back with you.`,3500)}
function turnBack(){const g=G();if(g&&g.turn)turnEnd(g.turn.at,"back")}
// the host's phone: the guest's spin has come in
function turnMerge(g,d){const t=g.turn;if(!t)return;const x=(d.members||{})[t.u];
  if(!x){turnEnd(t.at,"left");return}
  const r=x.gs;if(!r||r.at!==t.at||spinning){if(!r||r.at!==t.at)if(Date.now()-t.at>TURN_MS+30000)turnEnd(t.at,"late");return}   // spun in time counts even if this phone was locked and only hears it now
  if(r.no){turnEnd(t.at,"no");return}
  clearTimeout(turnT);g.turnBy=t.u;delete g.turn;save();
  if(S.route!=="play")go("play");
  setTimeout(()=>{if(G()!==g)return;if(doSpin(true,r.vel,r.id||undefined)===false){delete g.turnBy;save()}},60)}
// the guest's phone: a wheel of the host's rooftops; it lands, the host's phone carries on from there
let guestSeen=0;const guestDone={};
const turnMine=d=>{const t=d&&!d.ended&&fvGame(d).turn;return t&&ME&&t.u===ME.uid&&!guestDone[t.at]&&Date.now()-t.at<TURN_MS+30000?t:null};
function guestTurn(d){const me=ME&&ME.uid,g=fvGame(d),t=g.turn;
  if(guestSeen&&(!t||t.at!==guestSeen)){const open=$("sheet").open&&$("gsReel");if(open&&!guestDone[guestSeen])closeSheet();guestSeen=0}   // taken back or it timed out
  if(!t||!me)return;
  if(t.u!==me){if(fvTurnSeen!==t.at){fvTurnSeen=t.at;toast(`${esc(t.n||"Someone")} is spinning`,2500)}return}
  if(guestSeen===t.at||guestDone[t.at]||Date.now()-t.at>TURN_MS+30000||document.hidden||($("sheet").open&&!$("gsReel")))return;guestSeen=t.at;
  const id=S.follow,host=esc(fvHost(d)),names=(t.pool||[]).map(i=>byId(i)).filter(Boolean),ans=gs=>cloud().then(B=>B.set(`live/${id}`,{members:{[me]:Object.assign({},(liveDoc&&liveDoc.members||{})[me],{gs:Object.assign({at:t.at},gs)})}},true)).catch(e=>console.warn(e));
  if(!names.length)return;buzz([30,60,30]);
  sheet(`<h3>Your spin</h3><p class="note">${host} passed you the spin.</p><div class="demo wsdemo"><div id="wsBox"><div id="gsReel" class="demoreel"></div></div></div>
    <div class="acts"><button class="btn dark" type="button" id="gsNo">Not now</button></div>`,()=>{
    $("sheet")._stay=true;const box=$("wsBox");box.addEventListener("touchstart",e=>e.stopPropagation(),{passive:true});
    const pool=names.length>=6?names:names.concat(names,names).slice(0,Math.max(6,names.length));
    const R_=makeReel($("gsReel"),pool.map(v=>v.name),{hint:true,onRelease:vel=>{if(R_.busy||guestDone[t.at])return false;go_(vel)}});
    $("gsNo").onclick=()=>{guestDone[t.at]=1;ans({no:1});closeSheet()};
    const go_=vel=>{guestDone[t.at]=1;const nb=$("gsNo");if(nb)nb.disabled=true;vel=vel===undefined?-(30+Math.random()*20):vel;
      if(t.jp){ans({vel});closeSheet();toast(`Bonus spin.<br>Watch ${host}’s phone.`,4000);return}
      const pick=names[Math.floor(Math.random()*names.length)];ans({id:pick.id,vel});
      R_.spinTo(pick.name,vel,()=>{buzz(25);setTimeout(()=>{if($("gsReel"))closeSheet()},1400)})}})}
let fvTurnSeen=0;
async function offerSpin(u){const d=liveDoc,g=G(),m=d&&d.members&&d.members[u];if(!g||!m)return;const at=Date.now(),who=esc(crawlWho(d,u,m.n)||"Friend");
  try{const B=await cloud();await B.set(`live/${g.live}`,{offer:{to:u,at}},true)}catch(e){toast("Couldn’t reach them. Check your signal.",3000);return}
  sheet(`<h3>Waiting for ${who}…</h3><p class="note">${who} needs to accept on their phone.</p><div class="offwait"><span class="fv-dots"><i></i><i></i><i></i></span></div>
    <div class="acts"><button class="btn dark" type="button" id="ofX">Cancel</button></div>`,()=>{$("sheet")._stay=true;$("ofX").onclick=closeSheet;$("sheet").addEventListener("close",()=>{if((((liveDoc||{}).members||{})[u]||{}).acc!==at&&isHost())offerEnd(g.live)},{once:true})})}
function offerEnd(id){clearTimeout(offerT);cloud().then(B=>B.set(`live/${id}`,{offer:null},true)).catch(()=>{})}
// the host’s side: their answer comes back through their own entry
function offerWatch(d){const o=d.offer;if(!o||!o.to)return;const m=(d.members||{})[o.to];if(!m)return;
  if(m.acc===o.at){clearTimeout(offerT);if($("ofX"))closeSheet();giveSpinTo(o.to)}
  else if(m.dec===o.at){offerEnd(G()&&G().live);if($("ofX"))closeSheet();toast(`${esc(crawlWho(d,o.to,m.n)||"They")} said not now`,3000)}}
// the follower’s side: a sheet to take it or not
let offerDone=0;
function offerAsk(d){const o=d.offer,me=ME&&ME.uid,up=$("sheet").open&&$("ofY");
  if(up&&(!o||o.to!==me||o.at!==up._at)){offerDone=up._at;closeSheet();return}   // called off
  if(!o||o.to!==me||o.at===offerDone||up||$("sheet").open||document.hidden||Date.now()-o.at>OFFER_MS)return;
  const who=esc(fvHost(d)),ans=k=>{offerDone=o.at;cloud().then(B=>B.set(`live/${S.follow}`,{members:{[me]:{[k]:o.at}}},true)).catch(()=>{offerDone=0})};
  buzz([30,60,30]);sheet(`<h3>Host the crawl?</h3><p class="note">${who} wants you to host. The crawl runs from your phone.</p>
    <div class="acts"><button class="btn" type="button" id="ofY">Host the crawl</button><button class="btn dark" type="button" id="ofN">Not now</button></div>`,()=>{
    $("sheet")._stay=true;$("ofY")._at=o.at;$("ofY").onclick=()=>{ans("acc");closeSheet();toast("Making you the host…",2500)};$("ofN").onclick=()=>{ans("dec");closeSheet()};
    $("sheet").addEventListener("close",()=>{if(offerDone!==o.at&&$("ofY")&&$("ofY")._at===o.at)ans("dec")},{once:true})})}
async function giveSpinTo(u){const d=liveDoc,m=d&&d.members&&d.members[u],g=G();if(!g||!m)return;if(g.turn){delete g.turn;clearTimeout(turnT);save()}await liveSync(true);const B=await cloud();g.gone=1;
  // the whole crawl written in one go (a merge would leave the new host listed as following too)
  try{const ok=await B.tx(`live/${g.live}`,dd=>{if(!dd||dd.host!==ME.uid)return undefined;const members=Object.assign({},dd.members);delete members[u];members[ME.uid]={n:crawlName(),j:g.startedAt||Date.now(),b:0,was:1,p:myPic()};
      const o=Object.assign({},dd,{g:gameForCloud(g),host:u,hostName:m.n||"",hostPic:m.p||"",members,beat:Date.now(),away:0});delete o.offer;return o});
    if(ok){closeSheet();track("live_handover")}else delete g.gone}catch(e){delete g.gone;toast("Couldn’t hand it over. Check your signal.",3000)}}
// the end: the host’s final crawl goes to the doc; followers copy it to their tab from the bar they joined
// called off before the clock started: followers go home, nothing’s saved
async function liveCancel(id){try{const B=await cloud();await B.set(`live/${id}`,{ended:true,cancelled:true,beat:Date.now()},true)}catch(e){console.warn(e)}}
async function liveEnded(rec){if(!rec.live||!CLP){liveDetach();return}rec.liveId=rec.live;delete rec.live;
  try{const B=await cloud();const cur=await B.get(`live/${rec.liveId}`).catch(()=>null);
    if(cur&&ME&&cur.host!==ME.uid){lostCrawl(rec,cur);return}const j=JSON.stringify(Object.assign(JSON.parse(recForCloud(rec)),{trail:[],startPos:null}));await B.set(`live/${rec.liveId}`,{ended:true,rec:j,beat:Date.now(),g:gameForCloud(Object.assign({},rec,{ended:true}))},true);saveH();
    matesFrom(liveDoc)}catch(e){console.warn("live end",e)}
  liveDetach()}
// after the crawl: the host’s name and bar of the day reach everyone who followed (only the host sets them)
async function liveMeta(r){if(!r||!r.liveId||r.followed||!cloudOn())return;
  try{await metaPut(r,{title:r.title||"",bod:r.barOfDay||"",bodDone:!!r.bodDone})}catch(e){console.warn("live meta",e)}}
async function metaPut(r,patch){const B=await cloud();if(!r.ownMeta)return B.set(`live/${r.liveId}`,patch,true);const me=ME&&ME.uid;
  return B.tx(`live/${r.liveId}`,d=>{if(!d||!me||!(d.members||{})[me])return undefined;const m=Object.assign({},d.members);m[me]=Object.assign({},m[me],{meta:Object.assign({},m[me].meta||{},patch)});return Object.assign({},d,{members:m})})}
// The host’s crawl photo reaches followers too, the same way: sent whenever it changes (up to a day after the crawl),
// shrunk to keep the crawl’s record small.
const picSent={};
function picSmall(src){return new Promise(res=>{if(!src||src.length<300000)return res(src||"");const img=new Image();img.onload=()=>{const s=Math.min(1,800/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.68))};img.onerror=()=>res("");img.src=src})}
function livePicCheck(){if(!cloudOn())return;H.slice(0,6).forEach(r=>{if(!r.liveId||r.followed||now()-(r.endedAt||0)>864e5)return;
  const k=r.photo?r.photo.length+":"+r.photo.slice(-40):"";if(picSent[r.id]===undefined){picSent[r.id]=r.picSent||"";}if(picSent[r.id]===k)return;picSent[r.id]=k;
  picSmall(r.photo).then(pic=>metaPut(r,{pic})).then(()=>{r.picSent=k;writeH(hTest?TKEY:HKEY,H)}).catch(e=>{picSent[r.id]=undefined;console.warn("live pic",e)})})}
// followers pick those up when the app opens or comes back, for crawls from the last week
let metaAt=0;
const picKey=p=>p?p.length+":"+p.slice(-40):"";
function hostPicPut(r,pic){const mine=(r.photos||[]).filter(p=>picKey(p)!==r.hpk),was=r.hpk&&picKey(r.photo)===r.hpk;
  if(pic){r.photo=pic;r.photos=[pic].concat(mine.filter(p=>p!==pic));r.hpk=picKey(pic)}
  else{r.photos=mine;if(was||!r.photo)delete r.photo;delete r.hpk}}
// After the crawl ends the host usually names it and picks bar of the day: keep listening for 30 minutes so both land
// on the follower’s recap as they’re set, then fall back to the occasional check below.
function metaApply(r,d){let ch=false;d=metaOf(d);
  if(d.title!==undefined&&(d.title||"")!==(r.title||"")){if(d.title)r.title=d.title;else delete r.title;ch=true}
  if(d.bod!==undefined){const hv=d.bod&&r.visits.find(v=>v.id===d.bod&&v.arrivedAt!=null),b=hv?d.bod:"";if(hv&&hv.counted!==true){hv.counted=true;ch=true}
    if(b!==(r.barOfDay||"")){if(b)r.barOfDay=b;else delete r.barOfDay;ch=true}}
  if((d.bod||d.bodDone)&&r.bodWait){r.bodWait=false;ch=true}
  if(d.pic!==undefined&&!r.ownMeta&&picKey(d.pic)!==(r.hpk||"")){hostPicPut(r,d.pic);ch=true}
  return ch}
let metaUnsub=null;
async function metaWatch(id){try{if(metaUnsub)metaUnsub();const B=await cloud();const un=B.watch(`live/${id}`,d=>{if(!d)return;const r=H.find(x=>x.liveId===id&&x.followed);if(r&&metaApply(r,d)){saveH();if(S.route==="end"||S.route==="hist")render()}});
  metaUnsub=un;const until=Date.now()+30*60000;
    // a fallback while the host’s choosing: a plain read every 20 seconds, in case the live listener dropped (phone locked, signal)
    const pl=setInterval(async()=>{if(Date.now()>until||document.hidden)return;const r=H.find(x=>x.liveId===id&&x.followed);if(!r||r.barOfDay&&r.title){clearInterval(pl);return}
      const d=await B.get(`live/${id}`).catch(()=>null);if(d&&metaApply(r,d)){saveH();if(S.route==="end"||S.route==="hist")render()}},20000);
    setTimeout(()=>{clearInterval(pl);if(metaUnsub===un){un();metaUnsub=null}const r=H.find(x=>x.liveId===id&&x.followed);if(r&&r.bodWait){r.bodWait=false;saveH();if(S.route==="end")render()}},30*60000)}catch(e){console.warn("meta watch",e)}}
async function followMetaPull(){if(!cloudOn()||Date.now()-metaAt<60000)return;
  const L=H.filter(r=>r.followed&&r.liveId&&now()-(r.endedAt||0)<7*864e5);if(!L.length)return;metaAt=Date.now();
  let ch=false;try{const B=await cloud();for(const r of L){const d=await B.get(`live/${r.liveId}`).catch(()=>null);
    if(r.bodWait&&now()-(r.endedAt||0)>36e5){r.bodWait=false;ch=true}   // nobody picked within the hour: stop saying they're picking
    if(!d)continue;
    if(ME&&ownerOf(d)===ME.uid&&d.host!==ME.uid){ownCrawl(r,d);ch=true;continue}
    if(metaApply(r,d))ch=true}}catch(e){console.warn("meta pull",e)}
  if(ch){saveH();if(S.route==="end"||S.route==="hist")render()}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(H.some(r=>r.followed&&r.bodWait))metaAt=0;followMetaPull()}});
setTimeout(()=>{try{followMetaPull()}catch(e){}},2500);   // opening the app fresh (it was fully closed) checks too
// A host's phone with no signal keeps logging rooftops the others never hear about. If someone takes the crawl over
// meanwhile, they carry on from an older copy. When the first phone's back it sends what's missing (in its own entry),
// and whoever's hosting folds those rooftops in, in the order they happened.
function visMerge(g,o){if(!g||!o)return 0;const V=(g.visits||[]).slice(),by=new Map(V.map(v=>[v.id,v])),jv=g.jp&&V[g.jp.leg];let n=0,ch=0;
  (o.v||[]).forEach(v=>{if(!v||v.arrivedAt==null)return;const h=by.get(v.id);
    if(!h){const x=Object.assign({},v);delete x._flew;V.push(x);by.set(v.id,x);n++}
    else{if(h.arrivedAt==null||h.arrivedAt>v.arrivedAt){h.arrivedAt=v.arrivedAt;ch=1}}});
  if(!n&&!ch)return 0;V.sort((a,b)=>(a.arrivedAt==null?Infinity:a.arrivedAt)-(b.arrivedAt==null?Infinity:b.arrivedAt));
  V.forEach((v,i)=>{const nx=V[i+1];if(nx&&nx.arrivedAt!=null&&!v.leftAt){v.leftAt=nx.arrivedAt;if(v.counted==null)v.counted=v.leftAt-v.arrivedAt>=DWELL_MIN*60000}});
  g.visits=V;if(jv)g.jp.leg=V.indexOf(jv);else if(g.jp&&g.jp.leg!=null)g.jp.leg+=n;
  const W=g.wlog||[],has=new Set(W.map(x=>x&&x.id));const add=(o.w||[]).filter(x=>x&&x.id&&!has.has(x.id));if(add.length)g.wlog=add.concat(W);
  if(V[0]&&V[0].arrivedAt&&g.startedAt>V[0].arrivedAt)g.startedAt=Math.min(o.s||V[0].arrivedAt,V[0].arrivedAt);
  return n||ch}
const visOf=g=>({v:(g.visits||[]).filter(v=>v&&v.arrivedAt!=null),w:(g.wlog||[]).filter(x=>x&&typeof x==="object"&&x.id),s:g.startedAt||0});
function visSend(id,g,d){const me=ME&&ME.uid,o=visOf(g),has=new Set((fvGame(d).visits||[]).map(v=>v.id));if(!me||!o.v.some(v=>!has.has(v.id)))return;
  cloud().then(B=>B.set(`live/${id}`,{members:{[me]:{hv:JSON.stringify(o)}}},true)).catch(e=>console.warn("send rooftops",e))}
// Every phone on the crawl remembers the rooftops it has seen. If an update arrives without one of them, whatever the
// reason, it sends them back to whoever's hosting, and logs what happened so the cause can be found.
const visSeen={};let visSentAt=0,visSentK="",visT=0;
function visGuard(id,d){const cur=visOf(fvGame(d)),st=S.handed&&S.handed[id]&&S.handed[id].vis,k=visSeen[id]||(visSeen[id]={v:[],w:[],s:0});
  [st,cur].forEach(o=>{if(!o)return;const at=new Map(k.v.map((v,i)=>[v.id,i]));o.v.forEach(v=>{const c=JSON.parse(JSON.stringify(v));if(at.has(v.id))k.v[at.get(v.id)]=o===cur?c:k.v[at.get(v.id)];else k.v.push(c)});
    const hw=new Set(k.w.map(x=>x.id));o.w.forEach(x=>{if(!hw.has(x.id))k.w.push(JSON.parse(JSON.stringify(x)))});if(o.s&&(!k.s||o.s<k.s))k.s=o.s});
  const has=new Set(cur.v.map(v=>v.id)),miss=k.v.filter(v=>!has.has(v.id));if(!miss.length)return;
  clearTimeout(visT);visT=setTimeout(()=>{if(S.follow===id&&liveDoc&&liveDoc._id===id&&!liveDoc.ended)visGuard(id,liveDoc)},3500);   // and again until they're back
  const key=id+miss.map(v=>v.id).join();if(key===visSentK&&Date.now()-visSentAt<3000)return;if(key!==visSentK)track("live_rooftops_missing",{missing:miss.length,had:k.v.length,left:cur.v.length,was_host:!!st,clock_moved_s:k.s?Math.round((cur.s-k.s)/1000):0});
  visSentK=key;visSentAt=Date.now();cloud().then(B=>B.set(`live/${id}`,{members:{[ME.uid]:{hv:JSON.stringify(k),hvAt:Date.now()}}},true)).catch(()=>{visSentK=""})}
const hvSeen={};
function visTake(g,d){let ch=0;Object.entries(d.members||{}).forEach(([u,m])=>{if(!m||!m.hv||hvSeen[u]===m.hv+m.hvAt)return;hvSeen[u]=m.hv+m.hvAt;try{ch+=visMerge(g,JSON.parse(m.hv))?1:0}catch(e){}});
  if(!ch)return;save();if(S.route==="play"&&!spinning)renderPlay();liveSync(true)}

// This phone ended a crawl someone else had taken over: its own copy only goes up to when it lost the crawl, so it's
// dropped and the real one (from whoever has it now) lands instead, with this phone's photos and clips
function lostCrawl(rec,d){const id=rec.liveId,i=H.findIndex(r=>r.id===rec.id);if(i>=0){H.splice(i,1);saveH()}
  handStash(Object.assign({},rec,{live:id}));if(S.lastEnd===rec.id){delete S.lastEnd;delete S.rackEnd;delete S.bodDue}
  S.follow=id;save();liveDetach();if(!d.ended)visSend(id,rec,d);
  if(d.ended){go("home");liveAttach();return}   // its watch brings followEnded straight in
  go("home");liveAttach().then(()=>openFollow()).catch(()=>{});toast(`${esc(crawlWho(d,d.host,d.hostName)||"Someone else")} is the host now`,3500)}
// Photos taken and clips filmed on this phone while it had the crawl stay with it: kept aside when the crawl moves to
// another phone, and put back on this phone's copy when it ends
function handStash(g){if(!g||!g.live)return;S.handed=S.handed||{};const o=S.handed[g.live]||{gids:[],photos:[]};if(!o.gids.includes(g.id))o.gids.push(g.id);
  o.photos=(o.photos||[]).concat((g.photos||[]).filter(p=>!(o.photos||[]).includes(p))).slice(-3);if((g.trail||[]).length)o.trail=g.trail;o.vis=visOf(g);o.at=Date.now();S.handed[g.live]=o;Object.keys(S.handed).forEach(k=>{if(Date.now()-(S.handed[k].at||0)>7*864e5)delete S.handed[k]})}
function clipMove(from,to){return clipList(from).then(L=>Promise.all(L.map(c=>clipPut(Object.assign({},c,{game:to},clipNat()?{blob:undefined}:{})))).then(()=>L.length)).catch(()=>0)}
function handBack(r,id){const o=S.handed&&S.handed[id];if(!o)return;
  if(o.photos&&o.photos.length){const hp=(r.photos||[])[0];r.photos=(hp&&!o.photos.includes(hp)?[hp]:[]).concat(o.photos.slice(-3));if(r.ownMeta&&!r.photo)r.photo=o.photos[o.photos.length-1]}   // the starter's crawl card gets their photo; anyone else's photos stay with their copy
  Promise.all(o.gids.map(gid=>clipMove(gid,r.id))).then(()=>{if(S.route==="end")render()});delete S.handed[id];save()}
// a crawl you started that ended on someone else's phone: it's yours, not one you followed
function ownCrawl(r,d){delete r.followed;r.ownMeta=true;r.bodWait=false;if(!r.barOfDay)r.bodDone=false;
  // clips filmed before it moved phones (from before this was kept track of): any left without a crawl from that time
  clipAll().then(L=>{const ids=new Set(H.map(x=>x.id).concat(S.game?[S.game.id]:[])),lo=(r.startedAt||0)-6e5,hi=(r.endedAt||Date.now())+6e5,gids=[...new Set(L.filter(c=>!ids.has(c.game)&&c.at>=lo&&c.at<=hi).map(c=>c.game))];
    return Promise.all(gids.map(gid=>clipMove(gid,r.id)))}).catch(()=>{});
  const cw={};Object.entries(r.crew||{}).forEach(([u,m])=>{if(u!==ME.uid)cw[u]=Object.assign({},m,{host:0})});r.crew=cw}
// the one who ended a crawl someone else started: the starter names it and picks bar of the day
function liveStandIn(rec){const d=liveDoc;if(!d||!ME||!rec.live)return;const o=ownerInfo(d);if(!o.u||o.u===ME.uid)return;
  rec.followed=ownerName(d);rec.bodDone=true;
  rec.visits.forEach(v=>{if(v.counted==null&&v.arrivedAt!=null)v.counted=!!v.leftAt&&v.leftAt-v.arrivedAt>=DWELL_MIN*60000||!v.leftAt});
  if(rec.visits.filter(v=>v.counted!==false).length>=2)rec.bodWait=true;
  const cw={};Object.entries(rec.crew||{}).forEach(([u,m])=>{if(u!==ME.uid)cw[u]=Object.assign({},m,{host:u===o.u?1:0})});if(!cw[o.u])cw[o.u]={n:o.n,p:o.p,host:1};rec.crew=cw;
  setTimeout(()=>metaWatch(rec.live||rec.liveId),3000)}
// Crawls you started and stopped following: watched whenever the app's open, and put on your tab when they end
const mineUn={};
async function mineWatch(){const M=S.mine||{};Object.keys(M).forEach(id=>{if(Date.now()-M[id]>3*864e5||S.follow===id||(S.game&&S.game.live===id)||H.some(r=>r.liveId===id))delete M[id]});
  Object.keys(mineUn).forEach(id=>{if(!M[id]){mineUn[id]();delete mineUn[id]}});if(!Object.keys(M).length||!ME)return;const B=await cloud();
  Object.keys(M).forEach(id=>{if(mineUn[id])return;mineUn[id]=B.watch(`live/${id}`,d=>{if(!d||(!d.ended&&!d.cancelled)||!(S.mine||{})[id])return;if(!d.cancelled&&!d.rec)return;
    delete S.mine[id];save();if(!d.cancelled)followEnded(d,id);setTimeout(mineWatch,0)})})}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&S.mine)mineWatch()});
function followEnded(d,mine){if(!d.rec)return;const id=mine||S.follow;if(S.gone&&S.gone["f"+id]){if(!mine)S.follow=null;save();return}if(H.some(r=>r.liveId===id))return;
  let r;try{r=JSON.parse(d.rec)}catch(e){return}
  delete r.followed;delete r.ownMeta;delete r.bodWait;delete r.picSent;delete r.np;delete r.pi;delete r.hpk;r.photos=[];delete r.photo;   // the phone that ended it may have been standing in for the starter
  // fill in anything an older host version left out, so the crawl card and tab can always draw it
  r.visits=r.visits||[];r.moves=r.moves||[];r.excluded=r.excluded||[];if(!(r.areas&&r.areas.length))r.areas=[r.center?nearestSuburb(r.center):""];
  const m=(d.members||{})[ME.uid],b=m?m.b||0:0;
  r.id="f"+id;r.liveId=id;if(b>0){r.visits=r.visits.slice(b);if(r.visits[0])r.startedAt=Math.max(r.startedAt,Math.min(m.j||r.startedAt,r.visits[0].arrivedAt||Infinity))}   // from the rooftop everyone was at when they joined
  const own=ownerOf(d)===ME.uid,mt=metaOf(d);if(!own)r.followed=ownerName(d);if(mt.title)r.title=mt.title;
  delete r.newIds;r.bodDone=!own;r.test=!!S.test;if(mt.pic){if(own){r.photo=mt.pic;r.photos=[mt.pic]}else hostPicPut(r,mt.pic)}if(!own&&!mt.bod&&r.visits.filter(v=>v.counted!==false).length>=2)r.bodWait=true;if(own){r.ownMeta=true;S.bodDue=r.id}
  // the host’s "did you have a drink?" calls aren’t the follower’s to make: anything still open counts by the 3-minute rule
  r.visits.forEach(v=>{if(v.counted==null&&v.arrivedAt!=null)v.counted=!!v.leftAt&&v.leftAt-v.arrivedAt>=DWELL_MIN*60000||!v.leftAt});
  let gT={};try{gT=JSON.parse(d.g)}catch(e){}if(gT.test&&!S.test){if(mine)return;leaveFollow();closeSheet();toast("That was a test crawl, so it’s not on your tab",3500);go("home");return}   // a test crawl stays out of a real tab
  {const cw={},o=ownerInfo(d);if(o.u&&o.u!==ME.uid)cw[o.u]={n:o.n,p:o.p,host:1};if(d.host&&d.host!==ME.uid&&!cw[d.host])cw[d.host]={n:d.hostName||"",p:d.hostPic||""};
    Object.entries(r.crew||Object.fromEntries(Object.entries(d.members||{}).map(([u,m])=>[u,{n:m.n||"",p:m.p||""}]))).forEach(([u,m])=>{if(u!==ME.uid&&!cw[u])cw[u]=Object.assign({},m,{host:0})});r.crew=cw}
  if(S.handed&&S.handed[id]&&S.handed[id].vis)visMerge(r,S.handed[id].vis);   // the crawl ended before this phone could send its rooftops: at least its own copy has them
  handBack(r,id);pushH(r);syncH();matesFrom(d);track("live_landed",{bars:r.visits.length});afterNote(r);metaWatch(id);
  // followers get the same ending as the host: straight onto the summary, with the stats racking up. No sign-in ask here
  // (they’re out, a few drinks in); the day-after card and My Tab ask instead.
  if(mine){save();toast(`<span>Your crawl’s finished</span><button type="button" class="tundo">View</button>`,6000,t=>{t.querySelector(".tundo").onclick=()=>{hideToast();S.lastEnd=r.id;S.endBack="home";save();go("end")}});return}   // you'd left: it lands quietly
  if(fvPrev)return;leaveFollow();closeSheet();S.lastEnd=r.id;S.rackEnd=r.id;SHARED=null;
  if(!["home","bars","hist"].includes(S.route))go("home");S.route="play";go("end");   // as if from the crawl screen, so "Play again" shows like it does for the host
  ding();buzz([100,60,100,60,200]);confetti()}
async function matesFrom(d){if(!d||!signedIn())return;const B=await cloud(),me=ME.uid,add={};
  const all=Object.assign({},d.members||{});if(d.host)all[d.host]={n:d.hostName};Object.entries(all).forEach(([u,m])=>{if(u!==me){const p=String(m.n||"").trim().split(/\s+/);add[u]={n:p[0]?p[0]+(p.length>1?" "+p[p.length-1][0].toUpperCase():""):"",t:Date.now()}}});
  if(Object.keys(add).length)try{const cur=(await B.get(`users/${me}`))||{};await B.set(`users/${me}`,{mates:Object.assign({},cur.mates||{},add)},true)}catch(e){console.warn(e)}}
async function matesList(all){try{const B=await cloud(),u=await B.get(`users/${ME.uid}`);const since=Date.now()-120*864e5;const hide=(u&&u.mateHide)||{};return Object.entries((u&&u.mates)||{}).map(([uid,m])=>({uid,n:m.n,t:m.t})).filter(m=>(m.t||0)>since&&!(hide[m.uid]&&hide[m.uid]>=(m.t||0))).sort((a,b)=>b.t-a.t).slice(0,12)}catch(e){return []}}
// Invites. Each one stays on the account until it's answered (Join or Not now) or that crawl's over, so it works for as
// long as the inviter's crawl is on: closing the card by accident, another pop-up, or reopening the app doesn't lose it.
const INV_MS=6*3600000,invKey=x=>(x._id||x.id)+"@"+(x.at||0);
const invDone=new Set((()=>{try{return JSON.parse(localStorage.getItem("rr-inv-seen")||"[]")}catch(e){return []}})());
function invMark(v){invDone.add(invKey(v));try{localStorage.setItem("rr-inv-seen",JSON.stringify([...invDone].slice(-50)))}catch(e){}
  if(ME)cloud().then(B=>B.del(`users/${ME.uid}/invites/${v._id||v.id}`)).catch(()=>{})}
let invFor="",invLive=null,invLiveId="";
async function watchInvites(){if(!ME||(ME.anon&&!S.guestFol)){if(inviteUnsub){inviteUnsub();inviteUnsub=null}invFor="";return}
  if(inviteUnsub&&invFor===ME.uid)return;if(inviteUnsub)inviteUnsub();const me=invFor=ME.uid;inviteUnsub=null;const B=await cloud();if(invFor!==me||inviteUnsub)return;
  inviteUnsub=B.watchList(`users/${me}/invites`,(L,fc)=>{if(invFor!==me)return;
    L.filter(x=>Date.now()-x.at>=INV_MS||x._id===S.follow||(S.game&&S.game.live===x._id)).forEach(invMark);
    const x=L.filter(x=>!invDone.has(invKey(x))).sort((a,b)=>b.at-a.at)[0],v=S.liveInv;
    if(!x){if(v&&!fc)invDrop();return}   // answered on another phone (the server says so, not the copy saved on this one)
    if(v&&v.id===x._id&&v.at===x.at){invCheck();return}
    S.liveInv={id:x._id,from:x.from||"",at:x.at};save();homeLive();invCheck();inviteCard()})}
// keep an eye on the crawl it's for: once that's over, the invite goes too
function invCheck(){const v=S.liveInv;if(!v){if(invLive)invLive();invLive=null;invLiveId="";return}if(invLiveId===v.id)return;if(invLive)invLive();invLive=null;const id=invLiveId=v.id;
  cloud().then(B=>{if(invLiveId!==id)return;invLive=B.watch(`live/${id}`,(d,fc)=>{if(fc||invLiveId!==id)return;if(!d||d.ended||(d.kicked&&ME&&d.kicked[ME.uid])){const up=$("sheet").open&&$("icJoin");if(S.liveInv&&S.liveInv.id===id)invMark(S.liveInv);invDrop();if(up)toast("That crawl’s finished",2500)}})}).catch(()=>{invLiveId=""})}
function invDrop(){S.liveInv=null;save();invCheck();if($("sheet").open&&$("icJoin"))closeSheet();homeLive()}
function invAnswered(){const v=S.liveInv;if(v)invMark(v);S.liveInv=null;invCheck()}
const invFree=()=>!(S.game&&S.game.started&&!S.game.ended)&&!S.follow;
// The card waits its turn behind anything else that's open, then comes up by itself. Swiped away, it stays as the banner
// on home and comes up again next time the app's opened.
function inviteCard(){const v=S.liveInv;if(!v||v.put||Date.now()-v.at>=INV_MS||$("sheet").open||document.hidden||!S.onboarded||!invFree())return;
  const nm=String(v.from||"").trim(),first=nm.split(" ")[0];track("invite_card");
  sheet(`<div class="invcard"><span class="mav">${esc((first||"?")[0].toUpperCase())}</span>
    <h3>${first?esc(first):"A friend"} invited you to a live crawl</h3><p class="note">Follow every spin and the timer from your phone.</p></div>
    <div class="acts"><button class="btn" type="button" id="icJoin">Join</button><button class="btn dark" type="button" id="icNo">Not now</button></div>`,()=>{$("sheet")._stay=true;
    $("icJoin").onclick=()=>{const id=v.id;v.put=1;closeSheet();followLive(id)};
    $("icNo").onclick=()=>{invAnswered();save();closeSheet();homeLive()}})}
$("sheet").addEventListener("close",()=>{const v=S.liveInv;if(!v)return;if($("icJoin")){v.put=1;save();homeLive();$("sheetBody").innerHTML="";return}setTimeout(inviteCard,350)});
document.addEventListener("visibilitychange",()=>{if(document.hidden||!S.liveInv)return;delete S.liveInv.put;setTimeout(inviteCard,600)});
// home: a friend’s crawl you’ve been invited to, while it’s live
function homeLive(){const b=$("homeLive");if(!b)return;const v=S.liveInv,ok=v&&Date.now()-v.at<INV_MS&&invFree()&&cloudOn();
  if(!ok){b.hidden=true;return}
  const first=String(v.from||"").trim().split(" ")[0];
  b.innerHTML=`${PEOPLEI_()}<span><b>${first?esc(first):"A friend"}</b> invited you</span><span class="hjoin">Join</span><button class="x" type="button" aria-label="Not now">×</button>`;b.hidden=false;
  b.onclick=e=>{if(e.target.closest(".x")){e.stopPropagation();invAnswered();save();b.hidden=true;if(typeof fitHome==="function")requestAnimationFrame(fitHome);return}
    track("home_live_join");followLive(v.id)};
  if(typeof fitHome==="function")requestAnimationFrame(fitHome)}
// setup: join a friend’s crawl by scanning their QR code in the app (like unlocking a scooter)
let scanSt=null,jqP=null;
const jsqrLib=()=>jqP||(jqP=new Promise((res,rej)=>{if(window.jsQR)return res(window.jsQR);const sc=document.createElement("script");sc.src=(window.RR_ROOT||"")+"vendor/qr/jsQR.js";sc.onload=()=>res(window.jsQR);sc.onerror=()=>{jqP=null;rej(new Error("jsqr didn’t load"))};document.head.appendChild(sc)}));
async function joinScan(){track("join_scan_open");cloud().catch(()=>{});
  const ov=document.createElement("div");ov.className="scanv";
  ov.innerHTML=`<video playsinline muted autoplay poster="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></video><div class="scan-frame" aria-hidden="true"></div>
    <div class="scan-top"><b>Scan a friend’s QR code<small>Tap to focus</small></b><button type="button" class="shv-x" id="scX" aria-label="Close">${I.x}</button></div>`;
  document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add("on"));
  const msg=t=>{toast(esc(t),2500);const tt=$("toast");if(tt){tt.style.zIndex="2001";if(tt.parentNode!==document.body)document.body.appendChild(tt)}};
  const close=()=>{if(scanSt){scanSt.getTracks().forEach(t=>t.stop());scanSt=null}ov.remove()};
  ov.querySelector("#scX").onclick=close;
  try{scanSt=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false})}catch(e){msg("Allow camera access to scan");return}
  if(!ov.isConnected){close();return}
  const v=ov.querySelector("video");v.srcObject=scanSt;v.play().catch(()=>{});
  // Phones can't focus up close, so people hold them right against the code and it blurs. A little zoom fills the frame
  // from arm's length, where the camera focuses; tapping the picture focuses on that spot (where the phone allows it).
  {const tr=scanSt.getVideoTracks()[0],cap=tr&&tr.getCapabilities?tr.getCapabilities():{},adv=[];
    if(cap.focusMode&&cap.focusMode.includes("continuous"))adv.push({focusMode:"continuous"});
    if(cap.zoom&&cap.zoom.max>1)adv.push({zoom:Math.min(cap.zoom.max,Math.max(cap.zoom.min||1,2))});
    if(adv.length)tr.applyConstraints({advanced:adv}).catch(()=>{});
    ov.addEventListener("click",e=>{if(e.target.closest("button"))return;const r=v.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      const ring=document.createElement("i");ring.className="scan-focus";ring.style.left=e.clientX+"px";ring.style.top=e.clientY+"px";ov.appendChild(ring);setTimeout(()=>ring.remove(),900);
      if(!tr||!cap.focusMode)return;const one=cap.focusMode.includes("single-shot")?"single-shot":cap.focusMode.includes("manual")?"manual":null;
      const pt=cap.pointsOfInterest!==undefined||"pointsOfInterest" in (tr.getSettings?tr.getSettings():{})?{pointsOfInterest:[{x,y}]}:{};
      tr.applyConstraints({advanced:[Object.assign(one?{focusMode:one}:{},pt)]}).catch(()=>{}).then(()=>setTimeout(()=>{if(cap.focusMode.includes("continuous"))tr.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{})},2500))})}
  let det=null;try{if("BarcodeDetector" in window&&(await BarcodeDetector.getSupportedFormats()).includes("qr_code"))det=new BarcodeDetector({formats:["qr_code"]})}catch(e){}
  let J=null;if(!det){try{J=await jsqrLib()}catch(e){msg("Couldn’t start the scanner. Check your signal.");return}}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
  let bad="";const found=t=>{const c=liveCode(t);if(!c){if(t!==bad){bad=t;msg("That’s not a Rooftop Roulette code")}return false}
    close();buzz(25);track("join_scanned");S.wiz=null;save();cloud().then(()=>followLive(c)).catch(()=>toast("No connection. Check your signal.",3000));return true};
  const tick=async()=>{if(!scanSt||!ov.isConnected)return;
    try{if(v.readyState>=2&&v.videoWidth){if(det){const r=await det.detect(v);if(r&&r[0]&&found(r[0].rawValue))return}
      else{const w=Math.min(640,v.videoWidth),h=Math.round(v.videoHeight*w/v.videoWidth);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);const r=J(cx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:"dontInvert"});if(r&&found(r.data))return}}}catch(e){}
    setTimeout(tick,200)};
  tick()}

// low battery: offer to hand the spin over before the phone dies
let batAsked=false;
function batteryWatch(){if(!navigator.getBattery)return;navigator.getBattery().then(b=>{const chk=()=>{const g=G();
  // one follower: name them and hand straight over; more than one: pick who
  const ms=Object.entries((liveDoc&&liveDoc.members)||{}).filter(([u])=>!memGone(liveDoc,u));
  // 12%: clear of the phone’s own low-battery warnings (Android 15%, iPhone 20% and 10%), so ours never lands on top of them,
  // and only while the app’s on screen (if it isn’t, it waits till you come back)
  if(!batAsked&&g&&g.live&&!g.ended&&isHost()&&!b.charging&&b.level<=0.12&&ms.length&&document.visibilityState==="visible"){batAsked=true;track("battery_handoff_ask",{n:ms.length});
    const one=ms.length===1?ms[0]:null,nm=one?esc(crawlWho(liveDoc,one[0],one[1].n)||"your friend"):"";
    sheet(`<h3>Battery’s low</h3><p class="note">${one?`Make ${nm} the host before your phone dies?`:"Make someone else the host before your phone dies?"}</p><div class="acts"><button class="btn" type="button" id="bGive">${one?`Make ${nm} host`:"Choose a host"}</button><button class="btn dark" type="button" id="bNo">Not now</button></div>`,
      ()=>{$("bGive").onclick=()=>{if(one)giveSpinTo(one[0]);else giveSpinSheet()};$("bNo").onclick=closeSheet})}};
  b.addEventListener("levelchange",chk);document.addEventListener("visibilitychange",()=>setTimeout(chk,1500));chk()}).catch(()=>{})}

// menu rows during a crawl
// Pass the spin: in the menu whenever friends are following (greyed while you're on the way somewhere)
const passOn=g=>!!(g&&g.live&&g.started&&!g.ended&&isHost()&&memN(liveDoc)>0),passNow=g=>passOn(g)&&!g.target&&!spinning&&!turnAway(g)&&!CAM.once;
function liveMenuRows(g,r){if(!passOn(g))return "";const ok=passNow(g);
  return r("mPass",I.reel,"Pass the spin",ok?"Let a friend spin the next one":turnAway(g)?`${esc(g.turn.n)} is spinning`:"Ready at the next rooftop",ok?"":"disabled style='opacity:.4'")}
function passSheet(){const g=G();if(!passNow(g))return;const me=ME.uid,L=turnPeople(liveDoc),NM=nameMap(L.map(([u,m])=>[u,m.n]));
  const open_=then=>{closeSheet();if(G()!==g||!passNow(g))return;g.reelOpen=true;save();renderPlay();setTimeout(then,60)};
  sheet(`<h3>Pass the spin</h3><p class="note">They spin the next rooftop. You keep the crawl.</p><div class="plist">${L.filter(([u])=>u!==me).map(([u,m])=>`<button type="button" class="prow ptap" data-ps="${esc(u)}">${avHTML(u,m)}<span class="pn">${esc(NM[u]||"Friend")}</span></button>`).join("")}<button type="button" class="prow ptap" id="psShuf"><span class="pv ws-sh">${SHUFI}</span><span class="pn">Shuffle</span></button></div>`,()=>{
    document.querySelectorAll("#sheetBody [data-ps]").forEach(b=>b.onclick=()=>open_(()=>passTurn(b.dataset.ps)));$("psShuf").onclick=()=>open_(shuffleTurn)})}
function liveMenuBind(){if($("mInvite"))$("mInvite").onclick=()=>liveInvite();if($("mPass"))$("mPass").onclick=passSheet}

// Settings: your account sits at the top, like the phone’s own settings. Signed out, it’s the way in.
// Top of the page your picture opens: signed in, it's you (picture, name, email) with your account a tap away;
// signed out, the "Settings" title with the Sign in card under it.
function accountCard(){if(!(FB_CFG||FAKE_CLOUD))return "";
  if(signedIn())return `<button class="mehero" type="button" id="stAcct">${avatarHTML("xl")}<h1 class="sptitle">${esc(ME.name||myName()||"Your account")}</h1>${ME.email?`<p>${esc(ME.email)}</p>`:""}<span class="mepill">Manage account</span></button>`;
  return `<h1 class="sptitle">Settings</h1><div class="sgrp acard"><button class="strow stacct" type="button" id="stIn"><span class="aic">${PERSONI}</span><span class="t"><b>Sign in</b><small>Save your tab and share crawls live</small></span><i class="chev">›</i></button></div>`}
// the small bar at the top once you scroll: your name when signed in, otherwise Settings
function meHeadTitle(){return (FB_CFG||FAKE_CLOUD)&&signedIn()?esc(ME.name||myName()||"Settings"):"Settings"}
function accountBind(){if($("stIn"))$("stIn").onclick=()=>signInSheet(null,"settings");if($("stAcct"))$("stAcct").onclick=accountPage}

// scorecard nudge, once, after your first real crawl
function endSignInNudge(r){if(!cloudOn()||signedIn()||S.siNudged||r.demo||r.shared||!H.length)return "";
  return `<button class="sinudge" type="button" id="siNudge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg><span><b>Save your tab</b><small>Keep your crawls, photos and saved lists across devices</small></span></button>`}
// the day after, opened from the recap notification: one quiet line under the card, once per crawl, signed out only
const SAVEI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>';
function recapSignIn(r){if(!cloudOn()||signedIn()||r.demo||r.recapAsked)return "";
  return `<button class="sinudge" type="button" id="rcIn">${SAVEI}<span><b>Save your crawls</b><small>Keep your crawls, photos and saved lists across devices</small></span></button>`}
// top of My Tab, signed out, once there’s more than one crawl to lose
function tabSignIn(){if(!cloudOn()||signedIn()||H.length<2)return "";
  return `<button class="sinudge tabsi" type="button" id="tabIn">${SAVEI}<span><b>Save your crawls</b><small>Keep your crawls, photos and saved lists across devices</small></span></button>`}
function endSignInBind(){const b=$("siNudge");if(b)b.onclick=()=>{S.siNudged=true;save();signInSheet("Keep your crawls, photos and saved lists across devices.","scorecard","Save your tab")}}

// start up
function cloudBoot(){if(!(FB_CFG||FAKE_CLOUD))return;
  const lc=liveCode(location.hash)||liveCode(location.search);
  if(lc){history.replaceState(null,"",location.pathname+location.search.replace(/[?&]live=[A-Za-z0-9]+/,"").replace(/^&/,"?"))}
  if(lc||S.follow||(S.game&&S.game.live)||S.testNext||localStorage.getItem("rr-synced")||ME){cloud().then(()=>{if(lc)followLive(lc);else if(S.follow)openFollow();testNextRun()}).catch(()=>{})}
  else setTimeout(()=>cloud().catch(()=>{}),1200);   // connected before anyone scans a code or taps an invite
  if(NATIVE&&CAPX.Plugins&&CAPX.Plugins.App&&CAPX.Plugins.App.getLaunchUrl)CAPX.Plugins.App.getLaunchUrl().then(o=>{const c=liveCode(o&&o.url);if(c)cloud().then(()=>followLive(c))}).catch(()=>{});
  setInterval(()=>liveSync(false),5000);batteryWatch();paintPeople();homeLive();if(S.mine)setTimeout(mineWatch,1500);if(S.liveInv){delete S.liveInv.put;setTimeout(()=>{invCheck();inviteCard()},1500)}setTimeout(followMetaPull,3000)}
if(NATIVE&&CAPX.Plugins&&CAPX.Plugins.App)try{CAPX.Plugins.App.addListener("appUrlOpen",e=>{const c=liveCode(e&&e.url);if(c)cloud().then(()=>followLive(c))})}catch(e){}
addEventListener("hashchange",()=>{const c=liveCode(location.hash);if(c){history.replaceState(null,"",location.pathname+location.search);cloud().then(()=>followLive(c))}});
cloudBoot();
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#acctChip"))settingsSheet()});
try{homeLinks()}catch(e){}   // the home link was drawn before this part loaded
