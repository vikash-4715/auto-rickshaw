/* Bazaar Drift: All textures, drawn in code. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── procedural textures ───────────────────────── */
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);return c}
function tex(c,srgb=true,rep=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANI;return t}
function fbm(N,cells,oct){ // tileable value noise, 0..1
  const out=new Float32Array(N*N);let amp=.5,sum=0;
  for(let o=0;o<oct;o++,cells*=2,amp*=.5){sum+=amp;
    const g=new Float32Array(cells*cells).map(()=>rnd());
    for(let y=0;y<N;y++){const fy=y/N*cells,y0=floor(fy),ty=fy-y0,sy=ty*ty*(3-2*ty),a=y0*cells,b=((y0+1)%cells)*cells;
      for(let x=0;x<N;x++){const fx=x/N*cells,x0=floor(fx),tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%cells;
        const p=g[a+x0]+(g[a+x1]-g[a+x0])*sx,q=g[b+x0]+(g[b+x1]-g[b+x0])*sx;out[y*N+x]+=amp*(p+(q-p)*sy)}}}
  for(let i=0;i<out.length;i++)out[i]/=sum;return out}
function normalMap(hc,k){const w=hc.width,h=hc.height,s=hc.getContext('2d').getImageData(0,0,w,h).data;
  return tex(canvas(w,h,g=>{const im=g.createImageData(w,h),d=im.data,H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4];
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const nx=(H(x-1,y)-H(x+1,y))*k/255,ny=(H(x,y+1)-H(x,y-1))*k/255,l=1/hypot(nx,ny,1);
      d[i]=(nx*l*.5+.5)*255;d[i+1]=(ny*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}g.putImageData(im,0,0)}),false)}
function pixels(c,f){const g=c.getContext('2d'),im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0,p=0;i<d.length;i+=4,p++)f(d,i,p%c.width,floor(p/c.width));g.putImageData(im,0,0);return c}
const NF=fbm(512,6,6),NF2=fbm(512,24,4);
const nf=(F,x,y,S)=>F[(floor(y*512/S)&511)*512+(floor(x*512/S)&511)];
const noiseTex=tex(pixels(canvas(256,256,()=>{}),(d,i,x,y)=>{d[i]=nf(NF,x,y,256)*255;d[i+1]=nf(NF2,x,y,256)*255;d[i+2]=nf(NF,x+90,y+40,256)*255;d[i+3]=255}),false);

// cracked asphalt
function crack(g,S,x,y,a,len,w){for(let i=0;i<len;i++){const nx=x+cos(a)*7,ny=y+sin(a)*7;g.lineWidth=max(.6,w*(1-i/len)*rnd(.6,1.4));
    for(const ox of[-S,0,S])for(const oy of[-S,0,S]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(nx+ox,ny+oy);g.stroke()}
    x=nx;y=ny;a+=rnd(-.55,.55);if(rnd()<.045&&w>1)crack(g,S,x,y,a+pick([-1,1])*rnd(.6,1.3),len*.5,w*.6)}}
const asphaltH=pixels(canvas(1024,1024,(g,S)=>{g.fillStyle='#a0a0a0';g.fillRect(0,0,S,S);
  for(let i=0;i<7;i++){g.fillStyle=pick(['#8f8f8f','#b0b0b0']);g.fillRect(rnd(S*.8),rnd(S*.8),rnd(90,240),rnd(70,200))}
  g.strokeStyle='#101010';g.lineCap='round';for(let i=0;i<13;i++)crack(g,S,rnd(S),rnd(S),rnd(6.28),rnd(30,90),rnd(2,4.2))}),
  (d,i,x,y)=>{const v=d[i]*(.62+.5*nf(NF2,x,y,1024))+(rnd()-.5)*58;d[i]=d[i+1]=d[i+2]=v});
const hd=asphaltH.getContext('2d').getImageData(0,0,1024,1024).data;
const asphalt=tex(pixels(canvas(1024,1024,()=>{}),(d,i,x,y)=>{const h=hd[i]/255,n=nf(NF,x,y,1024),v=24+h*52+n*30;d[i]=v*1.02;d[i+1]=v;d[i+2]=v*1.01;d[i+3]=255}));
const asphaltR=tex(pixels(canvas(512,512,()=>{}),(d,i,x,y)=>{const n=nf(NF,x,y,512);d[i]=255;d[i+1]=150+n*110;d[i+2]=0;d[i+3]=255}),false);
const asphaltN=normalMap(asphaltH,1.5);

