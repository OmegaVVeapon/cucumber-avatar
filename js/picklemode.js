/* Pickle Mode: chat turns the avatar into the pickle for a while, then it turns back.
   Also the wet slap sounds the pickle makes when its bottom half swings.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

/* when the timed Pickle Mode ends, on the performance.now() clock; 0 when it is not running */
var pickleEnd=0,pickleShown='';
/* the pickle is showing if it is the chosen avatar, or if Pickle Mode is running */
function isPickle(){return v('variant')==='pickle'||pickleEnd>performance.now()}
/* Start Pickle Mode, or add more time if it is already running. who is the name to show (may be empty). */
function pickleMode(who){
 var now=performance.now();
 pickleEnd=Math.max(pickleEnd,now)+v('pickleSecs')*1000;
 /* a splash of brine and a little jolt to mark the change */
 head.updateMatrixWorld();
 for(var i=0;i<18;i++){var th=Math.random()*TAU,d=dripSpawn(th,biteRnd(-1.3,1.3),biteRnd(.02,.15),0);
  if(d)d.kick.set(Math.sin(th),0,Math.cos(th)).multiplyScalar(biteRnd(.8,2.2)).applyQuaternion(head.quaternion).setY(biteRnd(.4,2))}
 biteKick=.7;biteSide=Math.random()<.5?1:-1;S.roll.v+=biteSide*2.5;
 if(v('biteName')){biteP.copy(head.position);biteP.y+=.7;biteN.set(0,0,1);
  biteTagShow(who?who+' turned on Pickle Mode!':'PICKLE MODE!')}
}
function pickleModeStop(){pickleEnd=0}

/* wet slap sounds: one is picked at random each time the swinging bottom half turns around */
var PLAPS=[];
for(var pi=1;pi<=16;pi++){var pa=new Audio('sounds/plaps/plapwet'+(pi<10?'0':'')+pi+'.ogg');pa.preload='auto';PLAPS.push(pa)}
var swing={was:[0,0,0],dir:[0,0,0],last:0,idx:-1};
function swingSound(on){
 var now=performance.now(),vol=v('plapVol'),vals=[lag.y,lag.p,lag.r];
 for(var a=0;a<3;a++){
  var x=vals[a],d=x-swing.was[a],dir=d>1e-4?1:d<-1e-4?-1:swing.dir[a];
  /* it was swinging one way and has just started back: that is the slap. Small wobbles stay quiet. */
  if(on&&vol>0&&swing.dir[a]&&dir!==swing.dir[a]&&Math.abs(swing.was[a])>.14&&now-swing.last>170){
   swing.last=now;
   var n;do{n=Math.floor(Math.random()*PLAPS.length)}while(n===swing.idx);swing.idx=n;
   try{var s=PLAPS[n].cloneNode();s.volume=Math.min(1,vol*(.45+.55*Math.min(1,Math.abs(swing.was[a])/.6)));
    var p=s.play();if(p&&p.catch)p.catch(function(){})}catch(e){}
  }
  swing.dir[a]=dir;swing.was[a]=x;
 }
}

/* runs every frame, after the body has been bent for this frame */
function pickleModeUpdate(){
 var left=pickleEnd-performance.now();
 if(pickleEnd&&left<=0){pickleEnd=0;left=0}
 var sec=Math.ceil(left/1000),txt=pickleEnd?'Pickle Mode: '+Math.floor(sec/60)+':'+(sec%60<10?'0':'')+sec%60+' left':'Pickle Mode: off';
 if(txt!==pickleShown){pickleShown=txt;$('pickleStatus').textContent=txt}
 swingSound(isPickle());
}
$('pickleTest').onclick=function(){pickleMode('')};
$('pickleStop').onclick=pickleModeStop;
