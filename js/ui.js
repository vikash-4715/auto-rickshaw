/* Bazaar Drift: Meter, map, garage, buttons and keys. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── meter, buttons, keys ───────────────────────── */
const SEG=['2,0 16,0 13,3 5,3','17,1 17,15 14,13 14,4','17,17 17,31 14,28 14,19','2,32 16,32 13,29 5,29','1,17 1,31 4,28 4,19','1,1 1,15 4,13 4,4','3,16 5,14.5 13,14.5 15,16 13,17.5 5,17.5'],DIG=[63,6,91,79,102,109,125,7,127,111];
function led(id,n){const s=$(id);s.setAttribute('viewBox',`0 0 ${n*22-4} 32`);s.innerHTML=[...Array(n)].map((_,i)=>`<g transform="translate(${i*22} 0)">${SEG.map(p=>`<polygon points="${p}"/>`).join('')}</g>`).join('');const g=[...s.children].map(c=>[...c.children]);let last;
  return v=>{const t=String(max(0,floor(v))).slice(-n).padStart(n,' ');if(t===last)return;last=t;g.forEach((c,i)=>{const m=t[i]===' '?0:DIG[+t[i]];c.forEach((p,k)=>p.classList.toggle('on',!!(m>>k&1)))})}}
const ledF=led('mFare',4),ledT=led('mTime',3),ledS=led('mSpeed',3);
let toastT;function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('show'),2600)}
// After Time up the ad comes straight away, so Try again starts at once. After a win it comes when the next level is chosen.
let starting=false,failAd='';const retry=()=>{failAd='';reset();sfx.apply()};
function failBreak(){failAd='due';setTimeout(()=>{if(failAd)host.adBreak('time_up',()=>{sfx.apply();if(failAd==='wanted')retry();else failAd='done'})},900)}
const begin=()=>{sfx.start();if(starting||failAd&&failAd!=='done'){if(failAd)failAd='wanted';return host.skip?.()}if(!game.over)return reset();if(failAd==='done')return retry();starting=true;host.adBreak('level_completed',()=>{starting=false;reset();sfx.apply()})};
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
  for(const u of UPG){if(PHONE&&u.id==='seat')continue; /* it raises drift tips, and phones have no drift */ const l=save.up[u.id],c=u.cost[l];card(h,u.name,u.text+' Step '+l+' of 3.',l>2?'Fully upgraded':'Buy for '+inr(c),l>2||save.cash<c,()=>{if(save.up[u.id]===l&&pay(c)){save.up[u.id]++;store();drawSheet()}})}
  const css=a=>new THREE.Color(...a).getStyle();
  PAINT.forEach((q,i)=>{const own=save.own.includes(i);card(p,q.name,'Plate '+q.plate[0]+(own?'. Owned.':'. '+inr(q.cost)+'.'),save.paint===i?'In use':own?'Use':'Buy and use',save.paint===i||!own&&save.cash<q.cost,()=>{if(own||pay(q.cost)){if(!own)save.own.push(i);save.paint=i;store();dress();drawSheet()}},[css(q.b),css(q.a)])})}
function openSheet(){if(!$('sheet').hidden||$('go').disabled)return;game.paused=game.on;release();if(game.on)host.say('level_paused');sfx.apply();$('codeMsg').textContent='';$('code').value='';drawSheet();$('sheet').hidden=false;$('sheet').scrollTop=0;$('close').focus()}
function closeSheet(){$('sheet').hidden=true;if(game.on)host.say('level_resumed');game.paused=false;sfx.apply();document.activeElement?.blur?.()}
$('menu').onclick=$('garage').onclick=openSheet;$('close').onclick=closeSheet;
$('copy').onclick=async()=>{const c=$('code');c.value=encode();c.select();try{await navigator.clipboard.writeText(c.value);$('codeMsg').textContent='Copied. Paste it into Bazaar Drift on your other device.'}catch{$('codeMsg').textContent='Your code is selected in the box. Copy it from there.'}};
let sure='';$('code').oninput=()=>{sure='';$('load').textContent='Load code'};
$('load').onclick=()=>{const c=$('code').value,o=decode(c);if(!o){$('codeMsg').textContent='That code is not complete. Copy the whole code and try again.';return}
  if(sure!==c){sure=c;$('load').textContent='Replace my save';$('codeMsg').textContent='This code has '+inr(o.cash)+' and level '+o.level+'. It will replace your '+inr(save.cash)+' and level '+save.level+' here. Press again to replace.';return}
  sure='';$('load').textContent='Load code';save={...o,mute:save.mute,quiet:save.quiet,view:save.view,lefty:save.lefty};store();dress();if(game.on){game.on=game.paused=false;game.over=true;finishQuiet()}game.level=save.last;showLevel();drawSheet();$('codeMsg').textContent='Save loaded.'};
