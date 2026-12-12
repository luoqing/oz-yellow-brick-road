import * as T from 'three';

const surfaces=new Map(),images=new Map();
const undercoat={floor:'#865f43',stone:'#bcb3a0',clay:'#964f35',wood:'#9c7451',oak:'#936443'};
function surfaceImage(path,key,normal){
 if(images.has(path))return images.get(path);
 // A failed or slow image must not turn the whole terrain black. Keep a
 // valid texel for both the material and any ground shaders sharing its map.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
 const ctx=canvas.getContext('2d');ctx.fillStyle=normal?'#8080ff':undercoat[key]||'#d4cdc0';ctx.fillRect(0,0,1,1);
 const url=typeof OFFLINE==='undefined'?path:OFFLINE[path];
 const entry={image:canvas,users:[]};images.set(path,entry);
 const fetchImage=attempt=>new T.ImageLoader().load(url,image=>{
  entry.image=image;
  for(const map of entry.users){map.image=image;map.needsUpdate=true}
  entry.users.length=0;
 },undefined,()=>{
  if(attempt<3&&typeof OFFLINE==='undefined')setTimeout(()=>fetchImage(attempt+1),400*3**attempt);
  else console.warn('材质加载失败，保留底色',path);
 });
 fetchImage(0);return entry;
}
export function scannedSurface(key,color='#ffffff',repeat=1){
 const id=[key,color,repeat].join('/');
 if(surfaces.has(id))return surfaces.get(id);
 function load(suffix){
  const path='assets/woodland-'+key+suffix+'.webp';
  const entry=surfaceImage(path,key,!!suffix);
  const map=new T.Texture(entry.image);map.needsUpdate=true;
  if(entry.image.width===1)entry.users.push(map);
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
