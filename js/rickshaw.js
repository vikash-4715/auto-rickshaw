/* Bazaar Drift: The auto-rickshaw model. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── the auto-rickshaw ─────────────────────────
   Local axes: +z forward, +y up, +x the driver's left. Built from smooth lofts, lathes and tubes. */
const auto=new THREE.Group(),rig=new THREE.Group(),body=new THREE.Group();auto.add(rig);rig.add(body);auto.scale.setScalar(1.18);scene.add(auto);
function blob({z0,z1,p0=4,p1=4,w,y0,y1,n=4,cx=0,rings=40,seg=56}){ // rounded loft between z0 and z1
  const fn=v=>typeof v==='function'?v:()=>v;w=fn(w);y0=fn(y0);y1=fn(y1);const pos=[],uv=[],ix=[];
  for(let i=0;i<=rings;i++){const s=-cos(i/rings*PI),z=lerp(z0,z1,(s+1)/2),p=s<0?p0:p1,e=pow(max(0,1-pow(abs(s),p)),1/p),W=w(z)*e,a=y0(z),b=y1(z),cy=(a+b)/2,H=(b-a)/2*e;
    for(let j=0;j<=seg;j++){const t=j/seg*2*PI-PI/2,c=cos(t),d=sin(t);pos.push(cx+W*sign(c)*pow(abs(c),2/n),cy+H*sign(d)*pow(abs(d),2/n),z);uv.push(j/seg,i/rings);
      if(i<rings&&j<seg){const q=i*(seg+1)+j,r=q+seg+1;ix.push(q,q+1,r,q+1,r+1,r)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const nm=g.attributes.normal;for(let i=0;i<=rings;i++){const a=i*(seg+1),b=a+seg,x=nm.getX(a)+nm.getX(b),y=nm.getY(a)+nm.getY(b),z=nm.getZ(a)+nm.getZ(b),l=hypot(x,y,z)||1;nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b,x/l,y/l,z/l)}
  return g}
function sheet(nu,nv,f){const g=new THREE.PlaneGeometry(1,1,nu,nv),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,...f(p.getX(i)+.5,p.getY(i)+.5));g.computeVertexNormals();return g}
const paintU={uPA:{value:V3(.012,.27,.115)},uPB:{value:V3(1,.62,.03)}};
const paint=patch(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.34,metalness:.15,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.7}),'paint',{ // two-tone livery with a white pinstripe
  uniforms:paintU,fp:'uniform vec3 uPA,uPB;',map:`{float y=vO.y,e=fwidth(y)+.001;vec3 gr=uPA,ye=uPB;vec3 k=mix(gr,ye,smoothstep(.835-e,.835+e,y));
   k=mix(k,vec3(.9,.86,.75),smoothstep(.812-e,.812,y)*smoothstep(.832+e,.832,y));k=mix(k,vec3(.9,.86,.75),smoothstep(.788-e,.788,y)*smoothstep(.794+e,.794,y));k*=.6+.4*smoothstep(.3,.5,y);diffuseColor.rgb=k;}`});
const METAL={out:'{vec3 rr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);outgoingLight+=bazaar(vec3(vW.x,1.,vW.z)+rr*5.,bzN)*metalnessFactor*(.05+.20*smoothstep(-.1,.5,rr.y)*smoothstep(1.,.3,rr.y));}'};
const M={paint,
  hood:patch(new THREE.MeshPhysicalMaterial({color:0xffc526,roughness:.42,clearcoat:.45,clearcoatRoughness:.25,side:THREE.DoubleSide,envMapIntensity:1.4}),'hood',{map:'diffuseColor.rgb*=.9+.2*texture2D(uNoise,vO.xz*.9).g;if(!gl_FrontFacing)diffuseColor.rgb*=.22;'}),
  chrome:std('bright',{color:0xf0f3f8,metalness:1,roughness:.07,envMapIntensity:3},METAL),
  steel:std('bright',{color:0xa8adb5,metalness:.95,roughness:.28,envMapIntensity:1.8},METAL),
  black:std('chrome',{color:0x0d0e10,roughness:.45}),rubber:std('chrome',{color:0x121213,roughness:.86}),
  seat:std('chrome',{color:0x6b1420,roughness:.5}),khaki:std('chrome',{color:0xb08d55,roughness:.85}),skin:std('chrome',{color:0x7a4c30,roughness:.6}),
  glass:new THREE.MeshPhysicalMaterial({color:0x9fc4d8,roughness:.04,metalness:0,transparent:true,opacity:.22,envMapIntensity:3,side:THREE.DoubleSide,depthWrite:false}),
  dark:std('chrome',{color:0x0a1016,roughness:.06,metalness:.4,envMapIntensity:2.2}),
  head:new THREE.MeshBasicMaterial({color:C('#fff0cf').multiplyScalar(5)}),tail:new THREE.MeshStandardMaterial({color:0x500505,emissive:0xff1408,emissiveIntensity:2,roughness:.2}),amber:new THREE.MeshStandardMaterial({color:0x6a3000,emissive:0xff7a10,emissiveIntensity:.8,roughness:.2}),
  flower:std('chrome',{color:0xff7a08,roughness:.8}),flower2:std('chrome',{color:0xffc414,roughness:.8})};
