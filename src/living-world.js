import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';

const windTime={value:0};
export function windMaterial(mat,kind) {
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uOzTime=windTime;
  shader.vertexShader=(kind==='blades'?'attribute float bladeWeight;':'')+'uniform float uOzTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec4 branch=vec4(position,1.);
   #ifdef USE_INSTANCING
    branch=instanceMatrix*branch;
   #endif
   vec3 ground=(modelMatrix*branch).xyz;
   float gust=sin(ground.x*.64+ground.z*.27-uOzTime*1.9)*.65+sin(ground.x*1.7-ground.z*.48-uOzTime*3.3)*.22+.13;
   ${kind==='blades'?'float weight=.055*bladeWeight;':kind==='stem'?'float weight=(position.y+.5)*.105;':kind==='flower'?'float weight=.105;':kind==='canopy'?'float weight=.028*max(position.y,0.)+.011;':'float weight=.13*max(position.y,0.);'}
   vec3 movement=gust*weight*vec3(1.,0.,.29);
   #ifdef USE_INSTANCING
    mat3 basis=mat3(instanceMatrix);
    vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    movement=vec3(dot(basis[0],movement),dot(basis[1],movement),dot(basis[2],movement))/max(scale2,vec3(.0001));
   #endif
   transformed+=movement;
  `);
 };
 mat.customProgramCacheKey=()=>kind;
 return mat;
}

// Only the camera's own render may schedule a reflection. Both rivers can
// be in the view frustum at the same time when approaching the raft.
let reflectingRiver=false;
export function riverSurface(width,depth,sky,gravel,bendAt,widthAt){
 const shader={
  name:'CreekReflection',
  uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},uTime:{value:0},uGravel:{value:null},uSky:{value:null},nearWater:{value:0}},
  vertexShader:`
   attribute float shoreDistance;uniform mat4 textureMatrix;varying vec2 bedPoint;varying vec4 refl;varying vec3 point;varying float bank;
   void main(){bedPoint=position.xy;refl=textureMatrix*vec4(position,1.);point=(modelMatrix*vec4(position,1.)).xyz;bank=shoreDistance;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   uniform sampler2D tDiffuse,uGravel,uSky;uniform float uTime,nearWater;
   varying vec2 bedPoint;varying vec4 refl;varying vec3 point;varying float bank;
   // Flow coordinates follow the banks. Independent, slightly angled trains
   // shear apart near the shallows without stretching the stream bed.
   vec2 current(vec2 p,float t,float shore){
    vec2 run=p-vec2(.69*t,0.);
    vec2 lee=p-vec2(.31*t,.17);
    vec2 swell=vec2(sin(1.3*run.x+.83*p.y),cos(1.76*p.y-.66*run.x));
    vec2 wave=vec2(sin(dot(run,vec2(4.12,1.3))+swell.x),cos(dot(run,vec2(2.97,-4.1))+swell.y));
    vec2 crossWave=vec2(cos(dot(lee,vec2(9.7,-3.3))+1.5*swell.y),sin(dot(lee,vec2(7.2,6.8))+swell.x));
    vec2 fine=vec2(sin(run.x*21.+p.y*12.+crossWave.y),cos(lee.x*17.-p.y*16.+wave.x));
    float detail=1.-smoothstep(.026,.13,length(fwidth(p)));
    return swell*.027+wave*(.055-.035*shore)+crossWave*(.021+.012*shore)+fine*.014*detail;
   }
   void main(){
    float shore=smoothstep(.95,3.21,abs(bank));
    vec2 p=vec2(point.x,bank);
    vec2 slope=current(p,uTime,shore);
    vec3 n=normalize(vec3(slope.x,1.,-slope.y));
    vec3 eye=normalize(cameraPosition-point),r=reflect(-eye,n);
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,.5+asin(clamp(r.y,-1.,1.))/3.141593);
    vec3 reflected=texture2D(uSky,uv).rgb;
    if(nearWater>.001){
     vec2 reflectionUv=clamp(refl.xy/refl.w+n.xz*vec2(.105,.077),.002,.998);
     reflected=mix(reflected,texture2D(tDiffuse,reflectionUv).rgb,nearWater);
    }
    // Refraction bends the ray toward a fixed bed. In deeper water the
    // warm wavelengths attenuate first, leaving a blue-green pool.
    vec3 ray=refract(-eye,n,.751);
    float depth=mix(1.47,.084,shore);
    vec2 bedUV=(bedPoint+ray.xz*vec2(1.,-1.)*depth/max(.32,-ray.y))*.7;
    float grain=dot(texture2D(uGravel,bedUV).rgb,vec3(.25,.63,.12));
    float grit=texture2D(uGravel,bedUV*2.61).g;
    vec3 rock=mix(vec3(.125,.144,.127),vec3(.57,.47,.285),smoothstep(.036,.42,grain+.37*grit));
    vec2 lace=bedUV*9.+slope*4.;
    float sunWeb=abs(sin(lace.x+cos(lace.y-uTime*.35))+sin(lace.y+.6*sin(lace.x+uTime*.63)));
    float focus=(1.-smoothstep(.0,.23,sunWeb))*(1.-smoothstep(.29,1.15,length(fwidth(lace))));
    rock*=.91+.56*focus;
    vec3 pass=exp(-vec3(2.4,1.39,1.15)*depth);
    vec3 bottom=mix(vec3(.021,.169,.179),rock,pass);
    float fres=.13+.72*pow(1.-max(0.,dot(eye,n)),3.1);
    vec3 water=mix(bottom,reflected,fres);
    vec3 halfVec=normalize(eye+normalize(vec3(-.61,.59,.53)));
    float highlight=max(0.,dot(n,halfVec));
    water+=vec3(1.,.83,.55)*(.14*pow(highlight,65.)+1.85*pow(highlight,660.));
    gl_FragColor=vec4(water,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 };
 const bed=new T.PlaneGeometry(width,depth,176,22),position=bed.attributes.position,shore=[];
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),cross=position.getY(i)-bendAt(x);
  shore.push(cross*4.1/widthAt(x,Math.sign(cross)));
 }
 bed.setAttribute('shoreDistance',new T.Float32BufferAttribute(shore,1));
 const mobile=window.matchMedia('(pointer:coarse)').matches;
 const mesh=new Reflector(bed,{shader,textureWidth:mobile?384:768,textureHeight:mobile?216:432,multisample:0,clipBias:.003});
 mesh.rotation.x=-Math.PI/2;
 const uniforms=mesh.material.uniforms;uniforms.uSky.value=sky;uniforms.uGravel.value=gravel;uniforms.uTime=windTime;
 const reflect=mesh.onBeforeRender,worldPos=new T.Vector3();
 mesh.onBeforeRender=function(renderer,scene,camera,...rest){
  mesh.getWorldPosition(worldPos);
  const distance=Math.abs(worldPos.z-camera.position.z);
  uniforms.nearWater.value=reflectingRiver?0:1-T.MathUtils.smoothstep(distance,mobile?9:16,mobile?15:23);
  if(!uniforms.nearWater.value)return;
  reflectingRiver=true;
  try{reflect.call(mesh,renderer,scene,camera,...rest)}finally{reflectingRiver=false}
 };
 // Fallen blossom petals give the eye a small object to follow beneath the bridge.
 const petalShape=new T.Shape();
 petalShape.moveTo(0,-.046);petalShape.bezierCurveTo(-.038,-.006,-.035,.034,-.010,.041);
 petalShape.quadraticCurveTo(.002,.035,.010,.043);petalShape.bezierCurveTo(.035,.042,.037,.001,0,-.046);
 const petals=new T.InstancedMesh(new T.ShapeGeometry(petalShape,4),new T.MeshBasicMaterial({side:T.DoubleSide}),32);
 const dummy=new T.Object3D(),color=new T.Color();
 petals.frustumCulled=false;petals.userData.chunkGeo=true;mesh.add(petals);
 for(let i=0;i<petals.count;i++)petals.setColorAt(i,color.set(['#fff0db','#eac6b7','#f6ded0','#e2b1a3'][i%4]));
 mesh.userData.drift=t=>{
  for(let i=0;i<petals.count;i++){
   const phase=i*2.39996,lane=1.93*Math.sin(phase*1.71);
   const x=((i*8.71+t*(.79-.17*Math.abs(lane)))%27)-13.5;
   dummy.position.set(x,bendAt(x)+lane+.18*Math.sin(.83*x+phase),.022+.007*Math.sin(x*4+phase));
   dummy.rotation.set(.11*Math.sin(phase+t*2),.14*Math.cos(phase+t),phase+t*.33+.74*Math.sin(x*1.17));
   dummy.scale.setScalar(.69+.31*Math.cos(phase));dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);
  }
  petals.instanceMatrix.needsUpdate=true;
 };
 mesh.userData.drift(0);
 mesh.userData.chunkGeo=true;mesh.userData.release=()=>{petals.dispose();petals.material.dispose();mesh.dispose()};return mesh;
}

