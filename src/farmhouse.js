import * as T from 'three';
import {windowLight} from './window-light.js';
import {scannedSurface} from './scanned-surfaces.js';
import {windowGlass,paintedWood} from './surface-details.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cloth, cushion, coverlet, quiltEdge } from './textiles.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const materials=new Map();
function surface(color,texture='',normal='',options={}){
 const key=[color,texture,normal,JSON.stringify(options)].join('|');
 if(!materials.has(key)){
  const p={color,roughness:.82,...options};
  for(const [name,id] of [['map',texture],['normalMap',normal]])if(id){
   const map=new T.TextureLoader().load(worldMedia[id]);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
   if(name==='map')map.colorSpace=T.SRGBColorSpace;p[name]=map;
  }
  materials.set(key,new T.MeshStandardMaterial(p));
 }
 return materials.get(key);
}
function group(p,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);p.add(o);return o}
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o}
function box(p,m,x,y,z,w,h,d,period=2){
 const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++){const face=i>>2;uv.setXY(i,(uv.getX(i)*(face<2?d:w)+(face<2?z-d/2:x-w/2))/period,(uv.getY(i)*(face===2||face===3?d:h)+(face===2||face===3?z-d/2:y-h/2))/period)}
 return mesh(p,g,m,x,y,z);
}
function tube(p,m,points,r){
 const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
 return mesh(p,new T.TubeGeometry(curve,Math.max(3,points.length*2),r,7,false),m);
}
function ball(p,m,x,y,z,rx,ry,rz){const o=mesh(p,new T.SphereGeometry(1,16,10),m,x,y,z);o.scale.set(rx,ry,rz);return o}
function glazedSash(g,mid,lo,hi,width,glass,wood,bead,brass){
 const center=(lo+hi)/2;
 for(const [left,right] of [[mid-width/2,mid],[mid,mid+width/2]]){
  const cx=(left+right)/2,w=right-left;
  for(const [bottom,top,depth] of [[lo,center,-.045],[center,hi,.015]]){
   const y=(bottom+top)/2,h=top-bottom;
   mesh(g,new T.PlaneGeometry(w-.042,h-.049),glass,cx,y,depth);
   for(const side of [-1,1]){
    box(g,wood,cx+side*(w/2-.014),y,depth,.028,h,.075);
    box(g,wood,cx,y+side*(h/2-.020),depth,w,.040,.082);
    box(g,bead,cx+side*(w/2-.029),y,depth-.019,.013,h-.058,.026).rotation.y=side*.24;
    box(g,bead,cx,y+side*(h/2-.039),depth-.020,w-.049,.014,.028).rotation.x=-side*.27;
   }
  }
 }
 box(g,wood,mid,center,-.074,width+.04,.065,.092);
 // A keeper on the upper sash receives the curved thumb catch of the lower one.
 const foot=box(g,brass,mid,center+.041,-.072,.106,.019,.080);
 for(const dx of [-.037,.036])ball(g,brass,foot.position.x+dx,center+.052,-.075,.009,.004,.009);
 box(g,brass,mid+.025,center+.057,-.031,.050,.035,.027);
 tube(g,brass,[[mid-.02,center+.055,-.085],[mid-.022,center+.084,-.070],[mid+.022,center+.080,-.038]],.010);
}
// Bake the static pieces together within each removable wall or selectable item.
function batch(root){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),buckets=new Map(),parts=[];
 root.traverse(o=>{if(!o.isMesh||o.userData.curtain)return;
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
  if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(geo);parts.push(o);
 });
 for(const o of parts){o.removeFromParent();o.geometry.dispose()}
 for(const [m,geos] of buckets){const g=mergeGeometries(geos,false);for(const geo of geos)geo.dispose();const o=mesh(root,g,m);o.castShadow=!m.transparent;o.userData.privateGeo=true}
}

