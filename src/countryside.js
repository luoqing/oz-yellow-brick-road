import * as T from 'three';
import {windMaterial,riverSurface,homesteadWindpump,clothSails} from './living-world.js';
import {hearthFire} from './hearth.js';
import {oldOak,fernGeometry} from './woodland.js';
import {FlowerBeds} from './wildflowers.js';
import {valleyHeight,valleyWeight,rescueMargin,flowering,valleyGround} from './flower-valley.js';
import {yellowBrickwork,roadBreak} from './road.js';
import {porcelainFountain,porcelainGlaze,fountainTime} from './porcelain.js';
import {palaceHall} from './palace-hall.js';
import {scannedSurface} from './scanned-surfaces.js';
import {landmark,emeraldCitadel} from './architecture.js';
import {leafyBough,cornPlant,grainTuft,cherrySpray,skyline} from './botany.js';

const length = 28;
const touch=window.matchMedia('(pointer:coarse)').matches;
const clamp = T.MathUtils.clamp;
const sky = new T.Color('#c9dddc');
export const stopDistance = (chapter, step) => chapter===5&&step===1 ? 488 : chapter===4&&step===1 ? 430 : chapter===4&&step===2 ? 433 : chapter===1&&step===0 ? 86 : chapter===0&&step===0 ? 4.2 : chapter===0&&step===1 ? 5.6 : chapter===2 ? [194.5,233,233.5,266][step] : 5 + chapter * 96 + step * 20;
export const roadX = d => 2.75 * Math.sin(d * .075) + 1.05 * Math.sin(d * .119);
const zone = d => d < 32 ? 'farm' : d < 126 ? 'orchard' : d < 192 ? 'wood' : d < 283 ? 'gorge' : d < 380 ? 'poppy' : d < 414 ? 'city' : d < 468 ? 'west' : d < 570 ? 'city' : d < 660 ? 'china' : 'orchard';
function seed(n) { let state = (n ^ 13945) >>> 0; return () => ((state = (Math.imul(state,1664525)+1013904223)>>>0) / 4294967296); }
const citadels=[[18.2,103,3.6],[23,417,7.2],[23,437,4.1],[23,529,6.6]];
// Both crossings retain dry abutments while the channel swings around its gravel bars.
function creekBend(x){
 const curve=1.67*Math.sin(.42*x)+3.42*Math.sin(.152*x)-.89*Math.sin(.76*x);
 return curve*T.MathUtils.smoothstep(Math.abs(x+1),.35,3.1)*(.16+.84*T.MathUtils.smoothstep(Math.abs(x-5.2),.4,3.1));
}
function creekWidth(x,side){
 return 4.18+.53*Math.sin(.47*x+side*.7)+.46*Math.sin(.26*x-1.6*side);
}
export function creekDistance(x,d){const offset=d-(d>259?274:239)-creekBend(x);return Math.abs(offset)*4.1/creekWidth(x,Math.sign(offset))}
function ridge(x,d) {
 // The kitchen was built on a graded terrace. Feather the cutting into the hillside.
 const kitchen=(1-T.MathUtils.smoothstep(Math.abs(x-11),4,7.4))*
  (1-T.MathUtils.smoothstep(Math.min(Math.abs(d-434),Math.abs(d-462)),5.4,9.1));
 const edge = Math.max(0, Math.abs(x) - 8);
 const hill = Math.min(edge,26) * (.18 + .065*Math.sin(d*.067+x*.073)) + .42*Math.sin(x*.23+d*.105)*Math.min(1,edge/5);
 const crossStream=d>221&&d<286?creekDistance(x,d):100;
 const water=Math.max(0,1-crossStream/4.1);
 const chasm=1-T.MathUtils.smoothstep(Math.abs(d-198),1.0,2.3);
 let base=hill+distantRelief(x,d)-water*2.2-3.6*chasm;
 for(const [cx,cd,h] of citadels){
  if(Math.abs(d-cd)>19||Math.abs(x-cx)>21)continue;
  const r=Math.hypot(Math.max(0,Math.abs(x-cx)-5.5)*.9,Math.max(0,Math.abs(d-cd)-4.8));
  // Grade the hillside back from the fixed brick courses.
  const verge=T.MathUtils.smoothstep(Math.abs(x-roadX(d)),4.6,9.1);
  const weight=1-T.MathUtils.smoothstep(r,0,9.5+1.3*Math.sin(d*.39+x*.23));
  base=T.MathUtils.lerp(base,h,weight*verge);
 }
 // City streets and their front yards share one gently graded terrace.
 const streetLength=Math.max(
  T.MathUtils.smoothstep(d,385,392)*(1-T.MathUtils.smoothstep(d,420,427)),
  T.MathUtils.smoothstep(d,469,476)*(1-T.MathUtils.smoothstep(d,672,679))
 );
 const streetWidth=1-T.MathUtils.smoothstep(Math.abs(x-roadX(d)),9.8,16);
 base*=1-streetLength*streetWidth;
 base*=1-kitchen;
 if(crossStream<13.8&&Math.abs(x)>4){
  const carve=T.MathUtils.smoothstep(Math.abs(x),4,12)*(1-T.MathUtils.smoothstep(crossStream,2.3,13.8));
  base=T.MathUtils.lerp(base,-1.8+Math.min(1,crossStream/4.6)**1.5*2.50+.10*Math.max(0,crossStream-4.6),carve);
 }
 const w=valleyWeight(d);return w?T.MathUtils.lerp(base,valleyHeight(x,d,roadX(d)),w):base;
}
function terrainHeight(x,d){return ridge(x,d);}
const palettes = {
 farm:['#a9ae68','#bdc880','#8a9f59'],orchard:['#87ad66','#acc981','#659450'],
 wood:['#659057','#86a261','#537858'],gorge:['#85a986','#adc599','#738d7a'],
 poppy:['#92ae69','#bbbc7c','#899754'],west:['#c5b57c','#cbaa6f','#a69963'],
 city:['#97ad84','#c2bf93','#a3b080'],china:['#a4b589','#dac795','#a7bf8d']
};
const geometry={
 block:new T.BoxGeometry(),round:new T.SphereGeometry(1,12,8),stone:new T.IcosahedronGeometry(1,0),
 crown:new T.IcosahedronGeometry(1,1),mast:new T.CylinderGeometry(.46,.52,1,8),
 taper:new T.ConeGeometry(.52,1,12),brick:new T.CylinderGeometry(.54,.56,1,4,1,false,Math.PI/4)
};
// Uneven, smooth crown silhouettes retain their volume on every side.
const vertices=geometry.crown.attributes.position;
for(let i=0;i<vertices.count;i++){let x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);const n=1+.10*Math.sin(x*7+y*3)*Math.cos(z*5-y*4);vertices.setXYZ(i,x*n,y*n,z*n)}
geometry.crown.computeVertexNormals();
const normals=geometry.crown.attributes.normal;
for(let i=0;i<vertices.count;i++){const n=new T.Vector3().fromBufferAttribute(vertices,i).normalize();normals.setXYZ(i,n.x,n.y,n.z)}
const fabric=new T.MeshStandardMaterial({color:'#ffffff',roughness:.88});
const leaf=new T.MeshStandardMaterial({color:'#ffffff',roughness:.89});
const bark=new T.MeshStandardMaterial({color:'#ffffff',roughness:.93});
const ceramic=new T.MeshStandardMaterial({color:'#ffffff',roughness:.26,metalness:.10});
const grassMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
const meadowMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
const loadSurface = key => {const t=new T.TextureLoader().load(worldMedia[key]);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
const stoneMaterial=new T.MeshStandardMaterial({map:loadSurface('stoneSurface'),roughness:.88});
bark.map=loadSurface('timber');meadowMat.map=loadSurface('meadowSurface');
geometry.bough=leafyBough(seed(943));
geometry.grain=grainTuft(seed(742));geometry.corn=cornPlant();geometry.spray=new T.PlaneGeometry(1,1);
const foliage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
const needles=new T.MeshStandardMaterial({map:loadSurface('firSpray'),side:T.DoubleSide,alphaTest:.32,roughness:.86});
const pathMaterial=new T.MeshStandardMaterial({map:loadSurface('oldPavers'),normalMap:loadSurface('paverNormal'),roughness:.80});
pathMaterial.normalMap.colorSpace=T.NoColorSpace;pathMaterial.normalScale.set(.68,.68);
bark.map=loadSurface('treeRind');meadowMat.map=loadSurface('realMeadow');
function scannedGeometry(name){
 const d=worldMedia[name],g=new T.BufferGeometry();
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 for(const [key,attr,size] of [['p','position',3],['n','normal',3],['uv','uv',2]])g.setAttribute(attr,new T.BufferAttribute(new Float32Array(bytes(d[key])),size));
 g.setIndex(new T.BufferAttribute(d.wide?new Uint32Array(bytes(d.i)):new Uint16Array(bytes(d.i)),1));return g;
}
for(const name of ['wildTree0','wildTree2','meadowGrass','meadowHerb','woodDaisy'])geometry[name]=scannedGeometry(name);
function plantSkin(key,cutout=false){const map=loadSurface(key);map.flipY=false;return new T.MeshStandardMaterial({map,roughness:.88,side:T.DoubleSide,alphaTest:cutout?.35:0})}
const treeSkins=[plantSkin('treeBranch'),null,plantSkin('treeRind')];
const grassSkin=plantSkin('grass_medium_01',true),daisySkin=plantSkin('flower_ursinia',true);
const sprigGeometry=new T.BufferGeometry(),sprigPoints=[],sprigUV=[],sprigIndices=[],sprigRand=seed(121);
for(const [x,y,z] of worldMedia.sprigCenters){
 const theta=sprigRand()*Math.PI*2,w=.27+.12*sprigRand(),tilt=.18+.78*sprigRand(),n=sprigPoints.length/3;
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const u=col/2,v=row/2,h=(v-.5)*w*1.4,side=(u-.5)*w*1.45,depth=h*tilt+.04*Math.sin(u*Math.PI);
  sprigPoints.push(x+side*Math.cos(theta)-depth*Math.sin(theta),y+h*(1-tilt)+.03*Math.sin(v*Math.PI),z+side*Math.sin(theta)+depth*Math.cos(theta));sprigUV.push(u,v);
  if(row&&col){let b=n+row*3+col;sprigIndices.push(b,b-1,b-3,b-3,b-1,b-4)}
 }}
