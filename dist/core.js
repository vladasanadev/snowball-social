export const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
export const ROUND_MS=60000, FLIGHT_MS=300, COOLDOWN_MS=330, WIN_SCORE=7;
export const CHARGE_MS=280, SUPER_RECHARGE_MS=10000, SUPER_FLIGHT_MS=480;
export function createMatch(names,now=Date.now()) {return {round:Math.random().toString(36).slice(2),phase:'countdown',start:now+3000,end:now+3000+ROUND_MS,players:names.map(name=>({name,x:.5,score:0,lastShot:0,superAt:now-10000})),shots:[],winner:null};}
export function queueShot(m,player,x,y,now=Date.now(),superShot=false) {
 if(m.phase!=='playing'||![0,1].includes(player)||!Number.isFinite(x)||!Number.isFinite(y)||now-m.players[player].lastShot<COOLDOWN_MS)return null;
 if(superShot&&now-m.players[player].superAt<SUPER_RECHARGE_MS)return null;
 if(superShot)m.players[player].superAt=now;
 m.players[player].lastShot=now;
 const shot={id:m.round+'-'+player+'-'+now,player,x:clamp(x),y:clamp(y),at:now,super:!!superShot,impact:now+(superShot?SUPER_FLIGHT_MS:FLIGHT_MS)};m.shots.push(shot);return shot;
}
export function tickMatch(m,now=Date.now()) {
 const impacts=[];if(m.phase==='countdown'&&now>=m.start)m.phase='playing';
 if(m.phase!=='playing')return impacts;
 for(const shot of m.shots.filter(s=>s.impact<=now&&s.impact<=m.end)) {
  const enemy=m.players[1-shot.player], tx=.18+.64*enemy.x;
  const radius=shot.super?2.6:1;
  const hit=((shot.x-tx)/(.085*radius))**2+((shot.y-.48)/(.14*radius))**2<=1;
  if(hit)m.players[shot.player].score+=shot.super?2:1;
  impacts.push({...shot,hit});
 }
 m.shots=m.shots.filter(s=>s.impact>now);
 if(now>=m.end||m.players.some(p=>p.score>=WIN_SCORE)){m.phase='ended';m.winner=m.players[0].score===m.players[1].score?null:(m.players[0].score>m.players[1].score?0:1);m.shots=[];}
 return impacts;
}
export function safeName(value){return String(value||'Snow pal').trim().replace(/[<>\x00-\x1f]/g,'').slice(0,18)||'Snow pal';}
export function palmMetrics(lm) {
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const wrist=lm[0], palm={x:(lm[0].x+lm[5].x+lm[9].x+lm[13].x+lm[17].x)/5,y:(lm[0].y+lm[5].y+lm[9].y+lm[13].y+lm[17].y)/5};
 const extended=[8,12,16,20].filter(i=>distance(lm[i],wrist)>distance(lm[i-2],wrist)*1.16).length;
 return {x:1-palm.x,y:palm.y,open:extended>=3,scale:distance(lm[5],lm[17])};
}
export class GestureGate {
 constructor(){this.reset();this.cooldown=0;}
 reset(){this.since=null;this.prev=null;this.charge=0;this.ready=false;}
 update(p,now){
  if(!p){this.reset();return {charge:0};}
  const prev=this.prev, dt=prev?Math.max(16,now-prev.now):50;
  const speed=prev?Math.hypot(p.x-prev.x,p.y-prev.y)*1000/dt:0;
  const push=prev&&p.scale>prev.scale*1.16;
  this.prev={...p,now};
  if(now<this.cooldown)return {charge:0,x:p.x,y:p.y};
  if(p.open){if(this.since===null)this.since=now;this.charge=clamp((now-this.since)/CHARGE_MS);}
  if(this.charge>=.7&&(speed>1.35||push||!p.open)) {
   this.cooldown=now+COOLDOWN_MS;this.reset();return {throw:true,x:p.x,y:p.y,charge:0};
  }
  if(!p.open){this.since=null;this.charge=0;}
  return {charge:this.charge,x:p.x,y:p.y,ready:this.charge>=.7};
 }
}
