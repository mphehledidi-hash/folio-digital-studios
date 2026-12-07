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
    item.el.classList.add('mobile-enter-'+item.kind);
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
      },220);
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

/* Play the actual Figma film in individual mobile surfaces, never as a separate panel. */
(function mobileLiquidMetal(){
  const mobile=matchMedia('(max-width:800px)');
  const specs=[
    {sel:'#drop .nav',from:3.1,to:6.1,crop:[300,34,359,64],rate:1.4},
    {sel:'#drop .model',from:3.5,to:6.55,crop:[510,126,400,355],rate:1.35},
    {sel:'#form .metal-card[data-card=flow]',from:15.1,to:19.3,crop:[57,139,274,334],rate:1.65},
    {sel:'#form .metal-card[data-card=fuse]',from:15.1,to:19.3,crop:[350,139,270,334],rate:1.65},
    {sel:'#form .metal-card[data-card=forge]',from:15.1,to:19.3,crop:[637,139,265,334],rate:1.65},
    {sel:'#core .core-center',from:26.6,to:32.5,crop:[316,132,326,326],rate:1.8}
  ].map(s=>({...s,el:document.querySelector(s.sel)})).filter(s=>s.el);
  let player=null,layer=null,current=null,enabled=false,busy=false,blocked=false,completed=new Set(),frameId=0,loadTimer=0,attempt=0,sourceBlob=null,blobLoading=null;
  const W=960,H=540;
  function visible(s){
    const r=s.el.getBoundingClientRect(),vh=window.visualViewport?.height||innerHeight;
    return r.width>0&&r.top<vh*.86&&r.bottom>Math.min(90,vh*.14);
  }
  function clearCurrent(finish=false){
    ++attempt;clearTimeout(loadTimer);
    if(frameId)cancelAnimationFrame(frameId);frameId=0;
    if(player)player.pause();
    if(current){
      current.el.classList.remove('liquid-running');
      if(finish)completed.add(current.el);
    }
    layer?.remove();layer=null;current=null;busy=false;
  }
  function makePlayer(){
    if(player)return;
    player=document.createElement('video');
    player.muted=true;player.defaultMuted=true;player.playsInline=true;player.preload='auto';
    player.setAttribute('muted','');player.setAttribute('playsinline','');player.setAttribute('webkit-playsinline','');
    player.setAttribute('aria-hidden','true');player.disablePictureInPicture=true;
    player.src=filmSource;
  }
  function ready(event,test,token){
    if(token!==attempt)return Promise.reject(new Error('Cancelled'));
    if(test())return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const clean=()=>{clearTimeout(timer);player.removeEventListener(event,ok);player.removeEventListener('error',bad)};
      const ok=()=>{clean();token===attempt?resolve():reject(new Error('Cancelled'))};
      const bad=()=>{clean();reject(new Error('Video not ready'))};
      const timer=setTimeout(bad,6500);
      player.addEventListener(event,ok,{once:true});player.addEventListener('error',bad,{once:true});
    });
  }
  function seekable(t){
    for(let i=0;i<player.seekable.length;i++)if(t>=player.seekable.start(i)&&t<=player.seekable.end(i))return true;
    return false;
  }
  async function makeSeekable(t,token){
    await ready('loadedmetadata',()=>player.readyState>=1,token);
    if(seekable(t)||sourceBlob)return;
    if(!blobLoading)blobLoading=fetch(filmSource).then(r=>{if(!r.ok)throw new Error('Film unavailable');return r.blob()}).then(b=>sourceBlob=URL.createObjectURL(b)).catch(e=>{blobLoading=null;throw e});
    const url=await blobLoading;
    if(token!==attempt)throw new Error('Cancelled');
    if(player.src!==url){player.src=url;player.load()}
    await ready('loadedmetadata',()=>player.readyState>=1,token);
  }
  function finish(token){
    if(token!==attempt||!current)return;
    player.pause();
    const oldLayer=layer,oldCurrent=current;
    completed.add(oldCurrent.el);
    oldLayer.classList.add('liquid-leave');
    loadTimer=setTimeout(()=>{if(token===attempt){clearCurrent(true);schedule()}},250);
  }
  function monitor(token){
    if(token!==attempt||!current)return;
    if(!visible(current)||dialog.open||document.hidden){clearCurrent(false);schedule();return}
    if(player.currentTime>=current.to-.04||player.ended){finish(token);return}
    frameId=requestAnimationFrame(()=>monitor(token));
  }
  function fallback(s){
    s.el.classList.add('liquid-fallback');setTimeout(()=>s.el.classList.remove('liquid-fallback'),900);
  }
  async function start(s){
    busy=true;current=s;const token=++attempt;
    makePlayer();
    layer=document.createElement('span');layer.className='liquid-surface liquid-wait';layer.setAttribute('aria-hidden','true');
    const [x,y,w,h]=s.crop;
    Object.assign(player.style,{width:(W/w*100)+'%',height:(H/h*100)+'%',left:(-x/w*100)+'%',top:(-y/h*100)+'%'});
    layer.append(player);s.el.append(layer);
    // Show a readable still until the video has really decoded its first frame.
    try{
      await makeSeekable(s.from,token);
      if(token!==attempt)return;
      player.currentTime=s.from;
      await ready('seeked',()=>!player.seeking&&player.readyState>=2,token);
      if(token!==attempt)return;
      player.playbackRate=s.rate;
      await player.play();
      if(token!==attempt)return;
      if(!visible(s)||dialog.open){clearCurrent(false);schedule();return}
      s.el.classList.add('liquid-running');layer.classList.remove('liquid-wait');
      monitor(token);
    }catch(error){
      if(token!==attempt)return;
      const denied=error?.name==='NotAllowedError';
      clearCurrent(false);
      if(denied){blocked=true;fallback(s)}
      else{completed.add(s.el);fallback(s);schedule()}
    }
  }
  let scheduled=0;
  function schedule(){
    if(!enabled||scheduled)return;
    scheduled=requestAnimationFrame(()=>{
      scheduled=0;
      if(!enabled||busy||blocked||dialog.open||document.hidden)return;
      const candidate=specs.find(s=>!completed.has(s.el)&&visible(s));
      if(candidate)void start(candidate);
    });
  }
  function unlock(){
    if(!enabled||!blocked)return;
    blocked=false;
    // Request playback synchronously on a real touch if iOS blocked autoplay.
    if(player){
      player.muted=true;
      const promise=player.play();
      promise?.then(()=>{if(!busy)player.pause();schedule()}).catch(()=>{blocked=true});
    }else schedule();
  }
  function configureLiquid(){
    enabled=mobile.matches&&!reduced.matches;
    if(!enabled){clearCurrent(false);if(scheduled)cancelAnimationFrame(scheduled);scheduled=0;return}
    blocked=false;schedule();
  }
  addEventListener('scroll',()=>{
    if(current&&!visible(current)){clearCurrent(false)}
    schedule();
  },{passive:true});
  addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  document.addEventListener('touchend',unlock,{passive:true});
  document.addEventListener('pointerup',unlock,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearCurrent(false);else schedule()});
  document.querySelectorAll('[data-info],[data-film]').forEach(b=>b.addEventListener('click',()=>clearCurrent(false)));
  dialog.addEventListener('close',schedule);
  mobile.addEventListener('change',configureLiquid);reduced.addEventListener('change',configureLiquid);
  configureLiquid();
})();
