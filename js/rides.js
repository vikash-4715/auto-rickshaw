/* Bazaar Drift: Driving, wallet, stops, levels and fares. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── driving ───────────────────────── */
const car={x:0,z:-74,h:0,vx:0,vz:0,w:0,grip:7,speed:0,slip:0,steer:0,roll:0,lift:0,pitch:0,spin:0,lean:0,shake:0};
const game={on:false,over:false,paused:false,level:1,jobs:[],j:0,aboard:false,time:0,total:0,extra:0,tip:0,earned:0,trip:0,hold:0,near:false,pend:0,dt:0,gap:0,mult:1,msg:0,route:[],left:0};
const inr=v=>'₹'+round(v).toLocaleString('en-IN');

/* ───────────────────────── wallet and save ─────────────────────────
   Everything earned lives in one small record, kept by the platform. The save code is the same record as text. */
const UPG=[{id:'engine',name:'Tuned engine',text:'Quicker pick-up and a higher top speed.',cost:[300,800,1800]},{id:'tyres',name:'Grippy tyres',text:'Turns harder and straightens sooner after a slide.',cost:[250,700,1500]},{id:'seat',name:'Cushioned seat',text:'Happy passengers tip more: 25% extra for each step.',cost:[200,600,1400]}];
const PAINT=[{name:'Delhi green',cost:0,a:[.012,.27,.115],b:[1,.62,.03],hood:'#ffc526',plate:['DL 1R 2047','#f0b90c','#111111']},{name:'Mumbai black',cost:400,a:[.012,.012,.015],b:[1,.62,.03],hood:'#ffc526',plate:['MH 01 R 1857','#0c0c0e','#ffc93c']},{name:'Jaipur pink',cost:600,a:[.55,.02,.17],b:[1,.72,.55],hood:'#ff86a8',plate:['RJ 14 R 1727','#fff4f6','#a3103f']},{name:'Jodhpur blue',cost:800,a:[.01,.07,.42],b:[.75,.85,.95],hood:'#2f86dc',plate:['RJ 19 R 1459','#f2f7ff','#123f9c']}];
const KEY='bazaar-drift-save',int=(v,a,b)=>clamp(floor(+v)||0,a,b);
function clean(o){o=o&&typeof o==='object'?o:{};const st={};for(const k in o.stars||{}){const n=int(k,0,999);if(n)st[n]=int(o.stars[k],1,3)}
  const own=[...new Set([0,...(Array.isArray(o.own)?o.own:[]).map(v=>int(v,0,PAINT.length-1))])];
  return{v:1,cash:int(o.cash,0,9999999),level:max(1,int(o.level,1,999)),rides:int(o.rides,0,1e6),stars:st,up:Object.fromEntries(UPG.map(u=>[u.id,int(o.up?.[u.id],0,3)])),own,mute:!!o.mute,quiet:!!o.quiet,view:['portrait','landscape'].includes(o.view)?o.view:'',last:o.last?int(o.last,1,max(1,int(o.level,1,999))):max(1,int(o.level,1,999)),paint:own.includes(+o.paint)?+o.paint:0}}
const readSave=()=>{let o=BOOT.save;if(typeof o==='string')try{o=JSON.parse(o)}catch{o=null}return clean(o)};
let save=readSave(),synced=BOOT.loaded,again; // synced: the stored save has been read, so it is safe to write over it
let kept=host.live;// the stored save arrived after play began: add what was earned meanwhile to it, so nothing is lost
function joinSave(o,n){const st={...o.stars};for(const k in n.stars)st[k]=max(st[k]||0,n.stars[k]);const up={};for(const u of UPG)up[u.id]=max(o.up[u.id],n.up[u.id]);
  return clean({...o,cash:o.cash+n.cash,rides:o.rides+n.rides,level:max(o.level,n.level),last:n.level>o.level?n.last:o.last,stars:st,up,own:[...o.own,...n.own]})}
