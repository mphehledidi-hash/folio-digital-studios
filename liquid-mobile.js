/* Play the actual MÖLT rendered liquid-metal frames, not a glare or CSS wobble.
   All elements retain their final responsive geometry from the first paint. */
(()=>{
 const mobile=matchMedia('(max-width:800px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 if(!('IntersectionObserver' in window))return;
 const source={
   hero:{w:360,h:320,cols:8,count:40,ms:2300},
   design:{w:272,h:332,cols:8,count:56,ms:2600},
   build:{w:272,h:332,cols:8,count:56,ms:2600},
   motion:{w:272,h:332,cols:8,count:56,ms:2600},
   core:{w:320,h:320,cols:8,count:64,ms:2850}
 };
 const selector='#main #drop .model,#main #form .metal-card,#main #core .core-center,.portfolio-page .work-copy';
 const images=new Map(),played=new WeakSet(),preparing=new Set();
 let preloadObserver=null,entryObserver=null,mutations=null,active=null,scanRAF=0,epoch=0;
 function key(el){
   if(el.matches('#core .core-center'))return 'core';
   if(el.matches('.metal-card'))return {flow:'design',fuse:'build',forge:'motion'}[el.dataset.card]||'design';
   return 'hero';
 }
 function image(name){
   if(images.has(name))return images.get(name);
   const spec=source[name],img=new Image();
   const promise=new Promise(resolve=>{
     img.onload=()=>{
       if(img.naturalWidth!==spec.w*spec.cols||img.naturalHeight!==spec.h*Math.ceil(spec.count/spec.cols)){resolve(null);return}
       resolve(img);
     };
     img.onerror=()=>resolve(null);
     img.src='assets/liquid/'+name+'.webp';
   });
   images.set(name,promise);return promise;
 }
 function visible(el){
   if(!el.isConnected||el.closest('[inert]')||document.hidden)return false;
   const r=el.getBoundingClientRect(),vw=innerWidth,vh=window.visualViewport?.height||innerHeight;
   const x=Math.max(0,Math.min(r.right,vw)-Math.max(r.left,0));
   const y=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
   return x>r.width*.7&&y>=Math.min(r.height*.34,vh*.38);
 }
 function finish(immediate=false){
   if(!active)return;
   const a=active;active=null;
   cancelAnimationFrame(a.raf);
   a.el.classList.add('folio-liquid-settling');
   const restore=()=>{a.canvas.remove();a.el.classList.remove('folio-liquid-playing','folio-liquid-settling')};
   if(immediate)restore();else setTimeout(restore,260);
 }
 function start(el,img,name){
   if(!visible(el)||played.has(el)||!mobile.matches||reduced.matches)return;
   if(active){if(visible(active.el))return;finish(true)}
   const spec=source[name],canvas=document.createElement('canvas');
   canvas.className='folio-liquid-film';canvas.setAttribute('aria-hidden','true');
   canvas.width=spec.w;canvas.height=spec.h;
   const ctx=canvas.getContext('2d',{alpha:false});
   if(!ctx)return;
   function draw(i){ctx.drawImage(img,(i%spec.cols)*spec.w,Math.floor(i/spec.cols)*spec.h,spec.w,spec.h,0,0,spec.w,spec.h)}
   try{draw(0)}catch{return}
   el.append(canvas);el.classList.add('folio-liquid-playing');
   played.add(el);entryObserver?.unobserve(el);
   const a={el,canvas,raf:0,t0:performance.now(),frame:0};active=a;
   function tick(now){
     if(active!==a)return;
     if(!visible(el)||!mobile.matches||reduced.matches){finish(true);schedule();return}
     const t=Math.max(0,Math.min(1,(now-a.t0)/spec.ms));
     const index=Math.min(spec.count-1,Math.floor(t*spec.count));
     if(index!==a.frame){draw(index);a.frame=index}
     if(t>=1){finish();schedule();return}
     a.raf=requestAnimationFrame(tick);
   }
   a.raf=requestAnimationFrame(tick);
 }
 function consider(el){
   if(!mobile.matches||reduced.matches||played.has(el)||preparing.has(el)||!visible(el))return;
   if(active&&visible(active.el))return;
   if(active)finish(true);
   preparing.add(el);const run=epoch,name=key(el);
   image(name).then(img=>{
     preparing.delete(el);
     if(run!==epoch||!img||!visible(el)||played.has(el))return;
     start(el,img,name);
   });
 }
 function scan(){
   scanRAF=0;if(!entryObserver)return;
   const els=[...document.querySelectorAll(selector)].filter(el=>!played.has(el));
   els.forEach(el=>{preloadObserver?.observe(el);entryObserver?.observe(el)});
   // Choose one visible formation at a time so mobile never decodes competing effects.
   els.filter(visible).sort((a,b)=>Math.abs(a.getBoundingClientRect().top)-Math.abs(b.getBoundingClientRect().top)).slice(0,1).forEach(consider);
 }
 function schedule(){if(entryObserver&&!scanRAF)scanRAF=requestAnimationFrame(scan)}
 function setup(){
   epoch++;preloadObserver?.disconnect();entryObserver?.disconnect();mutations?.disconnect();
   preloadObserver=entryObserver=mutations=null;
   cancelAnimationFrame(scanRAF);scanRAF=0;preparing.clear();finish(true);
   if(!mobile.matches||reduced.matches)return;
   preloadObserver=new IntersectionObserver(entries=>entries.forEach(e=>{
     if(e.isIntersecting){image(key(e.target));preloadObserver?.unobserve(e.target)}
   }),{rootMargin:'600px 0px'});
   entryObserver=new IntersectionObserver(()=>schedule(),{threshold:[.15,.34,.55,.8]});
   mutations=new MutationObserver(records=>{
     if(records.some(r=>r.type==='attributes'||[...r.addedNodes].some(n=>n.nodeType===1&&!n.classList.contains('folio-liquid-film'))))schedule();
   });
   mutations.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['inert']});
   scan();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true);else schedule()});
 mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);setup();
})();