// A folded pair of mesh wings carries the same pattern on its upper and lower surfaces.
function monarchWing(){
 const outline=new T.Shape();
 outline.moveTo(.0,.035);outline.bezierCurveTo(.075,.14,.19,.205,.24,.18);
 outline.bezierCurveTo(.29,.14,.24,.046,.171,.014);
 outline.bezierCurveTo(.24,-.04,.205,-.115,.143,-.119);
 outline.bezierCurveTo(.08,-.127,.029,-.074,.0,-.042);outline.closePath();
 const geo=new T.ShapeGeometry(outline,9),uv=geo.attributes.uv,pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);uv.setXY(i,x/.29,(y+.14)/.36);pos.setXYZ(i,x,.15*x+.022*Math.sin(12*x),-y)}
 geo.computeVertexNormals();
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.fillStyle='#372519';g.fillRect(0,0,256,256);
 const point=(x,y)=>[x/.29*256,256-(y+.14)/.36*256];
 for(const [x,y] of [[.21,.166],[.243,.131],[.235,.086],[.208,.051],[.165,.031],[.185,-.041],[.169,-.086],[.116,-.096],[.08,-.072]]){
  const [a,b]=point(x,y),[cx,cy]=point(.018,-.001);
  g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo((a+cx)/2+11,(b+cy)/2-9,a,b);
  g.quadraticCurveTo(a+10,b+10,a-4,b+14);g.quadraticCurveTo((a+cx)/2-7,(b+cy)/2+6,cx,cy);
  g.fillStyle=y>.02?'#ef9a39':'#d97429';g.fill();
 }
 for(const [x,y] of [[.248,.145],[.251,.116],[.245,.089],[.227,.064],[.186,-.084],[.16,-.102],[.129,-.107],[.103,-.102]]){
  const [a,b]=point(x,y);g.fillStyle='#fff1ce';g.beginPath();g.ellipse(a,b,3,2,-.7,0,Math.PI*2);g.fill();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return {geo,mat:new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.85})};
}
export class Butterflies{
 constructor(parent){
  this.root=new T.Group();parent.add(this.root);const {geo,mat}=monarchWing();
  this.body=new T.SphereGeometry(1,8,6);this.ink=new T.MeshStandardMaterial({color:'#463626'});
  this.geo=geo;this.mat=mat;this.insects=[];
  for(let i=0;i<13;i++){
   const frame=new T.Group(),wings=[];
   for(const s of [-1,1]){const hinge=new T.Group(),o=new T.Mesh(geo,mat);o.scale.x=s;hinge.add(o);frame.add(hinge);wings.push(hinge)}
   const body=new T.Mesh(this.body,this.ink);body.scale.set(.014,.018,.093);frame.add(body);frame.scale.setScalar(.34+(i%3)*.055);
   this.root.add(frame);this.insects.push({frame,wings});
  }
 }
 update(time,country,pos){
  const d=country.offset-pos.z,sector=Math.floor(d/16);
  this.root.visible=d>15&&d<380&&Math.abs(d-239)>5;
  if(!this.root.visible)return;
  this.insects.forEach((insect,i)=>{
   const {frame,wings}=insect;
   if(i<3&&d>280&&d<329){
    const perch=country.flowerAnchor([294.5,297.6,300.8][i]);
    if(perch){this.visitFlower(insect,perch,pos,time,i);return}
   }
   insect.departure=null;insect.state='roaming';
   const band=sector-1+i%3,phase=i*2.399+band*1.16,t=time*.68+phase;
   const distance=band*16+7+5*Math.sin(i*4.17),road=2.75*Math.sin(distance*.075)+1.05*Math.sin(distance*.119);
   const x=road+(i%2?1:-1)*(1.76+.83*Math.sin(phase)),z=country.offset-distance;
   const perch=country.flowerNear(x,distance);
   const rest=perch?T.MathUtils.smoothstep(Math.cos(t*.55),.52,.91):0,flight=1-rest;
   frame.position.set(x+flight*.84*Math.sin(t*1.7),country.height(x,z)+.42+flight*(.59+.32*Math.sin(t*2.6)),z+flight*.79*Math.cos(t*1.16));
   if(perch){
    const gust=.65*Math.sin(perch.x*.64+perch.z*.27-time*1.9)+.22*Math.sin(perch.x*1.7-perch.z*.48-time*3.3)+.13;
    const sway=perch.flex*gust;
    frame.position.lerp(new T.Vector3(perch.x+sway,perch.y+.01,perch.z+.29*sway),rest);
   }
   frame.rotation.set(.18*Math.sin(t*2.6),Math.atan2(1.42*Math.cos(t*1.7),.90*Math.sin(t*1.16)),.23*Math.cos(t));
   const beat=(.27+.92*(.5+.5*Math.sin(time*26+phase)))*flight+rest*.76;
   wings[0].rotation.z=-beat;wings[1].rotation.z=beat;
  })
 }
 visitFlower(insect,perch,player,time,i){
  const {frame,wings}=insect,dx=player.x-perch.x,dz=player.z-perch.z,range=Math.hypot(dx,dz);
  if(insect.state==='roaming'||insect.state===undefined){insect.state='perched';insect.departure=null}
  if(insect.state==='perched'&&range<1.88){
   insect.departure=time;insect.side=dx>=0?-1:1;insect.state='flying';
  }
  const gust=.65*Math.sin(perch.x*.64+perch.z*.27-time*1.9)+.22*Math.sin(perch.x*1.7-perch.z*.48-time*3.3)+.13;
  const sway=perch.flex*gust;
  frame.position.set(perch.x+sway,perch.y+.017,perch.z+.29*sway);
  let beat=.79+.10*Math.sin(2.1*time+i);
  if(insect.state==='flying'){
   const age=time-insect.departure,rise=1-Math.exp(-age*1.45);
   const returnWeight=range>4.5?1-T.MathUtils.smoothstep(age,4,7):1;
   const spread=rise*returnWeight,side=insect.side;
   frame.position.x+=side*spread*(1.10+.65*Math.sin(age*2.4));
   frame.position.z-=spread*(.82+.67*Math.sin(age*1.47));
   frame.position.y+=spread*(1.13+.29*Math.sin(age*3.2));
   frame.rotation.set(.11*Math.cos(age*3),side*(.72+.82*Math.sin(age*2.4)),.26*Math.cos(age*2.4));
   beat=.16+1.08*(.5+.5*Math.cos(age*31+i));
   if(returnWeight===0){insect.state='perched';insect.departure=null}
  }else frame.rotation.set(-.15,.65+i*.8,.09);
  frame.scale.setScalar(.54+i*.042);wings[0].rotation.z=-beat;wings[1].rotation.z=beat;
 }
 dispose(){this.geo.dispose();this.mat.map.dispose();this.mat.dispose();this.body.dispose();this.ink.dispose();this.root.removeFromParent()}
}
export function setNatureTime(t){windTime.value=t}

