/* Bazaar Drift: Crates, smoke, rain, reflections, fog beams, bloom, motion blur. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── crates to knock over ───────────────────────── */
const crateSpots=[];for(let k=0;k<4;k++)for(const[a,b]of[[7,50],[-7,66],[14,22],[24,-9],[88,30],[98,-34],[89,-62]])for(let i=0;i<3;i++){const[x,z]=rot(k,a+(i%2)*.62,b+i*.5);crateSpots.push([x,z])}
for(const[x,z]of[[135,-7],[183,-30],[298,40],[225,-58],[262,5],[6,150],[4,240],[85,300],[155,232],[200,205],[245,320],[234,130]])for(let i=0;i<3;i++)crateSpots.push([x+(i%2)*.62,z+i*.5]);
const crates=crateSpots.map(([x,z])=>({x0:x,z0:z,p:V3(x,.3,z),v:V3(0,0,0),r:new THREE.Euler(0,rnd(1),0),w:V3(0,0,0),live:false}));
const crateMesh=instanced(join([Box(.5,.5,.5),...[-1,1].flatMap(s=>[T(Box(.56,.07,.56),0,s*.23,0),T(Box(.07,.5,.56),s*.245,0,0),T(Box(.56,.5,.07),0,0,s*.245)])]),std('plain',{color:0xffffff,roughness:.8}),crates.map(()=>({m:mtx(0,0,0),c:C('#a8743c').multiplyScalar(rnd(.7,1.2))})),0,true,true);
const cm=new THREE.Matrix4(),cq=new THREE.Quaternion(),c1=V3(1,1,1);
function drawCrate(i){const c=crates[i];crateMesh.setMatrixAt(i,cm.compose(c.p,cq.setFromEuler(c.r),c1));crateMesh.instanceMatrix.needsUpdate=true}
function resetCrates(){crates.forEach((c,i)=>{c.p.set(c.x0,.29,c.z0);c.v.set(0,0,0);c.r.set(0,i*.7%1.5,0);c.live=false;c.hit=false;drawCrate(i)})}

