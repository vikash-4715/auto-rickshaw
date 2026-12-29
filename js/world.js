/* Bazaar Drift: Roads, buildings, areas and neon signs. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── road ───────────────────────── */
const reflU={tRefl:{value:null},uRM:{value:new THREE.Matrix4()},uReflOn:{value:1}};
const roadGeo=new THREE.PlaneGeometry(LW,LW);roadGeo.rotateX(-PI/2);roadGeo.translate(LCX,0,LCZ);
const uvA=roadGeo.attributes.uv;for(let i=0;i<uvA.count;i++)uvA.setXY(i,uvA.getX(i)*LW/8,uvA.getY(i)*LW/8);
const road=new THREE.Mesh(roadGeo,std('road',{map:asphalt,normalMap:asphaltN,roughnessMap:asphaltR,roughness:1,metalness:0,normalScale:new THREE.Vector2(1.1,1.1)},{
  uniforms:reflU,
  fp:`uniform sampler2D tRefl;uniform mat4 uRM;uniform float uReflOn;float pud,big;
  float worn(vec2 p){return smoothstep(.36,.56,texture2D(uNoise,p*.31).g+.08);}
  vec2 ripple(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){float f=float(k);vec2 q=p*(1.6+f*.9)+f*3.7,c=floor(q);vec4 h=texture2D(uNoise,(c+.5)*.0731);
    float t=fract(uTime*(1.1+f*.3)+h.r*9.+h.g*5.);vec2 o=fract(q)-.5-(h.rb-.5)*.9;float d=length(o);r+=o/(d+.001)*sin((d-t*.5)*46.)*smoothstep(.09,0.,abs(d-t*.5))*(1.-t);}return r;}`,
  map:`vec2 P=vW.xz;big=texture2D(uNoise,P*.013).r;
  pud=smoothstep(.50,.60,texture2D(uNoise,P*.019+.13).r*.6+texture2D(uNoise,P*.071).g*.4);
  diffuseColor.rgb*=.62+.75*big;
  if(max(abs(P.x),abs(P.y))<102.5){vec2 a=abs(P);float R=length(P),L=0.,fw=.02+fwidth(P.x)+fwidth(P.y);
   float s=min(a.x,a.y),l=max(a.x,a.y);
   if(R>${PLAZA}.+7.&&l<${RING}.-1.&&s<9.)L=smoothstep(.09+fw,.09,s)*step(.45,fract(l/6.));
   if(l>${RING}.+1.)L=smoothstep(.09+fw,.09,abs(l-93.))*step(.45,fract(s/6.));
   L=max(L,smoothstep(.09+fw,.09,abs(R-22.))*step(.4,fract(atan(P.y,P.x)*22./6.)));
   if(R>${PLAZA}.+1.5&&R<${PLAZA}.+5.&&s<8.)L=step(.5,fract(s/1.3));
   L=max(L,smoothstep(.12+fw,.12,abs(R-10.)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.58,.47),L*worn(P)*.85);}
  diffuseColor.rgb*=mix(.8,.38,pud);`,
  rough:'roughnessFactor=mix(roughnessFactor*.86,.05,pud);',
  norm:`{vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec2 rp=ripple(vW.xz)*smoothstep(26.,4.,length(vViewPosition));
    normal=normalize(mix(normal,up,pud*.93)+(viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz*.10*(.25+pud));}`,
  out:`{vec3 nn=inverseTransformDirection(normal,viewMatrix);float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    vec3 l=texture2D(uLight,vW.xz/${LW}.+${LOFF}).rgb;
    if(uReflOn>.5){vec4 q=uRM*vec4(vW,1.);vec2 uv=q.xy/q.w+nn.xz*vec2(.05,.09);float w=1.-pud;vec3 r=vec3(0.);
      for(int i=0;i<5;i++){float f=float(i)-2.;r+=min(textureLod(tRefl,uv+vec2(f*.0016,f*.017)*w,mix(.6,3.2,w)).rgb,vec3(9.));}
      outgoingLight+=r*.2*mix(.07+.5*fr,.16+.84*fr,pud);
    }else outgoingLight+=l*l*(.10+.55*pud)*(.25+fr)*.8;}`}));
