/* Independent portfolio: vertically stacked categories, horizontally snapped projects. */
(function(){
 'use strict';
 const root=document.querySelector('#folio-work'),projects=window.FolioPortfolioData||[];
 if(!root||!projects.length)return;
 const desktop=matchMedia('(min-width:801px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const deck=root.querySelector('.work-deck');
 const groups=[{id:'personal',name:'Personal Websites'},{id:'hospitality',name:'Hospitality Websites'},{id:'legal',name:'Law Firm Websites'}];
 let active=false,exit=null,observer=null,rows=[],pending=false;
 const pad=n=>String(n).padStart(2,'0');
 const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el};
 const behavior=()=>reduced.matches?'instant':'smooth';
 function device(project,kind){
   const d=node('div','work-device work-'+kind),screen=node('div','work-screen');
   if(kind==='desktop'){const bar=node('div','work-chrome');for(let i=0;i<3;i++)bar.append(node('i'));d.append(bar)}
   const fallback=node('div','work-fallback');fallback.append(node('strong','',project.name),node('span','','Explore the project'));screen.append(fallback);
   let loaded=false;
   screen._workLoad=()=>{
     if(loaded)return;loaded=true;
     const img=new Image();img.alt=project.name+' '+kind+' website preview';img.decoding='async';
     img.onload=()=>{if(screen.isConnected)screen.replaceChildren(img)};
     img.onerror=()=>{
       if(!screen.isConnected||project.captureRepo)return;
       const frame=node('iframe');frame.title=project.name+' '+kind+' preview';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.referrerPolicy='no-referrer';
       const w=kind==='desktop'?1440:390,h=kind==='desktop'?900:810;
       frame.style.width=w+'px';frame.style.height=h+'px';frame.style.pointerEvents='none';
       const resize=()=>{if(!screen.isConnected)return;const scale=Math.min(screen.clientWidth/w,screen.clientHeight/h);if(!scale)return;frame.style.transform='scale('+scale+')';frame.style.left=(screen.clientWidth-w*scale)/2+'px';frame.style.top=(screen.clientHeight-h*scale)/2+'px'};
       frame.onload=resize;screen.append(frame);resize();
       if('ResizeObserver' in window){const ro=new ResizeObserver(resize);ro.observe(screen);frame._workObserver=ro}
       frame.src=project.url;
     };
     img.src='assets/portfolio/'+project.id+'-'+kind+'.webp';
   };
   d.append(screen);return d;
 }
 function slide(project){
   const el=node('article','work-slide');el.style.setProperty('--project-accent',project.accent);
   const visual=node('div','work-visual');visual.append(device(project,'desktop'),device(project,'phone'));
   const copy=node('div','work-copy'),text=node('div','work-copy-text');
   text.append(node('p','work-category',project.category),node('h4','work-name',project.name),node('p','work-desc',project.description),node('p','work-tags',project.tags.join(' / ')));
   const link=node('a','work-link','Explore project');link.append(node('i','arrow'));link.href=project.url;link.target='_blank';link.rel='noopener noreferrer';
   const cta=node('div','work-cta');cta.append(link);copy.append(text,cta);el.append(copy,visual);return el;
 }
 function clean(){
   observer?.disconnect();observer=null;
   rows.forEach(r=>cancelAnimationFrame(r.raf||0));rows=[];
   deck.querySelectorAll('iframe').forEach(f=>{f._workObserver?.disconnect();f.src='about:blank'});
   deck.replaceChildren();
 }
 function load(slide){slide?.querySelectorAll('.work-screen').forEach(s=>s._workLoad())}
 function update(row){
   const track=row.track,slides=[...track.children];
   if(!slides.length)return;
   let best=0,dist=Infinity;
   slides.forEach((s,i)=>{const d=Math.abs(s.offsetLeft-track.scrollLeft);if(d<dist){best=i;dist=d}});
   row.index=best;
   slides.forEach((s,i)=>{s.classList.toggle('is-current',i===best);s.inert=i!==best});
   row.count.textContent=pad(best+1)+' / '+pad(slides.length);
   row.prev.disabled=best===0;row.next.disabled=best===slides.length-1;
   [...row.progress.children].forEach((b,i)=>{if(i===best)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
   if(active||!document.documentElement.classList.contains('cinematic'))load(slides[best]);
 }
 function page(row,i){
   const slides=[...row.track.children];i=Math.max(0,Math.min(slides.length-1,i));
   if(!slides[i])return;
   load(slides[i]);row.track.scrollTo({left:slides[i].offsetLeft,behavior:behavior()});
 }
 function build(group){
   const items=projects.filter(p=>p.group===group.id);
   const section=node('section','work-group');section.id='work-'+group.id;section.setAttribute('aria-label',group.name);
   const head=node('div','work-group-head');const title=node('h3','work-group-name',group.name);
   const count=node('span','work-count',pad(1)+' / '+pad(items.length));head.append(title,count);
   const track=node('div','work-track');track.setAttribute('role','region');track.setAttribute('aria-label',group.name+' projects');track.tabIndex=0;
   const foot=node('div','work-bottom'),progress=node('div','work-progress');progress.setAttribute('aria-label','Choose project');
   const actions=node('div','work-actions'),prev=node('button','work-btn','←'),next=node('button','work-btn','→');prev.type=next.type='button';prev.setAttribute('aria-label','Previous '+group.name+' project');next.setAttribute('aria-label','Next '+group.name+' project');actions.append(prev,next);
   const note=node('span','work-scroll-note',items.length>1?'SWIPE / SCROLL ACROSS':'SCROLL DOWN FOR MORE');
   foot.append(progress,actions,note);
   const row={section,track,count,progress,prev,next,index:0,raf:0};
   items.forEach((p,i)=>{track.append(slide(p));const b=node('button');b.type='button';b.setAttribute('aria-label','Show '+p.name);b.onclick=()=>page(row,i);progress.append(b)});
   prev.onclick=()=>page(row,row.index-1);next.onclick=()=>page(row,row.index+1);
   track.addEventListener('scroll',()=>{if(!row.raf)row.raf=requestAnimationFrame(()=>{row.raf=0;update(row)})},{passive:true});
   track.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();page(row,row.index+(e.key==='ArrowRight'?1:-1))}});
   // Trackpad horizontal gestures stay within this category. Shift+wheel works on a mouse.
   let lastShift=0;track.addEventListener('wheel',e=>{if(e.ctrlKey)return;if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.stopPropagation();return}if(e.shiftKey){e.preventDefault();e.stopPropagation();const now=performance.now();if(now-lastShift>230&&e.deltaY)page(row,row.index+Math.sign(e.deltaY));lastShift=now}},{passive:false});
   if(items.length===1){progress.hidden=true;actions.hidden=true}
   section.append(head,track,foot);deck.append(section);rows.push(row);
 }
 function render(){
   clean();groups.forEach(build);
   if(active||!document.documentElement.classList.contains('cinematic')){
     if('IntersectionObserver' in window){
       observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){const r=rows.find(x=>x.section===e.target);if(r)load(r.track.children[r.index]);observer?.unobserve(e.target)}}),{root:active?root:null,rootMargin:'200px'});
       rows.forEach(r=>observer.observe(r.section));
     }else rows.forEach(r=>load(r.track.children[0]));
   }
   requestAnimationFrame(()=>rows.forEach(r=>{const current=r.track.children[r.index];if(current)r.track.scrollLeft=current.offsetLeft; if(active||!document.documentElement.classList.contains('cinematic')){r.count.textContent=pad(1)+' / '+pad(r.track.children.length);r.prev.disabled=true;r.next.disabled=r.track.children.length<2;[...r.progress.children].forEach((b,i)=>{if(i===0)b.setAttribute('aria-current','true')});[...r.track.children].forEach((s,i)=>{s.inert=i!==0;s.classList.toggle('is-current',i===0)})}}));
 }
 function enter(fromEnd=false,onExit){
   if(!desktop.matches||!document.documentElement.classList.contains('cinematic'))return false;
   active=true;exit=onExit;root.classList.add('work-active');document.documentElement.classList.add('work-open');render();
   document.querySelectorAll('.cinema-viewport > .screen,.persistent-wrap').forEach(el=>{el._workOldInert=el.inert;el.inert=true});
   root.scrollTop=fromEnd?root.scrollHeight:0;
   root.querySelector('.work-kicker').focus({preventScroll:true});return true;
 }
 function leave(){
   if(!active)return;active=false;exit=null;root.classList.remove('work-active');document.documentElement.classList.remove('work-open');
   document.querySelectorAll('.cinema-viewport > .screen,.persistent-wrap').forEach(el=>{if(el._workOldInert!==undefined){el.inert=el._workOldInert;delete el._workOldInert}});clean();
 }
 function canScroll(dir){return active&&(dir>0?root.scrollTop+root.clientHeight<root.scrollHeight-3:root.scrollTop>3)}
 function finish(dir){const cb=exit;leave();cb?.(dir)}
 function step(dir){
   if(!active)return false;
   if(canScroll(dir)){root.scrollBy({top:dir*root.clientHeight*.86,behavior:behavior()});return true}
   finish(dir);return true;
 }
 function contact(){location.assign('index.html#core')}
 root.querySelector('[data-work-exit]').onclick=()=>window.FolioContact?window.FolioContact.open():contact();
 root.querySelector('[data-work-continue]').onclick=contact;
 function layout(){if(active)leave();render()}
 desktop.addEventListener('change',layout);reduced.addEventListener('change',layout);
 window.FolioPortfolio={enter,leave,step,isActive:()=>active,canScroll,refresh:()=>{if(!active)render()}};
 requestAnimationFrame(()=>{if(!active)render()});
})();