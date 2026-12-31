/* Vinegar drips for the pickle variant: drops shake loose when the pickle moves and fly off
   in the direction the skin was swinging, then fall. Bites use the same drops for leaking juice.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

var DRIPS=200,dripPool=[],dripAcc=0;
var dripGeo=new THREE.SphereGeometry(.036,10,8);
/* pull the top of the ball up into a point, so it reads as a teardrop */
(function(){var p=dripGeo.attributes.position;
 for(var i=0;i<p.count;i++){var y=p.getY(i)/.036,k=y>0?1-.75*y*y:1;p.setXYZ(i,p.getX(i)*k,p.getY(i)*(y>0?2.2:1),p.getZ(i)*k)}
 dripGeo.computeVertexNormals()})();
var dripMat=new THREE.MeshPhysicalMaterial({color:0x8f9c2c,roughness:.1,clearcoat:1,clearcoatRoughness:.05,
 transparent:true,opacity:.85,envMapIntensity:.7});
for(var di=0;di<DRIPS;di++){var dm=new THREE.Mesh(dripGeo,dripMat);dm.visible=false;scene.add(dm);
 dripPool.push({m:dm,v:new THREE.Vector3(),kick:new THREE.Vector3(),age:0,life:0,hang:0,loc:new THREE.Vector3(),
  s:1,fresh:true,gone:false,th:0,y:0,slide:0})}
var dripA=new THREE.Vector3(),dripUp=new THREE.Vector3(0,1,0),dripDir=new THREE.Vector3();
/* two spots on the skin, near the base and near the top, used to measure how fast it is moving */
var dripProbe=[-1.4,1.2].map(function(y){return{y:y,p:new THREE.Vector3(),ok:false}});

/* where a spot on the skin is right now, in the scene: the swing of the bottom half, then the head */
function dripWorld(loc,out){return lagPoint(out.copy(loc)).applyMatrix4(head.matrixWorld)}
/* the spot on the skin at angle th around the pickle (0 is the front) and height y, in the pickle's own space */
function skinSpot(th,y,out){var r=radiusAt(y)+.01;return out.set(Math.sin(th)*r+bend(y),y,Math.cos(th)*r)}
/* Ends that a critical slice has cut off (see slices.js). There is no skin past a cut,
   so a height past it is moved to the cut's edge. */
var severs=[];
function skinY(th,y){
 for(var i=0;i<severs.length;i++){var e=severs[i],t=th/(Math.PI*2),c=e.ry[Math.round((t-Math.floor(t))*SEG)];
  if(e.top?y>c:y<c)y=c}
 return y;
}
/* Start one drop clinging to the skin at (th,y). hang is how long it clings, slide is how fast it
   runs down the skin while it clings. Returns the drop, or null when they are all in use.
   mat is an optional material, for juice that is not pickle brine. */
function dripSpawn(th,y,hang,slide,mat){
 y=skinY(th,y);
 for(var i=0;i<DRIPS;i++){var d=dripPool[i];if(d.m.visible)continue;
  d.m.visible=true;d.m.material=mat||dripMat;d.age=0;d.s=.7+Math.random()*.8;d.hang=hang;d.life=hang+1+Math.random()*.5;
  d.th=th;d.y=y;d.slide=slide||0;skinSpot(th,y,d.loc);
  d.v.set(0,0,0);d.kick.set(0,0,0);d.fresh=true;d.gone=false;d.m.quaternion.set(0,0,0,1);d.m.scale.setScalar(.01);
  dripWorld(d.loc,d.m.position);return d}
 return null;
}
/* amt is the "Pickle drips" slider; 0 stops new drops, the ones in the air still finish falling */
function drips(dt,amt){
 head.updateMatrixWorld();
 var idt=1/Math.max(dt,.004),sp=0;
 dripProbe.forEach(function(q){dripA.set(bend(q.y),q.y,radiusAt(q.y));dripWorld(dripA,dripA);
  if(q.ok)sp+=dripA.distanceTo(q.p)*idt;q.p.copy(dripA);q.ok=true});
 /* a slow trickle at rest, a lot more when shaken; mostly from the lower half and the base */
 dripAcc+=dt*amt*(.35+Math.min(sp*sp*4.5,26));
 while(dripAcc>=1&&amt>0){dripAcc-=1;
  if(!dripSpawn(Math.random()*Math.PI*2,-L/2+L*.72*Math.pow(Math.random(),1.6)+.03,.12+Math.random()*.3,0))break}
 if(dripAcc>3)dripAcc=3;
 for(var i=0;i<DRIPS;i++){
  var d=dripPool[i];if(!d.m.visible)continue;
  d.age+=dt;
  if(d.age<d.hang){
   /* still clinging: ride along with the skin (running down it, if it is a leak), swell, and pick up the skin's speed */
   if(d.slide){d.y-=d.slide*dt;d.slide+=1.5*dt;var lo=skinY(d.th,-L/2+.08);if(d.y<lo){d.y=lo;d.life-=d.hang-d.age;d.hang=d.age}skinSpot(d.th,d.y,d.loc)}
   dripWorld(d.loc,dripA);
   if(!d.fresh){dripA.sub(d.m.position);d.v.lerp(dripA.multiplyScalar(idt),.6);
    if(d.v.length()>5.5)d.v.setLength(5.5);dripWorld(d.loc,dripA)}
   d.fresh=false;d.m.position.copy(dripA);
   d.m.scale.setScalar(d.s*(.25+.75*Math.min(1,d.age/Math.min(d.hang,.3))));
  }else{
   /* let go: carry on the way the skin was swinging, with gravity pulling down */
   if(!d.gone){d.gone=true;d.v.add(d.kick)}
   d.v.y-=7.5*dt;d.v.multiplyScalar(Math.exp(-.35*dt));
   d.m.position.addScaledVector(d.v,dt);
   var vl=d.v.length(),left=(d.life-d.age)/.25,k=d.s*Math.max(0,Math.min(1,left)),st=1+Math.min(vl*.22,1.1);
   d.m.scale.set(k/Math.sqrt(st),k*st,k/Math.sqrt(st));
   /* the pointed end trails behind */
   if(vl>.05){dripDir.copy(d.v).multiplyScalar(-1/vl);d.m.quaternion.setFromUnitVectors(dripUp,dripDir)}
   if(d.age>=d.life||d.m.position.y<-4)d.m.visible=false;
  }
 }
}
