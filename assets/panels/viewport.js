(()=>{'use strict';
 const root=document.documentElement, main=document.querySelector('main[data-screen-layout]');
 if(!main||main.classList.contains('arch-home'))return;
 const header=document.querySelector('body > header'), records=[];
 let frame=0, last='', started=false;
 const watched=new WeakSet();
 const galleryObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const image=entry.target;if(image.dataset.gallerySrc){image.src=image.dataset.gallerySrc;delete image.dataset.gallerySrc;}
   galleryObserver.unobserve(image);
  }
 },{rootMargin:'200px 0px'}):null;
 function watchGallery(){
  main.querySelectorAll('img[data-gallery-src]').forEach(image=>{
   if(watched.has(image))return;watched.add(image);
   if(galleryObserver)galleryObserver.observe(image);else{image.src=image.dataset.gallerySrc;delete image.dataset.gallerySrc;}
  });
 }
 function budget(){
  const height=Math.ceil(header?.getBoundingClientRect().height||0);
  const sticky=header&&getComputedStyle(header).position==='sticky';
  const offset=sticky?height:0;
  root.style.setProperty('--screen-header',offset+'px');
  root.style.setProperty('--section-screen','calc(100svh - '+offset+'px)');
  return Math.max(0,document.documentElement.clientHeight-offset);
 }
 function collect(){
  for(const section of main.querySelectorAll('section:not([hidden])')){
   if(section.closest('[hidden]'))continue;
   if(section.classList.contains('catalog-group')||section.parentElement===main)section.classList.add('screen-stage');
   const host=section.querySelector(':scope > .wrap > [data-screen-collection],:scope > .wrap > .catalog-grid,:scope > .catalog-grid,:scope > .wrap > .profile-compare-grid,:scope > .wrap > .screen-flow');
   if(!host||host.children.length<2)continue;
   let wrap=section.querySelector(':scope > .wrap');
   if(!wrap){wrap=document.createElement('div');wrap.className='wrap';wrap.append(...section.childNodes);section.append(wrap);}
   const heading=wrap.querySelector(':scope > :is(h2,h3)');
   const items=[...host.children].filter(el=>!el.hidden);
   if(items.length<2)continue;
   // Preserve the original anchors, links, cards and event listeners. Only the
   // outer display frames and continuation headings are new DOM nodes.
   const first=document.createElement('div');first.className='screen-stage viewport-panel';
   section.classList.remove('screen-stage');section.classList.add('viewport-stack');
   first.append(wrap);section.append(first);
   records.push({section,host,wrap,first,heading,items,extra:[]});
   if(host.classList.contains('gallery'))host.querySelectorAll('img').forEach(img=>{
    const w=Number(img.getAttribute('width')),h=Number(img.getAttribute('height'));
    if(w&&h)img.style.aspectRatio=w+' / '+h;
   });
  }
 }
 function nextPanel(record){
  const panel=document.createElement('div');panel.className='screen-stage viewport-panel';
  const wrap=record.wrap.cloneNode(false);wrap.removeAttribute('id');
  if(record.heading){
   const heading=record.heading.cloneNode(true);heading.removeAttribute('id');
   heading.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
   wrap.append(heading);
  }
  const host=record.host.cloneNode(false);host.removeAttribute('id');
  wrap.append(host);panel.append(wrap);record.section.append(panel);record.extra.push(panel);
  return {panel,host};
 }
 function rebuild(record,available){
  const {first,host,items,extra}=record;
  // Move existing nodes, not clones, to retain accessibility and lightbox order.
  items.forEach(item=>host.append(item));
  extra.splice(0).forEach(panel=>panel.remove());
  items.forEach(item=>item.remove());
  let panel=first, target=host, cursor=0;
  const fits=()=>panel.getBoundingClientRect().height<=available+1&&panel.scrollHeight<=available+1;
  while(cursor<items.length){
   const item=items[cursor];target.append(item);
   if(target.children.length>1&&!fits()){
    target.removeChild(item);({panel,host:target}=nextPanel(record));target.append(item);
   }
   cursor++;
  }
 }
 function hash(){
  if(!location.hash||location.hash==='#')return;
  try{const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(el)el.scrollIntoView({block:'start',behavior:'instant'});}catch{}
 }
 function refresh(){
  frame=0;
  const available=budget(), key=innerWidth+'x'+available;
  if(key===last)return;last=key;
  const focused=document.activeElement;
  for(const record of records)rebuild(record,available);
  if(focused&&focused!==document.body&&focused.isConnected&&document.activeElement!==focused)focused.focus({preventScroll:true});
  watchGallery();root.dataset.screenFit='ready';
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(refresh);}
 function start(){
  if(started)return;started=true;root.classList.add('screen-ready');budget();collect();refresh();hash();
  if('ResizeObserver' in window&&header)new ResizeObserver(schedule).observe(header);
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('hashchange',hash);
 }
 const sheet=document.querySelector('link[href*="-fast.min.css"]');
 const styles=(!sheet||sheet.media==='all')?Promise.resolve():new Promise(resolve=>{sheet.addEventListener('load',resolve,{once:true});sheet.addEventListener('error',resolve,{once:true});});
 styles.then(()=>document.fonts?document.fonts.ready:undefined).then(start);
})();
