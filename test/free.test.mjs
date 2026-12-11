import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes} from 'node:crypto';
import {createApplication} from '../server.mjs';
import {openStore} from '../store.mjs';

const origin='https://game.example';
const secret=()=>randomBytes(32).toString('base64url');
async function start(config){
 const result=await createApplication({origin,adminEmail:'owner@example.com',authMode:'access-key',...config});
 const {defaultSettings}=await import('../settings.mjs');const cfg=defaultSettings('owner@example.com');cfg.eventChance=[0,0,0];cfg.restoreChance=[0,0,0];await result.db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run('game',JSON.stringify(cfg));
 result.app.listen(0,'127.0.0.1');await once(result.app,'listening');
 return {...result,async call(path,data,auth={}){
  const r=await fetch(`http://127.0.0.1:${result.app.address().port}${path}`,{method:data?'POST':'GET',redirect:'manual',headers:{Origin:origin,...(data?{'Content-Type':'application/json'}:{}),...(auth.cookie?{Cookie:auth.cookie}:{}),...(auth.csrf?{'X-CSRF-Token':auth.csrf}:{})},body:data?JSON.stringify(data):undefined});
  return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie'),cache:r.headers.get('cache-control')};
 },async stop(){await new Promise(resolve=>result.app.close(resolve));await new Promise(resolve=>setImmediate(resolve));}};
}
async function login(app,key){const r=await app.call('/api/auth/key',{key});assert.equal(r.status,200);return {cookie:r.cookie.split(';')[0],csrf:r.json.csrf};}

test('personal keys protect access, are hash-only, rotate, expire and revoke',async()=>{
 const adminKey=secret(),app=await start({adminAccessKey:adminKey});
 try{
  assert.deepEqual((await app.call('/api/config')).json,{authMode:'access-key'});
  assert.equal((await app.call('/api/auth/request',{email:'owner@example.com'})).status,404);
  assert.equal((await app.call('/api/auth/key',{key:secret()})).status,401);
  const owner=await login(app,adminKey);
  assert.equal((await app.call('/api/admin/access',{email:'player@example.com',hours:48},{cookie:owner.cookie})).status,403);
  let grant=await app.call('/api/admin/access',{email:'player@example.com',hours:48},owner);
  assert.equal(grant.status,200);const key=grant.json.accessKey;assert.equal(key.length,43);assert.match(grant.cache,/no-store/);
  const records=await app.db.prepare('SELECT * FROM access_keys').all();assert(!JSON.stringify(records).includes(key));assert(!JSON.stringify(records).includes(adminKey));
  let player=await login(app,key);
  assert.equal((await app.call('/api/admin/users',null,player)).status,403);
  assert(!(JSON.stringify((await app.call('/api/admin/users',null,owner)).json).includes(key)));
  assert.equal((await app.call('/api/session',null,player)).json.pendingHours,48);
  const setup={mode:'couple',players:['A','B'],roles:['male','female'],equipment:{}};
  const begun=await app.call('/api/game/action',{action:'start',setup},player);assert.equal(begun.status,200);
  const current=begun.json.state;
  const parallel=await Promise.all([1,2].map(()=>app.call('/api/game/action',{action:'draw',revision:current.revision},player)));
  assert.deepEqual(parallel.map(x=>x.status).sort(),[200,409]);
  const old=player;player=await login(app,key);assert.equal((await app.call('/api/session',null,old)).status,401);
  grant=await app.call('/api/admin/access',{email:'player@example.com',hours:48},owner);
  assert.notEqual(grant.json.accessKey,key);assert.equal((await app.call('/api/auth/key',{key})).status,401);
  assert.equal((await app.call('/api/session',null,player)).status,401);
  player=await login(app,grant.json.accessKey);
  await app.db.prepare('UPDATE users SET access_until=?,access_hours=NULL WHERE email=?').run(Date.now()-1,'player@example.com');
  assert.equal((await app.call('/api/game',null,player)).status,403);
  assert.equal((await app.call('/api/auth/key',{key:grant.json.accessKey})).status,401);
  await app.call('/api/admin/access',{email:'player@example.com',revoke:true},owner);
  assert.equal((await app.call('/api/session',null,player)).status,401);
  assert.equal(await app.db.prepare('SELECT * FROM access_keys WHERE email=?').get('player@example.com'),undefined);
 }finally{await app.stop();}
});

