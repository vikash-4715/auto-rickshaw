/* Bazaar Drift: Meter, map, garage, buttons and keys. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── meter, buttons, keys ───────────────────────── */
const SEG=['2,0 16,0 13,3 5,3','17,1 17,15 14,13 14,4','17,17 17,31 14,28 14,19','2,32 16,32 13,29 5,29','1,17 1,31 4,28 4,19','1,1 1,15 4,13 4,4','3,16 5,14.5 13,14.5 15,16 13,17.5 5,17.5'],DIG=[63,6,91,79,102,109,125,7,127,111];
function led(id,n){const s=$(id);s.setAttribute('viewBox',`0 0 ${n*22-4} 32`);s.innerHTML=[...Array(n)].map((_,i)=>`<g transform="translate(${i*22} 0)">${SEG.map(p=>`<polygon points="${p}"/>`).join('')}</g>`).join('');const g=[...s.children].map(c=>[...c.children]);let last;
  return v=>{const t=String(max(0,floor(v))).slice(-n).padStart(n,' ');if(t===last)return;last=t;g.forEach((c,i)=>{const m=t[i]===' '?0:DIG[+t[i]];c.forEach((p,k)=>p.classList.toggle('on',!!(m>>k&1)))})}}
const ledF=led('mFare',4),ledT=led('mTime',3),ledS=led('mSpeed',3);
let toastT;function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('show'),2600)}
const begin=()=>{sfx.start();reset()};
const MB=390,mapB=canvas(520,520,()=>{}),bg2=mapB.getContext('2d'); // whole world at 1 px per metre, redrawn when areas open
function drawBase(){const g=bg2,R=([x0,z0,x1,z1],c)=>{g.fillStyle=c;g.fillRect(MB-x1,MB-z1,x1-x0,z1-z0)},road='#6d7f8c',dark='#0d211a';g.fillStyle=dark;g.fillRect(0,0,520,520);
  for(const a of AREAS)R(a.rect,a.lv<=openLevel?road:'#22362f');for(const a of AREAS)a.blocks.forEach((b,i)=>R(b,i===a.park?'#1f5a34':dark));for(const a of AREAS)if(!a.blocks.length)R(a.rect[2]-a.rect[0]>40?[102,-9,170,9]:[a.rect[0],a.rect[1]+12,a.rect[2],a.rect[3]-18],a.lv<=openLevel?road:'#22362f');
  R([-102,-102,102,102],road);for(const[x,z]of[[9,9],[-84,9],[9,-84],[-84,-84]])R([x,z,x+75,z+75],dark);g.fillStyle=road;g.beginPath();g.arc(MB,MB,36,0,7);g.fill();g.fillStyle='#ffc21c';g.beginPath();g.arc(MB,MB,8,0,7);g.fill()}
const mg=$('map').getContext('2d');function drawMap(){ // up is the way you face at the start, so left on the map is left on the road
  const SC=236/220,X=x=>118+(car.x-x)*SC,Y=z=>118+(car.z-z)*SC,col=game.aboard?'#ff8a3c':'#4dffa0',s=stop();mg.fillStyle='#0d211a';mg.fillRect(0,0,236,236);mg.drawImage(mapB,MB-car.x-110,MB-car.z-110,220,220,0,0,236,236);mg.strokeStyle=col;mg.lineWidth=6;mg.lineJoin=mg.lineCap='round';mg.beginPath();mg.moveTo(X(car.x),Y(car.z));for(const p of game.route)mg.lineTo(X(p.x),Y(p.z));mg.stroke();
  mg.fillStyle=col;mg.strokeStyle='#fff';mg.lineWidth=4;mg.beginPath();mg.arc(clamp(X(s.x),14,222),clamp(Y(s.z),14,222),10,0,7);mg.fill();mg.stroke();mg.save();mg.translate(X(car.x),Y(car.z));mg.rotate(-car.h);mg.fillStyle='#fff';mg.strokeStyle='#10261e';mg.lineWidth=3;mg.beginPath();mg.moveTo(0,-15);mg.lineTo(10,11);mg.lineTo(0,5);mg.lineTo(-10,11);mg.closePath();mg.fill();mg.stroke();mg.restore()}
