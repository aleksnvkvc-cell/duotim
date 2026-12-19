(()=>{'use strict';
 const root=document.documentElement;
 if(!document.querySelector('main[data-screen-layout]'))return;
 const controllers=[],observed=[];const measured=new WeakMap();let busy=false,pending=false,initial=true,frame=0,sequence=0;
 const watchedGallery=new WeakSet();
 const galleryObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  entries.forEach(entry=>{const image=entry.target;if(entry.isIntersecting&&!image.closest('.screen-off')){image.src=image.dataset.gallerySrc;delete image.dataset.gallerySrc;galleryObserver.unobserve(image);}});
 },{rootMargin:'200px 0px'}):null;
 function watchGallery(){document.querySelectorAll('img[data-gallery-src]').forEach(image=>{if(watchedGallery.has(image))return;watchedGallery.add(image);if(galleryObserver)galleryObserver.observe(image);else{image.src=image.dataset.gallerySrc;delete image.dataset.gallerySrc;}});}
 const activeItems=host=>[...host.children].filter(el=>!el.hidden&&el.style.display!=='none');
 const fits=stage=>{
  const style=getComputedStyle(stage);
  const frame=parseFloat(style.maxHeight)||(innerHeight-parseFloat(root.style.getPropertyValue('--screen-header')||'80'));
  const wrap=stage.querySelector(':scope > .wrap');if(!wrap)return stage.scrollHeight<=frame+2;
  const space=frame-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  return Math.max(wrap.getBoundingClientRect().height,wrap.scrollHeight)<=space-8;
 };
 function controller(host){
  const stage=host.closest('.screen-stage');if(!stage)return;
  if(!host.id)host.id='screen-collection-'+(++sequence);
  const label=stage.querySelector('h2,h3')?.textContent.trim()||'Sadržaj';
  const nav=document.createElement('nav');nav.className='screen-pagination';nav.setAttribute('aria-label','Stranice: '+label);nav.hidden=true;
  const prev=document.createElement('button'),next=document.createElement('button'),status=document.createElement('output');
  prev.type=next.type='button';prev.textContent='← Nazad';next.textContent='Dalje →';
  prev.setAttribute('aria-label','Nazad: '+label);next.setAttribute('aria-label','Dalje: '+label);
  prev.setAttribute('aria-controls',host.id);next.setAttribute('aria-controls',host.id);status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
  nav.append(prev,status,next);host.after(nav);
  let items=[],pages=[],page=0;
  function show(group){const keep=new Set(group);items.forEach(el=>el.classList.toggle('screen-off',!keep.has(el)));}
  function render(index){
   page=Math.max(0,Math.min(index,pages.length-1));show(pages[page]||[]);
   status.textContent=(page+1)+' / '+Math.max(1,pages.length);prev.disabled=page===0;next.disabled=page>=pages.length-1;
   if(document.activeElement===next&&next.disabled&&!prev.disabled)prev.focus({preventScroll:true});else if(document.activeElement===prev&&prev.disabled&&!next.disabled)next.focus({preventScroll:true});
   nav.hidden=pages.length<2;host.dataset.screenPage=String(page+1);host.dataset.screenPages=String(pages.length);
  }
  function rebuild(){
   if(stage.hidden||stage.closest('[hidden]'))return;
   const focused=items.find(el=>el.contains(document.activeElement)),remember=focused||pages[page]?.[0];
   [...host.children].forEach(el=>el.classList.remove('screen-off'));items=activeItems(host);nav.hidden=true;
   if(!items.length){pages=[[]];render(0);return;}
   if(fits(stage)){pages=[items.slice()];render(0);return;}
   nav.hidden=false;pages=[];
   for(let start=0;start<items.length;){
    let lo=1,hi=items.length-start,best=1;
    while(lo<=hi){const count=Math.floor((lo+hi)/2);show(items.slice(start,start+count));if(fits(stage)){best=count;lo=count+1;}else hi=count-1;}
    pages.push(items.slice(start,start+best));start+=best;
   }
   const target=remember?pages.findIndex(group=>group.includes(remember)):-1;render(target<0?Math.min(page,pages.length-1):target);
  }
  prev.addEventListener('click',()=>render(page-1));next.addEventListener('click',()=>render(page+1));
  const api={host,stage,rebuild,reveal(el){const index=pages.findIndex(group=>group.some(item=>item===el||item.contains(el)));if(index>=0)render(index);}};
  controllers.push(api);return api;
 }
 function refresh(){
  if(busy){pending=true;return;}busy=true;
  const header=document.querySelector('body > header');const headHeight=Math.ceil(header?.getBoundingClientRect().height||0);const headerValue=headHeight+'px',screenValue=`calc(100svh - ${headHeight}px)`;if(root.style.getPropertyValue('--screen-header')!==headerValue)root.style.setProperty('--screen-header',headerValue);if(root.style.getPropertyValue('--section-screen')!==screenValue)root.style.setProperty('--section-screen',screenValue);
  const review=document.getElementById('pregled-stavki'),list=document.getElementById('kList');if(review&&list)review.hidden=!list.children.length;
  const count=document.getElementById('pripremljene-stavke');if(count&&list)count.textContent=list.children.length?'Pripremljeno stavki: '+list.children.length+'.':'';const reviewLink=document.querySelector('#konf a[href="#pregled-stavki"]');if(reviewLink&&list)reviewLink.hidden=!list.children.length;
  let index=0;
  function step(){
   if(index<controllers.length){controllers[index++].rebuild();requestAnimationFrame(step);return;}
   observed.forEach(el=>{const box=el.getBoundingClientRect();measured.set(el,{width:box.width,height:box.height});});
   root.dataset.screenFit='ready';watchGallery();busy=false;
   if(initial){initial=false;hash();}
   if(pending){pending=false;schedule();}
  }
  step();
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh);}
 function reveal(el,scroll=false){controllers.forEach(api=>{if(api.host.contains(el))api.reveal(el);});if(scroll)el.closest('.screen-stage')?.scrollIntoView({block:'start',behavior:'instant'});}
 function hash(){if(location.hash.length<2)return;const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(el)reveal(el,true);}
 function start(){
  root.classList.add('screen-ready');
  document.querySelectorAll('[data-screen-collection] img').forEach(image=>{const w=+image.getAttribute('width'),h=+image.getAttribute('height');if(w&&h)image.style.aspectRatio=w+' / '+h;else image.addEventListener('load',schedule,{once:true});});
  document.querySelectorAll('[data-screen-collection]').forEach(controller);
  refresh();
  const sizes=new ResizeObserver(entries=>{let changed=false;entries.forEach(entry=>{const box=entry.target.getBoundingClientRect(),old=measured.get(entry.target);if(old&&(Math.abs(old.width-box.width)>1||Math.abs(old.height-box.height)>1))changed=true;measured.set(entry.target,{width:box.width,height:box.height});});if(changed)schedule();});document.querySelectorAll('.screen-stage > .wrap,body > header').forEach(el=>{observed.push(el);const box=el.getBoundingClientRect();measured.set(el,{width:box.width,height:box.height});sizes.observe(el);});
  window.addEventListener('resize',schedule);window.addEventListener('hashchange',hash);
  document.querySelectorAll('.faq details').forEach(el=>el.addEventListener('toggle',schedule));
  const config=document.querySelector('#konf .konf-body'),list=document.getElementById('kList');
  [config,list].filter(Boolean).forEach(host=>new MutationObserver(records=>{
   if(records.some(record=>!record.target.closest?.('.konf-draw')))schedule();
  }).observe(host,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']}));
  document.addEventListener('click',event=>{
   const button=event.target.closest('#kList button');if(button?.textContent.trim()==='Izmeni')setTimeout(()=>{const width=document.getElementById('kW');reveal(width,true);width.focus({preventScroll:true});},0);
  });
  document.addEventListener('focusin',event=>reveal(event.target));
  document.getElementById('kAdd')?.addEventListener('click',()=>requestAnimationFrame(()=>document.getElementById('upit')?.scrollIntoView({block:'start',behavior:'instant'})));
 }
 // Wait for real font metrics; first-screen layout already comes from inline CSS.
 function ready(){
  const sheet=document.querySelector('link[href*="-fast.min.css"]');
  const styles=(!sheet||sheet.media==='all')?Promise.resolve():new Promise(resolve=>{sheet.addEventListener('load',resolve,{once:true});sheet.addEventListener('error',resolve,{once:true});});
  styles.then(()=>document.fonts?document.fonts.ready:undefined).then(start);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
