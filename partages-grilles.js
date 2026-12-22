(()=>{'use strict';
const API=window.CogitPartages;
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const GRID=/^(2x3|3x2|3x3|3x4|4x3|4x4|4x5|5x4|5x5|5x6)-[0-9]{4,8}$/;
const goodId=x=>typeof x==='string'&&UUID.test(x);
const validRef=x=>!!x&&goodId(x.id)&&['sent','received'].includes(x.role)&&typeof x.negative==='boolean';
const isWin=g=>g?.outcome==='won';
const eligible=g=>!!g&&g.gameMode==='individual'&&GRID.test(g.libraryGridId||'')&&goodId(g.id)&&['won','lost','abandoned'].includes(g.outcome)&&Number.isSafeInteger(g.timeMs)&&g.timeMs>0&&Number.isSafeInteger(g.elapsedTotalMs)&&g.elapsedTotalMs>=0&&Number.isSafeInteger(g.errors)&&g.errors>=0&&Number.isSafeInteger(g.aids)&&g.aids>=0&&Number.isFinite(Date.parse(g.date));
const payload=g=>({share_id:g.gridShare.id,run_id:g.id,game_id:g.id,step:1,grid_id:g.libraryGridId,status:g.outcome,errors:g.errors,aids:g.aids,play_time_ms:g.timeMs,wall_time_ms:Math.max(g.timeMs,g.elapsedTotalMs),finished_at:new Date(g.date).toISOString()});
const gridName=id=>window.CDLGridName(id);
const baseURL=()=>new URL('./',location.href);
function link(id){if(!goodId(id))throw Error('Identifiant de partage invalide.');const u=baseURL();u.searchParams.set('partage',id);return u.href}
function parseLink(text){
  text=String(text||'').trim();if(goodId(text))return text;
  const found=text.match(/https?:\/\/[^\s]+/);if(!found)throw Error('Colle le lien de la grille partagée.');
  const u=new URL(found[0]),base=baseURL();
  if(u.origin!==base.origin||![base.pathname,base.pathname+'index.html'].includes(u.pathname))throw Error('Lien Cogiku d’un autre environnement.');
  const id=u.searchParams.get('partage');if(!goodId(id))throw Error('Ce lien ne correspond pas à une grille partagée.');return id;
}
function makeRef(id,negative){if(!goodId(id))throw Error('Identifiant de partie incompatible.');return {id,role:'sent',negative:!!negative}}
let adapter=null,dialog=null,flushing=false;
const sending=new Map(),storage=()=>window.CogitProfiles.storage;
const ACK='cogiku_grid_share_ack_v1';
function ackKey(g){return API.playerId()+':'+g.gridShare.id+':'+g.id}
function readAck(){try{return JSON.parse(storage().getItem(ACK)||'{}')||{}}catch{return {}}}
function acknowledged(g){try{return !!readAck()[ackKey(g)]}catch{return false}}
function acknowledge(g){const a=readAck();a[ackKey(g)]=Date.now();try{storage().setItem(ACK,JSON.stringify(a))}catch(e){console.warn('Confirmation de partage non mémorisée',e)}}
async function loadGrid(id){
  if(!GRID.test(id))throw Error('Identifiant de grille invalide.');
  const response=await fetch('./grilles/'+id.split('-')[0]+'.json?v=2.6.2-test1');
  if(!response.ok)throw Error('Bibliothèque de grilles indisponible.');
  const data=await response.json(),g=data.grids?.find(x=>x.id===id);
  if(!g||!Array.isArray(g.solution)||!g.clues)throw Error('Grille introuvable dans la bibliothèque.');
  return g;
}
const negativeOf=g=>Object.values(g.clues).some(c=>c.negative===true);
async function publish(ref,gridId,runId){
  if(!validRef(ref)||!GRID.test(gridId)||!goodId(runId))throw Error('Référence de partage invalide.');
  if(ref.role==='sent')await API.create({share_id:ref.id,type:'grid',name:gridName(gridId),grid_ids:[gridId],mode:'individual',negative_enabled:ref.negative});
  await API.join({share_id:ref.id,run_id:runId});
}
function submit(g){
  if(!eligible(g)||!validRef(g.gridShare))return Promise.reject(Error('Résultat de partage incomplet.'));
  const key=ackKey(g);if(acknowledged(g))return Promise.resolve();
  if(sending.has(key))return sending.get(key);
  const promise=(async()=>{await publish(g.gridShare,g.libraryGridId,g.id);await API.finishStep(payload(g));acknowledge(g)})().finally(()=>sending.delete(key));
  sending.set(key,promise);return promise;
}
async function flush(){
  if(!adapter||flushing||!navigator.onLine)return;
  flushing=true;try{
    for(const g of adapter.games().filter(g=>eligible(g)&&validRef(g.gridShare)&&!acknowledged(g)).slice(0,10)){
      try{await submit(g)}catch(e){console.warn('Résultat de partage en attente',e.message);break}
    }
  }finally{flushing=false;work()}
}
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function button(text,fn){const b=node('button',text);b.type='button';b.onclick=fn;return b}
function blocked(label,status){const b=button(label,()=>{status.textContent='Disponible quand la grille sera terminée.'});b.classList.add('share-disabled');b.setAttribute('aria-disabled','true');return b}
function close(){if(dialog?.open)dialog.close()}
function open(title){
  close();const d=node('dialog');dialog=d;d.className='grid-share-dialog';d.append(node('h2',title));
  const content=node('div');d.append(content);d.append(button('Fermer',()=>d.close()));
  d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null;adapter?.timer()});
  document.body.append(d);d.showModal();adapter?.timer();return content;
}
function asyncButton(label,action,status){const b=button(label,async()=>{b.disabled=true;status.textContent='Chargement…';try{await action()}catch(e){status.textContent=e.message||String(e);if(!status.isConnected)alert(status.textContent)}finally{b.disabled=false}});return b}
function linkDialog(ref){
  const area=open('Partager la grille'),input=node('input');input.type='text';input.readOnly=true;input.value=link(ref.id);input.setAttribute('aria-label','Lien de partage');
  const status=node('p','');status.setAttribute('role','status');
  const copy=async (text)=>{try{await navigator.clipboard.writeText(text);status.textContent='Copié.'}catch{input.focus();input.select();status.textContent='Lien sélectionné : utilise Copier.'}};
  area.append(input,button('Copier le lien',()=>copy(input.value)),button('Copier le lien avec instructions',()=>copy('Cogiku — grille partagée\n\n'+input.value+'\n\nSi tu utilises déjà Cogiku installé, copie le lien puis ouvre « Grilles partagées » et importe-le.')),status);
}
const fmt=ms=>{if(!Number.isFinite(ms))return '—';const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
async function compare(g,area=null){
  if(!eligible(g)||!isWin(g)||!validRef(g.gridShare))throw Error('Disponible quand la grille sera terminée.');
  const target=area||open('Résultats de la grille '+gridName(g.libraryGridId));target.replaceChildren(node('p','Chargement des résultats…'));
  try{
    await submit(g);const reply=await API.compareStep(g.gridShare.id,1);
    if(!reply.available){target.replaceChildren(node('p','Disponible quand la grille sera terminée.'));return}
    const rows=reply.results||[],own=API.playerId();
    const wrap=node('div');wrap.className='grid-share-table';
    const table=node('table'),head=node('thead'),hr=node('tr');
    for(const label of ['Joueur','Résultat','Temps de jeu','Erreurs','Aides','Temps écoulé'])hr.append(node('th',label));
    head.append(hr);table.append(head);const tbody=node('tbody');
    for(const r of rows.slice().sort((a,b)=>a.finished_at.localeCompare(b.finished_at))){
      const tr=node('tr');if(r.player_id===own)tr.classList.add('my-share-result');
      for(const value of [r.pseudo|| (r.player_id===own?'Moi':'Joueur'),({won:'Gagné',lost:'Perdu',abandoned:'Abandonné'}[r.status]||r.status),fmt(r.play_time_ms),String(r.errors),String(r.aids),fmt(r.wall_time_ms)])tr.append(node('td',value));
      tbody.append(tr);
    }
    table.append(tbody);wrap.append(table);target.replaceChildren(wrap);
    if(!rows.some(r=>r.player_id!==own))target.append(node('p','Aucun autre résultat pour le moment.'));
    const status=node('p','');target.append(asyncButton('Actualiser',()=>compare(g,target),status),status);
  }catch(e){target.replaceChildren(node('p','Comparaison indisponible : '+e.message));const status=node('p','');target.append(asyncButton('Réessayer',()=>compare(g,target),status),status)}
}
function historicButtons(g,cell){
  if(!eligible(g)||(!isWin(g)&&!validRef(g.gridShare)))return;
  const actions=node('div');actions.className='history-share-buttons';
  const status=node('span');status.className='muted';
  const share=asyncButton(validRef(g.gridShare)?'Lien':'Partager',async()=>{
    let latest=adapter.games().find(x=>x.id===g.id)||g,ref=latest.gridShare;
    if(!validRef(ref)){
      const library=await loadGrid(latest.libraryGridId);ref=makeRef(latest.id,negativeOf(library));
      latest=adapter.attachHistory(latest.id,ref);
    }
    await submit(latest);linkDialog(ref);
  },status);
  actions.append(share);
  if(validRef(g.gridShare))actions.append(isWin(g)?button('Comparer',()=>compare(g)):blocked('Comparer',status));
  actions.append(status);cell.append(actions);
}
function work(){
  const target=document.getElementById('grid-share-actions');if(!target||!adapter)return;const cur=adapter.current();
  target.hidden=!cur||!GRID.test(cur.gridId||'')||cur.campaign||cur.mode!=='jeu'||(cur.lost&&!validRef(cur.ref));if(target.hidden){target.replaceChildren();return;}
  const finalGame=validRef(cur.ref)&&(cur.won||cur.lost)?adapter.games().find(g=>g.id===cur.runId):null;
  const pending=!!finalGame&&!acknowledged(finalGame);
  const token=JSON.stringify([cur.runId,cur.ref,cur.won,cur.lost,pending]);if(target.dataset.key===token&&target.children.length)return;target.dataset.key=token;target.replaceChildren();
  const status=node('p',pending?'Résultat en attente de transmission.':'');status.className=pending?'share-pending':'muted';status.setAttribute('role','status');
  target.append(button(validRef(cur.ref)?'Lien de partage':'Partager la grille',()=>{
    const area=open('Partager la grille'),info=node('p','Préparation du lien…');area.append(info);
    (async()=>{
      try{
        let current=adapter.current();if(!current||current.campaign||current.gridId!==cur.gridId||current.runId!==cur.runId)throw Error('La grille a changé.');
        let ref=current.ref;
        if(!validRef(ref)){ref=makeRef(current.runId,current.negative);current=adapter.attachCurrent(ref);}
        if(current.won||current.lost){const g=adapter.games().find(x=>x.id===current.runId);if(!g)throw Error('Résultat local indisponible.');await submit(g);}
        else await publish(ref,current.gridId,current.runId);
        work();if(area.isConnected)linkDialog(ref);
      }catch(e){if(area.isConnected)info.textContent='Partage indisponible : '+e.message;work();}
    })();
  }));
  if(validRef(cur.ref))target.append(cur.won?button('Comparer les résultats',()=>{const g=adapter.games().find(x=>x.id===cur.runId);if(g)compare(g);else status.textContent='Résultat local indisponible.'}):blocked('Comparer les résultats',status));
  target.append(status);
}
function clearIncoming(id){const u=new URL(location.href);if(u.searchParams.get('partage')===id){u.searchParams.delete('partage');history.replaceState(null,'',u.pathname+u.search+u.hash)}}
async function preview(id,definition=null){
  const area=open('Partage Cogiku');area.append(node('p','Chargement…'));
  try{
    const d=definition||(await API.info(id)).definition;
    if(d?.type==='campaign'&&window.CogitCampagnesPartagees){if(!area.isConnected)return;if(dialog?.firstElementChild)dialog.firstElementChild.textContent='Campagne partagée';area.replaceChildren(node('p',d.name||'Campagne'));await window.CogitCampagnesPartagees.importId(id,d);clearIncoming(id);close();return;}
    if(!d||d.type!=='grid'||d.mode!=='individual'||d.grid_ids?.length!==1||!GRID.test(d.grid_ids[0]))throw Error('Ce partage n’est pas une grille individuelle.');
    if(dialog?.firstElementChild)dialog.firstElementChild.textContent='Grille partagée';
    const gid=d.grid_ids[0],grid=await loadGrid(gid);
    if(negativeOf(grid)!==d.negative_enabled)throw Error('Configuration des indices incompatible.');
    const saved=adapter.saves().find(s=>s.data.gridShare?.id===id&&s.data.libraryGridId===gid);
    const games=adapter.games().filter(g=>g.gridShare?.id===id&&g.libraryGridId===gid&&eligible(g));
    const win=games.find(isWin),status=node('p','');status.setAttribute('role','status');
    area.replaceChildren(node('h3','Grille '+gridName(gid)),node('p',(d.sender_pseudo?'Partagée par '+d.sender_pseudo+' · ':'')+grid.cols+'×'+grid.rows+' · '+(d.negative_enabled?'Avec indices négatifs':'Sans indices négatifs')));
    const ref={id,role:d.sender_id===API.playerId()?'sent':'received',negative:d.negative_enabled};
    if(saved)area.append(button('Reprendre',()=>{close();clearIncoming(id);adapter.resume(saved)}));
    else area.append(asyncButton(games.length?'Rejouer':'Jouer',async()=>{const run=crypto.randomUUID();await API.join({share_id:id,run_id:run});close();clearIncoming(id);adapter.start(grid,ref,run)},status));
    area.append(win?button('Comparer les résultats',()=>compare(win)):blocked('Comparer les résultats',status),button('Copier le lien',()=>linkDialog(ref)),status);
  }catch(e){area.replaceChildren(node('p','Impossible d’ouvrir le partage : '+e.message));const status=node('p','');area.append(asyncButton('Réessayer',()=>preview(id),status),status)}
}
function menu(){
  const area=open('Grilles partagées');
  const input=node('input');input.type='text';input.placeholder='Lien de partage Cogiku';input.setAttribute('aria-label','Lien de partage');const status=node('p','');status.setAttribute('role','status');
  area.append(input,asyncButton('Importer un lien',async()=>preview(parseLink(input.value)),status),status);
  const entries=new Map();
  for(const g of adapter.games().filter(g=>eligible(g)&&validRef(g.gridShare)).sort((a,b)=>b.date.localeCompare(a.date))){
    if(!entries.has(g.gridShare.id))entries.set(g.gridShare.id,{ref:g.gridShare,gridId:g.libraryGridId,win:null,game:g});
    if(isWin(g)&&!entries.get(g.gridShare.id).win)entries.get(g.gridShare.id).win=g;
  }
  for(const s of adapter.saves().filter(s=>validRef(s.data.gridShare)))if(!entries.has(s.data.gridShare.id))entries.set(s.data.gridShare.id,{ref:s.data.gridShare,gridId:s.data.libraryGridId,save:s});
  if(!entries.size){area.append(node('p','Aucun partage enregistré.'));return;}
  for(const [id,e] of entries){
    const row=node('section');row.className='grid-share-row';row.append(node('strong','Grille '+gridName(e.gridId)),node('p',e.ref.role==='sent'?'Envoyée':'Reçue'));
    row.append(button('Ouvrir',()=>preview(id)),e.win?button('Comparer',()=>compare(e.win)):blocked('Comparer',status));area.append(row);
  }
}
async function openNotification(id){
 if(!goodId(id))throw Error('Partage invalide.');
 const win=adapter.games().find(g=>g.gridShare?.id===id&&validRef(g.gridShare)&&eligible(g)&&isWin(g));
 if(win)return compare(win);
 return preview(id);
}
function init(a){adapter=a;document.getElementById('home-grid-shares').onclick=menu;window.addEventListener('online',flush);window.addEventListener('focus',flush);setInterval(flush,60000);work();flush();}
window.CogitGrillesPartagees={validRef,eligible,makeRef,payload,parseLink,link,negativeOf,historicButtons,work,init,flush,preview,openNotification,onResult:g=>{if(validRef(g.gridShare))flush()},dialogOpen:()=>!!dialog?.open};
})();