road.receiveShadow=true;road.layers.set(1);scene.add(road);

/* ───────────────────────── kerbs, pavements and buildings ───────────────────────── */
const rot=(k,x,z)=>[[x,z],[-z,x],[-x,-z],[z,-x]][k];
const paveMat=std('pave',{map:stone,normalMap:stoneN,color:0x8d8a88,roughness:.62},{map:'diffuseColor.rgb*=.55+.6*texture2D(uNoise,vW.xz*.05).r;'});
const kerbMat=std('kerb',{color:0xffffff,roughness:.5},{map:`{float R=length(vW.xz),s=abs(R-${PLAZA}.)<.4?atan(vW.z,vW.x)*${PLAZA}.:R<9.?atan(vW.z,vW.x)*8.:vW.x+vW.z;
  vec3 k=step(.5,fract(s/2.4))>.5?vec3(.85,.62,.06):vec3(.03);diffuseColor.rgb=mix(vec3(.25,.23,.2),k,smoothstep(.34,.5,texture2D(uNoise,vec2(s*.13,vW.y)).g+.06));}`});
{const y1=sqrt(PLAZA**2-STREET**2),s=new THREE.Shape();s.moveTo(STREET,y1);s.lineTo(STREET,RING-2);s.quadraticCurveTo(STREET,RING,STREET+2,RING);s.lineTo(RING-2,RING);s.quadraticCurveTo(RING,RING,RING,RING-2);
  s.lineTo(RING,STREET+2);s.quadraticCurveTo(RING,STREET,RING-2,STREET);s.lineTo(y1,STREET);s.absarc(0,0,PLAZA,atan2(STREET,y1),atan2(y1,STREET),false);
  const g=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false,curveSegments:40});g.rotateX(-PI/2);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v/3);
  for(let k=0;k<4;k++){const m=new THREE.Mesh(g,[paveMat,kerbMat]);m.rotation.y=k*PI/2;m.receiveShadow=true;scene.add(m)}
}
class Mesher{ // collects quads into one buffer
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[]}
  quad(a,b,c,d,n,[u0,v0,u1,v1],k){for(const[q,u,v]of[[a,u0,v0],[b,u1,v0],[c,u1,v1],[a,u0,v0],[c,u1,v1],[d,u0,v1]]){this.p.push(q[0],q[1],q[2]);this.n.push(n[0],n[1],n[2]);this.u.push(u,v);this.c.push(k.r,k.g,k.b)}}
  box(f,x,y,z,w,h,d,k){ // f = frame at a wall: x right, y up, z out of the wall
    const P=(i,j,l)=>f.at(x+i*w/2,y+j*h/2,z+l*d/2),R=f.r,N=f.n,m=v=>[-v[0],0,-v[2]],s=.3;
    this.quad(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),N,[0,0,w*s,h*s],k);this.quad(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),R,[0,0,d*s,h*s],k);
    this.quad(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),m(R),[0,0,d*s,h*s],k);this.quad(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),[0,1,0],[0,0,w*s,d*s],k);
    this.quad(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),[0,-1,0],[0,0,w*s,d*s],k)}
  build(mat){if(!this.p.length)return null;const g=new THREE.BufferGeometry();for(const[k,a,n]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));return new THREE.Mesh(g,mat)}}
