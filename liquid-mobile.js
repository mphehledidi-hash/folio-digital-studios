/* Progressive enhancement shared by the studio and standalone portfolio.
   Animate the intact card and a temporary, interior-only reflection on viewport entry. */
(()=>{
 const mobile=matchMedia('(max-width:800px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 if(!('IntersectionObserver' in window))return;
 const main='#main #drop .model,#main #form .metal-card,#main #core .core-center';
 const portfolio='.portfolio-page .work-copy,.portfolio-page .work-group-name,.portfolio-page .work-nav,.portfolio-page .work-contact,.portfolio-page .work-end button';
 const selector=main+','+portfolio;
 const played=new WeakSet(),prepared=new Map();
 let observer=null,mutation=null,raf=0;
 function cleanup(el){
   const surface=prepared.get(el);
   if(surface)surface.remove();
   prepared.delete(el);el.classList.remove('folio-liquid-ready','folio-liquid-active');delete el.dataset.liquidShape;
 }
 function prepare(el){
   if(prepared.has(el))return true;
   // Leave the original artwork and all its computed styles completely untouched.
   const surface=document.createElement('span');surface.className='folio-liquid-surface';surface.setAttribute('aria-hidden','true');
   el.prepend(surface);prepared.set(el,surface);el.classList.add('folio-liquid-ready');
   el.addEventListener('animationend',function finish(e){
     if(e.target!==el||e.animationName!=='folio-liquid-settle')return;
     el.removeEventListener('animationend',finish);
     cleanup(el);
   });
   return true;
 }
 function scan(){
   raf=0;if(!observer)return;
   for(const [el] of prepared)if(!el.isConnected)cleanup(el);
   document.querySelectorAll(selector).forEach(el=>{if(!played.has(el))observer.observe(el)});
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(scan)}
 function setup(){
   observer?.disconnect();mutation?.disconnect();observer=null;mutation=null;
   if(raf)cancelAnimationFrame(raf);raf=0;
   for(const [el] of prepared)cleanup(el);
   if(!mobile.matches||reduced.matches)return;
   observer=new IntersectionObserver(entries=>{
     entries.forEach(entry=>{
       const el=entry.target;
       if(!entry.isIntersecting||entry.intersectionRatio<.28||el.closest('[inert]')||played.has(el))return;
       if(!prepare(el))return;
       played.add(el);observer.unobserve(el);
       el.classList.add('folio-liquid-active');
     });
   },{threshold:[.28,.5]});
   scan();
   // The portfolio builds its project cards dynamically, including on viewport changes.
   mutation=new MutationObserver(records=>{
     if(records.some(r=>r.type==='childList'&&[...r.addedNodes].some(n=>n.nodeType===1&&!n.classList.contains('folio-liquid-surface'))||r.type==='attributes'&&r.target.matches('.work-slide')))schedule();
   });
   mutation.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['inert']});
 }
 mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);setup();
})();
