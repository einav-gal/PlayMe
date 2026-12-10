let language=localStorage.getItem('friction_language')||'he',session=null,email='',installPrompt=null;
const $=id=>document.getElementById(id),tr=(he,en)=>language==='en'?en:he;
function translate(){document.documentElement.lang=language;document.documentElement.dir=language==='en'?'ltr':'rtl';document.querySelectorAll('[data-he]').forEach(e=>e.textContent=e.dataset[language]);$('lang').textContent=language==='en'?'עברית':'English';if(session)showAccount();}
$('lang').onclick=()=>{language=language==='en'?'he':'en';localStorage.setItem('friction_language',language);translate();};translate();
async function api(path,data){const r=await fetch(path,{method:data?'POST':'GET',cache:'no-store',headers:data?{'Content-Type':'application/json','X-CSRF-Token':session?.csrf||''}:{},body:data?JSON.stringify(data):undefined});const j=await r.json();if(!r.ok)throw new Error(j.error);return j;}
function showAccount(){
 $('login').classList.add('hidden');$('account').classList.remove('hidden');$('accountEmail').textContent=session.email;$('adminLink').classList.toggle('hidden',session.role!=='admin');$('play').classList.toggle('hidden',!session.allowed);
 $('accessStatus').textContent=session.role==='admin'?tr('חשבון מנהלת','Administrator account'):session.pendingHours?tr(`הגישה שלך מוכנה. ${session.pendingHours} שעות מתחילת המשחק הראשון.`,`Your access is ready for ${session.pendingHours} hours from your first game.`):session.allowed?tr('הגישה פעילה עד ','Access is active until ')+new Date(session.expires).toLocaleString(language==='en'?'en-GB':'he-IL'):tr('הגישה אינה פעילה כרגע. פנו למארחת לחידוש.','Your access is not active. Contact the host to renew.');
}
async function refresh(){try{session=await api('/api/session');showAccount();}catch{session=null;}}
async function run(form,fn){const b=form.querySelector('button[type="submit"]');b.disabled=true;$('status').textContent='';try{await fn();}catch(e){$('status').textContent=e.message||tr('אין חיבור. נסו שוב.','No connection. Please try again.');}finally{b.disabled=false;}}
$('emailForm').onsubmit=e=>{e.preventDefault();run(e.target,async()=>{email=$('email').value.trim();const r=await api('/api/auth/request',{email});$('status').textContent=tr(r.message,'If this address has access, a code will arrive shortly. It expires in ten minutes.');$('emailForm').classList.add('hidden');$('codeForm').classList.remove('hidden');$('code').focus();});};
$('codeForm').onsubmit=e=>{e.preventDefault();run(e.target,async()=>{await api('/api/auth/verify',{email,code:$('code').value.trim()});$('status').textContent='';await refresh();});};
$('changeEmail').onclick=()=>{$('codeForm').classList.add('hidden');$('emailForm').classList.remove('hidden');$('code').value='';$('status').textContent='';};
$('logout').onclick=async()=>{try{await api('/api/logout',{});location.reload();}catch(e){$('status').textContent=e.message;}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').classList.remove('hidden');});$('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').classList.add('hidden');}};
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});refresh();