const frame=(x,z,nx,nz)=>({r:[nz,0,-nx],n:[nx,0,nz],x,z,yaw:atan2(nx,nz),at(a,y,b){return[x+nz*a+nx*b,y,z-nx*a+nz*b]}});
const wallMat=std('wall',{map:tex(upA),normalMap:normalMap(upH,1.7),emissiveMap:tex(upE),emissive:0xffffff,emissiveIntensity:1.5,vertexColors:true,roughness:.82});
const shopMat=std('shop',{map:tex(shA),normalMap:normalMap(shH,1.7),emissiveMap:tex(shE),emissive:0xffffff,emissiveIntensity:1.35,vertexColors:true,roughness:.7});
const trimMat=std('trim',{map:stone,normalMap:stoneN,vertexColors:true,roughness:.75});
const TINTS=['#3f9d98','#4a74bd','#d8963a','#cf6a62','#7fb48f','#dcc594','#b45a78','#5a8fb8'].map(C);
const buildings=[],inst={awning:[],tank:[],rail:[],post:[],bulb:[],fruit:[],lamp:[],stall:[],cloth:[]};
const mtx=(x,y,z,ry=0,sx=1,sy=sx,sz=sx,rx=0)=>new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ')),V3(sx,sy,sz));
function building(M,x,z,nx,nz,w,depth,style){
  if(style==='city')return tower(M,x,z,nx,nz,w,depth);
  const home=style==='home';if(home)w-=2.4;
  const f=frame(x,z,nx,nz),fl=home?1+floor(rnd(2)):2+floor(rnd(3)),GF=home?3.4:4.2,H=GF+fl*3.4,t=pick(TINTS).clone().multiplyScalar(rnd(.8,1.05)),b=floor(rnd(4))/4,u=max(1,round(w/4))/4,D=max(1,round(depth/4))/4,W=w/2,tr=t.clone().lerp(C('#fff1d8'),.55);
  const face=(a,c,n,uu,o)=>{const A=y=>f.at(a[0],y,a[1]),B=y=>f.at(c[0],y,c[1]);if(home)M.wall.quad(A(0),B(0),B(GF),A(GF),n,[o,b+.25,o+uu,b+.5],t);else M.shop.quad(A(0),B(0),B(GF),A(GF),n,[o,0,o+uu,1],t);M.wall.quad(A(GF),B(GF),B(H),A(H),n,[o,b,o+uu,b+fl/4],t)};
  face([-W,0],[W,0],f.n,u,b);face([W,0],[W,-depth],f.r,D,b+.25);face([-W,-depth],[-W,0],[-f.r[0],0,-f.r[2]],D,b+.5);if(home)face([W,-depth],[-W,-depth],[-f.n[0],0,-f.n[2]],u,b);
  M.trim.quad(f.at(-W,H,0),f.at(W,H,0),f.at(W,H,-depth),f.at(-W,H,-depth),[0,1,0],[0,0,3,3],C('#6d675f'));
  M.trim.box(f,0,GF,.18,w+.1,.3,.5,tr);M.trim.box(f,0,H,.2,w+.3,.35,.7,tr);M.trim.box(f,0,H+.6,-.1,w,.9,.25,t);
  for(let i=0;i<=round(w/2.2);i++)M.trim.box(f,-W+.2+i*(w-.4)/round(w/2.2),H+1.15,-.1,.32,.4,.34,tr);
  for(const s of[-1,1])M.trim.box(f,s*(W-.12),H/2,.1,.34,H,.3,tr);
  const bays=round(w/4),bw=w/bays;
  for(let r=0;r<fl;r++)if(rnd()<.55)for(let i=0;i<bays;i++)if(rnd()<.6){const a=-W+bw*(i+.5),y=GF+r*3.4;M.trim.box(f,a,y+.12,.55,2.7,.18,1.1,tr);const p=f.at(a,y+.2,.55);inst.rail.push({m:mtx(...p,f.yaw),c:pick(['#26433c','#3a2a20','#20304d'])});
    for(const s of[-1,1])M.trim.box(f,a+s*1.1,y-.2,.35,.16,.5,.6,tr)}
  if(rnd()<.6){const p=f.at(rnd(-W+1.5,W-1.5),H,-rnd(2,4));inst.tank.push({m:mtx(...p),c:'#15171a'})}
  if(!home)for(let i=0;i<bays;i++)if(rnd()<.5)inst.awning.push({m:mtx(...f.at(-W+bw*(i+.5),3.35,.05),f.yaw,bw*.86,1,1.7),c:pick(['#c8372d','#1f7f6a','#e0962a','#2c5aa8','#b03a6e'])});
  buildings.push({f,w,H,GF,kind:style});
}
// New City: glass towers, one texture tile is 24 m by 28 m
const glE=canvas(512,512,g=>{g.fillStyle='#000';g.fillRect(0,0,512,512);for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(rnd()<.44){g.globalAlpha=rnd(.35,1);g.fillStyle=pick(['#ffd79a','#ffe9c4','#bfe0ff','#9fd0ff','#ffc070']);g.fillRect(x*64+5,y*64+12,54,40)}});
const glA=canvas(512,512,g=>{g.fillStyle='#55606c';g.fillRect(0,0,512,512);for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=pick(['#16222f','#1a2937','#13202b']);g.fillRect(x*64+4,y*64+10,56,44)}});
const glassMat=std('glass',{map:tex(glA),emissiveMap:tex(glE),emissive:0xffffff,emissiveIntensity:1.25,vertexColors:true,metalness:.55,roughness:.2,envMapIntensity:1.6});
function tower(M,x,z,nx,nz,w,depth){w-=.8;depth+=3;const f=frame(x,z,nx,nz),W=w/2,GF=5,fl=5+floor(rnd(8)),H=GF+fl*3.5,t=C(pick(['#c8d8e8','#a8c4d8','#d8d0c0','#b0b8d8'])),tr=C('#8f99a5'),o=floor(rnd(8))/8,v=floor(rnd(8))/8;
  const face=(a,c,n,l)=>{const A=y=>f.at(a[0],y,a[1]),B=y=>f.at(c[0],y,c[1]),u=round(l/3)/8;M.shop.quad(A(0),B(0),B(GF),A(GF),n,[o*2,0,o*2+max(1,round(l/4))/4,1],C('#c9ced6'));M.glass.quad(A(GF),B(GF),B(H),A(H),n,[o,v,o+u,v+fl/8],t)};
  face([-W,0],[W,0],f.n,w);face([W,0],[W,-depth],f.r,depth);face([-W,-depth],[-W,0],[-f.r[0],0,-f.r[2]],depth);face([W,-depth],[-W,-depth],[-f.n[0],0,-f.n[2]],w);
  M.trim.quad(f.at(-W,H,0),f.at(W,H,0),f.at(W,H,-depth),f.at(-W,H,-depth),[0,1,0],[0,0,3,3],C('#444a52'));M.trim.box(f,0,GF,.3,w+.2,.5,.9,tr);M.trim.box(f,0,H+.3,.05,w+.2,1,.4,tr);for(const s of[-1,1])M.trim.box(f,s*W,H/2,.08,.5,H,.5,tr);
  if(rnd()<.6){M.trim.box(f,0,H+1.6,-depth/2,w*.45,3,depth*.4,tr);inst.bulb.push({m:mtx(...f.at(0,H+3.4,-depth/2),0,3.2),c:'#ff2a1c'})}
  buildings.push({f,w,H,GF,kind:'city'})}

