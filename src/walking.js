// Coordinates are in metres. Short sweeps also protect narrow rails during slow frames.
export function clearWalk(blocked,a,b){
 const length=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.max(1,Math.ceil(length/.15));
 for(let i=1;i<=steps;i++){const t=i/steps;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false}
 return true;
}
export function walkStep(blocked,pos,to){
 const from={x:pos.x,z:pos.z},dx=to.x-pos.x,dz=to.z-pos.z;
 const n=Math.ceil(Math.hypot(dx,dz)/.10);
 for(let i=0;i<n;i++){
  const x=pos.x+dx/n,z=pos.z+dz/n;
  if(!blocked(x,z)){pos.x=x;pos.z=z}
  else if(!blocked(x,pos.z))pos.x=x;
  else if(!blocked(pos.x,z))pos.z=z;
 }
 return Math.hypot(pos.x-from.x,pos.z-from.z);
}
// Plan only the next stretch. The terrain ahead streams in during long return trips.
export function walkingRoute(blocked,start,goal,reach=.32){
 const length=Math.hypot(goal.x-start.x,goal.z-start.z),portion=Math.min(1,36/(length||1));
 const end={x:start.x+(goal.x-start.x)*portion,z:start.z+(goal.z-start.z)*portion};
 if(clearWalk(blocked,start,end))return [end];
 const cell=.55, margin=17, stride=512;
 const inside=(x,z)=>Math.abs(x)<=36&&x>=Math.min(start.x,end.x)-margin&&x<=Math.max(start.x,end.x)+margin&&z>=Math.min(start.z,end.z)-margin&&z<=Math.max(start.z,end.z)+margin;
 const key=(x,z)=>x+stride*z;
 const heap=[],seen=new Map(),dist=(x,z)=>Math.hypot(x-end.x,z-end.z);
 function push(node){let i=heap.length;heap.push(node);while(i){const p=(i-1)>>1;if(heap[p].f<=node.f)break;heap[i]=heap[p];i=p}heap[i]=node}
 function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(last.f<=heap[j].f)break;heap[i]=heap[j];i=j}heap[i]=last}return first}
 const origin={i:0,j:0,x:start.x,z:start.z,g:0,f:length};push(origin);seen.set(0,origin);
 let best=origin;
 while(heap.length&&seen.size<10000){
  const cur=pop();if(seen.get(key(cur.i,cur.j))!==cur)continue;
  const h=dist(cur.x,cur.z);if(h<dist(best.x,best.z))best=cur;
  if(h<Math.max(cell*.78,reach)){best=cur;break}
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const i=cur.i+di,j=cur.j+dj,x=start.x+i*cell,z=start.z+j*cell,g=cur.g+Math.hypot(di,dj)*cell,k=key(i,j);
   if(!inside(x,z)||g>=(seen.get(k)?.g??Infinity)-.001||blocked(x,z)||!clearWalk(blocked,cur,{x,z}))continue;
   const node={i,j,x,z,g,f:g+dist(x,z)*1.08,parent:cur};seen.set(k,node);push(node);
  }
 }
 const path=[];for(let n=best;n.parent;n=n.parent)path.push({x:n.x,z:n.z});path.reverse();
 if(clearWalk(blocked,best,end))path.push(end);
 const smooth=[];let anchor=start;
 for(let i=0;i<path.length;){let j=i;while(j+1<path.length&&clearWalk(blocked,anchor,path[j+1]))j++;anchor=path[j];smooth.push(anchor);i=j+1}
 return smooth;
}
