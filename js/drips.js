/* Vinegar drips for the pickle variant: drops shake loose when the pickle moves, then fall.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

var DRIPS=70,dripPool=[],dripAcc=0,dripPrev=new THREE.Matrix4(),dripReady=false;
var dripGeo=new THREE.SphereGeometry(.036,10,8);
/* pull the top of the ball up into a point, so it reads as a teardrop */
(function(){var p=dripGeo.attributes.position;
 for(var i=0;i<p.count;i++){var y=p.getY(i)/.036,k=y>0?1-.75*y*y:1;p.setXYZ(i,p.getX(i)*k,p.getY(i)*(y>0?2.2:1),p.getZ(i)*k)}
 dripGeo.computeVertexNormals()})();
var dripMat=new THREE.MeshPhysicalMaterial({color:0x8f9c2c,roughness:.1,clearcoat:1,clearcoatRoughness:.05,
 transparent:true,opacity:.85,envMapIntensity:.7});
for(var di=0;di<DRIPS;di++){var dm=new THREE.Mesh(dripGeo,dripMat);dm.visible=false;scene.add(dm);
 dripPool.push({m:dm,v:new THREE.Vector3(),age:0,life:0,hang:0,loc:new THREE.Vector3(),s:1})}
var dripA=new THREE.Vector3(),dripB=new THREE.Vector3();

/* a random spot on the skin, in the pickle's own space; mostly the lower half and the base */
function dripSpot(out){
 var y=-L/2+L*.72*Math.pow(Math.random(),1.6)+.03,a=Math.random()*Math.PI*2,r=radiusAt(y)+.01;
 return out.set(Math.sin(a)*r+bend(y),y,Math.cos(a)*r);
}
/* amt is the "Pickle drips" slider; 0 stops new drops, the ones in the air still finish falling */
function drips(dt,amt){
 head.updateMatrixWorld();
 if(!dripReady){dripPrev.copy(head.matrixWorld);dripReady=true}
 /* how fast the skin is moving: follow one point near the base and one near the top */
 var sp=0;
 [-1.4,1.2].forEach(function(y){dripA.set(bend(y),y,radiusAt(y));dripB.copy(dripA).applyMatrix4(dripPrev);
  dripA.applyMatrix4(head.matrixWorld);sp+=dripA.distanceTo(dripB)/Math.max(dt,.001)});
 /* a slow trickle at rest, a lot more when shaken */
 dripAcc+=dt*amt*(.35+Math.min(sp*sp*4.5,26));
 for(var i=0;i<DRIPS;i++){
  var d=dripPool[i];
  if(!d.m.visible){
   if(dripAcc<1||amt<=0)continue;
   dripAcc-=1;d.m.visible=true;d.age=0;d.s=.7+Math.random()*.8;d.hang=.12+Math.random()*.3;d.life=d.hang+.9+Math.random()*.5;
   dripSpot(d.loc);d.v.set(0,0,0);
  }
  d.age+=dt;
  if(d.age<d.hang){
   /* still clinging: ride along with the skin and swell */
   dripA.copy(d.loc).applyMatrix4(head.matrixWorld);
   d.v.copy(dripA).sub(d.m.position).multiplyScalar(d.age>dt?.55/Math.max(dt,.001):0);
   d.m.position.copy(dripA);
   var g=d.age/d.hang;d.m.scale.setScalar(d.s*(.25+.75*g));
  }else{
   /* let go: keep some of the skin's speed, then gravity takes over */
   d.v.y-=7.5*dt;d.v.multiplyScalar(Math.exp(-.6*dt));
   d.m.position.addScaledVector(d.v,dt);
   var left=(d.life-d.age)/.25,k=d.s*Math.max(0,Math.min(1,left)),st=1+Math.min(Math.abs(d.v.y)*.22,1.1);
   d.m.scale.set(k/Math.sqrt(st),k*st,k/Math.sqrt(st));
   if(d.age>=d.life||d.m.position.y<-4)d.m.visible=false;
  }
 }
 if(dripAcc>3)dripAcc=3;
 dripPrev.copy(head.matrixWorld);
}
