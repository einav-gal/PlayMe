import http from 'node:http';
import {resendMailer} from './mail.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import {openStore} from './store.mjs';
import {startGame,applyAction,publicState,GameError} from './game.mjs';
import {defaultSettings,validateSettings,flattenBank} from './settings.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const hash=s=>createHash('sha256').update(s).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
const normalizeEmail=s=>typeof s==='string'?s.trim().toLowerCase():'';
const emailOK=s=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export async function createApplication(config){
 const authMode=config.authMode||'email';
 if(!['email','access-key'].includes(authMode))throw new Error('AUTH_MODE must be email or access-key.');
 if(authMode==='access-key'&&(typeof config.adminAccessKey!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(config.adminAccessKey)))throw new Error('ADMIN_ACCESS_KEY must be a random 32–128 character key.');
 const admin=normalizeEmail(config.adminEmail);if(!emailOK(admin))throw new Error('ADMIN_EMAIL is required.');
 const db=await openStore(config.store||config.database||':memory:');
 const origin=new URL(config.origin).origin,now=()=>Date.now(),secure=origin.startsWith('https:');
 const base=JSON.parse(readFileSync(resolve(root,'server-data/missions.json'),'utf8'));
 await db.transaction(async tx=>{
  // Demoting a prior administrator must also revoke all of their credentials.
  await tx.prepare("DELETE FROM sessions WHERE email IN (SELECT email FROM users WHERE role='admin' AND email<>?)").run(admin);
  await tx.prepare("DELETE FROM access_keys WHERE email IN (SELECT email FROM users WHERE role='admin' AND email<>?)").run(admin);
  await tx.prepare("UPDATE users SET role='player',active=0 WHERE role='admin' AND email<>?").run(admin);
  await tx.prepare("INSERT INTO users(email,role,active,created) VALUES(?,'admin',1,?) ON CONFLICT(email) DO UPDATE SET role='admin',active=1").run(admin,now());
  if(config.adminAccessKey){
   if(!/^[A-Za-z0-9_-]{32,128}$/.test(config.adminAccessKey))throw new Error('Invalid ADMIN_ACCESS_KEY.');
   const digest=hash(config.adminAccessKey),old=await tx.prepare('SELECT digest FROM access_keys WHERE email=?').get(admin);
   if(!old||old.digest!==digest)await tx.prepare('DELETE FROM sessions WHERE email=?').run(admin);
   await tx.prepare('INSERT INTO access_keys(email,digest,created) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET digest=excluded.digest,created=excluded.created').run(admin,digest,now());
  }else await tx.prepare('DELETE FROM access_keys WHERE email=?').run(admin);
  const previous=await tx.prepare('SELECT json FROM settings WHERE id=?').get('auth-policy');
  if(authMode==='email'&&previous?.json!==JSON.stringify('email')){
   await tx.prepare("DELETE FROM sessions WHERE email IN (SELECT email FROM users WHERE role='player')").run();
   await tx.prepare("DELETE FROM access_keys WHERE email IN (SELECT email FROM users WHERE role='player')").run();
  }
  await tx.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run('auth-policy',JSON.stringify(authMode));
 });
 async function audit(email,event,subject=''){(await db.prepare('INSERT INTO audit(email,event,subject,created) VALUES(?,?,?,?)').run(email,event,subject,now()));}
 async function rate(key,max,window){const k=hash(key),r=(await db.prepare('SELECT * FROM limits WHERE key=?').get(k));if(!r||r.reset<now()){(await db.prepare('INSERT INTO limits(key,count,reset) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=1,reset=excluded.reset').run(k,now()+window));return;}if(r.count>=max)throw new GameError('יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',429);(await db.prepare('UPDATE limits SET count=count+1 WHERE key=?').run(k));}
 async function userFrom(req){const match=(req.headers.cookie||'').match(/(?:^|;\s*)friction_session=([A-Za-z0-9_-]{43})(?:;|$)/);if(!match)return null;const u=(await db.prepare('SELECT users.*,sessions.csrf,sessions.digest FROM sessions JOIN users USING(email) WHERE sessions.digest=? AND sessions.expires>? AND users.active=1').get(hash(match[1]),now()));return u||null;}
 function entitlement(u){return u?.role==='admin'||!!(u?.active&&(u.access_hours>0||u.access_until>now()));}
 function tasks(b){return [...Object.entries(b.pools).flatMap(([phase,suits])=>Object.entries(suits).flatMap(([suit,items])=>items.map(t=>({...t,phase:Number(phase),suit})))),...Object.entries(b.pictures).flatMap(([value,items])=>items.map(t=>({...t,phase:value==='10'?2:3,value})))];}
 async function bank(email){
  const b=structuredClone(base),all=[...Object.values(b.pools).flatMap(x=>Object.values(x).flat()),...Object.values(b.pictures).flat()];
  const rows=await db.prepare('SELECT id,json FROM overrides').all();
  if(email)rows.push(...await db.prepare('SELECT id,json FROM personal_overrides WHERE email=?').all(email));
  for(const row of rows){const task=all.find(t=>t.id===row.id);if(!task)continue;const update=JSON.parse(row.json);Object.assign(task,update);if(update.english)b.translations[task.touchAction]=update.english;else delete b.translations[task.touchAction];delete task.english;}
  return b;
 }
 async function settings(){const row=await db.prepare('SELECT json FROM settings WHERE id=?').get('game');const cfg=row?JSON.parse(row.json):defaultSettings(admin);if([`mailto:${admin}?subject=FRICTION`,'mailto:einav@moondigital.co.il?subject=FRICTION'].includes(cfg.purchaseUrl))cfg.purchaseUrl=defaultSettings(admin).purchaseUrl;return cfg;}
 async function getGame(email){const row=(await db.prepare('SELECT state FROM games WHERE email=?').get(email));return row?JSON.parse(row.state):null;}
 async function saveGame(email,state,store=db){(await store.prepare('INSERT INTO games(email,state,updated) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET state=excluded.state,updated=excluded.updated').run(email,JSON.stringify(state),now()));}
 function response(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));}
 const cookie=(val,age)=>`friction_session=${val}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure?'; Secure':''}`;
 async function body(req){let bytes=0,text='';for await(const part of req){bytes+=part.length;if(bytes>65536)throw new GameError('הבקשה גדולה מדי.',413);text+=part;}try{const data=JSON.parse(text||'{}');if(!data||Array.isArray(data)||typeof data!=='object')throw 0;return data;}catch{throw new GameError('בקשה לא תקינה.');}}
 const mime={'.ttf':'font/ttf','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 function file(res,name){const path=resolve(root,'public',name);res.writeHead(200,{'Content-Type':mime[extname(name)]||'text/plain'});res.end(readFileSync(path));}
 let pending=Promise.resolve();
 const serialized=fn=>{const result=pending.then(fn);pending=result.catch(()=>{});return result;};
 const handle=async(req,res,input)=>{
  res.setHeader('Cache-Control','no-store, private');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   if(!['GET','POST'].includes(req.method))throw new GameError('פעולה לא נתמכת.',405);
   if(req.method==='POST'){
    if(req.headers.origin!==origin)throw new GameError('הבקשה נחסמה.',403);
    if(!String(req.headers['content-type']).startsWith('application/json'))throw new GameError('נדרש JSON.',415);

   }
   if(req.method==='GET'&&path==='/address.js')return file(res,'address.js');
   const ip=config.trustProxy?String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',')[0].trim():req.socket.remoteAddress;
   if(req.method==='GET'&&/^\/equipment\/(oil|blindfold|chaser|toys|whip|vibrators|silk|ice)\.webp$/.test(path))return file(res,path.slice(1));
   if(req.method==='GET'&&/^\/roles\/(man|woman|unisex)(?:-v19)?\.(?:webp|svg)$/.test(path))return file(res,path.slice(1));
   if(path==='/health'&&req.method==='GET')return response(res,200,{ok:true});
   if(path==='/api/config'&&req.method==='GET')return response(res,200,{authMode,adminKeyEnabled:!!config.adminAccessKey});
   if(path==='/api/auth/key'&&req.method==='POST'){
    if(authMode!=='access-key'&&!config.adminAccessKey)throw new GameError('דרך הכניסה הזו אינה פעילה.',404);
    await rate('key-ip:'+ip,30,900000);
    const key=typeof input.key==='string'?input.key.trim():'';
    const email=normalizeEmail(input.email);
    if(!emailOK(email))throw new GameError('המייל או הקוד אינם תואמים, או שהגישה הסתיימה.',401);
    if(!/^[A-Za-z0-9_-]{32,128}$/.test(key))throw new GameError('המייל או הקוד אינם תואמים, או שהגישה הסתיימה.',401);
    const sid=token(),csrf=token();
    const user=await db.transaction(async tx=>{
     const account=await tx.prepare('SELECT users.* FROM access_keys JOIN users USING(email) WHERE access_keys.digest=? AND users.active=1').get(hash(key));
     if(!account||account.email!==email||!entitlement(account)||(authMode==='email'&&account.role!=='admin'))throw new GameError('המייל או הקוד אינם תואמים, או שהגישה הסתיימה.',401);
     await tx.prepare('DELETE FROM sessions WHERE email=?').run(account.email);
     await tx.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(sid),account.email,csrf,now()+7*86400000);
     await tx.prepare('INSERT INTO audit(email,event,subject,created) VALUES(?,?,?,?)').run(account.email,'key-login','',now());
     return account;
    });
    res.setHeader('Set-Cookie',cookie(sid,7*86400));return response(res,200,{ok:true,csrf,role:user.role});
   }
   if(path==='/api/auth/request'&&req.method==='POST'){
    if(authMode!=='email')throw new GameError('הכניסה למשחק היא באמצעות קוד אישי.',404);
    const email=normalizeEmail(input.email);if(!emailOK(email))throw new GameError('כתובת המייל אינה תקינה.');
    await rate('request-ip:'+ip,20,3600000);await rate('request-email:'+email,5,900000);
    if(!config.sendMail)throw new GameError('שירות הכניסה במייל עדיין לא הוגדר.',503);
    const u=(await db.prepare('SELECT * FROM users WHERE email=? AND active=1').get(email));
    if(u&&entitlement(u)){
     const code=String(randomInt(10000000,100000000));
     (await db.prepare('INSERT INTO codes(email,digest,expires,attempts) VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET digest=excluded.digest,expires=excluded.expires,attempts=0').run(email,hash(email+':'+code),now()+600000));
     try{await config.sendMail({to:email,code});}catch{(await db.prepare('DELETE FROM codes WHERE email=?').run(email));throw new GameError('לא ניתן לשלוח קוד כרגע. נסו שוב בהמשך.',503);}
    }
    return response(res,200,{message:'אם הכתובת רשומה ומורשית, יישלח אליה קוד כניסה. הקוד תקף לעשר דקות.'});
   }
   if(path==='/api/auth/verify'&&req.method==='POST'){
    if(authMode!=='email')throw new GameError('הכניסה למשחק היא באמצעות קוד אישי.',404);
    const email=normalizeEmail(input.email),code=String(input.code||'');await rate('verify-ip:'+ip,30,900000);
    const record=(await db.prepare('SELECT * FROM codes WHERE email=?').get(email));
    if(!record||record.expires<now()||record.attempts>=5)throw new GameError('הקוד שגוי או שפג תוקפו.',401);
    (await db.prepare('UPDATE codes SET attempts=attempts+1 WHERE email=?').run(email));
    if(!equal(hash(email+':'+code),record.digest))throw new GameError('הקוד שגוי או שפג תוקפו.',401);
    const u=(await db.prepare('SELECT * FROM users WHERE email=? AND active=1').get(email));if(!u||!entitlement(u))throw new GameError('אין גישה לחשבון.',403);
    const sid=token(),csrf=token();await db.transaction(async tx=>{await tx.prepare('DELETE FROM codes WHERE email=?').run(email);await tx.prepare('DELETE FROM sessions WHERE email=?').run(email);await tx.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(sid),email,csrf,now()+7*86400000);});
    res.setHeader('Set-Cookie',cookie(sid,7*86400));await audit(email,'login');return response(res,200,{ok:true,csrf,role:u.role});
   }
   if(path==='/api/demo'&&req.method==='GET'){
    const cfg=await settings(),b=await bank(),all=flattenBank(b);
    const missions=cfg.demoIds.map(id=>all.find(t=>t.id===id)).filter(Boolean).map(t=>({...t,stripAction:'',english:b.translations[t.touchAction]||''}));
    return response(res,200,{missions,purchaseUrl:cfg.purchaseUrl});
   }
   const u=await userFrom(req);
   if(path==='/api/session'&&req.method==='GET'){
    if(!u)return response(res,401,{error:'יש להתחבר כדי לשחק.'});
    return response(res,200,{email:u.email,role:u.role,authMode,csrf:u.csrf,allowed:entitlement(u),expires:u.access_until,pendingHours:u.access_hours||null});
   }
   if(path.startsWith('/api/')){
    if(!u)throw new GameError('ההתחברות הסתיימה או שנפתח החשבון במכשיר אחר.',401);
    if(req.method==='POST'&&!equal(String(req.headers['x-csrf-token']||''),u.csrf))throw new GameError('יש לרענן את ההתחברות.',403);
    if(path==='/api/logout'&&req.method==='POST'){(await db.prepare('DELETE FROM sessions WHERE digest=?').run(u.digest));res.setHeader('Set-Cookie',cookie('',0));return response(res,200,{ok:true});}
    if(path.startsWith('/api/admin/')){
     if(u.role!=='admin')throw new GameError('אין הרשאת ניהול.',403);
     if(path==='/api/admin/settings'&&req.method==='GET')return response(res,200,await settings());
     if(path==='/api/admin/settings'&&req.method==='POST'){
      let cfg;try{cfg=validateSettings(input,await bank());}catch(e){throw new GameError(e.message);}
      await db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run('game',JSON.stringify(cfg));
      await audit(u.email,'edit-settings');return response(res,200,{ok:true});
     }
     if(path==='/api/admin/users'&&req.method==='GET')return response(res,200,{users:(await db.prepare('SELECT email,role,active,access_until,access_hours,created FROM users ORDER BY created DESC').all())});
     if(path==='/api/admin/access'&&req.method==='POST'){
      const email=normalizeEmail(input.email);if(!emailOK(email)||email===admin)throw new GameError('כתובת משתמש לא תקינה.');
      if(input.revoke===true){
       await db.transaction(async tx=>{
        await tx.prepare('UPDATE users SET active=0 WHERE email=?').run(email);
        await tx.prepare('DELETE FROM sessions WHERE email=?').run(email);
        await tx.prepare('DELETE FROM access_keys WHERE email=?').run(email);
        await tx.prepare('DELETE FROM codes WHERE email=?').run(email);
        await tx.prepare('INSERT INTO audit(email,event,subject,created) VALUES(?,?,?,?)').run(u.email,'revoke',email,now());
       });
       return response(res,200,{ok:true});
      }
      const hours=Number(input.hours);if(!Number.isInteger(hours)||hours<1||hours>8760)throw new GameError('יש לבחור בין שעה לשנה.');
      const key=authMode==='access-key'?token():null;
      await db.transaction(async tx=>{
       await tx.prepare("INSERT INTO users(email,role,active,access_hours,created) VALUES(?,'player',1,?,?) ON CONFLICT(email) DO UPDATE SET active=1,access_hours=excluded.access_hours,access_until=NULL").run(email,hours,now());
       await tx.prepare('DELETE FROM sessions WHERE email=?').run(email);
       await tx.prepare('DELETE FROM codes WHERE email=?').run(email);
       await tx.prepare('DELETE FROM access_keys WHERE email=?').run(email);
       if(key)await tx.prepare('INSERT INTO access_keys(email,digest,created) VALUES(?,?,?)').run(email,hash(key),now());
       await tx.prepare('INSERT INTO audit(email,event,subject,created) VALUES(?,?,?,?)').run(u.email,'grant',email,now());
      });
      // Plaintext key is returned once to the authenticated administrator only.
      return response(res,200,{ok:true,...(key?{accessKey:key}:{})});
     }
     if(path==='/api/admin/missions'&&req.method==='GET'){const b=await bank();return response(res,200,{missions:[...Object.entries(b.pools).flatMap(([phase,suits])=>Object.entries(suits).flatMap(([suit,items])=>items.map(t=>({...t,phase:Number(phase),suit})))),...Object.entries(b.pictures).flatMap(([value,items])=>items.map(t=>({...t,phase:value==='10'?2:3,value})))].map(t=>({...t,english:b.translations[t.touchAction]||''}))});}
     if(path==='/api/admin/mission'&&req.method==='POST'){
      const all=[...Object.values(base.pools).flatMap(x=>Object.values(x).flat()),...Object.values(base.pictures).flat()];if(!all.some(t=>t.id===input.id))throw new GameError('משימה לא נמצאה.',404);
      if(typeof input.text!=='string'||!input.text.trim()||input.text.length>1500||typeof input.english!=='string'||input.english.length>2000||!Number.isInteger(input.seconds)||input.seconds<10||input.seconds>600)throw new GameError('בדקו את הניסוח ואת משך המשימה.');
      const oldOverride=await db.prepare('SELECT json FROM overrides WHERE id=?').get(input.id);
      const previous=oldOverride?JSON.parse(oldOverride.json):{};
      let equipmentUpdate={};
      if(input.equipmentExplicit===false){const original=all.find(t=>t.id===input.id);equipmentUpdate={equipmentExplicit:false,requiredEquipmentAll:original.requiredEquipmentAll||[],requiredEquipmentAny:original.requiredEquipmentAny||[]};}
      else if(input.requiredEquipmentAll!==undefined){
       const keys=(await settings()).equipment.map(e=>e.key);
       if(!Array.isArray(input.requiredEquipmentAll)||input.requiredEquipmentAll.length>40||input.requiredEquipmentAll.some(k=>!keys.includes(k)))throw new GameError('ציוד לא תקין.');
       equipmentUpdate={requiredEquipmentAll:[...new Set(input.requiredEquipmentAll)],requiredEquipmentAny:[],equipmentExplicit:true};
      }
      const json=JSON.stringify({...previous,...equipmentUpdate,touchAction:input.text.trim(),english:input.english.trim(),durationSec:input.seconds,durationText:`⏱️ ${input.seconds} שניות`});(await db.prepare('INSERT INTO overrides VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run(input.id,json));await audit(u.email,'edit-mission',input.id);return response(res,200,{ok:true});
     }
     throw new GameError('פעולה לא נמצאה.',404);
    }
    if(!entitlement(u))throw new GameError('הגישה למשחק אינה פעילה. יש לפנות למארחת.',403);
    if(path==='/api/personal/missions'&&req.method==='GET'){
     const b=await bank(u.email),edited=new Set((await db.prepare('SELECT id FROM personal_overrides WHERE email=?').all(u.email)).map(r=>r.id));
     return response(res,200,{missions:tasks(b).map(t=>({...t,english:b.translations[t.touchAction]||'',personal:edited.has(t.id)}))});
    }
    if(path==='/api/personal/mission'&&req.method==='POST'){
     if(!tasks(base).some(t=>t.id===input.id))throw new GameError('משימה לא נמצאה.',404);
     if(input.reset===true){await db.prepare('DELETE FROM personal_overrides WHERE email=? AND id=?').run(u.email,input.id);return response(res,200,{ok:true});}
     if(typeof input.text!=='string'||!input.text.trim()||input.text.length>1500||typeof input.english!=='string'||input.english.length>2000||!Number.isInteger(input.seconds)||input.seconds<10||input.seconds>600)throw new GameError('בדקו את הניסוח ואת משך המשימה.');
     const json=JSON.stringify({touchAction:input.text.trim(),english:input.english.trim(),durationSec:input.seconds,durationText:`⏱️ ${input.seconds} שניות`});
     await db.prepare('INSERT INTO personal_overrides(email,id,json) VALUES(?,?,?) ON CONFLICT(email,id) DO UPDATE SET json=excluded.json').run(u.email,input.id,json);
     return response(res,200,{ok:true});
    }
    if(path==='/api/equipment'&&req.method==='GET')return response(res,200,{equipment:(await settings()).equipment});
    if(path==='/api/game'&&req.method==='GET')return response(res,200,{state:publicState(await getGame(u.email),(await bank(u.email)).translations)});
    if(path==='/api/game/timer'&&req.method==='POST'){
     const s=await getGame(u.email);if(s?.card?.id===input.cardId&&Number.isInteger(input.remaining)&&input.remaining>=0&&input.remaining<=600){s.remaining=input.remaining;await saveGame(u.email,s);}return response(res,200,{ok:true});
    }
    if(path==='/api/game/action'&&req.method==='POST'){
     await rate('game:'+u.email,120,60000);let s=await getGame(u.email);const b=await bank(u.email);const previousCardId=s?.card?.id;let message='',activateUntil=null;
     if(input.action==='start'){
      s=startGame(input.setup||{},(await settings()).equipment);
      if(u.role!=='admin'&&u.access_hours>0){activateUntil=now()+u.access_hours*3600000;}
     }else{if(!s)throw new GameError('יש להתחיל משחק.');const cfg=await settings();s.equipment=Object.fromEntries(cfg.equipment.map(e=>[e.key,e.enabled&&s.equipment[e.key]===true]));({state:s,message}=applyAction(s,input.action,input,b,cfg));}
     if(s?.card&&s.card.id!==previousCardId){delete s.cardTranslations;s.cardTranslations=publicState(s,b.translations).translations;}
     await db.transaction(async tx=>{if(activateUntil!==null)await tx.prepare('UPDATE users SET access_until=?,access_hours=NULL WHERE email=?').run(activateUntil,u.email);await saveGame(u.email,s,tx);});return response(res,200,{state:publicState(s,b.translations),message});
    }
    throw new GameError('פעולה לא נמצאה.',404);
   }
   if(req.method!=='GET')throw new GameError('פעולה לא נתמכת.',405);
   if(path==='/demo')return file(res,'demo.html');
   if(path==='/game'){if(!u||!entitlement(u)){res.writeHead(302,{Location:'/'});return res.end();}return file(res,'game.html');}
   if(path==='/missions'){if(!u||!entitlement(u)){res.writeHead(302,{Location:'/'});return res.end();}return file(res,'missions.html');}
   if(path==='/admin'){if(!u||u.role!=='admin'){res.writeHead(302,{Location:'/'});return res.end();}return file(res,'admin.html');}
   const files={'/i18n.js':'i18n.js','/admin-language.js':'admin-language.js','/fonts.css':'fonts.css','/fonts/assistant-v21.ttf':'fonts/assistant-v21.ttf','/setup-viewport.js':'setup-viewport.js','/demo.js':'demo.js','/demo.css':'demo.css','/admin-settings.js':'admin-settings.js','/missions.js':'missions.js','/':'index.html','/portal.js':'portal.js','/portal.css':'portal.css','/online.js':'online.js','/admin.js':'admin.js','/manifest.webmanifest':'manifest.webmanifest','/icon.svg':'icon.svg','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/sw.js':'sw.js','/offline.html':'offline.html'};
   if(files[path])return file(res,files[path]);
   throw new GameError('העמוד לא נמצא.',404);
  }catch(e){if(!(e instanceof GameError))console.error('Request failed:',e.name);if(!res.headersSent)response(res,e.status||500,{error:e instanceof GameError?e.message:'אירעה תקלה. נסו שוב.'});else res.end();}
 };
 const app=http.createServer(async(req,res)=>{
  try{const input=req.method==='POST'?await body(req):{};await serialized(()=>handle(req,res,input));}
  catch(e){response(res,e.status||500,{error:e instanceof GameError?e.message:'אירעה תקלה. נסו שוב.'});}
 });
 app.requestTimeout=15000;app.headersTimeout=10000;
 const clean=setInterval(()=>{serialized(async()=>{try{(await db.prepare('DELETE FROM codes WHERE expires<?').run(now()));(await db.prepare('DELETE FROM sessions WHERE expires<?').run(now()));(await db.prepare('DELETE FROM limits WHERE reset<?').run(now()));}catch{}});},3600000);clean.unref();app.on('close',()=>{clearInterval(clean);pending.finally(()=>db.close());});
 return {app,db};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const origin=process.env.APP_ORIGIN||process.env.RENDER_EXTERNAL_URL||'';
 if(!origin.startsWith('https://')&&!(process.env.ALLOW_HTTP_LOCALHOST==='1'&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))throw new Error('Set APP_ORIGIN to the dedicated HTTPS origin.');
 let sendMail=null;
 if(process.env.RESEND_API_KEY){
  sendMail=resendMailer({apiKey:process.env.RESEND_API_KEY,from:process.env.MAIL_FROM});
 }else if(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASSWORD&&process.env.MAIL_FROM){
  const {default:nodemailer}=await import('nodemailer');const port=Number(process.env.SMTP_PORT||587);
  const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD},connectionTimeout:10000,socketTimeout:15000});
  sendMail=({to,code})=>transport.sendMail({from:process.env.MAIL_FROM,to,subject:'FRICTION | Sign-in code / קוד כניסה',text:`Your sign-in code: ${code}\nThis code expires in ten minutes and can be used once. Do not share it. If you did not request it, you can ignore this email.\n\nקוד הכניסה שלך: ${code}\nהקוד תקף לעשר דקות. אם לא ביקשת להתחבר, אפשר להתעלם מההודעה.`});
 }
 const remote=!!(process.env.TURSO_DATABASE_URL||process.env.TURSO_AUTH_TOKEN);
 if(process.env.RENDER==='true'&&!remote&&process.env.ALLOW_RENDER_LOCAL!=='1')throw new Error('Configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN. Render Free cannot safely store local data.');
 const {app}=await createApplication({origin,adminEmail:process.env.ADMIN_EMAIL,
  authMode:process.env.AUTH_MODE||'email',adminAccessKey:process.env.ADMIN_ACCESS_KEY,
  store:remote?{url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN}:{path:process.env.DATABASE_PATH||'./data/friction.sqlite'},
  sendMail,trustProxy:process.env.TRUST_PROXY==='1'});
 app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('FRICTION server started. Auth mode:',process.env.AUTH_MODE||'email'));
}