// painted old wall with peeling plaster: one tile is 4 bays by 4 floors
const plaster=(g,W,H)=>{g.fillStyle='#e9e4d8';g.fillRect(0,0,W,H)};
const wear=(c,hc)=>{const hh=hc.getContext('2d').getImageData(0,0,hc.width,hc.height),W=c.width;
  pixels(c,(d,i,x,y)=>{const n=nf(NF,x,y,W),m=nf(NF2,x,y,W),wall=hh.data[i]>150&&hh.data[i]<175;let k=.72+.42*n;
    if(wall&&n>.615){const brick=((y>>4)&1?x+16:x)%32<2||y%16<2,s=smooth(.615,.64,n);d[i]=lerp(d[i],brick?150:142,s);d[i+1]=lerp(d[i+1],brick?140:86,s);d[i+2]=lerp(d[i+2],brick?125:66,s);hh.data[i]=lerp(hh.data[i],brick?95:128,s)}
    if(wall&&n>.6&&n<.615)k*=.72;k*=1-.3*smooth(.5,.75,m);d[i]*=k;d[i+1]*=k;d[i+2]*=k*.98;hh.data[i]+=(m-.5)*22;hh.data[i+1]=hh.data[i+2]=hh.data[i]});
  hc.getContext('2d').putImageData(hh,0,0)};
const arch=(g,x,y,w,h)=>{g.beginPath();g.moveTo(x-w/2,y+h);g.lineTo(x-w/2,y+w*.5);g.quadraticCurveTo(x-w/2,y+w*.12,x,y-w*.1);g.quadraticCurveTo(x+w/2,y+w*.12,x+w/2,y+w*.5);g.lineTo(x+w/2,y+h);g.closePath()};
const warm=['#ffb14e','#ffc874','#ff9a3d','#ffd9a0','#9fe0d0'];
const upH=canvas(1024,1024,(g,W)=>{g.fillStyle='#a0a0a0';g.fillRect(0,0,W,W)});
const upE=canvas(1024,1024,(g,W)=>{g.fillStyle='#000';g.fillRect(0,0,W,W)});
const upA=canvas(1024,1024,(g,W)=>{plaster(g,W,W);const h=upH.getContext('2d'),e=upE.getContext('2d');
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){const x=c*256+128,y=r*256+52,w=104,hh=142,lit=rnd()<.42,sh=pick(['#2f6f62','#7b3f2a','#2f4f86','#8a6a2c']);
    h.fillStyle='#d8d8d8';arch(h,x,y-10,w+34,hh+14);h.fill();h.fillRect(x-76,y+hh,152,16);h.fillStyle='#303030';arch(h,x,y,w,hh);h.fill();
    g.fillStyle='#fffaf0';arch(g,x,y-10,w+34,hh+14);g.fill();g.fillRect(x-76,y+hh,152,16);g.fillStyle='#1b2028';arch(g,x,y,w,hh);g.fill();
    g.fillStyle='#0003';g.fillRect(x-70,y+hh+16,140,46);
    if(lit){const col=pick(warm);e.save();arch(e,x,y,w,hh);e.clip();const q=e.createLinearGradient(0,y,0,y+hh);q.addColorStop(0,col);q.addColorStop(1,'#7a3208');e.fillStyle=q;e.fillRect(x-w/2,y-10,w,hh+10);
      if(rnd()<.5){e.fillStyle=pick(['#8e1f3caa','#1f6a5aaa','#a8621aaa']);e.beginPath();e.moveTo(x-w/2,y);e.quadraticCurveTo(x-6,y+60,x-w*.42,y+hh);e.lineTo(x-w/2,y+hh);e.fill();e.beginPath();e.moveTo(x+w/2,y);e.quadraticCurveTo(x+6,y+60,x+w*.42,y+hh);e.lineTo(x+w/2,y+hh);e.fill()}
      if(rnd()<.3){e.fillStyle='#160a06';e.beginPath();e.arc(x+12,y+72,13,0,7);e.fill();e.beginPath();e.ellipse(x+12,y+128,26,44,0,0,7);e.fill()}
      e.fillStyle='#000';e.fillRect(x-2.5,y-12,5,hh+12);e.fillRect(x-w/2,y+48,w,5);e.fillRect(x-w/2,y+96,w,4);e.restore()}
    const sw=w/2-3,open=lit||rnd()<.4;for(const s of[-1,1]){const sx=open?(s<0?x-w/2-sw+2:x+w/2-2):(s<0?x-w/2+2:x+1),sy=y+34,shh=hh-34;
      g.fillStyle=sh;g.fillRect(sx,sy,sw,shh);h.fillStyle='#c0c0c0';h.fillRect(sx,sy,sw,shh);
      for(let k=0;k<13;k++){g.fillStyle='#0004';g.fillRect(sx+5,sy+6+k*8,sw-10,3);h.fillStyle='#707070';h.fillRect(sx+5,sy+6+k*8,sw-10,3)}}}
  for(let r=0;r<4;r++){g.fillStyle='#fff8';g.fillRect(0,r*256+236,W,14);h.fillStyle='#e0e0e0';h.fillRect(0,r*256+236,W,12)}});
