/* PAPER SPEC — Snowball Social
 BRIEF: a friendly winter duel; Frosty reference supplies open-palm gathering and flick-to-throw.
 SUBJECT: two scarf-wearing paper snow pals in a miniature snow park; a coral scarf is the focal accent.
 STOCK: 220gsm matte card, 1.5px cut edge, 4 collage layers, fibre .6 and grain .02.
 PALETTE: ground #dae9e3/#c4d9d1, snow #f4f2e7, pine #406e62/#709b87/#a3b8a3,
 coral #ae4937, ochre #cc9c56, ink #284c49, shadow #8f9eaf, haze #c8dbd4.
 LIGHT: upper left, azimuth 55deg/elevation 50deg, fill .3, lilac-blue cast shadows.
 LENS: 2.5D illustration pitched 45deg, sharp middle 45%, 3px far/near blur at 1080.
 FORMAT: responsive browser, desktop 16:10 + portrait; HUD remains DOM text.
 GROUND: continuous snow, 5 nested curved banks, footprints and scalloped snow berms.
 LAYOUT: open curved throwing lane; pines, bare birches, cabin, roof, panes, chimney, smoke,
 bunting, flags, posts, fences, snowbanks, berry bushes, rocks, logs, sled, sign, footprints, players.
 MOTION: hinged arms ±8deg and pines ±1deg; snow drifts and smoke; no idle scaling.
 TYPES: layered flats for snowfolk/bushes, crossed pines, folded box cabin and sloped roof.
 SOUND: soft paper flaps, noise crunch/swish/splat; muted by one control.
 BANNED: gloss, black shadows, white sticker rims, visible horizon, dense UI over the aim area.
 QA: desktop lobby, match, result; narrow portrait; two peer clients and gesture unit tests.
*/
import {paperSheet,rng} from './lib/paperkit-2d.js';
import {clamp} from './core.js';
const TAU=Math.PI*2;
function path(points){const p=new Path2D();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;}
function oval(x,y,rx,ry=rx){const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,TAU);return p;}
function rect(x,y,w,h,r=0){const p=new Path2D();p.roundRect(x,y,w,h,r);return p;}
const texture=paperSheet({size:256,color:'#eceee5',seed:91,fibres:.6,mottle:.025,grain:.018,tooth:.025});
function card(g,p,color,depth=2){
 g.save();g.shadowColor='#667b9252';g.shadowBlur=depth*2;g.shadowOffsetX=depth;g.shadowOffsetY=depth*1.5;g.fillStyle=color;g.fill(p);g.shadowColor='transparent';g.lineWidth=1;g.strokeStyle='#405c524d';g.stroke(p);g.clip(p);
 g.translate(-1,-1);g.strokeStyle='#fffbedb0';g.lineWidth=2;g.stroke(p);g.translate(1,1);g.globalCompositeOperation='multiply';g.globalAlpha=.17;g.fillStyle=g.createPattern(texture,'repeat');g.fill(p);g.restore();
}
function shadow(g,x,y,rx,ry){g.save();g.fillStyle='#879aab40';g.filter='blur(5px)';g.beginPath();g.ellipse(x+rx*.28,y+ry*.12,rx,ry,-.13,0,TAU);g.fill();g.restore();}
function pine(g,x,y,s,v=0){g.save();g.translate(x,y);g.scale(s,s);shadow(g,12,0,63,15);card(g,rect(-5,-110,13,112),'#8b8170',1);const colors=['#527f6e','#709786','#3e6d60','#8ba692'];
 for(let i=0;i<3;i++){const top=-188+i*48,w=35+i*15;const p=path([[v-3,top],[-w,top+72],[-w*.65,top+80],[-w*.2,top+75],[w*.25,top+80],[w,top+72]]);card(g,p,colors[(v+i+8)%4],3);
 card(g,path([[v-3,top],[-w*.83,top+59],[-w*.3,top+55],[w*.08,top+63],[w*.4,top+56],[w*.83,top+59]]),'#e8ede3',2);
 card(g,path([[v-3,top+5],[6,top+67],[w*.4,top+73],[w*.2,top+76],[-4,top+68]]),'#9eb5a3',1);
 }g.restore();}
