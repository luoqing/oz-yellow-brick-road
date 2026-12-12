import * as T from 'three';

// Coordinates are in the authored head's frame, Y up and Z facing the viewer.
// Deform the ink, highlights and adjacent skin together on the merged GLTF head.
export function prepareExpressions(skin){
 let anchor=null;skin.traverse(n=>{if(n.name.includes('curious'))anchor=n});
 if(!anchor)return [];
 skin.updateWorldMatrix(true,true);const frame=anchor.matrixWorld.clone().invert(),meshes=[];
 anchor.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const toHead=new T.Matrix4().multiplyMatrices(frame,mesh.matrixWorld),fromHead=toHead.clone().invert();
  const geo=mesh.geometry.clone(),pos=geo.getAttribute('position'),v=new T.Vector3(),point=new T.Vector3();
  const offsets=Array.from({length:4},()=>new Float32Array(pos.count*3));
  let affected=false;
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(toHead);
   const {x,y,z}=v,side=Math.abs(x);
   if(z<.175||y<-.10||y>.19||side>.20)continue;
   const mask=(cx,cy,rx,ry)=>Math.exp(-(((side-cx)/rx)**2+((y-cy)/ry)**2))*T.MathUtils.smoothstep(z,.175,.243);
   const brow=mask(.099,.138,.053,.021),eye=mask(.092,.082,.047,.042),lip=mask(.057,-.037,.036,.029);
   const face=mask(.135,.006,.054,.052),center=mask(.003,-.04,.030,.016);
   const shifts=[
    [0,.025*(1-(side-.064)*22)*brow-.021*lip,.002*face],
    [.006*Math.sign(x)*lip,.020*lip+.010*face-.004*eye,.004*face],
    [Math.sign(x)*.004*brow,.022*brow+.008*eye-.012*center,.003*center],
    [0,-(y-.072)*.94*eye,-.008*eye]
   ];
   shifts.forEach(([dx,dy,dz],k)=>{if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<.00001)return;
    affected=true;point.copy(v);point.x+=dx;point.y+=dy;point.z+=dz;
    point.applyMatrix4(fromHead);offsets[k].set([point.x-pos.getX(i),point.y-pos.getY(i),point.z-pos.getZ(i)],3*i);
   });
  }
  if(!affected){geo.dispose();return}
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=offsets.map((values,i)=>{const a=new T.BufferAttribute(values,3);a.name=['Concern','Joy','Wonder','Blink'][i];return a});
  mesh.geometry=geo;mesh.updateMorphTargets();mesh.userData.expressionGeometry=true;meshes.push(mesh);
 });
 return meshes;
}

const moods=[
 ['concern','wonder','wonder','joy'],['concern','wonder','concern','joy'],
 ['concern','wonder','concern','concern'],['concern','concern','wonder','joy'],
 ['wonder','concern','concern','joy'],['wonder','joy','joy','concern'],
 ['wonder','concern','farewell','joy']
];
export function performExpression(meshes,chapter,step,mode,t,dt,speaking=false,fraction=0){
 let mood=moods[chapter]?.[step];
 const strength=speaking||mode==='action'?1:.34;
 if(speaking){
  if(chapter===0&&step<=1)mood=fraction<.34?'joy':fraction<.67?'concern':'wonder';
  if(chapter===5&&step===3)mood='concern';
  if(chapter===6&&step===3)mood=fraction<.44?'farewell':'joy';
 }
 const values=[mood==='concern'?1:mood==='farewell'?.48:0,mood==='joy'?1:mood==='farewell'?.52:0,mood==='wonder'?1:0];
 const sinceBlink=(t+.16*Math.sin(t*.94))%4.7;
 const blink=sinceBlink<.22?Math.sin(Math.PI*sinceBlink/.22)**2:0;
 for(const mesh of meshes){
  for(let i=0;i<3;i++)mesh.morphTargetInfluences[i]+=(values[i]*strength-mesh.morphTargetInfluences[i])*(1-Math.exp(-5*dt));
  mesh.morphTargetInfluences[3]=blink;
 }
}

export function actorJoints(skin){
 const joints={};
 for(const name of ['ShoulderL','ShoulderR','WristL','WristR','HipL','HipR','AnkleL','AnkleR','EyeL','EyeR','Jaw']){
  joints[name]=skin.getObjectByName(name);if(!joints[name])return null;
 }
 skin.traverse(n=>{if(n.name.includes('curious'))joints.neck=n});
 return joints.neck?joints:null;
}

export function performGesture(actor,world,moving,dt,time){
 const joints=actor.joints;if(!joints)return;
 const blend=1-Math.exp(-9*dt),toward=(a,b)=>a+(b-a)*blend;
 const action=world.mode==='action',ch=world.chapter,s=world.step,progress=world.amount||0;
 const lookDown=action&&((ch===0&&s<=1)||(ch===1&&s===2)||(ch===3&&s===1));
 const lookUp=action&&((ch===5&&s>=2)||(ch===2&&s===3));
 const pickup=Boolean(world.pickup);
 const crouch=pickup?Math.sin(Math.PI*progress)**1.15:0;
 if(pickup){
  actor.pivot.position.y-=.255*crouch;
  actor.pivot.rotation.x=.38*crouch;
 }
 const reach=pickup?Math.min(1,progress*3.4)*(.80+.20*crouch):action&&((ch===0&&s===1)||(ch===3&&s===3))?progress:0;
 const wave=action&&ch===6&&s===2&&world.gestureTime>0;
 const heel=action&&ch===6&&s===3?Math.sin(Math.PI*Math.min(1,world.gestureTime/.46)):0;
 const speaking=world.speakingRole==='多萝西';
 const nod=speaking?.041*Math.sin(AudioBook.voiceFraction*Math.PI*4)*world.jawAmount:0;
 joints.neck.rotation.x=toward(joints.neck.rotation.x,(lookDown?.16:lookUp?-.12:0)+nod);
 joints.neck.rotation.y=toward(joints.neck.rotation.y,action?(lookDown?-.16:wave?.20:0):0);
 joints.neck.rotation.z=toward(joints.neck.rotation.z,0);
 for(const [name,sign] of [['L',-1],['R',1]]){
  const eye=joints['Eye'+name],upper=joints['Shoulder'+name],hand=joints['Wrist'+name],leg=joints['Hip'+name],foot=joints['Ankle'+name];
  eye.scale.y=toward(eye.scale.y,1);
  eye.position.x=toward(eye.position.x,sign*.092+(lookDown?-.009:lookUp?.007:wave?.012:0));
  eye.position.y=toward(eye.position.y,.082+(lookDown?-.008:lookUp?.009:0));
  const step=moving?Math.sin(actor.stride+(sign<0?0:Math.PI)):0;
  const lift=wave&&sign>0?1:0,stitch=action&&ch===5&&s===2?.12*(1+Math.sin(world.amount*4+time*3)):0;
  upper.rotation.x=toward(upper.rotation.x,step*.27-reach*1.38-stitch-.42*lift);
  upper.rotation.z=toward(upper.rotation.z,sign*(lift*2.05-reach*.30));
  hand.rotation.z=toward(hand.rotation.z,lift*.45*Math.sin(time*5.4));
  leg.scale.y=toward(leg.scale.y,1-.24*crouch);
  leg.rotation.x=toward(leg.rotation.x,-step*.46-.92*crouch);
  foot.rotation.x=toward(foot.rotation.x,step*.17+.54*crouch);
  foot.rotation.y=toward(foot.rotation.y,sign*heel*.45);
  leg.rotation.z=toward(leg.rotation.z,-sign*heel*.14);
 }
}
