(()=>{'use strict';const host=document.querySelector('.hero-slideshow');if(!host)return;
 const slides=[...host.querySelectorAll('.hero-slide')],reduced=matchMedia('(prefers-reduced-motion:reduce)');let index=0,timer,visible=false,generation=0;
 const playing=()=>visible&&!reduced.matches&&!document.hidden&&!host.matches(':focus-within');
 function schedule(){
  clearTimeout(timer);const token=++generation;if(slides.length<2||!playing())return;
  const next=slides[(index+1)%slides.length].querySelector('img');
  next.loading='eager';
  const ready=next.decode().then(()=>next.naturalWidth>1,()=>next.complete&&next.naturalWidth>1);
  timer=setTimeout(async()=>{const loaded=await ready;if(token!==generation||!playing())return;if(loaded)show(index+1);else schedule();},3000);
 }
 function show(next){index=(next+slides.length)%slides.length;slides.forEach((slide,i)=>slide.hidden=i!==index);schedule();}
 host.addEventListener('focusin',schedule);host.addEventListener('focusout',()=>setTimeout(schedule,0));document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;host.closest('.fph-header').classList.toggle('hero-offscreen',!visible);schedule();},{threshold:.15}).observe(host);
})();
