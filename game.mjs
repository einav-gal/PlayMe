import './public/address.js';
import {randomUUID,randomInt} from 'node:crypto';
import {selectMission} from './engine.mjs';
export class GameError extends Error { constructor(message,status=400){super(message);this.status=status;} }
const choose=a=>a[randomInt(a.length)];
const values={1:['2','3','4','5','6'],2:['7','8','9','10'],3:['J','Q','K','A']};
export function startGame(input,catalog=['oil','ice','blindfold','silk','whip','toys','vibrators','chaser'].map(key=>({key,enabled:true}))){
 const {mode,players,roles,equipment}=input;
 if(!['couple','foursome','group'].includes(mode)||!Array.isArray(players))throw new GameError('הרכב המשתתפים אינו תקין.');
 const n=players.length;
 if(mode==='couple'?n!==2:mode==='foursome'?n!==4:n<3||n>8)throw new GameError('מספר המשתתפים אינו מתאים להרכב.');
 if(!players.every(p=>typeof p==='string'&&p.trim().length>0&&p.length<=50)||!Array.isArray(roles)||roles.length!==n||!roles.every(r=>['any','male','female'].includes(r)))throw new GameError('בדקו את שמות המשתתפים ואת ההתאמות.');
 return {id:randomUUID(),revision:1,mode,players:players.map(p=>p.trim()),roles,equipment:Object.fromEntries(catalog.map(e=>[e.key,e.enabled&&equipment?.[e.key]===true])),phase:1,round:1,turn:0,card:null,complete:false,used:[],last:'',lastPlayer:[],lastDraw:[],sequence:0,remaining:null};
}
// A shuffled recipient pool spreads surprises around; occasional repeats are capped at two.
export function pickSurprise(state, rng=randomInt){
 const n=state.players.length;
 const kinds=state.equipment.chaser?['remove','shot','choice']:['remove'];
 const type=kinds[rng(kinds.length)];
 let targets;
 const audienceRoll=rng(100);
 if(audienceRoll<15){targets=state.players.map((_,i)=>i);state.surpriseLast=null;state.surpriseStreak=0;}
 else if(n>=3 && audienceRoll<50){
  const count=2+rng(Math.min(3,n-1)-1),available=state.players.map((_,i)=>i);
  targets=[];
  while(targets.length<count)targets.push(available.splice(rng(available.length),1)[0]);
  state.surpriseLast=null;state.surpriseStreak=0;
 }
 else {
  let actor;
  const last=state.surpriseLast;
  if(Number.isInteger(last)&&state.surpriseStreak<2&&rng(100)<20){actor=last;}
  else {
   state.surprisePool=(state.surprisePool||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<n);
   let candidates=state.surprisePool.filter(i=>i!==last);
   if(!candidates.length){state.surprisePool=state.players.map((_,i)=>i);candidates=state.surprisePool.filter(i=>i!==last);}
   actor=candidates[rng(candidates.length)];
   state.surprisePool=state.surprisePool.filter(i=>i!==actor);
  }
  state.surpriseStreak=actor===last?(state.surpriseStreak||0)+1:1;
  state.surpriseLast=actor;targets=[actor];
 }
 return {type,targets,pending:[...targets]};
}
export function applyAction(state,action,input,bank,settings={eventChance:[30,40,50],restoreChance:[0,8,10]}){
 if(input.revision!==state.revision)throw new GameError('המשחק התעדכן בחלון אחר. מרעננים את התור.',409);
 let message='';
 state.removedCounts??=state.players.map(()=>0);
 if(state.event&&action!=='event')throw new GameError('בחרו צ׳ייסר או הסרת פריט לבוש בחלונית ההפתעה.');
 if(action==='event'){
  if(!state.event||!['remove','shot','restore'].includes(input.choice))throw new GameError('בחירה לא תקינה.');
  const type=state.event.type;
  const allowed={choice:['remove','shot'],remove:['remove','shot'],shot:['remove','shot'],restore:['restore']};
  if(!allowed[type]?.includes(input.choice)||input.choice==='shot'&&!state.equipment.chaser)throw new GameError('האפשרות אינה זמינה.');
  // Legacy saved events address the current turn; new group events resolve one person at a time.
  const pending=state.event.pending||[state.turn],actor=pending[0];
  if(!Number.isInteger(actor)||actor<0||actor>=state.players.length)throw new GameError('משתתף לא תקין.');
  if(input.choice==='remove')state.removedCounts[actor]++;
  if(input.choice==='restore')state.removedCounts[actor]=Math.max(0,state.removedCounts[actor]-1);
  pending.shift();
  if(pending.length)state.event.pending=pending;else state.event=null;
  state.revision++;return {state,message};
 }

 if(action==='draw'||action==='reroll'){
  if(state.complete)throw new GameError('השלב הסתיים. בחרו כיצד להמשיך.');
  if(action==='draw'&&state.card)return {state,message};
  if(action==='reroll'&&!state.card)throw new GameError('יש לשלוף קלף תחילה.');
  const card=action==='reroll'?{...state.card}:{phase:state.phase,suit:choose(state.mode==='foursome'&&state.phase===1&&state.round===1?['♠','♣']:['♥','♦','♠','♣']),value:choose(values[state.phase]),restoreClothing:false};
  const m=selectMission(state,bank,card.suit,card.value);
  if(m){card.mission=m;card.id=randomUUID();state.card=card;state.remaining=m.durationSec||150;
   if(action==='draw'){
    const roll=randomInt(100),restore=settings.restoreChance[state.phase-1],choice=settings.eventChance[state.phase-1];
    if(roll<restore&&state.removedCounts[state.turn]>0)state.event={type:'restore',targets:[state.turn],pending:[state.turn]};
    else if(roll>=restore&&roll<restore+choice)state.event=pickSurprise(state);
   }}
  else if(action==='draw'){advance(state);message='אין משימה מתאימה שלא תחזור על עצמה. עוברים לתור הבא.';}
  else message='אין כרגע משימה אחרת שמתאימה. אפשר לעבור לתור הבא.';
 }else if(action==='next'){
  if(state.complete)throw new GameError('השלב כבר הסתיים.');
  advance(state);
 }else if(action==='phase'||action==='bonus'){
  if(!state.complete)throw new GameError('יש לסיים את השלב הנוכחי.');
  state.phase=action==='phase'?(state.phase%3)+1:state.phase;state.round=action==='bonus'?2:1;state.turn=0;state.complete=false;state.card=null;state.remaining=null;
 }else throw new GameError('פעולה לא מוכרת.');
 state.revision++;
 return {state,message};
}
function advance(s){s.card=null;s.remaining=null;s.turn++;if(s.turn>=s.players.length){s.turn=0;if(s.round===1)s.round=2;else s.complete=true;}}
export function publicState(s,translations){
 if(!s)return null;
 const {id,revision,mode,players,roles,equipment,phase,round,turn,card,complete,remaining}=s;
 const t={};translations=s.cardTranslations||translations;if(card)for(const k of ['touchAction','stripAction','durationText','oilStatus']){const text=card.mission[k];if(text&&translations[text])t[text]=translations[text];}
 let displayCard=card;
 if(card){
  const red=['♥','♦'].includes(card.suit);
  const partner=card.mission.partnerChoice?'any':roles[mode==='foursome'?(turn^(red?3:1)):mode==='couple'?(turn^1):(turn+1)%players.length];
  const mission={...card.mission};
  for(const field of ['touchAction','stripAction'])if(mission[field]){
   const original=mission[field];mission[field]=globalThis.frictionAddress(original,roles[turn],partner);
   if(t[original])t[mission[field]]=t[original];
  }
  displayCard={...card,mission};
 }
 return {id,revision,mode,players,roles,equipment,phase,round,turn,card:displayCard,complete,remaining,event:s.event||null,removedCounts:s.removedCounts||players.map(()=>0),translations:t};
}
