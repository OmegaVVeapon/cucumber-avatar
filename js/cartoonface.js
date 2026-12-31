/* Animated cartoon face: drawn eyes, eyebrows and mouth that copy your expression.
   Switch between real eyes and mouth and this with the Face setting or the F key.
   Eyes, brows and gaze come from the face landmarks (so left and right are never mixed up).
   The mouth comes from the tracker's expression scores (jaw, smile, pucker), with a landmark
   fallback. Everything is smoothed and drawn every frame, so it stays fluid between camera frames.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

var CARTOON_LINE='#1b130d';
var browL=mkPatch(192,96,.4,.2),browR=mkPatch(192,96,.4,.2);
place(browL,-.2,.72);place(browR,.2,.72);
browL.mesh.visible=browR.mesh.visible=false;

/* the expression. o = how open an eye is (1 open, 0 shut, a little over 1 wide), b = brow raised (+) or lowered (-),
   t = brow tilt (+ angry, - sad), gx/gy = where the eyes look (right and up are +),
   jaw = mouth open, smile (+) or frown (-), pucker and funnel = small round mouth shapes.
   L and R are the avatar's left and right as the viewer sees it. */
var EXN={oL:1,oR:1,bL:0,bR:0,tL:0,tR:0,gx:0,gy:0,jaw:0,smile:.15,pucker:0,funnel:0};
var ex=Object.assign({},EXN),exT=Object.assign({},EXN);
var exRates={oL:36,oR:36,bL:14,bR:14,tL:14,tR:14,gx:20,gy:20,jaw:34,smile:14,pucker:16,funnel:16};
var exBase=null,exLast=null;

function cfClamp(a,lo,hi){return a<lo?lo:a>hi?hi:a}
/* How far the cartoon mouth opens for a given jaw opening (0 shut, about 0.5 for a big yawn).
   Ordinary talking only opens the jaw a little, so this reacts strongly to small movements, ignores
   the tiny jitter of a closed mouth, and levels off for wide ones. */
function cfJaw(j){return 1-Math.exp(-6*Math.max(j-.02,0))}

