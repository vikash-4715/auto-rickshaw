/* Bazaar Drift: Stalls, people, trees, string lights and landmarks. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── geometry helpers ───────────────────────── */
const T=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{g.applyMatrix4(new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?V3(...s):V3(s,s,s)));return g};
const strip=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.morphAttributes={};return g};
const join=a=>mergeGeometries(a.map(strip));
const Box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),RBox=(w,h,d,r,s=4)=>new RoundedBoxGeometry(w,h,d,s,r),Cyl=(a,b,h,s=16)=>new THREE.CylinderGeometry(a,b,h,s),Ball=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b);
const Tube=(pts,r,n=32,s=10,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p)),closed),n,r,s,closed);
const Lathe=(pts,s=48)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),s);
function painted(parts){ // vertex colours + mask telling the shader where the per-instance colour goes
  const gs=parts.map(([g,col,mask=0,arm=0])=>{g=strip(g);const n=g.attributes.position.count,c=C(col),a=new Float32Array(n*3),m=new Float32Array(n).fill(mask),r=new Float32Array(n).fill(arm);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('aM',new THREE.BufferAttribute(m,1));g.setAttribute('aR',new THREE.BufferAttribute(r,1));return g});return mergeGeometries(gs)}
function instanced(geo,mat,list,layer=0,shadow=false,whole=false){ // split into map cells so the GPU skips what is off screen
  if(!whole){const cells={};for(const o of list){const e=o.m.elements;(cells[floor((e[12]+112)/80)+','+floor((e[14]+112)/80)]??=[]).push(o)}for(const k in cells)instanced(geo,mat,cells[k],layer,shadow,true).frustumCulled=true;return}
  const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((o,i)=>{m.setMatrixAt(i,o.m);m.setColorAt(i,o.c.isColor?o.c:C(o.c))});m.frustumCulled=false;m.layers.set(layer);m.castShadow=shadow;scene.add(m);return m}
const MASK={vp:'attribute float aM,aR;',v:'vColor=color*mix(vec3(1.),instanceColor,aM);'};

/* ───────────────────────── GPU instancing: stalls, people, string lights ───────────────────────── */
const people=[[],[],[]],CLOTH=['#e6dcc8','#c23a35','#2f6fae','#e29a2d','#3c8c66','#a34a86','#f0f0ea','#6a4fa0','#d8d23c','#2a3550'],SAREE=['#d81e5b','#e0701a','#1f8f7a','#7a2fb0','#c9a227','#1d5fbf','#b3152c'];
const person=(x,z,yaw)=>{const k=floor(rnd(3)),s=rnd(.9,1.07);people[k].push({m:mtx(x,.2,z,yaw,s),c:C(pick(k===1?SAREE:CLOTH)).multiplyScalar(rnd(.75,1.1))})};
const SPACE=PHONE?7.6:5.4;let slot=0;
for(const e of kerbs){const L=hypot(e.x1-e.x0,e.z1-e.z0),n=max(1,floor(L/SPACE)),f0=frame(0,0,e.nx,e.nz);
  for(let i=0;i<n;i++,slot++){const t=(i+.5)/n,x=lerp(e.x0,e.x1,t),z=lerp(e.z0,e.z1,t),f=frame(x,z,e.nx,e.nz),r=rnd();
    if(slot%(e.style?4:7)===3){inst.lamp.push({m:mtx(...f.at(0,.2,-.6),f.yaw),c:'#fff'});const p=f.at(0,0,1.6);glow(p[0],p[2],13,'#ff9a3c',.62)}
    else if(r>1-(MIX[e.style]?.t||0))inst.tree.push({m:mtx(...f.at(0,.2,-1.7),rnd(6),rnd(.85,1.15)),c:pick(TREES[e.style])});
    else if(r<(MIX[e.style]?.s??.68)){const p=f.at(0,.2,-1.9),c=pick(['#c8372d','#1f7f6a','#e0962a','#2c5aa8','#b03a6e','#d8c23a']);inst.stall.push({m:mtx(...p,f.yaw),c});const q=f.at(0,0,-.6);glow(q[0],q[2],6.5,pick(['#ffb45a','#ffd08a','#ffa040']),.75);
      inst.bulb.push({m:mtx(...f.at(-.7,2.25,-1.3),0,1.7),c:'#ffd9a0'},{m:mtx(...f.at(.7,2.25,-1.3),0,1.7),c:'#ffd9a0'});
      const cols=[pick(['#e8761a','#d92a20','#f2c21c','#5fa832','#8a1f3c']),pick(['#f2c21c','#e84a1a','#7fbf3a','#f0e0b0'])];
      for(let k=0;k<2;k++)for(let a=0;a<(PHONE?7:14);a++){const l=a<8?0:a<12?1:2,ax=(-.65+k*1.3)+(a%4-1.5)*.27+(l?.12:0),az=a<8?(a>>2)*.26:.13;inst.fruit.push({m:mtx(...f.at(ax,1.2+l*.17,-1.62+az),rnd(6),rnd(.85,1.1)),c:C(cols[k]).multiplyScalar(rnd(.8,1.1))})}
      person(...(p=>[p[0],p[2]])(f.at(rnd(-.5,.5),0,-3.1)),f.yaw+rnd(-.3,.3));if(rnd()<.75)person(...(p=>[p[0],p[2]])(f.at(rnd(-1,1),0,-.45)),f.yaw+PI+rnd(-.6,.6))}
    else for(let k=0;k<1+floor(rnd(3));k++)person(...(p=>[p[0],p[2]])(f.at(rnd(-2,2),0,-rnd(.6,3.4))),rnd(6.28))}}
