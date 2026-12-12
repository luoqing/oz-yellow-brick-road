import * as T from 'three';
import {porcelainGlaze} from './porcelain.js';
import {scannedSurface} from './scanned-surfaces.js';
import {woodcutterCottage} from './woodcutter-cottage.js';
import {windowGlass} from './surface-details.js';
import {polishedEmerald} from './emerald-stone.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const masters=new Map();
function lathe(points){return new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),48)}
export function landmark(kind){
 if(masters.has(kind))return masters.get(kind).clone();
 if(kind==='forest'){const model=woodcutterCottage();masters.set(kind,model);return model.clone()}
 const root=new T.Group(),bins=new Map(),matrix=new T.Object3D();
 let batch=bins;
 const mat=(color,roughness=.75,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
 const porcelain=kind==='china',gate=kind==='gate',emerald=kind==='emerald';
 let plaster=mat(porcelain?'#f4ead3':gate||emerald?'#8daf99':'#dac9a6');
 let carved=mat(porcelain?'#e7ddbd':gate?'#e4bd78':'#826242');
 const blue=mat(porcelain?'#304e99':gate||emerald?'#487b68':'#637e87',.36);
 if(emerald||gate)plaster=polishedEmerald();
 else if(!porcelain)plaster=scannedSurface('lime','#eae5c8',2);
 const paint=porcelain?porcelainGlaze():plaster;
 const highlight=mat('#b6a07b',.34,{metalness:.32}),shadow=mat('#41493e'),pane=windowGlass(false);
 function finish(m,key,nKey,u,v){
  const map=new T.TextureLoader().load(worldMedia[key]);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(u,v);map.anisotropy=4;m.map=map;
  if(nKey){const n=new T.TextureLoader().load(worldMedia[nKey]);n.wrapS=n.wrapT=T.RepeatWrapping;n.repeat.set(u,v);m.normalMap=n;m.normalScale.set(.35,.35)}
 }
 if(!porcelain){finish(blue,'roofSlate','roofSlateN',6,1.8)}
 else{blue.roughness=.24;blue.metalness=.18}
 if(!porcelain&&!gate)carved.color.set('#b59a7a');
 if(!porcelain&&!gate)carved=scannedSurface('oak','#ddc5a1',1.3);
 if(gate){carved.roughness=.38;carved.metalness=.18}
 const geoBox=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,16,10);
 function add(g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);matrix.rotation.set(rx,ry,rz);matrix.updateMatrix();
  const copy=g.index?g.toNonIndexed():g.clone();copy.applyMatrix4(matrix.matrix);
  // Map the dressed stone courses in metres. A lathe's default V follows
  // profile vertices, which stretched a single row of stones across the shaft.
  if(gate && m===plaster && g.type==='LatheGeometry'){
   const {position,uv}=copy.attributes;
   const circumference=g===spindle?1.73:3.06;
   for(let i=0;i<position.count;i++)uv.setXY(i,uv.getX(i)*circumference*.46,position.getY(i)*.46);
  }
  if(kind==='kitchen' && m.userData.worldUV){
   const {position,normal,uv}=copy.attributes;
   for(let i=0;i<position.count;i++){const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
    uv.setXY(i,nx>nz?position.getZ(i):position.getX(i),ny>nx&&ny>nz?position.getZ(i):position.getY(i))}
  }
  if(!batch.has(m))batch.set(m,[]);batch.get(m).push(copy);
 }
 function ring(m,x,y,z,r,thickness,stretch=1){
  const g=new T.TorusGeometry(r,thickness,7,48);
  add(g,m,x,y,z,1,stretch,1,Math.PI/2);g.dispose();
 }
 function arch(x,y,z,r,h,depth,m,angle=0){
  const s=new T.Shape();s.absarc(0,0,r+h,0,Math.PI,false);s.absarc(0,0,r,Math.PI,0,true);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.024,bevelSegments:2,curveSegments:28});
  add(g,m,x,y,z,1,1,1,0,angle);g.dispose();
 }
 const spindle=lathe([[.48,0],[.48,.1],[.39,.16],[.39,.23],[.29,.31],[.25,.47],[.24,2.08],[.28,2.17],[.32,2.20],[.31,2.29],[.44,2.33],[.46,2.48]]);
 if(kind==='kitchen'){
  const mason=mat('#d8b995'),oak=mat('#aa8058'),copper=mat('#af6840',.30,{metalness:.62}),iron=mat('#514234',.6);
  finish(mason,'fieldstone','fieldstoneN',.7,.7);mason.normalScale.set(.31,.31);finish(oak,'farmBoards',null,2,1);
  const clay=scannedSurface('clay','#fcdfbf');
  const pitch=(x,y,z,w,h,d,m,rz=0)=>add(geoBox,m,x,y,z,w,h,d,0,0,rz);
  const trough=lathe([[.18,0],[.32,.035],[.50,.27],[.53,.42],[.49,.44],[.46,.39],[.25,.09]]);
  const cask=lathe([[.33,0],[.39,.03],[.43,.28],[.48,.55],[.42,.87],[.34,.98],[.36,1.]]);
  mason.userData.worldUV=true;const lime=mat('#d8c4a5'),dressed=mat('#c7b18f');
  finish(lime,'farmLime',null,1,1);finish(dressed,'farmLime',null,1.5,1.5);
  lime.userData.worldUV=dressed.userData.worldUV=true;
  for(const z of [-2.75,-.05,2.67]){
   for(let j=0;j<2;j++){
    const cx=(j-.5)*4.46;
    const spandrel=new T.Shape();spandrel.moveTo(-2.23,0);spandrel.lineTo(-2.08,0);
    spandrel.absarc(0,0,2.08,Math.PI,0,true);spandrel.lineTo(2.23,0);spandrel.lineTo(2.23,2.43);spandrel.lineTo(-2.23,2.43);spandrel.closePath();
    const infill=new T.ExtrudeGeometry(spandrel,{depth:.28,bevelEnabled:false});add(infill,lime,cx,2.87,z);infill.dispose();
    for(let k=0;k<17;k++){const a=k*Math.PI/17+.004,b=(k+1)*Math.PI/17-.004,r=2.03,outer=k===8?2.35:2.26;
     const shape=new T.Shape();shape.absarc(0,0,outer,a,b,false);shape.absarc(0,0,r,b,a,true);shape.closePath();
     const wedge=new T.ExtrudeGeometry(shape,{depth:.36,bevelThickness:.009,bevelSize:.008,bevelSegments:1,curveSegments:16});
     add(wedge,k%4?dressed:lime,cx,2.87,z-.035);wedge.dispose()}
   }
   for(const x of [-4.45,0,4.45]){
    // Keep the central approach clear at the front arcade.
    add(spindle,mason,x,0,z,1.06,1.18,1.06);
   }
  }
  for(const x of [-4.48,4.48]){
   for(const z of [-1.45,1.28]){
    arch(x,2.51,z,1.19,.22,.24,mason,Math.PI/2);
    for(const j of [-1,0,1])pitch(x,1.56,z+j*.76,.075,2.21,.077,carved);
    pitch(x,.52,z,.34,.99,2.85,mason);
   }
  }
  for(let j=0;j<9;j++)for(let k=0;k<6;k++)pitch(-3.96+j*.99,.035,-2.48+k*.99,.979,.070,.979,clay);
  for(let k=0;k<5;k++)pitch(-4.40+2.2*k,5.07,0,.15,.22,5.84,oak);
  for(let k=0;k<5;k++)pitch(0,5.12,-2.82+1.41*k,9.1,.22,.14,oak);
  pitch(0,5.29,0,9.22,.12,6.02,oak);
  const tile=mat('#b09280');finish(tile,'roofSlate','roofSlateN',.8,.8);tile.userData.worldUV=true;
  for(const side of [-1,1]){
   add(geoBox,tile,0,5.84,side*1.66,9.65,.16,3.52,side*.31);
   pitch(0,5.29,side*3.25,9.6,.18,.14,oak);
  }
  pitch(0,6.41,0,9.7,.13,.19,tile);
  pitch(1.4,5.46,-2.44,.88,2.55,.72,mason);pitch(1.4,6.76,-2.44,1.02,.14,.87,dressed);
  pitch(0,2.4,-2.89,8.99,4.8,.23,mason);
  // The recessed firebox, hood, and hearthstones frame the working fireplace.
  const soot=mat('#473b37',1);finish(soot,'fieldstone',null,1,1);pitch(1.4,1.17,-2.71,2.08,2.16,.25,soot);
  for(const x of [.28,2.52])pitch(x,.75,-2.31,.34,1.50,.91,mason);
  arch(1.40,1.39,-2.45,.97,.29,.55,mason);pitch(1.40,2.64,-2.36,2.82,.22,1.15,mason);
  for(let k=0;k<7;k++)pitch(1.4,2.84+k*.27,-2.55,2.62-.20*k,.28,.90-.052*k,mason);
  pitch(1.4,.14,-2.23,2.85,.23,1.45,mason);
  const hot=mat('#a45837',.84);

  for(const sy of [.62,1.24,1.87,2.5,3.11]){
   pitch(-2.51,sy,-2.54,2.39,.085,.48,oak);
   for(let j=0;j<8;j++)add(trough,j%3===0?copper:carved,-3.52+j*.28,sy+.045,-2.52,.29,.48,.29);
  }
  // Low workbench, bread and a circular pot rack.
  pitch(-2.75,.98,.12,2.56,.15,1.10,oak);
  for(const x of [-3.83,-1.66])for(const z of [-.28,.53])pitch(x,.48,z,.14,.96,.15,oak);
  add(cask,oak,-3.37,.08,.1,.70,.68,.70);add(trough,copper,-2.77,1.06,.2,.83,.70,.83);
  for(let j=0;j<7;j++){const a=j*2.39;add(sphere,j%3?hot:carved,-1.99+.31*Math.cos(a),1.13,.12+.31*Math.sin(a),.104,.098,.11)}
  ring(iron,-2.66,3.31,0,.81,.028);
  for(let k=0;k<3;k++){const a=k*Math.PI*2/3;pitch(-2.66+.81*Math.cos(a),4.27,.81*Math.sin(a),.018,1.93,.018,iron)}
  const loop=new T.TorusGeometry(.125,.019,7,18);
  for(let j=0;j<5;j++){const a=j*2*Math.PI/5,x=-2.66+.81*Math.cos(a),z=.81*Math.sin(a),y=2.56+.19*Math.sin(2*a);
   pitch(x,(y+3.31)/2,z,.024,3.31-y,.024,iron);add(loop,copper,x,y+.03,z,1,1,1,0,a);
   add(trough,j%3?copper:iron,x,y-.14-.12*(j%2),z,.40+.06*(j%3),j%2?.56:.29,.40+.06*(j%3),0,a,.12)}
  loop.dispose();
  // Stone stairs and their banister are visible from the open eastern end.
  for(let j=0;j<7;j++){const x=2.02+j*.34;pitch(x,(j+1)*.115,1.9,.35,(j+1)*.23,1.17,mason);
   if(j%2===0)add(spindle,carved,x,(j+1)*.23,1.34,.34,.35,.34)}
  pitch(3.04,1.82,1.34,2.59,.10,.13,oak,.59);
  add(cask,oak,3.41,.07,-.82,.86,.91,.86);
  for(const y of [.19,.76])ring(iron,3.41,y,-.82,.37,.024);
  cask.dispose();trough.dispose();
  // Bunches tied at different heights dry beneath the kitchen rafters.
  const sage=mat('#758258'),thyme=mat('#92915b'),cord=mat('#806950');
  for(let i=0;i<7;i++){
   const x=-3.2+i*.41,y=3.72+.22*Math.sin(i*2.1),z=-1.84+.18*Math.cos(i);
   pitch(x,(5.06+y)/2,z,.013,5.06-y,.013,cord);
   for(let j=0;j<8;j++){const a=j*2.399+i,r=.06+.06*Math.cos(j*1.22);
    add(sphere,j%3?sage:thyme,x+r*Math.cos(a),y-.11-.12*Math.sin(j*.47),z+r*Math.sin(a),.036,.14,.044,Math.sin(a)*.36,0,Math.cos(a)*.37);}
  }
 }else if(kind==='campanile'||kind==='kilnTower'){
  const china=kind==='kilnTower',masonry=mat(china?'#e5decc':'#b1c1a3'),slate=mat(china?'#6682bf':'#5a8875'),frame=mat('#d8c39a'),dark=mat('#47574c');
  finish(masonry,'farmLime',null,2,3);finish(slate,'roofSlate','roofSlateN',2,2);finish(frame,'streetStone',null,1,1);
  function block(m,x,y,z,w,h,d){add(geoBox,m,x,y,z,w,h,d)}
  block(masonry,0,2.65,0,2.06,5.3,2.06);
  for(const [y,w] of [[.22,2.32],[3.68,2.16],[5.04,2.25],[5.29,2.36]])block(frame,0,y,0,w,.13,w);
  for(let j=0;j<4;j++){const angle=j*Math.PI/2,dx=Math.sin(angle),dz=Math.cos(angle);
   add(geoBox,dark,dx*1.039,4.32,dz*1.039,.73,.97,.06,0,angle);
   arch(dx*1.032,4.76,dz*1.032,.36,.085,.12,frame,angle);
   for(const side of [-1,1])add(geoBox,frame,dx*1.05+dz*side*.405,4.30,dz*1.05-dx*side*.405,.095,.91,.14,0,angle);
   for(let k=0;k<4;k++)add(geoBox,slate,dx*1.075,4.03+.16*k,dz*1.075,.65,.042,.05,0,angle);
  }
  if(china){const cap=lathe([[1.60,0],[1.64,.09],[1.26,.22],[.91,.70],[.42,1.09],[.08,1.45],[0,1.54]]);add(cap,slate,0,5.34,0);cap.dispose()}
  else {const cap=new T.ConeGeometry(1.81,2.05,4);cap.rotateY(Math.PI/4);add(cap,slate,0,6.32,0);cap.dispose()}
  add(sphere,highlight,0,china?6.87:7.38,0,.11,.17,.11);
 }else if(gate){
  plaster=scannedSurface('stone','#c7c6ae',2.3);
  carved=new T.MeshStandardMaterial({color:'#be8853',metalness:.66,roughness:.32});
  const lead=mat('#875832',.30,{metalness:.63}),cutGold=mat('#efbf72',.26,{metalness:.57});
  const gem=polishedEmerald(true);
  function fillet(path,material,radius){
   const profile=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
   const g=new T.TubeGeometry(profile,path.length*3,radius,6,false);add(g,material);g.dispose();
  }
  const greens=['#0b714b','#24814a','#419f58','#146d47'].map(color=>new T.MeshPhysicalMaterial({
   color,roughness:.15,metalness:.09,clearcoat:1,envMapIntensity:1.5,transparent:true,opacity:.79,depthWrite:false,
   side:T.DoubleSide,emissive:color,emissiveIntensity:.31}));
  for(const side of [-1,1]){
   batch=new Map();
   function xyz(u,y,z){return new T.Vector3(-side*u,y,z)}
   function trim(points,r,metal=lead){const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([u,y])=>xyz(u,y,0))),20,r,7,false);add(g,metal);g.dispose()}
   const width=2.39,top=u=>3.29+.70*Math.sin(Math.PI*u/width)+.28*u/width;
   for(let j=0;j<8;j++){
    const u=j*width/8,v=(j+1)*width/8;
    const shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(v-u,0);shape.lineTo(v-u,top(v)-.13);shape.lineTo(0,top(u)-.13);shape.closePath();
    const geo=new T.ShapeGeometry(shape),pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const pt=xyz(u+pos.getX(i),.13+pos.getY(i),0);pos.setXYZ(i,pt.x,pt.y,pt.z)}
    geo.computeVertexNormals();add(geo,greens[(j+1)%4]);geo.dispose();
   }
   for(const u of [0,width])trim([[u,.10],[u,1.70],[u,top(u)]],.069,cutGold);
   for(const y of [.14,.31])trim([[0,y],[1.19,y],[width,y]],.053);
   for(const h of [0,.14])trim(Array.from({length:9},(_,j)=>[j*width/8,top(j*width/8)-h]),.041,cutGold);
   for(const u of [.34,.91,1.54,2.1]){
    trim([[u,.28],[u*.83,1.22],[u+.12,2.2],[u,top(u)-.13]],.024);
    for(const sign of [-1,1])trim([[u*.84,1.26],[u+sign*.20,1.68],[u+sign*.26,2.16],[u+.10,2.49]],.021,cutGold);
   }
   const door=new T.Group();door.name='gate'+side;
   door.position.set(side*2.56,0,1.05);door.rotation.y=side*1.02;
   for(const [m,parts] of batch){
    const mesh=new T.Mesh(mergeGeometries(parts),m);
    mesh.castShadow=!m.transparent;mesh.receiveShadow=true;door.add(mesh);
    parts.forEach(p=>p.dispose());
   }
   root.add(door);batch=bins;
  }
  // Tie the two archivolts into a stone vault, including the inner soffit.
  arch(0,3.18,-.79,2.62,.38,1.85,plaster);
  arch(0,3.18,.10,2.57,.12,.11,cutGold);
  for(const face of [-.89,1.16]){
   const dir=Math.sign(face);
   arch(0,3.18,face,2.95,.09,.06,cutGold);
   arch(0,3.18,face,2.68,.19,.06,paint);
   for(const side of [-1,1]){
    const outline=[[0,6.64],[.40,6.28],[1.20,6.03],[2.14,5.34],[2.77,4.63],[3.34,4.42]];
    for(const [h,r] of [[0,.074],[-.15,.028]]){
     fillet(outline.map(([x,y])=>[x*side,y+h,face]),cutGold,r);
    }
    for(let j=0;j<6;j++){
     const u=j*.226+.10;
     const pt=(a,r)=>[side*r*Math.cos(a),3.18+r*Math.sin(a),face+.073*dir];
     fillet([pt(u,2.71),pt(u+.051,2.94),pt(u+.15,2.82),pt(u+.23,2.71)],cutGold,.021);
    }
    fillet([[.07,5.78],[.4,6.04],[.71,6.04],[.88,5.89],[.73,5.79],[.64,5.86]].map(([x,y])=>[side*x,y,face+.10*dir]),cutGold,.036);
   }
  }
  // Two rows give the vaulted gateway a visible interior and rear facade.
  for(const z of [-.82,.82]){
   arch(0,3.18,z,2.62,.43,.32,carved);arch(0,3.18,z+.10,2.54,.095,.42,blue);
   for(const sign of [-1,1]){
    const x=sign*2.81;add(spindle,plaster,x,0,z,1.18,1.30,1.18);
    for(const y of [.19,.39,2.72,3.02])ring(highlight,x,y,z,.40,.032);
    for(let j=0;j<8;j++){let a=j*Math.PI/4;add(geoBox,carved,x+.30*Math.cos(a),1.60,z+.30*Math.sin(a),.046,2.06,.046)}
   }
   for(let j=0;j<15;j++){let a=(j+.5)*Math.PI/15;add(sphere,highlight,2.83*Math.cos(a),3.18+2.83*Math.sin(a),z+.18,.069,.069,.10)}
  }
  const turret=lathe([[.61,0],[.68,.16],[.55,.30],[.48,3.8],[.68,3.96],[.68,4.23],[.38,4.43],[0,4.50]]);
  const cap=lathe([[.64,0],[.66,.09],[.48,.24],[.24,.68],[.12,1.02],[0,1.75]]);
  for(const s of [-1,1]){add(turret,plaster,s*3.54,0,0);add(cap,blue,s*3.54,4.19,0);ring(highlight,s*3.54,4.22,0,.63,.055)}
  const lampGlass=mat('#ffda96',.21,{emissive:'#ffb95c',emissiveIntensity:.48});
  for(const side of [-1,1]){
   const x=side*2.92;
   for(const z of [1.30,-1.32]){
    add(geoBox,lead,x,2.49,z,.29,.07,.32);
    add(geoBox,lead,x,2.427,z*.83,.067,.066,.42);
    fillet([[x,2.13,z*.76],[x,2.36,z*.89],[x,2.43,z]],lead,.026);
    add(sphere,lampGlass,x,2.69,z,.14,.21,.14);
    for(const a of [-1,1])add(geoBox,lead,x+a*.114,2.69,z,.022,.37,.022);
    add(sphere,cutGold,x,2.93,z,.18,.068,.18);
   }
   for(const face of [-.85,1.24]){
    for(let n=0;n<10;n++){
     const a=(n+.5)*Math.PI/21,r=2.825,px=side*r*Math.cos(a),py=3.18+r*Math.sin(a);
     add(sphere,cutGold,px,py,face,.043,.082,.042,0,0,side*(a+.47));
    }
   }
  }
  const jewel=new T.OctahedronGeometry(1,0);
  for(const face of [-1,1]){
   const z=face<0?-.99:1.29;
   add(jewel,lead,0,6.12,z,.52,.61,.19);
   add(jewel,cutGold,0,6.12,z+.09*face,.45,.54,.17);
   add(jewel,gem,0,6.12,z+.18*face,.354,.43,.22);
   for(const side of [-1,1]){
    const x=side*3.54;
    for(let j=-2;j<3;j++){
     const a=j*.53;
     fillet([[.54,.65],[.52,1.62],[.50,3.6],[.61,3.87]].map(([r,y])=>[x+r*Math.sin(a),y,face*r*Math.cos(a)]),cutGold,.019);
     fillet([[.66,4.27],[.49,4.45],[.25,4.88],[.13,5.22],[0,5.86]].map(([r,y])=>[x+r*Math.sin(a),y,face*r*Math.cos(a)]),cutGold,.016);
    }
    add(jewel,cutGold,x,4.064,face*.69,.13,.17,.066);
    add(jewel,gem,x,4.064,face*.74,.082,.115,.047);
   }
  }
  for(const side of [-1,1]){
   add(jewel,cutGold,side*3.54,5.93,0,.114,.28,.114);
   for(const y of [3.96,4.29])ring(cutGold,side*3.54,y,0,.678,.033);
  }
  jewel.dispose();
  for(const side of [-1,1])for(const h of [.48,.67,1.83,2.87,3.76])ring(lead,side*3.54,h,0,h<.7?.59:.496,.024);
 }else{
  const body=lathe([[1.92,0],[1.99,.11],[1.94,.24],[1.77,.44],[1.82,1.55],[1.80,2.45],[1.93,2.56],[1.93,2.70]]);
  add(body,paint);
  const cap=lathe([[2.14,0],[2.16,.10],[2.11,.18],[1.96,.24],[1.87,.52],[1.55,.97],[.98,1.33],[.42,1.54],[.17,1.68],[.08,1.90],[0,2.09]]);
  add(cap,blue,0,2.66,0);
  for(const [r,y] of [[1.97,.18],[1.83,.54],[1.87,2.43],[2.14,2.79],[1.77,3.32],[1.17,3.90]])ring(porcelain?carved:highlight,0,y,0,r,.038);
  // Curved standing seams follow the roof profile on every side.
  for(let j=0;j<16;j++){let a=j*Math.PI/8;const pts=[[2.11,2.84],[1.96,2.92],[1.84,3.22],[1.53,3.65],[.97,4.01],[.42,4.22],[.17,4.37]].map(([r,y])=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a)));
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.023,5,false);add(g,porcelain?carved:highlight);g.dispose();
  }
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4,door=j===0,r=1.81;
   const w=door?.63:.405,base=door?0:.82,h=door?1.62:.87;
   const at=(g,m,u,y,out,sx,sy,sz)=>add(g,m,Math.sin(a)*out+Math.cos(a)*u,y,Math.cos(a)*out-Math.sin(a)*u,sx,sy,sz,0,a);
   at(geoBox,shadow,0,base+h*.50,r,.05+2*w,h,.13);
   at(geoBox,door?carved:pane,0,base+h*.5,r+.075,2*w-.09,h-.07,.08);
   arch(Math.sin(a)*(r+.13),base+h,Math.cos(a)*(r+.13),w,.105,.09,carved,a);
   const half=new T.Shape();half.absarc(0,0,w,0,Math.PI,false);half.closePath();const fan=new T.ShapeGeometry(half);
   at(fan,pane,0,base+h,r+.13,1,1,1);fan.dispose();
   for(const k of [-1,1])at(geoBox,carved,k*(w+.05),base+h/2,r+.13,.11,h,.16);
   at(geoBox,blue,0,base+h,r+.20,2*w+.11,.065,.09);
   if(door){
    for(const side of [-1,1])for(const y of [.39,1.13]){
     at(geoBox,shadow,side*.257,y,r+.126,.458,.612,.044);
     at(geoBox,carved,side*.257,y,r+.149,.413,.562,.04);
    }
    at(sphere,highlight,.36,.77,r+.214,.067,.067,.073);
   }else{
    at(geoBox,carved,0,base-.036,r+.16,w*2+.28,.087,.29);
    at(geoBox,carved,0,base+h*.53,r+.16,.045,h,.07);at(geoBox,carved,0,base+h*.52,r+.16,w*2,.048,.07)}
  }
  if(emerald||porcelain){
   const trim=porcelain?blue:highlight;
   // A walk-round columned loggia opens toward the street. Its three arches support a tiled canopy.
   for(const x of [-1.48,-.50,.50,1.48]){
    add(spindle,porcelain?paint:plaster,x,0,1.78,.46,.77,.46);
    add(sphere,trim,x,2.49,1.80,.067,.13,.067);
   }
   for(let j=-1;j<=1;j++){arch(j*.99,1.88,1.73,.40,.091,.21,carved);arch(j*.99,1.88,1.92,.38,.044,.063,trim)}
   add(geoBox,carved,0,2.44,1.69,3.33,.12,.71);
   for(let j=0;j<12;j++){const x=-1.44+j*.26;add(sphere,trim,x,2.52,1.91,.09,.055,.07)}
   add(geoBox,carved,0,.065,1.66,3.32,.13,.88);
   // Each panel follows the same curved tension line, including the scalloped hem.
   const linen=scannedSurface('linen','#f6e8c9',1.4),stripe=scannedSurface('linen',porcelain?'#9aabc9':'#7aa693',1.4);
   linen.side=stripe.side=T.DoubleSide;
   for(let j=0;j<13;j++){
    const flap=new T.PlaneGeometry(1,1,6,6),p=flap.attributes.position;
    for(let i=0;i<p.count;i++){
     const u=.5+p.getX(i),t=.5-p.getY(i),hem=Math.max(0,(t-.8)/.2);
     p.setXYZ(i,-1.67+(j+u)*3.34/13,2.82-.53*t-.14*Math.sin(t*Math.PI)-hem*(.075+.094*Math.sin(Math.PI*u)),1.31+1.04*Math.min(1,t/.8));
    }
    flap.computeVertexNormals();add(flap,j%2?stripe:linen);flap.dispose();
   }
   const jardiniere=lathe([[.22,0],[.20,.09],[.30,.25],[.33,.45],[.36,.50],[.33,.54],[.27,.49]]),leaf=mat('#657e46');
   const blooms=mat(porcelain?'#e88b9b':'#d84240'),bud=new T.SphereGeometry(1,6,4);
   const blade=new T.OctahedronGeometry(1);
   for(const side of [-1,1]){
    const x=side*1.31,z=1.99;add(jardiniere,porcelain?paint:carved,x,.14,z);
    for(let i=0;i<23;i++){
     const a=i*2.399,r=.31*Math.sqrt(i/23),px=x+r*Math.cos(a),pz=z+r*Math.sin(a),y=.73+.17*(1-r/.31);
     add(blade,leaf,px,y,pz,.061,.148,.036,.79*Math.sin(a),0,-.81*Math.cos(a));
     if(i%2===0){
      for(let k=0;k<5;k++){
       const angle=a+k*Math.PI*.40,dx=.033*Math.cos(angle),dz=.033*Math.sin(angle);
       add(bud,blooms,px+dx,y+.098-.7*dz,pz+dz,.038,.032,.027,.54,angle,.17);
      }
      add(bud,highlight,px,y+.112,pz+.016,.025,.026,.025);
     }
    }
   }
   jardiniere.dispose();blade.dispose();bud.dispose();
  }

  if(porcelain){const handle=new T.TorusGeometry(.80,.125,10,40);add(handle,paint,1.83,1.55,0,.88,1,1);handle.dispose()}
 }
 for(const [m,parts] of bins){const combined=mergeGeometries(parts);parts.forEach(p=>p.dispose());const mesh=new T.Mesh(combined,m);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;root.add(mesh)}
 masters.set(kind,root);return root.clone();
}

