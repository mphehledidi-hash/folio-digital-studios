const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {resolve,extname}=require('node:path');
const playwright=require('playwright');
let browser,server,base;
before(async()=>{
 server=createServer(async(req,res)=>{
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   const file=resolve(__dirname,'..','.'+(path==='/'?'/index.html':path));
   const data=await readFile(file);
   res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp4':'video/mp4'}[extname(file)]||'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 base=process.env.PLAYWRIGHT_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 const engine=process.env.PLAYWRIGHT_ENGINE||'chromium';
 browser=await playwright[engine].launch(engine==='chromium'?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']}:{});
});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r))});
async function page(width=390,height=844,path='/'){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 p.setDefaultTimeout(10000);
 await p.route('https://**',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await p.goto(base+path,{waitUntil:'load'});
 await p.evaluate(()=>document.fonts.ready);
 return p;
}
test('contact prepares an encoded email brief and preserves it across reopening',async()=>{
 const p=await page(1440,900);
 try{
  const trigger=p.locator('#drop .access');await trigger.click();
  assert.equal(await p.locator('#dialog').getAttribute('aria-labelledby'),'contact-modal-title');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'contact-modal-title');
  await p.locator('[data-service=Website]').click();await p.locator('[data-service=Motion]').click();
  const note='A café website & booking flow.\nBudget: £5,000? <script>text only</script>';
  await p.locator('#contact-note').fill(note);
  const href=new URL(await p.locator('.contact-compose').getAttribute('href'));
  assert.equal(href.protocol,'mailto:');assert.equal(href.pathname,'info@foliodigitalstudios.com');
  assert.match(href.searchParams.get('subject'),/Website \+ Motion/);assert.ok(href.searchParams.get('body').includes(note));
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('#dialog').open);
  assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
  assert.equal(await p.evaluate(()=>document.body.style.position),'');
  await trigger.click();assert.equal(await p.locator('#contact-note').inputValue(),note);
  assert.equal(await p.locator('[data-service=Website]').getAttribute('aria-pressed'),'true');
  await p.locator('[data-service=Motion]').click();
  assert.ok(!new URL(await p.locator('.contact-compose').getAttribute('href')).searchParams.get('subject').includes('Motion'));
  for(let i=0;i<12;i++){await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.querySelector('#dialog').contains(document.activeElement)),true)}
  await p.locator('#dialog .close').click();
 }finally{await p.close()}
});
test('contact copy handles success and clipboard denial without losing the email',async()=>{
 const p=await page(390,844,'/portfolio.html');
 try{
  await p.locator('[data-work-exit]').click();
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedEmail=text}}}));
  await p.locator('.contact-copy').click();await p.waitForFunction(()=>document.querySelector('[role=status]').textContent==='Email address copied.');
  assert.equal(await p.evaluate(()=>window.copiedEmail),'info@foliodigitalstudios.com');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Denied')}}}));
  await p.locator('.contact-copy').click();await p.waitForFunction(()=>document.querySelector('[role=status]').textContent.includes('highlighted'));
  assert.equal(await p.evaluate(()=>getSelection().toString()),'info@foliodigitalstudios.com');
  assert.equal(await p.locator('.contact-phone').getAttribute('href'),'tel:+26775742236');
  const box=await p.locator('#dialog').boundingBox();await p.mouse.click(box.x/2,box.y/2);
  await p.waitForFunction(()=>!document.querySelector('#dialog').open);
  assert.equal(await p.locator('[data-work-exit]').evaluate(el=>el===document.activeElement),true);
 }finally{await p.close()}
});
test('contact fits phones, tablets and landscape with reachable controls and stable close button',async()=>{
 for(const [width,height] of [[320,640],[390,844],[768,1024],[844,390],[1440,900]]){
  const p=await page(width,height);
  try{
   await p.locator('#drop .access').click();
   const box=await p.locator('#dialog').boundingBox();
   assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,`${width}: dialog fits viewport`);
   assert.equal(await p.locator('#dialog-content').evaluate(el=>el.scrollWidth<=el.clientWidth),true,`${width}: no horizontal clipping`);
   const close=await p.locator('#dialog .close').boundingBox();
   await p.locator('.contact-phone').scrollIntoViewIfNeeded();
   const after=await p.locator('#dialog .close').boundingBox();assert.ok(Math.abs(close.y-after.y)<1,`${width}: close stays visible while content scrolls (${close.y} to ${after.y})`);
   const phone=await p.locator('.contact-phone').boundingBox();assert.ok(phone.y>=0&&phone.y+phone.height<=height);
   assert.equal(await p.locator('#dialog').evaluate(el=>getComputedStyle(el).animationName),'none');
   await p.locator('#dialog .close').click();
  }finally{await p.close()}
 }
});
test('contact restores the original mobile scroll position after closing',async()=>{
 const p=await page();
 try{
  const trigger=p.locator('#core .core-ctas .request');await trigger.scrollIntoViewIfNeeded();
  const y=await p.evaluate(()=>scrollY);await trigger.click();
  assert.equal(await p.evaluate(()=>document.body.style.position),'fixed');
  await p.locator('#contact-note').fill('Keep my place on the page.');
  await p.locator('#dialog .close').click();await p.waitForFunction(()=>document.body.style.position!=='fixed');
  assert.ok(Math.abs(await p.evaluate(()=>scrollY)-y)<2);
  assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
 }finally{await p.close()}
});