export function homesteadWindpump(){
 const group=new T.Group(),frameMat=new T.MeshStandardMaterial({color:'#757469',metalness:.55,roughness:.52});
 const galvanized=new T.MeshStandardMaterial({color:'#c3c1ae',metalness:.58,roughness:.41,side:T.DoubleSide});
 const rust=new T.MeshStandardMaterial({color:'#95583b',metalness:.32,roughness:.67,side:T.DoubleSide});
 const shaft=new T.CylinderGeometry(.5,.5,1,8),hub=new T.SphereGeometry(1,16,10);
 function rod(parent,a,b,w,mat=frameMat){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
  const bar=new T.Mesh(shaft,mat);bar.position.copy(start).lerp(end,.5);bar.scale.set(w,axis.length(),w);bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());parent.add(bar);
 }
 const rig=new T.Group();group.add(rig);rig.position.y=5.71;rig.rotation.y=-.51;
 for(const x of [-1,1])for(const z of [-1,1]){
  rod(group,[x*.71,0,z*.71],[x*.15,5.71,z*.15],.075);
  for(let k=0;k<4;k++){const y=k*1.32,lo=.71-.098*y,hi=lo-.129;
   rod(group,[x*lo,y,z*lo],[-x*hi,y+1.32,z*hi],.028);rod(group,[x*lo,y,z*lo],[x*hi,y+1.32,-z*hi],.024);
   if(x===1)rod(group,[-lo,y,z*lo],[lo,y,z*lo],.036);
  }
 }
 rod(rig,[0,0,-.12],[0,0,.58],.17);rod(rig,[0,-.05,-.05],[0,.28,-2.05],.074);
 rod(rig,[0,.26,-2.0],[0,-.30,-.21],.041);
 const tailShape=new T.Shape();tailShape.moveTo(-.8,.12);tailShape.lineTo(-2.14,.64);tailShape.lineTo(-2.21,-.03);tailShape.lineTo(-.85,-.09);tailShape.closePath();
 const tailGeo=new T.ShapeGeometry(tailShape);const tail=new T.Mesh(tailGeo,rust);tail.rotation.y=-Math.PI/2;rig.add(tail);
 const rotor=new T.Group();rotor.position.z=.57;rig.add(rotor);
 const v=[],idx=[];for(let j=0;j<=9;j++)for(let i=0;i<=5;i++){
  const u=i/5,t=j/9,r=.47+1.10*t,angle=(u-.5)*(.29+.032*t)+.065*t;
  v.push(r*Math.sin(angle),r*Math.cos(angle),.13*(u-.5)+.095*Math.sin(u*Math.PI)*(.45+.55*t)+.035*t);
  if(i&&j){const k=j*6+i;idx.push(k-7,k-6,k,k-7,k,k-1)}
 }
 const bladeTint=[];for(let j=0;j<=9;j++)for(let i=0;i<=5;i++){
  const antique=(j<2||i===0)?.26+.20*Math.sin(j*1.7+i):.05+.045*Math.cos(j+i);
  const col=new T.Color('#d3d9d5').lerp(new T.Color('#886749'),antique);
  bladeTint.push(col.r,col.g,col.b);
 }
 galvanized.vertexColors=true;
 const blade=new T.BufferGeometry();blade.setAttribute('color',new T.Float32BufferAttribute(bladeTint,3));blade.setAttribute('position',new T.Float32BufferAttribute(v,3));blade.setIndex(idx);blade.computeVertexNormals();
 for(let i=0;i<17;i++){
  const arm=new T.Group();arm.rotation.z=i*2*Math.PI/17;rotor.add(arm);arm.add(new T.Mesh(blade,galvanized));
  if(i%2===0)rod(arm,[0,0,-.072],[.012,1.27,-.072],.027);
 }
 const rings=[.57,1.20].map(r=>new T.TorusGeometry(r,.016,6,68));for(const geo of rings){const ring=new T.Mesh(geo,frameMat);ring.position.z=-.06;rotor.add(ring)}
 const boss=new T.Mesh(hub,rust);boss.scale.set(.15,.15,.12);rotor.add(boss);
 group.userData.turn=t=>rotor.rotation.z=t*.47+.052*Math.sin(t*.85);
 group.userData.release=()=>{for(const res of [shaft,hub,blade,tailGeo,...rings,frameMat,galvanized,rust])res.dispose()};
 return group;
}

