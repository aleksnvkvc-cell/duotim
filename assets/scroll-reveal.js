(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;

  const sections = document.querySelectorAll('main.cinema-home .cinema-scene');
  const profiles = document.querySelector('#scena-profili .profiles');
  const cards = profiles ? profiles.querySelectorAll('.profile') : [];
  const photos = document.querySelectorAll('#scena-radovi .work-carousel img.offer-photo');

  function reveal(element) {
    element.classList.remove('duo-pending');
    element.classList.add('duo-visible');
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.15) return;
      if (entry.target === profiles) cards.forEach(reveal);
      else reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  sections.forEach(section => {
    section.classList.add('duo-reveal-section', 'duo-pending');
    observer.observe(section);
  });

  cards.forEach((card, index) => {
    card.classList.add('duo-reveal-card', 'duo-pending');
    card.style.setProperty('--reveal-delay', `${index * 100}ms`);
  });

  if (profiles) observer.observe(profiles);

  photos.forEach(photo => {
    photo.classList.add('duo-reveal-photo');
    observer.observe(photo);
  });

  reducedMotion.addEventListener('change', event => {
    if (event.matches) {
      observer.disconnect();
      document.querySelectorAll('.duo-pending').forEach(reveal);
      document.querySelectorAll('.duo-reveal-photo.duo-visible').forEach(photo => photo.classList.remove('duo-visible'));
    }
  });
})();