sprigGeometry.setAttribute('position',new T.Float32BufferAttribute(sprigPoints,3));sprigGeometry.setAttribute('uv',new T.Float32BufferAttribute(sprigUV,2));sprigGeometry.setIndex(sprigIndices);sprigGeometry.computeVertexNormals();
geometry.wildTree1=sprigGeometry;treeSkins[1]=new T.MeshStandardMaterial({map:loadSurface('leafSprig'),alphaTest:.35,side:T.DoubleSide,roughness:.88});
function facadeMaterial(key,normal){
 const map=loadSurface(key),normalMap=loadSurface(normal);normalMap.colorSpace=T.NoColorSpace;
 return new T.MeshStandardMaterial({map,normalMap,roughness:.84,normalScale:new T.Vector2(.50,.50)});
}
const lapSiding=facadeMaterial('clapboard','clapboardN'),roofTiles=facadeMaterial('roofSlate','roofSlateN'),foundation=facadeMaterial('fieldstone','fieldstoneN');
const domeProfile=[];for(let i=0;i<=18;i++){const a=i*Math.PI/36;domeProfile.push(new T.Vector2(Math.cos(a),Math.sin(a)))}
geometry.dome=new T.LatheGeometry(domeProfile,48);
for(let i=0;i<geometry.dome.attributes.uv.count;i++){const uv=geometry.dome.attributes.uv;uv.setXY(i,uv.getX(i)*5,uv.getY(i)*1.4)}
const matrix=new T.Object3D();
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const pack=(m,g)=>m.uuid+g.uuid;
// Continuous shoulders and ridges share coordinates with the walked terrain.
function distantRelief(x,d) {
 const verge=Math.abs(x),w=T.MathUtils.smoothstep(verge,23,76);
 const fold=Math.sin(d*.035+x*.048+1.05*Math.sin(d*.018))+.58*Math.cos(d*.070-x*.029)+.29*Math.sin(x*.13+d*.086);
 return w*(4.7+2.8*fold)+Math.max(0,verge-50)*(.084+.026*Math.sin(d*.018-x*.028));

}
const riverSky=loadSurface('cumulus');
const petals=windMaterial(foliage.clone(),'flower');
for(const mat of [grassSkin,daisySkin,foliage])windMaterial(mat,'plant');
windMaterial(treeSkins[1],'canopy');windMaterial(needles,'canopy');
windMaterial(grassMat,'blades');
geometry.pebble=new T.SphereGeometry(1,8,5);
geometry.rock=new T.SphereGeometry(1,16,12);
const rockPos=geometry.rock.attributes.position;
for(let i=0;i<rockPos.count;i++){
 const x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i),s=1+.14*Math.sin(x*5+y*2.1)*Math.cos(y*4.8+z*4.3)+.065*Math.sin(z*8+x*4);
 rockPos.setXYZ(i,x*s,y*s*.86,z*s);
}
geometry.rock.computeVertexNormals();
const rockSkin=facadeMaterial('rockFace','fieldstoneN');
rockSkin.normalScale.setScalar(.25);
rockSkin.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float grey=dot(diffuseColor.rgb,vec3(.22,.70,.08));
  diffuseColor.rgb=mix(vec3(.105,.126,.12),vec3(.52,.54,.47),smoothstep(.012,.37,grey));`);
};

const oak=oldOak(seed(713));
geometry.oakWood=oak.wood;geometry.oakLeaves=oak.leaves;geometry.fern=fernGeometry(seed(492));
const oakBark=new T.MeshStandardMaterial({map:bark.map,normalMap:scannedSurface('birch').normalMap,normalScale:new T.Vector2(.31,.31),roughness:.92,side:T.DoubleSide});
const marble=new T.MeshStandardMaterial({color:'#fff7e6',roughness:.29,metalness:.08});
const paving=facadeMaterial('streetStone','paverNormal');paving.roughness=.49;paving.normalScale.set(.24,.24);
const inlayPath='assets/porcelain-inlay.webp';
const cobaltMap=new T.TextureLoader().load(typeof OFFLINE==='undefined'?inlayPath:OFFLINE[inlayPath]);
cobaltMap.colorSpace=T.SRGBColorSpace;cobaltMap.wrapS=cobaltMap.wrapT=T.RepeatWrapping;cobaltMap.anisotropy=8;
const chinaStreet=new T.MeshPhysicalMaterial({color:'#fff6ee',map:cobaltMap,roughness:.33,clearcoat:.78,clearcoatRoughness:.23,
 normalMap:scannedSurface('marble').normalMap,normalScale:new T.Vector2(.13,.13)});
const footpath=new T.MeshStandardMaterial({color:'#c19c79',map:loadSurface('stoneSurface'),roughness:.97});
const ochreStone=new T.MeshStandardMaterial({map:loadSurface('stoneSurface'),roughness:.79,vertexColors:true});
const cobbleMat=facadeMaterial('oldPavers','paverNormal');
const mould=new T.Shape();
mould.moveTo(-.39,-.32);mould.lineTo(.38,-.32);mould.quadraticCurveTo(.46,-.32,.46,-.23);
mould.lineTo(.46,.22);mould.quadraticCurveTo(.46,.32,.34,.32);mould.lineTo(-.36,.32);
mould.quadraticCurveTo(-.46,.32,-.46,.23);mould.lineTo(-.46,-.24);mould.quadraticCurveTo(-.46,-.32,-.39,-.32);
geometry.urn=new T.LatheGeometry([[.39,0],[.34,.12],[.55,.31],[.60,.56],[.48,.73],[.31,.89],[.37,.94],[.32,1.],[.25,.93]].map(([r,h])=>new T.Vector2(r,h)),16);
geometry.blossoms=cherrySpray();
geometry.sett=new T.ExtrudeGeometry(mould,{depth:.08,bevelSize:.035,bevelThickness:.025,bevelSegments:1,curveSegments:2});
geometry.sett.rotateX(-Math.PI/2);
const forestFloor=scannedSurface('floor','#ede3cf'),mossRock=scannedSurface('moss','#c3c4a5'),cottageStone=scannedSurface('stone');
mossRock.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float luma=dot(diffuseColor.rgb,vec3(.23,.68,.09));
  diffuseColor.rgb=mix(vec3(.085,.100,.076),vec3(.40,.432,.304),smoothstep(.008,.21,luma));`);
};
const riverStone=mossRock.clone();
riverStone.map=rockSkin.map;
riverStone.normalScale.setScalar(.44);
riverStone.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float grain=dot(diffuseColor.rgb,vec3(.23,.68,.09));
  vec3 siltstone=mix(vec3(.072,.094,.108),vec3(.50,.508,.429),smoothstep(.012,.26,grain));
  float mottling=texture2D(map,vMapUv*3.4).g;
  float facing=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
  float lichen=smoothstep(.24,.91,facing)*smoothstep(.025,.32,mottling);
  diffuseColor.rgb=mix(siltstone,siltstone*vec3(.66,.88,.46),lichen*.86)*(.91+mottling*.33);`);
};
// The low sun catches the crowns. The retaining joints stay dark and rough.
ochreStone.normalMap=cottageStone.normalMap;ochreStone.normalScale.setScalar(.54);
ochreStone.roughness=.52;
ochreStone.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float flake=texture2D(map,mat2(1.86,.42,-.42,1.86)*vMapUv).g;
  diffuseColor.rgb=diffuseColor.rgb*(.91+.27*flake)+vColor.rgb*.055;
 `).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  roughnessFactor=clamp(roughnessFactor+.32*(flake-.42),.36,.78);
 `);
};
footpath.normalMap=forestFloor.normalMap;footpath.normalScale.setScalar(.48);
for(const soil of [forestFloor,footpath]){
 soil.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float grit=texture2D(map,vMapUv*2.71).g;
   float verge=abs(vMapUv.x)+.084*(grit-.31)+.021*sin(vMapUv.y*4.);
   float wear=1.-smoothstep(.044,.16,abs(verge-.29));
   diffuseColor.rgb*=.90+.25*grit+.13*wear;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.123,.158,.064),.38*smoothstep(.42,.73,verge));
  `);
 };
}
meadowMat.normalMap=mossRock.normalMap;meadowMat.normalScale.setScalar(.28);
const poppyGround=valleyGround(meadowMat,forestFloor.map,rockSkin.map);
// Keep the tin woodman's workshop in one clearing along the forest road.
function cottageClearance(x,d){
 const dx=Math.max(0,Math.abs(x+8.6)-2.25),dz=Math.max(0,Math.abs(d-155)-2.6);
 return Math.hypot(dx,dz);
}
function chunk(index){
 const root=new T.Group(), bins=new Map(), rand=seed(index);
 const south=index*length, region=zone(south+length*.5), palette=palettes[region];
 const colliders=[],barriers=[],buildings=[],doorsteps=[];
 const town=region==='city'||region==='china';
 function underRoof(x,d){return region==='west'&&Math.abs(x-11)<3.25&&Math.abs(d-south-14)<4.67}
 function building(kind,x,d,scale,rotation=0) {
  const g=landmark(kind);g.position.set(x,ridge(x,d),south-d);g.scale.setScalar(scale);g.rotation.y=rotation;root.add(g);
  if(kind==='emerald'||kind==='china'||kind==='village'||kind==='forest'){
   const y=g.position.y+(town?.32:.18);g.position.y=y;
   const radius=1.96*scale;
   let bottom=y;
   for(let i=0;i<32;i++){const a=i*Math.PI/16;bottom=Math.min(bottom,ridge(x+radius*Math.cos(a),d+radius*Math.sin(a)))}
   bottom-=.45;
   if(!geometry.houseFooting){
    geometry.houseFooting=new T.CylinderGeometry(1,1.025,1,40);
    const uv=geometry.houseFooting.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7,uv.getY(i)*1.15);
   }
   if(kind==='forest'){
    put('block','#c1b8a5',x,(bottom+y)/2,d,2.99*scale,y-bottom,2.29*scale,0,rotation,0,cottageStone);
    const yard=seed(index+598);
    const frontX=Math.sin(rotation),frontD=-Math.cos(rotation),acrossX=Math.cos(rotation),acrossD=Math.sin(rotation);
    for(let i=0;i<13;i++){
     const along=(2.16+i*.31)*scale,side=(.3*Math.sin(i*.57)+(yard()-.5)*.29)*scale;
     const px=x+frontX*along+acrossX*side,pd=d+frontD*along+acrossD*side;
     if(Math.abs(px-roadX(pd))<2.38)break;
     put('rock','#c5bc9f',px,ridge(px,pd)+.01,pd,.38+yard()*.21,.07+yard()*.036,.28+yard()*.18,0,yard()*3,0,mossRock);
    }
    for(let i=0;i<92;i++){
     const side=i%2?1:-1,across=side*(1.20+yard()*1.25)*scale,along=(.3+yard()*1.93)*scale;
     const px=x+frontX*along+acrossX*across,pd=d+frontD*along+acrossD*across;
     if(Math.abs(across)<1.67*scale&&along<1.42*scale)continue;
     const h=.19+yard()*.49;
     put('fern',i%4?'#bdc09b':'#d9cc9f',px,ridge(px,pd)-.025,pd,h,h*(.8+yard()*.3),h,0,yard()*6.28,0,foliage);
    }
    for(let step=0;step<2;step++){const reach=(1.50+step*.30)*scale,px=x+Math.sin(rotation)*reach,pd=d-Math.cos(rotation)*reach;
     const top=y+(.10-step*.13)*scale,base=Math.min(top-.09,ridge(px,pd)-.11);
     put('block','#cbbfa7',px,(base+top)/2,pd,(1.16+step*.15)*scale,top-base,.35*scale,0,rotation,0,cottageStone);
    }
   }else put('houseFooting','#c1b8a5',x,(bottom+y+.035)/2,d,radius,y+.035-bottom,radius,0,0,0,foundation);
   if(town){
    const front=Math.sin(rotation),landing=1.66*scale,threshold=y+.13*scale;
    function tread(reach,depth,width,top){
     const px=x+front*reach,ground=ridge(px,d),low=Math.min(bottom,ground-.27);
     put('block','#b7ac91',px,(low+top)/2,d,width,top-low,depth,0,rotation,0,foundation);
     doorsteps.push([px-depth/2,px+depth/2,d-width/2,d+width/2,top]);
    }
    tread(landing,.91*scale,3.30*scale,y+.012);
    const lip=landing+.455*scale,rise=threshold-Math.max(.072,ridge(x+front*(lip+.6),d));
    const count=Math.max(1,Math.ceil(rise/.165));
    for(let i=0;i<count;i++)tread(lip+(i+.5)*.32,.324,1.76*scale,threshold-rise*(i+1)/(count+1));
   }
  }
  if(kind==='gate')for(const sign of [-1,1]){
   buildings.push([x+sign*3.12*scale-.85*scale,x+sign*3.12*scale+.85*scale,d-1.2*scale,d+1.2*scale]);
   const a=x+sign*2.56*scale,b=d-1.05*scale;
   const door=g.getObjectByName('gate'+sign),edge=[a,b,a,b];
   barriers.push(edge);
   (root.userData.gates??=[]).push(distance=>{
    const angle=1.10*(1-T.MathUtils.smoothstep(Math.abs(distance-d),8,20));
    door.rotation.y=sign*angle;
    edge[2]=a-sign*2.39*scale*Math.cos(angle);
    edge[3]=b-2.39*scale*Math.sin(angle);
   });
  }
  else colliders.push([x,d,scale*(kind==='china'?2.24:1.99)]);
 }
 function put(kind,col,x,y,d,w,h,l,rx=0,ry=0,rz=0,mat=fabric){
  const geom=kind==='rock'&&Math.max(w,h,l)<.38?geometry.pebble:geometry[kind],key=pack(mat,geom);
  if(kind==='rock'){
   if(!geom.boundingBox)geom.computeBoundingBox();
   const box=geom.boundingBox.clone();
   const transform=new T.Matrix4().compose(vec(x,y,-d),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),vec(w,h,l));
   box.applyMatrix4(transform);
   if(box.max.y>Math.max(.08,ridge(x,d)+.12))buildings.push([box.min.x,box.max.x,-box.max.z,-box.min.z]);
  }
  if(!bins.has(key))bins.set(key,{mat,geom,instances:[]});
  matrix.position.set(x,y,-(d-south));matrix.rotation.set(rx,ry,rz);matrix.scale.set(w,h,l);matrix.updateMatrix();
  bins.get(key).instances.push([matrix.matrix.clone(),new T.Color(col)]);
 }
 function stick(col,x,y,d,bx,by,bd,wide,mat=bark){
  const a=vec(x,y,-d),b=vec(bx,by,-bd),axis=b.clone().sub(a),mid=a.clone().lerp(b,.5);
  const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),axis.clone().normalize()));
  put('mast',col,mid.x,mid.y,-mid.z,wide,axis.length(),wide,rot.x,rot.y,rot.z,mat);
 }
 function tree(x,d,size,conifer=false){
  if(Math.hypot(x-roadX(86)-4.6,d-86)<size*.68+1.5)return;
  if(cottageClearance(x,d)<size*(conifer?.55:.75)+.5)return;
  const y=ridge(x,d), tall=size*(conifer?1.64:1.23),lean=(rand()-.5)*size*.22;
  if(!conifer&&(size>7||Math.abs(x)<13)){
   const scale=tall/4.52,angle=rand()*6.28;
   for(let i=0;i<3;i++)put('wildTree'+i,i===1?'#f8f3ae':'#d2c3a9',x,y,d,scale,scale,scale,0,angle,0,treeSkins[i]);
   colliders.push([x,d,.20*size]);return;
  }
  colliders.push([x,d,.18*size]);
  stick('#ac9c80',x,y-.08,d,x+lean*.5,y+tall*.43,d,.13*size);
  stick('#b7a485',x+lean*.5,y+tall*.42,d,x+lean,y+tall*.84,d+.07*size,.078*size);
  if(conifer){
   for(let tier=0;tier<11;tier++){const width=size*(.49-.037*tier),level=y+tall*(.16+.078*tier);
    for(let k=0;k<10;k++){const a=k*.628+tier*1.13,xx=Math.cos(a),dd=Math.sin(a);
     put('spray','#ced8ad',x+lean*.6+xx*width*.55,level,d+dd*width*.55,width*1.10,width*1.55,1,-.86,-a+1.57,.15*Math.cos(k),needles);}}
   return;
  }
  const crownTint=region==='china'?'#e4d5a5':'#ffffff';
  for(let k=0;k<8;k++){
   const a=k*2.399+rand()*.5,r=size*(.21+rand()*.29),xx=x+lean+Math.cos(a)*r,dd=d+Math.sin(a)*r,yy=y+tall*(.56+rand()*.35),base=y+tall*(.25+.12*rand());
   stick('#b8a183',x+lean*.45,base,d,xx,yy,dd,.069*size);
   for(let j=0;j<3;j++){let b=a+(j-1)*1.24,r2=size*(.16+rand()*.12),px=xx+Math.cos(b)*r2,pd=dd+Math.sin(b)*r2,py=yy+(.11+rand()*.15)*size;
   stick('#aa9376',xx,yy,dd,px,py,pd,.034*size);
   put('bough',crownTint,px,py,pd,size*.37,size*.46,size*.37,(rand()-.5)*.65,b,(rand()-.5)*.64,foliage);
   }}
 }
 function canopy(x,d,s,angle){
  if(cottageClearance(x,d)<4.5*s+.55)return;
  const y=ridge(x,d);
  put('oakWood',region==='gorge'?'#e6ddc9':'#b8af93',x,y,d,s,s,s,0,angle,0,oakBark);
  put('oakLeaves',region==='gorge'?'#ffae62':'#e0e9b3',x,y,d,s,s,s,0,angle,0,treeSkins[1]);
  colliders.push([x,d,.96*s]);
 }
 if(index===4)canopy(-1.24,119.15,1.18,.52);
 if(index===10)canopy(roadX(288)-5.7,288,1.39,.48);
 if(index===1)canopy(roadX(49)+7.9,49,1.64,2.71);
 if(index===8)canopy(-6.55,244.2,1.44,.25);
 if(index===0||index===1||index===4){const d=south+13.6;tree(Math.min(-3.5,roadX(d)-4.2),d,7.7+rand()*1.6);}
 function house(x,d,size,city=false){
  const y=ridge(x,d),side=x>0?1:-1, wall=city?'#a1bd9c':region==='china'?'#f0e5d0':'#e8cd9f',top=city?'#438b78':region==='china'?'#648ca1':['#956c55','#577f80','#b17756'][Math.floor(rand()*3)];
  buildings.push([x-(side>0?1.73:1.22)*size,x+(side<0?1.73:1.22)*size,d-.99*size,d+.99*size]);
  function part(kind,colour,dx,dy,dd,w,h,l,mat=fabric,tilt=0){put(kind,colour,x+dx*size,y+dy*size,d+dd*size,w*size,h*size,l*size,0,0,tilt,mat)}
  part('block','#d5c7a6',0,.02,0,2.57,.40,2.06,foundation);
  part('block',wall,0,.95,0,2.4,1.66,1.9,lapSiding);
  const round=region==='orchard'||region==='china',trim='#d9cba7',shutter=round?'#547c81':'#718276';
  if(round){
   part('dome','#95acbb',0,1.81,0,1.58,1.08,1.37,roofTiles);
   part('mast','#80715a',0,1.79,0,3.08,.105,2.69);part('taper','#d7b76b',0,2.99,0,.13,.34,.13);
  }else{
   for(let k=0;k<9;k++)part('block',wall,0,1.80+k*.07,0,2.38-k*.263,.083,1.89,lapSiding);
   for(let s of [-1,1]){part('block','#cfbaa0',s*.67,2.07,0,1.56,.105,2.23,roofTiles,-s*.48);
    for(let z of [-1.10,1.10])part('block',trim,s*.67,2.035,z,1.56,.090,.065,fabric,-s*.48)}
  }
  for(let s of [-1,1])for(let k of [-1,1])part('block',trim,s*1.18,.94,k*.941,.064,1.70,.082);
  for(let z of [-1,1])for(let s of [-1,1]){
   let px=s*.67;part('block',trim,px,.99,z*.973,.48,.69,.065);
   part('block','#526463',px,.99,z*1.018,.36,.56,.035);
   part('block',trim,px,.99,z*1.042,.034,.56,.025);part('block',trim,px,.99,z*1.042,.36,.031,.025);
   part('block',trim,px,.65,z*1.026,.57,.07,.16);
   for(let t of [-1,1]){const ox=px+t*.305;part('block',shutter,ox,.99,z*.985,.13,.64,.045,lapSiding)}
  }
  const toward=-side;
  part('block',trim,toward*1.21,.80,0,.095,1.32,.70);
  part('block','#69543c',toward*1.27,.78,0,.045,1.19,.55,lapSiding);
  part('block','#b9a07a',toward*1.42,.13,0,.48,.17,.96,foundation);
  part('block','#88705a',toward*1.46,1.57,0,.74,.075,1.20,roofTiles,toward*.12);
  for(let k of [-1,1])part('mast',trim,toward*1.72,.82,k*.50,.046,1.47,.046);
  part('block','#b59d88',.60,2.44,.36,.26,.91,.31,foundation);part('block','#786454',.60,2.92,.36,.33,.095,.37);
  if(city){const tx=x+side*1.45*size;put('mast','#8eae90',tx,y+1.8*size,d,1.13*size,3.6*size,1.13*size,0,0,0,ceramic);put('round','#598f79',tx,y+3.55*size,d,.75*size,.63*size,.75*size,0,0,0,ceramic);put('taper','#c4ab69',tx,y+4.35*size,d,.32*size,1.1*size,.32*size)}
 }
 const crossingChunk=index>=7&&index<=10;
 const ground=new T.PlaneGeometry(320,length,crossingChunk?440:136,crossingChunk?64:18);ground.rotateX(-Math.PI/2);ground.translate(0,0,-length/2);
 const v=ground.attributes.position,cs=[],blooms=[],litter=[];
 for(let i=0;i<v.count;i++){let x=v.getX(i),d=south-v.getZ(i);v.setY(i,ridge(x,d)-.045);
 ground.attributes.uv.setXY(i,x*.25,d*.25);let col=new T.Color('#c9d89d').lerp(new T.Color('#f2f7c7'),.46+.25*Math.sin(d*.58+x*.76)+.2*Math.cos(d*.20-x*.36));const margin=valleyWeight(d+3.2*Math.sin(x*.21)+1.7*Math.cos(x*.10+d*.24));
 const woods=T.MathUtils.smoothstep(d,120,138)*(1-T.MathUtils.smoothstep(d,181,196));
 litter.push(woods*(.50+.26*Math.cos(x*.38+d*.36)+.14*Math.sin(x*.89-d*.21)));
 if(woods){const roots=1-T.MathUtils.smoothstep(cottageClearance(x,d),.6,4.4);col.lerp(new T.Color('#98a694'),woods*(.24+.15*Math.cos(x*.47+d*.20)));col.lerp(new T.Color('#aa977b'),roots*.68)}
 blooms.push(flowering(x,d,roadX(d))*margin);col.lerp(new T.Color('#fff0bd'),.50*margin);
 cs.push(col.r,col.g,col.b)}
 ground.setAttribute('forestLitter',new T.Float32BufferAttribute(litter,1));
 ground.setAttribute('floweringAmount',new T.Float32BufferAttribute(blooms,1));
 ground.setAttribute('color',new T.Float32BufferAttribute(cs,3));ground.computeVertexNormals();
 const normal=new T.Vector3();
 for(let j=0;j<v.count;j++){const x=v.getX(j),d=south-v.getZ(j),e=.22;
  normal.set(ridge(x-e,d)-ridge(x+e,d),2*e,ridge(x,d+e)-ridge(x,d-e)).normalize();
  ground.attributes.normal.setXYZ(j,normal.x,normal.y,normal.z);
 }
 let land=new T.Mesh(ground,poppyGround);land.name='起伏的草坡';land.receiveShadow=true;root.add(land);
 const pathPositions=[],pathUV=[],pathFaces=[];
 for(let j=0;j<=56;j++){
  const d=south+j*.5,cx=roadX(d),width=(region==='poppy'?1.35:1.80)+.095*Math.sin(d*1.6)+.05*Math.sin(d*3.25);
  for(let k=0;k<=2;k++){const x=cx+(k-1)*width;pathPositions.push(x,ridge(x,d)+(k===1?.055:.003),south-d);pathUV.push((k-1)*width/2.4,d/2.4)}
  if(!j||roadBreak(d-.5,d))continue;
  const a=j*3;for(let k=0;k<2;k++)pathFaces.push(a+k-3,a+k-2,a+k,a+k-2,a+k+1,a+k);
 }
 const pathGeo=new T.BufferGeometry();pathGeo.setAttribute('position',new T.Float32BufferAttribute(pathPositions,3));pathGeo.setAttribute('uv',new T.Float32BufferAttribute(pathUV,2));pathGeo.setIndex(pathFaces);pathGeo.computeVertexNormals();
 const pavement=new T.Mesh(pathGeo,region==='wood'||index<0?forestFloor:region==='poppy'?footpath:pathMaterial);pavement.visible=!town;pavement.receiveShadow=true;root.add(pavement);
 // Staggered shoulders break the straight ribbon edge. The raised bevel catches grazing sunlight.
 const detail=seed(index+4200);if(index>=0&&!town&&region!=='wood'&&region!=='west'&&region!=='poppy')root.add(yellowBrickwork(south,length,roadX,seed(index+8700),ochreStone));
 for(let row=0;row<49;row++){
  const d=south+(row+.5)*length/49;if(index<0||town||region==='poppy'||region==='wood'||roadBreak(d-.39,d+.39))continue;
  for(const side of [-1,1]){
   const x=roadX(d)+side*(1.78+.08*Math.sin(d*1.6)+.06*detail());
   put('sett',town?'#d3b783':['#fbe5b5','#fff0c1','#f5d9a6'][row%3],x,-.015,d,.33,.52,.78,.014*detail(),Math.atan(.2*Math.cos(d*.075))+(detail()-.5)*.09,0,town?marble:cobbleMat);
  }
 }
 if(town){
  // The continuous paving follows both verges; inlaid patterns sit flush in the street.
  const pos=[],uv=[],idx=[];
  for(let row=0;row<=28;row++){
   const d=south+row,cx=roadX(d);
   for(let j=0;j<2;j++){const x=cx+(j?1:-1)*9.2;pos.push(x,.072,south-d);uv.push(x/3.2,d/3.2)}
   if(row){const n=row*2;idx.push(n-2,n-1,n,n-1,n+1,n)}
   if(row%2===1&&region==='china')for(const side of [-1,1])for(let k=0;k<3;k++){
    put('block',k===1?'#4e70a7':'#a2acc2',cx+side*(3.22+k*.23),.079,d,.18,.009,k===1?.66:.28,0,Math.PI/4,0,marble);
   }
  }
  const street=new T.BufferGeometry();street.setAttribute('position',new T.Float32BufferAttribute(pos,3));street.setAttribute('uv',new T.Float32BufferAttribute(uv,2));street.setIndex(idx);street.computeVertexNormals();const mesh=new T.Mesh(street,region==='china'?chinaStreet:paving);mesh.receiveShadow=true;mesh.userData.chunkGeo=true;root.add(mesh);
 }
 if(south<243.8&&south+length>234.2){
  const lo=227,hi=251;
  const water=riverSurface(130,hi-lo,riverSky,mossRock.map,creekBend,creekWidth);water.position.set(0,-.51,south-(lo+hi)/2);root.add(water);root.userData.streamWater=water;
 }
 if(index===9){
  const water=riverSurface(130,24,riverSky,mossRock.map,creekBend,creekWidth);water.position.set(0,-.51,south-274);root.add(water);root.userData.secondRiver=water;
 }
 if(region==='gorge')for(let j=0;j<38;j++){const x=(j%2?1:-1)*(6+rand()*31),d=south+rand()*length,s=.5+rand()*2.1;if(d>265&&d<285&&Math.abs(x-5.5)<5)continue;if(Math.abs(d-239)>6||Math.abs(x-5.2)>3)colliders.push([x,d,s*.91]);put('rock',['#ece8df','#dfdfd6','#d0d5ce'][j%3],x,ridge(x,d)-s*.26,d,s*1.3,s*.79,s*1.37,rand(),rand(),rand(),riverStone)}
 for(let i=0;i<(region==='poppy'?5:11);i++){let d=south+rand()*length,x=(i%2?1:-1)*((town?16:region==='poppy'?19:6.4)+rand()**1.3*28);if(!underRoof(x,d)&&!(region==='gorge'&&creekDistance(x,d)<5.7))tree(x,d,2.5+rand()*3.6,region==='gorge'||(i%5===0&&region!=='farm'))}
 if(region==='farm'&&index%2===0){const d=south+17;if(d>9)house(8.7,d,1.18)}
 if(region==='orchard'||index===5){
  const side=index%2===0?1:-1,d=south+15;
  building(region==='wood'?'forest':'village',side*(region==='wood'?8.6:7.7),d,1.08+(index%2)*.14,-side*1.48);
 }
 if(index===21){
  const d=596.5,x=roadX(d)-4.9;const fountain=porcelainFountain();fountain.position.set(x,.079,south-d);root.add(fountain);colliders.push([x,d,1.50]);
 }
 if(index===17){
  const centerD=488,x=0,hall=palaceHall();hall.position.set(x,.09,south-centerD);root.add(hall);
  for(const side of [-1,1]){
   buildings.push([side*4.79-.115,side*4.79+.115,centerD-6,centerD+6]);
   for(const z of [-6,-2,2,6])colliders.push([side*4.10,centerD-z,.43]);
  }
  colliders.push([0,centerD+5.28,1.55]);buildings.push([-2.70,2.70,centerD+6.49,centerD+6.78]);
 }
 if(town){
  for(let k=0;k<4;k++){
   const side=k%2?1:-1,d=south+6+Math.floor(k/2)*15+side*1.5;
   building(region==='china'?'china':'emerald',roadX(d)+side*8.2,d,1.17+.22*Math.sin(k+index),-side*Math.PI/2);
  }
  if(index===14)building('gate',roadX(south+14),south+14,1.15);
  if(index%2===0){
   const d=south+15,x=roadX(d)+(index%4?1:-1)*12.2;
   building(region==='china'?'kilnTower':'campanile',x,d,1.32,.09*Math.sin(index));
  }
  // Flanking avenues leave the central balloon landing and quest route open.
  for(let j=0;j<2;j++){
   const d=south+10.4+j*10;if(Math.abs(d-488)<7.2)continue;const side=(index+j)%2?1:-1,x=roadX(d)+side*4.75,y=.076;
   put('urn',region==='china'?'#dcd8ca':'#cfbb94',x,y,d,.76,.69,.76,0,.34,0,region==='china'?porcelainGlaze():ceramic);
   colliders.push([x,d,.38]);
   for(let i=0;i<32;i++){const a=i*2.399,r=.50*Math.sqrt(i/32);
    put('fern',region==='china'?'#d4d7b2':'#c9d6ae',x+r*Math.cos(a),y+.48,d+r*Math.sin(a),.28,.47,.28,0,a,0,foliage);
    if(i%3===0)put('blossoms',region==='china'?'#d3c4e5':'#e4b4ac',x+r*Math.cos(a),y+.83-.26*r,d+r*Math.sin(a),.30,.29,.30,0,a,0,petals);
   }
  }

 }
 const habitat=seed(index+772);
 if(region==='wood'||region==='gorge'){
  for(let j=0;j<28;j++){
   let d=south+habitat()*length,x=roadX(d)+(j%2?1:-1)*(2.6+habitat()*9);
   if(cottageClearance(x,d)<1.45||region==='gorge'&&creekDistance(x,d)<4.4)continue;
   for(let k=0;k<6;k++){
    const a=habitat()*Math.PI*2,r=habitat()*1.2,px=x+Math.cos(a)*r,pd=d+Math.sin(a)*r,h=.24+habitat()*.57;
    put('fern','#dce3b7',px,ridge(px,pd),pd,h,h,h,0,a,0,foliage);
   }
  }
 }
 if(index===8||index===9){
  const bankRand=seed(821+index);
  for(let j=0;j<220;j++){
   const x=(bankRand()-.5)*39,bank=j%2?1:-1,d=(index===8?239:274)+creekBend(x)+bank*(creekWidth(x,bank)*.72+bankRand()*1.18+.29*Math.sin(x*.64)),y=ridge(x,d),h=.07+.18*bankRand()**2;
   if(Math.abs(x-roadX(d))<2.13)continue;
   put('pebble','#e3dfce',x,y-.025,d,1.9*h,h,1.4*h,0,bankRand()*6.28,.12,riverStone);
  }
 }
 if(region==='wood'){
  if(index===5){
   // Silver birches frame the view from the path. Their root collars stay outside the walking lane.
   const birch=scannedSurface('birch','#f6eee3',1.7);
   for(const [x,d,lean,h,r] of [[.70,155.0,.45,7.6,.45],[-5.8,148.15,-.70,6.8,.35],[1.84,156.28,.26,6.11,.28],[-14.1,151.8,-.45,7.13,.40]]){
    const y=ridge(x,d),cx=x+lean*.30,cd=d-.18;
    stick('#f8eddd',x,y-.19,d,cx,y+h*.47,cd,r*1.52,birch);
    stick('#f5efdf',cx,y+h*.46,cd,x+lean,y+h,d+.23,r*.94,birch);
    colliders.push([x,d,r*.74]);
    for(let j=0;j<8;j++){
     const a=j*2.399,x0=x+lean*.56,z0=d-.08,baseY=y+h*(.52+.037*j),reach=.7+.48*detail();
     const ex=x0+Math.cos(a)*reach,ed=z0+Math.sin(a)*reach;
     stick('#c5b8a3',x0,baseY,z0,ex,baseY+.59,ed,r*.21,birch);
     for(let k=0;k<3;k++)put('bough','#cfcb94',ex+.30*Math.cos(k+a),baseY+.54+.24*k,ed+.3*Math.sin(k+a),1.62,1.26,1.46,.24,2*k+a,.25,foliage);
    }
   }
  }
  const clearingX=(index%2===0?1:-1)*8.6,clearingD=south+15,outer=Math.sign(clearingX);
  for(let j=0;j<9;j++){
   const x=clearingX+outer*(6.8+detail()*7.7),d=clearingD-12+j*3.05;
   if(j%3===0)canopy(x,d,.93+detail()*.30,detail()*6.28);
   else tree(x,d,6.7+detail()*2.6);
  }
  for(let j=0;j<45;j++){
   const side=j%2?1:-1,px=clearingX+outer*(detail()*6-2.9),pd=clearingD+side*(2.85+detail()*4);
   if(cottageClearance(px,pd)<.82||Math.abs(px-roadX(pd))<2.8)continue;
   const h=.15+detail()**2*.9;
   put('rock','#d4d2ab',px,ridge(px,pd)-h*.11,pd,h*1.42,h*.85,h*1.1,0,detail()*6.28,.13,mossRock);
   for(let k=0;k<4;k++){
    const x=px+(detail()-.5)*1.45,d=pd+(detail()-.5)*1.25,f=.38+detail()*.64;
    put('fern','#c9d1ac',x,ridge(x,d),d,f,f,f,0,detail()*6.28,0,foliage);
   }
  }
  for(let k=0;k<5;k++){const d=south+3+k*5.4,side=k%2?1:-1,x=roadX(d)+side*(4.3+detail()*1.8);
   const size=6.4+detail()*2.3;if(k%2===0)canopy(x,d,size*.20,k+index*.44);else tree(x,d,size);
   for(let n=0;n<5;n++){const a=detail()*6.28,r=.37+detail()*.74,rx=x+Math.cos(a)*r,rd=d+Math.sin(a)*r;
    if(cottageClearance(rx,rd)<1)continue;
    put('rock','#8f9f70',rx,ridge(rx,rd)+.11,rd,.45+detail()*.62,.29+detail()*.37,.56,0,a,.14,rockSkin)}
  }
 }
 if(region==='china'||index===8){
  const onRiver=index===8;
  const floweringBanks=[[-4.6,-1,.73],[-6.3,1,.87],[-12,-1,1.09],[10,1,1.28],[-20,1,1.35],[18,-1,1.24],[-9,-1,.68],[-16,1,.85]];
  for(let k=0;k<(onRiver?floweringBanks.length:4);k++){
   const side=k%2?-1:1,streetD=south+3.8+k*6.45+(detail()-.5)*1.8;
   const x=onRiver?floweringBanks[k][0]:roadX(streetD)+side*(4.8+detail()*.92);
   const bank=onRiver?floweringBanks[k][1]:0,d=onRiver?239+creekBend(x)+bank*(creekWidth(x,bank)+1.57):streetD;
   const scale=onRiver?floweringBanks[k][2]:.79+detail()*.45,y=ridge(x,d);
   const colors=onRiver?[
    ['#ffe9c1','#fff9e4','#f0cd93'],['#eeafb0','#ffcfca','#e9999c'],['#c4b8ed','#dbcaec','#b89cd2']
   ][k%3]:['#edb8b9','#f4c7c9','#e4a2ab'];
   const lean=(detail()-.5)*.55,branch=(a,b,w)=>stick('#b5a092',...a,...b,w);
   const base=[x,y-.03,d],joint=[x+lean,y+1.18*scale,d+.10],fork=[x+side*.27,y+2.08*scale,d-.11];
   colliders.push([x,d,.28]);branch(base,joint,.34*scale);branch(joint,fork,.25*scale);
   for(let j=0;j<5;j++){
    const a=j*2.399+detail()*.68+k,r=(.89+detail()*.59)*scale;
    const knee=[fork[0]+r*.51*Math.cos(a),fork[1]+(.54+detail()*.40)*scale,d+r*.51*Math.sin(a)];
    const end=[x+r*Math.cos(a),knee[1]+(.38+.77*detail())*scale,d+r*Math.sin(a)];
    branch(fork,knee,.145*scale);branch(knee,end,.085*scale);
    for(let n=0;n<5;n++){const q=a+(n-2)*.64+detail()*.34,reach=(.43+.53*detail())*scale;
     const tip=[end[0]+Math.cos(q)*reach,end[1]+(.06+.56*detail())*scale,end[2]+Math.sin(q)*reach];branch(end,tip,.034*scale);
     for(let f=0;f<3;f++){const u=.26+f*.31,b=q+(f%2?1:-1)*.94;
      const start=end.map((v,j)=>v+(tip[j]-v)*u),tx=start[0]+.31*scale*Math.cos(b),tz=start[2]+.31*scale*Math.sin(b),ty=start[1]+.22*scale;
      branch(start,[tx,ty,tz],.014*scale);
      put('blossoms',colors[f],tx,ty,tz,.54*scale,.54*scale,.54*scale,.35*Math.sin(b),b,.27,petals);
     }
    }
   }
  }
 }
 if(region==='west'){
  const x=11,d=south+14,room=landmark('kitchen');
  room.position.set(x,ridge(x,d),south-d);room.rotation.y=-Math.PI/2;root.add(room);
  // Floor plan in kitchen coordinates. Convert every rectangle to world-space walking bounds.
  function solidRoom(x0,x1,z0,z1){buildings.push([x-z1,x-z0,d-x1,d-x0])}
  solidRoom(-4.55,4.55,-3.03,-2.73);
  for(const side of [-4.48,4.48])solidRoom(side-.17,side+.17,-2.83,2.70);
  for(const z of [-2.75,-.05,2.67])for(const px of [-4.45,0,4.45])solidRoom(px-.33,px+.33,z-.33,z+.33);
  solidRoom(-4.03,-1.45,-.45,.70);solidRoom(.0,2.86,-2.72,-1.59);solidRoom(1.82,4.43,1.24,2.58);solidRoom(3,3.87,-1.20,-.43);
  const fire=hearthFire();fire.position.set(x+2.38,.055,south-d+1.4);root.add(fire);root.userData.hearth=fire;
 }
 for(let j=0;j<12;j++){let d=south+j*2.4;if((d>-2&&d<10)||j===6)continue;if(region!=='farm'&&region!=='orchard')break;const end=Math.min(south+length,d+2.4);let x=roadX(d)-3.9;barriers.push([x,d,roadX(end)-3.9,end]);put('mast','#b79b72',x,.54,d,.16,1.1,.16);for(let y of [.42,.8])stick('#c7ac80',x,y,d,roadX(end)-3.9,y,end,.10)}
 if(index===-1||index===0){
  const yard=seed(index+218);
  const wheat=seed(index+731);
  for(let j=0;j<820;j++){
   const d=south+wheat()*28,x=roadX(d)+(j%2?1:-1)*(2.6+Math.pow(wheat(),1.28)*8.8);
   if(d>10||Math.abs(x+.85)<4.56&&Math.abs(d-4)<5.1)continue;
   const size=.64+.48*wheat()+.12*Math.sin(x+d*.41);
   put('grain',j%4?'#fff0ce':'#fbcd91',x,ridge(x,d)-.055,d,size,size,size,0,wheat()*6.28,0,foliage);
  }
  for(let j=0;j<390;j++){
   const d=south+yard()*28;if(d>9)continue;const x=roadX(d)+(j%2?1:-1)*(2+yard()**1.4*8);
   if(Math.abs(x+.85)<4.2&&Math.abs(d-4)<4.8)continue;
   const size=1.25+yard()*1.8;
   put(j%5===0?'meadowHerb':'meadowGrass',j%4?'#d7b47c':'#dbcd88',x,ridge(x,d),d,size,size*1.35,size,0,yard()*6.28,0,grassSkin);
  }
 }
 if(index===1||index===2){
  for(let k=0;k<10;k++){if(k===3||k===7)continue;const d=south+k*2.8,end=d+2.8,a=roadX(d)+4.1,b=roadX(end)+4.1;
   barriers.push([a,d,b,end]);put('mast','#baa285',a,.54,d,.20,1.1,.20,.05,.03,.07,bark);
   for(const y of [.43,.82])stick('#c7ad87',a,y,d,b,y+.05*Math.sin(k),end,.11)
  }
 }
 if(region==='farm'||region==='orchard'){for(let row=0;row<5;row++)for(let k=0;k<46;k++){
  const d=south+(k+rand()*.45)*.60;if(d<10)continue;
  const x=roadX(d)+5.5+row*.6+.16*rand(),h=.88+.38*rand();put('corn',k%3?'#faf1ce':'#f7d697',x,ridge(x,d),d,h,h,h,.04*rand(),rand()*6.28,.06*rand(),foliage);}}
 const flowers=new FlowerBeds(),count=region==='poppy'?390:town?65:155;
 if(index===8||index===9){
  const brook=seed(index+96),crossing=index===8?239:274;
  for(let j=0;j<68;j++){
   const side=j%2?1:-1,cx=j<48?(brook()-.5)*32:(j%4<2?-1:1)*(3+brook()*3);
   for(let k=0;k<7;k++){
    const x=cx+(brook()-.5)*1.7;
    const d=crossing+creekBend(x)+side*(creekWidth(x,side)*.83+brook()*1.25);
    if(Math.abs(x-roadX(d))<2.14)continue;
    const y=ridge(x,d),scale=.51+.66*brook(),yaw=brook()*6.28;
    if(k===0)put('meadowHerb','#eeedb6',x,y,d,scale*1.68,scale*2.54,scale*1.68,0,yaw,0,grassSkin);
    else if(j%4)flowers.add('bells',j%3,x,y,south-d,scale*1.27,yaw);
    else put('woodDaisy','#ffcd80',x,y,d,scale*2,scale*2,scale*2,0,yaw,0,daisySkin);
   }
  }
 }
 for(let i=0;i<count;i++){
  const patch=i%19,angle=rand()*Math.PI*2,centre=south+length*(.5+.42*Math.sin(patch*85.43+index*.9)),side=patch%2?1:-1;
  const d=clamp(centre+Math.sin(angle)*rand()*2.4,south+.01,south+length-.01);
  const x=roadX(d)+side*((town?9.4:2.15)+.36*(patch%12)+.44*Math.sin(centre*.35))+Math.cos(angle)*rand()*.62;
  if(underRoof(x,d)||(d>221&&d<286&&creekDistance(x,d)<4)||(d>-1&&d<8.5&&Math.abs(x)<5.1))continue;
  if(region==='poppy'&&rescueMargin(x,d)<.56)continue;
  const species=region==='poppy'||patch%3===0?'poppy':'bells';
  flowers.add(species,i%3,x,ridge(x,d),south-d,(species==='poppy'?.71:.53)+rand()*.61,rand()*Math.PI*2);
 }
 if(region==='orchard'||index===0){
  for(let i=0;i<280;i++){
   const d=south+habitat()*length;if(d<14)continue;
   const side=i%2?1:-1,bank=.65+.58*Math.sin(d*.30+side)+.38*Math.cos(d*.82);
   if(bank<.27)continue;
   const x=roadX(d)+side*(2.07+habitat()**1.4*(.6+bank));
   if(i%6===0){const r=.16+.22*habitat();put('rock','#dad2bb',x,ridge(x,d)-.06,d,r*1.5,r*.84,r,0,habitat()*6,0,mossRock);}
   else flowers.add(i%5===0?'poppy':'bells',i%3,x,ridge(x,d),south-d,.5+.6*habitat(),habitat()*6.28);
  }
 }
 if(region==='poppy'){
  // A broken boundary wall steps down the contours toward the old mill.
  for(let k=0;k<30;k++){
   const d=south+.45+k*.91,x=roadX(d)+8.5+1.8*Math.sin(d*.086);
   if(Math.sin(d*.19)>.61)continue;
   const ground=ridge(x,d);let top=ground-.10;
   for(let tier=0;tier<2+Number(Math.cos(d*.3)>.08);tier++){
    const h=.145+.08*habitat(),shift=tier%2?.20:0;
    put('rock',tier===2?'#a8a478':'#bdaf91',x+.07*Math.cos(k),top+h,d+shift,.38+.12*habitat(),h,.54+.16*habitat(),0,habitat()*.35,.08,rockSkin);
    top+=h*1.3;
   }
   colliders.push([x,d,.43]);
  }
  // Poppies follow the contours in dense ribbons. Keep intermittent gaps of gold
  // grass between them and larger individual blooms along the first few metres.
  for(let i=0;i<5600;i++){
   const d=south+detail()*length,road=roadX(d),side=i%2?1:-1;
   const x=road+side*(1.34+Math.pow(detail(),1.45)*39);
   const density=flowering(x,d,road);
   if(detail()>density*.94)continue;
   const size=(.81+detail()*.79)*(Math.abs(x-road)<5?1.13:1);
   flowers.add('poppy',i%3,x,ridge(x,d),south-d,size,detail()*Math.PI*2);
  }
  for(const [d,x,variant] of [[294.5,.98,0],[297.6,.21,1],[300.8,-.52,2]]){
   if(d>=south&&d<south+length){flowers.add('poppy',variant,x,ridge(x,d),south-d,1.54,0);
    (root.userData.anchors??={})[d]=flowers.perches.at(-1);
   }
  }
  if(south<=308.4&&south+length>308.4){
   const d=308.4,x=roadX(d)+3.38;flowers.add('poppy',0,x,ridge(x,d),south-d,1.13,0);
  }
 }
 flowers.install(root);root.userData.flowers=flowers.perches;
 for(let k=0;k<320;k++){
  const d=south+rand()*length,x=roadX(d)+(k%2?1:-1)*((town?9.0:1.78)+rand()**1.9*9.5);
  if(underRoof(x,d)||(d>221&&d<286&&creekDistance(x,d)<4)||(d>-1&&d<8.5&&Math.abs(x)<5.1))continue;
  const size=1.0+rand()*1.1,flower=k%17===0;
  put(flower?'woodDaisy':k%4?'meadowHerb':'meadowGrass','#f4eece',x,ridge(x,d),d,size,size,size,0,rand()*6.28,0,flower?daisySkin:grassSkin);
 }
 // True folded blades: each clump catches the light from two directions.
 const grass=[],grassColors=[],weights=[];
 for(let i=0;i<(touch?1480:2500);i++){let d=south+rand()*length,side=i%2?1:-1,x=roadX(d)+side*((town?9.0:1.94)+rand()**1.6*17);
  if(underRoof(x,d)||(d>221&&d<286&&creekDistance(x,d)<4)||(d>-1&&d<9&&Math.abs(x)<5.3))continue;let y=ridge(x,d)-.015;
  for(let j=0;j<2;j++){
   const theta=rand()*6.28,z=south-d,sideX=Math.cos(theta),sideZ=Math.sin(theta),w=.008+rand()*.009,h=.115+rand()*.18;
   const bx=x+.045*sideX,bz=z+.045*sideZ,leanX=-sideZ*h*.31,leanZ=sideX*h*.31;
   const bottom=[bx,y,bz],left=[bx+leanX*.23-w*sideX,y+h*.58,bz+leanZ*.23-w*sideZ];
   const right=[bx+leanX*.23+w*sideX,y+h*.58,bz+leanZ*.23+w*sideZ];
   const rib=[bx+leanX*.16,y+h*.61,bz+leanZ*.16],tip=[bx+leanX,y+h,bz+leanZ];
   const dark=new T.Color(i%3?'#718e52':'#91a959'),light=new T.Color(i%4?'#a9c477':'#cbbd78');
   for(const [v,c] of [[bottom,dark],[left,light],[rib,dark],[bottom,dark],[rib,dark],[right,light],[left,light],[tip,light],[rib,dark],[rib,dark],[tip,light],[right,light]]){
    grass.push(...v);grassColors.push(c.r,c.g,c.b);weights.push(v===bottom?0:v===tip?1:.34)
   }
  }
 }
 const blades=new T.BufferGeometry();blades.setAttribute('bladeWeight',new T.Float32BufferAttribute(weights,1));blades.setAttribute('position',new T.Float32BufferAttribute(grass,3));blades.setAttribute('color',new T.Float32BufferAttribute(grassColors,3));blades.computeVertexNormals();
 const grassMesh=new T.Mesh(blades,grassMat);grassMesh.receiveShadow=true;root.add(grassMesh);
 const finePlants=[grassMesh];
 if(index===1||index===8||index===11){
  const x=index===11?13:index===8?-15:-15.8,d=south+(index===11?10:index===8?4:23.8),y=ridge(x,d);
  put('mast','#c7b496',x,y+2.15,d,2.01,4.3,2.01,0,.18,0,foundation);
  put('taper','#918475',x,y+4.72,d,2.60,1.56,2.60,0,.18,0,roofTiles);
  const rotor=clothSails();rotor.position.set(x,y+3.74,south-d+1.10);root.add(rotor);root.userData.sails=rotor;colliders.push([x,d,1.02]);
 }
 for(const [cx,cd,h] of citadels)if(cd>=south&&cd<south+length){
  const castle=emeraldCitadel(cd===437);if(cd===437)castle.rotation.y=-Math.PI/2;castle.position.set(cx,h-.085,south-cd);root.add(castle);
  buildings.push([cx-5.66,cx+5.66,cd-4.67,cd+4.55]);
  for(let i=0;i<30;i++){
   const a=i*2.399,r=6.85+detail()*3.15,x=cx+Math.cos(a)*r,d=cd+Math.sin(a)*r*.81;
   const size=.35+.66*detail();if((cd===437&&x<15.3)||Math.abs(x-roadX(d))<3.3)continue;put('rock','#afaa8e',x,ridge(x,d)-.03,d,size*1.3,size*.80,size,0,a,.19,rockSkin)
  }
 }
 for(const {mat,geom,instances} of bins.values()){
  const mesh=new T.InstancedMesh(geom,mat,instances.length);
  instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
  const detail=mat===grassSkin||mat===daisySkin||geom===geometry.fern||geom===geometry.pebble;
  mesh.castShadow=!detail&&(geom!==geometry.block||instances.length<500);
  mesh.receiveShadow=true;root.add(mesh);
  if(detail)finePlants.push(mesh);
 }
 root.userData.finePlants=finePlants;
 root.userData.release=()=>{ground.dispose();blades.dispose();pathGeo.dispose();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.chunkGeo)o.geometry.dispose();if(o!==root&&o.userData.release)o.userData.release()})};Object.assign(root.userData,{colliders,barriers,buildings,doorsteps});return root
}

