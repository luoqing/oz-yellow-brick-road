// Walk-through emerald audience hall. Side aisles leave a clear route around the dais.
import * as T from 'three';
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
 const bronze=new T.MeshStandardMaterial({color:'#c6a469',metalness:.55,roughness:.38}),wood=scannedSurface('oak','#b29471'),velvet=scannedSurface('brocade','#366c56',1.6);
 velvet.side=T.DoubleSide;velvet.normalScale.setScalar(.17);
 const floor=deep.clone();floor.color.set('#78bf88');floor.roughness=.22;
 floor.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 slabPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslabPoint=position;');
  shader.fragmentShader='varying vec3 slabPoint;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   vec2 q=vec2((slabPoint.x+1.42)/2.75,(mod(slabPoint.z-.43*slabPoint.x+2.,4.)-2.)/.91);
   float r=length(q),a=atan(q.y,q.x);float edge=1.-smoothstep(.84,1.,r);
   float leads=smoothstep(.018,.085,abs(sin(a*7.))*r)*smoothstep(.012,.047,abs(r-.52));
   vec3 light=mix(vec3(.43,.69,.19),vec3(1.,.69,.29),.5+.5*sin(a*7.+r*9.));
   totalEmissiveRadiance+=edge*(.11+.91*leads)*light*(.23+diffuseColor.rgb*1.6);`);
 };deep.roughness=.24;pale.roughness=.31;
 function add(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);matrix.rotation.set(rx,ry,rz);matrix.updateMatrix();
  const copy=geo.index?geo.toNonIndexed():geo.clone();copy.applyMatrix4(matrix.matrix);
  if(!bins.has(mat))bins.set(mat,[]);bins.get(mat).push(copy);
 }
 function slab(mat,x,y,z,w,h,d){add(unit,mat,x,y,z,w,h,d)}
 function sweep(points,r,mat){
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),26,r,7,false);
  add(geo,mat);geo.dispose();
 }
 function lathe(profile){return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28)}
 const column=lathe([[.42,0],[.43,.10],[.34,.19],[.30,.29],[.25,.36],[.235,2.88],[.28,3.02],[.39,3.18],[.43,3.27]]);
 const collar=new T.CylinderGeometry(.355,.355,.048,28);
 for(const z of [-6,-2,2,6]){
  for(const side of [-1,1]){
   const x=side*4.1;add(column,green,x,0,z);
   for(const y of [.23,2.99,3.18])add(collar,bronze,x,y,z);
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
 const luminous=['#aded80','#309b63','#79dba8','#ebc275'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.86,roughness:.35,metalness:.1,side:T.DoubleSide}));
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
  }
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
 for(let j=0;j<3;j++)add(cylinder,j===2?pale:deep,0,.07+.13*j,-5.28,1.62-.19*j,.14,1.15-.10*j);
 slab(deep,0,2.82,-6.65,9.56,5.60,.24);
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
 const chair=lathe([[.54,0],[.54,.11],[.27,.18],[.26,.35],[.44,.42],[.53,.47]]);
 add(chair,bronze,0,.40,-5.26);slab(velvet,0,.90,-5.26,.96,.14,.66);slab(wood,0,1.38,-5.57,.98,1.05,.13);slab(velvet,0,1.41,-5.46,.81,.91,.09);
 const jewel=new T.OctahedronGeometry(1);add(jewel,green,0,2.03,-5.54,.27,.38,.13);
 for(const sign of [-1,1]){
  const cloth=new T.PlaneGeometry(1,1,26,36),p=cloth.attributes.position,uv=cloth.attributes.uv;
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i),t=uv.getY(i),knot=Math.exp(-((t-.34)**2)/.024),fold=Math.sin(8*Math.PI*u+.56*Math.sin(3*t));
   const inner=1.55+.63*knot-1.34*t*t,outer=2.93-.41*knot;
   const x=sign*(inner+u*(outer-inner));
   p.setXYZ(i,x,.12+t*(4.36+.60*(1-u)), -5.91+.12*fold*(1-.57*knot)+.22*Math.sin(Math.PI*t));
  }
  cloth.computeVertexNormals();add(cloth,velvet);cloth.dispose();
  sweep([[sign*2.40,1.49,-5.7],[sign*2.68,1.40,-5.59],[sign*2.98,1.58,-5.85]],.035,bronze);
 }
 cylinder.dispose();jewel.dispose();chair.dispose();column.dispose();edge.dispose();collar.dispose();unit.dispose();
 for(const [m,list] of bins){const g=mergeGeometries(list,false);list.forEach(x=>x.dispose());const mesh=new T.Mesh(g,m);mesh.receiveShadow=mesh.castShadow=true;root.add(mesh)}
 master=root;return hallInstance();
}
