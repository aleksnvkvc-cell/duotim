(()=>{'use strict';
 function start(){
 const root=document.documentElement,home=document.querySelector('.cinema-home');if(!home)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width:1000px)');
 const definitions=[['scena-dom','Dom'],['scena-radovi','Radovi'],['scena-ponuda','Ponuda'],['scena-profili','Profili'],['scena-kontakt','Kontakt']];
 const scenes=definitions.map(([id,label],i)=>{const el=document.getElementById(id);return el?{el,track:i?el.parentElement:el,label,id}:null;}).filter(Boolean);
 const nav=document.createElement('nav');nav.className='scene-navigation';nav.setAttribute('aria-label','Scene početne stranice');
 scenes.forEach(scene=>{const a=document.createElement('a');a.href='#'+scene.id;a.setAttribute('aria-label',scene.label);a.title=scene.label;nav.append(a);scene.link=a;});
 const progress=document.createElement('div');progress.className='scene-scroll-progress';progress.setAttribute('aria-hidden','true');document.body.append(nav,progress);
 const field=document.createElement('div');field.className='cinema-particles';field.setAttribute('aria-hidden','true');
 for(let i=0;i<36;i++){const dot=document.createElement('i');const angle=i*2.39996,radius=28+((i*17)%31);dot.style.setProperty('--dot-x',(50+Math.cos(angle)*radius).toFixed(2)+'%');dot.style.setProperty('--dot-y',(50+Math.sin(angle)*radius*.7).toFixed(2)+'%');dot.style.setProperty('--dot-size',(i%5===0?4:2)+'px');dot.style.setProperty('--dot-dx',(Math.cos(angle)*90).toFixed(1)+'px');dot.style.setProperty('--dot-dy',(Math.sin(angle)*90).toFixed(1)+'px');field.append(dot);}
 document.querySelector('.cinema-object').append(field);
 const clamp=n=>Math.max(0,Math.min(1,n));let frame=0;
 const object=document.querySelector('.cinema-object');let headerHeight=80;
 function draw(){
  frame=0;const vh=innerHeight,head=headerHeight,center=head+(vh-head)*.4;
  // Read geometry together before changing styles, avoiding forced-layout chains.
  const geometry=scenes.map(scene=>({scene,rect:scene.track.getBoundingClientRect()}));
  const max=document.documentElement.scrollHeight-vh;const y=scrollY;
  let closest=null,distance=Infinity;
  geometry.forEach(({scene,rect})=>{
   const d=rect.top<=center&&rect.bottom>center?0:Math.min(Math.abs(rect.top-center),Math.abs(rect.bottom-center));
   if(d<distance){distance=d;closest=scene;}
   if(!motion.matches&&rect.bottom>0&&rect.top<vh){
    const entry=clamp((vh-rect.top)/(vh*.65));const exit=wide.matches?clamp((head+vh*.45-rect.bottom)/(vh*.45)):0;
    const entryValue=entry.toFixed(3),exitValue=exit.toFixed(3);
    if(scene.entry!==entryValue){scene.el.style.setProperty('--scene-entry',entryValue);scene.entry=entryValue;}
    if(scene.exit!==exitValue){scene.el.style.setProperty('--scene-exit',exitValue);scene.exit=exitValue;}
   }
  });
  scenes.forEach(scene=>{if(scene===closest)scene.link.setAttribute('aria-current','step');else scene.link.removeAttribute('aria-current');});
  progress.style.transform='scaleX('+(max>0?clamp(y/max).toFixed(4):'0')+')';
  if(!motion.matches){const hero=geometry[0].rect;object.style.setProperty('--hero-progress',clamp(-hero.top/Math.max(hero.height,1)).toFixed(3));}
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
 function setup(){root.classList.toggle('cinema-ready',!motion.matches);headerHeight=parseFloat(getComputedStyle(root).getPropertyValue('--screen-header'))||80;schedule();}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',()=>{headerHeight=parseFloat(getComputedStyle(root).getPropertyValue('--screen-header'))||80;schedule();},{passive:true});motion.addEventListener('change',setup);wide.addEventListener('change',schedule);
 setup();
 }
 if(document.documentElement.dataset.screenFit==='ready')start();
 else {const observer=new MutationObserver(()=>{if(document.documentElement.dataset.screenFit==='ready'){observer.disconnect();requestAnimationFrame(start);}});observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-screen-fit']});}
})();