// strings of bulbs with sagging wires
const wires=[],BC=['#ffcf80','#ffcf80','#ffcf80','#ff5a5a','#5affb0','#5ab8ff','#ff8ad8'];
function strand(a,b,sag,multi){const L=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=round(L/(PHONE?1.5:.85));let p=null;
  for(let i=0;i<=n;i++){const t=i/n,q=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)];if(p)wires.push(...p,...q);p=q;if(i&&i<n)inst.bulb.push({m:mtx(q[0],q[1]-.1,q[2]),c:multi?pick(BC):'#ffc878'})}
  lg.save();lg.lineCap='round';for(const[w,al]of[[14,.05],[7,.06],[3,.06]]){lg.strokeStyle=`rgba(255,170,80,${al})`;lg.lineWidth=w/LW*LS;lg.beginPath();lg.moveTo(mapX(a[0]),mapZ(a[2]));lg.lineTo(mapX(b[0]),mapZ(b[2]));lg.stroke()}lg.restore()}
for(let k=0;k<4;k++){for(let z=42,i=0;z<80;z+=7.5,i++){const p=rot(k,Fi,z),q=rot(k,-Fi,z);strand([p[0],8,p[1]],[q[0],8,q[1]],1.5,i%2)}
  for(let z=-76,i=0;z<=76;z+=13.8,i++){if(abs(z)<Fi+1)continue;const p=rot(k,Fo,z),q=rot(k,EDGE+PAVE,z);strand([p[0],7.8,p[1]],[q[0],7.8,q[1]],1.5,i%2)}}
for(let i=0;i<20;i++){const a=(i+.5)/20*2*PI;strand([cos(a)*3.6,17,sin(a)*3.6],[cos(a)*(Fr-.4),8.2,sin(a)*(Fr-.4)],3,i%2)}
for(let i=0;i<24;i++){const a=i/24*2*PI;glow(cos(a)*12,sin(a)*12,9,'#ffb060',.4)}
for(const z of[-46,-34,-22,18,30,42])strand([227,6.6,z],[z>0?249:253,z>0?5.5:6.6,z],1.1,true);for(const x of[192,204,216,228])strand([x,6.6,-13],[x,6.6,13],1.1,true);
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x06070a}));l.layers.set(1);scene.add(l)}

