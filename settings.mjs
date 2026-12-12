export const flattenBank=b=>[...Object.entries(b.pools).flatMap(([phase,suits])=>Object.entries(suits).flatMap(([suit,items])=>items.map(t=>({...t,phase:Number(phase),suit})))),...Object.entries(b.pictures).flatMap(([value,items])=>items.map(t=>({...t,phase:value==='10'?2:3,value})))];
export function defaultSettings(email){return {
 equipment:[['oil','שמן עיסוי','🧴'],['ice','קרח','🧊'],['blindfold','כיסוי עיניים','🙈'],['silk','צעיפים / נוצות','🪶🧣'],['whip','שוט','〰'],['toys','צעצועים','🧩'],['vibrators','ויברטורים','〰️'],['chaser','צ׳ייסרים ואלכוהול','🥂']].map(([key,label,icon])=>({key,label,english:'',icon,enabled:true})),
 demoIds:['collection_v3_mirror','requested_v21_embarrassing_story','collection_v3_back_breath','collection_v3_slowdance','collection_v3_kiss','collection_v3_scarf_flow'],
 purchaseUrl:'mailto:friction.game.me@gmail.com?subject=FRICTION',eventChance:[30,40,50],restoreChance:[0,8,10]
};}
export function validateSettings(input,bank){
 const fail=()=>{throw new Error('בדקו את הציוד, שש משימות הטעימה וההסתברויות.');};
 if(!input||!Array.isArray(input.equipment)||input.equipment.length>40)fail();
 const keys=new Set();
 const equipment=input.equipment.map(e=>{
  if(!e||typeof e.key!=='string'||!/^([a-z][a-z0-9_]{0,39})$/.test(e.key)||['constructor','prototype','__proto__'].includes(e.key)||keys.has(e.key)||typeof e.label!=='string'||!e.label.trim()||e.label.length>70||typeof e.icon!=='string'||e.icon.length>16||typeof e.english!=='string'||e.english.length>100||typeof e.enabled!=='boolean')fail();
  keys.add(e.key);return {key:e.key,label:e.label.trim(),english:e.english.trim(),icon:e.icon,enabled:e.enabled};
 });
 const tasks=flattenBank(bank);
 if(!Array.isArray(input.demoIds)||input.demoIds.length!==6||new Set(input.demoIds).size!==6||input.demoIds.some((id,i)=>!tasks.some(t=>t.id===id&&t.phase===Math.floor(i/2)+1)))fail();
 for(const field of ['eventChance','restoreChance'])if(!Array.isArray(input[field])||input[field].length!==3||input[field].some(n=>!Number.isInteger(n)||n<0||n>100))fail();
 if(input.eventChance.some((n,i)=>n+input.restoreChance[i]>100))fail();
 if(typeof input.purchaseUrl!=='string'||input.purchaseUrl.length>1000)fail();
 let url;try{url=new URL(input.purchaseUrl);}catch{fail();}
 if(!['https:','mailto:'].includes(url.protocol)||url.username||url.password)fail();
 for(const t of tasks)for(const k of [...(t.requiredEquipmentAll||[]),...(t.requiredEquipmentAny||[])])if(!keys.has(k))throw new Error('פריט זה משויך למשימות. אפשר לכבות אותו או להסיר קודם את השיוך.');
 return {equipment,demoIds:input.demoIds,purchaseUrl:input.purchaseUrl,eventChance:input.eventChance,restoreChance:input.restoreChance};
}
