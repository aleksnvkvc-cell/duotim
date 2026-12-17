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

  function show(index) {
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

  const started = performance.now();
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js';
  script.async = true;
  script.addEventListener('load', () => {
    if (!window.gsap || preference.matches || performance.now() - started >= 1100 ||
        window.scrollY >= 24 || document.hidden) return;
    const nodes = document.querySelectorAll('.fph-header > div, .identity img');
    const intro = window.gsap.fromTo(nodes, { opacity: .86 }, {
      opacity: 1, duration: .42, stagger: .065, ease: 'power2.out',
      clearProps: 'opacity,transform'
    });
    preference.addEventListener('change', event => {
      if (event.matches) intro.revert();
    }, { once: true });
  });
  document.head.appendChild(script);
})();
