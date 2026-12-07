'use strict';
const sections=[...document.querySelectorAll('.screen')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function size(){const scale=Math.min(innerWidth/1920,innerHeight/1080);document.documentElement.style.setProperty('--scale',scale)}size();addEventListener('resize',size,{passive:true});
const dialog=document.querySelector('#dialog'),content=document.querySelector('#dialog-content');
const data={"Design":"We design distinctive digital experiences around your brand, audience and objectives. From visual direction to interface design, every detail has a purpose.","Development":"We develop bespoke, responsive websites that bring the design to life, with attention to performance, usability and the experience on every device.","Motion":"We use considered animation, transitions and interactive details to give digital experiences depth and character without losing sight of usability.","Process":"Discover your brand and objectives. Define the creative direction. Design and develop the experience. Refine, test and prepare it for launch.","Approach":"Folio Design Studio brings design and development together. The aim is a distinctive website built around your business rather than a generic visual identity.","About":"Folio Design Studio specialises in bespoke web design and development, creating distinctive digital experiences shaped around each brand.","Contact":"For project enquiries, tell us about your business, the website you have in mind and your goals. Our contact details will be published here once confirmed.","Start a project":"Have a new website or a redesign in mind? Prepare a short brief with your business name, objectives, preferred direction and timeline. Contact details will be published here once confirmed."};
function show(title,body){content.replaceChildren();const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=body;content.append(h,p);dialog.showModal()}
document.querySelectorAll('[data-info]').forEach(el=>el.addEventListener('click',()=>show(el.dataset.info,data[el.dataset.info])));
document.querySelectorAll('[data-film]').forEach(el=>el.addEventListener('click',()=>{content.replaceChildren();const h=document.createElement('h2'),v=document.createElement('video');h.textContent='Folio Design Studio — Studio film';v.src=filmURL || 'assets/molt-film.mp4';v.controls=true;v.playsInline=true;v.preload='metadata';content.append(h,v);dialog.classList.add('film-dialog');dialog.showModal();v.play().catch(()=>{});}));dialog.addEventListener('close',()=>{content.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});dialog.classList.remove('film-dialog')});
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});

/* Original Figma timeline, driven by the actual video clock, not scroll. */
const video=document.querySelector('#cinema-video'),viewport=document.querySelector('.cinema-viewport');
const desktop=matchMedia('(min-width: 801px)');
const duration=38.25,stops=[9.3,21.5,35.5];
const persistent=document.createElement('div');persistent.className='persistent-wrap';
const persistentStage=document.createElement('div');persistentStage.className='stage persistent';
const firstStage=sections[0].querySelector('.stage');
for(const sel of ['.brand','.rail','.index'])persistentStage.append(firstStage.querySelector(sel).cloneNode(true));
const index=persistentStage.querySelector('.index'),marker=document.createElement('i');marker.className='index-marker';index.append(marker);
const hud=document.createElement('div');hud.className='transition-hud';hud.setAttribute('aria-hidden','true');
hud.innerHTML=['THE STUDIO','SERVICES','LET’S CREATE'].map((name,i)=>'<div class="hud-row"><span><b>0'+(i+1)+' / 03</b> '+name+'</span></div>').join('')+'<i class="hud-track"></i><i class="hud-fill"></i>';
persistentStage.append(hud);persistent.append(persistentStage);viewport.append(persistent);
const controls=document.createElement('div');controls.className='cinema-controls';controls.innerHTML='<button type="button" class="play-toggle" aria-label="Pause animation">Pause</button><button type="button" class="replay">Replay</button>';document.body.append(controls);
const toggle=controls.querySelector('.play-toggle');
const head=document.querySelector('#form .form-heading h2');head.firstChild.replaceWith(Object.assign(document.createElement('span'),{className:'heading-part',textContent:head.firstChild.textContent}));
document.querySelectorAll('.metal-card h3').forEach(h=>{const s=document.createElement('span');s.textContent=h.textContent;h.replaceChildren(s)});
const number=document.querySelector('[data-count]');number.classList.add('final-number');
const roll=document.createElement('span');roll.className='roll-numbers';roll.setAttribute('aria-hidden','true');roll.innerHTML='<span class="roll08">01</span><span class="roll19">02</span><span class="roll31">03</span>';number.parentElement.append(roll);
let cinema = false;
let animations = [];
let raf = 0;
let active = -2;
let lastRenderedTime = -1;
let resumeAfterDialog = false;
let videoFailed = false;
let navigationRequest = 0;
let mediaPreparation;
let filmURL;
const filmSource = video.getAttribute('src');
const status = document.createElement('span');
status.className = 'cinema-status';
status.setAttribute('role', 'status');
controls.prepend(status);
const railLink = persistentStage.querySelector('.rail a');

