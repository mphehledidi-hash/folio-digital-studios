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


/* Mobile-only motion: native scrolling, compositor-friendly reveals and original film. */
(function mobileExperience(){
  const mobile=matchMedia('(max-width: 800px)');
  let observer=null,filmObserver=null,film=null,filmWrap=null,active=false;
  const running=new Map(),seen=new Set();
  const selectors=[
    ['#drop .brand, #drop .nav, #drop .access', 'fade'],
    ['.hero-copy .eyebrow, .core-copy .eyebrow, .form-heading .eyebrow', 'fade'],
    ['.hero-copy .line>*, .core-copy .line>*', 'line'],
    ['.form-heading h2 .heading-part, .form-heading h2 em', 'rise'],
    ['.subhead, .form-sub, .start, .film, .proof, .form-bottom, .core-ctas, .footer', 'rise'],
    ['.model, .metal-card, .core-center, .glass', 'panel'],
    ['.metal-card h3>span', 'title']
  ];
  function buildFilm(){
    if(film)return;
    filmWrap=document.createElement('div');
    filmWrap.className='mobile-film';
    filmWrap.setAttribute('aria-hidden','true');
    film=document.createElement('video');
    film.muted=true;film.defaultMuted=true;film.playsInline=true;film.loop=true;
    film.setAttribute('muted','');film.setAttribute('playsinline','');film.setAttribute('webkit-playsinline','');
    film.preload='none';film.poster='assets/drop.png';
    filmWrap.append(film);
    document.querySelector('#drop .model').before(filmWrap);
  }
  function startFilm(){
    if(!active||reduced.matches||document.hidden||dialog.open||!film)return;
    if(!film.getAttribute('src'))film.src=filmSource;
    film.play().catch(()=>{/* Keep the original poster and the separate film button if autoplay is blocked. */});
  }
  function stopFilm(){if(film)film.pause()}
  function animateEntry(el,kind){
    if(!el.animate||reduced.matches)return;
    running.get(el)?.cancel();
    const delay=kind==='line'?[...el.parentElement.parentElement.children].indexOf(el.parentElement)*80:kind==='title'?90:0;
    const from=kind==='line'?{opacity:.15,transform:'translate3d(0,100%,0)'}:
      kind==='panel'?{opacity:.35,transform:'translate3d(0,22px,0) scale(.985)'}:
      kind==='fade'?{opacity:.3,transform:'translate3d(0,8px,0)'}:{opacity:.25,transform:'translate3d(0,18px,0)'};
    const anim=el.animate([from,{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{
      duration:kind==='line'?840:kind==='panel'?740:560,delay:Math.max(0,delay),easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'
    });
    running.set(el,anim);
    anim.onfinish=()=>{if(running.get(el)===anim)running.delete(el)};
  }
  function cleanup(){
    active=false;observer?.disconnect();filmObserver?.disconnect();
    observer=null;filmObserver=null;
    for(const anim of running.values())anim.cancel();
    running.clear();seen.clear();stopFilm();
    if(film?.hasAttribute('src')){film.removeAttribute('src');film.load()}
    filmWrap?.remove();filmWrap=null;film=null;
  }
  function setup(){
    cleanup();
    if(!mobile.matches)return;
    active=true;
    buildFilm();
    if(reduced.matches)return;
    if(!('IntersectionObserver' in window))return;
    const kinds=new Map();
    for(const [selector,kind] of selectors)document.querySelectorAll(selector).forEach(el=>{
      if(!el.closest('.persistent-wrap'))kinds.set(el,kind);
    });
    observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const el=entry.target;
        if(entry.isIntersecting){
          if(!seen.has(el)){seen.add(el);animateEntry(el,kinds.get(el))}
        }else if(seen.has(el)){
          seen.delete(el);running.get(el)?.cancel();running.delete(el);
        }
      }
    },{threshold:.12,rootMargin:'0px 0px -3% 0px'});
    kinds.forEach((_,el)=>observer.observe(el));
    filmObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){if(entry.isIntersecting)startFilm();else stopFilm()}
    },{threshold:.2});
    filmObserver.observe(filmWrap);
  }
  function resumeVisible(){
    if(!active||!filmWrap||reduced.matches)return;
    const r=filmWrap.getBoundingClientRect();
    if(r.bottom>0&&r.top<innerHeight)startFilm();
  }
  mobile.addEventListener('change',setup);
  reduced.addEventListener('change',setup);
  document.addEventListener('visibilitychange',()=>document.hidden?stopFilm():resumeVisible());
  document.querySelectorAll('[data-info],[data-film]').forEach(b=>b.addEventListener('click',stopFilm));
  dialog.addEventListener('close',resumeVisible);
  setup();
})();
