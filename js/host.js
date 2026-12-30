/* Bazaar Drift: everything that talks to the platform through Playgama Bridge. Off-platform it falls back to safe defaults. */
'use strict';

const host={paused:false,audio:true,onChange:()=>{},
  get live(){return BOOT.ready},
  try(f,d){if(!BOOT.ready)return d;try{return f()??d}catch{return d}},
  say(message,options){this.try(()=>{bridge.platform.sendMessage(message,options)?.catch?.(()=>{})})},
  get touch(){const t=this.try(()=>bridge.device.type);return t?t==='mobile'||t==='tablet':matchMedia('(pointer:coarse)').matches},
  // progress is saved only through Bridge, so it reaches cloud saves where the platform has them
  store(key,text){return BOOT.ready?bridge.storage.set([key],[text]):Promise.reject(new Error('no storage'))},
  // an ad may appear between levels or after Time up; the game always carries on, whether it shows, fails or never answers
  adBreak(place,next){let done=false,opened=false;const go=()=>{if(done)return;done=true;this.try(()=>bridge.advertisement.off(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,on));next()},on=s=>{if(s==='opened')opened=true;else if(s==='closed'||s==='failed')go()};
    if(!this.try(()=>bridge.advertisement.isInterstitialSupported,false))return go();
    try{bridge.advertisement.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,on);bridge.advertisement.showInterstitial(place);setTimeout(()=>{if(!opened)go()},4000)}catch{go()}}};
host.audio=host.try(()=>bridge.platform.isAudioEnabled,true)!==false;
host.try(()=>{bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED,v=>{host.audio=v;host.onChange()});bridge.platform.on(bridge.EVENT_NAME.PAUSE_STATE_CHANGED,v=>{host.paused=v;host.onChange()})});
