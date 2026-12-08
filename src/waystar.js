import * as T from 'three';

let texture;
function starlight(){
 if(texture)return texture;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const g=canvas.getContext('2d');g.translate(128,128);
 const glow=g.createRadialGradient(0,0,2,0,0,116);
 glow.addColorStop(0,'rgba(255,222,151,.63)');glow.addColorStop(.23,'rgba(255,209,117,.27)');glow.addColorStop(.60,'rgba(255,212,134,.07)');glow.addColorStop(1,'rgba(255,220,158,0)');
 g.fillStyle=glow;g.fillRect(-128,-128,256,256);
 function glint(x,y,w,h){
  g.save();g.translate(x,y);g.beginPath();g.moveTo(0,-h);
  g.bezierCurveTo(w*.075,-h*.20,w*.17,-h*.06,w,0);g.bezierCurveTo(w*.16,h*.064,w*.06,h*.20,0,h);
  g.bezierCurveTo(-w*.065,h*.18,-w*.21,h*.06,-w,0);g.bezierCurveTo(-w*.18,-h*.06,-w*.06,-h*.2,0,-h);
  const core=g.createRadialGradient(0,0,0,0,0,h);core.addColorStop(0,'#fffcdf');core.addColorStop(.38,'#ffedb2');core.addColorStop(1,'rgba(255,210,118,.74)');
  g.fillStyle=core;g.shadowColor='#f3bc58';g.shadowBlur=7;g.fill();g.restore();
 }
 glint(0,0,59,76);glint(40,-40,5,8);
 texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture;
}
export function waystar(parent){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:starlight(),transparent:true,depthWrite:false,toneMapped:false}));
 sprite.userData.starMaterial=true;sprite.center.set(.5,.5);parent.add(sprite);return sprite;
}
export function sizeWaystar(star,camera,viewportHeight,pixels,time){
 const depth=star.getWorldPosition(new T.Vector3()).applyMatrix4(camera.matrixWorldInverse).z;
 const size=2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.max(.1,-depth)*pixels/Math.max(1,viewportHeight);
 star.scale.setScalar(size*(1+.045*Math.sin(time*2.3)));star.material.opacity=.88+.10*Math.sin(time*2.3);
}
