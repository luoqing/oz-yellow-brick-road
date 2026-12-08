import * as T from 'three';

function botanicalMesh() {
 const positions=[],colors=[],indices=[],uv=[];
 function vertex(p,c,u=0,v=0){positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);uv.push(u,v);return positions.length/3-1}
 function blade(base,tip,width,bend,color) {
  const dir=tip.clone().sub(base),side=new T.Vector3(-dir.z,0,dir.x).normalize().multiplyScalar(width);
  const mid=base.clone().lerp(tip,.47);mid.y+=bend;
  const v=vertex(base,color,.5,0);
  vertex(mid.clone().add(side),color.clone().multiplyScalar(.91),0,.48);
  const rib=mid.clone();rib.y+=width*.22;vertex(rib,color.clone().multiplyScalar(1.06),.5,.48);
  vertex(mid.clone().sub(side),color,1,.48);vertex(tip,color,.5,1);
  indices.push(v,v+1,v+2,v,v+2,v+3,v+1,v+4,v+2,v+2,v+4,v+3);
 }
 function finish(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g}
 return {blade,vertex,indices,finish};
}
const v=(x,y,z)=>new T.Vector3(x,y,z);
export function leafyBough(random){
 const g=botanicalMesh();
 for(let j=0;j<19;j++){
  const yaw=j*2.4+random()*.7,extent=.47+random()*.64,level=random()*.54-.19;
  const dir=v(Math.cos(yaw),0,Math.sin(yaw)),side=v(-dir.z,0,dir.x);
  const start=v(0,-.14,0),end=dir.clone().multiplyScalar(extent);end.y=level+.21;
  g.blade(start,end,.012,.12,new T.Color('#766540'));
  for(let k=0;k<12;k++){
   const t=.15+k*.073,base=start.clone().lerp(end,t);base.y+=Math.sin(t*Math.PI)*.12;
   const tip=base.clone().addScaledVector(dir,.09+random()*.14).addScaledVector(side,(k%2?1:-1)*(.13+random()*.18));
   tip.y+=.05+(random()-.5)*.18;
   const tint=new T.Color().setHSL(.18+random()*.045,.36+random()*.23,.19+random()*.18,T.SRGBColorSpace);
   g.blade(base,tip,.045+random()*.036,.035,tint);
  }
 }
 return g.finish();
}
export function cornPlant(){
 const g=botanicalMesh(), color=new T.Color('#82924a');
 for(let i=0;i<11;i++){const a=i*2.39,h=.16+i*.115,reach=.55*(1-i*.055),base=v(0,h,0),tip=v(Math.cos(a)*reach,h+.16,Math.sin(a)*reach);
  g.blade(base,tip,.065+.05*Math.sin(i*.28),.20,color.clone().multiplyScalar(.78+i*.055));}
 g.blade(v(0,0,0),v(.018,1.75,.028),.025,0,new T.Color('#b4a45a'));
 for(let i=0;i<9;i++){const a=i*2.4;g.blade(v(0,1.49,0),v(Math.cos(a)*.145,1.81+.11*Math.sin(i),Math.sin(a)*.145),.012,.045,new T.Color('#e9c579'))}
 return g.finish();
}
export function cherrySpray(){
 const g=botanicalMesh();
 for(let j=0;j<16;j++){
  const a=j*2.399,r=.19+.58*Math.sqrt(j/16),x=r*Math.cos(a),z=r*Math.sin(a),y=.24*Math.sin(j*1.26);
  const local=v(x,y,z),axis=v(Math.cos(a),.34,Math.sin(a));
  const tip=local.clone().addScaledVector(axis,.20);g.blade(local,tip,.038,.042,new T.Color(j%2?'#8b9866':'#a5a567'));
  const ivory=new T.Color(j%4?'#ffefe1':'#facaca');
  for(let k=0;k<5;k++){
   const angle=k*Math.PI*2/5+j,dx=Math.cos(angle),dz=Math.sin(angle),w=.062;
   const base=g.vertex(v(x,y,z),new T.Color('#aa5d6b'));
   g.vertex(v(x+.07*dx-w*dz,y+.024,z+.07*dz+w*dx),ivory);
   g.vertex(v(x+.14*dx,y+.042+.025*Math.sin(j),z+.14*dz),ivory);
   g.vertex(v(x+.07*dx+w*dz,y+.024,z+.07*dz-w*dx),ivory);
   g.indices.push(base,base+2,base+1,base,base+3,base+2);
  }
 }
 return g.finish();
}
export function skyline(){
 const line=worldMedia.ridgeLine,points=[],uv=[],tri=[],rows=9;
 for(let i=0;i<=line.length;i++){
  const u=i/line.length,angle=u*2*Math.PI+.8,top=line[i%line.length];
  for(let j=0;j<rows;j++){
   const f=j/(rows-1),elevation=top+(.53-top)*f,r=91-10*f+1.6*Math.sin(angle*19+f*4)*f;
   points.push(r*Math.cos(angle),r*Math.tan((.5-elevation)*Math.PI)*.46,r*Math.sin(angle));
   uv.push(u,1-(elevation-.30)/.23);
   if(i&&j){const b=i*rows+j;tri.push(b,b-1,b-rows,b-rows,b-1,b-rows-1)}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri);
 const map=new T.TextureLoader().load(worldMedia.ridgePhoto);map.colorSpace=T.SRGBColorSpace;
 const distant=new T.MeshBasicMaterial({map,side:T.DoubleSide,fog:false});
 const clarity={value:0};distant.userData.clarity=clarity;
 distant.onBeforeCompile=s=>{s.uniforms.uRidgeClarity=clarity;s.fragmentShader='uniform float uRidgeClarity;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  float luma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
  vec3 ridge=mix(vec3(luma),diffuseColor.rgb,.86)*vec3(1.11,1.05,.96);
  float foothill=1.-smoothstep(.025,.46,vMapUv.y);
  diffuseColor.rgb=max(vec3(.015),(ridge-vec3(.024,.026,.029))*(1.06+.06*foothill));
  // Remove the pale blue daylight already present in the mountain photo.
  // Broad shadows open toward the sky; small neighbouring texels retain the rock grain.
  vec3 hazy=diffuseColor.rgb;
  vec3 air=vec3(.33,.42,.50);
  float transmission=mix(.94,.62,smoothstep(.035,.30,luma));
  vec3 clear=max(vec3(.012),(ridge-air*(1.-transmission))/transmission);
  vec2 spacing=vec2(.0025,.012);
  vec3 local=(texture2D(map,vMapUv+spacing).rgb+texture2D(map,vMapUv-spacing).rgb)*.5;
  clear+=.34*(diffuseColor.rgb-mix(vec3(dot(local,vec3(.2126,.7152,.0722))),local,.86)*vec3(1.11,1.05,.96)+vec3(.02));
  clear=max(vec3(.019,.024,.021),clear)*vec3(1.035,1.055,.981);
  diffuseColor.rgb=mix(hazy,clear,uRidgeClarity);

 `)};
 return new T.Mesh(geo,distant);
}
