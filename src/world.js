import {loadCast,bindCast,poseCast,passenger,dressProp} from './tripo.js';
import {createStork,flyHome,throughFlowers} from './rescues.js';
import {fitSpeech} from './speech.js';
import {stageDialogue} from './dialogue.js';
import {refineCast,performCast,refineQueen} from './cast-performance.js';
import {westernWitch,gingerCat} from './story-actors.js';
import * as T from 'three';
import {porcelainCup} from './porcelain.js';
import {wickerWalls} from './wicker.js';
import {cloudBanks} from './cloud-valley.js';
import {scannedSurface} from './scanned-surfaces.js';
import {prepareExpressions,performExpression,actorJoints,performGesture} from './dorothy-expression.js';
import {waystar,sizeWaystar} from './waystar.js';
import {numberedBrick,weatherTin} from './surface-details.js';
import {Countryside,stopDistance,roadX,creekDistance} from './countryside.js';
import {valleyWeight} from './flower-valley.js';
import {Butterflies,setNatureTime} from './living-world.js';
import {fallenTree} from './fallen-tree.js';
import {farmhouse} from './farmhouse.js';
import {clearWalk,walkStep,walkingRoute} from './walking.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), clamp=T.MathUtils.clamp;
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
const castNames=['Dorothy','Toto','Scarecrow','Tin-Woodman','Cowardly-Lion'];
const rooms=[
 ['room','room','meadow','meadow'],['meadow','forest3','forest3','forest3'],
 ['ravine','ravine','ravine','ravine'],['flowers','flowers','flowers','flowers'],
 ['green','west','west','forest3'],['palace','palace','festival','festival'],
 ['south','south','south','south']
];
// Positions are physical coordinates on the set, in metres. Each chapter is staged around its landmarks.
const routes=[
 [[-2.12,-2.1],[1.6,-4],[.4,-3],[1.7,-7.8]],
 [[2.3,-3.5],[-1.8,-3],[1.5,-4.7],[-1.4,-7.7]],
 [[-.8,-1],[-2.9,-3.6],[-1.69,-4.2],[2.1,-8]],
 [[-.8,-2.1],[-2.6,-4.7],[2,-5.7],[.8,-3]],
 [[.4,-5.6],[6.55,-2.4],[7.15,-5.5],[1.5,-4.5]],
 [[-2,-3],[1.7,-4.4],[2.3,-6.3],[-2.1,-3.7]],
 [[-1,-3.1],[2,-6.4],[-1.1,-4.4],[.5,-6]]
];
const cache=new Map(),textures=new Map(),geometry=new Map(),mats=new Map();
function model(name){if(!cache.has(name)){let b=Uint8Array.from(atob(worldMedia[name]),s=>s.charCodeAt(0));cache.set(name,new GLTFLoader().parseAsync(b.buffer,''))}return cache.get(name)}
function tex(k){if(!textures.has(k)){let t=new T.TextureLoader().load(worldMedia[k]);t.colorSpace=T.SRGBColorSpace;textures.set(k,t)}return textures.get(k)}
function poseStrawArms(f,wave=0,t=0,swing=0){
 for(const [index,arm] of f.liftingArms.entries()){
  const side=index?1:-1,raise=index?wave:0;
  arm.rotation.set(side*swing-.05,0,-side*.37+.82*raise);
  arm.elbow.rotation.set(-.12-.12*raise,0,side*.055+raise*(1.74+.23*Math.sin(t*3.25)));
 }
}
const strawFrameYaw=-.72;
const hangingHeight=.16;
function cornfieldFrame(world){
 const distance=stopDistance(1,0);
 const x=roadX(distance)+4.83,z=world.country.offset-distance-.71;
 return V(x,world.footing(x,z),z);
}
function supportedSleeves(straw,weight,time){
 for(const [index,arm] of straw.liftingArms.entries()){
  const side=index?1:-1;
  arm.rotation.z=T.MathUtils.lerp(arm.rotation.z,side*.74,weight);
  arm.elbow.rotation.z=T.MathUtils.lerp(arm.elbow.rotation.z,side*(.37+(index?.07*Math.sin(time*3):0)),weight);
 }
}
function geom(key){if(!geometry.has(key))geometry.set(key,({box:()=>new T.BoxGeometry(),egg:()=>new T.SphereGeometry(1,20,14),crown:()=>new T.IcosahedronGeometry(1,1),pole:()=>new T.CylinderGeometry(.5,.5,1,20),cone:()=>new T.ConeGeometry(.5,1,20),ring:()=>new T.TorusGeometry(1,.033,8,50),gem:()=>new T.OctahedronGeometry(1)})[key]());return geometry.get(key)}
function material(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));return mats.get(c)}
function shape(p,k,col,loc,scale){let o=new T.Mesh(geom(k),material(col));o.position.set(...loc);o.scale.set(...scale);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function beam(p,color,a,b,w){let d=b.clone().sub(a),o=shape(p,'pole',color,a.clone().lerp(b,.5).toArray(),[w,d.length(),w]);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function contact(){let cn=document.createElement('canvas');cn.width=cn.height=96;let x=cn.getContext('2d'),r=x.createRadialGradient(48,48,3,48,48,48);r.addColorStop(0,'rgba(45,30,20,.47)');r.addColorStop(.46,'rgba(46,32,20,.24)');r.addColorStop(1,'rgba(46,32,20,0)');x.fillStyle=r;x.fillRect(0,0,96,96);return new T.CanvasTexture(cn)}
let shadowMap;
function shadow(p,size){let m=new T.Mesh(new T.PlaneGeometry(size,size*.80),new T.MeshBasicMaterial({map:shadowMap||(shadowMap=contact()),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.position.y=.018;p.add(m);return m}
function wheeledCart(p,x,z){let g=group(p,x,0,z);let wheels=[];for(let i=0;i<5;i++)shape(g,'box','#a87b4e',[(i-2)*.24,.54,0],[.23,.10,1.7]);
 for(let s of [-1,1]){shape(g,'box','#bb915c',[s*.62,.67,0],[.08,.32,1.78]);for(let k of [-.56,.56]){let wheel=group(g,s*.70,.34,k);wheel.rotation.y=Math.PI/2;let tire=shape(wheel,'ring','#725033',[0,0,0],[.32,.32,.95]);for(let i=0;i<6;i++){let spoke=shape(wheel,'box','#ab8551',[0,0,0],[.034,.6,.06]);spoke.rotation.z=i*Math.PI/6}wheels.push(wheel)}}
 return {g,wheels}}
function silverShoe(p,x,z){let g=group(p,x,0,z);for(let s of [-1,1]){shape(g,'egg','#dfdfcf',[s*.14,.11,0],[.116,.095,.23]);shape(g,'egg','#737d79',[s*.14,.181,-.062],[.078,.023,.094])}return g}
function mouth(parent,y,z,width,opening,color='#43201b'){
 const lip=shape(parent,'egg',color,[0,y,z],[width,.004,.012]);
 lip.name='Speaking mouth';lip.castShadow=false;
 return amount=>{lip.scale.y=.003+opening*amount;lip.position.y=y-.46*opening*amount;lip.scale.x=width*(1-.2*amount)};
}
function fairy(parent,north){
 const g=group(parent),dress=north?'#89b7cd':'#ca8795',hair=north?'#ded3bf':'#ab592f';
 const gold='#eed094',skin='#e6b38c';
 shape(g,'cone',dress,[0,.55,0],[.84,1.1,.84]);
 shape(g,'egg',dress,[0,.98,0],[.208,.31,.17]);
 for(const side of [-1,1]){
  shape(g,'egg',dress,[side*.227,.94,0],[.099,.232,.10]).rotation.z=side*.23;
  shape(g,'egg',skin,[side*.28,.76,.06],[.067,.085,.07]);
  shape(g,'egg',hair,[side*.204,1.35,-.082],[.104,.284,.155]);
  shape(g,'egg','#37282b',[side*.087,1.43,.201],[.026,.038,.022]);
  shape(g,'egg','#fff6df',[side*.087,1.44,.22],[.008,.01,.008]);
 }
 shape(g,'egg',hair,[0,1.48,-.05],[.273,.285,.24]);
 shape(g,'egg',skin,[0,1.399,.017],[.236,.25,.193]);
 shape(g,'egg',skin,[0,1.369,.212],[.03,.028,.022]);
 shape(g,'pole',gold,[0,1.653,0],[.451,.061,.451]);
 for(let n=0;n<9;n++)shape(g,'cone',gold,[.195*Math.sin(n*.698),1.74,.195*Math.cos(n*.698)],[.117,.164,.117]);
 shape(g,'gem','#8fe1d7',[0,1.667,.226],[.042,.06,.03]);
 beam(g,gold,V(.28,.46,.08),V(.32,1.38,.14),.014);shape(g,'gem','#ffeaad',[.32,1.42,.14],[.072,.105,.072]);
 g.userData.speak=mouth(g,1.307,.203,.052,.035,'#8a3930');shadow(g,.82);return g;
}
function fieldMouse(parent,queen=false){
 const g=group(parent);g.userData.spot='小田鼠';
 shape(g,'egg','#887c82',[0,.13,-.035],[.14,.13,.21]);
 shape(g,'egg','#b8a9a4',[0,.20,.14],[.106,.101,.13]);
 shape(g,'egg','#bc8f83',[0,.18,.274],[.026,.022,.019]);
 for(const side of [-1,1]){
  shape(g,'egg','#968088',[side*.091,.287,.088],[.079,.081,.035]);
  shape(g,'egg','#ffa49f',[side*.094,.291,.104],[.061,.062,.026]);
  shape(g,'egg','#221d18',[side*.067,.226,.233],[.021,.024,.016]);
  shape(g,'egg','#fff1cd',[side*.071,.233,.246],[.006,.006,.005]);
  for(const z of [-.12,.07])shape(g,'egg','#bd9682',[side*.097,.042,z],[.049,.031,.075]);
  for(let k=0;k<3;k++)beam(g,'#bca891',V(side*.034,.18,.245),V(side*.17,.16+.02*k,.22+.017*k),.005);
 }
 const tail=[V(0,.12,-.20),V(.046,.055,-.32),V(.14,.032,-.43),V(.24,.05,-.49)];
 for(let i=1;i<tail.length;i++)beam(g,'#b08879',tail[i-1],tail[i],.027-i*.005);
 if(queen){g.userData.speak=mouth(g,.151,.252,.026,.019);shape(g,'pole','#c4a157',[0,.318,.15],[.143,.052,.143]);for(let n=0;n<5;n++)shape(g,'cone','#e8c775',[.054*Math.cos(n*1.257),.368,.15+.054*Math.sin(n*1.257)],[.051,.093,.051])}
 if(queen)refineQueen(g);
 g.rotation.y=.42;return g
}
function showman(parent,x,z){
 const g=group(parent,x,0,z),skin='#d9ac86';
 for(const side of [-1,1]){
  shape(g,'egg','#443e40',[side*.12,.34,0],[.105,.285,.115]);
  shape(g,'egg','#543828',[side*.12,.09,.055],[.12,.079,.18]);
  const sleeve=shape(g,'egg','#34574e',[side*.244,.86,.012],[.092,.22,.105]);sleeve.rotation.z=side*.17;
  shape(g,'egg',skin,[side*.273,.675,.034],[.073,.09,.072]);
 }
 shape(g,'egg','#37584f',[0,.83,0],[.248,.345,.17]);shape(g,'egg','#976e40',[0,.84,.123],[.157,.258,.063]);
 for(let i=0;i<3;i++)shape(g,'egg','#d7b56f',[.013,.77+i*.089,.192],[.017,.017,.009]);
 shape(g,'egg','#ebe0c6',[0,1.06,.098],[.125,.10,.065]);
 for(const side of [-1,1])shape(g,'egg','#823f36',[side*.057,1.063,.168],[.068,.041,.028]);
 shape(g,'egg',skin,[0,1.316,0],[.214,.251,.20]);shape(g,'egg','#b9afa0',[0,1.36,-.067],[.22,.199,.17]);
 for(const side of [-1,1]){
  shape(g,'egg',skin,[side*.203,1.307,0],[.043,.07,.044]);
  shape(g,'egg','#e6dcc5',[side*.091,1.392,.162],[.061,.018,.023]);
  shape(g,'egg','#322d27',[side*.085,1.343,.184],[.023,.027,.018]);
  shape(g,'ring','#ae8750',[side*.086,1.338,.202],[.077,.069,.65]);
  shape(g,'egg','#e4d7bd',[side*.039,1.256,.184],[.062,.026,.034]);
 }
 beam(g,'#ad864b',V(-.023,1.341,.20),V(.023,1.341,.20),.012);
 shape(g,'egg',skin,[0,1.30,.195],[.052,.066,.061]);g.userData.speak=mouth(g,1.218,.19,.051,.038);
 shape(g,'pole','#443e38',[0,1.515,-.024],[.55,.037,.50]);shape(g,'pole','#52473e',[0,1.597,-.024],[.37,.157,.355]);
 shape(g,'pole','#896d50',[0,1.55,-.024],[.38,.044,.365]);shadow(g,.85);return g
}
function chinaCup(parent,x,z){const cup=porcelainCup();cup.position.set(x,.077,z);parent.add(cup);return cup}
function departingBalloon(parent){
 const g=group(parent);let colors=['#b07860','#e9ca94','#829780','#c79079','#f3dda6','#a2aa82'];
 // Bulging gores, stitched edges and meridian ropes carry the load to the basket.
 const gores=16;
 const point=(t,a,u)=>{const r=Math.sin(t*Math.PI)*(.86+.30*t)*(1+.062*Math.sin(Math.PI*u));
  return V(Math.cos(a)*r*1.15,.82+3.04*t,Math.sin(a)*r*1.15)};
 for(let i=0;i<gores;i++){
  const geo=new T.PlaneGeometry(1,1,8,24),pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let k=0;k<pos.count;k++){const u=uv.getX(k),t=uv.getY(k),p=point(t,(i+u)*2*Math.PI/gores,u);pos.setXYZ(k,p.x,p.y,p.z);uv.setXY(k,u*.43,t*2.35)}
  geo.computeVertexNormals();
  const silk=scannedSurface('linen',colors[i%6],2);silk.side=T.DoubleSide;
  const panel=new T.Mesh(geo,silk);panel.castShadow=panel.receiveShadow=true;panel.userData.privateGeo=true;g.add(panel);
  const pts=Array.from({length:18},(_,j)=>point(.025+.94*j/17,i*2*Math.PI/gores,0));
  const cord=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),30,.008,5),material('#ac946f'));
  cord.userData.privateGeo=true;g.add(cord);
 }
 // Four woven walls leave an open interior for the passenger's view.
 shape(g,'box','#795536',[0,.06,0],[.92,.10,.78]);
 g.add(wickerWalls());
 for(const sign of [-1,1]){
  beam(g,'#bd985e',V(-.46,.472,sign*.39),V(.46,.472,sign*.39),.058);
  beam(g,'#bd985e',V(sign*.46,.472,-.39),V(sign*.46,.472,.39),.058);
  for(const side of [-1,1])beam(g,'#8e7350',V(side*.45,.46,sign*.38),V(side*.65,1.48,sign*.57),.016);
 }
 return g
}
const rescueKit={shape,group,beam};
class OzWorld{
 constructor(host,cb){this.host=host;this.cb=cb;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(49,16/9,.1,140);
 this.renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'});this.compact=matchMedia("(pointer:coarse)").matches;this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.compact?1.35:1.7));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.07;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.domElement.className='worldCanvas';host.prepend(this.renderer.domElement);
 this.skylight=new T.HemisphereLight('#edf7ff','#c7b994',1.64);this.scene.add(this.skylight);this.sun=new T.DirectionalLight('#ffe2b5',2.0);this.sun.position.set(-6,10,4);this.scene.add(this.sun.target);this.sun.castShadow=true;this.sun.shadow.mapSize.setScalar(this.compact?1024:2048);Object.assign(this.sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.3,far:85});this.sun.shadow.normalBias=.012;this.sun.shadow.bias=-.00012;this.scene.add(this.sun);
 this.edgeLight=new T.DirectionalLight('#fff4d6',.66);
 this.edgeLight.position.set(8,4,-12);this.scene.add(this.edgeLight);
 this.viewMode=0;
 this.floor=group(this.scene);this.props=group(this.scene);this.stage=group(this.scene);this.party=group(this.scene);this.friends=[];this.mixers=[];this.pos=V();this.keys=new Set();this.heading=0;this.angle=0;this.zoom=1;this.height=0;this.speedY=0;this.chapter=-1;this.camDelta=V();this.frameTime=performance.now();this.elapsed=0;this.events=new AbortController();this.resize=new ResizeObserver(()=>this.fit());this.resize.observe(host);this.country=new Countryside(this.scene);this.clearDistance=new URLSearchParams(location.search).get('mountains')!=='mist';this.butterflies=new Butterflies(this.scene);this.solid=(x,z,r=.23)=>this.country.blocked(x,z,r)||(this.screen&&Math.abs(x-this.screen.position.x)<1.12+r&&Math.abs(z-this.screen.position.z)<.29+r)||['water','gap'].includes(this.crossing(x,z));this.cottage=farmhouse();this.country.group.add(this.cottage);this.cottage.position.set(-.85,.05,-4);this.pitch=.12;this.controls();this.fit();
 const hdr=new T.TextureLoader().load(worldMedia.cumulus,()=>{
  if(this.closed){hdr.dispose();return}hdr.mapping=T.EquirectangularReflectionMapping;hdr.colorSpace=T.SRGBColorSpace;
  const pmrem=new T.PMREMGenerator(this.renderer);this.skyLightMap=pmrem.fromEquirectangular(hdr);this.scene.environment=this.skyLightMap.texture;this.scene.environmentIntensity=.54;pmrem.dispose();hdr.dispose();
 });
 this.ready=Promise.all([Promise.all(castNames.map(model)),Promise.all(castNames.slice(0,2).map(loadCast))]).then(([gs,cast])=>{if(this.closed)return;gs.forEach((g,i)=>{let root=group(this.party),pivot=group(root),skin=g.scene.clone(true);pivot.add(skin);
 if(i===3){
  weatherTin(skin);
  skin.traverse(o=>{if(/^Ladybug/.test(o.name))o.visible=false});
 }
 if(i===2){
  // Straw sticks through both cuffs, the trouser hems and the open collar.
  const bundle=(parent,x,y,z,length,up)=>{
   for(let k=0;k<13;k++){
    const a=k*2.39996,reach=.034+.039*(k%4)/3;
    const start=V(x+.039*Math.cos(a),y,z+.038*Math.sin(a));
    const end=start.clone().add(V(reach*Math.cos(a),up*length*(.67+.33*Math.sin(k+1)**2),reach*Math.sin(a)));
    beam(parent,['#d6a448','#edcc78','#ae813e'][k%3],start,end,.009);
   }
  };
  bundle(pivot,0,1.40,.042,.15,1);
  for(const side of [-1,1])bundle(pivot,side*.15,.32,.014,.17,-1);
 }

 const eyelids=[];if(i===1||i===4)skin.traverse(o=>{if(o.isMesh&&/^(Ink_eye|Eye_glint)/.test(o.name))eyelids.push([o,o.scale.y])});
 const liftingArms=[];if(i===2||i===3){
  const parts=[];skin.traverse(o=>{if(o.isMesh&&/^(Sleeve|Mitten|Wrist_straw|Arm_tube|Elbow_hinge|Palm|Ladybug|Leaf)/.test(o.name))parts.push(o)});
  for(const side of [-1,1]){const members=parts.filter(o=>Math.sign(o.position.x)===side);if(!members.length)continue;
   const joint=group(members[0].parent,side*(i===2?.18:.25),i===2?1.34:1.40,0);
   if(i===2){
    // The original right forearm is baked in a wave. Mirror the relaxed left
    // forearm at the elbow, keeping the shoulder free for walking and rowing.
    const elbow=joint.elbow=group(joint,side*.23,-.22,0);
    joint.updateWorldMatrix(true,true);
    for(const part of members){
     if(/^Sleeve[0-9]*$/.test(part.name))joint.attach(part);
     else part.visible=false;
    }
    const sleeve=group(elbow);sleeve.scale.x=-side;
    for(const part of parts.filter(o=>o.position.x<0&&/^(Sleeve_cuff|Mitten)/.test(o.name))){
     const copy=part.clone();copy.visible=true;copy.position.sub(V(-.41,1.12,0));sleeve.add(copy);
     if(part.name.startsWith('Mitten'))joint.mitten=copy;
    }
    const thumb=new T.Mesh(geom('egg'),joint.mitten.material);
    thumb.position.set(-.048,-.181,.133);thumb.scale.set(.035,.049,.033);thumb.rotation.z=-.48;sleeve.add(thumb);
    for(let k=0;k<7;k++){
     const a=k*2.4,start=V(-.066+.07*Math.cos(a),-.142,.062+.068*Math.sin(a));
     beam(sleeve,k%2?'#e0b559':'#d0a44c',start,start.clone().add(V(-.021+.022*Math.cos(a),-.042-.018*(k%3),.018+.02*Math.sin(a))),.009);
    }
   }else{
    joint.updateWorldMatrix(true,false);
    for(const part of members)joint.attach(part);
   }
   liftingArms.push(joint)
  }
 }
 let limbs=[];skin.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;
 if(/Stocking|Silver_slipper|Leather_boot|Patched_breeches|Articulated_leg|^Boot|^Leg|^Paw/.test(o.name))limbs.push([o,o.position.clone(),o.rotation.clone()])});
 root.scale.setScalar([.89,.86,.93,.92,.94][i]);let sh=shadow(root,i===1?.64:i===4?1.38:.9);root.userData.spot=['多萝西','床底','稻草人','铁皮人','狮子'][i];this.friends[i]={root,pivot,skin,limbs,sh,liftingArms,eyelids};if(i===0){this.faceMeshes=prepareExpressions(skin);this.friends[i].joints=actorJoints(skin)}
 let mix=new T.AnimationMixer(skin);// Head and tail animation is driven by performance cues. The imported
 // looping tracks used to apply a second, independent oscillation.
 if(i===0)g.animations.forEach(cl=>mix.clipAction(cl).play());this.mixers.push(mix);skin.traverse(o=>{if(/pondering|careful_nod/.test(o.name))this.friends[i].head=o});
 const f=this.friends[i];if(f.head)f.headBase=f.head.rotation.clone();
 if(i===0||i===2||i===3)f.speak=fitSpeech(f,i);
 if(i===4){
  let head;skin.traverse(part=>{if(/^Muzzle/.test(part.name))head=part.parent});
  if(head){
   const open=mouth(head,-.097,.373,.084,.059);
   const chin=shape(head,'egg','#efcda4',[0,-.114,.309],[.10,.043,.068]);
   f.speak=value=>{open(value);chin.position.y=-.114-.057*value};
  }
 }
 if(i===0){f.basket=[];skin.traverse(n=>{if(/Basket|Wicker/.test(n.name))f.basket.push(n)})}
 refineCast(f,i);if(i<2)bindCast(f,i,cast[i]);
 });this.applyFootwear();this.place(true)});
 this.tick=this.tick.bind(this);this.raf=requestAnimationFrame(this.tick)}
 fit(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 clear(g){g.traverse(o=>{if(o.userData.starMaterial||o.userData.flightSky)o.material.dispose();if(o.userData.privateGeo)o.geometry?.dispose();if(o.userData.disposable){o.geometry?.dispose();o.material?.dispose()}});g.clear()}
 prepareSet(key){this.key=key;this.scene.background=new T.Color('#c9dddc')}
 follow(dt,snap=false){
  const action=this.mode==='action',portrait=this.camera.aspect<.85;
  const phoneRoom=portrait&&!this.sceneryOnly&&this.chapter===0&&this.step===0;
  const fov=phoneRoom?83:!action&&!this.sceneryOnly&&this.chapter===0&&this.step===0?62:49;
  if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix()}
  const preset=this.mode==='walk'&&!this.sceneryOnly&&!phoneRoom?this.viewMode:0;
  const cameraYaw=action&&this.viewMode===1?this.angle-1.15+.32:this.angle+(action?.32:0);
  const trail=this.mode==='walk'&&!this.sceneryOnly&&!(this.chapter===0&&this.step===0);
  const tilt=preset===2?Math.min(1.22,this.pitch+.55):this.pitch+(trail?.11:0);
  const radius=this.zoom*(action?5.9:preset===2?10.3:preset===1?7.6:trail?7.45:5.2)*(portrait&&action?1.70:this.camera.aspect<1.35?1.13:1);
  const aim=this.pos.clone();aim.y=this.country.height(aim.x,aim.z)+1.03;const dest=aim.clone().add(V(Math.sin(cameraYaw)*Math.cos(tilt)*radius,Math.sin(tilt)*radius+.30,Math.cos(cameraYaw)*Math.cos(tilt)*radius));
  dest.y=Math.max(dest.y,this.country.height(dest.x,dest.z)+.5);
  const localD=this.country.offset-aim.z;
  const indoors=Math.abs(aim.x+.85)<3.72&&Math.abs(localD-4)<2.90;
  // Shorten the camera arm at solid scenery. Keeping the house intact makes each window
  // and doorway readable from outside and stops the orbit from crossing opaque walls.
  const arm=dest.clone().sub(aim),steps=Math.ceil(arm.length()/.16);
  for(let i=1;i<=steps;i++){
   const t=i/steps,px=aim.x+arm.x*t,pz=aim.z+arm.z*t,py=aim.y+arm.y*t;
   const d=this.country.offset-pz,nearHouse=Math.abs(px+.85)<4.02&&Math.abs(d-4)<3.20;
   const roomLimit=indoors&&(Math.abs(px+.85)>3.53||Math.abs(d-4)>2.70||py>2.79);
   const houseEdge=nearHouse&&!indoors&&py<3.0&&this.country.blocked(px,pz,.16);
   const outdoorEdge=!nearHouse&&py<this.country.height(px,pz)+3.2&&this.country.blocked(px,pz,.10);
   if(roomLimit||houseEdge||outdoorEdge){dest.copy(aim).addScaledVector(arm,Math.max(.065,(i-1)/steps));break}
  }
  // Very short orbit arms put a companion's back across the whole shot.
  // For a travelling group find a wider angle before moving closer.
  if(!indoors&&dest.distanceTo(aim)<(trail?5.8:2.7)){
   let best=dest.distanceTo(aim);const trial=V();
   for(const turn of [.38,-.38,.76,-.76,1.15,-1.15,1.8,-1.8,Math.PI]){
    const yaw=cameraYaw+turn;let reach=0;
    for(let r=.18;r<radius;r+=.18){
     trial.set(aim.x+Math.sin(yaw)*r,aim.y+.32+r*.28,aim.z+Math.cos(yaw)*r);
     if(trial.y<this.footing(trial.x,trial.z)+3.2&&this.country.blocked(trial.x,trial.z,.12))break;
     reach=r;
    }
    if(reach>best+.12){best=reach;dest.set(aim.x+Math.sin(yaw)*reach,aim.y+.32+reach*.28,aim.z+Math.cos(yaw)*reach)}
    if(best>=radius-.3)break;
   }
  }
  if(trail&&!indoors&&dest.distanceTo(aim)<4.7){
   dest.copy(aim).add(V(2.8*Math.sin(cameraYaw),4.5,2.8*Math.cos(cameraYaw)));
  }
  if(portrait&&!indoors&&dest.distanceTo(aim)<3.3){
   // Narrow screens need a clear view over the companion nearest the camera.
   dest.copy(aim).add(V(Math.sin(cameraYaw)*2.55,3.18,Math.cos(cameraYaw)*2.55));
  }
  const look=aim.clone().add(V(-1.40*Math.sin(cameraYaw),indoors?.07:.20,-1.40*Math.cos(cameraYaw)));
  if(trail&&!indoors){
   // Damp the direction independently of translation to prevent footsteps
   // bobbing the lens. Cut immediately on a new location or chapter.
   const offset=dest.clone().sub(aim);
   if(snap||!this.boom)this.boom=offset;
   else this.boom.lerp(offset,ease(8,dt));
   if(this.boom.length()<4.3)this.boom.copy(offset);
   dest.copy(aim).add(this.boom);
   look.copy(aim).addScaledVector(this.boom,-.23);look.y=aim.y+.50;
  }else this.boom=null;
  this.camera.position.copy(dest);
  if(indoors&&this.chapter===0&&this.step===0&&!action&&!this.sceneryOnly){
   // Let the bed and the exit fit together, while retaining manual orbit.
   const home=1-T.MathUtils.smoothstep(Math.abs(this.angle-.04),.05,.84);
   this.camera.position.lerp(V(2.42,phoneRoom?2.48:1.74,this.country.offset-1.57),home);
   look.lerp(V(-1.21,.92,this.country.offset-3.83),home);
  }
  if(action&&(portrait||this.chapter===4&&this.step===2)){
   const q=chapters[this.chapter].steps[this.step].puzzle;
   const target=q.spots&&Number.isInteger(q.answer)?this.pin(q.spots[q.answer][0]):this.landmarks?.[1]?.position;
   if(target)look.lerp(target,portrait?.82:.63);
  }
  if(this.pickup){
   const focus=this.mark.clone();focus.y=.81;focus.x-=.18;
   const blend=T.MathUtils.smoothstep(this.pickup.time,0,.52);
   this.camera.position.lerp(focus.clone().add(V(.29,1.02,2.06)),blend);look.lerp(focus,blend);
  }
  if((action||!this.aligned)&&this.chapter===1&&this.step===0&&!this.sceneryOnly&&this.mark&&Math.hypot(this.pos.x-this.mark.x,this.pos.z-this.mark.z)<5.8){
   const focus=this.mark.clone().add(V(.38,1.05,-.18));
   const eye=focus.clone().add(V(-3.22,.42,2.55).multiplyScalar(portrait?1.49:1));
   eye.y=Math.max(eye.y,this.footing(eye.x,eye.z)+.85);
   const blend=action?1:1-T.MathUtils.smoothstep(Math.hypot(this.pos.x-this.mark.x,this.pos.z-this.mark.z),1.7,5.8);
   this.camera.position.lerp(eye,blend);look.lerp(focus,blend);
  }
  if(!this.aligned&&trail&&this.chapter===1&&this.step===1&&localD<106&&this.pos.x-roadX(localD)>1.2&&preset===0){
   // Leave the corn on the far side of the actors.
   const blend=T.MathUtils.smoothstep(this.pos.x-roadX(localD),1.2,2.9)*(1-T.MathUtils.smoothstep(localD,101,106));
   this.camera.position.lerp(aim.clone().add(V(-5.75,2.18,3.6)),blend);
   look.lerp(aim.clone().add(V(.44,.22,-1)),blend);
  }
  if((action||!this.aligned)&&this.chapter===1&&this.step===2&&!this.sceneryOnly&&this.pos.distanceTo(this.mark)<5){
   const blend=action?1:1-T.MathUtils.smoothstep(this.pos.distanceTo(this.mark),1.7,5);
   this.camera.position.lerp(V(2.87,1.88,this.country.offset-121.42),blend);
   look.lerp(V(-.57,1,this.country.offset-121.05),blend);
  }
  if(this.chapter===2&&this.step===2&&!this.sceneryOnly){
   const distance=clamp(this.country.offset-this.pos.z-2,232,246),bank=this.country.offset-distance,span=this.camera.aspect<1.1?12:8.2;
   const center=-1.55+.203*(distance-234.25);this.camera.position.set(center+span,3.1,bank+span*.48);look.set(center,.72,bank);
  }
  if(this.shoeTime!==null&&this.shoeTime!==undefined){
   const target=this.pos.clone();target.y+=.43;this.camera.position.copy(target).add(V(1.05,.48,1.54));look.copy(target);
  }
  if(this.inspectCastle){
   look.set(23,this.westView?10.1:13.6,this.country.offset-(this.westView?437:417));
   const radius=26*this.zoom;this.camera.position.copy(look).add(V(radius*Math.sin(cameraYaw)*Math.cos(this.pitch),radius*Math.sin(this.pitch),radius*Math.cos(cameraYaw)*Math.cos(this.pitch)));
  }
  if(this.inspectFlower){
   const flower=this.inspectFlower,arm=.46*this.zoom,tilt=this.pitch;
   this.camera.position.copy(flower).add(V(Math.sin(cameraYaw)*Math.cos(tilt)*arm,Math.sin(tilt)*arm,Math.cos(cameraYaw)*Math.cos(tilt)*arm));
   look.copy(flower);
  }
  if(this.cloudView){
   look.set(4.7,15.4,this.country.offset-97);
   this.camera.position.set(6*Math.sin(cameraYaw),23.6+3*Math.sin(this.pitch),this.country.offset-30+5*Math.cos(cameraYaw));
  }else if(this.balloonView&&this.plazaBalloon){
   look.copy(this.plazaBalloon.position).add(V(0,2.63,0));
   this.camera.position.copy(look).add(V(9*Math.sin(cameraYaw),.16+2.0*Math.sin(this.pitch),9*Math.cos(cameraYaw)));
  }else if(this.hallView){
   look.set(0,2.02,this.country.offset-491);
   this.camera.position.set(2.55*Math.sin(cameraYaw),1.78+.8*Math.sin(this.pitch),this.country.offset-484+1.5*Math.cos(cameraYaw));
  }
  if(this.sunset&&this.sceneryOnly){
   look.set(.06,2.06,this.country.offset-4);
   const distance=13.2*this.zoom;
   this.camera.position.copy(look).add(V(Math.sin(cameraYaw)*distance,(Math.sin(this.pitch)-.17)*distance*.65,Math.cos(cameraYaw)*distance));
  }
  if(action&&!this.sceneryOnly&&this.chapter===5&&this.step===0&&this.screen&&!this.openScreen){
   look.copy(this.screen.position).add(V(-.46,.97,0));
   this.camera.position.copy(look).add(V(2.2,1.1,portrait?7.1:4.65));
  }
  if(action&&!this.sceneryOnly&&this.chapter===5&&this.step===1){
   look.copy(this.mark).add(V(0,1.12,-.82));
   this.camera.position.copy(look).add(V(-.45,1.16,portrait?8.35:5.9));
  }
  if(action&&this.chapter===4&&!this.sceneryOnly){
   if(this.step===1&&this.shoes){
    look.copy(this.shoes.position).add(V(0,.35,0));
    this.camera.position.copy(look).add(V(-1.65,1.12,-1.20));
   }else if(this.step===2&&this.witch){
    look.copy(this.witch.position).add(V(-.65,.96,.15));
    this.camera.position.copy(look).add(V(-2.89,.88,-1.84).multiplyScalar(portrait?1.66:1));
   }
  }
  this.camera.lookAt(look);
  if(this.pickup&&this.pickup.time>1.8){
   const t=this.pickup.time-1.8,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const tremor=T.MathUtils.smoothstep(t,0,3.4)*(1-T.MathUtils.smoothstep(t,4.4,7.1))*(quiet?.16:1);
   const sway=Math.sin(t*7.8)+.26*Math.sin(t*13.2);
   this.cottage.rotation.z=.014*tremor*sway;
   if(t<2.6){this.camera.rotateZ(.009*tremor*sway);this.camera.position.y+=.012*tremor*Math.sin(t*12)}
   else {
    const rise=20*T.MathUtils.smoothstep(t,2.85,7.5),base=this.country.offset-4;
    this.cottage.position.y=.05+rise;this.party.position.y=rise;
    this.camera.position.set(-7.8,2.35+rise*.67,base-15.6);
    this.camera.lookAt(-.85,2.0+rise*.84,base);
   }
  }
  const late=this.sunset||localD<12,wood=localD>=126&&localD<192,field=valleyWeight(localD);
  const grove=T.MathUtils.smoothstep(localD,120,142)*(1-T.MathUtils.smoothstep(localD,176,196));
  this.sun.position.copy(aim).add(this.sunset?V(6.15,5.16,-30):indoors?V(-23,11,-12):late?V(30,15,13):V(-27,31,17).lerp(V(23,28,19),grove).lerp(V(-29,14,-23),field));this.sun.target.position.copy(aim);
  this.sun.color.set(this.sunset?'#ffab63':indoors?'#ffda9e':late?'#ffe0b1':wood?'#fff0cf':'#fff5df');this.sun.color.lerp(new T.Color('#ffdfae'),field);this.sun.intensity=indoors?3.28:this.sunset?3.45:late?2.76:2.48+.65*field;
  this.country.mountains.scale.y=this.sunset?.36:1;this.country.evening.value=this.sunset?.94:indoors?.37:.44*field;
  this.scene.fog.color.set(this.sunset?'#e5b69d':'#dae2d9');
  this.scene.fog.color.lerp(new T.Color('#e4c6bf'),field);this.scene.fog.density=this.clearDistance?0:.00165+.0004*field;this.country.mountains.material.userData.clarity.value=Number(this.clearDistance);

  this.country.animate(this.elapsed);this.cottage.userData.breeze?.(this.elapsed,this.sunset);
  // Keep detail in the shade and let low sunlight rim the silhouettes.
  this.renderer.toneMappingExposure=this.sunset?1.04:indoors?1.03:1.08;
  this.edgeLight.color.set(this.sunset?'#ffad62':indoors?'#ffcf89':'#fff1ca');
  this.edgeLight.intensity=this.sunset?1.07:indoors?.28:.58+.23*grove;
  this.skylight.color.set(this.sunset?'#ffccb0':'#d8e9ff');
  this.skylight.groundColor.set(this.sunset?'#c98982':'#c9b69b');
  this.skylight.intensity=this.sunset?.94:indoors?.99:1.47-.29*grove;

 }
 setScenicSky(){
  const banks=cloudBanks();banks.position.set(0,19.8,this.country.offset-53);banks.scale.set(78,24,96);this.stage.add(banks);
 }
 cycleView(){
  // Preserve the player's manual yaw when switching back to the walking camera.
  const offsets=[0,1.15,0];
  this.angle-=offsets[this.viewMode];
  this.viewMode=(this.viewMode+1)%offsets.length;
  this.angle+=offsets[this.viewMode];
  return this.viewMode;
 }
 isNear(){return Math.hypot(this.pos.x-this.mark.x,this.pos.z-this.mark.z)<(this.chapter===0&&this.step===0?.52:1.55)&&clearWalk((x,z)=>this.country.blocked(x,z,.05),this.pos,this.mark)}
 interact(){const other=this.mode==='walk'&&!this.isNear()&&this.nearbyEncounter();if(other){this.cb.encounter?.(...other.userData.encounter);return true}if(this.mode==='walk'&&this.isNear()&&!this.busy){this.busy=true;this.target=null;this.pos.y=this.footing(this.pos.x,this.pos.z);this.cb.arrive();return true}return false}
 load(c,s){this.chapter=c;this.gestureTime=0;this.puppyStart=null;this.collected=0;this.lastStep=0;this.age=0;this.setWalk(s,true)}
 setWalk(s,initial=false){this.country.group.visible=true;this.cottage.position.y=.05;this.cottage.rotation.z=0;this.party.position.y=0;this.brickRun=null;this.pickup=null;this.shoeTime=null;this.landing=null;this.step=s;this.aligned=false;this.farewell=null;this.lionLeap=null;this.strawLift=null;this.roarPose=0;this.roarAt=null;this.searchTin=null;this.heardTin=false;this.nextCreak=0;this.busy=false;this.mode='walk';this.stage.visible=true;this.floor.visible=true;this.party.visible=true;this.props.visible=true;this.rail=null;this.target=null;this.keys.clear();this.destination=null;this.route=[];this.walkingTo=null;this.height=0;this.speedY=0;this.pos.y=0;
 const key=rooms[this.chapter][s];this.amount=0;const [x,z]=routes[this.chapter][s];this.mark=V(x,0,z);
 const previous=this.country.offset, next=stopDistance(this.chapter,s)+z;this.country.offset=next;
 if(this.chapter===1&&s===0)this.mark.x=roadX(next-z)+3.78;
 if(this.chapter===3&&s===3)this.mark.set(1.75,0,next-331.5);
 if(this.chapter===1&&s===1)this.mark.set(-.24,0,next-116.8);
 if(this.chapter===1&&s===2)this.mark.set(routes[1][1][0],0,next-stopDistance(1,1));
 if(this.chapter===0&&s===3)this.mark.x=roadX(next-z);
 if(!initial&&this.chapter===0&&s===2&&this.rideKind==='flight'){this.pos.set(-.85,.17,this.country.offset-8.7);this.angle=.12;this.rideKind=null;this.place(true)}
 else if(!initial){const dz=next-previous;this.pos.z+=dz;this.camera.position.z+=dz;this.friends.forEach(f=>f.root.position.z+=dz)}
 this.prepareSet(key);this.autoApproach=false;
 if(initial){this.viewMode=0;this.pos.set(this.chapter===1&&s===1?roadX(next-this.mark.z-6):.28,0,s===0&&this.chapter===0?this.country.offset-3.20:this.mark.z+6);this.angle=.04;this.zoom=1;this.heading=Math.PI}this.country.stream(this.pos.x,this.pos.z);
 this.clear(this.stage);this.clear(this.props);this.landmarks=[];this.cups=[];this.marker=group(this.stage,x,.035,z);
 this.crystal=waystar(this.marker);this.crystal.position.y=.77;this.buildProps();this.persistentProps();this.settle(this.mark);this.marker.position.x=this.mark.x;this.marker.position.z=this.mark.z;this.mark.y=this.footing(this.mark.x,this.mark.z);this.marker.position.y=this.mark.y+.035;
 this.tokens=[];
 if(this.chapter===6&&s===0){for(let [ox,oz] of [[1.4,-1.9],[-1.85,-.30],[.22,-.65]]){chinaCup(this.props,ox,oz);this.cups.push(V(ox,0,oz))}}
 this.applyFootwear();this.place(initial);if(this.friends[0])for(const part of this.friends[0].basket)part.visible=true;this.follow(0,true)}
 persistentProps(){
  if(this.worldProps)this.worldProps.visible=true;
  if(!this.worldProps){
   this.worldProps=group(this.scene);this.worldPropSets=[];
   for(const [c,s] of [[0,2],[1,0],[1,2],[2,1],[3,2],[4,1],[4,2],[5,0],[5,2],[6,3]]){
    const proxy=Object.create(this);proxy.chapter=c;proxy.step=s;proxy.country=Object.create(this.country);
    proxy.country.offset=stopDistance(c,s)+routes[c][s][1];proxy.mark=V(...[routes[c][s][0],0,routes[c][s][1]]);
    if(c===1)proxy.mark.x=roadX(stopDistance(c,s))+3.78;
    proxy.props=group(this.worldProps);proxy.buildProps();
    proxy.props.userData.encounter=[c,s];
    this.worldPropSets.push({c,s,offset:proxy.country.offset,root:proxy.props});
   }
  }
  for(const entry of this.worldPropSets){entry.root.position.z=this.country.offset-entry.offset;
   entry.root.visible=!(entry.c===1&&entry.s===2&&(this.chapter===0||this.chapter===1&&this.step<2))&&!(entry.c===4&&(this.chapter>4||this.chapter===4&&this.step>entry.s))&&!(entry.c===this.chapter&&(entry.c===0?this.step===2:entry.c===1?this.step===entry.s:entry.c===4?this.step===entry.s:true));}
 }
 nearbyEncounter(){
  if(this.chapter===1&&this.step===1)return null;
  const candidates=[];
  for(const f of this.friends)if(f.npc&&f.root.visible&&f.root.userData.encounter)candidates.push(f.root);
  for(const entry of this.worldPropSets||[])if(entry.root.visible&&!(entry.c===1&&entry.s===0&&!this.friends[2]?.npc))candidates.push(...entry.root.children.map(child=>{child.userData.encounter=entry.root.userData.encounter;return child}));
  return candidates.map(root=>{const at=root.getWorldPosition(V());return {root,d:Math.hypot(at.x-this.pos.x,at.z-this.pos.z)}}).filter(e=>e.d<2.5).sort((a,b)=>a.d-b.d)[0]?.root;
 }
 buildProps(){this.sling=null;this.fairy=null;this.showman=null;this.lionAwake=false;this.screen=null;this.shutters=[];this.revealTime=0;this.openScreen=false;this.rescue=null;this.mice=[];this.mouseRopes=[];this.grassSpot=null;this.plazaBalloon=null;this.balloonFlight=null;const c=this.chapter,s=this.step;this.ladybug=null;this.watchBug=0;this.bugPath=null;this.wildcat=null;this.mouseThreat=0;this.stranded=null;this.bridge=null;this.cart=null;this.witch=null;this.fxActor=null;this.reattached=false;this.showBridge=false;this.wheels=[];this.bridgeMoving=false;this.melting=false;this.goodbye=false;this.encore=null;this.shoes=null;this.splash=null;
 if(c===1&&s===2){
  const x=routes[1][1][0]+1.35,z=this.country.offset-stopDistance(1,1);
  const bug=this.ladybug=group(this.props);bug.visible=false;
  shape(bug,'egg','#b82e26',[0,.045,0],[.075,.052,.061]);
  shape(bug,'egg','#37271f',[.065,.04,0],[.035,.033,.038]);
  for(const side of [-1,1])for(const dx of [-.034,.019])
   shape(bug,'egg','#261e1a',[dx,.086,side*.025],[.012,.009,.012]);
  const can=group(this.props,x,this.footing(x,z)+.015,z);can.userData.spot='油壶';
  shape(can,'pole','#b88a3f',[0,.13,0],[.26,.26,.26]);shape(can,'cone','#c49d55',[0,.285,0],[.27,.08,.27]);
  const handle=shape(can,'ring','#be9957',[-.15,.17,0],[.10,.12,.10]);handle.rotation.y=Math.PI/2;
  beam(can,'#caa65c',V(.10,.20,0),V(.40,.39,0),.043);dressProp(can,'Oil');
 }
 if(c===2&&s===3){
  const z=this.country.offset-274,x=5.2;
  const pole=group(this.props,x,0,z);pole.visible=false;beam(pole,'#b39a6d',V(0,-.81,0),V(0,2.16,0),.068);pole.rotation.z=-.13;
  const raft=group(this.props,x+1.5,-.38,z-1.3);
  for(let j=-5;j<=5;j++)beam(raft,j%2?'#a87e53':'#b38c63',V(j*.29,0,-1.75),V(j*.29,0,1.75),.30);
  const ties=group(raft);
  for(const dz of [-1.21,1.21])beam(ties,'#725432',V(-1.59,.14,dz),V(1.59,.14,dz),.056);
  this.stranded={x,z,raft,ties,pole};this.strandedTime=0;this.raftStep=0;this.riverSailing=false;this.raftLanded=false;this.riverIntroSent=false;
 }
 if(c===2){const tree=fallenTree();tree.position.set(-1.55,-.16,this.country.offset-234.25);tree.rotation.x=s>=2?0:1.23;this.props.add(tree);this.bridge=tree}
 if(c===3&&s>=2){let {g,wheels}=wheeledCart(this.props,1.75,-5.7);this.cart=g;g.position.z=this.country.offset-333;g.position.y=this.footing(g.position.x,g.position.z);this.wheels=wheels;shadow(g,2.1);g.userData.spot='木车'}
 if(c===3&&s>=1){
  const base=this.cart?.position||this.mark;
  for(let i=0;i<(this.cart?7:1);i++){
   const m=fieldMouse(this.props,i===0);const side=i%2?1:-1;
   m.position.set(base.x+(this.cart?side*(.33+.14*(i%3)):.64),0,base.z+(this.cart?-1.2-.26*i:.38));
   m.position.y=this.footing(m.position.x,m.position.z);m.scale.setScalar(i===0?1.18:.83+(i%3)*.07);this.mice.push(m);
   if(this.cart){m.rotation.y=Math.PI;this.mouseRopes.push(beam(this.props,'#a88c61',base,m.position,.016))}
  }
  if(s===1){
   const cat=this.wildcat=gingerCat(this.props);
   cat.position.set(this.mark.x+2.2,0,this.mark.z-.35);cat.position.y=this.footing(cat.position.x,cat.position.z);
   shadow(cat,1.15);
   this.mouseThreat=0;
  }
  if(s===1){const z=this.mark.z+.33,x=roadX(this.country.offset-z)-1.80;const g=this.grassSpot=group(this.props,x,this.footing(x,z),z);g.userData.spot='草地';
   const blades=[];for(let i=0;i<76;i++){const a=i*2.399,r=.53*Math.sqrt(i/76),px=r*Math.cos(a),pz=r*Math.sin(a),h=.045+.085*(.5+.5*Math.sin(i*8.4));
    blades.push(px-.006,0,pz,px+.007,0,pz+.002,px+.024*Math.sin(a),h,pz+.026*Math.cos(a))}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(blades,3));geo.computeVertexNormals();
   const mat=new T.MeshStandardMaterial({color:'#88a35c',side:T.DoubleSide,roughness:.9});const grass=new T.Mesh(geo,mat);grass.userData.disposable=true;g.add(grass);

  }
 }
 if((c===0||c===6)&&s===2){
  const x=this.mark.x+1.25,z=this.mark.z-.95;this.fairy=fairy(this.props,c===0);
  this.fairy.position.set(x,this.footing(x,z),z);this.fairy.rotation.y=-.69;
 }
 if(c===4&&s===2){this.witch=westernWitch(this.props);this.witch.position.z=this.mark.z-.28;shadow(this.witch,1.22)}
 if(c===4&&s===1||c===0&&s===2||c===6&&s===3){this.shoes=silverShoe(this.props,this.mark.x+.62,this.mark.z-.52);this.shoes.userData.spot='银鞋'}
 if(this.shoes){
  this.shoes.position.y=this.footing(this.shoes.position.x,this.shoes.position.z)+.013;
  dressProp(this.shoes,'Slipper',c===4);
 }
 if(c===4&&s===0){
  const x=this.mark.x+.82,z=this.mark.z-.46;
  const plinth=group(this.props,x,this.footing(x,z),z);
  shape(plinth,'pole','#256350',[0,.345,0],[.30,.69,.30]);
  for(const h of [.05,.69])shape(plinth,'pole','#d7ae66',[0,h,0],[.42,.09,.42]);
  const frame=group(plinth,0,.722,.092);frame.userData.spot='绿眼镜';
  dressProp(frame,'Spectacles');
 }
 if(this.witch){
  this.witch.userData.spot='女巫';this.witch.position.x=7.77;this.witch.rotation.y=-1.83;
  this.witch.position.y=this.footing(this.witch.position.x,this.witch.position.z);
 }
 if(c===4&&s===1){
  const shoe=this.shoes;shoe.position.set(8.09,.065,this.mark.z-.42);
  shoe.children.slice(0,2).forEach(o=>o.visible=false);
  shoe.rotation.y=-1.28;shoe.scale.setScalar(.84);
  const surface=shoe.children[2].material.clone();surface.metalness=.64;surface.roughness=.22;surface.color.set('#eaf3ff');shoe.children[2].material=surface;
 }
 if(c===5&&s===1){
  const x=this.mark.x-.2,z=this.mark.z-2.4;this.showman=showman(this.props,x,z);this.showman.position.y=this.footing(x,z);this.showman.rotation.y=.15;
 }
 if(c===5&&s===0){
  const x=this.mark.x+1.8,z=this.mark.z-1.3,screen=this.screen=group(this.props,x,this.footing(x,z),z);screen.userData.spot='屏风';
  for(let n=-1;n<=1;n++){
   const leaf=group(screen,n*.66-.31,0,0);this.shutters.push(leaf);leaf.rotation.y=n*.24+(s===1?-.94:0);
   shape(leaf,'box','#634934',[.33,1.01,0],[.67,1.95,.082]);
   for(const side of [-1,1]){
    shape(leaf,'box','#54796d',[.33,1.04,side*.049],[.565,1.75,.024]);
    for(let j=0;j<3;j++){const trim=shape(leaf,'ring','#ae9866',[.33,.56+.44*j,side*.067],[.14,.18,.27]);trim.rotation.z=.45}
   }
  }
  this.showman=showman(this.props,x+(s===1?.92:.10),z-.48);this.showman.position.y=this.footing(this.showman.position.x,this.showman.position.z);this.showman.rotation.y=-.35;
 }
 if(c===5&&s===2){
  const x=this.mark.x-.95,z=this.mark.z-1.24;this.showman=showman(this.props,x,z);this.showman.position.y=this.footing(x,z);this.showman.rotation.y=.54;
 }
 if(c===5&&s>=2){let balloon=this.plazaBalloon=departingBalloon(this.props);balloon.position.copy(this.mark).add(V(2,0,-1.3));balloon.position.y=this.footing(balloon.position.x,balloon.position.z);balloon.scale.setScalar(1.32)}
 if(c===1&&s===0){
  const frame=group(this.props);frame.position.copy(cornfieldFrame(this));frame.rotation.y=strawFrameYaw;
  const shoulder=hangingHeight+.93*1.31;
  shape(frame,'pole','#846244',[0,1.04,0],[.135,2.08,.135]);
  shape(frame,'box','#a17b4e',[0,shoulder,.035],[1.85,.105,.095]);
  for(const side of [-1,1])beam(frame,'#856644',V(0,shoulder-.28,0),V(side*.4,shoulder,0),.053);
 }}
 boardBalloon(onLand){
  if(!this.plazaBalloon||this.balloonFlight)return false;
  const g=this.plazaBalloon;
  this.balloonFlight={g,home:g.position.clone(),time:0,mode:this.mode,yaw:this.angle,pitch:this.pitch,party:this.party.visible,onLand};
  const passengers=group(g);this.balloonFlight.passengers=passengers;for(const i of [0,1]){const puppet=passenger(this.friends[i]);puppet.scale.multiplyScalar(i?.50:.57);puppet.position.set(i?.23:-.13,.11,.01);puppet.rotation.y=2.9;passengers.add(puppet)}
  this.mode='balloonTour';this.keys.clear();this.party.visible=false;this.angle=2.91;this.pitch=.21;
  AudioBook.start();return true;
 }
 landBalloon(){
  const f=this.balloonFlight;if(!f||f.returnFrom)return;
  f.returnFrom=f.g.position.clone();f.returnTime=0;
 }
 balloonTick(dt){
  const f=this.balloonFlight,g=f.g;f.time+=dt;
  const phase=Math.min(1,f.time/36),w=Math.sin(Math.PI*phase)**2;
  if(f.returnFrom){
   f.returnTime+=dt;const k=Math.min(1,f.returnTime/5),smooth=k*k*(3-2*k);
   g.position.lerpVectors(f.returnFrom,f.home,smooth);
  }else{
   g.position.copy(f.home);
   g.position.y+=16*(1-Math.cos(Math.PI*Math.min(1,phase*4)))/2*(1-Math.cos(Math.PI*Math.min(1,(1-phase)*4)))/2;
   g.position.x+=5*w*Math.sin(phase*Math.PI*2);g.position.z-=18*w;
  }
  const altitude=g.position.y-f.home.y,breeze=Math.min(1,Math.max(0,altitude/3));
  g.rotation.z=.021*breeze*Math.sin(f.time*.66);
  const center=g.localToWorld(V(0,1.85,0)),radius=this.camera.aspect<1?9.0:7.2;
  const yaw=this.angle+.10*Math.sin(phase*2*Math.PI)*breeze,tilt=this.pitch;
  this.camera.position.copy(center).add(V(radius*Math.sin(yaw)*Math.cos(tilt),radius*Math.sin(tilt),radius*Math.cos(yaw)*Math.cos(tilt)));
  this.camera.position.y=Math.max(this.camera.position.y,this.footing(this.camera.position.x,this.camera.position.z)+.82);this.camera.lookAt(center);
  this.elapsed+=dt;setNatureTime(this.elapsed);this.country.animate(this.elapsed);
  this.renderer.render(this.scene,this.camera);
  if(f.returnTime>=5||(!f.returnFrom&&phase===1)){
   g.remove(f.passengers);g.position.copy(f.home);g.rotation.z=0;this.mode=f.mode;this.angle=f.yaw;this.pitch=f.pitch;
   this.party.visible=f.party;this.balloonFlight=null;this.follow(0,true);f.onLand?.();
  }
 }
 settle(pos,radius=.23){
  if(!this.solid(pos.x,pos.z,radius))return;
  for(let r=.20;r<5;r+=.20)for(let k=0;k<24;k++){
   const a=k*Math.PI/12,x=pos.x+Math.cos(a)*r,z=pos.z+Math.sin(a)*r;
   if(!this.solid(x,z,radius)){pos.x=x;pos.z=z;return}
  }
 }
 place(snap){if(snap)this.settle(this.pos);let c=this.chapter,s=this.step;this.friends.forEach((f,i)=>{f.sh.visible=true;let recruited=i===0||i===1&&(c>0||s>0)||c>=2||c===1&&s>=(i===2?1:i===3?3:4);
 const waiting=c===4&&s===3&&i===2&&!this.reattached;
 let npc=waiting||i===1&&c===0&&s===0||i>=2&&!recruited;
 delete f.root.userData.encounter;f.path=null;f.repath=0;f.parked=null;f.settleTime=0;f.npc=npc;for(const joint of f.liftingArms)joint.rotation.set(0,0,0);for(const arm of f.costume?.forearms||[])arm.rotation.set(0,0,0);if(i===2)poseStrawArms(f,npc?1:0);for(const [part,base] of f.limbs)part.position.x=base.x;for(const [eye,h] of f.eyelids)eye.scale.y=h;f.root.scale.setScalar([.89,.86,.93,.92,.94][i]);f.root.visible=this.fieldWalk?i<=1:recruited||npc;if(c===5&&s===3&&i===1)f.root.visible=!!this.encore;f.napping=c===3&&i===4&&(s>0||this.mode==='action');
 if(i===4&&!this.sceneryOnly&&(c===0||c===1&&s<3))f.root.visible=false;
 if(i===3&&!this.sceneryOnly&&(c===0||c===1&&s<2))f.root.visible=false;
 if(c===4&&i>=2&&s>0)f.root.visible=s===3&&i===2;
 if(f.head&&f.headBase)f.head.rotation.copy(f.headBase);
 if(waiting){
  f.root.position.copy(this.mark).add(V(-1.36,0,-.43));this.settle(f.root.position,.46);
  f.root.position.y=this.footing(f.root.position.x,f.root.position.z);f.root.rotation.y=.81;
 }else if(npc&&i===1){f.root.position.set(-2.75,.112,this.country.offset-4.12);f.root.rotation.y=1.03;f.root.scale.setScalar(.54)}
 else if(npc&&i===2){
  f.root.position.copy(cornfieldFrame(this)).add(V(.14*Math.sin(strawFrameYaw),hangingHeight,.14*Math.cos(strawFrameYaw)));
  f.root.rotation.y=strawFrameYaw;f.root.userData.encounter=[1,0];f.sh.visible=false;
 }else if(npc){const si=i===3?1:3,d=stopDistance(1,si),x=routes[1][si][0]+.68;
 f.root.position.set(x,0,this.country.offset-d-.48);f.root.position.y=this.footing(x,f.root.position.z);f.root.rotation.y=.18;f.root.userData.encounter=[1,si];}
 else if(snap){f.root.position.copy(this.pos).add(this.offset(i));f.root.rotation.y=this.heading;if(i){if(!clearWalk(this.solid,this.pos,f.root.position))f.root.position.copy(this.pos);this.settle(f.root.position,i===4?.40:.23)}}f.pivot.rotation.set(0,0,0,"XYZ");f.pivot.position.y=0;f.pivot.scale.set(1,1,1);if(i===1)f.pivot.rotation.z=0;if(f.napping)f.pivot.rotation.z=.95});this.separateParty()}
 separateParty(){
  const mounted=this.friends[2];
  const anchored=mounted?.npc&&mounted.root.visible;
  const occupied=anchored?[{p:mounted.root.position,r:.41}]:[],radii=[.36,.23,.41,.44,.65];
  for(const [i,f] of this.friends.entries()){
   if((i===2&&anchored)||!f?.root.visible||(i===1&&(this.pickup||this.chapter===0&&this.step===0&&f.npc))||(i===4&&(f.napping||this.cart&&this.mode==='ride')))continue;
   const p=f.root.position,near=occupied.filter(q=>Math.abs(q.p.y-p.y)<1.3);
   const free=(x,z)=>near.every(q=>Math.hypot(x-q.p.x,z-q.p.z)>=radii[i]+q.r+.08);
   if(!free(p.x,p.z)||i>0&&this.solid(p.x,p.z,radii[i])){
    // A blocked follower yields once, rather than re-entering every frame.
    if(i&&!f.npc&&this.standing)f.parked=this.pos.clone();
    const origin=p.clone();
    search:for(let radius=.09;radius<2.9;radius+=.13)for(let j=0;j<20;j++){
     const a=j*2.399+i*.71,x=origin.x+radius*Math.cos(a),z=origin.z+radius*Math.sin(a);
     if(free(x,z)&&(this.solid(origin.x,origin.z,radii[i])||clearWalk((px,pz)=>this.solid(px,pz,radii[i]),origin,{x,z}))&&!this.solid(x,z,radii[i])){
      p.set(x,this.footing(x,z),z);break search;
     }
    }
   }
   occupied.push({p,r:radii[i]});
  }
 }
 offset(i){
  // Stay on the open side of the path so Dorothy remains visible by the tree.
  if(i===2&&this.mode==='walk'&&this.chapter===1&&this.step===1)return V(1.51,0,.05);
  if(this.chapter===1&&this.step===2&&i===2)return V(-1.41,0,.95);
  if(this.mode==='action'&&i){
   // Leave the line between Dorothy and the lion free, including the return shot.
   if(this.chapter===6&&this.step===1)return V([0,.81,-.55,-2.18,-1.96][i],0,[0,.32,-1.59,-1.60,.04][i]);
   if(this.chapter===2&&this.step===0)return V([0,-.58,-.95,1.12,.65][i],0,[0,.76,3.24,3.29,1.48][i]);
   if(this.chapter===5&&this.step===2)return V([0,-.67,-1.94,1.63,-3.26][i],0,[0,.38,-.26,.11,.42][i]);
   if(this.chapter===1&&this.step===3)return V([0,.77,-1.06,1.16,0][i],0,[0,.34,1.15,1.22,0][i]);
  }
  if(this.chapter===6&&this.step===2&&this.mode==='action'&&i){
   // Keep a clear space between Glinda and the group during the goodbyes.
   return V([0,.72,-1.5,1.47,-1.25][i],0,[0,.75,-.72,.06,1.27][i]);
  }
  if(this.mode==='action'&&i)return V([0,.64,-1.33,1.52,-2.16][i],0,[0,-.41,-.55,-.51,.12][i]);return i?V([0,.67,-1.04,1.13,-1.70][i],0,[0,.43,.66,1.07,1.34][i]):V()}
 applyFootwear(){
  const girl=this.friends[0];if(!girl?.joints)return;
  if(!girl.slippers){girl.slippers=[];
   for(const ankle of [girl.joints.AnkleL,girl.joints.AnkleR])ankle.traverse(mesh=>{if(mesh.isMesh){const mat=mesh.material.clone();mesh.material=mat;girl.slippers.push(mat)}});
  }
  const right=girl.joints.AnkleR,missing=this.chapter===4&&this.step===1;
  if(!girl.stocking)girl.stocking=shape(right,'egg','#f2e8d5',[0,-.019,.035],[.063,.065,.116]);
  for(const child of right.children)child.visible=child===girl.stocking?missing:!missing;
  const silver=this.chapter>0||this.step>2||this.shoeTime!==null&&this.shoeTime>=.85;
  for(const mat of girl.slippers){mat.color.set(silver?'#e2ecf0':'#68472e');mat.metalness=silver?.68:.03;mat.roughness=silver?.24:.82}
 }
 action(s){this.step=s;this.mode='action';this.keys.clear();this.target=null;this.clear(this.stage);this.tokens=[];this.landmarks=[];this.marker=null;this.startAction=this.pos.clone();this.actionMove=null;
 let q=chapters[this.chapter].steps[s].puzzle;if(q.kind==='path'){for(let i=0;i<3;i++){let x=this.chapter===2?-1.36+i*.66:this.mark.x+Math.sin(i*2.1)*.88;let z=this.chapter===2?this.country.offset-235.2-i*3.13:this.mark.z-.95-i*1.28;let g=group(this.stage,x,this.footing(x,z)+.06,z);
 if(this.chapter===2){g.position.x=-1.55+.203*(this.country.offset-z-234.25);g.position.y=.41;}
 if(this.chapter===0&&s===3){
  const d=this.country.offset-this.mark.z+1.2+2.05*i;
  g.position.set(roadX(d),0,this.country.offset-d);g.position.y=this.footing(g.position.x,g.position.z)+.014;
  numberedBrick(g,i+1);
 }
 if(this.chapter===5){g.position.set(3.6+i*.72,1.60+i*.38,-6.5);shape(g,'egg',['#b67a61','#d3b880','#83a08d'][i],[0,0,0],[.47,.35,.10])}
 const star=waystar(g);star.position.y=.16;star.scale.setScalar(.32);star.visible=i===0;g.guideStar=star;g.userData.pathIndex=i;this.landmarks.push(g)}}
 if(this.chapter===0&&s===3)this.brickRun={next:0,moving:false};
 this.place(false)}
 walkToBrick(i){
  if(!this.brickRun||i!==this.brickRun.next)return;
  this.actionMove=this.landmarks[i].position.clone();this.brickRun.moving=true;
 }
 moveStep(i){if(!this.landmarks[i])return;for(const [k,g] of this.landmarks.entries()){const star=g.guideStar;if(star)star.visible=k===i+1}if(this.brickRun){this.brickRun.next=i+1;return}if(this.chapter===5){if(i){const a=this.landmarks[i-1].position,b=this.landmarks[i].position;beam(this.stage,'#ffe7a0',a,b,.037)}return}
 if(this.chapter===2){this.actionMove=this.landmarks[i].position.clone();
  if(i===2){this.actionMove.set(1.5,0,this.country.offset-249.5)}return}
 this.hopTime=.45;this.actionMove=this.landmarks[i].position.clone();this.actionMove.y=this.footing(this.actionMove.x,this.actionMove.z)}
 restLion(f){
  // Bring the paws up beside the belly and place their lowest point on the cart bed.
  for(const [eye,h] of f.eyelids)eye.scale.y=h*(this.lionAwake?1:.10);
  for(const [leg,home,rot] of f.limbs){
   const paw=leg.name.startsWith('Paw'),front=home.z>0;
   leg.position.copy(home);leg.position.y=paw?.48:.61;leg.position.z+=front?.12:-.07;
   leg.rotation.x=rot.x+(paw?.10:front?1.12:-1.12)
  }
  f.pivot.rotation.set(.045,0,.09);f.pivot.position.y=0;f.root.rotation.y=Math.PI;
  if(!f.restOffset){
   f.root.updateWorldMatrix(true,true);
   const box=new T.Box3().setFromObject(f.skin,true),foot=f.root.getWorldPosition(V());
   const center=box.getCenter(V());
   f.restOffset=V(foot.x-center.x,foot.y-box.min.y,foot.z-center.z);
  }
  const base=this.cart?this.cart.position:V(1.4,this.footing(1.4,-4.3),-4.3);
  f.root.position.copy(base).add(f.restOffset);if(this.cart)f.root.position.y+=.598;
  f.sh.visible=false;
 }
 updateRopes(){
  this.mouseRopes.forEach((rope,i)=>{const a=this.cart.position.clone().add(V(i%2?.49:-.49,.49,-.77));
   const b=this.mice[i].position.clone().add(V(0,.15,.08));const d=b.clone().sub(a);
   rope.position.copy(a).lerp(b,.5);rope.scale.y=d.length();rope.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
  })
 }
 recipientAt(clientX,clientY){
  const bounds=this.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((clientX-bounds.left)/bounds.width*2-1,1-(clientY-bounds.top)/bounds.height*2),this.camera);
  if(this.chapter===3&&this.step===2&&this.cart&&ray.ray.distanceToPoint(this.cart.position.clone().add(V(0,.8,0)))<1.2)return '木车';
  for(const hit of ray.intersectObjects([this.party,this.props],true)){
   let target=null,visible=true;for(let n=hit.object;n;n=n.parent){if(!n.visible)visible=false;if(n.userData.spot)target=n.userData.spot}
   if(!visible||!target)continue;
   if(this.chapter===1&&this.step===2&&target==='铁皮人'){
    const chin=this.pin('下巴');if(ray.ray.distanceToPoint(chin)<.40)return '下巴';continue;
   }
   if(this.chapter===4&&this.step===3&&target==='稻草人')return '衣袖';
   return target
  }
  if(this.grassSpot){const patch=this.grassSpot.position;if(ray.ray.distanceToPoint(patch)<.78)return '草地'}
  return null
 }
 pin(name){
  const actor=(i,y)=>{let f=this.friends[i];return f?f.root.position.clone().add(V(0,y,0)):null};
  if(name==='草地'&&this.grassSpot)return this.grassSpot.position.clone();
  if(name==='铁皮人'||name==='下巴')return actor(3,name==='下巴'?1.60:1.05);
  if(name==='人群里')return actor(1,.44);if(name==='床底')return V(-3.35,.65,this.country.offset-4.82);
  if(name==='衣袖')return actor(2,.91);
  if(name==='银鞋'&&this.shoes)return this.shoes.position.clone().add(V(0,.22,0));
  if(name==='女巫'&&this.witch)return this.witch.position.clone().add(V(0,1.3,0));
  if(name==='木车'&&this.cart)return this.cart.position.clone().add(V(0,.8,0));
  if(name==='稻草人')return actor(2,1.2);
  if(name==='大树'&&this.bridge)return this.bridge.position.clone().add(V(0,1.7,0));
  return null
 }
 wearShoes(){this.shoeTime=0;this.shoeOrigin=this.shoes?.position.clone()}
 pickUpToto(onDone){
  this.pickup={time:0,from:this.pos.clone(),onDone};this.amount=0;
 }
 helpScarecrow(dt){
  const lift=this.strawLift,t=lift.time+=dt,S=T.MathUtils.smoothstep;
  const [girl,dog,straw]=this.friends,face=V(-.66,0,.751);
  const reach=S(t,.38,1.12)-S(t,3.15,3.76);
  const liftUp=S(t,1.15,1.63),clearBar=S(t,1.62,2.28),land=S(t,2.27,3.13),back=S(t,3.22,4.42);
  const at=straw.root.position.copy(lift.pole).addScaledVector(face,.69*clearBar);
  at.y=T.MathUtils.lerp(lift.pole.y+.078*liftUp,this.footing(at.x,at.z),land);
  straw.sh.visible=land>.96;straw.root.rotation.y=strawFrameYaw;straw.pivot.rotation.set(.035*reach,0,0);
  poseStrawArms(straw,0,t);supportedSleeves(straw,1-clearBar,t);
  const stand=at.clone().addScaledVector(face,.519+.71*back);
  this.pos.lerpVectors(lift.from,stand,S(t,0,.94));this.pos.y=this.footing(this.pos.x,this.pos.z);
  this.heading=Math.PI-.72;girl.root.position.copy(this.pos);girl.root.rotation.y=this.heading;
  girl.pivot.rotation.x=.045*reach;
  girl.pivot.position.y=.017*reach*(1-land);
  for(const ankle of [girl.joints.AnkleL,girl.joints.AnkleR])ankle.rotation.x=.25*reach*(1-land);
  for(const part of girl.basket)part.visible=reach<.08;
  for(const [suffix,side] of [['L',-1],['R',1]]){
   const arm=girl.joints['Shoulder'+suffix],hand=girl.joints['Wrist'+suffix];
   const contact=straw.root.localToWorld(V(-side*.24,1.19,.12));
   const delta=arm.parent.worldToLocal(contact).sub(arm.position);
   const direction=delta.clone().normalize();
   const q=new T.Quaternion().setFromUnitVectors(hand.position.clone().normalize(),direction);
   arm.quaternion.identity().slerp(q,reach);
   girl.joints['Hip'+suffix].rotation.x=side*.36*Math.sin(t*9)*(1-S(t,.7,1)+Math.sin(Math.PI*back));
  }
  const focus=at.clone().lerp(this.pos,.42);focus.y=this.pos.y+1.04;
  const k=Math.max(1,.85/this.camera.aspect);
  this.camera.position.copy(focus).add(V(-2.76*k,.54,-1.33*k));this.camera.lookAt(focus);
 }
 carryAcross(dt){
  // Three rides, two empty returns. Only the lion and the current riders leave a bank.
  const leap=this.lionLeap,t=leap.time+=dt,S=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
  const [girl,dog,straw,tin,lion]=this.friends,x=leap.start.x;
  const near=Math.max(leap.start.z,this.country.offset-194.55),far=this.country.offset-203.25;
  const leg=Math.min(4,Math.floor(t/2)),phase=t-2*leg,returning=leg%2===1;
  const u=S(phase,.34,1.62),arc=Math.sin(Math.PI*u),p=returning?1-u:u;
  const z=mix(near,far,p),y=mix(this.footing(x,near),this.footing(x,far),p)+1.62*arc;
  lion.root.position.set(x,y,z);lion.sh.visible=arc<.01;
  lion.root.rotation.y=Math.PI*(returning?1-S(phase,0,.32):leg?S(phase,0,.32):1);
  lion.pivot.rotation.set(-.17*Math.sin(2*Math.PI*u),0,0);
  for(const [part,base,rot] of lion.limbs){
   const side=Math.sign(base.z);part.rotation.x=rot.x-side*.57*arc;
   part.position.z=base.z+side*.16*arc;part.position.y=base.y+.13*arc;
  }
  for(const [f,trip,dx,dz,seat] of [[girl,0,-.92,-1.3,.55],[dog,0,.08,-1.56,1.13],[straw,2,1.38,-.72,.63],[tin,4,-1.57,.35,.67]]){
   const local=t-trip*2,board=S(local,0,.34),leave=S(local,1.62,1.99),ride=board-leave;
   const bankZ=local<1?near+.55:far+dz,bankX=x+dx;
   f.root.position.set(bankX,this.footing(bankX,bankZ),bankZ).lerp(V(x+(f===dog?.16:0),y+seat,z+(f===dog?-.16:.24)),ride);
   f.root.position.y+=.16*Math.sin(Math.PI*ride);
   f.root.rotation.y=Math.PI*(1-leave)+leave*(dx<0?.92:-.92);f.sh.visible=ride<.06;
   f.pivot.rotation.x=.16*ride;
   if(f===dog)f.root.scale.setScalar(.86-.28*ride);
   if(f===girl)for(const side of ['L','R']){
    girl.joints['Hip'+side].rotation.set(-.78*ride,0,(side==='L'?-.72:.72)*ride);
    girl.joints['Ankle'+side].rotation.x=.48*ride;girl.joints['Shoulder'+side].rotation.x=-1.1*ride;
   }
   if(f===straw||f===tin)for(const [part,base,rot] of f.limbs){
    part.position.x=base.x+Math.sign(base.x)*.22*ride;part.position.y=base.y+.11*ride;part.position.z=base.z+.14*ride;part.rotation.x=rot.x-.35*ride;
   }
  }
  this.pos.copy(girl.root.position);leap.landed=t>=10;
  if(leap.landed)this.pos.y=this.footing(this.pos.x,this.pos.z);
  const wide=Math.max(1,1.48/this.camera.aspect),center=(near+far)/2;
  this.camera.position.set(x+10.4*wide,4.35*wide,center+1.45);
  this.camera.lookAt(x,1.07+.46*arc,center+.23*(z-center));
 }
 interactProgress(t){let c=this.chapter,s=this.step;this.amount=t;
 if(c===0&&s===1&&this.friends[1]&&!this.puppyStart)this.puppyStart=this.friends[1].root.position.clone();

 if(c===3&&s===3&&this.cart){this.cart.position.set(1.75-1.7*t,0,this.country.offset-333+2.70*t);this.cart.position.y=this.footing(this.cart.position.x,this.cart.position.z);this.wheels.forEach(w=>w.rotation.z=t*8.5)}
 if(c===0&&s===1){this.angle=.035*Math.sin(t*24);this.camDelta.y=.12*Math.sin(t*23)}}
 effect(){let c=this.chapter,s=this.step;if(c===2&&s===0)this.lionLeap={time:0,start:this.mark.clone()};if(c===3&&s<=1)this.rescue={time:0,origin:this.friends[0].root.position.clone(),mouse:this.mice[0]?.position.clone()};
 if(c===1&&s===0&&this.friends[2])this.strawLift={time:0,from:this.pos.clone(),pole:this.friends[2].root.position.clone()};
 if(c===1&&s===1&&this.friends[3]){
  this.searchTin={time:0,from:this.pos.clone()};AudioBook.jointCreak(-.35);
 }
 if(c===1&&s===2&&this.ladybug)this.watchBug=.001;
 if(c===4&&s===3){
  this.reattached=true;const straw=this.friends[2];straw.npc=false;straw.parked=this.pos.clone();
 }
 if(c===4&&s===3)for(const i of [3,4]){
  const f=this.friends[i];f.root.visible=true;f.root.position.copy(this.pos).add(this.offset(i));this.settle(f.root.position,.48);
 }
 if(c===5&&s===0)this.openScreen=true;
 if(c===5&&s===1){const f=this.friends[3];if(!f.heart){
  const heart=new T.Shape();heart.moveTo(0,-.12);heart.bezierCurveTo(-.20,.03,-.115,.176,0,.077);heart.bezierCurveTo(.115,.176,.20,.03,0,-.12);
  f.heart=new T.Mesh(new T.ExtrudeGeometry(heart,{depth:.026,bevelThickness:.015,bevelSize:.013,bevelSegments:3,steps:1}),material('#b54d52'));
  f.heart.geometry.userData.privateGeo=true;f.heart.position.set(.115,1.03,.248);f.pivot.add(f.heart)
 }}
 if(c===2&&s===1){this.bridgeMoving=true;AudioBook.fx('wood')}if(c===4&&s===2){this.melting=true;this.splash=group(this.stage);let a=this.pos.clone().add(V(0,.88,0));for(let i=0;i<26;i++){let o=shape(this.splash,'egg','#9ad4e1',a.toArray(),[.033,.053,.033]);o.userData.v=V((this.witch.position.x-a.x)*1.8+Math.sin(i)*.67,2.5+(i%4)*.27,(this.witch.position.z-a.z)*1.8+Math.cos(i)*.64)}}if(c===2&&s===3){this.encore=createStork(this,rescueKit);AudioBook.fx('bird')}
 if(c===5&&s===3){this.encore={kind:'balloon',time:0,balloon:this.plazaBalloon,origin:this.plazaBalloon.position.clone(),puppy:this.friends[1].root.position.clone()};this.friends[1].root.visible=true}
 if(c===6&&s===3)this.goodbye=true}
 homeAtDusk(){
  this.sceneryOnly=true;this.sunset=true;this.load(0,0);this.goodbye=true;this.worldProps.visible=false;
  this.party.visible=false;this.marker.visible=false;this.props.visible=false;
  this.pos.set(1,0,this.country.offset+7);this.angle=.16;this.pitch=.17;this.zoom=1.13;
  this.country.stream(1,this.pos.z);this.follow(0,true);
 }
 startRide(kind,onProgress,onDone){
  this.party.position.y=0;this.cottage.position.y=.05;this.cottage.rotation.z=0;this.pickup=null;
  // Ground props also live outside the streamed terrain. Isolate the flight set.
  this.worldProps.visible=this.props.visible=kind!=='flight';
  this.mode='ride';this.butterflies.root.visible=false;this.keys.clear();this.clear(this.stage);this.rideKind=kind;this.country.group.visible=kind==='cart';this.floor.visible=kind==='cart';this.party.visible=kind==='cart';
  if(kind==='flight'){const sky=this.country.dome.clone();sky.position.set(0,0,0);
 sky.material=this.country.dome.material.clone();sky.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=mix(vec3(.48,.69,.84),diffuseColor.rgb,smoothstep(.535,.61,vMapUv.y));`);
 };sky.userData.flightSky=true;this.stage.add(sky);
 const cloud=cloudBanks();cloud.position.set(0,-2.35,-12);cloud.scale.set(31,8.7,44);this.stage.add(cloud);
 this.scene.background=new T.Color('#b8d7df');this.craft=group(this.stage);for(const part of this.cottage.children){
 const copy=part.clone(true);copy.visible=true;copy.traverse(o=>{delete o.userData.privateGeo});this.craft.add(copy)
 }this.craft.scale.setScalar(.235)}
  else {this.craft=this.cart;if(!this.craft){const cart=wheeledCart(this.props,0,0);this.craft=cart.g;this.wheels=cart.wheels}}
  this.rail={x:0,lane:0,count:0,depth:-10,speed:4,time:0,sequence:[-1,1,0],onProgress,onDone};
  this.halo=group(this.stage);this.star=waystar(this.halo);this.star.scale.setScalar(.73);this.camera.position.set(0,2.45,6.5);this.camera.lookAt(0,1.3,-4);
 }
 steer(lane){if(!this.rail)return;this.rail.lane=clamp(lane,-1,1);if(this.rideKind==='flight')this.rail.fly=this.rail.lane===this.rail.sequence[this.rail.count]}
 flyToStar(clientX,clientY){
  if(!this.rail||this.rideKind!=='flight')return;
  const r=this.renderer.domElement.getBoundingClientRect(),p=this.halo.getWorldPosition(V()).project(this.camera);
  const dx=clientX-r.left-(.5+.5*p.x)*r.width,dy=clientY-r.top-(.5-.5*p.y)*r.height;
  if(Math.hypot(dx,dy)<=Math.max(32,Math.min(52,r.height*.068)))this.steer(this.rail.sequence[this.rail.count]);
 }
 landingTick(dt){
  const land=this.landing;land.time+=dt;const t=land.time;
  const h=8*(1-T.MathUtils.smoothstep(t,0,2.8)),bounce=t>2.8?.11*Math.exp(-6*(t-2.8))*Math.abs(Math.sin((t-2.8)*16)):0;
  this.cottage.position.y=.05+h+bounce;this.cottage.rotation.z=.09*Math.sin(t*3)*(h/8);
  this.camera.position.set(5,3.3+h*.31,this.country.offset-15.7);
  this.camera.lookAt(-.85,1.52+h*.78,this.country.offset-4);this.renderer.render(this.scene,this.camera);
  if(t>=2.8&&!land.landed){land.landed=true;AudioBook.fx('land')}
  if(t>=3.7&&land.done){const done=land.done;land.done=null;this.cottage.position.y=.05;this.cottage.rotation.z=0;done()}
 }
 rideTick(dt){let r=this.rail;if(!r)return;let air=this.rideKind==='flight';r.time+=dt;r.x+=(r.lane*2.15-r.x)*ease(6,dt);
 const goal=r.sequence[r.count],dy=air?1.25+Math.sin(r.time*1.9)*.08:.12;
 if(!air||r.fly)r.depth=Math.min(0,r.depth+dt*r.speed);this.halo.position.set(goal*(air?3.0:2.15),dy+(air?1.58:0),air?r.depth:r.depth-2.4);if(air)sizeWaystar(this.star,this.camera,this.host.clientHeight,54,r.time);this.star.material.opacity=.90+.1*Math.sin(r.time*2.3);
 if(air){this.craft.position.set(r.x*1.395,dy-.5+1.03*T.MathUtils.smoothstep(r.depth,-10,0)+.09*Math.sin(r.time*2),0);this.craft.rotation.set(.04*Math.sin(r.time),.38+Math.sin(r.time*.7)*.10,-(r.lane*2.15-r.x)*.12+.035*Math.sin(r.time*1.6));this.camera.position.x=r.x*.12}
 else{
  const d=333+Math.min(r.time*.84,18),z=this.country.offset-d,x=roadX(d)-r.x*.53;
  const ground=(px,pz)=>this.footing(px,pz);
  this.craft.position.set(x,ground(x,z)+.032,z);this.wheels.forEach(w=>w.rotation.z+=dt*3);
  this.friends.forEach((f,i)=>{
   if(i===4){this.restLion(f);return}
   const px=x+[-1.02,1.29,-1.44,1.36][i],pz=z+[.90,-1.25,-.84,.82][i];
   f.root.position.set(px,ground(px,pz)+.026*Math.abs(Math.sin(r.time*7+i)),pz);f.root.rotation.y=Math.PI;
  });
  this.mice.forEach((m,i)=>{const px=x+(i%2?1:-1)*(.26+.16*(i%3)),pz=z-1.54-.21*i;m.position.set(px,ground(px,pz)+.024*Math.abs(Math.sin(r.time*11+i)),pz)});
  this.updateRopes();const hz=z-1.8+r.depth*.18,hx=roadX(this.country.offset-hz)-goal*1.14;this.halo.position.set(hx,ground(hx,hz)+.41,hz);
  this.country.stream(x,z);setNatureTime(this.elapsed+=dt);this.country.animate(this.elapsed);
  const eyeZ=z-5.6,eyeX=roadX(this.country.offset-eyeZ)-1.45;this.camera.position.set(eyeX,Math.max(ground(eyeX,eyeZ)+2.2,ground(x,z)+2.45),eyeZ);this.camera.lookAt(x,ground(x,z)+.44,z-.83);
 }
 if(r.depth>=-.15&&Math.abs(r.x-goal*2.15)<.64){r.count++;AudioBook.fx(air?'silver':'wheel');r.onProgress(r.count);if(r.count>=3&&air){
  this.halo.visible=false;this.country.group.visible=true;this.country.stream(-.85,this.country.offset-4);this.floor.visible=true;this.stage.visible=false;this.worldProps.visible=this.props.visible=true;
  this.mode='landing';this.landing={time:0,done:r.onDone};this.rail=null;return
 }if(r.count>=3){this.pos.copy(this.craft.position).add(V(0,0,-1.5));this.settle(this.pos,.36);this.lionAwake=true;this.mode='action';this.country.group.visible=true;this.floor.visible=true;this.party.visible=true;this.scene.background=new T.Color('#c9dddc');this.rail=null;r.onDone();return}r.depth=-10;r.fly=false}
 if(air)this.camera.lookAt(0,1.28,-4);this.renderer.render(this.scene,this.camera)}
 crossing(x,z){
  const d=this.country.offset-z;
  if(Math.abs(d-198)<2.3)return 'gap';
  if(d>262&&d<286)return creekDistance(x,d)<3.45?'water':'';
  if(d<226||d>252)return '';
  if(d>=234.25&&d<=244.1&&this.bridge&&Math.abs(this.bridge.rotation.x)<.12&&Math.abs(x-(-1.55+.203*(d-234.25)))<.69)return 'bridge';
  return creekDistance(x,d)<3.45?'water':'';
 }
 footing(x,z){
  const d=this.country.offset-z;
  if(x>=-4.69&&x<=2.99&&d>=.93&&d<=7.07)return .108;
  if(Math.abs(x+.85)<3.1&&d>7.07&&d<8.44)return .17;
  if(Math.abs(x+.85)<2.20&&d>=-.27&&d<.93)return .197;
  if(Math.abs(x+.85)<.83&&d>=-.55&&d<-.27)return .119;
  const crossing=this.crossing(x,z);return crossing==='bridge'?(.40-.014*(d-234.25)):crossing==='stones'?.065:this.country.height(x,z)}
 setDestination(goal){
  this.stalledFor=0;this.destination=goal.clone();this.longRoute=Math.hypot(goal.x-this.pos.x,goal.z-this.pos.z)>36;this.route=walkingRoute(this.solid,this.pos,goal,this.autoApproach&&!(this.chapter===0&&this.step===0)?.9:.3);
  this.target=this.route.shift()||null;
  if(!this.target){
   this.destination=null;
   if(this.autoApproach){this.autoApproach=false;this.cb.obstacle?.('path')}
  }
 }
 escort(f,i,dest,dt){
  const pos=f.root.position,oldX=pos.x,oldZ=pos.z;
  const blocked=(x,z)=>this.solid(x,z,i===4?.61:i===1?.22:.44);
  if(blocked(dest.x,dest.z)||!clearWalk(this.solid,this.pos,dest)){
   // Never aim at Dorothy's feet if a rock occupies the formation slot.
   if(Math.hypot(pos.x-this.pos.x,pos.z-this.pos.z)<2.6)return false;
   dest.copy(this.pos);
  }
  let point=dest;
  if(!clearWalk(blocked,pos,dest)){
   if(!f.repath||this.elapsed>=f.repath){
    f.path=walkingRoute(blocked,pos,dest,.5);f.repath=this.elapsed+.6+i*.04;
   }
   while(f.path?.length&&Math.hypot(f.path[0].x-pos.x,f.path[0].z-pos.z)<.11)f.path.shift();
   point=f.path?.[0]||pos;
  }else{f.path=null;f.repath=0}
  const x=point.x-pos.x,z=point.z-pos.z,fraction=Math.min(1,dt*7*Math.max(1,this.walkSpeed||1)/(Math.hypot(x,z)||1));
  walkStep(blocked,pos,{x:pos.x+x*fraction,z:pos.z+z*fraction});pos.y=this.footing(pos.x,pos.z);
  return Math.hypot(pos.x-oldX,pos.z-oldZ)>.005;
 }
 goToMark(){if(this.mode==='walk'&&!this.isNear()){this.autoApproach=true;this.setDestination(this.mark)}}
 jump(){if(this.mode==='walk'&&this.height===0){this.height=.004;this.speedY=4.8;AudioBook.fx('leap')}}
 controls(){let el=this.renderer.domElement,signal=this.events.signal,gesture=null;
 el.addEventListener('pointerdown',e=>{if(this.paused)return;if(this.tourOrbit){this.tourOrbit=0;this.onOrbitEnd?.()}gesture={x:e.clientX,y:e.clientY,angle:this.angle,pitch:this.pitch,drag:false};el.setPointerCapture(e.pointerId)},{signal});
 el.addEventListener('pointermove',e=>{if(!gesture)return;let dx=e.clientX-gesture.x;if(Math.hypot(dx,e.clientY-gesture.y)>6)gesture.drag=true;if(gesture.drag){this.angle=gesture.angle-dx*.006;this.pitch=clamp(gesture.pitch+(e.clientY-gesture.y)*.004,.06,.96)}},{signal});
 el.addEventListener('pointerup',e=>{if(!gesture)return;let tap=!gesture.drag;gesture=null;if(this.mode==='ride'&&!this.paused){if(this.rideKind==='flight'){if(tap)this.flyToStar(e.clientX,e.clientY);return}let rect=el.getBoundingClientRect();this.steer(Math.floor((e.clientX-rect.left)/rect.width*3)-1);return}if(!tap||this.paused)return;let r=el.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera);
 if(this.mode==='action'){for(const hit of ray.intersectObjects([this.props,this.stage,this.party,this.cottage],true)){let node=hit.object;while(node){if(node.userData.spot&&this.cb.pick?.(node.userData.spot))return;if(Number.isInteger(node.userData.pathIndex)&&this.cb.path?.(node.userData.pathIndex))return;node=node.parent}}return}
 if(this.mode!=='walk')return;this.autoApproach=false;
 for(const hit of ray.intersectObjects([this.party,this.worldProps],true)){
  let node=hit.object,shown=true,entry=null;while(node){shown=shown&&node.visible;if(node.userData.encounter)entry=node;node=node.parent}
  if(!shown||!entry)continue;
  const [ci,si]=entry.userData.encounter;
  if(ci===1&&si===0&&!this.friends[2].npc)continue;
  const at=hit.point;if(Math.hypot(at.x-this.pos.x,at.z-this.pos.z)<2.5){this.cb.encounter?.(...entry.userData.encounter);return}
  this.setDestination(at);return;
 }
 if(this.marker&&ray.intersectObject(this.marker,true).length){if(!this.interact())this.goToMark();return}const hit=V();let above=0;
 for(let t=.15;t<85;t+=.30){ray.ray.at(t,hit);if(hit.y>this.footing(hit.x,hit.z)){above=t;continue}
  if(!above)break;let lo=above,hi=t;for(let k=0;k<6;k++){const mid=(lo+hi)/2;ray.ray.at(mid,hit);if(hit.y>this.footing(hit.x,hit.z))lo=mid;else hi=mid}
  ray.ray.at(hi,hit);hit.x=clamp(hit.x,-36,36);const delta=hit.clone().sub(this.pos);if(delta.length()>42)hit.copy(this.pos).addScaledVector(delta.normalize(),42);this.setDestination(hit);break}
 },{signal});el.addEventListener('pointercancel',()=>gesture=null,{signal});
 el.addEventListener('wheel',e=>{e.preventDefault();this.zoom=clamp(this.zoom+e.deltaY*.0007,.56,1.85)},{passive:false,signal});
 const key=e=>{
 if(this.mode==='walk'&&!this.paused&&e.code==='KeyF'&&e.type==='keydown'&&this.mark){
  this.viewMode=0;this.aligned=true;this.pitch=.22;this.angle=Math.atan2(this.pos.x-this.mark.x,this.pos.z-this.mark.z);this.follow(0,true);return;
 }
 if(this.mode==='walk'&&!this.paused&&e.code==='KeyE'&&e.type==='keydown'){this.interact();return}if(this.mode==='ride'&&!this.paused&&e.type==='keydown'&&['ArrowLeft','ArrowRight','ArrowUp','KeyA','KeyD','KeyW'].includes(e.code)){e.preventDefault();this.steer(['ArrowLeft','KeyA'].includes(e.code)?-1:['ArrowRight','KeyD'].includes(e.code)?1:0);return}if(!this.paused&&(this.mode==='walk'||this.mode==='action')&&['KeyQ','KeyR'].includes(e.code)){
 e.preventDefault();if(e.type==='keydown')this.keys.add(e.code);else this.keys.delete(e.code);return}
 if(this.paused||(this.mode!=='walk'&&!this.brickRun)||!this.host.isConnected)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)){if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return;e.preventDefault();if(e.type==='keydown'){if(e.code==='Space')this.jump();this.keys.add(e.code)}else this.keys.delete(e.code)}};
 window.addEventListener('keydown',key,{signal});window.addEventListener('keyup',key,{signal});window.addEventListener('blur',()=>this.keys.clear(),{signal})}
 soundSpot(){
  const v=this.mark.clone();v.y+=1.68;v.project(this.camera);
  const behind=v.z>1;
  return {x:behind?(v.x<0?.92:.08):clamp(.5+.5*v.x,.09,.91),y:behind?.56:clamp(.5-.5*v.y,.33,.64)};
 }
 speakPose(dt){
  this.roarPose=this.roarAt==null?0:Math.sin(Math.PI*clamp((this.elapsed-this.roarAt)/1.22,0,1))**.7;
  const actor=AudioBook.speaker,target=AudioBook.mouthOpening;
  const last=actor===this.speakingRole?this.jawAmount:0;
  const amount=last+(target-last)*ease(target>last?33:21,dt);
  this.speakingRole=actor;this.jawAmount=amount;
  const jaw=role=>role===actor?amount:0;
  const moods=this.faceMeshes?.[0]?.morphTargetInfluences;
  const expression=moods?moods[1]-.95*moods[0]-.47*moods[2]:0;
  for(const [i,f] of this.friends.entries()){
   const active=jaw(['多萝西','','稻草人','铁皮人','胆小狮'][i]);
   f.speak?.(i===4&&this.roarPose?this.roarPose:active,active?AudioBook.roundness:0,i===0?expression:this.chapter===3?-.45:0);
  }
  this.mice?.[0]?.userData.speak?.(jaw('田鼠女王'));
  this.showman?.userData.speak?.(jaw('奥兹'));
  this.fairy?.userData.speak?.(jaw(this.chapter===0?'北方善女巫':'格琳达'));
  this.witch?.userData.pose(this.elapsed,jaw('西方女巫'),this.melting?1:0);
 }
 tick(now){this.raf=requestAnimationFrame(this.tick);let dt=Math.min(.065,(now-this.frameTime)/1000);this.frameTime=now;if(this.paused||document.hidden||!this.host.isConnected||!this.key||this.friends.length<castNames.length)return;this.speakPose(dt);if(this.landing){this.landingTick(dt);return}if(this.balloonFlight){this.balloonTick(dt);return}if(this.mode==='ride'){this.rideTick(dt);return}this.angle+=dt*1.65*(Number(this.keys.has('KeyR'))-Number(this.keys.has('KeyQ')));if(this.tourOrbit>0){const step=Math.min(this.tourOrbit,dt*.71);this.angle+=step;this.tourOrbit-=step;if(!this.tourOrbit)this.onOrbitEnd?.()}
 this.gestureTime=Math.max(0,(this.gestureTime||0)-dt);this.elapsed+=dt;let t=this.elapsed,walk=this.mode==='walk',motion=false;
 if(walk){let dir=V((this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0),0,(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0)-(this.keys.has('KeyW')||this.keys.has('ArrowUp')?1:0));
 if(this.axis)dir.set(this.axis.x,0,this.axis.z);
 if(dir.lengthSq()){const forward=this.camera.getWorldDirection(V());dir.applyAxisAngle(V(0,1,0),Math.atan2(-forward.x,-forward.z));this.target=this.destination=null;this.autoApproach=false}
 else if(this.target){
  if(Math.hypot(this.target.x-this.pos.x,this.target.z-this.pos.z)<.09){
   this.target=this.route.shift()||null;
   if(!this.target&&this.destination&&(this.longRoute||this.autoApproach&&!this.isNear()))this.setDestination(this.destination);
  }
  if(this.target)dir.set(this.target.x-this.pos.x,0,this.target.z-this.pos.z);
 }
 if(dir.lengthSq()){
  const step=Math.min(this.target?dir.length():Infinity,dt*(this.axis?.power??1)*(this.walkSpeed||1)*(this.autoApproach?Math.min(5.8,3.7+this.pos.distanceTo(this.mark)*.014):3.45));
  dir.normalize();const n=this.pos.clone().addScaledVector(dir,step);
  const cup=this.cups.find(o=>Math.hypot(n.x-o.x,n.z-o.z)<.46);
  if(cup&&this.height<.22){if(this.target)this.jump();else this.cb.obstacle()}
  else{const dx=this.pos.x,dz=this.pos.z;motion=walkStep(this.solid,this.pos,n)>.0001;
   if(motion)this.heading=Math.atan2(this.pos.x-dx,this.pos.z-dz);
   // New terrain can introduce a collider after a long route was planned.
   if(this.destination&&this.target){
    const remaining=Math.hypot(this.target.x-this.pos.x,this.target.z-this.pos.z);
    this.stalledFor=remaining<Math.hypot(this.target.x-dx,this.target.z-dz)-.001?0:this.stalledFor+dt;
    if(this.stalledFor>.35)this.setDestination(this.destination);
   }
   if(motion&&t-this.lastStep>.38/(this.walkSpeed||1)&&this.height===0){this.lastStep=t;AudioBook.footstep(this.crossing(this.pos.x,this.pos.z)==='bridge'?'wood':this.country.groundType(this.pos.x,this.pos.z))}}
 }
 this.height=Math.max(0,this.height+this.speedY*dt);this.speedY=this.height?this.speedY-11.4*dt:0;const base=this.footing(this.pos.x,this.pos.z);
 this.pos.y=this.height+base;
 const near=this.isNear();this.crystal.visible=!near;this.crystal.position.y=.77+.022*Math.sin(t*2.0);
 sizeWaystar(this.crystal,this.camera,this.host.clientHeight,32,t);
 const distance=this.pos.distanceTo(this.mark);
 if(this.chapter===1&&this.step===1&&!this.sceneryOnly&&t>this.nextCreak&&distance<48&&this.friends[3]){
  const source=this.mark.clone().sub(this.pos);source.y=0;source.normalize();
  const view=this.camera.getWorldDirection(V());
  AudioBook.jointCreak(clamp(source.z*view.x-source.x*view.z,-.85,.85),1-.48*clamp(distance/38,0,1));this.heardTin=true;this.nextCreak=t+4.3;
 }
 if(this.chapter===1&&this.step===1&&this.heardTin){
  const pulse=(t-this.nextCreak+4.3);this.crystal.position.y+=.14*Math.max(0,1-pulse)*Math.abs(Math.sin(pulse*6));
 }
 this.cb.navigation?.(distance,near);
 if(this.autoApproach&&near){this.autoApproach=false;this.target=this.destination=null;this.route=[]}}
 else if(this.brickRun&&this.brickRun.next<3){
  const run=this.brickRun,goal=this.landmarks[run.next].position,old=this.pos.clone();
  const steer=Number(this.keys.has('ArrowUp')||this.keys.has('KeyW'))-Number(this.keys.has('ArrowDown')||this.keys.has('KeyS'));
  if(run.moving||steer){
   const gap=this.pos.z-goal.z,step=run.moving?Math.min(dt*2.75,Math.max(0,gap)):steer*dt*2.75;
   this.pos.z=clamp(this.pos.z-step,goal.z,this.mark.z+1.6);
   const center=roadX(this.country.offset-this.pos.z);
   this.pos.x+=clamp(center-this.pos.x,-dt*3.15,dt*3.15);
   this.pos.y=this.footing(this.pos.x,this.pos.z);motion=this.pos.distanceTo(old)>.001;
   if(motion)this.heading=Math.atan2(this.pos.x-old.x,this.pos.z-old.z);
   if(Math.hypot(this.pos.x-goal.x,this.pos.z-goal.z)<.105){run.moving=false;this.actionMove=null;this.cb.brick?.(run.next)}
  }
 } else if(this.pickup&&this.friends[1]){
  const p=this.pickup;p.time+=dt;
  const stride=T.MathUtils.smoothstep(p.time,0,.55);
  this.pos.lerpVectors(p.from,this.mark,stride);this.pos.y=this.footing(this.pos.x,this.pos.z);
  motion=stride<1&&p.from.distanceTo(this.mark)>.12;
  this.heading=Math.atan2(-2.75-this.pos.x,this.country.offset-4.12-this.pos.z);
  this.amount=T.MathUtils.smoothstep(p.time,.45,2.65);
 }
 else if(this.chapter===2&&this.step===2&&this.actionMove){
  const delta=this.actionMove.clone().sub(this.pos);delta.y=0;const distance=delta.length();
  if(distance>.01){this.pos.addScaledVector(delta,Math.min(1,dt*3.2/distance));this.heading=Math.atan2(delta.x,delta.z);motion=true}
  this.pos.y=this.footing(this.pos.x,this.pos.z);
 }
 else if(this.searchTin){
  const a=this.searchTin;a.time+=dt;
  const z=this.country.offset,turn=V(.48,0,z-119.9),end=V(-.66,0,z-120.44),last=this.pos.clone();
  if(a.time<2.2)this.pos.lerpVectors(a.from,turn,T.MathUtils.smoothstep(a.time,0,2.2));
  else this.pos.lerpVectors(turn,end,T.MathUtils.smoothstep(a.time,2.2,3.35));
  this.pos.y=this.footing(this.pos.x,this.pos.z);motion=this.pos.distanceTo(last)>.001;
  if(motion)this.heading=Math.atan2(this.pos.x-last.x,this.pos.z-last.z);
  if(a.time>3.35){a.done=true;this.heading=-2.72}
 }
 else if(this.actionMove){this.pos.lerp(this.actionMove,ease(6,dt));motion=this.actionMove.distanceTo(this.pos)>.1}
 this.friends.forEach((f,i)=>{if(!f.root.visible)return;let dest=this.pos.clone().add(this.offset(i));if(i)dest.y=this.country.height(dest.x,dest.z);
 let moving=motion;
 const d=this.country.offset-this.pos.z;
 const onLog=this.chapter===2&&this.step>=2&&d>229&&d<251&&!this.sceneryOnly;
 if(this.mode==='action'&&((this.chapter===3&&this.step<=1)||(this.stranded&&this.riverSailing))){
  moving=false;
 }else if(onLog){
  const back=[0,1.05,2.18,3.44,4.95][i],trail=d-back;
  if(i){const goal=V(-1.55+.203*(trail-234.25),0,this.country.offset-trail),old=f.root.position.clone();
   f.root.position.lerp(goal,ease(8,dt));f.root.position.y=this.footing(f.root.position.x,f.root.position.z);moving=old.distanceTo(f.root.position)>.012;
  }else f.root.position.copy(this.pos);
  f.root.rotation.y=2.94;
 }else if(i===1&&this.pickup&&this.friends[0].joints){
  const girl=this.friends[0],lift=T.MathUtils.smoothstep(this.amount,.43,.94);
  this.puppyStart??=f.root.position.clone();
  const cradle=girl.joints.WristL.getWorldPosition(V()).lerp(girl.joints.WristR.getWorldPosition(V()),.5);
  this.party.worldToLocal(cradle);
  cradle.y-=.14;cradle.add(V(.055*Math.sin(this.heading),0,.055*Math.cos(this.heading)));
  f.root.position.lerpVectors(this.puppyStart,cradle,lift);f.root.rotation.y=1.03+lift*(this.heading+.9-1.03);
  f.sh.visible=lift<.18;moving=false;
 }else if(i===1&&this.mode==='action'&&this.chapter===0&&this.step===1&&this.puppyStart&&this.friends[0].joints){
  const girl=this.friends[0],hands=girl.joints.WristL.getWorldPosition(V()).lerp(girl.joints.WristR.getWorldPosition(V()),.5);
  this.party.worldToLocal(hands);hands.y-=.14;const lift=T.MathUtils.smoothstep(this.amount,0,1);
  f.root.position.lerpVectors(this.puppyStart,hands,lift);f.root.rotation.y=girl.root.rotation.y+.8*lift;f.sh.visible=lift<.15;moving=false;
 }else if(f.npc){moving=false;}else if(f.napping){if(this.cart){f.root.position.copy(this.cart.position).add(V(-.12,.9,0));f.root.rotation.y=Math.PI/2}else f.root.position.set(1.4,this.footing(1.4,-4.3)+.26,-4.3);moving=false}
 else{const px=f.root.position.x,pz=f.root.position.z;if(i){
   // Once settled, do not keep walking into the same neighbour every frame.
   if(motion||f.parked&&f.parked.distanceToSquared(this.pos)>=.0004)f.parked=null;
   f.settleTime=motion?0:(f.settleTime||0)+dt;
   const inGroup=Math.hypot(px-this.pos.x,pz-this.pos.z)<3.1;
   if(!motion&&inGroup&&f.settleTime>.48)f.parked=this.pos.clone();
   moving=!f.parked&&this.escort(f,i,dest,dt);
   if(!motion&&(!moving||f.lastResolved?.distanceToSquared(f.root.position)<.000025))f.parked=this.pos.clone();
  }else f.root.position.copy(this.pos);let face=moving?(i?Math.atan2(f.root.position.x-px,f.root.position.z-pz):this.heading):(!i&&this.pickup?this.heading:f.root.rotation.y);f.root.rotation.y+=Math.atan2(Math.sin(face-f.root.rotation.y),Math.cos(face-f.root.rotation.y))*ease(18,dt)}
 if(!f.lastFoot)f.lastFoot=f.root.position.clone();
 const strideDistance=Math.min(.38,Math.hypot(f.root.position.x-f.lastFoot.x,f.root.position.z-f.lastFoot.z));
 f.lastFoot.copy(f.root.position);f.stride=(f.stride||0)+(moving?strideDistance*(i===1?7.4:4.7):0);
 f.pivot.position.y=0;f.pivot.rotation.x=0;
 if(i===2&&f.npc&&this.chapter!==4){
  f.pivot.rotation.z=.009*Math.sin(t*2.1);f.pivot.rotation.y=.012*Math.sin(t*.97);
  poseStrawArms(f,0,t);supportedSleeves(f,1,t);
 }else if(i===2){f.pivot.rotation.y=0;f.pivot.rotation.z=0;
  poseStrawArms(f,0,t,moving?Math.sin(f.stride)*.36:0);
 }
 if(f.joints)performGesture(f,this,moving,dt,t);else f.limbs.forEach(([leg,base,rot])=>{let swing=moving?Math.sin(f.stride+(base.x>0?0:Math.PI)+(base.z>0?Math.PI:0)):0;leg.position.z=base.z+swing*.094;leg.position.y=base.y+Math.max(0,swing)*.043;leg.rotation.x=rot.x+swing*.14});
 performCast(f,i,this,moving,dt,t);
 f.sh.scale.setScalar(1-this.height*.1)});
 if(this.shoeTime!==null&&this.shoeTime!==undefined){
  const prev=this.shoeTime;this.shoeTime+=dt;const t=this.shoeTime,girl=this.friends[0];
  if(girl?.joints){const feet=girl.joints.AnkleL.getWorldPosition(V()).lerp(girl.joints.AnkleR.getWorldPosition(V()),.5);feet.y-=.10;
   if(this.shoes&&this.shoeOrigin){const a=T.MathUtils.smoothstep(t,0,.85);this.shoes.position.lerpVectors(this.shoeOrigin,feet,a);this.shoes.position.y+=.14*Math.sin(a*Math.PI);this.shoes.visible=t<.85}
   if(prev<.85&&t>=.85){this.applyFootwear();AudioBook.fx('silver')}
   girl.pivot.rotation.x=.24*Math.sin(Math.PI*Math.min(1,t/1.38));
  }
 }
 if(this.friends[4]?.napping)this.restLion(this.friends[4]);
 this.standing=!motion;
 if(!(this.mode==='action'&&(this.chapter===3&&this.step===0||this.riverSailing||this.lionLeap)))this.separateParty();
 this.standing=false;
 for(const f of this.friends){
  if(!motion&&!f.npc&&f.lastResolved?.distanceToSquared(f.root.position)<.000025)f.parked=this.pos.clone();
  (f.lastResolved??=V()).copy(f.root.position);
 }
 if(this.cart)this.updateRopes();
 if(this.mode==='action'&&this.chapter===6&&this.step===2&&this.fairy){
  this.fairy.position.set(this.mark.x+2.45,.09,this.mark.z-1.87);
 }

 if(this.openScreen&&this.showman){
  // The magician steps around the left edge of the folding screen.
  this.revealTime=(this.revealTime||0)+dt;
  const slide=T.MathUtils.smoothstep(this.revealTime,0,1.55);
  this.showman.position.x=this.mark.x+1.9-1.62*slide;
  this.showman.position.z=this.mark.z-1.78-.33*Math.sin(Math.PI*slide);
 }
 if(this.openScreen)this.shutters.forEach((leaf,i)=>leaf.rotation.y+=(-1.17+(i-1)*.23-leaf.rotation.y)*ease(2.2,dt));
 this.mixers.forEach(m=>m.update(dt));
 for(const [i,f] of this.friends.entries())if(f.head){const talking=this.speakingRole===['多萝西','托托','稻草人','铁皮人','胆小狮'][i];
  const wonder=i===2&&this.chapter===2&&this.step===1;
  const tender=i===3&&(this.watchBug||this.chapter===3||this.chapter===5&&this.step===1);
  f.head.rotation.x=f.headBase.x+(talking?.028*this.jawAmount:0)+(tender?.11:0);
  f.head.rotation.z=f.headBase.z+(wonder?.09:tender?-.056:0);
 }
 if(this.faceMeshes)performExpression(this.faceMeshes,this.chapter,this.step,this.mode,t,dt,this.speakingRole==='多萝西',AudioBook.voiceFraction);if(this.bridgeMoving&&this.bridge)this.bridge.rotation.x+=(-.03-this.bridge.rotation.x)*ease(5,dt);

 if(this.witch&&this.melting)this.witch.scale.y=Math.max(.035,this.witch.scale.y-dt*.88);
 if(this.splash)for(const o of this.splash.children){o.position.addScaledVector(o.userData.v,dt);o.userData.v.y-=dt*8;o.visible=o.position.y>.012}
 if(this.motes){this.motes.position.x=Math.sin(t*.23)*.28;this.motes.position.y=Math.sin(t*.31)*.15}
 if(this.hopTime>0){this.hopTime=Math.max(0,this.hopTime-dt);this.pos.y=this.footing(this.pos.x,this.pos.z)+Math.sin(this.hopTime/.45*Math.PI)*.48}
 this.country.stream(this.pos.x,this.pos.z);setNatureTime(t);this.butterflies.update(t,this.country,this.pos);this.follow(dt);stageDialogue(this,dt);
 if(this.watchBug&&this.ladybug){
  this.watchBug+=dt;
  const tin=this.friends[3],p=tin.root.position,progress=T.MathUtils.smoothstep(this.watchBug,.4,4.4);
  // Put the trail on the unoccupied side of his boots.
  if(!this.bugPath){
   let best=-Infinity;
   for(const a of [0,-.61,.61,-1.24,1.24,Math.PI]){
    const mid=V(p.x+Math.sin(a)*.51,p.y,p.z+Math.cos(a)*.51);
    const space=Math.min(...this.friends.slice(0,3).map(f=>f.root.position.distanceTo(mid)));
    const grade=space-.19*Math.abs(a)-(this.solid(mid.x,mid.z,.09)?2:0);
    if(grade>best){this.bugPath={a,mid};best=grade}
   }
  }
  const {a,mid}=this.bugPath,along=(progress-.5)*.78;
  const x=mid.x+along*Math.cos(a),z=mid.z-along*Math.sin(a)+.032*Math.sin(progress*5);
  this.ladybug.rotation.y=a;
  this.ladybug.visible=true;
  this.ladybug.position.set(x,this.footing(x,z)+.01,z);
  if(tin.head)tin.head.rotation.x+=.29*(1-progress*.65);
  const aim=this.ladybug.position.clone();aim.y+=.085;
  const L=this.camera.aspect<1?1.36:.93;
  this.camera.position.copy(aim).add(V(.38*Math.sin(a),L,.38*Math.cos(a)));
  this.camera.lookAt(aim);
 }
 if(this.mode==='action'&&this.chapter===2&&this.step===1&&!this.bridgeMoving){
  const straw=this.friends[2],look=.5+.5*Math.sin(t*1.7);
  if(straw.head){straw.head.rotation.y=straw.headBase.y-.36*look;straw.head.rotation.x-=.18*look}
  const arm=straw.liftingArms[0];if(arm)arm.rotation.x=-.8-.4*look;
 }
 if(this.strawLift)this.helpScarecrow(dt);
 if(this.chapter===6&&this.mode==='action'&&this.step===2&&this.farewell){
  const {index}=this.farewell,friend=this.friends[index],girl=this.friends[0];
  const age=this.farewell.time+=dt,weight=T.MathUtils.smoothstep(age,0,.66);
  const here=friend.root.position,dx=here.x-this.pos.x,dz=here.z-this.pos.z;
  const face=(f,yaw)=>{const a=yaw-f.root.rotation.y;f.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*ease(6,dt)};
  this.conversationPair=[girl.root,friend.root];face(girl,Math.atan2(dx,dz));face(friend,Math.atan2(-dx,-dz));
  if(index===2&&friend.head)friend.head.rotation.z+=.24*Math.sin(Math.min(1,age/2.7)*Math.PI);
  const aim=here.clone().lerp(this.pos,.36);aim.y+=.96;
  const arm=(this.camera.aspect<1?5.5:2.91)+.23*Math.cos(age*.44);
  const phi=index===4?.76:index===2?2.82:.14;
  const cam=aim.clone().add(V(arm*Math.sin(phi),.41,arm*Math.cos(phi)));
  this.camera.position.lerp(cam,weight);this.camera.lookAt(aim);
 }
 if(this.goodbye&&this.sunset)this.zoom=Math.max(.94,this.zoom-.049*dt);

 if(this.searchTin){
  const a=this.searchTin,z=this.country.offset,u=T.MathUtils.smoothstep(a.time,.15,3.55);
  // Start behind the trunk, then follow Dorothy around its right side.
  const eye=V(.08+3.32*u,1.68,z-113.4-6.4*u);
  eye.x-=.53*u;eye.y+=.20*u;eye.z-=1.62*u;
  this.camera.position.copy(eye);this.camera.lookAt(-.45-.12*u,1,z-117.9-3.15*u);
  this.friends[3].root.visible=a.time>.94;
  if(!a.rang&&a.time>1.8){a.rang=true;AudioBook.jointCreak(-.45)}
 }
 if(this.lionLeap)this.carryAcross(dt);
 if(this.wildcat&&this.chapter===3&&this.step===1&&this.mode==='action'){
  this.mouseThreat+=dt;const t=this.mouseThreat,f=this.friends[3];
  const x=this.mark.x+.75,z=this.mark.z+.1;
  // Leave the chase lane clear. The little queen must stay in front of the group.
  for(const [i,dx,dz] of [[0,-1.33,1.39],[1,-.46,1.18],[2,-2.45,1.56],[4,2.28,1.63]]){
   const watching=this.friends[i],wx=x+dx,wz=z+dz;
   watching.root.position.set(wx,this.footing(wx,wz),wz);
   watching.root.rotation.y=Math.atan2(-dx,-dz);
  }
  const guard=T.MathUtils.smoothstep(t,.35,1.78);
  const px=x+.15*(1-guard),pz=z+1.08*(1-guard);
  f.root.position.set(px,this.footing(px,pz),pz);f.root.rotation.y=1.65;
  for(const arm of f.liftingArms)arm.rotation.x=-.79*guard;
  const chase=T.MathUtils.smoothstep(t,0,2.25),retreat=T.MathUtils.smoothstep(t,2.6,5.9);
  this.wildcat.position.x=x+3.1-2.24*chase+3*retreat;this.wildcat.position.z=z-.20-1.9*retreat;
  this.wildcat.position.y=this.footing(this.wildcat.position.x,this.wildcat.position.z);this.wildcat.rotation.y=-1.74+3.96*T.MathUtils.smoothstep(t,2.25,2.85);this.wildcat.visible=t<5.9;this.wildcat.userData.run(t,t<2.1||t>2.85?1:0);
  if(!this.rescue){
   const queen=this.mice[0],run=T.MathUtils.smoothstep(t,0,1.86);
   queen.position.set(x+1.6-2.65*run,0,z-.61);
   queen.position.y=this.footing(queen.position.x,queen.position.z)+.045*Math.abs(Math.sin(t*15))*(1-run);
   queen.rotation.y=-1.56-1.25*run;
   const narrow=clamp((1.1-this.camera.aspect)/.58,0,1),focusX=x+.74-.55*run+.41*narrow;
   this.camera.position.set(focusX+.13,f.root.position.y+2.04+1.48*narrow,z-3.84-5.72*narrow);
   this.camera.lookAt(focusX,f.root.position.y+.50,z);
  }
 }
 if(this.stranded){
  const {x,z,raft,ties,pole}=this.stranded;if(this.riverSailing)this.strandedTime+=dt;raft.visible=this.raftStep>0;ties.visible=this.raftStep>=2;pole.visible=this.riverSailing;
  const sail=T.MathUtils.smoothstep(this.strandedTime,0,3),drift=T.MathUtils.smoothstep(this.strandedTime,3,6);
  // The logs span ±1.60. Keep the foot outside even at the top of the stroke.
  const stroke=Math.sin(this.strandedTime*4.6)*(1-drift),crossZ=z+1.65*(1-sail);
  raft.position.x=x+.55*drift;raft.position.z=crossZ-5.6*drift;
  raft.position.y=-.37+.024*Math.sin(t*2.3)+.35*T.MathUtils.smoothstep(drift,.44,1);
  pole.position.set(x-2.04,-.51,crossZ+.09*stroke);
  pole.rotation.set(-.095*stroke,0,-.235+.035*stroke);
  const f=this.friends[2];
  if(f&&this.riverSailing&&!this.encore){
   f.root.position.set(x-1.32-.06*drift,(-.21+.024*Math.sin(t*2.3))*(1-drift)-.33*drift,crossZ);
   f.root.rotation.y=-Math.PI/2;f.pivot.rotation.set(.07+.045*stroke,0,.05*drift);f.sh.visible=false;
   // Bend the elbows down and out while the two hands follow the pole.
   f.liftingArms.forEach((arm,j)=>{
    const {elbow,mitten}=arm;
    const grip=pole.localToWorld(V(0,1.43+.29*j,0));
    const aim=arm.parent.worldToLocal(grip.clone()).sub(arm.position);
    const lower=elbow.worldToLocal(mitten.getWorldPosition(V()));
    const a=elbow.position.length(),b=lower.length();
    const d=clamp(aim.length(),Math.abs(a-b)+.001,a+b-.001);
    aim.normalize();
    const bend=V(j?1:-1,-1,0);
    bend.addScaledVector(aim,-bend.dot(aim)).normalize();
    const along=(a*a+d*d-b*b)/(2*d);
    bend.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(aim,along);
    arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),bend.normalize());
    const target=arm.worldToLocal(grip).sub(elbow.position);
    elbow.quaternion.setFromUnitVectors(lower.normalize(),target.normalize());
   });
  }
  if(this.strandedTime>6&&!this.raftLanded){this.raftLanded=true;this.pos.set(raft.position.x,this.footing(raft.position.x,raft.position.z-1.2),raft.position.z-1.2);this.settle(this.pos,.36)}
  if(this.riverSailing)for(const [i,side,dz] of [[0,-.65,1.08],[1,.45,1.06],[3,-.72,-1.06],[4,.69,-.42]]){
   const rider=this.friends[i];rider.root.position.set(raft.position.x+side,raft.position.y+.16,raft.position.z+dz);
   const turn=T.MathUtils.smoothstep(this.strandedTime,3.25,5.88);
   const aim=this.encore?.focus||this.friends[2].root.position;
   const yaw=Math.atan2(aim.x-rider.root.position.x,aim.z-rider.root.position.z);
   rider.root.rotation.y=Math.PI+turn*(yaw>0?yaw-Math.PI:yaw+Math.PI);rider.sh.visible=false;
  }
  if(this.strandedTime>5.92&&!AudioBook.speaking&&!this.riverIntroSent&&this.mode==='action'){this.riverIntroSent=true;this.cb.riverStuck?.()}
  if(this.mode==='action'&&!this.riverSailing){
   // Include the builders and the raft in one frame before launching.
   const focus=this.friends[3].root.position.clone().lerp(raft.position,.52);
   focus.y+=.72;
   const scale=clamp(1.25/this.camera.aspect,1,2.6);
   this.camera.position.copy(focus).add(V(-7.3,4.25,4.35).multiplyScalar(scale));
   this.camera.lookAt(focus);
  }else if(this.mode==='action'){const focus=crossZ-2.9*drift;
   const scale=clamp(1.10/this.camera.aspect,1,2.04);
   this.camera.position.set(x-.38-(6.92+1.7*drift)*scale,.54+(3.06+drift)*scale,focus+(5.2-2.4*drift)*scale);this.camera.lookAt(x-.38,.54,focus)}
 }
 if(this.chapter===3&&this.step===0&&this.mode==='action'){
  throughFlowers(this,dt,rescueKit);
 }
 if(this.chapter===3&&this.step===1&&this.rescue&&this.grassSpot){
  const seq=this.rescue;seq.time+=dt;const f=T.MathUtils.smoothstep(seq.time,0,2.05),m=this.mice[0],dst=this.grassSpot.position;
  m.position.lerpVectors(seq.mouse,dst,f);m.position.y=this.footing(m.position.x,m.position.z)+Math.sin(Math.PI*f)*.35;
  const focus=m.position.clone().add(V(0,.18,0));
  let best=-Infinity,eye=null;
  for(const yaw of [.42,-.72,1.52,-1.94,2.64]){
   const v=focus.clone().add(V(1.42*Math.sin(yaw),.56,1.42*Math.cos(yaw))),line=new T.Line3(focus,v);let clearance=9;
   for(const f of this.friends){const p=f.root.position.clone();p.y=focus.y;const q=line.closestPointToPoint(p,true,V());clearance=Math.min(clearance,Math.hypot(p.x-q.x,p.z-q.z))}
   if(clearance>best){best=clearance;eye=v}
  }
  m.rotation.y=Math.atan2(eye.x-m.position.x,eye.z-m.position.z)-.24;this.camera.position.copy(eye);this.camera.lookAt(focus);
 }
 if(this.encore){let e=this.encore;e.time+=dt;let v=Math.min(1,e.time/2.45);if(e.kind==='balloon'){
  const girl=this.friends[0],dog=this.friends[1],lift=T.MathUtils.smoothstep(e.time,.1,1.15);
  if(girl.joints){const hands=girl.joints.WristL.getWorldPosition(V()).lerp(girl.joints.WristR.getWorldPosition(V()),.5);this.party.worldToLocal(hands);hands.y-=.12;dog.root.position.lerpVectors(e.puppy,hands,lift);dog.root.scale.setScalar(.86-.30*lift);dog.sh.visible=lift<.2;for(const side of ['L','R'])girl.joints['Shoulder'+side].rotation.x=-1.15*lift;}
  const rise=T.MathUtils.smoothstep(e.time,.55,3.85);
  e.balloon.position.copy(e.origin).add(V(1.6*rise,5*rise,-3*rise));e.balloon.rotation.z=.045*Math.sin(v*5);this.camera.position.set(this.mark.x+5,3.1,this.mark.z+10+rise*3);this.camera.lookAt(this.mark.x+.8,2.7+rise*2.1,this.mark.z-1)}
 else flyHome(this,e)}
 poseCast(this);this.renderer.render(this.scene,this.camera);
 if(this.pickup?.onDone&&this.pickup.time>=9.35){
  const done=this.pickup.onDone;this.pickup.onDone=null;done();
 }
 }
 dispose(){if(this.worldProps){this.clear(this.worldProps);this.worldProps.removeFromParent()}this.clear(this.stage);this.butterflies.dispose();this.closed=true;this.skyLightMap?.dispose();this.cottage.traverse(o=>{if(o.userData.privateGeo||o.userData.disposable)o.geometry.dispose();if(o.userData.disposable){o.material.map?.dispose();o.material.dispose()}});this.country.dispose();cancelAnimationFrame(this.raf);this.events.abort();this.resize.disconnect();this.clear(this.floor);this.clear(this.props);this.clear(this.stage);this.friends[0]?.slippers?.forEach(m=>m.dispose());this.party.traverse(o=>{if(o.userData.expressionGeometry)o.geometry.dispose();if(shadowMap&&o.material?.map===shadowMap){o.material.dispose();o.geometry.dispose()}});this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}
}
window.OzWorld=OzWorld;
