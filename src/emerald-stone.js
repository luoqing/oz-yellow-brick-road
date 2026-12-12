import * as T from 'three';

// Cloudy inclusions and narrow mineral veins continue around every cut face.
export function polishedEmerald(glass=false){
 const mat=new T.MeshPhysicalMaterial({
  color:'#ffffff',roughness:glass?.17:.29,metalness:.065,clearcoat:1,
  clearcoatRoughness:.19,ior:1.58,envMapIntensity:1.5,flatShading:glass
 });
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vCut;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCut=position;');
  shader.fragmentShader=`varying vec3 vCut;
   float jadeHash(vec3 p){p=fract(p*.31831+vec3(.173,.391,.737));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float jadeNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(jadeHash(i),jadeHash(i+vec3(1,0,0)),f.x),mix(jadeHash(i+vec3(0,1,0)),jadeHash(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(jadeHash(i+vec3(0,0,1)),jadeHash(i+vec3(1,0,1)),f.x),mix(jadeHash(i+vec3(0,1,1)),jadeHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
   `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=vCut*vec3(1.8,.96,1.65);p.x+=p.y*.82;
    float cloud=.62*jadeNoise(p)+.26*jadeNoise(p*2.41)+.12*jadeNoise(p*5.17);
    float hair=jadeNoise(p*9.2);
    float seam=1.-smoothstep(.003,.031,abs(jadeNoise(p*1.74+2.6*cloud+.43*hair)-.49));
    vec3 gem=mix(vec3(.005,.044,.030),vec3(.052,.316,.188),smoothstep(.25,.74,cloud));
    diffuseColor.rgb=mix(gem,vec3(.38,.63,.37),.27*seam*smoothstep(.26,.62,cloud));
   `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float edge=1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.);edge*=edge;
    totalEmissiveRadiance+=diffuseColor.rgb*(${glass?'.62':'.072'}+.10*edge);
   `.replace('normalize(vNormal)','normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)))'));
 };
 mat.customProgramCacheKey=()=>glass?'emerald-window-3':'emerald-stone-3';
 return mat;
}
