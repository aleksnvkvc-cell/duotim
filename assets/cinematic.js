(()=>{'use strict';
 function start(){
  if(!document.querySelector('.cinema-home'))return;
  const definitions=[['scena-dom','Dom'],['scena-ponuda','Katalog'],['scena-radovi','Radovi'],['scena-profili','Profili'],['scena-kontakt','Kontakt']];
  const nav=document.createElement('nav');nav.className='scene-navigation';nav.setAttribute('aria-label','Scene početne stranice');
  const links=new Map();definitions.forEach(([id,label],i)=>{const el=document.getElementById(id);if(!el)return;const a=document.createElement('a');a.href='#'+id;a.title=label;a.setAttribute('aria-label',label);if(!i)a.setAttribute('aria-current','step');nav.append(a);links.set(el,a);});document.body.append(nav);
  // Browser-managed intersections replace per-frame reads and scene style writes.
  const observer=new IntersectionObserver(entries=>{const entry=entries.filter(e=>e.isIntersecting).at(-1);if(!entry)return;links.forEach((a,el)=>{if(el===entry.target)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});},{rootMargin:'-15% 0px -50% 0px'});
  links.forEach((a,el)=>observer.observe(el));
 }
 if(document.documentElement.dataset.screenFit==='ready')start();
 else {const observer=new MutationObserver(()=>{if(document.documentElement.dataset.screenFit==='ready'){observer.disconnect();start();}});observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-screen-fit']});}
})();