function bush(g,x,y,s,v=0){g.save();g.translate(x,y);g.scale(s,s);shadow(g,0,0,35,8);const p=new Path2D('M-38 0 Q-46-24-24-26 Q-28-49-7-39 Q9-59 23-32 Q44-33 40-3 Z');card(g,p,['#92ad9a','#7c9c89','#aabca4'][v%3],3);card(g,new Path2D('M-32-18 Q-39-29-22-27 Q-25-45-7-37 Q8-54 20-29 Q34-29 34-20 Q20-10 8-22 Q-4-12-13-24 Q-26-14-32-18'),'#e9eee2',2);for(let i=0;i<5;i++)card(g,oval(-21+i*10,-12-(i%2)*6,3),'#af5545',.7);g.restore();}
function fence(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);for(let i=0;i<4;i++){card(g,rect(i*34,-36,10,42,1),'#99aaa0',2);card(g,rect(i*34-2,-39,14,6,2),'#eeeede',1);}card(g,path([[-4,-28],[114,-22],[114,-14],[-4,-20]]),'#c2c9b5',2);card(g,path([[-4,-10],[114,-4],[114,3],[-4,-3]]),'#a9baa9',2);g.restore();}
function cabin(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);shadow(g,30,0,110,24);card(g,path([[-84,-112],[44,-110],[44,0],[-84,0]]),'#a6b8a1',3);card(g,path([[44,-110],[102,-140],[102,-30],[44,0]]),'#779688',3);
 for(let i=0;i<5;i++)card(g,rect(-80,-99+i*20,120,3),'#c4cbb3',.5);
 card(g,path([[-103,-110],[-30,-178],[53,-113]]),'#718f80',3);card(g,path([[-30,-178],[40,-198],[118,-138],[53,-113]]),'#b4c8ba',4);card(g,path([[-99,-111],[-30,-177],[43,-194],[115,-136],[52,-109],[-28,-165]]),'#efefe3',3);
 card(g,rect(-14,-70,38,70,2),'#53766b',1);card(g,rect(-67,-77,38,37,2),'#47695f',1);card(g,rect(-62,-72,28,27,1),'#e6bd79',1);card(g,rect(-50,-74,4,30),'#f2e7cc',.5);card(g,rect(-63,-60,31,4),'#f2e7cc',.5);card(g,oval(15,-32,2),'#ddc589',.5);card(g,rect(54,-202,18,44),'#8f9d8d',2);card(g,rect(51,-206,24,8),'#e4e6d8',1);g.restore();}