function finishQuiet(){place(0,-1);rider.visible=false;for(const id of['job','map','meter','restart'])$(id).hidden=true;document.body.classList.remove('riding');$('pTitle').textContent='Bazaar Drift';$('pText').textContent='Your save is loaded.';$('panel').hidden=false}
$('lvPrev').onclick=()=>{game.level=max(1,game.level-1);showLevel()};$('lvNext').onclick=()=>{game.level=min(save.level,game.level+1);showLevel()};
$('go').onclick=begin;$('restart').onclick=begin;$('sound').onclick=()=>sfx.toggle();
$('fx').onclick=()=>{const m={auto:'high',high:'low',low:'auto'}[fx.mode];setFx(m);toast({auto:'Auto: effects drop if the frame rate falls',high:'High: all effects stay on',low:'Low: no fog beams, reflections or motion blur'}[m]);$('fx').blur()};
const DRIVE=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||$('go').disabled)return;if(!$('sheet').hidden){if(e.code==='KeyP'&&e.target!==$('code'))closeSheet();return}if(e.code==='KeyP'&&!e.repeat){openSheet();return}if(DRIVE.includes(e.code)&&(game.on||e.code!=='Space'))e.preventDefault();if(e.repeat)return;key[e.code]=true;
  if(!game.on&&!game.over&&DRIVE.includes(e.code)&&e.code!=='Space')begin();if(e.code==='KeyR'&&(game.on||game.over))begin();if(e.code==='KeyM')sfx.toggle();if(e.code==='KeyB')music.toggle();if(e.code==='KeyF'&&full.ok)full.toggle();if(e.code==='KeyH')sfx.horn()});
addEventListener('keyup',e=>{if(e.code==='Space'&&game.on&&!game.paused)e.preventDefault();key[e.code]=false});
const release=()=>{for(const k in key)key[k]=false;padId=null;setPad(0,0)};addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{release();sfx.apply()});
host.onChange=tap=>{if(!tap)release();if(!tap||sfx.ctx&&sfx.ctx.state!=='running')sfx.apply()};$('sound').textContent=sfx.on?'All sound on':'All sound off';addEventListener('contextmenu',e=>e.preventDefault());
/* one round pad drives the auto: up goes, down goes back, left and right steer, corners do both, letting go brakes */
let padId=null;function setPad(x,y){const l=hypot(x,y),k=l>1?1/l:1,on=l>.22;x*=k;y*=k;pad.x=on&&abs(x)>.22?sign(x)*min(1,(abs(x)-.22)/.5):0;pad.gas=on&&y<-.3;pad.back=on&&y>.4;pad.side=on&&!pad.gas&&!pad.back;
  $('knob').style.transform=`translate(${x*46}px,${y*46}px)`;$('aUp').classList.toggle('on',pad.gas);$('aDown').classList.toggle('on',pad.back);$('aLeft').classList.toggle('on',pad.x<-.1);$('aRight').classList.toggle('on',pad.x>.1)}
{const p=$('pad'),at=e=>{const r=p.getBoundingClientRect(),q=r.width*.36,x=(e.clientX-r.left-r.width/2)/q,y=(e.clientY-r.top-r.height/2)/q;view.turned?setPad(y,-x):setPad(x,y)},off=e=>{if(e.pointerId===padId){padId=null;setPad(0,0)}};
  p.addEventListener('pointerdown',e=>{e.preventDefault();if(padId!==null)return;padId=e.pointerId;try{p.setPointerCapture(padId)}catch{}at(e)});p.addEventListener('pointermove',e=>{if(e.pointerId===padId)at(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])p.addEventListener(t,off)}
$('music').onclick=()=>{music.toggle();$('music').blur()};music.apply();
$('full').hidden=!full.ok;$('full').onclick=()=>{full.toggle();$('full').blur()};
for(const t of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(t,()=>{document.body.classList.toggle('full',full.on);release();resize()});
addEventListener('pointerup',e=>{if(full.back&&!host.skip&&!host.paused&&!$('full').contains(e.target)){full.back=false;if(!full.on)full.enter()}});
$('side').hidden=!PHONE;$('side').onclick=()=>{save.lefty=!save.lefty;store();fitView();$('side').blur()};
$('turn').hidden=!PHONE;$('turn').onclick=()=>{const now=view.w>view.h?'landscape':'portrait',want=now==='landscape'?'portrait':'landscape',phone=innerWidth>innerHeight?'landscape':'portrait';save.view=want===phone?'':want;store();release();resize();snap=true;$('turn').blur()};
