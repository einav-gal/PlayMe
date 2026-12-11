import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

const schema = [
 `CREATE TABLE IF NOT EXISTS settings(id TEXT PRIMARY KEY,json TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS personal_overrides(email TEXT NOT NULL REFERENCES users(email),id TEXT NOT NULL,json TEXT NOT NULL,PRIMARY KEY(email,id))`,
 `CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,role TEXT NOT NULL DEFAULT 'player',active INTEGER NOT NULL DEFAULT 1,access_until INTEGER,access_hours INTEGER,created INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY,digest TEXT NOT NULL,expires INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0)`,
 `CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,email TEXT NOT NULL REFERENCES users(email),csrf TEXT NOT NULL,expires INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS games(email TEXT PRIMARY KEY REFERENCES users(email),state TEXT NOT NULL,updated INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,reset INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS overrides(id TEXT PRIMARY KEY,json TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,email TEXT NOT NULL,event TEXT NOT NULL,subject TEXT,created INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS access_keys(email TEXT PRIMARY KEY REFERENCES users(email),digest TEXT NOT NULL UNIQUE,created INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS sessions_email ON sessions(email)`
];

// Both adapters expose asynchronous methods, including local SQLite. Never mirror
// the cloud database into Render's temporary filesystem.
export function wrapRemote(client) {
 const wrap = executor => ({
  prepare(sql) {
   const execute = args => executor.execute({sql,args});
   return {
    async get(...args) { return (await execute(args)).rows[0]; },
    async all(...args) { return (await execute(args)).rows; },
    async run(...args) { const r=await execute(args);return {changes:r.rowsAffected}; }
   };
  }
 });
 return {
  ...wrap(client),
  async transaction(fn) {
   const tx=await client.transaction('write');
   try {const result=await fn(wrap(tx));await tx.commit();return result;}
   catch(e){try{await tx.rollback();}catch{}throw e;}
   finally{tx.close();}
  },
  async initialize(){await client.batch(schema.map(sql=>({sql,args:[]})),'write');},
  close(){client.close();}
 };
}

export async function openStore(config={}) {
 if(typeof config==='string')config={path:config};
 if(config.url || config.authToken || config.client) {
  let client=config.client;
  if(!client){
   if(!config.url || !config.authToken)throw new Error('Both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required.');
   const url=new URL(config.url);
   if(!['libsql:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Use a secure Turso/libSQL database URL.');
   const {createClient}=await import('@libsql/client/web');
   client=createClient({url:config.url,authToken:config.authToken,intMode:'number'});
  }
  const store=wrapRemote(client);
  try{await store.initialize();return store;}catch(e){store.close();throw e;}
 }
 const path=config.path||':memory:';
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
 const db=new DatabaseSync(path);
 db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
 db.exec(schema.join(';'));
 const statements={prepare(sql){const s=db.prepare(sql);return {
  async get(...args){return s.get(...args);},
  async all(...args){return s.all(...args);},
  async run(...args){return s.run(...args);}
 };}};
 return {...statements,async transaction(fn){
  db.exec('BEGIN IMMEDIATE');
  try{const value=await fn(statements);db.exec('COMMIT');return value;}
  catch(e){db.exec('ROLLBACK');throw e;}
 },close(){db.close();}};
}
