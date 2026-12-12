// Plan two surprises once per preview; their recipients are always different.
function planDemoSurprises(playerCount, random = Math.random) {
 const first = Math.floor(random() * playerCount);
 const second = (first + 1 + Math.floor(random() * (playerCount - 1))) % playerCount;
 const events=[
  {type:'shot', after:1 + Math.floor(random() * 2), actor:first, shown:false},
  {type:'clothing', after:3 + Math.floor(random() * 3), actor:second, shown:false}
 ];
 for(const e of events){
  const roll=random();
  if(roll<.15)e.targets=Array.from({length:playerCount},(_,i)=>i);
  else if(playerCount>=3&&roll<.5){
   const count=2+Math.floor(random()*(Math.min(3,playerCount-1)-1)),available=Array.from({length:playerCount},(_,i)=>i);e.targets=[];
   while(e.targets.length<count)e.targets.push(available.splice(Math.floor(random()*available.length),1)[0]);
  }else e.targets=[e.actor];
  e.pending=[...e.targets];
 }
 return events;
}
const $=id=>document.getElementById(id);let language=localStorage.getItem('friction_language')==='en'?'en':'he',data,players=[],index=0,seconds=0,deadline=0,tick=null,audioContext,started=false,surprises=[],activeSurprise=null;
const tr=(he,en)=>language==='en'?en:he;
const labels={previewLabel:['טעימה מהמשחק · 18+','Game preview · 18+'],welcome:['קצת מכל שלב.','A taste of every stage.'],intro:['שש משימות, שלושה שלבים. בלי הרשמה. אפשר לדלג על כל משימה.','Six tasks, three stages. No sign-up. You can skip any task.'],modeLabel:['איך משחקים?','How are you playing?'],countLabel:['מספר המשתתפים','Number of players'],adultLabel:['כולנו בני 18 ומעלה ומשתתפים מרצון.','We are all 18 or older and participating willingly.'],start:['מתחילים את הטעימה','Start preview'],frontTitle:['הקלף הבא שלכם.','Your next card.'],reveal:['מגלים את המשימה','Reveal the task'],next:['המשימה הבאה','Next task'],skip:['דילוג','Skip'],continue:['ממשיכים','Continue'],skipStage:['דלגו על השלב','Skip this stage'],finishTitle:['זו רק ההתחלה.','This is just the beginning.'],finishText:['רוצים את הערב המלא? פתחו גישה לכל שלבי המשחק.','Want the full evening? Get access to all stages of the game.'],purchase:['לרכישת המשחק','Get the full game'],contact:['יצירת קשר','Contact us'],login:['כבר יש לי קוד','I already have a code'],restart:['לטעימה נוספת מאותן משימות','Replay the same preview tasks']};
function translate(){document.title=tr("FRICTION | טעימה מהמשחק","FRICTION | Game preview");$("countMinus").setAttribute("aria-label",tr("הפחתת משתתף","Remove a player"));$("countPlus").setAttribute("aria-label",tr("הוספת משתתף","Add a player"));document.documentElement.lang=language;document.documentElement.dir=language==='en'?'ltr':'rtl';$('language').textContent=tr('English','עברית');for(const [id,v] of Object.entries(labels))$(id).textContent=tr(...v);$('mode').options[0].textContent=tr('זוג','Couple');$('mode').options[1].textContent=tr('קבוצה','Group');timerLabel();if(started&&!$('play').classList.contains('hidden'))renderCard();if(!$('transition').classList.contains('hidden'))stageIntro();if(activeSurprise)renderSurprise();}
function names(){const old=[...$('names').querySelectorAll('input[type="text"]')].map(x=>x.value),roles=[...$('names').querySelectorAll('.demo-player-role')].map(x=>x.value);$('names').replaceChildren();const n=$('mode').value==='couple'?2:Number($('count').value);$('demoCountControl').classList.toggle('hidden',n===2);$('countMinus').disabled=n<=3;$('countPlus').disabled=n>=8;$('countLabel').classList.toggle('hidden',n===2);for(let i=0;i<n;i++){const row=document.createElement('div');row.className='name-row';const input=document.createElement('input');input.type='text';input.dir='auto';input.placeholder=tr(`משתתף ${i+1}`,`Player ${i+1}`);input.setAttribute('aria-label',input.placeholder);input.maxLength=50;input.required=true;input.value=old[i]||'';const controls=document.createElement('div');controls.className='player-controls';const role=document.createElement('input');role.type='hidden';role.className='demo-player-role';role.value=roles[i]||'any';const options=document.createElement('div');options.className='role-options';options.setAttribute('role','group');options.setAttribute('aria-label',tr('צורת פנייה','Form of address'));for(const [value,image,he,en] of [['male','man','גבר','Man'],['female','woman','אישה','Woman'],['any','unisex','זכר/נקבה','Not sure yet']]){const b=document.createElement('button');b.type='button';b.className='role-option';b.dataset.role=value;b.setAttribute('aria-label',tr(he,en));b.title=tr(he,en);b.setAttribute('aria-pressed',String(role.value===value));const img=document.createElement('img');img.src='/roles/'+image+'-v19.svg';img.alt='';img.width=30;img.height=30;b.append(img);b.onclick=()=>{role.value=value;options.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',String(o.dataset.role===value)));};options.append(b);}controls.append(role,options);row.append(input,controls);if(n!==2){const remove=document.createElement('button');remove.type='button';remove.className='remove-player';remove.textContent='×';remove.setAttribute('aria-label',tr(`הסרת משתתף ${i+1}`,`Remove player ${i+1}`));remove.disabled=n<=3;remove.onclick=()=>{row.remove();$('count').value=String(n-1);names();};controls.append(remove);}$('names').append(row);}}
function panel(id){for(const p of ['setup','play','transition','finish','surprise'])$(p).classList.toggle('hidden',p!==id);window.scrollTo(0,0);}
function stageIntro(){pause();panel('transition');const stage=Math.floor(index/2)+1;$('transitionTitle').textContent=tr(`טעימה משלב ${stage}`,`A taste of stage ${stage}`);$('transitionText').textContent=tr('שתי משימות מהשלב הבא. ממשיכים רק אם מתאים לכולם.','Two tasks from the next stage. Continue only if everyone is comfortable.');}
function finish(){pause();panel('finish');}
function show(){pause();if(index>=6){finish();return;}seconds=data.missions[index].durationSec||60;panel('play');$('front').classList.remove('hidden');$('back').classList.add('hidden');$('timer').disabled=true;renderCard();updateTime();}
function participants(m){
 for(let d=0;d<players.length;d++){
  const actor=(index+d)%players.length;
  if(m.modes&&!m.modes.includes($('mode').value))continue;
  let partner=(actor+1)%players.length;
  return {actor,partner};
 }return null;
}
function renderCard(){const m=data.missions[index],people=participants(m);$('stage').textContent=tr(`שלב ${m.phase}`,`Stage ${m.phase}`);$('progress').textContent=`${index+1} / 6`;$('player').textContent=people?tr(`התור של ${players[people.actor].name}`,`${players[people.actor].name}'s turn`):tr('אפשר לדלג','You can skip');$('partner').textContent=people?(m.participation==='solo'?tr('משימה עצמאית','Solo task'):m.partnerChoice?tr('בחירת משתתפים לפי הקלף','Choose participants as instructed on the card'):tr(`עם ${players[people.partner].name}`,`With ${players[people.partner].name}`)):tr('המשימה אינה מתאימה להרכב שבחרתם. אפשר לדלג.','This task does not match your group. You can skip.');
 const text=language==='en'&&m.english?m.english:globalThis.frictionAddress(m.touchAction,people?players[people.actor].role:'any',people&&!m.partnerChoice?players[people.partner].role:'any');const cut=text.indexOf(':');$('taskTitle').textContent=cut>=0?text.slice(0,cut):tr('המשימה שלכם','Your task');$('taskText').textContent=cut>=0?text.slice(cut+1).trim():text;$('equipmentNote').textContent=m.oilStatus&&m.oilStatus!=='ללא ציוד'?tr('ציוד: ','Equipment: ')+FrictionI18n.translate(m.oilStatus,language):'';$('music').replaceChildren();
 // Links are searches for the track named in existing task metadata, never embedded third-party players.
 if(m.youtubeUrl&&!m.musicTrack&&!m.song&&!m.music){const a=document.createElement('a');a.href=m.youtubeUrl;a.textContent='YouTube ↗';a.target='_blank';a.rel='noopener noreferrer';$('music').append(a);}
 const track=m.musicTrack||m.song||m.music; if(typeof track==='string'){for(const [label,url] of [['Spotify','https://open.spotify.com/search/'],['Apple Music','https://music.apple.com/search?term='],['YouTube','https://www.youtube.com/results?search_query=']]){const a=document.createElement('a');a.textContent=label;a.href=label==='YouTube'&&m.youtubeUrl?m.youtubeUrl:url+encodeURIComponent(track);a.target='_blank';a.rel='noopener';$('music').append(a);}}
}
function updateTime(){$('time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
function timerLabel(){$('timer').textContent=tick?tr('השהיה','Pause'):tr('הפעלת טיימר','Start timer');}
function pause(){if(tick){seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));clearInterval(tick);tick=null;}timerLabel();}
function beep(){try{const c=audioContext;if(!c)return;const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.setValueAtTime(.12,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.5);o.start();o.stop(c.currentTime+.5);}catch{}}
$('timer').onclick=()=>{if(tick){pause();return;}if(!seconds)seconds=data.missions[index].durationSec||60;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();}catch{}deadline=Date.now()+seconds*1000;tick=setInterval(()=>{seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));updateTime();if(!seconds){clearInterval(tick);tick=null;timerLabel();beep();$('status').textContent=tr('הזמן הסתיים. אפשר להמשיך.','Time is up. You can continue.');}},200);timerLabel();};
function renderSurprise(){
 const event=activeSurprise;if(!event)return;
 const targets=event.targets||[event.actor],actor=event.pending?.[0]??event.actor;
 $('surprisePlayer').textContent=targets.length===1?players[actor].name:tr((targets.length===players.length?'הפתעה לכולם':'הפתעה ל־'+targets.map(i=>players[i].name).join(', '))+' · עכשיו '+players[actor].name,(targets.length===players.length?'Everyone':targets.map(i=>players[i].name).join(', '))+' · Now '+players[actor].name);
 $('surpriseIcon').textContent=event.type==='shot'?'🥂':'✦';
 $('surpriseTitle').textContent=event.type==='shot'?tr('רגע לצ׳ייסר','Time for a shot'):tr('פריט אחד פחות','One less item');
 $('surpriseText').textContent=event.type==='shot'?tr('מזגו לעצמכם צ׳ייסר והרימו לחיים. אפשר גם משקה ללא אלכוהול.','Pour yourself a shot and raise a toast. A non-alcoholic drink works too.'):tr('הסירו פריט לבוש אחד לבחירתכם, רק אם מתאים לכם.','Remove one item of clothing of your choice, only if you feel comfortable.');
 $('surpriseDone').textContent=event.type==='shot'?tr('צ׳ייסר','Shot'):tr('להסיר פריט לבוש','Remove an item');
 $('surpriseSkip').textContent=event.type==='shot'?tr('במקום: להסיר פריט לבוש','Instead: remove an item'):tr('במקום: צ׳ייסר','Instead: a shot');
}
function proceed(){
 pause();
 const event=surprises.find(e=>!e.shown&&index>=e.after);
 if(event){activeSurprise=event;event.shown=true;panel('surprise');renderSurprise();$('surpriseDone').focus();return;}
 activeSurprise=null;
 if(index>=6)finish();else if(index%2===0)stageIntro();else show();
}
function closeSurprise(){if(!activeSurprise)return;if(activeSurprise.pending?.length>1){activeSurprise.pending.shift();renderSurprise();return;}activeSurprise=null;proceed();}
$('surpriseDone').onclick=closeSurprise;$('surpriseSkip').onclick=closeSurprise;
function advance(){pause();index++;$('status').textContent='';proceed();}
$('reveal').onclick=()=>{$('front').classList.add('hidden');$('back').classList.remove('hidden');$('timer').disabled=false;};$('next').onclick=advance;$('skip').onclick=advance;$('continue').onclick=show;$('skipStage').onclick=()=>{index+=2;proceed();};$('restart').onclick=()=>{pause();started=false;index=0;surprises=[];activeSurprise=null;panel('setup');};$('countMinus').onclick=()=>{if(Number($('count').value)>3){$('count').value=String(Number($('count').value)-1);names();}};$('countPlus').onclick=()=>{if(Number($('count').value)<8){$('count').value=String(Number($('count').value)+1);names();}};$('mode').onchange=names;$('count').onchange=names;
$('language').onclick=()=>{language=language==='he'?'en':'he';localStorage.setItem('friction_language',language);translate();if(!started)names();};
$('setupForm').onsubmit=e=>{e.preventDefault();if(!data||!$('adult').checked)return;players=[...$('names').children].map(r=>({name:r.querySelector('input[type="text"]').value.trim(),role:r.querySelector('.demo-player-role').value}));if(players.some(p=>!p.name))return;started=true;index=0;surprises=planDemoSurprises(players.length);activeSurprise=null;show();};
translate();names();
(async()=>{try{const r=await fetch('/api/demo',{cache:'no-store'});if(!r.ok)throw 0;data=await r.json();if(data.missions.length!==6)throw 0;$('purchase').href=data.purchaseUrl;$('start').disabled=false;}catch{$('status').textContent=tr('לא ניתן לטעון את הטעימה. רעננו את העמוד ונסו שוב.','Could not load the preview. Refresh and try again.');}})();