function collect() {
  animations = viewport.getAnimations({subtree: true})
    .filter(a => a.animationName?.startsWith('kf_'));
  animations.forEach(a => a.pause());
}

function render() {
  if (!cinema || video.seeking) return;
  const t = Math.min(duration - .002, Math.max(0, video.currentTime));
  if (t === lastRenderedTime) return;
  lastRenderedTime = t;
  for (const animation of animations) animation.currentTime = t * 1000;
  const next = t >= 30.54 ? 2 : t >= 17.54 && t < 26.05 ? 1 : t >= 6.14 && t < 13.1 ? 0 : -1;
  if (next !== active) {
    active = next;
    sections.forEach((section, i) => {
      section.inert = i !== next;
      section.setAttribute('aria-hidden', String(i !== next));
    });
  }
  // The marker changes during the morph, before the next scene becomes interactive.
  const indicated = t >= 27.6 ? 2 : t >= 14.6 ? 1 : 0;
  index.querySelectorAll('a').forEach((link, i) => {
    if (i === indicated) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  railLink.hash = ['#form', '#core', '#drop'][indicated];
  railLink.textContent = indicated === 2 ? 'BACK TO TOP ↑' : 'SCROLL ↓';
}

function frame() {
  if (!cinema) return;
  render();
  raf = requestAnimationFrame(frame);
}

function updatePlaybackControl() {
  toggle.textContent = video.paused ? 'Play' : 'Pause';
  toggle.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} animation`);
}

async function play() {
  if (!cinema || dialog.open) return;
  try { await video.play(); } catch { /* Keep the Play control available if autoplay is blocked. */ }
  updatePlaybackControl();
}

function waitForMedia(event, ready) {
  if (ready()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      video.removeEventListener(event, done);
      video.removeEventListener('error', fail);
    };
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error('Film could not be loaded')); };
    const timer = setTimeout(fail, 30000);
    video.addEventListener(event, done, {once: true});
    video.addEventListener('error', fail, {once: true});
  });
}

function canSeek(time) {
  for (let i = 0; i < video.seekable.length; i++) {
    if (time >= video.seekable.start(i) && time <= video.seekable.end(i)) return true;
  }
  return false;
}

async function prepareSeek(time) {
  await waitForMedia('loadedmetadata', () => video.readyState >= 1);
  if (mediaPreparation) return mediaPreparation;
  if (canSeek(time)) return;
  // Some static hosts ignore Range requests. Chromium then exposes [0, 0]
  // as the seekable range and silently clamps every scene jump to the intro.
  // A complete local Blob is seekable without requiring server byte ranges.
  mediaPreparation = (async () => {
    const response = await fetch(filmSource);
    if (!response.ok) throw new Error('Film download failed');
    filmURL = URL.createObjectURL(await response.blob());
    video.src = filmURL;
    video.load();
    await waitForMedia('loadedmetadata', () => video.readyState >= 1);
  })();
  return mediaPreparation;
}

async function seek(time, shouldPlay = false) {
  const request = ++navigationRequest;
  video.pause();
  status.textContent = 'Loading scene…';
  toggle.disabled = true;
  try {
    await prepareSeek(time);
    if (request !== navigationRequest || !cinema) return;
    video.currentTime = time;
    await waitForMedia('seeked', () => !video.seeking);
    if (request !== navigationRequest || !cinema) return;
    render();
    if (shouldPlay) await play();
  } catch {
    if (request !== navigationRequest) return;
    // Keep every section usable even when the film is unavailable.
    videoFailed = true;
    configure();
    sections[stops.indexOf(time)]?.scrollIntoView();
  } finally {
    if (request === navigationRequest) {
      status.textContent = '';
      toggle.disabled = false;
      updatePlaybackControl();
    }
  }
}

function configure() {
  const next = desktop.matches && !reduced.matches && !videoFailed;
  if (next === cinema) return;
  cinema = next;
  ++navigationRequest;
  status.textContent = '';
  toggle.disabled = false;
  document.documentElement.classList.toggle('cinematic', next);
  active = -2;
  lastRenderedTime = -1;
  cancelAnimationFrame(raf);
  if (next) {
    video.muted = true;
    video.loop = true;
    video.preload = 'auto';
    collect();
    frame();
    window.scrollTo(0, 0);
    if (sections.some(s => '#' + s.id === location.hash)) go(location.hash);
    else play();
  } else {
    video.pause();
    animations = [];
    sections.forEach(section => {
      section.inert = false;
      section.removeAttribute('aria-hidden');
    });
  }
}

function go(hash) {
  const i = sections.findIndex(section => '#' + section.id === hash);
  if (i < 0) return false;
  if (cinema) void seek(stops[i]);
  else sections[i].scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'});
  return true;
}

video.addEventListener('error', () => { videoFailed = true; configure(); });
video.addEventListener('play', updatePlaybackControl);
video.addEventListener('pause', updatePlaybackControl);
video.addEventListener('seeked', render);
toggle.addEventListener('click', () => video.paused ? play() : video.pause());
controls.querySelector('.replay').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname + location.search);
  void seek(0, true);
});
document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', event => {
  if (go(link.hash)) {
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  }
}));
addEventListener('popstate', () => go(location.hash || '#drop'));
addEventListener('hashchange', () => go(location.hash || '#drop'));
document.querySelectorAll('[data-info],[data-film]').forEach(button => button.addEventListener('click', () => {
  if (cinema && dialog.open) {
    resumeAfterDialog = !video.paused;
    video.pause();
  }
}));
dialog.addEventListener('close', () => {
  if (cinema && resumeAfterDialog) play();
  resumeAfterDialog = false;
});
desktop.addEventListener('change', configure);
reduced.addEventListener('change', configure);
configure();



/* Mobile motion: measure stable viewport entry; never animate the italic words. */
(function mobileExperience(){
  const mobile=matchMedia('(max-width: 800px)');
  const motionClasses=['mobile-enter-line','mobile-enter-rise','mobile-enter-left','mobile-enter-right','mobile-enter-zoom'];
  let items=[],enabled=false,pending=0,timers=new Set(),generation=0;
  const played=new Set(),counters=new Set();
  function reset(){
    enabled=false;generation++;
    if(pending)cancelAnimationFrame(pending);pending=0;
    timers.forEach(clearTimeout);timers.clear();
    counters.forEach(cancelAnimationFrame);counters.clear();
    for(const item of items){item.el.classList.remove(...motionClasses);item.el.style.removeProperty('--mobile-delay')}
    items=[];played.clear();
    const value=document.querySelector('#drop .final-number');
    if(value)value.textContent=value.dataset.count||'03';
    const dial=document.querySelector('#drop .dial-content strong');
    if(dial&&dial.firstChild?.nodeType===3)dial.firstChild.nodeValue='100';
  }
  function count(node,write,end,duration,pad=0){
    if(!node)return;
    const run=generation;let start=null,id=0;
    function tick(now){
      counters.delete(id);
      if(!enabled||run!==generation)return;
      if(start===null)start=now;
      const p=Math.min(1,(now-start)/duration),value=Math.round(end*(1-Math.pow(1-p,3)));
      write(String(value).padStart(pad,'0'));
      if(p<1){id=requestAnimationFrame(tick);counters.add(id)}
    }
    write(String(0).padStart(pad,'0'));
    id=requestAnimationFrame(tick);counters.add(id);
  }
  function animate(item){
    if(played.has(item.el))return;
    played.add(item.el);
    item.el.style.setProperty('--mobile-delay',item.delay+'ms');
    if(!item.el.matches('#drop .model,#form .metal-card,#core .core-center'))item.el.classList.add('mobile-enter-'+item.kind);
    // Remove the animation class after completion so it never affects normal layout.
    const timer=setTimeout(()=>{
      timers.delete(timer);item.el.classList.remove('mobile-enter-'+item.kind);item.el.style.removeProperty('--mobile-delay');
    },1800+item.delay);
    timers.add(timer);
    if(item.el.matches('#drop .model')){
      const value=item.el.querySelector('.final-number'),dial=item.el.querySelector('.dial-content strong');
      const t=setTimeout(()=>{
        timers.delete(t);
        if(!enabled)return;
        if(value)count(value,s=>value.textContent=s,Number(value.dataset.count||3),850,2);
        if(dial&&dial.firstChild?.nodeType===3)count(dial,s=>dial.firstChild.nodeValue=s,100,1050);
      },4200);
      timers.add(t);
    }
  }
  function check(){
    pending=0;
    if(!enabled||document.hidden)return;
    const vh=window.visualViewport?.height||innerHeight;
    for(const item of items){
      if(played.has(item.el))continue;
      const r=item.trigger.getBoundingClientRect();
      if(r.width&&r.height&&r.top<vh*.87&&r.bottom>Math.min(60,vh*.1))animate(item);
    }
  }
  function schedule(){if(enabled&&!pending)pending=requestAnimationFrame(check)}
  function setup(){
    reset();
    if(!mobile.matches||reduced.matches)return;
    enabled=true;
    const add=(selector,kind,trigger=null,stagger=0)=>{
      document.querySelectorAll(selector).forEach((el,i)=>{
        if(el.closest('.persistent-wrap')||el.matches('em'))return;
        items.push({el,kind,trigger:trigger?el.closest(trigger)||el:el,delay:i*stagger});
      });
    };
    add('#drop .hero-copy .line>span','line','.hero-copy',105);
    add('#core .core-copy .line>span','line','.core-copy',105);
    add('#drop .hero-copy .eyebrow,#form .form-heading .eyebrow,#core .core-copy .eyebrow','rise');
    add('.hero-copy .subhead,.core-copy .subhead,.form-sub,.proof,.form-bottom,.core-ctas,.footer','rise');
    add('#form .form-heading .heading-part','line','.form-heading');
    add('#drop .model','zoom');
    add('#form .metal-card[data-card=flow],#form .metal-card[data-card=forge]','left');
    add('#form .metal-card[data-card=fuse]','right');
    add('#core .core-center','zoom');
    add('#core .terminal,#core .quote','rise');
    add('#core .glass-pair','right');
    schedule();
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);
  setup();
})();


/* Six independent sprite sequences from the original 1920x1080 film. */
(function mobileLiquidFrames(){
  const mobile=matchMedia('(max-width:800px)');
  const FPS=10,COLUMNS=8;
  const specs=[
    ['#drop .nav','nav',352,64,40],
    ['#drop .model','hero',360,320,40],
    ['#form .metal-card[data-card=flow]','design',272,332,56],
    ['#form .metal-card[data-card=fuse]','build',272,332,56],
    ['#form .metal-card[data-card=forge]','motion',272,332,56],
    ['#core .core-center','core',320,320,64]
  ].map(([sel,name,w,h,frames])=>({el:document.querySelector(sel),name,w,h,frames,img:null,ready:false,failed:false,canvas:null,ctx:null,elapsed:0,last:0,frame:-1,played:false,wasAway:false,loading:false,settleTimer:0})).filter(s=>s.el);
  let enabled=false,raf=0,dirty=true;
  function load(s){
    if(s.loading||s.ready||s.failed)return;
    s.loading=true;
    const img=new Image();
    img.decoding='async';
    img.onload=()=>{s.img=img;s.ready=true;s.loading=false;kick()};
    img.onerror=()=>{s.failed=true;s.loading=false;kick()};
    img.src='assets/liquid/'+s.name+'.webp';
  }
  function visibility(s,vh){
    const r=s.el.getBoundingClientRect();
    if(!r.width||!r.height)return {inView:false,away:true};
    const visible=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
    return {inView:visible>=Math.min(r.height*.48,vh*.45)&&r.top<vh*.78&&r.bottom>vh*.12,away:r.bottom< -60||r.top>vh+60};
  }
  function draw(s,i){
    if(i===s.frame||!s.ctx||!s.img)return;
    s.ctx.drawImage(s.img,(i%COLUMNS)*s.w,Math.floor(i/COLUMNS)*s.h,s.w,s.h,0,0,s.w,s.h);
    s.frame=i;
  }
  function begin(s){
    if(!s.ready||s.canvas)return;
    const canvas=document.createElement('canvas');canvas.className='liquid-frames';canvas.width=s.w;canvas.height=s.h;
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d',{alpha:false});if(!ctx){s.failed=true;return}
    s.canvas=canvas;s.ctx=ctx;s.frame=-1;s.last=0;s.elapsed=0;s.el.classList.add('liquid-running');
    draw(s,0);s.el.append(canvas);
  }
  function clear(s){
    clearTimeout(s.settleTimer);s.settleTimer=0;
    s.canvas?.remove();s.canvas=null;s.ctx=null;s.last=0;s.elapsed=0;s.frame=-1;
    s.el.classList.remove('liquid-running','liquid-soft-fallback');
  }
  function finish(s){
    s.played=true;s.last=0;
    if(!s.canvas)return;
    s.canvas.classList.add('is-settled');
    s.settleTimer=setTimeout(()=>clear(s),450);
  }
  function step(now){
    raf=0;
    if(!enabled||document.hidden||dialog.open){specs.forEach(s=>s.last=0);return}
    const vh=window.visualViewport?.height||innerHeight;
    let running=false;
    for(const s of specs){
      const vis=visibility(s,vh);
      if(vis.away){
        if(s.canvas){clear(s)}
        if(s.played)s.wasAway=true;
        continue;
      }
      if(!vis.inView){s.last=0;continue}
      if(s.wasAway){clear(s);s.wasAway=false;s.played=false}
      if(s.played)continue;
      if(s.failed){
        s.played=true;s.el.classList.add('liquid-soft-fallback');
        s.settleTimer=setTimeout(()=>s.el.classList.remove('liquid-soft-fallback'),1850);
        continue;
      }
      if(!s.ready){load(s);continue}
      if(!s.canvas)begin(s);
      if(!s.canvas)continue;
      // Accumulate only time actually spent in the visible area, including after scrolling stops.
      if(s.last)s.elapsed+=Math.min(100,now-s.last);
      s.last=now;
      const i=Math.min(s.frames-1,Math.floor(s.elapsed*FPS/1000));
      draw(s,i);
      if(s.elapsed>=s.frames/FPS*1000)finish(s);
      else running=true;
    }
    if(running)kick();
  }
  function kick(){if(enabled&&!raf)raf=requestAnimationFrame(step)}
  function setup(){
    enabled=mobile.matches&&!reduced.matches;
    if(!enabled){if(raf)cancelAnimationFrame(raf);raf=0;specs.forEach(s=>{clear(s);s.played=false;s.wasAway=false});return}
    // Load the small original frame atlases once, before the visitor reaches each card.
    specs.forEach(load);kick();
  }
  addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick,{passive:true});
  window.visualViewport?.addEventListener('resize',kick,{passive:true});
  document.addEventListener('visibilitychange',()=>{specs.forEach(s=>s.last=0);kick()});
  dialog.addEventListener('close',kick);
  mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);
  setup();
})();
