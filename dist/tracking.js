import {palmMetrics,GestureGate} from './core.js';
export class HandTracking {
 constructor(video,onFrame,onStatus){this.video=video;this.onFrame=onFrame;this.onStatus=onStatus;this.gate=new GestureGate();this.active=false;this.generation=0;}
 async start(){
  const generation=++this.generation;
  this.onStatus('Starting camera…');
  try{
   this.stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user',frameRate:{ideal:60,max:60}},audio:false});
   if(generation!==this.generation){this.stream.getTracks().forEach(t=>t.stop());return;}
   this.video.srcObject=this.stream;await this.video.play();this.onStatus('Loading hand tracking…');
   if(!this.detector){
    const {HandLandmarker,FilesetResolver}=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs');
    const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm');
    const options={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minTrackingConfidence:.5};
    try{this.detector=await HandLandmarker.createFromOptions(vision,options);}catch{options.baseOptions.delegate='CPU';this.detector=await HandLandmarker.createFromOptions(vision,options);}
   }
   if(generation!==this.generation)return;
   this.active=true;this.onStatus('Show an open palm');this.loop();return this.stream;
  }catch(e){this.stop();throw e;}
 }
 loop(){
  if(!this.active)return;
  const now=performance.now();
  if(this.video.readyState>=2&&this.video.currentTime!==this.lastTime){
   this.lastTime=this.video.currentTime;
   try{const result=this.detector.detectForVideo(this.video,now);const points=result.landmarks[0];const p=points?palmMetrics(points):null;const g=this.gate.update(p,now);this.onFrame(g,p,points);}catch(e){this.onStatus('Tracking paused. Mouse controls are ready.');this.stop();return;}
  }
  if(this.video.requestVideoFrameCallback)this.frame=this.video.requestVideoFrameCallback(()=>this.loop());
  else this.frame=requestAnimationFrame(()=>this.loop());
 }
 stop(){this.generation++;this.active=false;if(this.video.cancelVideoFrameCallback)this.video.cancelVideoFrameCallback(this.frame);else cancelAnimationFrame(this.frame);this.stream?.getTracks().forEach(t=>t.stop());this.video.srcObject=null;this.stream=null;this.gate.reset();this.onFrame({charge:0},null,null);}
}