export class Countryside {
 constructor(scene){this.scene=scene;this.group=new T.Group();scene.add(this.group);this.chunks=new Map();this.offset=0;
 scene.background=sky;scene.fog=new T.FogExp2('#dae2d9',.00165);
 
 this.evening={value:0};
 this.mountains=skyline(this.evening);this.mountains.renderOrder=-99;this.mountains.material.depthWrite=false;this.mountains.material.depthTest=false;this.group.add(this.mountains);
 this.dome=new T.Mesh(new T.SphereGeometry(113,64,28),new T.MeshBasicMaterial({map:loadSurface('cumulus'),side:T.BackSide,fog:false,depthWrite:false}));
 const evening=this.evening;
 this.dome.material.onBeforeCompile=shader=>{
  shader.uniforms.uEvening=evening;shader.vertexShader='varying vec3 skyDir;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skyDir=normalize(mat3(modelMatrix)*position);');
  shader.fragmentShader=`uniform float uEvening;varying vec3 skyDir;
   float skyHash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
   float skyNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),mix(skyHash(i+vec2(0,1)),skyHash(i+1.),f.x),f.y);}
   float cloudField(vec2 p){
    mat2 turn=mat2(1.61,1.13,-1.13,1.61);float sum=.52*skyNoise(p);
    p=turn*p+4.2;sum+=.26*skyNoise(p);p=turn*p+3.1;sum+=.14*skyNoise(p);return sum+.08*skyNoise(turn*p);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 dir=normalize(skyDir);
   vec3 sunDir=normalize(vec3(.205,.172,-1.));
   float separation=length(dir-sunDir);
   float clearSky=smoothstep(.035,.34,(diffuseColor.b-diffuseColor.r)/max(.08,diffuseColor.b));
   float altitude=smoothstep(-.02,.50,dir.y);
   vec3 blue= mix(vec3(.58,.92,1.18),vec3(.43,.87,1.38),altitude);
   vec3 daylight=diffuseColor.rgb*mix(vec3(1.19,1.18,1.15),blue,clearSky);
   diffuseColor.rgb=mix(diffuseColor.rgb,daylight,1.-smoothstep(.48,.94,uEvening));
   float gold=smoothstep(.12,.48,uEvening);
   vec3 peach=mix(vec3(.98,.54,.35),vec3(1.5,.92,.57),exp(-separation*2.4));
   diffuseColor.rgb=mix(diffuseColor.rgb,peach,gold*(.38*(1.-altitude)+.16*(1.-clearSky)));
   float night=smoothstep(.58,.94,uEvening);
   if(night>.001){
    // A horizontal cloud deck in world directions is continuous through a full orbit.
    float elevation=max(.0,dir.y),west=exp(-separation*separation*1.3);
    vec2 sheet=dir.xz/(.21+elevation)*vec2(2.0,3.35);
    float daylightCloud=dot(diffuseColor.rgb,vec3(.21,.72,.07));
    float density=.82*cloudField(sheet+vec2(.5*skyNoise(sheet*.78),1.65))
     +.18*cloudField(sheet*3.24+vec2(2.5,4.7))+.15*(daylightCloud-.37);
    float cover=smoothstep(.40,.65,density)*smoothstep(-.045,.035,dir.y);
    float lit=clamp(.49+3.8*(density-cloudField(sheet+.16*sunDir.xz))+.83*(.55-density),0.,1.);
    float height=smoothstep(.035,.61,elevation);
    vec3 horizon=mix(vec3(.84,.29,.22),vec3(1.40,.365,.070),west);
    vec3 dusk=mix(horizon,mix(vec3(.115,.13,.36),vec3(.32,.14,.29),west),height);
    vec3 shadowCloud=mix(vec3(.16,.103,.225),vec3(.355,.100,.175),west);
    vec3 brightCloud=mix(vec3(.83,.30,.39),vec3(1.71,.44,.11),west);
    vec3 cloud=mix(shadowCloud,brightCloud,smoothstep(.16,.82,lit));
    cloud+=vec3(.37,.115,.032)*(1.-smoothstep(.0,.085,abs(density-.46)))*west;
    dusk=mix(dusk,cloud*(.81+.42*daylightCloud),cover*.93);
    float halo=exp(-separation*7.8),disc=1.-smoothstep(.014,.016,separation);
    dusk+=vec3(1.55,.54,.12)*halo+vec3(4.8,2.5,.69)*disc*(1.-.40*cover);
    diffuseColor.rgb=mix(diffuseColor.rgb,dusk,night);
   }

  `);
 };
 this.windpump=homesteadWindpump();this.windpump.position.set(5.9,ridge(5.9,4),-4);this.group.add(this.windpump);
 this.dome.scale.x=-1;this.dome.rotation.y=2.1;
 this.dome.renderOrder=-100;this.group.add(this.dome)}
 stream(x,z){const d=this.offset-z,id=Math.floor(d/length);this.group.position.z=this.offset;
 
 
 this.dome.position.set(x,0,-d);this.mountains.position.copy(this.dome.position);
 const moveGates=()=>this.chunks.get(14)?.userData.gates?.forEach(move=>move(d));
 if(this.current===id){moveGates();return}this.current=id;
 for(let [i,g] of this.chunks)if(Math.abs(i-id)>3){g.userData.release();this.group.remove(g);this.chunks.delete(i)}
 for(let i=id-3;i<=id+3;i++){
  if(!this.chunks.has(i)){let g=chunk(i);g.position.z=-i*length;this.group.add(g);this.chunks.set(i,g)}
  for(const plant of this.chunks.get(i).userData.finePlants)plant.visible=Math.abs(i-id)<=(touch?1:2);
 }
  moveGates();
 }
 animate(t){
  fountainTime(t);this.windpump.userData.turn(t);for(const chunk of this.chunks.values()){chunk.userData.streamWater?.userData.drift(t);chunk.userData.secondRiver?.userData.drift(t);chunk.userData.sails?.userData.turn(t);chunk.userData.hearth?.userData.flicker(t)}
 }
 flowerAnchor(d){const k=Math.floor(d/length),p=this.chunks.get(k)?.userData.anchors?.[d];return p?{...p,z:this.offset-k*length+p.z}:null}
 flowerNear(x,d){
  const k=Math.floor(d/length),points=this.chunks.get(k)?.userData.flowers;
  let best=null,nearest=12;
  for(const p of points||[]){const delta=(p.x-x)**2+(k*length-p.z-d)**2;if(delta<nearest){best=p;nearest=delta}}
  return best?{...best,z:this.offset-k*length+best.z}:null;
 }
 groundType(x,z){
  const d=this.offset-z,region=zone((Math.floor(d/length)+.5)*length);
  if(d>.8&&d<8.45&&Math.abs(x+.85)<3.9)return 'wood';
  if((region==='city'||region==='china')&&Math.abs(x-roadX(d))<9.2)return 'brick';
  if(Math.abs(x-roadX(d))>(region==='poppy'?1.35:1.8))return 'grass';
  return ['poppy','wood','west'].includes(region)?'soil':'brick';
 }
 height(x,z){
  const d=this.offset-z;let h=Math.max(-.95,terrainHeight(x,d));
  const center=Math.floor(d/length);
  for(let i=center-1;i<=center+1;i++){const steps=this.chunks.get(i)?.userData.doorsteps;if(steps)
   for(const [x0,x1,d0,d1,top] of steps)if(x>=x0&&x<=x1&&d>=d0&&d<=d1)h=Math.max(h,top);
  }
  const region=zone((center+.5)*length),verge=Math.abs(x-roadX(d));
  if((region==='city'||region==='china')&&verge<9.2)h=Math.max(h,.074);
  else if(!roadBreak(d,d)){
   const width=region==='poppy'?1.35:1.8;
   if(verge<width){const crown=Math.max(0,1-verge/width);
    h+=region==='wood'||region==='poppy'||region==='west'?.054*crown:.068+.024*crown;
   }
  }
  return h;
 }
 blocked(x,z,r=.23){
  if(Math.abs(x)>36)return true;
  const d=this.offset-z;if(Math.abs(x-5.9)<.75+r&&Math.abs(d-4)<.75+r)return true;
  const box=(x0,x1,d0,d1)=>x>x0-r&&x<x1+r&&d>d0-r&&d<d1+r;
  if(Math.abs(d-8.31)<.09+r&&[-2.86,-1.61,1.61,2.86].some(px=>Math.abs(x+.85-px)<.09+r))return true;
  if(d>-.5&&d<8.5){
   if(box(-4.75,-4.59,.91,7.09)||box(2.89,3.05,.91,7.09))return true;
   for(const edge of [1,7])if(box(-4.72,-1.63,edge-.08,edge+.08)||box(-.07,3.02,edge-.08,edge+.08))return true;
   if(box(-4.22,-2.49,3.61,6.03)||box(1.0,2.43,5.10,5.99)||box(1.12,1.77,4.50,5.09)||box(-2.82,-1.78,6.36,6.92)||box(-4.36,-3.22,6.25,6.9))return true;
   for(const post of [-2.93,1.23])if(box(post-.09,post+.09,-.24,-.06))return true;
   for(const side of [-1,1]){
    const hingeX=-.85+side*.78,hingeD=4-side*3.135,dx=side*.925,dd=-side*.81;
    const t=clamp(((x-hingeX)*dx+(d-hingeD)*dd)/(dx*dx+dd*dd),0,1);
    if(Math.hypot(x-hingeX-dx*t,d-hingeD-dd*t)<r+.044)return true;
   }
  }
  const center=Math.floor(d/length);
  for(let i=center-1;i<=center+1;i++){
   const data=this.chunks.get(i)?.userData;if(!data)continue;
   for(const [cx,cd,radius] of data.colliders)if((cx-x)**2+(cd-d)**2<(radius+r)**2)return true;
   for(const rect of data.buildings)if(box(...rect))return true;
   for(const [ax,ad,bx,bd] of data.barriers){
    if(d<ad-r-.09||d>bd+r+.09)continue;
    const dx=bx-ax,dd=bd-ad,t=clamp(((x-ax)*dx+(d-ad)*dd)/(dx*dx+dd*dd),0,1);
    if((ax+t*dx-x)**2+(ad+t*dd-d)**2<(r+.08)**2)return true;
   }
  }
  return false
 }
 dispose(){this.windpump.userData.release();for(let g of this.chunks.values())g.userData.release();this.mountains.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.dome.geometry.dispose();this.dome.material.dispose();this.group.removeFromParent()}
}