function store(){clearTimeout(again);if(synced)host.store(KEY,JSON.stringify(save)).then(()=>{kept=true},()=>{kept=false;again=setTimeout(store,5000)});else kept=false;$('menu').textContent='Wallet '+inr(save.cash)}
const sum=t=>{let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;return h.toString(36)};
const encode=()=>{const t=btoa(JSON.stringify(save));return'BD1-'+t+'-'+sum(t)};
const decode=c=>{const m=/^BD1-([A-Za-z0-9+/=]+)-([a-z0-9]+)$/.exec(c.replace(/\s/g,''));if(!m||sum(m[1])!==m[2])return null;try{return clean(JSON.parse(atob(m[1])))}catch{return null}};
function dress(){const p=PAINT[save.paint];paintU.uPA.value.set(...p.a);paintU.uPB.value.set(...p.b);M.hood.color.set(p.hood);setPlate(p.plate)}

/* ───────────────────────── stops, shortest roads and levels ───────────────────────── */
const PLACES=[['Ghanta Ghar',0,-13],['Chai Adda',22,22],['Mithai Gali',-22,22],['Kapda Bazaar',22,-22],['Radio House',-22,-22],['Cinema Chowk',62,5.5],['Paan Corner',-62,-5.5],['Lassi Corner',5.5,62],['Sabzi Mandi',-5.5,-56],['Railway Station',97,97],['Purana Qila',-97,97],['Bus Adda',97,-97],['Hawa Mahal',-97,-97],['Kulfi Point',97,40],['Phool Bazaar',-97,-40],
  ['Mill Road',45,97],['Gol Market',-45,97],['Post Office',45,-97],['Sabun Gali',-45,-97],['Kitab Ghar',97,-45],['Chandni Baug',-97,45],['Stadium Gate',97,18],['Lake View',-97,0],['Mela Ground',18,97],['Truck Stand',0,-97],
  ['City Hospital',76,-5.5],['Sharma Dhaba',-76,5.5],['Masala Gali',-5.5,76],['Bartan Bazaar',5.5,-46],['Tower Garden',0,13],
  // Bridge Road and Gulmohar Colony, from level 4
  ['Toll Naka',135,5.5,4],['Gulmohar Gate',174,24,4],['Colony School',174,-38,4],['Shivaji Park',244,-28,4],['Bandstand',244,30,4],['Water Tank',306,-34,4],['A Block',306,30,4],['Milk Booth',206,66,4],['Nursery Road',280,66,4],['Community Hall',270,-66,4],['Dispensary',206,-66,4],['Tailor Street',268,-4,4],
  // Station Road and New City, from level 7
  ['Station Road',-5.5,150,7],['IT Park',40,204,7],['Metro Station',110,204,7],['Mall Road',195,204,7],['Airport Gate',246,240,7],['Tech Tower',246,320,7],['Grand Hotel',200,356,7],['Food Court',115,356,7],['Film City',40,356,7],['Press Colony',-6,315,7],['High Court',-6,245,7],['City Gate',84,244,7],['Bank Street',120,284,7],['Stock Exchange',200,276,7],['University',75.5,315,7],['Book Fair',164.5,315,7],['Sky Plaza',156,240,7],
  // Canal Road, from level 10
  ['Canal View',245.5,110,10],['Boat Club',234.5,160,10]]
  .map(([name,x,z,lv=1])=>{const e=.1;let nx=sdf(x+e,z)-sdf(x-e,z),nz=sdf(x,z+e)-sdf(x,z-e);const l=hypot(nx,nz)||1;nx/=l;nz/=l;let d=sdf(x,z)+.8;while(d<14&&sdf(x-nx*d,z-nz*d)>-.6)d+=.3; // step back until the passenger is on the pavement
    return{name,x,z,lv,px:x-nx*d,pz:z-nz*d,yaw:atan2(nx,nz)}});
{ // an enamel name board at every stop, all drawn from one texture in one draw call
  const n=PLACES.length,R=Math.ceil(n/4),M=new Mesher,P=new Mesher,w=C('#fff'),dk=C('#20302b');
  const t=tex(canvas(2048,R*128,g=>{g.textAlign='center';g.textBaseline='middle';PLACES.forEach((p,i)=>{const x=i%4*512,y=floor(i/4)*128;g.fillStyle='#0d3f8f';g.fillRect(x,y,512,128);g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(x+10,y+10,492,108);g.fillStyle='#fff';g.font='700 66px Mukta,Arial,sans-serif';g.fillText(p.name,x+256,y+70,460)})}),true,false);
  PLACES.forEach((p,i)=>{const nx=sin(p.yaw),nz=cos(p.yaw),f=frame(p.px+nx*.4,p.pz+nz*.4,nx,nz),u=(i%4)/4,v=1-(floor(i/4)+1)/R,a=2.3;P.box(f,a-1.1,1.8,0,.09,3.6,.09,dk);P.box(f,a+1.1,1.8,0,.09,3.6,.09,dk);P.box(f,a,3.3,0,2.7,.74,.08,dk);
    for(const k of[1,-1]){const q=frame(f.at(a,0,0)[0],f.at(a,0,0)[2],nx*k,nz*k);M.quad(q.at(-1.3,2.97,.05),q.at(1.3,2.97,.05),q.at(1.3,3.62,.05),q.at(-1.3,3.62,.05),q.n,[u,v,u+.25,v+1/R],w)}});
  scene.add(M.build(new THREE.MeshBasicMaterial({map:t,color:C('#fff').multiplyScalar(.8)})),P.build(trimMat))}