export function farmhouse(){
 const root=new T.Group(),shell={},fixed=group(root),curtains=[];
 const siding=paintedWood(surface('#b7bdaf','clapboard','clapboardN')),wood=surface('#c9b390','farmBoards'),paint=paintedWood(surface('#e0dacf','clapboard','clapboardN'));
 const shutterWood=scannedSurface('oak','#a3bea5',1.15),porchTrim=scannedSurface('lime','#fff3cd',1.3);
 const lining=surface('#e5dfc4','sprigPaper'),slate=surface('#bab4a7','roofSlate','roofSlateN'),stone=surface('#a99d88','fieldstone','fieldstoneN');
 const dark=surface('#4c4239'),metal=surface('#554c43','','',{metalness:.48,roughness:.44}),brass=surface('#ba9253','','',{metalness:.52,roughness:.38});
 const sashWood=scannedSurface('oak','#ffe6be',1.8),putty=surface('#e4d9bd'),reveal=surface('#8e816c','farmBoards');
 const glass=windowGlass(true),linen=scannedSurface('linen','#fff4d9',3);linen.side=T.DoubleSide;
 box(fixed,stone,0,-.22,0,7.8,.44,6.16);const boards=surface('#fff3dd','farmBoards','',{roughness:.42});
 // Preserve the wood's actual grain direction on both the decking and boards.
 for(const m of [boards,wood,reveal]){m.bumpMap=m.map;m.bumpScale=.013}
 wood.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.75))*vec3(1.06,.94,.84);`);
 };
 // Project the openings in house space. The oblique footprint stays attached to the
 // floor through camera orbits and the flight; its luminance retains the board grain.
 boards.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 floorPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorPoint=position;');
  shader.fragmentShader='varying vec3 floorPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.638))*vec3(1.24,1.09,.95);`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float span=floorPoint.x+3.82;
   vec2 pane=vec2(floorPoint.z-.52*span, floorPoint.y+.48*span-1.68);
   vec2 fall=1.-smoothstep(vec2(.90,.57),vec2(1.02,.64),abs(pane));
   vec2 bars=smoothstep(vec2(.015,.021),vec2(.055,.059),abs(pane));
   float sun=fall.x*fall.y*bars.x*bars.y;
   float depth=floorPoint.z+3.;
   float door=1.-smoothstep(.69,.80,abs(floorPoint.x-depth*1.92));
   door*=1.-smoothstep(2.15,2.26,depth*.92);
   float incoming=max(sun,door);
   float skirting=smoothstep(0.,.46,min(3.79-abs(floorPoint.x),2.94-abs(floorPoint.z)));
   diffuseColor.rgb*=.66+.34*skirting;
   float bounced=exp(-dot(pane,pane)*.71);
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.69,.31,.09)*bounced;
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(4.5,2.4,.88)*incoming;`);
 };
 box(fixed,boards,0,.021,0,7.7,.07,6.06,2.2);
 for(let sign of [-1,1]){box(fixed,stone,0,-.016,sign*3.21,1.72,.14,.36);box(fixed,wood,0,.071,sign*3.04,1.57,.085,.26)}
 function wall(name,x,z,angle,half,door){
  const g=group(root,x,0,z);shell[name]=g;g.rotation.y=angle;
  function panel(a,b,lo,hi){
   if(b-a<.001||hi-lo<.001)return;box(g,siding,(a+b)/2,(lo+hi)/2,0,b-a,hi-lo,.15,1.65);
   box(g,lining,(a+b)/2,(lo+hi)/2,-.083,b-a,hi-lo,.025);
  }
  const spans=door?[[-half,-.78],[.78,half]]:[[-half,half]];
  for(const [a,b] of spans){
   const mid=(a+b)/2,w=door?1.14:2.08,lo=1.04,hi=2.32;
   panel(a,mid-w/2,0,2.88);panel(mid+w/2,b,0,2.88);panel(mid-w/2,mid+w/2,0,lo);panel(mid-w/2,mid+w/2,hi,2.88);
   const casing=scannedSurface('lime','#e9dfc6',1.4);
   for(const side of [-1,1]){
    box(g,reveal,mid+side*(w/2+.012),(lo+hi)/2,-.015,.043,hi-lo+.11,.225);
    box(g,casing,mid+side*(w/2+.066),(lo+hi)/2,-.124,.090,hi-lo+.19,.075);
    box(g,putty,mid+side*(w/2+.102),(lo+hi)/2,-.164,.018,hi-lo+.2,.024);
   }
   glazedSash(g,mid,lo,hi,w,glass,sashWood,putty,brass);
   box(g,casing,mid,hi+.044,-.129,w+.23,.098,.082);
   box(g,putty,mid,hi+.098,-.141,w+.28,.031,.113);
   box(g,casing,mid,lo-.079,-.135,w+.12,.11,.085);
   box(g,sashWood,mid,lo-.005,-.133,w+.28,.055,.265);
   box(g,putty,mid,lo-.026,-.249,w+.30,.021,.04);
   box(g,sashWood,mid,lo-.008,.102,w+.16,.071,.22).rotation.x=.08;
   for(const side of [-1,1]){
    const sx=mid+side*(w/2+.20);box(g,shutterWood,sx,1.68,.105,.28,1.35,.067);
    for(let j=0;j<11;j++)box(g,shutterWood,sx,1.10+j*.109,.147,.245,.054,.066).rotation.x=-.32;
   }
   box(g,wood,mid,.15,-.12,b-a,.21,.075);box(g,paint,mid,2.78,-.105,b-a,.10,.10);
   if(!door){
    for(let side of [-1,1]){
     const geo=new T.PlaneGeometry(.57,1.42,32,29),v=geo.attributes.position;
     const points=[];
     for(let i=0;i<v.count;i++){const px=v.getX(i),py=v.getY(i),t=(.71-py)/1.42;
      const x=px*(1-.42*Math.sin(t*Math.PI))+.11*side*Math.sin(t*Math.PI);
      const y=py+.024*Math.cos(px*42)*t,z=.047*Math.cos(px*46+t*.9)-.065*Math.sin(t*Math.PI);
      points.push([x,y,z,t]);v.setXYZ(i,x,y,z)}
     geo.computeVertexNormals();const panel=mesh(g,geo,cloth(),mid+side*.94,1.73,-.24);
     panel.userData.curtain=panel.userData.privateGeo=true;
     curtains.push(time=>{if(!g.visible)return;for(let i=0;i<v.count;i++){const [x,y,z,t]=points[i];
      const billow=t*t*(.086*Math.sin(time*1.47+side+.84*t+x*3)+.044*Math.sin(time*2.23-2*t+angle));
      v.setXYZ(i,x+billow*.36,y+Math.abs(billow)*.14,z-billow)}v.needsUpdate=true;geo.computeVertexNormals()});
     for(let j=0;j<6;j++){const ring=mesh(g,new T.TorusGeometry(.041,.008,6,16),brass,mid+side*.94-.24+j*.096,2.465,-.23);ring.rotation.y=Math.PI/2}
    }
    box(g,metal,mid,2.50,-.23,2.65,.035,.045);
   }
  }
  if(door){
   panel(-.78,.78,2.23,2.88);
   for(let side of [-1,1])box(g,paint,side*.80,1.15,.0,.13,2.33,.31);
   box(g,paint,0,2.27,0,1.78,.14,.34);
   // The actual door leaf rests open against the outside of the wall.
   const hinge=group(g,.78,0,.135);hinge.rotation.y=-.72;const leaf=group(hinge,.615,0,0);box(leaf,wood,0,1.08,0,1.23,2.12,.07);
   for(let y of [.58,1.54]){box(leaf,paint,0,y,.05,.96,.70,.048);box(leaf,wood,0,y,.082,.82,.56,.04)}
   ball(leaf,brass,-.46,1.05,.14,.044,.044,.045);
  }
  for(const i of [-1,1])box(g,paint,i*(half-.05),1.47,.08,.14,2.95,.14);
  box(g,wood,0,2.92,.02,half*2+.12,.14,.22);
  return g;
 }
 wall('back',0,3,0,3.84,true);wall('front',0,-3,Math.PI,3.84,true);
 wall('right',3.82,0,Math.PI/2,3,false);wall('left',-3.82,0,-Math.PI/2,3,false);
 const roof=shell.roof=group(root),pitch=.44,crest=4.88;
 for(const side of [-1,1]){
  const panel=box(roof,slate,side*2.1,crest-2.1*Math.tan(pitch),0,4.2/Math.cos(pitch),.16,6.72,1.9);panel.rotation.z=-side*pitch;
  box(roof,paint,side*4.16,2.91,0,.14,.22,6.79);
  for(const z of [-3.32,3.32])box(roof,paint,side*2.1,crest-2.1*Math.tan(pitch)-.052,z,4.2/Math.cos(pitch),.17,.10).rotation.z=-side*pitch;
 }
 box(roof,metal,0,crest+.071,0,.19,.12,6.84);
 for(const z of [-3,3]){
  const gable=new T.BufferGeometry();gable.setAttribute('position',new T.Float32BufferAttribute([-3.84,2.92,0,3.84,2.92,0,0,4.84,0],3));
  gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,4.7,0,2.35,1.18],2));gable.computeVertexNormals();
  mesh(roof,gable,paintedWood(surface('#b8beaf','clapboard','clapboardN',{side:T.DoubleSide})),0,0,z);
  box(roof,paint,0,2.97,z+Math.sign(z)*.1,7.7,.13,.18);
  const face=Math.sign(z),attic=group(roof,0,3.58,z+face*.13);
  box(attic,dark,0,0,0,.95,.91,.06);
  for(const sign of [-1,1]){
   box(attic,shutterWood,sign*.64,0,0,.25,.91,.078);
   for(let j=0;j<7;j++)box(attic,sashWood,sign*.64,-.33+j*.102,face*.052,.20,.043,.039);
   box(attic,paint,sign*.46,0,face*.057,.072,.98,.09);
  }
  box(attic,glass,0,0,face*.045,.82,.78,.024);box(attic,paint,0,0,face*.089,.045,.79,.038);
  for(const y of [-.45,.45,0])box(attic,paint,0,y,face*.075,.982,.052,.085);
  box(attic,porchTrim,0,-.48,face*.087,1.03,.07,.161);

 }
 // The road-facing entrance has its own wrap of decking, posts and a shed roof.
 const entry=shell.front;
 for(let i=0;i<23;i++)box(entry,wood,(i-11)*.267,.069,.70,.261,.105,1.48,1.85);
 box(entry,stone,0,.001,.70,6.21,.096,1.48,1.1);
 for(const x of [-2.86,-1.61,1.61,2.86]){
  box(entry,stone,x,.17,1.31,.24,.20,.24);
  box(entry,porchTrim,x,1.39,1.31,.113,2.39,.113);
  for(const h of [.36,2.44])box(entry,porchTrim,x,h,1.31,.161,.09,.16);
  const spindle=new T.LatheGeometry([[.106,.34],[.114,.39],[.091,.45],[.068,.58],[.097,.61],[.093,.66],[.07,.69],[.084,1.04],[.061,1.73],[.082,2.20],[.112,2.24],[.105,2.31],[.119,2.42]].map(p=>new T.Vector2(...p)),14);
  mesh(entry,spindle,porchTrim,x,0,1.31);
  const inward=-Math.sign(x);
  tube(entry,porchTrim,[[x,2.03,1.36],[x+inward*.12,2.30,1.36],[x+inward*.36,2.45,1.36],[x+inward*.48,2.49,1.36]],.032);
  box(entry,shutterWood,x+inward*.16,2.35,1.31,.068,.49,.068).rotation.z=-inward*.76;
 }
 for(let j=-13;j<=13;j++)box(entry,porchTrim,j*.226,2.48,1.36,.081,.108,.11);
 box(entry,porchTrim,0,2.58,1.31,6.30,.15,.16);
 box(entry,slate,0,2.85,.74,6.52,.12,1.82,1.6).rotation.x=.24;
 box(entry,porchTrim,0,2.64,1.60,6.50,.11,.09);
 const lantern=group(entry,-1.12,1.98,.23);
 box(lantern,metal,0,.17,.04,.045,.06,.28);box(lantern,metal,0,-.015,.14,.16,.22,.14);
 box(lantern,surface('#f2c36e','','',{emissive:0xffb552,emissiveIntensity:1.4}),0,-.009,.15,.126,.16,.146);
 for(const side of [-1,1])box(lantern,metal,side*.062,-.01,.23,.012,.17,.014);
 box(lantern,metal,0,.097,.15,.19,.028,.18);
 // A shallow porch shelters the front door. Its posts leave the centre aisle open.
 const porch=shell.back;box(porch,wood,0,.087,.61,4.40,.12,1.29,1.8);
 box(porch,stone,0,.024,1.37,1.65,.091,.37);
 for(let x of [-2.08,2.08]){
  box(porch,stone,x,.22,1.15,.28,.29,.28);box(porch,paint,x,1.46,1.15,.13,2.38,.13);
  box(porch,paint,x,2.46,1.15,.21,.17,.21);
  box(porch,wood,x-Math.sign(x)*.16,2.43,1.15,.075,.56,.09).rotation.z=-Math.sign(x)*.72;
 }
 box(porch,paint,0,2.64,1.15,4.53,.17,.19);box(porch,slate,0,2.82,.58,4.67,.095,1.60,1.35).rotation.x=.20;
 for(const facade of [entry,porch]){
  const wide=facade===entry?2.85:2.05,depth=facade===entry?1.30:1.14;
  // Short rails flank the opening, leaving the full central route into the house.
  for(const sign of [-1,1]){
   const inner=1.48,span=wide-inner;
   box(facade,porchTrim,sign*(inner+span/2),.79,depth,span,.073,.075);
   box(facade,porchTrim,sign*(inner+span/2),.24,depth,span,.043,.055);
   for(let j=0;j<=Math.floor(span/.15);j++)
    box(facade,porchTrim,sign*(inner+.14*j),.51,depth,.032,.52,.04);
   const basket=group(facade,sign*(wide-.17),1.89,depth-.22);
   tube(basket,metal,[[0,.61,0],[-.13,.02,.04]],.007);tube(basket,metal,[[0,.61,0],[.13,.02,.04]],.007);
   mesh(basket,new T.CylinderGeometry(.17,.11,.16,16),shutterWood,0,-.045,0);
   const green=surface('#74835b');
   for(let j=0;j<13;j++){const a=j*2.4;
    tube(basket,green,[[0,.02,0],[.13*Math.cos(a),.11,.13*Math.sin(a)],[.21*Math.cos(a),-.08-(j%3)*.035,.21*Math.sin(a)]],.012);
    ball(basket,green,.16*Math.cos(a),.024,.16*Math.sin(a),.037,.06,.047);
   }
  }
 }
 for(let z of [-2.75,-1.25,.25,1.75,2.75]){box(roof,wood,0,2.99,z,7.65,.14,.13);for(let k of [-1,1])box(roof,wood,k*1.9,3.91,z,4.31,.14,.12).rotation.z=-k*pitch}
 const brick=surface('#98725d','fieldstone','fieldstoneN');box(roof,brick,-2,4.42,-1.9,.66,1.9,.64,.75);
 box(roof,stone,-2,5.37,-1.9,.82,.14,.81);box(roof,dark,-2,5.45,-1.9,.52,.04,.50);
 const bed=group(root,-2.5,0,-.82);bed.userData.spot='床底';
 const iron=surface('#514840','','',{metalness:.56,roughness:.56}),wornBrass=surface('#ba975c','','',{metalness:.62,roughness:.39});
 bed.scale.x=.91;
 box(bed,wood,0,.50,0,1.59,.087,2.23);
 mesh(bed,new RoundedBoxGeometry(1.61,.245,2.23,5,.085),cloth(),0,.652,0);
 for(const x of [-.86,.86])for(const z of [-1.17,1.18]){
  const h=z<0?1.32:1.03;tube(bed,iron,[[x,.052,z],[x,h,z]],.026);
  for(const y of [.068,.095,.35,h-.07,h-.036])mesh(bed,new T.CylinderGeometry(.044,.046,.022,18),wornBrass,x,y,z);
  ball(bed,wornBrass,x,h+.033,z,.046,.056,.046);
 }
 for(const z of [-1.17,1.18]){
  const h=z<0?1.19:.93;
  tube(bed,iron,[[-.86,h-.07,z],[-.67,h+.011,z],[-.37,h+.10,z],[0,h+.144,z],[.37,h+.10,z],[.67,h+.011,z],[.86,h-.07,z]],.022);
  tube(bed,iron,[[-.86,.52,z],[.86,.52,z]],.018);
  for(const x of [-.56,0,.56]){tube(bed,iron,[[x,.52,z],[x,h+.133-.21*Math.abs(x),z]],.012);
   for(const sign of [-1,1]){const y=h-.04-.11*Math.abs(x);
    tube(bed,iron,[[x,y-.18,z],[x+sign*.046,y-.074,z],[x+sign*.126,y+.003,z],[x+sign*.178,y-.026,z],[x+sign*.163,y-.084,z],[x+sign*.125,y-.081,z]],.009);
   }
  }
 }
 mesh(bed,cushion(),cloth(),-.045,.878,-.82).rotation.set(.055,-.14,-.014);
 mesh(bed,coverlet(),cloth(true));quiltEdge(bed);
 const table=group(root,2.54,0,-1.55);table.userData.spot='窗台';box(table,wood,0,.95,0,1.40,.095,.86);
 for(const x of [-.6,.6])for(const z of [-.33,.33]){box(table,wood,x,.44,z,.095,.88,.095);ball(table,wood,x,.68,z,.09,.14,.09)}
 box(table,wood,0,.81,.0,1.24,.20,.67);ball(table,brass,0,.81,.37,.045,.037,.03);
 ball(table,paint,.39,1.16,-.12,.14,.20,.14);for(let k=0;k<7;k++){const x=.39+.16*Math.cos(k*2.4),z=-.12+.14*Math.sin(k*2.4),y=1.56+.08*Math.sin(k);tube(table,metal,[[.39,1.28,-.12],[x,y,z]],.007);for(let j=0;j<7;j++)ball(table,brass,x+.043*Math.cos(j*.898),y,z+.043*Math.sin(j*.898),.028,.022,.028)}
 const chair=group(table,-.25,0,.75);chair.rotation.y=-.30;box(chair,wood,0,.48,0,.47,.073,.44);
 for(const x of [-.19,.19])for(const z of [-.17,.17]){const h=z>0?.98:.47;box(chair,wood,x,h*.5,z,.056,h,.056)}
 for(let k=-2;k<=2;k++)box(chair,wood,k*.078,.77,.17,.031,.43,.036);box(chair,wood,0,1.02,.17,.49,.089,.057);
 const lamp=group(table,-.47,1.0,-.17);ball(lamp,brass,0,.073,0,.096,.068,.096);box(lamp,metal,0,.145,0,.068,.14,.068);
 ball(lamp,surface('#ffbc5d','','',{emissive:'#ffa742',emissiveIntensity:2.6}),0,.235,0,.028,.064,.028);
 ball(lamp,surface('#eed5a3','','',{transparent:true,opacity:.44}),0,.253,0,.069,.113,.069);
 const cabinet=group(shell.front,1.44,0,-.36);box(cabinet,wood,0,.61,0,.88,1.1,.44);
 for(let j=0;j<3;j++){box(cabinet,wood,0,.31+j*.30,-.24,.80,.26,.049);for(let x of [-.22,.22])ball(cabinet,brass,x,.32+j*.30,-.28,.027,.027,.023)}
 box(cabinet,wood,0,1.20,0,1.01,.078,.55);
 const shelf=group(shell.front,1.34,1.89,-.18);box(shelf,wood,0,0,-.07,.77,.061,.25);
 for(const x of [-.29,.29])tube(shelf,brass,[[x,-.21,.068],[x,-.08,-.012],[x,-.031,-.146]],.015);
 for(let k=0;k<6;k++)box(shelf,surface(['#a57854','#746752','#707c71'][k%3]),-.26+k*.10,.141+(k%3)*.0225,-.08,.081,.22+(k%3)*.045,.135);
 // Travel chest against the wall; evening light picks out the metal bands.
 box(shell.front,wood,2.92,.36,-.39,1.04,.65,.58);for(const x of [2.57,3.27])box(shell.front,metal,x,.37,-.40,.051,.68,.60);
 const clock=group(shell.front,-2.05,2.53,-.14);ball(clock,wood,0,0,0,.22,.22,.055);ball(clock,linen,0,0,-.045,.18,.18,.025);
 tube(clock,metal,[[.095,.05,-.073],[0,0,-.075],[-.02,.135,-.073]],.009);
 const picture=group(shell.front,-1.22,1.72,-.15);
 box(picture,wood,0,0,0,.59,.44,.07);box(picture,linen,0,0,-.047,.49,.35,.029);
 const view=new T.PlaneGeometry(.43,.29),framed=mesh(picture,view,surface('#e3d6ba','film-meadow'),0,0,-.065);framed.rotation.y=Math.PI;
 const bounced=new T.PointLight('#ffdaaf',9,7,2);bounced.position.set(-2.5,1.95,.7);root.add(bounced);
 const rug=mesh(fixed,new T.PlaneGeometry(3.18,2.12),surface('#fff5dc','ragRug','',{alphaTest:.48}),.28,.069,.26);rug.rotation.x=-Math.PI/2;
 const porchLamp=new T.PointLight('#ffb359',0,5,2);porchLamp.position.set(-.86,1.85,3.58);root.add(porchLamp);
 const lampGlow=new T.PointLight('#ffc470',6,3.2,2);lampGlow.position.set(2.1,1.42,-1.70);root.add(lampGlow);
 for(const a of [fixed,bed,table,...Object.values(shell)])batch(a);
 // These share their axis with the projected light on the boards. Keep the
 // beams on the removable left wall so cut-away shots cannot leave them floating.
 const rays=windowLight([[[0,1.68,-.19],[1.82,-.08,-3.67],.52],
   [[-.37,1.98,-.19],[1.76,.014,-4.22],.176],[[.37,1.98,-.19],[2.50,.014,-4.22],.23],
   [[-.41,1.32,-.19],[.92,.018,-2.90],.109]],'#ffdc9a',.094);
 rays.userData.privateGeo=true;shell.left.add(rays);
 root.userData.breeze=(time,evening)=>{rays.material.uniforms.density.value=evening?.128:.094;porchLamp.intensity=evening?22:0;if(glass.userData.lamplight)glass.userData.lamplight.value=evening?1:0;if(root.visible)for(const move of curtains)move(time)};
 root.userData.shell=shell;return root;
}
