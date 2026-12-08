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
  const target=id==='drop'?'.hero-copy':id==='form'?'.cards':'.core-copy';
  assert.equal(await p.locator(`#${id} ${target}`).evaluate(s=>getComputedStyle(s).opacity),'1');
}
const target={drop:'#drop .model',form:'#form .cards',core:'#core .core-center'};
const formation=name=>`.folio-formation[data-scene="${name}"]`;
async function playing(p,name) {
  await p.waitForFunction(name=>{
    const s=document.querySelector(`.folio-formation[data-scene="${name}"]`);
    return s&&!s.classList.contains('folio-formation-preparing')&&s.querySelector('img')?.naturalWidth;
  },name);
}
async function showMobile(p,name) {
  await p.evaluate(selector=>{document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'})},target[name]);
  await p.waitForSelector(formation(name));
  await p.locator(formation(name)).scrollIntoViewIfNeeded();
  await playing(p,name);
}

test('phone plays all three original liquid sequences, then restores usable Folio content',async()=>{
  const p=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const assets=[];p.on('request',r=>{if(r.url().includes('/assets/'))assets.push(r.url())});
  await p.goto(base);
  assert.equal(assets.filter(a=>a.includes('/liquid/full-')).length,1,'Only the first composition is fetched initially');
  for(const name of ['drop','form','core']){
    await showMobile(p,name);
    const first=await p.locator(formation(name)).screenshot();
    await p.waitForTimeout(450);
    const second=await p.locator(formation(name)).screenshot();
    assert.notDeepEqual(first,second,`${name} liquid pixels actually change`);
    await p.waitForSelector(formation(name),{state:'detached',timeout:10000});
    assert.equal(await p.locator(target[name]).evaluate(el=>getComputedStyle(el).display!=='none'),true);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  assert.equal(assets.some(a=>a.endsWith('.mp4')||a.endsWith('.png')),false,'Phone avoids heavy original media');
  assert.equal(new Set(assets.filter(a=>a.includes('/liquid/full-'))).size,3);
  await p.locator('#form [data-info="Design"]').click();
  assert.equal(await p.locator('dialog').evaluate(d=>d.open),true);
  await p.close();
});

test('offscreen, hidden-tab and dialog interruptions restart mobile liquid without a second download',async()=>{
  const p=await page({viewport:{width:390,height:844}});
  let downloads=0;p.on('request',r=>{if(r.url().includes('/liquid/full-drop'))downloads++});
  await p.goto(base);await showMobile(p,'drop');
  let source=await p.locator(formation('drop')+' img').getAttribute('src');
  await p.evaluate(()=>{document.querySelector('#core').scrollIntoView({behavior:'instant'})});
  await p.waitForFunction(()=>!document.querySelector('.folio-formation[data-scene="drop"] img'));
  await p.locator(formation('drop')).scrollIntoViewIfNeeded();await playing(p,'drop');
  assert.notEqual(await p.locator(formation('drop')+' img').getAttribute('src'),source);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
  assert.equal(await p.locator(formation('drop')+' img').count(),0);
  assert.equal(await p.locator(formation('drop')).count(),1);
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await playing(p,'drop');
  await p.evaluate(()=>document.querySelector('#drop [data-info="Process"]').click());
  await p.waitForFunction(()=>!document.querySelector('.folio-formation[data-scene="drop"] img'));
  await p.locator('dialog .close').click();await playing(p,'drop');
  assert.equal(downloads,1);
  await p.close();
});

test('slow or failed mobile animation restores the responsive content',async()=>{
  for(const mode of ['slow','failed']){
    const p=await page({viewport:{width:390,height:844}});
    await p.route('**/liquid/full-*.webp',r=>mode==='failed'?r.abort():undefined);
    await p.goto(base);await p.waitForFunction(()=>!document.querySelector('#drop .model').classList.contains('folio-forming'),null,{timeout:9000});
    assert.equal(await p.locator('#drop .model').isVisible(),true);
    await p.close();
  }
});

test('small phones, tablets and reduced-motion preferences remain readable',async()=>{
  for(const options of [{viewport:{width:320,height:780}},{viewport:{width:800,height:900}},{viewport:{width:390,height:844},reducedMotion:'reduce'},{reducedMotion:'reduce'}]){
    const p=await page(options);const requests=[];p.on('request',r=>requests.push(r.url()));
    await p.goto(base);
    assert.equal(await p.locator('html').evaluate(el=>el.classList.contains('cinematic')),false);
    assert.equal(await p.locator('.screen:not([inert])').count(),3);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(requests.some(u=>u.endsWith('.mp4')),false);
    if(options.reducedMotion){assert.equal(requests.some(u=>u.includes('/liquid/')),false);assert.equal(await p.locator('.folio-forming').count(),0)}
    await p.close();
  }
});

test('desktop scene selection stays synchronized on hosts with and without byte ranges',async()=>{
  for(const prefix of ['','/ranges']){
    const p=await page();await p.goto(base+prefix+'/#core');await settled(p,35.5);await scene(p,'core');
    assert.equal(await p.locator('#cinema-video').evaluate(v=>v.currentSrc.startsWith('blob:')),prefix==='');
    await p.evaluate(()=>{const links=document.querySelectorAll('.persistent .index a');links[0].click();links[1].click();links[2].click()});
    await settled(p,35.5);await scene(p,'core');
    await p.locator('.persistent .index a').first().click();await settled(p,9.3);await scene(p,'drop');
    await p.goBack();await settled(p,35.5);await scene(p,'core');
    await p.close();
  }
});

test('desktop scroll animates and holds each scene, including the portfolio handoff',async()=>{
  const p=await page();await p.goto(base+'/#drop');await settled(p,9.3);
  await p.mouse.wheel(0,140);
  await p.waitForFunction(()=>{const v=document.querySelector('#cinema-video');return !v.paused&&v.currentTime>12});
  await settled(p,21.5);await scene(p,'form');
  const stop=await p.locator('#cinema-video').evaluate(v=>v.currentTime);await p.waitForTimeout(300);
  assert.equal(await p.locator('#cinema-video').evaluate(v=>v.currentTime),stop);
  await p.locator('.persistent .rail a').click();
  assert.equal(await p.locator('#folio-work').evaluate(el=>el.classList.contains('work-active')),true);
  assert.equal(await p.locator('.screen:not([inert])').count(),0);
  await p.locator('[data-work-next]').click();await p.waitForFunction(()=>document.querySelector('.work-count').textContent.startsWith('02'));
  await p.locator('[data-work-exit]').click();await settled(p,35.5);await scene(p,'core');
  assert.equal(await p.locator('#folio-work').evaluate(el=>el.classList.contains('work-active')),false);
  await p.close();
});

test('desktop intro plays automatically and information dialogs pause the transition',async()=>{
  const p=await page();await p.goto(base);
  await p.waitForFunction(()=>{const v=document.querySelector('#cinema-video');return !v.paused&&v.currentTime>.2});
  await p.evaluate(()=>document.querySelector('#drop [data-info="Process"]').click());
  assert.equal(await p.locator('#cinema-video').evaluate(v=>v.paused),true);
  const paused=await p.locator('#cinema-video').evaluate(v=>v.currentTime);await p.waitForTimeout(150);
  assert.equal(await p.locator('#cinema-video').evaluate(v=>v.currentTime),paused);
  await p.locator('dialog .close').click();await settled(p,9.3);await scene(p,'drop');
  await p.close();
});

test('viewport and motion changes clear mobile animations and preserve desktop scene navigation',async()=>{
  const p=await page();await p.goto(base+'/#form');await settled(p,21.5);
  await p.setViewportSize({width:390,height:844});
  assert.equal(await p.locator('.screen:not([inert])').count(),3);
  await p.setViewportSize({width:1440,height:810});await settled(p,21.5);await scene(p,'form');
  assert.equal(await p.locator('.folio-formation,.folio-forming').count(),0);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>!document.documentElement.classList.contains('cinematic'));
  assert.equal(await p.locator('.screen:not([inert])').count(),3);
  await p.close();
});

test('failed desktop film falls back to readable sections and working dialogs',async()=>{
  const p=await page();await p.route('**/molt-film-web.mp4',r=>r.abort());await p.goto(base);
  await p.waitForFunction(()=>!document.documentElement.classList.contains('cinematic'));
  assert.equal(await p.locator('.screen:not([inert])').count(),3);
  await p.locator('#drop [data-info="Process"]').click();assert.equal(await p.locator('dialog').evaluate(d=>d.open),true);
  await p.close();
});
