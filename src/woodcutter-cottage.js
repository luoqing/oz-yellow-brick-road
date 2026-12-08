// The forest plate shows a smith's round workshop with a standing-seam roof and a lean-to woodpile.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import {scannedSurface} from './scanned-surfaces.js';
export function woodcutterCottage(){
 const group=new T.Group(),bins=new Map(),box=new T.BoxGeometry(),peg=new T.CylinderGeometry(1,1,1,10);
 const stone=scannedSurface('stone'),lime=scannedSurface('lime','#faf0d6'),oak=scannedSurface('oak','#f4e0c5');
 const metal=scannedSurface('metal','#c8d5dc'),seams=new T.MeshStandardMaterial({color:'#697270',metalness:.48,roughness:.51});
 const dark=new T.MeshStandardMaterial({color:'#594b3d',roughness:.79}),brass=new T.MeshStandardMaterial({color:'#cda16b',roughness:.38,metalness:.52});
 const lamp=new T.MeshStandardMaterial({color:'#edc88a',emissive:'#ffc878',emissiveIntensity:.76,roughness:.34});
 const cutPath='assets/firewood-cut.webp';
 const cutMap=new T.TextureLoader().load(typeof OFFLINE==='undefined'?cutPath:OFFLINE[cutPath]);cutMap.colorSpace=T.SRGBColorSpace;
 const rings=new T.MeshStandardMaterial({map:cutMap,roughness:.94});
 const cutFace=new T.CircleGeometry(1,10);
 const materialLeaf=new T.MeshStandardMaterial({color:'#7a8d52',side:T.DoubleSide,roughness:.91});
 const set=new T.Object3D();
 function add(g,m,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  set.position.set(x,y,z);set.scale.set(w,h,d);set.rotation.set(rx,ry,rz);set.updateMatrix();
  const copy=g.index?g.toNonIndexed():g.clone();copy.applyMatrix4(set.matrix);
  if(!bins.has(m))bins.set(m,[]);bins.get(m).push(copy);
 }
 function beam(a,b,r,m){
  const va=new T.Vector3(...a),vb=new T.Vector3(...b),v=vb.clone().sub(va),mid=va.lerp(vb,.5);
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));
  add(peg,m,mid.x,mid.y,mid.z,r,v.length(),r,e.x,e.y,e.z);
 }
 // A rounded rectangular plan keeps the arched joinery flush with the front wall.
 const rim=[];
 for(const [cx,cz,start] of [[1.01,.69,0],[-1.01,.69,90],[-1.01,-.69,180],[1.01,-.69,270]]){
  for(let j=0;j<=5;j++){const a=(start+j*18)*Math.PI/180;rim.push([cx+.55*Math.cos(a),cz+.55*Math.sin(a)])}
 }
 function shell(rows,m){
  const p=[],uv=[];let distance=0;
  for(let j=0;j<rim.length;j++){
   const a=rim[j],b=rim[(j+1)%rim.length],width=Math.hypot(a[0]-b[0],a[1]-b[1]);
   for(let k=1;k<rows.length;k++){
    const emit=(point,row,u)=>{p.push(point[0]*row[1],row[0],point[1]*row[1]);uv.push(u/1.72,row[0]/1.72)};
    const lo=rows[k-1],hi=rows[k];emit(a,lo,distance);emit(a,hi,distance);emit(b,lo,distance+width);
    emit(b,lo,distance+width);emit(a,hi,distance);emit(b,hi,distance+width);
   }
   distance+=width;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m);g.dispose();
 }
 shell([[-.17,1.015],[.16,1.02],[.24,1],[2.04,1]],stone);
 const roof=[[2.01,1.16],[2.09,1.17],[2.27,1.04],[2.54,.88],[2.96,.71],[3.21,.55],[3.31,.38],[3.34,.012]];
 shell(roof,metal);
 for(let j=0;j<rim.length;j++){
  const a=rim[j],b=rim[(j+1)%rim.length],w=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(1,Math.round(w/.39));
  for(let i=0;i<n;i++){
   const t=i/n,x=T.MathUtils.lerp(a[0],b[0],t),z=T.MathUtils.lerp(a[1],b[1],t);
   const pts=roof.slice(1,-1).map(([y,k])=>[x*(k+.004),y+.014,z*(k+.004)]);
   for(let k=1;k<pts.length;k++)beam(pts[k-1],pts[k],.014,seams);
  }
 }
 function archShape(r,spring,feet=0){
  const s=new T.Shape();s.moveTo(-r,feet);s.lineTo(r,feet);s.lineTo(r,spring);s.absarc(0,spring,r,0,Math.PI,false);s.lineTo(-r,feet);return s;
 }
 function archFront(x,y,z,r,spring,m,depth){
  const g=new T.ExtrudeGeometry(archShape(r,spring),{depth,bevelEnabled:false,curveSegments:20});
  add(g,m,x,y,z);g.dispose();
 }
 function curvedBead(x,y,z,r,spring,thick,m){
  const pts=[[-r,0],[-r,spring]];for(let j=1;j<=20;j++){const a=Math.PI*(1-j/20);pts.push([r*Math.cos(a),spring+r*Math.sin(a)])}
  pts.push([r,0]);for(let i=1;i<pts.length;i++)beam([x+pts[i-1][0],y+pts[i-1][1],z],[x+pts[i][0],y+pts[i][1],z],thick,m);
 }
 function windowAt(x,y,z,r,spring){
  archFront(x,y,z,r+.059,spring,dark,.040);archFront(x,y+.018,z+.04,r,spring-.02,lamp,.016);
  // Each diamond lead terminates inside the arched reveal.
  for(const slope of [-1.36,1.36])for(let intercept=-r*1.4;intercept<=spring+2.4*r;intercept+=.165){
   let first,last;
   for(let n=0;n<=80;n++){
    const dx=r*(n/40-1),dy=intercept+slope*dx;
    if(dy<.018||dy>spring+Math.sqrt(Math.max(0,r*r-dx*dx)))continue;
    last=[x+dx,y+dy,z+.065];if(!first)first=last;
   }
   if(first&&first!==last)beam(first,last,.0085,dark);
  }
  curvedBead(x,y,z+.08,r+.024,spring,.030,oak);
  add(box,stone,x,y-.037,z+.038,2*r+.21,.10,.22);
 }
 // Timber planks share an upright grain in the cut arched door.
 const doorX=.44;
 archFront(doorX,.04,1.237,.44,1.06,lime,.103);archFront(doorX,.07,1.346,.366,1.015,oak,.043);
 curvedBead(doorX,.066,1.397,.374,1.015,.043,dark);
 for(let j=-3;j<=3;j++){
  const x=j*.093,top=1.01+Math.sqrt(.355**2-x*x);
  add(box,dark,doorX+x,.076+top/2,1.391,.008,top,.009);
 }
 const torus=new T.TorusGeometry(1,.12,7,28);
 add(torus,brass,doorX,1.12,1.405,.112,.112,.09);add(peg,brass,doorX+.237,.69,1.418,.03,.068,.03,Math.PI/2);
 windowAt(-.60,.73,1.244,.285,.36);
 // The upper window rises from the roof surface with a curved sheet-metal hood.
 archFront(-.31,2.57,.59,.39,.24,metal,.32);archFront(-.31,2.53,.91,.353,.27,lime,.045);
 windowAt(-.31,2.55,.964,.222,.213);curvedBead(-.31,2.55,.971,.37,.257,.032,seams);
 const chimneyX=.86,chimneyZ=-.45;
 add(peg,metal,chimneyX,3.23,chimneyZ,.167,1.59,.167);
 for(const h of [2.71,3.32,3.83,4.02])add(peg,seams,chimneyX,h,chimneyZ,.185,.047,.185);
 add(peg,dark,chimneyX,3.987,chimneyZ,.158,.046,.158);
 for(const sign of [-1,1])add(peg,seams,chimneyX+sign*.124,4.105,chimneyZ,.013,.20,.013);
 const hood=new T.ConeGeometry(.241,.215,24);add(hood,metal,chimneyX,4.24,chimneyZ);hood.dispose();
 add(box,oak,1.075,1.47,1.32,.062,.071,.265);add(box,lamp,1.075,1.30,1.45,.11,.18,.10);
 for(const sign of [-1,1]){add(box,dark,1.075,1.30+sign*.104,1.45,.157,.035,.142);add(box,dark,1.075+sign*.06,1.30,1.505,.013,.19,.013)}
 // A sloping lean-to carries short, split lengths of firewood on the left.
 add(box,metal,-1.92,1.48,.24,1.25,.087,1.68,0,0,.29);
 for(const z of [-.52,.95]){beam([-2.44,.02,z],[-2.43,1.34,z],.047,oak);beam([-2.43,1.29,z],[-1.42,1.62,z],.045,oak)}
 let state=428;const random=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
 for(let row=0;row<5;row++)for(let j=0;j<Math.max(2,6-row%2-Math.max(0,row-2));j++){
  const x=-2.38+j*.145+(row%2)*.065,y=.13+row*.123,z=.82+random()*.075,r=.074+random()*.015;
  beam([x-.026,y,-.18],[x,y,z],r,oak);add(cutFace,rings,x,y,z+.007,r*.955,r*.925,1,0,0,random()*6.28);
 }
 const leaf=new T.Shape();leaf.moveTo(0,-.085);leaf.quadraticCurveTo(-.072,0,-.053,.061);leaf.lineTo(0,.042);leaf.lineTo(.051,.065);leaf.quadraticCurveTo(.071,-.01,0,-.085);
 const blade=new T.ShapeGeometry(leaf,3);
 for(let i=0;i<12;i++){
  let last=[-1.10+i*.072,2.13,1.42];const n=3+Math.floor(random()*8);
  for(let j=0;j<n;j++){
   const next=[last[0]+(random()-.44)*.092,last[1]-.062,last[2]-.020];
   beam(last,next,.0055,dark);const sign=j%2?1:-1;
   add(blade,materialLeaf,next[0]+sign*.035,next[1],next[2]+.018,.8,.8,.8,.25,sign*.40,sign*.65);last=next;
  }
 }
 cutFace.dispose();blade.dispose();torus.dispose();box.dispose();peg.dispose();
 for(const [m,list] of bins){const merged=mergeGeometries(list,false);list.forEach(g=>g.dispose());const mesh=new T.Mesh(merged,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)}
 return group;
}
