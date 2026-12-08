/* Play the actual MÖLT rendered liquid-metal frames, not a glare or CSS wobble.
   All elements retain their final responsive geometry from the first paint. */
(()=>{
 const mobile=matchMedia('(max-width:800px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 if(!('IntersectionObserver' in window))return;
 // Portfolio: a separate animation language, with no sprite decoding or canvas.
 if(document.body.classList.contains('portfolio-page')){
   const targets='.work-group-name,.work-copy',played=new WeakSet();
   let observer=null,mutation=null,raf=0;
   function eligible(el){
     if(!el.isConnected||el.closest('[inert]'))return false;
     const r=el.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
     const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
     const y=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
     return r.width>0&&x>=r.width*.85&&y>=Math.min(r.height*.35,vh*.35);
   }
   function reveal(el){
     if(!mobile.matches||reduced.matches||played.has(el)||!eligible(el))return;
     played.add(el);observer?.unobserve(el);
     if(el.matches('.work-group-name')&&!el.querySelector('.liquid-label')){const text=document.createElement('span');text.className='liquid-label';text.textContent=el.textContent;el.replaceChildren(text)}
     el.classList.add('portfolio-liquid-flow');
     setTimeout(()=>el.classList.remove('portfolio-liquid-flow'),4200);
   }
   function scan(){
     raf=0;
     if(!observer)return;
     document.querySelectorAll(targets).forEach(el=>{
       if(!played.has(el)){observer.observe(el);reveal(el)}
     });
   }
   function schedule(){if(observer&&!raf)raf=requestAnimationFrame(scan)}
   function setup(){
     observer?.disconnect();mutation?.disconnect();observer=mutation=null;
     if(raf)cancelAnimationFrame(raf);raf=0;
     document.querySelectorAll('.portfolio-liquid-flow').forEach(el=>el.classList.remove('portfolio-liquid-flow'));
     if(!mobile.matches||reduced.matches)return;
     observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)reveal(e.target)}),{threshold:[.15,.35,.65,.85]});
     mutation=new MutationObserver(schedule);
     mutation.observe(document.querySelector('.work-deck'),{subtree:true,childList:true,attributes:true,attributeFilter:['inert']});
     scan();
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
   hero:{width:800,height:720,ms:2917},
   design:{width:544,height:664,ms:3792},
   build:{width:528,height:664,ms:3792},
   motion:{width:520,height:664,ms:3792},
   core:{width:640,height:640,ms:3625}
 };
 const selector='#main #drop .model,#main #form .metal-card,#main #core .core-center';
 const assets=new Map(),played=new WeakSet(),pending=new Map(),reveals=new Map();
 let preloadObserver=null,entryObserver=null,active=null,scanRAF=0,epoch=0;
 const dialog=document.querySelector('dialog');
 function key(el){
   if(el.matches('#core .core-center'))return 'core';
   if(el.matches('.metal-card'))return {flow:'design',fuse:'build',forge:'motion'}[el.dataset.card]||'design';
   return 'hero';
 }
 function asset(name){
   if(!assets.has(name))assets.set(name,fetch('assets/liquid/hd/'+name+'.webp',{cache:'force-cache'}).then(r=>{
     if(!r.ok||!(r.headers.get('content-type')||'').startsWith('image/'))throw new Error('Liquid unavailable');
     return r.blob();
   }).catch(()=>null));
   return assets.get(name);
 }
 function visible(el){
   if(!el.isConnected||el.closest('[inert]')||document.hidden||dialog?.open)return false;
   const r=el.getBoundingClientRect(),v=window.visualViewport,top=v?.offsetTop||0,vh=v?.height||innerHeight;
   const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
   const y=Math.max(0,Math.min(r.bottom,top+vh)-Math.max(r.top,top));
   return x>r.width*.7&&y>=Math.min(r.height*.34,vh*.38);
 }
 function clearPending(el){
   clearTimeout(pending.get(el));pending.delete(el);el.classList.remove('folio-liquid-awaiting');
 }
 function reveal(el,animate){
   clearPending(el);clearTimeout(reveals.get(el));reveals.delete(el);
   el.classList.remove('folio-liquid-playing','folio-liquid-revealing');
   if(animate&&mobile.matches&&!reduced.matches){
     el.classList.add('folio-liquid-revealing');
     reveals.set(el,setTimeout(()=>{el.classList.remove('folio-liquid-revealing');reveals.delete(el)},2600));
   }
 }
 function finish(interrupted=false){
   if(!active)return;
   const a=active;active=null;clearTimeout(a.timer);
   a.img.onload=a.img.onerror=null;a.img.removeAttribute('src');a.img.remove();URL.revokeObjectURL(a.url);
   if(!interrupted)played.add(a.el);
   reveal(a.el,!interrupted);schedule();
 }
 function start(el,blob,name){
   if(!visible(el)||played.has(el)||!mobile.matches||reduced.matches)return;
   if(active){if(visible(active.el))return;finish(true)}
   const img=new Image(),spec=source[name],url=URL.createObjectURL(blob);
   img.className='folio-liquid-film';img.alt='';img.setAttribute('aria-hidden','true');img.decoding='async';
   img.width=spec.width;img.height=spec.height;
   const a={el,img,url,timer:0};active=a;
   img.onload=()=>{
     if(active!==a)return;
     if(!visible(el)){finish(true);return}
     clearPending(el);clearTimeout(a.timer);
     el.classList.add('folio-liquid-playing');
     a.timer=setTimeout(()=>{if(active===a)finish()},spec.ms);
   };
   img.onerror=()=>{if(active===a){played.add(el);finish(true)}};
   a.timer=setTimeout(()=>{if(active===a){played.add(el);finish(true)}},5000);
   el.append(img);img.src=url;
 }
 function prepare(el){
   if(played.has(el)||active?.el===el)return;
   const waiting=pending.has(el);
   // A warm offscreen clip must never time out before the visitor reaches it.
   el.classList.add('folio-liquid-awaiting');
   if(!waiting)pending.set(el,0);
   if(visible(el)&&!pending.get(el))pending.set(el,setTimeout(()=>{played.add(el);reveal(el,false)},6500));
   if(waiting)return;
   const run=epoch,name=key(el);
   asset(name).then(blob=>{
     if(run!==epoch||played.has(el))return;
     if(!blob){played.add(el);reveal(el,false);return}
     if(visible(el)&&(!active||!visible(active.el)))start(el,blob,name);
   });
 }
 function scan(){
   scanRAF=0;if(!entryObserver)return;
   if(active&&!visible(active.el))finish(true);
   const els=[...document.querySelectorAll(selector)].filter(el=>!played.has(el));
   const next=els.filter(visible).sort((a,b)=>Math.abs(a.getBoundingClientRect().top)-Math.abs(b.getBoundingClientRect().top))[0];
   if(next&&!active){
     prepare(next);const run=epoch;
     asset(key(next)).then(blob=>{if(run===epoch&&blob&&!active)start(next,blob,key(next))});
   }
 }
 function schedule(){if(entryObserver&&!scanRAF)scanRAF=requestAnimationFrame(scan)}
 function setup(){
   epoch++;preloadObserver?.disconnect();entryObserver?.disconnect();
   preloadObserver=entryObserver=null;cancelAnimationFrame(scanRAF);scanRAF=0;finish(true);
   for(const el of [...pending.keys(),...reveals.keys()])reveal(el,false);
   if(!mobile.matches||reduced.matches)return;
   preloadObserver=new IntersectionObserver(entries=>entries.forEach(e=>{
     if(e.isIntersecting){prepare(e.target);preloadObserver?.unobserve(e.target)}
   }),{rootMargin:'400px 0px'});
   entryObserver=new IntersectionObserver(schedule,{threshold:[0,.15,.34,.55,.8]});
   document.querySelectorAll(selector).forEach(el=>{
     [...el.children].forEach((child,i)=>child.style.setProperty('--liquid-order',Math.min(i,7)));
     preloadObserver.observe(el);entryObserver.observe(el);
   });
   scan();
 }
 function interruption(){
   if(document.hidden||dialog?.open){finish(true);for(const el of [...pending.keys()])reveal(el,false)}
   else schedule();
 }
 document.addEventListener('visibilitychange',interruption);
 if(dialog)new MutationObserver(interruption).observe(dialog,{attributes:true,attributeFilter:['open']});
 addEventListener('scroll',schedule,{passive:true});
 mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);setup();
})();
