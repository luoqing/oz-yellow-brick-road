import * as T from 'three';

// Thin shafts of scattered light shared by every window, in the room's own
// coordinates. The tapered sides fade at grazing angles and stop at opaque props.
export function windowLight(openings, tint, density){
 const p=[],uv=[],indices=[],segments=20;
 for(const [a,b,r] of openings){
  const origin=new T.Vector3(...a),axis=new T.Vector3(...b).sub(origin);
  const width=new T.Vector3().crossVectors(axis,new T.Vector3(0,1,0)).normalize();
  const height=new T.Vector3().crossVectors(width,axis).normalize();
  const first=p.length/3;
  for(let j=0;j<segments;j++){
   const angle=2*Math.PI*j/segments;
   const rim=width.clone().multiplyScalar(Math.cos(angle)).addScaledVector(height,Math.sin(angle));
   for(const t of [0,1]){
    const point=origin.clone().addScaledVector(axis,t).addScaledVector(rim,r*(1+.24*t));
    p.push(...point.toArray());uv.push(0,t);
   }
   const i=first+j*2,k=first+(j+1)%segments*2;
   indices.push(i,k,i+1,k,k+1,i+1);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(tint)},density:{value:density}},
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 n,v;varying float t;
   void main(){vec4 pos=modelViewMatrix*vec4(position,1.);
    t=uv.y;n=normalMatrix*normal;v=-pos.xyz;gl_Position=projectionMatrix*pos;}`,
  fragmentShader:`varying vec3 n,v;varying float t;uniform vec3 tint;uniform float density;
   void main(){float angle=dot(normalize(v),normalize(n));
    float softness=angle*angle*smoothstep(0.,.09,t)*(1.-smoothstep(.18,1.,t));
    gl_FragColor=vec4(tint,density*softness*smoothstep(.04,.56,length(v)));
    #include <colorspace_fragment>
   }`
 });
 mat.forceSinglePass=true;
 return new T.Mesh(geo,mat);
}