const NODES=[],node=(x,z,lv=1)=>NODES.push({x,z,lv});for(let i=0;i<8;i++)node(sin(i*PI/4)*23,cos(i*PI/4)*23);for(const[a,b]of[[0,46],[0,93],[93,93]])for(let k=0;k<4;k++)node(...rot(k,a,b));
for(const x of[178,240,302])for(const z of[-62,0,62])node(x,z,4);for(const x of[-1,79.67,160.33,241])for(const z of[209,280,351])node(x,z,7);
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const clear=(a,b)=>{const n=Math.ceil(dist(a,b)/2);for(let i=1;i<n;i++){const t=i/n;if(sdf(lerp(a.x,b.x,t),lerp(a.z,b.z,t))<.7)return false}return true};
const graphs={};function graph(){ // shortest roads between junctions, worked out once for each set of open areas
  const key=UNLOCK.filter(l=>l<=openLevel).length;if(graphs[key])return graphs[key];const N=NODES.filter(n=>n.lv<=openLevel),D=N.map((a,i)=>N.map((b,j)=>i===j?0:clear(a,b)?dist(a,b):1e9)),X=N.map(()=>N.map((_,j)=>j));
  for(let k=0;k<N.length;k++)for(let i=0;i<N.length;i++)for(let j=0;j<N.length;j++)if(D[i][k]+D[k][j]<D[i][j]-1e-6){D[i][j]=D[i][k]+D[k][j];X[i][j]=X[i][k]}
  return graphs[key]={N,D,X,ends:new Map}}
function links(g,o){let e=g.ends.get(o);if(!e){e=[];g.N.forEach((n,i)=>{if(clear(o,n))e.push([i,dist(o,n)])});if(o.name)g.ends.set(o,e)}return e}
function nav(p,q){if(clear(p,q))return{d:dist(p,q),path:[q]};const g=graph(),Q=links(g,q);let best=1e8,A=-1,B=-1;for(const[i,a]of links(g,p))for(const[j,b]of Q){const c=a+g.D[i][j]+b;if(c<best){best=c;A=i;B=j}}
  if(A<0)return{d:dist(p,q),path:[q]};const path=[g.N[A]];while(A!==B){A=g.X[A][B];path.push(g.N[A])}path.push(q);return{d:best,path}}
const NAMES=['Meena','Raju','Farida','Arjun','Lakshmi','Imran','Kavita','Gurpreet','Dolly','Suresh','Zoya','Bunty'],BASE=30,PER_M=.5;
const STARTS=[{x:0,z:-74,h:0,lv:1},{x:178,z:-36,h:0,lv:5},{x:79.67,z:226,h:0,lv:8}],plans=new Map;
function plan(n){ // the same level number always gives the same rides
  if(plans.has(n))return plans.get(n);const keep=openLevel;openLevel=n;const fresh=max(...UNLOCK.filter(l=>l<=n)),SS=STARTS.filter(s=>s.lv<=n),start=SS[n%SS.length];let q=n*7919+13;const R=()=>(q=q*48271%2147483647)/2147483647;R();R();const rides=min(6,2+floor((n-1)/2)),far=95+n*14,jobs=[];let at=start,total=0,lastK=-1;
  const choose=(from,lo,hi)=>{const o=PLACES.filter(p=>p!==from&&p.lv<=n).map(p=>({p,d:nav(from,p).d})).filter(o=>o.d>=lo).sort((a,b)=>a.d-b.d),k=o.filter(o=>o.d<=hi);if(fresh>1&&R()<.5){const f=o.filter(o=>o.p.lv===fresh&&o.d<=max(hi,430));if(f.length)return f[floor(R()*f.length)]}const s=k.length?k:o.slice(0,2);return s[floor(R()*s.length)]};
  for(let i=0;i<rides;i++){const a=choose(at,18,min(far*.7,150)),b=choose(a.p,55,far);let k=floor(R()*3);if(k===lastK)k=(k+1)%3;lastK=k;jobs.push({from:a.p,to:b.p,m:round(b.d),name:NAMES[floor(R()*NAMES.length)],kind:k});total+=a.d+b.d;at=b.p}
  openLevel=keep;const L={jobs,start,time:Math.ceil((total/min(14,7.6+n*.4)+rides*7+6)/5)*5};plans.set(n,L);return L}
