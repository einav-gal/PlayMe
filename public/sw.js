// Network-only by design: never cache protected HTML, API responses or mission content.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 if(event.request.mode!=='navigate')return;
 event.respondWith(fetch(event.request).catch(()=>new Response("<!doctype html><html lang=\"he\" dir=\"rtl\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta charset=\"utf-8\"><title>FRICTION</title><body style=\"background:#17101e;color:#fff;font:20px Arial;text-align:center;padding:20vh 24px\"><h1>צריך חיבור לאינטרנט</h1><p>ההתקדמות נשמרה בשרת. התחברו מחדש כדי להמשיך.</p><a href=\"/\" style=\"color:#efbdd0\">ניסיון נוסף</a><script>try{if(localStorage.getItem('friction_language')==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr';document.querySelector('h1').textContent='Internet connection required';document.querySelector('p').textContent='Reconnect to continue your saved game.';document.querySelector('a').textContent='Try again';}}catch(e){}</script></body></html>",{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})));
});