const bulbMat=patch(new THREE.MeshBasicMaterial({color:C('#fff').multiplyScalar(3.4)}),'bulb',{ // never smaller than about a pixel, gentle twinkle
  v:'vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed*=max(1.,distance(ip,cameraPosition)*.021);float tw=fract(sin(dot(ip.xz,vec2(12.98,78.23)))*4375.);vColor*=.72+.4*sin(uTime*(1.+tw*3.)+tw*40.);'});
instanced(new THREE.OctahedronGeometry(.075,1),bulbMat,inst.bulb);
{const L=[[0,4.3,0,1.6],[1.2,3.8,.3,1.15],[-1.1,3.9,-.4,1.2],[.2,3.9,1.2,1.1],[-.2,4,-1.2,1.15],[.3,5.3,.1,1.1]];instanced(painted([[T(Cyl(.12,.2,3.6,8),0,1.8,0),'#4a3524'],[Tube([[0,2.4,0],[.5,3.1,.1],[1.1,3.7,.3]],.07,6,6),'#4a3524'],[Tube([[0,2.3,0],[-.5,3,-.2],[-1,3.8,-.4]],.07,6,6),'#4a3524'],
  ...L.map(([x,y,z,q],i)=>[T(new THREE.IcosahedronGeometry(q,1),x,y,z,i,i*2,0,[1,.72,1]),i&1?'#fff':'#c8c8c8',1])]),std('tree',{vertexColors:true,roughness:.95},MASK),inst.tree)}
const poles=[];for(const x of[-1.45,1.45])for(const z of[-.75,.75])poles.push([T(Cyl(.035,.035,2.5,8),x,1.25,z),'#6a4a2c']);
const awn=(w,d,h,drop)=>{const g=new THREE.PlaneGeometry(w,1,4,5),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)+.5,x=p.getX(i);p.setXYZ(i,x,h-drop*pow(t,1.7)+(t===1?.05*cos(x/w*50):0),t*d)}g.computeVertexNormals();return g};
const stallGeo=painted([...poles,[T(RBox(3,.09,1.3,.03,2),0,1.08,-.05),'#7b5530'],[T(Box(2.94,.82,.03),0,.62,.58),'#fff',1],[T(Box(.03,.82,1.2),1.47,.62,-.05),'#fff',1],[T(Box(.03,.82,1.2),-1.47,.62,-.05),'#fff',1],
  [T(Box(2.9,.05,.4),0,1.75,-.72),'#7b5530'],...[-1.1,-.7,-.3,.1,.5,.9,1.2].map((x,i)=>[T(Cyl(.09,.08,.26,10),x,1.9,-.72),['#d8b04a','#b5402f','#3f7f5a'][i%3]]),
  ...[0,1,2,3,4,5].map(i=>[T(awn(.53,2.1,2.62,.5),-1.325+i*.53,0,-1),i&1?'#f3e8d0':'#fff',i&1?0:1])]);
