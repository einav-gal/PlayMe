import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {publicState} from '../game.mjs';
import {defaultSettings} from '../settings.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bank=JSON.parse(read('server-data/missions.json'));
const tasks=[...Object.values(bank.pools).flatMap(s=>Object.values(s).flat()),...Object.values(bank.pictures).flat()];
const html=read('public/game.html');
const dictionary=JSON.parse(html.match(/id="englishTranslations" type="application\/json">(.*?)<\/script>/s)[1]);
const script=html.match(/<script id="languageScript">(.*?)<\/script>/s)[1];
function client(){
 const c=vm.createContext({document:{getElementById:()=>({textContent:JSON.stringify(dictionary)}),documentElement:{dataset:{}}},localStorage:{getItem:()=> 'en'}});
 vm.runInContext(script.slice(0,script.indexOf('function languageTextNodes')),c);return c;
}
const hasHebrew=s=>/[\u0590-\u05ff]/.test(s);
function texts(source){
 const clean=source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<!--[\s\S]*?-->/g,'');
 return [...clean.split(/<[^>]+>/).map(s=>s.trim()).filter(Boolean),...Array.from(clean.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g),m=>m[1])];
}
test('all built-in tasks and metadata have English, including every grammatical role combination',()=>{
 assert.equal(tasks.length,62);
 for(const task of tasks){
  for(const field of ['touchAction','stripAction','oilStatus','durationText'])if(task[field]){
   const translated=bank.translations[task[field]];assert.ok(translated,`${task.id}: ${field}`);assert.ok(!hasHebrew(translated));
  }
  for(const actor of ['male','female','any'])for(const partner of ['male','female','any']){
   const state=publicState({mode:'couple',players:['Alex','Sam'],roles:[actor,partner],turn:0,card:{suit:'♥',mission:task}},bank.translations);
   const c=client();c.translations=state.translations;
   vm.runInContext("Object.assign(ENGLISH_TEXT,translations);translationPattern=new RegExp(Object.keys(ENGLISH_TEXT).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&')).join('|'),'g');",c);
   for(const prefix of ['', 'את המשימה מבצעים עם מי שיושב/ת מימינך. ']){
    const text=prefix+state.card.mission.touchAction;
    assert.ok(!hasHebrew(c.localizeText(text)),task.id+' '+actor+' '+partner);
    assert.equal(c.localizeText(text,'he'),text);
   }
  }
 }
});
test('game static text, accessibility labels and dynamic durations are fully translated',()=>{
 const c=client();for(const text of texts(html))if(hasHebrew(text))assert.ok(!hasHebrew(c.localizeText(text)),text);
 for(const text of ['הסרת משתתף 8','צורת פנייה למשתתף 3','⏱️ 123 שניות','שלב 3 הושלם בהצלחה!'])assert.ok(!hasHebrew(c.localizeText(text)),text);
 assert.equal(c.localizeText('השיר נטען לשימוש במהלך הביקור הנוכחי.'),'The song is loaded for this session.');
});
test('server errors, default equipment and administration interface have English translations',()=>{
 const c=vm.createContext({localStorage:{getItem:()=> 'en'}});vm.runInContext(read('public/i18n.js'),c);
 for(const file of ['server.mjs','game.mjs','settings.mjs'])for(const m of read(file).matchAll(/throw new (?:GameError|Error)\('([^']+)'/g))if(hasHebrew(m[1]))assert.ok(!hasHebrew(c.FrictionI18n.translate(m[1])),m[1]);
 for(const e of defaultSettings().equipment)assert.ok(!hasHebrew(c.FrictionI18n.translate(e.label)),e.label);
 for(const text of texts(read('public/admin.html')))if(hasHebrew(text)&&!text.startsWith('FRICTION'))assert.ok(!hasHebrew(c.FrictionI18n.translate(text)),text);
});

test('preview task rendering translates all built-in task equipment labels',()=>{
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,{value:'couple',textContent:'',replaceChildren(){},append(){},classList:{contains(){return true;}}});return elements.get(id);};
 const c=vm.createContext({document:{getElementById:get,documentElement:{},createElement:()=>({})},localStorage:{getItem:()=> 'en'},clearInterval,Date,Math});
 vm.runInContext(read('public/i18n.js'),c);
 const source=read('public/demo.js');vm.runInContext(source.slice(0,source.indexOf('translate();names();')),c);
 for(const task of tasks){
  c.previewTask={...task,phase:1,english:bank.translations[task.touchAction]};
  vm.runInContext("players=[{name:'Alex',role:'any'},{name:'Sam',role:'any'}];data={missions:[previewTask]};index=0;renderCard();",c);
  for(const id of ['taskTitle','taskText','equipmentNote'])assert.ok(!hasHebrew(get(id).textContent),task.id+' '+id);
 }
});
