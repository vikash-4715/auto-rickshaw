/* Bazaar Drift: starts the game. Waits for the local fonts (signs are painted with them), then loads each file in order. */
'use strict';
(()=>{
  const FILES=['lib/three.min.js','lib/three-addons.js','js/host.js','js/core.js','js/textures.js','js/lighting.js','js/world.js','js/life.js','js/rickshaw.js','js/effects.js','js/rides.js','js/sound.js','js/ui.js','js/main.js'];
  const go=document.getElementById('go'),text=document.getElementById('pText');let failed=false;
  const fail=why=>{if(failed||!go.disabled)return;failed=true;go.textContent='Could not start';text.textContent='The 3D scene failed to load. Keep the js, css and lib folders beside index.html, make sure WebGL is on in this browser, then reload. ('+why+')'};
  addEventListener('error',e=>fail(e.message||'a file did not load'));addEventListener('unhandledrejection',e=>fail(e.reason?.message||'startup stopped'));
  const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error(src+' is missing'));document.head.append(s)});
  const fonts=Promise.all(['700 40px "Rozha One"','700 40px Mukta','500 40px Mukta'].map(f=>document.fonts.load(f,'Aचाय₹'))).catch(()=>{});
  const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
  window.BOOT={save:null,ready:false,loaded:false,late:null}; // what the platform gave us before the game started
  // `loaded` turns true only when the save has really been read. Until then the game never writes, so a slow start cannot wipe progress.
  const read=()=>bridge.storage.get(['bazaar-drift-save']).then(d=>{BOOT.save=d[0];BOOT.loaded=true;BOOT.late?.()},()=>{setTimeout(read,4000)});
  (async()=>{
    try{const up=bridge.initialize().then(()=>{BOOT.ready=true});await wait(up,10000);if(!BOOT.ready)up.then(read,()=>{});if(BOOT.ready)await wait(read(),6000)}catch(e){console.warn('Playgama Bridge is not available, playing without it')}
    await Promise.race([fonts,new Promise(r=>setTimeout(r,2500))]);
    for(let i=0;i<FILES.length&&!failed;i++){go.textContent='Setting up the bazaar '+Math.round(i/FILES.length*100)+'%';if(BOOT.ready)try{bridge.setGameLoadingProgress(Math.round(i/FILES.length*100))}catch{}await new Promise(r=>setTimeout(r));await load(FILES[i])}
  })();
})();
