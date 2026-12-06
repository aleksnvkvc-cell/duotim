(function () {
  'use strict';
  // Visitor's device time: day 07:00–18:59, night 19:00–06:59.
  function updateMapTheme() {
    var hour = new Date().getHours();
    document.documentElement.setAttribute('data-map-theme', hour >= 7 && hour < 19 ? 'day' : 'night');
  }
  updateMapTheme();
  window.setInterval(updateMapTheme, 60000);
  window.addEventListener('pageshow', updateMapTheme);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) updateMapTheme();
  });
}());
