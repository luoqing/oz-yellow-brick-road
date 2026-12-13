import {Vector3, MathUtils} from 'three';

// Stay on one side of the eyeline when speakers trade lines. Puzzle close-ups
// keep the authored camera so the object stays under a dragging finger.
const closeShots=new Set(['0-2','1-3','2-0','2-1','4-3','6-1']);
const roles=['多萝西','托托','稻草人','铁皮人','胆小狮'];
function face(from,to,dt){
 const v=to.position,p=from.position;
 const delta=Math.atan2(v.x-p.x,v.z-p.z)-from.rotation.y;
 from.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-8*dt));
}
function pickSide(w,a,b,center,normal,radius){
 function score(side){
  const eye=center.clone().addScaledVector(normal,radius*side);
  let points=normal.z*side*.35;
  for(const person of [a,b]){
   const p=person.position;
   for(let i=1;i<=10;i++){
    const t=i/10,x=MathUtils.lerp(p.x,eye.x,t),z=MathUtils.lerp(p.z,eye.z,t);
    if(w.country.blocked(x,z,.16))points-=3;
    for(const {root} of w.friends){
     if(!root.visible||root===a||root===b||root===w.friends[1].root)continue;
     if(Math.hypot(x-root.position.x,z-root.position.z)<.48)points-=4;
    }
   }
  }
  return points;
 }
 return score(1)>=score(-1)?1:-1;
}
export function stageDialogue(w,dt){
 w.conversationPair=null;
 if(w.sceneryOnly||w.mode!=='action'||w.pickup||w.strawLift||w.lionLeap||w.encore||w.watchBug||w.searchTin||w.melting||w.farewell||w.shoeTime!=null)return;
 const key=w.chapter+'-'+w.step;
 const [girl,,straw,tin,lion]=w.friends.map(f=>f.root);
 let a=girl,b;
 switch(key){
 case '0-2': case '6-2': b=w.fairy;break;
 case '1-0': case '4-3':b=straw;break;
 case '1-2':b=tin;break;
 case '1-3': case '2-0': case '6-1':b=lion;break;
 case '2-1':a=straw;b=tin;break;
 case '3-2':a=tin;b=w.mice[0];break;
 case '4-2':b=w.witch;break;
 case '5-0':if(!w.openScreen)return;b=w.showman;break;
 case '5-1':a=tin;b=w.showman;break;
 case '5-2':b=w.speakerName==='稻草人'?straw:w.showman;break;
 default:return;
 }
 if(!a?.visible||!b?.visible)return;
 w.conversationPair=[a,b];
 face(a,b,dt);
 // The scarecrow cannot swivel on his pole. The sleeves stay on the crossbar.
 if(key!=='1-0')face(b,a,dt);
 const speaker=w.friends[roles.indexOf(w.speakingRole||w.speakerName)]?.root;
 for(const f of w.friends){
  if(f.root===a||f.root===b||f.npc||f.napping||!f.root.visible||f.costume?.speed>.16)continue;
  face(f.root,speaker===a?a:b,dt);
 }
 // Place the lens beyond the action, not behind the full party.
 const cut=(focus,x,y,z)=>{
  const k=Math.max(1,.89/w.camera.aspect);
  w.camera.position.copy(focus).add(new Vector3(x*k,y*k,z*k));
  w.camera.lookAt(focus);
 };
 if(key==='3-2'){
  const focus=b.position.clone().add(new Vector3(.25,.44,.46));
  cut(focus,2.37,1.81,-2.53);return;
 }
 if(key==='5-1'&&tin===a&&w.friends[3].heart){
  cut(a.position.clone().lerp(b.position,.44).add(new Vector3(0,1.10,0)),-3.78,1.25,-2.12);return;
 }
 if(key==='5-2'&&b===w.showman){
  cut(b.position.clone().add(new Vector3(.38,1.28,.36)),1.26,1.06,5.42);return;
 }
 if(key==='5-2'&&b===straw){
  cut(b.position.clone().lerp(a.position,.48).add(new Vector3(0,1,0)),.55,1.15,4.40);return;
 }
 if(key==='5-0'){
  // Stay inside the west colonnade for the entire reveal. Widen a narrow
  // shot along the aisle, not through the wall behind the pillar.
  const narrow=1-MathUtils.smoothstep(w.camera.aspect,.52,1.30);
  const focus=b.position.clone().lerp(a.position,.44);focus.y+=1.10;
  w.camera.position.copy(w.mark).add(new Vector3(-1.97,2.01+narrow*1.45,-1.89-narrow*3.2));
  w.camera.lookAt(focus);return;
 }
 if(key==='6-2'){
  cut(b.position.clone().lerp(a.position,.55).add(new Vector3(0,1.01,0)),5.04,1.46,1.2);return;
 }
 if(!closeShots.has(key))return;
 const line=new Vector3().subVectors(b.position,a.position);line.y=0;
 const span=line.length(),normal=new Vector3(line.z,0,-line.x).normalize();
 const center=a.position.clone().lerp(b.position,.51);
 center.y+=.94;
 const radius=Math.max(4.18,(span+2.4)*1.23/Math.min(1.42,w.camera.aspect));
 if(w.shot?.key!==key)w.shot={key,side:key==='6-1'?1:pickSide(w,a,b,center,normal,radius)};
 if(key==='4-3'){cut(center,-3.26,1.11,2.61);return}
 if(key==='2-1'){cut(center,3.92,1.46,3.7);return}
 if(key==='2-0'){
  // Shoot back across the gap. The waiting companions remain on the near bank.
  const eye=center.clone().add(new Vector3(.91*radius,.36*radius,-.6*radius));
  w.camera.position.copy(eye);w.camera.lookAt(center);return;
 }
 const eye=center.clone().addScaledVector(normal,radius*w.shot.side);
 eye.addScaledVector(line.normalize(),-.13*radius);eye.y+=.66+.10*radius;
 w.camera.position.copy(eye);w.camera.lookAt(center);
}
