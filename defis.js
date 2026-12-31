(()=>{'use strict';
const API=window.CogitPartages,KEY='cogiku_daily_menu_v1';
let ready=false,actor=null,data=null,inflight=null,scheduled=null,lastPoll=0,dialog=null,view='history',joining=false,revision=0,sending=null,selectedDate=null,returnView='history',rankState=null,rankSeq=0;
let homeRankTask=null,homeRankAt=0,deferredDialog=null,historyVerified=false,homeBusy=false,homeError='',busyLabel='Défi du jour';
let rankComparison=false;const rankCache=new Map(),finishSnapshots=new Map();let simulationConfirmed=false;
const $=id=>document.getElementById(id);
const node=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const button=(t,fn)=>{const b=node('button',t);b.type='button';b.onclick=fn;return b};
const localDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const labelDate=date=>date.split('-').reverse().join('/');
function currentIdentity(){
 let id=null;try{id=API.dailyIdentity()}catch{}
 if(id!==actor){
  window.CogitFirebaseTest?.reset();window.CogitDailyGame?.resetPreload?.();actor=id;historyVerified=false;homeRankAt=0;homeRankTask=null;data=null;inflight=null;lastPoll=0;revision++;rankCache.clear();finishSnapshots.clear();simulationConfirmed=false;homeError='';
  if(dialog?.open)dialog.close();
  if(id)try{const saved=JSON.parse(window.CogitProfiles.storage.getItem(KEY)||'null');if(saved?.identity===id&&valid(saved.data))data=withLocal(saved.data)}catch{}
 }
 return id;
}
function valid(r){
 if(r?.definition?.aid_penalty_ms!=null)try{window.CogitDailyGame.aidPenalty(r.definition)}catch{return false;}
 return !!r&&r.definition&&/^\d{4}-\d{2}-\d{2}$/.test(r.definition.date)&&r.definition.mode==='normal'&&r.definition.duration_ms===1200000&&[15000,20000,30000].includes(r.definition.error_penalty_ms)&&Array.isArray(r.definition.grid_ids)&&r.definition.grid_ids.length===7&&Array.isArray(r.participations)&&(r.simulation_date==null||r.simulation_date===r.definition.date);
}
function withLocal(r){
 if(!r)return r;
 let runs=[];try{runs=window.CogitDailyGame.entries().filter(c=>c.daily?.identity===actor)}catch{}
 const own=r.participations.map(p=>{const c=runs.find(x=>x.id===p.run_id);if(!c||p.status==='finished')return p;if(c.daily.result)return {...p,status:'finished',result:c.daily.result,pending:!c.daily.sent};if(c.daily.begun)return {...p,status:'in_progress'};return p});
 return {...r,participations:own,participation:own.find(p=>p.date===r.definition.date)||null};
}
function save(r){data=withLocal(r);try{window.CogitProfiles.storage.setItem(KEY,JSON.stringify({identity:actor,data}))}catch{}}
function primeFirebase(){
 try{if(actor&&data?.firebase_config&&navigator.onLine)void window.CogitFirebaseTest?.prime?.(actor,data.firebase_config);}catch{}
}
function warmFirebase(date=null,force=false){
 const id=actor,config=data?.firebase_config;
 if(!id||!config||!navigator.onLine)return;
 const dates=date?[date]:data.participations.filter(p=>finished(p)&&p.result&&!p.pending).map(p=>p.date).sort().reverse().slice(0,1);
 if(dates.length)void window.CogitFirebaseTest?.warm(id,config,dates,force);
}
function simulationLabel(){
 if(!data?.simulation_date||data.simulation_date<=localDate())return '';
 return simulationConfirmed?'Simulation TEST : '+labelDate(data.simulation_date):'Vérification de la date de simulation…';
}
function today(){
 const date=data?.definition?.date,real=localDate();
 if(date===real)return data;
 if(simulationConfirmed&&data?.simulation_date===date&&date>real)return data;
 return null;
}
function finished(p){return !!p&&['finished','completed','timed_out','abandoned'].includes(p.status)}
function statusLabel(p){
 if(finished(p))return p.pending?'Défi terminé · résultat en attente d’envoi':'Défi terminé';
 if(p&&!p.allowed_here)return 'Défi réservé sur un autre appareil';
 if(p)return 'Défi en cours';
 return '';
}
function rankPosition(result,date){
 const rows=result?.ranking;
 if(result?.date!==date||!Array.isArray(rows)||result.total!==rows.length||result.total<1)return '';
 const mine=rows.filter(x=>x.mine===true);
 if(mine.length!==1||!Number.isInteger(mine[0].rank)||mine[0].rank<1||mine[0].rank>result.total)return '';
 return (mine[0].rank===1?'1er':mine[0].rank+'e')+' sur '+result.total;
}
function dailyButtonLabel(p){
 const pos=finished(p)&&!p.pending?rankPosition(rankCache.get(p.date),p.date):'';
 return 'Défi du jour'+(pos?' · '+pos:p?.allowed_here&&p.status==='in_progress'?' (continuer)':'');
}
function renderFinishPosition(date){
 const el=$('daily-finish-position');if(!el||el.dataset.date!==date)return;
 const pos=rankPosition(rankCache.get(date),date);
 el.textContent=pos?'Classement actuel : '+pos:'Classement en attente de confirmation…';
}
async function refreshHomeRank(force=false){
 const id=actor,t=today(),p=t?.participation,date=p?.date;
 if(!home()||!navigator.onLine||!id||!finished(p)||!p.result||p.pending||homeRankTask)return;
 if(!force&&Date.now()-homeRankAt<60000)return;
 homeRankAt=Date.now();
 const task=(async()=>{
  let r=null;try{r=await window.CogitFirebaseTest?.read(date,id,p.result)}catch{}
  if(actor!==id)return;
  if(!r){r=await API.dailyRanking(date);if(actor!==id)return;warmFirebase(date,true);}
  if(rankPosition(r,date)){rankCache.set(date,r);renderHome();renderFinishPosition(date);}
 })().catch(()=>{}).finally(()=>{if(homeRankTask===task)homeRankTask=null;});
 homeRankTask=task;
}

function renderHome(){
 const b=$('home-daily'),h=$('home-daily-history'),s=$('home-daily-status');if(!b||!h||!s)return;
 const t=today(),p=t?.participation;
 b.disabled=homeBusy||!!p&&(finished(p)||!p.allowed_here);
 const loading=homeBusy||(!b.disabled&&home()&&navigator.onLine&&(
  (!t&&!!actor&&(scheduled!==null||!!inflight))||
  (needsPreload(t)&&window.CogitDailyGame?.preloadStatus?.(t.definition)==='pending')
 ));
 b.setAttribute('aria-busy',String(loading));
 const label=$('home-daily-label'),hourglass=$('home-daily-hourglass'),caption=homeBusy?busyLabel:dailyButtonLabel(p);
 if(label&&hourglass){if(label.textContent!==caption)label.textContent=caption;hourglass.hidden=!loading;}
 else b.textContent=caption+(loading?' ⏳':'');
 // Conserver l'état du bouton pendant toute la préparation, sans exposer
 // les différentes phases ni faire apparaître d'autres commandes.
 s.textContent=[simulationLabel(),...(homeBusy?[]:[statusLabel(p),homeError])].filter(Boolean).join(' · ');s.hidden=!s.textContent;
 if(!homeBusy)h.hidden=!data?.participations?.length;
 // Ne jamais déduire une absence de participation d'un cache vide ou d'une erreur réseau.
 const invite=$('home-daily-invite');
 if(invite){
  let local=false;try{local=window.CogitDailyGame.entries().some(c=>c.daily?.identity===actor)}catch{}
  invite.hidden=!(historyVerified&&!!actor&&!!t&&navigator.onLine&&!homeBusy&&!b.disabled&&!local&&data.participations.length===0);
 }
}
function home(){return document.body.classList.contains('screen-home')&&!document.hidden}
function needsPreload(t){
 const p=t?.participation;
 if(!t||p&&(p.status!=='registered'||!p.allowed_here))return false;
 try{return !(p?.run_id&&window.CogitDailyGame?.get(p.run_id));}catch{return false;}
}
function preloadToday(){
 if(!home()||!navigator.onLine||!actor)return;
 const t=today(),G=window.CogitDailyGame;
 if(!needsPreload(t)||!G?.preloadGrids)return;
 try{
  if(G.preloadStatus?.(t.definition)==='ready'||G.preloadStatus?.(t.definition)==='pending')return;
  // Le cache des sept grilles reste indépendant de toute participation.
  const loading=G.preloadGrids(t.definition);
  renderHome();
  void loading.then(renderHome,renderHome);
 }catch{renderHome();}
}

function refresh(force=false){
 const id=currentIdentity();renderHome();
 if(!ready||!id||!navigator.onLine||!home())return Promise.resolve();
 preloadToday();
 if(scheduled!==null){clearTimeout(scheduled);scheduled=null;}
 if(inflight){renderHome();return inflight;}
 if(data?.firebase_config)warmFirebase();
 if(!force&&lastPoll&&Date.now()-lastPoll<60000&&today()){void refreshHomeRank();return Promise.resolve();}
 lastPoll=Date.now();const rev=revision;
 const task=(async()=>{const r=await API.dailyMy();if(currentIdentity()!==id||rev!==revision)return;if(!valid(r))throw Error('Défi indisponible.');simulationConfirmed=true;save(r);historyVerified=true;preloadToday();renderHome();renderDialog();warmFirebase();flush();void refreshHomeRank()})().catch(e=>{if(task===inflight)lastPoll=0;throw e}).finally(()=>{if(task===inflight){inflight=null;renderHome();}});
 inflight=task;renderHome();return task;
}
function schedule(){
 if(!ready)return;currentIdentity();
 if(homeBusy||!home()||!navigator.onLine||scheduled!==null){renderHome();return;}
 scheduled=setTimeout(()=>{
  scheduled=null;const blocking=document.querySelector('dialog[open]');
  if(!homeBusy&&!blocking){refresh().catch(e=>console.warn('Défi journalier',e.message));return;}
  if(blocking&&deferredDialog!==blocking){deferredDialog=blocking;blocking.addEventListener('close',()=>{if(deferredDialog===blocking)deferredDialog=null;schedule()},{once:true});}
  renderHome();
 },350);
 preloadToday();renderHome();
}
// Seule l'action explicite depuis l'accueil autorise une nouvelle participation.
// Le sablier couvre la découverte, l'inscription, les grilles et le début confirmé.
async function startToday(){
 if(joining||homeBusy||dialog?.open||!home())return;
 const id=currentIdentity(),screen=$('home-screen');
 if(!id){homeError='Profil non authentifié.';renderHome();return;}
 const check=()=>{if(currentIdentity()!==id||!document.body.classList.contains('screen-home'))throw Error('Démarrage interrompu.');};
 busyLabel=dailyButtonLabel(today()?.participation);homeError='';joining=true;homeBusy=true;
 // Éviter qu'un autre jeu ou une autre page soit ouvert pendant le démarrage.
 // Le sablier reste visible ; le verrou est retiré même si une requête échoue.
 const wasInert=screen?.inert===true;if(screen)screen.inert=true;
 renderHome();
 try{
  if(!today()){
   if(!navigator.onLine)throw Error('Connexion Internet nécessaire pour découvrir le défi du jour.');
   await refresh(true);check();
  }
  const t=today();if(!t)throw Error('Défi indisponible. Réessaie dans quelques instants.');
  preloadToday();
  let p=t.participation;
  if(finished(p)||p&&!p.allowed_here)return;
  if(!p){
   if(!navigator.onLine)throw Error('Connexion Internet nécessaire pour commencer le défi.');
   const date=t.definition.date,r=await API.dailyJoin(date);check();
   revision++;p=r.participation;
   const items=[p,...(data?.participations||[]).filter(x=>x.date!==date)];
   save({...data,definition:data?.definition||t.definition,participations:items});
   p=data.participations.find(x=>x.date===date);
   if(finished(p)||!p?.allowed_here)return;
  }
  check();primeFirebase();await window.CDLDailyLaunch(p,()=>{},check);
 }catch(e){
  if(currentIdentity()===id&&document.body.classList.contains('screen-home')){
   homeError=e.message||'Démarrage impossible. Réessaie.';
   if(navigator.onLine)refresh(true).catch(()=>{});
  }
 }finally{
  joining=false;homeBusy=false;if(screen)screen.inert=wasInert;renderHome();
 }
}
function localChanged(){currentIdentity();if(data)save(data);renderHome();renderDialog();}
function started(id){primeFirebase();if(!data)return;const items=data.participations.map(p=>p.run_id===id?{...p,status:'in_progress'}:p);save({...data,participations:items});renderHome()}
async function ensureFinishPosition(id,date,attempt=0){
 if(currentIdentity()!==id)return;
 // L'accusé de réception peut avoir déjà rempli rankCache. Dans ce cas
 // actualiser l'écran, sans lecture supplémentaire ni retour prématuré.
 if(rankPosition(rankCache.get(date),date)){renderFinishPosition(date);renderHome();return;}
 if(!navigator.onLine)return;
 try{
  const result=await API.dailyRanking(date);
  if(currentIdentity()!==id)return;
  if(!rankPosition(result,date))throw Error('Classement non confirmé');
  rankCache.set(date,result);renderFinishPosition(date);renderHome();warmFirebase(date);
 }catch{
  // Deux reprises bornées si la fenêtre de fin est toujours affichée.
  if(attempt<2&&currentIdentity()===id&&$('daily-finish-position')?.dataset.date===date)
   setTimeout(()=>{if($('daily-finish-position')?.dataset.date===date&&currentIdentity()===id)void ensureFinishPosition(id,date,attempt+1);},8000);
 }
}
function rememberFinishRanking(date,r){
 const snap=r.finish_ranking;if(!Array.isArray(snap?.ranking))return;const own=snap.ranking.filter(x=>x.mine===true);
 const fields=['reason','completed_grids','filled_cells','total_cells','play_time_ms','errors','aids','effective_time_ms','score'];
 if(!snap||snap.date!==date||snap.ranking_version!=='2.6.4 TEST 1'||!Array.isArray(snap.ranking)||snap.total!==snap.ranking.length||own?.length!==1||!fields.every(k=>own[0][k]===r.result?.[k]))return;
 const result={...snap,source:'Fin du défi',published_at:Date.now()};
 finishSnapshots.set(date,{result,until:Date.now()+60000});
 rankCache.set(date,result);homeRankAt=Date.now();renderFinishPosition(date);
 if(finishSnapshots.size>12)finishSnapshots.delete(finishSnapshots.keys().next().value);
 if(rankCache.size>12)rankCache.delete(rankCache.keys().next().value);
}
async function optionalFinishToken(id){
 try{return await window.CogitFirebaseTest?.finishToken?.(id)||null;}catch{return null;}
}
function acceptFinishGrant(id,date,r,proof){
 try{return !!window.CogitFirebaseTest?.acceptFinishGrant?.(id,date,r.firebase_finish_grant,proof);}catch{return false;}
}
function flush(){
 if(sending||!navigator.onLine||!currentIdentity())return sending||Promise.resolve();
 let pending;try{pending=window.CogitDailyGame.entries().filter(c=>c.daily?.identity===actor&&c.daily.result&&!c.daily.sent)}catch{return Promise.resolve()}
 if(!pending.length)return Promise.resolve();
 const id=actor;
 sending=(async()=>{for(const c of pending){if(currentIdentity()!==id)return;try{const grid_details=window.CogitDailyGame.details?.(c);
    const date=c.daily.date;
    const proof=await optionalFinishToken(id);
    if(currentIdentity()!==id)return;
    const r=await API.dailyFinish({date,run_id:c.id,result:c.daily.result,...(grid_details?{grid_details}:{}),...(proof?.token?{firebase_id_token:proof.token}:{})});
    if(currentIdentity()!==id)return;
    rankCache.delete(date);window.CogitFirebaseTest?.invalidate(date);
    const granted=acceptFinishGrant(id,date,r,proof);
    rememberFinishRanking(date,r);
    c.daily.sent=true;c.daily.serverResult=r.result;if(Array.isArray(r.result.grid_details))c.daily.detailSent=true;window.CogitDailyGame.put(c);if(data){const items=data.participations.map(p=>p.run_id===c.id?{...p,status:'finished',result:r.result,pending:false}:p);save({...data,participations:items});}renderHome();renderDialog();void ensureFinishPosition(id,date);if(!granted)warmFirebase(date)}catch(e){console.warn('Envoi du défi en attente',e.message)}}})().finally(()=>{sending=null});return sending;
}
async function recoverGridDetails(id,date){
 try{
  const G=window.CogitDailyGame,c=G.entries().find(x=>x.daily?.identity===id&&x.daily.date===date&&x.daily.result&&x.daily.sent&&!x.daily.detailSent);
  const grid_details=G.details?.(c);if(!grid_details||currentIdentity()!==id)return;
  const proof=await optionalFinishToken(id);if(currentIdentity()!==id)return;
  const r=await API.dailyFinish({date,run_id:c.id,result:c.daily.result,grid_details,...(proof?.token?{firebase_id_token:proof.token}:{})});
  if(currentIdentity()!==id)return;
  if(Array.isArray(r.result?.grid_details)){rankCache.delete(date);window.CogitFirebaseTest?.invalidate(date);c.daily.detailSent=true;c.daily.serverResult=r.result;G.put(c);rememberFinishRanking(date,r);if(!acceptFinishGrant(id,date,r,proof))warmFirebase(date)}
 }catch(e){console.warn('Détail du défi non récupéré',e.message)}
}
function launch(p){
 const d=dialog,status=d?.querySelector('.daily-status');
 if(joining)return;joining=true;primeFirebase();const progress=t=>{if(status&&dialog===d)status.textContent=t};progress(p.status==='registered'?'Chargement des grilles…':'Reprise du défi…');
 window.CDLDailyLaunch(p,progress).then(()=>{if(dialog===d)d?.close()}).catch(e=>{if(status)status.textContent=e.message;else alert(e.message)}).finally(()=>{joining=false});
}
function rule(p){const error_penalty_ms=p.definition?.error_penalty_ms??p.error_penalty_ms??15000;return {error_penalty_ms,aid_penalty_ms:p.definition?.aid_penalty_ms??p.aid_penalty_ms??(error_penalty_ms===20000?10000:0),duration_ms:p.definition?.duration_ms??1200000}}
function penalties(p){return window.CogitDailyGame.penalties(p.result,rule(p))}
function duration(ms){if(!Number.isFinite(ms))return '—';const sec=Math.floor(Math.max(0,ms)/1000);return String(Math.floor(sec/60)).padStart(2,'0')+"'"+String(sec%60).padStart(2,'0')+'"'}
function effective(p){const r=p.result;return r.effective_time_ms??Math.min(1200000,r.play_time_ms+penalties(p))}
function describeResult(p){const r=p.result;if(!r)return '';return 'Score : '+window.CogitDailyGame.score(r,rule(p))+' pts / '+duration(effective(p))}
function ownResult(date){
 const p=data?.participations?.find(x=>x.date===date&&finished(x)&&x.result);
 if(p)return p;
 try{const c=window.CogitDailyGame.entries().find(x=>x.daily?.identity===actor&&x.daily.date===date&&x.daily.result);if(c)return {date,status:'finished',run_id:c.id,allowed_here:true,result:c.daily.serverResult||c.daily.result,error_penalty_ms:c.daily.error_penalty_ms,aid_penalty_ms:c.daily.aid_penalty_ms,pending:!c.daily.sent}}catch{}
 return null;
}
function table(headers,rows){
 const wrap=node('div');wrap.className='records-table';const t=node('table'),head=node('thead'),h=node('tr'),body=node('tbody');
 for(const label of headers)h.append(node('th',label));head.append(h);t.append(head,body);
 for(const row of rows){const tr=node('tr');if(row.mine)tr.className='daily-rank-own';if(row.score)tr.className='daily-score-total';if(row.final)tr.className='daily-time-total';for(const val of row.values)tr.append(node('td',String(val??'—')));body.append(tr)}
 wrap.append(t);return wrap;
}
function progress(r){return r.total_cells?Math.round(100*r.filled_cells/r.total_cells)+' %':'—'}
function renderDetails(body,p){
 if(!p){body.append(node('p','Détails disponibles après avoir terminé le défi.'));return;}
 const r=p.result;
 const summary=table(['Performance','Résultat'],[
 {values:['Grilles terminées',r.completed_grids+' / 7']},{values:['Grille suivante',progress(r)]},{values:['Aides',r.aids]},{values:['Erreurs',r.errors]},{values:['Pénalités',duration(penalties(p))]},{values:['Temps de jeu',duration(r.play_time_ms)]},{values:['Temps final',duration(effective(p))],final:true},{values:['Score',window.CogitDailyGame.score(r,rule(p))+' pts'],score:true}
 ]);summary.classList.add('daily-performance');body.append(summary);
 let c;try{c=p.run_id&&window.CogitDailyGame.get(p.run_id)}catch{}
 if(!c?.daily?.result||c.daily.identity!==actor||!Array.isArray(c.results)){body.append(node('p','Le détail grille par grille est disponible sur l’appareil utilisé pour ce défi.'));return;}
 const sums=k=>c.results.reduce((n,x)=>n+(x[k]||0),0),rows=c.results.map((x,i)=>({values:[i+1,'Terminée',duration(x.time),x.errors||0,x.aids||0]}));
 if(r.completed_grids<7){
  const time=Math.max(0,r.play_time_ms-sums('time')),errors=Math.max(0,r.errors-sums('errors')),aids=Math.max(0,r.aids-sums('aids'));
  if(time||errors||aids||r.filled_cells||c.current)rows.push({values:[r.completed_grids+1,progress(r),duration(time),errors,aids]});
 }
 if(rows.length){body.append(node('h3','Grille par grille'),table(['Grille','Progression','Temps de jeu','Erreurs','Aides'],rows));}
}
function selectResult(which,date){
 rankComparison=false;rankSeq++;selectedDate=date;returnView='history';view=which;rankState=null;renderDialog();if(which==='ranking')loadRanking();
}
function back(){rankSeq++;view=returnView;selectedDate=null;rankState=null;renderDialog()}
function resultActions(row,p){
 if(!p.result)return;
 const actions=node('div');actions.className='daily-result-actions';
 actions.append(button('Détails',()=>selectResult('details',p.date)),button('Classement',()=>selectResult('ranking',p.date)));row.append(actions);
}
async function loadRanking(forceSheets=false){
 const id=currentIdentity(),date=selectedDate,d=dialog,seq=++rankSeq;
 const active=()=>dialog===d&&d?.open&&currentIdentity()===id&&selectedDate===date&&view==='ranking'&&seq===rankSeq;
 if(!active())return;
 if(!ownResult(date)){rankState={error:'Classement disponible après avoir terminé le défi.'};renderDialog();return;}
 const cached=rankCache.get(date);
 rankState={loading:true,...(cached?{result:cached}:{})};renderDialog();
 if(!navigator.onLine){rankState=cached?{result:cached,offline:true}:{error:'Connexion Internet nécessaire pour obtenir le classement.'};renderDialog();return;}
 try{
  await flush();if(!active())return;await recoverGridDetails(id,date);if(!active())return;
  const own=ownResult(date);
  const recent=finishSnapshots.get(date);
  finishSnapshots.delete(date);
  const fromFinish=!forceSheets&&recent?.until>Date.now()?recent.result:null;
  if(fromFinish){rankState={result:fromFinish,loading:true};renderDialog();}
  let r=null;
  if(!forceSheets&&!own?.pending)try{r=await window.CogitFirebaseTest?.read(date,id,own?.result);}catch{}
  if(!active())return;
  if(!r&&fromFinish){r=fromFinish;warmFirebase(date);}
  if(!r){
   const t=performance.now();
   r=await API.dailyRanking(date);if(!active())return;
   r={...r,source:'Apps Script',read_ms:Math.round(performance.now()-t)};
   warmFirebase(date,true);
  }
  rankCache.delete(date);rankCache.set(date,r);if(rankCache.size>12)rankCache.delete(rankCache.keys().next().value);
  rankState={result:r};renderHome();renderFinishPosition(date);
 }catch(e){if(!active())return;rankCache.delete(date);rankState={error:e.message}}
 if(active())renderDialog();
}
function rankScoreTime(r,d){return window.CogitDailyGame.score(r,d)+' pts / '+duration(r.effective_time_ms)}
function comparison(body,r){
 const caption=node('p','Temps de jeu · erreurs / aides');caption.className='daily-comparison-legend';body.append(caption);
 const wrap=node('div');wrap.className='records-table daily-comparison';const t=node('table'),head=node('thead'),h=node('tr'),tb=node('tbody');
 h.append(node('th','Grille'));
 for(const p of r.ranking){const th=node('th',p.pseudo);if(p.mine)th.className='daily-comparison-own';h.append(th);}
 head.append(h);t.append(head,tb);
 let missing=false;
 for(let i=0;i<7;i++){
  const tr=node('tr');tr.append(node('th',String(i+1)));
  const completed=r.ranking.filter(p=>p.completed_grids>i&&p.grid_details?.[i]).map(p=>p.grid_details[i].time_ms);
  const best=completed.length?Math.min(...completed):Infinity;
  for(const p of r.ranking){
   const td=node('td');if(p.mine)td.className='daily-comparison-own';
   const g=p.grid_details?.[i],partial=p.completed_grids===i&&p.completed_grids<7;
   if(g){
    const time=node('strong',duration(g.time_ms));if(p.completed_grids>i&&g.time_ms===best)time.className='daily-comparison-best';
    const meta=node('div');meta.className='daily-comparison-meta';
    const errors=node('span',String(g.errors)),aids=node('span',String(g.aids));
    if(g.errors>0)errors.className='daily-comparison-errors';
    if(g.aids>0)aids.className='daily-comparison-aids';
    const values=g.errors>0?node('span'):meta;
    if(values!==meta)values.className='criteria-warning';
    values.append(errors,document.createTextNode(' / '),aids);
    if(values!==meta)meta.append(values);
    if(partial&&p.total_cells){const pct=node('span',' ('+Math.round(100*p.filled_cells/p.total_cells)+'%)');pct.className='daily-comparison-pct';meta.append(pct);}
    td.append(time,meta);
   }else if(!Array.isArray(p.grid_details)&&(p.completed_grids>i||partial)){td.textContent='n.d.';missing=true;}
   else td.textContent='—';
   tr.append(td);
  }tb.append(tr);
 }
 const score=node('tr');score.className='daily-comparison-score';score.append(node('th','Score'));
 for(const p of r.ranking){const td=node('td',window.CogitDailyGame.score(p,r));if(p.mine)td.className='daily-comparison-own';score.append(td);}
 tb.append(score);wrap.append(t);body.append(wrap);
 if(missing){const note=node('p','n.d. : détail non disponible. Pour un ancien défi, le joueur peut ouvrir son classement sur l’appareil d’origine pour transmettre le détail conservé.');note.className='daily-comparison-legend';body.append(note);}
}
function renderRanking(body){
 if(!rankState||rankState.loading&&!rankState.result){body.append(node('p',ownResult(selectedDate)?.pending?'Enregistrement du résultat…':'Chargement du classement…'));return;}
 if(rankState.error){body.append(node('p',rankState.error),button('Réessayer',()=>loadRanking()));return;}
 const r=rankState.result;body.append(node('p',r.total+' joueur(s) classé(s)'));const reload=button('Actualiser',()=>loadRanking());reload.disabled=!!rankState.loading;const controls=node('div');controls.className='daily-ranking-controls';controls.append(reload,button(rankComparison?'Classement':'Comparaison par grille',()=>{rankComparison=!rankComparison;renderDialog()}));body.append(controls);if(rankState.loading||rankState.offline)body.append(node('p',rankState.loading?'Actualisation du dernier classement consulté…':'Dernier classement consulté · hors connexion'));
 if(window.CogitFirebaseTest?.available()&&navigator.onLine&&!rankState.loading&&!rankState.offline){
   controls.append(button('Vérifier sur Sheets',()=>loadRanking(true)));
   const source=r.source==='Firebase'?'Firebase · '+r.read_ms+' ms · synchronisé à '+new Date(r.published_at).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris'}):r.source==='Fin du défi'?'Classement reçu avec le résultat · aucune lecture supplémentaire':'Apps Script · '+(r.read_ms??'—')+' ms · préparation ou secours';
   const status=node('p',source);status.className='daily-comparison-legend';body.append(status);
 }
 if(rankComparison){comparison(body,r);return;}
 body.append(table(['Rang','Joueur','Score / temps final','Temps de jeu','Pénalités','Aides'],r.ranking.map(x=>({mine:x.mine,values:[x.rank,x.pseudo,rankScoreTime(x,r),duration(x.play_time_ms),duration(window.CogitDailyGame.penalties(x,r)),x.aids]}))));
}
function continuationAction(row,p){
 if(!p.allowed_here||!p.run_id||!p.result||p.result.reason==='completed')return;
 const G=window.CogitDailyGame,source=G.get?.(p.run_id);
 if(!source?.daily?.result||source.daily.identity!==actor)return;
 const c=G.continuation(p.run_id);
 if(c?.end&&c.dailyContinuation.published){row.append(node('p',c.dailyContinuation.outcome==='completed'?'Campagne terminée · dans Mes campagnes':'Poursuite abandonnée'));return;}
 const label=c?.end?'Enregistrer':c?'Reprendre':'Poursuivre';
 row.append(button(label,async()=>{if(joining)return;joining=true;const d=dialog;try{await window.CDLDailyContinue(p.run_id);if(dialog===d)d.close();}catch(e){if(dialog===d)d.querySelector('.daily-status').textContent=e.message;}finally{joining=false;}}));
}
function renderDialog(){
 if(!dialog?.open)return;
 const body=dialog.querySelector('.daily-content');if(!body)return;body.replaceChildren();
 dialog.className='grid-share-dialog'+(view==='history'||view==='ranking'&&rankComparison?' daily-history-dialog':'');
 const banner=dialog.querySelector('.daily-simulation');if(banner){banner.textContent=simulationLabel();banner.hidden=!banner.textContent;}
 const title=dialog.querySelector('.daily-title');if(title)title.textContent=view==='history'?'Mes défis':view==='details'?'Détails du défi du '+labelDate(selectedDate):view==='ranking'?(rankComparison?'Comparaison du ':'Classement du ')+labelDate(selectedDate):'Mes défis';
 if(view==='details'||view==='ranking'){body.append(button('← Mes défis',back));if(view==='details')renderDetails(body,ownResult(selectedDate));else renderRanking(body);return;}
 if(view==='history'){
  const items=data?.participations||[];
  if(!items.length){body.append(node('p','Aucun défi commencé.'));return;}
  for(const p of items){
   const row=node('div');row.className='daily-test-row';
   const heading=node('div');heading.className='daily-history-heading';heading.append(node('strong',labelDate(p.date)));
   const actions=node('div');actions.className='daily-history-actions';
   const status=node('p',statusLabel(p)||'Inscription enregistrée');status.hidden=finished(p)&&!!p.result&&!p.pending;
   if(finished(p)){if(p.result){const score=node('span',rankScoreTime({...p.result,effective_time_ms:effective(p)},rule(p)));score.className='daily-history-score';heading.append(score);}resultActions(actions,p);continuationAction(actions,p);}
   else if(p.allowed_here)actions.append(button(p.status==='registered'?'Commencer':'Reprendre',()=>launch(p)));
   row.append(heading);if(!status.hidden)row.append(status);if(actions.childElementCount)row.append(actions);body.append(row);
  }
  return;
 }

}
function open(which,date=null){
 currentIdentity();if(dialog?.open||homeBusy)return;rankComparison=false;view=which;selectedDate=date;returnView='history';rankState=null;rankSeq++;
 const d=node('dialog');dialog=d;d.className='grid-share-dialog';
 const title=node('h2');title.className='daily-title';const banner=node('p','');banner.className='daily-simulation';banner.hidden=true;d.append(title,banner);
 const body=node('div');body.className='daily-content';const status=node('p','');status.className='daily-status';status.setAttribute('role','status');
 const close=button('Fermer',()=>d.close());d.append(body,status,close);
 document.body.append(d);d.addEventListener('close',()=>{d.remove();if(dialog===d){dialog=null;rankSeq++}});d.showModal();renderDialog();if(which==='ranking')loadRanking();
 if(navigator.onLine&&which!=='ranking')refresh(false).catch(e=>{if(dialog===d)status.textContent=e.message;});
}
function init(){
 if(ready)return;ready=true;
 $('home-daily').onclick=startToday;$('home-daily-history').onclick=()=>open('history');
 for(const e of ['focus','online'])window.addEventListener(e,()=>{schedule();flush()});window.addEventListener('offline',renderHome);document.addEventListener('visibilitychange',schedule);
 setInterval(schedule,60000);schedule();
}
async function recordsDocument(method){
 const id=currentIdentity();if(!id||!navigator.onLine)return null;
 if(!data?.firebase_config&&home())try{await refresh(true)}catch{}
 if(currentIdentity()!==id||!data?.firebase_config)return null;
 return window.CogitFirebaseTest?.[method]?.(id,data.firebase_config);
}
const recordsFixture=()=>recordsDocument("recordsFixture");
const recordsSnapshot=()=>recordsDocument("recordsSnapshot");
window.CogitDaily={isBusy:()=>!!sending||joining||!!inflight||homeBusy,position:date=>rankPosition(rankCache.get(date),date),init,onHome:schedule,refresh,localChanged,started,flush,showRanking:date=>open('ranking',date),dialogOpen:()=>!!dialog?.open,recordsFixture,recordsSnapshot};
})();
