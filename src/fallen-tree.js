import * as T from 'three';

let trunk, bark, endGrain;
function wood(){
 const texture=new T.TextureLoader().load(worldMedia.treeRind);
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
 bark=new T.MeshStandardMaterial({map:texture,color:0xdcc4a0,roughness:.94});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#b78959';ctx.fillRect(0,0,192,192);
 for(let n=1;n<25;n++){ctx.beginPath();for(let i=0;i<=100;i++){const a=i*Math.PI/50,r=n*4*(1+.045*Math.sin(3*a+n*.12)+.018*Math.sin(7*a));ctx.lineTo(90+Math.cos(a)*r,100+Math.sin(a)*r)}ctx.strokeStyle=n%3?'#9e7548':'#805d39';ctx.stroke()}
 const grain=new T.CanvasTexture(canvas);grain.colorSpace=T.SRGBColorSpace;endGrain=new T.MeshStandardMaterial({map:grain,roughness:.92});
 trunk=new T.CylinderGeometry(.47,.68,10.5,24,24,false);const pos=trunk.attributes.position,uv=trunk.attributes.uv;
 for(let i=0;i<25*25;i++){const y=pos.getY(i),a=Math.atan2(pos.getZ(i),pos.getX(i)),r=1+.037*Math.sin(5*a+y*.24)+.022*Math.cos(8*a-y*.32);
  pos.setXYZ(i,pos.getX(i)*r+.07*Math.sin(y*.6),y,pos.getZ(i)*r*.84);uv.setXY(i,uv.getX(i)*2,uv.getY(i)*5)}
 trunk.computeVertexNormals();
}
export function fallenTree(){
 if(!trunk)wood();
 const tree=new T.Group(),log=new T.Mesh(trunk,[bark,endGrain,endGrain]);
 log.rotation.x=-Math.PI/2;log.position.z=-4.7;log.castShadow=log.receiveShadow=true;tree.add(log);
 for(const [x,z,dx,dy,dz,r] of [[-.43,-2.8,-.73,.36,-.52,.18],[.4,-5.7,.62,.24,-.78,.13],[-.34,-8.3,-.56,.29,-.83,.12]]){
  const dir=new T.Vector3(dx,dy,dz),geo=new T.CylinderGeometry(r*.46,r,dir.length(),10);
  const stub=new T.Mesh(geo,[bark,endGrain,endGrain]);stub.userData.privateGeo=true;
  stub.position.set(x,-.03,z).addScaledVector(dir,.5);stub.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());stub.castShadow=true;tree.add(stub);
 }
 tree.rotation.order='YXZ';tree.rotation.y=-.20;tree.userData.spot='大树';return tree;
}