function row(M,x0,z0,x1,z1,nx,nz,depth,style){const L=hypot(x1-x0,z1-z0),n=max(1,round(L/(style==='city'?17:style==='home'?12:10)));for(let i=0;i<n;i++){const t=(i+.5)/n;building(M,lerp(x0,x1,t),lerp(z0,z1,t),nx,nz,L/n,depth,style)}}
const chunk=()=>({wall:new Mesher,shop:new Mesher,trim:new Mesher,glass:new Mesher});
const flush=M=>{for(const[k,mat]of[['wall',wallMat],['shop',shopMat],['trim',trimMat],['glass',glassMat]]){const m=M[k].build(mat);if(!m)continue;m.castShadow=k!=='trim';m.receiveShadow=true;scene.add(m)}};
const Fi=STREET+PAVE,Fo=RING-PAVE,Fr=PLAZA+PAVE,kerbs=[];
for(let k=0;k<4;k++){const M=chunk(),e=(a,b,c,d,nx,nz,dp=9)=>row(M,...rot(k,a,b),...rot(k,c,d),...rot(k,nx,nz),dp);
  e(Fi,Fo,Fo,Fo,0,1);e(Fo,Fi+9,Fo,Fo-9,1,0);e(39.4,Fi,Fo,Fi,0,-1);e(Fi,39.4,Fi,Fo-9,-1,0);
  const a0=.36,a1=PI/2-.36,n=4;for(let i=0;i<n;i++){const a=lerp(a0,a1,(i+.5)/n),[x,z]=rot(k,cos(a)*Fr,sin(a)*Fr),l=hypot(x,z);building(M,x,z,-x/l,-z/l,2*Fr*Math.tan((a1-a0)/n/2)+.1,8)}
  flush(M);
  const K=(a,b,c,d,nx,nz)=>{const p=rot(k,a,b),q=rot(k,c,d),m=rot(k,nx,nz);kerbs.push({x0:p[0],z0:p[1],x1:q[0],z1:q[1],nx:m[0],nz:m[1]})};
  K(12,RING,RING-4,RING,0,1);K(RING,12,RING,RING-4,1,0);K(PLAZA+2,STREET,RING-4,STREET,0,-1);K(STREET,PLAZA+2,STREET,RING-4,-1,0);
  for(let i=0;i<6;i++){const a=lerp(.31,PI/2-.31,i/6),b=lerp(.31,PI/2-.31,(i+1)/6),m=(a+b)/2;K(cos(a)*PLAZA,sin(a)*PLAZA,cos(b)*PLAZA,sin(b)*PLAZA,-cos(m),-sin(m))}}

