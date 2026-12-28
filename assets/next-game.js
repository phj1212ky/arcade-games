/* JoyDrop — next-game recommendation banner inside game lobby / game-over screens.
   Loaded with `defer` on every /games/<slug>/ page. No external requests.
   Bilingual: follows window.JoyDropLang (KO default, EN when the JoyDrop language is EN). */
(function () {
  'use strict';

  var LG = window.JoyDropLang || {
    get: function () { return 'ko'; },
    t: function (ko, en) { return ko; },
    onChange: function () { return function () {}; }
  };
  function t(ko, en) { return LG.t(ko, en); }
  function gv(v) {
    if (v && typeof v === 'object' && typeof v.ko === 'string') return LG.t(v.ko, v.en);
    return v;
  }

  var GAME = {
    'neon-merge': { name: 'NEON MERGE', icon: '✦', genre: { ko: '퍼즐', en: 'Puzzle' }, diff: '★★★☆☆' },
    'hoho-bungeoppang': { name: { ko: '호호 붕어빵', en: 'HOHO BUNGEOBBANG' }, icon: '🐟', genre: { ko: '타이쿤', en: 'Tycoon' }, diff: '★★★★☆' },
    'gate-rush': { name: 'GATE RUSH', icon: '🔫', genre: { ko: '슈팅', en: 'Shooter' }, diff: '★★★★☆' },
    'neon-rooftop-run': { name: 'NEON ROOFTOP RUN', icon: '🏃', genre: { ko: '러너', en: 'Runner' }, diff: '★★★☆☆' },
    'neon-survivor': { name: 'NEON SURVIVOR', icon: '💥', genre: { ko: '서바이벌', en: 'Survival' }, diff: '★★★★★' },
    'neon-breaker': { name: 'NEON BREAKER', icon: '🧱', genre: { ko: '퍼즐', en: 'Puzzle' }, diff: '★★★☆☆' },
    'neon-stack': { name: 'NEON TOWER STACK', icon: '🗼', genre: { ko: '퍼즐', en: 'Puzzle' }, diff: '★★★★☆' },
    'neon-2048': { name: 'NEON BLOCK 2048', icon: '🔢', genre: { ko: '퍼즐', en: 'Puzzle' }, diff: '★★★★☆' },
    'neon-dodge': { name: 'NEON DODGE', icon: '🌀', genre: { ko: '서바이벌', en: 'Survival' }, diff: '★★★★★' },
    'neon-snake': { name: 'NEON SNAKE DX', icon: '🐍', genre: { ko: '서바이벌', en: 'Survival' }, diff: '★★★★★' },
    'neon-striker': { name: 'NEON STRIKER 1999', icon: '✈️', genre: { ko: '슈팅', en: 'Shooter' }, diff: '★★★★★' },
    'neon-slug': { name: 'NEON SLUG', icon: '🔫', genre: { ko: '슈팅', en: 'Shooter' }, diff: '★★★★★' },
    'neon-smash': { name: 'NEON SMASH', icon: '⚡', genre: { ko: '액션', en: 'Action' }, diff: '★★★★☆' },
    'neon-pop': { name: 'NEON POP', icon: '🫧', genre: { ko: '퍼즐', en: 'Puzzle' }, diff: '★★★★☆' },
    'neon-qix': { name: 'NEON QIX', icon: '🗺️', genre: { ko: '액션', en: 'Action' }, diff: '★★★★★' },
    'neon-trap': { name: 'NEON BUBBLE TRAP', icon: '🪤', genre: { ko: '액션', en: 'Action' }, diff: '★★★★★' },
    'neon-overdrive': { name: 'NEON OVERDRIVE', icon: '🏎️', genre: { ko: '레이싱', en: 'Racing' }, diff: '★★★★☆' }
  };

  /* one = mood change / two = same-genre rematch. No self links. */
  var NEXT = {
    'neon-merge': { one: 'neon-stack', two: 'neon-2048', hook: { ko: '머지가 안 풀렸다면, 한 번의 탭으로!', en: 'Still hooked on merging? One tap to stack!' } },
    'hoho-bungeoppang': { one: 'neon-dodge', two: 'neon-merge', hook: { ko: '손을 바꿔서, 스치며 피하기', en: 'Switch hands and graze your way through' } },
    'gate-rush': { one: 'neon-survivor', two: 'neon-striker', hook: { ko: '쏘는 손이 남았다면, 무한 탄막 생존', en: 'Still in a shooting mood? Endless bullet survival' } },
    'neon-rooftop-run': { one: 'neon-dodge', two: 'neon-snake', hook: { ko: '달렸으면 이번엔 피하기', en: 'Done running? Time to dodge' } },
    'neon-survivor': { one: 'neon-breaker', two: 'neon-dodge', hook: { ko: '지친 손, 벽돌 대신 깨기', en: 'Tired hands? Smash bricks instead' } },
    'neon-breaker': { one: 'gate-rush', two: 'neon-2048', hook: { ko: '공 대신 탄막으로!', en: 'Trade the ball for bullets!' } },
    'neon-stack': { one: 'neon-merge', two: 'neon-2048', hook: { ko: '쌓다 지치면 합치기', en: 'Tired of stacking? Start merging' } },
    'neon-2048': { one: 'neon-merge', two: 'neon-stack', hook: { ko: '숫자를 합쳤으면 오브도', en: 'Merged numbers? Now merge orbs' } },
    'neon-dodge': { one: 'neon-rooftop-run', two: 'neon-survivor', hook: { ko: '피했으면 이번엔 달리기', en: 'Dodged enough? Time to run' } },
    'neon-snake': { one: 'neon-survivor', two: 'neon-dodge', hook: { ko: '끊어 먹었으니 이번엔 버티기', en: 'Cut them down? Now survive the swarm' } },
    'neon-striker': { one: 'gate-rush', two: 'neon-slug', hook: { ko: '하늘을 정리했으면 이번엔 지상으로', en: 'Cleared the skies? Hit the ground next' } },
    'neon-slug': { one: 'neon-smash', two: 'neon-striker', hook: { ko: '런앤건이 끝났다면, 네온 에어하키 한 판!', en: 'Run-and-gun done? Try neon air hockey!' } },
    'neon-smash': { one: 'neon-qix', two: 'neon-slug', hook: { ko: '에어하키가 끝났다면, 영역 쟁탈 한 판!', en: 'Air hockey done? Claim some territory!' } },
    'neon-pop': { one: 'neon-dodge', two: 'neon-merge', hook: { ko: '동글이를 다 터뜨렸다면, 이번엔 합치기', en: 'Popped the bubbles? Now try merging' } },
    'neon-qix': { one: 'neon-slug', two: 'neon-smash', hook: { ko: '땅을 다 먹었으면, 총 들고 달려라!', en: 'Claimed it all? Grab a gun and run!' } },
    'neon-trap': { one: 'neon-dodge', two: 'neon-smash', hook: { ko: '로봇을 가뒀다면, 스치며 피하기 한 판', en: 'Trapped the robots? Graze some bullets next' } },
    'neon-overdrive': { one: 'neon-dodge', two: 'neon-rooftop-run', hook: { ko: '하이웨이 질주가 끝났다면, 지붕 위 질주!', en: 'Highway run over? Dash across the rooftops!' } }
  };

  function slugFromPath() {
    var parts = location.pathname.split('/').filter(Boolean);
    var i = parts.indexOf('games');
    if (i >= 0 && parts[i + 1]) return parts[i + 1];
    return parts.length ? parts[parts.length - 1] : '';
  }

  /* 게임오버/클리어 화면에서 기록 숫자를 읽어올 요소 (없으면 기본값) */
  var SCORE_CFG = {
    'gate-rush': { over: 'over-stage', clear: 'clear-stage' },
    'neon-survivor': { over: 'final-time' },
    'neon-breaker': { over: 'final-score', clear: 'clear-score' },
    'neon-qix': { over: 'final-score', clear: 'clear-total' },
    'neon-slug': { over: 'final-score', clear: 'clear-total' },
    'hoho-bungeoppang': { over: 'final-score' }
  };

  function readScreenScore(slug, pos) {
    var SC = window.JoyScoreCard;
    if (!SC) return null;
    var cfg = SCORE_CFG[slug] || {};
    var id = (pos === 'clear' ? cfg.clear : cfg.over) || (pos === 'clear' ? 'clear-total' : 'final-score');
    var el = document.getElementById(id);
    if (!el) return null;
    var parsed = SC.parseScoreText(el.textContent, slug);
    if (!parsed) return null;
    var g = GAME[slug] || {};
    var fv = SC.formatValue(slug, parsed.value);
    var isRecord = false;
    if (pos === 'over') {
      var nb = document.getElementById('new-best');
      if (nb && !nb.classList.contains('hidden')) isRecord = true;
      var ob = document.getElementById('over-badge');
      if (ob && !ob.classList.contains('hidden')) isRecord = true;
    }
    return {
      slug: slug,
      name: gv(g.name) || slug,
      icon: g.icon || '🎮',
      genre: gv(g.genre) || '',
      diff: g.diff || '',
      score: parsed.value,
      scoreText: parsed.text,
      unit: fv.unit,
      unitPrefix: fv.prefix,
      label: pos === 'clear' ? t('클리어 기록', 'Clear record') : fv.label,
      isRecord: isRecord
    };
  }

  function metaText(g) {
    return gv(g.genre) + ' · ' + g.diff + ' · ' + t('⏱ 약 1분', '⏱ ~1 min');
  }

  function cardHtml(target, from, pos, hook) {
    var g = GAME[target];
    if (!g) return '';
    var href = '../' + target + '/?from=' + encodeURIComponent(from) + '&pos=' + encodeURIComponent(pos);
    return '<a class="ng-card" href="' + href + '" data-slug="' + target + '">' +
      '<span class="ng-ic" aria-hidden="true">' + g.icon + '</span>' +
      '<span class="ng-txt"><b>' + gv(g.name) + '</b><small>' + metaText(g) + '</small><em>' + gv(hook) + '</em></span>' +
      '<span class="ng-arrow" aria-hidden="true">→</span></a>';
  }

  function headText(pos, isRecord) {
    if (pos === 'over') {
      return isRecord
        ? t('🏆 신기록! 이 기세로 다음 게임 도전 →', '🏆 New record! Keep it going with this next →')
        : t('⚡ 방금 졌다면, 이 게임 도전!', '⚡ Just lost? Try this game next!');
    }
    if (pos === 'clear') return t('🎉 스테이지 클리어! 다음 도전 추천!', '🎉 Stage clear! Recommended next challenge!');
    return t('⚡ 이 게임이 재밌었다면? 다음 도전 추천!', '⚡ Enjoyed this game? Try these next!');
  }

  function sectionHtml(from, pos) {
    var pick = NEXT[from];
    if (!pick) return '';
    var one = pick.one !== from ? pick.one : '';
    var two = pick.two !== from && pick.two !== one ? pick.two : '';
    var cards = cardHtml(one, from, pos, pick.hook) + cardHtml(two, from, pos, pick.hook);
    if (!cards) return '';
    return '<section class="next-game" data-next-game data-position="' + pos + '" data-from="' + from + '" aria-label="' + t('다음 게임 추천', 'Next game recommendations') + '">' +
      '<p class="ng-head">' + headText(pos, false) + '</p><div class="ng-grid">' + cards + '</div></section>';
  }

  function sendRecommend(target, from, pos) {
    try {
      if (sessionStorage.getItem('jd.cnt.rec.' + target)) return;
      sessionStorage.setItem('jd.cnt.rec.' + target, '1');
      /* remember this target was entered through a recommendation so count.js does not double count */
      sessionStorage.setItem('jd.cnt.' + target, 'recommend');
    } catch (e) { /* private mode */ }
    if (/bot|crawl|spider|preview/i.test(navigator.userAgent || '')) return;
    if (navigator.sendBeacon) {
      try {
        navigator.sendBeacon('/api/popular', new Blob([JSON.stringify({ slug: target, src: 'recommend', from: from, pos: pos })], { type: 'application/json' }));
      } catch (e) { /* ignore */ }
    }
  }

  function updateHeads() {
    var nb = document.getElementById('new-best');
    var isRecord = !!nb && !nb.classList.contains('hidden');
    var heads = document.querySelectorAll('.next-game[data-position="over"] .ng-head');
    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      h.textContent = headText('over', isRecord);
      h.classList.toggle('is-record', isRecord);
    }
  }

  /* re-apply all banner text in the current language (initial render + language switch) */
  function updateAllText() {
    var secs = document.querySelectorAll('[data-next-game]');
    for (var i = 0; i < secs.length; i++) {
      var sec = secs[i];
      var pos = sec.getAttribute('data-position') || 'start';
      var from = sec.getAttribute('data-from') || slugFromPath();
      sec.setAttribute('aria-label', t('다음 게임 추천', 'Next game recommendations'));
      var head = sec.querySelector('.ng-head');
      if (head && pos !== 'over') head.textContent = headText(pos, false);
      var cards = sec.querySelectorAll('.ng-card[data-slug]');
      for (var j = 0; j < cards.length; j++) {
        var c = cards[j];
        var g = GAME[c.getAttribute('data-slug')];
        if (!g) continue;
        var b = c.querySelector('b');
        if (b) b.textContent = gv(g.name);
        var sm = c.querySelector('small');
        if (sm) sm.textContent = metaText(g);
        var em = c.querySelector('em');
        if (em && NEXT[from]) em.textContent = gv(NEXT[from].hook);
      }
    }
    updateHeads();
  }

  function init() {
    var from = slugFromPath();
    if (!GAME[from] || !NEXT[from]) return;
    var ids = ['screen-start', 'screen-over', 'screen-clear'];
    ids.forEach(function (id) {
      var screen = document.getElementById(id);
      if (!screen) return;
      var inner = screen.querySelector('.screen-inner');
      if (!inner || inner.querySelector('[data-next-game]')) return;
      var pos = id.slice('screen-'.length);
      var html = sectionHtml(from, pos);
      if (!html) return;
      var wrap = document.createElement('div');
      wrap.innerHTML = html;
      var section = wrap.firstElementChild;
      section.addEventListener('click', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[data-slug]') : null;
        if (a) sendRecommend(a.getAttribute('data-slug'), from, pos);
      });
      inner.appendChild(section);
    });

    /* 기록 도전장 카드 + 도전 링크 버튼 (게임오버 / 클리어 화면) */
    var SC = window.JoyScoreCard;
    if (SC && SC.attachChallenge) {
      ['screen-over', 'screen-clear'].forEach(function (id) {
        var screen = document.getElementById(id);
        if (!screen) return;
        var pos = id.slice('screen-'.length);
        SC.attachChallenge(screen, {
          slug: from,
          getData: function () { return readScreenScore(from, pos); }
        });
      });
    }

    var nb = document.getElementById('new-best');
    if (nb && window.MutationObserver) {
      new MutationObserver(updateHeads).observe(nb, { attributes: true, attributeFilter: ['class'] });
    }
    if (window.MutationObserver && document.body) {
      new MutationObserver(updateHeads).observe(document.body, { attributes: true, attributeFilter: ['data-state'] });
    }
    LG.onChange(updateAllText);
    updateAllText();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
