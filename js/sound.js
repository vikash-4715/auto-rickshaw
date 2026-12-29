/* Bazaar Drift: Engine, tyres, horn and chimes. Loaded in order by boot.js; the files share one scope. */
'use strict';

/* ───────────────────────── sound ───────────────────────── */
const sfx={on:true,ctx:null,start(){if(this.ctx){this.ctx.resume();return}try{const A=this.ctx=new(window.AudioContext||webkitAudioContext)(),out=this.out=A.createGain();out.gain.value=this.on?.5:0;out.connect(A.destination);
    const nb=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=nb;
    const noise=(t,f,q)=>{const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=nb;s.loop=true;b.type=t;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out);s.start();return{b,g}};
    this.tyre=noise('bandpass',1150,5);
    const o=A.createOscillator(),o2=A.createOscillator(),lfo=A.createOscillator(),lg=A.createGain(),am=A.createGain(),lp=A.createBiquadFilter(),g=A.createGain();o.type='sawtooth';o2.type='square';lfo.type='square';lg.gain.value=.4;am.gain.value=.6;lp.type='lowpass';g.gain.value=.12;lfo.connect(lg).connect(am.gain);o.connect(am);o2.connect(am);am.connect(lp).connect(g).connect(out);[o,o2,lfo].forEach(x=>x.start());this.eng={o,o2,lfo,lp,g}}catch{this.ctx=null}},
  tick(){if(!this.ctx||!this.eng)return;const t=this.ctx.currentTime,r=car.speed/23,e=this.eng,f=46+r*88,s=(p,v)=>p.setTargetAtTime(v,t,.06);s(e.o.frequency,f);s(e.o2.frequency,f*.502);s(e.lfo.frequency,11+r*30);s(e.lp.frequency,320+r*1300);s(e.g.gain,.09+r*.07);s(this.tyre.g.gain,abs(car.slip)>.2&&car.speed>5?min(.34,abs(car.slip)*.4):0);s(this.tyre.b.frequency,850+car.speed*24)},
  thud(v){if(!this.ctx)return;const A=this.ctx,s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain(),t=A.currentTime;s.buffer=this.nb;b.type='lowpass';b.frequency.value=260;g.gain.setValueAtTime(min(.9,v*.08),t);g.gain.exponentialRampToValueAtTime(.001,t+.22);s.connect(b).connect(g).connect(this.out);s.start(t,Math.random(),.25)},
  horn(){if(!this.ctx)return;const A=this.ctx,t=A.currentTime;for(const f of[415,523]){const o=A.createOscillator(),g=A.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.09,t);g.gain.setValueAtTime(.09,t+.24);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g).connect(this.out);o.start(t);o.stop(t+.34)}},
  note(f,at,d=.22){if(!this.ctx)return;const A=this.ctx,t=A.currentTime+at,o=A.createOscillator(),g=A.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(this.out);o.start(t);o.stop(t+d)},
  ding(){this.note(660,0);this.note(990,.1)},cash(){[784,988,1175,1568].forEach((f,i)=>this.note(f,i*.08,.3))},
  toggle(){this.on=!this.on;if(this.out)this.out.gain.value=this.on?.5:0;$('sound').textContent=this.on?'Sound on':'Sound off'}};
