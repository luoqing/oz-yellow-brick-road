import * as T from 'three';
const pi=Math.PI, sin=Math.sin,cos=Math.cos;
const mats=new Map(),ball=new T.SphereGeometry(1,24,16);
function mat(color){
 if(mats.has(color))return mats.get(color);
 const m=new T.MeshStandardMaterial({color,roughness:.76});
 if(color==='#efb34c'||color==='#ffcd61'){m.metalness=.62;m.roughness=.28}
 if(['#47213f','#81254c','#174741','#34263e'].includes(color)){
  const a=new Uint8Array(128*128*4);
  for(let i=0;i<16384;i++){const v=188+Math.sin(i*134.23)*17+((i+(i>>7))%2)*36;a.set([v,v,v,255],4*i)}
  const tex=new T.DataTexture(a,128,128);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(6,3);tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;m.map=tex;m.side=T.DoubleSide;
 }
 mats.set(color,m);return m
}
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function joint(p,...xyz){return add(p,new T.Group(),...xyz)}
function mesh(p,geo,color,...xyz){const o=add(p,new T.Mesh(geo,mat(color)),...xyz);o.castShadow=o.receiveShadow=true;if(geo!==ball)o.userData.privateGeo=true;return o}
function egg(p,c,x,y,z,a,b,d){const o=mesh(p,ball,c,x,y,z);o.scale.set(a,b,d);return o}
function curve(p,c,r,points){
 const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
 return mesh(p,new T.TubeGeometry(path,Math.max(10,points.length*4),r,8,false),c)
}
// Profiles define height, radius, lateral bend and depth at each ring.
function fabric(p,c,rings,fold=0,count=12,wave=0){
 const pos=[],uv=[],idx=[],n=96;
 rings.forEach(([y,r,x=0,d=.86],i)=>{
  for(let j=0;j<=n;j++){
   const a=j*pi*2/n,s=r*(1+fold*cos(a*count+.6*y));
   pos.push(x+s*sin(a),y+wave*r*(sin(3*a+.7)+.45*cos(5*a)),s*d*cos(a));uv.push(j/n,i/(rings.length-1));
   const k=i*(n+1)+j;if(i&&j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1); 
  }
 });
 // Separate triangles keep the pleated hem readable from below.
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,c)
}
function clasp(p,y,z,w,h){
 const a=w/2,b=h/2;
 curve(p,'#efb34c',.008,[[-a,y,z],[-a,y+b,z],[0,y+b,z],[a,y+b,z],[a,y,z],[a,y-b,z],[0,y-b,z],[-a,y-b,z],[-a,y,z]])
}
export function westernWitch(p){
 const skin='#b6be71',hair='#d6c4ae',ink='#352033',gold='#efb34c',wine='#81254c',velvet='#47213f',pine='#174741';
 const root=joint(p),body=joint(root,0,.94,0),head=joint(body,0,.49,0);
 root.name='西方女巫';head.name='女巫的头';
 fabric(root,pine,[[.14,.42],[.17,.42],[.26,.398],[.54,.315],[.79,.234],[.9,.145],[.95,.112]],.066,18);
 for(let h of [.17,.202])fabric(root,gold,[[h,.425-(h-.17)*.24],[h+.012,.423-(h-.17)*.24]],.066,18);
 fabric(body,'#34263e',[[-.07,.145],[0,.116],[.16,.155],[.25,.19],[.3,.084]]);
 fabric(body,'#673f31',[[-.052,.145],[.005,.133]]);clasp(body,-.019,.128,.085,.053);
 egg(body,skin,0,.33,0,.065,.13,.062);
 fabric(body,wine,[[.12,.30],[.145,.31],[.235,.245],[.274,.175],[.31,.092],[.37,.13]],.053,12,.084);
 egg(body,gold,0,.24,.23,.047,.052,.02);egg(body,'#00a383',0,.24,.248,.033,.04,.016);
 egg(head,skin,0,0,0,.204,.212,.183);egg(head,skin,0,-.113,.063,.147,.111,.119);
 egg(head,hair,0,.04,-.06,.23,.214,.19);egg(head,hair,0,-.087,-.22,.122,.104,.115);
 const eyes=[],arm=joint(body,-.21,.174,0);
 for(const s of [-1,1]){
  const X=x=>s*x;
  const boot=egg(root,ink,X(.134),.095,.033,.066,.09,.117);boot.rotation.y=s*.21;
  curve(root,ink,.033,[[X(.136),.067,.073],[X(.166),.05,.163],[X(.194),.079,.201]]);
  egg(head,skin,X(.196),-.032,0,.078,.041,.045).rotation.z=s*.35;
  egg(head,'#d89768',X(.128),-.064,.14,.043,.023,.013).rotation.y=s*.56;
  const eye=joint(head,X(.081),.005,.164);eye.rotation.y=s*.34;eyes.push(eye);
  egg(eye,'#fff6df',0,0,0,.057,.046,.026);
  egg(eye,'#a2521a',X(-.012),0,.021,.028,.034,.012);
  egg(eye,'#29151b',X(-.012),0,.03,.019,.026,.008);
  egg(eye,'#fffffa',-.016,.013,.038,.008,.008,.004);
  curve(eye,ink,.006,[[X(-.052),.012,.01],[0,.046,.009],[X(.049),.023,.012],[X(.068),.034,.002]]);
  curve(head,ink,.009,[[X(.033),.066,.177],[X(.09),.111,.139],[X(.15),.088,.102]]);
  for(let k=0;k<3;k++)curve(head,[hair,'#ac9484','#f0ddc0'][k],[.029,.013,.008][k],[[X(.046+k*.022),.17,.117],[X(.157+k*.01),.121,.12],[X(.2+k*.009),.04,.097],[X(.176+k*.012),-.046,.11],[X(.222+k*.008),-.111,.108],[X(.175+k*.01),-.185,.137],[X(.2+k*.006),-.238,.142]]);
 }
 const nose=joint(head,0,-.018,.16);
 fabric(nose,skin,[[-.062,.006,0,1],[-.015,.036,0,1],[.052,.027,0,1],[.111,.004,0,1]]).rotation.x=1.98;
 const smile=joint(head,0,-.109,.181);root.userData.lip=egg(head,'#562334',0,-.113,.184,.055,.003,.009);
 curve(smile,'#622635',.006,[[-.094,.029,-.024],[-.048,.003,-.005],[.004,-.005,0],[.066,.011,-.009],[.101,.045,-.022]]);
 const hat=joint(head,0,.158,-.013);hat.rotation.z=-.075;
 fabric(hat,velvet,[[-.026,.22],[-.037,.36],[-.052,.461],[-.031,.474],[-.013,.458],[.02,.31],[.037,.218]],0,1,.14);
 fabric(hat,velvet,[[0,.24],[.102,.193],[.14,.186,-.006],[.155,.183,.006],[.294,.135,.04],[.365,.098,.11],[.413,.057,.197],[.435,.013,.245]],.025,8);
 curve(hat,velvet,.043,[[.149,.367,0],[.245,.394,0],[.321,.337,0],[.324,.295,0]]);
 curve(hat,velvet,.021,[[.326,.318,0],[.302,.254,0],[.247,.258,0],[.244,.294,0]]);
 fabric(hat,wine,[[.035,.234],[.104,.202]]);clasp(hat,.07,.195,.108,.079);
 curve(body,ink,.049,[[.16,.2,0],[.31,.113,.016],[.217,.006,.081]]);
 curve(body,wine,.061,[[.243,.039,.07],[.208,-.001,.09]]);
 egg(body,skin,.163,-.035,.102,.06,.04,.038);
 curve(arm,ink,.047,[[.075,.048,0],[-.086,-.035,.058],[-.116,.039,.144]]);
 curve(arm,wine,.061,[[-.111,.018,.135],[-.116,.07,.151]]);
 egg(arm,skin,-.116,.126,.155,.042,.069,.036);
 for(let i=0;i<3;i++)egg(arm,skin,-.149+.021*i,.16,.174,.014,.029,.016);
 curve(arm,skin,.014,[[-.092,.15,.157],[-.09,.216,.16],[-.104,.257,.155]]);
 root.userData.pose=(t,speaking,scared)=>{
  head.rotation.set(.04+.04*sin(2*t)-.23*scared,.13*sin(t*1.8),.068*sin(1.8*t));
  for(const eye of eyes)eye.scale.y=(sin(t*2.4)>.991?.08:1)+.17*scared;
  arm.rotation.z=.08+.16*sin(t*3.8)-.5*scared;smile.scale.y=1+.42*speaking;root.userData.lip.scale.y=.003+.036*speaking;
  body.rotation.x=-.16*scared;
 };
 return root
}
export function gingerCat(p){
 const root=joint(p),fur='#e77b27',dark='#8c3b1e',cream='#fff0ce',legs=[];
 const torso=joint(root,0,.39,0);
 egg(torso,fur,0,0,-.03,.19,.194,.395);egg(torso,cream,0,-.036,.208,.145,.18,.144);
 const head=joint(torso,0,.142,.32);egg(head,fur,0,0,0,.218,.184,.184);
 for(const s of [-1,1]){
  for(const b of [-1,1]){
   const leg=joint(root,.112*s,.38,b*.23);legs.push([leg,s*b]);
   egg(leg,fur,0,-.14,0,.069,.185,.08);egg(leg,cream,0,-.31,.02,.071,.07,.098);
  }
  const ear=joint(head,.139*s,.156,0);ear.rotation.z=-s*.32;
  mesh(ear,new T.ConeGeometry(.113,.24,4),dark);
  mesh(ear,new T.ConeGeometry(.073,.157,4),'#ef9a83',0,-.007,.044);
  egg(head,'#b3d363',s*.089,.024,.153,.048,.052,.029);egg(head,'#201821',s*.09,.025,.175,.02,.044,.014);
  egg(head,'white',s*.084,.044,.189,.009,.012,.008);
  egg(head,cream,s*.05,-.053,.173,.071,.049,.042);
  for(let j=0;j<3;j++)curve(head,cream,.003,[[s*.073,-.053,.196],[s*.151,-.046+j*.018,.204],[s*.265,-.08+j*.046,.17]]);
  for(let i=0;i<3;i++)curve(torso,dark,.017,[[0,.182,.12-.13*i],[s*.107,.143,.147-.13*i],[s*.18,.047,.11-.13*i]]);
  curve(head,dark,.012,[[s*.029,.172,.04],[s*.036,.13,.117],[s*.03,.099,.15]]);
 }
 egg(head,'#73352c',0,-.024,.21,.033,.022,.018);
 const tail=joint(torso,0,.015,-.34);
 curve(tail,fur,.052,[[0,0,0],[0,.062,-.166],[0,.295,-.26],[.012,.45,-.329],[.036,.49,-.45]]);
 curve(tail,cream,.053,[[.036,.49,-.45],[.043,.484,-.504],[.042,.455,-.546]]);
 egg(tail,cream,.042,.455,-.546,.053,.052,.052);
 root.userData.run=(t,moving)=>{for(const [leg,side] of legs)leg.rotation.x=side*.53*sin(t*14)*moving;torso.position.y=.39+.028*Math.abs(sin(t*14))*moving;tail.rotation.y=.39*sin(t*4);head.rotation.y=-.21*cos(t*3)};
 return root
}
