(()=>{'use strict';
const SERVER='https://script.google.com/macros/s/AKfycbwcjpOyzCde3WfKxNwMUoI4pyMosM5Ifu_CoyTFBVSRconcSD_Htp3FTcbo_HGV8BMjuw/exec';
const SYNC_TEST='https://script.google.com/macros/s/AKfycbwOto0_S2SCt5LI5edHhs0Rcs22MzpER-CMl2e2UbrYL76atJtVtlnVs8UV8wI7EYHQ/exec';
const VERSION='2.6.3 TEST 1';
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const TOKEN=/^[0-9a-f]{64}$/;
const measurements=[];
function auth(){
  const storage=window.CogitProfiles.storage;
  const cfg=JSON.parse(storage.getItem('cogiku_sync_v1')||'{}');
  const pseudo=JSON.parse(storage.getItem('cogiku_pseudo_identity_v1')||'null');
  if(cfg.revokedPlayer)throw Error('Appareil dissocié : réassocier cet appareil.');
  if(cfg.player){
    if(cfg.url!==SYNC_TEST||!UUID.test(cfg.player)||!UUID.test(cfg.device)||!TOKEN.test(cfg.token))throw Error('Identité de synchronisation TEST indisponible.');
    return {kind:'device',player:cfg.player,device:cfg.device,token:cfg.token};
  }
  if(pseudo&&UUID.test(pseudo.player)&&TOKEN.test(pseudo.token))return {kind:'pseudo',player:pseudo.player,token:pseudo.token};
  throw Error('Profil non authentifié : utilise un profil TEST associé ou disposant d’un pseudo réservé.');
}
async function call(action,data={}){
  if(!navigator.onLine)throw Error('Connexion Internet nécessaire pour les partages.');
  const ident=auth(),c=new AbortController(),timer=setTimeout(()=>c.abort(),30000);
  const start=Date.now();let info=null,ok=false;
  try{
    const response=await fetch(SERVER,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify({...data,action,auth:ident}),signal:c.signal});
    if(!response.ok)throw Error('Serveur inaccessible ('+response.status+').');
    let reply;try{reply=await response.json()}catch{throw Error('Réponse serveur illisible. Vérifier le déploiement Apps Script TEST.')}
    if(!reply.success)throw Error(reply.message||'Requête refusée.');
    if(reply.test_mode!==true||reply.sharing_version!==VERSION)throw Error('Version du serveur partage TEST incompatible.');
    info=reply.server_timing_ms||null;ok=true;return reply;
  }finally{clearTimeout(timer);measurements.push({action,total_ms:Date.now()-start,ok,...(info?{server:info}:{})});if(measurements.length>50)measurements.shift()}
}
// Interface commune pour les prochaines étapes. Aucun envoi de partie automatique dans TEST 1.
window.CogitPartages=Object.freeze({
  playerId:()=>auth().player,
  timings:()=>measurements.map(r=>({...r, ...(r.server?{server:{...r.server}}:{})})),
  status:()=>call('share_status'),
  create:data=>call('share_create',data),
  info:share_id=>call('share_info',{share_id}),
  join:data=>call('share_join',data),
  finishStep:data=>call('share_finish_step',data),
  compareStep:(share_id,step)=>call('share_compare_step',{share_id,step}),
  finishCampaign:data=>call('share_finish_campaign',data),
  compareCampaign:share_id=>call('share_compare_campaign',{share_id}),
  compareMatrix:(share_id,steps,include_summary)=>call('share_compare_campaign_matrix',{share_id,steps,include_summary}),
  dailyToday:async()=>{
    const r=await call('daily_today'),d=r.definition;
    if(r.daily_version!=='2.6.4 TEST 1'||!d||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!/^L-\d{4}$/.test(d.campaign_code)||d.mode!=='normal'||!Array.isArray(d.grid_ids)||d.grid_ids.length!==7||typeof d.negative_enabled!=='boolean'||d.duration_ms!==1200000||![15000,20000,30000].includes(d.error_penalty_ms))throw Error('Définition du défi TEST invalide.');
    return r;
  },
  dailyIdentity:()=>{const a=auth();return [a.player,a.kind,a.device||a.player].join(':')},
  dailyMy:async()=>{const r=await call('daily_my');if(!['2.6.4 TEST 1','2.7.0 TEST 3C'].includes(r.participation_version)||!Array.isArray(r.participations)||!r.definition)throw Error('Serveur défi TEST 6.1 incompatible.');return r;},
  dailyJoin:async date=>{const r=await call('daily_join',{date});if(r.participation_version!=='2.6.4 TEST 1'||!r.participation?.allowed_here||r.participation.date!==date)throw Error('Inscription défi invalide.');return r;},
  dailyBegin:async(data)=>{const r=await call('daily_begin',data);if(r.play_version!=='2.6.4 TEST 1'||r.participation?.status!=='in_progress')throw Error('Serveur défi TEST 6.2.1 incompatible.');return r;},
  dailyRanking:async date=>{const r=await call('daily_ranking',{date});if(r.ranking_version!=='2.6.4 TEST 1'||r.date!==date||!Array.isArray(r.ranking)||r.total!==r.ranking.length||![15000,20000,30000].includes(r.error_penalty_ms)||r.ranking.filter(x=>x.mine===true).length!==1)throw Error('Serveur classement TEST 7 incompatible.');return r;},
  dailyFirebasePrepare:(dates,firebase_id_token)=>call('daily_firebase_prepare',{dates,firebase_id_token}),
  dailyFinish:async(data)=>{const r=await call('daily_finish',data);if(r.play_version!=='2.6.4 TEST 1'||!r.result)throw Error('Serveur défi TEST 6.2.1 incompatible.');return r;},
  notifications:()=>call('share_notifications'),
  readNotification:event_id=>call('share_notification_read',{event_id})
});
const panel=document.createElement('section'),heading=document.createElement('h3'),button=document.createElement('button'),status=document.createElement('p');
heading.textContent='Partages — diagnostic du serveur TEST 4';
button.type='button';button.textContent='Tester le serveur de partage';
status.setAttribute('role','status');
status.textContent='Vérifie la connexion et les cinq onglets, sans envoyer de résultat de jeu.';
panel.append(heading,button,status);
document.getElementById('advanced-screen').append(panel);
button.onclick=async()=>{
  button.disabled=true;status.textContent='Vérification en cours…';
  try{
    const r=await window.CogitPartages.status();
    if(!r.authenticated||!Array.isArray(r.tables)||r.tables.length!==3||!['Partages','Participations_partages','Resultats_partages'].every(n=>r.tables.includes(n))||r.summary_table!=='Bilans_campagnes_partagees'||r.campaign_matrix!==true||r.notifications_table!=='Lectures_partages')throw Error('Infrastructure incomplète.');
    status.textContent='OK — serveur TEST 4 · '+(r.identity_type==='device'?'Appareil associé':'Pseudo authentifié')+(r.pseudo?' ('+r.pseudo+')':'')+' · 5 onglets prêts.';
  }catch(e){status.textContent='Échec : '+(e.name==='AbortError'?'délai de réponse dépassé':e.message);}
  finally{button.disabled=false;}
};
const dailyPanel=document.createElement('section'),dailyHeading=document.createElement('h3'),dailyButton=document.createElement('button'),dailyStatus=document.createElement('p');
dailyHeading.textContent='Défi journalier — TEST 5';
dailyButton.type='button';dailyButton.textContent='Vérifier le défi du jour';
dailyStatus.setAttribute('role','status');dailyStatus.style.whiteSpace='pre-line';
dailyStatus.textContent='Validation de la campagne commune. Le jeu du défi sera activé au TEST 6.';
dailyPanel.append(dailyHeading,dailyButton,dailyStatus);document.getElementById('advanced-screen').append(dailyPanel);
dailyButton.onclick=async()=>{
 dailyButton.disabled=true;dailyStatus.textContent='Chargement…';
 try{const r=await window.CogitPartages.dailyToday(),d=r.definition;const date=d.date.split('-').reverse().join('/');dailyStatus.textContent='Défi du '+date+' · '+d.campaign_code+'\n7 grilles · Normal · 20 minutes\n'+(d.negative_enabled?'Avec indices négatifs':'Sans indices négatifs')+'\nPénalité par erreur : '+d.error_penalty_ms/1000+' s · par aide : '+(d.aid_penalty_ms||0)/1000+' s\n'+d.grid_ids.map(g=>window.CDLGridName?window.CDLGridName(g):g).join(' · ');}
 catch(e){dailyStatus.textContent='Échec : '+(e.name==='AbortError'?'délai de réponse dépassé':e.message);}
 finally{dailyButton.disabled=false;}
};
})();
