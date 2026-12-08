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
     el.classList.add('portfolio-liquid-flow');
     const finish=()=>el.classList.remove('portfolio-liquid-flow');
     el.addEventListener('animationend',e=>{if(e.animationName==='portfolio-liquid-wave')finish()},{once:true});
     setTimeout(finish,1500);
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
   hero:{w:360,h:320,cols:8,count:40,ms:2300},
   design:{w:272,h:332,cols:8,count:56,ms:2600},
   build:{w:272,h:332,cols:8,count:56,ms:2600},
   motion:{w:272,h:332,cols:8,count:56,ms:2600},
   core:{w:320,h:320,cols:8,count:64,ms:2850}
 };
 const selector='#main #drop .model,#main #form .metal-card,#main #core .core-center';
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
   // Key only the neutral charcoal connected to the frame boundary.
   // Keep metallic highlights, green rims and enclosed dark reflections intact.
   const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
   if(!ctx)return;
   const w=spec.w,h=spec.h,n=w*h,seen=new Uint8Array(n),queue=new Int32Array(n);
   function draw(i){
     ctx.clearRect(0,0,w,h);
     ctx.drawImage(img,(i%spec.cols)*w,Math.floor(i/spec.cols)*h,w,h,0,0,w,h);
     const frame=ctx.getImageData(0,0,w,h),d=frame.data;
     seen.fill(0);let head=0,tail=0;
     function visit(p){
       if(seen[p])return;seen[p]=1;
       const k=p*4,r=d[k],g=d[k+1],b=d[k+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);
       // Dark neutral source backgrounds are 34–55 RGB; allow compression variation.
       if(hi<=70&&hi-lo<=20){seen[p]=2;queue[tail++]=p}
     }
     for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}
     for(let y=1;y<h-1;y++){visit(y*w);visit(y*w+w-1)}
     while(head<tail){
       const p=queue[head++],x=p%w;
       if(x)visit(p-1);if(x<w-1)visit(p+1);
       if(p>=w)visit(p-w);if(p<n-w)visit(p+w);
     }
     for(let q=0;q<tail;q++){
       const p=queue[q],k=p*4,x=p%w,y=(p/w)|0;
       // A tiny antialiasing fringe prevents a hard cut along the reflective edge.
       const edge=(x>0&&seen[p-1]!==2)||(x<w-1&&seen[p+1]!==2)||(y>0&&seen[p-w]!==2)||(y<h-1&&seen[p+w]!==2);
       d[k+3]=edge?Math.round(Math.max(0,Math.min(.4,(Math.max(d[k],d[k+1],d[k+2])-45)/62))*255):0;
     }
     // Feather the outermost source pixels only where metal extends beyond the recorded crop.
     // This avoids a hard square cutoff during the early liquid formation.
     const feather=4;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const distance=Math.min(x,y,w-1-x,h-1-y);
       if(distance<feather){const k=(y*w+x)*4+3;d[k]=Math.round(d[k]*distance/feather)}
     }
     ctx.putImageData(frame,0,0);
   }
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
