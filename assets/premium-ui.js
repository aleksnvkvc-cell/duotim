(()=>{'use strict';
if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.gsap||!window.ScrollTrigger)return;
gsap.registerPlugin(ScrollTrigger);
const mm=gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)',()=>{
document.querySelectorAll('main .section-heading, main .process-grid, main .contact-strip .wrap, main .page-head, main .sec-head, main .profiles, main .offering').forEach(el=>{
if(el.getBoundingClientRect().top<innerHeight||el.closest('[hidden], [inert]')||!el.getClientRects().length)return;
gsap.from(el,{y:12,duration:.45,ease:'power2.out',clearProps:'transform',scrollTrigger:{trigger:el,start:'top 94%',once:true}});
});
});
})();