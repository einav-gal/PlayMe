import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {createApplication} from '../server.mjs';
import {defaultSettings,validateSettings} from '../settings.mjs';
import {startGame,applyAction} from '../game.mjs';
import {selectMission} from '../engine.mjs';
const bank=JSON.parse(readFileSync(new URL('../server-data/missions.json',import.meta.url),'utf8'));
const setup={mode:'couple',players:['A','B'],roles:['any','any'],equipment:{chaser:true}};
const chance={eventChance:[100,100,100],restoreChance:[0,0,0]};
test('surprises persist, cannot double count, and return only previously removed items',()=>{
 let s=startGame(setup);const step=(action,extra={},cfg=chance)=>{s=applyAction(s,action,{revision:s.revision,...extra},bank,cfg).state;};
 step('draw');s.event={type:'choice'};assert.equal(s.event.type,'choice');const original=s.card.id;assert.throws(()=>step('reroll'));assert.throws(()=>step('event',{choice:'restore'}));
 const revision=s.revision;step('event',{choice:'remove'});assert.equal(s.removedCounts[0],1);assert.equal(s.card.id,original);
 assert.throws(()=>applyAction(s,'event',{revision,choice:'remove'},bank));assert.throws(()=>step('event',{choice:'remove'}));
 step('reroll');assert.equal(s.event,null);step('next');step('draw');while(s.event)step('event',{choice:'shot'});assert.equal(s.removedCounts[1],0);step('next');
 step('draw',{}, {eventChance:[0,0,0],restoreChance:[100,100,100]});assert.equal(s.event.type,'restore');step('event',{choice:'restore'});assert.equal(s.removedCounts[0],0);
 step('next');step('draw',{}, {eventChance:[0,0,0],restoreChance:[100,100,100]});assert(!s.event);
});
test('shot requires equipment; removal remains possible but skipping is rejected',()=>{let s=startGame({...setup,equipment:{}});s=applyAction(s,'draw',{revision:s.revision},bank,chance).state;assert.equal(s.event.type,'remove');assert.throws(()=>applyAction(s,'event',{revision:s.revision,choice:'shot'},bank));assert.throws(()=>applyAction(s,'event',{revision:s.revision,choice:'skip'},bank));const actor=s.event.pending[0];assert.equal(applyAction(s,'event',{revision:s.revision,choice:'remove'},bank).state.removedCounts[actor],1);});
test('custom equipment gates tasks and archived equipment cannot be selected',()=>{
 let s=startGame({...setup,equipment:{custom:true,oil:true}},[{key:'custom',enabled:true},{key:'oil',enabled:false}]);assert.deepEqual(s.equipment,{custom:true,oil:false});
 const task={id:'custom-task',touchAction:'Test',equipmentExplicit:true,requiredEquipmentAll:['custom']},b={pools:{1:{'♠':[task]}},pictures:{}};
 assert(selectMission(s,b,'♠','2'));s=startGame(setup);assert.equal(selectMission(s,b,'♠','2'),null);
});
test('settings validate exact stage quotas, URLs, equipment keys and probabilities',()=>{
 const cfg=defaultSettings('owner@example.com');assert.deepEqual(validateSettings(cfg,bank),cfg);
 for(const patch of [{demoIds:cfg.demoIds.slice(1)},{demoIds:Array(6).fill(cfg.demoIds[0])},{demoIds:[...cfg.demoIds].reverse()},{purchaseUrl:'javascript:alert(1)'},{eventChance:[100,100,100]},{equipment:[{key:'__proto__',label:'x',english:'',icon:'',enabled:true}]}])assert.throws(()=>validateSettings({...cfg,...patch},bank));
});
test('public preview exposes only six curated tasks; settings are authenticated, CSRF protected and persisted',async()=>{
 const origin='http://localhost:3456',key='a'.repeat(43),{app,db}=await createApplication({origin,adminEmail:'owner@example.com',authMode:'access-key',adminAccessKey:key});app.listen(0,'127.0.0.1');await once(app,'listening');const base='http://127.0.0.1:'+app.address().port;
 const request=async(path,body,auth={})=>{const r=await fetch(base+path,{method:body?'POST':'GET',redirect:'manual',headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...auth},body:body?JSON.stringify(body):undefined});return {status:r.status,body:r.headers.get('content-type')?.includes('json')?await r.json():await r.text(),cookie:r.headers.get('set-cookie')};};
 try{
  for(const path of ['/demo','/demo.js','/demo.css','/admin-settings.js','/admin.js','/online.js','/missions.js'])assert.equal((await request(path)).status,200,path);
  let demo=(await request('/api/demo?id=other&phase=3')).body;assert.equal(demo.missions.length,6);assert.deepEqual(demo.missions.map(m=>m.phase),[1,1,2,2,3,3]);assert(!('translations'in demo));assert.equal((await request('/api/game')).status,401);assert.equal((await request('/api/admin/settings')).status,401);assert.equal((await request('/demo')).status,200);
  const login=await request('/api/auth/key',{key,email:'owner@example.com'}),headers={Cookie:login.cookie.split(';')[0],'X-CSRF-Token':login.body.csrf};let cfg=(await request('/api/admin/settings',null,headers)).body;
  assert.equal((await request('/api/admin/settings',cfg,{Cookie:headers.Cookie})).status,403);
  cfg.purchaseUrl='https://example.com/purchase';cfg.equipment.push({key:'custom',label:'פריט בדיקה',english:'Test item',icon:'✦',enabled:true});assert.equal((await request('/api/admin/settings',cfg,headers)).status,200);
  const ids=(await request('/api/demo')).body.missions.map(m=>m.id);assert.deepEqual(ids,demo.missions.map(m=>m.id));assert.equal((await request('/api/demo')).body.purchaseUrl,cfg.purchaseUrl);
  const task=(await request('/api/admin/missions',null,headers)).body.missions[0];assert.equal((await request('/api/admin/mission',{id:task.id,text:task.touchAction,english:task.english,seconds:60,requiredEquipmentAll:['custom']},headers)).status,200);
  cfg.equipment=cfg.equipment.filter(e=>e.key!=='custom');assert.equal((await request('/api/admin/settings',cfg,headers)).status,400);
  const record=await db.prepare('SELECT json FROM settings WHERE id=?').get('game');assert.equal(JSON.parse(record.json).purchaseUrl,'https://example.com/purchase');
  assert.equal((await request('/api/admin/mission',{id:task.id,text:task.touchAction,english:task.english,seconds:60,equipmentExplicit:false},headers)).status,200);
  assert.equal((await request('/api/admin/settings',cfg,headers)).status,200);
 }finally{await new Promise(r=>app.close(r));}
});

test('group limits are three to eight while couple and foursome remain fixed',()=>{for(const n of [2,9])assert.throws(()=>startGame({mode:'group',players:Array(n).fill('P'),roles:Array(n).fill('any')}));for(const n of [3,4,8])assert.equal(startGame({mode:'group',players:Array(n).fill('P'),roles:Array(n).fill('any')}).players.length,n);assert.equal(defaultSettings('old@example.com').purchaseUrl,'mailto:friction.game.me@gmail.com?subject=FRICTION');});