function setAreas(n){openLevel=n;for(const g of gates)g.visible=g.lv>n;drawBase()}
const key={},btn={},pad={x:0,gas:false,back:false,side:false};
// The auto never drives itself: with neither Go nor Back held it brakes and stays parked.
// On phones Drift, or the pad held straight left or right, keeps the power on, but only once the auto is already rolling.
const input=()=>({steer:clamp((key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0)+pad.x,-1,1),
  gas:key.ArrowUp||key.KeyW||pad.gas||((btn.tDrift||pad.side)&&!pad.back&&car.vf>3.5)?1:0,back:key.ArrowDown||key.KeyS||pad.back?1:0,drift:!!(key.Space||btn.tDrift)});
const job=()=>game.jobs[game.j],stop=()=>game.aboard?job().to:job().from;
function place(set,k,p){guests[set].forEach((g,i)=>{g.visible=i===k&&!!p;if(g.visible){g.setMatrixAt(0,mtx(p.px,.2,p.pz,p.yaw,1.05));g.instanceMatrix.needsUpdate=true}})}
function reset(level=game.level){if(save.last!==level){save.last=level;store()}setAreas(level);const L=plan(level);Object.assign(car,{x:L.start.x,z:L.start.z,h:L.start.h,vx:0,vz:0,w:0,grip:7,speed:0,slip:0,steer:0,roll:0,lift:0,pitch:0,lean:0,shake:0});
  Object.assign(game,{on:true,over:false,paused:false,level,jobs:L.jobs,j:0,aboard:false,time:L.time,total:L.time,extra:0,tip:0,earned:0,trip:0,hold:0,pend:0,dt:0,gap:0,mult:1});
  host.say('level_started',{world:'bazaar',level:String(level)});resetCrates();smoke.life.fill(0);skA.fill(0);skG.attributes.aA.needsUpdate=true;skL[0]=skL[1]=null;$('slide').className='';$('panel').hidden=$('sheet').hidden=true;document.body.classList.add('riding');for(const id of['meter','restart','job','map'])$(id).hidden=false;
  rider.visible=false;place(1,-1);place(0,job().kind,job().from);aim();document.activeElement?.blur?.();snap=true;if(OPENS[level]){slideMsg(OPENS[level],'is open now');game.msg=2.6}}
let aimT=0;function aim(){const n=nav(car,stop());game.route=n.path;game.left=n.d;aimT=.2;const J=job(),el=$('job');el.className=game.aboard?'drop':'';el.textContent=game.aboard?'Drop '+J.name+' at ':'Pick up '+J.name+' at ';const b=document.createElement('b'),s=document.createElement('small');b.textContent=stop().name;s.textContent=(game.near?'Stop inside the ring':round(n.d)+' m by road')+' · ride '+(game.j+1)+' of '+game.jobs.length;el.append(b,s);drawMap()}
const meterFare=()=>game.aboard?BASE+PER_M*min(game.trip,job().m):0;
function arrive(){bank();const J=job();if(!game.aboard){game.aboard=true;game.trip=0;rider.visible=true;place(0,-1);slideMsg(J.name+' is in','to '+J.to.name);game.msg=1.6;sfx.ding()}
  else{ // the bill uses the shortest road distance, so a detour never costs the passenger more
    const way=round(PER_M*J.m),tip=round(game.tip),fare=BASE+way+tip;game.earned+=fare;save.cash+=fare;save.rides++;store();game.aboard=false;game.tip=0;rider.visible=false;place(1,J.kind,J.to);
    slideMsg('+'+inr(fare),'₹'+BASE+' base + ₹'+way+' for '+J.m+' m'+(tip?' + ₹'+tip+' tips':''));game.msg=2.6;sfx.cash();
    if(++game.j>=game.jobs.length){game.j--;finish(true);return}place(0,job().kind,job().from)}
  aim()}
