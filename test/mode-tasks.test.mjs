import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectMission} from '../engine.mjs';
import {Script,createContext} from 'node:vm';
const bank=JSON.parse(readFileSync(new URL('../server-data/missions.json',import.meta.url)));
const entries=Object.entries(bank.pools).flatMap(([phase,pool])=>Object.values(pool).flat().filter(m=>m.id.startsWith('requested_v225_')).map(m=>({phase:Number(phase),m})));
test('new mode variants draw only in their mode and blindfold tasks require equipment',()=>{
 assert.equal(entries.length,18);
 for(const {phase,m} of entries)for(const mode of ['couple','foursome','group'])for(const blindfold of [false,true]){
  const state={mode,phase,round:m.round,turn:0,players:Array(mode==='couple'?2:mode==='group'?3:4).fill('P'),roles:[],equipment:{blindfold}};
  const isolated={pools:{[phase]:{'♥':[m]}},pictures:{}};
  const result=selectMission(state,isolated,'♥','2');
  const expected=m.modes.includes(mode)&&(!m.requiredEquipmentAll||blindfold);
  assert.equal(result?.id||null,expected?m.id:null,`${m.id}, ${mode}, ${blindfold}`);
  assert(bank.translations[m.touchAction]);
 }
});
test('chosen participants do not receive an automatic partner instruction',()=>{
 const html=readFileSync(new URL('../public/game.html',import.meta.url),'utf8');
 const fn=html.slice(html.indexOf('    function evaluateCardDetails('),html.indexOf('    function renderMissionText('));
 for(const mode of ['foursome','group']){
  const context=createContext({currentMode:mode,modeConfigs:{[mode]:{redBadge:'automatic',blackBadge:'automatic'}}});
  new Script(fn).runInContext(context);
  for(const {m} of entries.filter(e=>e.m.modes.includes(mode))){
   context.card={suit:'♥',value:'2',mission:m};
   const details=new Script('evaluateCardDetails(card)').runInContext(context);
   assert.equal(details.partnerText,'בחירת משתתפים לפי הקלף');
   assert.equal(details.mission.touchAction,m.touchAction);
  }
 }
});
