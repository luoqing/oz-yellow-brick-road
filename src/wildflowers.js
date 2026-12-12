import * as T from 'three';
import {windMaterial} from './living-world.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const ink=c=>new T.Color(c);
const tau=Math.PI*2;
const skin=windMaterial(new T.MeshStandardMaterial({
 vertexColors:true,side:T.DoubleSide,roughness:.87,metalness:0
}),'wildflower');
const veinPath='assets/poppy-petal-veins.webp';
const veinMap=new T.TextureLoader().load(typeof OFFLINE==='undefined'?veinPath:OFFLINE[veinPath]);
const plantWind=skin.onBeforeCompile;
skin.onBeforeCompile=shader=>{
 plantWind(shader);shader.uniforms.plateVeins={value:veinMap};
 shader.vertexShader='attribute vec3 petalCoord;varying vec3 flowerUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n flowerUV=petalCoord;');
 shader.fragmentShader='uniform sampler2D plateVeins;varying vec3 flowerUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(flowerUV.z>.5){
   float u=flowerUV.x,t=flowerUV.y;
   float crease=u*18.+.43*sin(t*6.+u*8.)+.21*sin(t*15.-u*10.);
   float vein=pow(.5+.5*cos(crease*6.28318),9.);
   float finer=sin(u*142.+4.*sin(t*18.));
   float tissue=texture2D(plateVeins,vec2(u,t)).r;
   diffuseColor.rgb*=.72+.48*tissue-.105*vein+.031*finer;
   diffuseColor.rgb+=vec3(.044,.013,.002)*tissue*t;
  }
 `);
};
const pigment=skin.onBeforeCompile;
skin.onBeforeCompile=shader=>{pigment(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*(.20*flowerUV.z);\n#include <opaque_fragment>')};
skin.customProgramCacheKey=()=>'wildflower-paper';
const library=new Map();
const touch=window.matchMedia('(pointer:coarse)').matches;

// Each variety is rooted at (0,0,0). Detailed and distant versions share the same
// stem, petal insertion points, silhouette and orientation as the camera approaches.
function plant(species,variant,lod){
 const key=species+variant+lod;
 if(library.has(key))return library.get(key);
 const coords=[],colours=[],faces=[],paper=[];
 const vertex=(p,c,detail=[0,0,0])=>{paper.push(...detail);const i=coords.length/3;coords.push(p.x,p.y,p.z);colours.push(c.r,c.g,c.b);return i};
 function grid(rows,cols,sample){
  const base=coords.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [p,c,detail]=sample(j/rows,i/cols);vertex(p,c,detail);
   if(j&&i){const b=base+j*(cols+1)+i;faces.push(b-cols-2,b-1,b,b-cols-2,b,b-cols-1)}
  }
 }
 const stemBase=ink('#668445'),stemLight=ink('#91a467'),foliage=ink('#647b45');
 function stem(points,radius){
  const line=new T.CatmullRomCurve3(points),steps=lod===2?2:lod===1?4:9;
  const normals=line.computeFrenetFrames(steps,false);
  grid(steps,lod===0?6:3,(t,u)=>{
   const i=Math.round(t*steps),r=radius*(1-.43*t),a=u*tau;
   return [line.getPointAt(t).addScaledVector(normals.normals[i],r*Math.cos(a)).addScaledVector(normals.binormals[i],r*Math.sin(a)),stemBase.clone().lerp(stemLight,.35+.26*Math.cos(a))];
  });
 }
 function bulb(at,rx,ry,rz,colour,rot=0,segments=8){
  grid(lod===2?2:lod===1?3:5,lod===2?4:segments,(t,u)=>{
   const a=t*Math.PI,b=u*tau,y=ry*Math.cos(a),x=rx*Math.sin(a)*Math.cos(b);
   return [at.clone().add(v(x*Math.cos(rot)-y*Math.sin(rot),x*Math.sin(rot)+y*Math.cos(rot),rz*Math.sin(a)*Math.sin(b))),colour];
  });
 }
 const height=.63+variant*.057,bend=Math.sin(variant*2.6)*.058;
 const top=v(.058+bend,height,-.018),root=v(0,0,0);
 stem([root,v(-.019,height*.35,.015),v(bend,height*.69,-.021),top],.0047);
 // Lobed leaves wrap the stalk in alternating directions; the raised midrib makes
 // the blade readable edge-on. Poppy leaves have deeply cut margins.
 for(let j=0;j<(lod===2?3:6);j++){
  const a=j*2.39+variant,h=.06+.061*j,start=v(-.009,h,.003);
  const dir=v(Math.sin(a),0,Math.cos(a)),across=v(Math.cos(a),0,-Math.sin(a));
  grid([12,6,2][lod],lod===2?1:2,(t,u)=>{
   const w=(species==='poppy'?.036:.021)*Math.sin(t*Math.PI)**.72*(.39+.61*Math.abs(Math.cos(t*Math.PI*3.6)));
   const p=start.clone().addScaledVector(dir,t*(.18-.009*j)).addScaledVector(across,(u*2-1)*w);
   p.y+=.07*Math.sin(t*Math.PI)+t*.06+.009*(1-Math.abs(2*u-1))*Math.sin(t*Math.PI);
   return [p,foliage.clone().lerp(stemLight,.19+.27*(1-Math.abs(2*u-1)))];
  });
 }
 if(species==='poppy'){
  if(lod!==2){
   const tip=v(-.103-bend,.46+variant*.034,.052);
   stem([v(-.004,.24,0),v(-.068,.41,.026),tip.clone().add(v(.025,.081,0)),tip],.0032);
   bulb(tip.clone().add(v(-.003,-.020,0)),.017,.031,.016,ink('#859153'),-.44);
  }
  const tilt=.35+variant*.27,orient=new T.Euler(tilt,variant*1.62,.16*Math.sin(variant+1),'YXZ');
  const head=p=>p.applyEuler(orient).add(top);
  const red=ink(['#f04a24','#ea3221','#f55c2c'][variant]),edge=ink(['#ff8661','#fe6147','#ff9870'][variant]),base=ink('#53292e');
  // Two opposite outer petals spread low. The inner pair rises and curls around
  // the ovary. At no distance do we substitute a solid cap or a horizontal plane.
  for(let k=0;k<4;k++){
   const inner=k>=2,axis=(k%2)*Math.PI+(inner?Math.PI*.5+.19:0)+variant*.37;
   const rows=[12,5,2][lod],cols=[34,11,4][lod];
   grid(rows,cols,(t,u)=>{
    const side=u*2-1,theta=axis+side*((inner?.76:.84)+.36*t);
    const pleat=Math.sin(u*6.8*Math.PI+k*.81+.59*t),vein=Math.cos(u*16*Math.PI+1.6*t+k);
    const radius=.008+(inner?.069:.093)*Math.sin(t*Math.PI*.52)**1.26*(1-.19*side*side)
     +t*t*(.0042*pleat+.0028*vein);
    const rim=.008*Math.cos(u*3.2*Math.PI+k)+.004*pleat;
    const y=.002+(inner?.070:.044)*Math.sin(t*1.64)+t*t*(rim+.010*side)
     +.006*Math.sin(t*Math.PI)*(1-side*side);
    const p=head(v(radius*Math.cos(theta),y,radius*Math.sin(theta)));
    const shade=red.clone().lerp(edge,.18+.35*t+.14*pleat).lerp(base,Math.max(0,1-t*3.8)**1.2);
    shade.multiplyScalar((inner?.95:1.035)*(.91+.105*Math.sin(u*8.8*Math.PI+.7*t+k)+.035*vein));
    return [p,shade,[u,t,1]];
   });
  }
  const olive=ink('#89905b'),anther=ink('#393032');
  bulb(head(v(0,.018,0)),.014,.014,.014,olive);
  if(lod<2){
   const n=lod===0?29:11;
   for(let j=0;j<n;j++){
    const a=j*tau/n,r=.016+.005*(j%2),h=.020+.006*Math.sin(j*2.4);
    const p=head(v(r*Math.cos(a),h,r*Math.sin(a)));
    const foot=head(v(r*.54*Math.cos(a),.004,r*.54*Math.sin(a)));
    const tangent=v(-Math.sin(a)*.0013,0,Math.cos(a)*.0013);
    const b=vertex(foot,anther);vertex(p.clone().sub(tangent),anther);vertex(p.clone().add(tangent),anther);faces.push(b,b+1,b+2);
    bulb(p,.0024,.0036,.0023,anther,-.24,4);
   }
   for(let j=0;j<8;j++){const a=j*tau/8,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-dir.z,0,dir.x);
    const b=vertex(head(v(0,.033,0)),ink('#695c47'));
    vertex(head(dir.clone().multiplyScalar(.013).addScaledVector(side,-.002).add(v(0,.027,0))),ink('#7e6c53'));
    vertex(head(dir.clone().multiplyScalar(.013).addScaledVector(side,.002).add(v(0,.027,0))),ink('#7e6c53'));faces.push(b,b+1,b+2);
   }
  }
 }else{
  // A spike of nodding, five-lobed bells has a hollow throat from every angle.
  const blue=ink(variant===2?'#b387c3':'#596db8'),rim=ink(variant===2?'#f1bddf':'#a8bafa');
  for(let j=0;j<(lod===2?4:7);j++){
   const a=j*2.39+variant,y=height-.21+j*.029,off=.034+.020*Math.sin(j);
   const base=v(bend+.035,y,-.013),lip=base.clone().add(v(off*Math.cos(a),.012,off*Math.sin(a)));
   if(lod<2)stem([base,lip.clone().add(v(0,.012,0)),lip],.0016);
   grid([4,3,2][lod],[14,10,6][lod],(t,u)=>{
    const theta=tau*u,scallop=Math.cos(5*theta);
    const r=.004+.017*t**.72+.008*t*t*scallop;
    const p=lip.clone().add(v(r*Math.cos(theta)+.020*t*Math.cos(a),-.046*t+.006*t*t*scallop,r*Math.sin(theta)+.020*t*Math.sin(a)));
    return [p,blue.clone().lerp(rim,.12+.38*t+.15*scallop)];
   });
  }
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('petalCoord',new T.Float32BufferAttribute(paper,3));mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));mesh.setAttribute('color',new T.Float32BufferAttribute(colours,3));mesh.setIndex(faces);
 mesh.computeVertexNormals();mesh.computeBoundingSphere();library.set(key,mesh);return mesh;
}

export class FlowerBeds{
 constructor(){this.cells=new Map();this.perches=[]}
 add(species,variant,x,y,z,scale,yaw){
  if(species==='poppy'){
   const dx=(.058+.058*Math.sin(variant*2.6))*scale,dz=-.018*scale;
   this.perches.push({x:x+dx*Math.cos(yaw)+dz*Math.sin(yaw),y:y+(.665+variant*.057)*scale,flex:.13*(.665+variant*.057),z:z-dx*Math.sin(yaw)+dz*Math.cos(yaw)});
  }
  const cellX=Math.floor(x/7)*7+3.5,cellZ=Math.floor(z/7)*7+3.5,key=cellX+','+cellZ;
  if(!this.cells.has(key))this.cells.set(key,{x:cellX,z:cellZ,varieties:new Map()});
  const cell=this.cells.get(key),id=species+variant;
  if(!cell.varieties.has(id))cell.varieties.set(id,{species,variant,instances:[]});
  const o=new T.Object3D();o.position.set(x-cellX,y,z-cellZ);o.rotation.y=yaw;o.scale.setScalar(scale);o.updateMatrix();
  cell.varieties.get(id).instances.push(o.matrix);
 }
 install(root){
  for(const cell of this.cells.values()){
   const lod=new T.LOD();lod.position.set(cell.x,0,cell.z);root.add(lod);
   for(let level=0;level<3;level++){
    const group=new T.Group();
    for(const {species,variant,instances} of cell.varieties.values()){
     const object=new T.InstancedMesh(plant(species,variant,level),skin,instances.length);
     instances.forEach((matrix,i)=>object.setMatrixAt(i,matrix));
     object.castShadow=level===0;object.receiveShadow=true;group.add(object);
    }
    lod.addLevel(group,(touch?[0,3.75,9]:[0,5.2,12])[level],.09);
   }
   lod.addLevel(new T.Group(),touch?31:42,.08);
  }
 }
}