function stars(n){return'★'.repeat(n)+'☆'.repeat(3-n)}
function finish(won){game.on=false;game.over=true;game.pend=game.hold=0;host.say(won?'level_completed':'level_failed',{world:'bazaar',level:String(game.level)});$('slide').className='';for(const id of['job','map'])$(id).hidden=true;document.body.classList.remove('riding');place(0,-1);rider.visible=false;const n=game.level;
  if(won){const left=floor(game.time),bonus=left*2,st=left>=game.total*.3?3:left>=game.total*.14?2:1;save.cash+=bonus;save.stars[n]=max(st,save.stars[n]||0);save.level=max(save.level,n+1);save.last=n+1;store();
    $('pTitle').textContent='Level '+n+' clear';$('pText').textContent=stars(st)+'  Fares '+inr(game.earned)+' and '+inr(bonus)+' for '+left+' seconds left. Wallet: '+inr(save.cash)+'.'+(OPENS[n+1]?' New area open: '+OPENS[n+1]+'!':'');game.level=n+1}
  else{$('pTitle').textContent='Time up';$('pText').textContent='You finished '+game.j+' of '+game.jobs.length+' rides. '+(game.earned?inr(game.earned)+' in fares is safe in your wallet.':'Fares are paid at each drop.')+' Follow the arrow, and stop inside the ring.'}
  $('pKeys').textContent='';$('panel').hidden=false;showLevel(won?'Start level '+(n+1):'Try again');if(!won)failBreak()}
function showLevel(label){const n=game.level,L=plan(n);$('lvName').textContent='Level '+n+(save.stars[n]?'  '+stars(save.stars[n]):'');const s=document.createElement('small');const nx=UNLOCK.find(l=>l>n);s.textContent=L.jobs.length+' rides in '+L.time+' seconds'+(OPENS[n]?'. New: '+OPENS[n]:nx?'. '+OPENS[nx]+' opens at level '+nx:'');if(!game.on)setAreas(n);$('lvName').append(s);$('lvPrev').disabled=n<=1;$('lvNext').disabled=n>=save.level;$('go').textContent=label||'Start level '+n}
const rupee=v=>'₹'+v.toFixed(v<100?1:0);
function slideMsg(a,b,cls=''){$('slide').innerHTML='';$('slide').append(a);if(b){const s=document.createElement('small');s.textContent=b;$('slide').append(s)}$('slide').className='show '+cls}
function bank(){if(game.pend>1){const t=min(80,game.pend*.12)*(1+.25*save.up.seat);game.tip+=t;slideMsg('+'+rupee(t)+' tip','paid at the next drop');game.msg=1.1}game.pend=0;game.dt=0;game.mult=1}
function lose(){if(game.pend>4){slideMsg('Slide lost','hit the kerb','lost');game.msg=1.1}game.pend=0;game.dt=0;game.mult=1}
function physics(dt,I){
  car.steer+=(I.steer-car.steer)*(1-exp(-10*dt));
  let fX=sin(car.h),fZ=cos(car.h),vf=car.vx*fX+car.vz*fZ,vl=car.vx*fZ-car.vz*fX;const sp=hypot(vf,vl),E=save.up.engine,Y=save.up.tyres,MAXV=23*(1+.05*E);
  const sliding=I.drift&&sp>3.5;car.grip+=((sliding?.85:7)-car.grip)*(1-exp(-(sliding?14:2.6+.7*Y)*dt));
  const loose=1-clamp((car.grip-.85)/6.15),beta=sp>1?atan2(vl,abs(vf)):0;
  if(I.gas)vf+=11.5*(1+.1*E)*(1-clamp(vf/MAXV)**2)*dt;if(I.back&&!I.gas)vf-=(vf>.5?22:8*(1-clamp(-vf/8)))*dt;else if(!I.gas&&!sliding)vf-=sign(vf)*min(abs(vf),15*dt);if(game.hold>0){vf*=exp(-7*dt);vl*=exp(-7*dt)}vf-=vf*(.05+(sliding?.10:0))*dt;
  const rate=(1+.05*Y)*lerp(2.05-.7*clamp(sp/MAXV),3.0,loose)*clamp(sp/5)*(vf<-.3?-1:1);
  const target=-car.steer*rate+beta*loose*1.55;car.w+=(target-car.w)*(1-exp(-lerp(9,5.5,loose)*dt));
  const g=abs(beta)>1.15?car.grip+4:car.grip,dl=vl*(1-exp(-g*dt));vl-=dl;vf+=abs(dl)*sign(vf||1)*lerp(.2,.62,loose);
  car.h+=car.w*dt;car.vx=fX*vf+fZ*vl;car.vz=fZ*vf-fX*vl;car.x+=car.vx*dt;car.z+=car.vz*dt;
  // kerbs: two circles against the world distance field
  fX=sin(car.h);fZ=cos(car.h);let hit=0;
  for(const o of[.85,-.85]){const px=car.x+fX*o,pz=car.z+fZ*o,d=sdf(px,pz);if(d<.95){const e=.05;let nx=sdf(px+e,pz)-sdf(px-e,pz),nz=sdf(px,pz+e)-sdf(px,pz-e);const l=hypot(nx,nz)||1;nx/=l;nz/=l;car.x+=nx*(.95-d);car.z+=nz*(.95-d);
      const vn=car.vx*nx+car.vz*nz;if(vn<0){car.vx-=nx*vn*1.35;car.vz-=nz*vn*1.35;car.w+=clamp((fX*nz-fZ*nx)*o*vn*-.12,-1.6,1.6);hit=max(hit,-vn)}}}
  if(hit>4){lose();car.shake=min(1,hit/14);sfx.thud(hit)}
  car.speed=hypot(car.vx,car.vz);car.slip=car.speed>2?beta:0;car.vf=vf;car.lat=car.w*vf;
  return{loose,sliding}}
