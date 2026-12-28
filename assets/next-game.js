/* JoyDrop — next-game recommendation banner inside game lobby / game-over screens.
   Loaded with `defer` on every /games/<slug>/ page. No external requests. */
(function () {
  'use strict';

  var GAME = {
    'neon-merge': { name: 'NEON MERGE', icon: '✦', genre: '퍼즐', diff: '★★★☆☆' },
    'hoho-bungeoppang': { name: '호호 붕어빵', icon: '🐟', genre: '타이쿤', diff: '★★★★☆' },
    'gate-rush': { name: 'GATE RUSH', icon: '🔫', genre: '슈팅', diff: '★★★★☆' },
    'neon-rooftop-run': { name: 'NEON ROOFTOP RUN', icon: '🏃', genre: '러너', diff: '★★★☆☆' },
    'neon-survivor': { name: 'NEON SURVIVOR', icon: '💥', genre: '서바이벌', diff: '★★★★★' },
    'neon-breaker': { name: 'NEON BREAKER', icon: '🧱', genre: '퍼즐', diff: '★★★☆☆' },
    'neon-stack': { name: 'NEON TOWER STACK', icon: '🗼', genre: '퍼즐', diff: '★★★★☆' },
    'neon-2048': { name: 'NEON BLOCK 2048', icon: '🔢', genre: '퍼즐', diff: '★★★★☆' },
    'neon-dodge': { name: 'NEON DODGE', icon: '🌀', genre: '서바이벌', diff: '★★★★★' },
    'neon-snake': { name: 'NEON SNAKE DX', icon: '🐍', genre: '서바이벌', diff: '★★★★★' },
    'neon-striker': { name: 'NEON STRIKER 1999', icon: '✈️', genre: '슈팅', diff: '★★★★★' },
    'neon-slug': { name: 'NEON SLUG', icon: '🔫', genre: '슈팅', diff: '★★★★★' },
    'neon-smash': { name: 'NEON SMASH', icon: '⚡', genre: '액션', diff: '★★★★☆' },
    'neon-pop': { name: 'NEON POP', icon: '🫧', genre: '퍼즐', diff: '★★★★☆' },
    'neon-qix': { name: 'NEON QIX', icon: '🗺️', genre: '액션', diff: '★★★★★' },
    'neon-trap': { name: 'NEON BUBBLE TRAP', icon: '🪤', genre: '액션', diff: '★★★★★' },
    'neon-overdrive': { name: 'NEON OVERDRIVE', icon: '🏎️', genre: '레이싱', diff: '★★★★☆' }
  };

  /* one = mood change / two = same-genre rematch. No self links. */
  var NEXT = {
    'neon-merge': { one: 'neon-stack', two: 'neon-2048', hook: '머지가 안 풀렸다면, 한 번의 탭으로!' },
    'hoho-bungeoppang': { one: 'neon-dodge', two: 'neon-merge', hook: '손을 바꿔서, 스치며 피하기' },
    'gate-rush': { one: 'neon-survivor', two: 'neon-striker', hook: '쏘는 손이 남았다면, 무한 탄막 생존' },
    'neon-rooftop-run': { one: 'neon-dodge', two: 'neon-snake', hook: '달렸으면 이번엔 피하기' },
    'neon-survivor': { one: 'neon-breaker', two: 'neon-dodge', hook: '지친 손, 벽돌 대신 깨기' },
    'neon-breaker': { one: 'gate-rush', two: 'neon-2048', hook: '공 대신 탄막으로!' },
    'neon-stack': { one: 'neon-merge', two: 'neon-2048', hook: '쌓다 지치면 합치기' },
    'neon-2048': { one: 'neon-merge', two: 'neon-stack', hook: '숫자를 합쳤으면 오브도' },
    'neon-dodge': { one: 'neon-rooftop-run', two: 'neon-survivor', hook: '피했으면 이번엔 달리기' },
    'neon-snake': { one: 'neon-survivor', two: 'neon-dodge', hook: '끊어 먹었으니 이번엔 버티기' },
    'neon-striker': { one: 'gate-rush', two: 'neon-slug', hook: '하늘을 정리했으면 이번엔 지상으로' },
    'neon-slug': { one: 'neon-smash', two: 'neon-striker', hook: '런앤건이 끝났다면, 네온 에어하키 한 판!' },
    'neon-smash': { one: 'neon-qix', two: 'neon-slug', hook: '에어하키가 끝났다면, 영역 쟁탈 한 판!' },
    'neon-pop': { one: 'neon-dodge', two: 'neon-merge', hook: '동글이를 다 터뜨렸다면, 이번엔 합치기' },
    'neon-qix': { one: 'neon-slug', two: 'neon-smash', hook: '땅을 다 먹었으면, 총 들고 달려라!' },
    'neon-trap': { one: 'neon-dodge', two: 'neon-smash', hook: '로봇을 가뒀다면, 스치며 피하기 한 판' },
    'neon-overdrive': { one: 'neon-dodge', two: 'neon-rooftop-run', hook: '하이웨이 질주가 끝났다면, 지붕 위 질주!' }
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
      name: g.name || slug,
      icon: g.icon || '🎮',
      genre: g.genre || '',
      diff: g.diff || '',
      score: parsed.value,
      scoreText: parsed.text,
      unit: fv.unit,
      unitPrefix: fv.prefix,
      label: pos === 'clear' ? '클리어 기록' : fv.label,
      isRecord: isRecord
    };
  }

  function cardHtml(target, from, pos, hook) {
    var g = GAME[target];
    if (!g) return '';
    var meta = g.genre + ' · ' + g.diff + ' · ⏱ 약 1분';
    var href = '../' + target + '/?from=' + encodeURIComponent(from) + '&pos=' + encodeURIComponent(pos);
    return '<a class="ng-card" href="' + href + '" data-slug="' + target + '">' +
      '<span class="ng-ic" aria-hidden="true">' + g.icon + '</span>' +
      '<span class="ng-txt"><b>' + g.name + '</b><small>' + meta + '</small><em>' + hook + '</em></span>' +
      '<span class="ng-arrow" aria-hidden="true">→</span></a>';
  }

  function sectionHtml(from, pos) {
    var pick = NEXT[from];
    if (!pick) return '';
    var one = pick.one !== from ? pick.one : '';
    var two = pick.two !== from && pick.two !== one ? pick.two : '';
    var cards = cardHtml(one, from, pos, pick.hook) + cardHtml(two, from, pos, pick.hook);
    if (!cards) return '';
    var head = pos === 'over' ? '⚡ 방금 졌다면, 이 게임 도전!'
      : pos === 'clear' ? '🎉 스테이지 클리어! 다음 도전 추천!'
        : '⚡ 이 게임이 재밌었다면? 다음 도전 추천!';
    return '<section class="next-game" data-next-game data-position="' + pos + '" aria-label="다음 게임 추천">' +
      '<p class="ng-head">' + head + '</p><div class="ng-grid">' + cards + '</div></section>';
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
      h.textContent = isRecord ? '🏆 신기록! 이 기세로 다음 게임 도전 →' : '⚡ 방금 졌다면, 이 게임 도전!';
      h.classList.toggle('is-record', isRecord);
    }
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
    updateHeads();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