const parts={};const add=(k,...g)=>(parts[k]??=[]).push(...g);
const LR=[-1,1];
// shell
add('paint',blob({z0:.42,z1:1.27,p0:9,p1:2.4,w:z=>lerp(.63,.40,smooth(.55,1.27,z)),y0:z=>lerp(.32,.53,smooth(.6,1.1,z)),y1:z=>lerp(1.06,.94,smooth(.5,1.2,z)),n:3.4,rings:64,seg:88}),
  blob({z0:-1.3,z1:-.72,p0:5,p1:9,w:.665,y0:.33,y1:1.0,n:5.5,rings:48,seg:88}),blob({z0:-.95,z1:.62,p0:8,p1:8,w:.6,y0:.27,y1:.37,n:5,rings:24}));
for(const s of LR){add('paint',blob({z0:-1.27,z1:-.2,p0:4,p1:3,w:.055,y0:.33,y1:z=>lerp(1,.86,smooth(-.6,-.2,z)),n:4,cx:s*.625,rings:40,seg:40}));
  add('paint',T(new THREE.TorusGeometry(.315,.075,16,48,PI),s*.66,.27,-.82,0,PI/2,0,[1,1,1.1]));
  add('black',T(new THREE.TorusGeometry(.32,.028,10,48,PI),s*.735,.27,-.82,0,PI/2,0))}
// canopy: one curved skin that closes round the back
const hoodTop=z=>1.80-.075*pow((z+.25)/.9,2),zf=.70,zr=-1.27;
const hood=(u,v,o=0)=>{const s=1-2*v,k=s>0?1:pow(1-pow(abs(s),7),1/7),z=lerp(zf,zr,v),bot=lerp(1.44,.965,smooth(-.18,-.42,z)),cy=1.44,W=.672+o;let x,y;const a=.17;
  if(u<a){x=-W;y=lerp(bot,cy,u/a)}else if(u>1-a){x=W;y=lerp(cy,bot,(u-1+a)/a)}else{const t=PI*(1-(u-a)/(1-2*a)),c=cos(t),d=sin(t);x=W*sign(c)*pow(abs(c),2/3);y=cy+(hoodTop(z)+o-cy)*pow(abs(d),2/3)}
  return[x*k,bot+(y-bot)*k,z-o*(v>.5?1:-1)]};
add('hood',sheet(72,72,(u,v)=>hood(u,.5-.5*cos(v*PI))));
const edge=(f,n=40)=>[...Array(n+1)].map((_,i)=>f(i/n));
add('black',Tube(edge(t=>hood(t,.0,.004)),.017,90,8),...[.24,.5].map(v=>Tube(edge(t=>hood(lerp(.12,.88,t),v,-.012)),.013,80,6)));
for(const s of[0,1])add('black',Tube(edge(t=>hood(s,lerp(0,.93,t),.004),60),.014,120,8));
add('chrome',...[0,1].map(s=>Tube(edge(t=>hood(s?.84:.16,lerp(.02,.9,t),.012)),.0085,80,6)));
// windscreen, pillars, wiper
const screen=(u,v)=>{const x=(u-.5)*2;return[x*lerp(.56,.60,v),lerp(1.0,1.70,v),lerp(.92,.64,v)-.13*x*x]};
add('glass',sheet(24,12,screen));add('black',Tube([...edge(t=>screen(t,0),14),...edge(t=>screen(1,t),8).slice(1),...edge(t=>screen(1-t,1),14).slice(1),...edge(t=>screen(0,1-t),8).slice(1,-1)],.021,150,8,true),
  Tube([[.12,1.02,.94],[.05,1.2,.875],[-.04,1.36,.81]],.007,10,5));
