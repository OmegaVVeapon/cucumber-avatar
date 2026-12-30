/* The 3D cucumber: scene, lights, procedural skin, shape and springy bottom half.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

/* three.js scene */
var canvas=$('c');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.setClearColor(0x000000,0);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(32,1,.1,50);camera.position.set(0,.2,7.5);
scene.add(new THREE.HemisphereLight(0xe6f0d8,0x1a2412,.4));
var key=new THREE.DirectionalLight(0xfff4e0,.95);key.position.set(2.5,3.5,4);scene.add(key);
var rim=new THREE.DirectionalLight(0x9fd0ff,.45);rim.position.set(-4,1,-3);scene.add(rim);

/* soft studio surroundings, only seen as reflections in the waxy skin */
(function(){
 var s=new THREE.Scene(),box=new THREE.BoxGeometry(1,1,1);
 function add(col,k,px,py,pz,sx,sy,sz,side){
  var m=new THREE.Mesh(box,new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:side||THREE.FrontSide}));
  m.position.set(px,py,pz);m.scale.set(sx,sy,sz);s.add(m)}
 add(0x8a9484,.22,0,0,0,24,24,24,THREE.BackSide);
 add(0xfff2dc,7,5,4,6,.3,7,3);
 add(0xcfe2ff,2.2,-7,1,3,.3,6,4);
 add(0xffffff,3,0,9,1,6,.3,4);
 add(0x3a4a2c,.5,0,-9,0,14,.3,14);
 var pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(s,.03).texture;pm.dispose();
})();

/* seeded random numbers, so the skin looks the same every time */
var seed=20240607;
function rnd(a,b){seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;
 return a+((t^t>>>14)>>>0)/4294967296*(b-a)}
/* Skin colours for the two variants: base gradient from tip to base, mottling, streaks, pores. */
var SKIN={
 cucumber:{base:['#456a22','#234d17','#1a4011','#12320c'],light:'104,150,56,',dark:'12,42,12,',
  streak:['206,214,132,','170,196,104,','140,180,90,'],streakA:[.1,.26],pore:'186,206,130,'},
 pickle:{base:['#66682a','#4a521b','#3f4815','#2f380e'],light:'128,134,56,',dark:'34,40,8,',
  streak:['214,206,128,','186,184,98,','150,156,80,'],streakA:[.06,.16],pore:'206,202,128,'}
};
/* Skin textures. Left to right wraps around the cucumber, top is the pale tip. */
function colorTex(P){
 var W=1024,H=2048,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d'),i,x,y,a,gr;
 var wrap=function(fn){[-W,0,W].forEach(fn)};
 gr=g.createLinearGradient(0,0,0,H);
 gr.addColorStop(0,P.base[0]);gr.addColorStop(.1,P.base[1]);gr.addColorStop(.45,P.base[2]);gr.addColorStop(1,P.base[3]);
 g.fillStyle=gr;g.fillRect(0,0,W,H);
 /* soft mottling, stretched along the length */
 for(i=0;i<320;i++){
  x=rnd(0,W);y=rnd(0,H);var r=rnd(24,90),st=rnd(2,6),lt=rnd(0,1)<.5;a=rnd(.04,.11);
  wrap(function(o){g.save();g.translate(x+o,y);g.scale(1,st);
   gr=g.createRadialGradient(0,0,0,0,0,r);
   var mc='rgba('+(lt?P.light:P.dark);gr.addColorStop(0,mc+a+')');gr.addColorStop(1,mc+'0)');
   g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()});
 }
 /* pale streaks that run down from the tip and fade out */
 g.lineCap='round';
 for(i=0;i<95;i++){
  x=rnd(0,W);var len=H*Math.pow(rnd(.2,1),3)*.85,w=rnd(2,6),wob=rnd(-10,10);a=rnd(P.streakA[0],P.streakA[1]);
  gr=g.createLinearGradient(0,0,0,len);
  gr.addColorStop(0,'rgba('+P.streak[0]+a+')');gr.addColorStop(.35,'rgba('+P.streak[1]+(a*.6)+')');gr.addColorStop(1,'rgba('+P.streak[2]+'0)');
  g.strokeStyle=gr;
  /* a wide faint pass under a narrow one gives a soft edge without a slow blur filter */
  [2.6,1.5,.7].forEach(function(k){g.lineWidth=w*k;
   wrap(function(o){g.beginPath();g.moveTo(x+o,0);g.bezierCurveTo(x+o+wob,len*.3,x+o-wob,len*.7,x+o+wob*.5,len);g.stroke()})});
 }
 /* tiny pale pores */
 for(i=0;i<1100;i++){g.fillStyle='rgba('+P.pore+rnd(.05,.13)+')';
  g.beginPath();g.arc(rnd(0,W),rnd(0,H),rnd(.7,1.7),0,7);g.fill()}
 /* yellowish tip with a small dry scar, darker base */
 gr=g.createLinearGradient(0,0,0,H);
 gr.addColorStop(0,'rgba(120,104,62,.9)');gr.addColorStop(.006,'rgba(150,150,80,.6)');gr.addColorStop(.03,'rgba(190,200,110,.35)');
 gr.addColorStop(.14,'rgba(190,200,110,0)');gr.addColorStop(.8,'rgba(8,28,8,0)');gr.addColorStop(1,'rgba(8,28,8,.5)');
 g.fillStyle=gr;g.fillRect(0,0,W,H);
 var tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.wrapS=THREE.RepeatWrapping;tx.anisotropy=8;return tx;
}
/* Height map: faint lengthwise ridges only. No warts. Strong contrast here and a small
   bumpScale on the material, because faint 8-bit gradients show up as banding. */
