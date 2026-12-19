(function () {
  'use strict';
  // Visitor's device time: day 07:00–18:59, night 19:00–06:59.
  function updateMapTheme() {
    var hour = new Date().getHours();
    document.documentElement.setAttribute('data-map-theme', hour >= 7 && hour < 19 ? 'day' : 'night');
  }
  // Keep the third-party map idle until its frame is actually visible.
  const frames=document.querySelectorAll('iframe[data-map-src]');
  if(frames.length){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.intersectionRatio<.99)return;
      const frame=entry.target;observer.unobserve(frame);
      frame.addEventListener('load',()=>{frame.style.visibility='';},{once:true});
      frame.src=frame.dataset.mapSrc;delete frame.dataset.mapSrc;
    }),{threshold:[.99]});
    frames.forEach(frame=>{frame.style.visibility='hidden';observer.observe(frame);});
  }
  updateMapTheme();
  window.setInterval(updateMapTheme, 60000);
  window.addEventListener('pageshow', updateMapTheme);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) updateMapTheme();
  });
}());
