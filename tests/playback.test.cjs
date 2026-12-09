const {test, before, beforeEach, after, afterEach} = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {resolve, extname} = require('node:path');
const playwright = require('playwright');
const engine = process.env.PLAYWRIGHT_ENGINE || 'chromium';
let server, browser, base;
const errors = [];
before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const ranges = url.pathname.startsWith('/ranges/');
    const path = url.pathname.replace(/^\/ranges/, '');
    const file = resolve(__dirname, '..', '.' + (path === '/' ? '/index.html' : path));
    try {
      const bytes = await readFile(file);
      const type = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.mp4':'video/mp4'}[extname(file)] || 'application/octet-stream';
      const range = ranges && req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if (range) {
        const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
        res.writeHead(206, {'Content-Type':type, 'Content-Range':`bytes ${start}-${end}/${bytes.length}`, 'Accept-Ranges':'bytes', 'Content-Length':end-start+1});
        res.end(bytes.subarray(start, end + 1));
      } else {
        res.writeHead(200, {'Content-Type':type, 'Content-Length':bytes.length});
        res.end(bytes);
      }
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${server.address().port}`;
});
// Give each scenario a fresh native media process, especially for WebKit's
// GStreamer backend; a failed decoder must not poison subsequent checks.
beforeEach(async () => {
  browser = await playwright[engine].launch(engine==='chromium'?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,args:['--no-sandbox']}:{ });
});
afterEach(async () => { await browser?.close(); browser=null; });
after(async () => { await browser?.close(); await new Promise(r => server?.close(r)); assert.deepEqual(errors, [], 'No browser JavaScript errors'); });
async function page(options = {}) {
  const p = await browser.newPage({viewport:{width:1440,height:810}, ...options});
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errors.push(e.message));
  await p.route('https://**', r => new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  return p;
}
async function settled(p,time) {
  try {
    await p.waitForFunction(t => {const v=document.querySelector('#cinema-video');return v.paused&&!v.seeking&&Math.abs(v.currentTime-t)<.08;},time);
  } catch(error) {
    const detail='Media state: '+JSON.stringify(await p.locator('#cinema-video').evaluate(v=>({time:v.currentTime,paused:v.paused,seeking:v.seeking,ready:v.readyState,network:v.networkState,error:v.error?.message,cinematic:document.documentElement.className})));
    throw new Error(detail,{cause:error});
  }
}
async function scene(p,id) {
  assert.equal(await p.locator(`#${id}`).getAttribute('aria-hidden'),'false');
  assert.equal(await p.locator('.screen:not([inert])').count(),1);
  assert.equal(await p.locator(`#${id}`).evaluate(s=>getComputedStyle(s).opacity),'1');
  const content=id==='drop'?'.hero-copy':id==='form'?'.cards':'.core-copy';
  assert.equal(await p.locator(`#${id} ${content}`).evaluate(el=>getComputedStyle(el).opacity),'1');
}
const mobileTargets=['#drop .model','#form [data-card="flow"]','#form [data-card="fuse"]','#form [data-card="forge"]','#core .core-center'];
async function mobileClip(p,selector){
  await p.locator(selector).scrollIntoViewIfNeeded();
  await p.waitForFunction(sel=>document.querySelector(sel).classList.contains('folio-liquid-playing'),selector);
}

