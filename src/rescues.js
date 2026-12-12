// All positions share the local stage frame. The cloth, hand targets and
// passengers move on one path, independent of the exploration camera.
import {Vector3,Quaternion,MathUtils,CatmullRomCurve3,TubeGeometry,Mesh,MeshStandardMaterial} from 'three';
const V=(...v)=>new Vector3(...v),S=MathUtils.smoothstep,lerp=MathUtils.lerp,pi=Math.PI;
function cord(g,points,r,color){
 const o=new Mesh(new TubeGeometry(new CatmullRomCurve3(points),20,r,7,false),new MeshStandardMaterial({color,roughness:.83}));
 o.castShadow=true;o.userData.disposable=true;g.add(o);return o;
}
export function createStork(w,{shape,group,beam}){
 const bird=group(w.stage),loop=group(w.stage),wings=[],white='#faf6e9',ink='#333841',red='#cc6133';
 const egg=(p,c,x,y,z,a,b,d)=>shape(p,'egg',c,[x,y,z],[a,b,d]);
 egg(bird,white,0,0,0,.245,.215,.54);
 cord(bird,[V(0,.03,.26),V(0,.13,.57),V(0,.07,.83),V(0,-.09,.97)],.094,white);
 egg(bird,white,0,-.09,.98,.128,.138,.167);
 for(const side of [-1,1]){
  egg(bird,ink,side*.108,-.08,1.036,.03,.035,.042);
  egg(bird,'#ffffff',side*.128,-.073,1.055,.009,.01,.012);
  const leg=V(side*.09,-.08,-.96);
  beam(bird,red,V(side*.094,-.09,-.31),leg,.032);
  for(let j=-1;j<2;j++)beam(bird,red,leg,V(leg.x+.038*j,-.1,-1.095),.012);
  const inner=group(bird,side*.12,.07,0),outer=group(inner,side*.69,0,0);
  egg(inner,white,side*.39,0,-.02,.5,.091,.29);
  for(let j=0;j<8;j++){
   const u=j/7;
   const feather=egg(outer,j<6?ink:white,side*(.15+u*.33),0,-.32+.55*u,.44-.08*Math.abs(u-.55),.038,.079);
   feather.rotation.y=side*(.85-u*.91);
  }
  egg(outer,white,side*.21,.022,.022,.4,.063,.23);
  for(let j=0;j<5;j++)egg(inner,white,side*(.12+j*.13),-.014,-.206,.097,.042,.177);
  wings.push({inner,outer,side});
 }
 const tip=V(0,-.56,1.16),base=V(0,-.155,1.07);
 const bill=shape(bird,'cone',red,base.clone().lerp(tip,.5).toArray(),[.124,tip.distanceTo(base),.109]);
 bill.quaternion.setFromUnitVectors(V(0,1,0),tip.clone().sub(base).normalize());
 // The bird grips a fabric strap behind the collar, clear of the hat.
 const knot=V(0,1.73,-.53);
 cord(loop,[V(-.19,1.36,-.07),V(-.16,1.52,-.37),knot,V(.16,1.52,-.37),V(.19,1.36,-.07)],.029,'#dba64d');
 const f=w.friends[2],start=f.root.position.clone(),land=V(w.stranded.x-2.08,0,w.stranded.z-7.48);
 land.y=w.footing(land.x,land.z);
 return {kind:'stork',time:0,bird,loop,wings,tip,knot,start,land,pose:f.pivot.quaternion.clone(),arms:f.liftingArms.map(a=>[a.quaternion.clone(),a.elbow.quaternion.clone()]),camera:w.camera.position.clone(),look:w.camera.quaternion.clone()};
}

