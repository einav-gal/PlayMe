import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/demo.js',import.meta.url),'utf8');
function harness(){
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',classList:{toggle(){},contains(){return true;}},focus(){}});return elements.get(id);};
 const ctx=vm.createContext({document:{getElementById:get,documentElement:{}},localStorage:{getItem(){return 'he';}},window:{scrollTo(){}},clearInterval,Date,Math});
 vm.runInContext(source.slice(0,source.indexOf('translate();names();')),ctx);
 vm.runInContext("players=[{name:'A'},{name:'B'},{name:'C'}];show=()=>{lastPanel='play'};stageIntro=()=>{lastPanel='transition'};finish=()=>{lastPanel='finish'};var lastPanel='';",ctx);
 return {ctx,get,run:code=>vm.runInContext(code,ctx)};
}
test('preview plans exactly two ordered surprises for different participants in every supported roster',()=>{
 const {run}=harness();
 for(let n=2;n<=8;n++)for(const r of [0,.1,.49,.75,.999999]){
  const events=JSON.parse(run(`JSON.stringify(planDemoSurprises(${n},()=>${r}))`));
  assert.equal(events.length,2);assert.equal(events[0].type,'shot');assert.equal(events[1].type,'clothing');
  assert.notEqual(events[0].actor,events[1].actor);
  assert.ok(events.every(e=>e.actor>=0&&e.actor<n&&!e.shown));
  assert.ok(events[0].after>=1&&events[0].after<=2);assert.ok(events[1].after>=3&&events[1].after<=5);
 }
 assert.notEqual(run('planDemoSurprises(3,()=>0)[0].after'),run('planDemoSurprises(3,()=>.99)[0].after'));
});
test('skipped stages still show each surprise once and continuing reaches the finish',()=>{
 const {run,get}=harness();
 run('surprises=planDemoSurprises(3,()=>0);for(const e of surprises){e.targets=[e.actor];e.pending=[e.actor];}index=6;proceed()');
 assert.equal(run('activeSurprise.type'),'shot');assert.equal(get('surprisePlayer').textContent,'A');
 run("language='en';renderSurprise()");assert.equal(get('surpriseTitle').textContent,'Time for a shot');
 assert.equal(run('surprises.filter(e=>e.shown).length'),1);
 get('surpriseSkip').onclick();
 assert.equal(run('activeSurprise.type'),'clothing');assert.equal(get('surprisePlayer').textContent,'B');
 get('surpriseDone').onclick();assert.equal(run('lastPanel'),'finish');assert.equal(run('activeSurprise'),null);
 run('proceed()');assert.equal(run('activeSurprise'),null);assert.equal(run('surprises.filter(e=>e.shown).length'),2);
});
test('ordinary preview flow pauses at scheduled boundaries without adding or skipping mission cards',()=>{
 const {run,get}=harness();
 run('surprises=planDemoSurprises(3,()=>.99);index=0;');
 run('advance()');assert.equal(run('index'),1);assert.equal(run('lastPanel'),'play');
 run('advance()');assert.equal(run('activeSurprise.type'),'shot');assert.equal(run('index'),2);
 get('surpriseDone').onclick();assert.equal(run('lastPanel'),'transition');assert.equal(run('index'),2);
 run('advance();advance();advance()');assert.equal(run('activeSurprise.type'),'clothing');assert.equal(run('index'),5);
 get('surpriseSkip').onclick();assert.equal(run('lastPanel'),'play');assert.equal(run('index'),5);
 run('advance()');assert.equal(run('lastPanel'),'finish');
});

test('preview audiences include everyone or a unique subset, with alternatives instead of skipping',()=>{
 const {run,get}=harness();
 for(const r of [0,.3,.99]){
  const events=JSON.parse(run(`JSON.stringify(planDemoSurprises(3,()=>${r}))`));
  for(const e of events){assert.equal(e.targets.length,r===0?3:r===.3?2:1);assert.equal(new Set(e.targets).size,e.targets.length);assert.deepEqual(e.pending,e.targets);}
 }
 run('surprises=planDemoSurprises(3,()=>0);index=6;proceed()');
 assert.match(get('surprisePlayer').textContent,/לכולם/);assert.match(get('surpriseSkip').textContent,/להסיר/);
 get('surpriseSkip').onclick();assert.equal(run('activeSurprise.pending.length'),2);
 get('surpriseDone').onclick();get('surpriseDone').onclick();
 assert.equal(run('activeSurprise.type'),'clothing');assert.match(get('surpriseSkip').textContent,/צ׳ייסר/);
});
