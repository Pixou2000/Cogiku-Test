(()=>{'use strict';
const API=window.CogitPartages;
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const formats=[['2x3','3x2'],['3x3'],['3x4','4x3'],['4x4'],['4x5','5x4'],['5x5'],['5x6']];
const goodId=x=>typeof x==='string'&&UUID.test(x);
const number=x=>Number.isSafeInteger(x)&&x>=0;
const validIds=ids=>Array.isArray(ids)&&[3,4,7].includes(ids.length)&&ids.every((id,i)=>typeof id==='string'&&/^[2-5]x[2-6]-[0-9]{4,8}$/.test(id)&&formats[i].includes(id.split('-')[0]));
const validName=x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=100&&!/^[\s]*[=+@-]|[\x00-\x1f\x7f]/.test(x);
const validRef=r=>!!r&&goodId(r.id)&&['sent','received'].includes(r.role)&&validName(r.name)&&validIds(r.ids)&&['normal','expert'].includes(r.mode)&&typeof r.negative==='boolean';
const matches=(r,d)=>validRef(r)&&r.ids.join(',')===(adapter?adapter.ids(d).join(','):d.code)&&r.mode===(d.gameMode||'expert')&&r.negative===!!d.negative;
const runMatches=(r,c)=>validRef(r)&&goodId(c.id)&&r.ids.join(',')===c.grids?.map(g=>g.id).join(',')&&r.mode===c.gameMode&&r.negative===(c.negative??c.grids.some(g=>Object.values(g.clues||{}).some(x=>x.negative)));
const iso=t=>new Date(t).toISOString();
const validMeta=m=>!!m&&goodId(m.gameId)&&number(m.wallMs)&&Number.isFinite(Date.parse(m.finishedAt));
let adapter=null,dialog=null,flushing=null;const inflight=new Map();
const ACK='cogiku_campaign_share_ack_v1';
const storage=()=>window.CogitProfiles.storage;
const key=(r,run='',step='')=>[API.playerId(),r.id,run,step].join(':');
function readAck(){try{return JSON.parse(storage().getItem(ACK)||'{}')||{}}catch{return {}}}
function hasAck(r,run,step){try{return !!readAck()[key(r,run,step)]}catch{return false}}
function mark(r,run,step){const a=readAck();a[key(r,run,step)]=Date.now();storage().setItem(ACK,JSON.stringify(a))}
function once(k,fn){if(inflight.has(k))return inflight.get(k);const p=Promise.resolve().then(fn).finally(()=>inflight.delete(k));inflight.set(k,p);return p}
function publish(r){
 if(!validRef(r))return Promise.reject(Error('Partage de campagne invalide.'));
 if(r.role==='received'||hasAck(r))return Promise.resolve();
 return once(key(r),async()=>{if(hasAck(r))return;await API.create({share_id:r.id,type:'campaign',name:r.name,grid_ids:r.ids,mode:r.mode,negative_enabled:r.negative});mark(r)});
}
async function join(r,runId){
 if(!validRef(r)||!goodId(runId))throw Error('Participation invalide.');
 await publish(r);if(hasAck(r,runId))return;
 await once(key(r,runId),async()=>{if(hasAck(r,runId))return;await API.join({share_id:r.id,run_id:runId});mark(r,runId)});
}
function allRuns(store){return [...Object.values(store.activeByLength||{}),...(store.finished||[]),...(store.sharedAbandoned||[])]}
function definition(c,store=adapter.store()){return (store.catalog||[]).find(d=>d.id===(c.definitionId||c.id))}
function runsFor(d,store=adapter.store()){return allRuns(store).filter(c=>c.definitionId===d.id&&runMatches(d.shareRef,c))}
function refFor(c,store=adapter.store()){const d=definition(c,store);return d&&matches(d.shareRef,d)?d.shareRef:null}
// Les anciens résultats ne contiennent pas le temps écoulé de chaque étape.
// Ne les reconstituer que si l'historique identifie sans ambiguïté les tentatives.
function historicalMeta(c,index,games){
 const r=c.results[index];if(!r||!number(r.attempts)||r.attempts<1||!number(r.time)||!number(r.errors))return null;
 const start=index===0?c.start:Date.parse(c.results[index-1]?.shareMeta?.finishedAt);
 if(!number(start))return null;
 const candidates=games.filter(g=>g.libraryGridId===r.id&&g.gameMode===c.gameMode&&Date.parse(g.date)>=start&&Date.parse(g.date)<=(c.end||c.updated||Date.now()));
 // Une autre campagne du même mode a pu utiliser la même grille.
 if(candidates.length!==r.attempts)return null;
 const ordered=candidates.slice().sort((a,b)=>a.date.localeCompare(b.date));
 if(ordered.some(g=>!goodId(g.id)||!number(g.timeMs)||!number(g.elapsedTotalMs)||g.elapsedTotalMs<g.timeMs||!number(g.errors)||!number(g.aids)||!Number.isFinite(Date.parse(g.date)))||ordered.slice(0,-1).some(g=>!['lost','abandoned'].includes(g.outcome))||ordered.at(-1)?.outcome!=='won')return null;
 if(ordered.reduce((n,g)=>n+g.timeMs,0)!==Math.max(1,r.time)||ordered.reduce((n,g)=>n+g.errors,0)!==r.errors||ordered.reduce((n,g)=>n+g.aids,0)!==(r.aids??(c.gameMode==='expert'?0:-1)))return null;
 const first=Math.min(...ordered.map(g=>Date.parse(g.date)-g.elapsedTotalMs)),last=ordered.at(-1);
 if(first<start-1000)return null;
 return {gameId:last.id,wallMs:Math.max(r.time,Date.parse(last.date)-first),finishedAt:iso(Date.parse(last.date))};
}
function enrich(c,games){let changed=false;for(let i=0;i<c.results.length;i++){const r=c.results[i];if(validMeta(r.shareMeta))continue;const m=historicalMeta(c,i,games);if(m){r.shareMeta=m;changed=true}}return changed}
function payload(c,r,index,ref){
 const m=r.shareMeta,aids=r.aids??(c.gameMode==='expert'?0:null);
 if(!runMatches(ref,c)||r.id!==ref.ids[index]||!number(r.time)||!number(r.errors)||!number(aids)||!validMeta(m)||m.wallMs<r.time)return null;
 return {share_id:ref.id,run_id:c.id,game_id:m.gameId,step:index+1,grid_id:r.id,status:'won',errors:r.errors,aids,play_time_ms:r.time,wall_time_ms:m.wallMs,finished_at:iso(Date.parse(m.finishedAt))};
}
// L'envoi utilise les résultats cumulés de chaque grille résolue (y compris les relances).
async function submitRun(c,ref,limit=c.results.length){
 if(!runMatches(ref,c))throw Error('Campagne incompatible avec son partage.');
 for(let i=0;i<Math.min(limit,c.results.length);i++){
  if(hasAck(ref,c.id,i+1))continue;
  const p=payload(c,c.results[i],i,ref);
  if(!p)throw Error('Données historiques insuffisantes pour la grille '+(i+1)+'.');
  await join(ref,c.id);
  await once(key(ref,c.id,i+1),async()=>{if(hasAck(ref,c.id,i+1))return;await API.finishStep(p);mark(ref,c.id,i+1)});
 }
}
function isComplete(c,ref){return runMatches(ref,c)&&number(c.end)&&c.end>0&&c.results.length===ref.ids.length}
function summaryPayload(c,ref){
 if(!isComplete(c,ref)||!number(c.start)||c.start>c.end)return null;
 const steps=c.results.map((r,i)=>payload(c,r,i,ref));
 if(steps.some(p=>!p)||c.results.some(r=>!number(r.attempts)||r.attempts<1)||steps.some(p=>Date.parse(p.finished_at)<c.start||Date.parse(p.finished_at)>c.end))return null;
 const play=steps.reduce((n,p)=>n+p.play_time_ms,0),restarts=c.results.reduce((n,r)=>n+r.attempts-1,0);
 if(!number(play)||!number(restarts)||c.end-c.start<play)return null;
 return {share_id:ref.id,run_id:c.id,game_ids:steps.map(p=>p.game_id),restarts,started_at:iso(c.start),finished_at:iso(c.end)};
}
async function submitSummary(c,ref){
 if(hasAck(ref,c.id,'summary'))return;
 const data=summaryPayload(c,ref);if(!data)throw Error('Données historiques insuffisantes pour le bilan de campagne.');
 await submitRun(c,ref);
 await once(key(ref,c.id,'summary'),async()=>{if(hasAck(ref,c.id,'summary'))return;await API.finishCampaign(data);mark(ref,c.id,'summary')});
}
function pending(c,ref){return !!c?.results?.some((r,i)=>!hasAck(ref,c.id,i+1))||(isComplete(c,ref)&&!hasAck(ref,c.id,'summary'))}
function missingData(c,ref){return c.results.some((r,i)=>!payload(c,r,i,ref))||(isComplete(c,ref)&&!summaryPayload(c,ref))}
function flush(){
 if(!adapter||!navigator.onLine)return Promise.resolve();
 if(flushing)return flushing;
 flushing=(async()=>{
  let store=adapter.store(),budget=10;
  for(const d of store.catalog||[]){
   const ref=d.shareRef;if(!matches(ref,d))continue;
   for(const c of runsFor(d,store)){
    if(!pending(c,ref))continue;
    if(!budget--)return;
    try{await submitRun(c,ref);if(isComplete(c,ref))await submitSummary(c,ref)}catch(e){console.warn('Résultat de campagne en attente',e.message)}
   }
  }
 })().finally(()=>{flushing=null;work()});
 return flushing;
}
const node=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const button=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b};
function statusNode(){const n=node('p','');n.setAttribute('role','status');return n}
function busyButton(t,fn,status){const b=button(t,async()=>{b.disabled=true;status.textContent='Chargement…';try{await fn();if(status.textContent==='Chargement…')status.textContent=''}catch(e){status.textContent=e.message||String(e)}finally{b.disabled=false}});return b}
function blocked(t,status,message='Disponible quand la grille sera terminée.'){const b=button(t,()=>status.textContent=message);b.className='share-disabled';b.setAttribute('aria-disabled','true');return b}
function close(){if(dialog?.open)dialog.close()}
function open(t){close();const d=node('dialog');dialog=d;d.className='grid-share-dialog';d.append(node('h2',t));const area=node('div');d.append(area,button('Fermer',()=>d.close()));d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null;adapter.timer()});document.body.append(d);d.showModal();adapter.timer();return area}
const link=r=>window.CogitGrillesPartagees.link(r.id);
function showLink(r,warning=''){
 const area=open('Partager la campagne'),input=node('input');input.type='text';input.readOnly=true;input.value=link(r);input.setAttribute('aria-label','Lien de partage');
 const status=statusNode();const copy=async value=>{try{await navigator.clipboard.writeText(value);status.textContent='Copié.'}catch{input.focus();input.select();status.textContent='Lien sélectionné : utilise Copier.'}};
 area.append(node('p',r.name+' · '+r.ids.length+' grilles · '+(r.mode==='normal'?'Normal':'Expert')),input,button('Copier le lien',()=>copy(input.value)),button('Copier le lien avec instructions',()=>copy(adapter.message(input.value,r.name))),status);
 if(warning){const w=node('p',warning);w.className='share-pending';area.append(w)}
}
async function share(c){
 const area=open('Partager la campagne'),status=statusNode();status.textContent='Préparation du lien…';area.append(status);
 try{
  let d=definition(c);if(!d)throw Error('Définition de campagne introuvable.');
  if(!matches(d.shareRef,d)){
   const r={id:crypto.randomUUID(),role:'sent',name:d.name.trim(),ids:adapter.ids(d),mode:d.gameMode||'expert',negative:!!d.negative};
   if(!validRef(r))throw Error('Définition de campagne incompatible.');
   d=adapter.attach(d.id,r);
  }
  const r=d.shareRef;
  await publish(r);
  let warning='';
  for(const run of runsFor(d)){
   if(!run.results.length)continue;
   try{await submitRun(run,r);if(isComplete(run,r))await submitSummary(run,r)}catch(e){warning='Lien disponible. Certains résultats restent non transmis : '+e.message;break}
  }
  work();
  if(area.isConnected)showLink(r,warning);
 }catch(e){status.textContent='Partage indisponible : '+e.message;area.append(button('Réessayer',()=>share(c)))}
}
function scope(c){const store=adapter.store(),d=definition(c,store);if(!d||!matches(d.shareRef,d))return null;const all=runsFor(d,store);return {d,ref:d.shareRef,runs:c.definitionId?all.filter(x=>x.id===c.id):all}}
const clock=ms=>{if(!number(ms))return '—';const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
const completeThrough=(c,ref,i)=>c.results.length>i&&c.results.slice(0,i+1).every((r,j)=>!!payload(c,r,j,ref));
function canCompare(s,i){return s.runs.some(c=>completeThrough(c,s.ref,i))}
async function showStep(s,i,target){
 target.replaceChildren(node('p','Chargement des résultats…'));
 try{
  const cur=scope(s.c);if(!cur||!canCompare(cur,i))throw Error('Disponible quand la grille sera terminée.');
  const selected=cur.runs.find(c=>completeThrough(c,cur.ref,i));
  await submitRun(selected,cur.ref,i+1);
  const reply=await API.compareStep(cur.ref.id,i+1);
  if(!reply.available){target.replaceChildren(node('p','Disponible quand la grille sera terminée.'));return}
  const own=API.playerId(),rows=reply.results||[],wrap=node('div');wrap.className='grid-share-table';
  const table=node('table'),head=node('thead'),hr=node('tr');
  for(const label of ['Joueur','Résultat','Temps de jeu','Erreurs','Aides','Temps écoulé'])hr.append(node('th',label));
  head.append(hr);table.append(head);const tbody=node('tbody');
  for(const r of rows.slice().sort((a,b)=>a.finished_at.localeCompare(b.finished_at))){
   const tr=node('tr');if(r.player_id===own)tr.className='my-share-result';
   for(const v of [r.pseudo||(r.player_id===own?'Moi':'Joueur'),({won:'Gagné',lost:'Perdu',abandoned:'Abandonné'}[r.status]||r.status),clock(r.play_time_ms),String(r.errors),String(r.aids),clock(r.wall_time_ms)])tr.append(node('td',v));tbody.append(tr);
  }
  table.append(tbody);wrap.append(table);target.replaceChildren(node('h3','Grille '+(i+1)+' · '+window.CDLGridName(cur.ref.ids[i])),wrap);
  if(!rows.some(r=>r.player_id!==own))target.append(node('p','Aucun autre résultat pour le moment.'));
  const status=statusNode();target.append(busyButton('Actualiser',()=>showStep(s,i,target),status),status);
 }catch(e){target.replaceChildren(node('p','Comparaison indisponible : '+e.message));const status=statusNode();target.append(busyButton('Réessayer',()=>showStep(s,i,target),status),status)}
}
function canSummary(s){return s.runs.some(c=>!!summaryPayload(c,s.ref))}
async function showSummary(s,target){
 target.replaceChildren(node('p','Chargement du bilan…'));
 try{
  const cur=scope(s.c);if(!cur||!canSummary(cur))throw Error('Disponible quand la campagne sera terminée.');
  const completed=cur.runs.filter(c=>summaryPayload(c,cur.ref));
  for(const run of completed)await submitSummary(run,cur.ref);
  const reply=await API.compareCampaign(cur.ref.id);
  if(!reply.available){target.replaceChildren(node('p','Disponible quand la campagne sera terminée.'));return}
  const own=API.playerId(),rows=reply.results||[],wrap=node('div');wrap.className='grid-share-table';
  const table=node('table'),head=node('thead'),hr=node('tr');
  for(const label of ['Joueur','Relances','Erreurs','Aides','Temps de jeu total','Temps écoulé total'])hr.append(node('th',label));
  head.append(hr);table.append(head);const tbody=node('tbody');
  for(const r of rows.slice().sort((a,b)=>a.finished_at.localeCompare(b.finished_at))){
   const tr=node('tr');if(r.player_id===own)tr.className='my-share-result';
   for(const v of [r.pseudo||(r.player_id===own?'Moi':'Joueur'),String(r.restarts),String(r.errors),String(r.aids),clock(r.play_time_ms),clock(r.wall_time_ms)])tr.append(node('td',v));tbody.append(tr);
  }
  table.append(tbody);wrap.append(table);target.replaceChildren(node('h3','Bilan campagne'),wrap);
  if(!rows.some(r=>r.player_id!==own))target.append(node('p','Aucun autre bilan de campagne pour le moment.'));
  const status=statusNode();target.append(busyButton('Actualiser',()=>showSummary(s,target),status),status);
 }catch(e){target.replaceChildren(node('p','Bilan indisponible : '+e.message));const status=statusNode();target.append(busyButton('Réessayer',()=>showSummary(s,target),status),status)}
}
function compare(c,initial=null){
 const s=scope(c);if(!s)return;
 s.c=c;const area=open('Résultats de la campagne '+s.ref.name),controls=node('div'),target=node('div'),status=statusNode();controls.className='campaign-share-steps';
 const buttons=[];
 const choose=i=>{buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));const slot=node('div');target.replaceChildren(slot);status.textContent='';if(i===s.ref.ids.length)showSummary(s,slot);else showStep(s,i,slot)};
 s.ref.ids.forEach((id,i)=>{
  const title='Grille '+(i+1)+' · '+window.CDLGridName(id);
  const done=s.runs.some(c=>c.results.length>i);
  const b=canCompare(s,i)?button(title,()=>choose(i)):done?button(title,()=>status.textContent='Données historiques insuffisantes pour comparer cette grille.'):blocked(title,status);
  buttons.push(b);controls.append(b);
 });
 const summaryIndex=s.ref.ids.length;
 const full=s.runs.some(c=>isComplete(c,s.ref));
 const summaryButton=canSummary(s)?button('Bilan campagne',()=>choose(summaryIndex)):blocked('Bilan campagne',status,full?'Données historiques insuffisantes pour le bilan.':'Disponible quand la campagne sera terminée.');
 buttons.push(summaryButton);controls.append(summaryButton);
 area.append(controls,status,target);
 const latest=s.ref.ids.reduce((n,_,i)=>canCompare(s,i)?i:n,-1);
 if(canSummary(s))choose(summaryIndex);else if(initial!==null&&canCompare(s,initial))choose(initial);else if(latest>=0)choose(latest);else status.textContent='Disponible quand la grille sera terminée.';
}
function actions(c,short=false){
 const el=node('div');el.className='campaign-share-actions';const s=scope(c),status=statusNode();
 el.append(button(s?(short?'Lien':'Lien de partage'):(short?'Partager':'Partager la campagne'),()=>share(c)));
 if(s){
  const done=s.runs.some(x=>x.results.length);
  el.append(done?button(short?'Comparer':'Comparer les résultats',()=>compare(c,c.definitionId?c.index:null)):blocked(short?'Comparer':'Comparer les résultats',status));
  if(s.runs.some(x=>pending(x,s.ref))){status.textContent=s.runs.some(x=>missingData(x,s.ref))?'Certaines données historiques sont insuffisantes.':'Résultat en attente de transmission.';status.className='share-pending'}
 }
 el.append(status);return el;
}
function work(){
 if(!adapter)return;const target=document.getElementById('campaign-share-actions');if(!target)return;
 const c=adapter.current();target.hidden=!c;if(!c){target.replaceChildren();delete target.dataset.key;return}
 const s=scope(c),token=JSON.stringify([c.id,c.index,c.results.length,s?.ref,s?.runs.map(x=>pending(x,s.ref))]);
 if(target.dataset.key===token&&target.children.length)return;target.dataset.key=token;target.replaceChildren(actions(c));
}
function fromDefinition(d){
 if(!d||d.type!=='campaign')throw Error('Ce lien ne correspond pas à une campagne.');
 const r={id:d.share_id,role:d.sender_id===API.playerId()?'sent':'received',name:d.name,ids:d.grid_ids,mode:d.mode,negative:d.negative_enabled};
 if(!validRef(r))throw Error('Définition de campagne invalide.');
 return r;
}
async function importId(id,definition=null){
 const d=definition||(await API.info(id)).definition,r=fromDefinition(d);
 if(r.id!==id)throw Error('Identifiant de partage incompatible.');
 const entry=adapter.importRef(r);
 adapter.showImported(entry);return entry;
}
function init(a){adapter=a;window.addEventListener('online',flush);window.addEventListener('focus',flush);setInterval(flush,60000);work();flush()}
window.CogitCampagnesPartagees={validRef,matches,runMatches,validMeta,historicalMeta,enrich,payload,summaryPayload,join,flush,actions,work,importId,init,dialogOpen:()=>!!dialog?.open};
})();
