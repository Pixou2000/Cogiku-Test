/* Cogiku V2.7.0 TEST 1. Classements de grilles ; aucune publication de parties.
   La communauté est FICTIVE. Le document Firebase TEST contient uniquement
   ces mêmes données de démonstration ; le profil courant est fusionné localement. */
(()=>{'use strict';
const GROUPS=[['2x3','3x2'],['3x3'],['3x4','4x3'],['4x4'],['4x5','5x4'],['5x5'],['5x6']];
const PERIODS=[['7','7 jours'],['30','30 jours'],['12m','12 mois'],['all','Toujours']];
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
const core={GROUPS,PERIODS,category,label,fixtureRows,decodeFixture,personalRows,cutoff,compare,rank,model,window10,qualifying};
if(typeof module!=='undefined'&&module.exports){module.exports=core;return;}
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,action)=>{const b=node('button',text);b.type='button';b.onclick=action;return b};
let hooks,dialog=null,remote=null,loading=null,requestVersion=0,source='local',readMs=null,actor=null;
const state={format:'2x3',period:'all',view:'both',focus:null,announcements:[],current:0,preview:null};
function myRows(){
 const games=hooks.games(),attempts=hooks.attempts(games);
 return personalRows(games,attempts,hooks.pseudo(),hooks.renumber);
}
function otherRows(now){return decodeFixture(remote||fixtureRows(),now)}
function snapshot(){
 const now=Date.now(),own=myRows();
 if(state.preview)own.push(state.preview);
 return {now,own,others:otherRows(now)};
}
function time(ms){
 const sec=Math.floor(ms/1000),h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60;
 return (h?h+':':'')+String(m).padStart(2,'0')+"'"+String(s).padStart(2,'0')+'"';
}
function renderTable(rows,personal){
 const table=node('table',undefined,'rec-table');
 const head=table.createTHead().insertRow();
 for(const h of ['Rg',personal?'Grille':'Joueur / grille','Jeu'])head.append(node('th',h));
 const body=table.createTBody();
 for(const r of rows){
  const tr=body.insertRow(),highlight=r.mine&&r.id===state.focus;
  if(highlight){tr.className='rec-new';tr.setAttribute('aria-label','Nouveau record');}
  else if(r.mine&&!personal)tr.className='rec-mine';
  const rankCell=tr.insertCell();rankCell.append(node('strong',String(personal?r.personalRank:r.rank)));
  if(personal)rankCell.append(node('small','('+r.rank+')','rec-community-rank'));
  const name=tr.insertCell();
  if(!personal)name.append(node('strong',r.pseudo,'rec-pseudo'));
  name.append(node('span',hooks.gridName(r.gridId),'rec-grid'));
  const result=tr.insertCell();
  result.append(node('strong',time(r.timeMs),'rec-time'),node('small',r.attempt+'/'+r.errors+'/'+r.aids,'rec-meta'));
 }
 if(!rows.length){const td=body.insertRow().insertCell();td.colSpan=3;td.className='rec-empty';td.textContent='Aucun record.';}
 return table;
}
function switchFocus(n){
 state.current=n;const item=state.announcements[n];state.format=item.format;state.focus=item.id;state.period='all';state.view='both';render();
}
function render(){
 if(!dialog?.open)return;
 const {now,own,others}=snapshot(),m=model(own,others,state.format,state.period,now);
 const isNew=state.focus!==null;
 const title=state.preview?'Simulation de record':isNew?'Nouveau record !':'Records de grilles';
 const content=node('div',undefined,'rec-content');
 content.append(node('h2',title,'rec-title'+(isNew?' rec-title-new':'')));
 const banner=node('p','TEST · Joueurs fictifs, rangs simulés. Tes données restent sur cet appareil.','rec-banner');content.append(banner);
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
 format.onchange=()=>{state.format=format.value;state.focus=null;state.preview=null;state.announcements=[];state.view='both';render()};
 period.onchange=()=>{state.period=period.value;state.focus=null;state.preview=null;state.announcements=[];state.view='both';render()};
 controls.append(format,period);content.append(controls);
 if(isNew){
  const community=m.community.find(r=>r.mine&&r.id===state.focus),personal=m.personal.find(r=>r.id===state.focus);
  const ranks=[personal?'Personnel : '+personal.personalRank+' / 10':null,community&&community.rank<=50?'Communauté : '+community.rank+' / 50':null].filter(Boolean).join(' · ');
  if(ranks)content.append(node('p',ranks,'rec-ranks'));
 }
 const legend=node('p','Temps de jeu · tentative / erreurs / aides','rec-legend');content.append(legend);
 const columns=node('div',undefined,'rec-columns'+(state.view==='full'?' rec-full':''));
 if(state.view==='both'){
  const personal=node('section',undefined,'rec-section');personal.append(node('h3','Personnel · 10'),renderTable(m.personal,true));
  columns.append(personal);
 }
 const community=node('section',undefined,'rec-section');
 const shown=state.view==='full'?m.top50:window10(m.top50,state.focus);
 community.append(node('h3',state.view==='full'?'Communauté · Top 50':shown.length&&shown[0].rank!==1?'Communauté · '+shown[0].rank+'–'+shown.at(-1).rank:'Communauté · 10'),renderTable(shown,false));
 columns.append(community);content.append(columns);
 if(state.view==='both')content.append(node('p','( ) : rang communautaire, même au-delà de 50.','rec-legend'));
 const actions=node('div',undefined,'rec-controls');
 actions.append(button(state.view==='full'?'Retour aux deux listes':'Voir le Top 50',()=>{state.view=state.view==='both'?'full':'both';render()}));
 actions.append(button('Actualiser',()=>{load(true);render()}));
 if(!isNew)actions.append(button('Simuler un record',simulate));
 actions.append(button('Fermer',()=>dialog.close()));content.append(actions);
 const sourceLabel=source==='firebase'?'Firebase TEST · '+readMs+' ms':source==='pending'?'Connexion Firebase TEST…':'Démonstration locale (Firebase non vérifié)';
 content.append(node('p',sourceLabel,'rec-legend'));
 dialog.replaceChildren(content);
 const focusRow=dialog.querySelector('.rec-new');if(state.view==='full'&&focusRow)focusRow.scrollIntoView({block:'nearest'});
}
function identity(){return hooks?.identity?.()||null}
function load(force=false){
 const id=identity();
 if(id!==actor){actor=id;remote=null;source='local';requestVersion++;loading=null;}
 if(loading||(!force&&remote))return loading;
 if(typeof hooks.fetchFixture!=='function')return;
 const v=++requestVersion;source='pending';
 loading=Promise.resolve().then(()=>hooks.fetchFixture()).then(r=>{
  if(v!==requestVersion||identity()!==id)return;
  if(!r)throw Error('Firebase TEST indisponible.');
  decodeFixture(r.payload,Date.now());remote=typeof r.payload==='string'?JSON.parse(r.payload):r.payload;
  source='firebase';readMs=Math.max(0,Math.round(r.read_ms||0));
 }).catch(()=>{if(v===requestVersion){remote=null;source='local'}}).finally(()=>{
  if(v===requestVersion){loading=null;render()}
 });
 return loading;
}
function open(){
 if(!dialog){
  dialog=node('dialog',undefined,'rec-dialog');document.body.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();dialog=null;state.preview=null;state.focus=null;state.announcements=[]});
  dialog.showModal();
 }
 load();render();
}
function show(format=null){
 Object.assign(state,{format:category(format)||state.format,period:'all',view:'both',focus:null,announcements:[],current:0,preview:null});
 open();
}
function announce(ids){
 if(!hooks||!ids?.length)return false;
 const now=Date.now(),own=myRows(),found=qualifying(own,otherRows(now),ids,now);
 if(!found.length)return false;
 Object.assign(state,{format:found[0].format,period:'all',view:'both',focus:found[0].id,announcements:found,current:0,preview:null});
 open();return true;
}
function simulate(){
 const now=Date.now(),own=myRows(),id='preview-record',format=state.format;
 const used=new Set(own.map(r=>r.gridId));let n=1;
 while(used.has(format+'-'+String(n).padStart(4,'0')))n++;
 state.preview={id,gridId:format+'-'+String(n).padStart(4,'0'),format,player:MINE,pseudo:hooks.pseudo()||'Moi',timeMs:15000,attempt:1,aids:0,errors:0,date:now-1,mine:true};
 Object.assign(state,{period:'all',view:'both',focus:id,announcements:[{format,id}],current:0});
 render();
}
function init(h){
 hooks=h;$('home-records').onclick=()=>show();$('stats-records-open').onclick=()=>show();
}
window.CogikuRecordsTest=Object.freeze({...core,init,show,announce});
})();
