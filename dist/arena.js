import {WinterWorld} from './world3d.js';
import {clamp,FLIGHT_MS,SUPER_FLIGHT_MS} from './core.js';
export class Arena {
 constructor(canvas){
  this.canvas=canvas;this.g=canvas.getContext('2d');this.mode='home';this.aim={x:.5,y:.48};this.charge=0;this.armed=false;this.self=.5;this.enemy=.5;this.balls=[];this.effects=[];this.flash=0;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{this.world=new WinterWorld();}catch(e){console.warn('3D renderer unavailable; using the lightweight arena.',e);}
  this.resize();addEventListener('resize',()=>this.resize());
 }
 resize(){this.w=innerWidth;this.h=innerHeight;this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=this.w*this.dpr;this.canvas.height=this.h*this.dpr;this.g.setTransform(this.dpr,0,0,this.dpr,0,0);}
 setMode(mode){this.mode=mode;if(this.world)this.world.mode=mode;}
 target(){return {x:(.18+.64*this.enemy)*this.w,y:.48*this.h};}
 playerScale(){return Math.min(this.w/1280,this.h/720)*1.05;}
 shoot(shot,own){const now=performance.now();this.balls.push({...shot,own,t:now,duration:shot.super?SUPER_FLIGHT_MS:FLIGHT_MS,from:{x:(.18+.64*(own?this.self:this.enemy))*this.w,y:(own?.78:.48)*this.h},to:{x:shot.x*this.w,y:(own?shot.y:.78+(shot.y-.48)*.35)*this.h}});}
 impact(hit,own,x,y,superShot=false){
  const xx=x*this.w,yy=(own?y:.78+(y-.48)*.35)*this.h,now=performance.now();
  this.effects.push({type:'ring',x:xx,y:yy,t:now,life:superShot?1150:400,super:superShot,hit,own});
  const n=this.reduced?12:superShot?76:22;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+Math.random()*.25,v=(superShot?250:90)+Math.random()*(superShot?320:110);this.effects.push({type:'shard',x:xx,y:yy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,t:now,life:(superShot?750:350)+Math.random()*450,r:(superShot?4:2)+Math.random()*(superShot?10:5),rot:a,color:i%4===0?'#b4dcfa':'#f1f7fc'});}
  if(superShot){this.flash=this.reduced?.07:.36;this.world?.impact(true);}else if(hit&&!own)this.world?.impact(false);
 }
 ball(x,y,r,alpha=1,superShot=false,t=0){
  const g=this.g;g.save();g.globalAlpha=alpha;
  if(superShot){const gr=g.createRadialGradient(x,y,r*.2,x,y,r*1.8);gr.addColorStop(0,'#d8f1ff55');gr.addColorStop(1,'#d8f1ff00');g.fillStyle=gr;g.beginPath();g.arc(x,y,r*1.8,0,Math.PI*2);g.fill();g.strokeStyle='#e8f9ffaa';g.lineWidth=2;for(let i=0;i<2;i++){g.beginPath();g.ellipse(x,y,r*1.28,r*.42,t*.004+i*1.5,0,Math.PI*1.65);g.stroke();}}
  g.shadowColor='#1e51775c';g.shadowBlur=r*.25;g.shadowOffsetY=r*.12;g.beginPath();for(let i=0;i<14;i++){const a=i/14*Math.PI*2,rr=r*(1+.035*Math.sin(i*13));i?g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):g.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();const gr=g.createLinearGradient(x-r,y-r,x+r,y+r);gr.addColorStop(0,'#fcfdff');gr.addColorStop(.45,'#e9f4fc');gr.addColorStop(1,'#9bc4e2');g.fillStyle=gr;g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
  g.strokeStyle='#bfd9ed';g.lineWidth=Math.max(1,r*.035);g.beginPath();g.moveTo(x-r*.6,y-r*.16);g.lineTo(x-r*.16,y-r*.42);g.lineTo(x+r*.2,y-r*.15);g.stroke();g.fillStyle='#ffffff9c';g.beginPath();g.ellipse(x-r*.3,y-r*.4,r*.3,r*.16,-.5,0,Math.PI*2);g.fill();g.restore();
 }
 fallback(t){
  const g=this.g;g.fillStyle='#a9c5da';g.fillRect(0,0,this.w,this.h);g.strokeStyle='#d9eaf5';g.lineWidth=2;g.beginPath();g.ellipse(this.w*.5,this.h*.63,this.w*.41,this.h*.25,0,0,Math.PI*2);g.stroke();
  for(const [x,y,col]of [[.18+.64*this.self,.78,'#d8fa86'],[.18+.64*this.enemy,.48,'#ed8b80']]){this.ball(x*this.w,y*this.h+15,30,1);this.ball(x*this.w,y*this.h-18,21,1);g.fillStyle=col;g.fillRect(x*this.w-24,y*this.h-5,48,10);g.fillStyle='#244461';g.fillRect(x*this.w-24,y*this.h-46,48,10);g.fillRect(x*this.w-16,y*this.h-63,32,20);}
 }
 render(now,dt){
  const g=this.g,w=this.w,h=this.h;g.clearRect(0,0,w,h);this.world?.update(now/1000,this.self,this.enemy);if(!this.world)this.fallback(now);
  if(this.mode==='playing'){
   const x=this.aim.x*w,y=this.aim.y*h,r=this.armed?32:15;
   g.save();g.strokeStyle=this.armed?'#e8ffc2':'#f3f9ffdd';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();g.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI*.5;g.moveTo(x+Math.cos(a)*(r+5),y+Math.sin(a)*(r+5));g.lineTo(x+Math.cos(a)*(r+11),y+Math.sin(a)*(r+11));}g.stroke();g.restore();
   if(this.charge>0){this.ball(x,y,(this.armed?104:17)*( .3+this.charge*.7),.96,this.armed,now);g.strokeStyle=this.armed?'#d8fa86':'#f3faff';g.lineWidth=2.5;g.beginPath();g.arc(x,y,this.armed?119:29,-Math.PI/2,-Math.PI/2+Math.PI*2*this.charge);g.stroke();}
  }
  this.balls=this.balls.filter(b=>now-b.t<b.duration);
  for(const b of this.balls){const p=clamp((now-b.t)/b.duration),x=b.from.x+(b.to.x-b.from.x)*p,y=b.from.y+(b.to.y-b.from.y)*p-Math.sin(p*Math.PI)*(b.super?110:55),r=(b.super?142:21)*(b.own?1-p*.6:.4+p*.65);
   g.save();g.strokeStyle=b.super?'#e7f6ff75':'#f0f8ff66';g.lineWidth=b.super?16:5;g.lineCap='round';g.beginPath();g.moveTo(x-(b.to.x-b.from.x)*.09,y-(b.to.y-b.from.y)*.09+15);g.lineTo(x,y);g.stroke();g.restore();this.ball(x,y,r,1,b.super,now);
  }
  this.effects=this.effects.filter(e=>now-e.t<e.life);
  for(const e of this.effects){const u=clamp((now-e.t)/e.life),age=(now-e.t)/1000;g.save();g.globalAlpha=(1-u)**1.3;if(e.type==='ring'){const max=e.super?Math.min(w,h)*.5:65;g.strokeStyle=e.super?'#eefaff':'#edf8ff';g.lineWidth=e.super?10*(1-u)+2:3;g.beginPath();g.ellipse(e.x,e.y,Math.max(1,max*u),Math.max(1,max*u*.62),0,0,Math.PI*2);g.stroke();if(e.super){g.globalAlpha*=.35;g.fillStyle='#d3efff';g.beginPath();g.arc(e.x,e.y,max*u*.8,0,Math.PI*2);g.fill();}}
   else{const x=e.x+e.vx*age,y=e.y+e.vy*age+220*age*age;g.translate(x,y);g.rotate(e.rot+age*3);g.fillStyle=e.color;g.fillRect(-e.r/2,-e.r/2,e.r,e.r*.7);}g.restore();}
  if(this.flash>.005){g.fillStyle='rgba(235,248,255,'+this.flash+')';g.fillRect(0,0,w,h);this.flash*=Math.exp(-dt*6);}
 }
}
