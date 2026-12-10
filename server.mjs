import http from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import {openStore} from './store.mjs';
import {startGame,applyAction,publicState,GameError} from './game.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const hash=s=>createHash('sha256').update(s).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
const normalizeEmail=s=>typeof s==='string'?s.trim().toLowerCase():'';
const emailOK=s=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export function createApplication(config){
 const db=openStore(config.database||':memory:');
 const origin=new URL(config.origin).origin,now=()=>Date.now(),secure=origin.startsWith('https:');
 const base=JSON.parse(readFileSync(resolve(root,'server-data/missions.json'),'utf8'));
 const admin=normalizeEmail(config.adminEmail);if(!emailOK(admin))throw new Error('ADMIN_EMAIL is required.');
 db.prepare("INSERT INTO users(email,role,active,created) VALUES(?,'admin',1,?) ON CONFLICT(email) DO UPDATE SET role='admin',active=1").run(admin,now());
 // Changing ADMIN_EMAIL removes prior administrative privileges.
 db.prepare("UPDATE users SET role='player' WHERE role='admin' AND email<>?").run(admin);
 function audit(email,event,subject=''){db.prepare('INSERT INTO audit(email,event,subject,created) VALUES(?,?,?,?)').run(email,event,subject,now());}
 function rate(key,max,window){const k=hash(key),r=db.prepare('SELECT * FROM limits WHERE key=?').get(k);if(!r||r.reset<now()){db.prepare('INSERT INTO limits(key,count,reset) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=1,reset=excluded.reset').run(k,now()+window);return;}if(r.count>=max)throw new GameError('יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',429);db.prepare('UPDATE limits SET count=count+1 WHERE key=?').run(k);}
 function userFrom(req){const match=(req.headers.cookie||'').match(/(?:^|;\s*)friction_session=([A-Za-z0-9_-]{43})(?:;|$)/);if(!match)return null;const u=db.prepare('SELECT users.*,sessions.csrf,sessions.digest FROM sessions JOIN users USING(email) WHERE sessions.digest=? AND sessions.expires>? AND users.active=1').get(hash(match[1]),now());return u||null;}
 function entitlement(u){return u?.role==='admin'||!!(u?.active&&(u.access_hours>0||u.access_until>now()));}
 function bank(){const b=structuredClone(base);const all=[...Object.values(b.pools).flatMap(x=>Object.values(x).flat()),...Object.values(b.pictures).flat()];for(const row of db.prepare('SELECT * FROM overrides').all()){const task=all.find(t=>t.id===row.id);if(task){const update=JSON.parse(row.json);Object.assign(task,update);if(update.english)b.translations[task.touchAction]=update.english;else if(update.touchAction!==base.translations[task.touchAction])delete b.translations[task.touchAction];delete task.english;}}return b;}
 function getGame(email){const row=db.prepare('SELECT state FROM games WHERE email=?').get(email);return row?JSON.parse(row.state):null;}
 function saveGame(email,state){db.prepare('INSERT INTO games(email,state,updated) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET state=excluded.state,updated=excluded.updated').run(email,JSON.stringify(state),now());}
 function response(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));}
 const cookie=(val,age)=>`friction_session=${val}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure?'; Secure':''}`;
 async function body(req){let bytes=0,text='';for await(const part of req){bytes+=part.length;if(bytes>65536)throw new GameError('הבקשה גדולה מדי.',413);text+=part;}try{const data=JSON.parse(text||'{}');if(!data||Array.isArray(data)||typeof data!=='object')throw 0;return data;}catch{throw new GameError('בקשה לא תקינה.');}}
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
 function file(res,name){const path=resolve(root,'public',name);res.writeHead(200,{'Content-Type':mime[extname(name)]||'text/plain'});res.end(readFileSync(path));}
 const app=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store, private');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; media-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   if(!['GET','POST'].includes(req.method))throw new GameError('פעולה לא נתמכת.',405);
   let input={};if(req.method==='POST'){
    if(req.headers.origin!==origin)throw new GameError('הבקשה נחסמה.',403);
    if(!String(req.headers['content-type']).startsWith('application/json'))throw new GameError('נדרש JSON.',415);
    input=await body(req);
   }
   const ip=config.trustProxy?String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',')[0].trim():req.socket.remoteAddress;
   if(path==='/health'&&req.method==='GET')return response(res,200,{ok:true});
   if(path==='/api/auth/request'&&req.method==='POST'){
    const email=normalizeEmail(input.email);if(!emailOK(email))throw new GameError('כתובת המייל אינה תקינה.');
    rate('request-ip:'+ip,20,3600000);rate('request-email:'+email,5,900000);
    if(!config.sendMail)throw new GameError('שירות הכניסה במייל עדיין לא הוגדר.',503);
    const u=db.prepare('SELECT * FROM users WHERE email=? AND active=1').get(email);
    if(u){
     const code=String(randomInt(10000000,100000000));
     db.prepare('INSERT INTO codes(email,digest,expires,attempts) VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET digest=excluded.digest,expires=excluded.expires,attempts=0').run(email,hash(email+':'+code),now()+600000);
     try{await config.sendMail({to:email,code});}catch{db.prepare('DELETE FROM codes WHERE email=?').run(email);throw new GameError('לא ניתן לשלוח קוד כרגע. נסו שוב בהמשך.',503);}
    }
    return response(res,200,{message:'אם הכתובת רשומה ומורשית, יישלח אליה קוד כניסה. הקוד תקף לעשר דקות.'});
   }
   if(path==='/api/auth/verify'&&req.method==='POST'){
    const email=normalizeEmail(input.email),code=String(input.code||'');rate('verify-ip:'+ip,30,900000);
    const record=db.prepare('SELECT * FROM codes WHERE email=?').get(email);
    if(!record||record.expires<now()||record.attempts>=5)throw new GameError('הקוד שגוי או שפג תוקפו.',401);
    db.prepare('UPDATE codes SET attempts=attempts+1 WHERE email=?').run(email);
    if(!equal(hash(email+':'+code),record.digest))throw new GameError('הקוד שגוי או שפג תוקפו.',401);
    const u=db.prepare('SELECT * FROM users WHERE email=? AND active=1').get(email);if(!u)throw new GameError('אין גישה לחשבון.',403);
    const sid=token(),csrf=token();db.exec('BEGIN IMMEDIATE');try{db.prepare('DELETE FROM codes WHERE email=?').run(email);db.prepare('DELETE FROM sessions WHERE email=?').run(email);db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(sid),email,csrf,now()+7*86400000);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
    res.setHeader('Set-Cookie',cookie(sid,7*86400));audit(email,'login');return response(res,200,{ok:true,csrf,role:u.role});
   }
   const u=userFrom(req);
   if(path==='/api/session'&&req.method==='GET'){
    if(!u)return response(res,401,{error:'יש להתחבר כדי לשחק.'});
    return response(res,200,{email:u.email,role:u.role,csrf:u.csrf,allowed:entitlement(u),expires:u.access_until,pendingHours:u.access_hours||null});
   }
   if(path.startsWith('/api/')){
    if(!u)throw new GameError('ההתחברות הסתיימה או שנפתח החשבון במכשיר אחר.',401);
    if(req.method==='POST'&&!equal(String(req.headers['x-csrf-token']||''),u.csrf))throw new GameError('יש לרענן את ההתחברות.',403);
    if(path==='/api/logout'&&req.method==='POST'){db.prepare('DELETE FROM sessions WHERE digest=?').run(u.digest);res.setHeader('Set-Cookie',cookie('',0));return response(res,200,{ok:true});}
    if(path.startsWith('/api/admin/')){
     if(u.role!=='admin')throw new GameError('אין הרשאת ניהול.',403);
     if(path==='/api/admin/users'&&req.method==='GET')return response(res,200,{users:db.prepare('SELECT email,role,active,access_until,access_hours,created FROM users ORDER BY created DESC').all()});
     if(path==='/api/admin/access'&&req.method==='POST'){
      const email=normalizeEmail(input.email);if(!emailOK(email)||email===admin)throw new GameError('כתובת משתמש לא תקינה.');
      if(input.revoke===true){db.prepare('UPDATE users SET active=0 WHERE email=?').run(email);db.prepare('DELETE FROM sessions WHERE email=?').run(email);audit(u.email,'revoke',email);return response(res,200,{ok:true});}
      const hours=Number(input.hours);if(!Number.isInteger(hours)||hours<1||hours>8760)throw new GameError('יש לבחור בין שעה לשנה.');
      db.prepare("INSERT INTO users(email,role,active,access_hours,created) VALUES(?,'player',1,?,?) ON CONFLICT(email) DO UPDATE SET active=1,access_hours=excluded.access_hours,access_until=NULL").run(email,hours,now());audit(u.email,'grant',email);return response(res,200,{ok:true});
     }
     if(path==='/api/admin/missions'&&req.method==='GET'){const b=bank();return response(res,200,{missions:[...Object.entries(b.pools).flatMap(([phase,suits])=>Object.entries(suits).flatMap(([suit,items])=>items.map(t=>({...t,phase:Number(phase),suit})))),...Object.entries(b.pictures).flatMap(([value,items])=>items.map(t=>({...t,phase:value==='10'?2:3,value})))].map(t=>({...t,english:b.translations[t.touchAction]||''}))});}
     if(path==='/api/admin/mission'&&req.method==='POST'){
      const all=[...Object.values(base.pools).flatMap(x=>Object.values(x).flat()),...Object.values(base.pictures).flat()];if(!all.some(t=>t.id===input.id))throw new GameError('משימה לא נמצאה.',404);
      if(typeof input.text!=='string'||!input.text.trim()||input.text.length>1500||typeof input.english!=='string'||input.english.length>2000||!Number.isInteger(input.seconds)||input.seconds<10||input.seconds>600)throw new GameError('בדקו את הניסוח ואת משך המשימה.');
      const json=JSON.stringify({touchAction:input.text.trim(),english:input.english.trim(),durationSec:input.seconds,durationText:`⏱️ ${input.seconds} שניות`});db.prepare('INSERT INTO overrides VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run(input.id,json);audit(u.email,'edit-mission',input.id);return response(res,200,{ok:true});
     }
     throw new GameError('פעולה לא נמצאה.',404);
    }
    if(!entitlement(u))throw new GameError('הגישה למשחק אינה פעילה. יש לפנות למארחת.',403);
    if(path==='/api/game'&&req.method==='GET')return response(res,200,{state:publicState(getGame(u.email),bank().translations)});
    if(path==='/api/game/timer'&&req.method==='POST'){
     const s=getGame(u.email);if(s?.card?.id===input.cardId&&Number.isInteger(input.remaining)&&input.remaining>=0&&input.remaining<=600){s.remaining=input.remaining;saveGame(u.email,s);}return response(res,200,{ok:true});
    }
    if(path==='/api/game/action'&&req.method==='POST'){
     rate('game:'+u.email,120,60000);let s=getGame(u.email);const b=bank();let message='';
     if(input.action==='start'){
      s=startGame(input.setup||{});
      if(u.role!=='admin'&&u.access_hours>0){db.prepare('UPDATE users SET access_until=?,access_hours=NULL WHERE email=?').run(now()+u.access_hours*3600000,u.email);}
     }else{if(!s)throw new GameError('יש להתחיל משחק.');({state:s,message}=applyAction(s,input.action,input,b));}
     saveGame(u.email,s);return response(res,200,{state:publicState(s,b.translations),message});
    }
    throw new GameError('פעולה לא נמצאה.',404);
   }
   if(req.method!=='GET')throw new GameError('פעולה לא נתמכת.',405);
   if(path==='/game'){if(!u||!entitlement(u)){res.writeHead(302,{Location:'/'});return res.end();}return file(res,'game.html');}
   if(path==='/admin'){if(!u||u.role!=='admin'){res.writeHead(302,{Location:'/'});return res.end();}return file(res,'admin.html');}
   const files={'/':'index.html','/portal.js':'portal.js','/portal.css':'portal.css','/online.js':'online.js','/admin.js':'admin.js','/manifest.webmanifest':'manifest.webmanifest','/icon.svg':'icon.svg','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/sw.js':'sw.js','/offline.html':'offline.html'};
   if(files[path])return file(res,files[path]);
   throw new GameError('העמוד לא נמצא.',404);
  }catch(e){if(!(e instanceof GameError))console.error('Request failed:',e.name);if(!res.headersSent)response(res,e.status||500,{error:e instanceof GameError?e.message:'אירעה תקלה. נסו שוב.'});else res.end();}
 });
 const clean=setInterval(()=>{try{db.prepare('DELETE FROM codes WHERE expires<?').run(now());db.prepare('DELETE FROM sessions WHERE expires<?').run(now());db.prepare('DELETE FROM limits WHERE reset<?').run(now());}catch{}},3600000);clean.unref();app.on('close',()=>{clearInterval(clean);db.close();});
 return {app,db};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const origin=process.env.APP_ORIGIN||'';
 if(!origin.startsWith('https://')&&!(process.env.ALLOW_HTTP_LOCALHOST==='1'&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))throw new Error('Set APP_ORIGIN to the dedicated HTTPS origin.');
 let sendMail=null;
 if(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASSWORD&&process.env.MAIL_FROM){
  const {default:nodemailer}=await import('nodemailer');const port=Number(process.env.SMTP_PORT||587);
  const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD},connectionTimeout:10000,socketTimeout:15000});
  sendMail=({to,code})=>transport.sendMail({from:process.env.MAIL_FROM,to,subject:'קוד הכניסה שלך ל־FRICTION',text:`קוד הכניסה שלך: ${code}\nהקוד תקף לעשר דקות. אם לא ביקשת להתחבר, אפשר להתעלם מההודעה.`});
 }
 const {app}=createApplication({origin,adminEmail:process.env.ADMIN_EMAIL,database:process.env.DATABASE_PATH||'./data/friction.sqlite',sendMail,trustProxy:process.env.TRUST_PROXY==='1'});
 app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('FRICTION server started. Email login:',sendMail?'configured':'NOT CONFIGURED'));
}
