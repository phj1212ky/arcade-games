/* NEON POP — 동글 버블 아케이드 (v1.0.0)
   An original neon-retro arcade bubble shooter: aim the bottom launcher, bounce the
   dotted guide line off the walls, pop 3+ same-colour "dongle" bubbles, drop detached
   clusters, and survive a ceiling that descends one row every 5 shots / 10 seconds.
   Rainbow & bomb specials break the pressure. Vanilla JS + Canvas 2D + Web Audio API.
   All art and sound are drawn / synthesized procedurally — no external assets, and no
   copyrighted characters, names, sprites or melodies. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 840, TAU = Math.PI * 2;
  var SAVE_KEY = 'neonpop.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ layout / tuning
  var R = 22, D = 44;
  var ROW_H = D * Math.sqrt(3) / 2;           // 38.105... hexagonal row spacing
  var WALL_L = 28, WALL_R = W - 28;            // 28 .. 512 (484 = 11 * 44)
  var TOP_Y = 86;                              // bottom edge of the ceiling bar
  var DANGER_Y = 700;                          // bubble bottom crossing this = game over
  var LX = W / 2, LY = 786;                    // launcher pivot
  var ROWS = 24, MAX_COLS = 11;
  var COLORS = ['#5ff3ff', '#ff5fe0', '#7dffb0', '#ffd24a', '#b39bff'];
  var SHOTS_PER_DROP = 5;                      // ceiling descends after this many shots…
  var DROP_TIME = 10;                          // …or after this many seconds
  var INITIAL_ROWS = 5;
  var SHOT_SPEED = 1020;
  var COLLIDE = D * 0.9;
  var COLLIDE2 = COLLIDE * COLLIDE;
  var BOMB_RADIUS = 96;
  var SPECIAL_EVERY = 8;                       // every 8th loaded bubble is rainbow/bomb
  var AIM_LIMIT = 1.38;
  var AIM_KEY_SPEED = 2.4;
  var COMBO_MAX = 5;
  var FALL_GRAVITY = 1500;
  var MAX_PARTICLES = 380;

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON POP — 동글 버블 아케이드 | 아케이드 HTML5 웹게임',
      metaDesc: '동글동글 네온 버블 슈터! 하단 발사대를 드래그해 각도를 조준하고 벽을 튕기는 예고선을 따라 같은 색 구슬 3개 이상을 터뜨려라. 5발마다 천장이 한 칸씩 내려오는 오락실 빡센 난이도, 무지개·폭탄 특수 구슬로 위기를 탈출하고 고립된 구슬을 와르르 떨어뜨려 콤보 보너스를 노려라. 최고 기록은 브라우저에 저장되며 PC·모바일에서 설치 없이 바로 플레이.',
      canvasLabel: 'NEON POP 게임 화면',
      logoSub: '동글 버블 아케이드',
      tagline: '동글동글 네온 구슬을 조준해 쏴라! 벽을 튕겨 3개 이상 맞추고 와르르 떨어뜨려라.',
      how1t: '조준 · 발사', how1d: '드래그·클릭·←→ 조준, 탭/Space 발사',
      how2t: '3매치 폭발', how2d: '같은 색 3개 이상 터뜨리고 고립 구슬 낙하!',
      how3t: '천장 강하', how3d: '5발마다 한 칸씩 내려온다 — 무지개·폭탄으로 탈출',
      feat1: '벽 튕기기 예고선', feat2: '무지개 · 폭탄 특수 구슬', feat3: '오락실 빡센 천장 압박',
      bestScore: '최고 점수', bestStage: '최고 스테이지', bestNone: '—',
      play: '동글이 시작',
      keysHint: '드래그/클릭 조준 · 탭/Space 발사 · ←→ 각도 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '동글이들이 잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      gameOver: 'GAME OVER', newBest: '신기록!',
      finalScore: '최종 점수', overStage: '도달 스테이지', overPops: '터뜨린 구슬', overDrop: '떨어진 구슬', overCombo: '최대 콤보',
      bestScoreLbl: '최고 점수', bestStageLbl: '최고 스테이지',
      retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      muteLabel: '소리 끄기', muteTitle: '소리 (M)', pauseLabel: '일시정지', pauseTitle: '일시정지 (P)',
      hudScore: 'SCORE', hudStage: 'STAGE', hudCombo: 'COMBO',
      hudDropIn: '천장 강하까지 {n}발 · {t}초',
      hudDanger: 'DANGER!', hudNext: 'NEXT', hudRainbow: '무지개', hudBomb: '폭탄',
      hudStageStart: 'STAGE {n}', hudClear: 'ALL CLEAR! +{n}', hudDropBonus: '와르르 +{n}',
      hudCombo: 'COMBO ×{n}', hudSpecialRainbow: '무지개 구슬!', hudSpecialBomb: '폭탄 구슬!', hudCeiling: '천장 강하!'
    },
    en: {
      docTitle: 'NEON POP — Bubble Arcade | Free HTML5 Arcade Game',
      metaDesc: 'A bouncy neon bubble shooter: drag the bottom launcher to aim, follow the wall-bouncing guide line, pop 3+ same-colour bubbles and drop detached clusters. The ceiling descends one row every 5 shots in this tough arcade challenge — escape with rainbow and bomb specials. High scores save in your browser; no install, PC and mobile.',
      canvasLabel: 'NEON POP game screen',
      logoSub: 'BUBBLE ARCADE',
      tagline: 'Aim and fire the round neon bubbles! Bounce off the walls, match 3+ and send them tumbling.',
      how1t: 'AIM · FIRE', how1d: 'Drag / click / ←→ aim, tap / Space to fire',
      how2t: 'MATCH 3+', how2d: 'Pop 3+ same colour and drop detached bubbles!',
      how3t: 'CEILING DROP', how3d: 'One row down every 5 shots — escape with rainbow & bomb',
      feat1: 'WALL-BOUNCE GUIDE', feat2: 'RAINBOW & BOMB SPECIALS', feat3: 'TOUGH ARCADE PRESSURE',
      bestScore: 'Best score', bestStage: 'Best stage', bestNone: '—',
      play: 'START POPPING',
      keysHint: 'Drag / click aim · tap / Space fire · ←→ angle · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'The dongles are catching their breath…', resume: 'RESUME', restart: 'RESTART', menu: 'Main menu', pauseHint: 'P / Esc also resumes',
      gameOver: 'GAME OVER', newBest: 'NEW BEST!',
      finalScore: 'Final score', overStage: 'Stage reached', overPops: 'Bubbles popped', overDrop: 'Bubbles dropped', overCombo: 'Max combo',
      bestScoreLbl: 'Best score', bestStageLbl: 'Best stage',
      retry: 'PLAY AGAIN!', retryHint: 'Press Enter / Space to retry',
      muteLabel: 'Mute sound', muteTitle: 'Sound (M)', pauseLabel: 'Pause', pauseTitle: 'Pause (P)',
      hudScore: 'SCORE', hudStage: 'STAGE', hudCombo: 'COMBO',
      hudDropIn: 'Drop in {n} shots · {t}s',
      hudDanger: 'DANGER!', hudNext: 'NEXT', hudRainbow: 'RAINBOW', hudBomb: 'BOMB',
      hudStageStart: 'STAGE {n}', hudClear: 'ALL CLEAR! +{n}', hudDropBonus: 'TUMBLE +{n}',
      hudCombo: 'COMBO ×{n}', hudSpecialRainbow: 'RAINBOW!', hudSpecialBomb: 'BOMB!', hudCeiling: 'CEILING DROP!'
    }
  };

  // ------------------------------------------------------------------ helpers
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fmt(n) {
    n = Math.round(n);
    var s = String(Math.abs(n));
    var out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return (n < 0 ? '-' : '') + s + out;
  }
  function hexRgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hexA(hex, a) { var c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function shade(hex, amt) {
    // amt > 0 lightens toward white, amt < 0 darkens toward black
    var c = hexRgb(hex);
    var t = amt > 0 ? 255 : 0, k = Math.abs(amt);
    return 'rgb(' + Math.round(c[0] + (t - c[0]) * k) + ',' + Math.round(c[1] + (t - c[1]) * k) + ',' + Math.round(c[2] + (t - c[2]) * k) + ')';
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // ------------------------------------------------------------------ state
  var canvas = null, ctx2d = null;
  var audio = null;
  var state = 'start';
  var grid = [];
  var parityBase = 0;
  var score = 0, stage = 1, combo = 0, maxCombo = 0;
  var shotsLeft = SHOTS_PER_DROP, dropTimer = 0, shotsFired = 0, shotsResolved = 0;
  var cur = 0, next = 0, loadIndex = 0;
  var shot = null;
  var falling = [], particles = [], rings = [], texts = [];
  var shake = 0, flash = 0, frozen = false;
  var aim = 0;
  var gameTime = 0, renderTime = 0;
  var keys = { left: false, right: false };
  var activePointer = null;
  var rnd = Math.random;
  var save = defaultSave();
  var stats = { pops: 0, drops: 0, bombs: 0, rainbows: 0, descents: 0, shots: 0, bestCombo: 0, clears: 0 };
  var lastResolve = null;
  var bgBubbles = [];
  var SCREENS = ['screen-start', 'screen-pause', 'screen-over'];

  // ------------------------------------------------------------------ save / i18n
  function defaultSave() { return { v: 1, best: 0, bestStage: 0, plays: 0, pops: 0, muted: false, lang: 'ko' }; }
  function loadSave() {
    var d = defaultSave();
    try {
      var raw = global.localStorage && global.localStorage.getItem(SAVE_KEY);
      if (!raw) return d;
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        if (typeof o.best === 'number' && isFinite(o.best)) d.best = Math.max(0, Math.floor(o.best));
        if (typeof o.bestStage === 'number' && isFinite(o.bestStage)) d.bestStage = Math.max(0, Math.floor(o.bestStage));
        if (typeof o.plays === 'number' && isFinite(o.plays)) d.plays = Math.max(0, Math.floor(o.plays));
        if (typeof o.pops === 'number' && isFinite(o.pops)) d.pops = Math.max(0, Math.floor(o.pops));
        d.muted = !!o.muted;
        d.lang = o.lang === 'en' ? 'en' : 'ko';
      }
    } catch (e) { /* corrupt or blocked storage -> defaults */ }
    return d;
  }
  function persist() {
    try { global.localStorage && global.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }
  function t(key, vars) {
    var d = I18N[save.lang === 'en' ? 'en' : 'ko'];
    var s = d[key] != null ? d[key] : key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  }
  function byId(id) { return document.getElementById(id); }

  function applyLang() {
    var lang = save.lang === 'en' ? 'en' : 'ko';
    var d = I18N[lang];
    document.documentElement.lang = lang;
    document.title = d.docTitle;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', d.metaDesc);
    if (canvas) canvas.setAttribute('aria-label', d.canvasLabel);
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (d[key] != null) nodes[i].textContent = d[key];
    }
    var bl = byId('btn-lang');
    if (bl) {
      bl.textContent = lang === 'ko' ? 'English' : '한국어';
      bl.setAttribute('aria-label', lang === 'ko' ? 'Switch to English' : '한국어로 바꾸기');
    }
    updateStartInfo();
    syncButtons();
  }

  function updateStartInfo() {
    var bs = byId('start-best-score');
    if (bs) bs.textContent = save.best > 0 ? fmt(save.best) : t('bestNone');
    var bst = byId('start-best-stage');
    if (bst) bst.textContent = save.bestStage > 0 ? String(save.bestStage) : t('bestNone');
  }

  function syncButtons() {
    var bp = byId('btn-pause'), bm = byId('btn-mute');
    if (bp) {
      bp.hidden = !(state === 'playing' || state === 'paused');
      bp.classList.toggle('is-paused', state === 'paused');
      bp.setAttribute('aria-label', t('pauseLabel'));
      bp.title = t('pauseTitle');
    }
    if (bm) {
      bm.setAttribute('aria-label', save.muted ? '소리 켜기' : t('muteLabel'));
      bm.title = t('muteTitle');
      bm.setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    }
  }

  function showScreen(id) {
    for (var i = 0; i < SCREENS.length; i++) {
      var el = byId(SCREENS[i]);
      if (el) el.classList.toggle('hidden', SCREENS[i] !== id);
    }
  }
  function hideScreens() {
    for (var i = 0; i < SCREENS.length; i++) {
      var el = byId(SCREENS[i]);
      if (el) el.classList.add('hidden');
    }
  }
  function setState(s) {
    state = s;
    document.body.dataset.state = s;
    syncButtons();
  }

  // ------------------------------------------------------------------ grid geometry
  function parityOf(r) { return (r + parityBase) & 1; }
  function colsInRow(r) { return parityOf(r) === 0 ? 11 : 10; }
  function cellX(r, c) { return parityOf(r) === 0 ? (WALL_L + R + c * D) : (WALL_L + R + D / 2 + c * D); }
  function cellY(r) { return TOP_Y + R + r * ROW_H; }
  function validCell(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < colsInRow(r); }
  function neighborList(r, c) {
    var out = [];
    var p = parityOf(r);
    var cand;
    if (p === 0) cand = [[r, c - 1], [r, c + 1], [r - 1, c - 1], [r - 1, c], [r + 1, c - 1], [r + 1, c]];
    else cand = [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c + 1]];
    for (var i = 0; i < cand.length; i++) {
      if (validCell(cand[i][0], cand[i][1])) out.push(cand[i]);
    }
    return out;
  }
  function isAttached(r, c) {
    if (r === 0) return true;
    var ns = neighborList(r, c);
    for (var i = 0; i < ns.length; i++) if (grid[ns[i][0]][ns[i][1]]) return true;
    return false;
  }

  function emptyGrid() {
    grid = [];
    for (var r = 0; r < ROWS; r++) {
      var row = new Array(MAX_COLS);
      for (var c = 0; c < MAX_COLS; c++) row[c] = null;
      grid.push(row);
    }
  }
  function randColor() { return Math.floor(rnd() * COLORS.length); }
  function genBubble(i) {
    if (i > 0 && i % SPECIAL_EVERY === 0) {
      return ((i / SPECIAL_EVERY) % 2 === 1) ? 'rainbow' : 'bomb';
    }
    return randColor();
  }
  function resetBoard(rows) {
    emptyGrid();
    parityBase = 0;
    for (var r = 0; r < rows && r < ROWS; r++) {
      var cols = colsInRow(r);
      for (var c = 0; c < cols; c++) grid[r][c] = { type: randColor(), born: -100 };
    }
  }
  function gridCount() {
    var n = 0;
    for (var r = 0; r < ROWS; r++) {
      var cols = colsInRow(r);
      for (var c = 0; c < cols; c++) if (grid[r][c]) n++;
    }
    return n;
  }
  function maxRowUsed() {
    for (var r = ROWS - 1; r >= 0; r--) {
      var cols = colsInRow(r);
      for (var c = 0; c < cols; c++) if (grid[r][c]) return r;
    }
    return -1;
  }
  function checkDanger() {
    var m = maxRowUsed();
    return m >= 0 && cellY(m) + R >= DANGER_Y;
  }

  // ------------------------------------------------------------------ run flow
  function resetRun() {
    score = 0; stage = 1; combo = 0; maxCombo = 0; gameTime = 0;
    shotsLeft = SHOTS_PER_DROP; dropTimer = 0; shotsFired = 0; shotsResolved = 0;
    loadIndex = 0; cur = genBubble(loadIndex++); next = genBubble(loadIndex++);
    shot = null; falling = []; particles = []; rings = []; texts = [];
    shake = 0; flash = 0; aim = 0; keys.left = false; keys.right = false;
    activePointer = null; lastResolve = null;
    stats = { pops: 0, drops: 0, bombs: 0, rainbows: 0, descents: 0, shots: 0, bestCombo: 0, clears: 0 };
    resetBoard(INITIAL_ROWS);
    addText(t('hudStageStart', { n: stage }), W / 2, 392, '#5ff3ff', 36, 1.6);
  }

  function startRun() {
    if (state === 'playing') return;
    resetRun();
    save.plays++;
    persist();
    if (audio) { audio.init(); audio.resume(); audio.setIntensity(1); audio.startMusic(); audio.start(); }
    setState('playing');
    hideScreens();
  }

  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    showScreen('screen-pause');
    if (audio) audio.click();
  }
  function resume() {
    if (state !== 'paused') return;
    setState('playing');
    hideScreens();
    if (audio) audio.click();
  }
  function toMenu() {
    setState('start');
    resetRun();
    showScreen('screen-start');
    updateStartInfo();
    if (audio) { audio.stopMusic(); audio.click(); }
  }

  function gameOver(cause) {
    if (state !== 'playing') return false;
    if (shot) shot = null;
    var nb = score > save.best;
    if (nb) save.best = score;
    if (stage > save.bestStage) save.bestStage = stage;
    save.pops = Math.min(1000000000, (save.pops || 0) + stats.pops);
    persist();
    setState('over');
    var el;
    el = byId('final-score'); if (el) el.textContent = fmt(score);
    el = byId('over-stage'); if (el) el.textContent = String(stage);
    el = byId('over-pops'); if (el) el.textContent = fmt(stats.pops);
    el = byId('over-drop'); if (el) el.textContent = fmt(stats.drops);
    el = byId('over-combo'); if (el) el.textContent = String(maxCombo);
    el = byId('best-score'); if (el) el.textContent = fmt(save.best);
    el = byId('best-stage'); if (el) el.textContent = String(save.bestStage);
    var badge = byId('new-best'); if (badge) badge.classList.toggle('hidden', !(nb && score > 0));
    showScreen('screen-over');
    if (audio) { audio.stopMusic(); audio.gameOver(); if (nb && score > 0) audio.newBest(); }
    return nb;
  }

  // ------------------------------------------------------------------ aiming / firing
  function setAimFromPoint(px, py) {
    var dx = px - LX, dy = py - LY;
    var a;
    if (dy < -30) a = Math.atan2(dx, -dy);
    else a = dx >= 0 ? AIM_LIMIT : -AIM_LIMIT;
    aim = clamp(a, -AIM_LIMIT, AIM_LIMIT);
  }

  function fire() {
    if (state !== 'playing' || shot) return false;
    var a = aim;
    shot = {
      x: LX, y: LY,
      vx: Math.sin(a) * SHOT_SPEED, vy: -Math.cos(a) * SHOT_SPEED,
      type: cur, bounces: 0, trail: []
    };
    shotsFired++; stats.shots++;
    if (shotsLeft > 0) shotsLeft--;
    cur = next; next = genBubble(loadIndex++);
    if (audio) audio.shoot();
    return true;
  }

  function hitsBubble(x, y) {
    for (var r = 0; r < ROWS; r++) {
      var cy = cellY(r);
      if (Math.abs(cy - y) > COLLIDE + 2) continue;
      var cols = colsInRow(r);
      for (var c = 0; c < cols; c++) {
        if (!grid[r][c]) continue;
        var dx = cellX(r, c) - x, dy = cy - y;
        if (dx * dx + dy * dy < COLLIDE2) return true;
      }
    }
    return false;
  }

  function snapCell(x, y) {
    var r0 = Math.round((y - TOP_Y - R) / ROW_H);
    for (var rad = 2; rad <= 6; rad++) {
      var lo = Math.max(0, r0 - rad), hi = Math.min(ROWS - 1, r0 + rad);
      var best = null, bestD = 1e18;
      for (var r = lo; r <= hi; r++) {
        var cols = colsInRow(r);
        for (var c = 0; c < cols; c++) {
          if (grid[r][c]) continue;
          if (r > 0 && !isAttached(r, c)) continue;
          var dx = cellX(r, c) - x, dy = cellY(r) - y;
          var d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = { r: r, c: c }; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  function traceShot(ang, type) {
    var dx = Math.sin(ang), dy = -Math.cos(ang);
    var x = LX, y = LY;
    var step = 5;
    var points = [{ x: x, y: y }];
    var bounces = 0;
    var hit = null;
    for (var i = 0; i < 700; i++) {
      x += dx * step; y += dy * step;
      if (x < WALL_L + R) { x = WALL_L + R; dx = -dx; bounces++; points.push({ x: x, y: y, bounce: true }); }
      else if (x > WALL_R - R) { x = WALL_R - R; dx = -dx; bounces++; points.push({ x: x, y: y, bounce: true }); }
      if (y <= TOP_Y + R) { hit = { x: x, y: y }; break; }
      if (hitsBubble(x, y)) { hit = { x: x, y: y }; break; }
      if (i % 2 === 0) points.push({ x: x, y: y });
    }
    if (!hit) hit = { x: x, y: y };
    var cell = snapCell(hit.x, hit.y);
    return { points: points, hit: hit, cell: cell, bounces: bounces, type: type };
  }

  // ------------------------------------------------------------------ matching / popping
  function bfsGroup(r, c, color, rainbowOnly) {
    var out = [], seen = {}, q = [[r, c]];
    seen[r + ',' + c] = true;
    while (q.length) {
      var cell = q.shift();
      var rr = cell[0], cc = cell[1];
      var b = grid[rr][cc];
      if (!b) continue;
      var ok = rainbowOnly ? (b.type === 'rainbow') : (b.type === color || b.type === 'rainbow');
      if (!ok) continue;
      out.push([rr, cc]);
      var ns = neighborList(rr, cc);
      for (var i = 0; i < ns.length; i++) {
        var nr = ns[i][0], nc = ns[i][1];
        var key = nr + ',' + nc;
        if (seen[key]) continue;
        var nb = grid[nr][nc];
        if (!nb) continue;
        var ok2 = rainbowOnly ? (nb.type === 'rainbow') : (nb.type === color || nb.type === 'rainbow');
        if (!ok2) continue;
        seen[key] = true;
        q.push([nr, nc]);
      }
    }
    return out;
  }

  function findGroup(r, c) {
    var b = grid[r][c];
    if (!b) return null;
    if (b.type === 'rainbow') {
      var best = [];
      var ns = neighborList(r, c);
      var colors = [];
      for (var i = 0; i < ns.length; i++) {
        var nb = grid[ns[i][0]][ns[i][1]];
        if (!nb) continue;
        if (typeof nb.type === 'number' && colors.indexOf(nb.type) < 0) colors.push(nb.type);
      }
      for (var k = 0; k < colors.length; k++) {
        var g = bfsGroup(r, c, colors[k], false);
        if (g.length > best.length) best = g;
      }
      var gr = bfsGroup(r, c, 'rainbow', true);
      if (gr.length > best.length) best = gr;
      if (!best.length) best = [[r, c]];
      return best;
    }
    return bfsGroup(r, c, b.type, false);
  }

  function bubbleColorOf(type, now) {
    if (typeof type === 'number') return COLORS[type] || '#ffffff';
    if (type === 'rainbow') return 'hsl(' + Math.round((now * 140) % 360) + ',100%,68%)';
    if (type === 'bomb') return '#ff9d3c';
    return '#ffffff';
  }

  function spawnPop(x, y, type, big) {
    var col = bubbleColorOf(type, renderTime);
    var n = big ? 16 : 11;
    for (var i = 0; i < n; i++) {
      if (particles.length > MAX_PARTICLES) particles.shift();
      var a = (i / n) * TAU + (rnd() - 0.5) * 0.7;
      var sp = 90 + rnd() * (big ? 300 : 200);
      particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        r: 2.5 + rnd() * (big ? 5 : 3.5), color: col, life: 0.42 + rnd() * 0.3,
        maxLife: 0.72, g: 420, kind: 'dot'
      });
    }
    rings.push({ x: x, y: y, r: 14, rMax: big ? 58 : 38, life: 0.3, maxLife: 0.3, color: col });
  }

  function addText(text, x, y, color, size, life) {
    texts.push({ text: text, x: clamp(x, 70, W - 70), y: y, vy: -34, life: life || 0.9, maxLife: life || 0.9, color: color || '#fff', size: size || 22 });
    if (texts.length > 16) texts.shift();
  }

  function popCells(group, mult) {
    if (!group || !group.length) return 0;
    var cx = 0, cy = 0, n = 0, hasRainbow = false, hasBomb = false;
    for (var i = 0; i < group.length; i++) {
      var r = group[i][0], c = group[i][1];
      var b = grid[r][c];
      if (!b) continue;
      var x = cellX(r, c), y = cellY(r);
      cx += x; cy += y; n++;
      spawnPop(x, y, b.type);
      if (b.type === 'rainbow') { hasRainbow = true; stats.rainbows++; }
      if (b.type === 'bomb') { hasBomb = true; stats.bombs++; }
      grid[r][c] = null;
      stats.pops++;
    }
    if (!n) return 0;
    var gained = n * 10 * mult;
    score += gained;
    var px = cx / n, py = cy / n;
    addText('+' + fmt(gained), px, py, mult >= 3 ? '#ffd24a' : '#ffffff', 26, 0.95);
    if (mult >= 2) addText(t('hudCombo', { n: mult }), px, py - 30, '#ff8adf', 19, 1.05);
    rings.push({ x: px, y: py, r: 16, rMax: 48 + Math.min(44, n * 4), life: 0.36, maxLife: 0.36, color: '#ffffff' });
    shake = Math.max(shake, Math.min(0.6, 0.12 + n * 0.025));
    if (audio) {
      audio.pop(combo);
      if (hasRainbow) audio.rainbow();
    }
    return gained;
  }

  function dropFloating(mult) {
    var attached = {}, q = [];
    var c0 = colsInRow(0);
    for (var c = 0; c < c0; c++) if (grid[0][c]) { attached['0,' + c] = true; q.push([0, c]); }
    while (q.length) {
      var p = q.shift();
      var ns = neighborList(p[0], p[1]);
      for (var i = 0; i < ns.length; i++) {
        var key = ns[i][0] + ',' + ns[i][1];
        if (attached[key] || !grid[ns[i][0]][ns[i][1]]) continue;
        attached[key] = true;
        q.push([ns[i][0], ns[i][1]]);
      }
    }
    var count = 0, bx = 0, by = 0;
    for (var r = 0; r < ROWS; r++) {
      var cols = colsInRow(r);
      for (var c2 = 0; c2 < cols; c2++) {
        if (!grid[r][c2]) continue;
        if (attached[r + ',' + c2]) continue;
        var x = cellX(r, c2), y = cellY(r);
        falling.push({
          x: x, y: y, vx: (rnd() - 0.5) * 170, vy: -70 - rnd() * 130,
          type: grid[r][c2].type, rot: 0, vr: (rnd() - 0.5) * 7, age: 0, delay: 0.02 * count
        });
        grid[r][c2] = null;
        count++; bx += x; by += y;
      }
    }
    if (count > 0) {
      var bonus = count * 20 * mult;
      score += bonus;
      stats.drops += count;
      addText(t('hudDropBonus', { n: fmt(bonus) }), bx / count, by / count, '#7dffb0', 24, 1.15);
      if (audio) audio.drop(count);
      shake = Math.max(shake, Math.min(0.85, 0.2 + count * 0.03));
    }
    return count;
  }

  function explodeBombAt(r, c) {
    combo = Math.min(99, combo + 1);
    if (combo > maxCombo) maxCombo = combo;
    var mult = Math.min(COMBO_MAX, combo);
    var cx0 = cellX(r, c), cy0 = cellY(r, c);
    var queue = [[r, c]];
    var destroyed = 0, chain = 0, bombsExploded = 0;
    while (queue.length && chain < 8) {
      var cell = queue.shift();
      if (!grid[cell[0]][cell[1]]) continue;
      var bx = cellX(cell[0], cell[1]), by = cellY(cell[0]);
      var toKill = [[cell[0], cell[1]]];
      for (var rr = 0; rr < ROWS; rr++) {
        var cols = colsInRow(rr);
        var yy = cellY(rr);
        if (Math.abs(yy - by) > BOMB_RADIUS + R) continue;
        for (var cc = 0; cc < cols; cc++) {
          if (!grid[rr][cc]) continue;
          if (rr === cell[0] && cc === cell[1]) continue;
          var dx = cellX(rr, cc) - bx, dy = yy - by;
          if (dx * dx + dy * dy <= BOMB_RADIUS * BOMB_RADIUS) toKill.push([rr, cc]);
        }
      }
      bombsExploded++;
      for (var i = 0; i < toKill.length; i++) {
        var kr = toKill[i][0], kc = toKill[i][1];
        var b = grid[kr][kc];
        if (!b) continue;
        // a bomb caught in the blast is left in place for its own (chained) explosion
        if (b.type === 'bomb' && !(kr === cell[0] && kc === cell[1]) && chain < 7) {
          queue.push([kr, kc]);
          continue;
        }
        spawnPop(cellX(kr, kc), cellY(kr), b.type, true);
        grid[kr][kc] = null;
        destroyed++; stats.pops++;
        if (b.type === 'rainbow') stats.rainbows++;
      }
      rings.push({ x: bx, y: by, r: 22, rMax: BOMB_RADIUS + 18, life: 0.42, maxLife: 0.42, color: '#ff9d3c' });
      rings.push({ x: bx, y: by, r: 8, rMax: BOMB_RADIUS * 0.72, life: 0.3, maxLife: 0.3, color: '#ffd24a' });
      chain++;
    }
    stats.bombs += bombsExploded;
    var gained = destroyed * 15 * mult;
    score += gained;
    shake = Math.max(shake, 0.95);
    flash = Math.max(flash, 0.5);
    addText('+' + fmt(gained), cx0, cy0, '#ffd24a', 28, 1.0);
    if (mult >= 2) addText(t('hudCombo', { n: mult }), cx0, cy0 - 30, '#ff8adf', 19, 1.05);
    if (audio) audio.bomb();
    var dropped = dropFloating(mult);
    lastResolve = { kind: 'bomb', popped: destroyed, dropped: dropped, combo: combo, mult: mult, gained: gained };
    return gained;
  }

  function resolvePlacement(r, c) {
    var b = grid[r][c];
    if (!b) return null;
    if (b.type === 'bomb') {
      explodeBombAt(r, c);
      return lastResolve;
    }
    var group = findGroup(r, c);
    if (group && group.length >= 3) {
      combo = Math.min(99, combo + 1);
      if (combo > maxCombo) maxCombo = combo;
      var mult = Math.min(COMBO_MAX, combo);
      var gained = popCells(group, mult);
      var dropped = dropFloating(mult);
      lastResolve = { kind: 'pop', popped: group.length, dropped: dropped, combo: combo, mult: mult, gained: gained };
    } else {
      combo = 0;
      lastResolve = { kind: 'attach', popped: 0, dropped: 0, combo: 0, mult: 1, gained: 0 };
      if (audio) audio.miss();
    }
    return lastResolve;
  }

  function checkBoardCleared() {
    if (gridCount() > 0) return false;
    var bonus = 500 * stage;
    score += bonus;
    stats.clears++;
    combo = 0;
    addText(t('hudClear', { n: fmt(bonus) }), W / 2, 392, '#ffd24a', 34, 1.7);
    if (audio) audio.stageClear();
    stage++;
    if (audio) audio.setIntensity(stage);
    var rows = Math.min(7, INITIAL_ROWS + Math.min(2, stage - 1));
    resetBoard(rows);
    shotsLeft = SHOTS_PER_DROP; dropTimer = 0;
    if (state === 'playing') addText(t('hudStageStart', { n: stage }), W / 2, 452, '#5ff3ff', 28, 1.4);
    return true;
  }

  function descend() {
    if (state !== 'playing') return false;
    parityBase ^= 1;
    var newRow = new Array(MAX_COLS);
    for (var z = 0; z < MAX_COLS; z++) newRow[z] = null;
    var cols = colsInRow(0);
    for (var c = 0; c < cols; c++) newRow[c] = { type: randColor(), born: gameTime };
    grid.unshift(newRow);
    while (grid.length > ROWS) grid.pop();
    stats.descents++;
    shotsLeft = SHOTS_PER_DROP;
    dropTimer = 0;
    shake = Math.max(shake, 0.45);
    flash = Math.max(flash, 0.25);
    addText(t('hudCeiling'), W / 2, TOP_Y + 170, '#ff5c7a', 30, 1.15);
    if (audio) { audio.descend(); audio.setIntensity(stage); }
    if (checkDanger()) gameOver('danger');
    return true;
  }

  function landShot(s) {
    var type = s.type;
    shot = null;
    shotsResolved++;
    var cell = snapCell(s.x, s.y);
    if (!cell) {
      if (audio) audio.attach();
      gameOver('full');
      return;
    }
    grid[cell.r][cell.c] = { type: type, born: gameTime };
    if (audio) audio.attach();
    rings.push({ x: cellX(cell.r, cell.c), y: cellY(cell.r), r: R + 6, rMax: R + 16, life: 0.16, maxLife: 0.16, color: '#ffffff' });
    resolvePlacement(cell.r, cell.c);
    if (state !== 'playing') return;
    if (checkBoardCleared()) return;
    if (checkDanger()) { gameOver('danger'); return; }
    if (shotsLeft <= 0 && !shot) descend();
  }

  // ------------------------------------------------------------------ update
  function updateShot(dt) {
    var s = shot;
    var steps = Math.max(1, Math.ceil(SHOT_SPEED * dt / 5));
    var dts = dt / steps;
    for (var i = 0; i < steps; i++) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 8) s.trail.shift();
      s.x += s.vx * dts; s.y += s.vy * dts;
      if (s.x < WALL_L + R) { s.x = WALL_L + R; s.vx = Math.abs(s.vx); s.bounces++; if (audio) audio.bounce(); }
      else if (s.x > WALL_R - R) { s.x = WALL_R - R; s.vx = -Math.abs(s.vx); s.bounces++; if (audio) audio.bounce(); }
      if (s.y <= TOP_Y + R) { landShot(s); return; }
      if (hitsBubble(s.x, s.y)) { landShot(s); return; }
    }
  }

  function updateFalling(dt) {
    for (var i = falling.length - 1; i >= 0; i--) {
      var f = falling[i];
      if (f.delay > 0) { f.delay -= dt; continue; }
      f.age += dt;
      f.vy += FALL_GRAVITY * dt;
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      f.rot += f.vr * dt;
      if (f.y > H + 70) falling.splice(i, 1);
    }
  }

  function updateFx(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
      p.vx *= (1 - Math.min(0.9, dt * 1.4));
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (var j = rings.length - 1; j >= 0; j--) {
      var r = rings[j];
      r.r += (r.rMax - r.r) * Math.min(1, dt * 12);
      r.life -= dt;
      if (r.life <= 0) rings.splice(j, 1);
    }
    for (var k = texts.length - 1; k >= 0; k--) {
      var tx = texts[k];
      tx.y += tx.vy * dt;
      tx.vy *= (1 - Math.min(0.9, dt * 1.2));
      tx.life -= dt;
      if (tx.life <= 0) texts.splice(k, 1);
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 2.2);
    if (flash > 0) flash = Math.max(0, flash - dt * 1.7);
  }

  function update(dt) {
    if (state !== 'playing') return;
    gameTime += dt;
    if (!shot) {
      var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (dir) aim = clamp(aim + dir * AIM_KEY_SPEED * dt, -AIM_LIMIT, AIM_LIMIT);
    }
    if (shot) updateShot(dt);
    updateFalling(dt);
    updateFx(dt);
    if (state !== 'playing') return;
    dropTimer += dt;
    if (!shot && dropTimer >= DROP_TIME) descend();
  }

  // ------------------------------------------------------------------ rendering
  function drawBackground(now) {
    var ctx = ctx2d;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0e0836');
    g.addColorStop(0.55, '#0a0528');
    g.addColorStop(1, '#050218');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // soft glowing background bubbles
    for (var i = 0; i < bgBubbles.length; i++) {
      var b = bgBubbles[i];
      var y = b.y - ((now * b.sp) % (H + 120)) + 60;
      if (y < -60) y += H + 120;
      var wob = Math.sin(now * 0.6 + b.ph) * 12;
      ctx.beginPath();
      ctx.arc(b.x + wob, y, b.r, 0, TAU);
      ctx.fillStyle = hexA(COLORS[i % COLORS.length], b.a);
      ctx.fill();
    }
  }

  function drawField(now) {
    var ctx = ctx2d;
    // side walls
    var wg = ctx.createLinearGradient(0, TOP_Y, 0, LY + 20);
    wg.addColorStop(0, 'rgba(95,243,255,.55)');
    wg.addColorStop(0.5, 'rgba(165,139,255,.35)');
    wg.addColorStop(1, 'rgba(255,95,224,.5)');
    ctx.strokeStyle = wg;
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(95,243,255,.6)';
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(WALL_L, TOP_Y); ctx.lineTo(WALL_L, LY + 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(WALL_R, TOP_Y); ctx.lineTo(WALL_R, LY + 40); ctx.stroke();
    ctx.shadowBlur = 0;

    // ceiling bar
    var cg = ctx.createLinearGradient(WALL_L, 0, WALL_R, 0);
    cg.addColorStop(0, '#5ff3ff');
    cg.addColorStop(0.5, '#a58bff');
    cg.addColorStop(1, '#ff5fe0');
    ctx.save();
    ctx.shadowColor = 'rgba(165,139,255,.85)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = cg;
    roundRectPath(ctx, WALL_L - 6, TOP_Y - 12, (WALL_R - WALL_L) + 12, 12, 6);
    ctx.fill();
    ctx.restore();
    // ceiling teeth
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (var x = WALL_L + 8; x < WALL_R - 4; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, TOP_Y);
      ctx.lineTo(x + 5, TOP_Y + 5);
      ctx.lineTo(x + 10, TOP_Y);
      ctx.closePath();
      ctx.fill();
    }

    // danger line
    var m = maxRowUsed();
    var dangerNear = m >= 0 && (cellY(m) + R) >= DANGER_Y - 2 * ROW_H - 10;
    var pulse = dangerNear ? (0.65 + 0.35 * Math.sin(now * 9)) : 0.42;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,59,92,' + pulse.toFixed(3) + ')';
    ctx.lineWidth = dangerNear ? 3 : 2;
    ctx.setLineDash([12, 9]);
    ctx.shadowColor = 'rgba(255,59,92,.8)';
    ctx.shadowBlur = dangerNear ? 14 : 6;
    ctx.beginPath(); ctx.moveTo(WALL_L, DANGER_Y); ctx.lineTo(WALL_R, DANGER_Y); ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
    ctx.font = '900 13px ' + FONT;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,110,130,' + (dangerNear ? 0.95 : 0.55) + ')';
    ctx.fillText(t('hudDanger'), WALL_R - 6, DANGER_Y - 5);
    ctx.textAlign = 'left';
  }

  function drawBubble(ctx, x, y, type, r, now, opts) {
    opts = opts || {};
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var wob = opts.wobble || 0;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    if (wob) ctx.scale(1 + wob * 0.11, 1 - wob * 0.11);

    var base = bubbleColorOf(type, now);
    var isNum = typeof type === 'number';
    var isRainbow = type === 'rainbow';
    var isBomb = type === 'bomb';

    if (!opts.ghost) {
      // soft glow
      ctx.save();
      ctx.shadowColor = isRainbow ? 'hsla(' + Math.round((now * 140) % 360) + ',100%,70%,.9)' : base;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, TAU);
      ctx.fillStyle = isNum ? base : (isBomb ? '#2a0f3a' : base);
      ctx.fill();
      ctx.restore();

      // body shading
      var grad = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.12, 0, 0, r * 1.08);
      if (isNum) {
        grad.addColorStop(0, shade(base, 0.62));
        grad.addColorStop(0.45, base);
        grad.addColorStop(1, shade(base, -0.42));
      } else if (isRainbow) {
        var h = Math.round((now * 140) % 360);
        grad.addColorStop(0, 'hsl(' + ((h + 40) % 360) + ',100%,84%)');
        grad.addColorStop(0.4, 'hsl(' + h + ',100%,68%)');
        grad.addColorStop(0.72, 'hsl(' + ((h + 110) % 360) + ',96%,62%)');
        grad.addColorStop(1, 'hsl(' + ((h + 220) % 360) + ',92%,52%)');
      } else {
        grad.addColorStop(0, '#6a2a78');
        grad.addColorStop(0.5, '#2a0f3a');
        grad.addColorStop(1, '#12041c');
      }
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();

      // neon rim
      ctx.lineWidth = 2;
      ctx.strokeStyle = isNum ? 'rgba(255,255,255,.42)' : (isRainbow ? 'rgba(255,255,255,.85)' : 'rgba(255,157,60,.75)');
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.2, 0, TAU);
      ctx.stroke();

      // gloss highlight
      ctx.save();
      ctx.rotate(-0.55);
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.44, r * 0.34, r * 0.19, 0, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = hexA(isNum ? base : '#ffffff', 0.16);
      ctx.fill();
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = isNum ? base : '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (opts.noFace) { ctx.restore(); return; }

    if (isBomb) {
      // pulsing core
      var pr = r * (0.36 + 0.06 * Math.sin(now * 10));
      var cg = ctx.createRadialGradient(0, 0, 1, 0, 0, pr * 1.6);
      cg.addColorStop(0, '#fff6c8');
      cg.addColorStop(0.4, '#ffb347');
      cg.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.beginPath();
      ctx.arc(0, 0, pr * 1.6, 0, TAU);
      ctx.fillStyle = cg;
      ctx.fill();
      // fuse spark
      ctx.strokeStyle = '#ffd24a';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r * 0.42, -r * 0.62);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.98, r * 0.5, -r * 1.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.5, -r * 1.16, 3.4 + Math.sin(now * 22) * 1.1, 0, TAU);
      ctx.fillStyle = '#fff3a8';
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
      // eyes
      drawFace(ctx, r, '#150520', true);
    } else {
      drawFace(ctx, r, '#120a2a', false);
      if (isRainbow) {
        // sparkle
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        drawStar(ctx, r * 0.52, -r * 0.6, 4.2 + Math.sin(now * 8) * 0.8);
      }
    }
    ctx.restore();
  }

  function drawFace(ctx, r, ink, stern) {
    // two round eyes + tiny smile — the "dongle" face
    var ex = r * 0.3, ey = -r * 0.04, er = r * 0.23;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-ex, ey, er, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
    ctx.fillStyle = ink;
    if (stern) {
      // determined slanted eyes for the bomb
      ctx.save();
      ctx.translate(-ex, ey); ctx.rotate(0.3);
      ctx.beginPath(); ctx.ellipse(0, 0, er * 0.62, er * 0.4, 0, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(ex, ey); ctx.rotate(-0.3);
      ctx.beginPath(); ctx.ellipse(0, 0, er * 0.62, er * 0.4, 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(-ex + r * 0.03, ey + r * 0.04, er * 0.52, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + r * 0.03, ey + r * 0.04, er * 0.52, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(-ex - r * 0.03, ey - r * 0.02, er * 0.18, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex - r * 0.03, ey - r * 0.02, er * 0.18, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.6, r * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (stern) ctx.arc(0, r * 0.26, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
    else ctx.arc(0, r * 0.2, r * 0.24, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }

  function drawStar(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * TAU;
      var rad = i % 2 === 0 ? size : size * 0.36;
      var px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGrid(now) {
    var ctx = ctx2d;
    for (var r = 0; r < ROWS; r++) {
      var cols = colsInRow(r);
      for (var c = 0; c < cols; c++) {
        var b = grid[r][c];
        if (!b) continue;
        var age = gameTime - b.born;
        var wob = (age >= 0 && age < 0.55) ? Math.exp(-age * 8) * Math.sin(age * 30) : 0;
        drawBubble(ctx, cellX(r, c), cellY(r), b.type, R, now, { wobble: wob });
      }
    }
  }

  function drawFalling(now) {
    var ctx = ctx2d;
    for (var i = 0; i < falling.length; i++) {
      var f = falling[i];
      if (f.delay > 0) continue;
      var alpha = clamp(1 - (f.y - 640) / 300, 0.15, 1);
      drawBubble(ctx, f.x, f.y, f.type, R, now, { alpha: alpha, rot: f.rot, noFace: false });
    }
  }

  function drawShot(now) {
    if (!shot) return;
    var ctx = ctx2d;
    for (var i = 0; i < shot.trail.length; i++) {
      var p = shot.trail[i];
      var a = (i + 1) / shot.trail.length * 0.28;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * (0.45 + 0.5 * (i / shot.trail.length)), 0, TAU);
      ctx.fillStyle = hexA(typeof shot.type === 'number' ? COLORS[shot.type] : '#ffffff', a);
      ctx.fill();
    }
    drawBubble(ctx, shot.x, shot.y, shot.type, R, now, {});
  }

  function drawPreview(now) {
    var ctx = ctx2d;
    var tr = traceShot(aim, cur);
    var col = bubbleColorOf(cur, now);
    ctx.save();
    var pts = tr.points;
    for (var i = 3; i < pts.length; i += 2) {
      var p = pts[i];
      var a = clamp(0.78 - (i / pts.length) * 0.36, 0.3, 0.8);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, TAU);
      ctx.fillStyle = hexA(isNumColor(cur) ? COLORS[cur] : '#ffffff', a);
      ctx.fill();
    }
    // bounce markers
    for (var j = 0; j < pts.length; j++) {
      if (!pts[j].bounce) continue;
      ctx.beginPath();
      ctx.arc(pts[j].x, pts[j].y, 7, 0, TAU);
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (tr.cell) {
      var gx = cellX(tr.cell.r, tr.cell.c), gy = cellY(tr.cell.r);
      drawBubble(ctx, gx, gy, cur, R, now, { ghost: true, noFace: true });
    }
    ctx.restore();
  }

  function isNumColor(type) { return typeof type === 'number'; }

  function drawLauncher(now) {
    var ctx = ctx2d;
    // aim beam
    ctx.save();
    ctx.translate(LX, LY);
    ctx.rotate(aim);
    var bg = ctx.createLinearGradient(0, -60, 0, 0);
    bg.addColorStop(0, 'rgba(95,243,255,.85)');
    bg.addColorStop(1, 'rgba(165,139,255,.25)');
    ctx.fillStyle = bg;
    roundRectPath(ctx, -9, -58, 18, 58, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -9, -58, 18, 58, 8);
    ctx.stroke();
    ctx.restore();

    // base
    ctx.save();
    ctx.beginPath();
    ctx.arc(LX, LY, 34, 0, TAU);
    var g = ctx.createRadialGradient(LX - 8, LY - 10, 4, LX, LY, 34);
    g.addColorStop(0, '#2a1a70');
    g.addColorStop(1, '#0c0630');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(125,233,255,.55)';
    ctx.shadowColor = 'rgba(125,233,255,.7)';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();

    // current bubble at the launcher
    if (!shot) {
      var pulse = 1 + 0.03 * Math.sin(now * 6);
      drawBubble(ctx, LX, LY, cur, R * pulse, now, {});
      if (cur === 'rainbow' || cur === 'bomb') {
        ctx.font = '900 12px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = cur === 'rainbow' ? '#ffb8f4' : '#ffb347';
        ctx.fillText(t(cur === 'rainbow' ? 'hudRainbow' : 'hudBomb'), LX, LY + 36);
        ctx.textAlign = 'left';
      }
    }

    // NEXT preview (bottom-left)
    var nx = LX - 104, ny = LY + 2;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(nx, ny, 22, 0, TAU);
    ctx.fillStyle = 'rgba(12,8,46,.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,180,255,.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawBubble(ctx, nx, ny, next, 15, now, {});
    ctx.font = '900 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(160,180,230,.85)';
    ctx.fillText(t('hudNext'), nx, ny - 26);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawFx(now) {
    var ctx = ctx2d;
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var k = 1 - r.life / r.maxLife;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.strokeStyle = hexAColor(r.color, (1 - k) * 0.9);
      ctx.lineWidth = 3.4 * (1 - k) + 1;
      ctx.stroke();
    }
    for (var j = 0; j < particles.length; j++) {
      var p = particles[j];
      var a = clamp(p.life / p.maxLife, 0, 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.6), 0, TAU);
      ctx.fillStyle = hexAColor(p.color, a);
      ctx.fill();
    }
    for (var k = 0; k < texts.length; k++) {
      var tx = texts[k];
      var ta = clamp(tx.life / tx.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, ta * 1.6);
      ctx.font = '900 ' + tx.size + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, tx.size * 0.18);
      ctx.strokeStyle = 'rgba(5,3,22,.85)';
      ctx.strokeText(tx.text, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.shadowColor = tx.color;
      ctx.shadowBlur = 12;
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.restore();
    }
  }

  function hexAColor(color, a) {
    if (color.charAt(0) === '#') return hexA(color, a);
    // hsl(...) -> hsla(...)
    if (color.indexOf('hsl(') === 0) return color.replace('hsl(', 'hsla(').replace(')', ',' + a + ')');
    return color;
  }

  function drawHud(now) {
    var ctx = ctx2d;
    // score (top-left)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '900 11px ' + FONT;
    ctx.fillStyle = 'rgba(160,180,235,.82)';
    ctx.fillText(t('hudScore'), 16, 22);
    ctx.font = '900 27px ' + MONO;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(125,233,255,.75)';
    ctx.shadowBlur = 10;
    ctx.fillText(fmt(score), 15, 50);
    ctx.shadowBlur = 0;

    ctx.font = '800 12px ' + FONT;
    var st = t('hudStage') + ' ' + stage;
    ctx.fillStyle = '#9fe9ff';
    ctx.fillText(st, 16, 70);
    if (combo >= 2) {
      var cw = ctx.measureText(st).width;
      ctx.fillStyle = '#ffd24a';
      ctx.fillText('· ' + t('hudCombo', { n: Math.min(COMBO_MAX, combo) }), 16 + cw + 8, 70);
    }

    // drop countdown meter (centre)
    var mx = 238, mw = 196;
    var remainTime = Math.max(0, DROP_TIME - dropTimer);
    ctx.font = '800 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = remainTime < 3 ? '#ff8d9e' : '#cfe0ff';
    ctx.fillText(t('hudDropIn', { n: Math.max(0, shotsLeft), t: remainTime.toFixed(1) }), mx + mw / 2 - 12, 22);
    // bar background
    roundRectPath(ctx, mx, 30, mw, 9, 4.5);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fill();
    // bar fill (time) — flips to red as the ceiling is about to drop
    var ratio = clamp(dropTimer / DROP_TIME, 0, 1);
    var fw = Math.max(2, mw * ratio);
    var barCol = ratio > 0.75 ? '#ff4f6e' : (ratio > 0.45 ? '#ffd24a' : '#5ff3ff');
    roundRectPath(ctx, mx, 30, fw, 9, 4.5);
    ctx.fillStyle = barCol;
    ctx.shadowColor = barCol;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
    // shot pips
    for (var i = 0; i < SHOTS_PER_DROP; i++) {
      var px = mx + (i + 0.5) * (mw / SHOTS_PER_DROP);
      ctx.beginPath();
      ctx.arc(px, 46, 3, 0, TAU);
      ctx.fillStyle = i < shotsLeft ? 'rgba(125,233,255,.85)' : 'rgba(255,255,255,.16)';
      ctx.fill();
    }
    ctx.textAlign = 'left';
  }

  function render(now) {
    if (!ctx2d) return;
    renderTime = now;
    var ctx = ctx2d;
    ctx.save();
    if (shake > 0) {
      var sx = (Math.random() - 0.5) * shake * 12;
      var sy = (Math.random() - 0.5) * shake * 12;
      ctx.translate(sx, sy);
    }
    drawBackground(now);
    drawField(now);
    drawGrid(now);
    drawFalling(now);
    drawShot(now);
    if (state === 'playing' && !shot) drawPreview(now);
    drawLauncher(now);
    drawFx(now);
    ctx.restore();
    drawHud(now);
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.42).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ------------------------------------------------------------------ input & wiring
  function toggleMute() {
    save.muted = !save.muted;
    if (audio) audio.setMuted(save.muted);
    syncButtons();
    persist();
  }
  function toggleLang() {
    save.lang = save.lang === 'ko' ? 'en' : 'ko';
    persist();
    applyLang();
    if (audio) audio.click();
  }

  function canvasPos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }

  function onKeyDown(e) {
    var code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') {
      keys.left = true;
      if (state === 'playing') e.preventDefault();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      keys.right = true;
      if (state === 'playing') e.preventDefault();
    } else if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing') pause(); else if (state === 'paused') resume();
    } else if (code === 'KeyM') {
      toggleMute();
    } else if (code === 'Space') {
      if (e.repeat) { if (state === 'playing') e.preventDefault(); return; }
      if (state === 'playing') { e.preventDefault(); fire(); }
      else if (state === 'start') { e.preventDefault(); startRun(); }
      else if (state === 'paused') { e.preventDefault(); resume(); }
      else if (state === 'over') { e.preventDefault(); startRun(); }
    } else if (code === 'Enter') {
      if (e.repeat) return;
      if (state === 'start') { e.preventDefault(); startRun(); }
      else if (state === 'paused') { e.preventDefault(); resume(); }
      else if (state === 'over') { e.preventDefault(); startRun(); }
    }
  }
  function onKeyUp(e) {
    var code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
  }

  function bindEvents() {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing') return;
      if (e.cancelable) e.preventDefault();
      var p = canvasPos(e);
      setAimFromPoint(p.x, p.y);
      activePointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (state !== 'playing') return;
      if (activePointer === e.pointerId || (e.pointerType === 'mouse' && activePointer === null)) {
        var p = canvasPos(e);
        setAimFromPoint(p.x, p.y);
      }
    });
    canvas.addEventListener('pointerup', function (e) {
      if (activePointer !== e.pointerId) return;
      activePointer = null;
      if (state !== 'playing') return;
      var p = canvasPos(e);
      setAimFromPoint(p.x, p.y);
      fire();
    });
    canvas.addEventListener('pointercancel', function (e) {
      if (activePointer === e.pointerId) activePointer = null;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function wire(id, fn) {
      var el = byId(id);
      if (!el) return;
      el.addEventListener('click', function () {
        if (el.blur) el.blur();
        fn();
      });
    }
    wire('btn-play', function () { startRun(); });
    wire('btn-pause', function () { if (state === 'playing') pause(); else if (state === 'paused') resume(); });
    wire('btn-mute', function () { toggleMute(); if (audio) audio.click(); });
    wire('btn-lang', function () { toggleLang(); });
    wire('btn-resume', function () { resume(); });
    wire('btn-restart-pause', function () { startRun(); });
    wire('btn-menu-pause', function () { toMenu(); });
    wire('btn-retry', function () { startRun(); });
    wire('btn-menu', function () { toMenu(); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'playing') pause();
    });
  }

  // ------------------------------------------------------------------ main loop / debug
  var lastT = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0.0001, (now - lastT) / 1000));
    lastT = now;
    if (!frozen) update(dt);
    render(now / 1000);
    global.requestAnimationFrame(frame);
  }

  function simulate(sec) {
    var dt = 1 / 60;
    var n = Math.max(1, Math.round(sec / dt));
    for (var i = 0; i < n; i++) update(dt);
    render(performance.now() / 1000);
  }

  var api = {
    version: VERSION,
    W: W, H: H, R: R, D: D, ROW_H: ROW_H, TOP_Y: TOP_Y, DANGER_Y: DANGER_Y,
    LX: LX, LY: LY, WALL_L: WALL_L, WALL_R: WALL_R,
    ROWS: ROWS, MAX_COLS: MAX_COLS, COLORS: COLORS,
    SHOTS_PER_DROP: SHOTS_PER_DROP, DROP_TIME: DROP_TIME, SPECIAL_EVERY: SPECIAL_EVERY, BOMB_RADIUS: BOMB_RADIUS,
    INITIAL_ROWS: INITIAL_ROWS, SHOT_SPEED: SHOT_SPEED, COMBO_MAX: COMBO_MAX, AIM_LIMIT: AIM_LIMIT,
    startRun: startRun, pause: pause, resume: resume, toMenu: toMenu,
    fire: fire, shootAt: function (a) { aim = clamp(a, -AIM_LIMIT, AIM_LIMIT); return fire(); },
    simulate: simulate, update: update, render: render,
    cellX: cellX, cellY: cellY, colsInRow: colsInRow, neighbors: neighborList,
    trace: function (ang, type) { return traceShot(ang === undefined ? aim : ang, type === undefined ? cur : type); },
    snapshot: function () {
      return {
        state: state, score: score, stage: stage, combo: combo, maxCombo: maxCombo,
        shotsLeft: shotsLeft, dropTimer: Math.round(dropTimer * 1000) / 1000,
        aim: Math.round(aim * 1000) / 1000, cur: cur, next: next,
        gridCount: gridCount(), maxRow: maxRowUsed(), shot: shot ? { x: Math.round(shot.x), y: Math.round(shot.y), type: shot.type, bounces: shot.bounces } : null,
        lastResolve: lastResolve, stats: JSON.parse(JSON.stringify(stats))
      };
    }
  };
  function defGetter(name, fn) { Object.defineProperty(api, name, { get: fn, enumerable: true }); }
  defGetter('state', function () { return state; });
  defGetter('score', function () { return score; });
  defGetter('stage', function () { return stage; });
  defGetter('combo', function () { return combo; });
  defGetter('maxCombo', function () { return maxCombo; });
  defGetter('shotsLeft', function () { return shotsLeft; });
  defGetter('dropTimer', function () { return dropTimer; });
  defGetter('shotsFired', function () { return shotsFired; });
  defGetter('shotsResolved', function () { return shotsResolved; });
  defGetter('aim', function () { return aim; });
  defGetter('cur', function () { return cur; });
  defGetter('next', function () { return next; });
  defGetter('shot', function () { return shot; });
  defGetter('grid', function () { return grid; });
  defGetter('gridCount', function () { return gridCount(); });
  defGetter('maxRow', function () { return maxRowUsed(); });
  defGetter('particles', function () { return particles; });
  defGetter('rings', function () { return rings; });
  defGetter('texts', function () { return texts; });
  defGetter('falling', function () { return falling; });
  defGetter('stats', function () { return stats; });
  defGetter('save', function () { return save; });
  defGetter('lang', function () { return save.lang; });
  defGetter('muted', function () { return save.muted; });
  defGetter('frozen', function () { return frozen; });
  defGetter('lastResolve', function () { return lastResolve; });
  defGetter('parityBase', function () { return parityBase; });

  api.debug = {
    newRun: function () { freezeOff(); resetRun(); setState('playing'); hideScreens(); },
    freeze: function (b) { frozen = !!b; },
    setSeed: function (n) { rnd = mulberry32(n); },
    setRandom: function () { rnd = Math.random; },
    setAim: function (a) { aim = clamp(a, -AIM_LIMIT, AIM_LIMIT); },
    setCur: function (type) { cur = type; },
    setNext: function (type) { next = type; },
    setScore: function (n) { score = Math.max(0, Math.floor(n)); },
    setStage: function (n) { stage = Math.max(1, Math.floor(n)); },
    setCombo: function (n) { combo = Math.max(0, Math.floor(n)); },
    setMaxCombo: function (n) { maxCombo = Math.max(0, Math.floor(n)); },
    setStats: function (o) { if (o && typeof o === 'object') { for (var k in o) if (typeof o[k] === 'number') stats[k] = o[k]; } },
    setShotsLeft: function (n) { shotsLeft = Math.max(0, Math.floor(n)); },
    setDropTimer: function (t) { dropTimer = Math.max(0, t); },
    setFalling: function (arr) { falling = arr || []; },
    clearGrid: function () { emptyGrid(); },
    resetBoard: function (rows) { resetBoard(rows === undefined ? INITIAL_ROWS : rows); },
    place: function (r, c, type) { if (validCell(r, c)) { grid[r][c] = { type: type, born: -100 }; return true; } return false; },
    remove: function (r, c) { if (validCell(r, c)) grid[r][c] = null; },
    fillRow: function (r, type) {
      var cols = colsInRow(r);
      for (var c = 0; c < cols; c++) grid[r][c] = { type: type === undefined ? randColor() : type, born: -100 };
    },
    descend: function () { return descend(); },
    snapCell: function (x, y) { return snapCell(x, y); },
    trace: function (ang, type) { return traceShot(ang === undefined ? aim : ang, type === undefined ? cur : type); },
    resolveAt: function (r, c) { return resolvePlacement(r, c); },
    dropFloating: function (mult) { return dropFloating(mult || 1); },
    checkDanger: function () { return checkDanger(); },
    checkCleared: function () { return checkBoardCleared(); },
    forceOver: function () { if (state === 'playing') gameOver('debug'); },
    ghost: function () { /* kept for API symmetry: bubbles never kill directly */ },
    setTime: function (v) { gameTime = v; }
  };
  function freezeOff() { /* reset the frame timer so the first dt after a manual run is small */ lastT = performance.now(); }

  // ------------------------------------------------------------------ boot
  function init() {
    canvas = byId('game');
    ctx2d = canvas.getContext('2d');
    save = loadSave();
    audio = global.PopAudio ? new global.PopAudio() : null;
    if (audio) audio.setMuted(save.muted);
    rnd = mulberry32(0x5eed1234);
    // background bubble field
    var bgRnd = mulberry32(77);
    for (var i = 0; i < 18; i++) {
      bgBubbles.push({
        x: bgRnd() * W, y: bgRnd() * H, r: 12 + bgRnd() * 30,
        sp: 8 + bgRnd() * 18, a: 0.05 + bgRnd() * 0.08, ph: bgRnd() * TAU
      });
    }
    resetRun();
    bindEvents();
    applyLang();
    updateStartInfo();
    syncButtons();
    setState('start');
    showScreen('screen-start');
    global.__NEONPOP__ = api;
    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
