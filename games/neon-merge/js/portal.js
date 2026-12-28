/* NEON MERGE — portal SDK adapter (CrazyGames SDK v3 / Poki SDK v2 / standalone).
   The standalone builds (itch.io, GitHub Pages) load no SDK script, so `kind` is
   'none' and every method is a harmless no-op that calls back immediately.
   Portal builds (`dist-crazygames.zip`, `dist-poki.zip`) load the vendor SDK script
   in <head>; this adapter wires the required lifecycle events and video ads.

   API (window.NeonPortal):
     kind                     'crazygames' | 'poki' | 'none'
     active                   true once the vendor SDK is initialized and usable
     init(handlers)           Promise<boolean> — handlers: onAdStart, onAdEnd, onMuteAudio
     loadingFinished()        gameLoadingFinished / loadingStop (call once when booted)
     gameplayStart() / gameplayStop()   deduplicated, never fired while an ad is busy
     happytime()              CrazyGames only (notable moment, e.g. new record)
     adAvailable() / isBusy()
     breakOnResume(done)      Poki: commercialBreak before resuming; CG: immediate
     requestMidgame(done)     midgame / commercialBreak video ad
     requestRewarded(done)    rewarded video, done(true) only when the ad was watched
     log                      event trace for tests/debug
*/
(function (global) {
  'use strict';

  var cg = null, poki = null, kind = 'none';
  try {
    if (global.CrazyGames && global.CrazyGames.SDK) { cg = global.CrazyGames.SDK; kind = 'crazygames'; }
    else if (global.PokiSDK) { poki = global.PokiSDK; kind = 'poki'; }
  } catch (e) { cg = null; poki = null; kind = 'none'; }

  var H = {};
  var active = false;
  var environment = kind === 'none' ? 'none' : 'uninitialized';
  var playing = false;
  var busy = false;
  var loadingStarted = false;
  var loadingReported = false;
  var log = [];

  function note(ev, data) {
    log.push({ t: Date.now(), ev: ev, data: data === undefined ? null : data });
    if (log.length > 200) log.shift();
  }

  function overlay(show) {
    var el = document.getElementById('ad-overlay');
    if (!el) return;
    el.classList.toggle('hidden', !show);
    el.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function callAdStart() {
    note('adStarted');
    try { if (typeof H.onAdStart === 'function') H.onAdStart(); } catch (e) { /* ignore */ }
  }

  function callAdEnd() {
    try { if (typeof H.onAdEnd === 'function') H.onAdEnd(); } catch (e) { /* ignore */ }
  }

  function setBusy(on) {
    busy = !!on;
    overlay(busy);
  }

  // Normalize "done" callbacks: always async so callers never re-enter mid-stack.
  function defer(fn) { setTimeout(fn, 0); }

  function init(handlers) {
    H = handlers || {};
    if (kind === 'none') { environment = 'none'; active = false; return Promise.resolve(false); }

    if (kind === 'crazygames') {
      return Promise.resolve().then(function () { return cg.init(); }).then(function () {
        environment = cg.environment || 'uninitialized';
        if (environment !== 'crazygames' && environment !== 'local') {
          // 'disabled' on any other domain: reading modules throws, stay inert.
          active = false;
          note('init', environment);
          return false;
        }
        active = true;
        try { cg.game.loadingStart(); loadingStarted = true; } catch (e) { /* ignore */ }
        try {
          var settings = cg.game.settings || {};
          if (typeof H.onMuteAudio === 'function') H.onMuteAudio(!!settings.muteAudio);
          if (typeof cg.game.addSettingsChangeListener === 'function') {
            cg.game.addSettingsChangeListener(function (s) {
              if (typeof H.onMuteAudio === 'function') H.onMuteAudio(!!(s && s.muteAudio));
            });
          }
        } catch (e) { /* ignore */ }
        note('init', environment);
        return true;
      }).catch(function (e) {
        active = false; environment = 'disabled';
        note('initError', String(e && e.message || e));
        return false;
      });
    }

    // Poki
    return Promise.resolve().then(function () { return poki.init(); }).then(function () {
      active = true; environment = 'poki';
      note('init', 'poki');
      return true;
    }).catch(function (e) {
      active = false; environment = 'unavailable';
      note('initError', String(e && e.message || e));
      return false;
    });
  }

  function loadingFinished() {
    if (!active || loadingReported) return;
    loadingReported = true;
    note('loadingFinished');
    try {
      if (kind === 'crazygames') {
        if (loadingStarted) cg.game.loadingStop();
      } else if (kind === 'poki') {
        poki.gameLoadingFinished();
      }
    } catch (e) { /* ignore */ }
  }

  function gameplayStart() {
    if (!active || playing || busy) return;
    playing = true;
    note('gameplayStart');
    try {
      if (kind === 'crazygames') cg.game.gameplayStart();
      else if (kind === 'poki') poki.gameplayStart();
    } catch (e) { /* ignore */ }
  }

  function gameplayStop() {
    if (!active || !playing) return;
    playing = false;
    note('gameplayStop');
    try {
      if (kind === 'crazygames') cg.game.gameplayStop();
      else if (kind === 'poki') poki.gameplayStop();
    } catch (e) { /* ignore */ }
  }

  function happytime() {
    if (!active || kind !== 'crazygames') return;
    note('happytime');
    try { cg.game.happytime(); } catch (e) { /* ignore */ }
  }

  function adAvailable() { return !!active; }
  function isBusy() { return busy; }

  function requestMidgame(done) {
    done = typeof done === 'function' ? done : function () {};
    if (!active) { done(false); return; }
    if (busy) { done(false); return; }

    setBusy(true);
    note('requestAd', 'midgame');
    var finished = false;
    function finish(ok) {
      if (finished) return;
      finished = true;
      setBusy(false);
      callAdEnd();
      note('adFinished', 'midgame');
      done(!!ok);
    }

    if (kind === 'crazygames') {
      try {
        cg.ad.requestAd('midgame', {
          adStarted: function () { callAdStart(); },
          adFinished: function () { finish(true); },
          adError: function (err) { note('adError', err && err.code || 'other'); finish(false); }
        });
      } catch (e) { note('adException'); defer(function () { finish(false); }); }
    } else if (kind === 'poki') {
      try {
        var p = poki.commercialBreak(function () { callAdStart(); });
        if (p && typeof p.then === 'function') {
          p.then(function () { finish(true); }, function () { note('adError', 'commercialBreak'); finish(false); });
        } else {
          defer(function () { finish(true); });
        }
      } catch (e) { note('adException'); defer(function () { finish(false); }); }
    } else {
      defer(function () { finish(false); });
    }
  }

  function requestRewarded(done) {
    done = typeof done === 'function' ? done : function () {};
    if (!active) { done(false); return; }
    if (busy) { done(false); return; }

    setBusy(true);
    note('requestAd', 'rewarded');
    var finished = false;
    function finish(rewarded) {
      if (finished) return;
      finished = true;
      setBusy(false);
      callAdEnd();
      note('adFinished', 'rewarded');
      done(!!rewarded);
    }

    if (kind === 'crazygames') {
      try {
        cg.ad.requestAd('rewarded', {
          adStarted: function () { callAdStart(); },
          adFinished: function () { finish(true); },
          adError: function (err) { note('adError', err && err.code || 'other'); finish(false); }
        });
      } catch (e) { note('adException'); defer(function () { finish(false); }); }
    } else if (kind === 'poki') {
      try {
        var p = poki.rewardedBreak(function () { callAdStart(); });
        if (p && typeof p.then === 'function') {
          p.then(function (success) { finish(!!success); }, function () { note('adError', 'rewardedBreak'); finish(false); });
        } else {
          defer(function () { finish(false); });
        }
      } catch (e) { note('adException'); defer(function () { finish(false); }); }
    } else {
      defer(function () { finish(false); });
    }
  }

  function breakOnResume(done) {
    done = typeof done === 'function' ? done : function () {};
    // Poki: commercialBreak before every return to gameplay (pause -> resume).
    // CrazyGames: midgame ads are only requested at natural breaks (game over), not on resume.
    if (kind === 'poki' && active) { requestMidgame(done); return; }
    done(true);
  }

  global.NeonPortal = {
    kind: kind,
    get environment() { return environment; },
    get active() { return active; },
    get log() { return log.slice(); },
    init: init,
    loadingFinished: loadingFinished,
    gameplayStart: gameplayStart,
    gameplayStop: gameplayStop,
    happytime: happytime,
    adAvailable: adAvailable,
    isBusy: isBusy,
    requestMidgame: requestMidgame,
    requestRewarded: requestRewarded,
    breakOnResume: breakOnResume
  };
})(window);
