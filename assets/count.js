/* JoyDrop — count direct game plays once per browser session (first input).
   Hub clicks are counted by index.html, and recommendation clicks by next-game.js. */
(function () {
  'use strict';
  var parts = location.pathname.split('/').filter(Boolean);
  var i = parts.indexOf('games');
  var slug = i >= 0 ? parts[i + 1] : '';
  if (!slug) return;
  var sent = false;
  function firstInput() {
    if (sent) return;
    sent = true;
    try {
      if (sessionStorage.getItem('jd.cnt.' + slug)) return;
      sessionStorage.setItem('jd.cnt.' + slug, 'play');
    } catch (e) { /* private mode */ }
    if (/bot|crawl|spider|preview/i.test(navigator.userAgent || '')) return;
    if (navigator.sendBeacon) {
      try {
        navigator.sendBeacon('/api/popular', new Blob([JSON.stringify({ slug: slug, src: 'play' })], { type: 'application/json' }));
      } catch (e) { /* ignore */ }
    }
  }
  window.addEventListener('pointerdown', firstInput, { passive: true });
  window.addEventListener('keydown', firstInput);
})();
