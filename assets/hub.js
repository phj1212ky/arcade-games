/* JoyDrop hub — filters, search, sort, personal bests, global click popularity. */
(function () {
  'use strict';
  var cardsWrap = document.getElementById('game-cards');
  if (!cardsWrap) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card[data-genre]'));
  var gameCards = cards.filter(function (c) { return !c.classList.contains('card-soon'); });
  var soonCard = document.querySelector('.card-soon');
  var filters = document.querySelectorAll('.filter');
  var sorts = document.querySelectorAll('.sort');
  var searchInput = document.getElementById('game-search');
  var emptyState = document.getElementById('empty-state');
  var resultCount = document.getElementById('result-count');
  var resultHint = document.getElementById('popular-hint');
  var state = { filter: 'all', sort: 'popular', query: '' };
  var originalOrder = gameCards.slice();

  var LG = window.JoyDropLang || {
    get: function () { return 'ko'; },
    t: function (ko, en) { return ko; },
    onChange: function () { return function () {}; }
  };
  function isEn() { return LG.get() === 'en'; }
  function t(ko, en) { return LG.t(ko, en); }

  var GENRE_LABEL = {
    all: ['전체', 'All'], puzzle: ['🧩 퍼즐', '🧩 Puzzle'], shooter: ['🔫 슈팅', '🔫 Shooter'], survival: ['💥 서바이벌', '💥 Survival'],
    cooking: ['🐟 타이쿤', '🐟 Tycoon'], runner: ['🏃 러너', '🏃 Runner'], action: ['⚡ 액션', '⚡ Action'], racing: ['🏎️ 레이싱', '🏎️ Racing']
  };
  var SORT_LABEL = { pick: ['추천순', 'Picks'], popular: ['인기순', 'Popular'], new: ['신작순', 'Newest'] };
  function pick(pair) { return isEn() ? pair[1] : pair[0]; }
  var CLICKS_KEY = 'joydrop.clicks.v1';
  var POP_KEY = 'joydrop.popular.v1';
  var LOCAL_WEIGHT = 0.25;
  var clicks = loadClicks();
  var popular = null;
  var popularSource = 0;

  function loadClicks() {
    try {
      var o = JSON.parse(localStorage.getItem(CLICKS_KEY) || '{}');
      if (!o || typeof o !== 'object') return {};
      var out = {};
      Object.keys(o).forEach(function (k) { var n = Number(o[k]); if (n > 0) out[k] = n; });
      return out;
    } catch (e) { return {}; }
  }
  function saveClicks() {
    try { localStorage.setItem(CLICKS_KEY, JSON.stringify(clicks)); } catch (e) { /* ignore */ }
  }
  function globalScore(slug) {
    if (!popular || !popular.scores) return null;
    var v = Number(popular.scores[slug]);
    return Number.isFinite(v) ? v : null;
  }
  function globalCount(slug) {
    if (!popular || !popular.counts) return 0;
    var v = Number(popular.counts[slug]);
    return Number.isFinite(v) && v > 0 ? v : 0;
  }
  function scoreFor(card) {
    var slug = card.getAttribute('data-slug') || '';
    var g = globalScore(slug);
    if (g == null) g = (Number(card.getAttribute('data-base')) || 0) / 20;
    return g + (Number(clicks[slug]) || 0) * LOCAL_WEIGHT;
  }
  function gameName(slug) {
    var card = document.querySelector('.card[data-slug="' + slug + '"] h3');
    return card ? card.textContent.trim() : slug;
  }
  function updateHint() {
    if (!resultHint) return;
    if (!popular) {
      resultHint.textContent = t('많이 클릭한 게임이 위로! 카드를 누르면 바로 플레이', 'Most-clicked games rise to the top! Tap a card to play');
      return;
    }
    var total = 0;
    Object.keys(popular.counts || {}).forEach(function (k) { total += globalCount(k); });
    if (total > 0) {
      var top = '';
      var order = popular.order || [];
      for (var i = 0; i < order.length; i++) { if (globalScore(order[i]) != null) { top = order[i]; break; } }
      if (isEn()) {
        resultHint.textContent = 'Total player clicks: ' + total.toLocaleString('en-US') +
          (top ? ' · #1 this week: ' + gameName(top) : '');
      } else {
        resultHint.textContent = '전체 방문자 클릭 ' + total.toLocaleString('ko-KR') + '회 집계' +
          (top ? ' · 이번 주 1위 ' + gameName(top) : '');
      }
    } else {
      resultHint.textContent = t('전체 방문자 클릭이 인기순에 반영돼요 · 카드를 누르면 바로 플레이',
        'Clicks from all visitors shape the ranking · Tap a card to play');
    }
  }
  function updateClickLabels() {
    gameCards.forEach(function (c) {
      var slug = c.getAttribute('data-slug');
      var el = c.querySelector('[data-clicks]');
      if (el) el.textContent = String(Number(clicks[slug]) || 0);
      var badge = c.querySelector('.card-clicks');
      if (badge) {
        if (isEn()) {
          badge.title = 'Play clicks in this browser: ' + (Number(clicks[slug]) || 0) +
            ' · all visitors this week: ' + globalCount(slug);
        } else {
          badge.title = '이 브라우저에서의 플레이 클릭 수: ' + (Number(clicks[slug]) || 0) +
            '회 · 이번 주 전체 ' + globalCount(slug) + '회';
        }
      }
    });
  }
  function sendBeaconClick(slug, src) {
    if (/bot|crawl|spider|preview/i.test(navigator.userAgent || '')) return;
    if (!navigator.sendBeacon) return;
    try {
      navigator.sendBeacon('/api/popular', new Blob([JSON.stringify({ slug: slug, src: src })], { type: 'application/json' }));
    } catch (e) { /* ignore */ }
  }
  function recordClick(slug) {
    if (!slug) return;
    clicks[slug] = (Number(clicks[slug]) || 0) + 1;
    saveClicks();
    updateClickLabels();
    if (state.sort === 'popular') apply();
    var already = false;
    try {
      already = !!sessionStorage.getItem('jd.cnt.' + slug);
      if (!already) sessionStorage.setItem('jd.cnt.' + slug, 'hub');
    } catch (e) { /* private mode */ }
    if (!already) sendBeaconClick(slug, 'hub');
  }
  /* any card link click (media, title, play button) counts as a play click */
  cardsWrap.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="games/"]') : null;
    var card = a ? a.closest('.card[data-slug]') : null;
    if (card) recordClick(card.getAttribute('data-slug'));
  });
  window.addEventListener('pageshow', function () { clicks = loadClicks(); loadBests(); renderBests(); updateClickLabels(); updateHint(); apply(); });
  window.addEventListener('storage', function (e) {
    if (e.key === CLICKS_KEY) { clicks = loadClicks(); updateClickLabels(); apply(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { clicks = loadClicks(); updateClickLabels(); apply(); }
  });

  // ---- global popularity: cached localStorage → static popular.json → live /api/popular ----
  function setPopular(data, source) {
    if (!data || typeof data !== 'object' || !data.scores || typeof data.scores !== 'object') return;
    if (source < popularSource) return;
    popular = data;
    popularSource = source;
    try { localStorage.setItem(POP_KEY, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) { /* ignore */ }
    updateClickLabels();
    updateHint();
    if (state.sort === 'popular') apply();
  }
  function loadPopular() {
    try {
      var cached = JSON.parse(localStorage.getItem(POP_KEY) || 'null');
      if (cached && cached.data && Date.now() - Number(cached.ts || 0) < 10 * 60 * 1000) {
        setPopular(cached.data, 0);
      }
    } catch (e) { /* ignore */ }
    // static snapshot: cheap CDN fallback (and first paint data while the Function wakes)
    fetch('assets/popular.json', { cache: 'default' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) setPopular(d, 1); })
      .catch(function () { /* localStorage/base fallback already works */ });
    // live global click snapshot from Netlify Functions + Blobs (60s shared cache)
    fetch('/api/popular', { cache: 'default' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) setPopular(d, 2); })
      .catch(function () { /* static popular.json / localStorage fallback */ });
  }

  // static genre counts (number of playable games per category)
  var counts = { all: 0 };
  gameCards.forEach(function (c) {
    var g = c.getAttribute('data-genre');
    counts.all += 1;
    counts[g] = (counts[g] || 0) + 1;
  });
  document.querySelectorAll('.f-count').forEach(function (el) {
    var k = el.getAttribute('data-count');
    if (counts[k] != null) el.textContent = String(counts[k]);
  });

  function sortCards(mode) {
    var sorted = originalOrder.slice();
    if (mode === 'popular') {
      sorted.sort(function (a, b) {
        var d = scoreFor(b) - scoreFor(a);
        if (Math.abs(d) > 1e-9) return d;
        var p = (Number(a.dataset.pop) || 999) - (Number(b.dataset.pop) || 999);
        if (p !== 0) return p;
        return originalOrder.indexOf(a) - originalOrder.indexOf(b);
      });
    } else if (mode === 'new') {
      sorted.sort(function (a, b) { return Number(b.dataset.new) - Number(a.dataset.new); });
    }
    sorted.forEach(function (c) { cardsWrap.appendChild(c); });
    if (soonCard) cardsWrap.appendChild(soonCard);
    return sorted;
  }

  function apply() {
    var q = state.query.trim().toLowerCase();
    var order = sortCards(state.sort);
    var shown = 0;
    order.forEach(function (c) {
      var genre = c.getAttribute('data-genre');
      var inGenre = state.filter === 'all' || genre === state.filter;
      var hay = (c.getAttribute('data-search') || '') + ' ' + (c.textContent || '');
      var inQuery = !q || hay.toLowerCase().indexOf(q) >= 0;
      c.hidden = !(inGenre && inQuery);
      if (!c.hidden) shown += 1;
    });
    if (soonCard) {
      var soonMatch = (state.filter === 'all') && (!q || (soonCard.getAttribute('data-search') || '').toLowerCase().indexOf(q) >= 0);
      soonCard.hidden = !soonMatch;
      if (!soonCard.hidden) shown += 1;
    }
    emptyState.hidden = shown > 0;
    if (resultCount) {
      var label = pick(GENRE_LABEL[state.filter] || GENRE_LABEL.all);
      var sortLabel = pick(SORT_LABEL[state.sort] || SORT_LABEL.popular);
      if (isEn()) {
        resultCount.textContent = (q ? '“' + state.query.trim() + '” ' : '') + label + ' · ' + shown +
          (shown === 1 ? ' game' : ' games') + ' · ' + sortLabel;
      } else {
        resultCount.textContent = (q ? '“' + state.query.trim() + '” ' : '') + label + ' · ' + shown + '개 게임 · ' + sortLabel;
      }
    }
  }

  filters.forEach(function (b) {
    b.addEventListener('click', function () {
      state.filter = b.getAttribute('data-filter');
      filters.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    });
  });
  sorts.forEach(function (b) {
    b.addEventListener('click', function () {
      state.sort = b.getAttribute('data-sort');
      sorts.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    });
  });
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value || '';
      apply();
    });
  }

  // ---- personal best (read from localStorage written by each game) ----
  var bests = {};
  var BEST_KINDS = ['neon', 'hoho', 'gate', 'runner', 'survivor', 'breaker', 'stack', 'block2048', 'dodge', 'snake', 'striker', 'slug', 'smash', 'pop', 'qix', 'trap', 'overdrive'];
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function fmtNum(n) { return Number(n).toLocaleString(isEn() ? 'en-US' : 'ko-KR'); }
  function fmtTime(sec) {
    sec = Math.max(0, Number(sec) || 0);
    var m = Math.floor(sec / 60), r = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }
  function loadBests() {
    bests = {};
    var nb = Number(read('neonmerge.best'));
    if (nb > 0) bests.neon = nb;
    var hb = Number(read('hoho.best'));
    if (hb > 0) bests.hoho = hb;
    var gs = read('gateRushSave_v1');
    if (gs && Number(gs.bestStage) > 0) bests.gate = Number(gs.bestStage);
    var rs = read('neonrunner.save.v1');
    if (rs && Number(rs.best) > 0) bests.runner = Number(rs.best);
    var sv = read('neonsurvivor.save.v1');
    if (sv && Number(sv.bestTime) > 0) bests.survivor = Number(sv.bestTime);
    var bb = read('neonbreaker.save.v1');
    if (bb && Number(bb.best) > 0) bests.breaker = Number(bb.best);
    var ss = read('neonstack.save.v1');
    if (ss && Number(ss.bestScore) > 0) bests.stack = Number(ss.bestScore);
    var b8 = read('neonblock2048.save.v1');
    if (b8 && Number(b8.bestTime) > 0) bests.block2048 = Number(b8.bestTime);
    var dd = read('neondodge.save.v1');
    if (dd && Number(dd.bestTime) > 0) bests.dodge = Number(dd.bestTime);
    var sn = read('neonsnake.save.v1');
    if (sn && Number(sn.bestScore) > 0) bests.snake = Number(sn.bestScore);
    var st = read('neonstriker.save.v1');
    if (st && Number(st.best) > 0) bests.striker = Number(st.best);
    var sl = read('neonslug.save.v1');
    if (sl && Number(sl.bestScore) > 0) bests.slug = Number(sl.bestScore);
    var sm = read('neonsmash.save.v1');
    if (sm && Number(sm.bestScore) > 0) bests.smash = Number(sm.bestScore);
    var np = read('neonpop.save.v1');
    if (np && Number(np.best) > 0) bests.pop = Number(np.best);
    var qx = read('neonqix.save.v1');
    if (qx && Number(qx.bestScore) > 0) bests.qix = Number(qx.bestScore);
    var tr = read('neontrap.save.v1');
    if (tr && Number(tr.best) > 0) bests.trap = Number(tr.best);
    var od = read('neonoverdrive.save.v1');
    if (od && Number(od.bestScore) > 0) bests.overdrive = Number(od.bestScore);
  }
  function bestText(kind) {
    var v = bests[kind];
    if (v == null) return t('첫 도전을 기다려요', 'No record yet');
    var en = isEn();
    switch (kind) {
      case 'hoho': return en ? 'Best sales ₩' + fmtNum(v) : '최고 판매액 ' + fmtNum(v) + '원';
      case 'gate': return en ? 'Best stage ' + v : '최고 스테이지 ' + v;
      case 'survivor': return en ? 'Best survival ' + fmtTime(v) : '최고 생존 ' + fmtTime(v);
      case 'dodge': return en ? 'Best survival ' + Number(v).toFixed(1) + 's' : '최고 생존 ' + Number(v).toFixed(1) + '초';
      default: return en ? 'Best ' + fmtNum(v) + ' pts' : '최고 ' + fmtNum(v) + '점';
    }
  }
  function renderBests() {
    BEST_KINDS.forEach(function (kind) {
      var el = document.querySelector('[data-best="' + kind + '"]');
      if (!el) return;
      var has = bests[kind] != null;
      el.textContent = bestText(kind);
      var badge = el.closest('.best-badge');
      if (badge) badge.classList.toggle('has-record', has);
    });
  }

  LG.onChange(function () {
    updateClickLabels();
    renderBests();
    updateHint();
    apply();
  });

  loadBests();
  renderBests();
  updateClickLabels();
  apply();
  loadPopular();
})();
