(()=>{
  const tabs=document.querySelector('.fph-tabs');
  const buttons=[...tabs.querySelectorAll('button')];
  const panels=[...document.querySelectorAll('.fph-panel')];
  const toggle=document.getElementById('motion-toggle');
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const introNodes=[...document.querySelectorAll('.fph-header > div, .identity img')];
  let active=-1, engine=null, enabled=false, userDisabled=false;
  try{userDisabled=localStorage.getItem('duotim-motion')==='off';}catch(_){}
  let introTween=null, panelTween=null;
  function resetMotion(){
    if(introTween){introTween.revert();introTween=null;}
    if(panelTween){panelTween.revert();panelTween=null;}
  }
  function updateMotion(){
    enabled=Boolean(engine)&&!preference.matches&&!userDisabled;
    if(!enabled)resetMotion();
    toggle.hidden=!engine;
    toggle.disabled=preference.matches;
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.textContent=enabled?'Animacije: uključene':'Animacije: isključene';
    toggle.title=preference.matches?'Poštujemo podešavanje uređaja za smanjeno kretanje.':'';
  }
  toggle.addEventListener('click',()=>{userDisabled=enabled;try{localStorage.setItem('duotim-motion',userDisabled?'off':'on');}catch(_){}updateMotion();});
  if(preference.addEventListener)preference.addEventListener('change',updateMotion);
  else preference.addListener(updateMotion);
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Izaberite izvedeni rad');tabs.setAttribute('aria-orientation','horizontal');
  buttons.forEach((b,i)=>{
    b.setAttribute('role','tab');b.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');panels[i].setAttribute('aria-labelledby',b.id);panels[i].tabIndex=0;
    b.addEventListener('click',()=>select(i));
    b.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;let n;
      if(e.key==='ArrowRight')n=(i+1)%buttons.length;
      else if(e.key==='ArrowLeft')n=(i+buttons.length-1)%buttons.length;
      else if(e.key==='Home')n=0;else if(e.key==='End')n=buttons.length-1;else return;
      e.preventDefault();select(n);buttons[n].focus();
    });
  });
  function select(index){
    if(active===index)return;
    if(panelTween){panelTween.revert();panelTween=null;}
    buttons.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;panels[i].hidden=i!==index;});
    const wasSelected=active>=0;active=index;
    if(wasSelected&&enabled){
      // Change selection immediately; GSAP only decorates the newly visible panel.
      const targets=panels[index].querySelectorAll('.fph-visual,.fph-info');
      panelTween=engine.fromTo(targets,{opacity:.72,y:7},{opacity:1,y:0,duration:.32,stagger:.045,ease:'power2.out',overwrite:'auto',clearProps:'opacity,transform'});
    }
  }
  select(0);tabs.hidden=false;
  // Load the core asynchronously. If the CDN fails, tab navigation still works.
  const started=performance.now();
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js';
  script.async=true;
  script.addEventListener('load',()=>{
    if(!window.gsap)return;engine=window.gsap;updateMotion();
    // Avoid a late entrance effect if the page is already being read.
    if(enabled&&performance.now()-started<1100&&window.scrollY<24&&!document.hidden){
      introTween=engine.fromTo(introNodes,{opacity:.86,y:8},{opacity:1,y:0,duration:.42,stagger:.065,ease:'power2.out',clearProps:'opacity,transform'});
    }
  });
  document.head.appendChild(script);
})();
