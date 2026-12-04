import {safeName} from './core.js';
export class SnowRoom {
 constructor(on){this.on=on;this.conn=null;this.peer=null;this.calls=[];this.stream=null;this.allowVideo=false;this.remoteId=null;this.dead=false;}
 async open(code,name){
  this.host=!code;this.name=safeName(name);this.code=code||Array.from(crypto.getRandomValues(new Uint8Array(9)),x=>x.toString(36).padStart(2,'0')).join('');
  this.peer=new Peer(this.host?'snowball-social-v3-'+this.code:undefined,{debug:0});
  const peer=this.peer;
  peer.on('connection',c=>{if(!this.host||this.conn?.open){c.on('open',()=>{c.send({type:'full'});setTimeout(()=>c.close(),300);});return;}this.bind(c);});
  peer.on('call',call=>{
   if(call.peer!==this.remoteId){call.close();return;}
   call.answer();this.bindCall(call);
  });
  peer.on('error',e=>{if(!this.dead)this.on.error(e.type==='peer-unavailable'?'This room is no longer open. Ask your friend to create a new one.':e.type==='unavailable-id'?'This room is already open in another tab.':'The room could not connect. Try another network, or play a practice round.');});
  peer.on('disconnected',()=>{if(!this.dead)this.on.status('Reconnecting to room service…');if(!peer.destroyed)peer.reconnect();});
  this.timer=setTimeout(()=>{if(!this.conn?.open&&!this.host)this.on.error('Connection timed out. Ask your friend to keep their room open. Some work networks block peer connections.');},15000);
  return new Promise((resolve,reject)=>{peer.once('open',()=>{if(this.dead)return; if(!this.host)this.bind(peer.connect('snowball-social-v3-'+this.code,{reliable:true,serialization:'json'}));resolve(this.code);});peer.once('error',reject);});
 }
 bind(c){
  this.conn=c;this.remoteId=c.peer;
  c.on('open',()=>{clearTimeout(this.timer);c.send({type:'hello',name:this.name});this.on.status('Friend connected');});
  c.on('data',data=>{if(!data||typeof data!=='object'||typeof data.type!=='string')return;if(data.type==='hello'){this.on.join(safeName(data.name));if(this.allowVideo&&this.stream)this.startVideo();}else if(data.type==='full'){this.on.error('This room already has two players. Create a new room to play.');}else if(data.type==='video-off'){this.on.video(null);}else this.on.data(data);});
  c.on('close',()=>{if(!this.dead){this.on.leave();this.conn=null;this.remoteId=null;this.closeCalls();}});
  c.on('error',()=>{if(!this.dead)this.on.error('Your connection was interrupted. Create a fresh room to reconnect.');});
 }
 send(data){if(this.conn?.open)this.conn.send(data);}
 bindCall(call){this.incoming?.close();this.incoming=call;this.calls.push(call);call.on('stream',s=>{if(this.incoming===call)this.on.video(s);});call.on('close',()=>{if(this.incoming===call){this.incoming=null;this.on.video(null);}});call.on('error',()=>this.on.status('Video unavailable; the snowball game still works.'));}
 startVideo(){if(this.stream&&this.remoteId&&this.allowVideo){this.outgoing?.close();this.outgoing=this.peer.call(this.remoteId,this.stream);this.outgoing?.on('error',()=>this.on.status('Video unavailable; the snowball game still works.'));}}
 share(stream,allowed){this.stream=stream;this.allowVideo=allowed;if(allowed)this.startVideo();else {this.outgoing?.close();this.outgoing=null;this.send({type:'video-off'});}}
 closeCalls(){this.outgoing?.close();this.outgoing=null;for(const c of this.calls)c.close();this.calls=[];}
 close(){this.dead=true;clearTimeout(this.timer);this.closeCalls();this.conn?.close();this.peer?.destroy();}
}
