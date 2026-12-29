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
scene.add(new THREE.HemisphereLight(0xdfeccf,0x1a2412,.55));
var key=new THREE.DirectionalLight(0xfff4e0,1.1);key.position.set(2.5,3.5,4);scene.add(key);
var rim=new THREE.DirectionalLight(0x9fd0ff,.5);rim.position.set(-4,1,-3);scene.add(rim);

function rnd(a,b){return a+Math.random()*(b-a)}
function colorTex(){
 var W=512,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');
 g.fillStyle='#2f5a1c';g.fillRect(0,0,W,H);
 for(var i=0;i<140;i++){
  var x=rnd(0,W),w=rnd(3,16),col=Math.random()<.5?'rgba(150,185,70,':'rgba(18,48,14,';
  var gr=g.createLinearGradient(0,0,0,H),a=rnd(.1,.35);
  gr.addColorStop(0,col+(a*.4)+')');gr.addColorStop(.5,col+a+')');gr.addColorStop(1,col+(a*.5)+')');
  g.fillStyle=gr;[-W,0,W].forEach(function(o){g.fillRect(x+o,0,w,H)});
 }
 var t=g.createLinearGradient(0,0,0,H);
 t.addColorStop(0,'rgba(175,190,90,.55)');t.addColorStop(.14,'rgba(175,190,90,0)');
 t.addColorStop(.86,'rgba(10,30,8,0)');t.addColorStop(1,'rgba(10,30,8,.6)');
 g.fillStyle=t;g.fillRect(0,0,W,H);
 for(var j=0;j<2500;j++){g.fillStyle=Math.random()<.5?'rgba(190,210,110,.18)':'rgba(10,30,8,.2)';
  g.beginPath();g.arc(rnd(0,W),rnd(0,H),rnd(.6,2),0,7);g.fill()}
 var tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=8;return tx;
}
function bumpTex(){
 var W=512,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');
 g.fillStyle='#707070';g.fillRect(0,0,W,H);
 for(var i=0;i<30;i++){g.fillStyle='rgba('+(Math.random()<.5?'255,255,255':'0,0,0')+',.06)';g.fillRect(rnd(0,W),0,rnd(4,14),H)}
 for(var j=0;j<900;j++){
  var x=rnd(0,W),y=rnd(0,H),r=rnd(4,8),gr=g.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.fillStyle='rgba(20,20,20,.9)';g.beginPath();g.arc(x,y-1,1.1,0,7);g.fill();
 }
 var tx=new THREE.CanvasTexture(c);tx.anisotropy=8;return tx;
}

var L=3.4,R=.62,N=80,pts=[];
function radiusAt(y){var t=y/L+.5,s=Math.pow(Math.sin(Math.PI*t),.3);return R*s*(1+.07*(t-.5))*(1+.03*Math.sin(t*9+1))}
for(var i=0;i<=N;i++){var yy=(i/N-.5)*L;pts.push(new THREE.Vector2(Math.max(radiusAt(yy),.0005),yy))}
var geo=new THREE.LatheGeometry(pts,72);
var bend=function(y){return .07*y*y-.07*.3};
var pos=geo.attributes.position;
for(var k=0;k<pos.count;k++)pos.setX(k,pos.getX(k)+bend(pos.getY(k)));
geo.computeVertexNormals();
var basePos=geo.attributes.position.array.slice(),baseNor=geo.attributes.normal.array.slice();
var cuke=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:colorTex(),bumpMap:bumpTex(),bumpScale:2.2,roughness:.42}));
cuke.frustumCulled=false;
var head=new THREE.Group();head.add(cuke);scene.add(head);

/* top half follows the head instantly; bottom half lags and springs after it */
function deform(dyw,dpt,drl){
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
var S={yaw:{x:0,v:0},pitch:{x:0,v:0},roll:{x:0,v:0}};
function sp(s,target,dt,k,d){s.v+=(target-s.x)*k*dt;s.v*=Math.exp(-d*dt);s.x+=s.v*dt;return s.x}

