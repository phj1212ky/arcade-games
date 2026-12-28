/* NEON BREAKER — 하이퍼 벽돌깨기 (v1.1.0 — 하드코어 밸런스)
   Original neon brick-breaker arcade game.
   Vanilla JS + Canvas 2D + Web Audio API. All art is drawn procedurally;
   no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.1.0';
  var W = 540, H = 840;
  var TAU = Math.PI * 2;
  var SAVE_KEY = 'neonbreaker.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ field geometry
  var FIELD = { left: 10, right: W - 10, top: 64 };
  var HUD_H = 64;
  var COLS = 10;
  var BRICK_W = 48, BRICK_H = 22, GAP = 4, MARGIN_X = 12, TOP_Y = 88, ROW_H = 27;

  var PADDLE_Y = H - 78;
  var PADDLE_H = 14;
  var PADDLE_BASE_W = 74;
  var PADDLE_WIDE_MULT = 1.5;
  var PADDLE_KEY_SPEED = 660;
  var BALL_R = 7;

  var DUR = { wide: 12, laser: 10, fire: 8, slow: 8 };
  var SLOW_FACTOR = 0.62;
  var LASER_CD = 0.42;
  var LASER_SPEED = 920;
  var CAPSULE_SPEED = 155;
  var MAX_BALLS = 12;
  var TNT_RADIUS = 132;
  var CORE_SHOCK_RADIUS = 200;
  var CORE_TNT_DMG = 3;
  var FIRE_DMG = 2;

  var CAP_ORDER = ['multi', 'wide', 'laser', 'fire', 'slow'];
  var CAP_META = {
    multi: { letter: 'M', color: '#5ff3ff' },
    wide: { letter: 'W', color: '#7dffb0' },
    laser: { letter: 'L', color: '#ff5fe0' },
    fire: { letter: 'F', color: '#ffb347' },
    slow: { letter: 'S', color: '#b39bff' }
  };
  var HP_COLOR = { 1: '#5ff3ff', 2: '#40c4ff', 3: '#b57cff', 4: '#ffb347' };
  var PALETTES = [
    ['#37e6ff', '#4fa8ff', '#7c8bff', '#b07cff', '#ff6ad5', '#ff5a8a'],
    ['#ff5fd2', '#c06bff', '#7b7bff', '#41b6ff', '#3df0e0', '#7dffb0'],
    ['#ffd24a', '#ff9f45', '#ff6a5c', '#ff4f9a', '#c95bff', '#6f7bff'],
    ['#7dffb0', '#3df0d0', '#37c8ff', '#5a8bff', '#9b7bff', '#e06bff'],
    ['#ff8a5c', '#ffb347', '#ffe14d', '#a8ff60', '#3df0c0', '#3fb6ff']
  ];

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON BREAKER — 하이퍼 벽돌깨기 | 아케이드 HTML5 웹게임',
      metaDesc: '드래그로 패들을 움직이고 탭해서 공을 발사하는 무료 HTML5 벽돌깨기 아케이드 게임. 파워업 캡슐 5종, 내구도 2~4 블록, 연쇄 폭발 TNT, 이동 블록, 코어 보스 블록.',
      canvasLabel: 'NEON BREAKER 게임 화면',
      logoSub: '하이퍼 벽돌깨기',
      tagline: '드래그로 패들을 움직이고, 탭해서 공을 발사하세요!',
      how1t: '패들 이동', how1d: '드래그 · 마우스 · ← → 키',
      how2t: '공 발사', how2d: '탭 · 클릭 · Space',
      how3t: '파워업', how3d: '캡슐을 받아 강해지세요',
      capM: '멀티볼', capW: '와이드', capL: '레이저', capF: '파이어볼', capS: '슬로우',
      cap_multi: '멀티볼 ×3!', cap_wide: '와이드 패들!', cap_laser: '레이저 캐논!', cap_fire: '파이어볼!', cap_slow: '슬로우!',
      best: '최고 점수', bestStage: '최고 스테이지 {n}',
      play: '플레이 시작',
      keysHint: '←→/A·D 이동 · Space 발사 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      clearStage: '스테이지 {n} 클리어', clearBonus: '클리어 보너스', clearScore: '누적 점수', next: '다음 스테이지 ▶', nextHint: 'Enter / Space 로 계속',
      gameOver: 'GAME OVER', newBest: '신기록!', finalScore: '최종 점수', bestScore: '최고 점수',
      overStage: '도달 스테이지', overBricks: '깬 벽돌', overCombo: '최고 콤보', retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      muteLabel: '소리 끄기', muteTitle: '소리 (M)', pauseLabel: '일시정지', pauseTitle: '일시정지 (P)',
      serveHint: '탭 / 클릭 / SPACE 로 발사',
      hudScore: 'SCORE', hudStage: 'STAGE', hudBricks: '남은 벽돌', hudCore: 'CORE', hudLives: 'LIVES',
      bannerStage: 'STAGE {n}', bannerCore: '⚠ 코어 보스 출현!', bannerMoving: '움직이는 벽돌 주의!', bannerCoreDown: '코어 격파!', bannerLost: '공 놓침!', bannerLivesLeft: '남은 목숨 {n}'
    },
    en: {
      docTitle: 'NEON BREAKER — Hyper Brick Breaker | Free HTML5 Arcade Game',
      metaDesc: 'A free HTML5 brick-breaker arcade game: drag to move the paddle and tap to launch. 5 power-up capsules, armored 2-4 HP blocks, chain-blast TNT, moving bricks and core boss blocks.',
      canvasLabel: 'NEON BREAKER game screen',
      logoSub: 'HYPER BRICK BREAKER',
      tagline: 'Drag to move the paddle, tap to launch the ball!',
      how1t: 'MOVE', how1d: 'Drag · Mouse · Arrow keys',
      how2t: 'LAUNCH', how2d: 'Tap · Click · Space',
      how3t: 'POWER UP', how3d: 'Catch capsules to get stronger',
      capM: 'Multi-ball', capW: 'Wide', capL: 'Laser', capF: 'Fireball', capS: 'Slow',
      cap_multi: 'MULTI-BALL ×3!', cap_wide: 'WIDE PADDLE!', cap_laser: 'LASER CANNON!', cap_fire: 'FIREBALL!', cap_slow: 'SLOW!',
      best: 'Best score', bestStage: 'Best stage {n}',
      play: 'START GAME',
      keysHint: '←→/A·D move · Space launch · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'Taking a short breather…', resume: 'RESUME', restart: 'RESTART', menu: 'Main menu', pauseHint: 'P / Esc also resumes',
      clearStage: 'STAGE {n} CLEAR', clearBonus: 'CLEAR BONUS', clearScore: 'TOTAL SCORE', next: 'NEXT STAGE ▶', nextHint: 'Press Enter / Space to continue',
      gameOver: 'GAME OVER', newBest: 'NEW BEST!', finalScore: 'Final score', bestScore: 'Best score',
      overStage: 'Stage reached', overBricks: 'Bricks broken', overCombo: 'Max combo', retry: 'PLAY AGAIN!', retryHint: 'Press Enter / Space to retry',
      muteLabel: 'Mute sound', muteTitle: 'Sound (M)', pauseLabel: 'Pause', pauseTitle: 'Pause (P)',
      serveHint: 'TAP / CLICK / SPACE TO LAUNCH',
      hudScore: 'SCORE', hudStage: 'STAGE', hudBricks: 'BRICKS', hudCore: 'CORE', hudLives: 'LIVES',
      bannerStage: 'STAGE {n}', bannerCore: '⚠ CORE BOSS!', bannerMoving: 'WATCH THE MOVING BRICKS!', bannerCoreDown: 'CORE DOWN!', bannerLost: 'BALL LOST!', bannerLivesLeft: '{n} lives left'
    }
  };

  // ------------------------------------------------------------------ small utils
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hexRgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hexA(hex, a) { var c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mixHex(hex, to, t) {
    var c = hexRgb(hex);
    return 'rgb(' + Math.round(c[0] + (to[0] - c[0]) * t) + ',' + Math.round(c[1] + (to[1] - c[1]) * t) + ',' + Math.round(c[2] + (to[2] - c[2]) * t) + ')';
  }
  function fmt(n) {
    n = Math.round(n);
    var s = String(Math.abs(n));
    var out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return (n < 0 ? '-' : '') + s + out;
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

  // ------------------------------------------------------------------ stage layouts
  function cellX(c) { return MARGIN_X + c * (BRICK_W + GAP); }
  function cellY(r) { return TOP_Y + r * ROW_H; }

  function genLayout(n) {
    var rng = mulberry32((Math.imul(n, 2654435761) >>> 0) || 7);
    var rows = Math.min(10, 6 + Math.floor(n / 2));
    var core = (n % 3 === 0);
    var maxHp = Math.min(4, 2 + Math.floor(n / 2));
    maxHp = Math.max(3, maxHp);
    var grid = [];
    var r, c;
    for (r = 0; r < rows; r++) { grid.push([]); for (c = 0; c < COLS; c++) grid[r].push('.'); }

    var mvRows = [];
    var mvCount = 1 + Math.floor((n - 4) / 3);
    for (var m = 0; m < mvCount; m++) {
      var rr = rows - 1 - m;
      if (rr > 1) mvRows.push(rr);
    }

    for (r = 0; r < rows; r++) {
      var isMv = mvRows.indexOf(r) >= 0;
      for (c = 0; c < COLS; c++) {
        if (core && r < 2 && c >= 3 && c <= 6) { grid[r][c] = '@'; continue; }
        // keep the lanes beside the core clear so its patrol never overlaps a brick
        if (core && r < 2 && (c === 2 || c === 7)) continue;
        if (isMv && (c === 0 || c === COLS - 1)) continue;
        var gapP = r < 2 ? 0.02 : (r < 4 ? 0.05 : 0.09);
        if (rng() < gapP) continue;
        var hp;
        if (r <= 1) hp = maxHp;
        else if (r <= 3) {
          hp = Math.max(1, maxHp - 1);
          if (maxHp >= 4 && rng() < 0.4) hp = maxHp;
        } else hp = (rng() < 0.3 + 0.08 * (n - 4)) ? Math.min(maxHp, 2) : 1;
        if (r <= 1 && hp > 1 && rng() < 0.12) hp--;
        else if (r > 1 && r <= 3 && hp > 1 && rng() < 0.20) hp--;
        else if (hp < maxHp && rng() < 0.08 + 0.05 * (n - 4)) hp++;
        grid[r][c] = String(Math.min(4, hp));
      }
    }

    // TNT blocks: never on the top two rows or on moving rows
    var tntCount = 2 + Math.floor((n - 3) / 3);
    var cands = [];
    for (r = 2; r < rows; r++) {
      if (mvRows.indexOf(r) >= 0) continue;
      for (c = 0; c < COLS; c++) {
        var ch = grid[r][c];
        if (ch !== '.' && ch !== '@' && ch !== 'T') cands.push([r, c]);
      }
    }
    var placed = 0, guard = 0;
    while (placed < tntCount && cands.length > 0 && guard < 400) {
      guard++;
      var idx = Math.floor(rng() * cands.length) % cands.length;
      var pick = cands.splice(idx, 1)[0];
      grid[pick[0]][pick[1]] = 'T';
      placed++;
    }

    // hardcore floor: the total stage HP must keep rising from stage to stage
    var wantTotal = 200 + 15 * (n - 4);
    var coreHpGuess = core ? (14 + (Math.floor(n / 3) - 1) * 12) : 0;
    var wantAmb = wantTotal - coreHpGuess;
    var curHp = 0;
    for (r = 0; r < rows; r++) for (c = 0; c < COLS; c++) {
      var chh = grid[r][c];
      if (chh === '.' || chh === '@') continue;
      curHp += chh === 'T' ? 1 : parseInt(chh, 10);
    }
    var guardUp = 0;
    while (curHp < wantAmb && guardUp < 12) {
      guardUp++;
      for (r = 0; r < rows && curHp < wantAmb; r++) {
        for (c = 0; c < COLS && curHp < wantAmb; c++) {
          var gch = grid[r][c];
          if (gch === '.' || gch === '@' || gch === 'T') continue;
          var gv = parseInt(gch, 10);
          if (gv < 4) { grid[r][c] = String(gv + 1); curHp++; }
        }
      }
    }

    // safety: always a solid wall (>= 28 bricks besides the core)
    var count = 0;
    for (r = 0; r < rows; r++) for (c = 0; c < COLS; c++) if (grid[r][c] !== '.' && grid[r][c] !== '@') count++;
    for (r = rows - 1; r >= 0 && count < 28; r--) {
      if (mvRows.indexOf(r) >= 0) continue;
      for (c = 0; c < COLS && count < 28; c++) {
        if (grid[r][c] === '.') { grid[r][c] = '1'; count++; }
      }
    }

    var defs = [];
    for (r = 0; r < rows; r++) defs.push({ pat: grid[r].join(''), mv: mvRows.indexOf(r) >= 0 });
    return defs;
  }

  function layoutFor(n) {
    if (n === 1) {
      // Already tough from stage 1: hp2/3 bricks, 2 TNT and a moving bottom row.
      return [
        { pat: '3222222223' },
        { pat: '2322222232' },
        { pat: '222T2222T2' },
        { pat: '3222222233' },
        { pat: '.11111111.', mv: true }
      ];
    }
    if (n === 2) {
      return [
        { pat: '2433324332' },
        { pat: '3342213323' },
        { pat: '121T222T21' },
        { pat: '3332333233' },
        { pat: '.23333332.', mv: true }
      ];
    }
    if (n === 3) {
      return [
        { pat: '44.@@@@.44' },
        { pat: '34.@@@@.43' },
        { pat: '24T3T22322' },
        { pat: '4442433444' },
        { pat: '141T111T41' },
        { pat: '.34444433.', mv: true }
      ];
    }
    return genLayout(n);
  }

  function stageSpeed(n) { return Math.min(640, 398 + 48 * (n - 1)); }
  function stageDrop(n) { return n === 1 ? 0.16 : n === 2 ? 0.14 : n === 3 ? 0.13 : 0.12; }
  function coreHpFor(n) { return 14 + (Math.floor(n / 3) - 1) * 12; }

  var nextBrickId = 1;

  function buildStage(n) {
    var defs = layoutFor(n);
    var bricks = [];
    var coreBox = null;
    defs.forEach(function (d, r) {
      for (var c = 0; c < d.pat.length; c++) {
        if (d.pat.charAt(c) === '@') {
          if (!coreBox) coreBox = { r0: r, r1: r, c0: c, c1: c };
          else {
            coreBox.r0 = Math.min(coreBox.r0, r); coreBox.r1 = Math.max(coreBox.r1, r);
            coreBox.c0 = Math.min(coreBox.c0, c); coreBox.c1 = Math.max(coreBox.c1, c);
          }
        }
      }
    });
    if (coreBox) {
      var cols = coreBox.c1 - coreBox.c0 + 1;
      var rows = coreBox.r1 - coreBox.r0 + 1;
      var cw = cols * BRICK_W + (cols - 1) * GAP;
      var chh = rows * BRICK_H + (rows - 1) * 5;
      var cx = cellX(coreBox.c0), cy = cellY(coreBox.r0);
      var chp = coreHpFor(n);
      bricks.push({
        id: nextBrickId++, kind: 'core', row: coreBox.r0, col: coreBox.c0,
        x: cx, y: cy, w: cw, h: chh, baseX: cx, baseY: cy,
        hp: chp, maxHp: chp, alive: true, hitFlash: 0, _fcd: 0,
        mv: { amp: 56, spd: 0.9, phase: 0, baseX: cx }
      });
    }
    defs.forEach(function (d, r) {
      for (var c = 0; c < d.pat.length; c++) {
        var ch = d.pat.charAt(c);
        if (ch === '.' || ch === '@') continue;
        var x = cellX(c), y = cellY(r);
        var hp = ch === 'T' ? 1 : parseInt(ch, 10);
        bricks.push({
          id: nextBrickId++, kind: ch === 'T' ? 'tnt' : 'normal', row: r, col: c,
          x: x, y: y, w: BRICK_W, h: BRICK_H, baseX: x, baseY: y,
          hp: hp, maxHp: hp, alive: true, hitFlash: 0, _fcd: 0,
          mv: d.mv ? { amp: 20, spd: 1.15, phase: r * 0.85, baseX: x } : null
        });
      }
    });
    return bricks;
  }

  // ------------------------------------------------------------------ state
  var canvas = null, ctx2d = null;
  var audio = null;
  var state = 'start';
  var score = 0, stage = 1, lives = 2, bricksBroken = 0, combo = 0, maxCombo = 0, comboTimer = 0;
  var gameTime = 0, renderTime = 0;
  var bricks = [], balls = [], capsules = [], bolts = [], particles = [], texts = [], rings = [], banners = [];
  var timers = { wide: 0, laser: 0, fire: 0, slow: 0 };
  var laserCd = 0;
  var serving = true;
  var pendingLoss = false;
  var frozen = false;
  var rnd = Math.random;
  var shake = 0;
  var lastBonus = 0;
  var coreRef = null;
  var activePointer = null;
  var lastTs = 0;
  var paddle = { x: W / 2, y: PADDLE_Y, w: PADDLE_BASE_W, h: PADDLE_H, targetX: W / 2, hasTarget: false, vx: 0, flash: 0, squash: 0 };
  var keys = { left: false, right: false };
  var attractBricks = [];
  var stars = [];
  var save = { v: 1, best: 0, bestStage: 0, runs: 0, totalBricks: 0, muted: false, lang: 'ko' };

  // ------------------------------------------------------------------ save / i18n
  function defaultSave() { return { v: 1, best: 0, bestStage: 0, runs: 0, totalBricks: 0, muted: false, lang: 'ko' }; }
  function loadSave() {
    var d = defaultSave();
    try {
      var raw = global.localStorage && global.localStorage.getItem(SAVE_KEY);
      if (!raw) return d;
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        if (typeof o.best === 'number' && isFinite(o.best)) d.best = Math.max(0, Math.floor(o.best));
        if (typeof o.bestStage === 'number' && isFinite(o.bestStage)) d.bestStage = Math.max(0, Math.floor(o.bestStage));
        if (typeof o.runs === 'number' && isFinite(o.runs)) d.runs = Math.max(0, Math.floor(o.runs));
        if (typeof o.totalBricks === 'number' && isFinite(o.totalBricks)) d.totalBricks = Math.max(0, Math.floor(o.totalBricks));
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
    if (state === 'start') updateStartInfo();
    if (state === 'stageclear') { var cs = byId('clear-stage'); if (cs) cs.textContent = t('clearStage', { n: stage }); }
    syncButtons();
  }

  function updateStartInfo() {
    var sb = byId('start-best'); if (sb) sb.textContent = fmt(save.best);
    var ss = byId('start-best-stage');
    if (ss) ss.textContent = save.bestStage > 0 ? t('bestStage', { n: save.bestStage }) : '';
  }

  function syncButtons() {
    var bp = byId('btn-pause'); var bm = byId('btn-mute');
    if (bp) {
      bp.hidden = !(state === 'playing' || state === 'paused');
      bp.classList.toggle('is-paused', state === 'paused');
      bp.setAttribute('aria-label', t('pauseLabel'));
      bp.title = t('pauseTitle');
    }
    if (bm) {
      bm.setAttribute('aria-label', t('muteLabel'));
      bm.title = t('muteTitle');
      bm.setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    }
  }

  // ------------------------------------------------------------------ screen helpers
  var SCREENS = ['screen-start', 'screen-pause', 'screen-clear', 'screen-over'];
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

  // ------------------------------------------------------------------ rules
  function paddleW() { return PADDLE_BASE_W * (timers.wide > 0 ? PADDLE_WIDE_MULT : 1); }
  function targetSpeed() { return stageSpeed(stage) * (timers.slow > 0 ? SLOW_FACTOR : 1); }
  function comboMult() { return 1 + Math.min(3, Math.floor(combo / 5) * 0.5); }
  function countAlive() {
    var n = 0;
    for (var i = 0; i < bricks.length; i++) if (bricks[i].alive) n++;
    return n;
  }
  function rowColor(row) { var p = PALETTES[(stage - 1) % PALETTES.length]; return p[row % p.length]; }
  function hasMoving(list) {
    for (var i = 0; i < list.length; i++) if (list[i].mv && list[i].kind !== 'core') return true;
    return false;
  }

  // ------------------------------------------------------------------ flow
  function newBallOnPaddle() {
    return { x: paddle.x, y: paddle.y - BALL_R - 2, px: paddle.x, py: paddle.y - BALL_R - 2, vx: 0, vy: 0, r: BALL_R, stuck: true, offset: 0, trail: [] };
  }

  function startStage(n, fresh) {
    stage = n;
    bricks = buildStage(n);
    coreRef = null;
    for (var i = 0; i < bricks.length; i++) if (bricks[i].kind === 'core') coreRef = bricks[i];
    capsules.length = 0; bolts.length = 0; particles.length = 0; texts.length = 0; rings.length = 0; banners.length = 0;
    timers.wide = timers.laser = timers.fire = timers.slow = 0; laserCd = 0;
    combo = 0; comboTimer = 0;
    serving = true; pendingLoss = false;
    paddle.w = PADDLE_BASE_W; paddle.x = W / 2; paddle.targetX = paddle.x; paddle.hasTarget = false;
    paddle.vx = 0; paddle.flash = 0; paddle.squash = 0;
    balls = [newBallOnPaddle()];
    shake = 0;
    var sub = '';
    if (coreRef) sub = t('bannerCore');
    else if (hasMoving(bricks)) sub = t('bannerMoving');
    banners.push({ text: t('bannerStage', { n: n }), sub: sub, life: 1.35, maxLife: 1.35, color: '#5ff3ff' });
    if (audio) audio.setStage(n);
  }

  function startRun() {
    if (state === 'playing') return;
    score = 0; stage = 1; lives = 2; bricksBroken = 0; combo = 0; maxCombo = 0; comboTimer = 0; gameTime = 0;
    particles.length = 0; texts.length = 0; rings.length = 0; banners.length = 0; capsules.length = 0; bolts.length = 0;
    shake = 0;
    if (audio) { audio.init(); audio.resume(); audio.setStage(1); audio.startMusic(); }
    startStage(1, true);
    setState('playing');
    hideScreens();
    audio && audio.click();
  }

  function serve() {
    if (state !== 'playing' || !serving) return false;
    if (!balls.length || !balls[0] || !balls[0].stuck) { serving = false; return false; }
    var b = balls[0];
    var spd = targetSpeed();
    var a = (rnd() - 0.5) * 0.9;
    if (Math.abs(a) < 0.16) a = a < 0 ? -0.16 : 0.16;
    b.vx = Math.sin(a) * spd;
    b.vy = -Math.cos(a) * spd;
    b.stuck = false;
    b.px = b.x; b.py = b.y;
    serving = false;
    audio && audio.serve();
    return true;
  }

  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    showScreen('screen-pause');
    audio && audio.click();
  }
  function resume() {
    if (state !== 'paused') return;
    setState('playing');
    hideScreens();
    audio && audio.click();
  }
  function toMenu() {
    setState('start');
    showScreen('screen-start');
    updateStartInfo();
    audio && audio.stopMusic();
    audio && audio.click();
  }

  function stageClear() {
    if (state !== 'playing') return;
    lastBonus = 500 + stage * 250 + lives * 100;
    score += lastBonus;
    if (score > save.best) save.best = score;
    if (stage > save.bestStage) save.bestStage = stage;
    persist();
    setState('stageclear');
    var cst = byId('clear-stage'); if (cst) cst.textContent = t('clearStage', { n: stage });
    var cb = byId('clear-bonus'); if (cb) cb.textContent = '+' + fmt(lastBonus);
    var cs = byId('clear-score'); if (cs) cs.textContent = fmt(score);
    showScreen('screen-clear');
    audio && audio.stageClear();
  }

  function nextStage() {
    if (state !== 'stageclear') return;
    startStage(stage + 1, false);
    setState('playing');
    hideScreens();
    audio && audio.click();
  }

  function gameOver() {
    var newBest = score > save.best;
    if (newBest) save.best = score;
    if (stage > save.bestStage) save.bestStage = stage;
    save.runs++;
    save.totalBricks += bricksBroken;
    persist();
    setState('over');
    var el;
    el = byId('final-score'); if (el) el.textContent = fmt(score);
    el = byId('final-best'); if (el) el.textContent = fmt(save.best);
    el = byId('over-stage'); if (el) el.textContent = String(stage);
    el = byId('over-bricks'); if (el) el.textContent = String(bricksBroken);
    el = byId('over-combo'); if (el) el.textContent = String(maxCombo);
    el = byId('new-best'); if (el) el.classList.toggle('hidden', !newBest);
    showScreen('screen-over');
    audio && audio.stopMusic();
    audio && audio.gameOver();
  }

  function loseLife() {
    lives--;
    timers.wide = timers.laser = timers.fire = timers.slow = 0;
    bolts.length = 0; capsules.length = 0;
    combo = 0; comboTimer = 0;
    shake = Math.max(shake, 6);
    audio && audio.lifeLost();
    if (lives <= 0) { gameOver(); return; }
    serving = true;
    balls = [newBallOnPaddle()];
    paddle.w = PADDLE_BASE_W;
    banners.push({ text: t('bannerLost'), sub: t('bannerLivesLeft', { n: lives }), life: 1.25, maxLife: 1.25, color: '#ff5fe0' });
  }

  // ------------------------------------------------------------------ scoring / effects
  function award(pts, x, y, color, showText) {
    pts = Math.round(pts);
    score += pts;
    if (showText) texts.push({ x: x, y: y, text: '+' + pts, color: color || '#fff', life: 0.85, maxLife: 0.85, size: 15, vy: -46 });
  }

  function spawnSparks(x, y, color, n) {
    if (particles.length > 380) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, s = 40 + Math.random() * 140;
      particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0, life: 0.22 + Math.random() * 0.22, maxLife: 0.44, size: 1.5 + Math.random() * 2, color: color, shape: 'dot' });
    }
  }
  function spawnShards(x, y, color, n, spreadW) {
    if (particles.length > 420) return;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      var s = 70 + Math.random() * 220;
      particles.push({
        x: x + (Math.random() - 0.5) * spreadW, y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 520,
        life: 0.4 + Math.random() * 0.4, maxLife: 0.8, size: 2.5 + Math.random() * 3.5,
        color: color, shape: 'shard', rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12
      });
    }
  }

  // ------------------------------------------------------------------ capsule / power-ups
  function spawnCapsule(type, x, y) {
    if (CAP_ORDER.indexOf(type) < 0) type = 'multi';
    capsules.push({ type: type, x: clamp(x, 26, W - 26), y: y, vy: CAPSULE_SPEED, w: 36, h: 20, age: 0 });
  }

  function dropCapsule(br) {
    var ch;
    if (br.kind === 'tnt') ch = 0.55;
    else if (br.maxHp >= 4) ch = 0.36;
    else if (br.maxHp === 3) ch = 0.28;
    else if (br.maxHp === 2) ch = 0.2;
    else ch = stageDrop(stage);
    if (rnd() > ch) return;
    var type = CAP_ORDER[Math.floor(rnd() * CAP_ORDER.length) % CAP_ORDER.length];
    spawnCapsule(type, br.x + br.w / 2, br.y + br.h / 2);
  }

  function splitBalls() {
    if (serving) return;
    var extra = [];
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.stuck) continue;
      var base = Math.atan2(b.vy, b.vx);
      var spd = Math.hypot(b.vx, b.vy) || targetSpeed();
      for (var k = 0; k < 2; k++) {
        if (balls.length + extra.length >= MAX_BALLS) break;
        var a = base + (k === 0 ? -0.46 : 0.46);
        extra.push({ x: b.x, y: b.y, px: b.x, py: b.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: BALL_R, stuck: false, offset: 0, trail: [] });
      }
      if (balls.length + extra.length >= MAX_BALLS) break;
    }
    for (var j = 0; j < extra.length; j++) balls.push(extra[j]);
  }

  function applyCapsule(type) {
    var meta = CAP_META[type] || CAP_META.multi;
    if (type === 'multi') splitBalls();
    else if (type === 'wide') timers.wide = DUR.wide;
    else if (type === 'laser') { timers.laser = DUR.laser; laserCd = 0.12; }
    else if (type === 'fire') timers.fire = DUR.fire;
    else if (type === 'slow') timers.slow = DUR.slow;
    award(50, paddle.x, paddle.y - 28, meta.color, true);
    texts.push({ x: paddle.x, y: paddle.y - 50, text: t('cap_' + type), color: meta.color, life: 1.05, maxLife: 1.05, size: 16, vy: -32 });
    rings.push({ x: paddle.x, y: paddle.y, r: 12, maxR: 72, life: 0.35, maxLife: 0.35, color: meta.color, width: 3 });
    spawnSparks(paddle.x, paddle.y, meta.color, 12);
    audio && audio.powerup(type);
  }

  function updateCapsules(dt) {
    var pw = paddle.w;
    var px0 = paddle.x - pw / 2, px1 = paddle.x + pw / 2;
    for (var i = capsules.length - 1; i >= 0; i--) {
      var c = capsules[i];
      c.age += dt;
      c.y += c.vy * dt;
      if (c.y + c.h / 2 >= paddle.y && c.y - c.h / 2 <= paddle.y + paddle.h + 4 && c.x >= px0 - 14 && c.x <= px1 + 14) {
        applyCapsule(c.type);
        capsules.splice(i, 1);
        continue;
      }
      if (c.y - c.h / 2 > H) capsules.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ damage
  function hitBrick(br, dmg, opts) {
    if (!br || !br.alive) return 0;
    opts = opts || {};
    if (br.kind === 'tnt') { destroyTnt(br, opts); return 1; }
    if (br.kind === 'core') {
      if (opts.fire) dmg = Math.min(dmg, 1); // armored against fireballs
      var real = Math.min(br.hp, dmg);
      br.hp -= dmg;
      br.hitFlash = 0.18;
      award(12 * dmg * comboMult(), br.x + br.w / 2, br.y + 12, '#ffd24a', true);
      spawnSparks(opts.x != null ? opts.x : br.x + br.w / 2, opts.y != null ? opts.y : br.y + br.h, '#ff5fe0', 6);
      shake = Math.max(shake, 2.6);
      if (opts.explosion) audio && audio.coreHit();
      else if (opts.fire) audio && audio.fireHit();
      else if (opts.laser) audio && audio.laserHit();
      else audio && audio.coreHit();
      if (br.hp <= 0) destroyCore(br);
      return real;
    }
    br.hp -= dmg;
    br.hitFlash = 0.14;
    if (br.hp <= 0) {
      destroyBrick(br, opts);
    } else {
      award(2, br.x + br.w / 2, br.y + 4, '#9fb0d8', false);
      spawnSparks(opts.x != null ? opts.x : br.x + br.w / 2, opts.y != null ? opts.y : br.y + br.h / 2, HP_COLOR[Math.min(4, br.maxHp)], 4);
      if (opts.fire) audio && audio.fireHit();
      else if (opts.laser) audio && audio.laserHit();
      else audio && audio.tough();
      shake = Math.max(shake, 1.2);
    }
    return dmg;
  }

  function destroyBrick(br, opts) {
    if (!br.alive) return;
    br.alive = false;
    bricksBroken++;
    combo++;
    comboTimer = 2.8;
    if (combo > maxCombo) maxCombo = combo;
    var base = 10 * br.maxHp;
    award(base * comboMult(), br.x + br.w / 2, br.y + br.h / 2, HP_COLOR[Math.min(4, br.maxHp)] || '#fff', true);
    var col = br.maxHp >= 2 ? HP_COLOR[Math.min(4, br.maxHp)] : rowColor(br.row);
    spawnShards(br.x + br.w / 2, br.y + br.h / 2, col, br.maxHp >= 2 ? 11 : 7, br.w);
    audio && audio.brickBreak(br.maxHp);
    shake = Math.max(shake, br.maxHp >= 2 ? 3 : 1.2);
    if (combo >= 5 && combo % 5 === 0) audio && audio.comboUp();
    dropCapsule(br);
  }

  function destroyTnt(br) {
    if (!br.alive) return;
    br.alive = false;
    bricksBroken++;
    combo++;
    comboTimer = 2.8;
    if (combo > maxCombo) maxCombo = combo;
    var cx = br.x + br.w / 2, cy = br.y + br.h / 2;
    award(40 * comboMult(), cx, br.y, '#ff8a3d', true);
    rings.push({ x: cx, y: cy, r: 10, maxR: TNT_RADIUS, life: 0.42, maxLife: 0.42, color: '#ffb347', width: 5 });
    spawnShards(cx, cy, '#ff7a3d', 16, br.w);
    shake = Math.max(shake, 9);
    audio && audio.tnt();
    var neigh = [];
    for (var i = 0; i < bricks.length; i++) {
      var o = bricks[i];
      if (!o.alive || o === br) continue;
      var nx = clamp(cx, o.x, o.x + o.w), ny = clamp(cy, o.y, o.y + o.h);
      var dx = nx - cx, dy = ny - cy;
      if (dx * dx + dy * dy <= TNT_RADIUS * TNT_RADIUS) neigh.push(o);
    }
    for (var j = 0; j < neigh.length; j++) {
      var b2 = neigh[j];
      if (!b2.alive) continue;
      if (b2.kind === 'tnt') destroyTnt(b2);
      else if (b2.kind === 'core') hitBrick(b2, CORE_TNT_DMG, { explosion: true, x: cx, y: cy });
      else hitBrick(b2, 2, { explosion: true, x: cx, y: cy });
    }
    dropCapsule(br);
  }

  function destroyCore(br) {
    if (!br.alive) return;
    br.alive = false;
    bricksBroken++;
    combo++;
    comboTimer = 2.8;
    if (combo > maxCombo) maxCombo = combo;
    var cx = br.x + br.w / 2, cy = br.y + br.h / 2;
    award(1000 * comboMult(), cx, cy, '#ffd24a', true);
    rings.push({ x: cx, y: cy, r: 20, maxR: 240, life: 0.7, maxLife: 0.7, color: '#ff5fe0', width: 8 });
    shake = Math.max(shake, 18);
    audio && audio.coreDown();
    spawnShards(cx, cy, '#ff5fe0', 28, br.w * 0.5);
    var neigh = [];
    for (var i = 0; i < bricks.length; i++) {
      var o = bricks[i];
      if (!o.alive || o === br) continue;
      var nx = clamp(cx, o.x, o.x + o.w), ny = clamp(cy, o.y, o.y + o.h);
      var dx = nx - cx, dy = ny - cy;
      if (dx * dx + dy * dy <= CORE_SHOCK_RADIUS * CORE_SHOCK_RADIUS) neigh.push(o);
    }
    for (var j = 0; j < neigh.length; j++) {
      var b2 = neigh[j];
      if (!b2.alive) continue;
      if (b2.kind === 'tnt') destroyTnt(b2);
      else hitBrick(b2, 3, { explosion: true, x: cx, y: cy });
    }
    for (var k = 0; k < 2; k++) {
      var type = CAP_ORDER[Math.floor(rnd() * CAP_ORDER.length) % CAP_ORDER.length];
      spawnCapsule(type, cx + (k === 0 ? -36 : 36), cy);
    }
    banners.push({ text: t('bannerCoreDown'), sub: '', life: 1.5, maxLife: 1.5, color: '#ffd24a' });
    if (coreRef === br) coreRef = null;
  }

  // ------------------------------------------------------------------ simulation
  function updatePaddle(dt) {
    var pw = paddleW();
    paddle.w = pw;
    if (keys.left || keys.right) {
      var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      paddle.x += dir * PADDLE_KEY_SPEED * dt;
      paddle.targetX = paddle.x;
      paddle.vx = dir * PADDLE_KEY_SPEED;
    } else if (paddle.hasTarget) {
      var k = 1 - Math.exp(-dt * 26);
      var nx = paddle.x + (paddle.targetX - paddle.x) * k;
      paddle.vx = (nx - paddle.x) / dt;
      paddle.x = nx;
    } else {
      paddle.vx = 0;
    }
    var minX = FIELD.left + pw / 2, maxX = FIELD.right - pw / 2;
    if (paddle.x < minX) { paddle.x = minX; paddle.vx = 0; }
    if (paddle.x > maxX) { paddle.x = maxX; paddle.vx = 0; }
    if (paddle.flash > 0) paddle.flash = Math.max(0, paddle.flash - dt * 4.5);
    if (paddle.squash > 0) paddle.squash = Math.max(0, paddle.squash - dt * 7);
  }

  function updateBricks(dt) {
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (b.hitFlash > 0) b.hitFlash -= dt;
      if (b._fcd > 0) b._fcd -= dt;
      if (!b.alive) continue;
      if (b.mv) {
        var nx = b.mv.baseX + Math.sin(gameTime * b.mv.spd + b.mv.phase) * b.mv.amp;
        var minX = FIELD.left + 2, maxX = FIELD.right - 2 - b.w;
        b.x = nx < minX ? minX : (nx > maxX ? maxX : nx);
      }
    }
  }

  function collidePaddle(b, spd) {
    var pw = paddle.w;
    var px0 = paddle.x - pw / 2, px1 = paddle.x + pw / 2;
    var cx = clamp(b.x, px0, px1), cy = clamp(b.y, paddle.y, paddle.y + paddle.h);
    var dx = b.x - cx, dy = b.y - cy;
    if (dx * dx + dy * dy > b.r * b.r) return;
    if (b.py > paddle.y + paddle.h + b.r) return;
    var rel = (b.x - paddle.x) / (pw / 2);
    rel = clamp(rel, -1, 1) + clamp(paddle.vx * 0.00014, -0.18, 0.18);
    rel = clamp(rel, -1, 1);
    var a = rel * 1.08;
    if (Math.abs(a) < 0.1) a = (b.vx >= 0 ? 1 : -1) * 0.1;
    b.vx = Math.sin(a) * spd;
    b.vy = -Math.cos(a) * spd;
    b.y = paddle.y - b.r - 0.5;
    b.py = b.y;
    paddle.flash = 1; paddle.squash = 1;
    combo = 0; comboTimer = 0;
    audio && audio.paddle();
    spawnSparks(b.x, paddle.y - 2, '#5ff3ff', 5);
  }

  function collideBricks(b, dmg) {
    var fire = timers.fire > 0;
    for (var i = 0; i < bricks.length; i++) {
      var br = bricks[i];
      if (!br.alive) continue;
      if (b.x + b.r < br.x || b.x - b.r > br.x + br.w || b.y + b.r < br.y || b.y - b.r > br.y + br.h) continue;
      var cx = clamp(b.x, br.x, br.x + br.w), cy = clamp(b.y, br.y, br.y + br.h);
      var dx = b.x - cx, dy = b.y - cy;
      if (dx * dx + dy * dy > b.r * b.r) continue;
      if (fire) {
        if (br._fcd > 0) continue;
        br._fcd = 0.16;
        hitBrick(br, FIRE_DMG, { fire: true, x: b.x, y: b.y });
        if (br.alive) spawnSparks(b.x, b.y, '#ffb347', 4);
        continue; // the fireball pierces through
      }
      var px = b.px, py = b.py;
      if (py + b.r <= br.y + 1.5) { b.y = br.y - b.r - 0.01; b.vy = -Math.abs(b.vy); }
      else if (py - b.r >= br.y + br.h - 1.5) { b.y = br.y + br.h + b.r + 0.01; b.vy = Math.abs(b.vy); }
      else if (px + b.r <= br.x + 1.5) { b.x = br.x - b.r - 0.01; b.vx = -Math.abs(b.vx); }
      else if (px - b.r >= br.x + br.w - 1.5) { b.x = br.x + br.w + b.r + 0.01; b.vx = Math.abs(b.vx); }
      else {
        var odx = b.x - (br.x + br.w / 2), ody = b.y - (br.y + br.h / 2);
        if (Math.abs(odx) / (br.w / 2 + b.r) > Math.abs(ody) / (br.h / 2 + b.r)) b.vx = (odx >= 0 ? 1 : -1) * Math.abs(b.vx);
        else b.vy = (ody >= 0 ? 1 : -1) * Math.abs(b.vy);
      }
      b.px = b.x; b.py = b.y;
      hitBrick(br, dmg, { x: b.x, y: b.y });
      break; // one brick bounce per substep
    }
  }

  function updateBalls(dt) {
    var spd = targetSpeed();
    var dmg = timers.fire > 0 ? FIRE_DMG : 1;
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (!b) continue;
      if (b.stuck) {
        b.x = clamp(paddle.x + b.offset, FIELD.left + b.r, FIELD.right - b.r);
        b.y = paddle.y - b.r - 2;
        b.px = b.x; b.py = b.y;
        b.trail.length = 0;
        continue;
      }
      var cur = Math.hypot(b.vx, b.vy) || 1;
      b.vx = b.vx / cur * spd;
      b.vy = b.vy / cur * spd;
      b.px = b.x; b.py = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x - b.r < FIELD.left) { b.x = FIELD.left + b.r; b.vx = Math.abs(b.vx); audio && audio.wall(); spawnSparks(b.x, b.y, '#8fe8ff', 3); }
      else if (b.x + b.r > FIELD.right) { b.x = FIELD.right - b.r; b.vx = -Math.abs(b.vx); audio && audio.wall(); spawnSparks(b.x, b.y, '#8fe8ff', 3); }
      if (b.y - b.r < FIELD.top) { b.y = FIELD.top + b.r; b.vy = Math.abs(b.vy); audio && audio.wall(); spawnSparks(b.x, b.y, '#8fe8ff', 3); }
      if (b.vy > 0) collidePaddle(b, spd);
      collideBricks(b, dmg);
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();
      if (b.y - b.r > H) b.dead = true;
    }
    var alive = [];
    for (i = 0; i < balls.length; i++) if (!balls[i].dead) alive.push(balls[i]);
    if (alive.length !== balls.length) balls = alive;
    if (balls.length === 0 && !serving && !pendingLoss) pendingLoss = true;
  }

  function updateLasers(dt) {
    if (timers.laser > 0) {
      laserCd -= dt;
      if (laserCd <= 0) {
        laserCd = LASER_CD;
        var off = paddle.w / 2 - 7;
        bolts.push({ x: paddle.x - off, y: paddle.y - 4 });
        bolts.push({ x: paddle.x + off, y: paddle.y - 4 });
        audio && audio.laser();
      }
    }
    for (var i = bolts.length - 1; i >= 0; i--) {
      var bl = bolts[i];
      bl.y -= LASER_SPEED * dt;
      if (bl.y < FIELD.top) { bolts.splice(i, 1); spawnSparks(bl.x, FIELD.top + 2, '#ff5fe0', 3); continue; }
      var hit = null;
      for (var j = 0; j < bricks.length; j++) {
        var br = bricks[j];
        if (!br.alive) continue;
        if (bl.x >= br.x && bl.x <= br.x + br.w && bl.y <= br.y + br.h && bl.y >= br.y) { hit = br; break; }
      }
      if (hit) {
        hitBrick(hit, 1, { laser: true, x: bl.x, y: bl.y });
        bolts.splice(i, 1);
      }
    }
  }

  function updateFx(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= (1 - 1.2 * dt);
      if (p.shape === 'shard') p.rot += p.vr * dt;
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i];
      tx.life -= dt; tx.y += tx.vy * dt;
      if (tx.life <= 0) texts.splice(i, 1);
    }
    for (i = rings.length - 1; i >= 0; i--) {
      var rg = rings[i];
      rg.life -= dt;
      var prog = 1 - Math.max(0, rg.life) / rg.maxLife;
      rg.r = 10 + (rg.maxR - 10) * (1 - Math.pow(1 - prog, 2));
      if (rg.life <= 0) rings.splice(i, 1);
    }
    for (i = banners.length - 1; i >= 0; i--) {
      banners[i].life -= dt;
      if (banners[i].life <= 0) banners.splice(i, 1);
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 34);
  }

  function step(dt) {
    gameTime += dt;
    var tk = ['wide', 'laser', 'fire', 'slow'];
    for (var i = 0; i < tk.length; i++) {
      if (timers[tk[i]] > 0) { timers[tk[i]] -= dt; if (timers[tk[i]] <= 1e-6) timers[tk[i]] = 0; }
    }
    updatePaddle(dt);
    updateBricks(dt);
    updateBalls(dt);
    updateLasers(dt);
    updateCapsules(dt);
    updateFx(dt);
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
    if (countAlive() === 0) { stageClear(); return; }
    if (pendingLoss) { pendingLoss = false; loseLife(); }
  }

  function update(dt) {
    if (state !== 'playing') return;
    var n = Math.max(1, Math.ceil(dt / (1 / 120) - 1e-9));
    var sub = dt / n;
    for (var i = 0; i < n && state === 'playing'; i++) step(sub);
  }

  function simulate(seconds) {
    var left = seconds, guard = 0;
    while (left > 1e-9 && guard < 400000) {
      if (state !== 'playing') break;
      var dt = Math.min(1 / 60, left);
      update(dt);
      left -= dt;
      guard++;
    }
    return { state: state, time: gameTime };
  }

  // ------------------------------------------------------------------ rendering
  function drawBackground(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#080420');
    g.addColorStop(0.55, '#070318');
    g.addColorStop(1, '#04020e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // faint grid
    ctx.strokeStyle = 'rgba(120,140,255,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var x = FIELD.left; x <= FIELD.right + 1; x += 52) { ctx.moveTo(x + 0.5, FIELD.top); ctx.lineTo(x + 0.5, H); }
    for (var y = FIELD.top; y <= H; y += 52) { ctx.moveTo(FIELD.left, y + 0.5); ctx.lineTo(FIELD.right, y + 0.5); }
    ctx.stroke();

    // drifting stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(renderTime * s.sp + s.ph));
      ctx.fillStyle = 'rgba(160,210,255,' + a.toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    // side walls
    var wg = ctx.createLinearGradient(0, FIELD.top, 0, H);
    wg.addColorStop(0, 'rgba(95,243,255,0.75)');
    wg.addColorStop(0.6, 'rgba(143,139,255,0.45)');
    wg.addColorStop(1, 'rgba(255,95,224,0.6)');
    ctx.fillStyle = wg;
    ctx.fillRect(FIELD.left - 3, FIELD.top, 2, H - FIELD.top);
    ctx.fillRect(FIELD.right + 1, FIELD.top, 2, H - FIELD.top);

    // danger glow at the bottom
    var dg = ctx.createLinearGradient(0, H - 54, 0, H);
    dg.addColorStop(0, 'rgba(255,60,110,0)');
    dg.addColorStop(1, 'rgba(255,60,110,0.24)');
    ctx.fillStyle = dg;
    ctx.fillRect(FIELD.left, H - 54, FIELD.right - FIELD.left, 54);
  }

  function drawAttract(ctx) {
    var tt = renderTime;
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (var i = 0; i < attractBricks.length; i++) {
      var b = attractBricks[i];
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 5);
      var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, mixHex(b.color, [255, 255, 255], 0.3));
      g.addColorStop(1, mixHex(b.color, [0, 0, 0], 0.35));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // demo paddle & ball
    var px = W / 2 + Math.sin(tt * 0.7) * 130;
    var py = H - 130;
    ctx.save();
    ctx.shadowColor = 'rgba(95,243,255,0.85)';
    ctx.shadowBlur = 16;
    roundRectPath(ctx, px - 55, py, 110, 14, 7);
    var pg = ctx.createLinearGradient(px - 55, 0, px + 55, 0);
    pg.addColorStop(0, '#5ff3ff'); pg.addColorStop(0.5, '#8f8bff'); pg.addColorStop(1, '#ff5fe0');
    ctx.fillStyle = pg; ctx.fill();
    ctx.restore();

    var bx = W / 2 + Math.sin(tt * 1.1) * 170;
    var by = 255 + Math.abs(Math.sin(tt * 1.35)) * 380;
    ctx.save();
    ctx.shadowColor = 'rgba(95,243,255,0.95)';
    ctx.shadowBlur = 18;
    var bg = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 9);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#5ff3ff'); bg.addColorStop(1, '#2b7bff');
    ctx.beginPath(); ctx.arc(bx, by, 8, 0, TAU); ctx.fillStyle = bg; ctx.fill();
    ctx.restore();
  }

  function drawBrick(ctx, b) {
    var x = b.x, y = b.y, w = b.w, h = b.h;
    if (b.kind === 'core') { drawCore(ctx, b); return; }
    if (b.kind === 'tnt') {
      var pulse = 0.5 + 0.5 * Math.sin(renderTime * 9 + b.row);
      roundRectPath(ctx, x, y, w, h, 5);
      var tg = ctx.createLinearGradient(x, y, x, y + h);
      tg.addColorStop(0, '#ff5a5a'); tg.addColorStop(1, '#b01c3c');
      ctx.fillStyle = tg; ctx.fill();
      ctx.save();
      roundRectPath(ctx, x, y, w, h, 5); ctx.clip();
      ctx.strokeStyle = 'rgba(20,4,10,0.32)'; ctx.lineWidth = 4;
      for (var s = -h; s < w; s += 12) {
        ctx.beginPath(); ctx.moveTo(x + s, y + h); ctx.lineTo(x + s + h, y); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,220,150,' + (0.5 + 0.5 * pulse).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      roundRectPath(ctx, x + 0.9, y + 0.9, w - 1.8, h - 1.8, 5); ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.font = '900 11px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TNT', x + w / 2, y + h / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';
    } else if (b.maxHp >= 2) {
      var col = HP_COLOR[Math.min(4, b.maxHp)];
      roundRectPath(ctx, x, y, w, h, 5);
      ctx.fillStyle = '#111638';
      ctx.fill();
      roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 3);
      var ag = ctx.createLinearGradient(x, y, x, y + h);
      ag.addColorStop(0, hexA(col, 0.6)); ag.addColorStop(1, hexA(col, 0.12));
      ctx.fillStyle = ag; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      roundRectPath(ctx, x + 0.9, y + 0.9, w - 1.8, h - 1.8, 5); ctx.stroke();
      // remaining-HP bar along the bottom of the plate
      var bw = w - 16, bx0 = x + 8, by0 = y + h - 6.5;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx0, by0, bw, 2.5);
      ctx.fillStyle = col;
      ctx.fillRect(bx0, by0, bw * (b.hp / b.maxHp), 2.5);
      // HP pips (top-right)
      for (var p = 0; p < b.maxHp; p++) {
        var lit = p < b.hp;
        ctx.fillStyle = lit ? col : 'rgba(255,255,255,0.16)';
        ctx.fillRect(x + w - 6 - p * 5.5, y + 4.5, 3, 3);
      }
      // cracks when damaged
      if (b.hp < b.maxHp) {
        ctx.strokeStyle = 'rgba(5,4,20,0.75)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 4); ctx.lineTo(x + 18, y + 11); ctx.lineTo(x + 14, y + 17);
        if (b.hp <= b.maxHp - 2) { ctx.moveTo(x + 34, y + 5); ctx.lineTo(x + 29, y + 12); ctx.lineTo(x + 35, y + 18); }
        ctx.stroke();
      }
    } else {
      var c = rowColor(b.row);
      roundRectPath(ctx, x, y, w, h, 5);
      var ng = ctx.createLinearGradient(x, y, x, y + h);
      ng.addColorStop(0, mixHex(c, [255, 255, 255], 0.28));
      ng.addColorStop(0.55, c);
      ng.addColorStop(1, mixHex(c, [0, 0, 0], 0.38));
      ctx.fillStyle = ng; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(x + 4, y + 2.5, w - 8, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 4, y + h - 4.5, w - 8, 2.5);
      ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1;
      roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
    }
    if (b.hitFlash > 0) {
      roundRectPath(ctx, x, y, w, h, 5);
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, b.hitFlash * 5).toFixed(3) + ')';
      ctx.fill();
    }
  }

  function drawCore(ctx, b) {
    var x = b.x, y = b.y, w = b.w, h = b.h;
    var pulse = 0.5 + 0.5 * Math.sin(renderTime * 5);
    roundRectPath(ctx, x, y, w, h, 10);
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#3a0d33'); g.addColorStop(0.5, '#190a2c'); g.addColorStop(1, '#2a0a3c');
    ctx.fillStyle = g; ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(255,60,160,' + (0.5 + 0.4 * pulse).toFixed(3) + ')';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ff4fd2'; ctx.lineWidth = 2.5;
    roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 9); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,95,224,0.32)'; ctx.lineWidth = 1.2;
    roundRectPath(ctx, x + 8, y + 7, w - 16, h - 14, 6); ctx.stroke();

    // rotating core eye
    var cx = x + w / 2, cy = y + 17;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(renderTime * 0.9);
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = i * TAU / 6;
      if (i === 0) ctx.moveTo(Math.cos(a) * (10 + pulse * 2), Math.sin(a) * (10 + pulse * 2));
      else ctx.lineTo(Math.cos(a) * (10 + pulse * 2), Math.sin(a) * (10 + pulse * 2));
    }
    ctx.closePath();
    ctx.strokeStyle = '#ff8ae6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4.5 + pulse * 1.5, 0, TAU); ctx.fillStyle = '#ff3b8a'; ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffd0f4';
    ctx.font = '900 10px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('CORE', cx, y + 38);

    var bw = w - 24, bx0 = x + 12, by0 = y + h - 9;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(bx0, by0, bw, 4);
    var frac = Math.max(0, b.hp / b.maxHp);
    if (frac > 0) {
      var cg = ctx.createLinearGradient(bx0, 0, bx0 + bw, 0);
      cg.addColorStop(0, '#ff3b5c'); cg.addColorStop(1, '#ff5fe0');
      ctx.fillStyle = cg;
      ctx.fillRect(bx0, by0, bw * frac, 4);
    }
    if (b.hitFlash > 0) {
      roundRectPath(ctx, x, y, w, h, 10);
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.75, b.hitFlash * 4).toFixed(3) + ')';
      ctx.fill();
    }
  }

  function drawPaddle(ctx) {
    var pw = paddle.w;
    var sq = paddle.squash;
    var ph = paddle.h * (1 - 0.22 * sq);
    var x = paddle.x - pw / 2;
    var y = paddle.y + (paddle.h - ph) / 2;
    ctx.save();
    ctx.shadowColor = timers.laser > 0 ? 'rgba(255,95,224,0.95)' : 'rgba(95,243,255,0.9)';
    ctx.shadowBlur = 14 + 10 * paddle.flash;
    roundRectPath(ctx, x, y, pw, ph, ph / 2);
    var g = ctx.createLinearGradient(x, y, x + pw, y);
    g.addColorStop(0, '#5ff3ff'); g.addColorStop(0.5, '#8f8bff'); g.addColorStop(1, '#ff5fe0');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(x + 9, y + 2.6, pw - 18, 1.8);

    if (timers.laser > 0) {
      var nubs = [x + 3, x + pw - 11];
      for (var i = 0; i < 2; i++) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,95,224,0.95)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ff8ae6';
        ctx.fillRect(nubs[i], y - 5, 8, 6);
        ctx.restore();
      }
    }
    if (timers.fire > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(renderTime * 12);
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
      roundRectPath(ctx, x - 2, y - 2, pw + 4, ph + 4, ph / 2 + 2); ctx.stroke();
      ctx.restore();
    }
  }

  function drawBall(ctx, b) {
    var fire = timers.fire > 0;
    var slow = timers.slow > 0;
    var core = fire ? '#ffb347' : (slow ? '#8fb8ff' : '#5ff3ff');
    var len = b.trail.length;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < len; i++) {
      var tr = b.trail[i];
      var f = (i + 1) / len;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, b.r * (0.25 + 0.6 * f), 0, TAU);
      ctx.fillStyle = hexA(core, (0.05 + 0.18 * f).toFixed(3));
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.shadowColor = fire ? 'rgba(255,150,60,1)' : (slow ? 'rgba(120,170,255,0.9)' : 'rgba(95,243,255,1)');
    ctx.shadowBlur = 16;
    var g = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, b.r + 1);
    if (fire) { g.addColorStop(0, '#fff6d0'); g.addColorStop(0.5, '#ffb347'); g.addColorStop(1, '#ff4f2a'); }
    else if (slow) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#8fb8ff'); g.addColorStop(1, '#4a6bff'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#5ff3ff'); g.addColorStop(1, '#2b7bff'); }
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    if (fire) {
      ctx.save();
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(renderTime * 16 + b.x);
      ctx.strokeStyle = '#ffcf7a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3.5, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawCapsule(ctx, c) {
    var meta = CAP_META[c.type] || CAP_META.multi;
    var w = c.w, h = c.h;
    var s = 1 + 0.06 * Math.sin(renderTime * 8 + c.x);
    var x = c.x - w / 2 * s, y = c.y - h / 2 * s, ww = w * s, hh = h * s;
    ctx.save();
    ctx.shadowColor = meta.color;
    ctx.shadowBlur = 12;
    roundRectPath(ctx, x, y, ww, hh, hh / 2);
    var g = ctx.createLinearGradient(x, y, x, y + hh);
    g.addColorStop(0, mixHex(meta.color, [255, 255, 255], 0.35));
    g.addColorStop(1, mixHex(meta.color, [0, 0, 0], 0.25));
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1;
    roundRectPath(ctx, x + 0.5, y + 0.5, ww - 1, hh - 1, hh / 2); ctx.stroke();
    // pill seam
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 4, y + hh / 2, 3.5, 1.4);
    ctx.fillRect(x + ww - 7.5, y + hh / 2, 3.5, 1.4);
    ctx.fillStyle = '#06101f';
    ctx.font = '900 12px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(meta.letter, c.x, c.y + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  function drawField(ctx) {
    var i;
    ctx.save();
    if (shake > 0.1) {
      var k = Math.min(shake, 22) * 0.6;
      ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
    }

    for (i = 0; i < bricks.length; i++) if (bricks[i].alive) drawBrick(ctx, bricks[i]);

    // shock rings
    for (i = 0; i < rings.length; i++) {
      var rg = rings[i];
      var a = Math.max(0, rg.life / rg.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexA(rg.color, (0.15 + 0.7 * a).toFixed(3));
      ctx.lineWidth = Math.max(1, rg.width * a);
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    // capsules
    for (i = 0; i < capsules.length; i++) drawCapsule(ctx, capsules[i]);

    // laser bolts
    for (i = 0; i < bolts.length; i++) {
      var bl = bolts[i];
      ctx.save();
      ctx.shadowColor = 'rgba(255,95,224,0.95)'; ctx.shadowBlur = 10;
      var bg = ctx.createLinearGradient(0, bl.y - 14, 0, bl.y + 4);
      bg.addColorStop(0, 'rgba(255,95,224,0)');
      bg.addColorStop(1, '#ffd0f4');
      ctx.fillStyle = bg;
      ctx.fillRect(bl.x - 1.6, bl.y - 14, 3.2, 18);
      ctx.restore();
    }

    drawPaddle(ctx);

    // balls
    for (i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.stuck) {
        var bob = Math.sin(renderTime * 4) * 1.5;
        ctx.save();
        ctx.translate(0, bob);
        drawBall(ctx, b);
        ctx.restore();
      } else {
        drawBall(ctx, b);
      }
    }

    // particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      var pa = Math.max(0, p.life / p.maxLife);
      if (p.shape === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = pa;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        ctx.restore();
      } else {
        ctx.globalAlpha = pa;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();

    // floating score texts
    for (i = 0; i < texts.length; i++) {
      var tx = texts[i];
      var ta = Math.min(1, Math.max(0, tx.life / tx.maxLife) * 1.8);
      ctx.save();
      ctx.globalAlpha = ta;
      ctx.font = '900 ' + tx.size + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(5,4,20,0.85)';
      ctx.strokeText(tx.text, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.restore();
    }

    // serve hint
    if (state === 'playing' && serving) {
      var sa = 0.55 + 0.4 * Math.sin(renderTime * 4.2);
      ctx.save();
      ctx.globalAlpha = sa;
      ctx.font = '900 15px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,4,20,0.85)';
      ctx.strokeText(t('serveHint'), W / 2, paddle.y - 56);
      ctx.fillStyle = '#c9f4ff';
      ctx.fillText(t('serveHint'), W / 2, paddle.y - 56);
      ctx.restore();
    }

    // banners
    for (i = 0; i < banners.length; i++) {
      var bn = banners[i];
      var prog = 1 - bn.life / bn.maxLife;
      var alpha = 1;
      if (prog < 0.12) alpha = prog / 0.12;
      if (bn.life < 0.35) alpha = Math.max(0, bn.life / 0.35);
      var scale = 1 + (1 - Math.min(1, prog * 6)) * 0.3;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(W / 2, 300);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 40px ' + FONT;
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(5,4,20,0.9)';
      ctx.strokeText(bn.text, 0, 0);
      ctx.save();
      ctx.shadowColor = bn.color; ctx.shadowBlur = 22;
      ctx.fillStyle = bn.color;
      ctx.fillText(bn.text, 0, 0);
      ctx.restore();
      if (bn.sub) {
        ctx.font = '800 16px ' + FONT;
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5,4,20,0.9)';
        ctx.strokeText(bn.sub, 0, 34);
        ctx.fillStyle = '#ffd0f4';
        ctx.fillText(bn.sub, 0, 34);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawHud(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, HUD_H);
    g.addColorStop(0, 'rgba(7,5,26,0.97)');
    g.addColorStop(1, 'rgba(7,5,26,0.8)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, HUD_H);
    var lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, 'rgba(95,243,255,0.85)');
    lg.addColorStop(0.5, 'rgba(143,139,255,0.5)');
    lg.addColorStop(1, 'rgba(255,95,224,0.85)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, HUD_H - 1.5, W, 1.5);

    ctx.textBaseline = 'alphabetic';

    // score
    ctx.textAlign = 'left';
    ctx.font = '800 10px ' + FONT;
    ctx.fillStyle = '#7fa6ff';
    ctx.fillText(t('hudScore'), 18, 20);
    ctx.font = '900 24px ' + MONO;
    ctx.save();
    ctx.shadowColor = 'rgba(95,243,255,0.75)'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(fmt(score), 18, 45);
    ctx.restore();
    if (combo >= 2) {
      ctx.font = '900 11px ' + FONT;
      ctx.fillStyle = '#ffd24a';
      ctx.fillText('COMBO ' + combo + '  ×' + comboMult().toFixed(1), 18, 59);
    }

    // stage + core bar / bricks left
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = 'rgba(179,155,255,0.8)'; ctx.shadowBlur = 8;
    ctx.font = '900 17px ' + FONT;
    ctx.fillStyle = '#eaf2ff';
    ctx.fillText(t('hudStage') + ' ' + stage, W / 2, 26);
    ctx.restore();
    if (coreRef && coreRef.alive) {
      var bw = 150, bx = W / 2 - bw / 2, by = 38, bh = 9;
      ctx.font = '800 9px ' + FONT;
      ctx.fillStyle = '#ff9db1';
      ctx.textAlign = 'right';
      ctx.fillText(t('hudCore'), bx - 6, by + bh - 0.5);
      ctx.textAlign = 'center';
      roundRectPath(ctx, bx, by, bw, bh, 4.5);
      ctx.fillStyle = 'rgba(255,60,110,0.2)'; ctx.fill();
      var frac = Math.max(0, coreRef.hp / coreRef.maxHp);
      if (frac > 0) {
        roundRectPath(ctx, bx, by, Math.max(8, bw * frac), bh, 4.5);
        var cg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        cg.addColorStop(0, '#ff3b5c'); cg.addColorStop(1, '#ff5fe0');
        ctx.fillStyle = cg; ctx.fill();
      }
      roundRectPath(ctx, bx, by, bw, bh, 4.5);
      ctx.strokeStyle = 'rgba(255,150,200,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      ctx.font = '800 11px ' + FONT;
      ctx.fillStyle = '#9fb0d8';
      ctx.fillText(t('hudBricks') + ' ' + countAlive(), W / 2, 48);
    }

    // lives
    ctx.textAlign = 'right';
    ctx.font = '800 10px ' + FONT;
    ctx.fillStyle = '#7fa6ff';
    ctx.fillText(t('hudLives'), 404, 20);
    var shown = Math.min(lives, 5);
    for (var i = 0; i < shown; i++) {
      var cx = 398 - i * 21, cy = 34;
      var bg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#5ff3ff'); bg.addColorStop(1, '#2b6bff');
      ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, TAU);
      ctx.fillStyle = bg; ctx.fill();
    }
    if (lives > 5) {
      ctx.font = '800 10px ' + FONT;
      ctx.fillStyle = '#bfe9ff';
      ctx.fillText('+' + (lives - 5), 404 - 5 * 21, 38);
    }

    // active power-up timers
    var chips = [];
    if (timers.wide > 0) chips.push({ type: 'wide', left: timers.wide / DUR.wide });
    if (timers.laser > 0) chips.push({ type: 'laser', left: timers.laser / DUR.laser });
    if (timers.fire > 0) chips.push({ type: 'fire', left: timers.fire / DUR.fire });
    if (timers.slow > 0) chips.push({ type: 'slow', left: timers.slow / DUR.slow });
    var xr = 408;
    for (var c = 0; c < chips.length; c++) {
      var chp = chips[c], meta = CAP_META[chp.type];
      var cw = 28, chh = 15, x0 = xr - cw, y0 = 44;
      roundRectPath(ctx, x0, y0, cw, chh, 5);
      ctx.fillStyle = hexA(meta.color, 0.22); ctx.fill();
      ctx.strokeStyle = meta.color; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = meta.color;
      ctx.font = '900 10px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(meta.letter, x0 + cw / 2, y0 + chh / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x0 + 2, y0 + chh + 1.5, cw - 4, 2);
      ctx.fillStyle = meta.color;
      ctx.fillRect(x0 + 2, y0 + chh + 1.5, (cw - 4) * clamp(chp.left, 0, 1), 2);
      xr = x0 - 5;
    }
  }

  function render() {
    if (!ctx2d) return;
    var ctx = ctx2d;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(ctx);
    if (state === 'start') {
      drawAttract(ctx);
    } else {
      drawField(ctx);
      drawHud(ctx);
    }
  }

  // ------------------------------------------------------------------ main loop
  function frame(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (!frozen) {
      renderTime += dt;
      if (state === 'playing') update(dt);
    }
    render();
    global.requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ debug / test API
  function setPointerX(x) {
    paddle.targetX = clamp(x, FIELD.left, FIELD.right);
    paddle.hasTarget = true;
  }

  function debugGoStage(n) {
    score = 0; lives = 2; bricksBroken = 0; combo = 0; maxCombo = 0; comboTimer = 0; gameTime = 0;
    particles.length = 0; texts.length = 0; rings.length = 0; banners.length = 0; capsules.length = 0; bolts.length = 0;
    timers.wide = timers.laser = timers.fire = timers.slow = 0; laserCd = 0; shake = 0;
    startStage(n, true);
    setState('playing');
    hideScreens();
    if (audio) audio.init();
    return bricks.length;
  }

  var api = {
    version: VERSION,
    timers: timers,
    paddle: paddle,
    keys: keys,
    startRun: startRun,
    serve: serve,
    pause: pause,
    resume: resume,
    nextStage: nextStage,
    toMenu: toMenu,
    update: update,
    simulate: simulate,
    persist: persist,
    fmt: fmt,
    t: t,
    paddleW: paddleW,
    targetSpeed: targetSpeed,
    comboMult: comboMult,
    buildStage: buildStage,
    layoutFor: layoutFor,
    stageSpeed: stageSpeed,
    coreHpFor: coreHpFor,
    toggleMute: toggleMute,
    toggleLang: toggleLang
  };
  function defGetter(name, fn) { Object.defineProperty(api, name, { get: fn, enumerable: true }); }
  defGetter('state', function () { return state; });
  defGetter('save', function () { return save; });
  defGetter('banners', function () { return banners; });
  defGetter('score', function () { return score; });
  defGetter('stage', function () { return stage; });
  defGetter('lives', function () { return lives; });
  defGetter('combo', function () { return combo; });
  defGetter('maxCombo', function () { return maxCombo; });
  defGetter('bricksBroken', function () { return bricksBroken; });
  defGetter('serving', function () { return serving; });
  defGetter('gameTime', function () { return gameTime; });
  defGetter('shake', function () { return shake; });
  defGetter('lastBonus', function () { return lastBonus; });
  defGetter('bricks', function () { return bricks; });
  defGetter('balls', function () { return balls; });
  defGetter('capsules', function () { return capsules; });
  defGetter('bolts', function () { return bolts; });
  defGetter('particles', function () { return particles; });
  defGetter('core', function () { return coreRef; });
  defGetter('frozen', function () { return frozen; });

  api.debug = {
    freeze: function (v) { frozen = !!v; },
    setRandom: function (fn) { rnd = typeof fn === 'function' ? fn : Math.random; },
    setPaddle: function (x) { paddle.x = clamp(x, FIELD.left + paddle.w / 2, FIELD.right - paddle.w / 2); paddle.targetX = paddle.x; paddle.hasTarget = false; paddle.vx = 0; },
    setPointerX: function (x) { setPointerX(x); },
    goStage: debugGoStage,
    serve: function () { return serve(); },
    setBall: function (x, y, vx, vy) {
      balls = [{ x: x, y: y, px: x, py: y, vx: vx, vy: vy, r: BALL_R, stuck: false, offset: 0, trail: [] }];
      serving = false;
    },
    addBall: function (x, y, vx, vy) {
      balls.push({ x: x, y: y, px: x, py: y, vx: vx, vy: vy, r: BALL_R, stuck: false, offset: 0, trail: [] });
      serving = false;
    },
    spawnCapsule: function (type, x, y) {
      spawnCapsule(type, x == null ? paddle.x : x, y == null ? paddle.y - 34 : y);
    },
    givePower: function (type) { applyCapsule(type); },
    hitBrick: function (b, dmg) { hitBrick(b, dmg == null ? 1 : dmg, {}); },
    destroyAll: function () {
      var list = bricks.slice();
      for (var i = 0; i < list.length; i++) if (list[i].alive) hitBrick(list[i], 999, {});
      if (state === 'playing' && countAlive() === 0) stageClear();
    },
    aliveCount: function () { return countAlive(); },
    core: function () { return coreRef; },
    setScore: function (v) { score = v; },
    setLives: function (v) { lives = v; },
    setKills: function (v) { bricksBroken = v; },
    setGameTime: function (v) { gameTime = v; },
    brickAt: function (r, c) {
      for (var i = 0; i < bricks.length; i++) if (bricks[i].row === r && bricks[i].col === c) return bricks[i];
      return null;
    },
    totalHp: function (list) {
      var arr = list || bricks, sum = 0;
      for (var i = 0; i < arr.length; i++) if (arr[i].alive) sum += arr[i].hp;
      return sum;
    },
    forceClear: function () { if (state === 'playing') stageClear(); },
    forceOver: function () { if (state === 'playing') { lives = 0; gameOver(); } }
  };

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
    audio && audio.click();
  }

  function canvasPos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }

  function onKeyDown(e) {
    var code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') {
      keys.left = true; paddle.hasTarget = false;
      if (state === 'playing') e.preventDefault();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      keys.right = true; paddle.hasTarget = false;
      if (state === 'playing') e.preventDefault();
    } else if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing') pause(); else if (state === 'paused') resume();
    } else if (code === 'KeyM') {
      toggleMute();
    } else if (code === 'Space' || code === 'Enter') {
      if (e.repeat) { if (state === 'playing') e.preventDefault(); return; }
      if (state === 'playing') { e.preventDefault(); if (serving) serve(); }
      else if (state === 'start') { e.preventDefault(); startRun(); }
      else if (state === 'paused') { e.preventDefault(); resume(); }
      else if (state === 'stageclear') { e.preventDefault(); nextStage(); }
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
      activePointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      setPointerX(p.x);
      if (serving) serve();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (state !== 'playing') return;
      if (e.pointerType === 'mouse' || (activePointer !== null && e.pointerId === activePointer)) {
        setPointerX(canvasPos(e).x);
      }
    });
    canvas.addEventListener('pointerup', function (e) { if (e.pointerId === activePointer) activePointer = null; });
    canvas.addEventListener('pointercancel', function (e) { if (e.pointerId === activePointer) activePointer = null; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function wire(id, fn) {
      var el = byId(id);
      if (!el) return;
      el.addEventListener('click', function (e) {
        if (el.blur) el.blur();
        fn(e);
      });
    }
    wire('btn-play', function () { startRun(); });
    wire('btn-pause', function () { if (state === 'playing') pause(); else if (state === 'paused') resume(); });
    wire('btn-mute', function () { toggleMute(); audio && audio.click(); });
    wire('btn-lang', function () { toggleLang(); });
    wire('btn-resume', function () { resume(); });
    wire('btn-restart-pause', function () { startRun(); });
    wire('btn-menu-pause', function () { toMenu(); });
    wire('btn-next', function () { nextStage(); });
    wire('btn-retry', function () { startRun(); });
    wire('btn-menu', function () { toMenu(); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'playing') pause();
    });
  }

  // ------------------------------------------------------------------ boot
  function buildAttract() {
    attractBricks.length = 0;
    var defs = layoutFor(1);
    var pal = PALETTES[0];
    for (var r = 0; r < defs.length; r++) {
      for (var c = 0; c < defs[r].pat.length; c++) {
        var ch = defs[r].pat.charAt(c);
        if (ch === '.') continue;
        attractBricks.push({ x: cellX(c), y: cellY(r) + 26, w: BRICK_W, h: BRICK_H, color: ch === 'T' ? '#ff4f6a' : pal[r % pal.length] });
      }
    }
    stars.length = 0;
    var sr = mulberry32(4242);
    for (var i = 0; i < 46; i++) {
      stars.push({ x: Math.floor(sr() * W), y: FIELD.top + Math.floor(sr() * (H - FIELD.top)), r: sr() < 0.25 ? 2 : 1, sp: 0.4 + sr() * 1.4, ph: sr() * TAU });
    }
  }

  function init() {
    canvas = byId('game');
    ctx2d = canvas.getContext('2d');
    save = loadSave();
    audio = global.BrickAudio ? new global.BrickAudio() : null;
    if (audio) audio.setMuted(save.muted);
    buildAttract();
    bindEvents();
    applyLang();
    updateStartInfo();
    syncButtons();
    setState('start');
    showScreen('screen-start');
    global.__BRICK__ = api;
    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
