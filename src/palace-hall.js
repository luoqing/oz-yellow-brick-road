// Walk-through emerald audience hall. Side aisles leave a clear route around the dais.
import * as T from 'three';
import {windowLight} from './window-light.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {scannedSurface} from './scanned-surfaces.js';
import {polishedEmerald} from './emerald-stone.js';

import {Reflector} from 'three/examples/jsm/objects/Reflector.js';

let master;
function hallInstance(){
 const hall=master.clone(),base=Reflector.ReflectorShader;
 const shader={...base,fragmentShader:base.fragmentShader.replace('vec4( blendOverlay( base.rgb, color ), 1.0 )',
  'vec4(base.rgb,clamp(.13+.28*dot(base.rgb,vec3(.26,.59,.15)),.13,.44))')};
 const mirror=new Reflector(new T.PlaneGeometry(9.38,13.68),{shader,textureWidth:576,textureHeight:352,multisample:0,clipBias:.002});
 mirror.rotation.x=-Math.PI/2;mirror.position.y=.024;mirror.material.transparent=true;mirror.material.depthWrite=false;
 const render=mirror.onBeforeRender,where=new T.Vector3();
 mirror.onBeforeRender=function(renderer,scene,camera,...args){
  if(camera.position.distanceToSquared(this.getWorldPosition(where))<300)render.call(this,renderer,scene,camera,...args)
 };
 mirror.userData.chunkGeo=true;mirror.userData.release=()=>mirror.dispose();hall.add(mirror);return hall;
}
export function palaceHall(){
 if(master)return hallInstance();
 const root=new T.Group(),bins=new Map(),matrix=new T.Object3D(),unit=new T.BoxGeometry();
 const green=polishedEmerald(),deep=scannedSurface('marble','#439580',1.4),pale=scannedSurface('marble','#9db5a0',1.6);
 const bronze=new T.MeshStandardMaterial({color:'#e8b96f',metalness:.49,roughness:.29}),wood=scannedSurface('oak','#b29471'),velvet=scannedSurface('brocade','#2b7552',1.6);
 velvet.side=T.DoubleSide;velvet.normalScale.setScalar(.18);velvet.roughness=.78;
 // The deep folds occlude one another. Keep the damask weave subordinate to
 // this broad shading and let the brushed nap glint at grazing angles.
 velvet.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   float weave=texture2D(map,vMapUv).r;
   float valley=sin(8.*3.141593*vMapUv.x/1.6+.56*sin(3.*vMapUv.y/1.6));
   diffuseColor.rgb*=(.80+.20*weave)*(.66+.34*valley);
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   totalEmissiveRadiance+=vec3(.012,.083,.042)*rim*rim;
  `);
 };
 velvet.customProgramCacheKey=()=>'emerald-damask';
 const floor=deep.clone();floor.color.set('#78bf88');floor.roughness=.22;
 floor.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 slabPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslabPoint=position;');
  shader.fragmentShader='varying vec3 slabPoint;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   vec2 q=vec2((slabPoint.x+1.42)/2.75,(mod(slabPoint.z-.43*slabPoint.x,4.)-2.)/.94);
   float r=length(q),a=atan(q.y,q.x);float edge=1.-smoothstep(.84,1.,r);
   float leads=smoothstep(.018,.085,abs(sin(a*7.))*r)*smoothstep(.012,.047,abs(r-.52));
   vec3 light=mix(vec3(.43,.69,.19),vec3(1.,.69,.29),.5+.5*sin(a*7.+r*9.));
   totalEmissiveRadiance+=edge*(.15+1.36*leads)*light*(.26+diffuseColor.rgb*1.72);`);
 };deep.roughness=.24;pale.roughness=.31;
 function add(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);matrix.rotation.set(rx,ry,rz);matrix.updateMatrix();
  const copy=geo.index?geo.toNonIndexed():geo.clone();copy.applyMatrix4(matrix.matrix);
  if(!bins.has(mat))bins.set(mat,[]);bins.get(mat).push(copy);
 }
 function slab(mat,x,y,z,w,h,d){add(unit,mat,x,y,z,w,h,d)}
 function sweep(points,r,mat){
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),Math.max(3,points.length*2),r,5,false);
  add(geo,mat);geo.dispose();
 }
 function lathe(profile){return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28)}
 const column=lathe([[.42,0],[.43,.10],[.34,.19],[.30,.29],[.25,.36],[.235,2.88],[.28,3.02],[.39,3.18],[.43,3.27]]);
 const petal=new T.SphereGeometry(1,10,6);
 const amber=new T.MeshStandardMaterial({color:'#ffefa6',emissive:'#ffc15f',emissiveIntensity:2.7});
 const collar=new T.CylinderGeometry(.355,.355,.048,28);
 for(const z of [-6,-2,2,6]){
  for(const side of [-1,1]){
   const x=side*4.1;add(column,green,x,0,z);
   for(const y of [.23,2.99,3.18])add(collar,bronze,x,y,z);
   // A chalice of bronze leaves supports a light at the spring of each arch.
   for(let n=0;n<9;n++){
    const a=n*Math.PI*2/9;
    add(petal,bronze,x+.30*Math.sin(a),2.99,z+.30*Math.cos(a),.054,.246,.061,.37*Math.cos(a),0,-.37*Math.sin(a));
    add(petal,bronze,x+.24*Math.sin(a),.35,z+.24*Math.cos(a),.036,.16,.041,-.29*Math.cos(a),0,.29*Math.sin(a));
   }
   const tip=x-side*.55;
   sweep([[x,2.34,z],[x-side*.44,2.48,z],[tip,2.69,z]],.038,bronze);
   add(petal,amber,tip,2.82,z,.106,.235,.106);
   add(petal,bronze,tip,2.66,z,.146,.066,.146);
   sweep([[x,3.21,z],[x*.82,4.44,z],[x*.44,5.41,z],[0,5.93,z]],.105,green);
   sweep([[x,3.21,z+.083],[x*.82,4.44,z+.083],[x*.44,5.41,z+.083],[0,5.93,z+.083]],.023,bronze);
  }
 }
 for(const x of [-4.79,4.79])for(const z of [-4,0,4]){
  slab(deep,x,2.12,z,.23,4.23,3.99);
  slab(pale,x*.976,.46,z,.15,.85,3.95);
  for(const y of [.10,.83,3.94])slab(bronze,x*.964,y,z,.096,.035,3.98);
 }
 for(let row=0;row<14;row++)for(let j=0;j<8;j++){
  const x=(j-3.5)*1.18,z=(row-6.5)*.98;
  slab(Math.abs(x)>3.2?pale:floor,x,.009,z,1.175,.018,.977);
 }
 for(const x of [-2.18,-2.10,2.1,2.18])slab(bronze,x,.026,0,.026,.012,13.86);
 // The brass inlay catches the specular glint just above the polished slabs.
 for(const s of [-1,1])for(const z of [-4,0,4]){
  for(const d of [-1,1]){
   sweep([[s*2.10,.029,z-d*2],[s*1.78,.029,z-d*.93],[s*1.96,.029,z-d*.23],[s*2.10,.029,z]],.015,bronze);
   sweep([[s*2.18,.029,z],[s*2.51,.029,z+d*.34],[s*2.61,.029,z+d*.98],[s*2.18,.029,z+d*1.41]],.013,bronze);
  }
  add(petal,bronze,s*2.14,.03,z,.114,.01,.235);
 }
 const luminous=['#ade985','#11aa65','#54d796','#efd284'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.16,roughness:.35,metalness:.1,side:T.DoubleSide}));
 const edge=new T.TorusGeometry(1,.025,8,64);
 function rose(x,z){
  const s=Math.sign(x),face=x-s*.145,cy=2.62;
  for(let n=0;n<14;n++){
   const a=n*Math.PI/7,b=(n+1)*Math.PI/7;
   for(let band=0;band<3;band++){
    const r0=.085+band*.265,r1=r0+.251;
    const pts=[[r0,a],[r0,b],[r1,b],[r0,a],[r1,b],[r1,a]].flatMap(([r,k])=>[face,cy+r*Math.cos(k),z+r*Math.sin(k)]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();add(g,luminous[(n+2*band)%4]);g.dispose();
   }
   const points=[.08,.42,.86].map(r=>[face-s*.016,cy+r*Math.cos(a),z+r*Math.sin(a)]);
   sweep(points,.012,bronze);
   const curve=[[.18,a],[.52,a-.035],[.78,(a+b)/2],[.52,b+.035],[.18,b]];
   sweep(curve.map(([r,k])=>[face-s*.041,cy+r*Math.cos(k),z+r*Math.sin(k)]),.014,bronze);
  }
  add(petal,amber,face-s*.035,cy,z,.053,.106,.106);
  for(const r of [.105,.35,.626,.888,.96])add(edge,bronze,face-s*.025,cy,z,r,r,r,0,Math.PI/2);
 }
 for(const side of [-1,1])for(const z of [-4,0,4])rose(side*4.79,z);
 // Leaded lantern lights follow the ridge between the two shell vaults.
 for(let j=0;j<16;j++){
  const z=(j-7.5)*.86;
  slab(luminous[j%3],0,5.95,z,.95,.045,.84);
  slab(bronze,0,5.91,z+.41,.96,.038,.025);
 }
 for(const x of [-.48,0,.48])slab(bronze,x,5.91,0,.035,.045,13.79);

 for(const side of [-1,1]){
  const surface=new T.PlaneGeometry(1,1,16,8),p=surface.attributes.position;
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)+.5,z=p.getY(i)*13.9;
   p.setXYZ(i,side*(.48+4.30*u),5.96-2.13*u*u,z);
  }
  surface.computeVertexNormals();const mat=scannedSurface('marble','#819e88',2);mat.side=T.DoubleSide;
  add(surface,mat);surface.dispose();
 }
 // The drapery gathers at the sides, revealing a stepped seat and an emerald finial.
 const cylinder=new T.CylinderGeometry(1,1.06,1,56);
 for(let j=0;j<3;j++){
  add(cylinder,bronze,0,.126+.13*j,-5.28,1.647-.19*j,.023,1.17-.10*j);
 }
 for(const s of [-1,1]){
  for(let k=0;k<3;k++){
   const x=s*(1.78+k*.24);
   sweep([[x,.15,-5.51],[x,.92,-5.51],[x,1.29+k*.36,-5.51]],.048,bronze);
   add(petal,bronze,x,1.29+k*.36,-5.51,.118,.054,.118);
   add(petal,amber,x,1.44+k*.36,-5.51,.071,.185,.071);
  }
 }
 for(let j=0;j<3;j++)add(cylinder,j===2?pale:deep,0,.07+.13*j,-5.28,1.62-.19*j,.14,1.15-.10*j);
 slab(deep,0,2.82,-6.65,9.56,5.60,.24);
 // Close the return walls of the apse behind the side aisles and clerestory.
 for(const sign of [-1,1]){
  slab(deep,sign*4.79,2.12,-6.32,.23,4.23,.66);
  slab(bronze,sign*4.62,.83,-6.32,.096,.035,.66);
 }
 slab(deep,0,5.76,-6.65,4.5,.40,.24);
 // Concentric tracery ties the radiating lights to the throne crest.
 for(const r of [.19,.32,1.27,1.34])add(edge,bronze,0,3.56,-6.25,r,r,1);
 add(petal,amber,0,3.56,-6.19,.162,.162,.07);
 for(const side of [-1,1])for(let n=0;n<6;n++){
  const x=side*(.17+n*.285),h=3.64+.67*Math.cos(n*.45);
  slab(luminous[(n+1)%4],x,.73+h/2,-6.36,.26,h,.035);
  sweep([[x,.75,-6.32],[x,2.54,-6.32],[x,h+.73,-6.32]],.016,bronze);
 }
 for(let n=0;n<16;n++){
  const a=n*Math.PI/8,x=1.37*Math.cos(a),y=3.56+1.37*Math.sin(a);
  sweep([[0,3.56,-6.29],[x*.64,3.56+(y-3.56)*.49,-6.29],[x,y,-6.29]],.021,bronze);
 }
 slab(green,0,2.40,-6.49,3.55,4.72,.08);
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const x=side*(.26+j*.29),y=3.62+.65*Math.cos(j*.51);
   sweep([[x*.63,1,-6.37],[x,2.5,-6.37],[x,y,-6.37],[side*.1,y+.52,-6.37]],.024,bronze);
  }
 }
 for(const s of [-1,1]){
  sweep([[.49*s,.89,-5.47],[.49*s,1.80,-5.47],[.41*s,2.01,-5.47],[0,2.18,-5.47]],.04,bronze);
  sweep([[.49*s,.89,-5.44],[.52*s,1.09,-5.06],[.52*s,.90,-4.99]],.049,bronze);
 }
 const chair=lathe([[.54,0],[.54,.11],[.27,.18],[.26,.35],[.44,.42],[.53,.47]]);
 add(chair,bronze,0,.40,-5.26);slab(velvet,0,.90,-5.26,.96,.14,.66);slab(wood,0,1.38,-5.57,.98,1.05,.13);slab(velvet,0,1.41,-5.46,.81,.91,.09);
 const jewel=new T.OctahedronGeometry(1);add(jewel,green,0,2.03,-5.54,.27,.38,.13);
 for(const sign of [-1,1]){
  const cloth=new T.PlaneGeometry(1,1,40,36),p=cloth.attributes.position,uv=cloth.attributes.uv;
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i),t=uv.getY(i),knot=Math.exp(-((t-.34)**2)/.024),fold=Math.sin(8*Math.PI*u+.56*Math.sin(3*t));
   const inner=1.55+.63*knot-1.34*t*t,outer=2.93-.41*knot;
   const x=sign*(inner+u*(outer-inner));
   p.setXYZ(i,x,.12+t*(4.36+.60*(1-u)), -5.91+.12*fold*(1-.57*knot)+.22*Math.sin(Math.PI*t));
  }
  // The cornice follows the curtain header and meets the central brooch.
  sweep([[.21*sign,5.1,-5.87],[1.46*sign,4.83,-5.87],[2.95*sign,4.52,-5.87]],.063,bronze);
  add(petal,bronze,sign*2.95,4.52,-5.87,.122,.122,.122);
  // Carry the embroidered borders and tie-back along the actual folds.
  const stitch=(u,v)=>{const i=v*41+u;return [p.getX(i),p.getY(i),p.getZ(i)+.019]};
  for(const edge of [0,2,40])sweep(Array.from({length:19},(_,j)=>stitch(edge,j*2)),edge===0?.024:.013,bronze);
  for(const v of [1,12,13,35])sweep(Array.from({length:41},(_,i)=>stitch(i,v)),.019,bronze);
  cloth.computeVertexNormals();add(cloth,velvet);cloth.dispose();
  sweep([[sign*2.01,1.78,-5.69],[sign*1.98,1.55,-5.55],[sign*2.14,1.21,-5.47]],.024,bronze);
  add(petal,bronze,sign*2.14,1.10,-5.47,.074,.16,.074);
 }
 add(jewel,bronze,0,5.06,-5.82,.39,.48,.12);
 add(jewel,green,0,5.06,-5.72,.30,.37,.10);
 petal.dispose();cylinder.dispose();jewel.dispose();chair.dispose();column.dispose();edge.dispose();collar.dispose();unit.dispose();
 for(const [m,list] of bins){const g=mergeGeometries(list,false);list.forEach(x=>x.dispose());const mesh=new T.Mesh(g,m);mesh.receiveShadow=mesh.castShadow=true;root.add(mesh)}
 const beams=[];
 for(const z of [-4,0,4]){
  beams.push([[-4.57,2.62,z],[-1.14,-.19,z+1.48],.72]);
  for(let i=-1;i<=1;i++){
   beams.push([[-4.57,2.62,z+i*.39],[-1.14,-.19,z+1.48+i*.39],.122]);
  }
 }
 root.add(windowLight(beams,'#ffe9ab',.092));
 master=root;return hallInstance();
}
