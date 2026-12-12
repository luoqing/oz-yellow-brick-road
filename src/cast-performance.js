import * as T from 'three';

const tau = Math.PI * 2;
const {sin,cos} = Math;
const v = (x,y,z) => new T.Vector3(x,y,z);
const sides = [-1,1];
const cast = ['多萝西','托托','稻草人','铁皮人','胆小狮'];
const cloth = new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
const brass = new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.62,side:T.DoubleSide});

// Combine the small details on each rigid part into one draw call. Strands
// follow a quadratic centre line and taper independently at either end.
class Trim {
 constructor(){this.xyz=[];this.rgb=[];this.indices=[]}
 strand(color,start,bend,tip,width,end=.04,segments=6,sides=6){
  const c=new T.Color(color),curve=new T.QuadraticBezierCurve3(v(...start),v(...bend),v(...tip));
  const normal=curve.getTangent(0);
  let right=Math.abs(normal.x)>.85?v(0,1,0):v(1,0,0);
  for(let k=0;k<=segments;k++){
   const t=k/segments,center=curve.getPoint(t),dir=curve.getTangent(t);
   const up=dir.clone().cross(right).normalize();
   right=up.clone().cross(dir).normalize();
   const radius=width*(1-(1-end)*t*t),light=.69+.31*sin(t*2.15);
   for(let j=0;j<sides;j++){
    const a=tau*j/sides;
    const p=center.clone().addScaledVector(right,radius*cos(a)).addScaledVector(up,radius*sin(a));
    const index=this.xyz.length/3,next=index+(j+1===sides?1-sides:1);
    this.xyz.push(p.x,p.y,p.z);
    this.rgb.push(c.r*light,c.g*light,c.b*light);
    if(k)this.indices.push(index-sides,next-sides,index,index,next-sides,next);
   }
  }
 }
 bead(color,x,y,z,rx,ry,rz){
  const c=new T.Color(color);
  for(let k=0;k<=6;k++)for(let j=0;j<10;j++){
   const a=tau*j/10,b=Math.PI*k/6,i=this.xyz.length/3,n=i+(j===9?-9:1);
   this.xyz.push(x+rx*cos(a)*sin(b),y+ry*cos(b),z+rz*sin(a)*sin(b));
   this.rgb.push(c.r,c.g,c.b);
   if(k)this.indices.push(i-10,n-10,i,i,n-10,n);
  }
 }
 attach(parent,name,material=cloth){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
  geo.setIndex(this.indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);
  mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
}

let weave;
function twill(){
 if(weave)return weave;
 const size=128,data=new Uint8Array(size*size);
 for(let i=0;i<data.length;i++){
  const x=i%size,y=Math.floor(i/size);
  const warp=(Math.floor(x/4)+Math.floor(y/4))%2;
  data[i]=140+62*cos(Math.PI*.5*(warp?x:y))+31*sin(Math.PI*.25*(x+y))+13*sin(i*14.6);
 }
 weave=new T.DataTexture(data,size,size,T.RedFormat);
 weave.wrapS=weave.wrapT=T.RepeatWrapping;
 weave.repeat.set(2,2);weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter;
 weave.generateMipmaps=true;weave.needsUpdate=true;return weave;
}

function finishMaterials(skin,index){
 const variants=new Map();
 let gingham;
 skin.traverse(o=>{if(o.material?.name==='Woven gingham')gingham=o.material.map});
 skin.traverse(o=>{
  if(!o.isMesh)return;
  const source=o.material,name=source.name;
  if(!o.geometry.attributes.uv||!['Woven gingham','navy','blue','sack','cream','hair','chestnut','blush','ink','skin','black','smoke','honey','fur'].includes(name))return;
  if(!variants.has(source)){
   const m=source.clone();
   if(['Woven gingham','navy','blue','sack','cream'].includes(name)){
    m.bumpMap=twill();m.bumpScale=name==='sack'?.003:.0014;
    m.roughness=.84;
    if(index===0&&name==='blue'&&gingham){
     m.map=gingham.clone();m.map.wrapS=m.map.wrapT=T.RepeatWrapping;
     m.map.repeat.set(.68,1.1);m.map.needsUpdate=true;m.color.set('#d6eaff');
    }
   }
   if(name==='ink'){m.roughness=.19;m.color.set('#211b21')}
   if(name==='skin'){m.map=null;m.color.set('#ffd3ab');m.roughness=.61}
   if(name==='hair'||name==='chestnut')m.roughness=.52;
   if(name==='black'||name==='smoke'||name==='honey'||name==='fur'){
    m.bumpMap=twill();m.bumpScale=.0016;m.roughness=.86;
   }
   variants.set(source,m);
  }
  o.material=variants.get(source);
 });
}

function dressDorothy(f,body){
 const lace=new Trim(),bows=new Trim(),freckles=new Trim();
 for(let k=0;k<72;k++){
  const a=k*tau/72,r=.366+.022*cos(13*a)+.012*sin(8*a);
  lace.bead('#fff5db',r*cos(a),.521+.016*cos(13*a),r*.9*sin(a),.019,.017,.017);
 }
 for(const side of sides){
  // Two small embroidered daisies where the blue braids are tied.
  for(let petal=0;petal<5;petal++){
   const a=petal*tau/5;
   bows.bead('#fff4d6',side*.265+.018*cos(a),-.194+.018*sin(a),-.084,.012,.012,.007);
  }
  bows.bead('#d99d42',side*.265,-.194,-.076,.012,.012,.008);
  lace.strand('#fef7e3',[0,.942,-.195],[side*.087,.874,-.226],[side*.13,.81,-.225],.02,.69);
  lace.strand('#ffffe8',[side*.139,1.245,.12],[side*.154,1.14,.149],[side*.126,.95,.132],.011,.76);
  lace.bead('#b17036',side*.122,1.192,.116,.015,.016,.009);
  for(let i=0;i<5;i++)freckles.bead('#bf7955',side*(.117+i*.013),.026+.014*sin(i*3.6),.057+.22*Math.sqrt(1-((.117+i*.013)/.268)**2),.004,.0036,.003);
  for(const s of sides){
   const x=side*.258;
   bows.strand('#6094bf',[x,-.18,-.134],[x+s*.104,-.127,-.166],[x+s*.064,-.207,-.148],.022,.46);
   bows.strand('#4484ae',[x,-.18,-.137],[x+s*.027,-.224,-.148],[x+s*.046,-.276,-.169],.017,.55);
  }
  const hand=new Trim();
  hand.bead('#ffceab',-side*.038,.001,.043,.029,.041,.03);
  hand.attach(f.joints[side<0?'WristL':'WristR'],'Thumb');
 }
 lace.attach(body,'Broderie anglaise');
 bows.attach(f.joints.neck,'Ribbon loops');freckles.attach(f.joints.neck,'Freckles');
 // The exporter merged the basket into the apron. Restore its own handle
 // pivot so the original hide/show and pick-up gestures can reach it.
 const pieces=[];
 body.traverse(o=>{
  if(o.isMesh&&/Back_apron_bow/.test(o.parent.name)&&['sack','hair','copper'].includes(o.material.name))pieces.push(o);
 });
 if(pieces.length){
  const handle=new T.Group();handle.position.set(-.34,.88,.08);body.add(handle);
  handle.updateWorldMatrix(true,false);for(const p of pieces)handle.attach(p);
  f.joints.WristL.attach(handle);
  f.basket.push(handle);f.costume.basket=handle;
 }
}

function dressStraw(f,body){
 // Keep the cuffs on the boots, including on the lion ride. A boot has
 // nonuniform scale, so preserve the complete transform of each stalk.
 const stalks=f.pivot.children.filter(o=>o.isMesh&&o.position.y<.45);
 body.traverse(o=>{if(o.name.startsWith('Loose_straw'))stalks.push(o)});
 f.pivot.updateWorldMatrix(true,true);
 for(const [boot,base] of f.limbs){
  if(!boot.name.startsWith('Leather_boot'))continue;
  const inverse=boot.matrixWorld.clone().invert();
  for(const stalk of stalks)if(stalk.position.x*base.x>0){
   stalk.matrixAutoUpdate=false;
   stalk.matrix.multiplyMatrices(inverse,stalk.matrixWorld);
   boot.add(stalk);
  }
 }
 const hat=new Trim(),coat=new Trim();
 for(let k=0;k<45;k++){
  const a=k*tau/45,x=cos(a),z=sin(a),length=.075+.10*(.5+.5*sin(4.3*k));
  hat.strand(k%3?'#ecbb64':'#ffe1a4',[.19*x,.21,.164*z],[.26*x,.18,.218*z],[.265*x+.028*sin(k*11),.19-length,.21*z],.012,.08,4,4);
 }
 for(let k=0;k<28;k++){
  const a=k*tau/28;
  coat.strand(k%3?'#e7b35e':'#ffe1a4',[.11*cos(a),1.42,.11*sin(a)],[.21*cos(a),1.39,.145*sin(a)],[.208*cos(a),1.27+.072*sin(4*k),.186*sin(a)],.013,.09,4,4);
 }
 for(const s of sides){
  hat.strand('#773827',[s*.059,.128,.205],[s*.086,.148,.203],[s*.135,.121,.182],.009,.38);
  for(let j=0;j<4;j++)hat.strand('#df974e',[s*.20,.26,0],[s*.195,.259,.18],[0,.26+j*.005,.189],.009,.91,6);
  coat.strand('#993f29',[0,1.33,.15],[s*.22,1.36,.146],[s*.216,1.36,0],.044,.9);
  coat.strand('#c35431',[.1,1.33,.18],[.17,1.28,.22],[s*.043+.167,1.17,.207],.033,.27);
  coat.strand('#b78449',[0,.927,.208],[s*.26,.879,.19],[s*.281,.916,0],.018,.93);
  coat.strand('#eed195',[.145,.91,.17],[.137+s*.045,.86,.21],[.17+s*.048,.768,.219],.009,.32);
 }
 for(let j=0;j<4;j++)coat.bead('#edc369',.042,j*.064+.995,.202,.008,.009,.007);
 hat.attach(f.head,'Wheat fringe and hat ribbon');coat.attach(body,'Straw collar, kerchief and twine');
}

function dressTin(f,body){
 const metal=new Trim(),details=new Trim();
 for(const side of sides){
  for(let j=0;j<6;j++){
   const y=.948+j*.088,r=.247+.0097*j;
   metal.bead('#e6b87c',side*r*.72,y,.704*r,.012,.012,.012);
  }
  details.strand('#c58f57',[side*.19,.21,.01],[side*.34,.18,.0],[side*.176,.07,.0],.015,.9,10);
  details.bead('#f0c98a',side*.19,.15,.0,.023,.041,.033);
  details.strand('#6e4b3d',[side*.042,.222,.20],[side*.087,.252,.196],[side*.135,.213,.16],.009,.56);
 }
 metal.attach(body,'Brass rivets',brass);details.attach(f.head,'Copper ear loops',brass);
 for(const [j,arm] of f.liftingArms.entries()){
  const sign=j?1:-1;
  const forearm=new T.Group();forearm.position.set(sign*.18,-.27,.01);
  arm.add(forearm);forearm.updateWorldMatrix(true,false);
  for(const piece of [...arm.children]){
   if(/^Palm|^Ladybug|^Leaf/.test(piece.name)||(/^Arm_tube/.test(piece.name)&&piece.position.z>.08))forearm.attach(piece);
  }
  const fingers=new Trim();
  for(let k=0;k<4;k++)fingers.bead('#aec2c6',-sign*.13+(k-1.5)*.04,.212,.299,.021,.032,.046);
  fingers.bead('#9bb0ac',-sign*.21,.224,.239,.033,.038,.044);
  fingers.attach(forearm,'Jointed fingers',brass);
  f.costume.forearms.push(forearm);
 }
}

function dressAnimal(f,body,head,lion){
 // Face down the local positive Z axis like the other travelling companions.
 body.rotation.y=0;
 const locks=new Trim(),coat=new Trim(),face=new Trim();
 const colors=lion?['#a25125','#b96331','#924021','#c87230','#a95527']:['#454149','#39353c','#302c35','#49434a','#403944'];
 if(lion)head.traverse(o=>{if(/^Carved_mane_lock|^Mane_tip|^Brow/.test(o.name))o.visible=false});
 // Widen the haunches where the legs meet the flank. Each set of toes
 // inherits the paw's transform when the lion folds his legs on the cart.
 for(const [part,base] of f.limbs){
  if(part.name.startsWith('Paw')){
   const toes=new Trim();
   for(let j=-1;j<=1;j++)toes.bead(lion?'#f9c578':'#34313a',.54*j,-.18,.61-.14*Math.abs(j),.42,.66,.52);
   toes.attach(part,'Toes');
  }else if(part.name.startsWith('Leg')){
   coat.bead(lion?'#dd9142':'#322e35',base.x,.7,base.z,.182,.24,base.z>0?.157:.2);
  }
 }
 if(lion)locks.bead('#9e4828',0,.023,-.07,.37,.39,.195);
 for(let row=0;row<3;row++){
  const count=lion?27:31;
  for(let j=0;j<count;j++){
   const a=tau*(j+row*.44)/count;
   const x=sin(a),y=cos(a),side=x<0?-1:1;
   const jitter=sin(j*132.21+row*1.58);
   const reach=lion?.525-.057*row+.044*jitter:.305+.021*jitter;
   const z=lion?-.153+.138*row:.024+.064*row;
   const down=lion?.09:.033;
   const width=lion?.093-.012*row:.017;
   const start=[.206*x,y*.208+.032,z];
   const bend=[x*reach*.96+side*.018,y*reach*.96+down*.51,z+(lion?.072:.015)];
   const end=[reach*x+.076*side*y*y,y*reach-down*(1-.64*y),z+.061*jitter];
   locks.strand(colors[(j+row*3)%5],start,bend,end,width,.033,7,7);
   if(lion){
    const strand=bend.slice();strand[2]+=.143;
    locks.strand(j%2?'#e89552':'#cd773a',start,strand,[end[0]*.96,end[1]*.956,end[2]+.024],.008,.07,6,4);
   }
  }
 }
 for(let k=0;!lion&&k<392;k++){
  const a=k*2.39996,b=Math.asin(2*(k+.5)/392-1);
  const x=.374*cos(a)*cos(b),y=.345*sin(b),z=.607*sin(a)*cos(b);
  const width=.019+.005*sin(k*5.7),span=.117+.037*sin(k*2.87);
  coat.strand(colors[k%5],[x,.79+y,-.16+z],[x*1.144,.79+y*1.13,-.16+z*1.126],[x*1.09,.79+y*1.08-span,-.16+z*1.09-span*.68],width,.045,3,4);
 }
 for(const side of sides){
  for(let j=0;j<3;j++){
   const x=side*(.061+.021*j),y=-.006-.018*(j%2);
   face.bead(lion?'#744b32':'#302d31',x,y,.407-.006*j,.005,.005,.005);
   face.strand(lion?'#ecd7a5':'#b09e89',[x,y,.397],[side*.214,y+.014,.395],[side*(.26+.02*j),y-.012*j,.358],.002,.18,4,3);
  }
  if(lion){
   const brow=new Trim();
   brow.strand('#793018',[-side*.049,.009,.017],[0,.018,.004],[side*.048,-.008,-.017],.019,.48,7);
   const mesh=brow.attach(head,'Expressive brow');mesh.position.set(side*.112,.161,.305);
   f.costume.brows.push([mesh,side]);
   face.strand('#84502e',[0,-.096,.373],[side*.061,-.105,.37],[side*.095,-.071,.362],.006,.22,8);
  }else{
   for(let k=0;k<12;k++){
    const x=side*(.053+.012*k);
    face.strand(k%2?'#8d8072':'#74675c',[x,.04,.369-.005*k],[x+side*.05,.005,.393-.005*k],[x+side*.063,-.118+.025*cos(k*73),.383-.005*k],.014,.04,4,4);
   }
   face.strand('#a29282',[side*.061,.135,.33],[side*.146,.198,.326],[side*.217,.104,.27],.022,.12);
  }
 }
 locks.attach(head,lion?'Layered mane':'Toto’s ruff');
 coat.attach(body,lion?'Shoulders and haunches':'Wiry coat');
 face.attach(head,'Muzzle and whiskers');
 // The imported listen track is keyed on the head. Layer responsive
 // gestures below that track so the GLTF mixer preserves both motions.
 f.costume.tail=body.children.find(o=>o.name.includes('swish'));
 const tilt=f.costume.tilt=new T.Group();
 tilt.name='Listen and respond';
 for(const part of [...head.children])tilt.add(part);
 head.add(tilt);
}

export function refineCast(f,index){
 const body=f.skin.children[0];
 const head=f.head||f.joints?.neck||body.children.find(o=>o.name.includes('listens'));
 f.costume={head,eyes:[],brows:[],knees:[],forearms:[],speed:0,phase:0,last:f.root.position.clone()};
 finishMaterials(f.skin,index);
 if(index===0)dressDorothy(f,body);
 if(index===2)dressStraw(f,body);
 if(index===3)dressTin(f,body);
 if(index===1||index===4)dressAnimal(f,body,head,index===4);
 body.traverse(o=>{
  if(/^Ink_eye|^Eye_glint/.test(o.name)&&index!==0)f.costume.eyes.push([o,o.scale.y,o.position.y]);
  if(/^Hinge/.test(o.name))f.costume.knees.push([o,o.position.clone()]);
 });
}

// During stance the paw travels backwards at near ground speed. On the
// return stroke the leg lifts and the toes roll through to the next step.
// Phase per metre, reach, clearance, front-to-rear delay. A small dog
// trots quickly, the lion takes longer steps and the tin boots barely lift.
const gait=[
 [4.55,.30,.08,0],[8.1,.18,.103,.22],[4.78,.305,.118,0],
 [5.13,.283,.078,0],[4.6,.32,.109,.70]
];
function walkLegs(f,index,strength,phase){
 const [,length,lift,delay]=gait[index];
 const animal=index===1||index===4;
 for(const [part,base,rotation] of f.limbs){
  const front=animal&&base.z>0;
  const angle=phase+(base.x>0?0:Math.PI)+(front?Math.PI+delay:0);
  const stride=Math.asin(.88*sin(angle))/Math.asin(.88)*strength;
  const clear=Math.max(0,cos(angle))**2*strength;
  const foot=/^Paw|^Boot|^Leather_boot/.test(part.name);

  const travel=length*stride+(animal?(front?.049:-.049)*strength:0),raise=lift*clear;
  part.position.copy(base);part.rotation.copy(rotation);
  if(foot){
   part.position.z+=travel;part.position.y+=raise;
   part.rotation.x=clear*stride*.52;
  }else if(index===3){
   const upper=base.y>.53;
   const knee=.51*travel+.079*clear;
   part.position.z+=upper?knee*.5:(knee+travel)*.5;
   part.position.y+=raise*(upper?.16:.66);
   part.rotation.x-=Math.atan2(upper?knee:travel-knee,.35);
  }else{
   part.position.z+=travel*.48;part.position.y+=raise*.44;
   part.rotation.x-=Math.atan2(travel,.65);
  }
 }
 for(const [knee,base] of f.costume.knees){
  const a=phase+(base.x>0?0:Math.PI),clear=Math.max(0,cos(a))**2*strength;
  knee.position.z=base.z+.141*Math.asin(.88*sin(a))/Math.asin(.88)*strength+.079*clear;
  knee.position.y=base.y+.035*clear;
 }
}

export function performCast(f,index,world,moving,dt,t){
 const state=f.costume;
 if(!state)return;
 const distance=Math.hypot(f.root.position.x-state.last.x,f.root.position.z-state.last.z);
 state.last.copy(f.root.position);
 const walk=moving&&!f.npc&&!f.napping&&!world.lionLeap&&!world.strawLift&&!world.pickup;
 state.speed+=((walk?Math.min(1,distance/Math.max(.001,dt*2.4)):0)-state.speed)*(1-Math.exp(-15*dt));
 if(walk)state.phase=(state.phase+Math.min(distance*gait[index][0],dt*(index===1?27:19)))%tau;
 const phase=state.phase,strength=state.speed,swing=sin(phase)*strength;
 const speaking=world.speakingRole===cast[index],voice=speaking?world.jawAmount:0;
 const blinking=(t+.24*sin(t*1.37)+index*1.62)%(3.9+index*.31);
 const blink=blinking<.155?sin(Math.PI*blinking/.155)**2:0;
 for(const [eye,h,y] of state.eyes){
  eye.scale.y=h*(1-blink*.94);
  eye.position.y=y-(/glint/.test(eye.name)?.011*blink:0);
 }
 if(index===0){
  if(state.basket){
   state.basket.rotation.x=.31*swing;
   state.basket.visible=!(world.pickup||world.lionLeap||world.encore?.kind==='balloon'||
    world.chapter===0&&world.step===1||world.chapter===3&&world.step===0&&world.mode==='action');
  }
  if((world.mode==='walk'||world.brickRun||world.chapter===2&&world.actionMove)&&!world.pickup&&!world.strawLift&&!world.lionLeap){
   for(const side of sides){
    const suffix=side>0?'R':'L',hip=f.joints['Hip'+suffix],ankle=f.joints['Ankle'+suffix];
    const lift=Math.max(0,cos(phase)*side)**2*strength;
    hip.rotation.x=-side*swing*.46;
    hip.scale.y=(1-.11*lift)/cos(hip.rotation.x);
    ankle.rotation.x=-hip.rotation.x+.33*lift;
    f.joints['Shoulder'+suffix].rotation.x=side*swing*.35;
   }
  }
 }else{
  walkLegs(f,index,strength,phase);
  if(index===2&&!f.npc){
   for(const [j,arm] of f.liftingArms.entries()){
    arm.rotation.x=(j?1:-1)*swing*.38-.07;
    arm.elbow.rotation.x=-.21-.14*Math.abs(swing)-(j?.39*voice:0);
   }
  }
  if(index===3){
   const protect=world.chapter===3&&world.step===1&&world.mode==='action';
   const steady=f.npc||protect||world.rescue;
   const goal=steady?0:1.78-.11*Math.abs(swing);
   state.bend=T.MathUtils.damp(state.bend??goal,goal,9,dt);
   for(const [j,arm] of f.liftingArms.entries()){
    arm.rotation.x=steady?0:(j?1:-1)*.24*swing;
    state.forearms[j].rotation.x=state.bend*(j?1-.42*voice:1);
   }
  }
  if(index===1||index===4){
   const timid=index===4&&((world.chapter===1&&world.step===3)||(world.chapter===2&&world.step===0&&!world.lionLeap));
   for(const [brow,side] of state.brows){
    brow.position.y=T.MathUtils.damp(brow.position.y,.161+(timid?.018:.006*voice),9,dt);
    brow.rotation.z=T.MathUtils.damp(brow.rotation.z,side*(timid?-.21:world.lionLeap?.51:.19),9,dt);
   }
   // Hold an attentive pose in a pause. Only move for a line or a stride.
   const tilt=state.tilt.rotation;
   const nod=index===4&&world.roarPose?-.32*world.roarPose:speaking?Math.sin(Math.PI*AudioBook.voiceFraction)*.045:0;
   tilt.y=T.MathUtils.damp(tilt.y,timid?.055:0,7,dt);
   tilt.x=T.MathUtils.damp(tilt.x,(f.napping?.18:timid?.091:0)+nod+.009*swing,9,dt);
   tilt.z=T.MathUtils.damp(tilt.z,timid?-.039:index===1&&world.mode==='action'?.052:0,8,dt);
   if(state.tail)state.tail.rotation.y=(index===1?.27:.12)*swing;
  }
 }
 if(walk||strength>.001&&!f.npc&&!world.pickup&&!world.strawLift&&!world.lionLeap){
  f.pivot.position.y=.006*(1-Math.abs(sin(phase)))*strength;
  f.pivot.rotation.x=(index===2?.026:.014)*strength+.003*cos(phase*2)*strength;
 }
}

// Only the queen wears a pearl-set coronet and a red velvet mantle.
// Keep the original mouth and let its speech curve also lift the ears.
export function refineQueen(g){
 const filigree=new Trim(),fur=new Trim(),ears=[];
 for(let i=0;i<12;i++){
  const a=tau*i/12,b=tau*(i+1)/12;
  filigree.bead(i%3?'#fff2cf':'#b53436',.07*cos(a),.321,.15+.07*sin(a),.008,.009,.008);
  filigree.strand('#efbd5d',[.073*cos(a),.304,.15+.073*sin(a)],
   [.074*cos((a+b)/2),.302,.15+.074*sin((a+b)/2)],[.073*cos(b),.304,.15+.073*sin(b)],.004,.98,3,5);
 }
 for(let i=0;i<5;i++){
  const a=i*1.257;
  filigree.bead('#ffdd8a',.054*cos(a),.414,.15+.054*sin(a),.007,.007,.007);
 }
 filigree.bead('#efbf68',0,.318,.221,.02,.023,.007);
 filigree.bead('#118885',0,.318,.229,.013,.017,.005);
 fur.bead('#a7313c',0,.173,-.077,.154,.119,.184);
 fur.bead('#ac655e',0,.181,.283,.023,.016,.012);
 fur.bead('#ffcbac',-.007,.189,.294,.005,.004,.002);
 for(const side of sides){
  fur.bead('#f4dfc5',side*.024,.17,.249,.029,.016,.017);
  fur.bead('#d0968c',side*.07,.196,.229,.019,.009,.005);
  fur.strand('#71554e',[side*.048,.255,.230],[side*.066,.273,.218],[side*.081,.246,.209],.004,.37);
  for(let k=0;k<7;k++){
   const a=k*.21;
   fur.bead('#fce5c0',side*.144*cos(a),.161+.111*sin(a),.02,.02,.02,.02);
  }
  for(let k=0;k<10;k++){
   const z=.203+.013*cos(k*2.85);
   fur.strand(k%2?'#d8c1ae':'#cbaf9e',[side*.065,.18,z],[side*.093,.186+.003*k,z],[side*(.096+.01*cos(k)),.165+.004*k,z-.016],.006,.1,3,4);
  }
 }
 for(const ear of g.children.filter(o=>o.isMesh&&o.position.y>.28&&Math.abs(o.position.x)>.08)){
  ears.push([ear,Math.sign(ear.position.x)]);
 }
 const speak=g.userData.speak;
 g.userData.speak=amount=>{
  speak(amount);
  for(const [ear,side] of ears)ear.rotation.z=side*(.16*amount-.10);
 };
 const crown=filigree.attach(g,'Pearl coronet',brass),mantle=fur.attach(g,'Velvet mantle and cheek tufts');
 crown.userData.privateGeo=mantle.userData.privateGeo=true;
}