test('access key login attempts are limited',async()=>{
 const app=await start({adminAccessKey:secret()});
 try{for(let i=0;i<30;i++)assert.equal((await app.call('/api/auth/key',{key:'bad'})).status,401);assert.equal((await app.call('/api/auth/key',{key:'bad'})).status,429);}
 finally{await app.stop();}
});

test('admin key is required, and remote configuration never falls back to local storage',async()=>{
 await assert.rejects(createApplication({origin,adminEmail:'owner@example.com',authMode:'access-key',adminAccessKey:'short'}),/ADMIN_ACCESS_KEY/);
 await assert.rejects(openStore({url:'libsql://missing-token.example'}),/Both/);
 await assert.rejects(openStore({url:'http://insecure.example',authToken:'test'}),/secure/);
});

// An asynchronous libSQL-compatible test double. This exercises the production
// remote adapter and transactions, but is not a live Turso connectivity test.
function remoteDouble(){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');let failing=false,closed=0;
 async function execute({sql,args=[]}){await new Promise(resolve=>setImmediate(resolve));if(failing)throw new Error('Simulated remote outage');const stmt=db.prepare(sql);if(stmt.columns().length)return {rows:stmt.all(...args),rowsAffected:0};const result=stmt.run(...args);return {rows:[],rowsAffected:Number(result.changes)};}
 const client=()=>({execute,async batch(items){db.exec('BEGIN IMMEDIATE');try{const rows=[];for(const item of items)rows.push(await execute(item));db.exec('COMMIT');return rows;}catch(e){db.exec('ROLLBACK');throw e;}},async transaction(){db.exec('BEGIN IMMEDIATE');let complete=false;return {execute,async commit(){db.exec('COMMIT');complete=true;},async rollback(){db.exec('ROLLBACK');complete=true;},close(){if(!complete)db.exec('ROLLBACK');}};},close(){closed++;}});
 return {client,db,fail(value){failing=value;},get closed(){return closed;}};
}

test('remote adapter preserves grants, sessions, progress and task edits after application restart',async()=>{
 const remote=remoteDouble(),adminKey=secret();let app=await start({store:{client:remote.client()},adminAccessKey:adminKey});
 try{
  let owner=await login(app,adminKey);
  const key=(await app.call('/api/admin/access',{email:'player@example.com',hours:48},owner)).json.accessKey;
  const player=await login(app,key);
  await app.call('/api/game/action',{action:'start',setup:{mode:'couple',players:['A','B'],roles:['male','female'],equipment:{}}},player);
  const before=(await app.call('/api/game',null,player)).json.state;
  const task=(await app.call('/api/admin/missions',null,owner)).json.missions[0];
  await app.call('/api/admin/mission',{id:task.id,text:'Persistence check',english:'Persistence check',seconds:60},owner);
  await app.stop();assert.equal(remote.closed,1);
  app=await start({store:{client:remote.client()},adminAccessKey:adminKey});
  assert.equal((await app.call('/api/session',null,player)).status,200);
  assert.deepEqual((await app.call('/api/game',null,player)).json.state,before);
  assert.equal((await app.call('/api/admin/missions',null,owner)).json.missions.find(x=>x.id===task.id).touchAction,'Persistence check');
  remote.fail(true);assert.equal((await app.call('/api/session',null,player)).status,500);remote.fail(false);
  assert.equal((await app.call('/api/session',null,player)).status,200);
  // Rotating the admin key revokes only old admin sessions, not player progress.
  await app.stop();const newKey=secret();app=await start({store:{client:remote.client()},adminAccessKey:newKey});
  assert.equal((await app.call('/api/session',null,owner)).status,401);
  assert.equal((await app.call('/api/auth/key',{key:adminKey})).status,401);
  owner=await login(app,newKey);assert.equal((await app.call('/api/session',null,owner)).json.role,'admin');
  assert.equal((await app.call('/api/session',null,player)).status,200);
 }finally{remote.fail(false);await app.stop();remote.db.close();}
});

