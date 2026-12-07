/* Portfolio module: owns its own slides, preview assets and transition timing. */
(function(){
  'use strict';
  const root=document.querySelector('#folio-work'),projects=window.FolioPortfolioData||[];
  if(!root||!projects.length)return;
  const desktop=matchMedia('(min-width:801px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const deck=root.querySelector('.work-deck'),count=root.querySelector('.work-count'),progress=root.querySelector('.work-progress');
  let selected=0,active=false,changing=false,exit=null,timer=0,epoch=0,observer=null;
  const pad=n=>String(n).padStart(2,'0');
  const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el};
  function device(project,kind){
    const d=node('div','work-device work-'+kind),screen=node('div','work-screen');
    if(kind==='desktop'){const chrome=node('div','work-chrome');for(let n=0;n<3;n++)chrome.append(node('i'));d.append(chrome)}
    const fallback=node('div','work-fallback');fallback.append(node('strong','',project.name),node('span','','Website preview'));screen.append(fallback);
    // A real screenshot, if generated, is preferred. Live site link always works independently.
    const img=new Image();img.alt=project.name+' '+kind+' website preview';img.decoding='async';
    img.onload=()=>{screen.replaceChildren(img)};
    img.onerror=()=>{
      if(!screen.isConnected)return;
      const frame=node('iframe');frame.title=project.name+' '+kind+' preview';frame.loading='lazy';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.referrerPolicy='no-referrer';
      const w=kind==='desktop'?1440:390,h=kind==='desktop'?900:810;
      frame.style.width=w+'px';frame.style.height=h+'px';
      const resize=()=>{if(screen.isConnected){frame.style.transform='scale('+Math.min(screen.clientWidth/w,screen.clientHeight/h)+')'}};
      frame.onload=resize;screen.append(frame);resize();
      if('ResizeObserver' in window){const ro=new ResizeObserver(resize);ro.observe(screen);frame._workObserver=ro}
      frame.src=project.url;
    };
    screen._workLoad=()=>{if(!img.src)img.src='assets/portfolio/'+project.id+'-'+kind+'.webp'};
    d.append(screen);return d;
  }
  function slide(project){
    const el=node('article','work-slide');el.style.setProperty('--project-accent',project.accent);
    const visual=node('div','work-visual');visual.append(device(project,'desktop'),device(project,'phone'));
    const copy=node('div','work-copy');copy.append(node('p','work-category',project.category),node('h3','work-name',project.name),node('p','work-desc',project.description));
    const tags=node('div','work-tags');project.tags.forEach(t=>tags.append(node('span','',t)));copy.append(tags);
    const link=node('a','work-link','Visit website ↗');link.href=project.url;link.target='_blank';link.rel='noopener noreferrer';copy.append(link);
    el.append(visual,copy);return el;
  }
  function cleanup(){
    observer?.disconnect();observer=null;
    deck.querySelectorAll('iframe').forEach(f=>{f._workObserver?.disconnect();f.src='about:blank'});
    deck.replaceChildren();
  }
  function loadVisible(){
    const screens=deck.querySelectorAll('.work-screen');
    if(active||!('IntersectionObserver' in window)){screens.forEach(s=>s._workLoad());return}
    observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target._workLoad();observer.unobserve(e.target)}})},{rootMargin:'240px'});
    screens.forEach(s=>observer.observe(s));
  }
  function render(){
    cleanup();
    if(desktop.matches&&!reduced.matches&&document.documentElement.classList.contains('cinematic')){const el=slide(projects[selected]);if(active)el.classList.add('is-entering');deck.append(el)}
    else projects.forEach(p=>deck.append(slide(p)));
    count.textContent=pad(selected+1)+' / '+pad(projects.length);
    progress.replaceChildren();
    projects.forEach((p,i)=>{const b=node('button');b.type='button';b.setAttribute('aria-label','Show '+p.name);if(i===selected)b.setAttribute('aria-current','true');b.onclick=()=>show(i);progress.append(b)});
    if(active||!document.documentElement.classList.contains('cinematic'))loadVisible();
  }
  function show(i){
    if(i<0||i>=projects.length||i===selected||changing)return false;
    changing=true;const run=++epoch;
    deck.firstElementChild?.classList.add('is-leaving');
    timer=setTimeout(()=>{if(run!==epoch)return;selected=i;render();changing=false},reduced.matches?0:330);return true;
  }
  function enter(fromEnd=false,onExit){
    if(!desktop.matches||!document.documentElement.classList.contains('cinematic'))return false;
    clearTimeout(timer);++epoch;changing=false;active=true;exit=onExit;selected=fromEnd?projects.length-1:0;
    root.classList.add('work-active');document.documentElement.classList.add('work-open');root.scrollTop=0;render();
    document.querySelectorAll('.cinema-viewport > .screen,.persistent-wrap').forEach(el=>{el._workOldInert=el.inert;el.inert=true});
    root.querySelector('.work-kicker').focus({preventScroll:true});return true;
  }
  function leave(){
    if(!active)return;
    clearTimeout(timer);++epoch;changing=false;active=false;exit=null;root.classList.remove('work-active');document.documentElement.classList.remove('work-open');document.querySelectorAll('.cinema-viewport > .screen,.persistent-wrap').forEach(el=>{if(el._workOldInert!==undefined){el.inert=el._workOldInert;delete el._workOldInert}});cleanup();
  }
  function step(dir){
    if(!active||changing)return false;
    const next=selected+dir;if(next>=0&&next<projects.length){root.scrollTop=0;return show(next)}
    const cb=exit;leave();cb?.(dir);return true;
  }
  root.querySelector('[data-work-prev]').onclick=()=>step(-1);
  root.querySelector('[data-work-next]').onclick=()=>step(1);
  root.querySelector('[data-work-exit]').onclick=()=>{if(active){const cb=exit;leave();cb?.(1)}else document.querySelector('#core')?.scrollIntoView({behavior:reduced.matches?'instant':'smooth'})};
  function layout(){if(active)leave();render()}
  desktop.addEventListener('change',layout);reduced.addEventListener('change',layout);
  window.FolioPortfolio={enter,leave,step,isActive:()=>active,canScroll:dir=>active&&(dir>0?root.scrollTop+root.clientHeight<root.scrollHeight-2:root.scrollTop>2),refresh:()=>{if(!active)render()}};
  // Main cinematic class is applied by the existing controller after this module loads.
  requestAnimationFrame(()=>{if(!active)render()});
})();