for(const s of LR){add('black',Tube([[s*.63,.98,-.28],[s*.645,1.2,-.3],[s*.645,1.46,-.32]],.018,12,8));
  add('chrome',Tube([[s*.64,.5,.4],[s*.65,.86,.36],[s*.6,.95,.3]],.014,16,8),Tube([[s*.57,1.18,.72],[s*.70,1.24,.80],[s*.80,1.30,.78]],.010,16,8),T(Ball(.075,24,16),s*.82,1.30,.785,0,0,0,[1,.72,.35]),T(Cyl(.012,.012,.42,8),s*.6,1.12,-.24,PI/2));
  add('dark',T(Ball(.066,24,16),s*.82,1.30,.772,0,0,0,[1,.72,.32]))}
// lamps and trim on the nose
const lamp=(x,y,z,r)=>{add('chrome',T(Lathe([[r*.55,-.12],[r*.95,-.06],[r*1.16,0],[r*1.2,.02],[r*1.08,.035],[r,.02]],40),x,y,z,PI/2));add('head',T(Ball(r,28,14),x,y,z+.004,0,0,0,[1,1,.32]))};
for(const s of LR){lamp(s*.265,.76,1.17,.088);add('amber',T(Ball(.042,20,12),s*.42,.76,1.02,0,0,0,[1,.8,.8]));add('chrome',T(new THREE.TorusGeometry(.043,.008,8,28),s*.425,.76,1.035,0,s*.6))}
add('chrome',T(Lathe([[0,.02],[.045,.012],[.06,0],[.05,-.02]],32),0,.865,1.268,PI/2-.3),...[.66,.70,.74].map(y=>T(RBox(.24,.012,.02,.005,2),0,y,1.265)));
add('chrome',Tube([[-.56,.44,.86],[-.50,.44,1.22],[-.30,.44,1.43],[0,.44,1.48],[.30,.44,1.43],[.50,.44,1.22],[.56,.44,.86]],.030,90,16),Tube([[-.40,.60,1.20],[-.26,.60,1.38],[0,.60,1.44],[.26,.60,1.38],[.40,.60,1.20]],.019,60,12),...LR.flatMap(s=>[T(Cyl(.017,.017,.17,12),s*.27,.52,1.41),T(Ball(.034,16,12),s*.56,.44,.86)]),
  Tube([[-.60,.40,-1.12],[-.55,.40,-1.36],[0,.40,-1.42],[.55,.40,-1.36],[.60,.40,-1.12]],.027,70,14),...LR.map(s=>T(Ball(.031,16,12),s*.60,.40,-1.12)));