wear(upA,upH);
// ground floor: shutters, lit shops, a door; one tile is 4 bays
const shH=canvas(1024,256,(g,W,H)=>{g.fillStyle='#a0a0a0';g.fillRect(0,0,W,H)}),shE=canvas(1024,256,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H)});
const shA=canvas(1024,256,(g,W,H)=>{plaster(g,W,H);const h=shH.getContext('2d'),e=shE.getContext('2d');
  ['shop','shut','shop','ad'].forEach((k,c)=>{const x=c*256+22,y=54,w=212,hh=H-54;h.fillStyle='#454545';h.fillRect(x,y,w,hh);
    g.fillStyle=pick(['#a33a2a','#22548a','#1d7a56','#b9791b']);g.fillRect(x-8,10,w+16,36);h.fillStyle='#e0e0e0';h.fillRect(x-8,10,w+16,36);
    g.fillStyle='#ffe9b0';g.font='700 25px "Rozha One",serif';g.textAlign='center';g.fillText(['मिठाई भंडार','शर्मा जनरल','कपड़ा घर','RADIO HOUSE'][c],x+w/2,37);
    if(k==='shop'){g.fillStyle='#2a1c14';g.fillRect(x,y,w,hh);const q=e.createLinearGradient(0,y,0,H);q.addColorStop(0,'#ffc070');q.addColorStop(1,'#6a2f0c');e.fillStyle=q;e.fillRect(x,y,w,hh);
      for(let r=0;r<4;r++){e.fillStyle='#2a1206';e.fillRect(x,y+38+r*42,w,5);for(let i=0;i<15;i++){e.fillStyle=pick(['#c23b2a','#e8a020','#2f8f6a','#d8d0b0','#7a3f8f','#2f5fa8']);const bh=rnd(12,28);e.fillRect(x+4+i*14,y+38+r*42-bh,11,bh)}}
      e.fillStyle='#fff4d8';e.fillRect(x+24,y+3,w-48,5)}
    else{g.fillStyle=k==='ad'?'#3f6f95':'#6f7a6a';g.fillRect(x,y,w,hh);for(let i=0;i<hh;i+=9){g.fillStyle='#0004';g.fillRect(x,y+i,w,3);h.fillStyle='#909090';h.fillRect(x,y+i+3,w,6)}
      if(k==='ad'){g.fillStyle='#ffd23c';g.font='700 46px "Rozha One",serif';g.fillText('चाय ₹10',x+w/2,y+112)}}})});
wear(shA,shH);
const stoneH=pixels(canvas(512,512,(g,S)=>{g.fillStyle='#b8b8b8';g.fillRect(0,0,S,S);g.fillStyle='#505050';for(let r=0;r<8;r++){g.fillRect(0,r*64,S,4);for(let c=0;c<5;c++)g.fillRect((c*128+(r&1)*64)%S,r*64,4,64)}}),(d,i,x,y)=>{d[i]=d[i+1]=d[i+2]=d[i]*(.75+.4*nf(NF2,x,y,512))});
const sd=stoneH.getContext('2d').getImageData(0,0,512,512).data;
const stone=tex(pixels(canvas(512,512,()=>{}),(d,i,x,y)=>{const k=(.45+sd[i]/330)*(.7+.5*nf(NF,x,y,512));d[i]=236*k;d[i+1]=210*k;d[i+2]=178*k;d[i+3]=255})),stoneN=normalMap(stoneH,1.6);
