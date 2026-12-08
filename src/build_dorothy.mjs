// Build the articulated storybook character as a portable GLB. Coordinates are Y-up, facing +Z.
// NODE_PATH=/path/to/node_modules node build_dorothy.mjs
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {deflateSync} from 'node:zlib';
const require=createRequire(import.meta.url);
const threeRoot=path.resolve(path.dirname(require.resolve('three')),'..');
const T=await import(pathToFileURL(path.join(threeRoot,'build/three.module.js')));
const {mergeGeometries,mergeVertices}=await import(pathToFileURL(path.join(threeRoot,'examples/jsm/utils/BufferGeometryUtils.js')));
const {GLTFExporter}=await import(pathToFileURL(path.join(threeRoot,'examples/jsm/exporters/GLTFExporter.js')));
const pi=Math.PI, tau=pi*2,{sin,cos,exp,abs,sqrt,pow}=Math,clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const v=(x,y,z)=>new T.Vector3(x,y,z),C=color=>new T.Color(color);
const root=new T.Group();root.name='Dorothy';
function joint(name,parent=root,x=0,y=0,z=0){const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o}
function fabric(name,color,roughness=.85,metalness=0){
 const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});m.name=name;return m;
}
const skin=fabric('Warm skin','#f5bea0'),face=fabric('Complexion','#ffffff');face.vertexColors=true;
const lips=fabric('Rosewood','#b76b65'),crease=fabric('Warm crease','#874d44'),blouse=fabric('Unbleached lawn','#f6e8cf');
const lace=fabric('Cotton piping','#fff1d9'),check=fabric('Cornflower gingham','#ffffff'),blue=fabric('Indigo binding','#486e88');
const sash=fabric('Blue linen ribbon','#799eae'),hair=fabric('Chestnut hair','#ffffff');hair.vertexColors=true;
const brow=fabric('Fine lashes','#593a31'),iris=fabric('Painted iris','#ffffff');iris.vertexColors=true;
const eyeWhite=fabric('Warm sclera','#f8ede0',.48),glint=fabric('Catchlight','#fff9e6',.28);
const sock=fabric('Knitted stockings','#e0d7c5'),shoe=fabric('Pewter silver','#aaaeb0',.37,.42),sole=fabric('Leather sole','#6a5447'),button=fabric('Antique brass','#b99254',.4,.29);
function part(p,geo,m){const mesh=new T.Mesh(geo,m);p.add(mesh);return mesh}
function oval(p,m,x,y,z,w,h,d,tilt=0){const o=part(p,new T.SphereGeometry(1,24,16),m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=tilt;return o}
function surface(p,m,cols,rows,sample,flip=false){
 const pos=[],colors=[],uv=[],indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,t=j/rows,[x,y,z,c]=sample(u,t);pos.push(x,y,z);uv.push(u,1-t);if(c)colors.push(c.r,c.g,c.b);
  if(j&&i){const k=j*(cols+1)+i,a=k-cols-2,b=k-cols-1;indices.push(...(flip?[a,k,b,a,k-1,k]:[a,b,k,a,k,k-1]))}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return part(p,g,m);
}
function stroke(p,m,pts,r,steps=20){
 const curve=new T.CatmullRomCurve3(pts.map(a=>v(...a)));return part(p,new T.TubeGeometry(curve,steps,r,6,false),m);
}
function profile(rows,h){
 let k=0;while(k<rows.length-2&&rows[k+1][0]<h)k++;
 const a=rows[k],b=rows[k+1],lo=rows[Math.max(k-1,0)],hi=rows[Math.min(k+2,rows.length-1)],t=clamp((h-a[0])/(b[0]-a[0]),0,1);
 return a.slice(1).map((n,i)=>{const j=i+1,l=b[0]-a[0];return (2*t**3-3*t*t+1)*n+(t**3-2*t*t+t)*l*(b[j]-lo[j])/(b[0]-lo[0])+(-2*t**3+3*t*t)*b[j]+(t**3-t*t)*l*(hi[j]-a[j])/(hi[0]-a[0])});
}
function lathe(p,m,levels,segments=56,rows=32,fold=()=>0){
 return surface(p,m,segments,rows,(u,t)=>{const a=tau*u,h=levels[0][0]+t*(levels.at(-1)[0]-levels[0][0]);
  const [w,d,z]=profile(levels,h),f=fold(a,t);return [(w+f)*sin(a),h,(d+f)*cos(a)+z]});
}
const neck=joint('NeckJoint',root,0,1.29,0);
lathe(root,skin,[[1.20,.097,.092,.008],[1.27,.072,.072,.012],[1.35,.068,.079,.013],[1.4,.087,.089,.016]]);
// Height sections taper through the jaw. The bridge, nostrils, philtrum and sockets belong to the face surface.
const headShape=[[.046,.008,.012,.040],[.061,.075,.086,.042],[.095,.129,.136,.028],[.151,.176,.164,.018],[.215,.200,.178,.010],[.283,.204,.181,.003],[.352,.202,.178,-.002],[.421,.187,.166,-.006],[.462,.148,.139,-.011],[.488,.087,.094,-.012],[.500,.002,.003,-.014]];
const gauss=(x,y,wx,wy)=>exp(-x*x/(wx*wx)-y*y/(wy*wy));
function relief(x,y){
 return .036*gauss(x,y-.221,.026,.077)+.059*gauss(x,y-.172,.034,.024)+.017*gauss(abs(x)-.029,y-.169,.012,.015)
  -.018*gauss(abs(x)-.088,y-.251,.055,.031)+.018*gauss(abs(x)-.116,y-.193,.055,.036)
  +.012*gauss(abs(x)-.086,y-.292,.043,.020)+.009*gauss(x,y-.116,.063,.025);
}
function faceZ(x,y){const [w,d,z]=profile(headShape,y);return z+d*sqrt(Math.max(.001,1-(x/w)**2))+relief(x,y)}
surface(neck,face,120,75,(u,t)=>{
 const a=(u-.5)*tau,y=.046+.454*t,[w,d,z]=profile(headShape,y),x=w*sin(a),front=clamp(cos(a)*4,0,1);
 const tint=C('#f6c7ac').lerp(C('#e09883'),front*.58*gauss(abs(x)-.112,y-.195,.048,.035));
 tint.lerp(C('#db9585'),front*.50*gauss(x,y-.17,.031,.019));tint.lerp(C('#d69e89'),.23*(1-front));
 return [x,y,z+d*cos(a)+front*relief(x,y),tint];
});
for(const side of [-1,1]){
 oval(neck,skin,.194*side,.212,-.001,.033,.054,.029,-side*.18);
 oval(neck,lips,.207*side,.215,.018,.013,.026,.009);
 const cx=.084*side,cy=.251,w=.047;
 function lid(u,upper){const x=cx+w*u;const shape=pow(Math.max(0,1-u*u),.76);
  return [x,cy+(upper?.024:-.017)*shape+.005*side*u,faceZ(x,cy)+.006+.010*(1-u*u)]}
 surface(neck,eyeWhite,30,8,(t,k)=>{const u=t*2-1,l=lid(u,false),h=lid(u,true);return [l[0],l[1]+k*(h[1]-l[1]),l[2]+.005*sin(k*pi)*(1-u*u)]});
 const ix=cx+.002,iy=cy+.002;
 // The iris follows the eye surface and is clipped by both lids.
 surface(neck,iris,52,12,(u,t)=>{const a=u*tau,r=t*.0188,x=ix+sin(a)*r;
  const y=clamp(iy+cos(a)*r,lid((x-cx)/w,false)[1]+.0003,lid((x-cx)/w,true)[1]-.0003);
  const col=t<.43?C('#322b2a'):C('#715239').lerp(C('#9d774b'),.26+.24*sin(21*a)+.16*cos(13*a+t*2));
  if(t>.86)col.lerp(C('#4f3b30'),(t-.86)/.14);return [x,y,faceZ(x,cy)+.025-.002*t*t,col];
 });
 oval(neck,glint,ix-.005,iy+.006,faceZ(ix-.005,cy)+.026,.0044,.0047,.0016);
 for(const top of [false,true]){const pts=Array.from({length:15},(_,i)=>{const q=lid(-1+i/7,top);q[2]+=.001;return q});stroke(neck,top?brow:lips,pts,top?.0029:.0015)}
 surface(neck,brow,24,3,(u,t)=>{const x=side*(.039+.097*u),y=.290+.015*sin(pi*u)+.005*(1-u)+(.003+.005*sin(pi*u))*(t-.5)*2;return [x,y,faceZ(x,y)+.003]});
 oval(neck,crease,side*.018,.164,faceZ(side*.018,.164)+.0007,.006,.0028,.0016,side*.22);
}
// Two gently curved lips, with a short asymmetrical smile.
for(const top of [false,true])surface(neck,lips,44,7,(u,t)=>{
 const q=2*u-1,x=.051*q,smile=.116+.010*q*q+.002*q,envelope=1-q*q;
 const h=top?(.006+.005*exp(-((abs(q)-.31)**2)/.052))*envelope:-.009*envelope;
 const y=smile+h*t;return [x,y,faceZ(x,y)+.001+.0035*envelope*sin(pi*t)]});
stroke(neck,crease,Array.from({length:13},(_,i)=>{const q=i/6-1,x=.05*q,y=.116+.010*q*q+.002*q;return [x,y,faceZ(x,y)+.002]}),.0013);
// Asymmetric part and overlapping combed sections. Painted strands follow each mesh's direction.
function hairTint(u,t,k){const edge=sin(pi*u);return C('#773f2c').lerp(C('#bc7948'),clamp(.40*edge+.15*sin(15*pi*u)+.08*cos(27*pi*u+t)+.11*sin(k*1.52)+.12*(1-t),0,1))}
function scalp(a,t){const end=1.49+.92*(1-cos(a))/2+.34*sin(a)**2+.040*sin(3*a);
 const ph=.012+t*end;return [.215*sin(ph)*sin(a),.261+.259*cos(ph),-.012+.196*sin(ph)*cos(a)];}
surface(neck,hair,100,42,(u,t)=>{const a=(u-.5)*tau;return [...scalp(a,t),hairTint((u*30)%1,t,5)]},true);
function lock(points,widths,thick,k){
 const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)));
 surface(neck,hair,12,35,(u,t)=>{const c=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
  const outward=v(c.x/.21,(c.y-.25)*.9,c.z/.20).normalize(),across=v(0,0,0).crossVectors(tangent,outward).normalize();
  const normal=v(0,0,0).crossVectors(across,tangent).normalize(),f=t*(widths.length-1),j=Math.min(widths.length-2,Math.floor(f));
  const width=widths[j]+(widths[j+1]-widths[j])*(f-j);c.addScaledVector(across,(u-.5)*2*width);
  c.addScaledVector(normal,thick*sin(pi*u)*sin(pi*clamp(t,.02,.98))**.4);return [c.x,c.y,c.z,hairTint(u,t,k)]});
}
for(const side of [-1,1])for(let j=0;j<13;j++){
 const t=j/12,a=side*(.34+t*2.76);
 const end=[(.205+.016*sin(j*2))*sin(a),.111+.048*cos(j*1.4)+.055*cos(a),-.012+.181*cos(a)];
 const p0=[-.041+.021*t,.506-.035*t,-.070+.135*(1-t)];
 const p1=scalp(a*.65,.43),p2=scalp(a*.87,.75),p3=scalp(a,.95);
 // Sweep fringe away from the brows; long locks finish behind the ears.
 if(t<.29){p3[1]+=.047*(1-t/.29);end[0]=side*(.164+.039*t);end[1]=.255+.092*(1-t/.29);end[2]=.119-.055*t}
 lock([p0,p1,p2,p3,end],[.006,.026+.01*t,.036,.026,.001],.017,side*13+j);
}
for(const side of [-1,1])for(let j=0;j<4;j++){
 const a=side*(1.10+.20*j);
 lock([scalp(a,.71),scalp(a,1),[side*(.20+.008*j),.135,-.015-.040*j],[side*(.22-.008*j),.080+.015*j,-.05-.033*j],[side*(.206-.012*j),.045+.023*j,-.088-.036*j]],[.012,.032,.027,.022,.001],.014,41+j);
}
function bow(parent,x,y,z,size,material){
 const o=joint('Ribbon',parent,x,y,z);
 for(const side of [-1,1]){
  surface(o,material,30,10,(u,t)=>{const width=.013+.047*sin(pi*u)**.64;return [side*size*(.008+.135*sin(u*pi/2)),size*(.047*sin(pi*u*.85)+(t-.5)*2*width),size*(-.009-.044*sin(pi*u)-.024*cos(t*tau)*sin(pi*u))]});
  surface(o,material,12,25,(t,u)=>[side*size*(.023+.034*u+.016*sin(pi*u))+(t-.5)*.043*size,size*(-.024-.116*u+(u**6)*.018*abs(t-.5)*2),size*(-.009-.027*sin(pi*u)+.023*u)]);
 }
 oval(o,material,0,.003,0,.026*size,.025*size,.023*size,-.18);
}
bow(neck,0,.153,-.203,.89,sash);
// Underblouse, fitted bodice and the gathered skirt have different volume and cloth weight.
lathe(root,blouse,[[.88,.132,.103,0],[1.02,.155,.111,0],[1.15,.182,.129,.004],[1.22,.178,.119,0],[1.26,.125,.092,.006],[1.285,.080,.069,.003]]);
lathe(root,check,[[.862,.141,.108,0],[.92,.148,.111,.001],[1.02,.159,.117,.003],[1.097,.174,.127,.006],[1.14,.166,.123,.002]],64,30);
for(const side of [-1,1]){
 // A strap goes over each shoulder and joins the back of the bib.
 surface(root,check,8,34,(u,t)=>{const a=pi*t;return [side*(.119+.017*sin(a))+.040*(u-.5),1.113+.143*sin(a),.111*cos(a)]});
 surface(root,lace,28,8,(u,t)=>{const a=side*(.03+u*1.48),r=.071+.046*sin(pi*u)**.6*t;return [r*sin(a),1.28-.040*t-.010*sin(a)**2,.012+r*.98*cos(a)]});
 oval(root,button,side*.123,1.12,.107,.010,.010,.004);
}
const skirt=joint('SkirtJoint',root,0,.899,0);
function skirtPt(u,t){const a=u*tau,p=.36*sin(3*a)+.21*sin(5*a+.3),fold=cos(13*a+p+.53*t)+.33*cos(7*a-.9*t);
 const r=.146+.157*pow(1-t,.84)+(.007+.014*(1-t))*fold;
 return [r*sin(a),-.481+.482*t+(.011*cos(7*a)+.006*sin(13*a))*(1-t),r*.81*cos(a)-.014*(1-t),a]};