test('remote transactions roll back partial writes',async()=>{
 const remote=remoteDouble(),store=await openStore({client:remote.client()});
 try{
  await assert.rejects(store.transaction(async tx=>{await tx.prepare('INSERT INTO users(email,created) VALUES(?,?)').run('rollback@example.com',Date.now());throw new Error('stop');}),/stop/);
  assert.equal(await store.prepare('SELECT * FROM users WHERE email=?').get('rollback@example.com'),undefined);
 }finally{store.close();remote.db.close();}
});

test('personal task edits are isolated, validated, resettable and persistent',async()=>{
 const remote=remoteDouble(),adminKey=secret();let app=await start({store:{client:remote.client()},adminAccessKey:adminKey});
 try{
  const owner=await login(app,adminKey);
  const grant=async email=>login(app,(await app.call('/api/admin/access',{email,hours:48},owner)).json.accessKey);
  const alice=await grant('alice@example.com'),bob=await grant('bob@example.com');
  const list=async auth=>(await app.call('/api/personal/missions',null,auth)).json.missions;
  const task=(await list(alice))[0],edit={id:task.id,text:'A private task',english:'My task',seconds:75,email:'bob@example.com'};
  assert.equal((await app.call('/api/personal/missions')).status,401);
  assert.equal((await app.call('/api/personal/mission',edit,{cookie:alice.cookie})).status,403);
  assert.equal((await app.call('/api/personal/mission',{...edit,seconds:0},alice)).status,400);
  assert.equal((await app.call('/api/personal/mission',{...edit,id:'missing'},alice)).status,404);
  assert.equal((await app.call('/api/personal/mission',edit,alice)).status,200);
  assert.equal((await list(alice))[0].touchAction,edit.text);
  assert.equal((await list(bob))[0].touchAction,task.touchAction);
  assert.equal((await app.call('/api/admin/missions',null,owner)).json.missions[0].touchAction,task.touchAction);
  await app.stop();app=await start({store:{client:remote.client()},adminAccessKey:adminKey});
  assert.equal((await list(alice))[0].durationSec,75);
  assert.equal((await list(alice))[0].personal,true);
  await app.call('/api/admin/mission',{...edit,text:'Updated master'},owner);
  assert.equal((await list(alice))[0].touchAction,edit.text);
  await app.call('/api/personal/mission',{id:task.id,reset:true},alice);
  assert.equal((await list(alice))[0].touchAction,'Updated master');
  assert.equal((await list(alice))[0].personal,false);
  await app.db.prepare('UPDATE users SET access_until=?,access_hours=NULL WHERE email=?').run(Date.now()-1,'alice@example.com');
  assert.equal((await app.call('/api/personal/missions',null,alice)).status,403);
  assert.equal((await app.call('/api/personal/mission',edit,alice)).status,403);
 }finally{await app.stop();remote.db.close();}
});

test('draws use personal edits while an already open card remains unchanged',async()=>{
 const adminKey=secret(),app=await start({adminAccessKey:adminKey});
 try{
  const owner=await login(app,adminKey);
  const missions=(await app.call('/api/personal/missions',null,owner)).json.missions;
  for(const m of missions)assert.equal((await app.call('/api/personal/mission',{id:m.id,text:'Personal draw marker',english:'Personal draw marker',seconds:75},owner)).status,200);
  let result=await app.call('/api/game/action',{action:'start',setup:{mode:'couple',players:['A','B'],roles:['male','female'],equipment:{}}},owner);
  result=await app.call('/api/game/action',{action:'draw',revision:result.json.state.revision},owner);
  assert.equal(result.status,200);
  assert.match(JSON.stringify(result.json.state),/Personal draw marker/);
  const before=result.json.state;
  for(const m of missions)await app.call('/api/personal/mission',{id:m.id,reset:true},owner);
  assert.deepEqual((await app.call('/api/game',null,owner)).json.state,before);
 }finally{await app.stop();}
});
