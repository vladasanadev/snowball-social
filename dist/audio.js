// Original procedural soundtrack and foley. No downloads, samples, or microphone.
const note = midi => 440 * 2 ** ((midi - 69) / 12);
export class SnowSound {
 constructor({context=null,persist=true}={}) {
  this.enabled=true;this.musicEnabled=true;this.scene='home';this.persist=persist;
  this.step=0;this.nextBeat=0;this.timer=null;this.lastHover=-1;this.intensity=0;
  if(persist)try{const p=JSON.parse(localStorage.getItem('snowball-audio')||'null');if(p){this.enabled=p.fx!==false;this.musicEnabled=p.music!==false;}}catch{}
  if(context)this.init(context);
 }
 init(ctx) {
  this.ctx=ctx;
  this.master=ctx.createGain();this.master.gain.value=.72;
  const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-17;compressor.knee.value=14;compressor.ratio.value=4;compressor.attack.value=.004;compressor.release.value=.16;
  this.fx=ctx.createGain();this.fx.gain.value=this.enabled?1:0;
  this.music=ctx.createGain();this.music.gain.value=this.musicEnabled?.21:0;
  this.fx.connect(compressor);this.music.connect(compressor);compressor.connect(this.master);this.master.connect(ctx.destination);
  this.air=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  let seed=413;const d=this.air.getChannelData(0);for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=seed/2147483648-1;}
  const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.6),ctx.sampleRate);
  for(let ch=0;ch<2;ch++){const a=impulse.getChannelData(ch);for(let i=0;i<a.length;i++)a[i]=d[(i+ch*371)%d.length]*Math.exp(-i/(ctx.sampleRate*.10))*.22;}
  this.rooms=new Map();for(const bus of [this.fx,this.music]){const room=ctx.createConvolver(),wet=ctx.createGain();room.buffer=impulse;wet.gain.value=.14;room.connect(wet);wet.connect(bus);this.rooms.set(bus,room);}
 }
 unlock(){if(!this.ctx)this.init(new (window.AudioContext||window.webkitAudioContext)());this.ctx.resume?.().catch(()=>{});this.startMusic();}
 save(){if(this.persist)try{localStorage.setItem('snowball-audio',JSON.stringify({fx:this.enabled,music:this.musicEnabled}));}catch{}}
 set(on){this.enabled=on;if(this.ctx)this.fx.gain.setTargetAtTime(on?1:0,this.ctx.currentTime,.025);this.save();}
 setMusic(on){this.musicEnabled=on;if(on){this.musicLevel();this.startMusic();}else{this.stopMusic();if(this.ctx){const t=this.ctx.currentTime;this.music.gain.cancelScheduledValues(t);this.music.gain.setValueAtTime(this.music.gain.value,t);this.music.gain.linearRampToValueAtTime(0,t+.04);}}this.save();}
 setScene(scene){this.scene=scene;this.intensity=0;this.musicLevel();}
 musicLevel(){if(!this.ctx)return;const level=this.musicEnabled?(this.scene==='match'?.16:.23):0;this.music.gain.setTargetAtTime(level,this.ctx.currentTime,.22);}
 duck(){if(!this.musicEnabled)return;const t=this.ctx.currentTime;this.music.gain.cancelScheduledValues(t);this.music.gain.setTargetAtTime(.045,t,.025);this.music.gain.setTargetAtTime(this.scene==='match'?.16:.23,t+.55,.35);}
 route(gain,pan,bus,wet=false){const p=this.ctx.createStereoPanner();p.pan.value=Math.max(-.75,Math.min(.75,pan||0));gain.connect(p);p.connect(bus);if(wet)p.connect(this.rooms.get(bus));return p;}
 tone(freq,t,duration,volume,{end=freq,type='sine',pan=0,bus=this.fx,attack=.005,wet=false}={}){
  const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);const p=this.route(g,pan,bus,wet);o.start(t);o.stop(t+duration+.02);o.onended=()=>{o.disconnect();g.disconnect();p.disconnect();};
 }
 noise(t,duration,volume,{freq=1800,end=freq,type='lowpass',pan=0,bus=this.fx,attack=.003,q=.7,wet=false}={}){
  const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.air;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(f);f.connect(g);const p=this.route(g,pan,bus,wet);s.start(t,.31);s.stop(t+duration+.02);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();p.disconnect();};
 }
 crunch(t,volume,pan=0){for(let i=0;i<5;i++)this.noise(t+i*.019,.055+i*.008,volume*(1-i*.13),{freq:1700+i*650,end:700,type:'bandpass',q:.65,pan});this.noise(t,.19,volume*.45,{freq:950,end:180,pan});}
 bell(freq,t,volume,bus=this.fx){this.tone(freq,t,.65,volume,{bus,wet:true});this.tone(freq*2.76,t,.22,volume*.18,{bus,wet:true});}
 play(kind,{pan=0,own=true,streak=0}={}) {
  if(!this.enabled||!this.ctx)return;
  const t=this.ctx.currentTime;
  switch(kind){
   case 'hover':if(t-this.lastHover<.08)return;this.lastHover=t;this.noise(t,.035,.055,{freq:2700,type:'bandpass'});break;
   case 'ui':this.tone(600,t,.045,.065,{end:420});this.noise(t,.04,.065,{freq:1700});break;
   case 'charge':this.crunch(t,.16,pan);break;
   case 'packed':this.tone(1260,t,.09,.055,{end:1460,pan});break;
   case 'throw':this.noise(t,.18,own?.42:.23,{freq:own?900:2100,end:own?3400:600,attack:.025,pan});this.tone(own?240:390,t,.12,.12,{end:75,pan});break;
   case 'hit':this.crunch(t,.55,pan);this.tone(135,t,.16,.32,{end:48,pan});this.bell(note(74+Math.min(streak,4)*2),t+.025,.105);break;
   case 'damage':this.crunch(t,.36,pan);this.tone(105,t,.28,.45,{end:37,pan});break;
   case 'miss':this.noise(t,.14,.13,{freq:1800,end:550,pan});break;
   case 'count':this.tone(440,t,.07,.12);this.noise(t,.035,.07,{freq:2200});break;
   case 'go':this.bell(note(74),t,.16);this.bell(note(81),t+.09,.13);this.tone(110,t,.18,.22,{end:50});break;
   case 'tick':this.tone(880,t,.045,.06);break;
   case 'ready':this.bell(note(81),t,.08);this.bell(note(86),t+.11,.07);break;
   case 'super-charge':this.duck();this.tone(75,t,.55,.24,{end:330,type:'triangle',attack:.15});this.noise(t,.56,.38,{freq:350,end:6200,attack:.3,wet:true});this.bell(note(86),t+.42,.12);break;
   case 'super-throw':this.duck();this.noise(t,.47,.75,{freq:3100,end:300,attack:.035,pan,wet:true});this.tone(230,t,.44,.46,{end:35,pan});this.noise(t+.06,.33,.25,{freq:5500,end:900,pan:-pan});break;
   case 'super-hit':this.duck();this.crunch(t,.8,pan);this.tone(150,t,.8,.62,{end:30});this.noise(t,.95,.55,{freq:2300,end:130,wet:true});for(let i=0;i<7;i++)this.bell(note(79+[0,3,7,10][i%4]),t+.05+i*.025,.045);if(own)this.bell(note(86),t+.16,.13);break;
   case 'victory':[74,77,81,86].forEach((n,i)=>this.bell(note(n),t+i*.12,.15));this.tone(73.4,t,.65,.2,{end:73.4});break;
   case 'defeat':[69,65,62].forEach((n,i)=>this.bell(note(n),t+i*.16,.10));break;
   case 'draw':[74,81].forEach((n,i)=>this.bell(note(n),t+i*.15,.1));break;
  }
 }
 // Sixteenth-note scheduler: a restrained, original 100 BPM winter groove.
 musicStep(step,t){
  const s=step%64,beat=s%16,bar=Math.floor(s/16),bus=this.music;
  if(beat===0||beat===8){this.tone(95,t,.25,.38,{end:40,bus});this.noise(t,.025,.06,{freq:1500,bus});}
  if(beat===4||beat===12){this.noise(t,.13,.21,{freq:2000,type:'highpass',bus});this.tone(165,t,.075,.1,{bus});}
  if(s%2===0)this.noise(t+(s%4===2?.012:0),.038,s%4===0?.075:.12,{freq:6500,type:'highpass',bus});
  if(beat===0||beat===7||beat===10){const root=[38,41,36,43][bar];this.tone(note(root+(beat===10?12:0)),t,.36,.20,{bus,type:'triangle',attack:.015});}
  if(beat===0){const chord=[[62,65,69,76],[65,69,72,79],[60,64,67,74],[62,67,69,74]][bar];for(const n of chord)this.tone(note(n),t,2.2,.028,{bus,attack:.15,wet:true});}
  const melody={2:81,6:77,14:74,18:79,26:81,30:84,34:79,42:76,46:74,50:77,54:81,62:74};
  if(melody[s])this.bell(note(melody[s]),t,.08,bus);
  if(this.scene==='match'&&this.intensity>.7&&s%4===3)this.noise(t,.03,.045,{freq:7500,type:'highpass',bus});
 }
 startMusic(){if(!this.ctx||!this.musicEnabled||this.timer||globalThis.document?.hidden)return;this.nextBeat=this.ctx.currentTime+.06;const schedule=()=>{if(this.ctx.state!=='running')return;if(this.nextBeat<this.ctx.currentTime-.2)this.nextBeat=this.ctx.currentTime+.02;while(this.nextBeat<this.ctx.currentTime+.12){this.musicStep(this.step++,this.nextBeat);this.nextBeat+=.15;}};schedule();this.timer=setInterval(schedule,40);}
 stopMusic(){if(this.timer){clearInterval(this.timer);this.timer=null;}}
 suspend(){this.stopMusic();this.ctx?.suspend?.().catch(()=>{});}
 resume(){if(this.ctx){this.ctx.resume?.().catch(()=>{});this.startMusic();}}
 dispose(){this.stopMusic();this.ctx?.close?.().catch(()=>{});}
}
