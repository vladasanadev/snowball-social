import * as THREE from 'three';
import {createHarness} from './harness.js';
import {makeCard,boxFold,prismFold,paperTextures} from './lib/paperkit-3d.js';

const poly=(g,p)=>{g.beginPath();g.moveTo(...p[0]);for(const v of p.slice(1))g.lineTo(...v);g.closePath();g.fill();};
const rect=(x,y,w,h)=>g=>g.fillRect(x,y,w,h);
const disc=(x,y,r)=>g=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
const circle=(r,cx=0,cy=r,n=24)=>Array.from({length:n},(_,i)=>[cx+Math.cos(i/n*Math.PI*2)*r,cy+Math.sin(i/n*Math.PI*2)*r]);
const pine=(w,h,v=0)=>[[-w*.16,0],[w*.16,0],[w*.15,h*.16],[w*.5,h*.16],[w*.30,h*.39],[w*.42,h*.39],[w*.22,h*.63],[w*.31,h*.63],[w*.02,h],[-w*.29,h*.63],[-w*.19,h*.63],[-w*.42,h*.39],[-w*.29,h*.39],[-w*.5,h*.16],[-w*.16,h*.16]];
const snow=['#d8e7f2','#d2e2ef','#dfeaf4','#c3d7e7','#d8e6ee','#c9dce8'];
export class WinterWorld {
 constructor(){
  this.mode='home';this.shake=0;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const H=this.H=createHarness({bounds:{x0:-52,x1:52,z0:-58,z1:48},ground:'#abc2d5',stock:'#edf3f8',view:{yaw:0,pitch:47,dist:67,fov:29,target:[0,1,0],closer:1.5},play:false,roam:false,
   light:{key:'#daeafb',keyIntensity:3.1,keyDir:[-.9,1,.5],fill:'#d8e8ff',fillIntensity:.78,sky:'#dfeafa',ground:'#6486b1',skyIntensity:.5,leak:'#284c85',softness:.25,maxPenumbra:1.3,mapSize:2048,shadowExtent:60},
   lens:{haze:'#a2bcd3',hazeAmount:0,focusBand:.60,ramp:.28,maxBlur:10,nearGain:.5,taps:12,tint:[.99,1,1.02],saturation:.92,greenDesat:0,exposure:.86,contrast:1.16,vignette:.05,ao:1.1,aoRadius:1.2,shadowTint:'#34527d',aoTint:'#35567e',vignetteColor:'#142d49',grain:.005}});
  H.paper.map.dispose();H.paper.normalMap.dispose();Object.assign(H.paper,paperTextures(H.renderer,{color:'#f3f6f8',seed:11,unitsPerTile:5,fibres:.65,mottle:.018,normalStrength:1.1}));
  H.renderer.domElement.className='world-3d';H.renderer.domElement.setAttribute('aria-hidden','true');
  H.printGround(({g,W,H:hh,ppu,X,Z,rnd,torn,line})=>{
   const rim=Array.from({length:96},(_,i)=>{const a=i/96*Math.PI*2,r=1+.014*Math.sin(a*9);return [Math.cos(a)*23*r,Math.sin(a)*18*r+1];});
   torn(rim,'#bcd0df','#c7d9e8');
   g.save();g.strokeStyle='#dceaf4';g.lineWidth=.13*ppu;g.setLineDash([.6*ppu,.9*ppu]);g.beginPath();g.ellipse(X(0),Z(1),21*ppu,16*ppu,0,0,Math.PI*2);g.stroke();g.setLineDash([]);
   for(const z of [-6,9]){g.strokeStyle='#dbe9f3';g.lineWidth=.09*ppu;g.beginPath();g.ellipse(X(0),Z(z),5.4*ppu,2.2*ppu,0,0,Math.PI*2);g.stroke();}
   g.strokeStyle='#97b5cd';g.lineWidth=.08*ppu;g.beginPath();g.moveTo(X(-20),Z(2));g.lineTo(X(20),Z(2));g.stroke();g.restore();
   for(let i=0;i<2800;i++){const x=rnd()*W,y=rnd()*hh;g.fillStyle=i%3?'#d9e7f438':'#567a9e20';g.fillRect(x,y,.035*ppu+rnd()*.1*ppu,.04*ppu);}
   for(let i=0;i<38;i++){const a=i/38*Math.PI*2,x=Math.cos(a)*24,z=Math.sin(a)*19;g.save();g.translate(X(x),Z(z));g.rotate(-a);g.fillStyle='#5e80a645';g.fillRect(-.12*ppu,-.28*ppu,.25*ppu,.48*ppu);g.fillRect(.28*ppu,.1*ppu,.25*ppu,.48*ppu);g.restore();}
  },{ppu:16});
  this.buildTrees();this.buildProps();
  this.players=[this.snowPerson('#d5ef91','#365f75'),this.snowPerson('#d96860','#384f72')];
  for(const p of this.players)H.scene.add(p);
  this.ray=new THREE.Raycaster();this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),-2.4);this.point=new THREE.Vector3();
  const snowGeo=new THREE.BufferGeometry(),positions=new Float32Array(120*3);
  for(let i=0;i<120;i++){positions[i*3]=(Math.sin(i*217.3)*.5+.5)*90-45;positions[i*3+1]=(i%21)*.65;positions[i*3+2]=Math.cos(i*92.1)*40;}
  snowGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));this.flakes=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:'#f0f7fd',size:.095,transparent:true,opacity:.65,depthWrite:false}));H.scene.add(this.flakes);
  // A fixed gameplay camera keeps aiming exact. The diorama's folds still animate independently.
  H.setCameraController((t,dt,{camera,target,post,lights,fitShadow})=>{
   this.shake*=Math.exp(-dt*9);const s=this.reduced?0:this.shake;
   camera.position.set(target.x+Math.sin(t*97)*s,target.y+Math.sin(47*Math.PI/180)*67+Math.cos(t*81)*s*.5,target.z+Math.cos(47*Math.PI/180)*67);
   camera.lookAt(target);camera.updateMatrixWorld();post.focus.copy(target);fitShadow(lights,target);
  });
  H.onStep((t,dt)=>{const a=snowGeo.attributes.position;for(let i=0;i<120;i++){a.array[i*3+1]-=dt*(.22+i%5*.05);a.array[i*3]+=dt*.13;if(a.array[i*3+1]<0)a.array[i*3+1]=14;}a.needsUpdate=true;});
  H.scene.traverse(o=>{for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[]))if(m.normalScale)m.normalScale.set(.18,.18);});
  H.start();
  if(this.reduced){for(const h of H.hinges){h.spring?.snap?.(1);}}
 }
 buildTrees(){
  const H=this.H,prints=[];
  for(let v=0;v<6;v++){
   const h=6.3+v*.42,w=3.5+v%3*.3,pts=pine(w,h,v),paint=P=>{
    P.fill(['#657d8d','#6d8999','#708b9b','#738fa1','#68889a','#7f99aa'][v]);
    P.layer(rect(-w*.09,0,w*.18,h*.3),'#536c7d');
    for(let j=0;j<3;j++){
     const base=h*(.17+j*.235),ww=w*(.98-j*.23);
     P.layer(g=>poly(g,[[-ww/2,base],[ww/2,base],[ww*.07,base+h*.35],[-ww*.04,base+h*.39]]),snow[v],{shadow:1.1,lip:1,rim:.25});
     P.layer(g=>poly(g,[[-ww*.44,base+.08],[ww*.28,base+.08],[-ww*.03,base+h*.22]]),'#e5eef5',{shadow:.25,lip:.4});
    }
    for(let j=0;j<4;j++)P.layer(disc((j%2?1:-1)*w*.13,h*(.23+j*.13),.11),'#e9c783',{shadow:.5});
   };
   prints.push({pts,materials:H.printed(pts,paint,{cross:true,res:.75})});
  }
  // Varied, slotted paper firs frame a clear combat lane.
  for(let i=0;i<40;i++){
   const a=i/40*Math.PI*2,x=Math.cos(a)*(25+Math.sin(i*4.1)*3),z=Math.sin(a)*(23+Math.cos(i*2.3)*5)-2;
   const v=i%6,q=prints[v];H.popup(q.pts,null,{x,z,cross:true,materials:q.materials,scale:.68+(i%5)*.12,yaw:.22+(i%4)*.16,sway:.006});
  }
  for(let i=0;i<10;i++){const q=prints[(i+2)%6];H.popup(q.pts,null,{x:(i%2?1:-1)*(36+i%3*4),z:-21+Math.floor(i/2)*12,cross:true,materials:q.materials,scale:1.15,yaw:.5});}
 }
 buildProps(){
  const H=this.H,paper=H.paper,giftModels=new Map();
  const gift=(x,z,v)=>{
   const originalV=v;v%=6;if(giftModels.has(v)){const cached=giftModels.get(v);H.popup(null,null,{x,z,node:cached.node.clone(true),height:cached.height,yaw:(originalV%3-.5)*.3});return;}
   const c=['#c56560','#d4b96f','#5f7d9e','#9191b4','#779d88','#dfb39c'][v%6],w=1.5+v%3*.3,h=1.1+v%4*.28;
   const paint=P=>{P.fill(c);P.layer(rect(P.box.x0+.12,.1,P.box.w-.24,P.box.h-.2),c,{shade:1.1,lip:1});P.layer(rect(-.15,0,.3,P.box.h),'#eee3c5',{shadow:1.2});P.layer(rect(P.box.x0,P.box.h*.55,P.box.w,.22),'#f0e5cc');};
   const g=prismFold([[-w/2,0],[w/2,0],[w/2,-w],[-w/2,-w]],{h,paper,paints:{wall:paint,roof:paint},print:{pxPerUnit:30}});
   const bow=makeCard([[-.6,0],[-.7,.45],[-.3,.52],[0,.16],[.3,.52],[.7,.45],[.6,0]],{paper,paint:P=>P.fill('#e7dbc2'),pxPerUnit:24});
   bow.position.set(0,h+.04,-w*.5);g.add(bow);giftModels.set(v,{node:g,height:h+.6});H.popup(null,null,{x,z,node:g,height:h+.6,yaw:(v%3-.5)*.3});
  };
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;gift(Math.cos(a)*(22.8+(i%2)),Math.sin(a)*19-2,i);}
  // Low folded snowbanks, not raised terrain blocks.
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,x=Math.cos(a)*23,z=Math.sin(a)*20;H.dome(x,z,{r:2.2+i%3*.35,h:.6+i%3*.2,n:3,paint:[P=>P.fill('#aec6da'),P=>P.fill('#c3d8e8'),P=>P.fill('#d9e7f1')],res:.65,yaw:a+.5});}
  for(let i=0;i<12;i++){
   const a=i/12*Math.PI*2,x=Math.cos(a)*21.8,z=Math.sin(a)*18.5;
   const pts=[[-.22,0],[.22,0],[.22,3.4],[.62,3.4],[.62,4.3],[.84,4.3],[0,4.9],[-.84,4.3],[-.62,4.3],[-.62,3.4],[-.22,3.4]];
   const h=H.popup(pts,P=>{P.fill('#405877');P.layer(rect(-.45,3.56,.9,.67),'#f5cb7c',{shadow:.4,lip:.3});P.layer(rect(-.04,3.5,.08,.82),'#8b795b');P.layer(rect(-.12,.3,.11,3),'#6f8aa1');P.glow(g=>g.fillRect(-.42,3.57,.84,.64));},{x,z,res:.8});
   H.glowing(h.group);H.lamp(x,3.7,z,.35,6);
  }
  // Rail sections curve around the arena and give the world a competition boundary.
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,x=Math.cos(a)*26,z=Math.sin(a)*20.2;const group=new THREE.Group();
   const rail=makeCard([[-1.7,.5],[1.7,.5],[1.7,1.1],[-1.7,1.1]],{paper,paint:P=>{P.fill('#69859e');P.layer(rect(-1.7,.93,3.4,.17),'#e2edf4');},pxPerUnit:25});
   group.add(rail);for(const xx of [-1.5,1.5]){const p=makeCard([[-.16,0],[.16,0],[.16,1.55],[-.16,1.55]],{paper,paint:P=>{P.fill('#506b86');P.layer(rect(-.16,1.37,.32,.18),'#e8f0f5');},pxPerUnit:25});p.position.x=xx;group.add(p);}
   H.popup(null,null,{node:group,height:1.55,x,z,yaw:-a-Math.PI/2});
  }
  for(let i=0;i<6;i++){const x=(i%2?1:-1)*(19+i%3),z=-15+Math.floor(i/2)*14,pts=[[-.12,0],[.12,0],[.12,4.8],[1.65,4.35],[1.65,3.2],[.12,3.6],[.12,5],[-.12,5]];
   H.popup(pts,P=>{P.fill('#57738c');P.layer(g=>poly(g,[[.12,3.6],[1.65,3.2],[1.65,4.35],[.12,4.8]]),i%2?'#d46b64':'#b8d877');P.layer(rect(.4,3.87,.65,.16),'#eaf1e4');},{x,z,yaw:.15,res:.8});}
  for(const [x,z,yaw]of [[-14,-21,.2],[15,-22,-.3]]){
   const cabin=boxFold({w:5.2,d:4,wallH:2.9,roofH:1.8,paper,paints:{
    front:P=>{P.fill('#637d97');for(let j=0;j<4;j++)P.layer(rect(P.box.x0,.25+j*.68,P.box.w,.08),'#9fb6cb');P.layer(rect(-.7,0,1.4,2.3),'#304c68');for(const xx of [-1.8,1.1]){P.layer(rect(xx,1.25,.7,.85),'#efc880');P.layer(rect(xx+.29,1.25,.12,.85),'#5c7390');}},
    gable:P=>{P.fill('#536f8b');P.layer(rect(P.box.x0+.4,1.15,.8,.9),'#efc981');},
    roof:P=>{P.fill('#dce8f2');for(let j=0;j<4;j++)P.layer(rect(P.box.x0,.25+j*.6,P.box.w,.08),'#c1d4e5',{shadow:.2,lip:.3});}
   },print:{pxPerUnit:32}});H.popup(null,null,{x,z,yaw,node:cabin,height:4.7});
  }
 }
 snowPerson(color,dark){
  const H=this.H,paper=H.paper,g=new THREE.Group(),parts=[];
  const add=(pts,paint,x=0,y=0,z=0)=>{const m=makeCard(pts,{paper,paint,pxPerUnit:45,thickness:.075,edgeWidth:.045,back:'mirror'});m.position.set(x,y,z);g.add(m);parts.push(m);return m;};
  // Parallel, nested paper sections provide volume with visible cut edges.
  for(const [r,yy,z]of [[1.35,0,-.46],[1.53,0,0],[1.33,.04,.45]])add(circle(r),P=>{P.fill('#d1e1ed');P.layer(disc(-.16,r+.13,r*.86),'#e5eef5');P.layer(disc(-r*.32,r*1.35,r*.35),'#f0f5f7',{shadow:.25,lip:.3});},0,yy,z);
  for(const [r,z]of [[1.08,-.35],[1.15,.1],[.99,.54]])add(circle(r),P=>{P.fill('#d6e5ef');P.layer(disc(-.09,r+.08,r*.86),'#ebf2f7');},0,2.35,z);
  add([[-1.25,0],[1.2,0],[1.12,.47],[-1.15,.54]],P=>{P.fill(color);P.layer(rect(-1.1,.3,2.2,.12),'#e5efd4');},0,2.55,.68);
  add([[-.36,0],[.22,0],[.3,1.35],[-.24,1.45]],P=>{P.fill(color);P.layer(rect(-.25,.2,.4,.15),'#e5efd4');},.8,1.4,.71);
  add([[-1.17,0],[1.17,0],[1.17,.33],[.85,.33],[.85,1.1],[-.85,1.1],[-.85,.33],[-1.17,.33]],P=>{P.fill(dark);P.layer(rect(-.85,.34,1.7,.23),color);P.layer(rect(-.65,.75,1.3,.12),'#65819b');},0,4.22,.22);
  add(circle(.31),P=>P.fill('#edf2f3'),0,5.22,.24);
  for(const xx of [-.36,.36])add(circle(.105),P=>P.fill('#233d56'),xx,3.7,.665);
  add([[0,0],[.74,.16],[0,.32]],P=>{P.fill('#db9061');P.layer(g=>poly(g,[[.04,.16],[.7,.16],[.04,.3]]),'#efb484');},-.05,3.24,.78);
  for(const yy of [.7,1.35,2])add(circle(.12),P=>P.fill(dark),0,yy,.57);
  for(const side of [-1,1]){const arm=add([[-.18,0],[.18,0],[.18,1.3],[-.18,1.3]],P=>{P.fill('#7c6b67');P.layer(rect(-.12,.1,.1,1.15),'#b0a099');},side*1.25,1.45,.04);arm.rotation.z=-side*.75;const mitten=add(circle(.38),P=>{P.fill(color);P.layer(disc(-.06,.45,.25),'#ecf2d8',{shadow:.4});},side*2.05,2.15,.09);g.userData['mitten'+side]=mitten;}
  const base=add([[-1.6,0],[1.6,0],[1.6,.12],[-1.6,.12]],P=>P.fill('#9db7cf'),0,0,.15);base.castShadow=false;
  g.userData.parts=parts;return g;
 }
 placePlayer(group,x,y,t){
  this.ray.setFromCamera(new THREE.Vector2(x*2-1,1-y*2),this.H.camera);this.ray.ray.intersectPlane(this.plane,this.point);
  group.position.set(this.point.x,0,this.point.z);group.rotation.y=.10;
  group.userData.mitten1.rotation.z=this.reduced?0:Math.sin(t*2)*.05;
 }
 update(t,self,enemy){
  const home=this.mode==='home',mobile=innerWidth<650;
  this.placePlayer(this.players[0],home?(mobile?.67:.65):.18+.64*self,home?(mobile?.3:.66):.78,t);
  this.placePlayer(this.players[1],home?(mobile?.40:.80):.18+.64*enemy,home?(mobile?.24:.47):.48,t);
  this.players[0].visible=this.mode!=='waiting';this.players[1].visible=this.mode!=='waiting';
 }
 impact(power){this.shake=Math.max(this.shake,power?.55:.13);}
}