// tail
for(const s of LR){add('chrome',T(RBox(.15,.24,.05,.022,5),s*.50,.72,-1.292));add('tail',T(RBox(.118,.125,.05,.02,5),s*.50,.765,-1.306));add('amber',T(RBox(.118,.055,.05,.016,5),s*.50,.655,-1.306))}
add('black',...[...Array(6)].map((_,i)=>T(RBox(.52,.014,.03,.005,2),0,.47+i*.03,-1.305)),T(RBox(.10,.10,.35,.03,3),-.3,.3,-1.15));add('steel',T(Cyl(.022,.022,.34,14),-.3,.29,-1.36,PI/2));
add('dark',sheet(20,8,(u,v)=>{const x=.5-u;return[x*.86*(1-.12*v),1.33+v*.24,zr-.012+abs(x)**4*.35]}));
add('black',Tube([[-.44,1.32,-1.262],[0,1.315,-1.284],[.44,1.32,-1.262],[.41,1.45,-1.265],[.38,1.585,-1.262],[0,1.59,-1.284],[-.38,1.585,-1.262],[-.41,1.45,-1.265]],.014,90,7,true));
// seats, dash, driver
add('seat',T(RBox(1.12,.16,.44,.06),0,.66,-.52),T(RBox(1.12,.44,.12,.05),0,.92,-.74,-.14),T(RBox(.52,.12,.34,.05),0,.68,.06),T(RBox(.46,.3,.07,.03),0,.9,-.12,-.1));add('black',T(RBox(.5,.3,.3,.04),0,.5,.06),T(RBox(1.1,.32,.4,.04),0,.46,-.52),T(RBox(.9,.08,.14,.03),0,1.02,.56));
add('chrome',Tube([[-.30,1.06,.34],[-.16,1.10,.42],[0,1.08,.46],[.16,1.10,.42],[.30,1.06,.34]],.014,30,8),Tube([[-.56,1.12,-.16],[0,1.12,-.17],[.56,1.12,-.16]],.014,16,8));add('rubber',...LR.map(s=>T(Cyl(.02,.02,.12,10),s*.31,1.06,.335,0,0,PI/2)));
add('khaki',T(Lathe([[0,0],[.15,.01],[.155,.18],[.18,.36],[.16,.45],[.06,.5],[0,.5]],28),0,.72,.04,.1,0,0,[1.1,1,.78]),...LR.flatMap(s=>[Tube([[s*.18,1.14,.07],[s*.27,.98,.12],[s*.28,1.0,.24]],.05,14,10),Tube([[s*.09,.75,.08],[s*.13,.78,.35],[s*.14,.5,.48]],.07,16,10)]));
add('skin',T(Ball(.105,24,18),0,1.34,.11,0,0,0,[.88,1.12,1]),T(Cyl(.045,.05,.12,12),0,1.22,.09),...LR.map(s=>Tube([[s*.28,1.0,.24],[s*.29,1.05,.33]],.036,6,8)));add('black',T(Ball(.112,24,14),0,1.372,.09,0,0,0,[.92,1,1]));
// the passenger on the back seat, shown while a ride is on
const rider=new THREE.Group();rider.visible=false;body.add(rider);
rider.add(new THREE.Mesh(join([T(Lathe([[0,0],[.16,.01],[.165,.2],[.19,.38],[.16,.46],[.06,.5],[0,.5]],24),0,.74,-.5,-.08,0,0,[1.1,1,.78]),...LR.map(s=>Tube([[s*.1,.78,-.45],[s*.12,.8,-.2],[s*.12,.5,-.12]],.07,12,8))]),std('chrome',{color:0xd6d9e6,roughness:.8})),new THREE.Mesh(T(Ball(.108,20,14),0,1.36,-.53,0,0,0,[.9,1.12,1]),M.skin),new THREE.Mesh(T(Ball(.115,20,12),0,1.39,-.555),M.black));
// marigold garland across the windscreen and the rear window
for(let i=0;i<34;i++){const t=i/33,p=screen(lerp(.04,.96,t),1);add(i&1?'flower':'flower2',T(new THREE.IcosahedronGeometry(.027,1),p[0],p[1]-.05-.10*sin(t*PI),p[2]+.05));}
for(let i=0;i<30;i++){const t=i/29;add(i&1?'flower':'flower2',T(new THREE.IcosahedronGeometry(.024,1),lerp(-.46,.46,t),1.62-.075*sin(t*3*PI)**2,-1.292))}
// front fork and mudguard, then wheels
const steerG=new THREE.Group();steerG.position.set(0,.26,1.08);body.add(steerG);
const mud=new THREE.Mesh(strip(T(new THREE.TorusGeometry(.30,.075,14,40,PI*.8),0,0,0,0,-PI/2,0,[1,1,1]).applyMatrix4(new THREE.Matrix4().makeRotationX(-.3))),M.black);steerG.add(mud,new THREE.Mesh(join(LR.map(s=>Tube([[s*.095,0,0],[s*.10,.2,-.04],[s*.06,.42,-.1]],.02,10,8))),M.steel));
const wheelG={rubber:join([T(Lathe([[.155,-.062],[.185,-.072],[.225,-.070],[.248,-.052],[.256,-.022],[.257,0],[.256,.022],[.248,.052],[.225,.070],[.185,.072],[.155,.062]],72),0,0,0,0,0,PI/2),
    ...[...Array(44)].flatMap((_,i)=>[-1,1].map(s=>T(RBox(.045,.016,.02,.004,1),s*.027,0,0).applyMatrix4(new THREE.Matrix4().makeRotationX((i+(s>0?.5:0))/44*2*PI).multiply(new THREE.Matrix4().makeTranslation(0,.257,0)))))]),
  steel:join([T(Lathe([[.05,-.02],[.09,-.015],[.12,-.04],[.15,-.058],[.166,-.064],[.17,-.055],[.155,-.04],[.155,.04],[.17,.055],[.166,.064],[.15,.058],[.12,.04],[.09,.015],[.05,.02],[.05,-.02]],56),0,0,0,0,0,PI/2)]),
  chrome:join([-1,1].flatMap(s=>[T(Ball(.052,24,14),s*.03,0,0,0,0,0,[.7,1,1]),...[0,1,2,3,4].map(i=>T(Cyl(.0095,.0095,.03,6),s*.03,cos(i*1.2566)*.075,sin(i*1.2566)*.075,0,0,PI/2))])),
  black:join([-1,1].flatMap(s=>[...Array(8)].map((_,i)=>T(Cyl(.016,.016,.012,14),s*.031,cos(i*PI/4)*.112,sin(i*PI/4)*.112,0,0,PI/2))))};
