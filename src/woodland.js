import * as T from 'three';

// Sweep a tapered, fluted cross-section along a crooked limb. The bark follows the grain.
export function oldOak(random) {
 const limbs={p:[],uv:[],i:[]}, sprays={p:[],uv:[],i:[]};
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 function limb(points,radii){
  const curve=new T.CatmullRomCurve3(points),steps=(points.length-1)*4,sides=10;
  const frame=curve.computeFrenetFrames(steps,false),first=limbs.p.length/3;
  for(let j=0;j<=steps;j++){
   const t=j/steps,center=curve.getPointAt(t),at=t*(radii.length-1),a=Math.floor(at);
   const radius=T.MathUtils.lerp(radii[a],radii[Math.min(a+1,radii.length-1)],at-a);
   for(let k=0;k<=sides;k++){
    const angle=k*2*Math.PI/sides,groove=radius*(1+.095*Math.cos(5*angle+.7*t));
    const p=center.clone().addScaledVector(frame.normals[j],Math.cos(angle)*groove).addScaledVector(frame.binormals[j],Math.sin(angle)*groove);
    limbs.p.push(p.x,p.y,p.z);limbs.uv.push(k/sides*Math.max(.32,radii[0]*3),t*curve.getLength()*.48);
    if(k&&j){const n=first+j*(sides+1)+k;limbs.i.push(n-sides-2,n-1,n,n-sides-2,n,n-sides-1)}
   }
  }
 }
 function leaves(p,angle){
  const w=.62+random()*.46,tilt=random()*.92-.20,b=sprays.p.length/3;
  for(let j=0;j<3;j++)for(let k=0;k<3;k++){
   const u=k/2,t=j/2,wide=(u-.5)*w,along=(t-.45)*w*1.3;
   sprays.p.push(p.x+wide*Math.cos(angle)-along*Math.sin(angle),p.y+along*tilt+.10*Math.sin(Math.PI*t)-.12*(2*u-1)**2,p.z+wide*Math.sin(angle)+along*Math.cos(angle));sprays.uv.push(u,t);
   if(j&&k){const n=b+j*3+k;sprays.i.push(n-4,n-1,n,n-4,n,n-3)}
  }
 }
 const base=v(0,-.19,0),fork=v(.52,2.13,.12),ridge=v(.96,3.43,-.24);
 limb([base,v(-.15,.44,.10),v(.12,1.37,.04),fork,ridge,v(.77,4.33,.1)],[.65,.47,.38,.33,.22,.08]);
 for(let i=0;i<8;i++){const a=i*.786+.26*random(),dx=Math.cos(a),dz=Math.sin(a);
  limb([v(.02,.58,.02),v(.47*dx,.20,.47*dz),v(dx*.91,.047,dz*.91),v(dx*1.6,-.07,dz*1.6)],[.25,.25,.14,.016]);}
 for(let j=0;j<11;j++){
  const a=j*2.399+random()*.45,reach=1.48+1.32*random(),h=3.6+j*.14+.35*random(),dir=v(Math.cos(a),0,Math.sin(a));
  const start=j%3===0?fork:ridge,elbow=start.clone().addScaledVector(dir,.86);elbow.y+=.35;
  const end=dir.clone().multiplyScalar(reach).add(v(.80,h,0)),bend=elbow.clone().lerp(end,.61);bend.y-=.18;
  limb([start,elbow,bend,end],[.20,.15,.10,.055]);
  for(let k=0;k<5;k++){
   const angle=a+(k-2)*.73+.23*random(),dir2=v(Math.cos(angle),0,Math.sin(angle));
   const joint=bend.clone().lerp(end,.35+.60*random()),tip=joint.clone().addScaledVector(dir2,.66+random()*.72);tip.y+=.28+.48*random();
   const knee=joint.clone().lerp(tip,.55);knee.y+=.14;limb([joint,knee,tip],[.065,.036,.009]);
   for(let m=0;m<14;m++){
    const off=random()*Math.PI*2,r=Math.sqrt(random())*.87;
    leaves(tip.clone().add(v(r*Math.cos(off),.22-.23*r+.31*(random()-.5),r*Math.sin(off))),off+random());
   }
  }
 }
 function geometry(data){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));g.setIndex(data.i);g.computeVertexNormals();return g;}
 return {wood:geometry(limbs),leaves:geometry(sprays)};
}

export function fernGeometry(random){
 const p=[],colors=[];
 for(let f=0;f<9;f++){
  const a=f*2.399+.36*random(),dx=Math.cos(a),dz=Math.sin(a),s=.60+.40*random();
  const point=t=>new T.Vector3(dx*s*t, s*(1.7*t-1.36*t*t),dz*s*t);
  function triangle(a,b,c,tone){for(const q of [a,b,c]){p.push(q.x,q.y,q.z);colors.push(tone.r,tone.g,tone.b)}}
  for(let j=1;j<13;j++){
   const t=j/14,base=point(t),next=point(t+1/14),width=s*(.020+.142*Math.sin(Math.PI*t)**.68)*(1-.46*t);
   const vein=new T.Color('#88a752'),green=new T.Color().setHSL(.227+.03*t,.40,.23+.12*t);
   for(const side of [-1,1]){
    const mid=base.clone().lerp(next,.43),tip=next.clone();mid.x-=side*dz*width*.75;mid.z+=side*dx*width*.75;mid.y+=width*.21;
    tip.x-=side*dz*width;tip.z+=side*dx*width;tip.addScaledVector(new T.Vector3(dx,0,dz),.044);
    triangle(base,mid,tip,green);triangle(base,tip,next,vein);
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
