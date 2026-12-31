/* Cogiku V2.7.0 TEST 3C.1 — classements confirmés Firebase TEST + SIM. */
(()=>{'use strict';
const GROUPS=[['2x3','3x2'],['3x3'],['3x4','4x3'],['4x4'],['4x5','5x4'],['5x5'],['5x6']];
const PERIODS=[['7','7 jours'],['30','30 jours'],['12m','12 mois'],['all','Toujours']];
const SCENARIOS=[
 ['best','1er personnel et communauté'],
 ['middle','Au milieu du Top 10 personnel'],
 ['personal','Top 10 personnel uniquement'],
 ['community','Top 50 communauté uniquement'],
 ['none','Aucun nouveau record']
];
const DAY=86400000, MINE='local-test-profile', FIXTURE_VERSION='records-test-v1';
const category=format=>GROUPS.find(g=>g.includes(format))?.[0]||null;
const label=format=>GROUPS.find(g=>g[0]===format)?.join(' / ').replaceAll('x','×')||'';
function fixtureRows(){
 const rows=[];
 for(let c=0;c<GROUPS.length;c++)for(let i=0;i<84;i++){
  // Pseudos fictifs, formats principaux, répétitions et plusieurs périodes.
  rows.push([GROUPS[c][0],i+1,1+i%12,(i*17)%420,(35+13*c+i*(3+c))*1000,1+(i%19===0?1:0),i%13===0?1:0,i%9===0?1:0]);
 }
 return {version:FIXTURE_VERSION,rows};
}
function decodeFixture(payload,now){
 if(typeof payload==='string')payload=JSON.parse(payload);
 const expected=fixtureRows();
 if(payload?.version!==expected.version||JSON.stringify(payload.rows)!==JSON.stringify(expected.rows))throw Error('Document de démonstration incorrect.');
 return expected.rows.map(([format,grid,p,days,timeMs,attempt,aids,errors])=>({
  id:'fixture-'+format+'-'+grid,gridId:format+'-'+String(grid).padStart(4,'0'),format,
  player:'fixture-'+p,pseudo:'Test '+String(p).padStart(2,'0'),timeMs,attempt,aids,errors,date:now-days*DAY,mine:false
 }));
}
function personalRows(games,attempts,pseudo,renumber=id=>id){
 const out=[];
 for(const g of games){
  const gridId=renumber(g.libraryGridId),date=Date.parse(g.date),attempt=attempts.get(g.id);
  if(g.outcome!==undefined&&g.outcome!=='won')continue;
  if(g.gameMode&&g.gameMode!=='individual'&&!g.dailyDate)continue;
  if(typeof gridId!=='string'||!/^\d+x\d+-\d{4,}$/.test(gridId)||gridId.split('-')[0]!==g.format||!category(g.format))continue;
  // Ne pas inventer les critères inconnus des anciennes données.
  if(![g.timeMs,attempt,g.aids,g.errors].every(Number.isSafeInteger)||g.timeMs<=0||attempt<1||g.aids<0||g.errors<0||!Number.isFinite(date)||typeof g.id!=='string'||!g.id)continue;
  out.push({id:g.id,gridId,format:g.format,player:MINE,pseudo:pseudo||'Moi',timeMs:g.timeMs,attempt,aids:g.aids,errors:g.errors,date,mine:true});
 }
 return out;
}
function cutoff(period,now){
 if(period==='all')return -Infinity;
 if(period==='7'||period==='30')return now-Number(period)*DAY;
 if(period==='12m'){
  const d=new Date(now),day=d.getUTCDate();d.setUTCDate(1);d.setUTCFullYear(d.getUTCFullYear()-1);
  const max=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  d.setUTCDate(Math.min(day,max));return +d;
 }
 throw Error('Période inconnue.');
}
function compare(a,b){
 return a.attempt-b.attempt||a.aids-b.aids||a.errors-b.errors||a.timeMs-b.timeMs||a.date-b.date||a.player.localeCompare(b.player)||a.id.localeCompare(b.id);
}
function rank(rows,format,period,now){
 const begin=cutoff(period,now),seen=new Set(),best=[];
 for(const r of rows.filter(r=>category(r.format)===format&&r.date>=begin&&r.date<=now).sort(compare)){
  const key=JSON.stringify([r.player,r.gridId]);if(seen.has(key))continue;seen.add(key);best.push(r);
 }
 return best.map((r,i)=>({...r,rank:i+1}));
}
function model(own,others,format,period,now){
 const community=rank([...own,...others],format,period,now);
 const personal=community.filter(r=>r.mine).slice(0,10).map((r,i)=>({...r,personalRank:i+1}));
 return {personal,community,top50:community.slice(0,50)};
}
function window10(top50,focus){
 if(top50.length<=10)return top50;
 const row=top50.findIndex(r=>r.mine&&r.id===focus);
 const start=row<0?0:Math.min(Math.max(0,row-5),top50.length-10);
 return top50.slice(start,start+10);
}
function qualifying(own,others,ids,now){
 const selected=new Set(ids),found=[];
 for(const [format] of GROUPS){
  const m=model(own,others,format,'all',now);
  for(const r of m.community){
   if(r.mine&&selected.has(r.id)&&(r.rank<=50||m.personal.some(p=>p.id===r.id)))found.push({format,id:r.id});
  }
 }
 return found;
}
// Simulations en mémoire uniquement : les scores sont évalués par le même
// comparateur et le même modèle que les classements et les annonces réelles.
function simulation(own,others,format,scenario,now,pseudo='Moi'){
 const actual=own.filter(r=>category(r.format)===format);
 const used=new Set(actual.map(r=>r.gridId));let n=1;
 const nextGrid=()=>{let gridId;do{gridId=format+'-'+String(n++).padStart(4,'0')}while(used.has(gridId));used.add(gridId);return gridId};
 const row=(id,gridId,score)=>({id,gridId,format,player:MINE,pseudo,timeMs:score.timeMs,attempt:score.attempt,aids:score.aids,errors:score.errors,date:now-1,mine:true});
 const gridId=nextGrid(),id='preview-record';
 function choose(base){
  const ranked=rank([...base,...others],format,'all',now);
  const ownRanked=ranked.filter(r=>r.mine),candidates=new Map();
  function add(attempt,aids,errors,timeMs){
   if(![attempt,aids,errors,timeMs].every(Number.isSafeInteger)||attempt<1||aids<0||errors<0||timeMs<1)return;
   const r=row(id,gridId,{attempt,aids,errors,timeMs});candidates.set([attempt,aids,errors,timeMs].join('/'),r);
  }
  add(1,0,0,15000);add(1,0,0,1);
  for(const r of ranked){
   for(const dt of [-1000,-1,0,1,1000])add(r.attempt,r.aids,r.errors,r.timeMs+dt);
  }
  const maxAttempt=ranked.reduce((n,r)=>Math.max(n,r.attempt),1);
  add(maxAttempt+1,0,0,60000);
  let best=null,fitness=Infinity;
  for(const r of candidates.values()){
   const pr=1+ownRanked.filter(x=>compare(x,r)<0).length;
   const cr=1+ranked.filter(x=>compare(x,r)<0).length;
   let cost=Infinity;
   if(scenario==='best'&&pr===1&&cr===1)cost=Math.abs(r.timeMs-15000);
   if(scenario==='middle'&&pr>=2&&pr<=10)cost=100000*Math.abs(pr-7)+(cr>50?10000:0)+Math.abs(cr-25);
   if(scenario==='personal'&&pr<=10&&cr>50)cost=100000*Math.abs(pr-10)+Math.abs(cr-65);
   if(scenario==='community'&&pr>10&&cr<=50)cost=100000*Math.abs(pr-11)+Math.abs(cr-35);
   if(scenario==='none'&&pr>10&&cr>50)cost=100000*Math.abs(pr-11)+Math.abs(cr-75);
   // À rang égal, préférer un temps rond pour que la différence soit lisible.
   if(Number.isFinite(cost))cost+=r.timeMs%1000===0?0:0.1;
   if(cost<fitness){fitness=cost;best=r}
  }
  if(!best)return null;
  const m=model([...base,best],others,format,'all',now);
  const personalRank=m.personal.find(r=>r.id===id)?.personalRank||null;
  const communityRank=m.community.find(r=>r.mine&&r.id===id)?.rank||null;
  const qualified=qualifying([...base,best],others,[id],now).length>0;
  return {candidate:best,personalRank,communityRank,qualified};
 }
 let result=choose(actual);
 if(result)return {...result,base:null,synthetic:false};
 // Certaines configurations sont mathématiquement impossibles avec
 // l'historique réel (ex. moins de dix grilles distinctes pour le Top 50 seul).
 // Un historique de remplacement, explicitement fictif, permet quand même
 // de couvrir tous les cas de test. Il ne sort jamais de la boîte de dialogue.
 const base=[];
 for(let i=0;i<12;i++){
  const fast=scenario!=='personal'||i<9;
  base.push(row('preview-base-'+i,nextGrid(),{attempt:fast?1:3,aids:0,errors:0,timeMs:fast?(5+i)*1000:(60+i)*1000}));
 }
 result=choose(base);
 return result?{...result,base,synthetic:true}:null;
}
const hashOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function decodeSnapshot(payload){
 const data=typeof payload==='string'?JSON.parse(payload):payload;
 if(data?.version!=='records-real-test-v1'||!Number.isSafeInteger(data.generatedAt)||data.generatedAt<=0||!data.periods)throw Error('Snapshot TEST invalide.');
 const validRow=(r,format,total)=>r&&hashOK(r.id)&&hashOK(r.playerKey)&&typeof r.pseudo==='string'&&r.pseudo.length>0&&typeof r.gridId==='string'&&/^\d+x\d+-\d{4,}$/.test(r.gridId)&&category(r.gridId.split('-')[0])===format&&[r.rank,r.attempt,r.aids,r.errors,r.timeMs].every(Number.isSafeInteger)&&r.rank>=1&&r.rank<=total&&r.attempt>=1&&r.aids>=0&&r.errors>=0&&r.timeMs>=1;
 for(const [period] of PERIODS)for(const [format] of GROUPS){
  const d=data.periods[period]?.[format];
  if(!d||!Number.isSafeInteger(d.total)||d.total<0||!Array.isArray(d.top50)||d.top50.length!==Math.min(50,d.total)||!d.personal||Array.isArray(d.personal))throw Error('Catégorie TEST invalide.');
  if(!d.top50.every((r,i)=>validRow(r,format,d.total)&&r.rank===i+1))throw Error('Top 50 TEST invalide.');
  for(const [k,rows] of Object.entries(d.personal)){
   if(!hashOK(k)||!Array.isArray(rows)||!rows.length||rows.length>10||!rows.every((r,i)=>validRow(r,format,d.total)&&r.playerKey===k&&(i===0||rows[i-1].rank<r.rank)))throw Error('Top 10 TEST invalide.');
  }
 }
 return data;
}
function serverModel(data,playerKey,format,period){
 const d=data?.periods?.[period]?.[format];
 if(!d)return {personal:[],community:[],top50:[]};
 const top50=d.top50.map(r=>({...r,mine:r.playerKey===playerKey}));
 const personal=(Object.prototype.hasOwnProperty.call(d.personal,playerKey)?d.personal[playerKey]:[]).map((r,i)=>({...r,mine:true,personalRank:i+1}));
 return {personal,community:top50,top50};
}
// Le classement communautaire reste strictement le résultat publié. La
// colonne personnelle réunit aussi les victoires locales jamais partagées.
const scoreCompare=(a,b)=>a.attempt-b.attempt||a.aids-b.aids||a.errors-b.errors||a.timeMs-b.timeMs;
function personalModel(data,playerKey,format,period,local,now){
 const server=serverModel(data,playerKey,format,period);
 const ownBest=rank(local,format,period,now);
 const combined=new Map(server.personal.map(r=>[r.gridId,{...r,published:true}]));
 for(const r of ownBest){
  const known=combined.get(r.gridId);
  // En cas d'égalité, garder la ligne serveur et son rang confirmé.
  if(!known||scoreCompare(r,known)<0)combined.set(r.gridId,{...r,rank:null,published:false});
 }
 const sorted=[...combined.values()].sort((a,b)=>scoreCompare(a,b)||
   (a.published&&b.published?a.rank-b.rank:a.published!==b.published?(a.published?-1:1):
   a.date-b.date||a.id.localeCompare(b.id)));
 return {...server,personal:sorted.slice(0,10).map((r,i)=>({...r,personalRank:i+1}))};
}
const core={GROUPS,PERIODS,SCENARIOS,category,label,fixtureRows,decodeFixture,personalRows,cutoff,compare,rank,model,window10,qualifying,simulation,decodeSnapshot,serverModel,personalModel,confirmed};
if(typeof module!=='undefined'&&module.exports){module.exports=core;return;}
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,action)=>{const b=node('button',text);b.type='button';b.onclick=action;return b};
let hooks,dialog=null,remote=null,loading=null,requestVersion=0,source='local',readMs=null,actor=null,playerKey=null;
let pendingAnnouncements=new Map(),polling=false,lastPoll=0,timer=null;
const state={format:'2x3',period:'all',view:'both',focus:null,announcements:[],current:0,preview:null,simulation:null,scenario:'middle'};
function myRows(){
 const games=hooks.games(),attempts=hooks.attempts(games);
 return personalRows(games,attempts,hooks.pseudo(),hooks.renumber);
}
function otherRows(now){return decodeFixture(fixtureRows(),now)}
function snapshot(){
 const now=Date.now(),own=state.simulation?.base?.slice()||myRows();
 if(state.preview)own.push(state.preview);
 return {now,own,others:otherRows(now)};
}
function time(ms){
 const sec=Math.floor(ms/1000),h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60;
 return (h?h+':':'')+String(m).padStart(2,'0')+"'"+String(s).padStart(2,'0')+'"';
}
function renderTable(rows,personal,focus=state.focus){
 const table=node('table',undefined,'rec-table');
 const head=table.createTHead().insertRow();
 for(const h of ['Rg',personal?'Grille':'Joueur / grille','Jeu'])head.append(node('th',h));
 const body=table.createTBody();
 for(const r of rows){
  const tr=body.insertRow(),highlight=r.mine&&r.id===focus;
  if(highlight){tr.className='rec-new';tr.setAttribute('aria-label','Nouveau record');}
  else if(r.mine&&!personal)tr.className='rec-mine';
  const rankCell=tr.insertCell();rankCell.append(node('strong',String(personal?r.personalRank:r.rank)));
  if(personal)rankCell.append(node('small',Number.isInteger(r.rank)?'('+r.rank+')':'—','rec-community-rank'));
  const name=tr.insertCell();
  if(!personal)name.append(node('strong',r.pseudo,'rec-pseudo'));
  name.append(node('span',hooks.gridName(r.gridId),'rec-grid'));
  const result=tr.insertCell();
  const meta=node('small',undefined,'rec-meta');
  const attempt=node('span',String(r.attempt)),errors=node('span',String(r.errors)),aids=node('span',String(r.aids));
  if(r.attempt!==1)attempt.className='rec-attempt-alert';
  if(r.errors>0)errors.className='rec-errors-alert';
  if(r.aids>0)aids.className='rec-aids-alert';
  const values=r.attempt!==1||r.errors>0?node('span',undefined,'criteria-warning'):meta;
  values.append(attempt,node('span','/'),errors,node('span','/'),aids);
  if(values!==meta)meta.append(values);
  result.append(node('strong',time(r.timeMs),'rec-time'),meta);
 }
 if(!rows.length){const td=body.insertRow().insertCell();td.colSpan=3;td.className='rec-empty';td.textContent='Aucun record.';}
 return table;
}
function switchFocus(n){
 state.current=n;const item=state.announcements[n];state.format=item.format;state.focus=item.id;state.period='all';state.view='both';render();
}
function render(){
 if(!dialog?.open)return;
 if(state.announcements.some(a=>a.profile&&a.profile!==profileIdentity())){state.focus=null;state.announcements=[];state.current=0;}
 if(identity()!==actor){remote=null;playerKey=null;source='local';load(true);}
 const simulated=!!state.simulation;
 const m=simulated?(()=>{const {now,own,others}=snapshot();return model(own,others,state.format,state.period,now)})():personalModel(remote,playerKey,state.format,state.period,myRows(),Date.now());
 const item=state.announcements.find(a=>a.id===state.focus);
 // Le même résultat porte son identifiant local avant publication, puis
 // son identifiant haché dans le classement serveur. Garder la surbrillance.
 const focus=item?.key&&[...m.personal,...m.top50].some(r=>r.mine&&r.id===item.key)?item.key:state.focus;
 const isNew=state.focus!==null;
 const title=state.simulation?'Simulation de record':isNew?'Nouveau record !':'Records de grilles';
 const content=node('div',undefined,'rec-content');
 content.append(node('h2',title,'rec-title'+(isNew?' rec-title-new':'')));
 const banner=node('p',simulated?'SIMULATION · Joueurs fictifs, rangs simulés. Aucune écriture.':'TEST · Records personnels locaux et classements communautaires publiés.','rec-banner');content.append(banner);
 if(state.announcements.length>1){
  const nav=node('div',undefined,'rec-controls');
  const prev=button('←',()=>switchFocus(state.current-1));prev.disabled=state.current===0;
  const next=button('→',()=>switchFocus(state.current+1));next.disabled=state.current===state.announcements.length-1;
  nav.append(prev,node('span','Record '+(state.current+1)+' / '+state.announcements.length),next);content.append(nav);
 }
 const controls=node('div',undefined,'rec-controls'),format=node('select'),period=node('select');
 for(const [f] of GROUPS){const opt=node('option',label(f));opt.value=f;format.append(opt);}
 for(const [p,l] of PERIODS){const opt=node('option',l);opt.value=p;period.append(opt);}
 format.value=state.format;format.setAttribute('aria-label','Format');period.value=state.period;period.setAttribute('aria-label','Période');
 format.onchange=()=>{state.format=format.value;state.focus=null;state.preview=null;state.simulation=null;state.announcements=[];state.view='both';render()};
 period.onchange=()=>{state.period=period.value;state.focus=null;state.preview=null;state.simulation=null;state.announcements=[];state.view='both';render()};
 controls.append(format,period);content.append(controls);
 if(state.simulation){
  const sim=state.simulation;
  content.append(node('p',SCENARIOS.find(([key])=>key===sim.scenario)[1]+
   (sim.synthetic?' · Historique personnel fictif pour ce scénario.':' · Historique personnel actuel.'),
   'rec-simulation-note'));
  if(!sim.qualified)content.append(node('p','Aucun nouveau record : les classements ne s’ouvriraient pas automatiquement après la partie.','rec-simulation-note'));
 }
 if(isNew){
  const community=m.community.find(r=>r.mine&&r.id===focus),personal=m.personal.find(r=>r.id===focus);
  const ranks=[personal?'Personnel : '+personal.personalRank+' / 10':null,community&&community.rank<=50?'Communauté : '+community.rank+' / 50':null].filter(Boolean).join(' · ');
  if(ranks)content.append(node('p',ranks,'rec-ranks'));
  if(!simulated&&item&&!Number.isInteger(personal?.rank)&&!community){
   const note=item.status==='pending'?'Rang communautaire en cours de calcul…':item.status==='private'?'Record personnel non partagé.':item.status==='expired'?'Rang communautaire non confirmé. Consulte Records ultérieurement.':null;
   if(note)content.append(node('p',note,'rec-legend'));
  }
 }
 const legend=node('p','Temps de jeu · tentative / erreurs / aides','rec-legend');content.append(legend);
 const columns=node('div',undefined,'rec-columns'+(state.view==='full'?' rec-full':''));
 if(state.view==='both'){
  const personal=node('section',undefined,'rec-section');personal.append(node('h3','Personnel · 10'),renderTable(m.personal,true,focus));
  columns.append(personal);
 }
 const community=node('section',undefined,'rec-section');
 const shown=state.view==='full'?m.top50:window10(m.top50,focus);
 community.append(node('h3',state.view==='full'?'Communauté · Top 50':shown.length&&shown[0].rank!==1?'Communauté · '+shown[0].rank+'–'+shown.at(-1).rank:'Communauté · 10'),renderTable(shown,false,focus));
 columns.append(community);content.append(columns);
 if(state.view==='both')content.append(node('p','( ) : rang communautaire, même au-delà de 50. — : performance non classée dans la communauté.','rec-legend'));
 const actions=node('div',undefined,'rec-controls');
 actions.append(button(state.view==='full'?'Retour aux deux listes':'Voir le Top 50',()=>{state.view=state.view==='both'?'full':'both';render()}));
 actions.append(button('Actualiser',()=>{load(true);render()}));
 if(!isNew||state.simulation){
  const scenario=node('select',undefined,'rec-scenario');
  scenario.setAttribute('aria-label','Scénario de simulation');
  for(const [key,label] of SCENARIOS){const opt=node('option',label);opt.value=key;scenario.append(opt)}
  scenario.value=state.scenario;scenario.onchange=()=>{state.scenario=scenario.value};
  actions.append(scenario,button('Simuler un record',simulate));
  if(state.simulation)actions.append(button('Quitter la simulation',()=>show(state.format)));
 }
 actions.append(button('Fermer',()=>dialog.close()));content.append(actions);
 const sourceLabel=simulated?'Simulation locale — aucun résultat réel publié':source==='firebase'?'Firebase TEST · '+readMs+' ms':source==='pending'?'Connexion Firebase TEST…':remote?'Firebase indisponible — dernier instantané affiché':'Firebase indisponible — aucun classement communautaire chargé';
 if(!simulated&&remote)content.append(node('p','Classements calculés le '+new Date(remote.generatedAt).toLocaleString('fr-FR')+' · TEST + SIM','rec-legend'));
 content.append(node('p',sourceLabel,'rec-legend'));
 dialog.replaceChildren(content);
 const focusRow=dialog.querySelector('.rec-new');if(state.view==='full'&&focusRow)focusRow.scrollIntoView({block:'nearest'});
}
function identity(){try{return hooks?.identity?.()||null}catch{return null}}
function load(force=false){
 const id=identity();
 if(id!==actor){actor=id;remote=null;playerKey=null;source='local';requestVersion++;loading=null;}
 if(loading||(!force&&remote))return loading;
 if(!id||typeof hooks.fetchSnapshot!=='function')return;
 const v=++requestVersion;source='pending';
 loading=Promise.resolve().then(async()=>{
  const player=hooks.playerId?.();
  if(typeof player!=='string'||!player)throw Error('Profil TEST indisponible.');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('player:'+player));
  const key=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const r=await hooks.fetchSnapshot();
  if(v!==requestVersion||identity()!==id)return;
  if(!r)throw Error('Firebase TEST indisponible.');
  const next=decodeSnapshot(r.payload);
  remote=next;playerKey=key;source='firebase';readMs=Math.max(0,Math.round(r.read_ms||0));
 }).catch(()=>{if(v===requestVersion){source='local'}}).finally(()=>{
  if(v===requestVersion){loading=null;render()}
 });
 return loading;
}
function open(refresh=true){
 if(!dialog){
  dialog=node('dialog',undefined,'rec-dialog');document.body.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();dialog=null;state.preview=null;state.simulation=null;state.focus=null;state.announcements=[]});
  dialog.showModal();
 }
 if(refresh)load(true);render();
}
function show(format=null){
 Object.assign(state,{format:category(format)||state.format,period:'all',view:'both',focus:null,announcements:[],current:0,preview:null,simulation:null});
 open();
}
async function hashId(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function confirmed(data,key,ids){
 if(!data||!key)return [];
 const found=[];
 for(const [format] of GROUPS){
  const m=serverModel(data,key,format,'all');
  const rows=new Map([...m.personal,...m.top50.filter(r=>r.mine)].map(r=>[r.id,r]));
  for(const id of ids)if(rows.has(id))found.push({format,id});
 }
 return found;
}
function profileIdentity(){try{return hooks.profileIdentity?.()||identity()}catch{return null}}
function deliver(){
 if(!pendingAnnouncements.size)return;
 const now=Date.now(),profile=profileIdentity(),id=identity();
 const items=[...pendingAnnouncements.values()].filter(p=>p.profile===profile&&!p.shown&&p.until>=now);
 if(!items.length)return;
 const personal=myRows(),activeRemote=id===actor?remote:null,activeKey=id===actor?playerKey:null;
 const found=items.filter(p=>{
  const m=personalModel(activeRemote,activeKey,p.format,'all',personal,now);
  return m.personal.some(r=>r.id===p.id||(p.key&&r.id===p.key))||
    (p.status==='confirmed'&&m.top50.some(r=>r.mine&&r.id===p.key));
 });
 if(!found.length)return;
 if(dialog?.open){
  // Compléter le même résultat de défi sans rouvrir ni interrompre une
  // consultation manuelle. Une autre annonce attend la fermeture.
  if(!state.announcements.some(a=>a.batch&&a.batch===found[0].batch))return;
  const same=found.filter(p=>state.announcements.some(a=>a.batch===p.batch));
  for(const p of same){p.shown=true;state.announcements.push(p);}
  if(same.length)render();
  return;
 }
 if(!hooks.canAnnounce?.())return;
 for(const p of found)p.shown=true;
 Object.assign(state,{format:found[0].format,period:'all',view:'both',focus:found[0].id,announcements:found,current:0,preview:null,simulation:null});
 open(false);
}
async function announce(ids){
 const profile=profileIdentity(),id=identity(),batch={};
 if(!profile)return false;
 for(const [key,p] of pendingAnnouncements)if(p.profile!==profile||p.until<Date.now())pendingAnnouncements.delete(key);
 const own=new Map(myRows().map(r=>[r.id,r]));
 const shared=!!id&&!!hooks.consent?.();
 let player=null;try{if(shared)player=hooks.playerId?.();}catch{}
 const created=[];
 for(const game of new Set(ids)){
  const r=own.get(game);if(!r||pendingAnnouncements.has(game))continue;
  const p={id:game,format:category(r.format),profile,actor:id,batch,until:Date.now()+5*60000,shown:false,key:null,status:player?'pending':hooks.consent?.()?'expired':'private'};
  pendingAnnouncements.set(game,p);created.push(p);
 }
 // Ne jamais attendre la transmission ou la lecture Firebase pour
 // récompenser un résultat personnel déjà acquis.
 deliver();
 for(const p of created){
  if(p.status!=='pending')continue;
  try{p.key=await hashId('game:'+player+'-'+p.id);}catch{p.status='expired';}
 }
 if(created.length){lastPoll=0;void poll();}
 return created.length>0;
}
async function poll(){
 if(polling||document.hidden||!hooks)return;
 const id=identity(),profile=profileIdentity(),now=Date.now();let changed=false;
 for(const [key,p] of pendingAnnouncements){
  if(p.profile!==profile){pendingAnnouncements.delete(key);continue;}
  if(p.status==='pending'&&(p.actor!==id||!hooks.consent?.())){p.status=hooks.consent?.()?'expired':'private';changed=true;}
  if(p.until<now&&p.status==='pending'){p.status='expired';changed=true;}
 }
 deliver();
 const waiting=()=>[...pendingAnnouncements.values()].filter(p=>p.status==='pending'&&p.key&&p.profile===profile&&p.actor===id&&p.until>=Date.now());
 const cleanup=()=>{const current=profileIdentity();for(const [key,p] of pendingAnnouncements)if(p.profile!==current||p.until<Date.now())pendingAnnouncements.delete(key);};
 if(!id||(!waiting().length&&!dialog?.open)||navigator.onLine===false){cleanup();if(changed)render();return;}
 polling=true;
 try{
  if(waiting().length&&now-lastPoll>=12000){
   lastPoll=now;try{await hooks.send?.()}catch{}
   if(identity()===id&&profileIdentity()===profile)await load(true);
  }else if(!waiting().length&&dialog?.open&&now-lastPoll>=60000){
   lastPoll=now;await load(true);
  }
  if(identity()!==id||profileIdentity()!==profile)return;
  if(source==='firebase'&&hooks.consent?.()){
   const items=waiting(),found=confirmed(remote,playerKey,items.map(p=>p.key));
   for(const p of items)if(found.some(r=>r.id===p.key)){p.status='confirmed';changed=true;}
  }
  deliver();if(changed)render();
 }finally{polling=false;cleanup()}
}
function simulate(){
 const now=Date.now(),format=state.format;
 const sim=simulation(myRows(),otherRows(now),format,state.scenario,now,hooks.pseudo()||'Moi');
 if(!sim){console.warn('Scénario de simulation indisponible');return}
 const id=sim.candidate.id;
 Object.assign(state,{period:'all',view:'both',simulation:{...sim,scenario:state.scenario},
  preview:sim.qualified?sim.candidate:null,focus:sim.qualified?id:null,
  announcements:sim.qualified?[{format,id}]:[],current:0});
 render();
}
function init(h){
 hooks=h;$('home-records').onclick=()=>show();$('stats-records-open').onclick=()=>show();
 if(typeof setInterval==='function'&&!timer)timer=setInterval(()=>void poll(),3000);
}
window.CogikuRecordsTest=Object.freeze({...core,init,show,announce});
})();
