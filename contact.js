/* Shared, accessible contact dialog for the studio and portfolio. */
(()=>{
 const dialog=document.querySelector('#dialog'),content=document.querySelector('#dialog-content');
 if(!dialog||!content)return;
 const email='info@foliodigitalstudios.com',phone='+267 75742236',tel='+26775742236';
 function open(){
   if(dialog.open)return;
   content.replaceChildren();dialog.classList.add('contact-dialog');
   const artwork=document.createElement('div');artwork.className='contact-chrome';artwork.setAttribute('aria-hidden','true');
   const mast=document.createElement('div');mast.className='contact-mast';
   const kicker=document.createElement('span');kicker.className='contact-kicker';kicker.textContent='FOLIO DIGITAL STUDIOS';
   const state=document.createElement('span');state.className='contact-state';state.textContent='START A CONVERSATION';
   mast.append(kicker,state);
   const editorial=document.createElement('div');editorial.className='contact-editorial';
   const heading=document.createElement('h2');heading.id='contact-modal-title';heading.append("Let's ");
   const emphasis=document.createElement('em');emphasis.textContent='talk.';heading.append(emphasis);
   const intro=document.createElement('p');intro.className='contact-intro';intro.textContent='Tell us about your brand and the website you have in mind.';
   editorial.append(heading,intro);
   const list=document.createElement('div');list.className='contact-links';
   const channels=document.createElement('span');channels.className='contact-channels';channels.textContent='DIRECT CONTACT';list.append(channels);
   for(const [label,value,href] of [['EMAIL',email,'mailto:'+email],['PHONE',phone,'tel:'+tel]]){
     const a=document.createElement('a');a.className='contact-link';a.href=href;
     const name=document.createElement('small');name.textContent=label;
     const v=document.createElement('span');v.textContent=value;
     const arrow=document.createElement('i');arrow.className='arrow';arrow.setAttribute('aria-hidden','true');
     a.append(name,v,arrow);list.append(a);
   }
      const body=document.createElement('div');body.className='contact-body';body.append(editorial,list);
   const signature=document.createElement('div');signature.className='contact-signature';
   const mark=document.createElement('span');mark.textContent='DESIGNED WITH INTENT';
   const studio=document.createElement('span');studio.textContent='MADE TO MEASURE';signature.append(mark,studio);
   content.append(artwork,mast,body,signature);
   dialog.setAttribute('aria-labelledby',heading.id);dialog.showModal();
 }
 dialog.addEventListener('close',()=>{dialog.classList.remove('contact-dialog');dialog.removeAttribute('aria-labelledby')});
 if(document.body.classList.contains('portfolio-page')){
   dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
   dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 }
 window.FolioContact={open};
})();
