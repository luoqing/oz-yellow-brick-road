import * as T from 'three';
import {scannedSurface} from './scanned-surfaces.js';

let quilt,linen,lace;
export function cloth(printed=false){
 if(printed){
  if(!quilt){const map=new T.TextureLoader().load(worldMedia.kansasQuilt);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   quilt=new T.MeshStandardMaterial({map,normalMap:scannedSurface('linen','#fff4d9',3).normalMap,normalScale:new T.Vector2(.25,.25),roughness:.97,side:T.DoubleSide})}
  return quilt;
 }
 if(linen)return linen;
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#f0e3d0';ctx.fillRect(0,0,128,128);
 for(let i=0;i<128;i++){ctx.fillStyle=i%3?'rgba(255,255,255,.14)':'rgba(84,63,40,.07)';ctx.fillRect(i,0,1,128);ctx.fillStyle='rgba(115,89,67,.05)';ctx.fillRect(0,i,128,1)}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(4,3);tex.anisotropy=4;
 return linen=new T.MeshStandardMaterial({map:tex,normalMap:scannedSurface('linen','#fff4d9',3).normalMap,normalScale:new T.Vector2(.19,.19),roughness:.94,side:T.DoubleSide});
}
export function cushion(){
 // Two sewn faces share a flat hem. The stuffing thins out before the corners.
 const positions=[],uvs=[],indices=[],cols=52,rows=34;
 for(const face of [1,-1]){
  const base=positions.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=2*i/cols-1,v=2*j/rows-1;
   const rim=Math.min((1-Math.abs(u))*.66,(1-Math.abs(v))*.33);
   const crown=Math.tanh(Math.max(0,rim-.025)*19);
   const rumple=.018*Math.cos(11*u+3*v)*Math.exp(-30*rim)+.013*Math.sin(7*v+2*u);
   const puckers=.014*Math.cos(21*u+6*v)*Math.exp(-9*rim)*crown;
   const x=.65*u*(1-.052*v*v)+.017*Math.sin(2*v);
   const z=.33*v*(1-.065*u*u)+.012*Math.sin(3*u);
   const y=face*(.002+.118*crown*(1-.16*Math.cos(u*3+.4)*Math.cos(v*2))+.008*Math.exp(-((rim-.021)**2)/.00005))+rumple+puckers;
   positions.push(x,y,z);uvs.push(i/cols,j/rows);
   if(i<cols&&j<rows){const a=base+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
    if(face>0)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c)}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
// Length past the mattress is measured along a circular shoulder and then down its side.
const quarter=Math.PI/2;
function bend(over,radius){const angle=Math.min(quarter,over/radius);return [radius*Math.sin(angle),radius*(1-Math.cos(angle))+Math.max(0,over-radius*quarter)]}
function drape(u,v){
 const x=(u-.5)*2.61,z=-.67+2.29*v+.034*Math.cos(x*3.8)*(1-v)**4;
 const side=Math.max(0,Math.abs(x)-.755),foot=Math.max(0,z-.985);
 const [sx,sy]=bend(side,.098),[fz,fy]=bend(foot,.147);
 const edge=Math.min(1,side/.44),end=Math.min(1,foot/.49);
 const fold=Math.sin(9*z+2.6*x+.7*Math.sin(3*z))+.42*Math.cos(14.8*z+3*x);
 const corner=side*foot, ease=1-Math.exp(-10*side);
 const px=Math.sign(x)*(Math.min(.755,Math.abs(x))+sx+ease*(.028+.040*edge*fold)+.19*corner);
 const pz=Math.min(z,.985)+fz+end*(.030*Math.sin(8.3*x)+.014*Math.cos(13*x))+.25*corner;
 const swell=.035*Math.exp(-((x+.23)**2/.20+(z+.21)**2/.22))+.017*Math.sin(4*x+2*z)*Math.cos(2.7*z);
 const relief=.006*Math.sin(u*8*Math.PI)**2*Math.sin(v*8*Math.PI)**2;
 return [px,.833-Math.hypot(sy,fy)+swell+relief+edge*.020*fold+.020*Math.sin(x*5.3)*end,pz];
}
export function coverlet(){
 const geo=new T.PlaneGeometry(1,1,100,90),p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){const u=uv.getX(i),v=1-uv.getY(i);p.setXYZ(i,...drape(u,v))}
 geo.computeVertexNormals();return geo;
}
function laceMaterial(){
 if(lace)return lace;const c=document.createElement('canvas');c.width=128;c.height=80;const g=c.getContext('2d');g.strokeStyle='#e5d8bc';g.lineWidth=3;g.lineCap='round';
 function thread(fn){g.beginPath();fn();g.stroke()}
 for(let x=-32;x<160;x+=16){thread(()=>{g.moveTo(x,0);g.lineTo(x+16,28);g.lineTo(x,49);g.lineTo(x-16,28);g.closePath()})}
 for(let x=-64;x<192;x+=32){for(let k=0;k<6;k++){const a=k*Math.PI/3;g.save();g.translate(x+16,34);g.rotate(a);thread(()=>g.ellipse(0,8,3,8,0,0,Math.PI*2));g.restore()}
  thread(()=>{g.moveTo(x,40);g.bezierCurveTo(x+5,74,x+27,74,x+32,40)})}
 for(let i=1;i<6;i+=2)thread(()=>{g.moveTo(0,i);g.lineTo(128,i)});
 const tex=new T.CanvasTexture(c);tex.wrapS=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 return lace=new T.MeshStandardMaterial({map:tex,alphaTest:.36,side:T.DoubleSide,roughness:1});
}
export function quiltEdge(bed){
 const paths=[u=>drape(0,u),u=>drape(u,1),u=>drape(1,1-u)];
 for(const path of paths){const g=new T.PlaneGeometry(1,1,96,4),p=g.attributes.position,uv=g.attributes.uv;let distance=0,prev=null;
  const lengths=[];for(let col=0;col<=96;col++){const q=new T.Vector3(...path(col/96));if(prev)distance+=q.distanceTo(prev);lengths.push(distance);prev=q}
  for(let i=0;i<p.count;i++){const u=uv.getX(i),t=1-uv.getY(i),[x,y,z]=path(u);
   p.setXYZ(i,x+.006*Math.sign(x)*(1+t),y+.004-.079*t,z+.006*t);uv.setXY(i,lengths[i%97]*5.4,1-t)}
  g.computeVertexNormals();const hem=new T.Mesh(g,laceMaterial());hem.receiveShadow=true;bed.add(hem);
 }
}
