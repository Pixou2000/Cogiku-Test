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
function totals(c,current={}){
 const sum=k=>c.results.reduce((n,r)=>n+(r[k]||0),0);
 return {time:sum('time')+(c.failedTime||0)+(c.waiting?0:Math.max(0,current.time||0)),errors:sum('errors')+(c.failedErrors||0)+(c.waiting?0:(current.errors||0)),aids:sum('aids')+(c.failedAids||0)+(c.waiting?0:(current.aids||0))};
}
function effective(c,current){const t=totals(c,current);return t.time+t.errors*c.daily.error_penalty_ms}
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
function score(r){const value=typeof r.score==='number'&&Number.isFinite(r.score)?r.score:Math.round((r.completed_grids+(r.total_cells?r.filled_cells/r.total_cells:0))*100)/100;return value.toFixed(2)}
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
window.CogitDailyGame={get,put,entries,totals,effective,result,score,acquire,release,held};
})();
