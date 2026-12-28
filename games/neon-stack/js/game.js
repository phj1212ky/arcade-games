/* NEON TOWER STACK — 네온 타워 쌓기 (v1.0.0)
   Original one-touch neon tower-stacking arcade game.
   Vanilla JS + Canvas 2D + Web Audio API. All art is drawn procedurally;
   no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 840;
  var TAU = Math.PI * 2;
  var SAVE_KEY = 'neonstack.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ tuning
  var BLOCK_H = 44;          // front face height (px)
  var DEPTH_X = 18;          // 2.5D depth skew (x)
  var DEPTH_Y = 14;          // 2.5D depth (y)
  var PITCH = BLOCK_H + DEPTH_Y; // vertical pitch between floors = 58
  var BASE_W = 210;
  var MIN_W = 16;            // narrower than this -> tower collapses
  var MAX_W = 270;
  var EXPAND_STEP = 12;      // +width every 5-perfect surge
  var PERFECT_TOL = 4;       // |center diff| <= 4 px -> PERFECT (tight: sloppy taps always slice)
  var SIDE_PAD = 14;
  var ANCHOR_TOP = 300;      // settled screen y of the top block's front-top edge
  var HUD_H = 96;
  var SPEED_BASE = 250;
  var SPEED_STEP = 14;       // +px/s per floor (steep: 8F = 362, 20F = 530, 30F = 670)
  var SPEED_MAX = 680;
  var WOBBLE_FROM_FLOOR = 20; // from this target floor the block speed wobbles irregularly
  var FEINT_FROM_FLOOR = 30;  // from here the wobble gets stronger (feint bursts)
  var COMBO_STEP = 5;        // every 5 consecutive PERFECT -> NEON SURGE (width +12)
  var GRAVITY = 1500;
  var CAM_EASE = 5.2;
  var ALTITUDE_FULL = 44;    // floors over which the sky morphs from city to deep space
  var ZONES = [0, 12, 26, 42];
  var HUE = [188, 312, 265, 48, 160, 22, 205, 330];

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON TOWER STACK — 네온 타워 쌓기 | 아케이드 HTML5 웹게임',
      metaDesc: '좌우로 움직이는 네온 블록을 한 번의 탭으로 쌓아 올리는 무료 HTML5 킬링타임 게임. PERFECT 타이밍 콤보, 5콤보 폭 확장, 2.5D 네온 타워, 층이 오를수록 빨라지는 속도와 우주 배경.',
      ogTitle: 'NEON TOWER STACK — 네온 타워 쌓기',
      ogDesc: '한 번의 탭, 완벽한 타이밍. 좌우로 움직이는 네온 블록을 쌓아 우주 끝까지! PERFECT 콤보·5콤보 폭 확장 무료 HTML5 게임.',
      canvasLabel: 'NEON TOWER STACK 게임 화면',
      logoSub: '네온 타워 쌓기',
      tagline: '한 번의 탭! 완벽한 타이밍으로 우주 끝까지 쌓아 올려라.',
      how1t: '블록 이동', how1d: '좌우로 흔들리는 네온 블록',
      how2t: '한 번 탭', how2d: '클릭 · 터치 · Space',
      how3t: 'PERFECT!', how3d: '±4px 정렬 → 콤보 · 5콤보 확장',
      feat1: 'PERFECT 콤보', feat2: '5콤보 폭 확장', feat3: '20층 변속 · 30층 훼이크',
      bestFloor: '최고 층', bestScore: '최고 점수', play: '쌓기 시작',
      keysHint: '클릭 / 터치 / Space 쌓기 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터',
      menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      gameOver: 'GAME OVER', newBest: '신기록!', finalFloor: '최종 층', finalScore: '점수', maxCombo: '최고 콤보',
      retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      reasonMiss: '블록이 빗나갔어요!', reasonCollapse: '타워가 무너졌어요!',
      muteLabel: '소리 끄기', muteLabelOn: '소리 켜기', muteTitle: '소리 (M)',
      pauseLabel: '일시정지', pauseTitle: '일시정지 (P)',
      langSwitch: 'English', langAria: 'Switch to English',
      hudFloor: '층', hudScore: '점수',
      bestInline: '최고 {f}층 · {s}점',
      perfectText: 'PERFECT!', surgeText: 'NEON SURGE! 폭 +',
      zoneKicker: 'ZONE {n}', zone1: '사이버 시티', zone2: '네온 그리드', zone3: '궤도', zone4: '딥 스페이스',
      tapHint: '탭 · 클릭 · SPACE 로 쌓기'
    },
    en: {
      docTitle: 'NEON TOWER STACK | Free HTML5 Arcade Game',
      metaDesc: 'A free HTML5 one-tap neon tower-stacking arcade game: tap to stack the sliding block, land PERFECT for combos, grow your block every 5-combo surge, and climb from the cyber city into deep space.',
      ogTitle: 'NEON TOWER STACK',
      ogDesc: 'One tap. Perfect timing. Stack the neon blocks into deep space — PERFECT combos and 5-combo width boosts. Free HTML5 game.',
      canvasLabel: 'NEON TOWER STACK game screen',
      logoSub: 'STACK TO THE STARS',
      tagline: 'One tap. Perfect timing. Stack your neon tower into deep space.',
      how1t: 'MOVING BLOCK', how1d: 'Slides left and right',
      how2t: 'ONE TAP', how2d: 'Click · Touch · Space',
      how3t: 'PERFECT!', how3d: 'Center within ±4px → combo · 5-combo grow',
      feat1: 'PERFECT combo', feat2: '5-combo width boost', feat3: 'Wobble 20F · Feint 30F',
      bestFloor: 'Best floor', bestScore: 'Best score', play: 'START STACKING',
      keysHint: 'Click / tap / Space to stack · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'Take a short breather…', resume: 'RESUME', restart: 'RESTART',
      menu: 'Main menu', pauseHint: 'P / Esc to resume',
      gameOver: 'GAME OVER', newBest: 'NEW BEST!', finalFloor: 'Floor', finalScore: 'Score', maxCombo: 'Max combo',
      retry: 'PLAY AGAIN', retryHint: 'Press Enter / Space to retry',
      reasonMiss: 'The block missed the tower!', reasonCollapse: 'The tower collapsed!',
      muteLabel: 'Mute sound', muteLabelOn: 'Unmute sound', muteTitle: 'Sound (M)',
      pauseLabel: 'Pause', pauseTitle: 'Pause (P)',
      langSwitch: '한국어', langAria: '한국어로 바꾸기',
      hudFloor: 'FLOOR', hudScore: 'SCORE',
      bestInline: 'BEST {f}F · {s}',
      perfectText: 'PERFECT!', surgeText: 'NEON SURGE! WIDTH +',
      zoneKicker: 'ZONE {n}', zone1: 'CYBER CITY', zone2: 'NEON GRID', zone3: 'ORBIT', zone4: 'DEEP SPACE',
      tapHint: 'TAP · CLICK · SPACE TO STACK'
    }
  };

  // ------------------------------------------------------------------ dom
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var langBtn = document.getElementById('btn-lang');
  var pauseBtn = document.getElementById('btn-pause');
  var muteBtn = document.getElementById('btn-mute');
  var dpr = 1;

  function $(id) { return document.getElementById(id); }

  // ------------------------------------------------------------------ state
  var audio = new global.NeonStackAudio();

  var state = 'start';     // start | playing | paused | over
  var blocks = [];         // blocks[0] = base; blocks[i] sits on floor i
  var moving = null;
  var falling = [];
  var particles = [];
  var rings = [];
  var texts = [];
  var floor = 0;           // number of placed blocks above the base
  var score = 0;
  var combo = 0;
  var maxCombo = 0;
  var zone = 0;
  var time = 0;
  var camY = 0;
  var camTarget = 0;
  var overReason = '';
  var overTimer = 0;
  var overShown = false;
  var newBest = false;
  var surgeFlash = 0;
  var shake = 0;
  var frozen = false;
  var lang = 'ko';
  var muted = false;
  var best = { floor: 0, score: 0, combo: 0 };

  // ------------------------------------------------------------------ helpers
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function hsl(h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }
  function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mixRgb(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }

  function roundRectPath(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function screenY(worldY) { return H - (worldY - camY); }
  function boundsFor(w) { return { min: w / 2 + SIDE_PAD, max: W - w / 2 - SIDE_PAD - DEPTH_X }; }
  function speedForFloor(f) { return Math.min(SPEED_MAX, SPEED_BASE + Math.max(0, f) * SPEED_STEP); }
  function hash01(n) {
    var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  // Irregular speed modulation for high floors (>= 20): the block visibly speeds up and
  // slows down mid-travel (a feint); from floor 30 the swings are stronger.
  function speedProfileFor(f) {
    if (f < WOBBLE_FROM_FLOOR) return null;
    var h1 = hash01(f * 1.31 + 3.7);
    var h2 = hash01(f * 2.17 + 9.1);
    var h3 = hash01(f * 3.73 + 1.3);
    var heavy = f >= FEINT_FROM_FLOOR;
    return {
      w1: 5.0 + h1 * 3.2, p1: h2 * TAU, a1: heavy ? 0.28 : 0.18,
      w2: 11.0 + h3 * 5.0, p2: h1 * TAU, a2: heavy ? 0.17 : 0.07
    };
  }
  function zoneForFloor(f) {
    for (var i = ZONES.length - 1; i >= 0; i--) if (f >= ZONES[i]) return i;
    return 0;
  }
  function computeCamTarget() {
    if (!blocks.length) return 0;
    var topY = (blocks.length - 1) * PITCH + BLOCK_H;
    return Math.max(0, topY + ANCHOR_TOP - H);
  }

  // ------------------------------------------------------------------ save / load
  function loadSave() {
    var d = { bestFloor: 0, bestScore: 0, bestCombo: 0, muted: false, lang: 'ko' };
    try {
      var raw = global.localStorage.getItem(SAVE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (isFinite(o.bestFloor) && o.bestFloor > 0) d.bestFloor = Math.floor(o.bestFloor);
          if (isFinite(o.bestScore) && o.bestScore > 0) d.bestScore = Math.floor(o.bestScore);
          if (isFinite(o.bestCombo) && o.bestCombo > 0) d.bestCombo = Math.floor(o.bestCombo);
          d.muted = !!o.muted;
          d.lang = o.lang === 'en' ? 'en' : 'ko';
        }
      }
    } catch (e) { /* corrupt or unavailable storage -> defaults */ }
    return d;
  }

  function save() {
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1, bestFloor: best.floor, bestScore: best.score, bestCombo: best.combo, muted: muted, lang: lang
      }));
    } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------------ background assets
  var SKY = [
    { top: [8, 6, 44], mid: [44, 10, 92], bot: [122, 22, 132] },       // cyber city
    { top: [14, 5, 58], mid: [94, 14, 112], bot: [216, 40, 134] },     // neon grid
    { top: [3, 7, 36], mid: [10, 26, 88], bot: [34, 80, 164] },        // orbit
    { top: [1, 2, 10], mid: [5, 8, 32], bot: [22, 26, 86] }            // deep space
  ];
  function skyAt(t) {
    t = clamp(t, 0, 1);
    var seg = t * 3, i = Math.min(2, Math.floor(seg)), f = seg - i;
    return {
      top: mixRgb(SKY[i].top, SKY[i + 1].top, f),
      mid: mixRgb(SKY[i].mid, SKY[i + 1].mid, f),
      bot: mixRgb(SKY[i].bot, SKY[i + 1].bot, f)
    };
  }

  var stars = [];
  var buildings = [];
  (function initBackdrop() {
    var seed = 20261228;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 120; i++) {
      var pick = rnd();
      stars.push({
        x: rnd() * W, y: rnd() * (H + 300), r: 0.5 + rnd() * 1.9,
        a: 0.35 + rnd() * 0.65, tw: rnd() * TAU, layer: 0.15 + rnd() * 0.45,
        hue: pick < 0.22 ? 312 : (pick < 0.5 ? 188 : 0)
      });
    }
    var x = -24;
    while (x < W + 30) {
      var bw = 26 + Math.floor(rnd() * 38);
      var bh = 60 + Math.floor(rnd() * 190);
      var hue = [188, 312, 265, 200, 330][Math.floor(rnd() * 5)];
      var wins = [];
      var cols = Math.max(1, Math.floor((bw - 10) / 9));
      var rows = Math.max(2, Math.floor((bh - 12) / 13));
      for (var c = 0; c < cols; c++) {
        for (var r = 0; r < rows; r++) {
          if (rnd() < 0.42) wins.push({ dx: 6 + c * 9, dy: 10 + r * 13, ph: rnd() * TAU });
        }
      }
      buildings.push({ x: x, w: bw, h: bh, hue: hue, wins: wins });
      x += bw + 3 + Math.floor(rnd() * 14);
    }
  })();

  // ------------------------------------------------------------------ background drawing
  function drawGlow(cx, cy, r, col, a) {
    var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + a + ')');
    rg.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
    ctx.fillStyle = rg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  function drawPlanet(px, py, pr, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(140,225,255,0.5)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.8, pr * 0.52, 0, Math.PI, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,130,230,0.32)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 0, pr * 2.0, pr * 0.6, 0, Math.PI, TAU); ctx.stroke();
    ctx.restore();
    var pg = ctx.createRadialGradient(px - pr * 0.36, py - pr * 0.38, pr * 0.1, px, py, pr);
    pg.addColorStop(0, '#b8f1ff'); pg.addColorStop(0.45, '#5c82ff'); pg.addColorStop(1, '#241a70');
    ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fillStyle = pg; ctx.fill();
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(165,240,255,0.8)'; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.8, pr * 0.52, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawBackground() {
    var t = clamp(floor / ALTITUDE_FULL, 0, 1);
    var sky = skyAt(t);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(sky.top));
    g.addColorStop(0.58, rgb(sky.mid));
    g.addColorStop(1, rgb(sky.bot));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // nebula glows (shift from magenta to blue-cyan as altitude grows)
    drawGlow(80, 210 - camY * 0.05, 250, t < 0.55 ? [255, 80, 210] : [70, 150, 255], 0.20);
    drawGlow(460, 560 + camY * 0.04, 270, t < 0.55 ? [150, 110, 255] : [45, 225, 230], 0.16);

    // stars (parallax + twinkle; denser/brighter in space)
    var starBoost = 0.3 + 0.7 * t;
    var span = H + 300;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var sy = ((s.y - camY * s.layer) % span + span) % span - 150;
      var tw = 0.62 + 0.38 * Math.sin(time * 1.7 + s.tw);
      var a = s.a * starBoost * tw;
      if (a <= 0.02) continue;
      ctx.fillStyle = s.hue === 0 ? 'rgba(255,255,255,' + a.toFixed(3) + ')' : 'hsla(' + s.hue + ',100%,82%,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, sy, s.r, 0, TAU); ctx.fill();
    }

    // retro striped sun (low altitude — sinks away as the camera climbs)
    var sunA = 1 - smoothstep(0.16, 0.55, t);
    if (sunA > 0.01) {
      var sunY = 580 + camY * 0.3, R = 118;
      if (sunY - R < H + 20) {
        ctx.save();
        ctx.globalAlpha = sunA;
        ctx.shadowColor = 'rgba(255,90,160,0.75)'; ctx.shadowBlur = 46;
        var sg = ctx.createLinearGradient(0, sunY - R, 0, sunY + R);
        sg.addColorStop(0, '#fff08a'); sg.addColorStop(0.5, '#ff8a5c'); sg.addColorStop(1, '#ff2f8e');
        ctx.beginPath(); ctx.arc(270, sunY, R, 0, TAU); ctx.fillStyle = sg; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.clip();
        var stg = ctx.createLinearGradient(0, sunY - 60, 0, sunY + R);
        stg.addColorStop(0, rgb(sky.mid, 0.94)); stg.addColorStop(1, rgb(sky.bot, 0.96));
        ctx.fillStyle = stg;
        for (var k = 0; k < 7; k++) {
          ctx.fillRect(140, sunY + 8 + k * 16, 260, 3 + k * 1.5);
        }
        ctx.restore();
      }
    }

    // ringed planet (high altitude)
    var pA = smoothstep(0.48, 0.8, t);
    if (pA > 0.01) drawPlanet(414, 198, 42, pA);

    // neon skyline silhouette (low altitude)
    var skyA = 1 - smoothstep(0.2, 0.48, t);
    if (skyA > 0.01) {
      var base = H + 16 + camY * 0.55;
      ctx.save();
      ctx.globalAlpha = skyA;
      for (var b = 0; b < buildings.length; b++) {
        var bd = buildings[b];
        var top = base - bd.h;
        if (top > H + 10) continue;
        ctx.fillStyle = 'rgba(6,6,26,0.9)';
        ctx.fillRect(bd.x, top, bd.w, bd.h + 40);
        ctx.fillStyle = hsl(bd.hue, 100, 66, 0.8);
        ctx.fillRect(bd.x, top, bd.w, 2.4);
        for (var wi = 0; wi < bd.wins.length; wi++) {
          var wn = bd.wins[wi];
          var wa = 0.45 + 0.4 * Math.sin(time * 2.1 + wn.ph);
          ctx.fillStyle = hsl(bd.hue, 100, 74, wa.toFixed(3));
          ctx.fillRect(bd.x + wn.dx, top + wn.dy, 3.4, 4.6);
        }
      }
      ctx.restore();
    }

    // vignette
    var vg = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.5, H * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  // ------------------------------------------------------------------ game objects drawing
  function drawBasePlate() {
    var y0 = screenY(0);
    if (y0 > H + 90) return;
    var x0 = 44, w = 452, h = 34;
    ctx.save();
    ctx.shadowColor = 'rgba(95,243,255,0.8)'; ctx.shadowBlur = 20;
    ctx.fillStyle = 'rgba(18,28,68,0.92)';
    roundRectPath(ctx, x0, y0, w, h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(120,235,255,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(120,235,255,0.22)'; ctx.lineWidth = 1;
    for (var x = x0 + 26; x < x0 + w - 10; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, y0 + 6); ctx.lineTo(x, y0 + h - 6); ctx.stroke();
    }
    var fg = ctx.createLinearGradient(0, y0 + h, 0, y0 + 160);
    fg.addColorStop(0, 'rgba(120,235,255,0.22)'); fg.addColorStop(1, 'rgba(120,235,255,0)');
    ctx.fillStyle = fg; ctx.fillRect(x0, y0 + h, w, 160);
  }

  function drawBlock(cx, baseWorldY, w, hue, opts) {
    opts = opts || {};
    var sy = screenY(baseWorldY);
    var h = BLOCK_H, dx = DEPTH_X, dy = DEPTH_Y;
    var x0 = cx - w / 2, y0 = sy - h;

    // right side face
    ctx.beginPath();
    ctx.moveTo(x0 + w, y0); ctx.lineTo(x0 + w + dx, y0 - dy); ctx.lineTo(x0 + w + dx, sy - dy); ctx.lineTo(x0 + w, sy); ctx.closePath();
    ctx.fillStyle = hsl(hue, 80, 24); ctx.fill();
    ctx.strokeStyle = hsl(hue, 90, 55, 0.55); ctx.lineWidth = 1; ctx.stroke();

    // top face
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx, y0 - dy); ctx.lineTo(x0 + w + dx, y0 - dy); ctx.lineTo(x0 + w, y0); ctx.closePath();
    var tg = ctx.createLinearGradient(x0, y0 - dy, x0 + w + dx, y0);
    tg.addColorStop(0, hsl(hue, 100, 80)); tg.addColorStop(1, hsl(hue, 95, 60));
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = hsl(hue, 100, 86, 0.9); ctx.lineWidth = 1.2; ctx.stroke();

    // front face
    var r = Math.min(8, w / 4, h / 2);
    roundRectPath(ctx, x0, y0, w, h, r);
    var fg = ctx.createLinearGradient(0, y0, 0, sy);
    fg.addColorStop(0, hsl(hue, 92, 42)); fg.addColorStop(0.55, hsl(hue, 90, 30)); fg.addColorStop(1, hsl(hue, 88, 16));
    ctx.fillStyle = fg; ctx.fill();

    ctx.save();
    ctx.shadowColor = hsl(hue, 100, 62, 0.95);
    ctx.shadowBlur = opts.glow == null ? 16 : opts.glow;
    ctx.strokeStyle = hsl(hue, 100, 68); ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    if (w > 16) {
      ctx.fillStyle = hsl(hue, 100, 88, 0.28); ctx.fillRect(x0 + 5, y0 + 4, w - 10, 3);
      ctx.fillStyle = hsl(hue, 100, 88, 0.12); ctx.fillRect(x0 + 5, y0 + 9, Math.max(0, w - 10), 1.5);
    }

    if (opts.flash > 0) {
      roundRectPath(ctx, x0, y0, w, h, r);
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, opts.flash).toFixed(3) + ')';
      ctx.fill();
    }
  }

  function drawTower() {
    for (var i = 0; i < blocks.length; i++) {
      var sy = screenY(i * PITCH);
      if (sy < -BLOCK_H - DEPTH_Y - 30 || sy - BLOCK_H - DEPTH_Y > H + 40) continue;
      var b = blocks[i];
      var age = time - b.born;
      var flash = b.perfect && age >= 0 && age < 0.45 ? (1 - age / 0.45) * 0.5 : 0;
      drawBlock(b.cx, i * PITCH, b.w, b.hue, { flash: flash, glow: b.perfect && age >= 0 && age < 0.9 ? 26 : 16 });
    }
  }

  function drawAim() {
    if (!moving || state !== 'playing') return;
    var top = blocks[blocks.length - 1];
    var topTop = screenY((blocks.length - 1) * PITCH) - BLOCK_H;
    var mTop = screenY(moving.floor * PITCH) - BLOCK_H;
    // soft drop shadow of the moving block on the top face
    var d = Math.abs(moving.cx - top.cx);
    var sa = Math.max(0, 0.32 - d / 900);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,' + sa.toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(top.cx + DEPTH_X / 2, topTop - DEPTH_Y / 2, Math.max(10, moving.w * 0.44), DEPTH_Y * 0.62, 0, 0, TAU);
    ctx.fill();
    // dashed aim line + marker above the moving lane
    ctx.strokeStyle = 'rgba(160,240,255,0.20)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(top.cx, topTop - 4); ctx.lineTo(top.cx, mTop - 14); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(160,240,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(top.cx, mTop - 12); ctx.lineTo(top.cx - 6, mTop - 22); ctx.lineTo(top.cx + 6, mTop - 22);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawMoving() {
    if (!moving || state === 'over' || state === 'start') return;
    drawBlock(moving.cx, moving.floor * PITCH, moving.w, moving.hue, { glow: 22 });
  }

  function drawFalling() {
    for (var i = 0; i < falling.length; i++) {
      var f = falling[i];
      var a = f.life > 0.55 ? 1 : Math.max(0, f.life / 0.55);
      if (a <= 0) continue;
      var w = f.w, h = BLOCK_H;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(f.sx, f.cy);
      ctx.rotate(f.rot);
      ctx.fillStyle = hsl(f.hue, 95, 68);
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-w / 2 + 10, -h / 2 - 10);
      ctx.lineTo(w / 2 + 10, -h / 2 - 10); ctx.lineTo(w / 2, -h / 2);
      ctx.closePath(); ctx.fill();
      roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(8, w / 4));
      var g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, hsl(f.hue, 92, 40)); g.addColorStop(1, hsl(f.hue, 90, 20));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = hsl(f.hue, 100, 70); ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  }

  function drawRings() {
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var p = r.t / r.max;
      var e = 1 - Math.pow(1 - p, 3);
      var rad = r.r0 + (r.r1 - r.r0) * e;
      var a = Math.pow(1 - p, 1.6);
      if (a <= 0.01) continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hsl(r.hue, 100, 70, a.toFixed(3));
      ctx.lineWidth = r.lw * (1 - p) + 0.5;
      ctx.shadowColor = hsl(r.hue, 100, 65, a.toFixed(3));
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * r.aspect, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = clamp(p.life / p.max, 0, 1);
      if (a <= 0.01) continue;
      ctx.fillStyle = hsl(p.hue, 100, 72, a.toFixed(3));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTexts() {
    for (var i = 0; i < texts.length; i++) {
      var t = texts[i];
      var p = t.t / t.max;
      var alpha = p < 0.62 ? 1 : 1 - (p - 0.62) / 0.38;
      if (alpha <= 0.01) continue;
      var pop = 1 + 0.24 * Math.max(0, 1 - p / 0.12);
      var y = t.y - t.vy * t.t;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 ' + Math.round(t.size * pop) + 'px ' + FONT;
      ctx.shadowColor = t.color; ctx.shadowBlur = t.glow;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, y);
      if (t.sub) {
        ctx.font = '800 14px ' + MONO;
        ctx.fillStyle = '#8fe6ff';
        ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10;
        ctx.fillText(t.sub, t.x, y - t.size * 0.86);
      }
      ctx.restore();
    }
  }

  function drawHud() {
    var T = I18N[lang];
    ctx.save();
    var g = ctx.createLinearGradient(0, 0, 0, HUD_H + 30);
    g.addColorStop(0, 'rgba(3,4,18,0.88)');
    g.addColorStop(0.7, 'rgba(3,4,18,0.52)');
    g.addColorStop(1, 'rgba(3,4,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, HUD_H + 30);
    ctx.strokeStyle = 'rgba(95,243,255,0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(18, HUD_H - 2); ctx.lineTo(W - 18, HUD_H - 2); ctx.stroke();

    ctx.textBaseline = 'alphabetic';
    // floor
    ctx.textAlign = 'left';
    ctx.font = '800 11px ' + MONO;
    ctx.fillStyle = 'rgba(140,200,255,0.8)';
    ctx.fillText(T.hudFloor, 24, 32);
    ctx.font = '900 44px ' + FONT;
    ctx.fillStyle = '#ffffff';
    ctx.save(); ctx.shadowColor = 'rgba(95,243,255,0.85)'; ctx.shadowBlur = 16;
    ctx.fillText(String(floor), 22, 79);
    ctx.restore();

    // score
    ctx.font = '800 11px ' + MONO;
    ctx.fillStyle = 'rgba(140,200,255,0.8)';
    ctx.fillText(T.hudScore, 150, 32);
    ctx.font = '900 28px ' + MONO;
    ctx.fillStyle = '#fff3b0';
    ctx.save(); ctx.shadowColor = 'rgba(255,210,74,0.55)'; ctx.shadowBlur = 10;
    ctx.fillText(fmt(score), 148, 66);
    ctx.restore();

    // best record (right side under the buttons)
    ctx.textAlign = 'right';
    ctx.font = '700 12px ' + MONO;
    ctx.fillStyle = 'rgba(160,185,235,0.78)';
    ctx.fillText(T.bestInline.replace('{f}', String(best.floor)).replace('{s}', fmt(best.score)), W - 22, 86);

    // PERFECT combo pill + pips toward the next NEON SURGE
    if (combo > 0 || surgeFlash > 0) {
      var filled = surgeFlash > 0 ? COMBO_STEP : (combo % COMBO_STEP);
      ctx.textAlign = 'center';
      ctx.font = '900 20px ' + FONT;
      ctx.save();
      ctx.shadowColor = combo >= 5 ? 'rgba(255,210,74,0.9)' : 'rgba(95,243,255,0.85)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = combo >= 5 ? '#ffe36b' : '#fff6b8';
      ctx.fillText(T.perfectText + ' ×' + Math.max(1, combo), W / 2, 122);
      ctx.restore();
      var gap = 16, sx = W / 2 - (COMBO_STEP - 1) * gap / 2, py = 138;
      for (var i = 0; i < COMBO_STEP; i++) {
        ctx.beginPath(); ctx.arc(sx + i * gap, py, 4, 0, TAU);
        if (i < filled) {
          ctx.fillStyle = '#ffe36b'; ctx.fill();
          ctx.strokeStyle = 'rgba(255,227,107,0.6)'; ctx.lineWidth = 1; ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(160,200,255,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
        }
      }
    }

    // first-block tap hint
    if (state === 'playing' && floor === 0) {
      var pa = 0.45 + 0.35 * Math.sin(time * 5);
      ctx.textAlign = 'center';
      ctx.font = '800 15px ' + MONO;
      ctx.fillStyle = 'rgba(180,240,255,' + pa.toFixed(3) + ')';
      ctx.fillText(T.tapHint, W / 2, H - 66);
    }
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground();
    ctx.save();
    if (shake > 0.05) ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake);
    drawBasePlate();
    drawTower();
    drawAim();
    drawMoving();
    drawFalling();
    drawRings();
    drawParticles();
    drawTexts();
    ctx.restore();
    if (state !== 'start') drawHud();
    if (surgeFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.22, surgeFlash * 0.34).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ------------------------------------------------------------------ effects
  function addRing(x, y, hue, scale) {
    var s = scale || 1;
    rings.push({ x: x, y: y, t: 0, max: 0.5 * s, hue: hue, r0: 26, r1: 150 * s, aspect: 0.42, lw: 6 * s });
  }

  function addText(text, x, y, color, size, opts) {
    opts = opts || {};
    texts.push({
      text: text, x: x, y: y, color: color || '#ffffff', size: size || 26,
      t: 0, max: opts.max || 0.9, vy: opts.vy == null ? 42 : opts.vy, sub: opts.sub || '', glow: opts.glow || 14
    });
  }

  function emitSparks(x, y, hue, n, power) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = 40 + Math.random() * (power || 260);
      particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.45 + Math.random() * 0.5, max: 0.95, size: 2 + Math.random() * 3.5,
        hue: hue + (Math.random() * 30 - 15)
      });
    }
  }

  function addFragment(cx, cy, w, hue, dir) {
    falling.push({
      sx: cx, cy: cy, w: Math.max(2, w), hue: hue,
      vx: (dir || 0) * (26 + Math.random() * 40),
      vy: -70 - Math.random() * 70,
      rot: 0, vr: (dir || (Math.random() < 0.5 ? -1 : 1)) * (1.3 + Math.random() * 1.8),
      life: 2.6
    });
  }

  function updateFx(dt) {
    var i;
    for (i = falling.length - 1; i >= 0; i--) {
      var f = falling[i];
      f.vy += GRAVITY * dt;
      f.cy += f.vy * dt; f.sx += f.vx * dt; f.rot += f.vr * dt; f.life -= dt;
      if (f.life <= 0 || f.cy > H + 200) falling.splice(i, 1);
    }
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t >= rings[i].max) rings.splice(i, 1); }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t >= texts[i].max) texts.splice(i, 1); }
    if (surgeFlash > 0) surgeFlash = Math.max(0, surgeFlash - dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 26);
  }

  // ------------------------------------------------------------------ flow
  function resetRun() {
    blocks = [{ cx: W / 2, w: BASE_W, hue: HUE[0], perfect: false, born: -999, base: true }];
    floor = 0; score = 0; combo = 0; maxCombo = 0; moving = null;
    falling = []; particles = []; rings = []; texts = [];
    camY = 0; camTarget = 0; zone = 0; surgeFlash = 0; shake = 0;
    overReason = ''; overTimer = 0; overShown = false; newBest = false;
  }

  function setupDemo() {
    blocks = [{ cx: W / 2, w: BASE_W, hue: HUE[0], perfect: false, born: -999, base: true }];
    var deltas = [12, -20, 8, -16, 12, -8, 14];
    var cx = W / 2, w = BASE_W;
    for (var i = 0; i < deltas.length; i++) {
      w = Math.max(52, w - Math.abs(deltas[i]) - 3);
      cx = cx + deltas[i];
      var b = boundsFor(w);
      cx = clamp(cx, b.min, b.max);
      blocks.push({ cx: cx, w: w, hue: HUE[(i + 1) % HUE.length], perfect: i % 3 === 1, born: -999 });
    }
    floor = blocks.length - 1;
    moving = { cx: cx, w: w, dir: 1, speed: 0, floor: blocks.length, hue: HUE[blocks.length % HUE.length] };
    camY = camTarget = computeCamTarget();
    falling = []; particles = []; rings = []; texts = [];
    combo = 0; score = 0; maxCombo = 0; zone = 0; surgeFlash = 0; shake = 0;
  }

  function spawnMoving() {
    var top = blocks[blocks.length - 1];
    var f = blocks.length; // floor index of the new moving block (= floor + 1)
    var w = top.w;
    var b = boundsFor(w);
    var dir = (f % 2 === 1) ? 1 : -1;
    moving = {
      cx: dir === 1 ? b.min : b.max, w: w, dir: dir,
      speed: speedForFloor(f - 1), floor: f, hue: HUE[f % HUE.length],
      speedMult: 1, phase: 0, profile: speedProfileFor(f)
    };
  }

  function stepPlaying(dt) {
    if (!moving) return;
    var mult = 1, pr = moving.profile;
    if (pr) {
      moving.phase += dt;
      mult = 1 + pr.a1 * Math.sin(moving.phase * pr.w1 + pr.p1) + pr.a2 * Math.sin(moving.phase * pr.w2 + pr.p2);
      if (mult < 0.6) mult = 0.6;
      if (mult > 1.5) mult = 1.5;
    }
    moving.speedMult = mult;
    moving.cx += moving.dir * moving.speed * mult * dt;
    var b = boundsFor(moving.w);
    if (moving.cx <= b.min) { moving.cx = b.min; moving.dir = 1; }
    else if (moving.cx >= b.max) { moving.cx = b.max; moving.dir = -1; }
  }

  function updateCamera(dt) {
    camTarget = computeCamTarget();
    var d = camTarget - camY;
    if (Math.abs(d) < 0.05) { camY = camTarget; return; }
    camY += d * (1 - Math.exp(-dt * CAM_EASE));
  }

  function checkZone() {
    var z = zoneForFloor(floor);
    if (z === zone) return;
    zone = z;
    if (state === 'playing' && z > 0) {
      var T = I18N[lang];
      addText(T['zone' + (z + 1)] || '', W / 2, 214, '#c8f4ff', 30, {
        sub: T.zoneKicker.replace('{n}', z + 1), max: 2.2, vy: 5, glow: 18
      });
    }
    audio.setAmbientMood(zone);
  }

  function tap() {
    if (state !== 'playing' || !moving) return { result: 'none' };
    var m = moving, top = blocks[blocks.length - 1];
    var mLeft = m.cx - m.w / 2, mRight = m.cx + m.w / 2;
    var tLeft = top.cx - top.w / 2, tRight = top.cx + top.w / 2;
    var left = Math.max(mLeft, tLeft), right = Math.min(mRight, tRight);
    var overlap = right - left;
    var diff = Math.abs(m.cx - top.cx);
    var sy = screenY(m.floor * PITCH);
    var cy = sy - BLOCK_H / 2;
    audio.unlock();

    // ---- MISS: no overlap at all
    if (overlap <= 0.0001) {
      var side = m.cx < top.cx ? -1 : 1;
      addFragment(m.cx, cy, m.w, m.hue, side);
      emitSparks(m.cx, cy, m.hue, 16, 220);
      addText(I18N[lang].reasonMiss, 270, H * 0.42, '#ff8aa0', 28, { max: 1.1 });
      moving = null;
      endRun('miss');
      return { result: 'miss', floor: floor, score: score, combo: 0 };
    }

    // ---- PERFECT: within tolerance, nothing is sliced
    if (diff <= PERFECT_TOL) {
      combo += 1;
      if (combo > maxCombo) maxCombo = combo;
      score += 10 + 10 * Math.min(combo, 10);
      floor += 1;
      var b = { cx: m.cx, w: m.w, hue: m.hue, perfect: true, born: time };
      blocks.push(b);
      addRing(m.cx + DEPTH_X / 2, sy - BLOCK_H - DEPTH_Y / 2, m.hue, 1);
      emitSparks(m.cx, sy - BLOCK_H - DEPTH_Y / 2, m.hue, 12 + Math.min(18, combo * 2), 240);
      addText(I18N[lang].perfectText + (combo > 1 ? ' ×' + combo : ''), clamp(m.cx, 96, W - 96), sy - BLOCK_H - DEPTH_Y - 16,
        combo >= 5 ? '#ffe36b' : '#fff6b8', 24 + Math.min(8, combo), { max: 0.74, vy: 54 });
      audio.perfect(combo, floor);
      var surged = false;
      if (combo % COMBO_STEP === 0) {
        surged = true;
        var oldW = b.w;
        var nw = Math.min(MAX_W, b.w + EXPAND_STEP);
        b.w = nw;
        var nb = boundsFor(nw);
        b.cx = clamp(b.cx, nb.min, nb.max);
        score += 50;
        surgeFlash = 0.55;
        shake = Math.max(shake, 5);
        addRing(b.cx + DEPTH_X / 2, sy - BLOCK_H - DEPTH_Y / 2, 50, 1.9);
        addText(I18N[lang].surgeText + (nw - oldW), clamp(b.cx, 110, W - 110), sy - BLOCK_H - DEPTH_Y - 62, '#ff8ae8', 24, { max: 1.3, vy: 34 });
        emitSparks(b.cx, sy - BLOCK_H - DEPTH_Y / 2, 50, 28, 340);
        audio.surge();
      }
      spawnMoving();
      checkZone();
      return { result: 'perfect', surged: surged, floor: floor, score: score, combo: combo, width: b.w };
    }

    // ---- SLICE: the overhang falls, the overlap stays
    var placedCx = (left + right) / 2;
    var placedW = overlap;
    var dir = m.cx < top.cx ? -1 : 1;
    var fragLeft = dir < 0 ? mLeft : right;
    var fragRight = dir < 0 ? left : mRight;
    var fragW = fragRight - fragLeft;
    addFragment((fragLeft + fragRight) / 2, cy, fragW, m.hue, dir);
    emitSparks(dir < 0 ? left : right, cy, m.hue, 10, 180);
    audio.slice();
    combo = 0;

    if (placedW < MIN_W) {
      addFragment(placedCx, cy, placedW, m.hue, 0);
      emitSparks(placedCx, cy, m.hue, 16, 240);
      addText(I18N[lang].reasonCollapse, 270, H * 0.42, '#ff8aa0', 28, { max: 1.1 });
      moving = null;
      endRun('collapse');
      return { result: 'collapse', floor: floor, score: score, combo: 0, width: placedW };
    }

    score += 10;
    floor += 1;
    blocks.push({ cx: placedCx, w: placedW, hue: m.hue, perfect: false, born: time });
    spawnMoving();
    checkZone();
    return { result: 'slice', floor: floor, score: score, combo: 0, width: placedW, cut: fragW };
  }

  function endRun(reason) {
    if (state !== 'playing') return;
    overReason = reason;
    state = 'over';
    overShown = false;
    overTimer = 0.82;
    shake = Math.max(shake, 11);
    moving = null;
    combo = 0;
    audio.stopAmbient();
    audio.miss(reason === 'collapse');
    var prevFloor = best.floor, prevScore = best.score;
    newBest = (floor > prevFloor || score > prevScore) && (floor > 0 || score > 0);
    if (floor > best.floor) best.floor = floor;
    if (score > best.score) best.score = score;
    if (maxCombo > best.combo) best.combo = maxCombo;
    save();
    document.body.dataset.state = 'over';
    updateChrome();
    updateStartBest();
  }

  function refreshOverScreen() {
    var T = I18N[lang];
    $('final-floor').textContent = String(floor);
    $('final-score').textContent = fmt(score);
    $('final-combo').textContent = String(maxCombo);
    $('final-best-floor').textContent = String(best.floor);
    $('final-best-score').textContent = fmt(best.score);
    $('over-reason').textContent = T[overReason === 'collapse' ? 'reasonCollapse' : 'reasonMiss'];
    $('new-best').classList.toggle('hidden', !newBest);
  }

  function showOverScreen() {
    if (overShown) return;
    overShown = true;
    refreshOverScreen();
    showScreen('over');
    document.body.dataset.state = 'over';
    updateChrome();
  }

  function showScreen(name) {
    var ids = ['start', 'pause', 'over'];
    for (var i = 0; i < ids.length; i++) {
      var el = $('screen-' + ids[i]);
      if (!el) continue;
      if (ids[i] === name) el.classList.remove('hidden');
      else el.classList.add('hidden');
    }
  }

  function blurFocus() {
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* ignore */ }
  }

  function startGame() {
    audio.unlock();
    resetRun();
    state = 'playing';
    hidePauseAndOver();
    document.body.dataset.state = 'playing';
    spawnMoving();
    updateChrome();
    audio.startAmbient();
    audio.setAmbientMood(0);
    blurFocus();
    return state;
  }

  function hidePauseAndOver() {
    showScreen(null);
  }

  function pauseGame() {
    if (state !== 'playing') return state;
    state = 'paused';
    showScreen('pause');
    document.body.dataset.state = 'paused';
    updateChrome();
    audio.ui();
    return state;
  }

  function resumeGame() {
    if (state !== 'paused') return state;
    state = 'playing';
    showScreen(null);
    document.body.dataset.state = 'playing';
    updateChrome();
    audio.ui();
    blurFocus();
    return state;
  }

  function togglePause() {
    if (state === 'playing') return pauseGame();
    if (state === 'paused') return resumeGame();
    return state;
  }

  function goMenu() {
    state = 'start';
    resetRun();
    setupDemo();
    showScreen('start');
    document.body.dataset.state = 'start';
    updateStartBest();
    updateChrome();
    audio.stopAmbient();
    blurFocus();
    return state;
  }

  function toggleMute() {
    muted = !muted;
    audio.setMuted(muted);
    updateMuteBtn();
    save();
    audio.ui();
    return muted;
  }

  function toggleLang() {
    lang = lang === 'ko' ? 'en' : 'ko';
    applyLang();
    save();
    audio.ui();
    return lang;
  }

  function updateStartBest() {
    var f = $('start-best-floor'), s = $('start-best-score');
    if (f) f.textContent = String(best.floor);
    if (s) s.textContent = fmt(best.score);
  }

  function updateMuteBtn() {
    var T = I18N[lang];
    if (!muteBtn) return;
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', muted ? T.muteLabelOn : T.muteLabel);
    muteBtn.setAttribute('title', T.muteTitle);
  }

  function updateChrome() {
    var showLang = state === 'start' || (state === 'over' && overShown);
    if (langBtn) {
      langBtn.classList.toggle('hidden', !showLang);
      langBtn.textContent = I18N[lang].langSwitch;
      langBtn.setAttribute('aria-label', I18N[lang].langAria);
    }
    if (pauseBtn) {
      var pv = state === 'playing' || state === 'paused';
      pauseBtn.classList.toggle('hidden', !pv);
      pauseBtn.classList.toggle('is-paused', state === 'paused');
      pauseBtn.setAttribute('aria-label', I18N[lang][state === 'paused' ? 'resume' : 'pauseLabel']);
      pauseBtn.setAttribute('title', I18N[lang][state === 'paused' ? 'pauseHint' : 'pauseTitle']);
    }
  }

  function applyLang() {
    var T = I18N[lang];
    document.documentElement.lang = lang;
    document.title = T.docTitle;
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', T.metaDesc);
    var ot = document.querySelector('meta[property="og:title"]');
    if (ot) ot.setAttribute('content', T.ogTitle);
    var od = document.querySelector('meta[property="og:description"]');
    if (od) od.setAttribute('content', T.ogDesc);
    var iels = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < iels.length; i++) {
      var k = iels[i].getAttribute('data-i18n');
      if (T[k] != null) iels[i].textContent = T[k];
    }
    if (canvas) canvas.setAttribute('aria-label', T.canvasLabel);
    updateMuteBtn();
    updateStartBest();
    if (overShown) refreshOverScreen();
    updateChrome();
  }

  // ------------------------------------------------------------------ tick
  function tick(dt) {
    time += dt;
    if (state === 'playing') stepPlaying(dt);
    updateFx(dt);
    updateCamera(dt);
    if (state === 'over' && !overShown) {
      overTimer -= dt;
      if (overTimer <= 0) showOverScreen();
    }
  }

  function simulate(seconds) {
    var left = Math.max(0, +seconds || 0);
    var step = 1 / 120;
    var guard = 0;
    while (left > 1e-9 && guard < 240000) {
      var dt = Math.min(step, left);
      tick(dt);
      left -= dt;
      guard++;
    }
    render();
    return { state: state, floor: floor, score: score, combo: combo, maxCombo: maxCombo, camY: camY };
  }

  // ------------------------------------------------------------------ input
  function onKeyDown(e) {
    var code = e.code;
    if (code === 'KeyM') { e.preventDefault(); toggleMute(); return; }
    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing' || state === 'paused') { e.preventDefault(); togglePause(); }
      return;
    }
    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      if (state === 'playing') {
        if (code === 'Space' && !e.repeat) { e.preventDefault(); tap(); }
        return;
      }
      if (state === 'paused') {
        if (!e.repeat) { e.preventDefault(); resumeGame(); }
        return;
      }
      if (state === 'over') {
        if (overShown && !e.repeat) { e.preventDefault(); startGame(); }
        return;
      }
      if (state === 'start') {
        if (!e.repeat) { e.preventDefault(); startGame(); }
        return;
      }
    }
  }

  function bindInput() {
    global.addEventListener('keydown', onKeyDown, { passive: false });

    canvas.addEventListener('pointerdown', function (e) {
      if (state === 'playing') {
        e.preventDefault();
        tap();
      }
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    var bind = function (id, fn) {
      var el = $(id);
      if (el) el.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    };
    bind('btn-play', function () { audio.unlock(); startGame(); });
    bind('btn-retry', function () { audio.unlock(); startGame(); });
    bind('btn-resume', resumeGame);
    bind('btn-restart-pause', function () { audio.unlock(); startGame(); });
    bind('btn-menu', goMenu);
    bind('btn-menu-pause', goMenu);
    bind('btn-pause', togglePause);
    bind('btn-mute', toggleMute);
    bind('btn-lang', toggleLang);

    global.addEventListener('resize', resizeCanvas);
    global.addEventListener('orientationchange', resizeCanvas);
  }

  function resizeCanvas() {
    var d = Math.min(2, Math.max(1, global.devicePixelRatio || 1));
    dpr = d;
    var pw = Math.round(W * d), ph = Math.round(H * d);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
  }

  // ------------------------------------------------------------------ loop
  var lastTs = 0;
  function frame(ts) {
    global.requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;
    if (!frozen) tick(dt);
    render();
  }

  // ------------------------------------------------------------------ debug + public api
  var debugApi = {
    freeze: function (v) { frozen = !!v; return frozen; },
    isFrozen: function () { return frozen; },
    now: function () { return time; },
    setMovingX: function (x) {
      if (!moving) return null;
      var b = boundsFor(moving.w);
      moving.cx = clamp(+x, b.min, b.max);
      return moving.cx;
    },
    setMovingDir: function (d) { if (moving) moving.dir = d < 0 ? -1 : 1; },
    setMovingSpeed: function (s) { if (moving) moving.speed = Math.max(0, +s || 0); },
    offsetMoving: function (dx) {
      if (!moving) return null;
      var top = blocks[blocks.length - 1];
      var b = boundsFor(moving.w);
      moving.cx = clamp(top.cx + (+dx || 0), b.min, b.max);
      return moving.cx;
    },
    alignMoving: function () { return debugApi.offsetMoving(0); },
    missMoving: function () {
      if (!moving) return null;
      var top = blocks[blocks.length - 1];
      var b = boundsFor(moving.w);
      var tL = top.cx - top.w / 2, tR = top.cx + top.w / 2;
      if (b.min + moving.w / 2 <= tL + 0.001) { moving.cx = b.min; return { cx: moving.cx, ok: true }; }
      if (b.max - moving.w / 2 >= tR - 0.001) { moving.cx = b.max; return { cx: moving.cx, ok: true }; }
      return { cx: moving.cx, ok: false };
    },
    setTop: function (cx, w) {
      var t = blocks[blocks.length - 1];
      if (!t) return null;
      if (cx != null) t.cx = +cx;
      if (w != null) t.w = Math.max(MIN_W, +w);
      if (moving) {
        moving.w = t.w;
        var b = boundsFor(moving.w);
        moving.cx = clamp(moving.cx, b.min, b.max);
      }
      return { cx: t.cx, w: t.w };
    },
    setScore: function (n) { score = Math.max(0, Math.floor(+n || 0)); return score; },
    setCombo: function (n) { combo = Math.max(0, Math.floor(+n || 0)); return combo; },
    setMaxCombo: function (n) { maxCombo = Math.max(0, Math.floor(+n || 0)); return maxCombo; },
    forceOver: function (reason) {
      moving = null;
      endRun(reason === 'collapse' ? 'collapse' : 'miss');
      return state;
    },
    skipOverDelay: function () {
      if (state === 'over' && !overShown) { overTimer = 0; showOverScreen(); }
      return overShown;
    },
    boundsFor: function (w) { return boundsFor(+w); },
    perfectTol: function () { return PERFECT_TOL; },
    speedProfileFor: function (f) { return speedProfileFor(+f); },
    speedForFloor: function (f) { return speedForFloor(+f); },
    zoneForFloor: function (f) { return zoneForFloor(+f); }
  };

  var NS = {
    version: VERSION,
    saveKey: SAVE_KEY,
    audio: audio,
    start: startGame,
    tap: tap,
    simulate: simulate,
    pause: pauseGame,
    resume: resumeGame,
    togglePause: togglePause,
    restart: startGame,
    menu: goMenu,
    toggleMute: toggleMute,
    toggleLang: toggleLang,
    setLang: function (l) { if (l === 'ko' || l === 'en') { lang = l; applyLang(); save(); } return lang; },
    getState: function () { return state; },
    getFloor: function () { return floor; },
    getScore: function () { return score; },
    getCombo: function () { return combo; },
    getMaxCombo: function () { return maxCombo; },
    getZone: function () { return zoneForFloor(floor); },
    getLang: function () { return lang; },
    isMuted: function () { return muted; },
    getCamY: function () { return camY; },
    getCamTarget: function () { return camTarget; },
    getMoving: function () {
      return moving ? { cx: moving.cx, w: moving.w, dir: moving.dir, speed: moving.speed, speedMult: moving.speedMult,
        wobble: !!moving.profile, floor: moving.floor, hue: moving.hue } : null;
    },
    getTop: function () {
      var t = blocks[blocks.length - 1];
      return t ? { cx: t.cx, w: t.w, hue: t.hue, perfect: !!t.perfect } : null;
    },
    getBlocks: function () {
      return blocks.map(function (b, i) { return { i: i, cx: b.cx, w: b.w, hue: b.hue, perfect: !!b.perfect }; });
    },
    getBlockCount: function () { return blocks.length; },
    getFalling: function () {
      return falling.map(function (f) { return { sx: f.sx, cy: f.cy, w: f.w, hue: f.hue, rot: f.rot, life: f.life }; });
    },
    getRingCount: function () { return rings.length; },
    getParticleCount: function () { return particles.length; },
    getTexts: function () {
      return texts.map(function (t) { return { text: t.text, sub: t.sub || '', x: t.x, y: t.y }; });
    },
    getOverReason: function () { return overReason; },
    isOverShown: function () { return overShown; },
    isNewBest: function () { return newBest; },
    getBest: function () { return { floor: best.floor, score: best.score, combo: best.combo }; },
    getBackground: function () {
      var t = clamp(floor / ALTITUDE_FULL, 0, 1);
      return { t: t, zone: zoneForFloor(floor), sky: skyAt(t) };
    },
    getConfig: function () {
      return {
        W: W, H: H, BLOCK_H: BLOCK_H, DEPTH_X: DEPTH_X, DEPTH_Y: DEPTH_Y, PITCH: PITCH,
        BASE_W: BASE_W, MIN_W: MIN_W, MAX_W: MAX_W, EXPAND_STEP: EXPAND_STEP, PERFECT_TOL: PERFECT_TOL,
        SPEED_BASE: SPEED_BASE, SPEED_STEP: SPEED_STEP, SPEED_MAX: SPEED_MAX, COMBO_STEP: COMBO_STEP,
        WOBBLE_FROM_FLOOR: WOBBLE_FROM_FLOOR, FEINT_FROM_FLOOR: FEINT_FROM_FLOOR,
        ZONES: ZONES.slice(), ANCHOR_TOP: ANCHOR_TOP, ALTITUDE_FULL: ALTITUDE_FULL, SAVE_KEY: SAVE_KEY
      };
    },
    debug: debugApi
  };
  global.__NEONSTACK__ = NS;

  // ------------------------------------------------------------------ boot
  function boot() {
    var saved = loadSave();
    best.floor = saved.bestFloor; best.score = saved.bestScore; best.combo = saved.bestCombo;
    muted = saved.muted; lang = saved.lang;
    audio.setMuted(muted);
    resizeCanvas();
    bindInput();
    state = 'start';
    resetRun();
    setupDemo();
    showScreen('start');
    document.body.dataset.state = 'start';
    applyLang();
    updateStartBest();
    updateChrome();
    global.requestAnimationFrame(frame);
  }

  boot();
})(window);
