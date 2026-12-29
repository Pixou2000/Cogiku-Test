(()=>{'use strict';
const PROJECT='cogiku-test',SDK='https://www.gstatic.com/firebasejs/13.5.1/';
const configKeys=['apiKey','authDomain','projectId','appId','storageBucket','messagingSenderId','measurementId'];
let config=null,running=false;
const available=()=>location.hostname==='pixou2000.github.io'&&location.pathname.startsWith('/Cogiku-Test/');
function parseConfig(raw){
 if(/private_key|privateKey|client_secret|BEGIN PRIVATE KEY|refresh_token|service_account/i.test(raw))throw Error('Utilise uniquement la configuration Web firebaseConfig.');
 const result={};
 try{const parsed=JSON.parse(raw);for(const k of configKeys)if(typeof parsed[k]==='string')result[k]=parsed[k]}catch{}
 for(const key of configKeys){
  const re=new RegExp('(?:^|[\\s,{])["\']?'+key+'["\']?\\s*:\\s*(["\'])([^"\'\\r\\n]+)\\1','m');
  const m=raw.match(re);if(!result[key]&&m)result[key]=m[2];
 }
 if(result.projectId!==PROJECT||!/^AIza[A-Za-z0-9_-]{30,60}$/.test(result.apiKey||'')||!/^1:85248991728:web:[a-f0-9]+$/i.test(result.appId||''))throw Error('Utilise la configuration Web du projet Cogiku-Test.');
 if(result.authDomain&&result.authDomain!==PROJECT+'.firebaseapp.com')throw Error('Domaine Firebase TEST incorrect.');
 return {...result,authDomain:PROJECT+'.firebaseapp.com'};
}
const elapsed=t=>Math.round(performance.now()-t);
const median=a=>{const s=[...a].sort((a,b)=>a-b);return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2;};
async function denied(fn,label){
 try{await fn();}catch(e){if(e.code==='permission-denied'||e.code==='firestore/permission-denied')return;throw Error(label+' : '+(e.code||'erreur réseau'));}
 throw Error(label+' : accès indûment autorisé. Vérifier immédiatement les règles Firebase.');
}
async function run(date,actor,active){
 if(!available()||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!actor||!active())throw Error('Test réservé à Cogiku-Test.');
 if(running)throw Error('Un test est déjà en cours.');
 if(!config){
  const raw=prompt('Colle le code firebaseConfig de Cogiku-Test (comme pour le benchmark). La configuration reste en mémoire uniquement.');
  if(raw===null)return 'Test annulé.';
  config=parseConfig(raw);
 }
 running=true;
 let app,auth,user,A,U,F;const check=()=>{if(!active()||window.CogitPartages.dailyIdentity()!==actor)throw Error('Profil ou classement changé : test interrompu.');};
 try{
  check();let t=performance.now();
  [A,U,F]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
  const sdk_ms=elapsed(t);check();
  app=A.initializeApp(config,'cogiku-rank-test-'+crypto.randomUUID());
  auth=U.initializeAuth(app,{persistence:U.inMemoryPersistence});t=performance.now();
  user=(await U.signInAnonymously(auth)).user;
  const token=await user.getIdToken(),auth_ms=elapsed(t);check();
  const db=F.getFirestore(app),ref=F.doc(db,'daily_test_rankings',date);
  await denied(()=>F.getDocFromServer(ref),'Lecture avant autorisation');check();
  t=performance.now();
  const r=await window.CogitPartages.dailyFirebaseMirror(date,token),bridge_ms=elapsed(t);check();
  if(r.firebase_version!=='2.6.6 TEST 2'||r.date!==date||r.test_mode!==true||typeof r.expected_payload!=='string'||typeof r.nonce!=='string')throw Error('Réponse pont TEST incompatible.');
  const times=[];
  for(let i=0;i<5;i++){
   check();t=performance.now();const doc=await F.getDocFromServer(ref);times.push(elapsed(t));
   const data=doc.data();
   if(!doc.exists()||data?.nonce!==r.nonce)throw Error('Instantané modifié pendant le test, réessaie.');
   if(data.payload!==r.expected_payload)throw Error('Données différentes du classement Apps Script.');
  }
  check();
  // Le droit d'une date ne donne accès ni aux autres dates ni à une liste.
  const other=date==='1900-01-01'?'1900-01-02':'1900-01-01';
  await denied(()=>F.getDocFromServer(F.doc(db,'daily_test_rankings',other)),'Lecture autre date');
  await denied(()=>F.getDocsFromServer(F.collection(db,'daily_test_rankings')),'Liste des classements');
  check();
  const m=r.mirror_timings||{};
  return ['OK — '+r.total+' joueur(s), 5 lectures identiques au classement Apps Script.',
   'Accès avant autorisation, autre date et liste : refusés.',
   'SDK : '+sdk_ms+' ms · authentification : '+auth_ms+' ms',
   'Pont Apps Script : '+bridge_ms+' ms (classement '+m.ranking_ms+' ms, identité '+m.identity_ms+' ms, publication '+m.publish_ms+' ms)',
   'Firebase : première lecture '+times[0]+' ms · médiane suivantes '+median(times.slice(1))+' ms',
   'Le classement affiché reste celui d’Apps Script.'].join('\n');
 }finally{
  // Compte anonyme créé uniquement pour cette mesure, jamais lié au profil Cogiku.
  if(user)try{await U.deleteUser(user)}catch{}
  if(auth)try{await U.signOut(auth)}catch{}
  if(app)try{await A.deleteApp(app)}catch{}
  running=false;
 }
}
window.CogitFirebaseTest=Object.freeze({available,run});
})();
