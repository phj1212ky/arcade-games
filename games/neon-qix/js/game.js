/* NEON QIX: 사이버 영역 쟁탈전 — original neon territory-capture arcade (vanilla JS + Canvas 2D + Web Audio).
   Everything on screen is drawn procedurally (no external images, fonts or libraries) and every
   core, spark, ship and sound is an original design — not based on any existing game's art.

   - Safe rail: travel along the field border (arrow keys / WASD / virtual pad / drag on the field).
   - Draw: push inward to leave the rail and draw a neon line into the open field. Touch the rail,
     a claimed shoreline, or close a loop on your own line -> the region without any boss core is
     claimed in neon colour. 80% claimed = STAGE CLEAR.
   - While drawing, the boss core, its splitting bullet fans and the border sparks kill you on
     contact with your line OR your ship (instant -1 life). Sparks patrol the safe rail too.
   - Big single cuts earn MEGA CLAIM x2..x5 multiplier + combo. Stages raise core speed, core count,
     fan/ring bullets and border spark count.
   - Arcade difficulty: 3 lives, one hit = one life, no slowdown from stage 1.
*/
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 960, H = 540;
  var TAU = Math.PI * 2;

  function $(id) { return document.getElementById(id); }

  /* ===================================================================== geometry */
  var FIELD = { x: 44, y: 70, w: 872, h: 436 };
  var FX = FIELD.x, FY = FIELD.y, FW = FIELD.w, FH = FIELD.h;
  var FX1 = FX + FW, FY1 = FY + FH;
  var CELL = 4;
  var GW = FW / CELL;      // 218
  var GH = FH / CELL;      // 109
  var TOTAL = GW * GH;     // 23762
  var PERIM = 2 * (FW + FH); // 2616

  var TANGENTS = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];
  var INWARDS = [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function wrapS(s) { s %= PERIM; if (s < 0) s += PERIM; return s; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function hypot(a, b) { return Math.sqrt(a * a + b * b); }

  function railPos(s, out) {
    s = wrapS(s);
    if (s < FW) { out.x = FX + s; out.y = FY; out.edge = 0; }
    else if (s < FW + FH) { out.x = FX1; out.y = FY + (s - FW); out.edge = 1; }
    else if (s < 2 * FW + FH) { out.x = FX1 - (s - FW - FH); out.y = FY1; out.edge = 2; }
    else { out.x = FX; out.y = FY1 - (s - 2 * FW - FH); out.edge = 3; }
    return out;
  }

  function railEdgeAt(s) {
    s = wrapS(s);
    if (s < FW) return { edge: 0, local: s, len: FW };
    if (s < FW + FH) return { edge: 1, local: s - FW, len: FH };
    if (s < 2 * FW + FH) return { edge: 2, local: s - FW - FH, len: FW };
    return { edge: 3, local: s - 2 * FW - FH, len: FH };
  }

  function nearestRail(px, py) {
    var cx, cy, d, best = 1e18, bs = 0;
    cx = clamp(px, FX, FX1); cy = FY; d = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d < best) { best = d; bs = cx - FX; }
    cx = FX1; cy = clamp(py, FY, FY1); d = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d < best) { best = d; bs = FW + (cy - FY); }
    cx = clamp(px, FX, FX1); cy = FY1; d = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d < best) { best = d; bs = FW + FH + (FX1 - cx); }
    cx = FX; cy = clamp(py, FY, FY1); d = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d < best) { best = d; bs = 2 * FW + FH + (FY1 - cy); }
    return { s: wrapS(bs), dist: Math.sqrt(best) };
  }

  function distPointSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var l2 = dx * dx + dy * dy;
    if (l2 < 1e-9) return hypot(px - ax, py - ay);
    var t = ((px - ax) * dx + (py - ay) * dy) / l2;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    return hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  /* ===================================================================== i18n */
  var I18N = {
    ko: {
      pageTitle: 'NEON QIX — 사이버 영역 쟁탈전 | 오리지널 오락실 땅따먹기 HTML5 웹게임',
      logoSub: '사이버 영역 쟁탈전',
      tagline: '테두리에서 선을 그어 영역을 점령하라! 80%를 넘기면 스테이지 클리어.',
      how1t: '테두리 순찰', how1d: '방향키·WASD로 테두리 안전지대를 따라 이동. 순찰하는 전기 스파크를 피하세요',
      how2t: '선 긋기 · 점령', how2d: '안쪽 방향키로 내부에 침투해 선을 긋고, 테두리나 점령지에 닿으면 그 영역을 점령! Shift·Space는 고속 드로잉',
      how3t: 'MEGA CLAIM', how3d: '한 번에 크게 잘라 먹을수록 ×2~×5 배수와 콤보! 80% 이상 점령하면 스테이지 클리어',
      how4t: '코어 · 탄막 피하기', how4d: '선을 긋는 동안 보스 코어·분열 탄막·스파크가 선이나 플레이어에 닿으면 즉시 목숨 -1. 목숨은 3개',
      pill1: '점령 목표', pill2: 'MEGA CLAIM', pill3: '분열 탄막', pill4: '테두리 순찰', pill5: '목숨(한 방 사망)', pill6: '오락실 난도',
      bestScore: '최고 점수', bestStage: '최고 스테이지', bestClaim: '최고 점령률',
      play: '플레이 시작',
      keysHint: '테두리 이동 ←/→/↑/↓·WASD · 안쪽 키로 선 긋기 · Shift/Space 고속 드로잉 · P 일시정지 · M 소리 · Enter 시작',
      score: 'SCORE', stageWord: 'STAGE',
      comboWord: 'COMBO', goalLabel: 'GOAL 80%', hudCores: 'CORES', hudSparks: 'SPARKS',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중… (목숨이 다시 차지는 않아요)',
      resume: '계속하기', restartStage: '스테이지 다시 시작', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      stageClearBadge: 'STAGE CLEAR', clearTitle: 'STAGE {n} CLEARED',
      clearClaim: '점령률', clearBestMult: '최고 배수', clearBonus: '보너스', clearTotal: '총 점수',
      clearNote: '보너스 = 1,000 + 남은 목숨 × 500 · 다음 스테이지에서 코어·스파크·탄막이 더 빨라진다',
      nextStage: '다음 스테이지',
      newBest: '신기록!', gameOver: 'GAME OVER', finalScore: '점수', finalStage: '스테이지', finalClaim: '점령률', overBest: '최고 점수',
      newGame: '새 게임', retryHint: 'Enter 로 다시 도전 · 동전 한 닢 넣는 기분으로',
      overNote: 'STAGE {n}에서 목숨 3개를 모두 잃었다. 80%를 넘기지 못하면 끝!',
      rotateHint: '가로로 돌리면 게임 화면이 더 커져요', fastBtn: '고속',
      ariaPause: '일시정지', ariaMute: '소리 끄기', ariaUnmute: '소리 켜기', ariaLang: '언어 바꾸기', padAria: '이동 패드 (끌어서 조종)',
      canvasAria: 'NEON QIX 게임 화면', langLabel: 'English',
      lifeLost: 'LIFE LOST', ready: 'READY!', stageSub: '80% 점령하면 스테이지 클리어',
      megaClaim: 'MEGA CLAIM ×{n}', comboText: 'COMBO ×{m}', dudText: 'EMPTY CUT', blockedText: 'NO ENTRY',
      stageClearText: 'STAGE CLEAR!', thresholdText: '80% REACHED!'
    },
    en: {
      pageTitle: 'NEON QIX — Cyber Territory Capture | Original HTML5 Arcade Web Game',
      logoSub: 'CYBER TERRITORY CAPTURE',
      tagline: 'Draw lines from the rail and claim the field in neon. Cross 80% to clear the stage.',
      how1t: 'Rail patrol', how1d: 'Move along the safe border rail with arrows/WASD. Dodge the electric sparks patrolling the rail',
      how2t: 'Draw · Claim', how2d: 'Push inward to dive into the field and draw a line; touch the rail or a claimed shore to claim the area! Shift·Space = fast draw',
      how3t: 'MEGA CLAIM', how3d: 'Cut a bigger area in one line for a ×2~×5 multiplier and combo! Claim 80% or more to clear the stage',
      how4t: 'Dodge core · bullets', how4d: 'While drawing, if a core, splitting bullet fan or spark touches your line or ship you lose a life instantly. 3 lives',
      pill1: 'claim goal', pill2: 'MEGA CLAIM', pill3: 'splitting bullets', pill4: 'rail patrol', pill5: 'lives (one-hit death)', pill6: 'arcade hard',
      bestScore: 'Best score', bestStage: 'Best stage', bestClaim: 'Best claim',
      play: 'PLAY',
      keysHint: 'Rail ←/→/↑/↓ · WASD · press inward to draw · Shift/Space fast draw · P pause · M sound · Enter start',
      score: 'SCORE', stageWord: 'STAGE',
      comboWord: 'COMBO', goalLabel: 'GOAL 80%', hudCores: 'CORES', hudSparks: 'SPARKS',
      paused: 'PAUSED', pauseNote: 'Catch your breath… (lives do not refill)',
      resume: 'Resume', restartStage: 'Restart stage', menu: 'Main menu', pauseHint: 'P / Esc to resume',
      stageClearBadge: 'STAGE CLEAR', clearTitle: 'STAGE {n} CLEARED',
      clearClaim: 'CLAIM', clearBestMult: 'BEST MULT', clearBonus: 'BONUS', clearTotal: 'TOTAL SCORE',
      clearNote: 'Bonus = 1,000 + remaining lives × 500 · Next stage: faster cores, sparks and bullet fans',
      nextStage: 'Next stage',
      newBest: 'NEW RECORD!', gameOver: 'GAME OVER', finalScore: 'SCORE', finalStage: 'STAGE', finalClaim: 'CLAIM', overBest: 'BEST',
      newGame: 'New game', retryHint: 'Press Enter to retry · drop another coin',
      overNote: 'All 3 lives lost on STAGE {n}. You must cross 80% to clear!',
      rotateHint: 'Rotate to landscape for a bigger view', fastBtn: 'FAST',
      ariaPause: 'Pause', ariaMute: 'Mute sound', ariaUnmute: 'Unmute sound', ariaLang: 'Switch language', padAria: 'Move pad (drag to steer)',
      canvasAria: 'NEON QIX game screen', langLabel: '한국어',
      lifeLost: 'LIFE LOST', ready: 'READY!', stageSub: 'CLAIM 80% TO CLEAR',
      megaClaim: 'MEGA CLAIM ×{n}', comboText: 'COMBO ×{m}', dudText: 'EMPTY CUT', blockedText: 'NO ENTRY',
      stageClearText: 'STAGE CLEAR!', thresholdText: '80% REACHED!'
    }
  };
  var lang = 'ko';

  /* ===================================================================== config */
  var CFG = {
    W: W, H: H, FIELD: FIELD, CELL: CELL, GW: GW, GH: GH, TOTAL: TOTAL, PERIM: PERIM,
    THRESHOLD_PCT: 80,
    LIVES_START: 3,
    RAIL_SPEED: 205,
    DRAW_SPEED: 190,
    FAST_SPEED: 355,
    PLAYER_R: 5,
    TRAIL_R: 2.5,
    TRAIL_STEP: 2.4,
    TRAIL_HIT_PAD: 1.7,
    SPARK_HIT: 11,
    SPARK_PLAYER: 15,
    DEATH_TIME: 0.95,
    RESPAWN_INVULN: 2.0,
    CLAIM_INVULN: 0.35,
    CLEAR_DELAY: 0.9,
    CLEAR_BASE: 1000,
    CLEAR_LIFE_BONUS: 500,
    MIN_CLAIM_CELLS: 3,
    BULLET_R: 5,
    MEGA_THRESHOLDS: [[1.2, 2], [3, 3], [6, 4], [10, 5]],
    COMBO_STEP: 0.25,
    COMBO_CAP: 9
  };

  function stageCfg(n) {
    n = Math.max(1, Math.round(n || 1));
    return {
      stage: n,
      speed: Math.min(150 + 26 * (n - 1), 360),
      cores: n >= 5 ? 3 : (n >= 3 ? 2 : 1),
      coreR: 14 + Math.min(n - 1, 4) * 1.5,
      formR: n >= 3 ? 34 : 0,
      formSpin: 0.8 + 0.18 * n,
      jitterMin: Math.max(0.26, 0.62 - 0.045 * (n - 1)),
      jitterMax: Math.max(0.55, 1.05 - 0.055 * (n - 1)),
      sparks: Math.min(2 + (n - 1), 8),
      sparkSpeed: Math.min(120 + 22 * (n - 1), 320),
      volleyInterval: Math.max(0.72, 1.8 - 0.14 * (n - 1)),
      fanCount: Math.min(3 + 2 * (n - 1), 9),
      fanStep: 0.2,
      bulletSpeed: Math.min(150 + 20 * (n - 1), 320),
      ringEvery: 4,
      ringCount: 8 + 2 * Math.min(n, 4)
    };
  }

  function megaFor(pct) {
    var t = CFG.MEGA_THRESHOLDS, m = 1;
    for (var i = 0; i < t.length; i++) if (pct >= t[i][0]) m = t[i][1];
    return m;
  }
  function comboFor(c) {
    c = Math.max(1, Math.min(CFG.COMBO_CAP, c | 0));
    return +(1 + CFG.COMBO_STEP * (c - 1)).toFixed(2);
  }

  /* ===================================================================== save */
  var SAVE_KEY = 'neonqix.save.v1';
  function defaultSave() {
    return { v: 1, bestScore: 0, bestStage: 0, bestClaim: 0, totalClaims: 0, runs: 0, muted: false, lang: 'ko' };
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return defaultSave();
      var d = defaultSave();
      for (var k in d) if (Object.prototype.hasOwnProperty.call(o, k) && typeof o[k] === typeof d[k]) d[k] = o[k];
      return d;
    } catch (e) { return defaultSave(); }
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }
  var save = loadSave();
  lang = save.lang === 'en' ? 'en' : 'ko';

  /* ===================================================================== rng + audio */
  var rngState = 0x51A70111;
  function seedRng(s) { rngState = (s >>> 0) || 1; }
  function rng() {
    rngState = (rngState + 0x6D2B79F5) | 0;
    var t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rand(a, b) { return a + (b - a) * rng(); }

  var audio = (typeof window.QixAudio === 'function') ? new window.QixAudio() : {
    ctx: null, musicOn: false, muted: false, bpm: 0,
    init: function () {}, resume: function () {}, setMuted: function () {}, setIntensity: function () {},
    startMusic: function () {}, stopMusic: function () {},
    click: function () {}, start: function () {}, launch: function () {}, deny: function () {},
    claimSmall: function () {}, claimMega: function () {}, comboUp: function () {}, bulletShot: function () {},
    playerHit: function () {}, playerDie: function () {}, stageClear: function () {}, gameOver: function () {}, newBest: function () {}
  };

  /* ===================================================================== state */
  var state = 'start';
  var stage = 1;
  var cfg = stageCfg(1);
  var lives = CFG.LIVES_START;
  var score = 0;
  var combo = 0;
  var maxMega = 1;
  var claimCount = 0;
  var stageTime = 0;
  var clearTimer = 0;
  var animT = 0;
  var gameTime = 0;
  var denyCool = 0;
  var flags = { frozen: false, invincible: false, bossFrozen: false, noVolley: false, noSparks: false };
  var events = [];
  var shake = 0;
  var flash = { a: 0, r: 255, g: 255, b: 255 };
  var banner = { text: '', sub: '', t: 0, life: 0 };
  var particles = [];
  var texts = [];
  var claimFlashes = [];
  var bullets = [];
  var sparks = [];

  var player = null;
  var boss = null;

  /* ===================================================================== grid + claim layer */
  var cellState = new Uint8Array(TOTAL);   // 0 open, 1 claimed
  var cellColor = new Uint8Array(TOTAL);   // palette index + 1
  var wallMark = new Uint8Array(TOTAL);
  var visitMark = new Uint8Array(TOTAL);
  var bfsQueue = new Int32Array(TOTAL);
  var claimedCells = 0;

  var PALETTE = [
    [95, 243, 255],   // cyan
    [255, 95, 224],   // pink
    [255, 204, 77],   // amber
    [125, 255, 176],  // green
    [176, 140, 255],  // violet
    [77, 166, 255],   // blue
    [255, 138, 77]    // orange
  ];
  var PAL_PACK = [];
  (function () {
    var shades = [1, 0.86, 0.93, 0.97];
    for (var c = 0; c < PALETTE.length; c++) {
      var row = [];
      for (var k = 0; k < 4; k++) {
        var r = Math.round(PALETTE[c][0] * shades[k] * 0.94);
        var g = Math.round(PALETTE[c][1] * shades[k] * 0.94);
        var b = Math.round(PALETTE[c][2] * shades[k] * 0.94);
        row.push((255 << 24) | (b << 16) | (g << 8) | r);
      }
      PAL_PACK.push(row);
    }
  })();

  var claimCanvas = document.createElement('canvas');
  claimCanvas.width = GW; claimCanvas.height = GH;
  var claimCtx = claimCanvas.getContext('2d');
  var claimImg = claimCtx.createImageData(GW, GH);
  var claimPix = new Uint32Array(claimImg.data.buffer);

  var gridCanvas = document.createElement('canvas');
  gridCanvas.width = FW; gridCanvas.height = FH;
  (function buildGrid() {
    var gc = gridCanvas.getContext('2d');
    gc.fillStyle = '#050722'; gc.fillRect(0, 0, FW, FH);
    gc.fillStyle = 'rgba(96,130,255,.2)';
    for (var y = 18; y < FH; y += 36) for (var x = 18; x < FW; x += 36) gc.fillRect(x, y, 2, 2);
    gc.strokeStyle = 'rgba(80,110,240,.07)'; gc.lineWidth = 1;
    for (var x2 = 109; x2 < FW; x2 += 109) { gc.beginPath(); gc.moveTo(x2 + .5, 0); gc.lineTo(x2 + .5, FH); gc.stroke(); }
    for (var y2 = 109; y2 < FH; y2 += 109) { gc.beginPath(); gc.moveTo(0, y2 + .5); gc.lineTo(FW, y2 + .5); gc.stroke(); }
    var vg = gc.createRadialGradient(FW / 2, FH / 2, Math.min(FW, FH) * 0.4, FW / 2, FH / 2, Math.max(FW, FH) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,2,16,.55)');
    gc.fillStyle = vg; gc.fillRect(0, 0, FW, FH);
  })();

  var boundaryPath = new Path2D();
  var railOpenPath = new Path2D();
  var railBlockedPath = new Path2D();

  function cellAt(x, y) {
    var cx = Math.floor((x - FX) / CELL), cy = Math.floor((y - FY) / CELL);
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return -1;
    return cellState[cy * GW + cx];
  }
  function cellIndexAt(x, y) {
    var cx = Math.floor((x - FX) / CELL), cy = Math.floor((y - FY) / CELL);
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return -1;
    return cy * GW + cx;
  }
  function claimPct() { return claimedCells / TOTAL * 100; }

  function updateClaimImage(newList, colorIdx) {
    var pal = PAL_PACK[colorIdx % PAL_PACK.length];
    for (var i = 0; i < newList.length; i++) {
      var idx = newList[i];
      var cx = idx % GW, cy = (idx / GW) | 0;
      claimPix[idx] = pal[(cx * 7 + cy * 13) & 3];
    }
    claimCtx.putImageData(claimImg, 0, 0);
  }

  function rebuildPaths() {
    boundaryPath = new Path2D();
    for (var cy = 0; cy < GH; cy++) {
      for (var cx = 0; cx < GW; cx++) {
        var idx = cy * GW + cx;
        if (cellState[idx] !== 1) continue;
        var x = FX + cx * CELL, y = FY + cy * CELL;
        if (cx > 0 && cellState[idx - 1] !== 1) { boundaryPath.moveTo(x, y); boundaryPath.lineTo(x, y + CELL); }
        if (cx < GW - 1 && cellState[idx + 1] !== 1) { boundaryPath.moveTo(x + CELL, y); boundaryPath.lineTo(x + CELL, y + CELL); }
        if (cy > 0 && cellState[idx - GW] !== 1) { boundaryPath.moveTo(x, y); boundaryPath.lineTo(x + CELL, y); }
        if (cy < GH - 1 && cellState[idx + GW] !== 1) { boundaryPath.moveTo(x, y + CELL); boundaryPath.lineTo(x + CELL, y + CELL); }
      }
    }
    // rail open / blocked runs
    railOpenPath = new Path2D();
    railBlockedPath = new Path2D();
    // top edge: row 0, left -> right
    runSegments(GW, function (cx) { return cellState[cx]; }, function (a, b, target) {
      target.moveTo(FX + a * CELL, FY); target.lineTo(FX + b * CELL, FY);
    });
    // right edge: col GW-1, top -> bottom
    runSegments(GH, function (cy) { return cellState[cy * GW + (GW - 1)]; }, function (a, b, target) {
      target.moveTo(FX1, FY + a * CELL); target.lineTo(FX1, FY + b * CELL);
    });
    // bottom edge: row GH-1, right -> left (cell column count walking from the right corner)
    runSegments(GW, function (cx) { return cellState[(GH - 1) * GW + (GW - 1 - cx)]; }, function (a, b, target) {
      target.moveTo(FX1 - a * CELL, FY1); target.lineTo(FX1 - b * CELL, FY1);
    });
    // left edge: col 0, bottom -> top
    runSegments(GH, function (cy) { return cellState[(GH - 1 - cy) * GW]; }, function (a, b, target) {
      target.moveTo(FX, FY1 - a * CELL); target.lineTo(FX, FY1 - b * CELL);
    });
  }

  function runSegments(n, getter, emit) {
    var i = 0;
    while (i < n) {
      var blocked = getter(i) === 1;
      var j = i + 1;
      while (j < n && (getter(j) === 1) === blocked) j++;
      emit(i, j, blocked ? railBlockedPath : railOpenPath);
      i = j;
    }
  }

  function resetField() {
    cellState.fill(0); cellColor.fill(0); wallMark.fill(0); visitMark.fill(0);
    claimPix.fill(0);
    claimCtx.putImageData(claimImg, 0, 0);
    claimedCells = 0;
    rebuildPaths();
  }

  function markWalls(trail, hx, hy) {
    function markSeg(ax, ay, bx, by) {
      var dx = bx - ax, dy = by - ay;
      var len = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.max(1, Math.ceil(len));
      for (var k = 0; k <= steps; k++) {
        var u = k / steps;
        var cx = Math.floor((ax + dx * u - FX) / CELL), cy = Math.floor((ay + dy * u - FY) / CELL);
        if (cx >= 0 && cy >= 0 && cx < GW && cy < GH) wallMark[cy * GW + cx] = 1;
      }
    }
    for (var i = 0; i < trail.length - 1; i++) markSeg(trail[i].x, trail[i].y, trail[i + 1].x, trail[i + 1].y);
    if (trail.length) markSeg(trail[trail.length - 1].x, trail[trail.length - 1].y, hx, hy);
  }

  function floodFromCores() {
    visitMark.fill(0);
    var qh = 0, qt = 0;
    for (var c = 0; c < boss.cores.length; c++) {
      var core = boss.cores[c];
      var cx = Math.floor((core.x - FX) / CELL), cy = Math.floor((core.y - FY) / CELL);
      var seed = -1;
      if (cx >= 0 && cy >= 0 && cx < GW && cy < GH) {
        var idx = cy * GW + cx;
        if (cellState[idx] === 0 && wallMark[idx] === 0) seed = idx;
      }
      if (seed < 0) {
        for (var r = 1; r <= 5 && seed < 0; r++) {
          for (var oy = -r; oy <= r && seed < 0; oy++) {
            for (var ox = -r; ox <= r && seed < 0; ox++) {
              var nx = cx + ox, ny = cy + oy;
              if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
              var nidx = ny * GW + nx;
              if (cellState[nidx] === 0 && wallMark[nidx] === 0) seed = nidx;
            }
          }
        }
      }
      if (seed >= 0 && visitMark[seed] === 0) { visitMark[seed] = 1; bfsQueue[qt++] = seed; }
    }
    while (qh < qt) {
      var cur = bfsQueue[qh++];
      var x = cur % GW, y = (cur / GW) | 0;
      if (x > 0) { var a = cur - 1; if (visitMark[a] === 0 && cellState[a] === 0 && wallMark[a] === 0) { visitMark[a] = 1; bfsQueue[qt++] = a; } }
      if (x < GW - 1) { var b = cur + 1; if (visitMark[b] === 0 && cellState[b] === 0 && wallMark[b] === 0) { visitMark[b] = 1; bfsQueue[qt++] = b; } }
      if (y > 0) { var u = cur - GW; if (visitMark[u] === 0 && cellState[u] === 0 && wallMark[u] === 0) { visitMark[u] = 1; bfsQueue[qt++] = u; } }
      if (y < GH - 1) { var d = cur + GW; if (visitMark[d] === 0 && cellState[d] === 0 && wallMark[d] === 0) { visitMark[d] = 1; bfsQueue[qt++] = d; } }
    }
    return qt;
  }

  /* ===================================================================== fx helpers */
  function logEvent(e) {
    e.t = +stageTime.toFixed(2);
    events.push(e);
    if (events.length > 600) events.splice(0, events.length - 600);
  }
  function addShake(n) { shake = Math.max(shake, n); }
  function addFlash(a, r, g, b) {
    flash.a = Math.max(flash.a, a); flash.r = r; flash.g = g; flash.b = b;
  }
  function addText(x, y, text, color, size, life) {
    texts.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 20, t: 0, life: life || 1.0 });
    if (texts.length > 40) texts.shift();
  }
  function showBanner(text, sub, life) {
    banner.text = text; banner.sub = sub || ''; banner.t = 0; banner.life = life || 1.4;
  }
  function burst(x, y, r, g, b, n, spd, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = spd * (0.35 + Math.random() * 0.75);
      particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.35 + Math.random() * 0.55, maxLife: 0.9,
        size: (size || 3) * (0.6 + Math.random() * 0.9), r: r, g: g, b: b
      });
    }
    if (particles.length > 380) particles.splice(0, particles.length - 380);
  }

  /* ===================================================================== setup */
  function makePlayer() {
    var p = {
      mode: 'rail', railS: 0, x: FX, y: FY, edge: 0,
      invuln: 0, deathT: 0, respawnS: 0,
      trail: [], trailLen: 0, startS: 0,
      hpx: FX, hpy: FY,
      dirX: 0, dirY: 1, fast: false, moving: false
    };
    return p;
  }

  function makeBoss() {
    return {
      x: FX + FW * 0.5, y: FY + FH * 0.55, vx: 0, vy: 0,
      cores: [], volleyT: 1.2, volleys: 0, jitterT: 0, rot: 0, coreR: 14, formR: 0
    };
  }

  function updateCorePositions() {
    var n = cfg.cores;
    boss.coreR = cfg.coreR;
    boss.formR = cfg.formR;
    if (boss.cores.length !== n) {
      boss.cores = [];
      for (var i = 0; i < n; i++) boss.cores.push({ x: boss.x, y: boss.y, r: cfg.coreR });
    }
    for (var k = 0; k < n; k++) {
      var a = boss.rot + k * TAU / n;
      boss.cores[k].x = boss.x + Math.cos(a) * boss.formR;
      boss.cores[k].y = boss.y + Math.sin(a) * boss.formR;
      boss.cores[k].r = cfg.coreR;
    }
  }

  function resetBoss() {
    var c = cfg;
    boss = makeBoss();
    boss.coreR = c.coreR; boss.formR = c.formR;
    boss.x = FX + FW * 0.62; boss.y = FY + FH * 0.52;
    var ang = 0.65 + (stage % 3) * 0.9;
    boss.vx = Math.cos(ang) * c.speed; boss.vy = Math.sin(ang) * c.speed;
    boss.jitterT = c.jitterMin;
    boss.volleyT = 1.15;
    boss.rot = stage * 0.7;
    updateCorePositions();
  }

  function updateSparkPos() {
    var tmp = {};
    for (var i = 0; i < sparks.length; i++) {
      railPos(sparks[i].s, tmp);
      sparks[i].x = tmp.x; sparks[i].y = tmp.y;
    }
  }

  function makeSparks() {
    sparks = [];
    var cnt = cfg.sparks;
    for (var i = 0; i < cnt; i++) {
      var s = wrapS(FW * 0.42 + i * PERIM / cnt);
      sparks.push({ s: s, dir: (i % 2 === 0) ? 1 : -1, speed: cfg.sparkSpeed * (0.94 + 0.08 * (i % 3)), x: 0, y: 0, phase: i * 1.7 });
    }
    updateSparkPos();
  }

  function setupStage(n) {
    stage = Math.max(1, Math.round(n || 1));
    cfg = stageCfg(stage);
    resetField();
    combo = 0; maxMega = 1; claimCount = 0; stageTime = 0; clearTimer = 0; denyCool = 0;
    bullets.length = 0; particles.length = 0; texts.length = 0; claimFlashes.length = 0;
    shake = 0; flash.a = 0;
    player = makePlayer();
    player.railS = FW * 0.1;
    railPos(player.railS, player);
    resetBoss();
    makeSparks();
    showBanner('STAGE ' + stage, I18N[lang].stageSub, 1.7);
    logEvent({ type: 'stageStart', stage: stage, cfg: stageCfg(stage) });
    hudCache.force = true;
    updateHud();
  }

  /* ===================================================================== flow */
  function newGame() {
    audio.init(); audio.resume();
    save.runs = (save.runs || 0) + 1;
    lives = CFG.LIVES_START;
    score = 0;
    events.length = 0;
    setupStage(1);
    state = 'playing';
    showScreen(null);
    audio.setIntensity(1);
    audio.start();
    audio.startMusic();
    logEvent({ type: 'newGame', stage: 1 });
    persist();
  }

  function nextStage() {
    if (state !== 'clear') return;
    audio.init(); audio.resume();
    setupStage(stage + 1);
    state = 'playing';
    showScreen(null);
    audio.setIntensity(stage);
    audio.startMusic();
  }

  function restartStage() {
    if (state !== 'paused') return;
    setupStage(stage);
    state = 'playing';
    showScreen(null);
  }

  function toMenu() {
    events.length = 0;
    setupStage(1);
    events.length = 0;
    banner.t = banner.life;
    state = 'start';
    showScreen('start');
    audio.stopMusic();
    refreshDom();
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    showScreen('pause');
    audio.click();
  }

  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    showScreen(null);
    lastT = performance.now();
    audio.click();
  }

  function stageClear() {
    if (state !== 'playing') return;
    clearTimer = 0;
    var bonus = CFG.CLEAR_BASE + lives * CFG.CLEAR_LIFE_BONUS;
    score += bonus;
    var pct = claimPct();
    if (score > save.bestScore) save.bestScore = score;
    if (stage > save.bestStage) save.bestStage = stage;
    if (pct > save.bestClaim) save.bestClaim = +pct.toFixed(1);
    persist();
    state = 'clear';
    $('clear-title').textContent = I18N[lang].clearTitle.replace('{n}', stage);
    $('clear-claim').textContent = pct.toFixed(1) + '%';
    $('clear-mult').textContent = '×' + maxMega;
    $('clear-bonus').textContent = fmt(bonus);
    $('clear-total').textContent = fmt(score);
    logEvent({ type: 'stageClear', stage: stage, pct: +pct.toFixed(2), bonus: bonus, score: score, lives: lives, maxMega: maxMega });
    showScreen('clear');
    refreshDom();
    audio.stageClear();
  }

  function endRun() {
    if (state !== 'playing') return;
    var prevBest = save.bestScore;
    var isNew = score > prevBest;
    if (isNew) save.bestScore = score;
    if (stage > save.bestStage) save.bestStage = stage;
    var pct = claimPct();
    if (pct > save.bestClaim) save.bestClaim = +pct.toFixed(1);
    persist();
    state = 'over';
    $('new-best').classList.toggle('hidden', !isNew);
    $('final-score').textContent = fmt(score);
    $('final-stage').textContent = String(stage);
    $('final-claim').textContent = pct.toFixed(1) + '%';
    $('over-best').textContent = fmt(save.bestScore);
    $('over-note').textContent = I18N[lang].overNote.replace('{n}', stage);
    logEvent({ type: 'gameOver', stage: stage, score: score, pct: +pct.toFixed(2), newBest: isNew });
    showScreen('over');
    refreshDom();
    audio.stopMusic();
    audio.gameOver();
  }

  /* ===================================================================== input vector */
  var input = {
    keys: {},
    touch: { dx: 0, dy: 0, fast: false, pid: null },
    drag: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 },
    override: null
  };

  function readMoveVector() {
    if (input.override) {
      var o = input.override;
      return { dx: o.dx, dy: o.dy, fast: !!o.fast, mag: Math.min(1, hypot(o.dx, o.dy)) };
    }
    var k = input.keys, dx = 0, dy = 0;
    if (k.ArrowLeft || k.KeyA) dx -= 1;
    if (k.ArrowRight || k.KeyD) dx += 1;
    if (k.ArrowUp || k.KeyW) dy -= 1;
    if (k.ArrowDown || k.KeyS) dy += 1;
    if (dx || dy) {
      var m = hypot(dx, dy);
      return { dx: dx / m, dy: dy / m, fast: !!(k.ShiftLeft || k.ShiftRight || k.Space), mag: 1 };
    }
    var tx = input.touch.dx, ty = input.touch.dy;
    if (tx || ty) {
      return { dx: tx, dy: ty, fast: input.touch.fast, mag: Math.min(1, hypot(tx, ty)) };
    }
    var sx = input.drag.dx, sy = input.drag.dy;
    if (sx || sy) {
      return { dx: sx, dy: sy, fast: input.touch.fast, mag: Math.min(1, hypot(sx, sy)) };
    }
    return { dx: 0, dy: 0, fast: !!(k.ShiftLeft || k.ShiftRight || k.Space), mag: 0 };
  }

  /* ===================================================================== rail + draw */
  function moveRail(dot, dt) {
    var d = Math.sign(dot) * Math.min(1, Math.abs(dot));
    player.railS = wrapS(player.railS + d * CFG.RAIL_SPEED * dt);
    railPos(player.railS, player);
  }

  function railTick(dt) {
    var inp = readMoveVector();
    if (!inp.dx && !inp.dy) return;
    var e = railEdgeAt(player.railS);
    var tan = TANGENTS[e.edge], nrm = INWARDS[e.edge];
    var dotT = inp.dx * tan.x + inp.dy * tan.y;
    var dotN = inp.dx * nrm.x + inp.dy * nrm.y;
    if (dotN > 0.5) {
      // dive inward only where the adjacent cell is open
      if (cellAt(player.x + nrm.x * 2.2, player.y + nrm.y * 2.2) === 1) {
        if (denyCool <= 0) {
          denyCool = 0.5;
          audio.deny();
          addText(player.x, player.y - 22, I18N[lang].blockedText, '#ffcc4d', 13, 0.55);
        }
        if (Math.abs(dotT) > 0.1) moveRail(dotT, dt);
        return;
      }
      launchDraw(inp);
      return;
    }
    if (Math.abs(dotT) > 0.02) { moveRail(dotT, dt); return; }
    // corner assist: allow turning onto the neighbouring edge
    if (e.local < 10) {
      var pt = TANGENTS[(e.edge + 3) % 4];
      var dPrev = -(inp.dx * pt.x + inp.dy * pt.y);
      if (Math.abs(dPrev) > 0.2) { moveRail(dPrev, dt); return; }
    }
    if (e.len - e.local < 10) {
      var nt = TANGENTS[(e.edge + 1) % 4];
      var dNext = inp.dx * nt.x + inp.dy * nt.y;
      if (Math.abs(dNext) > 0.2) { moveRail(dNext, dt); return; }
    }
  }

  function launchDraw(inp) {
    var m = hypot(inp.dx, inp.dy) || 1;
    player.mode = 'draw';
    player.startS = player.railS;
    player.dirX = inp.dx / m; player.dirY = inp.dy / m;
    player.x = clamp(player.x, FX, FX1); player.y = clamp(player.y, FY, FY1);
    player.trail = [{ x: player.x, y: player.y }];
    player.trailLen = 0;
    player.hpx = player.x; player.hpy = player.y;
    player.fast = false;
    player.moving = true;
    audio.launch();
    logEvent({ type: 'launch', s: Math.round(player.railS), x: Math.round(player.x), y: Math.round(player.y) });
  }

  function drawTick(dt) {
    var inp = readMoveVector();
    var m = hypot(inp.dx, inp.dy);
    var sp = inp.fast ? CFG.FAST_SPEED : CFG.DRAW_SPEED;
    player.fast = !!inp.fast && m > 0.01;
    if (m > 0.01) {
      var f = clamp(m, 0.4, 1);
      var ux = inp.dx / m, uy = inp.dy / m;
      player.x += ux * f * sp * dt;
      player.y += uy * f * sp * dt;
      player.dirX = ux; player.dirY = uy; player.moving = true;
      var t = player.trail;
      var mv = hypot(player.x - player.hpx, player.y - player.hpy);
      if (mv > 0) { player.trailLen += mv; player.hpx = player.x; player.hpy = player.y; }
      var last = t[t.length - 1];
      var sx = player.x - last.x, sy = player.y - last.y;
      var step = hypot(sx, sy);
      if (step > 0.0001) {
        if (step >= CFG.TRAIL_STEP) {
          // insert equally spaced points along the move so the recorded line stays dense
          var n = Math.floor(step / CFG.TRAIL_STEP);
          for (var k = 1; k <= n; k++) {
            var u = (k * CFG.TRAIL_STEP) / step;
            t.push({ x: last.x + sx * u, y: last.y + sy * u });
          }
        }
      }
    } else {
      player.moving = false;
    }
  }

  function forEachTrailSegment(fn) {
    var t = player.trail;
    for (var i = 0; i < t.length - 1; i++) {
      if (fn(t[i].x, t[i].y, t[i + 1].x, t[i + 1].y) === true) return true;
    }
    if (t.length) {
      if (fn(t[t.length - 1].x, t[t.length - 1].y, player.x, player.y) === true) return true;
    }
    return false;
  }

  function distPointToTrail(px, py) {
    var t = player.trail;
    if (!t.length) return 1e9;
    var best = 1e9;
    var last = t[t.length - 1];
    best = distPointSeg(px, py, last.x, last.y, player.x, player.y);
    for (var i = 0; i < t.length - 1; i++) {
      var d = distPointSeg(px, py, t[i].x, t[i].y, t[i + 1].x, t[i + 1].y);
      if (d < best) best = d;
    }
    return best;
  }

  function trailHitsCore() {
    var t = player.trail;
    if (!t.length) return null;
    for (var c = 0; c < boss.cores.length; c++) {
      var core = boss.cores[c];
      if (distPointToTrail(core.x, core.y) < core.r + CFG.TRAIL_R + 1.0) return core;
    }
    return null;
  }

  function trailHitsSpark() {
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      if (distPointToTrail(sp.x, sp.y) < CFG.SPARK_HIT) return sp;
    }
    return null;
  }

  function closeKindCheck() {
    if (player.trailLen < 0.5) return null;
    if (player.x <= FX || player.x >= FX1 || player.y <= FY || player.y >= FY1) return 'rail';
    if (cellAt(player.x, player.y) === 1) return 'claimed';
    var t = player.trail;
    var lim = 5.2;
    // self-touch: the head crosses a non-recent segment of its own line
    var lastSeg = t.length - 11;
    for (var i = 0; i < lastSeg; i++) {
      if (distPointSeg(player.x, player.y, t[i].x, t[i].y, t[i + 1].x, t[i + 1].y) < lim) return 'self';
    }
    return null;
  }

  function returnToRail() {
    var nr = nearestRail(player.x, player.y);
    player.railS = nr.s;
    railPos(player.railS, player);
    player.mode = 'rail';
    player.trail = [];
    player.trailLen = 0;
    player.fast = false;
    player.invuln = Math.max(player.invuln, CFG.CLAIM_INVULN);
  }

  function closeClaim(kind) {
    var trail = player.trail;
    var hx = clamp(player.x, FX, FX1), hy = clamp(player.y, FY, FY1);
    if (kind === 'rail') {
      // snap the head exactly onto the border so the wall reaches the rail
      if (player.x <= FX) hx = FX; else if (player.x >= FX1) hx = FX1;
      if (player.y <= FY) hy = FY; else if (player.y >= FY1) hy = FY1;
    }
    var len = trail.length;
    if (len === 0) { returnToRail(); return; }

    markWalls(trail, hx, hy);
    var visited = floodFromCores();

    var newList = [];
    var bx0 = GW, by0 = GH, bx1 = -1, by1 = -1, sx = 0, sy = 0;
    for (var idx = 0; idx < TOTAL; idx++) {
      if (visitMark[idx] === 0 && cellState[idx] !== 1) {
        cellState[idx] = 1;
        newList.push(idx);
        var cx = idx % GW, cy = (idx / GW) | 0;
        if (cx < bx0) bx0 = cx; if (cx > bx1) bx1 = cx;
        if (cy < by0) by0 = cy; if (cy > by1) by1 = cy;
        sx += cx; sy += cy;
      }
    }
    wallMark.fill(0);

    if (newList.length < CFG.MIN_CLAIM_CELLS) {
      // dud cut: revert the wall cells and just slide back to the rail
      for (var r = 0; r < newList.length; r++) cellState[newList[r]] = 0;
      audio.deny();
      logEvent({ type: 'dud', kind: kind, cells: newList.length });
      returnToRail();
      return;
    }

    var colorIdx = claimCount % PALETTE.length;
    for (var ci = 0; ci < newList.length; ci++) cellColor[newList[ci]] = colorIdx + 1;
    updateClaimImage(newList, colorIdx);

    claimedCells = TOTAL - visited;
    var newCells = newList.length;
    var newPct = newCells / TOTAL * 100;
    var totalPct = claimedCells / TOTAL * 100;
    var mega = megaFor(newPct);
    combo = Math.min(99, combo + 1);
    var cMult = comboFor(combo);
    var base = Math.round(newPct * 100);
    var points = Math.round(base * mega * cMult);
    score += points;
    if (mega > maxMega) maxMega = mega;
    claimCount++;
    save.totalClaims = (save.totalClaims || 0) + 1;
    if (score > save.bestScore) save.bestScore = score;
    if (totalPct > save.bestClaim) save.bestClaim = +totalPct.toFixed(1);
    persist();

    rebuildPaths();

    // ---- fx
    var px0 = FX + bx0 * CELL, py0 = FY + by0 * CELL;
    var px1 = FX + (bx1 + 1) * CELL, py1 = FY + (by1 + 1) * CELL;
    claimFlashes.push({ x0: px0, y0: py0, x1: px1, y1: py1, t: 0.55, life: 0.55, r: PALETTE[colorIdx][0], g: PALETTE[colorIdx][1], b: PALETTE[colorIdx][2] });
    if (claimFlashes.length > 8) claimFlashes.shift();
    var ccx = FX + (sx / newCells + 0.5) * CELL, ccy = FY + (sy / newCells + 0.5) * CELL;
    burst(ccx, ccy, PALETTE[colorIdx][0], PALETTE[colorIdx][1], PALETTE[colorIdx][2], Math.min(46, 14 + Math.round(newPct * 1.6)), 260, 3.5);
    // particles along the cut line
    for (var ti = 0; ti < trail.length; ti += 2) burst(trail[ti].x, trail[ti].y, 235, 255, 255, 1, 120, 2.2);
    addShake(Math.min(18, 4 + mega * 2.5));

    var L = I18N[lang];
    var tx = clamp(ccx, FX + 252, FX1 - 252);
    var ty = clamp(ccy, FY + 80, FY1 - 80);
    if (mega >= 2) {
      addText(tx, ty - 34, L.megaClaim.replace('{n}', mega), '#ffe066', 34 + mega * 3, 1.35);
      addText(tx, ty + 4, '+' + fmt(points), '#ffffff', 24, 1.2);
      addText(tx, ty + 30, L.comboText.replace('{m}', cMult.toFixed(2)), '#9ff7ff', 15, 1.1);
      audio.claimMega(mega);
    } else {
      addText(tx, ty - 12, '+' + fmt(points), '#ffffff', 22, 1.0);
      audio.claimSmall();
    }
    if (combo >= 2) audio.comboUp(combo);
    pulseCombo();

    logEvent({
      type: 'claim', kind: kind, cells: newCells, pct: +newPct.toFixed(2), totalPct: +totalPct.toFixed(2),
      mult: mega, combo: combo, comboMult: cMult, points: points, score: score,
      cutLen: Math.round(player.trailLen), box: [bx0, by0, bx1, by1],
      from: { x: Math.round(trail[0].x), y: Math.round(trail[0].y) },
      to: { x: Math.round(hx), y: Math.round(hy) }
    });

    returnToRail();

    if (totalPct >= CFG.THRESHOLD_PCT && clearTimer <= 0) {
      clearTimer = CFG.CLEAR_DELAY;
      showBanner(L.thresholdText, L.stageClearText, 1.2);
      addFlash(0.5, 180, 255, 240);
      addShake(16);
      logEvent({ type: 'threshold', pct: +totalPct.toFixed(2) });
    }
  }

  /* ===================================================================== hurt / death */
  function hurtPlayer(cause) {
    if (state !== 'playing') return false;
    if (flags.invincible || player.invuln > 0 || player.mode === 'dead' || clearTimer > 0) return false;
    lives = Math.max(0, lives - 1);
    var wasDraw = player.mode === 'draw';
    var respawnS = wasDraw ? player.startS : player.railS;
    var hx = player.x, hy = player.y;
    if (wasDraw) {
      var t = player.trail;
      for (var i = 0; i < t.length; i += 3) burst(t[i].x, t[i].y, 255, 90, 120, 1, 140, 2.6);
    }
    player.mode = 'dead';
    player.deathT = CFG.DEATH_TIME;
    player.respawnS = respawnS;
    player.trail = [];
    player.trailLen = 0;
    player.invuln = 0;
    player.fast = false;
    combo = 0;
    logEvent({ type: 'playerHit', cause: cause, lives: lives, x: Math.round(hx), y: Math.round(hy), mode: wasDraw ? 'draw' : 'rail' });
    burst(hx, hy, 255, 70, 100, 30, 260, 4);
    addShake(14);
    addFlash(0.62, 255, 40, 70);
    showBanner(I18N[lang].lifeLost, '', 1.0);
    audio.playerHit();
    if (lives <= 0) audio.playerDie();
    persist();
    hudCache.force = true;
    updateHud();
    return true;
  }

  function deathTick(dt) {
    player.deathT -= dt;
    if (player.deathT > 0) return;
    if (lives <= 0) { endRun(); return; }
    player.mode = 'rail';
    player.railS = player.respawnS;
    railPos(player.railS, player);
    player.invuln = CFG.RESPAWN_INVULN;
    // wipe bullets around the respawn point
    for (var i = bullets.length - 1; i >= 0; i--) {
      if (hypot(bullets[i].x - player.x, bullets[i].y - player.y) < 150) bullets.splice(i, 1);
    }
    showBanner(I18N[lang].ready, '', 0.7);
    logEvent({ type: 'respawn', s: Math.round(player.railS), invuln: CFG.RESPAWN_INVULN });
    burst(player.x, player.y, 95, 243, 255, 18, 180, 3);
  }

  /* ===================================================================== boss */
  function bossBlocked(x, y, rc) {
    if (x - rc < FX || x + rc > FX1 || y - rc < FY || y + rc > FY1) return true;
    if (cellAt(x, y) === 1) return true;
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      if (cellAt(x + Math.cos(a) * rc, y + Math.sin(a) * rc) === 1) return true;
    }
    return false;
  }

  function placeBossInOpen() {
    var rc = boss.coreR + boss.formR + 3;
    for (var x = FX1 - rc - 12; x >= FX + rc + 12; x -= 12) {
      for (var y = FY + rc + 14; y <= FY1 - rc - 14; y += 12) {
        if (!bossBlocked(x, y, rc)) {
          boss.x = x; boss.y = y;
          updateCorePositions();
          return true;
        }
      }
    }
    return false;
  }

  function updateBoss(dt) {
    var rc = boss.coreR + boss.formR + 3;
    if (!flags.bossFrozen) {
      boss.jitterT -= dt;
      if (boss.jitterT <= 0) {
        boss.jitterT = rand(cfg.jitterMin, cfg.jitterMax);
        var ang = Math.atan2(boss.vy, boss.vx) + rand(-0.85, 0.85);
        var sp = cfg.speed * rand(0.86, 1.12);
        boss.vx = Math.cos(ang) * sp; boss.vy = Math.sin(ang) * sp;
      }
      var moved = false;
      var nx = boss.x + boss.vx * dt;
      if (bossBlocked(nx, boss.y, rc)) boss.vx = -boss.vx; else { boss.x = nx; moved = true; }
      var ny = boss.y + boss.vy * dt;
      if (bossBlocked(boss.x, ny, rc)) boss.vy = -boss.vy; else { boss.y = ny; moved = true; }
      if (!moved) {
        // stuck: pick a free direction
        for (var k = 0; k < 12; k++) {
          var a2 = rand(0, TAU);
          if (!bossBlocked(boss.x + Math.cos(a2) * 14, boss.y + Math.sin(a2) * 14, rc)) {
            boss.vx = Math.cos(a2) * cfg.speed; boss.vy = Math.sin(a2) * cfg.speed;
            break;
          }
        }
      }
      boss.rot += cfg.formSpin * dt;
    }
    updateCorePositions();

    if (!flags.noVolley && !flags.bossFrozen) {
      boss.volleyT -= dt;
      if (boss.volleyT <= 0) {
        boss.volleyT = cfg.volleyInterval;
        fireVolley();
      }
    }
  }

  function spawnBullet(x, y, ang, sp) {
    if (bullets.length >= 160) return;
    bullets.push({ x: x, y: y, px: x, py: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: CFG.BULLET_R });
  }

  function fireVolley() {
    if (bullets.length >= 150) return;
    var before = bullets.length;
    boss.volleys++;
    var c0 = boss.cores[0];
    var tx = player.x, ty = player.y;
    var base = Math.atan2(ty - c0.y, tx - c0.x);
    var ring = (boss.volleys % cfg.ringEvery === 0);
    var i, j, a;
    if (ring) {
      var rn = cfg.ringCount;
      for (i = 0; i < rn; i++) spawnBullet(c0.x, c0.y, i / rn * TAU + boss.rot, cfg.bulletSpeed * 0.85);
      for (j = 1; j < boss.cores.length; j++) {
        var ck = boss.cores[j];
        for (i = 0; i < 8; i++) spawnBullet(ck.x, ck.y, i / 8 * TAU - boss.rot, cfg.bulletSpeed * 0.75);
      }
    } else {
      var n = cfg.fanCount;
      for (i = 0; i < n; i++) spawnBullet(c0.x, c0.y, base + (i - (n - 1) / 2) * cfg.fanStep, cfg.bulletSpeed);
      for (j = 1; j < boss.cores.length; j++) {
        var cj = boss.cores[j];
        var bj = Math.atan2(ty - cj.y, tx - cj.x);
        for (a = -1; a <= 1; a++) spawnBullet(cj.x, cj.y, bj + a * 0.22, cfg.bulletSpeed * 0.9);
      }
    }
    logEvent({ type: 'volley', ring: ring, cores: boss.cores.length, fan: ring ? cfg.ringCount : cfg.fanCount, count: bullets.length - before, alive: bullets.length });
    audio.bulletShot();
  }

  function updateBullets(dt) {
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.px = b.x; b.py = b.y;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < FX || b.x > FX1 || b.y < FY || b.y > FY1 || cellAt(b.x, b.y) === 1) {
        burst(b.x, b.y, 255, 120, 190, 3, 70, 2);
        bullets.splice(i, 1);
        continue;
      }
      if (player.mode === 'draw') {
        if (distPointToTrail(b.x, b.y) < b.r + CFG.TRAIL_R) {
          burst(b.x, b.y, 255, 90, 150, 12, 180, 3);
          bullets.splice(i, 1);
          hurtPlayer('bullet');
          continue;
        }
        if (hypot(b.x - player.x, b.y - player.y) < b.r + CFG.PLAYER_R) {
          burst(b.x, b.y, 255, 90, 150, 12, 180, 3);
          bullets.splice(i, 1);
          hurtPlayer('bullet');
          continue;
        }
      }
    }
  }

  /* ===================================================================== sparks */
  function updateSparks(dt) {
    if (flags.noSparks) return;
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      sp.s = wrapS(sp.s + sp.dir * sp.speed * dt);
      var p = railPos(sp.s, tmpRail);
      sp.x = p.x; sp.y = p.y;
      sp.phase += dt * 9;
      if (state !== 'playing') continue;
      if (hypot(sp.x - player.x, sp.y - player.y) < CFG.SPARK_PLAYER) {
        hurtPlayer('spark');
        continue;
      }
      if (player.mode === 'draw' && distPointToTrail(sp.x, sp.y) < CFG.SPARK_HIT) {
        hurtPlayer('spark');
      }
    }
  }
  var tmpRail = {};

  /* ===================================================================== update */
  function update(dt) {
    animT += dt;
    gameTime += dt;
    if (denyCool > 0) denyCool = Math.max(0, denyCool - dt);

    if (clearTimer > 0) {
      clearTimer -= dt;
      updateFx(dt);
      if (clearTimer <= 0) stageClear();
      return;
    }
    if (state !== 'playing') { updateFx(dt); return; }

    stageTime += dt;
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);

    // 1. player movement
    if (player.mode === 'rail') railTick(dt);
    else if (player.mode === 'draw') drawTick(dt);
    else if (player.mode === 'dead') deathTick(dt);
    if (state !== 'playing') { updateFx(dt); return; }

    // 2. world
    updateBoss(dt);
    updateSparks(dt);
    updateBullets(dt);
    if (state !== 'playing') { updateFx(dt); return; }

    // 3. line threats (core / spark; bullets are handled in updateBullets)
    if (player.mode === 'draw') {
      if (trailHitsCore()) { hurtPlayer('core'); }
      else if (trailHitsSpark()) { hurtPlayer('spark'); }
    }
    if (state !== 'playing') { updateFx(dt); return; }

    // 4. close the line?
    if (player.mode === 'draw') {
      var kind = closeKindCheck();
      if (kind) closeClaim(kind);
    }

    updateFx(dt);
    updateHud();
  }

  function updateIdle(dt) {
    animT += dt;
    if (state === 'start') {
      var cx = FX + FW / 2, cy = FY + FH / 2;
      for (var i = 0; i < boss.cores.length; i++) {
        var c = boss.cores[i];
        c.x = cx + Math.cos(animT * 0.55 + i * 2.1) * FW * 0.2;
        c.y = cy + Math.sin(animT * 0.8 + i * 1.3) * FH * 0.2;
      }
      for (var j = 0; j < sparks.length; j++) sparks[j].s = wrapS(sparks[j].s + sparks[j].dir * 70 * dt);
      updateSparkPos();
    }
    updateFx(dt);
  }

  function updateFx(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 46);
    if (flash.a > 0) flash.a = Math.max(0, flash.a - dt * 1.9);
    if (banner.t < banner.life) banner.t += dt;
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= (1 - 2.2 * dt); p.vy *= (1 - 2.2 * dt);
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (var j = texts.length - 1; j >= 0; j--) {
      texts[j].t += dt;
      if (texts[j].t >= texts[j].life) texts.splice(j, 1);
    }
    for (var k = claimFlashes.length - 1; k >= 0; k--) {
      claimFlashes[k].t -= dt;
      if (claimFlashes[k].t <= 0) claimFlashes.splice(k, 1);
    }
  }

  /* ===================================================================== render */
  var bgDots = (function () {
    var a = [], s = 0x2F6E2B1;
    for (var i = 0; i < 70; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      a.push({ x: (s >>> 8) % W, y: (s >>> 20) % H, r: 0.6 + ((s >>> 3) % 10) / 9, p: ((s >>> 12) % 100) / 100 });
    }
    return a;
  })();
  var FONT = '"Segoe UI", system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", Arial, sans-serif';
  var fieldSheen = null;

  function drawTrail(t) {
    var tr = player.trail;
    if (!tr.length) return;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tr[0].x, tr[0].y);
    for (var i = 1; i < tr.length; i++) ctx.lineTo(tr[i].x, tr[i].y);
    ctx.lineTo(player.x, player.y);
    ctx.shadowColor = 'rgba(95,243,255,.95)'; ctx.shadowBlur = 14;
    ctx.strokeStyle = player.fast ? 'rgba(255,220,120,.72)' : 'rgba(95,243,255,.62)';
    ctx.lineWidth = 5; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(235,255,255,.98)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawBullets() {
    ctx.save();
    ctx.lineCap = 'round';
    var i, b;
    // pass 1: soft glow (no canvas shadow — cheap on software renderers)
    for (i = 0; i < bullets.length; i++) {
      b = bullets[i];
      ctx.strokeStyle = 'rgba(255,90,170,.42)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.fillStyle = 'rgba(255,79,168,.34)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.1, 0, TAU); ctx.fill();
    }
    // pass 2: bright core
    for (i = 0; i < bullets.length; i++) {
      b = bullets[i];
      ctx.strokeStyle = 'rgba(255,185,225,.7)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.04, b.y - b.vy * 0.04); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.fillStyle = '#ffe8f6';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawCores(t) {
    for (var i = 0; i < boss.cores.length; i++) {
      var c = boss.cores[i];
      var rot = boss.rot * (i % 2 ? -1 : 1) + i * 0.8;
      ctx.save();
      ctx.translate(c.x, c.y);
      var rg = ctx.createRadialGradient(0, 0, 2, 0, 0, c.r * 2.7);
      rg.addColorStop(0, 'rgba(255,95,224,.42)'); rg.addColorStop(1, 'rgba(255,95,224,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, c.r * 2.7, 0, TAU); ctx.fill();
      var pr = c.r * 1.3 + Math.sin(t * 6 + i * 1.3) * 2.5;
      ctx.strokeStyle = 'rgba(255,150,240,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.stroke();
      ctx.rotate(rot);
      ctx.shadowColor = '#ff4fd0'; ctx.shadowBlur = 18;
      ctx.strokeStyle = '#ff7be6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -c.r); ctx.lineTo(c.r, 0); ctx.lineTo(0, c.r); ctx.lineTo(-c.r, 0); ctx.closePath(); ctx.stroke();
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = 'rgba(255,222,250,.85)'; ctx.lineWidth = 1.6;
      var r2 = c.r * 0.62;
      ctx.beginPath(); ctx.moveTo(0, -r2); ctx.lineTo(r2, 0); ctx.lineTo(0, r2); ctx.lineTo(-r2, 0); ctx.closePath(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, c.r * 0.24, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawSparks(t) {
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      ctx.save();
      // soft halo
      var hg = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, 26);
      hg.addColorStop(0, 'rgba(255,214,90,.45)'); hg.addColorStop(1, 'rgba(255,214,90,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(sp.x, sp.y, 26, 0, TAU); ctx.fill();
      for (var k = 0; k < 2; k++) {
        ctx.beginPath();
        var a = Math.random() * TAU;
        ctx.moveTo(sp.x + Math.cos(a) * 4, sp.y + Math.sin(a) * 4);
        for (var j = 1; j <= 5; j++) {
          var ang = a + j * 0.72 + (Math.random() - 0.5) * 1.1;
          var rad = 4 + Math.random() * 10;
          ctx.lineTo(sp.x + Math.cos(ang) * rad, sp.y + Math.sin(ang) * rad);
        }
        ctx.strokeStyle = k ? 'rgba(255,245,180,.95)' : 'rgba(255,204,77,.4)';
        ctx.lineWidth = k ? 1.8 : 5;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(sp.x, sp.y, 3.2, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawRail() {
    ctx.save();
    ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(18,20,66,.96)'; ctx.lineWidth = 16; ctx.strokeRect(FX, FY, FW, FH);
    ctx.strokeStyle = 'rgba(84,112,224,.4)'; ctx.lineWidth = 1;
    ctx.strokeRect(FX - 8.5, FY - 8.5, FW + 17, FH + 17);
    ctx.strokeRect(FX + 8.5, FY + 8.5, FW - 17, FH - 17);
    ctx.strokeStyle = 'rgba(124,94,236,.62)'; ctx.lineWidth = 5; ctx.stroke(railBlockedPath);
    ctx.shadowColor = 'rgba(95,243,255,.95)'; ctx.shadowBlur = 12;
    ctx.strokeStyle = '#35e0ff'; ctx.lineWidth = 5; ctx.stroke(railOpenPath);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(236,255,255,.92)'; ctx.lineWidth = 1.5; ctx.stroke(railOpenPath);
    ctx.restore();
  }

  function drawPlayer(t) {
    var blink = player.invuln > 0 && (Math.floor(t * 16) % 2 === 0);
    ctx.save();
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.translate(player.x, player.y);
    if (player.mode === 'rail') {
      ctx.rotate(Math.PI / 4);
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 16;
      ctx.fillStyle = '#eaffff';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeStyle = '#2fd8ff'; ctx.lineWidth = 2.4;
      ctx.strokeRect(-7, -7, 14, 14);
    } else {
      ctx.rotate(Math.atan2(player.dirY, player.dirX));
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#eaffff';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, 7); ctx.lineTo(-3, 0); ctx.lineTo(-7, -7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2fd8ff'; ctx.lineWidth = 2; ctx.stroke();
      if (player.fast) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,204,77,.85)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -4); ctx.lineTo(-22, -4);
        ctx.moveTo(-12, 4); ctx.lineTo(-22, 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFx() {
    ctx.save();
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = Math.max(0, Math.min(1, p.life / 0.45));
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')';
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (var j = 0; j < texts.length; j++) {
      var tx = texts[j];
      var u = tx.t / tx.life;
      var al = u < 0.12 ? u / 0.12 : (u > 0.7 ? Math.max(0, (1 - u) / 0.3) : 1);
      var sc = 1 + 0.22 * Math.max(0, 1 - u * 7);
      ctx.globalAlpha = Math.max(0, Math.min(1, al));
      ctx.font = '900 ' + Math.round(tx.size * sc) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(4,3,22,.85)';
      ctx.strokeText(tx.text, tx.x, tx.y - 34 * u);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y - 34 * u);
    }
    ctx.restore();
  }

  function drawBanner() {
    if (!banner || banner.t >= banner.life) return;
    var u = banner.t / banner.life;
    var a = u < 0.12 ? u / 0.12 : (u > 0.78 ? Math.max(0, (1 - u) / 0.22) : 1);
    var sc = 1 + 0.14 * Math.max(0, 1 - u * 9);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(4,3,20,.55)';
    var bh = banner.sub ? 86 : 54;
    ctx.fillRect(0, H * 0.4 - bh / 2, W, bh);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.round(46 * sc) + 'px ' + FONT;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,4,24,.9)';
    ctx.strokeText(banner.text, W / 2, H * 0.4 - (banner.sub ? 8 : 0));
    ctx.shadowColor = 'rgba(95,243,255,.9)'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#eafcff';
    ctx.fillText(banner.text, W / 2, H * 0.4 - (banner.sub ? 8 : 0));
    ctx.shadowBlur = 0;
    if (banner.sub) {
      ctx.font = '800 17px ' + FONT;
      ctx.fillStyle = '#ffd86b';
      ctx.fillText(banner.sub, W / 2, H * 0.4 + 30);
    }
    ctx.restore();
  }

  function drawOverlays(t) {
    if (flash.a > 0) {
      ctx.fillStyle = 'rgba(' + flash.r + ',' + flash.g + ',' + flash.b + ',' + (flash.a * 0.55).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (state === 'playing' && lives === 1 && player.mode !== 'dead') {
      var p = 0.22 + 0.16 * Math.sin(t * 6);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,60,100,' + p.toFixed(3) + ')';
      ctx.lineWidth = 18;
      ctx.shadowColor = 'rgba(255,50,90,.8)'; ctx.shadowBlur = 26;
      ctx.strokeRect(9, 9, W - 18, H - 18);
      ctx.restore();
    }
  }

  function render(t) {
    var sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    var sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    ctx.setTransform(1, 0, 0, 1, sx, sy);
    ctx.globalAlpha = 1;

    // background
    var g = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.5, 640);
    g.addColorStop(0, '#0d0b36'); g.addColorStop(0.55, '#070520'); g.addColorStop(1, '#03020f');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (var i = 0; i < bgDots.length; i++) {
      var d = bgDots[i];
      var tw = 0.22 + 0.34 * (0.5 + 0.5 * Math.sin(t * 1.4 + d.p * 6.28));
      ctx.fillStyle = 'rgba(140,190,255,' + tw.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
    }

    // field (clipped)
    ctx.save();
    ctx.beginPath(); ctx.rect(FX, FY, FW, FH); ctx.clip();
    ctx.drawImage(gridCanvas, FX, FY);
    if (claimedCells > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(claimCanvas, FX, FY, FW, FH);
      ctx.imageSmoothingEnabled = true;
      if (!fieldSheen) {
        fieldSheen = ctx.createLinearGradient(0, FY, 0, FY1);
        fieldSheen.addColorStop(0, 'rgba(255,255,255,.10)');
        fieldSheen.addColorStop(.25, 'rgba(255,255,255,0)');
        fieldSheen.addColorStop(.82, 'rgba(0,0,0,0)');
        fieldSheen.addColorStop(1, 'rgba(0,0,0,.28)');
      }
      ctx.fillStyle = fieldSheen; ctx.fillRect(FX, FY, FW, FH);
      // faint scanning band over the claimed territory
      var sy2 = FY + ((t * 46) % (FH + 80)) - 40;
      var band = ctx.createLinearGradient(0, sy2, 0, sy2 + 60);
      band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.5, 'rgba(255,255,255,.055)'); band.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = band; ctx.fillRect(FX, sy2, FW, 60);
    }
    for (var cf = 0; cf < claimFlashes.length; cf++) {
      var f = claimFlashes[cf];
      var fa = Math.max(0, f.t / f.life);
      ctx.fillStyle = 'rgba(' + f.r + ',' + f.g + ',' + f.b + ',' + (fa * 0.26).toFixed(3) + ')';
      ctx.fillRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
      ctx.fillStyle = 'rgba(255,255,255,' + (fa * fa * 0.22).toFixed(3) + ')';
      ctx.fillRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
    }
    if (claimedCells > 0) {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(110,240,255,.95)'; ctx.shadowBlur = 12;
      ctx.strokeStyle = 'rgba(150,250,255,.95)'; ctx.lineWidth = 2.5;
      ctx.stroke(boundaryPath);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.82)'; ctx.lineWidth = 1;
      ctx.stroke(boundaryPath);
    }
    if (player.mode === 'draw') drawTrail(t);
    drawBullets();
    drawCores(t);
    ctx.restore();

    drawRail();
    drawSparks(t);
    if (player.mode === 'rail' || player.mode === 'draw') drawPlayer(t);
    drawFx();
    drawBanner();
    drawOverlays(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ===================================================================== HUD / DOM */
  var hudCache = { force: true, stage: '', score: '', claim: '', cm: '', lives: -1, cores: '', sparks: '', hot: null };

  function updateHud() {
    if (!player) return;
    var s;
    s = String(stage);
    if (hudCache.stage !== s) { $('hud-stage').textContent = s; hudCache.stage = s; }
    s = fmt(score);
    if (hudCache.score !== s) { $('hud-score').textContent = s; hudCache.score = s; }
    var pct = claimPct();
    s = pct.toFixed(1) + '%';
    if (hudCache.claim !== s) {
      $('hud-claim').textContent = s;
      hudCache.claim = s;
      var bar = $('hud-progress');
      bar.style.width = Math.min(100, pct).toFixed(1) + '%';
      bar.classList.toggle('goal-met', pct >= CFG.THRESHOLD_PCT);
    }
    var cm = comboFor(Math.max(1, combo));
    s = '×' + cm.toFixed(2);
    if (hudCache.cm !== s) { $('hud-combo-mult').textContent = s; hudCache.cm = s; }
    var hot = combo >= 3;
    if (hudCache.hot !== hot) { $('hud-combo').classList.toggle('hot', hot); hudCache.hot = hot; }
    var off = CFG.LIVES_START - lives;
    if (hudCache.lives !== off) {
      var ips = document.querySelectorAll('#hud-lives i');
      for (var i = 0; i < ips.length; i++) { ips[i].classList.toggle('on', i < lives); ips[i].classList.toggle('off', i >= lives); }
      hudCache.lives = off;
    }
    s = String(cfg ? cfg.cores : 1);
    if (hudCache.cores !== s) { $('hud-cores').textContent = s; hudCache.cores = s; }
    s = String(sparks.length);
    if (hudCache.sparks !== s) { $('hud-sparks').textContent = s; hudCache.sparks = s; }
  }

  function pulseCombo() {
    var el = $('hud-combo');
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }

  function showScreen(name) {
    var names = ['start', 'pause', 'clear', 'over'];
    for (var i = 0; i < names.length; i++) {
      var el = $('screen-' + names[i]);
      if (el) el.classList.toggle('hidden', names[i] !== name);
    }
    document.body.dataset.state = state;
    var inGame = state === 'playing' || state === 'paused';
    $('hud').classList.toggle('hidden', state === 'start');
    $('btn-pause').hidden = !inGame;
    $('btn-pause').classList.toggle('is-paused', state === 'paused');
    hudCache.force = true;
    updateHud();
  }

  function refreshDom() {
    var L = I18N[lang];
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      if (L[k] !== undefined) nodes[i].textContent = L[k];
    }
    document.title = L.pageTitle;
    document.documentElement.lang = lang;
    $('btn-lang').textContent = L.langLabel;
    $('btn-lang').setAttribute('aria-label', L.ariaLang);
    $('btn-pause').setAttribute('aria-label', L.ariaPause);
    $('btn-pause').title = L.ariaPause;
    $('btn-mute').setAttribute('aria-label', save.muted ? L.ariaUnmute : L.ariaMute);
    $('btn-mute').setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    $('start-best').textContent = fmt(save.bestScore || 0);
    $('start-best-stage').textContent = String(save.bestStage || 0);
    $('start-best-claim').textContent = (+(save.bestClaim || 0)).toFixed(1) + '%';
    $('over-best').textContent = fmt(save.bestScore || 0);
    $('clear-title').textContent = L.clearTitle.replace('{n}', stage);
    $('over-note').textContent = L.overNote.replace('{n}', stage);
    $('pad').setAttribute('aria-label', L.padAria);
    canvas.setAttribute('aria-label', L.canvasAria);
    hudCache.force = true;
    updateHud();
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ko';
    save.lang = lang;
    persist();
    refreshDom();
  }

  function toggleMute() {
    save.muted = !save.muted;
    audio.setMuted(save.muted);
    persist();
    refreshDom();
    if (!save.muted) audio.click();
  }

  function fitStage() {
    var st = $('stage');
    var w = st.clientWidth || 960;
    var u = Math.max(9.5, Math.min(16, w / 60));
    st.style.fontSize = u.toFixed(2) + 'px';
    st.classList.toggle('compact', w < 640);
  }

  /* ===================================================================== touch controls */
  function resetTouchState() {
    input.touch.dx = 0; input.touch.dy = 0; input.touch.fast = false; input.touch.pid = null;
    input.drag.id = null; input.drag.dx = 0; input.drag.dy = 0;
    var pad = $('pad'), knob = $('pad-knob');
    if (pad) pad.classList.remove('active');
    if (knob) knob.style.transform = '';
    var fast = $('btn-fast');
    if (fast) fast.classList.remove('active');
  }

  function updatePadFromEvent(e) {
    var r = padEl.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var rad = r.width * 0.34;
    var dx = (e.clientX - cx) / rad, dy = (e.clientY - cy) / rad;
    var mag = Math.sqrt(dx * dx + dy * dy);
    if (mag > 1) { dx /= mag; dy /= mag; mag = 1; }
    if (mag < 0.2) { dx = 0; dy = 0; }
    input.touch.dx = dx; input.touch.dy = dy;
    knobEl.style.transform = 'translate(' + (dx * r.width * 0.3).toFixed(1) + 'px,' + (dy * r.width * 0.3).toFixed(1) + 'px)';
  }

  var padEl = null, knobEl = null;

  function bindHoldButton(el, onDown, onUp) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      audio.resume();
      el.classList.add('active');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      onDown(e);
    });
    function up() { el.classList.remove('active'); onUp(); }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function bindUi() {
    padEl = $('pad');
    knobEl = $('pad-knob');

    $('btn-play').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); newGame(); });
    $('btn-newgame').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); newGame(); });
    $('btn-resume').addEventListener('click', function (e) { e.currentTarget.blur(); resume(); });
    $('btn-restart-stage').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); restartStage(); });
    $('btn-quit').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-next').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); nextStage(); });
    $('btn-clear-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-over-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-lang').addEventListener('click', function (e) { e.currentTarget.blur(); setLang(lang === 'ko' ? 'en' : 'ko'); });
    $('btn-mute').addEventListener('click', function (e) { e.currentTarget.blur(); toggleMute(); });
    $('btn-pause').addEventListener('click', function (e) {
      e.currentTarget.blur();
      if (state === 'playing') pause(); else if (state === 'paused') resume();
    });

    // virtual pad
    padEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      audio.resume();
      input.touch.pid = e.pointerId;
      padEl.classList.add('active');
      try { padEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      updatePadFromEvent(e);
    });
    padEl.addEventListener('pointermove', function (e) {
      if (input.touch.pid !== e.pointerId) return;
      e.preventDefault();
      updatePadFromEvent(e);
    });
    function padEnd(e) {
      if (input.touch.pid !== e.pointerId) return;
      input.touch.pid = null; input.touch.dx = 0; input.touch.dy = 0;
      padEl.classList.remove('active');
      knobEl.style.transform = '';
    }
    padEl.addEventListener('pointerup', padEnd);
    padEl.addEventListener('pointercancel', padEnd);
    padEl.addEventListener('lostpointercapture', padEnd);
    padEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    bindHoldButton($('btn-fast'), function () { input.touch.fast = true; }, function () { input.touch.fast = false; });

    // drag anywhere on the field = floating joystick (touch & mouse)
    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing') return;
      if (input.drag.id !== null) return;
      audio.resume();
      input.drag.id = e.pointerId;
      input.drag.ox = e.clientX; input.drag.oy = e.clientY;
      input.drag.dx = 0; input.drag.dy = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (input.drag.id !== e.pointerId) return;
      var dx = e.clientX - input.drag.ox, dy = e.clientY - input.drag.oy;
      var m = Math.sqrt(dx * dx + dy * dy);
      if (m < 10) { input.drag.dx = 0; input.drag.dy = 0; return; }
      var k = Math.min(1, m / 46);
      input.drag.dx = dx / m * k; input.drag.dy = dy / m * k;
    });
    function dragEnd(e) {
      if (input.drag.id !== e.pointerId) return;
      input.drag.id = null; input.drag.dx = 0; input.drag.dy = 0;
    }
    canvas.addEventListener('pointerup', dragEnd);
    canvas.addEventListener('pointercancel', dragEnd);
    canvas.addEventListener('lostpointercapture', dragEnd);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', function (e) {
      var k = e.code;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Space') e.preventDefault();
      input.keys[k] = true;
      if (e.repeat) return;
      if (k === 'Enter' || k === 'NumpadEnter') {
        if (state === 'start') { newGame(); return; }
        if (state === 'over') { newGame(); return; }
        if (state === 'clear') { nextStage(); return; }
        if (state === 'paused') { resume(); return; }
        return;
      }
      if (k === 'KeyP' || k === 'Escape') {
        if (state === 'playing') pause(); else if (state === 'paused') resume();
        return;
      }
      if (k === 'KeyM') { toggleMute(); return; }
    });
    window.addEventListener('keyup', function (e) { input.keys[e.code] = false; });
    window.addEventListener('blur', function () {
      input.keys = {};
      resetTouchState();
      if (state === 'playing' && !flags.frozen) pause();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'playing') pause();
    });
    window.addEventListener('resize', fitStage);
  }

  /* ===================================================================== main loop */
  var lastT = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0.0001, (now - lastT) / 1000));
    lastT = now;
    if (!flags.frozen) {
      if (state === 'playing') update(dt);
      else updateIdle(dt);
    }
    render(animT);
    window.requestAnimationFrame(frame);
  }

  /* ===================================================================== debug / test API */
  function snapPlayer() {
    return {
      mode: player.mode, x: player.x, y: player.y, railS: player.railS, invuln: player.invuln,
      fast: player.fast, trailLen: player.trailLen, trailCount: player.trail.length,
      startS: player.startS, deathT: player.deathT, respawnS: player.respawnS, dirX: player.dirX, dirY: player.dirY
    };
  }

  var api = { version: VERSION, CFG: CFG, FIELD: FIELD, GRID: { cell: CELL, gw: GW, gh: GH, total: TOTAL }, THRESHOLD_PCT: CFG.THRESHOLD_PCT };
  Object.defineProperties(api, {
    state: { get: function () { return state; } },
    stage: { get: function () { return stage; } },
    score: { get: function () { return Math.round(score); } },
    lives: { get: function () { return lives; } },
    combo: { get: function () { return combo; } },
    comboMult: { get: function () { return comboFor(Math.max(1, combo)); } },
    claimPct: { get: function () { return claimPct(); } },
    claimedCells: { get: function () { return claimedCells; } },
    totalCells: { get: function () { return TOTAL; } },
    maxMega: { get: function () { return maxMega; } },
    claimCount: { get: function () { return claimCount; } },
    stageTime: { get: function () { return stageTime; } },
    gameTime: { get: function () { return gameTime; } },
    clearTimer: { get: function () { return clearTimer; } },
    stageCfgCur: { get: function () { return JSON.parse(JSON.stringify(cfg)); } },
    player: { get: function () { return snapPlayer(); } },
    cores: { get: function () { return boss.cores.map(function (c) { return { x: c.x, y: c.y, r: c.r }; }); } },
    coreCount: { get: function () { return boss.cores.length; } },
    bossAnchor: { get: function () { return { x: boss.x, y: boss.y, vx: boss.vx, vy: boss.vy }; } },
    bullets: { get: function () { return bullets.map(function (b) { return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r }; }); } },
    bulletCount: { get: function () { return bullets.length; } },
    sparks: { get: function () { return sparks.map(function (s) { return { s: s.s, x: s.x, y: s.y, dir: s.dir, speed: s.speed }; }); } },
    sparkCount: { get: function () { return sparks.length; } },
    trail: { get: function () { return player.trail.map(function (p) { return { x: p.x, y: p.y }; }); } },
    railLength: { get: function () { return PERIM; } },
    events: { get: function () { return events.slice(); } },
    save: { get: function () { return JSON.parse(JSON.stringify(save)); } },
    lang: { get: function () { return lang; } },
    invincible: { get: function () { return flags.invincible; } },
    frozen: { get: function () { return flags.frozen; } },
    audioState: { get: function () { return { ctx: audio.ctx ? audio.ctx.state : 'none', music: audio.musicOn, muted: audio.muted, bpm: audio.bpm }; } }
  });

  api.debug = {
    freeze: function (b) { flags.frozen = !!b; if (!b) lastT = performance.now(); },
    newGame: function () { newGame(); },
    startStage: function (n) { setupStage(n); state = 'playing'; showScreen(null); },
    nextStage: function () { nextStage(); },
    restartStage: function () { if (state === 'paused') restartStage(); },
    toMenu: function () { toMenu(); },
    pause: function () { pause(); },
    resume: function () { resume(); },
    endRun: function () { if (state === 'playing') endRun(); },
    simulate: function (sec) {
      var dt = 1 / 60;
      var n = Math.max(1, Math.round(sec / dt));
      for (var i = 0; i < n; i++) {
        if (state === 'playing') update(dt); else updateIdle(dt);
      }
      render(animT);
    },
    step: function (dt) { dt = dt || 1 / 60; if (state === 'playing') update(dt); else updateIdle(dt); },
    render: function () { render(animT); },
    setInvincible: function (b) { flags.invincible = !!b; },
    setInvuln: function (n) { player.invuln = n || 0; },
    setSeed: function (n) { seedRng(n); },
    clearEvents: function () { events.length = 0; },
    setInput: function (dx, dy, fast) { input.override = { dx: dx || 0, dy: dy || 0, fast: !!fast }; },
    clearInput: function () { input.override = null; },
    setBossFrozen: function (b) { flags.bossFrozen = !!b; },
    setNoVolley: function (b) { flags.noVolley = !!b; },
    setNoSparks: function (b) { flags.noSparks = !!b; },
    setCore: function (x, y, vx, vy) {
      boss.x = x; boss.y = y;
      if (vx !== undefined) boss.vx = vx;
      if (vy !== undefined) boss.vy = vy;
      updateCorePositions();
      return api.cores;
    },
    clearBullets: function () { bullets.length = 0; },
    spawnBullet: function (x, y, ang, speed) { spawnBullet(x, y, ang, speed === undefined ? 200 : speed); return bullets.length; },
    clearSparks: function () { sparks = []; hudCache.force = true; },
    addSpark: function (s, dir, speed) {
      sparks.push({ s: wrapS(s), dir: dir === undefined ? 1 : dir, speed: speed || 0, x: 0, y: 0, phase: 0 });
      updateSparkPos();
      return sparks.length;
    },
    setPlayerRail: function (s) {
      player.mode = 'rail';
      player.railS = wrapS(s);
      railPos(player.railS, player);
      player.trail = []; player.trailLen = 0;
      return snapPlayer();
    },
    launch: function (s, dx, dy) {
      player.mode = 'rail';
      player.railS = wrapS(s);
      railPos(player.railS, player);
      launchDraw({ dx: dx || 0, dy: dy || 1 });
      return snapPlayer();
    },
    setLives: function (n) { lives = clamp(Math.round(n), 0, CFG.LIVES_START); hudCache.force = true; updateHud(); },
    setScore: function (n) { score = n; hudCache.force = true; updateHud(); },
    setCombo: function (n) { combo = Math.max(0, n | 0); hudCache.force = true; updateHud(); },
    hurt: function (cause) { player.invuln = 0; return hurtPlayer(cause || 'debug'); },
    killPlayer: function () { player.invuln = 0; lives = 1; return hurtPlayer('debug'); },
    forceClaim: function (pct) {
      var target = clamp(pct, 0, 99) / 100 * TOTAL;
      var newList = [];
      var col = 0;
      while (claimedCells < target && col < GW) {
        for (var cy = 0; cy < GH; cy++) {
          var idx = cy * GW + col;
          if (cellState[idx] !== 1) { cellState[idx] = 1; newList.push(idx); claimedCells++; }
        }
        col++;
      }
      var colorIdx = claimCount % PALETTE.length;
      for (var i = 0; i < newList.length; i++) cellColor[newList[i]] = colorIdx + 1;
      if (newList.length) updateClaimImage(newList, colorIdx);
      rebuildPaths();
      if (bossBlocked(boss.x, boss.y, boss.coreR + boss.formR + 3)) placeBossInOpen();
      updateCorePositions();
      hudCache.force = true; updateHud();
      render(animT);
      return claimPct();
    },
    cellAt: function (x, y) { return cellAt(x, y); },
    cellAtCell: function (cx, cy) { if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return -1; return cellState[cy * GW + cx]; },
    megaFor: function (pct) { return megaFor(pct); },
    comboFor: function (c) { return comboFor(c); },
    stageCfg: function (n) { return stageCfg(n); },
    distToTrail: function (x, y) { return distPointToTrail(x, y); }
  };
  window.__QIX__ = api;

  /* ===================================================================== boot */
  function boot() {
    fitStage();
    bindUi();
    state = 'start';
    seedRng(0x51A70000 + 7919 + 17);
    setupStage(1);
    events.length = 0;
    banner.t = banner.life;
    showScreen('start');
    refreshDom();
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    document.body.classList.toggle('touch-device', !!isTouch);
    window.requestAnimationFrame(frame);
  }

  boot();
})();
