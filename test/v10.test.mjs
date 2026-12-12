import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {selectMission} from '../engine.mjs';
import {flattenBank} from '../settings.mjs';
const bank=JSON.parse(readFileSync(new URL('../server-data/missions.json',import.meta.url)));
const tasks=flattenBank(bank);
const state=(mode,n)=>({mode,players:Array(n).fill('P'),roles:Array(n).fill('any'),equipment:{},phase:3,round:1,turn:0});
test('V10 stages and translated accessory notes are cumulative and preserve all mission IDs',()=>{
 assert.equal(tasks.length,62);assert.equal(new Set(tasks.map(m=>m.id)).size,62);
 const expected={requested_v225_give_:2,requested_v225_scalp_:2,requested_v225_receive_:3,requested_v225_kiss_:3,agreed_v6_chest:3,requested_v26_chest_female:3,collection_v3_blind_texture:1};
 for(const [prefix,phase]of Object.entries(expected)){
  const matches=tasks.filter(m=>m.id.startsWith(prefix));assert(matches.length);
  for(const m of matches)assert.equal(m.phase,phase,m.id);
 }
 for(const m of tasks.filter(m=>m.optionalEquipment)){
  assert(m.equipmentExplicit);assert(bank.translations[m.touchAction]);
  const s=state(m.modes[0],m.modes[0]==='couple'?2:4);s.phase=m.phase;s.round=m.round;s.equipment={blindfold:true};
  const b={pools:{[m.phase]:{'♥':[m]}},pictures:{}};
  assert.equal(selectMission(s,b,'♥','2')?.id,m.id,'optional accessories must not gate a task');
 }
 assert.match(tasks.find(m=>m.id==='collection_v3_scarf_flow').touchAction,/בכל הגוף/);
});
test('stage 3 starts with the mode-specific kiss and reserves end tasks for the closing turns',()=>{
 for(const [mode,n]of [['couple',2],['foursome',4],['group',3],['group',8]]){
  const s=state(mode,n);
  assert.equal(selectMission(s,bank,'♠','K').id,`requested_v225_kiss_${mode}`);
  const ending=tasks.find(m=>m.id==='agreed_v7_self_demo');
  for(let i=0;i<n*2;i++){
   const t=state(mode,n);t.round=1+Math.floor(i/n);t.turn=i%n;
   const result=selectMission(t,{pools:{3:{'♥':[ending]}},pictures:{}},'♥','Q');
   assert.equal(!!result,i>=n*2-Math.min(3,n));
  }
  const t=state(mode,n);t.round=2;t.turn=n-Math.min(3,n);
  assert.equal(selectMission(t,bank,'♣','J')?.id,ending.id,'ending priority must beat random suit and pair preference');
  const kiss=tasks.find(m=>m.id===`requested_v225_kiss_${mode}`);
  t.round=2;t.turn=0;t.used=[];t.last='';
  assert.equal(selectMission(t,{pools:{3:{'♥':[kiss]}},pictures:{}},'♥','J'),null);
 }
});
test('repeatable tasks may return for another participant but never the same participant after reload',()=>{
 const m={id:'repeat',touchAction:'Repeatable neutral task',repeatForOthers:true,equipmentExplicit:true};
 const b={pools:{2:{'♥':[m]}},pictures:{}};
 let s=state('group',3);s.phase=2;
 assert.equal(selectMission(s,b,'♥','7')?.id,m.id);
 s=JSON.parse(JSON.stringify(s));s.turn=1;s.last='Intervening task';
 assert.equal(selectMission(s,b,'♥','7')?.id,m.id);
 s.turn=0;s.last='Intervening task';assert.equal(selectMission(s,b,'♥','7'),null);
 s.turn=2;assert.equal(selectMission(s,b,'♥','7')?.id,m.id);
 s.turn=1;s.last='Intervening task';assert.equal(selectMission(s,b,'♥','7'),null);
});
test('music tasks and the music controls use direct YouTube URLs for every configured song',()=>{
 const html=readFileSync(new URL('../public/game.html',import.meta.url),'utf8');
 const source=html.slice(html.indexOf('const MUSIC_TRACKS ='),html.indexOf('const musicFiles ='));
 const ctx=vm.createContext({});vm.runInContext(source,ctx);
 const tracks=vm.runInContext('MUSIC_TRACKS',ctx);assert.equal(Object.keys(tracks).length,5);
 for(const [id,track]of Object.entries(tracks)){
  assert.match(track.youtubeUrl,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  for(const m of tasks.filter(m=>m.songId===id))assert.equal(m.youtubeUrl,track.youtubeUrl);
 }
 const elements=new Map();const get=id=>{if(!elements.has(id))elements.set(id,{classList:{remove(){}},setAttribute(){}});return elements.get(id);};
 ctx.document={getElementById:get};ctx.missionSongId=m=>m.songId;ctx.setMusicSource=()=>{};ctx.queueCardFit=()=>{};ctx.hideDanceMusic=()=>{};
 const start=html.indexOf('function renderMissionMusic('),end=html.indexOf('\n}',start)+2;
 vm.runInContext(html.slice(start,end),ctx);
 for(const [id,track] of Object.entries(tracks)){ctx.testMission={songId:id};vm.runInContext('renderMissionMusic(testMission)',ctx);assert.equal(get('missionYoutube').href,track.youtubeUrl);}
});
test('equipment icons show for available required and optional accessories, with a fallback for custom items',()=>{
 const html=readFileSync(new URL('../public/game.html',import.meta.url),'utf8');
 const box={innerHTML:'',classList:{toggle(){}}};
 const ctx=vm.createContext({equipmentSettings:{oil:true,silk:true,blindfold:false,custom:true},equipmentMetadata:[{key:'oil',icon:'🧴',label:'Oil'},{key:'silk',icon:'🪶🧣',label:'Scarves / feathers'},{key:'blindfold',icon:'🙈',label:'Blindfold'},{key:'custom',icon:'',label:'Custom'}],document:{getElementById:()=>box}});
 vm.runInContext(html.slice(html.indexOf('    function equipmentIcon('),html.indexOf('    function renderEquipmentTogglesUI(')),ctx);
 ctx.mission={equipmentExplicit:true,requiredEquipmentAll:['custom'],optionalEquipment:['oil','silk','blindfold']};
 vm.runInContext('renderMissionEquipment(mission)',ctx);
 assert.match(box.innerHTML,/src="\/equipment\/oil.webp"/);assert.match(box.innerHTML,/src="\/equipment\/silk.webp"/);assert.match(box.innerHTML,/✦/);assert(!box.innerHTML.includes('🙈'));
});
