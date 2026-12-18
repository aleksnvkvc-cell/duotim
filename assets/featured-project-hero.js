(() => {
  const works = document.querySelector('.fph-works');
  if (!works) return;
  const panels = [...works.querySelectorAll('.fph-panel')];
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const delay = 6000;
  let active = 0;
  let timer;
  let visible = false;
  let hovered = false;

  function preload(index) {
    const image=panels[index].querySelector('img');
    if(image.dataset.workSrc){image.src=image.dataset.workSrc;delete image.dataset.workSrc;}
    return image;
  }

  function show(index) {
    preload(index);
    panels[active].inert = true;
    panels[index].inert = false;
    active = index;
    works.querySelectorAll('[data-work-index]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.workIndex)===active)));
  }

  works.querySelectorAll('[data-work-index]').forEach(button=>button.addEventListener('click',()=>{
    show(Number(button.dataset.workIndex));
    schedule();
  }));

  function canRotate() {
    return visible && !document.hidden && !hovered &&
      !works.matches(':focus-within') && !preference.matches;
  }

  function schedule() {
    window.clearTimeout(timer);
    if (!canRotate()) return;
    preload((active+1)%panels.length);
    timer = window.setTimeout(() => {
      if (!canRotate()) return;
      for (let offset = 1; offset < panels.length; offset++) {
        const next = (active + offset) % panels.length;
        const image = panels[next].querySelector('img');
        if (image.complete && image.naturalWidth) {
          show(next);
          break;
        }
      }
      schedule();
    }, delay);
  }

  works.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') {
      hovered = true;
      schedule();
    }
  });
  works.addEventListener('pointerleave', () => {
    hovered = false;
    schedule();
  });
  works.addEventListener('focusin', schedule);
  works.addEventListener('focusout', () => window.setTimeout(schedule, 0));
  document.addEventListener('visibilitychange', schedule);
  preference.addEventListener('change', () => {
    if (preference.matches) show(0);
    schedule();
  });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  observer.observe(works.querySelector('.fph-panels'));

  // Preserve the existing optional introduction animation.
  let introDisabled = preference.matches;
  try {
    introDisabled ||= localStorage.getItem('duotim-motion') === 'off';
  } catch {}
  if (introDisabled) return;

  // The small optional fade uses the browser instead of downloading GSAP.
  const nodes = document.querySelectorAll('.fph-header > div');
  const animations = [];
  if (!document.hidden && window.scrollY < 24) {
    nodes.forEach((node,index) => {
      if (typeof node.animate !== 'function') return;
      animations.push(node.animate([{opacity:.86},{opacity:1}], {
        duration:420,delay:index*65,easing:'cubic-bezier(.2,.7,.3,1)'
      }));
    });
  }
  preference.addEventListener('change', event => {
    if (event.matches) animations.forEach(animation => animation.cancel());
  });
})();
