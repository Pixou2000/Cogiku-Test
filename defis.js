(()=>{'use strict';
const API=window.CogitPartages,KEY='cogiku_daily_menu_v1';
let ready=false,actor=null,data=null,inflight=null,scheduled=null,lastPoll=0,dialog=null,view='today',joining=false,revision=0;
const $=id=>document.getElementById(id);
const node=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const button=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b};
const localDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const labelDate=date=>date.split('-').reverse().join('/');
function currentIdentity(){
 let id=null;try{id=API.dailyIdentity()}catch{}
 if(id!==actor){
  actor=id;data=null;inflight=null;lastPoll=0;revision++;
  if(dialog?.open)dialog.close();
  if(id)try{const saved=JSON.parse(window.CogitProfiles.storage.getItem(KEY)||'null');if(saved?.identity===id&&valid(saved.data))data=saved.data}catch{}
 }
 return id;
}
function valid(r){
 return !!r&&r.definition&&/^\d{4}-\d{2}-\d{2}$/.test(r.definition.date)&&r.definition.mode==='normal'&&r.definition.duration_ms===1200000&&[15000,30000].includes(r.definition.error_penalty_ms)&&Array.isArray(r.definition.grid_ids)&&r.definition.grid_ids.length===7&&Array.isArray(r.participations);
}
function save(r){data=r;try{window.CogitProfiles.storage.setItem(KEY,JSON.stringify({identity:actor,data}))}catch{}}
function today(){
 return data?.definition?.date===localDate()?data:null;
}
function finished(p){return !!p&&['finished','completed','timed_out','abandoned'].includes(p.status)}
function statusLabel(p){
 if(finished(p))return 'Défi terminé';
 if(p&&!p.allowed_here)return 'Défi réservé sur un autre appareil';
 if(p)return 'Défi en cours';
 return '';
}
function renderHome(){
 const b=$('home-daily'),h=$('home-daily-history'),s=$('home-daily-status');if(!b||!h||!s)return;
 const t=today(),p=t?.participation;
 b.disabled=!!p&&(finished(p)||!p.allowed_here);
 b.textContent='Défi du jour';s.textContent=statusLabel(p);s.hidden=!s.textContent;
 h.hidden=!data?.participations?.length;
}
function home(){return document.body.classList.contains('screen-home')&&!document.hidden}
function refresh(force=false){
 const id=currentIdentity();renderHome();
 if(!ready||!id||!navigator.onLine||!home())return Promise.resolve();
 if(inflight)return inflight;
 if(!force&&lastPoll&&Date.now()-lastPoll<60000&&today())return Promise.resolve();
 lastPoll=Date.now();const rev=revision;
 const task=(async()=>{const r=await API.dailyMy();if(currentIdentity()!==id||rev!==revision)return;if(!valid(r))throw Error('Défi indisponible.');save(r);renderHome();renderDialog()})().finally(()=>{if(task===inflight)inflight=null});
 inflight=task;return task;
}
function schedule(){
 if(!ready)return;currentIdentity();renderHome();
 if(!home()||!navigator.onLine||scheduled!==null)return;
 scheduled=setTimeout(()=>{scheduled=null;if(!document.querySelector('dialog[open]'))refresh().catch(e=>console.warn('Défi journalier',e.message))},2500);
}
function renderDialog(){
 if(!dialog?.open)return;
 const body=dialog.querySelector('.daily-content');if(!body)return;body.replaceChildren();
 if(view==='history'){
  const items=data?.participations||[];
  if(!items.length){body.append(node('p','Aucun défi commencé.'));return;}
  for(const p of items){
   const row=node('div');row.className='daily-test-row';
   row.append(node('strong','Défi du '+labelDate(p.date)),node('p',statusLabel(p)||'Inscription enregistrée'));
   body.append(row);
  }
  return;
 }
 const t=today();if(!t){body.append(node('p',navigator.onLine?'Chargement du défi…':'Connexion Internet nécessaire pour découvrir le défi du jour.'));return;}
 const d=t.definition,p=t.participation;
 body.append(node('strong','Défi du '+labelDate(d.date)),node('p','7 grilles · Normal · 20 minutes'),node('p','Chaque erreur coûte un cœur et ajoute '+d.error_penalty_ms/1000+' secondes au chrono.'));
 if(p){body.append(node('p',statusLabel(p)),node('p','Le lancement du jeu sera activé au TEST 6.2.'));return;}
 const join=button('Réserver le défi (test)',async()=>{
  if(joining)return;joining=true;join.disabled=true;const id=currentIdentity();const date=d.date;
  try{
   const r=await API.dailyJoin(date);
   if(currentIdentity()!==id)return;
   revision++;const own=r.participation,items=[own,...(data?.participations||[]).filter(x=>x.date!==date)];
   save({...data,definition:data?.definition||d,participation:data?.definition?.date===date?own:data?.participation||null,participations:items});
   renderHome();renderDialog();
  }catch(e){if(dialog?.open){const status=dialog.querySelector('.daily-status');if(status)status.textContent=e.message;}join.disabled=false;}finally{joining=false;}
 });
 body.append(node('p','TEST 6.1 : inscription unique sur cet appareil, sans lancer le chronomètre.'),join);
}
function open(which){
 currentIdentity();if(dialog?.open)return;view=which;
 const d=node('dialog');dialog=d;d.className='grid-share-dialog';
 d.append(node('h2',which==='history'?'Mes défis':'Défi du jour'));
 const body=node('div');body.className='daily-content';const status=node('p','');status.className='daily-status';status.setAttribute('role','status');
 const close=button('Fermer',()=>d.close());d.append(body,status,close);
 document.body.append(d);d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null});d.showModal();renderDialog();
 if(navigator.onLine)refresh(true).catch(e=>{if(dialog===d)status.textContent=e.message;});
}
function init(){
 if(ready)return;ready=true;
 $('home-daily').onclick=()=>open('today');$('home-daily-history').onclick=()=>open('history');
 for(const e of ['focus','online'])window.addEventListener(e,schedule);document.addEventListener('visibilitychange',schedule);
 setInterval(schedule,60000);schedule();
}
window.CogitDaily={init,onHome:schedule,refresh};
})();
