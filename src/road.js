import * as T from 'three';

// Each brick has its own crown and bevel. Build all the courses in one indexed mesh
// per stretch so a child can look along the joints without paying one draw call per stone.
export function roadBreak(start,end){
 return (start<7.7&&end>-.35)||(start<200.25&&end>195.85)||
        (start<243.2&&end>234.9)||(start<279.4&&end>270.1);
}

export function yellowBrickwork(south, length, centre, random, material){
 const points=[],normals=[],uv=[],colours=[],indices=[];
 const rows=52,step=length/rows,stone=new T.Color();
 const tint=['#f8cd77','#eabb68','#f9d58a','#f0c06e','#eab463','#ffda86'];
 function vertex(x,y,d,n,time,occlusion=1){
  points.push(x,y,south-d);normals.push(...n);uv.push((x+time)*.62,(d+time)*.62);colours.push(stone.r*occlusion,stone.g*occlusion,stone.b*occlusion);
 }
 function pos(u,d){return centre(d)+u*(1.77+.052*Math.sin(d*1.6))}
 for(let row=0;row<rows;row++){
  const start=south+step*row,end=start+step;
  if(roadBreak(start,end))continue;
  const edges=row%2?[-1,-.73,-.19,.30,.78,1]:[-1,-.49,-.02,.49,1];
  for(let j=1;j<edges.length-1;j++)edges[j]+=(random()-.5)*.06;
  for(let j=1;j<edges.length;j++){
   const left=edges[j-1]+.003,right=edges[j]-.003,d0=start+.007,d1=end-.007;
   const outside=[[left,d0],[right,d0],[right,d1],[left,d1]];
   const inset=[[left+.014,d0+.025],[right-.014,d0+.025],[right-.014,d1-.025],[left+.014,d1-.025]];
   const h=.066+.014*random(),tilt=(random()-.5)*.014,variation=random()*24;
   stone.set(tint[Math.floor(random()*tint.length)]);const first=points.length/3;
   for(const [u,d] of inset)vertex(pos(u,d),h+.024*(1-u*u)+u*tilt,d,[u===inset[0][0]?-.037:.037,1,d===inset[0][1]?.055:-.055],variation);
   // A worn, slightly convex centre catches the grazing highlights.
   const mid=(left+right)*.5,dMid=(d0+d1)*.5;
   vertex(pos(mid,dMid),h+.024*(1-mid*mid)+mid*tilt+.009+.003*Math.sin(variation),dMid,[0,1,0],variation);
   for(let k=0;k<4;k++)indices.push(first+k,first+(k+1)%4,first+4);
   for(let k=0;k<4;k++){
    const next=(k+1)%4,normal=[[0,.7,.7],[.7,.7,0],[0,.7,-.7],[-.7,.7,0]][k];
    const at=points.length/3;
    for(const [v,high] of [[outside[k],false],[outside[next],false],[inset[next],true],[inset[k],true]]){
     const [u,d]=v;vertex(pos(u,d),high?h+.024*(1-u*u)+u*tilt:.029,d,normal,variation,high?.92:.34);
    }indices.push(at,at+1,at+2,at,at+2,at+3);
   }
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',points,3],['normal',normals,3],['uv',uv,2],['color',colours,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(indices);const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;mesh.userData.chunkGeo=true;return mesh;
}
