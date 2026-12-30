/* Bazaar Drift: Engine, tyres, horn and chimes. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── background music: one local file, played by the browser so it also works from a double-clicked page ───────────────────────── */
const music={on:!save.quiet,el:null,get heard(){return this.on&&sfx.on},
  start(){if(!this.el){const a=this.el=new Audio('sound/bazaar-music.mp3');a.loop=true}this.apply()},
  apply(){{const b=$('music');b.lastElementChild.textContent=this.heard?'Music on':'Music off';b.classList.toggle('off',!this.heard);b.setAttribute('aria-pressed',this.heard)}const a=this.el;if(!a)return;if(this.heard&&host.audio&&!host.paused&&!game.paused&&!document.hidden)a.play().catch(()=>{});else a.pause()},
  toggle(){if(this.heard&&!this.el)return this.start();const want=!this.heard;this.on=want;save.quiet=!want;if(want&&!sfx.on)sfx.toggle();store();this.start()}};

/* ───────────────────────── sound: short recordings from the sound folder. See sound/CREDITS.txt ───────────────────────── */
const CLIPS=['engine','tyre','horn','ding','cash','thud','crate'];
const sfx={on:!save.mute,ctx:null,clip:{},level(){return this.on&&host.audio?.5:0},
  apply(){music.apply();if(this.out)this.out.gain.value=this.level();if(this.ctx)host.paused||game.paused||document.hidden?this.ctx.suspend():this.ctx.resume()},
  start(){music.start();if(this.ctx){this.apply();return}try{const A=this.ctx=new(window.AudioContext||webkitAudioContext)();this.out=A.createGain();this.out.gain.value=this.level();this.out.connect(A.destination);this.apply();this.fetch()}catch{this.ctx=null}},
  async fetch(){const A=this.ctx,file=location.protocol==='file:'; // a double-clicked page may not read files, so it takes the same clips from local.js
    if(file)await new Promise(r=>{const s=document.createElement('script');s.src='sound/local.js';s.onload=s.onerror=r;document.head.append(s)});
    await Promise.all(CLIPS.map(async n=>{try{const d=file?Uint8Array.from(atob(LOCAL_SOUND[n]),c=>c.charCodeAt(0)).buffer:await(await fetch('sound/'+n+'.mp3')).arrayBuffer();this.clip[n]=await new Promise((ok,no)=>A.decodeAudioData(d,ok,no))}catch{console.warn('Sound '+n+' did not load')}}));
    // each loop file holds the same stretch three times, so playing the middle third repeats without a seam
    const loop=(n,cut)=>{const b=this.clip[n];if(!b)return null;const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain(),len=LOOP[n];s.buffer=b;s.loop=true;s.loopStart=len*.5;s.loopEnd=len*1.5;f.type='lowpass';f.frequency.value=cut;g.gain.value=0;s.connect(f).connect(g).connect(this.out);s.start(0,s.loopStart);return{s,f,g}};
    this.eng=loop('engine',900);this.tyre=loop('tyre',7000)},
  tick(){if(!this.ctx)return;const t=this.ctx.currentTime,r=min(1,car.speed/23),e=this.eng,y=this.tyre,to=(p,v)=>p.setTargetAtTime(v,t,.06);
    if(e){to(e.s.playbackRate,.8+r*.95);to(e.f.frequency,900+r*2600);to(e.g.gain,game.on?.42+r*.3:.22)}
    if(y){to(y.g.gain,abs(car.slip)>.2&&car.speed>5?min(.6,abs(car.slip)*.7):0);to(y.s.playbackRate,.85+r*.3)}},
  play(n,v=1,rate=1){const b=this.clip[n];if(!b||!this.ctx)return;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(this.out);s.start()},
  thud(v){this.play('thud',min(.9,v*.07),.62+Math.random()*.12)},crate(){this.play('crate',.5,.9+Math.random()*.25)},
  horn(){this.play('horn',.45)},ding(){this.play('ding',.4)},cash(){this.play('cash',.5)},
  toggle(){this.on=!this.on;save.mute=!this.on;store();if(this.out)this.out.gain.value=this.level();$('sound').textContent=this.on?'All sound on':'All sound off';music.apply()}};
const LOOP={engine:3,tyre:2.4}; // seconds in one round of each loop