export function clothSails(){
 const rotor=new T.Group(),oak=new T.MeshStandardMaterial({color:'#72503a'}),linen=new T.MeshStandardMaterial({color:'#e5cd9b',side:T.DoubleSide});
 const wood=new T.BoxGeometry(1,1,1),cloth=new T.PlaneGeometry(.47,1.49,4,8);
 const v=cloth.attributes.position;for(let i=0;i<v.count;i++)v.setZ(i,.09*Math.sin(v.getX(i)*5+1.6)*Math.cos(v.getY(i)*1.8));cloth.computeVertexNormals();
 for(let i=0;i<4;i++){const arm=new T.Group();arm.rotation.z=i*Math.PI/2;rotor.add(arm);
  const spar=new T.Mesh(wood,oak);spar.scale.set(.075,2.70,.085);spar.position.y=1.35;arm.add(spar);
  const sail=new T.Mesh(cloth,linen);sail.position.set(.24,1.88,.015);sail.rotation.y=.20;arm.add(sail);
  for(let j=0;j<5;j++){const batten=new T.Mesh(wood,oak);batten.position.set(.23,1.17+j*.35,.084);batten.scale.set(.53,.022,.032);arm.add(batten)}
 }
 rotor.userData.turn=t=>rotor.rotation.z=.40+t*.41+.052*Math.sin(t*.44);
 rotor.userData.release=()=>[wood,cloth,oak,linen].forEach(o=>o.dispose());return rotor;
}
