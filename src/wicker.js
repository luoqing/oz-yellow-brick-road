// Open, flared willow basket. Each horizontal reed changes sides at every stake.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let weave;
export function wickerWalls(){
 if(!weave){
  const reeds=[];
  const lay=(points,segments,radius,hex)=>{
   const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,radius,5,false);
   const col=new T.Color(hex),colors=new Float32Array(geo.attributes.position.count*3);
   for(let i=0;i<colors.length;i+=3)col.toArray(colors,i);
   geo.setAttribute('color',new T.BufferAttribute(colors,3));reeds.push(geo);
  };
  for(const long of [true,false])for(const sign of [-1,1]){
   const count=long?16:14;
   const wall=(u,h,bulge)=>{const x=.413+.051*h,z=.341+.052*h,y=.083+.384*h;
    return long?new T.Vector3(u*x,y,sign*(z+bulge)):new T.Vector3(sign*(x+bulge),y,u*z)};
   for(let i=0;i<=count;i++){const u=2*i/count-1;lay([wall(u,0,0),wall(u,.5,0),wall(u,1,0)],2,.009,'#795539')}
   for(let row=0;row<15;row++){
    const h=(row+.65)/15,pts=[];
    for(let j=0;j<=count*2;j++)pts.push(wall(j/count-1,h,.011*Math.cos(j*Math.PI/2+row*Math.PI)));
    lay(pts,count*3,.0134,['#bc8b56','#a67948','#b18250','#c29463','#ad8153'][row%5]);
   }
  }
  const geometry=mergeGeometries(reeds);for(const r of reeds)r.dispose();
  weave=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.89}));
  weave.castShadow=weave.receiveShadow=true;
 }
 return weave.clone();
}
