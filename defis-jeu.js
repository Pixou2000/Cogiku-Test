(()=>{'use strict';
const KEY='cogiku_daily_runs_v1',storage=()=>window.CogitProfiles.storage;
const clone=x=>JSON.parse(JSON.stringify(x));
function store(){const v=JSON.parse(storage().getItem(KEY)||'{}');if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Sauvegardes de défi invalides.');return v}
function get(id){return store()[id]||null}
function put(c){
 const all=store(),old=all[c.id];
 if(old?.daily?.result&&JSON.stringify(old.daily.result)!==JSON.stringify(c.daily.result))throw Error('Résultat du défi déjà enregistré.');
 all[c.id]=clone(c);storage().setItem(KEY,JSON.stringify(all));
}
function entries(){return Object.values(store())}
// Cache mémoire, limité à une définition. Les bibliothèques sont publiques
// et immuables pour cette version ; aucun résultat ni inscription n'est créé.
let preparedGrids=null;
function resetPreload(){preparedGrids=null;}
function gridKey(d){
 if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Array.isArray(d.grid_ids)||d.grid_ids.length!==7||!d.grid_ids.every(id=>typeof id==='string'&&/^\d+x\d+-\d+$/.test(id)))throw Error('Définition du défi invalide.');
 return JSON.stringify([d.date,d.grid_ids]);
}
function prepareGrids(d){
 const key=gridKey(d);
 if(preparedGrids?.key===key)return preparedGrids.promise;
 const entry={key,promise:null,status:'pending'},ids=[...d.grid_ids],libraries=new Map();
 entry.promise=Promise.all(ids.map(async id=>{
  const format=id.split('-')[0];
  if(!libraries.has(format))libraries.set(format,(async()=>{const r=await fetch('./grilles/'+format+'.json');if(!r.ok)throw Error('Bibliothèque indisponible');return r.json()})());
  const lib=await libraries.get(format),g=lib.grids.find(x=>x.id===id);
  if(!g||!Array.isArray(g.solution))throw Error('Grille introuvable : '+id);
  return g;
 })).then(grids=>{entry.status='ready';return grids;}).catch(e=>{if(preparedGrids===entry)preparedGrids=null;throw e;});
 preparedGrids=entry;return entry.promise;
}
function preloadStatus(d){try{return preparedGrids?.key===gridKey(d)?preparedGrids.status:"idle";}catch{return "idle";}}
async function preloadGrids(d){await prepareGrids(d);}
async function loadGrids(d){
 // Un préchargement en cours est réutilisé ; s'il échoue, un essai
 // explicite reste possible, sans conserver de promesse rejetée.
 const reused=preparedGrids?.key===gridKey(d);
 try{return clone(await prepareGrids(d));}
 catch(e){if(!reused)throw e;return clone(await prepareGrids(d));}
}

// La suite hors défi est une sauvegarde indépendante du résultat scellé.
const CONT_KEY='cogiku_daily_continuations_v1';
function continuations(){const v=JSON.parse(storage().getItem(CONT_KEY)||'{}');if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Sauvegardes de poursuite invalides.');return v}
function continuation(id){return continuations()[id]||null}
function activeContinuations(identity){
 if(!identity)return [];
 return Object.values(continuations()).filter(c=>!c.end&&c.dailyContinuation?.identity===identity&&Array.isArray(c.grids)&&Array.isArray(c.results)).sort((a,b)=>String(b.dailyContinuation.date).localeCompare(String(a.dailyContinuation.date)));
}
function putContinuation(c){
 const source=get(c.id),meta=c.dailyContinuation;
 if(!source?.daily?.result||!meta||meta.identity!==source.daily.identity||source.daily.result.reason==='completed')throw Error('Poursuite non autorisée.');
 const all=continuations(),old=all[c.id];
 if(old?.end&&(!c.end||old.end!==c.end||old.dailyContinuation.outcome!==meta.outcome))throw Error('Campagne déjà terminée.');
 all[c.id]=clone(c);storage().setItem(CONT_KEY,JSON.stringify(all));
}
function makeContinuation(source){
 if(!source?.daily?.result||source.daily.result.reason==='completed'||source.results.length>=source.grids.length)throw Error('Aucune campagne à poursuivre.');
 const c=clone(source),d=c.daily;
 c.dailyContinuation={date:d.date,identity:d.identity,games:clone(d.games||[])};
 c.name='Campagne du défi du '+d.date.split('-').reverse().join('/');
 c.definitionId=c.id;c.appVersion='2.7.0 TEST 3C';delete c.daily;delete c.end;
 if(c.current){
  const cur=c.current;
  // Une dernière erreur peut faire expirer le défi avant le traitement de la
  // perte des cœurs. La poursuite doit alors proposer une relance normale.
  if(cur.gameLost||cur.mistakes>c.heartsStart){
   const aids=Object.values(cur.clues||{}).filter(x=>x.assisted===true).length;
   c.failedTime=(c.failedTime||0)+(cur.timerMs||0);c.failedErrors=(c.failedErrors||0)+(cur.mistakes||0);c.failedAids=(c.failedAids||0)+aids;c.failedAttempts=(c.failedAttempts||0)+1;c.failedInterruptions=(c.failedInterruptions||0)+(cur.interruptions||0);
   if(cur.statGameId&&!c.dailyContinuation.games.some(g=>g.id===cur.statGameId))c.dailyContinuation.games.push({id:cur.statGameId,format:cur.cols+'x'+cur.rows,attemptNumber:cur.attemptNumber,timeMs:Math.max(1,Math.round(cur.timerMs||0)),errors:cur.mistakes||0,aids,clueCount:cur.clueCount,difficulty:null,outcome:'lost',gameMode:c.gameMode,libraryGridId:cur.libraryGridId,date:new Date(cur.gameEnd||Date.now()).toISOString(),interruptions:cur.interruptions});
   c.current=null;c.waiting='lost';
  }else{cur.gameCompleted=false;cur.gameLost=false;cur.gameEnd=null;cur.interrupted=true;}
 }
 return c;
}
function remaining(duration,effective){const ms=Math.max(0,duration-effective),s=Math.ceil(ms/1000);return {text:String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),urgent:ms<=120000}}

function totals(c,current={}){
 const sum=k=>c.results.reduce((n,r)=>n+(r[k]||0),0);
 return {time:sum('time')+(c.failedTime||0)+(c.waiting?0:Math.max(0,current.time||0)),errors:sum('errors')+(c.failedErrors||0)+(c.waiting?0:(current.errors||0)),aids:sum('aids')+(c.failedAids||0)+(c.waiting?0:(current.aids||0))};
}
function aidPenalty(d){
 const legacy=d?.error_penalty_ms===20000?10000:0,value=d?.aid_penalty_ms;
 if(value===undefined||value===null)return legacy;
 if(![0,10000,30000].includes(value)||d?.error_penalty_ms===20000&&![10000,30000].includes(value)||d?.error_penalty_ms!==20000&&value!==0)throw Error('Barème d’aide incompatible');
 return value;
}
function penalties(t,d){return (t.errors||0)*(d?.error_penalty_ms??15000)+(t.aids||0)*aidPenalty(d)}
function effective(c,current){const t=totals(c,current);return t.time+penalties(t,c.daily)}
function result(c,current,cells,solution,reason){
 const t=totals(c,current),n=c.results.length,g=c.grids[n],total=g?g.rows*g.cols:0;
 // Deux valeurs par case : chaque chiffre ou couleur définitive correcte vaut 0,5.
 // Ni valeurs absentes, ni candidats ne comptent. Le dernier demi-point est celui
 // qui termine la grille, alors comptabilisée séparément dans results.
 let correct=0;
 if(total&&Array.isArray(cells)&&Array.isArray(solution)){
  for(let i=0;i<total;i++){
   const v=cells[i],sol=solution[i];if(!v||!sol)continue;
   if(v.n!=null&&v.n===sol.n)correct++;
   if(v.c!=null&&v.c===sol.c)correct++;
  }
 }
 const filled=total?Math.min(2*total-1,correct)/2:0;
 return {reason,completed_grids:n,filled_cells:filled,total_cells:total,play_time_ms:Math.min(c.daily.duration_ms,Math.max(0,Math.round(t.time))),errors:t.errors,aids:t.aids};
}
// Détail issu uniquement du résultat scellé et des grilles terminées avant la fin du défi.
function details(c){
 const r=c?.daily?.result;if(!r||!Array.isArray(c.results)||c.results.length!==r.completed_grids||r.completed_grids>7)return null;
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 if(![r.play_time_ms,r.errors,r.aids,r.completed_grids].every(valid))return null;
 const rows=c.results.map((x,i)=>{
  if(x.id!==c.grids?.[i]?.id||!Number.isFinite(x.time)||x.time<0||!valid(x.errors)||!valid(x.aids))return null;
  return {time_ms:Math.round(x.time),errors:x.errors,aids:x.aids};
 });
 if(rows.some(x=>x===null))return null;
 const sum=k=>rows.reduce((n,x)=>n+x[k],0);
 // Un détail historique incohérent reste indisponible : ne pas inventer de temps.
 const time=r.play_time_ms-sum('time_ms'),errors=r.errors-sum('errors'),aids=r.aids-sum('aids');
 if(![time,errors,aids].every(valid))return null;
 if(r.completed_grids===7){if(time||errors||aids)return null;}
 else if(time||errors||aids||r.filled_cells)rows.push({time_ms:time,errors,aids});
 return rows;
}
function score(r,d={}){const base=r.completed_grids+(r.total_cells?r.filled_cells/r.total_cells:0);const effective=r.effective_time_ms??Math.min(d.duration_ms??1200000,r.play_time_ms+penalties(r,d));const value=typeof r.score==='number'&&Number.isFinite(r.score)?r.score:r.reason==='completed'&&d.error_penalty_ms===20000?7+3*Math.max(0,1200000-effective)/780000:base;return (Math.round(value*100)/100).toFixed(2)}
// Verrou navigateur par profil/run. Le verrou natif est libéré à la fermeture.
let unlock=null,heldId=null,leaseTimer=null,leaseOwner=null,leaseKey=null;
async function acquire(id){
 if(heldId===id)return;
 if(heldId)throw Error('Un défi est déjà ouvert dans cet onglet.');
 const name='cogiku-daily-'+id;
 if(navigator.locks?.request){
   await new Promise((resolve,reject)=>{navigator.locks.request(name,{ifAvailable:true},lock=>{if(!lock){reject(Error('Ce défi est déjà ouvert dans un autre onglet.'));return;}heldId=id;resolve();return new Promise(done=>{unlock=done})}).catch(reject)});
 }else{
   const key='cogiku_daily_lock_'+id,owner=crypto.randomUUID();
   function read(){try{return JSON.parse(storage().getItem(key)||'null')}catch{return null}}
   const old=read();if(old&&old.until>Date.now())throw Error('Ce défi est déjà ouvert dans un autre onglet. Réessaie dans quelques secondes.');
   const renew=()=>storage().setItem(key,JSON.stringify({owner,until:Date.now()+15000}));renew();
   await new Promise(r=>setTimeout(r,80));if(read()?.owner!==owner)throw Error('Ce défi est déjà ouvert dans un autre onglet.');
   heldId=id;leaseOwner=owner;leaseKey=key;leaseTimer=setInterval(()=>{if(read()?.owner===owner)renew();else{release();window.CDLDailyLockLost?.()}},3000);
   unlock=()=>{clearInterval(leaseTimer);if(read()?.owner===owner)storage().removeItem(key)};
 }
}
function release(){const fn=unlock;unlock=null;heldId=null;leaseOwner=null;leaseKey=null;if(fn)fn()}
function held(id){if(heldId!==id)return false;if(!leaseKey)return true;try{return JSON.parse(storage().getItem(leaseKey)||'null')?.owner===leaseOwner}catch{return false}}
window.CogitDailyGame={get,put,entries,preloadStatus,preloadGrids,loadGrids,resetPreload,continuation,activeContinuations,putContinuation,makeContinuation,remaining,totals,aidPenalty,penalties,effective,result,details,score,acquire,release,held};
})();
