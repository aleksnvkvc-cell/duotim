(()=>{'use strict';const host=document.querySelector('[data-offer-carousel]');if(!host)return;
 const items=[...host.querySelectorAll('.offer')],reduced=matchMedia('(prefers-reduced-motion:reduce)');let active=0,timer,visible=false;
 items.forEach(item=>{const img=item.querySelector('img');img.style.setProperty('--catalog-source-height',img.getAttribute('height'));});
 function schedule(){clearTimeout(timer);if(visible)items[(active+2)%items.length].querySelector('img').loading='eager';if(visible&&!document.hidden&&!reduced.matches&&!host.matches(':focus-within'))timer=setTimeout(()=>render(active+1),5500);}
 function render(next){active=(next+items.length)%items.length;const positions=new Map([[(active-1+items.length)%items.length,'left'],[active,'center'],[(active+1)%items.length,'right']]);items.forEach((item,i)=>{const position=positions.get(i);item.hidden=!position;if(position){item.dataset.offerPosition=position;item.querySelector('img').loading='eager';}else delete item.dataset.offerPosition;});host.classList.add('offer-carousel-ready');schedule();}
 host.addEventListener('focusin',schedule);host.addEventListener('focusout',()=>setTimeout(schedule,0));document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();},{rootMargin:'150px 0px',threshold:0}).observe(host);render(0);
})();