const EXTRA=60;
function card(host,title,text,label,off,act,colours){const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span'),k=document.createElement('button');d.className='it';if(colours){const i=document.createElement('i');i.style.background=`linear-gradient(${colours[0]} 50%,${colours[1]} 50%)`;d.append(i)}b.textContent=title;s.textContent=text;k.textContent=label;k.disabled=off;k.onclick=act;d.append(b,s,k);host.append(d)}
function pay(n){if(save.cash<n)return false;save.cash-=n;sfx.cash();return true}
function drawSheet(){$('cash').textContent=inr(save.cash);const riding=game.on;$('close').textContent=riding?'Back to the ride':'Close';
  $('sheetText').textContent=(riding?'Your ride is paused. ':'')+save.rides+(save.rides===1?' ride':' rides')+' done, level '+save.level+' unlocked.'+(kept?'':' This browser is blocking storage, so copy your save code before you leave.');
  const h=$('shop'),p=$('paints');h.textContent=p.textContent='';
  if(riding)card(h,'15 more seconds','Add time to this level. You can buy it twice per level.',game.extra>1?'Used twice':'Buy for ₹'+EXTRA,game.extra>1||save.cash<EXTRA,()=>{if(game.extra<2&&pay(EXTRA)){game.extra++;game.time+=15;store();drawSheet()}});
  for(const u of UPG){const l=save.up[u.id],c=u.cost[l];card(h,u.name,u.text+' Step '+l+' of 3.',l>2?'Fully upgraded':'Buy for '+inr(c),l>2||save.cash<c,()=>{if(save.up[u.id]===l&&pay(c)){save.up[u.id]++;store();drawSheet()}})}
  const css=a=>new THREE.Color(...a).getStyle();
  PAINT.forEach((q,i)=>{const own=save.own.includes(i);card(p,q.name,'Plate '+q.plate[0]+(own?'. Owned.':'. '+inr(q.cost)+'.'),save.paint===i?'In use':own?'Use':'Buy and use',save.paint===i||!own&&save.cash<q.cost,()=>{if(own||pay(q.cost)){if(!own)save.own.push(i);save.paint=i;store();dress();drawSheet()}},[css(q.b),css(q.a)])})}
function openSheet(){if(!$('sheet').hidden||$('go').disabled)return;game.paused=game.on;release();if(game.on)sfx.ctx?.suspend();$('codeMsg').textContent='';$('code').value='';drawSheet();$('sheet').hidden=false;$('sheet').scrollTop=0;$('close').focus()}
function closeSheet(){$('sheet').hidden=true;game.paused=false;sfx.ctx?.resume();document.activeElement?.blur?.()}
$('menu').onclick=$('garage').onclick=openSheet;$('close').onclick=closeSheet;
$('copy').onclick=async()=>{const c=$('code');c.value=encode();c.select();try{await navigator.clipboard.writeText(c.value);$('codeMsg').textContent='Copied. Paste it into Bazaar Drift on your other device.'}catch{$('codeMsg').textContent='Your code is selected in the box. Copy it from there.'}};
let sure='';$('code').oninput=()=>{sure='';$('load').textContent='Load code'};
$('load').onclick=()=>{const c=$('code').value,o=decode(c);if(!o){$('codeMsg').textContent='That code is not complete. Copy the whole code and try again.';return}
  if(sure!==c){sure=c;$('load').textContent='Replace my save';$('codeMsg').textContent='This code has '+inr(o.cash)+' and level '+o.level+'. It will replace your '+inr(save.cash)+' and level '+save.level+' here. Press again to replace.';return}
  sure='';$('load').textContent='Load code';save=o;store();dress();if(game.on){game.on=game.paused=false;game.over=true;finishQuiet()}game.level=save.level;showLevel();drawSheet();$('codeMsg').textContent='Save loaded.'};
function finishQuiet(){place(0,-1);rider.visible=false;for(const id of['job','map','meter','restart'])$(id).hidden=true;document.body.classList.remove('riding');$('pTitle').textContent='Bazaar Drift';$('pText').textContent='Your save is loaded.';$('panel').hidden=false}
$('lvPrev').onclick=()=>{game.level=max(1,game.level-1);showLevel()};$('lvNext').onclick=()=>{game.level=min(save.level,game.level+1);showLevel()};
$('go').onclick=begin;$('restart').onclick=begin;$('sound').onclick=()=>sfx.toggle();
$('fx').onclick=()=>{const m={auto:'high',high:'low',low:'auto'}[fx.mode];setFx(m);toast({auto:'Auto: effects drop if the frame rate falls',high:'High: all effects stay on',low:'Low: no fog beams, reflections or motion blur'}[m]);$('fx').blur()};
const DRIVE=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||$('go').disabled)return;if(!$('sheet').hidden){if(e.code==='Escape'||e.code==='KeyP'&&e.target!==$('code'))closeSheet();return}if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){openSheet();return}if(DRIVE.includes(e.code)&&(game.on||e.code!=='Space'))e.preventDefault();if(e.repeat)return;key[e.code]=true;
  if(!game.on&&!game.over&&DRIVE.includes(e.code)&&e.code!=='Space')begin();if(e.code==='KeyR'&&(game.on||game.over))begin();if(e.code==='KeyM')sfx.toggle();if(e.code==='KeyH')sfx.horn()});
addEventListener('keyup',e=>{if(e.code==='Space'&&game.on&&!game.paused)e.preventDefault();key[e.code]=false});
const release=()=>{for(const k in key)key[k]=false;for(const k in btn){btn[k]=false;$(k)?.classList.remove('down')}};addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{release();if(document.hidden)sfx.ctx?.suspend();else if(!game.paused)sfx.ctx?.resume()});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('touch')});addEventListener('contextmenu',e=>e.preventDefault());
for(const id of['tLeft','tRight','tBack','tDrift','tGo']){const b=$(id),set=v=>e=>{e.preventDefault();btn[id]=v;b.classList.toggle('down',v);if(v)try{b.setPointerCapture(e.pointerId)}catch{}};b.addEventListener('pointerdown',set(true));for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,set(false))}