// A curtain wall carries the corner towers and a single central keep.
export function emeraldCitadel(west=false){
 const key=west?'western-castle':'citadel';
 if(masters.has(key))return masters.get(key).clone();
 const root=new T.Group(),buckets=new Map();
 function surface(col,key,roughness=.8){const tex=new T.TextureLoader().load(worldMedia[key]);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return new T.MeshStandardMaterial({color:col,map:tex,roughness})}
 const stone=surface(west?'#998ba6':'#c8d4c4','streetStone'),trim=surface(west?'#d2bbba':'#e5d9b7','stoneSurface'),
 roof=west?surface('#633885','stoneSurface',.38):polishedEmerald(),
 glazing=west?new T.MeshStandardMaterial({color:'#f8b565',emissive:'#d87632',emissiveIntensity:.75}):polishedEmerald(true);
 const relief=new T.TextureLoader().load(worldMedia.fieldstoneN);relief.wrapS=relief.wrapT=T.RepeatWrapping;stone.normalMap=relief;stone.normalScale.set(.27,.27);
 const bronze=new T.MeshStandardMaterial({color:'#93703e',metalness:.55,roughness:.43});
 const dark=new T.MeshStandardMaterial({color:'#33504d'}),gold=new T.MeshStandardMaterial({color:'#e5c381',metalness:.38,roughness:.45});
 const unit=new T.BoxGeometry(),o=new T.Object3D();
 function add(g,m,x,y,z,w=1,h=1,l=1,angle=0){
  o.position.set(x,y,z);o.scale.set(w,h,l);o.rotation.set(0,angle,0);o.updateMatrix();
  const part=g.index?g.toNonIndexed():g.clone();part.applyMatrix4(o.matrix);
  const p=part.attributes.position,n=part.attributes.normal,uv=part.attributes.uv;
  for(let i=0;i<p.count;i++){const up=Math.abs(n.getY(i))>.71,side=Math.abs(n.getX(i))>Math.abs(n.getZ(i));
   uv.setXY(i,(up?p.getX(i):side?p.getZ(i):p.getX(i))*.37,(up?p.getZ(i):p.getY(i))*.37)}
  if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(part);
 }
 const cylinder=new T.CylinderGeometry(1,1.035,1,32),cone=new T.ConeGeometry(1,1,32);
 const cut=new T.OctahedronGeometry(1,0),ribGeo=new T.CylinderGeometry(1,1,1,8);
 const lancet=new T.Shape();lancet.moveTo(-.5,0);lancet.lineTo(.5,0);lancet.lineTo(.5,.66);lancet.quadraticCurveTo(.48,.81,0,1);lancet.quadraticCurveTo(-.48,.81,-.5,.66);lancet.closePath();
 const arch=new T.ExtrudeGeometry(lancet,{depth:.09,bevelEnabled:false,curveSegments:6});
 function windowAt(x,y,z,a,w,h){
  const front=(d)=>[x+Math.sin(a)*d,z+Math.cos(a)*d];
  function plate(material,offset,width,height,dy){const [px,pz]=front(offset);add(arch,material,px,y+dy,pz,width,height,1,a)}
  plate(trim,0,w*1.22,h+.13,-.06);plate(dark,.072,w,h,0);plate(glazing,.137,w*.78,h*.90,.042);
  const [px,pz]=front(.24);add(unit,bronze,px,y+h*.46,pz,.033,h*.83,.035,a);
  add(unit,gold,px,y+h*.48,pz,w*.75,.034,.035,a);add(unit,trim,px,y-.035,pz,w*1.30,.10,.24,a);
 }
 const roofProfile=[[1.24,0],[1.27,.024],[1.14,.11],[.89,.24],[.58,.43],[.37,.62],[.16,.84],[.049,1.0],[0,1.02]];
 function tower(x,z,r,h){
  add(cylinder,stone,x,h*.5,z,r,h,r);add(cylinder,trim,x,.26,z,r*1.17,.52,r*1.17);
  for(const level of [.48,.88,.99])add(cylinder,trim,x,level*h,z,r*1.09,.095,r*1.09);
  const cap=r*2.95;
  const tiles=new T.LatheGeometry(roofProfile.map(([rr,t])=>new T.Vector2(rr*r,t*cap)),12);add(tiles,roof,x,h,z);tiles.dispose();
  for(let j=0;j<12;j++){const a=j*Math.PI/6,pts=roofProfile.slice(0,-1).map(([rr,t])=>new T.Vector3(Math.sin(a)*rr*r,h+t*cap,Math.cos(a)*rr*r));
   const seam=new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.017+.005*r,5,false);add(seam,bronze,x,0,z);seam.dispose()}
  add(cut,glazing,x,h+cap+.17,z,.105*r,.28*r,.105*r);add(cone,gold,x,h+cap+.45*r,z,.046*r,.37*r,.046*r);
  for(let j=0;j<8;j++){const a=j*Math.PI/4;
   windowAt(x+Math.sin(a)*r,h*.64,z+Math.cos(a)*r,a,.57*r,h*.20);
   const b=a+Math.PI/8;add(ribGeo,trim,x+Math.sin(b)*r,h*.70,z+Math.cos(b)*r,.055,h*.40,.055);
  }
 }
 for(const side of [-1,1]){
  add(unit,stone,side*4.72,1.64,0,.69,3.28,7.4);
  add(unit,trim,side*4.72,3.28,0,.84,.24,7.4);
  for(let j=0;j<10;j++)add(unit,stone,side*4.72,3.65,-3.25+j*.73,.70,.66,.43);
  add(unit,stone,0,1.64,side*3.49,9.4,3.28,.70);
  add(unit,trim,0,3.28,side*3.49,9.50,.24,.84);
  for(let j=0;j<13;j++)add(unit,stone,-4.35+j*.73,3.65,side*3.49,.44,.66,.70);
  for(const z of [-3.48,3.48])tower(side*4.70,z,.95,5.05);
 }
 add(unit,stone,.0,3.6,-.51,5.8,7.2,3.86);add(unit,trim,0,7.13,-.51,6.05,.31,4.07);
 for(const side of [-1,1])for(const x of [-2.13,-1.07,0,1.07,2.13])windowAt(x,4.38,-.51+side*1.95,side<0?Math.PI:0,.64,1.92);
 tower(0,-.66,1.63,10.74);for(const x of [-2.75,2.75])tower(x,-1.96,.84,7.69);
 for(const x of [-1.36,1.36])tower(x,3.93,.67,4.8);
 const gate=new T.Shape();gate.moveTo(-.83,0);gate.lineTo(.83,0);gate.lineTo(.83,1.64);gate.absarc(0,1.64,.83,0,Math.PI,false);gate.closePath();
 const door=new T.ExtrudeGeometry(gate,{depth:.12,bevelEnabled:false});add(door,dark,0,0,3.87);door.dispose();
 for(const [m,parts] of buckets){const g=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());const mesh=new T.Mesh(g,m);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;root.add(mesh)}
 cut.dispose();ribGeo.dispose();arch.dispose();unit.dispose();cylinder.dispose();cone.dispose();masters.set(key,root);return root.clone();
}