function snowpal(g,x,y,s,scarf='#ae4937',t=0,hit=0){
 g.save();g.translate(x,y);g.rotate(hit?Math.sin(t*45)*.06:0);g.scale(s,s);shadow(g,0,3,61,16);
 // hinged branch arms, boots, torso, scarf, face, and hat are separate card pieces.
 g.save();g.translate(-34,-54);g.rotate(Math.sin(t*1.3)*.07);card(g,path([[0,0],[-37,-26],[-47,-28],[-43,-34],[-30,-31],[-35,-46],[-29,-47],[-21,-25],[5,-7]]),'#86907b',1);g.restore();
 g.save();g.translate(34,-54);g.rotate(Math.sin(t*1.3+1)*.08);card(g,path([[0,0],[35,-24],[41,-44],[47,-44],[44,-29],[57,-36],[60,-30],[42,-19],[5,6]]),'#86907b',1);g.restore();
 card(g,oval(-23,0,24,10),'#6a8072',1);card(g,oval(22,0,24,10),'#6a8072',1);card(g,oval(0,-42,48,53),'#d2dfd2',3);card(g,oval(-5,-45,43,49),'#f3f1e5',3);
 card(g,path([[14,-77],[30,-75],[32,-29],[18,-35]]),scarf,2);card(g,rect(19,-40,12,4),'#e3aa8b',.5);
 card(g,oval(0,-109,35,34),'#d2dfd2',2);card(g,oval(-3,-110,33,32),'#f2f1e7',2);
 card(g,new Path2D('M-32-88 Q0-75 31-90 L34-78 Q0-64-33-77 Z'),scarf,2);for(let i=0;i<4;i++)card(g,rect(-22+i*14,-82,3,10),'#e3aa8b',.4);
 card(g,new Path2D('M-35-125 Q-36-163 1-163 Q35-162 34-125 Z'),scarf,2);card(g,rect(-38,-134,76,14,4),scarf,2);for(let i=0;i<8;i++){g.fillStyle='#f0c8a170';g.fillRect(-29+i*8,-132,2,10);}card(g,oval(0,-168,10),'#efdfc3',2);
 card(g,oval(-13,-111,3.4),'#35574b',.3);card(g,oval(13,-111,3.4),'#35574b',.3);card(g,path([[0,-105],[28,-98],[0,-96]]),'#c98e53',1);
 g.strokeStyle='#6e8573';g.lineWidth=2;g.beginPath();g.arc(0,-100,15,.55,2.6);g.stroke();g.fillStyle='#c2786460';g.beginPath();g.ellipse(-20,-101,5,3,0,0,TAU);g.fill();
 for(let i=0;i<3;i++)card(g,oval(-1,-56+i*17,3.2),'#59766a',.4);g.restore();
}
export class Arena {
 constructor(canvas){this.canvas=canvas;this.g=canvas.getContext('2d');this.mode='home';this.aim={x:.5,y:.48};this.charge=0;this.effects=[];this.balls=[];this.self=.5;this.enemy=.5;this.hitUntil=0;this.selfHit=0;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.seed=rng(904);this.flakes=Array.from({length:55},()=>({x:this.seed(),y:this.seed(),r:1+this.seed()*2.2,s:.012+this.seed()*.025}));this.resize();addEventListener('resize',()=>this.resize());}
 resize(){this.w=innerWidth;this.h=innerHeight;this.dpr=Math.min(devicePixelRatio,2);this.canvas.width=this.w*this.dpr;this.canvas.height=this.h*this.dpr;this.bg=document.createElement('canvas');this.bg.width=this.canvas.width;this.bg.height=this.canvas.height;this.drawBackground();}
 setMode(mode){if(mode!==this.mode){this.mode=mode;this.drawBackground();}}
 drawBackground(){const g=this.bg.getContext('2d'),w=this.w,h=this.h;g.setTransform(this.dpr,0,0,this.dpr,0,0);g.fillStyle='#dce8df';g.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.3;g.fillStyle=g.createPattern(texture,'repeat');g.fillRect(0,0,w,h);g.restore();const mobile=w<700,home=this.mode==='home',s=Math.min(w/(mobile&&!home?760:1400),h/850);
  // Layered curved snowbanks: the ground has no horizon.
  const bank=(y,c,bulge)=>{const p=new Path2D();p.moveTo(-100,y);p.bezierCurveTo(w*.18,y-bulge,w*.36,y+bulge,w*.58,y-20);p.bezierCurveTo(w*.8,y-80,w*.91,y+50,w+100,y-30);p.lineTo(w+100,h+200);p.lineTo(-100,h+200);p.closePath();card(g,p,c,3);};
  bank(h*.13,'#d3e2d9',60);bank(h*.28,'#e5ece0',30);bank(h*.62,'#d4e3d9',50);bank(h*.75,'#e7ecdf',40);bank(h*.92,'#d5e1d2',22);
  const r=rng(428);g.save();g.strokeStyle='#afc5b657';g.lineWidth=3;g.setLineDash([3,16]);g.beginPath();g.moveTo(w*.43,h*1.1);g.bezierCurveTo(w*.34,h*.62,w*.88,h*.74,w*.65,h*.3);g.stroke();g.restore();
  let props=[];const add=(type,x,y,size,v=0)=>props.push({type,x:x*w,y:y*h,size:size*s,v});
  const trees=home?[[.48,.24,.7],[.56,.19,.65],[.67,.29,.82],[.75,.18,.55],[.88,.43,1.1],[.96,.37,.8],[.99,.63,1.3],[.43,.57,.8],[.51,.36,.7],[.86,.68,.9],[.005,1.06,1.1],[.94,1.03,1.8],[.02,.55,.9]]:[[.04,.33,1.2],[.13,.26,.85],[.26,.25,.6],[.83,.27,.65],[.94,.36,1.2],[.99,.62,1.3],[.03,.70,1.1],[.94,.87,1.2],[.04,1.03,1.6]];
  if(mobile&&home){props=[];add('pine',.7,.87,2);add('pine',.93,.77,1.7);add('bush',.54,.88,1.6);}else{trees.forEach((a,i)=>add('pine',...a,i%4));add('cabin',home?.71:.82,.24,.72);for(let i=0;i<16;i++){let x=r(),y=.22+r()*.68;if(home&&x<.43)continue;if(!home&&x>.2&&x<.8&&y>.3&&y<.85)continue;add('bush',x,y,.5+r()*.5,i%3);}add('fence',home?.76:.76,.36,.75);add('fence',home?.50:.1,.32,.6);add('fence',.81,.81,.7);}
  props.sort((a,b)=>a.y-b.y).forEach(p=>{g.save();if(p.y<h*.2||p.y>h*.96)g.filter='blur(1.6px)';({pine,bush,cabin,fence}[p.type])(g,p.x,p.y,p.size,p.v);g.restore();});
  if(!mobile){const x=home?w*.65:w*.5,y=h*.28;g.save();g.strokeStyle='#718c78';g.lineWidth=1.5;g.beginPath();g.moveTo(x-85*s,y-25*s);g.quadraticCurveTo(x,y+5*s,x+85*s,y-25*s);g.stroke();for(let i=0;i<7;i++){const fx=x+(-70+i*23)*s,fy=y-15*s+Math.sin(i/6*Math.PI)*12*s;card(g,path([[fx,fy],[fx+15*s,fy+1],[fx+7*s,fy+22*s]]),['#b76550','#e8d5a4','#93af96'][i%3],1);}g.restore();}
  // A folded sign on two stakes.
  if(home&&!mobile){const x=w*.78,y=h*.72;card(g,rect(x-38*s,y,5*s,29*s),'#8e9e87',1);card(g,rect(x+32*s,y,5*s,29*s),'#8e9e87',1);g.save();g.translate(x,y);g.rotate(.05);card(g,rect(-61*s,-18*s,122*s,30*s,1),'#e5d5af',2);g.fillStyle='#566f5e';g.font=`600 ${9*s}px sans-serif`;g.textAlign='center';g.fillText('SNOWBALLS WELCOME',0,1);g.restore();}
 }
 playerScale(){return this.w<700?Math.min(.8,this.w/600):Math.min(this.w*.0008,this.h*.0013);}
 target(){return {x:(.18+.64*this.enemy)*this.w,y:.48*this.h};}
 shoot(shot,own){const start=own?{x:this.aim.x*this.w,y:this.aim.y*this.h}:{x:(.18+.64*this.enemy)*this.w,y:this.h*.46};const end=own?{x:shot.x*this.w,y:shot.y*this.h}:{x:shot.x*this.w,y:this.h*.79};this.balls.push({start,end,own,born:performance.now(),duration:650});}
 burst(x,y,color='#f5f2e6'){for(let i=0;i<20;i++)this.effects.push({x,y,vx:(Math.random()-.5)*220,vy:-30-Math.random()*160,life:1,t:0,color,size:3+Math.random()*7});}
 impact(hit,own,x,y){if(hit){if(own){this.hitUntil=performance.now()+550;const t=this.target();this.burst(t.x,t.y);}else {this.selfHit=performance.now()+700;this.burst(this.w*(.18+.64*this.self),this.h*.8);}}else this.burst(x*this.w,y*this.h,'#c4d9cc');}
 render(now,dt){const g=this.g,w=this.w,h=this.h;g.setTransform(this.dpr,0,0,this.dpr,0,0);g.clearRect(0,0,w,h);g.drawImage(this.bg,0,0,w,h);const t=now/1000,s=Math.min(w/1400,h/850),home=this.mode==='home';
  if(home){if(w>700){snowpal(g,w*.69,h*.59,s*1.24,'#ae4937',t);snowpal(g,w*.54,h*.74,s*1.2,'#5b8b7c',t+1);g.save();g.setLineDash([4,7]);g.strokeStyle='#91a99b';g.beginPath();g.moveTo(w*.58,h*.58);g.quadraticCurveTo(w*.63,h*.33,w*.7,h*.44);g.stroke();g.restore();this.drawBall(w*(.63+Math.sin(t*.6)*.025),h*(.44+Math.cos(t*.6)*.015),18*s,t);}else snowpal(g,w*.74,Math.max(755,h*.85),.55,'#ae4937',t);}
  else {const tar=this.target(),size=this.playerScale();snowpal(g,tar.x,tar.y+85*size,size,'#ae4937',t,now<this.hitUntil);snowpal(g,w*(.18+.64*this.self),h*.81,Math.min(.8,size*.8),'#508575',t,now<this.selfHit);}
  if(this.mode==='playing'&&this.charge>0){this.drawBall(this.aim.x*w,this.aim.y*h,10+this.charge*22,t);g.save();g.strokeStyle=this.charge>=.7?'#a7513e':'#7a9a86';g.lineWidth=2;g.beginPath();g.arc(this.aim.x*w,this.aim.y*h,39,-Math.PI/2,-Math.PI/2+this.charge*TAU);g.stroke();g.restore();}
  if(this.mode==='playing'&&this.charge===0){g.save();g.strokeStyle='#6b8a7888';g.lineWidth=1.5;g.beginPath();g.arc(this.aim.x*w,this.aim.y*h,11,0,TAU);g.moveTo(this.aim.x*w-17,this.aim.y*h);g.lineTo(this.aim.x*w-7,this.aim.y*h);g.moveTo(this.aim.x*w+7,this.aim.y*h);g.lineTo(this.aim.x*w+17,this.aim.y*h);g.stroke();g.restore();}
  this.balls=this.balls.filter(b=>now-b.born<b.duration);for(const b of this.balls){const u=clamp((now-b.born)/b.duration),x=b.start.x+(b.end.x-b.start.x)*u,y=b.start.y+(b.end.y-b.start.y)*u-Math.sin(u*Math.PI)*80;if(!b.own){g.save();g.strokeStyle='#b95e4988';g.setLineDash([3,5]);g.lineWidth=2;g.beginPath();g.ellipse(b.end.x,b.end.y,25+20*u,10+10*u,0,0,TAU);g.stroke();g.restore();}this.drawBall(x,y,b.own?26-16*u:9+22*u,t);}
  this.effects=this.effects.filter(p=>p.t<p.life);for(const p of this.effects){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;g.save();g.globalAlpha=1-p.t/p.life;g.translate(p.x,p.y);g.rotate(p.t*3);g.fillStyle=p.color;g.fillRect(-p.size/2,-p.size/2,p.size,p.size*.7);g.restore();}
  g.save();g.fillStyle='#f8f7ed';for(const f of this.flakes){const y=(f.y+(this.reduced?0:t*f.s))%1,x=(f.x+Math.sin(t*.4+f.y*30)*.012)*w;g.globalAlpha=.6;g.beginPath();g.ellipse(x,y*h,f.r,f.r*.7,t*.2,0,TAU);g.fill();}g.restore();
  // Chimney smoke is slowly turning translucent paper, separate from the ground.
  if(w>700)for(let i=0;i<3;i++){g.save();g.globalAlpha=.22-i*.045;g.fillStyle='#f5f4e9';g.beginPath();g.ellipse(w*(home?.74:.85)+Math.sin(t*.5+i)*5,h*.07-i*14,7+i*4,5+i*3,-.4,0,TAU);g.fill();g.restore();}
 }
 drawBall(x,y,r,t){const g=this.g;g.save();g.translate(x,y);g.rotate(t*.3);card(g,oval(1,2,r,r*.94),'#b6cbbb',3);card(g,oval(-1,-1,r*.93,r*.89),'#f7f3e7',2);g.fillStyle='#cfdbcd';for(let i=0;i<5;i++){g.beginPath();g.ellipse(Math.sin(i*8)*r*.6,Math.cos(i*5)*r*.6,1.5,1,0,0,TAU);g.fill();}g.restore();}
}
