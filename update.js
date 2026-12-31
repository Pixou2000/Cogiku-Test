/* Cogiku — mise à jour automatique, canal TEST. Aucune écriture de données de jeu. */
(function(root){
'use strict';
const CHANNEL='test',INTERVAL=60000,RETRY=60000,KEY='cogiku_update_test_v1',PARAM='_cogiku_build',ATTEMPT='_cogiku_retry';
function parseManifest(v){
 if(!v||v.channel!==CHANNEL||!Number.isSafeInteger(v.build)||v.build<=0||typeof v.version!=='string'||!v.version.trim()||v.version.length>64)return null;
 return {build:v.build,version:v.version};
}
function allowed(doc,nav,url,safe){
 return nav.onLine!==false&&!doc.hidden&&doc.body.classList.contains('screen-home')&&!doc.querySelector('dialog[open]')&&!['partage','campagne','ergotest'].some(p=>url.searchParams.has(p))&&safe();
}
function retryPlan(saved,requested,build,now){
 if(requested!==build)return {build,count:1,last:now};
 if(!saved||saved.build!==build||!Number.isInteger(saved.count)||saved.count<1||saved.count>=3||!Number.isFinite(saved.last)||now-saved.last<RETRY)return null;
 return {build,count:saved.count+1,last:now};
}
if(typeof module!=='undefined'&&module.exports)module.exports={parseManifest,allowed,retryPlan};
if(!root||!root.document)return;
const doc=root.document,current=Number(doc.querySelector('meta[name="cogiku-build"]')?.content);
if(!Number.isSafeInteger(current)||current<=0)return;
let hooks=null,pending=null,checking=false,applying=false,checkedAt=0,applyAfter=0,report=null,button=null;
function status(s){if(report)report.textContent=s}
function readPlan(){try{return JSON.parse(root.sessionStorage.getItem(KEY)||'null')}catch{return null}}
function savePlan(plan){try{root.sessionStorage.setItem(KEY,JSON.stringify(plan));return true}catch{return false}}
function clean(){
 const u=new URL(root.location.href);
 if(u.searchParams.has(PARAM)&&Number(u.searchParams.get(PARAM))<=current){
  u.searchParams.delete(PARAM);u.searchParams.delete(ATTEMPT);
  root.history.replaceState(root.history.state,'',u.href);
  try{root.sessionStorage.removeItem(KEY)}catch{}
 }
}
function canApply(){try{return allowed(doc,root.navigator,new URL(root.location.href),()=>hooks.safe()!==false)}catch{return false}}
async function download(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const res=await root.fetch(url.href,{cache:'no-store',credentials:'same-origin',signal:controller.signal});
  if(!res.ok)throw Error('HTTP '+res.status);
  return await res.text();
 }finally{clearTimeout(timer)}
}
async function apply(){
 if(!pending||applying||checking||Date.now()<applyAfter||!canApply())return;
 const target=pending;
 const u=new URL(root.location.href);
 const plan=retryPlan(readPlan(),Number(u.searchParams.get(PARAM)),target.build,Date.now());
 if(!plan){status('Nouvelle version disponible. Nouvelle vérification avant le prochain essai.');return}
 applying=true;applyAfter=Date.now()+RETRY;
 try{
  u.searchParams.set(PARAM,String(target.build));
  if(plan.count>1)u.searchParams.set(ATTEMPT,String(plan.count));
  else u.searchParams.delete(ATTEMPT);
  // Attendre que le HTML publié corresponde au manifeste : pas de rechargement prématuré.
  const html=await download(u);
  const remote=new DOMParser().parseFromString(html,'text/html');
  if(Number(remote.querySelector('meta[name="cogiku-build"]')?.content)!==target.build){
   status('Publication en cours. Nouvel essai automatique.');return;
  }
  if(!canApply()||pending?.build!==target.build)return;
  const flushed=await hooks.beforeReload?.();
  if(flushed===false||!canApply()||pending?.build!==target.build)return;
  savePlan({...plan,last:Date.now()});
  status('Mise à jour de Cogiku…');
  root.location.replace(u.href);
 }catch(e){status('Mise à jour différée. Nouvel essai automatique.');}
 finally{applying=false}
}
async function check(force=false){
 if(!hooks||checking||doc.hidden||root.navigator.onLine===false)return;
 if(!force&&Date.now()-checkedAt<INTERVAL)return;
 checkedAt=Date.now();checking=true;if(button)button.disabled=true;
 try{
  // URL stable même avec les anciens service workers. no-store contourne le cache HTTP.
  const u=new URL('version.json',root.location.href);u.searchParams.set('client',String(current));
  const result=parseManifest(JSON.parse(await download(u)));
  if(!result)throw Error('Manifeste invalide');
  if(result.build>current&&(!pending||result.build>=pending.build)){
   pending=result;status(result.version+' disponible — installation au retour à l’accueil.');
  }else if(!pending)status('Version à jour.');
 }catch(e){if(!pending)status('Vérification indisponible — nouvel essai automatique.');}
 finally{checking=false;if(button)button.disabled=false}
 void apply();
}
function start(options){
 if(hooks)return;hooks=options||{};hooks.safe||=()=>true;
 try{clean()}catch{}
 const advanced=doc.getElementById('advanced-screen');
 if(advanced){
  const panel=doc.createElement('section'),heading=doc.createElement('h3');
  heading.textContent='Mise à jour automatique';
  report=doc.createElement('p');report.setAttribute('role','status');
  report.textContent='Vérification de la version…';
  button=doc.createElement('button');button.type='button';button.textContent='Vérifier maintenant';button.onclick=()=>void check(true);
  panel.append(heading,report,button);advanced.append(panel);
 }
 for(const evt of ['focus','pageshow','online'])root.addEventListener(evt,()=>{void check(evt==='online');void apply()});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){void check(true);void apply()}});
 setInterval(()=>void check(),INTERVAL);
 setInterval(()=>void apply(),1500);
 void check(true);
}
root.CogikuUpdate={start};
})(typeof window==='undefined'?null:window);