test('mobile formations use sharp native frames, keep their geometry and reveal text gradually',async()=>{
  const p=await page({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const requests=[];p.on('request',r=>requests.push(r.url()));
  for(const selector of mobileTargets){
    // Each clip has a fresh page so an earlier scroll cannot finish the next one.
    await p.goto(base,{waitUntil:'domcontentloaded'});
    await p.evaluate(sel=>{
      const el=document.querySelector(sel),started=performance.now();window.liquidSamples=[];window.liquidCopyTween=null;
      // Sample the actual CSS tween synchronously: a busy CI renderer can skip
      // the entire short fade between two requestAnimationFrame callbacks.
      const copyObserver=new MutationObserver(()=>{
        if(!el.classList.contains('folio-liquid-revealing'))return;
        const copy=el.firstElementChild,animation=copy.getAnimations().find(a=>a.animationName==='folio-content-arrive');
        if(!animation)return;
        const current=animation.currentTime;animation.pause();animation.currentTime=275;
        window.liquidCopyTween={opacity:Number(getComputedStyle(copy).opacity),duration:animation.effect.getTiming().duration};
        animation.currentTime=current||0;animation.play();copyObserver.disconnect();
      });copyObserver.observe(el,{attributes:true,attributeFilter:['class']});
      const sample=()=>{
        const film=el.querySelector('.folio-liquid-film'),copy=getComputedStyle(el.firstElementChild);
        window.liquidSamples.push({film:film?Number(getComputedStyle(film).opacity):null,background:getComputedStyle(el).backgroundImage,ended:film instanceof HTMLVideoElement?film.ended:null,text:Number(copy.opacity),duration:copy.animationDuration});
        if(performance.now()-started<5000)requestAnimationFrame(sample);
      };requestAnimationFrame(sample);
    },selector);
    await mobileClip(p,selector);
    const card=p.locator(selector),img=card.locator('.folio-liquid-film');
    const before=await card.boundingBox();
    assert.ok(await img.evaluate(i=>(i.videoWidth||i.naturalWidth)>=520&&(i.videoHeight||i.naturalHeight)>=640),'Animation retains original-film resolution');
    const quality=await img.evaluate(v=>({width:v.videoWidth,height:v.videoHeight,duration:v.duration}));
    assert.equal(quality.width,800,'Every mobile blob shares an 800 px delivery width');
    assert.ok(quality.height>=720&&Math.abs(quality.duration-1.4)<.02,'Every blob matches the hero duration and resolution');
    assert.equal(await card.locator(':scope > :first-child').evaluate(el=>getComputedStyle(el).opacity),'0');
    // Keep the original DOM node and source so a timed image swap cannot pass.
    const original=await img.elementHandle(),src=await img.getAttribute('src');
    const clip={x:Math.max(0,before.x),y:Math.max(0,before.y),width:Math.min(before.width,390-Math.max(0,before.x)),height:Math.min(before.y+before.height,844)-Math.max(0,before.y)};
    const first=await p.screenshot({clip});await p.waitForTimeout(180);
    assert.notDeepEqual(first,await p.screenshot({clip}),'Liquid pixels change, not just the container position');
    await p.waitForFunction(sel=>{const el=document.querySelector(sel);return !el.classList.contains('folio-liquid-playing')&&!el.classList.contains('folio-liquid-awaiting')&&Number(getComputedStyle(el.firstElementChild).opacity)===1},selector);
    const after=await card.boundingBox();assert.ok(Math.abs(before.height-after.height)<1,'No jump to a differently sized final blob');
    const finish=await card.evaluate(el=>{const style=getComputedStyle(el);return [style.backgroundSize,style.backgroundPosition]});
    assert.deepEqual(finish,['100% 100%','50% 50%'],'The full final chrome rim must remain visible instead of inheriting the old atlas crop');
    const samples=await p.evaluate(()=>window.liquidSamples);
    assert.ok(samples.filter(s=>s.film!==null).every(s=>s.film===1&&s.background==='none'),'The forming material never fades out or exposes a separate background');
    assert.equal(await original.evaluate(el=>el.isConnected&&el===el.parentElement.querySelector('.folio-liquid-film')),true,'The original liquid becomes the permanent card surface');
    assert.equal(await img.getAttribute('src'),src,'The image source is never exchanged for a still');
    assert.equal(await card.locator('.folio-liquid-surface').count(),0,'No second material layer');
    assert.ok(samples.filter(s=>s.film!==null&&s.ended===false).every(s=>s.text===0),'Copy must never precede the completed blob');
    const copyTween=await p.evaluate(()=>window.liquidCopyTween);
    assert.ok(copyTween&&copyTween.opacity>0&&copyTween.opacity<1&&copyTween.duration===550,'Copy has a genuine intermediate fade on the same forming surface: '+selector+' '+JSON.stringify(copyTween));
    await p.waitForLoadState('networkidle');
  }
  assert.equal(requests.some(u=>u.includes('molt-film')||u.endsWith('.png')),false,'Mobile avoids the desktop film and heavy PNGs');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await p.locator('#drop .beads span').count(),4);
  for(const bead of await p.locator('#drop .beads span').all()){
    assert.match(await bead.evaluate(el=>getComputedStyle(el,'::before').backgroundImage),/process-droplet.webp/);
  }
});



test('mobile hero copy waits for the blob even when playback pauses',async()=>{
  const p=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.goto(base,{waitUntil:'domcontentloaded'});await mobileClip(p,mobileTargets[0]);
  const media=p.locator('#drop video.folio-liquid-film'),original=await media.elementHandle();
  await media.evaluate(v=>v.pause());
  await p.waitForTimeout(1700);
  assert.equal(await media.evaluate(v=>v.ended),false);
  const copy=await p.locator('#drop .model').evaluate(el=>[...el.children].filter(c=>!c.classList.contains('folio-liquid-film')).map(c=>({opacity:getComputedStyle(c).opacity,visibility:getComputedStyle(c).visibility})));
  assert.ok(copy.every(c=>c.opacity==='0'&&c.visibility==='hidden'),'Every hero text block stays hidden while the liquid is unfinished, regardless of elapsed time');
  await media.evaluate(v=>v.play());
  await p.waitForFunction(()=>document.querySelector('#drop video.folio-liquid-film').ended);
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#drop .model-title')).opacity==='1');
  assert.equal(await original.evaluate(v=>v.isConnected&&v.ended),true,'The finished blob stays as the original card surface');
});

test('mobile service copy waits for the blob even when playback pauses',async()=>{
  const p=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.goto(base,{waitUntil:'domcontentloaded'});await mobileClip(p,mobileTargets[1]);
  const media=p.locator('#form [data-card="flow"] video.folio-liquid-film'),original=await media.elementHandle();
  await media.evaluate(v=>v.pause());
  await p.waitForTimeout(1700);
  assert.equal(await media.evaluate(v=>v.ended),false);
  const copy=await p.locator('#form [data-card="flow"]').evaluate(el=>[...el.children].filter(c=>!c.classList.contains('folio-liquid-film')).map(c=>({opacity:getComputedStyle(c).opacity,visibility:getComputedStyle(c).visibility})));
  assert.ok(copy.every(c=>c.opacity==='0'&&c.visibility==='hidden'),'Every service text block stays hidden while the liquid is unfinished, regardless of elapsed time');
  await media.evaluate(v=>v.play());
  await p.waitForFunction(()=>document.querySelector('#form [data-card="flow"] video.folio-liquid-film').ended);
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#form [data-card="flow"] h3')).opacity==='1');
  assert.equal(await original.evaluate(v=>v.isConnected&&v.ended),true,'The finished blob stays as the original card surface');
});

test('mobile closing copy waits for the blob even when playback pauses',async()=>{
  const p=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.goto(base,{waitUntil:'domcontentloaded'});await mobileClip(p,mobileTargets[4]);
  const media=p.locator('#core .core-center video.folio-liquid-film'),original=await media.elementHandle();
  await media.evaluate(v=>v.pause());
  await p.waitForTimeout(1700);
  assert.equal(await media.evaluate(v=>v.ended),false);
  const copy=await p.locator('#core .core-center').evaluate(el=>[...el.children].filter(c=>!c.classList.contains('folio-liquid-film')).map(c=>({opacity:getComputedStyle(c).opacity,visibility:getComputedStyle(c).visibility})));
  assert.ok(copy.every(c=>c.opacity==='0'&&c.visibility==='hidden'),'Every closing text block stays hidden while the liquid is unfinished, regardless of elapsed time');
  await media.evaluate(v=>v.play());
  await p.waitForFunction(()=>document.querySelector('#core .core-center video.folio-liquid-film').ended);
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#core .core-center strong')).opacity==='1');
  assert.equal(await original.evaluate(v=>v.isConnected&&v.ended),true,'The finished blob stays as the original card surface');
});

test('service chrome is concealed before startup and begins with only its leading edge visible',async()=>{
  const p=await page({viewport:{width:390,height:844}});
  let release;const held=new Promise(resolve=>{release=resolve});
  await p.route('**/liquid-mobile.js*',async r=>{await held;await r.continue()});
  await p.goto(base,{waitUntil:'commit'});
  await p.waitForFunction(()=>document.querySelector('#form .metal-card')&&document.styleSheets.length>=5);
  const card=p.locator('#form [data-card="flow"]');
  assert.equal(await p.locator('#drop .model-title').evaluate(el=>getComputedStyle(el).visibility),'hidden','Hero text is hidden before the animation controller starts');
  assert.equal(await p.locator('#core .core-center strong').evaluate(el=>getComputedStyle(el).visibility),'hidden','Closing copy is concealed before controller startup');
  assert.equal(await card.evaluate(el=>getComputedStyle(el).backgroundImage),'none','No finished chrome flashes while the controller loads');
  assert.equal(await card.locator('h3').evaluate(el=>getComputedStyle(el).opacity),'0');
  assert.equal(await card.locator('h3').evaluate(el=>getComputedStyle(el).visibility),'hidden','Service copy is concealed before controller startup');
  release();await p.waitForLoadState('domcontentloaded');
  await card.evaluate(el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight-10,behavior:'instant'}));
  await p.waitForTimeout(200);
  assert.equal(await card.locator('.folio-liquid-film').count(),0,'Does not play while fully outside the viewport');
  assert.equal(await card.evaluate(el=>getComputedStyle(el).backgroundImage),'none');
  await card.evaluate(el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight+45,behavior:'instant'}));
  await p.waitForFunction(()=>document.querySelector('#form [data-card="flow"]').classList.contains('folio-liquid-playing'));
  const box=await card.boundingBox();assert.ok(box.y>780,'Starts near the viewport edge instead of waiting for the full card');
  await card.evaluate(el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-100,behavior:'instant'}));
  await p.waitForFunction(()=>{const card=document.querySelector('#form [data-card="flow"]');return !card.classList.contains('folio-liquid-playing')&&getComputedStyle(card.querySelector('p')).opacity==='1'},null,{timeout:2400});
  assert.equal(await card.evaluate(el=>getComputedStyle(el).backgroundImage),'none');
  assert.equal(await card.locator('.folio-liquid-film').count(),1,'The formation itself remains as the chrome card');
});

