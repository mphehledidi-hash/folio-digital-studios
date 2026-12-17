'use strict';
const sections=[...document.querySelectorAll('.screen')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function size(){const root=document.documentElement;const width=root.clientWidth||innerWidth;const height=root.clientHeight||innerHeight;const scale=Math.min(width/1920,height/1080);root.style.setProperty('--scale',scale);root.style.setProperty('--desktop-scale-x',width/1920);root.style.setProperty('--desktop-scale-y',height/1080)}size();addEventListener('resize',size,{passive:true});
const dialog=document.querySelector('#dialog'),content=document.querySelector('#dialog-content');
const data={"Design":"We turn your brand into a distinctive digital identity through creative direction, purposeful layouts, refined typography and intuitive interfaces. Every detail is designed to build credibility, communicate your value and leave a lasting impression. Our approach brings together visual identity, information hierarchy and user experience so your website feels unmistakably yours.","Development":"We develop bespoke websites that look exceptional and work seamlessly across devices. From responsive architecture and clean code to fast loading and search-friendly foundations, we build digital experiences that are reliable, accessible and easy to navigate. We focus on a maintainable foundation that can evolve with your business.","Motion":"We bring digital experiences to life through cinematic transitions, scroll-driven storytelling and refined micro-interactions. Every movement is designed with purpose, creating a memorable experience that guides attention, strengthens your identity and keeps visitors engaged. Motion complements the content and is considered alongside usability and performance.","Process":"Discover your brand and objectives. Define the creative direction. Design and develop the experience. Refine, test and prepare it for launch.","Approach":"Folio Design Studio brings design and development together. The aim is a distinctive website built around your business rather than a generic visual identity.","About":"Folio Design Studio specialises in bespoke web design and development, creating distinctive digital experiences shaped around each brand.","Contact":"For project enquiries, tell us about your business, the website you have in mind and your goals. Email info@foliodigitalstudios.com or call +267 75742236.","Start a project":"Have a new website or a redesign in mind? Prepare a short brief with your business name, objectives, preferred direction and timeline. Email info@foliodigitalstudios.com or call +267 75742236."};
function show(title,body){if((title==='Contact'||title==='Start a project')&&window.FolioContact){window.FolioContact.open();return}content.replaceChildren();const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=body;content.append(h,p);dialog.showModal()}
document.querySelectorAll('[data-info]').forEach(el=>el.addEventListener('click',()=>show(el.dataset.info,data[el.dataset.info])));
document.querySelectorAll('[data-film]').forEach(el=>el.addEventListener('click',()=>{content.replaceChildren();const h=document.createElement('h2'),v=document.createElement('video');h.textContent='Folio Design Studio — Studio film';v.src=filmURL || 'assets/molt-film-web.mp4';v.controls=true;v.playsInline=true;v.preload='metadata';content.append(h,v);dialog.classList.add('film-dialog');dialog.showModal();v.play().catch(()=>{});}));dialog.addEventListener('close',()=>{content.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});dialog.classList.remove('film-dialog')});
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});