function bumpTex(){
 var W=512,H=16,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d'),i,x,w,a;
 g.fillStyle='#808080';g.fillRect(0,0,W,H);
 for(i=0;i<30;i++){x=rnd(0,W);w=rnd(30,90);a=rnd(.3,.75);var col='rgba('+(rnd(0,1)<.5?'255,255,255,':'0,0,0,');
  [-W,0,W].forEach(function(o){var gr=g.createLinearGradient(x+o,0,x+o+w,0);
   gr.addColorStop(0,col+'0)');gr.addColorStop(.5,col+a+')');gr.addColorStop(1,col+'0)');
   g.fillStyle=gr;g.fillRect(x+o,0,w,H)})}
 var tx=new THREE.CanvasTexture(c);tx.wrapS=THREE.RepeatWrapping;tx.anisotropy=8;return tx;
}
/* Pickle height map: the same kind of ridges plus soft, low lumps. */
function pickleBumpTex(){
 var W=1024,H=2048,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d'),i,x,y,w,r,a,gr;
 g.fillStyle='#606060';g.fillRect(0,0,W,H);
 for(i=0;i<24;i++){x=rnd(0,W);w=rnd(60,180);a=rnd(.2,.5);var col='rgba('+(rnd(0,1)<.5?'255,255,255,':'0,0,0,');
  [-W,0,W].forEach(function(o){gr=g.createLinearGradient(x+o,0,x+o+w,0);
   gr.addColorStop(0,col+'0)');gr.addColorStop(.5,col+a+')');gr.addColorStop(1,col+'0)');
   g.fillStyle=gr;g.fillRect(x+o,0,w,H)})}
 for(i=0;i<150;i++){x=rnd(0,W);y=rnd(H*.05,H*.95);r=rnd(26,60);a=rnd(.3,.75);
  [-W,0,W].forEach(function(o){g.save();g.translate(x+o,y);g.scale(1,1.6);
   /* stops follow a bell curve, so each lump is a rounded mound and not a cone */
   gr=g.createRadialGradient(0,0,0,0,0,r);
   [[0,1],[.15,.95],[.3,.8],[.45,.6],[.6,.38],[.75,.18],[.88,.06],[1,0]].forEach(function(q){gr.addColorStop(q[0],'rgba(255,255,255,'+(a*q[1])+')')});
   g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()})}
 var tx=new THREE.CanvasTexture(c);tx.wrapS=THREE.RepeatWrapping;tx.anisotropy=8;return tx;
}

