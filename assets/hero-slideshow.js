(()=>{'use strict';const host=document.querySelector('.hero-slideshow');if(!host)return;
 const slides=[...host.querySelectorAll('.hero-slide')],reduced=matchMedia('(prefers-reduced-motion:reduce)');let index=0,timer,preload,visible=false,generation=0;
 const playing=()=>!reduced.matches&&visible&&!document.hidden&&!host.matches(':focus-within');
 function schedule(){
  clearTimeout(timer);clearTimeout(preload);const token=++generation;
  if(slides.length<2||!playing())return;
  const next=slides[(index+1)%slides.length].querySelector('img');
  // Prioritize the first visible photograph; load the next only during active playback.
  preload=setTimeout(()=>{if(token===generation&&playing())next.loading='eager';},800);
  timer=setTimeout(async()=>{if(token!==generation||!playing())return;next.loading='eager';try{await next.decode();}catch{}if(token===generation&&playing())show(index+1);},3000);
 }
 function show(next){index=(next+slides.length)%slides.length;slides.forEach((slide,i)=>slide.hidden=i!==index);schedule();}
 host.addEventListener('focusin',schedule);host.addEventListener('focusout',()=>setTimeout(schedule,0));document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;host.closest('.fph-header').classList.toggle('hero-offscreen',!visible);schedule();},{threshold:.15}).observe(host);
})();
