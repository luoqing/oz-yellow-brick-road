import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let glaze,fountain,cup;
const flowTime={value:0};
export function fountainTime(t){flowTime.value=t}
export function porcelainGlaze(){
 if(glaze)return glaze;
 const path='assets/porcelain-peony.webp',map=new T.TextureLoader().load(typeof OFFLINE==='undefined'?path:OFFLINE[path]);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8;
 return glaze=new T.MeshPhysicalMaterial({map,roughness:.24,clearcoat:1,clearcoatRoughness:.15});
}
const cobalt=new T.MeshPhysicalMaterial({color:'#536d9c',roughness:.27,clearcoat:.9});
const pearl=new T.MeshPhysicalMaterial({color:'#f0e7d5',roughness:.22,clearcoat:1});
function turned(points){return new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),48)}
function part(root,geometry,material,x=0,y=0,z=0){const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
function bead(root,r,thickness,y,m){const o=part(root,new T.TorusGeometry(r,thickness,8,56),m,0,y,0);o.rotation.x=Math.PI/2}
function batch(root){
 const groups=new Map();
 for(const mesh of root.children){mesh.updateMatrix();const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);if(!groups.has(mesh.material))groups.set(mesh.material,[]);groups.get(mesh.material).push(geo);mesh.geometry.dispose()}
 root.clear();
 for(const [mat,geos] of groups){part(root,mergeGeometries(geos),mat);geos.forEach(g=>g.dispose())}
 return root;
}
export function porcelainCup(){
 if(!cup){
  cup=new T.Group();const p=porcelainGlaze();
  part(cup,turned([[0,.018],[.31,.018],[.373,.037],[.382,.063],[.34,.075],[.18,.047],[0,.043]]),p);
  part(cup,turned([[0,.066],[.122,.066],[.14,.104],[.172,.123],[.214,.172],[.256,.259],[.269,.346],[.264,.378],[.248,.38],[.242,.327],[.219,.231],[.155,.158],[.09,.143],[0,.141]]),p);
  bead(cup,.263,.009,.375,cobalt);bead(cup,.129,.009,.091,cobalt);
  const line=new T.CatmullRomCurve3([[.248,.32,0],[.341,.35,0],[.383,.303,0],[.343,.231,0],[.202,.164,0]].map(v=>new T.Vector3(...v)));
  part(cup,new T.TubeGeometry(line,22,.022,8,false),pearl);batch(cup);
 }
 return cup.clone();
}
export function porcelainFountain(){
 if(fountain)return fountain.clone();
 const root=new T.Group(),p=porcelainGlaze();
 const water=new T.MeshPhysicalMaterial({color:'#a3c9c2',roughness:.12,metalness:.13,clearcoat:1,transparent:true,opacity:.72,side:T.DoubleSide});
 water.onBeforeCompile=shader=>{
  shader.uniforms.waterClock=flowTime;
  shader.vertexShader='varying vec3 brook;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n brook=position;');
  shader.fragmentShader='varying vec3 brook;uniform float waterClock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=length(brook.xz);
   float rivulet=sin(52.*brook.y+7.*brook.x+waterClock*8.);
   float ripple=sin(41.*edge-waterClock*3.)*smoothstep(.69,.90,edge);
   outgoingLight+=vec3(.16,.19,.18)*pow(.5+.5*(brook.y>.46?rivulet:ripple),5.);
   #include <opaque_fragment>`);
 };
 part(root,turned([[0,0],[1.38,0],[1.51,.09],[1.50,.20],[1.39,.29],[1.37,.41],[1.44,.46],[1.41,.53],[1.29,.56],[1.19,.40],[.72,.29],[0,.29]]),p);
 bead(root,1.42,.022,.48,cobalt);
 const pool=new T.CircleGeometry(1.30,52);pool.rotateX(-Math.PI/2);part(root,pool,water,0,.435,0);
 part(root,turned([[.38,.28],[.42,.42],[.31,.56],[.20,.64],[.23,.90],[.31,1.07],[.25,1.13],[.14,1.21],[.13,1.60],[.19,1.67],[.067,1.89],[0,2.02]]),p);
 for(const [h,r] of [[1.03,.80],[1.57,.44]]){
  part(root,turned([[0,h-.19],[r*.37,h-.18],[r*.81,h-.06],[r,h+.01],[r*1.03,h+.072],[r*.97,h+.103],[r*.86,h+.046],[r*.39,h],[0,h]]),p);bead(root,r,.018,h+.08,cobalt);
  for(let j=0;j<12;j++){const a=2*Math.PI*j/12,dx=Math.cos(a),dz=Math.sin(a),bottom=h>1.4?1.09:.44;
   const line=new T.CatmullRomCurve3([[r*dx,h+.07,r*dz],[(r+.07)*dx,h+.028,(r+.07)*dz],[(r+.15)*dx,(h+bottom)/2,(r+.15)*dz],[(r+.168)*dx,bottom,(r+.168)*dz]].map(v=>new T.Vector3(...v)));
   part(root,new T.TubeGeometry(line,9,.008,5),water);
  }
 }
 batch(root);fountain=root;return root.clone();
}