/* ───────────────────────── colony, city and the routes between areas ───────────────────────── */
const MIX={home:{s:.16,t:.42},city:{s:.2,t:.26},route:{s:.05,t:.6}}; // share of stalls and trees along each kind of kerb
inst.tree=[];const TREES={home:['#d8431a','#e2662a','#2f7a3c','#3b8a44'],city:['#2f7a3c','#2a6a4a'],route:['#2f7a3c','#3b8a44','#4a8a34']};
function paveBox(x0,z0,x1,z1){const w=x1-x0,d=z1-z0,m=new THREE.Mesh(new THREE.BoxGeometry(w,.2,d),[kerbMat,kerbMat,paveMat,paveMat,kerbMat,kerbMat]),u=m.geometry.attributes.uv;for(let i=8;i<12;i++)u.setXY(i,u.getX(i)*w/3,u.getY(i)*d/3);m.position.set((x0+x1)/2,.1,(z0+z1)/2);m.receiveShadow=true;scene.add(m)}
const split=(a,b,gaps,h)=>{const o=[];for(const g of[...gaps].sort((p,q)=>p-q)){o.push([a,g-h]);a=g+h}o.push([a,b]);return o.filter(s=>s[1]-s[0]>3)};
function rim([x0,z0,x1,z1],style,gaps={}){ // pavement and buildings round the outside, with gaps where routes leave
  for(const[side,lo,hi,at,nx,nz]of[['e',z0,z1,x1,-1,0],['w',z0,z1,x0,1,0],['n',x0,x1,z1,0,-1],['s',x0,x1,z0,0,1]]){const g=gaps[side]||[],P=(t,o)=>nx?[at-nx*o,t]:[t,at-nz*o],e=nx?0:10;
    for(const[a,b]of split(lo-e,hi+e,g,9)){const p=P(a,0),q=P(b,10);paveBox(min(p[0],q[0]),min(p[1],q[1]),max(p[0],q[0]),max(p[1],q[1]))}
    for(const[a,b]of split(lo-5,hi+5,g,14)){const M=chunk();row(M,...P(a,PAVE),...P(b,PAVE),nx,nz,9,style);flush(M)}
    for(const[a,b]of split(lo+5,hi-5,g,12)){const p=P(a,0),q=P(b,0);kerbs.push({x0:p[0],z0:p[1],x1:q[0],z1:q[1],nx,nz,style})}}}