/* ───────────────────────── particles: tyre smoke, rain, skid marks ───────────────────────── */
const NS=PHONE?150:300,smoke={i:0,p:new Float32Array(NS*3),d:new Float32Array(NS*4),v:new Float32Array(NS*3),life:new Float32Array(NS),max:new Float32Array(NS).fill(1),kind:new Float32Array(NS)};
const smokeG=new THREE.BufferGeometry();smokeG.setAttribute('position',new THREE.BufferAttribute(smoke.p,3).setUsage(THREE.DynamicDrawUsage));smokeG.setAttribute('aD',new THREE.BufferAttribute(smoke.d,4).setUsage(THREE.DynamicDrawUsage));
const smokeU={...G,uPx:{value:800}};
const smokeP=new THREE.Points(smokeG,new THREE.ShaderMaterial({uniforms:smokeU,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 aD;uniform float uPx,uBrake;uniform sampler2D uLight;uniform vec3 uTail;varying vec3 vC;varying vec4 vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aD.x*uPx/-m.z,420.);
    vec3 l=texture2D(uLight,position.xz/${LW}.+${LOFF}).rgb,t=position-uTail;vC=vec3(.10,.13,.20)+l*.55+vec3(1.,.09,.05)*uBrake*.5/(1.+dot(t,t)*1.3);vA=vec4(aD.y*smoothstep(.6,2.2,-m.z),aD.z,position.y,aD.x);}`,
  fragmentShader:`uniform sampler2D uNoise;varying vec3 vC;varying vec4 vA;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vA.y),s=sin(vA.y);vec2 r=mat2(c,-s,s,c)*q;float d=length(q)*2.,n=texture2D(uNoise,r*.42+vA.y*.1).r;
    float a=smoothstep(1.,.15,d+(.5-n)*1.1)*vA.x*smoothstep(-.02,.45,vA.z-q.y*vA.w);if(a<.004)discard;gl_FragColor=vec4(vC*(.75+n*.6),a);}`}));
smokeP.frustumCulled=false;smokeP.layers.set(1);smokeP.renderOrder=5;scene.add(smokeP);
function puff(x,y,z,vx,vy,vz,life,kind){const i=smoke.i=(smoke.i+1)%NS;smoke.p.set([x,y,z],i*3);smoke.v.set([vx,vy,vz],i*3);smoke.life[i]=smoke.max[i]=life;smoke.kind[i]=kind;smoke.d[i*4+2]=Math.random()*6.28}
function stepSmoke(dt){for(let i=0;i<NS;i++){const L=smoke.life[i];if(L<=0){smoke.d[i*4+1]=0;continue}smoke.life[i]=L-dt;const t=1-L/smoke.max[i],k=smoke.kind[i],f=exp(-1.8*dt);
    for(let a=0;a<3;a++){smoke.p[i*3+a]+=smoke.v[i*3+a]*dt;smoke.v[i*3+a]*=f}smoke.v[i*3+1]+=(k?-3:.5)*dt;smoke.d[i*4]=k?.35+t*1.1:.55+t*3.1;smoke.d[i*4+1]=(k?.22:.42)*min(1,t*9)*pow(1-t,1.4)*(L>0?1:0);smoke.d[i*4+2]+=dt*.5}
  smokeG.attributes.position.needsUpdate=smokeG.attributes.aD.needsUpdate=true}
const NR=PHONE?1300:3800,rainP=new Float32Array(NR*6),rainE=new Float32Array(NR*2);for(let i=0;i<NR;i++){const x=rnd(),y=rnd(),z=rnd();rainP.set([x,y,z,x,y,z],i*6);rainE[i*2+1]=1}
const rainG=new THREE.BufferGeometry();rainG.setAttribute('position',new THREE.BufferAttribute(rainP,3));rainG.setAttribute('aE',new THREE.BufferAttribute(rainE,1));
const lampU={uL0:{value:V3(0,0,0)},uL1:{value:V3(0,0,0)},uLD:{value:V3(0,0,1)}};
const rain=new THREE.LineSegments(rainG,new THREE.ShaderMaterial({uniforms:{...G,...lampU,uVel:{value:V3(0,0,0)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending, // falls entirely on the GPU, wrapped round the camera
  vertexShader:`attribute float aE;uniform float uTime;uniform sampler2D uLight;uniform vec3 uL0,uLD;varying vec4 vC;void main(){vec3 B=vec3(34.,15.,34.),v=vec3(1.6,-15.-4.*fract(position.x*37.),.8);
    vec3 p=mod(position*B+v*uTime-cameraPosition,B)-B*.5+cameraPosition;p.y=p.y-cameraPosition.y+6.;p+=v*aE*.028;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
    vec3 l=texture2D(uLight,p.xz/${LW}.+${LOFF}).rgb,q=p-uL0;float d=length(q),c=smoothstep(.86,.97,dot(q/d,uLD))/(1.+d*d*.012);
    vC=vec4(vec3(.16,.21,.32)+l*.35+vec3(1.,.85,.6)*c*1.5,(.10+.22*c)*smoothstep(.8,3.,-m.z)*step(0.,p.y));}`,
  fragmentShader:'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,vC.a);}'}));
rain.frustumCulled=false;rain.layers.set(1);rain.renderOrder=6;scene.add(rain);
const NK=700,skP=new Float32Array(NK*18),skA=new Float32Array(NK*6),skG=new THREE.BufferGeometry();skG.setAttribute('position',new THREE.BufferAttribute(skP,3));skG.setAttribute('aA',new THREE.BufferAttribute(skA,1));let skI=0;const skL=[null,null];
const skid=new THREE.Mesh(skG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.DoubleSide,vertexShader:'attribute float aA;varying float a;void main(){a=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.004,.004,.005,a);}'}));skid.frustumCulled=false;skid.layers.set(1);scene.add(skid);
function mark(w,x,z,a){const o=skL[w];if(!a){skL[w]=null;return}if(!o){skL[w]={x,z,a:0};return}const dx=x-o.x,dz=z-o.z,l=hypot(dx,dz);if(l<.18)return;const nx=dz/l*.075,nz=-dx/l*.075,y=.012,px=o.nx??nx,pz=o.nz??nz;
  const A=[o.x-px,y,o.z-pz],B=[o.x+px,y,o.z+pz],D=[x-nx,y,z-nz],E=[x+nx,y,z+nz];skP.set([...A,...B,...E,...A,...E,...D],skI*18);skA.set([o.a,o.a,a,o.a,a,a],skI*6);skI=(skI+1)%NK;skG.attributes.position.needsUpdate=skG.attributes.aA.needsUpdate=true;skL[w]={x,z,a,nx,nz}}

/* ───────────────────────── post: reflections, headlight fog, bloom, motion blur ───────────────────────── */
let W=1,H=1,rtScene,rtMask,rtVol,rtMir,bloomD=[],bloomU=[],resScale=1;
const mirCam=new THREE.PerspectiveCamera(),NB=5;
const downM=fsMat({t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}},`uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(float x,float y){vec3 c=min(texture2D(t,vUv+vec2(x,y)*px).rgb,vec3(14.));if(first>.5){float b=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,b);c/=1.+b*.12;}return c;}
  void main(){vec3 c=s(0.,0.)*.25+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.))*.0625;gl_FragColor=vec4(c,1.);}`);
const upM=fsMat({t:{value:null},b:{value:null},px:{value:new THREE.Vector2()},k:{value:.8}},`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture2D(t,vUv+vec2(x,y)*px).rgb;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.*k,1.);}`);
const VP={uInv:{value:new THREE.Matrix4()},uPrev:{value:new THREE.Matrix4()},tDepth:{value:null}};
// light scattered toward the camera by thin fog inside the two headlight cones, marched against scene depth
const volM=fsMat({...VP,...lampU,uNoise:G.uNoise,uTime:G.uTime,uCam:{value:V3(0,0,0)}},`uniform sampler2D tDepth,uNoise;uniform mat4 uInv;uniform vec3 uL0,uL1,uLD,uCam;uniform float uTime;
  float cone(vec3 p,vec3 L){vec3 v=p-L;float d=length(v),c=dot(v/d,uLD);return (smoothstep(.955,.998,c)*.45+smoothstep(.985,.9995,c))*smoothstep(0.,.2,d)/(1.+d*.25+d*d*.055);}
  void main(){vec4 w=uInv*vec4(vUv*2.-1.,texture2D(tDepth,vUv).r*2.-1.,1.);vec3 r=w.xyz/w.w-uCam;float D=length(r);r/=D;float t0=1.5,t1=min(D,38.);if(t1<=t0){gl_FragColor=vec4(0.);return;}
    const int N=${PHONE?14:22};float st=(t1-t0)/float(N),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
    for(int i=0;i<N;i++){vec3 p=uCam+r*(t0+st*(float(i)+j));float f=texture2D(uNoise,p.xz*.045+vec2(uTime*.02,p.y*.12)).r;s+=(cone(p,uL0)+cone(p,uL1))*(.35+1.3*smoothstep(.3,.7,f))*exp(-max(p.y,0.)*.35);}
    gl_FragColor=vec4(vec3(1.,.83,.58)*s*st*.36,1.);}`);
const finalM=fsMat({...VP,tScene:{value:null},tBloom:{value:null},tVol:{value:null},tMask:{value:null},uVolOn:{value:1},uMB:{value:0},uPx:{value:new THREE.Vector2()},uTime:G.uTime},`uniform sampler2D tScene,tBloom,tVol,tDepth,tMask;uniform mat4 uInv,uPrev;uniform float uVolOn,uMB,uTime;uniform vec2 uPx;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
  void main(){vec3 c=texture2D(tScene,vUv).rgb;
    if(uMB>.001&&texture2D(tMask,vUv).r<.5){ // background only: the auto is masked out and never smears
      vec4 w=uInv*vec4(vUv*2.-1.,texture2D(tDepth,vUv).r*2.-1.,1.);w/=w.w;vec4 p=uPrev*w;vec2 v=(vUv-(p.xy/p.w*.5+.5))*uMB;float l=length(v);v*=min(1.,.034/max(l,1e-5));
      float j=ign(gl_FragCoord.xy)-.5,n=1.;for(int i=0;i<10;i++){vec2 u=vUv+v*((float(i)+.5+j)/10.-.5);float k=1.-step(.5,texture2D(tMask,u).r);c+=min(texture2D(tScene,u).rgb,vec3(20.))*k;n+=k;}c/=n;}
    if(uVolOn>.5){vec2 o=uPx*1.6;c+=(texture2D(tVol,vUv+o).rgb+texture2D(tVol,vUv-o).rgb+texture2D(tVol,vUv+vec2(o.x,-o.y)).rgb+texture2D(tVol,vUv+vec2(-o.x,o.y)).rgb)*.25;}
    c+=texture2D(tBloom,vUv).rgb*.30;
    vec2 q=vUv-.5;c*=1.-dot(q,q)*.75;c=aces(c*1.18);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.1);
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c+(ign(gl_FragCoord.xy)-.5)/200.,1.);}`);
const fx={on:true,mode:'auto',dropped:false};
/* The page can be turned a quarter on phones, so landscape works even when the phone's own rotation is locked. */
const view={w:1,h:1,turned:false};
function fitView(){const w=innerWidth||1,h=innerHeight||1,t=PHONE&&typeof save!=='undefined'&&!!save.view&&(save.view==='landscape')!==(w>h),b=document.body,s=b.style;view.turned=t;view.w=t?h:w;view.h=t?w:h;
  s.width=t?h+'px':'';s.height=t?w+'px':'';s.transform=t?`translateX(${w}px) rotate(90deg)`:'';b.classList.toggle('turned',t);{const l=typeof save!=='undefined'&&save.lefty;b.classList.toggle('lefty',l);$('side').textContent='Control pad: '+(l?'left':'right')}b.classList.toggle('narrow',view.w<=620);b.classList.toggle('mid',view.w<=900);b.classList.toggle('tall',view.h>=view.w);b.classList.toggle('short',view.h<=460);s.setProperty('--vw',view.w/100+'px');s.setProperty('--vh',view.h/100+'px')}
function resize(){fitView();const w=view.w,h=view.h,d=min(devicePixelRatio||1,PHONE?1.5:1.75)*resScale;renderer.setPixelRatio(1);W=max(2,round(w*d));H=max(2,round(h*d));renderer.setSize(W,H,false);
  [rtScene,rtMask,rtVol,rtMir,...bloomD,...bloomU].forEach(r=>{r?.depthTexture?.dispose();r?.dispose()});
  rtScene=RT(W,H,{depthBuffer:true,samples:PHONE?2:4,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)});
  rtMask=new THREE.WebGLRenderTarget(W>>1||1,H>>1||1,{depthBuffer:false});rtVol=RT(W>>1||1,H>>1||1);
  const mw=PHONE?512:1024;rtMir=RT(mw,max(2,round(mw*H/W/2)*2>mw*1.5?mw:round(mw*H/W)),{depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  bloomD=[];bloomU=[];for(let i=0,x=W>>1,y=H>>1;i<NB;i++,x>>=1,y>>=1){bloomD.push(RT(max(x,2),max(y,2)));if(i<NB-1)bloomU.push(RT(max(x,2),max(y,2)))}
  reflU.tRefl.value=rtMir.texture;VP.tDepth.value=rtScene.depthTexture;finalM.uniforms.tScene.value=rtScene.texture;finalM.uniforms.tVol.value=rtVol.texture;finalM.uniforms.tMask.value=rtMask.texture;finalM.uniforms.tBloom.value=bloomU[0].texture;finalM.uniforms.uPx.value.set(1/rtVol.width,1/rtVol.height);
  camera.aspect=w/h;baseFov=camera.aspect<1?clamp(2*Math.atan(Math.tan(.42)/camera.aspect)*180/PI,58,84):56}
let baseFov=56;addEventListener('resize',resize);

const plane=new THREE.Plane(),up=V3(0,1,0),mv=V3(0,0,0),mt=V3(0,0,0),mr=new THREE.Matrix4(),clip=new THREE.Vector4(),mq=new THREE.Vector4();
function renderMirror(){ // true planar reflection of the scene in the road plane y=0
  const p=camera.position;mirCam.position.set(p.x,-p.y,p.z);mr.extractRotation(camera.matrixWorld);mt.set(0,0,-1).applyMatrix4(mr).add(p);mt.y=-mt.y;mirCam.up.set(0,1,0).applyMatrix4(mr).reflect(up);mirCam.lookAt(mt);
  mirCam.far=camera.far;mirCam.updateMatrixWorld();mirCam.projectionMatrix.copy(camera.projectionMatrix);
  reflU.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
  plane.setFromNormalAndCoplanarPoint(up,mv.set(0,0,0)).applyMatrix4(mirCam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const e=mirCam.projectionMatrix.elements;mq.set((sign(clip.x)+e[8])/e[0],(sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(mq));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;mirCam.projectionMatrixInverse.copy(mirCam.projectionMatrix).invert();
  renderer.setRenderTarget(rtMir);renderer.render(scene,mirCam)}
const maskMat=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,side:THREE.DoubleSide}),maskScene=new THREE.Scene(),black=C('#000');
const vp=new THREE.Matrix4(),prevVP=new THREE.Matrix4();
function render(dt){
  camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);VP.uInv.value.copy(vp).invert();VP.uPrev.value.copy(prevVP);
  renderer.shadowMap.needsUpdate=true;reflU.uReflOn.value=fx.on?1:0;
  if(fx.on)renderMirror();
  renderer.setRenderTarget(rtScene);renderer.render(scene,camera);
  const mb=fx.on&&!CALM?smooth(11,20,car.speed)*.65*(1/60)/max(dt,1/144):0;finalM.uniforms.uMB.value=mb;
  if(mb>.001){maskScene.overrideMaterial=maskMat;maskScene.add(auto);renderer.setRenderTarget(rtMask);renderer.setClearColor(black,1);renderer.render(maskScene,camera);scene.add(auto)}
  finalM.uniforms.uVolOn.value=fx.on?1:0;if(fx.on){volM.uniforms.uCam.value.copy(camera.position);pass(volM,rtVol)}
  let src=rtScene;downM.uniforms.first.value=1;for(const d of bloomD){downM.uniforms.t.value=src.texture;downM.uniforms.px.value.set(1/src.width,1/src.height);pass(downM,d);src=d;downM.uniforms.first.value=0}
  for(let i=NB-2;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.px.value.set(1/src.width,1/src.height);upM.uniforms.b.value=bloomD[i].texture;pass(upM,bloomU[i]);src=bloomU[i]}
  pass(finalM,null);prevVP.copy(vp)}

/* Quality guard: if the frame rate stays low, headlight fog, reflections and motion blur go off together.
   If that is not enough, resolution steps down as well. */
let fSum=0,fN=0,fBad=0,warm0=0;
function guard(raw){if(fx.mode!=='auto'||raw>.3)return;warm0+=raw;if(warm0<3)return;fSum+=raw;fN++;if(fSum<1)return;const fps=fN/fSum;fSum=fN=0;fBad=fps<46?fBad+1:0;if(fBad<2)return;fBad=0;
  if(fx.on){fx.on=false;fx.dropped=true;toast('Effects lowered to keep the game smooth')}else if(resScale>.6){resScale*=.82;resize()}}
function setFx(mode){fx.mode=mode;fx.dropped=false;fx.on=mode!=='low';fBad=fSum=fN=0;warm0=1;if(resScale!==1){resScale=1;resize()}$('fx').textContent='Effects: '+mode}
