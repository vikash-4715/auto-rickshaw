/* Bazaar Drift: everything that talks to the platform through Playgama Bridge. Off-platform it falls back to safe defaults. */
'use strict';

/* Full screen, where the browser and the page around the game allow it. An ad may sit outside the game's frame, where a full-screen game
   would cover it, so the game steps out for the ad and goes back on the next tap (browsers only allow it on a tap or key). */
const full={back:false,get ok(){return !!(document.fullscreenEnabled||document.webkitFullscreenEnabled)},get on(){return !!(document.fullscreenElement||document.webkitFullscreenElement)},
  enter(){const e=document.documentElement;try{(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'})?.catch?.(()=>{})}catch{}},
  leave(){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch?.(()=>{})}catch{}},
  toggle(){this.back=false;this.on?this.leave():this.enter()},
  rest(){if(this.on){this.back=true;this.leave()}}};

const host={paused:false,audio:true,onChange:()=>{},
  get live(){return BOOT.ready},
  try(f,d){if(!BOOT.ready)return d;try{return f()??d}catch{return d}},
  say(message,options){this.try(()=>{bridge.platform.sendMessage(message,options)?.catch?.(()=>{})})},
  get touch(){const t=this.try(()=>bridge.device.type);return t?t==='mobile'||t==='tablet':matchMedia('(pointer:coarse)').matches},
  // progress is saved only through Bridge, so it reaches cloud saves where the platform has them
  store(key,text){return BOOT.ready?bridge.storage.set([key],[text]):Promise.reject(new Error('no storage'))},
  // An ad takes the focus, and Bridge keeps the game paused until the window gets a focus event. Browsers often never send one after
  // an ad closes, so ask for the focus back and report it. A pause that the platform itself asked for is not touched.
  wake(){if(document.hidden)return;try{window.focus()}catch{}window.dispatchEvent(new Event('focus'))},
  // an ad may appear between levels or after Time up; the game always carries on, whether it shows, fails or never answers
  skip:null, // set while an ad has opened: a press that reaches the game means the ad is no longer on top
  adBreak(place,next){let done=false;const go=()=>{if(done)return;done=true;this.skip=null;this.try(()=>bridge.advertisement.off(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,on));next()},on=s=>{if(s==='opened'){this.skip=go;full.rest()}else if(s==='closed'||s==='failed')go()};
    if(!this.try(()=>bridge.advertisement.isInterstitialSupported,false))return go();
    try{bridge.advertisement.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,on);bridge.advertisement.showInterstitial(place);setTimeout(()=>{if(this.skip!==go)go()},4000)}catch{go()}}};
host.audio=host.try(()=>bridge.platform.isAudioEnabled,true)!==false;
host.try(()=>{bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED,v=>{host.audio=v;host.onChange()});bridge.platform.on(bridge.EVENT_NAME.PAUSE_STATE_CHANGED,v=>{host.paused=v;host.onChange()})});
host.try(()=>bridge.advertisement.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,s=>{if(s==='closed'||s==='failed')for(const ms of[0,300,1200])setTimeout(()=>host.wake(),ms)}));
addEventListener('pointerdown',()=>{if(host.paused||!host.audio)host.wake();host.onChange(true)},true); // the player is here, so nothing should stay asleep
