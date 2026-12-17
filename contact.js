/* Shared, accessible contact dialog for the studio and portfolio. */
(()=>{
 const dialog=document.querySelector('#dialog'),content=document.querySelector('#dialog-content');
 if(!dialog||!content)return;
 const email='info@foloidigitalstudios.com',phone='+267 75742236',tel='+26775742236';
 function open(){
   if(dialog.open)return;
   content.replaceChildren();dialog.classList.add('contact-dialog');
   const kicker=document.createElement('span');kicker.className='contact-kicker';kicker.textContent='FOLIO DIGITAL STUDIOS';
   const heading=document.createElement('h2');heading.id='contact-modal-title';heading.textContent="Let's talk.";
   const intro=document.createElement('p');intro.className='contact-intro';intro.textContent='Tell us about your brand and the website you have in mind.';
   const list=document.createElement('div');list.className='contact-links';
   for(const [label,value,href] of [['EMAIL',email,'mailto:'+email],['PHONE',phone,'tel:'+tel]]){
     const a=document.createElement('a');a.className='contact-link';a.href=href;
     const name=document.createElement('small');name.textContent=label;
     const v=document.createElement('span');v.textContent=value;
     const arrow=document.createElement('i');arrow.className='arrow';arrow.setAttribute('aria-hidden','true');
     a.append(name,v,arrow);list.append(a);
   }
   content.append(kicker,heading,intro,list);
   dialog.setAttribute('aria-labelledby',heading.id);dialog.showModal();
 }
 dialog.addEventListener('close',()=>{dialog.classList.remove('contact-dialog');dialog.removeAttribute('aria-labelledby')});
 if(document.body.classList.contains('portfolio-page')){
   dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
   dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 }
 window.FolioContact={open};
})();
