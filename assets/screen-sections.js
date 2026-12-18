(()=>{'use strict';
const root=document.documentElement;
const header=document.querySelector('body > header');
const identity=document.querySelector('.arch-home > .identity');
const topbar=document.querySelector('body > .topbar');
const height=el=>el?el.getBoundingClientRect().height:0;
const set=(name,value)=>{if(root.style.getPropertyValue(name)!==value)root.style.setProperty(name,value);};
function resize(){
 const nav=Math.ceil(height(header));
 const hero=document.querySelector('.fph-header');
 const heroTop=hero?Math.ceil(hero.getBoundingClientRect().top+scrollY):Math.ceil(nav+height(identity)+height(topbar));
 set('--section-screen',`calc(100svh - ${nav}px)`);
 set('--hero-screen',`calc(100svh - ${heroTop}px)`);
}
resize();
const observer=new ResizeObserver(resize);
[header,identity,topbar].filter(Boolean).forEach(el=>observer.observe(el));
})();
