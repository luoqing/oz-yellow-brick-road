import * as T from 'three';

const surfaces=new Map();
export function scannedSurface(key,color='#ffffff',repeat=1){
 const id=[key,color,repeat].join('/');
 if(surfaces.has(id))return surfaces.get(id);
 function load(suffix){
  const path='assets/woodland-'+key+suffix+'.webp';
  const map=new T.TextureLoader().load(typeof OFFLINE==='undefined'?path:OFFLINE[path]);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(repeat);map.anisotropy=8;return map;
 }
 const map=load('');map.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshStandardMaterial({color,map,normalMap:load('-n'),roughness:key==='metal'?.52:.91,metalness:key==='metal'?.34:0});
 material.normalScale.setScalar(key==='lime'||key==='linen'?.46:.78);
 if(key==='metal'){
  material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float patina=dot(diffuseColor.rgb,vec3(.21,.71,.08));
   diffuseColor.rgb=mix(vec3(.085,.102,.109),vec3(.42,.44,.43),smoothstep(.018,.19,patina));`)};
  material.customProgramCacheKey=()=>'aged-tin';
 }
 surfaces.set(id,material);return material;
}