/* N rings up the body and SEG columns around it: fine enough for a bite to dent the skin cleanly */
var L=3.4,R=.62,N=140,SEG=120,pts=[];
function radiusAt(y){var t=y/L+.5,s=Math.pow(Math.sin(Math.PI*t),.38);return R*s*(1+.07*(t-.5))*(1+.03*Math.sin(t*9+1))}
for(var i=0;i<=N;i++){var yy=(i/N-.5)*L;pts.push(new THREE.Vector2(Math.max(radiusAt(yy),.0005),yy))}
var geo=new THREE.LatheGeometry(pts,SEG);
var bend=function(y){return .07*y*y-.07*.3};
var pos=geo.attributes.position;
for(var k=0;k<pos.count;k++)pos.setX(k,pos.getX(k)+bend(pos.getY(k)));
geo.computeVertexNormals();
var basePos=geo.attributes.position.array.slice(),baseNor=geo.attributes.normal.array.slice();
var cukeMat=new THREE.MeshPhysicalMaterial({map:colorTex(SKIN.cucumber),bumpMap:bumpTex(),bumpScale:.09,
 roughness:.5,clearcoat:.45,clearcoatRoughness:.3,envMapIntensity:.55});
/* the pickle is the same shape with an olive, lumpy skin that looks wet */
var pickleMat=new THREE.MeshPhysicalMaterial({map:colorTex(SKIN.pickle),bumpMap:pickleBumpTex(),bumpScale:.06,
 roughness:.34,clearcoat:.85,clearcoatRoughness:.14,envMapIntensity:.65});
var cuke=new THREE.Mesh(geo,cukeMat);
cuke.frustumCulled=false;
var head=new THREE.Group();head.add(cuke);scene.add(head);

/* top half follows the head instantly; bottom half lags and springs after it */
var lag={y:0,p:0,r:0};
function deform(dyw,dpt,drl){
 lag.y=dyw;lag.p=dpt;lag.r=drl;
 var P=geo.attributes.position,Nn=geo.attributes.normal,pa=P.array,na=Nn.array,PY=.3;
 for(var i=0;i<pa.length;i+=3){
  var y0=basePos[i+1],u=Math.min(Math.max((y0+1.2)/1.3,0),1),a=1-u*u*(3-2*u);
  var x=basePos[i],y=y0-PY,z=basePos[i+2],nx=baseNor[i],ny=baseNor[i+1],nz=baseNor[i+2],t,c,s;
  c=Math.cos(dyw*a);s=Math.sin(dyw*a);
  t=x*c+z*s;z=-x*s+z*c;x=t;t=nx*c+nz*s;nz=-nx*s+nz*c;nx=t;
  c=Math.cos(drl*a);s=Math.sin(drl*a);
  t=x*c-y*s;y=x*s+y*c;x=t;t=nx*c-ny*s;ny=nx*s+ny*c;nx=t;
  c=Math.cos(dpt*a);s=Math.sin(dpt*a);
  t=y*c-z*s;z=y*s+z*c;y=t;t=ny*c-nz*s;nz=ny*s+nz*c;ny=t;
  pa[i]=x;pa[i+1]=y+PY;pa[i+2]=z;na[i]=nx;na[i+1]=ny;na[i+2]=nz;
 }
 P.needsUpdate=true;Nn.needsUpdate=true;
}
/* moves one point the way deform() last moved the skin, so things can ride on the swinging bottom half */
function lagPoint(p){
 var PY=.3,u=Math.min(Math.max((p.y+1.2)/1.3,0),1),a=1-u*u*(3-2*u),x=p.x,y=p.y-PY,z=p.z,t,c,s;
 c=Math.cos(lag.y*a);s=Math.sin(lag.y*a);t=x*c+z*s;z=-x*s+z*c;x=t;
 c=Math.cos(lag.r*a);s=Math.sin(lag.r*a);t=x*c-y*s;y=x*s+y*c;x=t;
 c=Math.cos(lag.p*a);s=Math.sin(lag.p*a);t=y*c-z*s;z=y*s+z*c;y=t;
 return p.set(x,y+PY,z);
}
var S={yaw:{x:0,v:0},pitch:{x:0,v:0},roll:{x:0,v:0}};
function sp(s,target,dt,k,d){s.v+=(target-s.x)*k*dt;s.v*=Math.exp(-d*dt);s.x+=s.v*dt;return s.x}

