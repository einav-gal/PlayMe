'use strict';
const $=id=>document.getElementById(id);
let en=false;try{en=localStorage.getItem('friction_language')==='en';}catch{}
const tr=(he,eng)=>en?eng:he;
let session,missions=[],dirty=false;
const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
document.title=tr('FRICTION | המשימות שלי','FRICTION | My tasks');
document.documentElement.lang=en?'en':'he';document.documentElement.dir=en?'ltr':'rtl';
$('back').textContent=tr('חזרה למשחק','Back to game');$('heading').textContent=tr('המשימות שלי','My tasks');
$('hint').textContent=tr('השינויים נשמרים בחשבון שלכם בלבד, גם למשחקים הבאים. הם יחולו בהגרלות הבאות. קלף שכבר נפתח נשאר כפי שהוא.','Edits are saved only to your account, including future games. They apply to future draws. An open card stays unchanged.');
$('searchLabel').textContent=tr('חיפוש משימה','Search tasks');$('phaseLabel').textContent=tr('שלב','Stage');$('phase').options[0].textContent=tr('כל השלבים','All stages');
async function api(path,data){const r=await fetch(path,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:data?{'Content-Type':'application/json','X-CSRF-Token':session.csrf}:{},body:data?JSON.stringify(data):undefined});const result=await r.json();if(!r.ok){if(r.status===401||r.status===403){dirty=false;location.replace('/');}throw Error(FrictionI18n.translate(result.error,en?'en':'he')||tr('לא ניתן לשמור כרגע.','Unable to save.'));}return result;}
function updateDirty(){dirty=!!document.querySelector('[data-dirty="true"]');}
function render(){
 $('missions').replaceChildren();
 const q=$('search').value.trim().toLowerCase(),phase=$('phase').value;
 const selected=missions.filter(m=>(!phase||m.phase===Number(phase))&&(!q||(m.touchAction+' '+m.english).toLowerCase().includes(q)));
 if(!selected.length)$('missions').append(el('p',tr('לא נמצאו משימות.','No tasks found.')));
 for(const m of selected){
  const d=el('details');d.className='card mission';const summary=el('summary');
  const title=()=>{summary.textContent=tr('שלב ','Stage ')+m.phase+' · '+(en&&m.english?m.english:m.touchAction).split(':')[0]+(m.personal?tr(' · נערכה בחשבון שלי',' · My edit'):'');};title();d.append(summary);
  const text=el('textarea'),english=el('textarea'),seconds=el('input');text.value=m.touchAction;text.dir='rtl';text.maxLength=1500;english.value=m.english;english.dir='ltr';english.maxLength=2000;seconds.type='number';seconds.min=10;seconds.max=600;seconds.step=1;seconds.value=m.durationSec||60;
  for(const [label,field]of [[tr('נוסח בעברית','Hebrew text'),text],[tr('נוסח באנגלית (אפשר להשאיר ריק)','English text (optional)'),english],[tr('משך בשניות','Duration in seconds'),seconds]]){const l=el('label',label);l.append(field);d.append(l);field.addEventListener('input',()=>{d.dataset.dirty='true';updateDirty();});}
  const save=el('button',tr('שמירה למשחק שלי','Save my task')),reset=el('button',tr('שחזור הנוסח המקורי','Restore original')),status=el('p');reset.className='secondary';status.setAttribute('role','status');reset.disabled=!m.personal;
  save.onclick=async()=>{save.disabled=reset.disabled=true;try{const data={id:m.id,text:text.value,english:english.value,seconds:Number(seconds.value)};await api('/api/personal/mission',data);Object.assign(m,{touchAction:data.text.trim(),english:data.english.trim(),durationSec:data.seconds,personal:true});d.dataset.dirty='false';updateDirty();title();status.textContent=tr('נשמר. השינוי יחול בהגרלות הבאות.','Saved for future draws.');}catch(e){status.textContent=e.message;}finally{save.disabled=false;reset.disabled=!m.personal;}};
  reset.onclick=async()=>{if(!confirm(tr('למחוק את העריכה שלכם למשימה הזו ולחזור לנוסח המקורי העדכני?','Remove your edit and restore the current original?')))return;save.disabled=reset.disabled=true;try{await api('/api/personal/mission',{id:m.id,reset:true});const fresh=(await api('/api/personal/missions')).missions.find(x=>x.id===m.id);Object.assign(m,fresh);text.value=m.touchAction;english.value=m.english;seconds.value=m.durationSec||60;d.dataset.dirty='false';updateDirty();title();status.textContent=tr('הנוסח המקורי שוחזר.','Original restored.');}catch(e){status.textContent=e.message;}finally{save.disabled=false;reset.disabled=!m.personal;}};
  d.append(save,reset,status);$('missions').append(d);
 }
}
let oldSearch='',oldPhase='';function filter(){if(dirty&&!confirm(tr('יש שינויים שלא נשמרו. להמשיך בלעדיהם?','Discard unsaved changes?'))){$('search').value=oldSearch;$('phase').value=oldPhase;return;}dirty=false;oldSearch=$('search').value;oldPhase=$('phase').value;render();}
$('search').onchange=filter;$('phase').onchange=filter;
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
(async()=>{try{session=await api('/api/session');if(!session.allowed){location.replace('/');return;}missions=(await api('/api/personal/missions')).missions;render();}catch(e){$('status').textContent=tr('טעינה לא הצליחה. רעננו את העמוד. ','Loading failed. Refresh the page. ')+e.message;}})();
