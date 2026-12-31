/* Live eye and mouth patches, sleeping face and Zzz.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

/* face patches (live webcam eyes and mouth) */
var face=new THREE.Group();head.add(face);
function onSurface(x,y){return new THREE.Vector3(x+bend(y),y,Math.sqrt(Math.max(Math.pow(radiusAt(y),2)-x*x,0))+.012)}
function mkPatch(pw,ph,w,h){
 var c=document.createElement('canvas');c.width=pw;c.height=ph;
 var tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;
 var g=new THREE.PlaneGeometry(w,h,14,6);
 var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
 var mk=document.createElement('canvas');mk.width=pw;mk.height=ph;
 m.frustumCulled=false;
 return {c:c,ctx:c.getContext('2d'),tex:tex,mesh:m,m:mk,mg:mk.getContext('2d'),base:g.attributes.position.array.slice()};
}
function place(P,x,y){setPos(P,x,y);face.add(P.mesh)}
var eyeL=mkPatch(160,112,.34,.238),eyeR=mkPatch(160,112,.34,.238),mouthP=mkPatch(256,192,.58,.435);
place(eyeL,-.2,.55);place(eyeR,.2,.55);place(mouthP,0,.06);
/* Put a patch at x (sideways from the middle line) and y (up the body), and mould it onto the skin:
   every point of the sheet is pushed out to the actual surface at its own height and sideways position,
   because the body bends and widens below the eyes and a flat sheet would dip into it there.
   Set the patch's scale before calling this, since the moulding depends on its size. */
var PATCH_OFF=.014;
function setPos(P,x,y){
 var m=P.mesh,s=m.scale.x||1,sz=m.scale.z||1,C=onSurface(x,y),phi=Math.asin(Math.max(-1,Math.min(1,x/radiusAt(y))));
 m.position.copy(C);m.rotation.y=phi;
 var cs=Math.cos(phi),sn=Math.sin(phi),pa=m.geometry.attributes.position.array,b=P.base;
 for(var i=0;i<pa.length;i+=3){
  var lx=b[i]*s,wx=C.x+lx*cs,wy=C.y+b[i+1]*s;
  var r=radiusAt(wy);if(!(r>0))r=.001;
  var xa=wx-bend(wy),zs=Math.sqrt(Math.max(r*r-xa*xa,0))+PATCH_OFF;
  var dx=wx-C.x,dz=zs-C.z;
  pa[i]=(dx*cs-dz*sn)/s;pa[i+1]=b[i+1];pa[i+2]=(dx*sn+dz*cs)/sz;
 }
 m.geometry.attributes.position.needsUpdate=true;
}

/* sleeping face and floating Zzz */
function drawSleep(t){
 [eyeL,eyeR].forEach(function(P){var g=P.ctx,pw=P.c.width,ph=P.c.height;
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,pw,ph);
  g.strokeStyle='#1c130d';g.lineWidth=ph*.07;g.lineCap='round';g.beginPath();
  g.arc(pw/2,ph*.3,pw*.3,.18*Math.PI,.82*Math.PI);g.stroke();P.tex.needsUpdate=true});
 var g=mouthP.ctx,pw=mouthP.c.width,ph=mouthP.c.height;
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,pw,ph);
 g.fillStyle='#2a1210';g.beginPath();
 g.ellipse(pw/2,ph/2,pw*.05,ph*(.035+.025*(.5+.5*Math.sin(t*1.6))),0,0,7);g.fill();mouthP.tex.needsUpdate=true;
}
var zc=document.createElement('canvas');zc.width=zc.height=128;
(function(){var g=zc.getContext('2d');g.font='bold 96px "Trebuchet MS",Verdana,sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.lineWidth=10;g.strokeStyle='rgba(20,30,15,.85)';g.strokeText('Z',64,68);g.fillStyle='#f4f1dc';g.fillText('Z',64,68)})();
var zTex=new THREE.CanvasTexture(zc);zTex.encoding=THREE.sRGBEncoding;
var zzs=[];
for(var zi=0;zi<3;zi++){var zs=new THREE.Sprite(new THREE.SpriteMaterial({map:zTex,transparent:true,depthTest:false,opacity:0}));zs.visible=false;scene.add(zs);zzs.push(zs)}
function zzz(t,sa){zzs.forEach(function(z,i){var ph=(t*.3+i/3)%1;z.visible=sa>.02;
 z.position.set(.8+ph*.55,.95+ph*1.0,.5);var sc=.22+ph*.3;z.scale.set(sc,sc,1);z.material.opacity=sa*Math.sin(ph*Math.PI)})}
var cam=$('cam');
var LIPS=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];
var EYE_A=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7];
var EYE_B=[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382];
function drawPatch(P,cx,cy,w,ang,flip,bright,sat,soft,area,poly){
 var pw=P.c.width,ph=P.c.height,g=P.ctx,s=pw/w;
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,pw,ph);
 g.save();g.translate(pw/2,ph/2);g.scale(flip*s,s);g.rotate(-ang);
 g.filter='brightness('+bright+') saturate('+sat+')';
 g.drawImage(cam,-cx,-cy);g.restore();g.filter='none';
 var mg=P.mg,ca=Math.cos(ang),sa=Math.sin(ang),grow=pw*Math.max(area-.2,0)*.12;
 mg.setTransform(1,0,0,1,0,0);mg.clearRect(0,0,pw,ph);mg.beginPath();
 for(var i=0;i<poly.length;i++){var dx=poly[i].x-cx,dy=poly[i].y-cy,
  X=pw/2+flip*s*(dx*ca+dy*sa),Y=ph/2+s*(-dx*sa+dy*ca);
  if(i)mg.lineTo(X,Y);else mg.moveTo(X,Y)}
 mg.closePath();mg.fillStyle='#000';mg.strokeStyle='#000';mg.lineJoin='round';mg.lineWidth=grow*2;
 mg.filter='blur('+(soft*pw*.06)+'px)';mg.fill();if(grow>0)mg.stroke();mg.filter='none';
 g.globalCompositeOperation='destination-in';g.drawImage(P.m,0,0);
 g.globalCompositeOperation='source-over';P.tex.needsUpdate=true;
}

