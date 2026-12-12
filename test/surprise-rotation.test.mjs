import test from 'node:test';
import assert from 'node:assert/strict';
import {startGame,pickSurprise,applyAction,publicState} from '../game.mjs';
const setup=n=>({mode:n===2?'couple':'group',players:Array.from({length:n},(_,i)=>'P'+i),roles:Array(n).fill('any'),equipment:{chaser:true}});
function rng(...values){return max=>{const v=values.shift()??0;assert(v>=0&&v<max);return v;};}
test('all three surprise types can address an individual or everyone, for 2 to 8 players',()=>{
 for(let n=2;n<=8;n++)for(let kind=0;kind<3;kind++){
  const s=startGame(setup(n));
  const individual=pickSurprise(s,rng(kind,99,0));assert.equal(individual.type,['remove','shot','choice'][kind]);assert.equal(individual.targets.length,1);
  const all=pickSurprise(s,rng(kind,0));assert.equal(all.targets.length,n);assert.deepEqual(all.pending,all.targets);
 }
});
test('recipient rotation reaches everyone and allows two but never three consecutive personal surprises',()=>{
 const s=startGame(setup(8)),seen=new Set();
 for(let i=0;i<8;i++)seen.add(pickSurprise(s,max=>max-1).targets[0]);assert.equal(seen.size,8);
 const first=s.surpriseLast;
 const second=pickSurprise(s,rng(0,99,0));assert.equal(second.targets[0],first);assert.equal(s.surpriseStreak,2);
 const third=pickSurprise(s,rng(0,99,0));assert.notEqual(third.targets[0],first);assert.equal(s.surpriseStreak,1);
 const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(pickSurprise(restored,max=>max-1),pickSurprise(s,max=>max-1));
});
test('group choice preserves independent decisions, progress on reload, and mission turn',()=>{
 let s=startGame(setup(3));s.event={type:'choice',targets:[0,1,2],pending:[0,1,2]};
 const act=choice=>{s=applyAction(s,'event',{revision:s.revision,choice},{}).state;};
 const revision=s.revision;act('remove');assert.deepEqual(s.removedCounts,[1,0,0]);assert.deepEqual(s.event.pending,[1,2]);
 assert.throws(()=>applyAction(s,'event',{revision,choice:'remove'},{}));
 s=JSON.parse(JSON.stringify(s));assert.deepEqual(publicState(s,{}).event.pending,[1,2]);
 assert.throws(()=>applyAction(s,'next',{revision:s.revision},{}));
 act('shot');act('remove');assert.equal(s.event,null);assert.equal(s.turn,0);assert.deepEqual(s.removedCounts,[1,0,1]);
});
test('all surprise types permit swapping shot/removal, never skipping; restore stays separate',()=>{
 for(const type of ['remove','shot','choice'])for(const choice of ['remove','shot']){
  const s=startGame(setup(3));s.event={type,targets:[2],pending:[2]};
  assert.throws(()=>applyAction(s,'event',{revision:s.revision,choice:'skip'},{}));
  applyAction(s,'event',{revision:s.revision,choice},{});
  assert.equal(s.event,null);assert.deepEqual(s.removedCounts,[0,0,choice==='remove'?1:0]);
 }
 const s=startGame(setup(3));s.event={type:'restore',targets:[2],pending:[2]};s.removedCounts=[0,0,1];
 assert.throws(()=>applyAction(s,'event',{revision:s.revision,choice:'shot'},{}));
 applyAction(s,'event',{revision:s.revision,choice:'restore'},{});assert.deepEqual(s.removedCounts,[0,0,0]);
 s.equipment.chaser=false;s.event={type:'shot',targets:[1],pending:[1]};
 assert.throws(()=>applyAction(s,'event',{revision:s.revision,choice:'shot'},{}));
 applyAction(s,'event',{revision:s.revision,choice:'remove'},{});assert.equal(s.event,null);
 assert.equal(pickSurprise(s,rng(0,99,0)).type,'remove');
});
test('subset surprises choose two or three unique valid players, distinct from everyone',()=>{
 for(let n=3;n<=8;n++)for(const size of [0,Math.min(3,n-1)-2]){
  const s=startGame(setup(n)),e=pickSurprise(s,rng(0,30,size));
  assert.equal(e.targets.length,size+2);assert.equal(new Set(e.targets).size,e.targets.length);
  assert(e.targets.length<n);assert(e.targets.every(i=>i>=0&&i<n));assert.deepEqual(e.pending,e.targets);
 }
});
