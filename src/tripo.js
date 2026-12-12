// Game-scale variants of the player's two existing Tripo exports. Rest matrices
// are retained to transfer the authored gestures to Blender's oriented bones.
import {Euler,Quaternion,Vector3,MathUtils} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';

const files=new Map();
export function loadCast(name){
 const file='assets/tripo/'+name+'.glb';
 if(!files.has(name)){
  const url=typeof OFFLINE==='undefined'?file:OFFLINE[file];
  files.set(name,new GLTFLoader().loadAsync(url).then(g=>g.scene).catch(err=>{
   console.warn('角色加载失败，使用原版',name,err);files.delete(name);return null;
  }));
 }
 return files.get(name);
}
export function passenger(f){
 return f.rig?clone(f.rig.model):f.skin.clone(true);
}
function slippers(material,state){
 // The shoe and stocking share one scanned mesh. The mask is evaluated in
 // rest space so the finish follows the ankle through the stride.
 material.onBeforeCompile=s=>{
  s.uniforms.silver=state.silver;s.uniforms.missing=state.missing;
  s.vertexShader='varying vec2 restFoot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestFoot=position.xy;');
  s.fragmentShader='uniform float silver,missing;varying vec2 restFoot;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float shoe=1.0-smoothstep(.061,.072,restFoot.y);
    float gone=step(0.,restFoot.x)*missing;
    vec3 dye=mix(mix(vec3(.19,.092,.041),vec3(.81,.95,1.21),silver),vec3(1.),gone);
    diffuseColor.rgb*=mix(vec3(1.),dye,shoe);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=mix(metalnessFactor,.66,shoe*silver*(1.-gone));
    roughnessFactor=mix(roughnessFactor,.24,shoe*silver*(1.-gone));`);
 };
}
export function bindCast(f,index,asset){
 if(!asset)return;
 const model=clone(asset),bones=new Map(),state={model,silver:{value:0},missing:{value:0}};
 model.scale.setScalar(index?.83:1.754);
 model.traverse(o=>{
  if(o.isBone){
   const p=o.parent.getWorldQuaternion(new Quaternion());
   bones.set(o.name,{o,rest:o.quaternion.clone(),parent:p,inv:p.clone().invert()});
  }
  if(!o.isSkinnedMesh)return;
  o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
  o.material=o.material.clone();o.material.normalScale.setScalar(index?.48:.51);
  if(!index){state.face=o;slippers(o.material,state)}
 });
 state.reach=(suffix,target,amount)=>{
  const arm=bones.get('Shoulder'+suffix).o,elbow=bones.get('Elbow'+suffix).o,hand=bones.get('Wrist'+suffix).o;
  const local=(joint,p)=>joint.parent.worldToLocal(p.clone()).sub(joint.position);
  const aim=local(arm,target);
  const a=elbow.position.length(),b=hand.position.length();
  const d=MathUtils.clamp(aim.length(),Math.abs(a-b)+.001,a+b-.001);
  const forward=aim.normalize(),out=new Vector3((suffix==='L'?-1:1)*.8,-1,0);
  const along=(d*d+a*a-b*b)/(2*d);
  out.addScaledVector(forward,-forward.dot(out)).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(forward,along);
  const swing=new Quaternion().setFromUnitVectors(elbow.position.clone().applyQuaternion(arm.quaternion).normalize(),out.normalize());
  arm.quaternion.slerp(swing.multiply(arm.quaternion),amount);
  swing.setFromUnitVectors(hand.position.clone().applyQuaternion(elbow.quaternion).normalize(),local(elbow,target).normalize());
  elbow.quaternion.slerp(swing.multiply(elbow.quaternion),amount);
 };
 const spin=new Quaternion(),angles=new Euler();
 state.pose=(name,x,y=0,z=0)=>{
  const {o,rest,parent,inv}=bones.get(name);
  spin.setFromEuler(angles.set(x,y,z));
  o.quaternion.copy(inv).multiply(spin).multiply(parent).multiply(rest);
 };
 f.rig=state;f.skin.visible=false;f.pivot.add(model);
 if(!index){
  const basket=f.costume.basket;
  if(basket){
   // Keep the wicker handle at the fingers, free from the rotating cuff.
   const wrist=bones.get('WristL');
   bones.get('WristL').o.add(basket);
   basket.position.set(-.022,-.046,.012).applyQuaternion(wrist.parent.clone().multiply(wrist.rest).invert());
   basket.scale.setScalar(.52);
   state.handleRest=wrist.parent.clone().multiply(wrist.rest).invert();
  }
 }
}
export function poseCast(w){
 const girl=w.friends[0],dog=w.friends[1];
 const g=girl?.rig,d=dog?.rig;
 if(g){
  const j=girl.joints,pose=g.pose,phase=girl.costume.phase,strength=girl.costume.speed;
  const weight=w.faceMeshes[0]?.morphTargetInfluences;
  if(weight)for(let i=0;i<4;i++)g.face.morphTargetInfluences[i]=weight[i];
  g.face.morphTargetInfluences[4]=w.speakingRole==='多萝西'?w.jawAmount:0;
  g.silver.value=Number(w.chapter>0||w.step>2||w.shoeTime>=.85);
  g.missing.value=Number(w.chapter===4&&w.step===1);
  const neck=j.neck.rotation;
  pose('Neck',neck.x,neck.y,neck.z);
  for(const [suffix,side] of [['L',-1],['R',1]]){
   const a=j['Shoulder'+suffix].rotation,h=j['Hip'+suffix].rotation;
   const foot=j['Ankle'+suffix].rotation;
   const lift=Math.max(0,Math.cos(phase)*side)**2*strength;
   const bend=Math.max(0,-a.x-.22)*.33;
   pose('Shoulder'+suffix,a.x+.43*bend,a.y,a.z*.92-side*.076);
   pose('Elbow'+suffix,-.07-bend,0,side*.026);
   pose('Wrist'+suffix,.04,0,j['Wrist'+suffix].rotation.z);
   if(w.pickup||w.encore?.kind==='balloon'){
    const grip=w.pickup?MathUtils.smoothstep(w.amount,.18,.77):MathUtils.smoothstep(w.encore.time,.1,1.15);
    const point=dog.root.getWorldPosition(new Vector3());
    point.add(new Vector3(side*.113,.114,.042).applyQuaternion(girl.root.quaternion));
    g.reach(suffix,point,grip);
   }else if(w.strawLift){
    const t=w.strawLift.time,weight=MathUtils.smoothstep(t,.44,.96)-MathUtils.smoothstep(t,3.15,3.76);
    const at=w.friends[2].root.localToWorld(new Vector3(-side*.236,1.254,.155));
    g.reach(suffix,at,weight);
   }
   pose('Braid'+suffix,.026*Math.sin(phase-.22)*strength,0,side*.024*lift);
   pose('Hip'+suffix,h.x*.72-.16*lift,h.y,h.z);
   pose('Knee'+suffix,.36*lift+.17*Math.max(0,-h.x));
   pose('Hem'+suffix,h.x*.42-.048*lift,h.y,h.z*.5);
   pose('Ankle'+suffix,foot.x*.68-.18*lift,foot.y,foot.z);
  }
  if(g.handleRest){
   const b=girl.costume.basket;
   b.quaternion.copy(g.handleRest).multiply(new Quaternion().setFromEuler(new Euler(-.14*Math.sin(phase)*strength,0,.07)));
   if(w.strawLift||w.lionLeap||w.pickup||w.sling)b.visible=false;
  }
 }
 if(d){
  const pose=d.pose,t=dog.costume.phase,speed=dog.costume.speed;
  const tilt=dog.costume.tilt.rotation;
  const step=Math.sin(t)*speed;
  pose('Neck',tilt.x-.055*speed,tilt.y+.115,tilt.z);
  pose('Tail',0,.34*step,.08*speed);
  pose('Jaw',.055*Math.abs(step));
  for(const [suffix,side] of [['L',-1],['R',1]]){
   pose('Ear'+suffix,.105*step,0,side*.043*speed);
   for(const [part,lead] of [['Front',1],['Back',-1]]){
    const sign=lead*side,raise=Math.max(0,Math.cos(t)*sign)**2*speed;
    const swing=-.515*sign*step;
    pose(part+suffix,swing-.22*lead*raise);
    pose(part+'Knee'+suffix,.49*lead*raise);
    pose(part+'Paw'+suffix,-swing-.08*lead*raise);
   }
  }
 }
}

// The scene may be constructed before the GLB has finished downloading.
// Retain the existing hit area and swap only its decorative children.
export async function dressProp(holder,name,single=false){
 const models=await loadCast('Keepsakes');
 const source=models?.getObjectByName(name);
 if(!source)return;
 holder.clear();
 for(const side of name==='Slipper'&&!single?[-1,1]:[0]){
  const copy=source.clone(true);
  copy.position.x=side*.12;copy.rotation.y=side*.12;
  copy.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
  holder.add(copy);
 }
}