/* read the tracker output into exT. f = the 478 face landmarks, res = the whole result. */
function exTrack(f,res,vw,vh,mir){
 var P=function(i){return{x:f[i].x*vw,y:f[i].y*vh}};
 var p33=P(33),p133=P(133),p362=P(362),p263=P(263);
 var d=Math.hypot(p263.x-p33.x,p263.y-p33.y)||1;
 /* along the line of the eyes, and "up" for the face (so a tilted head does not skew anything) */
 var ux=(p263.x-p33.x)/d,uy=(p263.y-p33.y)/d,wx=uy,wy=-ux;
 var along=function(a,b){return((b.x-a.x)*ux+(b.y-a.y)*uy)/d};
 var upv=function(a,b){return((b.x-a.x)*wx+(b.y-a.y)*wy)/d};
 var gap=function(a,b){var A=P(a),B=P(b);return Math.hypot(A.x-B.x,A.y-B.y)};
 var mid=function(a,b){return{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
 var wA=gap(33,133)||1,wB=gap(362,263)||1;
 /* A is the eye on the left of the camera image (the person's right eye), B the other.
    Brows are measured from the middle of the eye, not the eyelid, so a blink does not move them. */
 var cur={
  earA:(gap(159,145)+gap(160,144)+gap(158,153))/3/wA,
  earB:(gap(386,374)+gap(385,380)+gap(387,373))/3/wB,
  bmA:upv(mid(p33,p133),P(105)),biA:upv(p133,P(107)),boA:upv(p33,P(70)),
  bmB:upv(mid(p362,p263),P(334)),biB:upv(p362,P(336)),boB:upv(p263,P(300)),
  lift:upv(P(13),mid(P(61),P(291))),lipgap:gap(13,14)/d
 };
 if(!exBase)exBase=Object.assign({},cur);
 exLast=cur;
 var B=exBase,k;

 /* blinks: how open the eye is compared with its usual opening. The usual opening follows you:
    it jumps up when your eyes open wider and drifts slowly down otherwise. */
 B.earA+=(cur.earA-B.earA)*(cur.earA>B.earA?.15:.002);
 B.earB+=(cur.earB-B.earB)*(cur.earB>B.earB?.15:.002);
 var s=v('blinkSens'),closed=.3+.2*s,openR=closed+.4;
 /* 1 is a normal open eye, 0 is shut, and a little above 1 only when you really widen your eyes */
 var ow=function(r){return cfClamp((r-closed)/(openR-closed),0,1)+cfClamp((r-1.05)/.15,0,1)*.2};
 var oA=ow(cur.earA/B.earA),oB=ow(cur.earB/B.earB);

 /* brows: how far above or below their usual height, and whether the inner end is higher or lower than the outer end */
 var bg=v('browGain'),sc=.05,rA=(cur.bmA-B.bmA)/sc,rB=(cur.bmB-B.bmB)/sc;
 var tA=-(((cur.biA-B.biA)-(cur.boA-B.boA))/sc),tB=-(((cur.biB-B.biB)-(cur.boB-B.boB))/sc);
 ['bmA','biA','boA','bmB','biB','boB'].forEach(function(n){B[n]+=(cur[n]-B[n])*.0015});

 /* where the eyes look: the iris against the middle of the eye, in half eye widths */
 var cA=mid(p33,p133),cB=mid(p362,p263),iA=P(468),iB=P(473);
 var gxi=(along(cA,iA)/(wA/d/2)+along(cB,iB)/(wB/d/2))/2;
 var gyi=(upv(cA,iA)/(wA/d/2)+upv(cB,iB)/(wB/d/2))/2;
 var sm=mir?-1:1,gz=v('gazeGain');

 /* the mouth, from the tracker's expression scores when it gives them */
 var mg=v('mouthGain'),bs=null,jaw,smile,pucker=0,funnel=0;
 if(res.faceBlendshapes&&res.faceBlendshapes.length){
  bs={};res.faceBlendshapes[0].categories.forEach(function(c){bs[c.categoryName]=c.score});
 }
 var bv=function(n){return bs[n]||0};
 if(bs){
  jaw=cfJaw(bv('jawOpen'));
  smile=((bv('mouthSmileLeft')+bv('mouthSmileRight'))/2)*1.8-((bv('mouthFrownLeft')+bv('mouthFrownRight'))/2)*2.2;
  pucker=bv('mouthPucker')*1.4;funnel=bv('mouthFunnel')*1.5;
 }else{
  jaw=cfJaw((cur.lipgap-B.lipgap)/.35);B.lipgap+=(cur.lipgap-B.lipgap)*(cur.lipgap<B.lipgap?.1:.0015);
  smile=(cur.lift-B.lift)/.04;B.lift+=(cur.lift-B.lift)*.0015;
 }

 /* the person's right eye is on the viewer's right in a mirror and on the left otherwise */
 var a=mir?'R':'L',b=mir?'L':'R';
 exT['o'+a]=oA;exT['o'+b]=oB;
 exT['b'+a]=cfClamp(rA*bg,-1,1);exT['b'+b]=cfClamp(rB*bg,-1,1);
 exT['t'+a]=cfClamp(tA*bg,-1,1);exT['t'+b]=cfClamp(tB*bg,-1,1);
 exT.gx=cfClamp(gxi*sm*2*gz,-1,1);exT.gy=cfClamp(gyi*2*gz,-1,1);
 exT.jaw=cfClamp(jaw*mg,0,1);exT.smile=cfClamp(smile*mg,-1,1);
 exT.pucker=cfClamp(pucker*mg,0,1);exT.funnel=cfClamp(funnel*mg,0,1);
}
/* called when you click Recenter: whatever your face is doing now becomes "relaxed" */
function exCalibrate(){if(exLast)exBase=Object.assign({},exLast)}

/* ---- drawing ---- */
function cfWipe(P){P.ctx.setTransform(1,0,0,1,0,0);P.ctx.globalCompositeOperation='source-over';P.ctx.clearRect(0,0,P.c.width,P.c.height)}

/* inner is +1 if the nose is to the right of this eye on the avatar, -1 if it is to the left */
function cartoonEye(P,o,gx,gy,slant,inner,squint){
 cfWipe(P);
 var g=P.ctx,W=P.c.width,H=P.c.height,cx=W/2,cy=H/2,rx=W*.37,ryF=H*.4;
 var ry=Math.max(ryF*Math.min(o,1.2),1.5);
 var ell=function(){g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2)};
 /* the part of the eye that is left after an angry or sad lid, and a cheek pushing up from below */
 var xi=cx+inner*(rx+8),xo=cx-inner*(rx+8),yTop=cy-ry-8;
 var yi=yTop+(slant>0?slant*(ry*1.5+8):0),yo=yTop+(slant<0?-slant*(ry*1.2+8):0);
 var yb=cy+ry+8-(squint>0?squint*(ry+8):0);
 var keep=function(){g.beginPath();g.moveTo(xo,yo);g.lineTo(xi,yi);g.lineTo(xi,yb);g.lineTo(xo,yb);g.closePath()};
 g.lineJoin='round';g.lineCap='round';
 g.save();ell();g.clip();keep();g.clip();
 g.fillStyle='#fbfbf2';g.fillRect(0,0,W,H);
 var pr=ryF*.62,px=cx+gx*(rx-pr*1.15)*.9,py=cy-gy*(ryF-pr)*.9;
 g.fillStyle=CARTOON_LINE;g.beginPath();g.arc(px,py,pr,0,Math.PI*2);g.fill();
 g.fillStyle='#fff';g.beginPath();g.arc(px-pr*.35,py-pr*.4,pr*.3,0,Math.PI*2);g.fill();
 g.restore();
 g.strokeStyle=CARTOON_LINE;g.lineWidth=H*.085;
 g.save();keep();g.clip();ell();g.stroke();g.restore();
 if(Math.abs(slant)>.03||squint>.03){
  g.save();ell();g.clip();g.beginPath();
  if(Math.abs(slant)>.03){g.moveTo(xo,yo);g.lineTo(xi,yi)}
  if(squint>.03){g.moveTo(xo,yb);g.lineTo(xi,yb)}
  g.stroke();g.restore();
 }
 P.tex.needsUpdate=true;
}

function cartoonBrow(P,raise,tilt,inner){
 cfWipe(P);
 var g=P.ctx,W=P.c.width,H=P.c.height,cx=W/2,cy=H/2,hl=W*.34;
 var xi=cx+inner*hl,xo=cx-inner*hl,yi=cy+tilt*16,yo=cy-tilt*9;
 var arch=8+Math.max(raise,0)*10-Math.max(-raise,0)*4,mid=(yi+yo)/2;
 g.strokeStyle=CARTOON_LINE;g.lineWidth=H*.15;g.lineCap='round';g.lineJoin='round';
 g.beginPath();g.moveTo(xo,yo);g.quadraticCurveTo(cx,mid-2*arch,xi,yi);g.stroke();
 P.tex.needsUpdate=true;
}

function cartoonMouth(P,jaw,smile,pucker,funnel,teeth){
 cfWipe(P);
 var g=P.ctx,W=P.c.width,cx=W/2,cy=P.c.height/2;
 var narrow=Math.max(pucker,funnel*.85);
 var hw=70*(1-.62*narrow)*(1+.18*Math.max(smile,0)+.05*jaw);
 var openH=Math.max(jaw*78,funnel*52,pucker*40);
 /* an open mouth has its corners at the top lip (a D shape); a small round one has them halfway down */
 var xl=cx-hw,xr=cx+hw,cornerY=cy-smile*13+openH*.18*(1-narrow);
 var curve=smile*(smile>0?12:20)*(1-Math.min(openH/40,1)*.5);
 var topMid=cornerY+curve-openH*.5*narrow;
 var botMid=topMid+openH+(smile>0?smile*8*Math.min(openH/30,1):0);
 var r=narrow,ox=hw*.66*(1-r);
 var cTop=(8*topMid-2*cornerY)/6,cBot=(8*botMid-2*cornerY)/6;
 var shape=function(){g.beginPath();g.moveTo(xl,cornerY);
  g.bezierCurveTo(xl+ox,cTop,xr-ox,cTop,xr,cornerY);
  g.bezierCurveTo(xr-ox,cBot,xl+ox,cBot,xl,cornerY);g.closePath()};
 g.lineJoin='round';g.lineCap='round';
 if(openH>3){
  g.save();shape();g.clip();
  g.fillStyle='#3a1212';g.fillRect(0,0,W,P.c.height);
  if(teeth&&openH>9&&narrow<.6){
   g.fillStyle='#fbfbf2';var th=Math.min(openH*.42,24);
   g.fillRect(xl,topMid-6,hw*2,th+6);
  }
  if(teeth&&openH>34&&narrow<.6){
   g.fillStyle='#e8737f';g.beginPath();
   g.ellipse(cx,botMid-openH*.12,hw*.46,openH*.3,0,0,Math.PI*2);g.fill();
  }
  g.restore();
 }
 g.strokeStyle=CARTOON_LINE;g.lineWidth=9;shape();g.stroke();
 P.tex.needsUpdate=true;
}

/* ---- every frame (from main.js) ---- */
var cfWasCartoon=null,cfWasAsleep=false,cfDrawn='',cfMon=0;
function faceUpdate(dt,t){
 var cart=v('faceMode')==='cartoon';
 if(cart!==cfWasCartoon){
  /* leaving the cartoon face: wipe it, so the real eyes and mouth are not drawn on top of it */
  if(cfWasCartoon&&!cart)[eyeL,eyeR,mouthP].forEach(function(P){cfWipe(P);P.tex.needsUpdate=true});
  cfWasCartoon=cart;cfDrawn='';
 }
 browL.mesh.visible=browR.mesh.visible=cart;
 if(!cart)return;
 if(asleep!==cfWasAsleep){cfWasAsleep=asleep;cfDrawn=''}

 /* with no face to follow (not tracking yet, preview mode, or you stepped away) it idles: a friendly face that blinks and glances about */
 var live=tracked&&t-lastSeen<.6&&!asleep,tg=exT;
 if(!live){
  var bp=(t+1.3)%4.3,ib=bp<.17?Math.abs(bp-.085)/.085:1;
  tg=Object.assign({},EXN);
  tg.oL=tg.oR=ib;tg.smile=.2;
  if(asleep){tg.oL=tg.oR=0;tg.bL=tg.bR=-.25;tg.tL=tg.tR=-.3;tg.smile=.1}
  else{tg.gx=Math.sin(t*.7)*.25;tg.gy=Math.sin(t*.9)*.08}
 }
 for(var k in ex)ex[k]+=(tg[k]-ex[k])*Math.min(1,dt*exRates[k]);

 /* eyebrows sit above the eyes and slide up and down the skin as they move */
 var sc=v('eyeS'),by=v('eyeY')+.17+v('browY'),bx=v('eyeX');
 browL.mesh.scale.set(sc,sc,1);browR.mesh.scale.set(sc,sc,1);
 setPos(browL,-bx,by+ex.bL*.075);setPos(browR,bx,by+ex.bR*.075);

 /* only redraw when something visibly changed */
 var teeth=v('showTeeth');
 var sig=[ex.oL,ex.oR,ex.bL,ex.bR,ex.tL,ex.tR,ex.gx,ex.gy,ex.jaw,ex.smile,ex.pucker,ex.funnel].map(function(x){return Math.round(x*150)}).join(',')+teeth;
 if(sig!==cfDrawn){
  cfDrawn=sig;
  var sq=Math.max(ex.smile,0)*.5;
  if(!asleep){
   cartoonEye(eyeL,ex.oL,ex.gx,ex.gy,ex.tL,1,sq);
   cartoonEye(eyeR,ex.oR,ex.gx,ex.gy,ex.tR,-1,sq);
   cartoonMouth(mouthP,ex.jaw,ex.smile,ex.pucker,ex.funnel,teeth);
  }
  cartoonBrow(browL,ex.bL,ex.tL,1);cartoonBrow(browR,ex.bR,ex.tR,-1);
 }
 /* a readout in the panel, to help tune the sliders */
 if(!panel.hidden&&(cfMon++&7)===0){
  var f2=function(x){return(x<0?'':' ')+x.toFixed(2)};
  $('exmon').textContent=(live?'Following your face':'Idle (no face)')+'\neyes   '+f2(ex.oL)+f2(ex.oR)+'\nbrows  '+f2(ex.bL)+f2(ex.bR)+'  tilt'+f2(ex.tL)+f2(ex.tR)+
   '\nlook   '+f2(ex.gx)+f2(ex.gy)+'\njaw '+f2(ex.jaw)+'  smile'+f2(ex.smile)+'\npucker'+f2(ex.pucker)+'  funnel'+f2(ex.funnel);
 }
}