/* Original Figma timeline, advanced by discrete desktop scroll gestures. */
const video=document.querySelector('#cinema-video'),viewport=document.querySelector('.cinema-viewport');
const desktop=matchMedia('(min-width: 801px)');
const reverseVideo=document.createElement('video');
reverseVideo.id='cinema-reverse';reverseVideo.muted=true;reverseVideo.playsInline=true;reverseVideo.preload='auto';reverseVideo.setAttribute('aria-hidden','true');
video.parentElement.append(reverseVideo);
const reverseSources={1:'assets/reverse/form-to-drop.mp4',2:'assets/reverse/core-to-form.mp4'};
let reverseLoadedScene=-1;
function warmReverse(scene){
  if(!reverseSources[scene]||reverseLoadedScene===scene)return;
  reverseLoadedScene=scene;reverseVideo.src=reverseSources[scene];reverseVideo.load();
}
function hideReverse(){reverseVideo.classList.remove('is-visible');reverseVideo.pause()}
function readyReverse(scene){
  warmReverse(scene);
  if(reverseVideo.error)return Promise.reject(new Error('Reverse clip unavailable'));
  if(reverseVideo.readyState>=2)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let timer;const clean=()=>{clearTimeout(timer);reverseVideo.removeEventListener('loadeddata',ok);reverseVideo.removeEventListener('error',fail)};
    const ok=()=>{clean();resolve()},fail=()=>{clean();reject(new Error('Reverse clip unavailable'))};
    reverseVideo.addEventListener('loadeddata',ok,{once:true});reverseVideo.addEventListener('error',fail,{once:true});timer=setTimeout(fail,4500);
  });
}
const duration=38.25,stops=[9.3,21.5,35.5];
const persistent=document.createElement('div');persistent.className='persistent-wrap';
const persistentStage=document.createElement('div');persistentStage.className='stage persistent';
const firstStage=sections[0].querySelector('.stage');
for(const sel of ['.brand','.rail','.index'])persistentStage.append(firstStage.querySelector(sel).cloneNode(true));
const index=persistentStage.querySelector('.index'),marker=document.createElement('i');marker.className='index-marker';index.append(marker);
const hud=document.createElement('div');hud.className='transition-hud';hud.setAttribute('aria-hidden','true');
hud.innerHTML=['THE STUDIO','SERVICES','LET’S CREATE'].map((name,i)=>'<div class="hud-row"><span><b>0'+(i+1)+' / 03</b> '+name+'</span></div>').join('')+'<i class="hud-track"></i><i class="hud-fill"></i>';
persistentStage.append(hud);persistent.append(persistentStage);viewport.append(persistent);
const controls=document.createElement('div');controls.className='cinema-controls';controls.innerHTML='<button type="button" class="play-toggle" aria-label="Pause animation">Pause</button><button type="button" class="replay">Replay</button>';/* Playback controls are internal only; users navigate by scrolling or section links. */
const toggle=controls.querySelector('.play-toggle');
const head=document.querySelector('#form .form-heading h2');head.firstChild.replaceWith(Object.assign(document.createElement('span'),{className:'heading-part',textContent:head.firstChild.textContent}));
document.querySelectorAll('.metal-card h3').forEach(h=>{const s=document.createElement('span');s.textContent=h.textContent;h.replaceChildren(s)});
const number=document.querySelector('[data-count]');number.classList.add('final-number');
const roll=document.createElement('span');roll.className='roll-numbers';roll.setAttribute('aria-hidden','true');roll.innerHTML='<span class="roll08">01</span><span class="roll19">02</span><span class="roll31">03</span>';number.parentElement.append(roll);
let cinema = false;
let settledScene=-1,transition=null,reverseRAF=0,gestureTime=0,gestureSum=0,gestureUsed=false;
let raf = 0;
let active = -2;
let lastRenderedTime = -1;
let resumeAfterDialog = false;
let videoFailed = false;
let navigationRequest = 0;
let mediaPreparation;
let filmURL;
const filmSource = video.dataset.src;
const status = document.createElement('span');
status.className = 'cinema-status';
status.setAttribute('role', 'status');
controls.prepend(status);
const railLink = persistentStage.querySelector('.rail a');

function render() {
  if (!cinema) return;
  const reversing=transition?.direction===-1&&transition.reverseVisible;
  if(!reversing&&video.seeking)return;
  const time=reversing?Math.max(transition.end,transition.start-reverseVideo.currentTime):video.currentTime;
  const t = Math.min(duration - .002, Math.max(0,time));
  if (t === lastRenderedTime) return;
  lastRenderedTime = t;
  viewport.style.setProperty('--film-delay', `${-t}s`);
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
  if(transition?.direction===1&&!video.seeking&&video.currentTime>=transition.end-.035){settleTransition()}
  if(transition?.direction===-1&&transition.reverseVisible&&!transition.finishing&&reverseVideo.currentTime>=transition.start-transition.end-.035){settleTransition()}
  render();
  raf = requestAnimationFrame(frame);
}

