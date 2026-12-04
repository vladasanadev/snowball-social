import {PaperSound} from './lib/paper-sound.js';
export class SnowSound {
 constructor(){this.paper=new PaperSound();this.enabled=true;}
 unlock(){if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=.32;this.master.connect(this.ctx.destination);}this.ctx.resume();this.paper.unlock();}
 set(on){this.enabled=on;this.paper.setMuted(!on);}
 play(kind){if(!this.enabled||!this.ctx)return;if(kind==='charge'){this.paper.flap({size:.75,up:true});return;}
  const c=this.ctx,now=c.currentTime,duration=kind==='throw'?.23:.32,buffer=c.createBuffer(1,c.sampleRate*duration,c.sampleRate),d=buffer.getChannelData(0);
  for(let i=0;i<d.length;i++){const u=i/d.length;d[i]=(Math.random()*2-1)*Math.pow(1-u,kind==='throw'?1.4:3)*(kind==='throw'?Math.sin(u*Math.PI):1);}
  const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(kind==='throw'?1800:780,now);filter.frequency.exponentialRampToValueAtTime(180,now+duration);gain.gain.value=kind==='hit'?.65:.3;source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start();
 }
 chime(win=false){if(!this.enabled||!this.ctx)return;[523.25,659.25,783.99,...(win?[1046.5]:[])].forEach((f,i)=>{const t=this.ctx.currentTime+i*.1,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.55);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+.6);});}
}
