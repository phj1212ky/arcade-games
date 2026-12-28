/* JoyDrop — KO/EN language switch (hub + game pages).
   - Manual choice is stored in localStorage['joydrop.lang'].
   - With no stored choice, browser language decides: ko* → KO, anything else → EN.
   - Static markup switches via attributes:
       data-en="English text"            (textContent)
       data-en-html="<b>English</b>"     (innerHTML)
       data-en-aria-label / data-en-title / data-en-placeholder / data-en-alt / data-en-content
   - Toggle buttons: elements with [data-lang-set="ko" | "en"].
   - API: window.JoyDropLang = { get, set, toggle, t, isEn, apply, onChange, KEY }.
   - Emits document event 'joydrop:langchange' { detail: { lang } }. */
(function () {
  'use strict';
  var KEY = 'joydrop.lang';
  var doc = document;
  var root = doc.documentElement;
  var current = 'ko';
  var listeners = [];
  var koText = new WeakMap();
  var koHtml = new WeakMap();
  var koAttrs = new WeakMap();
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'content'];
  var hasOwn = Object.prototype.hasOwnProperty;

  function stored() {
    try {
      var v = localStorage.getItem(KEY);
      return (v === 'ko' || v === 'en') ? v : null;
    } catch (e) { return null; }
  }

  function detect() {
    var s = stored();
    if (s) return s;
    var nav = '';
    try {
      if (navigator.languages && navigator.languages.length) nav = navigator.languages[0];
      else nav = navigator.language || navigator.userLanguage || '';
    } catch (e) { /* ignore */ }
    return String(nav || '').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';
  }

  function isGamePage() {
    return typeof location !== 'undefined' && /\/games\//.test(location.pathname || '');
  }

  function apply() {
    var en = current === 'en';
    var i, el, list, attr, saved, val;
    list = doc.querySelectorAll('[data-en]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (!koText.has(el)) koText.set(el, el.textContent);
      el.textContent = en ? el.getAttribute('data-en') : koText.get(el);
    }
    list = doc.querySelectorAll('[data-en-html]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (!koHtml.has(el)) koHtml.set(el, el.innerHTML);
      el.innerHTML = en ? el.getAttribute('data-en-html') : koHtml.get(el);
    }
    for (var a = 0; a < ATTRS.length; a++) {
      attr = ATTRS[a];
      list = doc.querySelectorAll('[data-en-' + attr + ']');
      for (i = 0; i < list.length; i++) {
        el = list[i];
        saved = koAttrs.get(el);
        if (!saved) { saved = {}; koAttrs.set(el, saved); }
        if (!hasOwn.call(saved, attr)) saved[attr] = el.getAttribute(attr);
        val = en ? el.getAttribute('data-en-' + attr) : saved[attr];
        if (val === null || val === undefined) el.removeAttribute(attr);
        else el.setAttribute(attr, val);
      }
    }
    list = doc.querySelectorAll('[data-lang-set]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      var on = el.getAttribute('data-lang-set') === current;
      if (on) el.classList.add('is-on'); else el.classList.remove('is-on');
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    root.setAttribute('data-jd-lang', current);
    /* game pages keep their own <html lang> managed by the in-game i18n */
    if (!isGamePage()) root.setAttribute('lang', current);
  }

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](current); } catch (e) { /* ignore listener errors */ }
    }
    try {
      doc.dispatchEvent(new CustomEvent('joydrop:langchange', { detail: { lang: current } }));
    } catch (e) { /* old browsers */ }
  }

  function set(lang, opts) {
    current = (lang === 'en') ? 'en' : 'ko';
    if (!opts || opts.persist !== false) {
      try { localStorage.setItem(KEY, current); } catch (e) { /* private mode */ }
    }
    apply();
    notify();
    return current;
  }

  current = detect();

  doc.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-lang-set]') : null;
    if (!b) return;
    e.preventDefault();
    set(b.getAttribute('data-lang-set'));
  });

  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    current = detect();
    apply();
    notify();
  });

  function boot() { apply(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.JoyDropLang = {
    KEY: KEY,
    get: function () { return current; },
    set: set,
    toggle: function () { return set(current === 'en' ? 'ko' : 'en'); },
    t: function (ko, en) { return current === 'en' ? en : ko; },
    isEn: function () { return current === 'en'; },
    apply: apply,
    onChange: function (fn) {
      if (typeof fn !== 'function') return function () {};
      listeners.push(fn);
      return function () {
        var i = listeners.indexOf(fn);
        if (i >= 0) listeners.splice(i, 1);
      };
    }
  };
})();