const clothMat=std('cloth',{vertexColors:true,roughness:.8,side:THREE.DoubleSide},MASK);
instanced(stallGeo,clothMat,inst.stall,0,!PHONE);
instanced(painted([0,1,2,3,4,5].map(i=>[T(awn(1/6,1,.35,.75),-5/12+i/6,0,0),i&1?'#efe3cc':'#fff',i&1?0:1])),clothMat,inst.awning);
instanced(Ball(.13,8,5),std('fruit',{roughness:.45}),inst.fruit,1);
instanced(join([T(Cyl(.75,.8,1.3,20),0,1.15,0),T(Cyl(.3,.75,.22,20),0,1.9,0),T(Box(1.5,.5,1.5),0,.25,0)]),std('plain',{roughness:.5}),inst.tank);
instanced(join([T(Box(2.6,.06,.06),0,.95,.5),T(Box(2.6,.05,.05),0,.12,.5),...[...Array(14)].map((_,i)=>T(Cyl(.018,.018,.85,5),-1.3+i*.2,.53,.5)),...[-1.3,1.3].flatMap(x=>[T(Box(.05,.05,1.05),x,.95,0),T(Box(.04,.8,.04),x,.53,.25)])]),std('plain',{roughness:.5}),inst.rail,1);
instanced(join([T(Cyl(.06,.1,5.4,10),0,2.7,0),T(Cyl(.17,.2,.5,12),0,.25,0),Tube([[0,5.3,0],[0,5.9,.3],[0,6,1],[0,5.9,1.5]],.045,12,6)]),std('plain',{roughness:.5}),inst.lamp.map(o=>({m:o.m,c:'#1d3a33'})));
instanced(T(Ball(.2,12,8),0,5.78,1.5,0,0,0,[1,.6,1]),patch(new THREE.MeshBasicMaterial({color:C('#fff').multiplyScalar(4)}),'lampb'),inst.lamp.map(o=>({m:o.m,c:'#ffab52'})));
const guests=[[],[]]; // [waiting at the stop, just dropped off], one figure of each kind
{ // three kinds of people; they bounce and wave when you slide past them
  const SK='#8a5a3a',HR='#120c0a',arms=c=>[-1,1].flatMap(s=>[[T(Cyl(.055,.045,.32,7),s*.235,1.24,0,0,0,s*.13),c,1,1],[T(Cyl(.04,.033,.3,7),s*.265,.95,.02,-.1),SK,0,1],[T(Ball(.045,7,5),s*.27,.79,.04),SK,0,1]]);
  const head=(hair=1)=>[[T(Ball(.112,12,9),0,1.6,0,0,0,0,[.9,1.12,1]),SK],[T(Cyl(.05,.06,.12,8),0,1.46,0),SK],...(hair?[[T(Ball(.12,12,8),0,1.635,-.022,0,0,0,[.95,1,1]),HR]]:[])];
  const legs=(c,w=.07)=>[-1,1].flatMap(s=>[[T(Cyl(w,w*.75,.78,8),s*.09,.43,0),c],[T(Box(.09,.06,.24),s*.09,.03,.04),'#2a1a12']]);
  const geos=[painted([[Lathe([[0,.62],[.23,.6],[.205,.95],[.2,1.2],[.215,1.36],[.09,1.45],[0,1.46]],14),'#fff',1],...arms('#fff'),...head(),...legs('#d9d2c2')]),
    painted([[Lathe([[0,.02],[.25,.02],[.21,.5],[.17,.95],[.185,1.25],[.18,1.38],[.07,1.45],[0,1.46]],16),'#fff',1],[T(Tube([[.2,1.4,.02],[.02,1.22,.2],[-.2,.95,.06],[-.16,.9,-.16],[.14,1.2,-.2],[.2,1.4,.02]],.05,20,6),0,0,0),'#ffd36a',.35],...arms('#fff'),...head(),[T(Ball(.075,8,6),0,1.62,-.13),HR]]),
    painted([[Lathe([[0,.8],[.17,.8],[.18,1],[.205,1.25],[.21,1.36],[.09,1.45],[0,1.46]],14),'#fff',1],...arms('#fff'),...head(0),[T(Lathe([[.125,-.04],[.15,.02],[.14,.09],[.06,.14],[0,.145]],14),0,1.65,0),'#e8642a',.4],...legs('#2a3448',.078)])];
  const m=std('people',{vertexColors:true,roughness:.85},{vp:MASK.vp,v:MASK.v+`vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float ph=fract(sin(dot(ip.xz,vec2(3.1,7.7)))*913.)*6.28,ch=uCheer*smoothstep(26.,9.,distance(ip.xz,uCar.xz));
    transformed.x+=sin(uTime*1.3+ph)*.018*position.y;if(aR>.5){float a=-ch*(2.5+.4*sin(uTime*11.+ph))+sin(uTime*1.1+ph)*.12,s=sin(a),c=cos(a);vec2 q=vec2(transformed.y-1.37,transformed.z);transformed.y=1.37+q.x*c-q.y*s;transformed.z=q.x*s+q.y*c;}
    transformed.y+=ch*abs(sin(uTime*7.+ph))*.16;`});
  geos.forEach((g,i)=>instanced(g,m,people[i],1));
  const pm=std('guest',{vertexColors:true,roughness:.8},{vp:MASK.vp,v:MASK.v+'if(aR>.5&&position.x>0.){float a=-2.7+.35*sin(uTime*8.),s=sin(a),c=cos(a);vec2 q=vec2(transformed.y-1.37,transformed.z);transformed.y=1.37+q.x*c-q.y*s;transformed.z=q.x*s+q.y*c;}'});
  for(const set of guests)geos.forEach((g,i)=>{const o=instanced(g,pm,[{m:mtx(0,0,0),c:'#ffd23c'}],1,false,true);o.visible=false;set.push(o)})}

