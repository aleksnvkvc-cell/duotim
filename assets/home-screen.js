(()=>{'use strict';
 const root=document.documentElement,header=document.querySelector('body > header'),identity=document.querySelector('.arch-home > .identity'),hero=document.querySelector('.fph-header');
 if(!hero)return;
 let frame=0,ready=false;
 const set=(name,value)=>{if(root.style.getPropertyValue(name)!==value)root.style.setProperty(name,value);};
 function resize(){
  // Read both measurements before changing CSS variables.
  const head=Math.ceil(header?.getBoundingClientRect().height||0);
  const heroTop=Math.ceil(hero.getBoundingClientRect().top+scrollY);
  set('--screen-header',head+'px');
  set('--section-screen',`calc(100svh - ${head}px)`);
  set('--hero-screen',`calc(100svh - ${heroTop}px)`);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;resize();});}
 function hash(){if(location.hash.length<2)return;try{const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));el?.closest('.screen-stage')?.scrollIntoView({block:'start',behavior:'instant'});}catch{}}
 resize();
 if('ResizeObserver' in window){const observer=new ResizeObserver(schedule);[header,identity].filter(Boolean).forEach(el=>observer.observe(el));}
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('hashchange',hash);
 function start(){
  if(ready)return;ready=true;
  root.classList.add('screen-ready');
  // Home has no paginated collections. Do not repeatedly measure offscreen sections.
  requestAnimationFrame(()=>{resize();root.dataset.screenFit='ready';hash();});
 }
 const sheet=document.querySelector('link[href*="-fast.min.css"]');
 const styles=(!sheet||sheet.media==='all')?Promise.resolve():new Promise(resolve=>{sheet.addEventListener('load',resolve,{once:true});sheet.addEventListener('error',resolve,{once:true});});
 styles.then(()=>document.fonts?document.fonts.ready:undefined).then(start);
})();