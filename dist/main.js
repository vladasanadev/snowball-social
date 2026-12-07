import {Arena} from './arena.js';
import {SnowSound} from './audio.js';
import {SnowRoom} from './network.js';
import {HandTracking} from './tracking.js';
import {clamp,createMatch,queueShot,tickMatch,safeName,CHARGE_MS,COOLDOWN_MS,SUPER_RECHARGE_MS} from './core.js';
const $=id=>document.getElementById(id),show=(id,on=true)=>$(id).hidden=!on;
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=String(value);};
const arena=new Arena($('world')),sound=new SnowSound();
let mode='home',practice=false,match=null,myIndex=0,room=null,friendName='Pip',lastState=0,lastMove=0,clockOffset=0,previous=performance.now(),mouseDown=null,keyboardCharge=false,ownX=.5,sharing=false,handFound=false,rematches=new Set(),roundSeen='',botNext=0,toastTimer,hitTimer,superTimer,keys=new Set(),armed=false,localShotAt=0,localSuperAt=0,shotSeq=0;
const predicted=new Set();
let audioCount='',audioSecond=-1,wasPlaying=false,wasSuperReady=true,wasPacked=false,wasCharging=false,hitStreak=0;
function syncAudio(){for(const [id,on] of [['sound',sound.enabled],['music',sound.musicEnabled]]){$(id).setAttribute('aria-pressed',String(on));$(id).title=`Turn ${id==='sound'?'sound effects':'music'} ${on?'off':'on'}`;}}
syncAudio();
document.addEventListener('pointerover',e=>{if(e.target.closest('button:not(:disabled)'))sound.play('hover');});
document.addEventListener('click',e=>{if(e.target.closest('button')&&!['sound','music','super'].includes(e.target.closest('button').id)){sound.unlock();sound.play('ui');}});
document.addEventListener('visibilitychange',()=>document.hidden?sound.suspend():sound.resume());
let initialCode=new URLSearchParams(location.search).get('room');
if(initialCode&&!/^[a-z0-9]{12,40}$/.test(initialCode)){initialCode=null;history.replaceState({},'',location.pathname);}
try{$('name').value=localStorage.getItem('snowball-name')||'';}catch{}
if(initialCode)text('create','Join your friend');
function nickname(){const n=safeName($('name').value||'Snow pal');try{localStorage.setItem('snowball-name',n);}catch{}return n;}
function toast(message,duration=3600){text('toast',message);show('toast');clearTimeout(toastTimer);toastTimer=setTimeout(()=>show('toast',false),duration);}
function view(next){
 mode=next;sound.setScene(next);document.body.dataset.view=next;show('home',next==='home');show('home-badge',next==='home');show('lobby',next==='lobby');show('hud',next==='match');show('result',next==='result');show('game-controls',next==='match');show('target-label',next==='match');show('camera-pair',next==='match'||next==='result'||(next==='lobby'&&tracker.active));document.body.classList.toggle('playing',next!=='home');arena.setMode(next==='home'?'home':next==='match'||next==='result'?'playing':'waiting');show('countdown',false);mouseDown=null;keyboardCharge=false;arena.charge=0;
}
function rememberLink(code){const url=new URL(location.href);url.search='';url.searchParams.set('room',code);$('invite').value=url.href;}
function resetRemote(){ $('remote-video').srcObject=null;show('remote-placeholder');text('remote-status','Camera off');$('remote-frame').classList.remove('has-video');}
function clearRoom(){room?.close();room=null;sharing=false;resetRemote();text('share-video','Share video');$('share-video').classList.remove('active');show('share-video',false);}
function home(){clearRoom();match=null;practice=false;stopCamera();initialCode=null;history.replaceState({},'',location.pathname);text('create','Start a duel');view('home');}
function startMatch(){clockOffset=0;match=createMatch([nickname(),practice?'Pip':friendName]);roundSeen='';rematches.clear();ownX=.5;botNext=Date.now()+3900;sendState();acceptMatch(match);}
function acceptMatch(data){
 match=data;if(roundSeen!==match.round){roundSeen=match.round;ownX=.5;arena.enemy=.5;arena.self=.5;arena.balls=[];arena.effects=[];arena.charge=0;armed=false;localShotAt=0;localSuperAt=0;predicted.clear();audioCount='';audioSecond=-1;wasPlaying=false;wasSuperReady=true;wasPacked=false;hitStreak=0;view('match');text('match-label',practice?'TRAINING':'LIVE DUEL');text('target-name',match.players[1-myIndex].name.toUpperCase());text('remote-name',match.players[1-myIndex].name.toUpperCase());text('remote-placeholder-text',practice?'Training bot':'Camera off');text('remote-status',practice?'Training':'Connected');text('rematch-status','');text('rematch','Play again');$('rematch').disabled=false;}updateHud();
}
function sendState(){if(!practice&&room?.host&&match)room.send({type:'state',match,now:Date.now()});}
function validMatch(m){return m&&['countdown','playing','ended'].includes(m.phase)&&typeof m.round==='string'&&Array.isArray(m.players)&&m.players.length===2&&m.players.every(p=>typeof p.name==='string'&&p.name.length<=18&&Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&Number.isFinite(p.score)&&p.score>=0&&p.score<=20&&Number.isFinite(p.superAt))&&Number.isFinite(m.start)&&Number.isFinite(m.end)&&Array.isArray(m.shots)&&m.shots.length<15;}
function visualShot(shot,own){arena.shoot(shot,own);sound.play(shot.super?'super-throw':'throw',{pan:(shot.x-.5)*1.4,own});if(shot.super){text('super-announcement',own?'WHITEOUT':'INCOMING');show('super-announcement');clearTimeout(superTimer);superTimer=setTimeout(()=>show('super-announcement',false),850);}}
function onData(d){
 if(d.type==='state'&&!room.host&&validMatch(d.match)&&Number.isFinite(d.now)){clockOffset=d.now-Date.now();acceptMatch(d.match);}
 if(d.type==='move'&&room.host&&match&&Number.isFinite(d.x))match.players[1].x=clamp(d.x);
 if(d.type==='shot'&&room.host&&match){
  const clientId=typeof d.clientId==='string'?d.clientId.slice(0,64):'';
  const shot=queueShot(match,1,d.x,d.y,Date.now(),d.super===true);
  if(shot){shot.clientId=clientId;room.send({type:'flight',shot});visualShot(shot,false);}
  else room.send({type:'rejected',clientId});
 }
 if(d.type==='flight'&&!room.host&&d.shot&&Number.isFinite(d.shot.x)&&Number.isFinite(d.shot.y)&&[0,1].includes(d.shot.player)){if(predicted.has(d.shot.clientId))predicted.delete(d.shot.clientId);else visualShot(d.shot,d.shot.player===myIndex);}
 if(d.type==='rejected'&&predicted.has(d.clientId)){predicted.delete(d.clientId);arena.balls=arena.balls.filter(b=>b.clientId!==d.clientId);localSuperAt=0;}
 if(d.type==='impact'&&!room.host&&d.impact&&[0,1].includes(d.impact.player)&&Number.isFinite(d.impact.x)&&Number.isFinite(d.impact.y))onImpact(d.impact);
 if(d.type==='rematch'&&match?.phase==='ended'){if(room.host){rematches.add(1);if(rematches.has(0))startMatch();else text('rematch-status',friendName+' wants a rematch.');}else text('rematch-status',friendName+' wants a rematch.');}
}
async function openRoom(code=null){
 clearRoom();practice=false;match=null;myIndex=code?1:0;view('lobby');text('lobby-title',code?'Joining.':'Make it personal.');text('lobby-message',code?'Connecting to your friend.':'Send this link in your call chat.');text('room-status','Connecting…');$('copy').disabled=true;$('invite').value='';$('create').disabled=true;
 room=new SnowRoom({
  status:s=>text('room-status',s),
  error:s=>{text('room-status',s);toast(s,7500);if(mode==='match'){match=null;view('lobby');text('lobby-title','Connection lost.');text('lobby-message','Go back and create a new room.');}},
  join:name=>{friendName=name;text('room-status',name+' connected');if(room.host)startMatch();show('share-video',tracker.active);},
  leave:()=>{resetRemote();match=null;rematches.clear();if(room?.host){view('lobby');text('lobby-title','One more?');text('lobby-message','Your friend left. The same link still works.');text('room-status','Waiting for a friend…');}else{home();toast('Room closed. Ask your friend for a new link.');}},
  data:onData,
  video:stream=>{$('remote-video').srcObject=stream;$('remote-frame').classList.toggle('has-video',!!stream);show('remote-placeholder',!stream);if(stream)$('remote-video').play().catch(()=>{});text('remote-name',friendName.toUpperCase());text('remote-status',stream?'LIVE':'Camera off');}
 });
 const activeRoom=room;
 try{const openedCode=await room.open(code,nickname());if(room!==activeRoom)return;rememberLink(openedCode);$('copy').disabled=false;if(room.host)text('room-status','Waiting for your friend');if(tracker.active&&sharing)room.share(tracker.stream,true);}catch{if(room===activeRoom)text('room-status','Could not open room. Go back and retry.');}finally{$('create').disabled=false;}
}
$('create').addEventListener('click',()=>{sound.unlock();openRoom(initialCode);});
$('practice').addEventListener('click',()=>{sound.unlock();clearRoom();practice=true;myIndex=0;friendName='Pip';startMatch();});
$('cancel-room').addEventListener('click',home);$('leave').addEventListener('click',home);$('result-home').addEventListener('click',home);
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('invite').value);text('copy','Copied ✓');setTimeout(()=>text('copy','Copy link'),1800);}catch{$('invite').focus();$('invite').select();toast('Copy the selected room link.');}});
$('join-toggle').addEventListener('click',()=>{show('join-form',$('join-form').hidden);$('room-code').focus();});
$('join-form').addEventListener('submit',e=>{e.preventDefault();sound.unlock();let code=$('room-code').value.trim();try{if(code.startsWith('http'))code=new URL(code).searchParams.get('room')||'';}catch{}if(!/^[a-z0-9]{12,40}$/.test(code)){toast('Paste a valid invite link or room code.');return;}openRoom(code);});
$('help').addEventListener('click',()=>{$('help-dialog').showModal();mouseDown=null;arena.charge=0;});$('close-help').addEventListener('click',()=>$('help-dialog').close());
$('sound').addEventListener('click',()=>{sound.unlock();sound.set(!sound.enabled);syncAudio();sound.play('ui');});
$('music').addEventListener('click',()=>{sound.unlock();sound.setMusic(!sound.musicEnabled);syncAudio();sound.play('ui');});
$('help-dialog').addEventListener('click',e=>{if(e.target===$('help-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)$('help-dialog').close();}});
$('rematch').addEventListener('click',()=>{sound.unlock();if(practice){startMatch();return;}rematches.add(myIndex);room.send({type:'rematch'});text('rematch-status','Waiting for your friend…');text('rematch','Rematch sent');$('rematch').disabled=true;if(room.host&&rematches.has(0)&&rematches.has(1))startMatch();});
function superReady(){return match&&Date.now()+clockOffset-Math.max(match.players[myIndex].superAt,localSuperAt)>=SUPER_RECHARGE_MS;}
function armSuper(){if(!match||match.phase!=='playing'||!superReady())return;sound.unlock();armed=!armed;if(armed)sound.play('super-charge');updateHud();}
$('super').addEventListener('click',armSuper);
function updateHud(){
 if(!match)return;const me=match.players[myIndex],them=match.players[1-myIndex];text('you-name',me.name.toUpperCase());text('them-name',them.name.toUpperCase());text('your-score',me.score);text('their-score',them.score);
 const now=Date.now()+clockOffset,sec=Math.max(0,Math.ceil((match.end-now)/1000));text('timer',sec>=60?'1:00':'0:'+String(sec).padStart(2,'0'));$('timer').classList.toggle('urgent',sec<=10);sound.intensity=1-sec/60;
 if(match.phase==='playing'){if(!wasPlaying){sound.play('go');wasPlaying=true;}if(sec<=10&&sec>0&&audioSecond!==sec)sound.play('tick');audioSecond=sec;}arena.enemy=them.x;arena.self=ownX;
 const recharge=clamp((now-Math.max(me.superAt,localSuperAt))/SUPER_RECHARGE_MS);$('super-fill').style.width=(recharge*100)+'%';text('super-status',recharge<1?Math.ceil((1-recharge)*10)+'s':armed?'Armed — throw':'Ready');$('super').disabled=recharge<1||match.phase!=='playing';$('super').classList.toggle('armed',armed);$('super').setAttribute('aria-pressed',String(armed));arena.armed=armed;if(recharge>=1&&!wasSuperReady&&match.phase==='playing')sound.play('ready');wasSuperReady=recharge>=1;
 if(match.phase==='countdown'){const count=Math.max(1,Math.ceil((match.start-now)/1000));show('countdown');text('countdown',count);if(audioCount!==count){sound.play('count');audioCount=count;}text('gesture-hint','Get ready.');}else show('countdown',false);
 if(match.phase==='ended'&&mode!=='result'){view('result');text('result-title',match.winner===null?'Even.':match.winner===myIndex?'Victory.':'Next time.');text('result-score',me.score+' — '+them.score);sound.play(match.winner===null?'draw':match.winner===myIndex?'victory':'defeat');}
}
function fire(x=arena.aim.x,y=arena.aim.y){
 if(!match||match.phase!=='playing'||$('help-dialog').open)return;arena.charge=0;const wall=Date.now(),superShot=armed&&superReady();if(wall-localShotAt<COOLDOWN_MS)return;
 if(practice||room?.host){const shot=queueShot(match,myIndex,x,y,wall,superShot);if(!shot)return;visualShot(shot,true);room?.send({type:'flight',shot});}
 else if(room?.conn?.open){const clientId=match.round+'-'+(++shotSeq);predicted.add(clientId);if(predicted.size>30)predicted.delete(predicted.values().next().value);const shot={x,y,super:superShot,player:myIndex,clientId};visualShot(shot,true);room.send({type:'shot',...shot});if(superShot)localSuperAt=wall+clockOffset;}
 else return;
 localShotAt=wall;armed=false;
}
function onImpact(impact){
 const own=impact.player===myIndex;arena.impact(impact.hit,own,impact.x,impact.y,impact.super);
 if(impact.hit&&own)hitStreak++;else if(own||impact.hit)hitStreak=0;
 sound.play(impact.super?'super-hit':impact.hit?(own?'hit':'damage'):'miss',{pan:(impact.x-.5)*1.4,own,streak:hitStreak-1});
 if(impact.hit&&!own){$('damage-flash').classList.remove('active');void $('damage-flash').offsetWidth;$('damage-flash').classList.add('active');}if(impact.hit){text('hit-marker',own?(impact.super?'+2':'+1'):'Tagged');$('hit-marker').style.color=own?'#203543':'#a74129';show('hit-marker');clearTimeout(hitTimer);hitTimer=setTimeout(()=>show('hit-marker',false),750);}
}
function aim(e){arena.aim={x:clamp(e.clientX/innerWidth),y:clamp(e.clientY/innerHeight)};}
$('world').addEventListener('pointerdown',e=>{if(mode!=='match'||match?.phase!=='playing')return;sound.unlock();aim(e);mouseDown=performance.now();$('world').setPointerCapture(e.pointerId);sound.play('charge');});
$('world').addEventListener('pointermove',e=>{if(mode==='match'&&!handFound)aim(e);});
$('world').addEventListener('pointerup',e=>{if(mouseDown!==null){aim(e);mouseDown=null;arena.charge=0;fire();}});
$('world').addEventListener('pointercancel',()=>{mouseDown=null;arena.charge=0;});
addEventListener('keydown',e=>{
 if(['INPUT','TEXTAREA'].includes(e.target.tagName)||$('help-dialog').open)return;if(mode!=='match')return;const key=e.key.toLowerCase();if(key===' '&&e.target.tagName==='BUTTON')return;if(['a','d','arrowleft','arrowright',' ','q'].includes(key))e.preventDefault();keys.add(key);
 if(key==='q'&&!e.repeat)armSuper();if(key===' '&&!e.repeat&&match?.phase==='playing'){sound.unlock();keyboardCharge=true;mouseDown=performance.now();sound.play('charge');}
});
addEventListener('keyup',e=>{const key=e.key.toLowerCase();keys.delete(key);if(key===' '&&keyboardCharge){keyboardCharge=false;mouseDown=null;arena.charge=0;fire();}});
addEventListener('blur',()=>{keys.clear();mouseDown=null;keyboardCharge=false;arena.charge=0;});
for(const [id,key,delta]of[['dodge-left','a',-.12],['dodge-right','d',.12]]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();ownX=clamp(ownX+delta);keys.add(key);$(id).setPointerCapture(e.pointerId);});for(const type of ['pointerup','pointercancel'])$(id).addEventListener(type,()=>keys.delete(key));}
const tracker=new HandTracking($('local-video'),(gesture,palm,points)=>{
 handFound=!!palm;if(!palm){if(!tracker.active){$('camera-box').classList.remove('has-video');show('local-placeholder');text('camera','Camera off');$('camera').classList.remove('active');if(sharing){sharing=false;room?.share(null,false);text('share-video','Share video');$('share-video').classList.remove('active');}}if(mouseDown===null)arena.charge=0;text('tracking-status',tracker?.active?'Show palm':'Mouse ready');drawHand(null);return;}
 arena.aim={x:clamp((palm.x-.1)/.8),y:clamp((palm.y-.1)/.8)};ownX=clamp((palm.x-.15)/.7);arena.charge=gesture.charge||0;
 text('tracking-status',gesture.ready?'Flick to throw':gesture.charge>0?'Packing':'Open palm');if(gesture.throw)fire();drawHand(points);
},status=>text('tracking-status',status.toUpperCase()));
function drawHand(points){const c=$('hand-overlay'),g=c.getContext('2d');if(c.width!==320){c.width=320;c.height=240;}g.clearRect(0,0,c.width,c.height);if(!points)return;g.strokeStyle='#e1ffc6bb';g.lineWidth=1.8;for(const finger of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]]){g.beginPath();finger.forEach((i,n)=>{const p=points[i];n?g.lineTo((1-p.x)*320,p.y*240):g.moveTo((1-p.x)*320,p.y*240);});g.stroke();}g.fillStyle='#efffe1';for(const p of points){g.beginPath();g.arc((1-p.x)*320,p.y*240,2.1,0,Math.PI*2);g.fill();}}
async function toggleCamera(){
 sound.unlock();if(tracker.active){stopCamera();return;}$('camera').disabled=true;$('lobby-camera').disabled=true;show('camera-pair');text('camera','Loading…');
 try{await tracker.start();if(!tracker.active)return;show('local-placeholder',false);$('camera-box').classList.add('has-video');text('camera','Camera on');text('lobby-camera','Camera on');$('camera').classList.add('active');show('share-video',!!room?.conn?.open&&!practice);}
 catch(e){show('local-placeholder');text('camera','Enable camera');text('lobby-camera','Enable camera');toast(e.name==='NotAllowedError'?'Camera permission declined. Mouse controls are ready.':e.name==='NotReadableError'?'Your camera may be busy in your call. Switch it off there, or use mouse controls.':'Hand tracking could not start. Check camera access or use mouse controls.',6500);}
 finally{$('camera').disabled=false;$('lobby-camera').disabled=false;}
}
function stopCamera(){$('camera-box').classList.remove('has-video');tracker.stop();sharing=false;room?.share(null,false);show('local-placeholder');show('share-video',false);text('camera','Camera off');text('lobby-camera','Enable camera');text('share-video','Share video');$('camera').classList.remove('active');$('share-video').classList.remove('active');handFound=false;}
$('camera').addEventListener('click',toggleCamera);$('lobby-camera').addEventListener('click',toggleCamera);
$('share-video').addEventListener('click',()=>{sharing=!sharing;room?.share(tracker.stream,sharing);text('share-video',sharing?'Video shared':'Share video');$('share-video').classList.toggle('active',sharing);toast(sharing?'Video shared with your friend. Microphone stays off.':'Video sharing stopped.',2500);});
function frame(now){
 const dt=clamp((now-previous)/1000,0,.05);previous=now;
 if(match&&mode==='match'){
  if(keys.has('a')||keys.has('arrowleft'))ownX=clamp(ownX-dt*2.2);if(keys.has('d')||keys.has('arrowright'))ownX=clamp(ownX+dt*2.2);
  const wall=Date.now();if(practice||room?.host){match.players[myIndex].x=ownX;
   if(practice){const target=clamp(.5+Math.sin(now*.0023)*.32+Math.sin(now*.0049)*.10);match.players[1].x+=(target-match.players[1].x)*Math.min(1,dt*18);
    if(match.phase==='playing'&&wall>botNext){const shot=queueShot(match,1,.18+.64*ownX+(Math.random()-.5)*.36,.48+(Math.random()-.5)*.27,wall);if(shot)visualShot(shot,false);botNext=wall+850+Math.random()*600;}}
   const impacts=tickMatch(match,wall);for(const impact of impacts){onImpact(impact);room?.send({type:'impact',impact});}
   // Flush the final authoritative score before the view stops advancing the round.
   if(match.phase==='ended'||now-lastState>33){sendState();lastState=now;}
  }else if(room&&now-lastMove>20){room.send({type:'move',x:ownX});lastMove=now;}
  if(mouseDown!==null)arena.charge=clamp((now-mouseDown)/CHARGE_MS);
  $('charge-fill').style.width=(arena.charge*100)+'%';if(arena.charge>=.95&&!wasPacked)sound.play('packed');if(tracker.active&&arena.charge>0&&!wasCharging)sound.play('charge');wasCharging=arena.charge>0;wasPacked=arena.charge>=.95;
  if(match.phase==='playing'){text('gesture-hint',armed?'Whiteout armed.':arena.charge>=.7?'Let it fly.':tracker.active?'Open palm. Then flick.':'Hold. Release. Throw.');text('controls-hint',tracker.active?'Move your palm to aim & dodge':'A / D to dodge · Space to throw');}
  updateHud();const target=arena.target();$('target-label').style.left=target.x+'px';$('target-label').style.top=(target.y-64*arena.playerScale())+'px';
 }
 arena.render(now,dt);requestAnimationFrame(frame);
}
view('home');requestAnimationFrame(frame);
addEventListener('pagehide',()=>{tracker.stop();room?.close();sound.dispose();});
