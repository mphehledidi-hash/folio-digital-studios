const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {resolve, extname} = require('node:path');
const {chromium} = require('playwright');

let server, browser, base;
const errors = [];
before(async () => {
  // Deliberately serve ordinary 200 responses as well as byte-range responses.
  // The former reproduces the production host's scene-jump failure.
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const ranges = url.pathname.startsWith('/ranges/');
    const path = url.pathname.replace(/^\/ranges/, '');
    const file = resolve(__dirname, '..', '.' + (path === '/' ? '/index.html' : path));
    try {
      const bytes = await readFile(file);
      const type = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.mp4':'video/mp4'}[extname(file)];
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
  browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args:['--no-sandbox']});
});
after(async () => { await browser?.close(); await new Promise(r => server?.close(r)); assert.deepEqual(errors, [], 'No browser JavaScript errors'); });

async function page(options = {}) {
  const p = await browser.newPage({viewport:{width:1440,height:810}, ...options});
  p.on('pageerror', e => errors.push(e.message));
  // Tests must not depend on third-party fonts or scripts.
  await p.route('https://**', r => r.abort());
  return p;
}
async function settled(p, time) {
  await p.waitForFunction(time => {
    const video = document.querySelector('#cinema-video');
    return !video.seeking && Math.abs(video.currentTime - time) < .01 && !document.querySelector('.play-toggle').disabled;
  }, time);
}
async function scene(p, id) {
  assert.equal(await p.locator(`#${id}`).getAttribute('aria-hidden'), 'false');
  assert.equal(await p.locator('.screen:not([inert])').count(), 1);
  assert.equal(await p.locator(`#${id}`).evaluate(s => getComputedStyle(s).opacity), '1');
}

test('scene links and rail work when the host ignores byte ranges', async () => {
  const p = await page();
  await p.goto(base);
  for (const [i, id, time, next] of [[0,'drop',9.3,'#form'], [1,'form',21.5,'#core'], [2,'core',35.5,'#drop']]) {
    await p.locator('.persistent .index a').nth(i).click();
    await settled(p, time);
    await scene(p, id);
    assert.equal(await p.locator('.persistent .rail a').evaluate(a => a.hash), next);
    assert.equal(await p.locator('.persistent .index a[aria-current]').innerText(), `0${i+1}`);
  }
  assert.ok(await p.locator('#cinema-video').evaluate(v => v.currentSrc.startsWith('blob:')));
  await p.locator('.persistent .rail a').click(); await settled(p, 9.3); await scene(p, 'drop');
  await p.goBack(); await settled(p, 35.5); await scene(p, 'core');
  await p.close();
});

test('range-capable hosts keep native streaming and deep links select a complete scene', async () => {
  const p = await page(); await p.goto(base + '/ranges/#core'); await settled(p, 35.5); await scene(p, 'core');
  assert.equal(await p.locator('#cinema-video').evaluate(v => v.currentSrc.startsWith('blob:')), false);
  await p.close();
});

test('rapid scene changes settle on the most recent request', async () => {
  const p = await page(); await p.goto(base);
  await p.evaluate(() => { const links = document.querySelectorAll('.persistent .index a'); links[1].click(); links[0].click(); links[2].click(); });
  await settled(p, 35.5); await scene(p, 'core'); await p.close();
});

test('play, pause, dialogs, replay and looping keep the video and overlays together', async () => {
  const p = await page(); await p.goto(base + '/#drop'); await settled(p, 9.3);
  await p.getByRole('button', {name:'Play animation', exact:true}).click();
  await p.waitForFunction(() => document.querySelector('video').currentTime > 9.5);
  await p.getByRole('button', {name:'Pause animation', exact:true}).click();
  const time = await p.locator('#cinema-video').evaluate(v => v.currentTime);
  await p.waitForTimeout(150);
  assert.equal(await p.locator('#cinema-video').evaluate(v => v.currentTime), time);
  await p.locator('#drop [data-info="Research"]').click();
  assert.equal(await p.locator('dialog').evaluate(d => d.open), true);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#cinema-video').evaluate(v => v.paused), true);
  await p.getByRole('button', {name:'Play animation', exact:true}).click();
  await p.locator('#drop [data-film].film').click();
  assert.equal(await p.locator('#cinema-video').evaluate(v => v.paused), true);
  await p.getByRole('button', {name:'Close', exact:true}).click();
  await p.waitForFunction(() => !document.querySelector('#cinema-video').paused);
  await p.getByRole('button', {name:'Replay', exact:true}).click();
  await p.waitForFunction(() => { const v=document.querySelector('#cinema-video'); return v.currentTime<2&&!v.paused&&!v.seeking; });
  // Run a whole cycle at 8x, including the first transition and loop boundary.
  await p.locator('#cinema-video').evaluate(v => { v.playbackRate=8; });
  await p.waitForFunction(() => document.querySelector('#cinema-video').currentTime > 30);
  await p.waitForFunction(() => { const v = document.querySelector('#cinema-video'); return v.currentTime < 4 && !v.seeking && document.querySelector('.persistent .index a[aria-current]')?.textContent === '01'; });
  assert.equal(await p.locator('.persistent .index a[aria-current]').innerText(), '01');
  await p.close();
});

test('mobile and reduced motion expose static content without fetching the background film', async () => {
  for (const options of [{viewport:{width:320,height:780}}, {viewport:{width:800,height:900}}, {reducedMotion:'reduce'}]) {
    const p = await page(options); let filmRequests=0;
    p.on('request', r => { if(r.url().endsWith('molt-film.mp4')) filmRequests++; });
    await p.goto(base);
    assert.equal(await p.locator('html').evaluate(el => el.classList.contains('cinematic')), false);
    assert.equal(await p.locator('.screen:not([inert])').count(), 3);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(filmRequests, 0);
    await p.close();
  }
});

test('changing viewport and motion preferences restores usable navigation', async () => {
  const p = await page(); await p.goto(base + '/#form'); await settled(p, 21.5);
  await p.setViewportSize({width:390,height:844});
  assert.equal(await p.locator('.screen:not([inert])').count(), 3);
  await p.setViewportSize({width:1440,height:810}); await settled(p,21.5); await scene(p,'form');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(() => !document.documentElement.classList.contains('cinematic'));
  assert.equal(await p.locator('.screen:not([inert])').count(), 3);
  await p.close();
});

test('failed video falls back to readable sections and working dialogs', async () => {
  const p = await page(); await p.route('**/molt-film.mp4', r => r.abort()); await p.goto(base);
  await p.waitForFunction(() => !document.documentElement.classList.contains('cinematic'));
  assert.equal(await p.locator('.screen:not([inert])').count(),3);
  await p.locator('#drop [data-info="Research"]').click();
  assert.equal(await p.locator('dialog').evaluate(d => d.open), true);
  await p.close();
});
