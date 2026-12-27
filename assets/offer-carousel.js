(()=>{'use strict';document.querySelectorAll('[data-offer-carousel]').forEach(host=>{
 const items=[...host.querySelectorAll('.offer')];if(items.length<3)return;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');let active=0,timer,visible=false,generation=0;
 items.forEach(item=>{const img=item.querySelector('img');img.style.setProperty('--catalog-source-height',img.getAttribute('height'));});
 function activate(index,position){const img=items[index%items.length].querySelector('img');if(host.classList.contains('work-carousel')&&(img.srcset||img.dataset.carouselSrcset)){img.sizes='(max-width:720px) 60vw, 520px';}if(img.dataset.carouselSrcset){img.srcset=img.dataset.carouselSrcset;delete img.dataset.carouselSrcset;}if(img.dataset.carouselSrc){img.src=img.dataset.carouselSrc;delete img.dataset.carouselSrc;}img.loading='eager';return img;}
 const playing=()=>visible&&!document.hidden&&!reduced.matches&&!host.matches(':focus-within');
 function schedule(){clearTimeout(timer);const token=++generation;if(!playing())return;const next=[activate(active+1,'center'),activate(active+2,'right')];const ready=Promise.all(next.map(img=>img.decode().then(()=>img.naturalWidth>1,()=>img.complete&&img.naturalWidth>1)));timer=setTimeout(async()=>{const loaded=await ready;if(token!==generation||!playing())return;if(loaded.every(Boolean))render(active+1);else schedule();},3000);}
 function render(next){active=(next+items.length)%items.length;const positions=new Map([[(active-1+items.length)%items.length,'left'],[active,'center'],[(active+1)%items.length,'right']]);items.forEach((item,i)=>{const position=positions.get(i);item.hidden=!position;if(position){item.dataset.offerPosition=position;if(visible)activate(i,position);}else delete item.dataset.offerPosition;});host.classList.add('offer-carousel-ready');schedule();}
 host.addEventListener('focusin',schedule);host.addEventListener('focusout',()=>setTimeout(schedule,0));document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;render(active);},{rootMargin:'350px 0px',threshold:0}).observe(host);render(0);
});})();
