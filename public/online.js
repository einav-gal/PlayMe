// The client receives only the current card. No full mission bank is stored or cached here.
let onlineSession=null,onlineRevision=0,onlineBusy=false,onlineBlocked=true;
const onlineOverlay=document.createElement('div');onlineOverlay.id='onlineGate';onlineOverlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#17101ef5;display:grid;place-items:center;padding:24px;color:#fff;text-align:center';
onlineOverlay.innerHTML='<div style="max-width:360px"><div style="font-size:44px;color:#edb4cc">♠</div><h2 id="onlineGateTitle" style="font-size:27px;margin:16px 0"></h2><p id="onlineGateMessage" style="font-size:19px;line-height:1.6;margin:16px 0"></p><button id="onlineRetry" style="padding:14px 22px;background:#efbdd0;color:#241329;border-radius:14px;font-weight:800">ניסיון נוסף</button><p style="margin-top:20px"><a href="/" style="color:#fff">חזרה לחשבון</a></p></div>';
document.body.append(onlineOverlay);
function gateText(he,en){return typeof appLanguage!=='undefined'&&appLanguage==='en'?en:he;}
function blockOnline(message){
 onlineBlocked=true;onlineOverlay.style.display='grid';document.getElementById('onlineGateTitle').textContent=gateText('חיבור לאינטרנט נדרש','Internet connection required');document.getElementById('onlineGateMessage').textContent=message||gateText('המשחק נשמר. התחברו מחדש כדי להמשיך.','Your game is saved. Reconnect to continue.');document.getElementById('onlineRetry').textContent=gateText('ניסיון נוסף','Try again');
 if(typeof isTimerRunning!=='undefined'&&isTimerRunning)toggleTimer();if(typeof stopDanceMusic==='function')stopDanceMusic();
}
blockOnline(gateText('בודקים את הגישה למשחק…','Checking your access…'));
async function onlineFetch(path,data){
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);
 try{
  const r=await fetch(path,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:data?{'Content-Type':'application/json','X-CSRF-Token':onlineSession?.csrf||''}:{},body:data?JSON.stringify(data):undefined,signal:controller.signal});
  const result=await r.json();if(!r.ok){const e=new Error(result.error||'הפעולה לא הושלמה.');e.status=r.status;throw e;}return result;
 }finally{clearTimeout(timeout);}
}
function applyOnlineState(s){
 if(!s)return;
 onlineRevision=s.revision;hasGameStarted=true;currentMode=s.mode;customPlayersByMode[s.mode]=s.players;playerRolesByMode[s.mode]=s.roles;equipmentSettings=s.equipment;
 setGameMode(s.mode);setPhase(s.phase);currentRound=s.round;turnIndexInRound=s.turn;activeCard=s.card;updateRoundAndTurnUI();
 Object.assign(ENGLISH_TEXT,s.translations||{});
 translationPattern=new RegExp(Object.keys(ENGLISH_TEXT).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
 screenSetup.classList.add('hidden');switchView('game');
 phaseCompleteModal.classList.add('hidden');document.getElementById('chaserBreakModal').classList.add('hidden');
 if(s.card){populateCardDetails(s.card);setTimerDuration(s.remaining??evaluateCardDetails(s.card).durationSeconds);document.getElementById('cardDeckElement').classList.add('flipped');isFlipped=true;}
 else {document.getElementById('cardDeckElement').classList.remove('flipped');isFlipped=false;}
 if(s.complete)triggerPhaseCompletionModal();
 if(typeof applyTranslations==='function')applyTranslations();
}
async function recoverOnline(){
 if(onlineBusy)return;onlineBusy=true;
 try{
  onlineSession=await onlineFetch('/api/session');if(!onlineSession.allowed){location.replace('/');return;}
  const data=await onlineFetch('/api/game');applyOnlineState(data.state);onlineBlocked=false;onlineOverlay.style.display='none';
 }catch(e){if(e.status===401||e.status===403)location.replace('/');else blockOnline(e.status?e.message:undefined);}finally{onlineBusy=false;}
}
async function onlineAction(action,setup){
 if(onlineBusy||onlineBlocked)return;
 onlineBusy=true;document.body.style.cursor='progress';
 const beforeId=activeCard?.id;
 try{
  const data=await onlineFetch('/api/game/action',{action,setup,revision:onlineRevision});applyOnlineState(data.state);
  if(data.message)showToast(data.message);
  if(action==='draw'&&data.state?.card&&data.state.card.id!==beforeId)checkAndTriggerRandomChaserBreak();
 }catch(e){
  if(e.status===401||e.status===403){location.replace('/');return;}
  if(e.status===409){const r=await onlineFetch('/api/game');applyOnlineState(r.state);showToast(e.message);}
  else if(e.status&&e.status<500)showToast(e.message);else blockOnline();
 }finally{onlineBusy=false;document.body.style.cursor='';}
}
document.getElementById('onlineRetry').addEventListener('click',recoverOnline);
window.addEventListener('offline',()=>blockOnline());window.addEventListener('online',recoverOnline);
window.addEventListener('load',async()=>{
 // Wipe bank caches from older downloadable editions without discarding names or preferences.
 localStorage.removeItem('friction_missions_pool');localStorage.removeItem('friction_picture_pool');
 const nav=document.createElement('a');nav.href='/';nav.textContent='החשבון שלי';nav.style.cssText='display:block;padding:14px;font-size:18px;color:inherit';document.getElementById('drawerPanel')?.append(nav);
 await recoverOnline();
 if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
});
setInterval(async()=>{
 if(onlineBusy||onlineBlocked||!onlineSession)return;
 try{onlineSession=await onlineFetch('/api/session');if(!onlineSession.allowed){location.replace('/');return;}if(activeCard&&hasGameStarted)await onlineFetch('/api/game/timer',{cardId:activeCard.id,remaining:Math.max(0,Math.round(timerRemainingSeconds))});}
 catch(e){if(e.status===401||e.status===403)location.replace('/');else blockOnline();}
},10000);