const grassMat=std('grass',{color:0x23451f,roughness:.95},{map:'diffuseColor.rgb*=.5+texture2D(uNoise,vW.xz*.11).g;'});
function block([x0,z0,x1,z1],style,park){const s=new THREE.Shape(),X0=x0,X1=x1,Y0=-z1,Y1=-z0;s.moveTo(X0+2,Y0);s.lineTo(X1-2,Y0);s.quadraticCurveTo(X1,Y0,X1,Y0+2);s.lineTo(X1,Y1-2);s.quadraticCurveTo(X1,Y1,X1-2,Y1);s.lineTo(X0+2,Y1);s.quadraticCurveTo(X0,Y1,X0,Y1-2);s.lineTo(X0,Y0+2);s.quadraticCurveTo(X0,Y0,X0+2,Y0);
  const g=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false});g.rotateX(-PI/2);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v/3);const m=new THREE.Mesh(g,[paveMat,kerbMat]);m.receiveShadow=true;scene.add(m);
  const a=x0+PAVE,b=x1-PAVE,c=z0+PAVE,d=z1-PAVE;
  if(park){const l=new THREE.Mesh(new THREE.BoxGeometry(b-a,.12,d-c),grassMat);l.position.set((a+b)/2,.2,(c+d)/2);l.receiveShadow=true;scene.add(l);for(let x=a+3;x<b;x+=8.5)for(const z of[c+2.5,d-2.5])inst.tree.push({m:mtx(x,.2,z,rnd(6),rnd(.85,1.2)),c:pick(TREES[style])})}
  else{const M=chunk();row(M,a,d,b,d,0,1,9,style);row(M,a,c,b,c,0,-1,9,style);row(M,b,c+9,b,d-9,1,0,9,style);row(M,a,c+9,a,d-9,-1,0,9,style);flush(M)}
  for(const[p,q,u,v,nx,nz]of[[x0+3,z1,x1-3,z1,0,1],[x0+3,z0,x1-3,z0,0,-1],[x1,z0+3,x1,z1-3,1,0],[x0,z0+3,x0,z1-3,-1,0]])kerbs.push({x0:p,z0:q,x1:u,z1:v,nx,nz,style})}
function route(c,a,b,alongX){ // open road between two areas: pavement, painted compound wall and trees
  for(const s of[-1,1]){const M=chunk(),P=(t,o)=>alongX?[t,c+s*(9+o)]:[c+s*(9+o),t],p=P(a,0),q=P(b,PAVE);paveBox(min(p[0],q[0]),min(p[1],q[1]),max(p[0],q[0]),max(p[1],q[1]));
    const n=alongX?[0,-s]:[-s,0],k=Math.ceil((b-a)/9),l=(b-a)/k;for(let i=0;i<k;i++){const t=pick(TINTS),[x,z]=P(a+l*(i+.5),PAVE),f=frame(x,z,...n);M.trim.box(f,0,1.35,-.2,l-.5,2.7,.35,t);M.trim.box(f,0,2.78,-.2,l,.18,.6,C('#e8dcc0'));M.trim.box(f,-l/2,1.55,-.2,.6,3.1,.6,C('#e8dcc0'));const[tx,tz]=P(a+l*(i+rnd(.2,.8)),PAVE+3.2);inst.tree.push({m:mtx(tx,0,tz,rnd(6),rnd(1.1,1.6)),c:pick(TREES.route)})}
    flush(M);const u=P(a-8,0),v=P(b+8,0);kerbs.push({x0:u[0],z0:u[1],x1:v[0],z1:v[1],nx:n[0],nz:n[1],style:'route'})}}