/* ───────────────────────── the clock tower ───────────────────────── */
const hands=[];
{const sm=std('tower',{map:stone,normalMap:stoneN,color:0xf2c9a0,roughness:.75},{light:`{float y=vW.y;vec3 u=vec3(1.,.52,.2)*(1.5*exp(-max(y-.5,0.)/4.5)+step(8.,y)*1.7*exp(-max(y-8.,0.)/4.)+step(18.6,y)*2.2*exp(-(y-18.6)/5.)+step(25.4,y)*1.8*exp(-(y-25.4)/3.));irradiance+=u*(.8+.2*bzN.y)*2.6;}`});
  const uvBox=(w,h,d,x=0,y=0,z=0,ry=0)=>{const g=Box(w,h,d),u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*(abs(n.getX(i))>.5?d:w)/3,u.getY(i)*(abs(n.getY(i))>.5?d:h)/3);return T(g,x,y,z,0,ry)};
  const a=[],glowG=[],gold=[];
  a.push(T(Cyl(7.4,7.8,.45,8),0,.2,0,0,PI/8),T(Cyl(6.4,6.8,.45,8),0,.6,0,0,PI/8));
  // arcaded base
  const wall=new THREE.Shape();wall.moveTo(-3.7,0);wall.lineTo(3.7,0);wall.lineTo(3.7,7);wall.lineTo(-3.7,7);
  const hole=(x,w,h)=>{const p=new THREE.Path();p.moveTo(x-w,0.01);p.lineTo(x-w,h);p.quadraticCurveTo(x-w,h+w*1.1,x,h+w*1.7);p.quadraticCurveTo(x+w,h+w*1.1,x+w,h);p.lineTo(x+w,.01);wall.holes.push(p)};hole(0,1.15,3.2);hole(-2.5,.7,2.9);hole(2.5,.7,2.9);
  for(let k=0;k<4;k++){const g=new THREE.ExtrudeGeometry(wall,{depth:.55,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:14});g.attributes.uv.array.forEach((v,i,q)=>q[i]=v/3);T(g,0,0,3.15);a.push(T(g,0,.8,0,0,k*PI/2));glowG.push(T(new THREE.PlaneGeometry(6.6,5.4),0,3.4,2.6,0,0,0).applyMatrix4(new THREE.Matrix4().makeRotationY(k*PI/2)))}
  const cornice=(y,w)=>{a.push(uvBox(w,.3,w,0,y,0),uvBox(w+.5,.25,w+.5,0,y+.27,0),uvBox(w+.9,.2,w+.9,0,y+.5,0))};
  cornice(7.8,7.6);a.push(uvBox(5.4,10,5.4,0,13.3,0));
  for(let k=0;k<4;k++)for(const s of[-1,1]){const r=new THREE.Matrix4().makeRotationY(k*PI/2);a.push(uvBox(.6,10,.35,s*2.45,13.3,2.8).applyMatrix4(r));}
  for(let k=0;k<4;k++){const r=new THREE.Matrix4().makeRotationY(k*PI/2);
    for(const y of[10,13.6]){const s=new THREE.Shape();s.moveTo(-.55,0);s.lineTo(-.55,1.5);s.quadraticCurveTo(-.5,2.1,0,2.4);s.quadraticCurveTo(.5,2.1,.55,1.5);s.lineTo(.55,0);glowG.push(T(new THREE.ShapeGeometry(s,12),0,y,2.73).applyMatrix4(r));a.push(uvBox(1.7,.2,.5,0,y-.1,2.85).applyMatrix4(r))}
    for(let i=0;i<13;i++)a.push(uvBox(.2,.8,.2,-3.3+i*.55,8.95,3.65).applyMatrix4(r));a.push(uvBox(7.3,.18,.3,0,9.4,3.65).applyMatrix4(r))}
  cornice(18.2,5.9);a.push(uvBox(6,5.8,6,0,21.8,0));cornice(24.8,6.4);
  const dialT=tex(canvas(512,512,(g,S)=>{const R=S/2;g.translate(R,R);const q=g.createRadialGradient(0,0,20,0,0,R);q.addColorStop(0,'#fff6dc');q.addColorStop(1,'#ffcf86');g.fillStyle=q;g.beginPath();g.arc(0,0,R,0,7);g.fill();g.strokeStyle='#23140a';g.lineWidth=16;g.beginPath();g.arc(0,0,R-12,0,7);g.stroke();
    for(let i=0;i<60;i++){g.save();g.rotate(i*PI/30);g.fillStyle='#23140a';g.fillRect(-2,-R+26,i%5?3:8,i%5?12:22);g.restore()}
    g.fillStyle='#23140a';g.font='700 50px "Rozha One",serif';g.textAlign='center';g.textBaseline='middle';['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>g.fillText(n,sin(i*PI/6)*(R-80),-cos(i*PI/6)*(R-80)))}),true,false);
  const dialM=new THREE.MeshBasicMaterial({map:dialT,color:C('#fff').multiplyScalar(1.45)}),dark=std('plain',{color:0x140c08,roughness:.4});
  for(let k=0;k<4;k++){const o=new THREE.Group();o.rotation.y=k*PI/2;scene.add(o);const d=new THREE.Mesh(new THREE.CircleGeometry(2.05,64),dialM);d.position.set(0,21.8,3.06);o.add(d);
    gold.push(T(new THREE.TorusGeometry(2.12,.13,12,72),0,21.8,3.06).applyMatrix4(new THREE.Matrix4().makeRotationY(k*PI/2)));
    for(const[l,w,z]of[[1.05,.16,3.12],[1.6,.1,3.16]]){const h=new THREE.Mesh(T(Box(w,l,.03),0,l/2-.15,0),dark);h.position.set(0,21.8,z);o.add(h);hands.push(h)}}
  // lantern, onion dome and four corner kiosks
  const kiosk=(x,y,z,s,n)=>{for(let i=0;i<n;i++){const t=i/n*2*PI+PI/n;a.push(T(Cyl(.11*s,.14*s,2*s,12),x+cos(t)*1.05*s,y+1*s,z+sin(t)*1.05*s))}
    a.push(T(Cyl(1.45*s,1.3*s,.2*s,24),x,y+2.1*s,z),T(Cyl(1.3*s,1.3*s,.2*s,24),x,y+.05,z),T(Lathe([[1.15,0],[1.3,.35],[1.27,.75],[1,1.2],[.55,1.55],[.2,1.8],[.06,2.05],[0,2.1]].map(p=>[p[0]*s,p[1]*s]),36),x,y+2.2*s,z));
    gold.push(T(Lathe([[0,0],[.13,.05],[.05,.2],[.12,.34],[.04,.48],[.02,.95],[0,1]].map(p=>[p[0]*s,p[1]*s]),16),x,y+4.2*s,z));glowG.push(T(Ball(.32*s,12,8),x,y+1.2*s,z))};
  kiosk(0,25.5,0,1.7,8);for(const x of[-1,1])for(const z of[-1,1])kiosk(x*2.75,25.5,z*2.75,.62,6);
  const t=new THREE.Mesh(join(a),sm);t.castShadow=t.receiveShadow=true;
  scene.add(t,new THREE.Mesh(join(gold),std('plain',{color:0xe0a53a,metalness:1,roughness:.25})),new THREE.Mesh(join(glowG),new THREE.MeshBasicMaterial({color:C('#ff9438').multiplyScalar(1.25),side:THREE.DoubleSide})));
  const isl=new THREE.Mesh(new THREE.CylinderGeometry(TOWER,TOWER,.24,64),[kerbMat,paveMat,paveMat]);isl.position.y=.12;isl.receiveShadow=true;scene.add(isl)}
/* ───────────────────────── landmarks of the new areas ───────────────────────── */
let metro;
{const lit=(key,c,y0)=>std(key,{map:stone,normalMap:stoneN,color:c,roughness:.7},{light:`{float y=vW.y;irradiance+=vec3(1.,.6,.3)*(1.5*exp(-max(y-1.,0.)/5.)+step(${y0}.,y)*1.6*exp(-(y-${y0}.)/6.))*2.3;}`});
  const solid=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o)},gold=std('plain',{color:0xe0a53a,metalness:1,roughness:.25});
  // bandstand in the colony park: eight columns, a tiled roof and a round pool in front
  const X=271,Z=34,a=[],k=[],tile=[];
  a.push(T(Cyl(8.4,8.8,.5,8),X,.45,Z,0,PI/8),T(Cyl(7.4,7.8,.5,8),X,.95,Z,0,PI/8),T(Cyl(7.3,7.3,.55,8),X,6.1,Z,0,PI/8));
  for(let i=0;i<8;i++){const t=i*PI/4+PI/8,x=X+cos(t)*6.3,z=Z+sin(t)*6.3;a.push(T(Cyl(.26,.32,4.6,16),x,3.5,z),T(Box(.85,.3,.85),x,5.7,z,0,-t),T(Box(.8,.4,.8),x,1.4,z,0,-t));if(i!==5)a.push(T(Box(4.5,.12,.16),X+cos(t+PI/8)*5.85,2.2,Z+sin(t+PI/8)*5.85,0,-(t+PI/8)+PI/2))}
  tile.push(T(Lathe([[8.3,0],[7.9,.35],[5.6,1.5],[3.2,2.9],[2.4,3.1]],8),X,6.3,Z,0,PI/8),T(Lathe([[3,0],[2.8,.3],[1.2,1.3],[0,2.1]],8),X,10.3,Z,0,PI/8));a.push(T(Cyl(2.2,2.2,1.1,8),X,9.8,Z,0,PI/8));k.push(T(Ball(.28,14,10),X,12.6,Z));
  a.push(T(new THREE.TorusGeometry(3.4,.35,10,40),X,.45,Z-14.5,PI/2),T(Cyl(.5,.8,1.6,14),X,1,Z-14.5),T(Lathe([[0,0],[1.2,.35],[1.4,.6],[1.2,.62],[0,.4]],24),X,1.6,Z-14.5));solid(T(Cyl(3.3,3.3,.1,40),X,.42,Z-14.5),std('plain',{color:0x0c2430,roughness:.05,metalness:.4,envMapIntensity:2}));
  solid(join(a),lit('pavilion',0xf3e2cf,6));solid(join(k),gold);solid(join(tile),std('tiles',{map:stone,normalMap:stoneN,color:0xc2452c,roughness:.6}));for(const[x,z,q]of[[X,Z,12],[X-7,Z-7,9],[X+7,Z-7,9]])glow(x,z,q,'#ffb060',.7);
  // city gate
  const s=new THREE.Shape();s.moveTo(-11,0);s.lineTo(11,0);s.lineTo(11,21);s.lineTo(-11,21);const h=new THREE.Path();h.moveTo(-4.6,.01);h.lineTo(-4.6,10.5);h.absarc(0,10.5,4.6,PI,0,true);h.lineTo(4.6,.01);s.holes.push(h);const e=new THREE.ExtrudeGeometry(s,{depth:7,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:2,curveSegments:20});e.attributes.uv.array.forEach((v,i,q)=>q[i]=v/3);
  solid(join([T(e,120,.2,241),T(Box(23.6,1,9.4),120,.6,244.5),T(Box(23.4,.7,8.6),120,17.6,244.5),T(Box(24,.9,9.2),120,21.6,244.5),T(Box(19,1.4,7),120,22.8,244.5),T(Box(14,1.4,5.6),120,24.2,244.5),T(Lathe([[2.6,0],[2.4,.7],[1.6,1.3],[0,1.5]],28),120,24.9,244.5)]),lit('gate',0xf0cfa6,17));for(const x of[112,120,128])for(const z of[236,253])glow(x,z,11,'#ffb060',.6);
  // elevated metro over the city's middle street
  const d=[T(Box(272,1,5.4),120,11,280),T(Box(272,.9,.25),120,11.9,277.4),T(Box(272,.9,.25),120,11.9,282.6)];for(const x of[24,54,104,136,184,216]){d.push(T(Box(1.8,1.3,22.4),x,9.9,280));for(const q of[-1,1])d.push(T(Cyl(.75,.85,9.6,16),x,4.9,280+q*10.6))}
  for(let x=-12;x<256;x+=8)inst.metroLamp=(inst.metroLamp||[]).concat({m:mtx(x,10.35,280,0,1.6),c:'#cfe6ff'});solid(join(d),std('plain',{color:0x9aa2aa,roughness:.7}));instanced(new THREE.OctahedronGeometry(.075,1),bulbMat,inst.metroLamp);
  const te=canvas(512,128,g=>{g.fillStyle='#000';g.fillRect(0,0,512,128);for(let i=0;i<8;i++){g.fillStyle=i%3===1?'#8fb8d8':'#fff0cf';g.fillRect(12+i*63,30,46,46)}}),ta=canvas(512,128,g=>{g.fillStyle='#c9ced4';g.fillRect(0,0,512,128);g.fillStyle='#1c5fb8';g.fillRect(0,84,512,16);g.fillStyle='#10151c';g.fillRect(6,24,500,58)});
  const tm=std('train',{map:tex(ta,true,false),emissiveMap:tex(te,true,false),emissive:0xffffff,emissiveIntensity:1.5,metalness:.5,roughness:.3});metro=new THREE.Group();for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(18.6,3.3,2.9),tm);c.position.set(-i*19,13.2,280);metro.add(c)}scene.add(metro)}
