/* Webcam, MediaPipe face tracking, head pose and patch drawing.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

/* camera */
var stream=null;
async function startCam(id){
 if(stream)stream.getTracks().forEach(function(t){t.stop()});
 var vc={width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}};
 if(id)vc.deviceId={exact:id};
 try{stream=await navigator.mediaDevices.getUserMedia({video:vc,audio:false})}
 catch(e){if(!id)throw e;delete vc.deviceId;stream=await navigator.mediaDevices.getUserMedia({video:vc,audio:false})}
 cam.srcObject=stream;await cam.play();
 var devs=(await navigator.mediaDevices.enumerateDevices()).filter(function(d){return d.kind==='videoinput'});
 var cur=stream.getVideoTracks()[0].getSettings().deviceId,sel=$('camsel');sel.innerHTML='';
 devs.forEach(function(d,i){var o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||('Camera '+(i+1));if(d.deviceId===cur)o.selected=true;sel.appendChild(o)});
}
$('camsel').onchange=function(){try{localStorage.setItem('cukeCam',this.value)}catch(e){}
 startCam(this.value).catch(function(e){setStatus('Camera problem: '+e.message)})};

/* face tracker (MediaPipe) */
var lm=null;
async function initTracker(){
 setStatus('Loading face tracker…');
 var base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
 var mod=await import(base+'/vision_bundle.mjs');
 var fs=await mod.FilesetResolver.forVisionTasks(base+'/wasm');
 var opts=function(d){return{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:d},runningMode:'VIDEO',numFaces:1,outputFacialTransformationMatrixes:true,outputFaceBlendshapes:true}};
 try{lm=await mod.FaceLandmarker.createFromOptions(fs,opts('GPU'))}
 catch(e){lm=await mod.FaceLandmarker.createFromOptions(fs,opts('CPU'))}
 setStatus('Tracker ready. Looking for a face…');
}

var M=new THREE.Matrix4(),q=new THREE.Quaternion(),pp=new THREE.Vector3(),ss=new THREE.Vector3(),eu=new THREE.Euler();
var raw={y:0,p:0,r:0,x:0,u:0},off={y:0,p:0,r:0,x:0,u:0},T={y:0,p:0,r:0,x:0,u:0};
var tracked=false,misses=0,lastVT=-1;
var lastSeen=0,asleep=false,sleepAmt=0,wakeT=-9,forceSleep=false;
function mid(a,b){return{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function track(){
 var res;try{res=lm.detectForVideo(cam,performance.now())}catch(e){return}
 if(!res.faceLandmarks||!res.faceLandmarks.length){misses++;if(misses===20)setStatus('No face found. Check lighting and framing.');return}
 if(misses>=20||!tracked)setStatus('Tracking.');
 misses=0;
 lastSeen=clock.getElapsedTime();var f=res.faceLandmarks[0],vw=cam.videoWidth,vh=cam.videoHeight;
 var Pt=function(i){return{x:f[i].x*vw,y:f[i].y*vh}};
 var mir=v('mirror'),sm=mir?-1:1;
 if(res.facialTransformationMatrixes&&res.facialTransformationMatrixes.length){
  M.fromArray(res.facialTransformationMatrixes[0].data);M.decompose(pp,q,ss);eu.setFromQuaternion(q,'YXZ');
  raw.y=sm*eu.y*(v('invY')?-1:1);raw.p=eu.x*(v('invP')?-1:1);raw.r=sm*eu.z*(v('invR')?-1:1);
 }
 raw.x=(mir?.5-f[1].x:f[1].x-.5);raw.u=.5-f[1].y;
 /* the cartoon face reads the same frame; a problem there must never stop the real face from working */
 try{exTrack(f,res,vw,vh,mir)}catch(e){if(!window.exWarned){exWarned=true;console.warn('cartoon face tracking:',e)}}
 if(!tracked){tracked=true;recenter()}
 var a=1-.9*v('smooth'),g=v('gain');
 T.y+=((raw.y-off.y)*g-T.y)*a;T.p+=((raw.p-off.p)*g-T.p)*a;T.r+=((raw.r-off.r)*g-T.r)*a;
 T.x+=((raw.x-off.x)*2.2-T.x)*a;T.u+=((raw.u-off.u)*2.2-T.u)*a;
 /* eyes and mouth */
 var A=mid(Pt(33),Pt(133)),B=mid(Pt(362),Pt(263)),p33=Pt(33),p263=Pt(263);
 var d=Math.hypot(p263.x-p33.x,p263.y-p33.y),ang=Math.atan2(p263.y-p33.y,p263.x-p33.x);
 var mc=mid(mid(Pt(61),Pt(291)),mid(Pt(13),Pt(14))),soft=v('soft'),flip=mir?-1:1;
 var eb=v('eyeB'),ew=d*.6/v('eyeZoom'),dy=d*(.03+v('eyeShift')),ea=v('eyeArea');
 if(v('faceMode')==='real'){
  drawPatch(mir?eyeR:eyeL,A.x,A.y-dy,ew,ang,flip,eb,1,soft,ea,EYE_A.map(Pt));
  drawPatch(mir?eyeL:eyeR,B.x,B.y-dy,ew,ang,flip,eb,1,soft,ea,EYE_B.map(Pt));
  drawPatch(mouthP,mc.x,mc.y,d*1.0,ang,flip,v('mouthB'),v('mouthSat'),soft,v('mouthArea'),LIPS.map(Pt));
 }
}
function recenter(){off.y=raw.y;off.p=raw.p;off.r=raw.r;off.x=raw.x;off.u=raw.u;T.y=T.p=T.r=T.x=T.u=0;exCalibrate()}
$('recenter').onclick=recenter;