surface(skirt,check,110,32,(u,t)=>skirtPt(u,t).slice(0,3));
for(const [height,m,width] of [[.028,blue,.010],[.060,lace,.007]])surface(skirt,m,110,2,(u,t)=>{let [x,y,z]=skirtPt(u,height+width*t);return [x*1.006,y,z*1.006]});
lathe(root,blue,[[.893,.157,.123,.001],[.916,.157,.120,.001],[.929,.154,.118,.001]],60,4);
bow(root,0,.914,-.125,1.02,check);
for(const side of [-1,1]){
 const id=side===1?'L':'R',arm=joint('Arm'+id,root,.174*side,1.204,0);arm.rotation.z=side*.094;
 lathe(arm,blouse,[[-.142,.051,.050,.008],[-.113,.069,.068,.008],[-.065,.078,.077,0],[-.018,.074,.070,0],[.023,.050,.048,0],[.035,.011,.011,0]],46,24,(a,t)=>.0035*cos(a*10)*sin(pi*t));
 lathe(arm,lace,[[-.156,.052,.051,.007],[-.131,.056,.054,.006]],36,5);
 lathe(arm,skin,[[-.350,.031,.029,.031],[-.299,.038,.037,.021],[-.235,.046,.043,.005],[-.197,.045,.045,-.006],[-.143,.049,.048,.006]],34,23);
 oval(arm,skin,0,-.375,.034,.037,.050,.025,-side*.06);
 for(let f=0;f<4;f++)oval(arm,skin,(f-1.45)*.014,-.410+abs(f-1)*.004,.039,.0085,.021-.003*abs(f-1),.011);
 oval(arm,skin,-side*.031,-.379,.047,.012,.026,.014,-side*.34);
 const hip=joint('Hip'+id,root,side*.099,.77,0),knee=joint('Knee'+id,hip,0,-.364,0);
 lathe(hip,skin,[[-.388,.050,.047,.008],[-.326,.061,.056,.007],[-.20,.071,.065,-.001],[0,.082,.073,0]]);
 lathe(knee,sock,[[-.34,.039,.040,-.006],[-.26,.040,.042,-.010],[-.147,.056,.055,-.018],[-.073,.058,.056,-.009],[-.018,.049,.048,.005],[.018,.050,.050,.008]]);
 for(const y of [-.051,-.045])lathe(knee,blouse,[[y,.055,.055,.001],[y+.003,.055,.055,.001]],36,2);
 const ankle=joint('Ankle'+id,knee,0,-.316,0);
 const shoeLevels=[[-.087,.058,.105,.030],[-.082,.064,.113,.034],[-.073,.066,.115,.035],[-.052,.066,.113,.034],[-.034,.060,.101,.029],[-.019,.048,.073,.008],[.015,.043,.048,-.009]];
 lathe(ankle,shoe,shoeLevels,52,24);
 lathe(ankle,sole,[[-.089,.060,.109,.034],[-.080,.066,.115,.034],[-.074,.066,.114,.035]],52,5);
 stroke(ankle,shoe,[[-.051,-.029,.038],[-.035,-.012,.043],[0,-.003,.044],[.032,-.014,.043],[.052,-.030,.038]],.006);
 oval(ankle,button,side*.052,-.024,.037,.006,.006,.004);
}
// Merge static surfaces under each moving joint. Keeping articulated nodes separate also makes the GLB reusable.
root.updateMatrixWorld(true);
const groups=[];root.traverse(o=>{if(o.isGroup)groups.push(o)});
for(const g of groups){
 const buckets=new Map();
 for(const m of [...g.children]){if(!m.isMesh)continue;
  m.updateMatrix();const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);
  if(!buckets.has(m.material))buckets.set(m.material,[]);buckets.get(m.material).push(geo);g.remove(m);
 }
 for(const [mat,geos] of buckets){const merged=mergeGeometries(geos,false);part(g,mergeVertices(merged,1e-6),mat)}
}
// Small periodic gingham tile in sRGB. Physical repeats are assigned per pattern piece.
function crc(bytes){let a=-1;for(const b of bytes){a^=b;for(let i=0;i<8;i++)a=(a>>>1)^((a&1)?0xedb88320:0)}return (a^-1)>>>0}
function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(tag,bytes){const body=Buffer.concat([Buffer.from(tag),bytes]);return Buffer.concat([u32(bytes.length),body,u32(crc(body))])}
const size=128,scan=Buffer.alloc(size*(size*3+1)),palette=[[229,222,198],[149,179,187],[77,120,149]];
for(let y=0;y<size;y++)for(let x=0;x<size;x++){const col=palette[(x>>5)%2+(y>>5)%2],f=1+.024*cos(x*pi)+.015*sin(y*pi/2)+.012*cos((x+y)*pi/4);for(let c=0;c<3;c++)scan[y*(size*3+1)+1+x*3+c]=Math.min(255,Math.round(col[c]*f))}
const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(size),u32(size),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]);
root.traverse(o=>{if(o.material!==check)return;const uv=o.geometry.attributes.uv;const repeats=o.parent===skirt?[12,4.5]:o.parent===root?[6,2.4]:[1.6,.8];
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*repeats[0],uv.getY(i)*repeats[1]);});
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}};
const buf=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true}));
const jsonBytes=buf.readUInt32LE(12),doc=JSON.parse(buf.subarray(20,20+jsonBytes).toString());
const binary=buf.subarray(28+jsonBytes),textureIndex=doc.bufferViews.length;
doc.bufferViews.push({buffer:0,byteOffset:binary.length,byteLength:png.length});doc.images=[{bufferView:textureIndex,mimeType:'image/png'}];
doc.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];doc.textures=[{sampler:0,source:0}];doc.materials.find(m=>m.name===check.name).pbrMetallicRoughness.baseColorTexture={index:0};
const pad=(b,n)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,n)]);
const bin=pad(Buffer.concat([binary,png]),0);doc.buffers[0].byteLength=bin.length;
const json=pad(Buffer.from(JSON.stringify(doc)),32),header=Buffer.alloc(12);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);
function section(bytes,type){const h=Buffer.alloc(8);h.writeUInt32LE(bytes.length);h.write(type,4,'latin1');return Buffer.concat([h,bytes])}
const file=Buffer.concat([header,section(json,'JSON'),section(bin,'BIN\0')]);
fs.writeFileSync(new URL('../../多萝西建模参考/造型试作.glb',import.meta.url),file);
console.log('Dorothy GLB',file.length,'bytes,',doc.meshes.length,'mesh groups');
