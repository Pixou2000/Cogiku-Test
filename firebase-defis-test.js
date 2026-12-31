(()=>{'use strict';
const PROJECT='cogiku-test',APP='1:85248991728:web:ee885509cf4d09c9253d35',SDK='https://www.gstatic.com/firebasejs/13.5.1/';
const RANKS='daily_test_rankings_v3',VERSION='2.6.6 TEST 3';
const API=()=>window.CogitPartages;
const available=()=>location.hostname==='pixou2000.github.io'&&location.pathname.startsWith('/Cogiku-Test/');
const now=()=>Date.now(),dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
const configOK=c=>!!c&&c.projectId===PROJECT&&c.appId===APP&&c.authDomain===PROJECT+'.firebaseapp.com'&&/^AIza[A-Za-z0-9_-]{30,60}$/.test(c.apiKey||'');
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
let session=null;
function active(s){try{return session===s&&available()&&API().dailyIdentity()===s.actor;}catch{return false;}}
function check(s){assert(active(s),'Profil changé.');}
async function cleanup(s){
 if(!s)return;
 try{await s.init}catch{}
 if(s.user)try{await s.U.deleteUser(s.user)}catch{}
 if(s.auth)try{await s.U.signOut(s.auth)}catch{}
 if(s.app)try{await s.A.deleteApp(s.app)}catch{}
}
function reset(){const old=session;session=null;if(old)void cleanup(old);}
function start(actor,config){
 if(!available()||!actor||API().dailyIdentity()!==actor||!configOK(config))return null;
 if(session?.actor===actor&&session.config.apiKey===config.apiKey)return session;
 reset();
 const s={actor,config:{apiKey:config.apiKey,projectId:PROJECT,authDomain:PROJECT+'.firebaseapp.com',appId:APP},grants:new Map(),attempted:new Map(),queue:new Set(),job:null,init:null};session=s;
 return s;
}
async function connect(s){
 check(s);
 if(!s.init){
  s.init=(async()=>{
   const [A,U,F]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
   check(s);Object.assign(s,{A,U,F});
   s.app=A.initializeApp(s.config,'cogiku-ranked-'+crypto.randomUUID());
   s.auth=U.initializeAuth(s.app,{persistence:U.inMemoryPersistence});
   s.user=(await U.signInAnonymously(s.auth)).user;check(s);
   s.db=F.getFirestore(s.app);
  })();
  s.init.catch(()=>{if(active(s)){reset();}});
 }
 await s.init;check(s);
}
// Prepare an anonymous session during the game, WITHOUT granting access.
function prime(actor,config){
 try{
  const s=start(actor,config);
  if(!s||!navigator.onLine)return Promise.resolve(false);
  return connect(s).then(()=>true).catch(()=>false);
 }catch{return Promise.resolve(false);}
}
// Never wait for initial SDK/auth setup at the end of the game.
// A previously connected session can supply a token with a short deadline.
async function finishToken(actor){
 const s=session;
 if(!s||s.actor!==actor||!active(s)||!s.db||!s.user||!navigator.onLine)return null;
 let timer;
 try{
  const token=await Promise.race([s.user.getIdToken(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),500)})]);
  return active(s)&&typeof token==='string'&&token.length<8192?{token,session:s}:null;
 }catch{return null;}finally{clearTimeout(timer);}
}
// A grant is accepted only for the exact Firebase session which submitted
// the token. Switching profiles cannot install rights into another session.
function acceptFinishGrant(actor,date,grant,proof){
 const s=session;
 if(!s||s!==proof?.session||s.actor!==actor||!active(s)||!dateOK(date)||grant?.date!==date||!/^[a-f0-9]{64}$/.test(grant.mine_key||'')||!Number.isFinite(grant.expires_at)||grant.expires_at<=now()||!Number.isFinite(grant.valid_until)||grant.valid_until<=now())return false;
 s.grants.set(date,grant);s.attempted.set(date,now());return true;
}
function getGrant(s,date){
 const g=s.grants.get(date);
 return g&&g.expires_at>now()+1000?g:null;
}
// One background request at a time; retries throttled per date.
// Prepare only dates with a confirmed local/server result; the server rechecks.
function warm(actor,config,dates,force=false){
 const s=start(actor,config);if(!s||!navigator.onLine)return Promise.resolve(false);
 for(const d of dates.filter(dateOK).slice(0,3)){
  const g=getGrant(s,d);
  if(!force&&g&&g.valid_until>now()+5000)continue;
  if(now()-(s.attempted.get(d)||0)<30000)continue;
  s.queue.add(d);
 }
 if(s.job)return s.job;
 if(!s.queue.size)return Promise.resolve(false);
 s.job=(async()=>{
  while(s.queue.size&&active(s)&&navigator.onLine){
   const dates=[...s.queue].slice(0,3);for(const d of dates){s.queue.delete(d);s.attempted.set(d,now());}
   await connect(s);check(s);
   const token=await s.user.getIdToken();check(s);
   const r=await API().dailyFirebasePrepare(dates,token);check(s);
   assert(r.firebase_version===VERSION&&r.test_mode===true&&Array.isArray(r.grants)&&r.grants.length===dates.length,'Droits Firebase incompatibles.');
   const seen=new Set();
   for(const g of r.grants){
    assert(dates.includes(g.date)&&!seen.has(g.date)&&/^[a-f0-9]{64}$/.test(g.mine_key||'')&&Number.isFinite(g.expires_at)&&g.expires_at>now()&&Number.isFinite(g.valid_until)&&g.valid_until>now(),'Droit Firebase invalide.');
    seen.add(g.date);
   }
   for(const g of r.grants)s.grants.set(g.date,g);
  }
  return true;
 })().catch(()=>{s.queue.clear();return false;}).finally(()=>{s.job=null;});
 return s.job;
}
function invalidate(date){
 if(session){session.grants.delete(date);session.attempted.delete(date);}
}
const numeric=['completed_grids','filled_cells','total_cells','play_time_ms','errors','aids','effective_time_ms','score'];
function decode(data,date,g,own){
 const published=data?.published_at?.toMillis?.(),expires=data?.valid_until?.toMillis?.();
 assert(data?.ready===true&&Number.isFinite(published)&&Number.isFinite(expires)&&expires>now()&&expires-published<=300000&&published<=now()+30000&&typeof data.payload==='string','Miroir expiré ou invalide.');
 const r=JSON.parse(data.payload);
 assert(r.date===date&&[15000,20000,30000].includes(r.error_penalty_ms)&&[0,10000,30000].includes(r.aid_penalty_ms)&&(r.error_penalty_ms===20000?[10000,30000].includes(r.aid_penalty_ms):r.aid_penalty_ms===0)&&Array.isArray(r.ranking)&&r.total===r.ranking.length&&r.total>0,'Classement incompatible.');
 const seen=new Set();
 const ranking=r.ranking.map(p=>{
  assert(/^[a-f0-9]{64}$/.test(p.row_key||'')&&!seen.has(p.row_key)&&typeof p.pseudo==='string'&&Number.isInteger(p.rank)&&p.rank>=1&&p.rank<=r.total&&numeric.every(k=>Number.isFinite(p[k])&&p[k]>=0)&&p.completed_grids<=7,'Ligne de classement invalide.');
  seen.add(p.row_key);
  const mine=p.row_key===g.mine_key, row={rank:p.rank,pseudo:p.pseudo,reason:p.reason,mine,...Object.fromEntries(numeric.map(k=>[k,p[k]]))};
  if(Array.isArray(p.grid_details)){
   assert(p.grid_details.length>=p.completed_grids&&p.grid_details.length<=Math.min(7,p.completed_grids+1)&&p.grid_details.every(d=>['time_ms','errors','aids'].every(k=>Number.isFinite(d[k])&&d[k]>=0)),'Détail invalide.');
   row.grid_details=p.grid_details.map(d=>({time_ms:d.time_ms,errors:d.errors,aids:d.aids}));
  }
  return row;
 });
 const mine=ranking.find(p=>p.mine);
 assert(mine&&own&&numeric.every(k=>own[k]===undefined||mine[k]===own[k]),'Résultat personnel non concordant.');
 if(Array.isArray(own.grid_details))assert(JSON.stringify(mine.grid_details)===JSON.stringify(own.grid_details),'Détail personnel non concordant.');
 return {success:true,ranking_version:'2.6.4 TEST 1',comparison_version:1,date,error_penalty_ms:r.error_penalty_ms,aid_penalty_ms:r.aid_penalty_ms,total:r.total,ranking,published_at:published,source:'Firebase'};
}
async function read(date,actor,own){
 const s=session;
 if(!s||s.actor!==actor||!active(s)||!s.db||!getGrant(s,date)||!navigator.onLine)return null;
 const g=getGrant(s,date),start=performance.now();let timer;
 try{
  const snapshot=await Promise.race([
   s.F.getDocFromServer(s.F.doc(s.db,RANKS,date)),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Délai Firebase dépassé.')),1500)})
  ]);
  check(s);assert(snapshot.exists()&&s.grants.get(date)===g,'Miroir indisponible.');
  const result=decode(snapshot.data(),date,g,own);return {...result,read_ms:Math.round(performance.now()-start)};
 }catch{
  if(active(s)&&s.grants.get(date)===g)s.grants.delete(date);
  return null;
 }finally{clearTimeout(timer);}
}
// Read only the fixed fictional records document, never a user's records.
async function recordsDocument(actor,config,docId){
 const s=start(actor,config);
 if(!s||!navigator.onLine)return null;
 let timer;
 try{
  return await Promise.race([(async()=>{
   await connect(s);check(s);
   const started=performance.now(),snap=await s.F.getDocFromServer(s.F.doc(s.db,'benchmarks',docId));
   check(s);if(!snap.exists()||typeof snap.data()?.payload!=='string')return null;
   return {payload:snap.data().payload,read_ms:performance.now()-started};
  })(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000)})]);
 }catch{return null;}finally{clearTimeout(timer);}
}
const recordsFixture=(actor,config)=>recordsDocument(actor,config,'records-test-v1');
const recordsSnapshot=(actor,config)=>recordsDocument(actor,config,'records-real-test-v1');
window.CogitFirebaseTest=Object.freeze({available,warm,read,reset,invalidate,prime,finishToken,acceptFinishGrant,recordsFixture,recordsSnapshot});
})();
