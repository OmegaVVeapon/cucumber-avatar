/* Microphone voice reaction and the sleep preview button.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

var micStream=null,micCtx=null,micAnal=null,micBuf=null,micLvl=0;
function stopMic(){if(micStream)micStream.getTracks().forEach(function(t){t.stop()});if(micCtx)micCtx.close();
 micStream=micCtx=micAnal=micBuf=null;micLvl=0}
async function startMic(id){
 stopMic();
 var ac={echoCancellation:false,noiseSuppression:false,autoGainControl:false};if(id)ac.deviceId={exact:id};
 var st;try{st=await navigator.mediaDevices.getUserMedia({audio:ac,video:false})}
 catch(e){if(!id)throw e;delete ac.deviceId;st=await navigator.mediaDevices.getUserMedia({audio:ac,video:false})}
 micStream=st;micCtx=new (window.AudioContext||window.webkitAudioContext)();
 var src=micCtx.createMediaStreamSource(st);micAnal=micCtx.createAnalyser();micAnal.fftSize=1024;
 src.connect(micAnal);micBuf=new Float32Array(micAnal.fftSize);
 try{await micCtx.resume()}catch(e){}
 var devs=(await navigator.mediaDevices.enumerateDevices()).filter(function(d){return d.kind==='audioinput'});
 var cur=st.getAudioTracks()[0].getSettings().deviceId,sel=$('micsel');sel.innerHTML='';
 devs.forEach(function(d,i){var o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||('Mic '+(i+1));if(d.deviceId===cur)o.selected=true;sel.appendChild(o)});
}
$('voice').addEventListener('change',function(){
 if(this.checked){var id='';try{id=localStorage.getItem('cukeMic')||''}catch(e){}
  startMic(id).catch(function(e){setStatus('Microphone problem: '+e.message);$('voice').checked=false;save()})}
 else stopMic()});
$('micsel').onchange=function(){try{localStorage.setItem('cukeMic',this.value)}catch(e){}
 startMic(this.value).catch(function(e){setStatus('Microphone problem: '+e.message)})};
['pointerdown','keydown'].forEach(function(n){addEventListener(n,function(){if(micCtx&&micCtx.state==='suspended')micCtx.resume()})});
$('sleepTest').onclick=function(){forceSleep=!forceSleep;this.textContent=forceSleep?'Wake up':'Preview sleep'};

