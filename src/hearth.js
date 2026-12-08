import * as T from 'three';

const hashNoise=`
 float hash3(vec3 p){p=fract(p*.3183099+vec3(.11,.23,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
 }`;

// The side of a split billet follows the grain; the two cut faces show growth rings.
function splitLog(length,radius,seed,materials){
 const xyz=[],uv=[],indices=[],geometry=new T.BufferGeometry();
 const outline=[[1,.02],[.88,.48],[.61,.86],[.08,1.02],[-.50,.86],[-.96,.45],[-.79,-.02],[-.28,-.65],[.30,-.57]];
 const rings=[-.5,-.35,.04,.38,.50],count=outline.length;
 const point=(j,k)=>{const [x,y]=outline[j],t=rings[k],r=radius*(1+.053*Math.sin(seed+j*2.7+k)+.075*t);
  return [x*r+.017*Math.sin(6*t+seed),y*r,t*length+(k===0||k===4?.023*Math.sin(j+seed):0)]};
 function face(points,tex,material){
  const n=xyz.length/3,start=indices.length;for(const p of points)xyz.push(...p);for(const q of tex)uv.push(...q);
  for(let i=1;i<points.length-1;i++)indices.push(n,n+i,n+i+1);geometry.addGroup(start,indices.length-start,material);
 }
 for(let j=0;j<count;j++)for(let k=0;k<4;k++){
  const n=(j+1)%count;face([point(j,k),point(n,k),point(n,k+1),point(j,k+1)],[[rings[k]+.5,j/count],[rings[k]+.5,(j+1)/count],[rings[k+1]+.5,(j+1)/count],[rings[k+1]+.5,j/count]],j<5?0:1)
 }
 for(const k of [0,4]){
  const pts=outline.map((_,j)=>point(j,k));if(!k)pts.reverse();
  face(pts,pts.map(([x,y])=>[x/radius*.46+.5,y/radius*.46+.5]),2);
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,materials);mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
export function hearthFire(){
 const root=new T.Group(),time={value:0};
 const wood=(tint,key)=>{const tex=new T.TextureLoader().load(worldMedia[key]);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return new T.MeshStandardMaterial({color:tint,map:tex,roughness:.97,side:T.DoubleSide})};
 const bark=wood('#5b473a','treeRind'),split=wood('#9b7052','farmBoards'),end=new T.MeshStandardMaterial({color:'#976a43',roughness:1,side:T.DoubleSide});
 end.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 grain=vEnd-vec2(.31,.49);float ring=length(grain*vec2(1.,1.22))+.008*sin(grain.x*41.);diffuseColor.rgb*=.63+.34*smoothstep(.1,.75,fract(ring*29.));`);
 s.vertexShader='varying vec2 vEnd;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vEnd=uv;');s.fragmentShader='varying vec2 vEnd;\n'+s.fragmentShader};
 bark.onBeforeCompile=s=>{s.uniforms.uTime=time;s.fragmentShader='uniform float uTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 c=vMapUv;float w=c.y*28.+.65*sin(c.x*18.+2.*sin(c.y*19.))+.24*sin(c.x*37.);
 float fissure=pow(.5+.5*cos(w*6.283),19.)*smoothstep(.22,.73,sin(c.x*14.+c.y*32.)*.5+.5);
 outgoingLight+=vec3(.67,.075,.009)*fissure*(.72+.22*sin(uTime*1.9+c.x*8.));
 #include <opaque_fragment>`)};
 for(const [x,y,z,len,r,yaw,pitch,roll] of [[-.12,.34,0,1.26,.13,.12,.025,1.08],[.15,.35,-.05,1.05,.12,-.31,-.06,2.1],[.01,.51,-.09,.84,.092,.99,.11,-.65],[-.09,.47,.22,.63,.078,-.86,.18,1.7]]){
  const log=splitLog(len,r,9*yaw,[bark,split,end]);log.position.set(x,y,z);log.rotation.set(pitch,yaw,roll);root.add(log)
 }
 const coal=new T.IcosahedronGeometry(1,1),ash=new T.MeshStandardMaterial({color:'#50463c',roughness:1}),ember=new T.MeshStandardMaterial({color:'#641909',emissive:'#c9480e',emissiveIntensity:.55});
 for(let i=0;i<65;i++){const a=i*2.399,r=Math.sqrt((i+.5)/65),piece=new T.Mesh(coal,i%4?ash:ember);piece.position.set(.34*r*Math.cos(a),.244+.018*Math.cos(i*2),.74*r*Math.sin(a));piece.scale.set(.065+.021*Math.sin(i),.027+.014*Math.cos(i*3),.08+.021*Math.sin(i*7));root.add(piece)}
 const volume=new T.BoxGeometry(1,1,1);
 const flame=new T.ShaderMaterial({uniforms:{uTime:time},transparent:true,depthWrite:false,
 vertexShader:`varying vec3 localPos;varying vec3 eye;void main(){localPos=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uTime;varying vec3 localPos;varying vec3 eye;`+hashNoise+`
 void main(){
  vec3 dir=normalize(localPos-eye);vec3 hit=(sign(dir)*.5-localPos)/(dir+vec3(.00001));float span=min(min(hit.x,hit.y),hit.z);
  float stepSize=max(span,0.)/34.;vec3 p=localPos+dir*.001,rgb=vec3(0.);float opacity=0.;
  for(int j=0;j<34;j++){
   float h=p.y+.5;vec3 flow=vec3(p.x*4.,h*3.8-uTime*1.75,p.z*5.3);
   float billow=noise3(flow)*.64+noise3(flow*2.1+4.8)*.27+noise3(flow*4.12)*.09;
   float lift=.48+.25*sin(p.z*15.+uTime*2.1)+.17*sin(p.z*27.-uTime*1.1);
   float width=.18*(1.-.78*h);
   float axis=p.x-.075*sin(p.z*11.+h*5.-uTime*1.7)-.12*(billow-.5);
   float taper=abs(axis)/width+pow(abs(p.z)*2.15,4.)+h/(lift+.30);
   float heat=clamp((1.33-taper+(billow-.51)*2.5)*1.45,0.,1.);
   float a=(1.-exp(-heat*stepSize*15.))*smoothstep(0.,.10,h)*(1.-smoothstep(.84,1.,h));
   vec3 col=mix(vec3(1.,.13,.009),vec3(1.,.78,.34),heat*heat);
   rgb+=(1.-opacity)*col*a;opacity+=(1.-opacity)*a;p+=dir*stepSize;
  }
  if(opacity<.012)discard;gl_FragColor=vec4(rgb/max(opacity,.001),opacity);
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(volume,flame);mesh.position.set(0,.77,0);mesh.scale.set(.87,.97,1.48);mesh.renderOrder=2;root.add(mesh);
 const glow=new T.PointLight('#ffa65e',5.0,5.8,2);glow.position.set(-.18,.80,.08);root.add(glow);
 root.userData.flicker=t=>{time.value=t;glow.intensity=5.1+.45*Math.sin(t*7.2)+.33*Math.sin(t*4.7+.9)+.27*Math.sin(t*12.7);ember.emissiveIntensity=.54+.13*Math.sin(t*1.6)};
 root.userData.release=()=>{const geos=new Set();root.traverse(o=>{if(o.geometry)geos.add(o.geometry)});geos.forEach(g=>g.dispose());for(const m of [bark,split,end,ash,ember,flame]){m.map?.dispose();m.dispose()}};
 return root;
}
