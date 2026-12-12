let adminSettings=null,settingsDirty=false;
window.addEventListener('beforeunload',e=>{if(settingsDirty){e.preventDefault();e.returnValue='';}});
$('settingsTab').onclick=async()=>{
 try{if(!adminSettings||!settingsDirty)adminSettings=await api('/api/admin/settings');if(!missions.length)missions=(await api('/api/admin/missions')).missions;renderSettings();$('usersPanel').classList.add('hidden');$('missionsPanel').classList.add('hidden');$('settingsPanel').classList.remove('hidden');}catch(e){$('status').textContent=e.message;}
};
function settingInput(label,value,change,type='text'){
 const l=el('label',label),i=el('input');i.type=type;i.value=value;i.oninput=()=>{change(type==='number'?Number(i.value):i.value);settingsDirty=true;};l.append(i);return l;
}
function renderSettings(){
 const panel=$('settingsPanel');panel.replaceChildren();
 const equipment=el('section');equipment.className='card';equipment.append(el('h2','מה יש בהישג יד?'),el('p','הסדר כאן הוא הסדר במשחק. כיבוי פריט מסתיר אותו מהבחירה. שייכי פריטים חדשים למשימות בלשונית משימות.'));
 adminSettings.equipment.forEach((eq,index)=>{
  const row=el('details');row.className='card';row.append(el('summary',FrictionI18n.language()==='en'?(eq.english||FrictionI18n.translate(eq.label)):eq.label));
  row.append(settingInput('שם בעברית',eq.label,v=>eq.label=v),settingInput('שם באנגלית',eq.english,v=>eq.english=v),settingInput('אייקון',eq.icon,v=>eq.icon=v));
  const enabled=el('label','הצגת הפריט'),c=el('input');c.type='checkbox';c.style.width='auto';c.checked=eq.enabled;c.onchange=()=>{eq.enabled=c.checked;settingsDirty=true;};enabled.append(c);row.append(enabled);
  for(const [label,delta] of [['הזזה למעלה',-1],['הזזה למטה',1]]){const b=el('button',label);b.className='secondary';b.disabled=index+delta<0||index+delta>=adminSettings.equipment.length;b.onclick=()=>{const a=adminSettings.equipment;[a[index],a[index+delta]]=[a[index+delta],a[index]];settingsDirty=true;renderSettings();};row.append(b);}
  const remove=el('button','מחיקת פריט');remove.className='secondary';remove.onclick=()=>{if(confirm(FrictionI18n.translate('למחוק את הפריט? אם הוא משויך למשימה, השמירה תיחסם. אפשר לכבות אותו במקום.'))){adminSettings.equipment.splice(index,1);settingsDirty=true;renderSettings();}};row.append(remove);equipment.append(row);
 });
 const add=el('button','הוספת פריט');add.onclick=()=>{adminSettings.equipment.push({key:'item_'+crypto.randomUUID().replaceAll('-','').slice(0,16),label:'פריט חדש',english:'',icon:'✦',enabled:true});settingsDirty=true;renderSettings();};equipment.append(add);panel.append(equipment);
 const demo=el('section');demo.className='card';demo.append(el('h2','שש משימות לטעימה'),el('p','שתי משימות מכל שלב. המשימות הנבחרות יהיו גלויות ללא קוד. הן נשארות קבועות גם בכניסה חוזרת.'));
 for(let i=0;i<6;i++){const phase=Math.floor(i/2)+1,l=el('label',`שלב ${phase} · משימה ${i%2+1}`),select=el('select');for(const m of missions.filter(m=>m.phase===phase)){const option=el('option',(FrictionI18n.language()==='en'&&m.english?m.english:m.touchAction).split(':')[0]);option.value=m.id;select.append(option);}select.value=adminSettings.demoIds[i];select.onchange=()=>{adminSettings.demoIds[i]=select.value;settingsDirty=true;};l.append(select);demo.append(l);}
 demo.append(settingInput('קישור לרכישה או ליצירת קשר (https:// או mailto:)',adminSettings.purchaseUrl,v=>adminSettings.purchaseUrl=v));const preview=el('a','פתיחת הטעימה');preview.href='/demo';preview.target='_blank';preview.rel='noopener';demo.append(preview);panel.append(demo);
 const events=el('section');events.className='card';events.append(el('h2','הפתעות בין המשימות'),el('p','סיכוי באחוזים בכל קלף חדש. החלפת משימה אינה מגרילה הפתעה נוספת. ההפתעות מגוונות בין המשתתפים, לעיתים חוזרות לאותו משתתף ופונות מדי פעם לכולם. החזרה מופיעה רק למי שסימנו קודם הסרת פריט. אפשר תמיד לדלג.'));
 for(let i=0;i<3;i++){events.append(el('h3',`שלב ${i+1}`));for(const [field,label] of [['eventChance','הפתעה: הסרת פריט, צ׳ייסר או בחירה (%)'],['restoreChance','החזרת פריט (%)']]){const l=settingInput(label,adminSettings[field][i],v=>adminSettings[field][i]=v,'number');l.lastChild.min=0;l.lastChild.max=100;events.append(l);}}
 panel.append(events);const save=el('button','שמירת ההגדרות');save.onclick=async()=>{save.disabled=true;try{await api('/api/admin/settings',adminSettings);settingsDirty=false;$('status').textContent='ההגדרות נשמרו. רשימת הציוד תתעדכן בטעינה מחדש של המשחק.';}catch(e){$('status').textContent=e.message;}finally{save.disabled=false;}};panel.append(save);
}
