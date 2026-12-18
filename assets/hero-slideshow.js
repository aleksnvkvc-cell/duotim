(()=>{'use strict';const host=document.querySelector('.hero-slideshow');if(!host)return;
 const slides=[...host.querySelectorAll('.hero-slide')],status=host.querySelector('output'),pause=host.querySelector('[data-slide-pause]'),reduced=matchMedia('(prefers-reduced-motion:reduce)');let index=0,timer,paused=reduced.matches,visible=false;
 function schedule(){clearTimeout(timer);const nextImage=slides[(index+1)%slides.length].querySelector('img');nextImage.loading='eager';if(!paused&&!reduced.matches&&visible&&!document.hidden&&!host.matches(':hover,:focus-within'))timer=setTimeout(()=>show(index+1),5500);}
 function show(next){index=(next+slides.length)%slides.length;slides.forEach((slide,i)=>slide.hidden=i!==index);status.textContent=(index+1)+' / '+slides.length;schedule();}
 function label(){pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Pokreni smenu fotografija':'Pauziraj smenu fotografija');}
 host.querySelector('[data-slide-prev]').addEventListener('click',()=>show(index-1));host.querySelector('[data-slide-next]').addEventListener('click',()=>show(index+1));
 pause.addEventListener('click',()=>{paused=!paused;label();schedule();});
 for(const event of ['pointerenter','pointerleave','focusin'])host.addEventListener(event,schedule);host.addEventListener('focusout',()=>setTimeout(schedule,0));
 document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',()=>{paused=reduced.matches;label();schedule();});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();},{threshold:.15}).observe(host);label();
})();
