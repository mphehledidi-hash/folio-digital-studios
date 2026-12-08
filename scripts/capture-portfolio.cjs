const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const os = require('node:os');
const {execFileSync,spawn}=require('node:child_process');
const context = {window:{}};
vm.runInNewContext(fs.readFileSync('portfolio-data.js','utf8'),context);
const projects=context.window.FolioPortfolioData;
(async()=>{
  const browser=await chromium.launch({headless:true});
  fs.mkdirSync('assets/portfolio',{recursive:true});
  let success=0;
  for(const project of projects){
    let server=null,tmp=null,target=project.url;
    if(project.captureRepo){
      try{
        tmp=fs.mkdtempSync(path.join(os.tmpdir(),'folio-capture-'));
        execFileSync('git',['clone','--depth','1',project.captureRepo,tmp],{stdio:'inherit',timeout:90000});
        const port=18935;
        server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:tmp,stdio:'ignore'});
        await new Promise(r=>setTimeout(r,1200));target='http://127.0.0.1:'+port+'/';
      }catch(err){console.warn('Source capture unavailable: '+err.message);if(server)server.kill();if(tmp)fs.rmSync(tmp,{recursive:true,force:true});continue}
    }
    for(const device of [{name:'desktop',width:1440,height:900,mobile:false},{name:'phone',width:390,height:810,mobile:true}]){
      const page=await browser.newPage({viewport:{width:device.width,height:device.height},deviceScaleFactor:1,isMobile:device.mobile,hasTouch:device.mobile});
      try{
        const response=await page.goto(target,{waitUntil:'domcontentloaded',timeout:35000});
        if(!response||!response.ok())throw Error('Website returned '+response?.status());
        await page.evaluate(()=>document.fonts.ready).catch(()=>{});
        await page.waitForTimeout(3000);
        const title=await page.title();
        const text=await page.locator('body').innerText().catch(()=>'');
        if(/cloudflare.*error|access denied|just a moment|page not found/i.test(title)||!text.trim())throw Error('Website preview unavailable');
        const base=path.join('assets/portfolio',project.id+'-'+device.name);
        await page.screenshot({path:base+'.png',timeout:15000});
        console.log('Captured '+project.id+' '+device.name+' : '+title);
        success++;
      }catch(err){console.warn(project.id+' '+device.name+': '+err.message)}
      finally{await page.close()}
    }
    if(server)server.kill();if(tmp)fs.rmSync(tmp,{recursive:true,force:true});
  }
  await browser.close();
  console.log('Captured '+success+' of '+projects.length*2+' views.');
})().catch(e=>{console.error(e);process.exit(1)});
