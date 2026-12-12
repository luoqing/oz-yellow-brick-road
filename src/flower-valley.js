import * as T from 'three';

const smooth=T.MathUtils.smoothstep;
export function valleyWeight(d){return smooth(d,282,298)*(1-smooth(d,362,379))}
export function valleyHeight(x,d,road){
 const verge=Math.abs(x-road), shoulder=smooth(verge,2,28);
 const rolls=2.5+.064*verge+2.4*Math.sin(d*.071+x*.086)+1.45*Math.sin(d*.133-x*.072);
 // The entrance sits on a rise overlooking the field. The rescue cart runs on the lower meadow.
 const overlook=3.6*(1-smooth(d,283,325));
 const farBank=1.3*Math.exp(-((d-351)**2)/130);
 return overlook+farBank+shoulder*rolls;
}
export function rescueMargin(x,d){
 // Low grass beside the two rescue stops leaves a clear sightline at child height.
 return Math.min(smooth(Math.hypot((x-1.75)/3.1,(d-333)/3.6),.64,1.12),smooth(Math.hypot((x+1.1)/4.8,(d-292.2)/4.1),.62,1.12),
                 smooth(Math.hypot((x+1.8)/5.65,(d-313)/5.4),.64,1.12));
}
export function flowering(x,d,road){
 const edge=Math.abs(x-road);
 const contour=edge*.36+.77*Math.sin(d*.115+x*.08)+1.6*Math.sin(d*.057-x*.095);
 const sweep=Math.sin(contour)+.34*Math.sin(2.19*contour+d*.13)+.17*Math.cos(x*.96-d*.71);
 return rescueMargin(x,d)*smooth(edge,1.28,2.34)*(.06+.94*smooth(sweep,-.47,.49));
}

// The same sowing pattern controls individual plants and the colour of the slope once
// the petals subtend less than a pixel. Nearby paths and gaps retain their soil and grass.
export function valleyGround(base,floorTexture,cliffTexture){
 const mat=base.clone();
 mat.onBeforeCompile=s=>{
  s.uniforms.forestSoil={value:floorTexture};s.uniforms.cliffStone={value:cliffTexture};
  s.vertexShader='attribute float forestLitter;varying float vLitter;attribute float floweringAmount; varying float vBloom; varying vec3 vFieldPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLitter=forestLitter;vBloom=floweringAmount;vFieldPoint=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform sampler2D forestSoil,cliffStone;varying float vLitter;varying float vBloom; varying vec3 vFieldPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float dist=length(cameraPosition-vFieldPoint);
   vec2 land=vMapUv;
   float bank=smoothstep(2.7,11.0,vFieldPoint.y);
   vec3 grazing=texture2D(map,mat2(.52,-.31,.31,.52)*land+.27).rgb;
   vec3 closeGrass=texture2D(map,land).rgb;
   float lightness=dot(closeGrass,vec3(.22,.64,.14));
   float pasture=.5+.25*sin(land.x*.64+land.y*.36+2.*sin(land.y*.45))+.19*cos(land.x*.26-land.y*.45);
   vec3 turf=mix(vec3(.166,.244,.110),vec3(.323,.376,.198),pasture);
   turf*=.75+.48*lightness+.33*dot(grazing,vec3(.22,.64,.14));
   float scatter=dot(grazing,vec3(.22,.64,.14));
   float blade=smoothstep(.022,.47,lightness+.22*scatter);
   vec3 sage=mix(vec3(.047,.092,.041),vec3(.334,.417,.138),blade);
   sage*=mix(vec3(.80,.95,1.08),vec3(1.05,1.01,.84),pasture);
   diffuseColor.rgb=mix(diffuseColor.rgb,sage,.61);
   diffuseColor.rgb=mix(diffuseColor.rgb,turf,bank*.79);
   // The river valley gradually changes to cooler, damp pasture at the banks.
   float gorge=smoothstep(198.,223.,land.y*4.)*(1.-smoothstep(277.,286.,land.y*4.));
   if(gorge>.001){
    float value=dot(diffuseColor.rgb,vec3(.24,.65,.11));
    vec3 grass=mix(vec3(.046,.091,.044),vec3(.27,.34,.145),smoothstep(.015,.35,value));
    vec3 sediment=mix(vec3(.124,.139,.102),vec3(.326,.317,.226),smoothstep(.05,.54,lightness));
    float shelf=1.-smoothstep(-.62,-.11,vFieldPoint.y+.07*(lightness-.22));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(grass,sediment,shelf),gorge*.71);
    vec3 slope=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
    float escarpment=1.-smoothstep(.52,.87,slope.y+.18*(scatter-.35));
    if(escarpment>.001){
     // Blend the samples after projection to avoid texture shearing on bends.
     float faceX=texture2D(cliffStone,vec2(land.y,vFieldPoint.y*.22)).g;
     float faceZ=texture2D(cliffStone,vec2(land.x,vFieldPoint.y*.22)).g;
     float schist=mix(faceZ,faceX,smoothstep(.24,.76,slope.x));
     vec3 slate=mix(vec3(.072,.101,.12),vec3(.42,.43,.38),smoothstep(.015,.37,schist));
     diffuseColor.rgb=mix(diffuseColor.rgb,slate,escarpment*gorge);
    }
   }
   if(vLitter>0.001){
    vec3 soil=texture2D(forestSoil,land*1.37).rgb;
    float litterMix=smoothstep(.12,.70,vLitter+.19*sin(land.y*4.9+sin(land.x*7.))+.16*(lightness-.4));
    diffuseColor.rgb=mix(diffuseColor.rgb,soil*1.07,litterMix*.87);
   }
   if(vBloom>.001){
    // Break up the edges of flower patches at two scales.
    vec2 sow=mat2(4.63,-3.14,3.14,4.63)*land;
    float head=texture2D(map,sow).g;
    float clump=texture2D(map,sow*.49+vec2(.31,.4)).r;
    float grain=clamp((head+.54*clump-.29)*2.3,-.6,.6);
    float cover=smoothstep(.24,.95,vBloom+grain*.35+(scatter-.32)*.45);
    float light=smoothstep(.08,.75,.43*pasture+.38*lightness+.47*head);
    vec3 crimson=mix(vec3(.32,.018,.012),vec3(.93,.105,.035),light);
    crimson*=.95+grain*.32;
    diffuseColor.rgb=mix(diffuseColor.rgb,crimson,cover*smoothstep(10.,31.,dist)*.82);
   }
  `);
 };
 return mat;
}

