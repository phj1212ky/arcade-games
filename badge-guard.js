/* JoyDrop — Netlify free-plan HUD/badge guard.
   2026-12-28: Netlify appends a trailing <script src="/.netlify/scripts/hud?variant=public"
   data-nf-variant="public" ...> to published pages; on the free tier that script mounts a fixed
   iframe (#nl-badge-frame, title "Powered by Netlify") in the bottom-right corner (z-index
   2147483645) that covers the games on phones. This guard removes the injected tag and any
   badge/hud frame the moment they appear; style.css / games/arcade-bar.css hide them as a
   CSS fallback (display:none !important). */
(function () {
  'use strict';
  var SEL = '#nl-badge-frame,#nl-hud-frame,iframe[title*="Netlify" i],iframe[title*="Powered by" i],script[data-nf-variant],script[src*="/.netlify/scripts/hud"]';
  function kill(node) {
    try { if (node && node.parentNode) node.parentNode.removeChild(node); } catch (e) {}
  }
  function sweep(root) {
    try {
      if (!root || !root.querySelectorAll) return;
      var hits = root.querySelectorAll(SEL);
      for (var i = 0; i < hits.length; i++) kill(hits[i]);
    } catch (e) {}
  }
  function isTarget(node) {
    try {
      if (!node || node.nodeType !== 1) return false;
      if (node.matches && node.matches(SEL)) return true;
      if (node.querySelector && node.querySelector(SEL)) return false; // containers are swept separately
      return false;
    } catch (e) { return false; }
  }
  var obs = null;
  function start() {
    if (obs || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var n = m.addedNodes[j];
            if (n && n.nodeType === 1) {
              if (isTarget(n)) { kill(n); continue; }
              sweep(n);
            }
          }
        } else if (m.type === 'attributes') {
          if (m.target && isTarget(m.target)) kill(m.target);
        }
      }
    });
    try {
      obs.observe(document.documentElement || document, { childList: true, subtree: true, attributes: true, attributeFilter: ['id', 'title', 'src'] });
    } catch (e) {}
  }
  function boot() {
    start();
    sweep(document);
    var delays = [0, 120, 400, 1000, 2500, 5000];
    for (var i = 0; i < delays.length; i++) {
      (function (d) { setTimeout(function () { sweep(document); }, d); })(delays[i]);
    }
  }
  start();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () { sweep(document); });
})();