test('late animation startup keeps the readable fallback visible',async()=>{
  const p=await page({viewport:{width:390,height:844}});await p.clock.install();
  let release;const held=new Promise(resolve=>{release=resolve});
  await p.route('**/liquid-mobile.js*',async r=>{await held;await r.continue()});
  await p.goto(base,{waitUntil:'commit'});
  await p.waitForFunction(()=>document.querySelector('#form .metal-card')&&document.documentElement.classList.contains('liquid-entry'));
  await p.clock.fastForward(4100);release();await p.waitForLoadState('domcontentloaded');
  const card=p.locator('#form [data-card="flow"]');await card.scrollIntoViewIfNeeded();
  assert.equal(await card.locator('h3').evaluate(el=>getComputedStyle(el).opacity),'1');
  assert.match(await card.evaluate(el=>getComputedStyle(el).backgroundImage),/design-hd-still.webp/);
  assert.equal(await p.locator('.folio-liquid-film,.folio-liquid-awaiting').count(),0,'Content already exposed by the fallback must not disappear when a delayed script arrives');
});

test('mobile interruptions restart cached liquid and failed assets expose readable content',async()=>{
  const p=await page({viewport:{width:390,height:844}});let loads=0;
  p.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/hd/hero.mp4'))loads++});
  await p.goto(base,{waitUntil:'domcontentloaded'});await mobileClip(p,mobileTargets[0]);
  const first=await p.locator('#drop .folio-liquid-film').getAttribute('src');
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
  assert.equal(await p.locator('.folio-liquid-film').count(),0);
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await mobileClip(p,mobileTargets[0]);
  assert.notEqual(await p.locator('#drop .folio-liquid-film').getAttribute('src'),first);
  assert.equal(loads,1);
  await p.close();
  const failed=await page({viewport:{width:390,height:844}});
  await failed.route('**/hd/hero.mp4*',r=>r.abort());await failed.goto(base);
  await failed.locator(mobileTargets[0]).scrollIntoViewIfNeeded();
  await failed.waitForFunction(()=>!document.querySelector('#drop .model').classList.contains('folio-liquid-awaiting'));
  await failed.waitForFunction(()=>getComputedStyle(document.querySelector('.model-title')).opacity==='1');
});

