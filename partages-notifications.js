(()=>{'use strict';
const API=window.CogitPartages;
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const gridId=/^(2x3|3x2|3x3|3x4|4x3|4x4|4x5|5x4|5x5|5x6)-[0-9]{4,8}$/;
let ready=false,actor=null,items=[],unread=0,lastPoll=0,inflight=null,scheduled=null,dialog=null;
const readEvents=new Set(),reading=new Map();
const node=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const button=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b};
const badge=()=>document.getElementById('home-share-notifications');
function renderBadge(){const b=badge();if(!b)return;b.hidden=unread===0;b.textContent=unread===1?'🔔 1 nouveau résultat partagé':'🔔 '+unread+' nouveaux résultats partagés'}
function identity(){
 let id=null;try{id=API.playerId()}catch{}
 if(id!==actor){actor=id;items=[];unread=0;lastPoll=0;readEvents.clear();reading.clear();inflight=null;if(dialog?.open)dialog.close();renderBadge()}
 return actor;
}
function home(){return document.body.classList.contains('screen-home')&&!document.hidden&&navigator.onLine}
function inboxOpen(){return !!dialog?.open}
function validEvent(e){return !!e&&typeof e.event_id==='string'&&e.event_id.length<=200&&UUID.test(e.share_id)&&UUID.test(e.recipient_id)&&typeof e.name==='string'&&['grid','campaign'].includes(e.type)&&(e.type!=='grid'||gridId.test(e.grid_id||''))}
function renderList(){
 if(!inboxOpen())return;
 const target=dialog.querySelector('.share-notification-list');if(!target)return;
 target.replaceChildren();
 if(!items.length){target.append(node('p',unread?'D’autres notifications sont disponibles après actualisation.':'Aucun nouveau résultat partagé.'));return;}
 for(const item of items){
  const row=node('section');row.className='share-notification-row';
  const label=item.type==='grid'?'Grille '+window.CDLGridName(item.grid_id):'Campagne '+item.name;
  row.append(node('strong',label),node('p',(item.pseudo||'Un joueur')+' a joué ce partage.'));
  const status=node('p','');status.className='share-notification-status';status.setAttribute('role','status');
  const controls=node('div');controls.className='share-notification-controls';
  const view=button('Voir',async()=>{
   close();
   // La lecture est indépendante de la consultation des résultats : aucune
   // donnée de résolution n'est révélée ici et un échec de lecture est réessayable.
   markRead(item).catch(e=>console.warn('Lecture de notification en attente',e.message));
   try{
    if(item.type==='grid')await window.CogitGrillesPartagees.openNotification(item.share_id);
    else await window.CogitCampagnesPartagees.openNotification(item.share_id);
   }catch(e){alert('Partage indisponible : '+e.message)}
  });
  const read=button('Marquer comme lu',async()=>{view.disabled=true;read.disabled=true;status.textContent='Enregistrement…';try{await markRead(item)}catch(e){status.textContent=e.message;view.disabled=false;read.disabled=false}});
  controls.append(view,read);row.append(controls,status);target.append(row);
 }
 if(unread>items.length)target.append(node('p','D’autres notifications sont disponibles après actualisation.'));
}
async function markRead(item){
 const player=identity();if(!player||!validEvent(item))throw Error('Notification indisponible.');
 if(readEvents.has(item.event_id))return;
 if(reading.has(item.event_id))return reading.get(item.event_id);
 const task=(async()=>{
  await API.readNotification(item.event_id);
  if(identity()!==player)return;
  readEvents.add(item.event_id);
  if(items.some(x=>x.event_id===item.event_id)){items=items.filter(x=>x.event_id!==item.event_id);unread=Math.max(0,unread-1)}
  renderBadge();renderList();
 })().finally(()=>{if(actor===player)reading.delete(item.event_id)});
 reading.set(item.event_id,task);return task;
}
function poll(force=false){
 const player=identity();if(!ready||!player||!home())return Promise.resolve();
 if(!force&&document.querySelector('dialog[open]'))return Promise.resolve();
 if(inflight)return inflight;
 if(!force&&lastPoll&&Date.now()-lastPoll<15000)return Promise.resolve();
 lastPoll=Date.now();
 const task=(async()=>{
  const reply=await API.notifications();
  if(identity()!==player)return;
  if(!Array.isArray(reply.notifications)||!Number.isSafeInteger(reply.unread_count)||reply.unread_count<reply.notifications.length)throw Error('Notifications indisponibles.');
  const valid=reply.notifications.filter(validEvent);
  // Une liste reçue au même instant qu'une confirmation de lecture
  // ne doit pas faire réapparaître la notification confirmée.
  const ignored=valid.filter(e=>readEvents.has(e.event_id)).length;
  items=valid.filter(e=>!readEvents.has(e.event_id));unread=Math.max(items.length,reply.unread_count-ignored-(reply.notifications.length-valid.length));
  renderBadge();renderList();
 })().finally(()=>{if(inflight===task)inflight=null});
 inflight=task;return task;
}
function schedule(){
 if(!ready)return;identity();
 if(!home()||scheduled!==null)return;
 scheduled=setTimeout(()=>{scheduled=null;poll().catch(e=>console.warn('Notifications de partage',e.message))},1200);
}
function close(){if(inboxOpen())dialog.close()}
function open(){
 identity();if(inboxOpen())return;
 const d=node('dialog');dialog=d;d.className='grid-share-dialog';d.append(node('h2','Nouveaux résultats partagés'));
 const list=node('div');list.className='share-notification-list';const status=node('p','');status.setAttribute('role','status');
 const refresh=button('Actualiser',async()=>{refresh.disabled=true;status.textContent='Chargement…';try{await poll(true);status.textContent=''}catch(e){status.textContent=e.message}finally{refresh.disabled=false}});
 d.append(list,refresh,status,button('Fermer',()=>d.close()));d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null});
 document.body.append(d);d.showModal();renderList();
}
function init(){
 if(ready)return;ready=true;const b=badge();if(b)b.onclick=open;renderBadge();
 for(const event of ['focus','online'])window.addEventListener(event,schedule);
 document.addEventListener('visibilitychange',schedule);
 setInterval(schedule,60000);
 schedule();
}
window.CogitNotifications={init,onHome:schedule,poll,dialogOpen:inboxOpen};
})();