const wheels=[[0,0,0,steerG],[.60,.26,-.82,rig],[-.60,.26,-.82,rig]].map(([x,y,z,p])=>{const g=new THREE.Group();for(const k in wheelG)g.add(new THREE.Mesh(wheelG[k],M[k]));g.position.set(x,y,z);if(p===steerG)g.scale.x=.9;p.add(g);return g});
for(const k in parts){const m=new THREE.Mesh(join(parts[k]),M[k]);if(k==='glass')m.renderOrder=3;body.add(m)}
let setPlate; // redraws the number plate to match the paint
{ // painted lettering and number plate
  const dec=(w,h,W,H,y,z,draw,rx=0)=>{const c=canvas(W,H,draw),t=tex(c,true,false),m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),std('decal',{map:t,transparent:true,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(0,y,z);m.rotation.set(rx,PI,0);body.add(m);return{g:c.getContext('2d'),t,W,H,m}};
  const txt=(g,t,s,c,x,y)=>{g.font=`700 ${s}px "Rozha One",serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=s*.12;g.strokeStyle='#fff3d0';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};
  dec(.94,.15,1024,164,1.165,-1.283,(g,W,H)=>txt(g,'HORN OK PLEASE',104,'#b3161b',W/2,H/2+6));
  dec(.46,.115,512,128,.905,-1.309,(g,W,H)=>txt(g,'फिर मिलेंगे',78,'#0c5a3a',W/2,H/2+8));
  const pl=dec(.36,.105,512,150,.725,-1.311,()=>{});Object.assign(pl.m.material,{emissiveMap:pl.t,emissive:C('#fff'),emissiveIntensity:.5}); // lit by a small plate lamp
  setPlate=([text,bg,ink])=>{const{g,t,W,H}=pl;g.clearRect(0,0,W,H);g.fillStyle=bg;g.beginPath();g.roundRect(0,0,W,H,16);g.fill();g.strokeStyle=ink;g.lineWidth=7;g.beginPath();g.roundRect(8,8,W-16,H-16,12);g.stroke();g.fillStyle=ink;g.font='700 70px Mukta,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2+6,W-50);t.needsUpdate=true}}
auto.traverse(o=>{if(o.isMesh){o.castShadow=[M.paint,M.hood,M.rubber,M.black].includes(o.material);o.receiveShadow=false}});
const blobShadow=new THREE.Mesh(new THREE.PlaneGeometry(2.9,4.3),new THREE.MeshBasicMaterial({map:tex(canvas(128,128,(g)=>{const q=g.createRadialGradient(64,64,8,64,64,63);q.addColorStop(0,'rgba(0,0,0,.95)');q.addColorStop(.55,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}),true,false),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
blobShadow.rotation.set(-PI/2,0,0,'YXZ');blobShadow.position.y=.015;blobShadow.layers.set(1);scene.add(blobShadow);
