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
  base = `http://127.0.0.1:${server.address().port}`;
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
  await p.route('https://**', r => r.abort());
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
  const requests=[];p.on('request',r=>requests.push(r.url()));await p.goto(base);
  for(const selector of mobileTargets){
    await mobileClip(p,selector);
    const card=p.locator(selector),img=card.locator('.folio-liquid-film');
    const before=await card.boundingBox();
    assert.ok(await img.evaluate(i=>i.naturalWidth>=520&&i.naturalHeight>=640),'Animation retains original-film resolution');
    assert.equal(await card.locator(':scope > :first-child').evaluate(el=>getComputedStyle(el).opacity),'0');
    // Capture a fixed viewport region: the temporary image intentionally
    // disappears when formation finishes, so locator screenshots can race it.
    const clip={x:Math.max(0,before.x),y:Math.max(0,before.y),width:Math.min(before.width,390-Math.max(0,before.x)),height:Math.min(before.y+before.height,844)-Math.max(0,before.y)};
    const first=await p.screenshot({clip});await p.waitForTimeout(180);
    assert.notDeepEqual(first,await p.screenshot({clip}),'Liquid pixels change, not just the container position');
    await p.waitForFunction(sel=>document.querySelector(sel).classList.contains('folio-liquid-revealing'),selector);
    const after=await card.boundingBox();assert.ok(Math.abs(before.height-after.height)<1,'No jump to a differently sized final blob');
    const finish=await card.evaluate(el=>{const style=getComputedStyle(el);return [style.backgroundSize,style.backgroundPosition]});
    assert.deepEqual(finish,['100% 100%','50% 50%'],'The full final chrome rim must remain visible instead of inheriting the old atlas crop');
    const child=card.locator(':scope > :first-child');
    const duration=await child.evaluate(el=>getComputedStyle(el).animationDuration);assert.equal(duration,'1.35s');
    await p.waitForFunction(sel=>{const el=document.querySelector(sel).firstElementChild;const opacity=Number(getComputedStyle(el).opacity);return opacity>0&&opacity<1},selector);
    await p.waitForFunction(sel=>Number(getComputedStyle(document.querySelector(sel).firstElementChild).opacity)===1,selector);
  }
  assert.equal(requests.some(u=>u.endsWith('.mp4')||u.endsWith('.png')),false,'Mobile avoids the desktop film and heavy PNGs');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await p.locator('#drop .beads span').count(),4);
  for(const bead of await p.locator('#drop .beads span').all()){
    assert.match(await bead.evaluate(el=>getComputedStyle(el,'::before').backgroundImage),/process-droplet.webp/);
  }
});

test('mobile interruptions restart cached liquid and failed assets expose readable content',async()=>{
  const p=await page({viewport:{width:390,height:844}});let loads=0;
  p.on('request',r=>{if(r.url().endsWith('/hd/hero.webp'))loads++});
  await p.goto(base);await mobileClip(p,mobileTargets[0]);
  const first=await p.locator('#drop .folio-liquid-film').getAttribute('src');
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
  assert.equal(await p.locator('.folio-liquid-film').count(),0);
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await mobileClip(p,mobileTargets[0]);
  assert.notEqual(await p.locator('#drop .folio-liquid-film').getAttribute('src'),first);
  assert.equal(loads,1);
  await p.close();
  const failed=await page({viewport:{width:390,height:844}});
  await failed.route('**/hd/hero.webp',r=>r.abort());await failed.goto(base);
  await failed.locator(mobileTargets[0]).scrollIntoViewIfNeeded();
  await failed.waitForFunction(()=>!document.querySelector('#drop .model').classList.contains('folio-liquid-awaiting'));
  assert.equal(await failed.locator('.model-title').evaluate(el=>getComputedStyle(el).opacity),'1');
});

test('mobile preloaded animations do not expire while they are still offscreen',async()=>{
  const p=await page({viewport:{width:390,height:500}});await p.clock.install();await p.goto(base);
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
    assert.equal(requests.some(u=>/\/hd\/(hero|design|build|motion|core)\.webp$/.test(u)||u.endsWith('.mp4')),false);
    await p.goto(base+'/portfolio.html');
    assert.equal(await p.locator('.portfolio-liquid-flow').count(),0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await p.close();
  }
});

test('portfolio chrome pools across the surface before text appears and navigation still works',async()=>{
  const p=await page({viewport:{width:390,height:844}});await p.goto(base+'/portfolio.html');
  const card=p.locator('.work-copy').first();await card.scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>document.querySelector('.work-copy').classList.contains('portfolio-liquid-flow'));
  const geometry=await card.evaluate(el=>{
    const animations=el.getAnimations({subtree:true});animations.forEach(a=>{a.pause();a.currentTime=0});
    const surface=animations.find(a=>a.animationName==='portfolio-surface-spread');
    const matrix=()=>{const m=new DOMMatrix(getComputedStyle(el,'::before').transform);return [m.a,m.d]};
    const initial=matrix();surface.currentTime=700;const middle=matrix();surface.currentTime=2100;const final=matrix();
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
  await p.waitForURL('**/index.html#core');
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
