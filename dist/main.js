import {Arena} from './arena.js';
import {SnowSound} from './audio.js';
import {SnowRoom} from './network.js';
import {HandTracking} from './tracking.js';
import {clamp,createMatch,queueShot,tickMatch,safeName} from './core.js';
const $=id=>document.getElementById(id), show=(id,on=true)=>$(id).hidden=!on;
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=String(value);};
const arena=new Arena($('world')),sound=new SnowSound();
let mode='home',practice=false,match=null,myIndex=0,room=null,friendName='Pip',lastState=0,lastMove=0,clockOffset=0,previous=performance.now(),mouseDown=null,keyboardCharge=false,ownX=.5,hasVideo=false,sharing=false,handFound=false,rematches=new Set(),roundSeen='',lastBot=0,botNext=0,toastTimer,keys=new Set();
let initialCode=new URLSearchParams(location.search).get('room');
if(initialCode&&!/^[a-z0-9]{12,40}$/.test(initialCode)){initialCode=null;history.replaceState({},'',location.pathname);}
try{$('name').value=localStorage.getItem('snowball-name')||'';}catch{}
if(initialCode){$('create').firstChild.textContent="Join your friend's park ";text('scene-caption','Your friend saved you a snowball.');}
function nickname(){const n=safeName($('name').value||'Snow pal');try{localStorage.setItem('snowball-name',n);}catch{}return n;}
function toast(message,duration=4500){text('toast',message);show('toast');clearTimeout(toastTimer);toastTimer=setTimeout(()=>show('toast',false),duration);}
function view(next){mode=next;for(const id of ['home','home-stamp','home-how','scene-caption','footer'])show(id,next==='home');show('lobby',next==='lobby');show('hud',next==='match'||next==='result');show('result',next==='result');show('game-controls',next==='match');show('target-label',next==='match');show('remote-frame',hasVideo&&next==='match');document.body.classList.toggle('playing',next!=='home');arena.setMode(next==='home'?'home':next==='match'?'playing':'waiting');show('countdown',false);mouseDown=null;keyboardCharge=false;arena.charge=0;}
function rememberLink(code){const url=new URL(location.href);url.search='';url.searchParams.set('room',code);$('invite').value=url.href;}
function clearRoom(){room?.close();room=null;hasVideo=false;sharing=false;$('remote-video').srcObject=null;show('remote-frame',false);text('share-video','Share my video with friend');show('share-video',false);}
function home(){clearRoom();match=null;practice=false;stopCamera();initialCode=null;history.replaceState({},'',location.pathname);$('create').firstChild.textContent='Start a snowball fight ';view('home');}
function startMatch(){clockOffset=0;match=createMatch([nickname(),practice?'Pip':friendName]);roundSeen='';rematches.clear();ownX=.5;lastBot=0;botNext=Date.now()+4500;sendState();acceptMatch(match);}
function acceptMatch(data){match=data;if(roundSeen!==match.round){roundSeen=match.round;ownX=.5;arena.enemy=.5;arena.self=.5;arena.balls=[];arena.effects=[];arena.charge=0;view('match');sound.chime();text('match-label',practice?'PRACTICE WITH PIP':'FRIENDLY DUEL · ROOM '+room.code.slice(0,6).toUpperCase());text('target-label',match.players[1-myIndex].name);const label=document.createElement('span');label.textContent=practice?'SNOW PAL':'YOUR FRIEND';$('target-label').append(label);text('rematch-status','');text('rematch','One more snowball fight');$('rematch').disabled=false;}updateHud();}
function sendState(){if(!practice&&room?.host&&match)room.send({type:'state',match,now:Date.now()});}
function validMatch(m){return m&&['countdown','playing','ended'].includes(m.phase)&&typeof m.round==='string'&&Array.isArray(m.players)&&m.players.length===2&&m.players.every(p=>typeof p.name==='string'&&p.name.length<=18&&Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&Number.isFinite(p.score)&&p.score>=0&&p.score<=20)&&Number.isFinite(m.start)&&Number.isFinite(m.end)&&Array.isArray(m.shots)&&m.shots.length<10;}
function onData(d){
 if(d.type==='state'&&!room.host&&validMatch(d.match)&&Number.isFinite(d.now)){clockOffset=d.now-Date.now();acceptMatch(d.match);}
 if(d.type==='move'&&room.host&&match&&Number.isFinite(d.x))match.players[1].x=clamp(d.x);
 if(d.type==='shot'&&room.host&&match){const shot=queueShot(match,1,d.x,d.y);if(shot){room.send({type:'flight',shot});arena.shoot(shot,false);sound.play('throw');}}
 if(d.type==='flight'&&!room.host&&d.shot&&Number.isFinite(d.shot.x)&&Number.isFinite(d.shot.y)&&[0,1].includes(d.shot.player)){arena.shoot(d.shot,d.shot.player===myIndex);sound.play('throw');}
 if(d.type==='impact'&&!room.host&&d.impact&&[0,1].includes(d.impact.player)&&Number.isFinite(d.impact.x)&&Number.isFinite(d.impact.y))onImpact(d.impact);
 if(d.type==='rematch'&&match?.phase==='ended'){if(room.host){rematches.add(1);if(rematches.has(0))startMatch();else text('rematch-status',friendName+' wants another round.');}else text('rematch-status',friendName+' wants another round.');}
}
async function openRoom(code=null){
 clearRoom();practice=false;match=null;myIndex=code?1:0;view('lobby');text('lobby-title',code?'Joining your friend…':'Save a spot for your friend.');text('lobby-message',code?'Finding your friend in the snow park.':'Send this link in your call chat. Keep this tab open while they join.');text('room-status','Connecting to the snow park…');$('copy').disabled=true;$('invite').value='';$('create').disabled=true;
 room=new SnowRoom({
  status:s=>text('room-status',s),
  error:s=>{text('room-status',s);toast(s,7500);if(mode==='match'){match=null;view('lobby');text('lobby-title','A little connection chill.');text('lobby-message','Go back to the lodge and create a fresh room.');}},
  join:name=>{friendName=name;text('room-status',name+' is here. Let it snow!');if(room.host)startMatch();show('share-video',tracker.active);},
  leave:()=>{hasVideo=false;show('remote-frame',false);match=null;rematches.clear();if(room?.host){view('lobby');text('lobby-title','Your friend stepped away.');text('lobby-message','The room is still open. Send the same link to reconnect.');text('room-status','Waiting for your friend…');}else {home();toast('Your friend closed the room. Ask them for a new invite.');}},
  data:onData,
  video:stream=>{hasVideo=!!stream;$('remote-video').srcObject=stream;if(stream)$('remote-video').play().catch(()=>{});text('remote-name',friendName);show('remote-frame',hasVideo&&mode==='match');}
 });
 const activeRoom=room;
 try{const openedCode=await room.open(code,nickname());if(room!==activeRoom)return;rememberLink(openedCode);$('copy').disabled=false;if(room.host)text('room-status','Room ready · waiting for your friend');if(tracker.active&&sharing)room.share(tracker.stream,true);}catch(e){if(room===activeRoom)text('room-status','Could not open the room. Please go back and try again.');}finally{$('create').disabled=false;}
}
$('create').addEventListener('click',()=>{sound.unlock();openRoom(initialCode);});
$('practice').addEventListener('click',()=>{sound.unlock();clearRoom();practice=true;myIndex=0;friendName='Pip';startMatch();});
$('cancel-room').addEventListener('click',home);$('leave').addEventListener('click',home);$('result-home').addEventListener('click',home);
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('invite').value);text('copy','Copied!');toast('Invite copied. Paste it into your call chat.');setTimeout(()=>text('copy','Copy'),1800);}catch{$('invite').focus();$('invite').select();toast('Select and copy the room link above.');}});
$('join-toggle').addEventListener('click',()=>{show('join-form',$('join-form').hidden);$('room-code').focus();});
$('join-form').addEventListener('submit',e=>{e.preventDefault();sound.unlock();let code=$('room-code').value.trim();try{if(code.startsWith('http'))code=new URL(code).searchParams.get('room')||'';}catch{}if(!/^[a-z0-9]{12,40}$/.test(code)){toast('Paste the full invite link or room code from your friend.');return;}openRoom(code);});
$('help').addEventListener('click',()=>{$('help-dialog').showModal();mouseDown=null;arena.charge=0;});$('close-help').addEventListener('click',()=>$('help-dialog').close());
$('sound').addEventListener('click',()=>{sound.unlock();sound.set(!sound.enabled);text('sound',sound.enabled?'♪':'♩');$('sound').setAttribute('aria-label',sound.enabled?'Mute sound effects':'Unmute sound effects');$('sound').title=sound.enabled?'Sound effects on':'Sound effects off';toast(sound.enabled?'Sound effects on':'Sound effects off',1500);});
$('rematch').addEventListener('click',()=>{sound.unlock();if(practice){startMatch();return;}rematches.add(myIndex);room.send({type:'rematch'});text('rematch-status','Waiting for your friend to agree…');text('rematch','Rematch requested');$('rematch').disabled=true;if(room.host&&rematches.has(0)&&rematches.has(1))startMatch();});
function updateHud(){if(!match)return;const me=match.players[myIndex],them=match.players[1-myIndex];text('you-name',me.name+' · YOU');text('them-name',them.name);text('your-score',me.score);text('their-score',them.score);const now=Date.now()+clockOffset,sec=Math.max(0,Math.ceil((match.end-now)/1000));text('timer',Math.min(60,sec)>=60?'1:00':'0:'+String(sec).padStart(2,'0'));arena.enemy=them.x;arena.self=ownX;
 if(match.phase==='countdown'){show('countdown');text('countdown',Math.max(1,Math.ceil((match.start-now)/1000)));text('gesture-hint','Get your snowball hand ready.');}
 else show('countdown',false);
 if(match.phase==='ended'&&mode!=='result'){view('result');let title=match.winner===null?'A perfect snow tie.':match.winner===myIndex?'Snow much talent.':(them.name+' takes the snow.');text('result-title',title);text('result-score',me.score+' — '+them.score+' · '+(match.winner===myIndex?'Bragging rights, freshly earned.':match.winner===null?'Share the bragging rights.':'There is always one more snowball.'));sound.chime(true);}
}
function fire(x=arena.aim.x,y=arena.aim.y){if(!match||match.phase!=='playing'||$('help-dialog').open)return;arena.charge=0;if(practice||room.host){const shot=queueShot(match,myIndex,x,y);if(shot){arena.shoot(shot,true);sound.play('throw');room?.send({type:'flight',shot});}}else room.send({type:'shot',x,y});}
function onImpact(impact){const own=impact.player===myIndex;arena.impact(impact.hit,own,impact.x,impact.y);if(impact.hit){sound.play('hit');toast(own?'Nice shot! +1':'Snowball incoming… splat!',1200);}else sound.play('miss');}
function aim(e){arena.aim={x:clamp(e.clientX/innerWidth),y:clamp(e.clientY/innerHeight)};}
$('world').addEventListener('pointerdown',e=>{if(mode!=='match'||match?.phase!=='playing')return;sound.unlock();aim(e);mouseDown=performance.now();$('world').setPointerCapture(e.pointerId);sound.play('charge');});
$('world').addEventListener('pointermove',e=>{if(mode==='match'&&!handFound)aim(e);});
$('world').addEventListener('pointerup',e=>{if(mouseDown!==null){aim(e);const charge=(performance.now()-mouseDown)/700;mouseDown=null;arena.charge=0;if(charge>=.2)fire();else toast('Hold a moment to pack your snowball.',1700);}});
$('world').addEventListener('pointercancel',()=>{mouseDown=null;arena.charge=0;});
addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(e.target.tagName)||$('help-dialog').open)return;if(mode!=='match')return;const key=e.key.toLowerCase();if(['a','d','arrowleft','arrowright',' '].includes(key))e.preventDefault();keys.add(key);if(key===' '&&!e.repeat&&match?.phase==='playing'){sound.unlock();keyboardCharge=true;mouseDown=performance.now();sound.play('charge');}});
addEventListener('keyup',e=>{const key=e.key.toLowerCase();keys.delete(key);if(key===' '&&keyboardCharge){keyboardCharge=false;mouseDown=null;arena.charge=0;fire();}});
addEventListener('blur',()=>{keys.clear();mouseDown=null;keyboardCharge=false;arena.charge=0;});
for(const [id,key,delta] of [['dodge-left','a',-.13],['dodge-right','d',.13]]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();ownX=clamp(ownX+delta);keys.add(key);$(id).setPointerCapture(e.pointerId);});for(const type of ['pointerup','pointercancel'])$(id).addEventListener(type,()=>keys.delete(key));}
const tracker=new HandTracking($('local-video'),(gesture,palm,points)=>{
 handFound=!!palm;if(!palm){if(mouseDown===null)arena.charge=0;text('tracking-status','Show an open palm');drawHand(null);return;}
 // Map a comfortable central camera area to the whole throwing lane.
 arena.aim={x:clamp((palm.x-.1)/.8),y:clamp((palm.y-.1)/.8)};ownX=clamp((palm.x-.15)/.7);arena.charge=gesture.charge||0;
 text('tracking-status',gesture.ready?'Ready · flick or close to throw':gesture.charge>0?'Packing your snowball…':'Open your palm');
 if(gesture.throw){fire();}drawHand(points);
},status=>text('tracking-status',status));
function drawHand(points){const c=$('hand-overlay'),g=c.getContext('2d');c.width=352;c.height=262;g.clearRect(0,0,c.width,c.height);if(!points)return;g.strokeStyle='#f3f1d5aa';g.lineWidth=2;for(const finger of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]]){g.beginPath();finger.forEach((i,n)=>{const p=points[i];n?g.lineTo((1-p.x)*c.width,p.y*c.height):g.moveTo((1-p.x)*c.width,p.y*c.height);});g.stroke();}g.fillStyle='#f9f5e6';for(const p of points){g.beginPath();g.arc((1-p.x)*c.width,p.y*c.height,2.4,0,Math.PI*2);g.fill();}}
async function toggleCamera(){sound.unlock();if(tracker.active){stopCamera();return;}$('camera').disabled=true;$('lobby-camera').disabled=true;show('camera-box');text('camera','Loading camera…');try{await tracker.start();if(!tracker.active)return;text('camera','Turn camera off');text('lobby-camera','Turn camera off');show('share-video',!!room?.conn?.open&&!practice);toast('Open your palm to pack. Flick or close your fingers to throw.',6000);}catch(e){show('camera-box',false);text('camera','Try hand tracking again');text('lobby-camera','Try hand tracking again');toast(e.name==='NotAllowedError'?'Camera permission was not granted. Mouse controls are ready.':e.name==='NotReadableError'?'Your call may be using the camera. Turn it off there, or use mouse controls here.':'Hand tracking could not start. Check camera access and your connection, or use mouse controls.',7500);}finally{$('camera').disabled=false;$('lobby-camera').disabled=false;}}
function stopCamera(){tracker.stop();sharing=false;room?.share(null,false);show('camera-box',false);show('share-video',false);text('camera','Enable hand tracking');text('lobby-camera','Try hand tracking');text('share-video','Share my video with friend');handFound=false;}
$('camera').addEventListener('click',toggleCamera);$('lobby-camera').addEventListener('click',toggleCamera);
$('share-video').addEventListener('click',()=>{sharing=!sharing;room?.share(tracker.stream,sharing);text('share-video',sharing?'Stop sharing my video':'Share my video with friend');toast(sharing?'Your friend can now see your camera. No microphone is shared.':'Your video is no longer shared.');});
function frame(now){const dt=clamp((now-previous)/1000,0,.05);previous=now;
 if(match&&mode==='match'){
  if(keys.has('a')||keys.has('arrowleft'))ownX=clamp(ownX-dt*.8);if(keys.has('d')||keys.has('arrowright'))ownX=clamp(ownX+dt*.8);
  const wall=Date.now();if(practice||room?.host){match.players[myIndex].x=ownX;
   if(practice){const target=.5+Math.sin(now*.00062)*.3;match.players[1].x+=(target-match.players[1].x)*Math.min(1,dt*2);if(match.phase==='playing'&&wall>botNext){const shot=queueShot(match,1,.18+.64*ownX+(Math.random()-.5)*.32,.48+(Math.random()-.5)*.22,wall);if(shot){arena.shoot(shot,false);sound.play('throw');}botNext=wall+2200+Math.random()*1800;}}
   const impacts=tickMatch(match,wall);for(const impact of impacts){onImpact(impact);room?.send({type:'impact',impact});}if(now-lastState>100){sendState();lastState=now;}
  }else if(room&&now-lastMove>60){room.send({type:'move',x:ownX});lastMove=now;}
  if(mouseDown!==null)arena.charge=clamp((now-mouseDown)/700);
  $('charge-fill').style.width=(arena.charge*100)+'%';if(match.phase==='playing'){text('gesture-hint',arena.charge>=.7?'Packed. Ready. Let it fly.':arena.charge>0?'Packing a little friendly fire…':tracker.active?'Open your palm. Find your snowball.':'Hold to pack. Release to throw.');text('controls-hint',tracker.active?'Flick or close to throw · Move sideways to dodge':'Aim with your mouse · A / D to dodge · Space to throw');}
  updateHud();const target=arena.target();$('target-label').style.left=target.x+'px';$('target-label').style.top=(target.y-110*Math.min(innerWidth*.0008,innerHeight*.0013))+'px';$('remote-frame').style.left=target.x+'px';$('remote-frame').style.top=target.y+'px';
 }
 arena.render(now,dt);requestAnimationFrame(frame);
}
view('home');requestAnimationFrame(frame);
addEventListener('pagehide',()=>{tracker.stop();room?.close();});