function updatePlaybackControl() {
  toggle.textContent = transition ? (transition.paused?'Resume':'Pause') : (settledScene===2?'Back to top':'Next section');
  toggle.setAttribute('aria-label',toggle.textContent);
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

// Probe once before native playback: Safari may advertise seekable ranges even
// when a static host ignores Range. A full response is reused as a local Blob.
async function prepareSeek() {
  if (mediaPreparation) return mediaPreparation;
  mediaPreparation = (async () => {
    const response = await fetch(filmSource, {headers: {Range: 'bytes=0-0'}});
    if (!response.ok) throw new Error('Film download failed');
    if (response.status === 206) {
      await response.body?.cancel();
      video.src = filmSource;
    } else {
      filmURL = URL.createObjectURL(await response.blob());
      video.src = filmURL;
    }
    video.preload = 'auto';
    video.load();
    await waitForMedia('loadeddata', () => video.readyState >= 2);
  })();
  return mediaPreparation;
}


/* Each stage is a hold: scrolling advances one scene, never a looping film. */
const starts=[0,11.85,25.1];
const reverseEnds=[0,stops[0],stops[1]];
function stopReverse(){if(reverseRAF)cancelAnimationFrame(reverseRAF);reverseRAF=0;reverseVideo.pause()}
function cancelTransition(){
  ++navigationRequest;stopReverse();hideReverse();video.pause();transition=null;
  status.textContent='';toggle.disabled=false;
}
function setSceneHash(i){
  const hash='#'+sections[i].id;
  if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
}
function fallback(i){
  cancelTransition();videoFailed=true;configure();
  if(window.folioReloadFromDrop)window.folioReleaseRefresh?.();
  sections[Math.max(0,Math.min(2,i))]?.scrollIntoView({behavior:'instant'});
}
function settleTransition(){
  if(!transition||transition.finishing)return;
  const job=transition;job.finishing=true;stopReverse();video.pause();
  const request=navigationRequest;
  const finish=()=>{
    if(request!==navigationRequest||transition!==job||!cinema)return;
    settledScene=job.target;transition=null;hideReverse();status.textContent='';toggle.disabled=false;
    lastRenderedTime=-1;render();updatePlaybackControl();warmReverse(settledScene);
    if(job.writeHash)setSceneHash(settledScene);
  };
  if(Math.abs(video.currentTime-job.end)>.07){
    video.currentTime=job.end;
    waitForMedia('seeked',()=>!video.seeking).then(finish).catch(()=>{if(request===navigationRequest)fallback(job.target)});
  }else finish();
}
async function position(time,request){
  await prepareSeek(time);
  if(request!==navigationRequest||!cinema)return false;
  if(Math.abs(video.currentTime-time)>.025){
    video.currentTime=time;
    await waitForMedia('seeked',()=>!video.seeking);
  }
  if(request!==navigationRequest||!cinema)return false;
  lastRenderedTime=-1;render();return true;
}
async function jump(i,writeHash=true){
  if(!cinema)return;
  cancelTransition();const request=navigationRequest;
  status.textContent='Loading scene…';toggle.disabled=true;
  try{
    if(!await position(stops[i],request))return;
    settledScene=i;warmReverse(i);if(writeHash)setSceneHash(i);
    status.textContent='';toggle.disabled=false;updatePlaybackControl();
  }catch{if(request===navigationRequest)fallback(i)}
}
async function startReverse(job,request){
  try{
    await readyReverse(job.previous);
    if(request!==navigationRequest||transition!==job||!cinema)return;
    if(reverseVideo.currentTime>.025){
      reverseVideo.currentTime=0;
      await new Promise((resolve,reject)=>{
        let timer;const done=()=>{clearTimeout(timer);reverseVideo.removeEventListener('seeked',done);resolve()};
        reverseVideo.addEventListener('seeked',done,{once:true});timer=setTimeout(()=>{reverseVideo.removeEventListener('seeked',done);reject(new Error('Reverse rewind timeout'))},2000);
      });
    }
    if(request!==navigationRequest||transition!==job||!cinema)return;
    reverseVideo.playbackRate=1.85;
    job.reverseVisible=true;reverseVideo.classList.add('is-visible');
    status.textContent='';toggle.disabled=false;lastRenderedTime=-1;render();
    if(!job.paused&&!dialog.open)await reverseVideo.play();
  }catch{
    // Never reintroduce dozens of backwards seeks: hold clarity and jump once
    // if the separately encoded clip is unavailable.
    if(request===navigationRequest&&transition===job)void jump(job.target,job.writeHash);
  }
}
async function startTransition(target,{intro=false,writeHash=true}={}){
  if(!cinema||transition||toggle.disabled||dialog.open||target<0||target>2)return;
  const previous=settledScene;
  if(!intro&&target===previous)return;
  if(!intro&&Math.abs(target-previous)>1){void jump(target,writeHash);return}
  cancelTransition();const request=navigationRequest;
  const direction=intro||target>previous?1:-1;
  const start=intro?0:direction===1?starts[target]:stops[previous];
  const job={target,previous,direction,start,end:stops[target],paused:false,finishing:false,writeHash,reverseVisible:false};
  transition=job;status.textContent='Loading scene…';toggle.disabled=true;updatePlaybackControl();
  try{
    if(!await position(start,request))return;
    if(intro&&window.folioReloadFromDrop)window.folioReleaseRefresh?.();
    if(direction===1){
      status.textContent='';toggle.disabled=false;
      video.playbackRate=intro?1.35:1.85;
      try{await video.play()}catch{
        if(request!==navigationRequest)return;
        // With no playback buttons, always recover to the destination if playback is denied.
        void jump(target,writeHash);return;
      }
      if(request!==navigationRequest)return;
      if(job.paused||dialog.open)video.pause();
    }else await startReverse(job,request);
    updatePlaybackControl();
  }catch{if(request===navigationRequest)fallback(target)}
}
/* The studio's original three-scene scroll sequence is independent of the portfolio. */
function advance(direction){
  if(!cinema||dialog.open||transition||toggle.disabled)return false;
  const next=settledScene+direction;
  if(next<0||next>=sections.length)return false;
  void startTransition(next);return true;
}
function pauseTransition(){
  if(!transition||transition.finishing)return;
  transition.paused=true;video.pause();stopReverse();updatePlaybackControl();
}
function resumeTransition(){
  if(!transition||transition.finishing||dialog.open)return;
  const job=transition;job.paused=false;
  if(job.direction===1)video.play().catch(()=>{if(transition===job)void jump(job.target,job.writeHash)});
  else if(job.reverseVisible)reverseVideo.play().catch(()=>{if(transition===job)void jump(job.target,job.writeHash)});
  updatePlaybackControl();
}
function configure(){
  const next=desktop.matches&&!reduced.matches&&!videoFailed;
  if(next===cinema)return;
  cancelTransition();cinema=next;
  document.documentElement.classList.toggle('cinematic',next);
  active=-2;lastRenderedTime=-1;settledScene=-1;
  gestureTime=0;gestureSum=0;gestureUsed=false;
  cancelAnimationFrame(raf);
  if(next){
    video.muted=true;video.loop=false;video.preload='auto';
    frame();window.scrollTo(0,0);
    const i=sections.findIndex(s=>'#'+s.id===location.hash);
    if(i>=0)void jump(i,false);
    else void startTransition(0,{intro:true,writeHash:false});
  }else{
    video.pause();video.playbackRate=1;
    sections.forEach(section=>{section.inert=false;section.removeAttribute('aria-hidden')});
  }
}
function go(hash){
  if(hash==='#folio-work'){location.assign('portfolio.html');return true;}
  const i=sections.findIndex(section=>'#'+section.id===hash);
  if(i<0)return false;
  if(cinema){
    if(transition||toggle.disabled||settledScene<0){void jump(i,false)}
    else if(i!==settledScene){void startTransition(i,{writeHash:false})}
  }else sections[i].scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  return true;
}
video.addEventListener('error',()=>{if(cinema)fallback(transition?.target??Math.max(0,settledScene));else videoFailed=true});
video.addEventListener('play',updatePlaybackControl);
video.addEventListener('pause',updatePlaybackControl);
video.addEventListener('seeked',render);
video.addEventListener('ended',()=>{if(transition?.direction===1)settleTransition()});
reverseVideo.addEventListener('ended',()=>{if(transition?.direction===-1&&transition.reverseVisible)settleTransition()});
reverseVideo.addEventListener('error',()=>{if(transition?.direction===-1&&transition.reverseVisible)void jump(transition.target,transition.writeHash)});
toggle.addEventListener('click',()=>{
  if(transition){transition.paused?resumeTransition():pauseTransition()}
  else if(settledScene===2)void jump(0);
  else advance(1);
});
controls.querySelector('.replay').addEventListener('click',()=>{
  history.replaceState(null,'',location.pathname+location.search);
  cancelTransition();settledScene=-1;void startTransition(0,{intro:true,writeHash:false});
});
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
  if(go(link.hash)){event.preventDefault();if(location.hash!==link.hash)history.pushState(null,'',link.hash)}
}));
addEventListener('popstate',()=>{if(location.hash==='#folio-work'){go(location.hash);return}if(cinema){const i=sections.findIndex(s=>'#'+s.id===location.hash);void jump(Math.max(0,i),false)}else go(location.hash||'#drop')});
/* Ignore a trackpad's momentum tail, even if the next scene finishes during it. */
addEventListener('wheel',event=>{
  if(!cinema||dialog.open||event.ctrlKey||event.defaultPrevented)return;
  if(Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
  if(event.cancelable)event.preventDefault();
  const now=performance.now(),delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
  if(now-gestureTime>230){gestureSum=0;gestureUsed=false}
  gestureTime=now;
  if(transition||toggle.disabled){gestureUsed=true;return}
  if(gestureUsed)return;
  if(gestureSum&&Math.sign(delta)!==Math.sign(gestureSum))gestureSum=0;
  gestureSum+=delta;
  if(Math.abs(gestureSum)>=42){gestureUsed=true;advance(Math.sign(gestureSum));gestureSum=0}
},{passive:false});
addEventListener('keydown',event=>{
  if(!cinema||dialog.open||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.repeat)return;
  if(event.target?.closest?.('a,button,input,textarea,select,[contenteditable]'))return;
  const d=['ArrowDown','PageDown',' '].includes(event.key)?1:['ArrowUp','PageUp'].includes(event.key)?-1:0;
  if(d){event.preventDefault();advance(d)}
  else if(event.key==='Home'){event.preventDefault();void jump(0)}
  else if(event.key==='End'){event.preventDefault();void jump(2)}
});
document.querySelectorAll('[data-info],[data-film]').forEach(button=>button.addEventListener('click',()=>{
  if(cinema&&dialog.open&&transition){resumeAfterDialog=!transition.paused;pauseTransition()}
}));
dialog.addEventListener('close',()=>{if(cinema&&resumeAfterDialog)resumeTransition();resumeAfterDialog=false});
desktop.addEventListener('change',configure);
reduced.addEventListener('change',configure);
if(location.hash==='#folio-work')location.replace('portfolio.html');
else{configure();if(window.folioReloadFromDrop&&!cinema){
  window.scrollTo({top:0,left:0,behavior:'instant'});
  if(document.readyState==='complete')window.folioReleaseRefresh?.();
}}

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





/* Mobile chrome motion is now provided by liquid-mobile.js. */

/* Scramble the four studio disciplines independently, then restore the exact label.
   Reserve each word's measured width so the other labels never shift on hover. */
(()=>{
 const fine=matchMedia('(hover:hover) and (pointer:fine)');
 const words=[...document.querySelectorAll('#drop .proof [data-scramble]')];
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 for(const word of words){
   const original=word.textContent;
   let running=false,frame=0;
   function restore(){cancelAnimationFrame(frame);running=false;word.textContent=original;word.classList.remove('is-scrambling');word.style.removeProperty('width')}
   function start(){
     if(!fine.matches||reduced.matches||running)return;
     // Use local layout width, not the transformed desktop stage's screen width.
     word.style.width=Math.ceil(word.offsetWidth)+'px';
     word.classList.add('is-scrambling');running=true;
     const t0=performance.now();let last=-100;
     function tick(now){
       const elapsed=now-t0;
       if(elapsed>=780||reduced.matches){restore();return}
       if(elapsed-last>=43){
         last=elapsed;const locked=Math.floor(Math.max(0,(elapsed-180)/600)*original.length);
         word.textContent=[...original].map((ch,i)=>{
           if(i<locked||!/[a-z]/i.test(ch))return ch;
           const glyph=alphabet[Math.floor(Math.random()*alphabet.length)];
           return ch===ch.toLowerCase()?glyph.toLowerCase():glyph;
         }).join('');
       }
       frame=requestAnimationFrame(tick);
     }
     frame=requestAnimationFrame(tick);
   }
   word.addEventListener('pointerenter',start);
   document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)restore()});
 }
})();
