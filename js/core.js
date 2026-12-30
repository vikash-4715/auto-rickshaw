/* Bazaar Drift: Maths helpers, world plan and renderer. Loaded in order by boot.js; the files share one scope. */
'use strict';

const {mergeGeometries,RoundedBoxGeometry}=THREE;

/* ───────────────────────── basics ───────────────────────── */
const $=id=>document.getElementById(id);
const PHONE=host.touch;
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const {sin,cos,abs,min,max,PI,sqrt,exp,floor,hypot,atan2,sign,pow,round}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const rnd=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=(seed-1)/2147483646;return b===undefined?r*a:a+r*(b-a)};
const pick=a=>a[floor(rnd(a.length))];
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);
document.body.classList.toggle('touch',PHONE);
if(PHONE)$('pText').textContent='Pick up passengers, drop them before the clock runs out, and bank the fare.'; // no drifting on phones
$('pKeys').textContent=PHONE?'Use the round pad: up to go, down to go back, left and right to steer. Let go to brake.':'Up goes ahead, Down reverses, let go to brake. Left and Right steer, Space drifts for tips, R restarts, P opens the wallet, H sounds the horn, B turns music on or off, F goes full screen.';

/* World plan (metres). The Old Bazaar is a round plaza of radius 36 with the tower in the middle, four streets
   18 wide, and a square ring road between 84 and 102. Other areas are rectangles of road with solid blocks inside.
   Each area opens at the level in `lv`; until then its roads count as solid and barricades close the way in. */
const PLAZA=36,STREET=9,RING=84,EDGE=102,PAVE=5,TOWER=8.2;
const LW=512,LCX=105,LCZ=130,LOFF=`vec2(${.5-LCX/LW},${.5-LCZ/LW})`; // the square of ground covered by the road and light map
const UNLOCK=[1,4,7,10],OPENS={4:'Gulmohar Colony',7:'New City',10:'Canal Road'};
const COLONY=[170,-70,310,70],CITY=[-10,200,250,360];
const AREAS=[
  {lv:4,rect:[90,-9,186,9],blocks:[]},                                   // bridge road, bazaar to colony
  {lv:4,rect:COLONY,style:'home',park:3,blocks:[[186,-54,232,-8],[186,8,232,54],[248,-54,294,-8],[248,8,294,54]]},
  {lv:7,rect:[-9,90,9,218],blocks:[]},                                   // station road, bazaar to city
  {lv:7,rect:CITY,style:'city',park:1,blocks:[[8,218,70.67,271],[88.67,218,151.33,271],[169.33,218,232,271],[8,289,70.67,342],[88.67,289,151.33,342],[169.33,289,232,342]]},
  {lv:10,rect:[231,54,249,218],blocks:[]}];                              // canal road, colony to city
let openLevel=99; // everything counts as open while the world is being built
const boxOut=(x,z,[x0,z0,x1,z1])=>{const qx=abs(x-(x0+x1)/2)-(x1-x0)/2+2,qz=abs(z-(z0+z1)/2)-(z1-z0)/2+2;return hypot(max(qx,0),max(qz,0))+min(max(qx,qz),0)-2};
function sdf(px,pz){ // distance from the nearest kerb, positive on the road
  const r=hypot(px,pz),x=abs(px),z=abs(pz);let d=EDGE-max(x,z);
  if(d>-3)d=min(max(boxOut(x,z,[STREET,STREET,RING,RING]),PLAZA-r),d,r-TOWER);
  for(const a of AREAS){if(a.lv>openLevel)continue;const q=a.rect;let v=min(px-q[0],q[2]-px,pz-q[1],q[3]-pz);if(v<=d)continue;for(const b of a.blocks)v=min(v,boxOut(px,pz,b));if(v>d)d=v}
  return d}

const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.NoToneMapping;
const MAXANI=min(PHONE?4:8,renderer.capabilities.getMaxAnisotropy());
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.3,250);
camera.layers.enable(1); // layer 1 = things the wet road does not need to reflect
scene.fog=new THREE.FogExp2(0x101d3a,.0085);
