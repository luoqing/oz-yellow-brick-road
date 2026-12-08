// Bake a small cumulus volume once. Both the flight and valley overlook sample it in 3D.
import * as T from 'three';
import {ImprovedNoise} from 'three/examples/jsm/math/ImprovedNoise.js';

let material,box;
function cumulusField(){
 const nx=144,ny=56,nz=128,voxels=new Uint8Array(nx*ny*nz*2),noise=new ImprovedNoise();
 // Separate heads share a flatter cloud base, leaving breaks between banks.
 const heads=[
  [-.78,-.70,.28,.29,.47],[-.59,-.52,.18,.27,.64],[-.83,-.30,.26,.27,.50],
  [-.66,.13,.25,.31,.38],[-.50,.27,.16,.16,.40],[-.79,.62,.29,.24,.53],
  [.71,-.67,.34,.25,.57],[.46,-.54,.14,.18,.34],[.87,-.37,.27,.26,.43],
  [.71,-.06,.22,.22,.36],[.84,.31,.24,.31,.58],[.61,.53,.18,.22,.42],
  [-.43,-.57,.13,.14,.27],[-.52,-.74,.19,.14,.44],[-.59,.08,.13,.17,.41],
  [.51,-.36,.13,.15,.23],[.58,.05,.18,.13,.36],[.64,.38,.13,.18,.52]
 ];
 const smooth=T.MathUtils.smoothstep;
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
  const x=2*i/(nx-1)-1,z=2*k/(nz-1)-1;
  const local=heads.filter(([cx,cz,rx,rz])=>Math.abs(x-cx)<rx*1.45&&Math.abs(z-cz)<rz*1.45);
  if(!local.length)continue;
  for(let j=0;j<ny;j++){
   const y=2*j/(ny-1)-1;
   const large=noise.noise(x*6+4,y*2.4+2,z*7);
   const fold=noise.noise(x*14+8+large,y*5,z*17+large);
   const fine=noise.noise(x*37+fold,y*15+4,z*39+fold);
   const erosion=.32*large+.25*fold+.14*fine;
   let mass=0;
   for(const [cx,cz,rx,rz,h] of local){
    const level=(y+.15-h*.32)/(y<-.15+h*.32?h*.46:h);
    mass=Math.max(mass,1-Math.sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2+level*level)+erosion);
   }
   const border=1-smooth(Math.max(Math.abs(x),Math.abs(z)),.89,1);
   voxels[2*(i+nx*(j+ny*k))]=Math.round(255*smooth(mass,.035,.32)*border);
  }
 }
 // Sample optical depth toward the sun so one rising tower shades the next.
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const index=2*(i+nx*(j+ny*k));if(!voxels[index])continue;
  let shade=0;
  for(let s=1;s<=8;s++){
   const a=i-s,b=j+s,c=k+Math.round(s*.60);if(a<0||b>=ny||c>=nz)break;
   shade+=voxels[2*(a+nx*(b+ny*c))]/255;
  }
  voxels[index+1]=Math.round(255*(.12+.88*Math.exp(-.49*shade)));
 }
 const field=new T.Data3DTexture(voxels,nx,ny,nz);
 field.format=T.RGFormat;field.minFilter=field.magFilter=T.LinearFilter;field.unpackAlignment=1;field.needsUpdate=true;
 return field;
}

export function cloudBanks(){
 if(!material){
  material=new T.ShaderMaterial({glslVersion:T.GLSL3,transparent:true,depthWrite:false,depthTest:false,side:T.BackSide,
   uniforms:{field:{value:cumulusField()},time:{value:0}},
   vertexShader:`out vec3 eye;out vec3 pos;
    void main(){eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;pos=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`precision highp sampler3D;uniform sampler3D field;uniform float time;in vec3 eye;in vec3 pos;out vec4 outColor;
    void main(){
     vec3 dir=normalize(pos-eye),inv=1./(dir+vec3(.000001)),a=(-.5-eye)*inv,b=(.5-eye)*inv;
     vec3 lo=min(a,b),hi=max(a,b);float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(hi.x,min(hi.y,hi.z));
     if(end<=start)discard;
     float stride=(end-start)/52.;vec4 total=vec4(0.);
     for(int i=0;i<52;i++){
      vec3 pt=eye+dir*(start+(float(i)+.5)*stride);
      vec3 uvw=pt+.5;uvw.x+=.015*sin(time*.065+1.7*pt.z);uvw.z+=.012*sin(time*.051+2.*pt.y);
      vec2 ds=texture(field,uvw).rg;
      float alpha=1.-exp(-ds.x*stride*32.);
      vec3 tint=mix(vec3(.55,.66,.80),vec3(1.,.988,.951),smoothstep(.08,.82,ds.y));
      total.rgb+=(1.-total.a)*alpha*tint;total.a+=(1.-total.a)*alpha;if(total.a>.99)break;
     }
     if(total.a<.004)discard;outColor=vec4(total.rgb/max(.001,total.a),total.a);
    }`
  });box=new T.BoxGeometry();
 }
 const mesh=new T.Mesh(box,material);mesh.renderOrder=3;
 mesh.onBeforeRender=()=>{material.uniforms.time.value=performance.now()*.001};
 return mesh;
}
