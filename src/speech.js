import * as T from 'three';

// Construct a curved opening at the surface of each head. The seam and
// the lower rim share their boundary, so no second smile remains at rest.
export function fitSpeech(f,index){
 const girl=index===0,straw=index===2,head=girl?f.joints.neck:f.head;
 if(girl){
  f.joints.Jaw.visible=false;
  head.updateWorldMatrix(true,true);
  const local=head.matrixWorld.clone().invert(),v=new T.Vector3();
  // Only the thread of the old smile is in this region of the merged hair primitive.
  head.traverse(o=>{
   if(!o.isMesh||o.material.name!=='hair'||!o.geometry.index)return;
   const mat=local.clone().multiply(o.matrixWorld),g=o.geometry,idx=g.index.array,keep=[];
   for(let i=0;i<idx.length;i+=3){
    v.fromBufferAttribute(g.attributes.position,idx[i]).applyMatrix4(mat);
    if(v.z>.22&&Math.abs(v.x)<.10&&v.y<.017&&v.y>-.067)continue;
    keep.push(idx[i],idx[i+1],idx[i+2]);
   }
   g.setIndex(keep);
  });
 }else head.children.filter(o=>o.name.startsWith('Smile')).forEach(o=>o.visible=false);
 const radius=girl?.073:straw?.115:.079;
 const surface=(x,y)=>girl?.058+.221*Math.sqrt(1-(x/.268)**2-((y-.044)/.262)**2):
  straw?.22*Math.sqrt(1-(x/.255)**2-((y-.02)/.277)**2):Math.sqrt((.172+.056*(y+.06)/.37)**2-x*x);
 const n=24,stride=6,pos=new T.BufferAttribute(new Float32Array((n+1)*stride*3),3);
 const geo=new T.BufferGeometry(),colors=[],indices=[];
 geo.setAttribute('position',pos);
 const palette=girl?[0x913f36,0x552023,0x491d22,0xa54346,0xc25f53,0x8f3939]:
  straw?[0x67362a,0x3e2319,0x381914,0x4b241a,0x70402c,0x562c20]:
  [0x84999e,0x253b41,0x15282e,0x17272b,0xa8c1be,0x526976];
 for(let i=0;i<=n;i++)for(let j=0;j<stride;j++){
  colors.push(...new T.Color(palette[j]).toArray());
  const a=i*stride+j;
  if(i&&j)indices.push(a-stride-1,a-stride,a,a-stride-1,a,a-1);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
 const cloth=girl||straw;
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:cloth?0:.52,roughness:cloth?.76:.33}));
 mesh.name='Speaking mouth';mesh.frustumCulled=false;head.add(mesh);
 const stitches=[];
 if(straw){
  for(const side of [-1,1])for(const at of [.67,.88]){
   const thread=new T.Mesh(new T.CapsuleGeometry(.0055,.019,3,6),new T.MeshStandardMaterial({color:0x602e20}));
   head.add(thread);stitches.push({thread,at:side*at});
  }
 }
 let prev='';
 function pose(open,round=0,emotion=0){
  const key=[open,round,emotion].map(v=>v.toFixed(3)).join();
  if(prev===key)return;prev=key;
  const width=radius*(1-(cloth?.24:.1)*round);
  const y0=girl?-.041:straw?-.067:.010;
  const curve=girl?.013+emotion*.022:straw?.030+emotion*.012-.017*open:.014+emotion*.009-.009*open;
  const gap=(girl?.050:straw?.050:.042)*open;
  const depth=girl?.006:straw?.005:.004;
  const mid=t=>y0+curve*t*t;
  for(let i=0;i<=n;i++){
   const t=i*2/n-1,x=t*width,fall=Math.sqrt(1-t*t);
   const center=mid(t),top=center+fall*(.004+gap*.22),base=center-fall*(.004+gap*.78);
   const ys=[top+.004*fall,top,top*.39+base*.61,base,base-.004*fall,base-.008*fall];
   for(let j=0;j<stride;j++){
    const y=ys[j];
    pos.setXYZ(i*stride+j,x,y,surface(x,y)+depth+(j===4?.003:0));
   }
  }
  for(const {thread,at} of stitches){
   const x=at*width,y=mid(at)-gap*.43*Math.sqrt(1-at*at);
   thread.position.set(x,y,surface(x,y)+.009);thread.rotation.z=at*.50;
  }
  pos.needsUpdate=true;geo.computeVertexNormals();
  mesh.userData.opening=open;
 }
 pose(0);return pose;
}