export function flyHome(w,e){
 const {time:t,bird,loop,wings,tip,knot,start,land}=e,f=w.friends[2];
 const approach=1-S(t,0,1.38),travel=S(t,1.75,5.12),hang=S(t,1.4,2.27)-S(t,4.36,5.12),away=S(t,5.25,6.86);
 const grip=S(t,1.34,1.68),release=S(t,5.26,5.68);
 f.root.position.lerpVectors(start,land,travel);
 f.root.position.y+=1.39*hang;
 f.root.rotation.y=-pi/2+.62*travel+1.52*S(t,5.55,6.74);
 e.focus=f.root.position.clone();
 f.pivot.quaternion.copy(e.pose).slerp(new Quaternion().setFromAxisAngle(V(1,0,0),.21*hang),grip);
 f.sh.visible=t>=5.05;
 f.liftingArms.forEach((a,j)=>{
  const s=j?1:-1;
  a.rotation.set(-.07-.3*hang,0,-s*(.42-.33*hang));
  a.elbow.rotation.set(-.27-.31*hang,0,.10*s);
  a.quaternion.slerp(e.arms[j][0],1-grip);
  a.elbow.quaternion.slerp(e.arms[j][1],1-grip);
 });
 for(const [part,p,r] of f.limbs){
  const k=Math.sign(p.x);
  part.position.copy(p);part.rotation.copy(r);
  part.rotation.x+=(.28+k*.14)*hang;part.position.z-=(p.y<.27?.18:.08)*hang*(1+.35*k);
 }
 loop.position.copy(f.root.position);loop.quaternion.copy(f.root.quaternion).multiply(f.pivot.quaternion);
 loop.scale.copy(f.root.scale);loop.scale.y*=1-.23*release;
 const neck=knot.clone().multiply(loop.scale).applyQuaternion(loop.quaternion).add(loop.position);
 bird.rotation.y=pi+.26-.40*approach+.4*away;
 bird.position.copy(neck).sub(tip.clone().applyQuaternion(bird.quaternion));
 bird.position.add(V(2.55*approach-1.25*away,1.87*approach+3.3*away,2.75*approach-3.7*away));
 const beat=2*pi*t*1.51;
 for(const {inner,outer,side} of wings){
  inner.rotation.z=side*(.31+.42*Math.sin(beat));
  outer.rotation.z=side*(.035+.38*Math.sin(beat-.81));
 }
 const cam=w.camera,scale=Math.max(1,1.21/cam.aspect),focus=f.root.position.clone().add(V(.06,1.53-.37*away,-.35));
 const cut=S(t,0,1.19);
 cam.position.copy(focus).add(V(-5.02,1.25,2.91).multiplyScalar(scale));
 cam.lookAt(focus);cam.position.lerp(e.camera,1-cut);cam.quaternion.slerp(e.look,1-cut);
}

export function makeSling(w,{group,shape,beam}){
 const bed=group(w.stage);
 for(const s of [-1,1]){
  beam(bed,'#99613b',V(-1.098,0,.405*s),V(1.098,0,.405*s),.052);
  for(const x of [-.72,.72])beam(bed,'#f3e2b6',V(x-.045,0,.405*s),V(x+.045,0,.405*s),.063);
 }
 // A shallow canvas bed with folded hems, supported by the two ash poles.
 shape(bed,'box','#d7e1ce',[0,-.021,0],[1.62,.052,.81]);
 for(const s of [-1,1])shape(bed,'box','#57827e',[0,.007,s*.363],[1.62,.009,.032]);
 shape(bed,'egg','#f6edcf',[.525,.045,0],[.267,.074,.252]);
 return bed;
}

// Two-bone reach computed in the shoulder parent's space. Preserve the wrist
// attachment of each authored mesh, including the mirrored straw sleeves.
function hold(f,j,point,weight){
 const arm=f.liftingArms[j],elbow=arm.elbow||f.costume.forearms[j];
 const palm=arm.mitten||elbow.children.find(o=>/^Palm/.test(o.name));
 const a0=arm.quaternion.clone(),b0=elbow.quaternion.clone();
 const aim=arm.parent.worldToLocal(point.clone()).sub(arm.position);
 const lower=elbow.worldToLocal(palm.getWorldPosition(V()));
 const a=elbow.position.length(),b=lower.length(),d=MathUtils.clamp(aim.length(),Math.abs(a-b)+.0001,a+b-.0001);
 aim.normalize();const bend=V(j?1:-1,-1,-.35);
 bend.addScaledVector(aim,-bend.dot(aim)).normalize();
 const along=(a*a+d*d-b*b)/(2*d);
 bend.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(aim,along);
 arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),bend.normalize());
 const target=arm.worldToLocal(point.clone()).sub(elbow.position);
 elbow.quaternion.setFromUnitVectors(lower.normalize(),target.normalize());
 arm.quaternion.slerp(a0,1-weight);elbow.quaternion.slerp(b0,1-weight);
}

