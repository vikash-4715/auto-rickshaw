/* Bazaar Drift: Stop ring, guide arrow, camera and frame loop. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── stop ring, light column and guide arrow ───────────────────────── */
const markU={uC:{value:V3(0,1,0)},uTime:G.uTime},markM=f=>new THREE.ShaderMaterial({uniforms:markU,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uC;uniform float uTime;varying vec2 vU;varying vec3 vP;void main(){'+f+'}'});
const RING_R=6,ringG=new THREE.Group();ringG.visible=false;scene.add(ringG);
{const d=new THREE.Mesh(T(new THREE.CircleGeometry(RING_R,64),0,.035,0,-PI/2),markM(`float r=length(vP.xz)/${RING_R}.;float a=smoothstep(.86,.92,r)*step(r,.985)+.16+.35*smoothstep(.12,0.,abs(r-fract(uTime*.6)));gl_FragColor=vec4(uC*1.5,a*.8);`));
 const c=new THREE.Mesh(T(new THREE.CylinderGeometry(RING_R*.96,RING_R*.96,16,48,1,true),0,8,0),markM('float h=vU.y;gl_FragColor=vec4(uC,pow(1.-h,7.)*.34);'));
 const b=new THREE.Mesh(T(new THREE.CylinderGeometry(.13,.13,34,12,1,true),0,17,0),markM('gl_FragColor=vec4(uC*2.2,(1.-vU.y)*.75);'));d.renderOrder=c.renderOrder=b.renderOrder=4;ringG.add(d,c,b)}
const guide=new THREE.Group(),guideT=new THREE.Group(),guideM=new THREE.MeshBasicMaterial({fog:false});
{const s=new THREE.Shape();[[0,.62],[.46,.04],[.19,.04],[.19,-.46],[-.19,-.46],[-.19,.04],[-.46,.04]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new THREE.ExtrudeGeometry(s,{depth:.10,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3});g.rotateX(PI/2);
 const m=new THREE.Mesh(g,guideM);guideT.add(m);guideT.scale.setScalar(.8);guide.add(guideT);guide.position.y=2.35;guide.rotation.order='YXZ';guide.visible=false;auto.add(guide);guide.traverse(o=>o.layers.set(1))}
const GREEN=V3(.12,1,.42),ORANGE=V3(1,.36,.06);
function stepRide(dt){const s=stop(),d=dist(car,s);game.near=d<RING_R;if(game.aboard)game.trip+=car.speed*dt;
  if(game.hold>0){game.hold-=dt;if(game.hold<=0){game.hold=0;arrive();if(!game.on)return}}else if(game.near&&car.speed<6.5)game.hold=.75;
  if((aimT-=dt)<0)aim();const col=game.aboard?ORANGE:GREEN,q=stop();markU.uC.value.copy(col);ringG.position.set(q.x,0,q.z);guideM.color.setRGB(col.x*.75,col.y*.75,col.z*.75);
  let w=game.route[0];if(game.route.length>1&&dist(car,w)<9)w=game.route[1];const b=atan2(w.x-car.x,w.z-car.z)-camYaw;let e=b-guideT.rotation.y;e=atan2(sin(e),cos(e));guideT.rotation.y+=e*(1-exp(-9*dt));guide.rotation.set(-.95,camYaw-car.h,0);guide.position.y=2.35+.05*sin(G.uTime.value*4)}

/* ───────────────────────── frame loop ───────────────────────── */
const camP=V3(0,3,-82),camL=V3(0,1,-70),tmp=V3(0,0,0);let snap=true,camYaw=0,smokeAcc=0,clockT=0;
function update(dt){G.uTime.value+=dt;const I=game.on&&!(game.hold>0)?input():{steer:0,gas:0,back:0,drift:false};const braking=!I.gas&&!I.drift&&!(I.back&&car.vf<.5);if(!game.on&&car.speed<.6)car.vx=car.vz=0;
  let st;for(let i=0,n=max(1,Math.ceil(dt/.009));i<n;i++)st=physics(dt/n,I);
  if(game.on){game.time-=dt;score(dt);stepRide(dt);if(game.on&&game.time<=0)finish(false)}ringG.visible=guide.visible=game.on;
  if(game.msg>0&&(game.msg-=dt)<=0)$('slide').classList.remove('show');
  stepCrates(dt);
  // pose the auto: body leans on its springs, and lifts an inside wheel in a hard turn
  const roll=clamp(car.lat*.0052,-.10,.10),lift=clamp((abs(car.lat)-24)*.012,0,.17)*sign(car.lat);car.roll+=(roll-car.roll)*(1-exp(-8*dt));car.lift+=(lift-car.lift)*(1-exp(-5*dt));car.pitch+=((braking&&car.vf>1?.035:I.gas?-.018:0)-car.pitch)*(1-exp(-6*dt));
  auto.position.set(car.x,0,car.z);auto.rotation.y=car.h;rig.rotation.z=car.lift;rig.position.y=abs(sin(car.lift))*.66;body.rotation.set(car.pitch,0,car.roll);body.position.y=.006*sin(G.uTime.value*46)*(1-min(1,car.speed/20))+.008*sin(car.x*3+car.z*2)*min(1,car.speed/8);
  steerG.rotation.y=-car.steer*.5+clamp(car.slip,-.5,.5)*.5;car.spin+=(car.vf||0)*dt/.30;wheels.forEach((w,i)=>w.rotation.x=i&&st.sliding?car.spin*.35:car.spin);
  auto.updateMatrixWorld(true);blobShadow.position.set(car.x,.015,car.z);blobShadow.rotation.y=car.h;
  body.localToWorld(lampU.uL0.value.set(.265,.76,1.2));body.localToWorld(lampU.uL1.value.set(-.265,.76,1.2));lampU.uLD.value.set(sin(car.h),-.045,cos(car.h)).normalize();
  beam.position.copy(lampU.uL0.value).add(lampU.uL1.value).multiplyScalar(.5);beam.target.position.copy(beam.position).addScaledVector(lampU.uLD.value,10);beam.target.position.y-=.5;
  G.uCar.value.set(car.x,0,car.z);G.uTail.value.set(car.x-sin(car.h)*1.75,.8,car.z-cos(car.h)*1.75);const br=I.drift||braking&&car.speed>.4?1:.34;G.uBrake.value+=(br-G.uBrake.value)*(1-exp(-14*dt));M.tail.emissiveIntensity=1.2+G.uBrake.value*4.6;
  const drifting=abs(car.slip)>.2&&car.speed>5;G.uCheer.value+=((drifting?1:0)-G.uCheer.value)*(1-exp(-(drifting?6:1.4)*dt));
  moonL.target.position.set(car.x,0,car.z);moonL.position.copy(moonL.target.position).addScaledVector(moonDir,80);
  // tyre smoke while sliding, light spray at speed, rubber on the road
  const fX=sin(car.h),fZ=cos(car.h);const spin=I.gas&&car.vf>-1&&car.speed<4&&game.on;smokeAcc+=dt*(drifting?(PHONE?46:95):spin?26:car.speed>9?16:0);
  while(smokeAcc>1){smokeAcc--;const s=Math.random()<.5?1:-1,r=()=>Math.random()-.5,wet=!(drifting||spin);puff(car.x-fX*1+fZ*s*.72+r()*.2,.12,car.z-fZ*1-fX*s*.72+r()*.2,car.vx*.22+r()*1.6,wet?1.6:.5+Math.random()*.7,car.vz*.22+r()*1.6,wet?.5:.9+Math.random()*.8,wet?1:0)}
  for(const s of[0,1]){const k=s?-1:1;mark(s,car.x-fX*.97+fZ*k*.71,car.z-fZ*.97-fX*k*.71,drifting?clamp(abs(car.slip)*1.3,.2,.75):0)}
  stepSmoke(dt);
  // chase camera, or a slow orbit on the title screen
  const asp=camera.aspect<1;
  if(!game.on){const t=G.uTime.value*.16+2.62,R=asp?6.6:5.2,sx=asp?0:-sin(t+PI/2)*-1.15;tmp.set(car.x+sin(car.h+PI+sin(t)*1.0)*R,1.75,car.z+cos(car.h+PI+sin(t)*1.0)*R);
    camP.lerp(tmp,snap?1:1-exp(-2*dt));camL.lerp(tmp.set(car.x+(asp?0:1.0),asp?.6:1.35,car.z+1),snap?1:1-exp(-3*dt))}
  else{const vh=car.speed>3&&car.vf>0?atan2(car.vx,car.vz):car.h;let dy=vh-car.h;dy=atan2(sin(dy),cos(dy));const want=car.h+dy*.62;let d=want-camYaw;d=atan2(sin(d),cos(d));camYaw+=snap?d:d*(1-exp(-6.5*dt));
    let D=(asp?6.6:5.5)+car.speed*.055;const cx=sin(camYaw),cz=cos(camYaw);while(D>2.4&&sdf(car.x-cx*D,car.z-cz*D)<-.5)D-=.25;
    tmp.set(car.x-cx*D,2.35+(5.6-min(D,5.6))*.35,car.z-cz*D);camP.lerp(tmp,snap?1:1-exp(-13*dt));camL.lerp(tmp.set(car.x+cx*5,1.35,car.z+cz*5),snap?1:1-exp(-15*dt))}
  snap=false;camera.position.copy(camP);car.shake*=exp(-7*dt);if(!CALM&&car.shake>.01){camera.position.x+=(Math.random()-.5)*car.shake*.35;camera.position.y+=(Math.random()-.5)*car.shake*.35}
  camera.lookAt(camL);camera.rotateZ(-car.roll*.22);const fov=baseFov+(game.on?14*smooth(6,23,car.speed):-6);camera.fov+=(fov-camera.fov)*(1-exp(-5*dt));camera.updateProjectionMatrix();sky.position.copy(camera.position);smokeU.uPx.value=H/(2*Math.tan(camera.fov*PI/360));
  {const m=(G.uTime.value*17)%520-120;metro.position.x=m;for(const c of metro.children){const x=m+c.position.x;c.visible=x>-14&&x<254}}
  if((clockT-=dt)<0){clockT=1;setClock()}
  ledF(meterFare()+game.tip);ledT(Math.ceil(game.time));ledS(car.speed*3.6);sfx.tick()}
let last=0;function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;if(raw<=0)return;const dt=min(raw,.05);if(!game.paused&&!host.paused&&!document.hidden)update(dt);render(dt);guard(raw)}

BOOT.late=()=>{if(synced)return;const got=readSave();save=joinSave(got,save);synced=true;store();dress();sfx.on=!save.mute;music.on=!save.quiet;$('sound').textContent=sfx.on?'All sound on':'All sound off';sfx.apply();resize();if(!game.on&&!$('go').disabled){game.level=save.last;showLevel()}};if(BOOT.loaded)BOOT.late();
setAreas(save.last);store();dress();resize();resetCrates();
window.bazaar={car,game,fx,sdf,setAreas,plan,nav,PLACES,stop,encode,decode,get save(){return save},key,btn,pad,view,music,update,render,renderer,setFx,scene,camera,frame(n=1,dt=1/60){for(let i=0;i<n;i++)update(dt);render(dt)}}; // handy for testing from the console
(async()=>{ // warm up the shaders, then hand over to the player
  update(1/60);await renderer.compileAsync(scene,camera);render(1/60);
  $('go').disabled=false;game.level=save.last;showLevel();requestAnimationFrame(t=>{last=t;loop(t+.01)});
  host.try(()=>bridge.setGameLoadingProgress(100));requestAnimationFrame(()=>host.say('game_ready')); // the first playable frame is on screen
})();