// barricades across routes that are still closed
const gates=[[EDGE+1,0,-1,0,4],[0,EDGE+1,0,-1,7],[240,71,0,-1,10],[240,199,0,1,10]].map(([x,z,nx,nz,lv])=>{const f=frame(x,z,nx,nz),M=new Mesher,S=new Mesher,w=C('#fff'),g=new THREE.Group(),st=C('#8a2a1c'),ye=C('#f2b81c'),sg=(q,a,y,W,H)=>S.quad(q.at(a-W/2,y,.07),q.at(a+W/2,y,.07),q.at(a+W/2,y+H,.07),q.at(a-W/2,y+H,.07),q.n,[0,0,1,1],w);
  for(const a of[-6,0,6]){for(const y of[.45,1.05])for(let i=0;i<8;i++)M.box(f,a-2.45+i*.7,y,0,.7,.34,.12,i&1?ye:st);for(const b of[-2.4,2.4])M.box(f,a+b,.7,0,.14,1.4,.9,st)}
  for(const a of[-3,3])M.box(f,a,1.7,-.2,.14,3.4,.14,st);M.box(f,0,2.75,-.1,7.2,1.7,.12,C('#23303a'));sg(f,0,1.98,7,1.55);
  const t=tex(canvas(1024,226,c=>{c.fillStyle='#ffc21c';c.fillRect(0,0,1024,226);c.fillStyle='#14201b';c.textAlign='center';c.textBaseline='middle';c.font='700 88px Mukta,Arial,sans-serif';c.fillText(OPENS[lv],512,76,960);c.font='700 70px Mukta,Arial,sans-serif';c.fillText('Opens at level '+lv,512,164)}),true,false);
  g.add(M.build(trimMat),S.build(new THREE.MeshBasicMaterial({map:t,color:C('#fff').multiplyScalar(.85)})));g.lv=lv;scene.add(g);return g});
function setClock(){const d=new Date(),m=d.getMinutes()+d.getSeconds()/60,h=d.getHours()%12+m/60;hands.forEach((o,i)=>o.rotation.z=-(i&1?m/60:h/12)*2*PI)}
lightTex.needsUpdate=true;
