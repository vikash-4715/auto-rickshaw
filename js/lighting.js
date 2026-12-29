/* Bazaar Drift: Night sky, shared materials and lights. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── night HDRI ───────────────────────── */
const MOON=V3(.24,.40,.9).normalize();
const SKY=/*glsl*/`
uniform sampler2D uNoise;uniform vec3 uMoon;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 nightSky(vec3 d,float stars){
  float y=max(d.y,0.),m=max(dot(d,uMoon),0.);
  vec3 c=mix(vec3(.075,.10,.20),vec3(.008,.017,.055),pow(y,.45));
  c+=vec3(.16,.075,.03)*exp(-y*7.);
  c+=vec3(.20,.30,.55)*(pow(m,8.)*.12+pow(m,90.)*.45);
  vec2 q=d.xz/(y+.16);
  float n=texture2D(uNoise,q*.045).r*.62+texture2D(uNoise,q*.13+.3).b*.38;
  float cl=smoothstep(.44,.68,n)*smoothstep(.02,.22,d.y);
  vec3 g=floor(d*170.);float s=h31(g);
  c+=stars*step(.9955,s)*smoothstep(.34,.06,length(fract(d*170.)-.5))*(.5+3.*fract(s*913.))*vec3(.8,.9,1.)*smoothstep(.05,.3,d.y);
  float disc=smoothstep(.99935,.9995,m);
  vec2 mp=(d-uMoon*m).xy*26.;
  c=mix(c,vec3(1.9,2.1,2.4)*(.25+1.3*smoothstep(.25,.7,texture2D(uNoise,mp*.3+.2).r)),disc);
  vec3 cc=mix(vec3(.025,.035,.075),vec3(.35,.45,.7),pow(m,14.));
  return mix(c,cc,cl*.72*(1.-disc*.55));
}`;
const skyU={uNoise:{value:noiseTex},uMoon:{value:MOON}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(240,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vD;'+SKY+'void main(){gl_FragColor=vec4(nightSky(normalize(vD),1.),1.);}'}));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

const fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),fsScene=new THREE.Scene();
const fsGeo=new THREE.BufferGeometry();fsGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const fsMesh=new THREE.Mesh(fsGeo);fsMesh.frustumCulled=false;fsScene.add(fsMesh);
const FSV='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const fsMat=(uniforms,fragmentShader)=>new THREE.ShaderMaterial({uniforms,vertexShader:FSV,fragmentShader:'varying vec2 vUv;'+fragmentShader,depthTest:false,depthWrite:false});
function pass(mat,target){fsMesh.material=mat;renderer.setRenderTarget(target);renderer.render(fsScene,fsCam)}
const RT=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,...o});
{ // render the sky to a float panorama, add far bazaar lights, and prefilter it for image-based lighting
  const rt=RT(1024,512);rt.texture.mapping=THREE.EquirectangularReflectionMapping;
  pass(fsMat(skyU,SKY+`void main(){float a=(vUv.x-.5)*6.2831853,b=(vUv.y-.5)*3.1415927;vec3 d=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));
    vec3 c=nightSky(d,0.);if(d.y<0.)c=vec3(.03,.03,.045);
    for(int i=0;i<26;i++){float f=float(i),x=fract(f*.618+.07),y=.51+.13*fract(f*.379);vec2 q=(vUv-vec2(x,y))*vec2(2.,1.);q.x-=2.*floor(q.x/2.+.5);
      vec3 k=i%4==0?vec3(1.,.12,.35):i%4==1?vec3(.1,.75,1.):vec3(1.,.55,.18);c+=k*3.2*exp(-dot(q,q)*3200.);}
    gl_FragColor=vec4(c,1.);}`),rt);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(rt.texture).texture;scene.environmentIntensity=.95;pm.dispose();rt.dispose();
}

/* ───────────────────────── shared material patch ─────────────────────────
   Every lamp, stall and neon sign is painted into one top-down light map, so the
   whole bazaar gets coloured local light without hundreds of real lights. */
const LS=PHONE?1024:2048,lightC=canvas(LS,LS,(g,S)=>{g.fillStyle='#05060a';g.fillRect(0,0,S,S);g.globalCompositeOperation='lighter'}),lg=lightC.getContext('2d');
const mapX=x=>((x-LCX)/LW+.5)*LS,mapZ=z=>((z-LCZ)/LW+.5)*LS;
function glow(x,z,r,col,a){const X=mapX(x),Y=mapZ(z),R=r/LW*LS,g=lg.createRadialGradient(X,Y,0,X,Y,R);const c=C(col).getStyle(THREE.SRGBColorSpace).replace('rgb(','').replace(')','');
  g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(.35,`rgba(${c},${a*.42})`);g.addColorStop(1,`rgba(${c},0)`);lg.fillStyle=g;lg.fillRect(X-R,Y-R,2*R,2*R)}
const lightTex=new THREE.CanvasTexture(lightC);lightTex.flipY=false;
const G={uLight:{value:lightTex},uNoise:{value:noiseTex},uTime:{value:0},uCar:{value:V3(0,0,0)},uTail:{value:V3(0,0,0)},uBrake:{value:.4},uCheer:{value:0}};
function patch(mat,key,m={}){
  mat.customProgramCacheKey=()=>'bz'+key;
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,G,m.uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vW;varying vec3 vO;uniform float uTime;uniform vec3 uCar;uniform float uCheer;${m.vp||''}`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(m.v||''))
      .replace('#include <project_vertex>',`vO=position;vec4 bzW=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      bzW=instanceMatrix*bzW;
      #endif
      vW=(modelMatrix*bzW).xyz;
      #include <project_vertex>`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vW;varying vec3 vO;uniform float uTime;uniform sampler2D uLight,uNoise;uniform vec3 uTail;uniform float uBrake;
      vec3 bazaar(vec3 w,vec3 n){vec3 l=texture2D(uLight,(w.xz+n.xz*1.4)/${LW}.+${LOFF}).rgb;l*=.35+l*1.1;
        l*=exp(-max(w.y-4.5,0.)*.15)*(.72+.28*abs(n.y));
        vec3 t=w-uTail;l+=vec3(1.,.05,.03)*uBrake*.55/(1.+dot(t,t)*1.6);return l*5.5;}
      ${m.fp||''}`)
      .replace('#include <map_fragment>','#include <map_fragment>\n'+(m.map||''))
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(m.rough||''))
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(m.norm||''))
      .replace('#include <lights_fragment_end>',`vec3 bzN=inverseTransformDirection(normal,viewMatrix);irradiance+=bazaar(vW,bzN);${m.light||''}
      #include <lights_fragment_end>`)
      .replace('#include <opaque_fragment>',(m.out||'')+'\n#include <opaque_fragment>')};
  return mat}
const std=(key,o,m)=>patch(new THREE.MeshStandardMaterial(o),key,m);

/* ───────────────────────── lights ───────────────────────── */
const moonL=new THREE.DirectionalLight(0x8fb0ff,1.5);moonL.castShadow=true;moonL.shadow.mapSize.set(PHONE?1024:2048,PHONE?1024:2048);
Object.assign(moonL.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:5,far:150});moonL.shadow.bias=-.0004;moonL.shadow.normalBias=.04;moonL.shadow.radius=4;
scene.add(moonL,moonL.target);const moonDir=V3(.45,.8,.42).normalize();
const beam=new THREE.SpotLight(0xffe2b0,520,70,.5,.75,1.65);scene.add(beam,beam.target);
