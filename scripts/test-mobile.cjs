const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const server=spawn('python3',['-m','http.server','18762','--bind','127.0.0.1'],{stdio:'ignore'});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
 const failures=[];fs.mkdirSync('mobile-review',{recursive:true});
 try{
  await new Promise(r=>setTimeout(r,800));
  for(const width of [320,375,390,430,768]){
   const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   page.on('pageerror',e=>failures.push(width+': '+e.message));
   await page.goto('http://127.0.0.1:18762/',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>document.fonts.ready);
   const issues=await page.evaluate(()=>{
    const issues=[],r=e=>e.getBoundingClientRect();
    function overlap(a,b,label){if(!a||!b)return;const x=r(a),y=r(b);if(x.width&&x.height&&y.width&&y.height&&Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1)issues.push(label)}
    function contained(parent,child,label){const a=r(parent),b=r(child);if(b.width&&b.height&&(b.left<a.left-1||b.right>a.right+1||b.top<a.top-1||b.bottom>a.bottom+1))issues.push(label)}
    for(const id of ['drop','core']){
     const s=document.getElementById(id),brand=s.querySelector('.brand'),access=s.querySelector('.access'),nav=s.querySelector('.nav');
     if(!r(brand).height)issues.push(id+' missing brand');
     overlap(brand,access,id+' header brand/access collision');overlap(brand,nav,id+' brand/nav collision');overlap(access,nav,id+' access/nav collision');
     for(const link of nav.children)contained(nav,link,id+' nav item out of bounds');
    }
    const model=document.querySelector('#drop .model');
    for(const item of model.children)contained(model,item,'model child outside card: '+item.className);
    for(const [a,b] of [['.model-title','.live'],['.model-intro','.dial'],['.big-stat','.dial'],['.big-stat','.metrics'],['.dial','.metrics']])overlap(model.querySelector(a),model.querySelector(b),'model overlap '+a+' '+b);
    for(const card of document.querySelectorAll('.metal-card')){
      for(const item of card.children)contained(card,item,card.dataset.card+' child outside card: '+item.className);
      overlap(card.querySelector('h3'),card.querySelector('p'),card.dataset.card+' title/body overlap');
      overlap(card.querySelector('p'),card.querySelector('.card-stat'),card.dataset.card+' body/footer overlap');
      overlap(card.querySelector('p'),card.querySelector('.round'),card.dataset.card+' body/button overlap');
    }
    for(const screen of document.querySelectorAll('.screen')){
      const cta=screen.querySelector('.folio-portfolio-cta');
      contained(screen,cta,screen.id+' portfolio CTA outside screen');
      for(const item of screen.querySelector('.stage').children){if(item!==cta&&!item.matches('.backdrop,.rail,.index,.glint'))overlap(cta,item,screen.id+' portfolio CTA overlaps '+item.className)}
    }
    if(document.documentElement.scrollWidth>innerWidth+1)issues.push('horizontal overflow');
    if(document.querySelector('.folio-formation'))issues.push('layout-changing mobile film stage exists');
    return issues;
   });
   console.log(width+'px: '+(issues.length?issues.join('; '):'all layout checks passed'));
   failures.push(...issues.map(x=>width+'px: '+x));
   await page.screenshot({path:'mobile-review/'+width+'.png',fullPage:true});
   await page.close();
  }
 }finally{await browser.close();server.kill()}
 if(failures.length){console.error(failures.join('\n'));process.exitCode=1}
})().catch(err=>{console.error(err);server.kill();process.exitCode=1});
