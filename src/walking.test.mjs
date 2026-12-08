import assert from 'node:assert/strict';
import test from 'node:test';
import {walkingRoute,walkStep,clearWalk} from './walking.js';
const fence=(x,z)=>Math.abs(x)<.31&&(z<1.55||z>3.95);
test('head-on and diagonal movement cannot tunnel through thin rails',()=>{
 for(const deltaZ of [0,.75,-.75]){
  const pos={x:1,z:-3};walkStep(fence,pos,{x:-3,z:-3+deltaZ});assert.ok(pos.x>=.31);
  assert.ok(Math.abs(pos.z-(-3+deltaZ))<.001);
 }
});
test('the same click on the opposite side takes the opening',()=>{
 const a={x:1,z:-3},b={x:-2,z:-3};
 assert.equal(clearWalk(fence,a,b),false);
 const route=walkingRoute(fence,a,b);assert.ok(route.length>1);
 const p={...a};for(const q of route){assert.ok(clearWalk(fence,p,q));walkStep(fence,p,q)}
 assert.ok(Math.hypot(p.x-b.x,p.z-b.z)<.01);
});
test('a long return is divided into traversable stretches',()=>{
 const p={x:0,z:0},goal={x:0,z:77};
 for(let i=0;i<3;i++)for(const q of walkingRoute(()=>false,p,goal))walkStep(()=>false,p,q);
 assert.ok(Math.abs(p.z-77)<.001);
});
