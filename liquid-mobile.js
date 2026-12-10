/* Play the actual MÖLT rendered liquid-metal frames, not a glare or CSS wobble.
   All elements retain their final responsive geometry from the first paint. */
(()=>{
 const mobile=matchMedia('(max-width:800px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 function entryReady(){clearTimeout(window.folioLiquidEntryFallback);document.documentElement.classList.remove('liquid-entry')}
 if(window.folioLiquidEntryExpired||!('IntersectionObserver' in window)){entryReady();return}
 // Portfolio: a separate animation language, with no sprite decoding or canvas.
 if(document.body.classList.contains('portfolio-page')){
   const targets='.work-group-name,.work-copy',played=new WeakSet();
   let observer=null,mutation=null;
   function eligible(el){
     if(!el.isConnected||el.closest('[inert]'))return false;
     const r=el.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
     const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
     const y=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
     return r.width>0&&x>=r.width*.85&&y>=Math.min(40,r.height*.08,vh*.08);
   }
   function reveal(el){
     if(!mobile.matches||reduced.matches||played.has(el)||!eligible(el))return;
     played.add(el);observer?.unobserve(el);el.classList.remove('portfolio-liquid-awaiting');
     if(el.matches('.work-group-name')&&!el.querySelector('.liquid-label')){const text=document.createElement('span');text.className='liquid-label';text.textContent=el.textContent;el.replaceChildren(text)}
     el.classList.add('portfolio-liquid-flow');
     setTimeout(()=>el.classList.remove('portfolio-liquid-flow'),1600);
   }
   function scan(){
     if(!observer)return;
     document.querySelectorAll(targets).forEach(el=>{
       if(!played.has(el)){el.classList.add('portfolio-liquid-awaiting');observer.observe(el);reveal(el)}
     });
   }
   function setup(){
     observer?.disconnect();mutation?.disconnect();observer=mutation=null;
     document.querySelectorAll('.portfolio-liquid-flow,.portfolio-liquid-awaiting').forEach(el=>el.classList.remove('portfolio-liquid-flow','portfolio-liquid-awaiting'));
     if(!mobile.matches||reduced.matches){entryReady();return}
     observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)reveal(e.target)}),{threshold:[0,.025,.05,.08,.15,.5]});
     mutation=new MutationObserver(scan);
     mutation.observe(document.querySelector('.work-deck'),{subtree:true,childList:true,attributes:true,attributeFilter:['inert']});
     scan();entryReady();
   }
   mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);setup();
   return;
 }
 // The desktop already has its own metallic dots baked into the film.
 const beads=document.querySelector('#drop .beads');
 let beadObserver=null;
 function beadSetup(){
   beadObserver?.disconnect();beadObserver=null;
   if(!beads||!mobile.matches||reduced.matches||beads.classList.contains('beads-arrived'))return;
   beadObserver=new IntersectionObserver(entries=>{
     if(entries.some(e=>e.isIntersecting)){
       beads.classList.add('beads-arrived');beadObserver?.disconnect();
     }
   },{threshold:.35});
   beadObserver.observe(beads);
 }
 mobile.addEventListener('change',beadSetup);reduced.addEventListener('change',beadSetup);beadSetup();

 const source={
   hero:{width:800,height:720,ms:1400,video:true,revision:'hero-19'},
   design:{width:800,height:976,ms:1400,video:true,hdStill:true,revision:'services-20'},
   build:{width:800,height:1006,ms:1400,video:true,hdStill:true,revision:'services-20'},
   motion:{width:800,height:1022,ms:1400,video:true,hdStill:true,revision:'services-20'},
   core:{width:800,height:800,ms:1400,video:true,hdStill:true,revision:'closing-21'}
 };
 const targets=[...document.querySelectorAll('#main #drop .model,#main #form .metal-card,#main #core .core-center')];
 const assets=new Map(),played=new WeakSet(),pending=new Map(),reveals=new Map(),active=new Map(),completed=new Map();
 let preloadObserver=null,entryObserver=null,scanRAF=0,enabled=false;
 const dialog=document.querySelector('dialog');
 function key(el){
   if(el.matches('#core .core-center'))return 'core';
   if(el.matches('.metal-card'))return {flow:'design',fuse:'build',forge:'motion'}[el.dataset.card]||'design';
   return 'hero';
 }
 function asset(name){
   if(!assets.has(name)){
     // Warm the static fallback for failed media or reduced-motion preferences.
     const spec=source[name],still=new Image();still.decoding='async';still.src='assets/liquid/hd/'+name+(spec.hdStill?'-hd-still.webp':'-still.webp');
     const promise=fetch('assets/liquid/hd/'+name+(spec.video?'.mp4':'.webp')+'?v='+(spec.revision||'flow-17'),{cache:'force-cache'}).then(r=>{
       if(!r.ok||!(r.headers.get('content-type')||'').startsWith(spec.video?'video/':'image/'))throw new Error('Liquid unavailable');
       return r.blob();
     }).catch(()=>null);
     assets.set(name,{promise,still});
   }
   return assets.get(name).promise;
 }
 function inView(el,entering=true){
   if(!el.isConnected||el.closest('[inert]')||document.hidden||dialog?.open)return false;
   const r=el.getBoundingClientRect(),v=window.visualViewport,top=v?.offsetTop||0,vh=v?.height||innerHeight;
   const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
   const y=Math.max(0,Math.min(r.bottom,top+vh)-Math.max(r.top,top));
   // Start when only a small leading portion is visible, never fully offscreen.
   return x>r.width*.7&&(entering?y>=Math.min(40,r.height*.08,vh*.08):y>0);
 }
 function clearPending(el){clearTimeout(pending.get(el));pending.delete(el)}
 function clearReveal(el){clearTimeout(reveals.get(el));reveals.delete(el);el.classList.remove('folio-liquid-revealing')}
 function revealText(el){
   clearReveal(el);el.classList.add('folio-liquid-revealing');
   reveals.set(el,setTimeout(()=>{el.classList.remove('folio-liquid-revealing');reveals.delete(el)},760));
 }
 function release(a,keepSurface=false){
   clearTimeout(a.decodeTimer);clearTimeout(a.revealTimer);clearTimeout(a.endTimer);cancelAnimationFrame(a.frame);
   a.img.onload=a.img.onerror=a.img.onplaying=a.img.onended=null;
   if(keepSurface)completed.set(a.el,a);
   else{if(a.video)a.img.pause();a.img.removeAttribute('src');if(a.video)a.img.load();a.img.remove();URL.revokeObjectURL(a.url);completed.delete(a.el)}
   active.delete(a.el);
 }
 function settle(el){
   const a=active.get(el);if(a)release(a);
   clearPending(el);played.add(el);
   const ready=()=>{
     if(!enabled)return;
     if(source[key(el)].video)revealText(el);
     el.classList.remove('folio-liquid-awaiting','folio-liquid-playing','folio-liquid-copy-ready');
     schedule();
   };
   // A blocked video must show a decoded chrome fallback before exposing copy.
   if(source[key(el)].video){
     const still=assets.get(key(el))?.still;
     if(still)still.decode().catch(()=>{}).then(ready);else ready();
   }else ready();
 }
 function suspend(a){
   release(a);clearPending(a.el);clearReveal(a.el);
   a.el.classList.remove('folio-liquid-playing','folio-liquid-copy-ready');
   a.el.classList.add('folio-liquid-awaiting');
 }
 function finish(a){
   if(active.get(a.el)!==a)return;
   // One-shot media naturally holds its last frame. Keep that exact element,
   // source and opacity: the liquid itself becomes the finished card surface.
   release(a,true);clearPending(a.el);played.add(a.el);
   a.el.classList.add('folio-liquid-formed');
   a.el.classList.remove('folio-liquid-awaiting','folio-liquid-playing','folio-liquid-copy-ready');
   schedule();
 }
 function showCopy(a){
   if(active.get(a.el)!==a)return;
   a.el.classList.add('folio-liquid-copy-ready');revealText(a.el);
 }
 function start(el,blob,name){
   if(!enabled||!inView(el)||played.has(el)||active.has(el)||active.size>=2)return;
   const video=!!source[name].video,img=video?document.createElement('video'):new Image(),spec=source[name],url=URL.createObjectURL(blob);
   img.className='folio-liquid-film';img.setAttribute('aria-hidden','true');
   if(video){img.muted=true;img.defaultMuted=true;img.playsInline=true;img.preload='auto';img.setAttribute('muted','');img.setAttribute('playsinline','');img.disablePictureInPicture=true}
   else{img.alt='';img.decoding='async'}
   img.width=spec.width;img.height=spec.height;
   const a={el,img,url,video,frame:0,decodeTimer:0,revealTimer:0,endTimer:0};active.set(el,a);
   const began=()=>{
     if(active.get(el)!==a)return;
     if(!inView(el,false)){suspend(a);return}
     clearPending(el);clearTimeout(a.decodeTimer);
     el.classList.remove('folio-liquid-awaiting');el.classList.add('folio-liquid-playing');
     if(video){
       // Copy waits for actual playback completion, including stalls.
       a.endTimer=setTimeout(()=>{if(active.get(el)===a)settle(el)},6000);
     }else{
       a.revealTimer=setTimeout(()=>showCopy(a),Math.max(0,spec.ms-260));
       a.endTimer=setTimeout(()=>finish(a),spec.ms+60);
     }
   };
   if(video){
     img.onplaying=()=>{if(!a.started){a.started=true;began()}};
     img.onended=()=>{
       // Keep the final video frame as the card; reveal only on the next paint.
       a.frame=requestAnimationFrame(()=>{if(active.get(el)===a){showCopy(a);finish(a)}});
     };
   }else img.onload=began;
   img.onerror=()=>{if(active.get(el)===a)settle(el)};
   a.decodeTimer=setTimeout(()=>{if(active.get(el)===a)settle(el)},2500);
   el.append(img);img.src=url;
   if(video)img.play().catch(()=>{if(active.get(el)===a)settle(el)});
 }
 function warm(el){
   if(played.has(el))return;
   asset(key(el)).then(blob=>{
     if(!enabled||played.has(el))return;
     if(!blob){settle(el);return}
     if(inView(el))start(el,blob,key(el));
   });
 }
 function prepare(el){
   if(played.has(el)||active.has(el))return;
   // Offscreen preloads have no timeout; visible content has a short fallback.
   if(!pending.has(el))pending.set(el,setTimeout(()=>settle(el),2500));
   warm(el);
 }
 function scan(){
   scanRAF=0;if(!enabled||document.hidden||dialog?.open)return;
   for(const a of [...active.values()])if(!inView(a.el,false))settle(a.el);
   const next=targets.filter(el=>!played.has(el)&&!active.has(el)&&inView(el));
   next.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).forEach(prepare);
 }
 function schedule(){if(enabled&&!scanRAF)scanRAF=requestAnimationFrame(scan)}
 function setup(){
   enabled=false;preloadObserver?.disconnect();entryObserver?.disconnect();
   cancelAnimationFrame(scanRAF);scanRAF=0;
   for(const a of [...active.values(),...completed.values()])release(a);
   for(const el of targets){clearPending(el);clearReveal(el);el.classList.remove('folio-liquid-awaiting','folio-liquid-playing','folio-liquid-copy-ready','folio-liquid-formed')}
   enabled=mobile.matches&&!reduced.matches;
   if(!enabled){entryReady();return}
   preloadObserver=new IntersectionObserver(entries=>entries.forEach(e=>{
     if(e.isIntersecting){warm(e.target);preloadObserver.unobserve(e.target)}
   }),{rootMargin:Math.round(innerHeight)+'px 0px'});
   entryObserver=new IntersectionObserver(schedule,{threshold:[0,.025,.05,.08,.15,.5]});
   for(const el of targets){
     [...el.children].forEach((child,i)=>child.style.setProperty('--liquid-order',Math.min(i,4)));
     if(!played.has(el))el.classList.add('folio-liquid-awaiting');
     preloadObserver.observe(el);entryObserver.observe(el);
   }
   entryReady();scan();
 }
 function interruption(){
   if(document.hidden||dialog?.open){
     for(const a of [...active.values()])suspend(a);
     for(const el of [...pending.keys()])clearPending(el);
   }else schedule();
 }
 document.addEventListener('visibilitychange',interruption);
 if(dialog)new MutationObserver(interruption).observe(dialog,{attributes:true,attributeFilter:['open']});
 addEventListener('scroll',schedule,{passive:true});
 mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);setup();
})();