function score(dt){const a=abs(car.slip),ok=a>.2&&a<1.9&&car.speed>5.5&&car.vf>0;
  if(ok){game.dt+=dt;game.gap=0;game.mult=min(5,1+floor(game.dt/1.3));game.pend+=min(a,1)*car.speed*dt*.62*game.mult;if(game.pend>8){slideMsg(rupee(min(80,game.pend*.12)*(1+.25*save.up.seat))+' tip',game.mult>1?game.mult+' times rate':'');game.msg=.4}}
  else if(game.pend||game.dt){game.gap+=dt;if(game.gap>.55)bank()}}
function stepCrates(dt){crates.forEach((c,i)=>{const dx=c.p.x-car.x,dz=c.p.z-car.z,fX=sin(car.h),fZ=cos(car.h),lz=dx*fX+dz*fZ,lx=dx*fZ-dz*fX;
    if(c.p.y<1.6&&abs(lz)<1.85&&abs(lx)<1.05&&car.speed>1){const k=.9+Math.random()*.5;c.v.set(car.vx*k+fZ*lx*3,2.5+car.speed*.22*Math.random()+1,car.vz*k-fX*lx*3);c.w.set(Math.random()*12-6,Math.random()*8-4,Math.random()*12-6);c.live=true;c.p.x+=c.v.x*dt*2;c.p.z+=c.v.z*dt*2;if(!c.hit){c.hit=true;if(game.on)game.tip+=1;sfx.crate()}}
    if(!c.live)return;c.v.y-=15*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;c.r.z+=c.w.z*dt;const d=sdf(c.p.x,c.p.z);if(d<-1.2){c.v.x*=-.4;c.v.z*=-.4;c.p.x+=c.v.x*dt*3;c.p.z+=c.v.z*dt*3}
    if(c.p.y<.29){c.p.y=.29;c.v.y*=-.35;c.v.x*=.7;c.v.z*=.7;c.w.multiplyScalar(.6);if(c.v.lengthSq()<.12){c.live=false;c.r.x=round(c.r.x/(PI/2))*PI/2;c.r.z=round(c.r.z/(PI/2))*PI/2}}drawCrate(i)})}
