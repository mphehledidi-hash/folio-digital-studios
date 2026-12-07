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



/* Mobile: preserve the full original frame and each complete liquid transformation. */
(function mobileOriginalFilm(){
  const mobile=matchMedia('(max-width:800px)');
  const scenes=[
    {name:'drop',section:document.querySelector('#drop'),trigger:document.querySelector('#drop .hero-copy'),start:0,duration:6.25,label:'THE STUDIO'},
    {name:'form',section:document.querySelector('#form'),trigger:document.querySelector('#form .form-heading'),start:12.65,duration:5.15,label:'SERVICES'},
    {name:'core',section:document.querySelector('#core'),trigger:document.querySelector('#core .core-copy'),start:25.65,duration:5.2,label:'LET’S CREATE'}
  ];
  let enabled=false,overlay=null,media=null,label=null,skip=null,activeScene=null,player=null,token=0,timer=0,raf=0,fadeTimer=0;
  const seen=new Set(),assets=new Map(),failed=new Set();
  function loadAsset(scene){
    if(assets.has(scene.name))return assets.get(scene.name);
    const p=fetch('assets/liquid/full-'+scene.name+'.webp',{cache:'force-cache'}).then(r=>{
      if(!r.ok||!(r.headers.get('content-type')||'').includes('image/'))throw Error('Frame asset not deployed');
      return r.blob();
    }).catch(()=>null);
    assets.set(scene.name,p);return p;
  }
  function build(){
    if(overlay)return;
    overlay=document.createElement('div');overlay.className='folio-scene-transition';overlay.setAttribute('aria-hidden','true');overlay.inert=true;
    media=document.createElement('div');media.className='scene-media';
    label=document.createElement('div');label.className='scene-label';
    skip=document.createElement('button');skip.type='button';skip.className='scene-skip';skip.textContent='Skip animation';
    skip.addEventListener('click',()=>finish());
    overlay.append(media,label,skip);document.body.append(overlay);
  }
  function visible(scene){
    const r=scene.trigger.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
    return r.width>0&&r.top<vh*.75&&r.bottom>vh*.12;
  }
  function relevant(scene){
    const r=scene.section.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
    return r.bottom>vh*.1&&r.top<vh*.9;
  }
  function finish(immediate=false,mark=true){
    ++token;clearTimeout(timer);clearTimeout(fadeTimer);
    if(activeScene&&mark)seen.add(activeScene.name);
    activeScene=null;
    if(player){player.pause();player=null}
    if(!overlay)return;
    overlay.classList.remove('is-visible');overlay.inert=true;overlay.setAttribute('aria-hidden','true');
    const clean=()=>{if(media){for(const node of media.children){if(node.dataset.blob)URL.revokeObjectURL(node.dataset.blob);if(node.tagName==='VIDEO'){node.removeAttribute('src');node.load()}}media.replaceChildren()}};
    if(immediate)clean();else fadeTimer=setTimeout(clean,350);
  }
  function show(scene,run){
    if(run!==token||!enabled||!relevant(scene)||dialog.open)return false;
    label.innerHTML='<b>0'+(scenes.indexOf(scene)+1)+' / 03</b> &nbsp; '+scene.label;
    overlay.inert=false;overlay.setAttribute('aria-hidden','false');overlay.classList.add('is-visible');
    timer=setTimeout(()=>{if(run===token)finish()},scene.duration*1000+100);
    return true;
  }
  function originalVideo(scene,run){
    if(run!==token||!enabled)return;
    const v=document.createElement('video');player=v;
    v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.preload='auto';v.disablePictureInPicture=true;
    media.replaceChildren(v);
    const fail=()=>{if(run===token){failed.add(scene.name);finish(true,false)}};
    timer=setTimeout(fail,5000);
    v.addEventListener('error',fail,{once:true});
    v.addEventListener('loadedmetadata',()=>{if(run!==token)return;try{v.currentTime=scene.start}catch{fail()}},{once:true});
    function start(){
      if(run!==token||v.seeking||Math.abs(v.currentTime-scene.start)>.45||v.readyState<2)return;
      v.removeEventListener('seeked',start);v.removeEventListener('loadeddata',start);
      v.play().then(()=>{
        if(run!==token){v.pause();return}
        clearTimeout(timer);if(!show(scene,run)){finish(true,false);return}
      }).catch(fail);
    }
    v.addEventListener('seeked',start);v.addEventListener('loadeddata',start);
    v.addEventListener('timeupdate',()=>{if(run===token&&v.currentTime>=scene.start+scene.duration-.04)finish()});
    v.src=filmSource;
  }
  async function start(scene){
    if(activeScene||seen.has(scene.name)||failed.has(scene.name)||!enabled)return;
    build();finish(true,false);activeScene=scene;const run=++token;
    const blob=await loadAsset(scene);
    if(run!==token||!enabled)return;
    if(!relevant(scene)||dialog.open){finish(true,false);return}
    if(!blob){originalVideo(scene,run);return}
    // Animated WebP is the complete original scene at 24 fps; no video autoplay permission.
    const img=new Image(),url=URL.createObjectURL(blob);img.dataset.blob=url;img.alt='';
    img.onload=()=>{if(run!==token)return;clearTimeout(timer);if(!show(scene,run))finish(true,false)};
    img.onerror=()=>{if(run===token){clearTimeout(timer);URL.revokeObjectURL(url);img.remove();originalVideo(scene,run)}};
    media.replaceChildren(img);timer=setTimeout(()=>{if(run===token){URL.revokeObjectURL(url);img.remove();originalVideo(scene,run)}},5000);
    img.src=url;
  }
  function check(){
    raf=0;if(!enabled||document.hidden||dialog.open)return;
    if(activeScene){if(!relevant(activeScene))finish(true,false);else return}
    const scene=scenes.find(s=>!seen.has(s.name)&&!failed.has(s.name)&&visible(s));
    if(scene)void start(scene);
  }
  function kick(){if(enabled&&!raf)raf=requestAnimationFrame(check)}
  function setup(){
    enabled=mobile.matches&&!reduced.matches;
    if(!enabled){finish(true,false);if(raf)cancelAnimationFrame(raf);raf=0;return}
    build();scenes.forEach(loadAsset);kick();
  }
  addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick,{passive:true});
  window.visualViewport?.addEventListener('resize',kick,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true,false);else kick()});
  document.querySelectorAll('[data-info],[data-film]').forEach(b=>b.addEventListener('click',()=>finish(true)));
  dialog.addEventListener('close',kick);
  mobile.addEventListener('change',setup);reduced.addEventListener('change',setup);
  setup();
})();
