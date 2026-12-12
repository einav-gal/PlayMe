import {readFileSync} from 'node:fs';import {Script} from 'node:vm';import assert from 'node:assert/strict';
const html=readFileSync('public/game.html','utf8');
for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){if(m[1].includes('application/json'))JSON.parse(m[2]);else new Script(m[2]);}
for(const name of ['online','admin','portal','sw','missions','demo','admin-settings','setup-viewport','i18n','admin-language'])new Script(readFileSync(`public/${name}.js`,'utf8'));
const bank=JSON.parse(readFileSync('server-data/missions.json','utf8'));const tasks=[...Object.values(bank.pools).flatMap(x=>Object.values(x).flat()),...Object.values(bank.pictures).flat()];
assert.equal(tasks.length,62);for(const m of tasks)assert(!html.includes(m.touchAction),`Task leaked in client: ${m.id}`);
assert(!html.includes('buildOfflineMusicHTML'));assert(!html.includes("link.download='friction-with-music.html'"));
assert(!html.includes('localStorage.setItem(\'friction_missions_pool\''));
console.log('Client scripts compile; all 62 mission bodies are absent from the browser bundle; offline export removed.');