test('mobile preloaded animations do not expire while they are still offscreen',async()=>{
  const p=await page({viewport:{width:390,height:500}});await p.clock.install();await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#drop .model').classList.contains('folio-liquid-awaiting'));
  await p.clock.fastForward(8000);
  await mobileClip(p,mobileTargets[0]);
  assert.equal(await p.locator('#drop .folio-liquid-film').count(),1);
});

test('mobile and tablet reduced motion exposes text without fetching animated clips',async()=>{
  for(const width of [320,390,800]){
    const p=await page({viewport:{width,height:844},reducedMotion:'reduce'});const requests=[];p.on('request',r=>requests.push(r.url()));
    await p.goto(base);
    for(const selector of ['#drop .brand','#drop .nav','#drop .access','#drop .start','#core .brand','#core .core-access']){
      const surface=await p.locator(selector).evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
      assert.match(surface,/url\(.*\.webp/,'Headers and actions use the rendered chrome artwork');
    }
    for(const selector of mobileTargets){
      assert.equal(await p.locator(selector).evaluate(el=>getComputedStyle(el).backgroundSize),'100% 100%');
    }
    assert.equal(await p.locator('.folio-liquid-film,.folio-liquid-awaiting').count(),0);
    for(const selector of mobileTargets)assert.equal(await p.locator(selector+' > :first-child').evaluate(el=>getComputedStyle(el).opacity),'1');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(requests.some(u=>/\/hd\/(hero|design|build|motion|core)\.webp(?:\?|$)/.test(u)||u.endsWith('.mp4')),false);
    await p.goto(base+'/portfolio.html');
    assert.equal(await p.locator('.portfolio-liquid-flow').count(),0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await p.close();
  }
});

test('portfolio chrome pools across the surface before text appears and navigation still works',async()=>{
  const p=await page({viewport:{width:390,height:844}});await p.goto(base+'/portfolio.html',{waitUntil:'domcontentloaded'});
  const card=p.locator('.work-copy').first();await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await p.waitForFunction(()=>document.querySelector('.work-copy').classList.contains('portfolio-liquid-flow'));
  const geometry=await card.evaluate(el=>{
    const animations=el.getAnimations({subtree:true});animations.forEach(a=>{a.pause();a.currentTime=0});
    const surface=animations.find(a=>a.animationName==='portfolio-surface-spread');
    const matrix=()=>{const m=new DOMMatrix(getComputedStyle(el,'::before').transform);return [m.a,m.d]};
    const initial=matrix();surface.currentTime=350;const middle=matrix();surface.currentTime=1050;const final=matrix();
    const opacity=getComputedStyle(el.querySelector('.work-name')).opacity;
    animations.forEach(a=>{a.currentTime=0;a.play()});return {initial,middle,final,opacity};
  });
  assert.ok(geometry.initial[0]<.15&&geometry.initial[1]<.06,'Starts as a small flattened pool');
  assert.ok(geometry.middle[0]>geometry.initial[0]&&geometry.middle[0]>geometry.middle[1],'Spreads horizontally before filling the surface');
  assert.deepEqual(geometry.final,[1,1]);assert.equal(geometry.opacity,'0');
  await p.getByRole('button',{name:'Next Personal Websites project',exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('#work-personal .work-count').textContent.startsWith('02'));
  assert.equal(await p.locator('#work-personal .work-slide:not([inert])').count(),1);
  await p.getByRole('button',{name:"Let's create",exact:true}).click();
  await p.waitForURL('**/index.html#core',{waitUntil:'domcontentloaded'});
});

test('desktop scenes stay synchronized with scroll transitions and both video delivery modes',async()=>{
  for(const prefix of ['','/ranges']){
    const p=await page();await p.goto(base+prefix+'/#core');await settled(p,35.5);await scene(p,'core');
    assert.equal(await p.locator('#cinema-video').evaluate(v=>v.currentSrc.startsWith('blob:')),prefix==='');
    await p.locator('.persistent .index a').first().click();await settled(p,9.3);await scene(p,'drop');
    await p.mouse.wheel(0,140);await settled(p,21.5);await scene(p,'form');
    assert.equal(await p.locator('.folio-liquid-film').count(),0);
    // The CTA deliberately breathes continuously; click its visible centre.
    const cta=await p.locator('#form .folio-portfolio-cta').boundingBox();
    await p.mouse.click(cta.x+cta.width/2,cta.y+cta.height/2);await p.waitForURL('**/portfolio.html');
    assert.equal(await p.locator('.work-group').count(),3);
    await p.close();
  }
});