export function throughFlowers(w,dt,kit){
 const [girl,dog,straw,tin]=w.friends,seq=w.rescue;
 const start=seq?.origin||w.pos;if(seq)seq.time+=dt;
 const t=seq?.time||0,reach=S(t,.04,.96)-S(t,5.78,6.53);
 const lift=S(t,1.02,2.08)-S(t,4.77,5.73),walk=S(t,2.14,4.7);
 const stride=walk*4*pi,step=Math.sin(pi*walk),squat=reach-lift;
 const x=start.x-1.86*walk,z=start.z-.24*walk,y=w.footing(x,z);
 const bed=w.sling??=makeSling(w,kit);
 const h=y+.116+.879*lift;
 bed.position.set(x,h,z);bed.scale.z=.015+.985*S(t,.04,.86);bed.visible=t>.04;
 const rise=.063*S(t,0,.91);
 girl.root.position.set(x-.765,h+.138+rise*.89,z-.084);girl.root.rotation.y=0;
 girl.pivot.rotation.set(0,-1.22,-pi/2,'ZYX');girl.sh.visible=false;
 girl.joints.neck.rotation.set(.048,-.16,.08);
 for(const side of ['L','R']){
  const j=girl.joints;
  j['Hip'+side].rotation.set(side==='L'?-.02:.048,0,side==='L'?-.035:.04);
  j['Ankle'+side].rotation.x=.13;
  j['Shoulder'+side].rotation.set(-.38,0,side==='L'?.12:-.12);
  j['Eye'+side].scale.y=.045;
 }
 girl.speak?.(0);
 if(w.faceMeshes)for(const m of w.faceMeshes)m.morphTargetInfluences[3]=1;
 // Keep the dog's feet inside the canvas edge. He sleeps next to her calves.
 for(const [eye,scale] of dog.eyelids)eye.scale.y=scale*.07;
 dog.root.scale.setScalar(.68);dog.root.rotation.y=1.54;dog.pivot.rotation.set(0,0,.85);
 dog.root.position.set(x-.395,h+.059,z+.303);dog.sh.visible=false;
 for(const [f,sign] of [[straw,-1],[tin,1]]){
  const px=x+sign*(1.42-.13*reach+.16*squat),pz=z;
  const ground=w.footing(px,pz);
  f.root.position.set(px,ground,pz);f.root.rotation.y=-sign*pi/2;
  f.pivot.rotation.set(.06+.23*squat,0,0);f.pivot.position.y=0;
  // Shorten the stance by folding the legs under the hips while kneeling.
  const fold=.662*squat;
  f.pivot.position.y=-fold;
  for(const [part,p,r] of f.limbs){
   const foot=/^(Boot|Leather_boot)/.test(part.name);
   const phase=Math.sign(p.x)*Math.sin(stride)*step*(sign===1?-1:1);
   const knee=Math.max(0,Math.sign(p.x)*Math.cos(stride))*step;
   part.position.copy(p);part.rotation.copy(r);
   part.position.z+=.20*phase*(foot?1:.48)+(foot?-.048:.066)*squat;
   part.position.y+=.069*knee*(foot?1:.44)+fold/f.root.scale.y*(foot?1:.53);
   if(!foot)part.rotation.x-=phase*.3+.96*squat;
   else {
    part.rotation.x=-f.pivot.rotation.x;
    const footX=px-sign*(part.position.z+.06);
    const groundY=w.footing(footX,pz+part.position.x*sign);
    part.position.y=((groundY-ground+fold+.01+.069*knee)/f.root.scale.y+p.y+part.position.z*Math.sin(f.pivot.rotation.x))/Math.cos(f.pivot.rotation.x);
   }
  }
  f.head.rotation.x=.23*reach+.10;
  for(const j of [0,1]){
   const p=V(x+sign*1.011,h,z+sign*(j?1:-1)*.405);
   hold(f,j,p,reach);
  }
 }
 const scale=Math.max(1,1.24/w.camera.aspect);
 w.camera.position.set(x+.47*scale,y+1.83+.36*lift,z+4.21*scale);w.camera.lookAt(x,y+.75+.32*lift,z);
}
