/* Shared contact experience. Drafts stay in memory; only the visitor sends an email. */
(()=>{
 const dialog=document.querySelector('#dialog'),content=document.querySelector('#dialog-content');
 if(!dialog||!content)return;
 const email='info@foliodigitalstudios.com',phone='+267 75742236';
 const draft={services:new Set(),note:''};
 let opener,restoreScroll,session=0;
 const arrow='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const copyIcon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="8" y="8" width="11" height="12" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" stroke="currentColor" stroke-width="1.5"/></svg>';
 function lockScroll(){
   const x=scrollX,y=scrollY,body=document.body,root=document.documentElement;
   const saved=['position','top','left','right','width'].map(k=>[k,body.style[k]]),overflow=root.style.overflow;
   Object.assign(body.style,{position:'fixed',top:-y+'px',left:'0',right:'0',width:'100%'});root.style.overflow='hidden';
   return ()=>{for(const [k,v] of saved)body.style[k]=v;root.style.overflow=overflow;scrollTo({left:x,top:y,behavior:'instant'})};
 }
 function open(){
   if(dialog.open)return;
   const current=++session;opener=document.activeElement;dialog.classList.add('contact-dialog');
   content.innerHTML=`
    <header class="contact-header"><span class="contact-wordmark">FOLIO<span>digital studios</span></span><span class="contact-edition">A CONVERSATION STARTS HERE</span></header>
    <div class="contact-body">
      <section class="contact-editorial" aria-labelledby="contact-modal-title">
        <span class="contact-kicker"><i></i> YOUR NEXT CHAPTER</span>
        <h2 id="contact-modal-title" tabindex="-1">Let’s <em>talk.</em></h2>
        <p class="contact-intro">Bring the idea.<br>We’ll bring it to life.</p>
        <div class="contact-art" aria-hidden="true"><img src="assets/liquid/hd/core-hd-still.webp" width="800" height="800" alt=""><span>MADE TO<br>MEASURE.</span></div>
        <p class="contact-disciplines">DESIGN / DEVELOPMENT / MOTION</p>
      </section>
      <section class="contact-brief" aria-label="Start a conversation">
        <div class="contact-brief-heading"><span class="contact-step">YOUR PROJECT</span><span class="contact-optional">Keep it simple. Start anywhere.</span></div>
        <fieldset class="contact-services"><legend>What can we create together?</legend><div class="contact-options">
          ${['Design','Website','Motion'].map(name=>`<button type="button" data-service="${name}" aria-pressed="false"><span aria-hidden="true">+</span>${name}</button>`).join('')}
        </div></fieldset>
        <label class="contact-note-label" for="contact-note">A little about your project <span>Optional</span></label>
        <textarea id="contact-note" rows="3" maxlength="700" placeholder="An idea, a goal, a website to reimagine…" aria-describedby="contact-privacy"></textarea>
        <p id="contact-privacy" class="contact-privacy">Just a starting point. The details can come later.</p>
        <a class="contact-compose" href="mailto:${email}"><span>Create an email</span>${arrow}</a>
        <p class="contact-handoff">Opens your email app with your brief. You send when ready.</p>
      </section>
    </div>
    <footer class="contact-footer">
      <div class="contact-email"><span class="contact-channel">PREFER TO GET STRAIGHT TO IT?</span><div><a class="contact-email-link" href="mailto:${email}">${email}</a><button class="contact-copy" type="button" aria-label="Copy email address">${copyIcon}<span>Copy</span></button></div></div>
      <a class="contact-phone" href="tel:+26775742236"><span class="contact-channel">OR GIVE US A CALL</span><span>${phone}${arrow}</span></a>
    </footer>
    <p class="contact-feedback" role="status" aria-live="polite" aria-atomic="true"></p>`;
   const note=content.querySelector('#contact-note'),compose=content.querySelector('.contact-compose'),feedback=content.querySelector('.contact-feedback');
   const buttons=[...content.querySelectorAll('[data-service]')];
   function update(){
     const services=buttons.filter(b=>draft.services.has(b.dataset.service)).map(b=>b.dataset.service);
     buttons.forEach(b=>{const selected=draft.services.has(b.dataset.service);b.setAttribute('aria-pressed',String(selected));b.firstElementChild.textContent=selected?'✓':'+'});
     const subject='Let’s create'+(services.length?' — '+services.join(' + '):' something together');
     const body=['Hi Folio,',services.length?'I’m interested in: '+services.join(', ')+'.':'I’d love to talk about a project.',draft.note.trim()||'Here’s what I have in mind:', ''].join('\n\n');
     compose.href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
   }
   note.value=draft.note;update();
   buttons.forEach(button=>button.addEventListener('click',()=>{const name=button.dataset.service;draft.services.has(name)?draft.services.delete(name):draft.services.add(name);update()}));
   note.addEventListener('input',()=>{draft.note=note.value;update()});
   compose.addEventListener('click',()=>{feedback.textContent='If your email app doesn’t open, copy our address below.'});
   content.querySelector('.contact-copy').addEventListener('click',async()=>{
     try{
       await navigator.clipboard.writeText(email);
       if(session!==current||!dialog.open)return;
       content.querySelector('.contact-copy span').textContent='Copied';feedback.textContent='Email address copied.';
     }catch{
       if(session!==current||!dialog.open)return;
       const link=content.querySelector('.contact-email-link'),range=document.createRange();range.selectNodeContents(link);
       const selection=getSelection();selection.removeAllRanges();selection.addRange(range);link.focus({preventScroll:true});
       feedback.textContent='Select and copy the highlighted email address.';
     }
   });
   dialog.setAttribute('aria-labelledby','contact-modal-title');
   dialog.querySelector('.close').setAttribute('aria-label','Close contact dialog');
   restoreScroll=lockScroll();dialog.showModal();content.scrollTop=0;
   content.querySelector('h2').focus({preventScroll:true});
 }
 dialog.addEventListener('keydown',event=>{
   if(event.key!=='Tab'||!dialog.classList.contains('contact-dialog'))return;
   const controls=[...dialog.querySelectorAll('button:not([disabled]),a[href],textarea')].filter(el=>el.getClientRects().length);
   const first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 });
 dialog.addEventListener('close',()=>{
   if(!dialog.classList.contains('contact-dialog'))return;
   session++;dialog.classList.remove('contact-dialog');dialog.removeAttribute('aria-labelledby');dialog.querySelector('.close').setAttribute('aria-label','Close');
   restoreScroll?.();restoreScroll=null;
   if(opener?.isConnected)opener.focus({preventScroll:true});
 });
 if(document.body.classList.contains('portfolio-page')){
   dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
   dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 }
 window.FolioContact={open};
})();
