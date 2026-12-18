(()=>{'use strict';const host=document.querySelector('.hero-slideshow');if(!host)return;
 const slides=[...host.querySelectorAll('.hero-slide')],reduced=matchMedia('(prefers-reduced-motion:reduce)');let index=0,timer,visible=false;
 function schedule(){clearTimeout(timer);if(!slides.length)return;slides[(index+1)%slides.length].querySelector('img').loading='eager';if(!reduced.matches&&visible&&!document.hidden&&!host.matches(':focus-within'))timer=setTimeout(()=>show(index+1),5500);}
 function show(next){index=(next+slides.length)%slides.length;slides.forEach((slide,i)=>slide.hidden=i!==index);schedule();}
 host.addEventListener('focusin',schedule);host.addEventListener('focusout',()=>setTimeout(schedule,0));document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;host.closest('.fph-header').classList.toggle('hero-offscreen',!visible);schedule();},{threshold:.15}).observe(host);
})();
