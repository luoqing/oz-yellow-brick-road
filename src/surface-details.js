import * as T from 'three';

const stamps=new Map();
export function numberedBrick(group,index){
 if(!stamps.has(index)){
  const c=document.createElement('canvas');c.width=256;c.height=146;
  const g=c.getContext('2d');g.font='bold 96px Georgia';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='rgba(110,69,30,.88)';g.fillText(index,128,80);g.fillStyle='#ffefb8';g.fillText(index,127,77);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  stamps.set(index,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 }
 const mark=new T.Mesh(new T.PlaneGeometry(.64,.40),stamps.get(index));mark.rotation.x=-Math.PI/2;mark.userData.privateGeo=true;group.add(mark);
}
const skins=new Map();
export function weatherTin(skin){
 skin.traverse(o=>{
  if(!o.isMesh||!['tin','joint','edge','copper'].includes(o.material.name))return;
  const name=o.material.name,key=name+(/face|nose/i.test(o.name)?'-face':'');
  if(!skins.has(key)){
   const m=o.material.clone();m.metalness=.69;m.roughness=.36;
   m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 wearPoint; varying vec3 localWear;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalWear=wearPoint;');
    s.fragmentShader='varying vec3 localWear;\nfloat hashWear(vec3 p){return fract(sin(dot(p,vec3(12.987,37.1,78.43)))*4375.32);}\nfloat grainWear(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hashWear(a),hashWear(a+vec3(1,0,0)),f.x),mix(hashWear(a+vec3(0,1,0)),hashWear(a+vec3(1,1,0)),f.x),f.y),mix(mix(hashWear(a+vec3(0,0,1)),hashWear(a+vec3(1,0,1)),f.x),mix(hashWear(a+vec3(0,1,1)),hashWear(a+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 p=localWear;float n=.65*grainWear(p*5.)+.25*grainWear(p*16.)+.10*grainWear(p*58.);
     float seam=pow(abs(2.*p.y-1.),2.9);
     float rivet=0.;for(int j=0;j<5;j++){float h=.18+.16*float(j);rivet=max(rivet,1.-smoothstep(.02,.095,length((p.xy-vec2(.5,h))*vec2(1.3,1.))));}
     float rust=smoothstep(.64,.80,n+.31*seam+.22*rivet+${name==='joint'?'.13':'0.'})*${key.endsWith('-face')?'.22':name==='edge'?'.37':'1.'};
     diffuseColor.rgb=mix(diffuseColor.rgb*(.92+.16*n),mix(vec3(.11,.037,.016),vec3(.36,.126,.041),grainWear(p*31.)),rust);`);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.93,rust);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-.96*rust;');
   };m.customProgramCacheKey=()=>key;skins.set(key,m);
  }
  if(!o.geometry.attributes.wearPoint){const g=o.geometry,p=g.attributes.position;g.computeBoundingBox();
   const size=g.boundingBox.getSize(new T.Vector3()),lo=g.boundingBox.min,pts=[];
   for(let i=0;i<p.count;i++)pts.push((p.getX(i)-lo.x)/Math.max(.001,size.x),(p.getY(i)-lo.y)/Math.max(.001,size.y),(p.getZ(i)-lo.z)/Math.max(.001,size.z));
   g.setAttribute('wearPoint',new T.Float32BufferAttribute(pts,3));
  }
  o.material=skins.get(key);
 });
}
let skyReflection,roomReflection;
export function windowGlass(open){
 skyReflection??=new T.TextureLoader().load(worldMedia.cumulus);skyReflection.colorSpace=T.SRGBColorSpace;
 if(open){
  const path='assets/bedroom-reflection.webp';
  roomReflection??=new T.TextureLoader().load(typeof OFFLINE==='undefined'?path:OFFLINE[path]);
  roomReflection.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({color:'#d8e7e3',side:T.DoubleSide,transparent:true,depthWrite:false});
  m.forceSinglePass=true;m.userData.lamplight={value:0};
  m.onBeforeCompile=shader=>{
   shader.uniforms.uLamplight=m.userData.lamplight;shader.uniforms.roomView={value:roomReflection};shader.uniforms.skyView={value:skyReflection};
   shader.vertexShader='varying vec3 panePos; varying vec3 paneNormal; varying vec2 paneUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    panePos=(modelMatrix*vec4(position,1.)).xyz;paneNormal=normalize(mat3(modelMatrix)*normal);paneUv=uv;`);
   shader.fragmentShader='uniform float uLamplight;uniform sampler2D roomView,skyView;varying vec3 panePos,paneNormal;varying vec2 paneUv;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 viewDir=normalize(panePos-cameraPosition);
    vec3 rolled=normalize(paneNormal+vec3(.008*sin(12.*paneUv.y+paneUv.x),.010*sin(10.*paneUv.x+3.*paneUv.y),.005*cos(paneUv.y*8.)));
    vec3 r=reflect(viewDir,rolled);
    vec2 st=vec2(.5+atan(r.z,r.x)/6.283185,.5+asin(clamp(r.y,-1.,1.))/3.141593);
    vec3 reflected=gl_FrontFacing?texture2D(skyView,st).rgb:texture2D(roomView,st).rgb;
    vec2 edge=min(paneUv,1.-paneUv);float rim=1.-smoothstep(.002,.017,min(edge.x,edge.y));
    float angle=pow(1.-abs(dot(viewDir,rolled)),2.6);
    float bright=smoothstep(.28,.9,dot(reflected,vec3(.21,.72,.07)));
    outgoingLight=reflected*1.13+vec3(.045,.070,.073)+rim*vec3(.17,.19,.17);
    float lit=uLamplight*(gl_FrontFacing?1.:0.)*(.5+.5*(1.-paneUv.y));
    outgoingLight=mix(outgoingLight,vec3(1.25,.57,.17),.72*lit);
    diffuseColor.a=.235+.46*lit+.37*angle+.16*bright+.14*rim;
    #include <opaque_fragment>`);
  };m.customProgramCacheKey=()=>'farm-blown-glass';return m;
 }
 const mat=new T.MeshStandardMaterial({color:'#44564f',roughness:.18,metalness:.16});
 mat.onBeforeCompile=s=>{
  s.uniforms.ozGlassSky={value:skyReflection};
  s.fragmentShader='uniform sampler2D ozGlassSky;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 reflection=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec2 st=vec2(atan(reflection.z,reflection.x)/6.28318+.5,asin(clamp(reflection.y,-1.,1.))/3.14159+.5);
   vec3 reflected=texture2D(ozGlassSky,st).rgb;
   float treeLine=.04+.09*sin(reflection.x*16.)+.045*cos(reflection.z*31.);
   reflected=mix(vec3(.036,.066,.040),reflected,smoothstep(treeLine-.09,treeLine+.14,reflection.y));
   float glancing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight=mix(outgoingLight,reflected,.47+.42*glancing);
   diffuseColor.a=min(1.,diffuseColor.a+.26*glancing);
   #include <opaque_fragment>`);
 };mat.customProgramCacheKey=()=>'window-reflection';return mat;
}
export function paintedWood(mat){
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 grain=texture2D(map,vMapUv).rgb;float y=dot(grain,vec3(.27,.58,.15));
  diffuseColor.rgb=diffuse*mix(vec3(.57,.55,.50),vec3(.94,.95,.88),smoothstep(.045,.72,y));
 `)};
 mat.customProgramCacheKey=()=>'painted-clapboard';
 if(mat.normalMap)mat.normalScale.set(.29,.32);return mat;
}