rim([-EDGE,-EDGE,EDGE,EDGE],undefined,{e:[0],n:[0]});
rim(COLONY,'home',{w:[0],n:[240]});rim(CITY,'city',{s:[0,240]});
for(const a of AREAS)a.blocks.forEach((b,i)=>block(b,a.style,i===a.park));
route(0,112,160,true);route(0,112,190,false);route(240,80,190,false);
{ // worn lane dashes on the new roads (the bazaar's own markings are drawn by the road shader)
  const M=new Mesher,w=C('#fff'),dash=(x0,z0,x1,z1)=>{const L=hypot(x1-x0,z1-z0),h=x1!==x0;for(let t=1.5;t<L-3;t+=6){const x=h?x0+t:x0,z=h?z0:z0+t,a=h?3.3:.18,b=h?.18:3.3,X=x-(h?0:a/2),Z=z-(h?b/2:0),y=.014;M.quad([X,y,Z+b],[X+a,y,Z+b],[X+a,y,Z],[X,y,Z],[0,1,0],[0,0,1,1],w)}};
  dash(104,0,186,0);dash(0,104,0,202);dash(240,56,240,202);for(const x of[178,302])dash(x,-54,x,54);for(const z of[-62,62])dash(186,z,294,z);dash(240,-54,240,-10);dash(240,10,240,54);dash(188,0,230,0);dash(250,0,294,0);
  for(const x of[-1,79.67,160.33,241])dash(x,218,x,342);for(const z of[209,351])dash(8,z,232,z);for(const x of[8,89,170])dash(x,280,x+62,280);
  const m=M.build(std('dash',{color:0xb8ae92,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;m.layers.set(1);scene.add(m)}

/* ───────────────────────── neon signs ───────────────────────── */
const SIGNS=[['चाय','#ff3b6b'],['BAZAAR','#28d7ff'],['मिठाई','#ffb020'],['LASSI','#7dff6a'],['पान','#3dff9e'],['KEBAB','#ff5a28'],['होटल','#ff36d0'],['CINEMA','#ffd02a'],['जलेबी','#ff8a1f'],['RADIO','#4a8bff'],['साड़ी','#ff4fa3'],['BANGLES','#c06bff'],['ढाबा','#ff3b30'],['KULFI','#5af2ff'],['घंटाघर','#ffc040'],['OPEN','#ff2f55']];
const signC=canvas(2048,1024,(g,W,H)=>{g.fillStyle='#04050a';g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  SIGNS.forEach(([t,c],i)=>{const x=(i%4)*512,y=floor(i/4)*256;g.save();g.beginPath();g.rect(x,y,512,256);g.clip();g.shadowColor=c;g.strokeStyle=c;
    g.lineWidth=7;g.shadowBlur=26;g.beginPath();g.roundRect(x+26,y+26,460,204,i%3?34:100);g.stroke();
    const dev=/[^\x00-\x7f]/.test(t);let s=dev?132:112;g.font=`700 ${s}px "Rozha One",Mukta,sans-serif`;const w=g.measureText(t).width;if(w>380){s*=380/w;g.font=`700 ${s}px "Rozha One",Mukta,sans-serif`}
    g.lineWidth=9;for(let k=0;k<2;k++)g.strokeText(t,x+256,y+134);g.shadowBlur=6;g.fillStyle='#fff';g.globalAlpha=.88;g.fillText(t,x+256,y+134);g.restore()})});
{const M=new Mesher,B=new Mesher,W=C('#fff');
  const sign=(f,x,y,z,w,i)=>{const h=w/2,u=(i%4)/4,v=1-(floor(i/4)+1)/4;M.quad(f.at(x-w/2,y,z),f.at(x+w/2,y,z),f.at(x+w/2,y+h,z),f.at(x-w/2,y+h,z),f.n,[u+.004,v+.008,u+.246,v+.242],W)};
  buildings.forEach((b,j)=>{const f=b.f;if(b.kind==='home')return;if(j%3!==0||rnd()<.35){const i=floor(rnd(14)),w=b.kind?rnd(6,9):rnd(3.4,5),x=rnd(-1,1)*(b.w/2-w/2-.3),y=b.GF+.3;B.box(f,x,y+w/4,.3,w+.15,w/2+.15,.24,C('#15181f'));sign(f,x,y,.44,w,i);const p=f.at(x,0,2.6);glow(p[0],p[2],9,SIGNS[i][1],.55)}
    if(rnd()<.5){const i=floor(rnd(14)),s=pick([-1,1])*(b.w/2-.5),p=f.at(s,0,1.5),y=rnd(6.3,8);for(const k of[1,-1]){const q=frame(p[0],p[2],f.r[0]*k,f.r[2]*k);sign(q,0,y,.09,2.5,i);if(k>0)B.box(q,0,y+.62,0,2.6,1.36,.14,C('#15181f'))}
      const o=f.at(s,0,3.4);glow(o[0],o[2],7,SIGNS[i][1],.45)}});
  for(let k=0;k<4;k++){const[x,z]=rot(k,0,-3.72),f=frame(x,z,x/3.72,z/3.72);sign(f,0,6.75,.32,3.2,14)}
  const t=tex(signC,true,false),m=M.build(patch(new THREE.MeshBasicMaterial({map:t,color:C('#fff').multiplyScalar(2.6)}),'neon',{out:'{float s=fract(sin(dot(floor(vW.xz/4.),vec2(12.9,78.2)))*437.5);if(s>.86)outgoingLight*=.35+.65*step(.12,fract(sin(floor(uTime*14.+s*90.))*91.7));}'}));
  m.frustumCulled=false;scene.add(m,B.build(trimMat))}
