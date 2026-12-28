/* NEON ROOFTOP RUN — 네온 루프탑 질주 (v1.0.0)
   Original one-button endless rooftop runner. Vanilla JS + Canvas 2D + Web Audio API.
   All art is drawn procedurally; no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  // ------------------------------------------------------------------ constants
  var W = 960, H = 540, GROUND = 420, PLAYER_X = 190;
  var PX_PER_M = 12;
  var GRAV = 2500, JUMP_V = -860, DJUMP_V = -770, GLIDE_FALL = 145;
  var PLAYER_H = 62, SLIDE_H = 30, PLAYER_HALF = 13;
  var LAND_ASSIST = 14; // feet up to this far below a roof top still snap onto its edge (forgiving ledge landing)
  var FEVER_MAX = 100;
  var BOOST_TIME = 3.2, BOOST_MULT = 1.3, FEVER_SPEED = 1.06;
  var SAVE_KEY = 'neonrunner.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

  var UPG = {
    magnet: { max: 4, cost: [20, 45, 90, 160], base: 5, per: 1.2 },
    lucky:  { max: 5, cost: [25, 55, 110, 190, 300], per: 0.08 },
    shield: { max: 4, cost: [30, 65, 130, 230], base: 5, per: 1.0 },
    fever:  { max: 5, cost: [25, 60, 120, 210, 340], base: 8, per: 1.2 }
  };
  var UPG_KEYS = ['magnet', 'lucky', 'shield', 'fever'];
  var RANK_SCORES = [0, 800, 2000, 4000, 7000, 12000];

  var ICONS = {
    magnet: '<svg viewBox="0 0 24 24"><path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z"/><path d="M6 4h4M14 4h4"/></svg>',
    lucky: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.8l1.3 2.8 3 .3-2.3 2.1.7 2.9-2.7-1.5-2.7 1.5.7-2.9-2.3-2.1 3-.3z"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>',
    fever: '<svg viewBox="0 0 24 24"><path d="M13 2L5 13h6l-1 9 8-12h-6z"/></svg>'
  };

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON ROOFTOP RUN — 네온 루프탑 질주 | 원버튼 2단 점프 러너',
      canvasLabel: 'NEON ROOFTOP RUN 게임 화면',
      logoSub: '네온 루프탑 질주',
      tagline: '한 손으로 달리고, 두 번 뛰고, 미끄러져라!',
      how1t: '점프', how1d: '탭 · 클릭 · Space',
      how2t: '2단 점프', how2d: '공중에서 한 번 더! 길게 누르면 글라이드',
      how3t: '슬라이드', how3d: '↓ · S · 슬라이드 버튼으로 레이저 아래로',
      best: '최고 점수', bestShort: '최고', score: '점수', scoreLabel: '점수',
      play: '질주 시작', playAgain: '한 판 더!', menu: '메인 화면으로',
      shop: '업그레이드', shopTitle: '업그레이드 상점', wallet: '내 코인', back: '돌아가기', buy: '구매', maxed: 'MAX',
      keysHint: 'Space/↑ 점프 · ↓ 슬라이드 · P 일시정지 · M 소리 · Enter 시작',
      upg_magnet: '자석 시간', upg_magnet_d: '자석 지속 +1.2초',
      upg_lucky: '행운 코인', upg_lucky_d: '코인 2배 확률 +8%',
      upg_shield: '무적 시간', upg_shield_d: '무적 부스터 지속 +1초',
      upg_fever: '피버 시간', upg_fever_d: '피버 지속 +1.2초',
      paused: '잠깐 휴식', pauseNote: '질주를 잠시 멈췄어요.', resume: '계속 달리기', restart: '처음부터', pauseHint: 'P / Esc 로도 계속할 수 있어요',
      gameOver: '질주 종료', newBest: '신기록!', rankLabel: '오늘의 등급', distLabel: '주행 거리', coinsLabel: '모은 코인', retryHint: 'Space / Enter로 다시 시작',
      pwMagnet: '자석', pwShield: '무적', pwBoost: '질주',
      jumpBtn: '점프', slideBtn: '슬라이드', rotateHint: '가로로 돌리면 게임 화면이 더 커져요',
      bannerGo: '질주 시작!', bannerBoost: '스피드 업!', bannerFever: '피버!', bannerMagnet: '자석!', bannerShield: '무적!',
      ranks: ['루프탑 새내기', '야간 산책자', '네온 러너', '지붕 위의 고양이', '사이버 파쿠르 마스터', '전설의 루프탑 질주왕'],
      rankDesc: ['아직 지붕이 낯설어요. 한 판 더!', '밤 공기가 좋네요. 이제 가속 페달을 밟아볼까요?', '리듬을 탔어요! 이제 레이저도 무섭지 않아요.', '지붕 위를 자유롭게 누비는 고양이 러너!', '루프탑의 주인이 되었습니다!', '전설로 남을 질주입니다. 모두가 우러러봅니다.']
    },
    en: {
      docTitle: 'NEON ROOFTOP RUN — Endless Neon Rooftop Runner',
      canvasLabel: 'NEON ROOFTOP RUN game screen',
      logoSub: 'NEON ROOFTOP RUNNER',
      tagline: 'Run, double-jump and slide with one thumb!',
      how1t: 'Jump', how1d: 'Tap · click · Space',
      how2t: 'Double jump', how2d: 'Tap again mid-air! Hold to glide',
      how3t: 'Slide', how3d: '↓ · S · slide button to duck lasers',
      best: 'Best score', bestShort: 'BEST', score: 'SCORE', scoreLabel: 'Score',
      play: 'START RUN', playAgain: 'Run again!', menu: 'Back to menu',
      shop: 'Upgrades', shopTitle: 'Upgrade Shop', wallet: 'My coins', back: 'Back', buy: 'Buy', maxed: 'MAX',
      keysHint: 'Space/↑ jump · ↓ slide · P pause · M sound · Enter start',
      upg_magnet: 'Magnet Time', upg_magnet_d: '+1.2s magnet duration',
      upg_lucky: 'Lucky Coin', upg_lucky_d: '+8% chance of double coins',
      upg_shield: 'Shield Time', upg_shield_d: '+1s invincible booster duration',
      upg_fever: 'Fever Time', upg_fever_d: '+1.2s fever duration',
      paused: 'Paused', pauseNote: 'Your run is on hold.', resume: 'Resume', restart: 'Restart', pauseHint: 'P / Esc also resumes',
      gameOver: 'RUN OVER', newBest: 'NEW RECORD!', rankLabel: 'YOUR RANK', distLabel: 'Distance', coinsLabel: 'Coins collected', retryHint: 'Space / Enter to run again',
      pwMagnet: 'MAGNET', pwShield: 'SHIELD', pwBoost: 'BOOST',
      jumpBtn: 'JUMP', slideBtn: 'SLIDE', rotateHint: 'Rotate to landscape for a bigger view',
      bannerGo: 'GO!', bannerBoost: 'SPEED UP!', bannerFever: 'FEVER!', bannerMagnet: 'MAGNET!', bannerShield: 'SHIELD!',
      ranks: ['Rooftop Rookie', 'Night Stroller', 'Neon Runner', 'Rooftop Cat', 'Cyber Parkour Master', 'Legend of the Rooftop'],
      rankDesc: ['Still new to the roofs. One more run!', 'Nice night air. Time to pick up the pace.', 'In the rhythm! Lasers hold no fear now.', 'A cat who owns these rooftops!', 'You rule the rooftop skyline!', 'A legendary run everyone looks up to.']
    }
  };

  // ------------------------------------------------------------------ modules / state
  var audio = null;
  var cv = null, ctx = null;
  var rngFn = Math.random;
  function rng() { return rngFn(); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var S = null; // persistent save
  var input = { jumpHeld: false, slideHeld: false };

  function defaultSave() {
    return { v: 1, best: 0, coins: 0, earned: 0, runs: 0, meters: 0, upgrades: { magnet: 0, lucky: 0, shield: 0, fever: 0 }, muted: false, lang: 'ko' };
  }
  function loadSave() {
    var d = defaultSave();
    try {
      var raw = global.localStorage.getItem(SAVE_KEY);
      if (!raw) return d;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return d;
      d.best = Math.max(0, Math.floor(Number(o.best) || 0));
      d.coins = Math.max(0, Math.floor(Number(o.coins) || 0));
      d.earned = Math.max(d.coins, Math.floor(Number(o.earned) || 0));
      d.runs = Math.max(0, Math.floor(Number(o.runs) || 0));
      d.meters = Math.max(0, Math.floor(Number(o.meters) || 0));
      d.muted = !!o.muted;
      d.lang = o.lang === 'en' ? 'en' : 'ko';
      if (o.upgrades && typeof o.upgrades === 'object') {
        UPG_KEYS.forEach(function (k) { d.upgrades[k] = clamp(Math.floor(Number(o.upgrades[k]) || 0), 0, UPG[k].max); });
      }
    } catch (e) { /* ignore corrupt storage */ }
    return d;
  }
  function persist() {
    try { global.localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
  }

  var G = {
    mode: 'start', shopOpen: false, shopFrom: 'start', frozen: false,
    anim: 0, time: 0, scrollX: 0, speed: 0, meters: 0, score: 0, runCoins: 0,
    fever: 0, feverTimer: 0, magnetTimer: 0, shieldTimer: 0, boostTimer: 0,
    platforms: [], coins: [], obstacles: [], pickups: [], boosts: [], particles: [], floaters: [], trail: [],
    player: null,
    genX: 0, nextPowerX: 0, nextBoostX: 0,
    shake: 0, flash: 0, banner: null,
    newBest: false, finalScore: 0, finalMeters: 0, finalCoins: 0, deathReason: ''
  };

  function T(k) {
    var d = I18N[S && S.lang === 'en' ? 'en' : 'ko'];
    if (d[k] != null) return d[k];
    return I18N.ko[k] != null ? I18N.ko[k] : k;
  }
  function rankIndex(score) {
    var idx = 0;
    for (var i = 0; i < RANK_SCORES.length; i++) if (score >= RANK_SCORES[i]) idx = i;
    return idx;
  }

  function el(id) { return document.getElementById(id); }
  function fmtInt(n) { return formatInt(n); }
  function formatInt(n) { return fmt(n); }
  function newPlayer() {
    return { py: GROUND, vy: 0, grounded: true, jumps: 0, sliding: false, slideT: 0, slideElapsed: 0, slideQueued: false, glide: false, glideT: 0, spinT: -1, platform: null, coyote: 0, runPhase: 0, dustT: 0 };
  }

  // durations from upgrades
  function magnetDur() { return UPG.magnet.base + UPG.magnet.per * (S.upgrades.magnet || 0); }
  function shieldDur() { return UPG.shield.base + UPG.shield.per * (S.upgrades.shield || 0); }
  function feverDur() { return UPG.fever.base + UPG.fever.per * (S.upgrades.fever || 0); }
  function luckyChance() { return UPG.lucky.per * (S.upgrades.lucky || 0); }
  function mult() { return G.feverTimer > 0 ? 2 : 1; }

  // ------------------------------------------------------------------ world helpers
  function mkCoin(x, y) { return { x: x, y: y, ph: rng() * 6.283, taken: false }; }
  function platformTop(pl) {
    if (pl.kind === 'lift') return pl.y0 + pl.amp * Math.sin(pl.phase + G.time * pl.omega);
    return pl.y;
  }
  function overlapX(pl, px) { return px + 14 > pl.x && px - 14 < pl.x + pl.w; }
  function mkObstacle(type, x) {
    if (type === 'barrier') return { type: type, x: x, w: 34, top: GROUND - 46, bottom: GROUND, dead: false, scored: false };
    if (type === 'tall') return { type: type, x: x, w: 40, top: GROUND - 82, bottom: GROUND, dead: false, scored: false };
    return { type: 'laser', x: x, w: 26, top: 246, bottom: 378, dead: false, scored: false };
  }
  function difficulty() { return clamp((G.meters - 220) / 2100, 0, 1); } // ramp starts after the opening stretch
  function baseSpeed() { return 340 + 400 * (1 - Math.exp(-Math.max(0, G.meters - 220) / 1100)); }

  function resetWorld() {
    G.platforms = []; G.coins = []; G.obstacles = []; G.pickups = []; G.boosts = []; G.particles = []; G.floaters = []; G.trail = [];
    G.genX = 1400; G.nextPowerX = 1750; G.nextBoostX = 2300;
    G.platforms.push({ x: -400, w: 1800, y: GROUND, kind: 'roof' }); // -400 .. 1400
    // welcome coin arc on the first roof (no obstacles yet)
    for (var i = 0; i < 8; i++) G.coins.push({ x: 430 + i * 38, y: GROUND - 34 - Math.sin((i / 7) * Math.PI) * 56, ph: i * 0.7, taken: false });
  }

  function pickObstacle(diff) {
    var r = rng();
    if (diff < 0.1) return r < 0.72 ? 'barrier' : 'laser';
    if (diff < 0.28) return r < 0.42 ? 'barrier' : (r < 0.68 ? 'tall' : 'laser');
    return r < 0.30 ? 'barrier' : (r < 0.58 ? 'tall' : 'laser');
  }

  function genNext() {
    var diff = difficulty();
    var v = baseSpeed();
    var x0 = G.genX;

    // ---- gap (plain pit or a lift platform hovering over it)
    var useLift = diff > 0.06 && rng() < (0.26 + 0.10 * diff);
    var gapW;
    if (useLift) {
      gapW = 172 + Math.round(rng() * 40);
      var lw = 116;
      G.platforms.push({ x: x0 + (gapW - lw) / 2, w: lw, y0: 389, amp: 30, phase: rng() * 6.283, omega: 1.35 + diff * 0.95, kind: 'lift' });
      G.coins.push(mkCoin(x0 + gapW / 2, 318));
    } else {
      gapW = Math.round(lerp(112, 252, diff) + (rng() - 0.4) * (24 + 70 * diff));
      gapW = clamp(gapW, 104, 292);
      var n = 5, peak = 60 + Math.min(34, gapW * 0.12);
      for (var i = 0; i < n; i++) {
        var tt = (i + 0.5) / n;
        G.coins.push(mkCoin(x0 + tt * gapW, GROUND - 64 - Math.sin(Math.PI * tt) * peak));
      }
    }

    // ---- roof platform
    var px0 = x0 + gapW;
    var w = Math.round(Math.max(600, v * 1.85) + rng() * 170);
    G.platforms.push({ x: px0, w: w, y: GROUND, kind: 'roof' });
    var cx = px0 + 150;
    var end = px0 + w - 120;

    // ---- floating bonus platform (one-way landing surface)
    if (diff > 0.04 && rng() < 0.3) {
      var hy = rng() < 0.42 ? 284 : 334;
      var hw = 140 + Math.round(rng() * 46);
      var hx = cx + 70 + Math.round(rng() * 60);
      if (hx + hw < end - 20) {
        G.platforms.push({ x: hx, w: hw, y: hy, kind: 'hover' });
        for (var k = 0; k < 4; k++) G.coins.push(mkCoin(hx + 24 + k * 31, hy - 30));
        cx = hx + hw + 80;
      }
    }

    // ---- speed-up pad
    if (px0 >= G.nextBoostX && end - cx > 520) {
      var bx = cx + 10;
      G.boosts.push({ x: bx, w: 92, used: false });
      cx = bx + 92 + Math.round(Math.max(300, v * 0.85));
      G.nextBoostX = px0 + w + 1800 + Math.round(rng() * 900);
      for (var j = 0; j < 4; j++) G.coins.push(mkCoin(bx + 120 + j * 44, GROUND - 34));
    }

    // ---- power-up pickup (magnet / shield)
    if (px0 >= G.nextPowerX && end - cx > 160) {
      var ptype = rng() < 0.52 ? 'magnet' : 'shield';
      var ppx = cx + 16;
      G.pickups.push({ type: ptype, x: ppx, y: GROUND - 44, taken: false });
      G.nextPowerX = px0 + w + 1300 + Math.round(rng() * 700);
      cx = ppx + 120;
    }

    // ---- obstacles
    var spacing = Math.max(240, v * (0.98 - 0.20 * diff));
    var ox = cx + 130 + Math.round(rng() * 70);
    var count = 0;
    var maxCount = diff > 0.55 ? 4 : 3;
    while (ox < end - 30 && count < maxCount) {
      var type = pickObstacle(diff);
      var ob = mkObstacle(type, ox);
      G.obstacles.push(ob);
      if (type === 'laser') {
        for (var q = 0; q < 3; q++) G.coins.push(mkCoin(ox - 6 + q * 24, GROUND - 18));
      } else {
        G.coins.push(mkCoin(ox + ob.w / 2 - 54, GROUND - 106));
        G.coins.push(mkCoin(ox + ob.w / 2, GROUND - 136));
        G.coins.push(mkCoin(ox + ob.w / 2 + 54, GROUND - 106));
      }
      count++;
      // late game: double obstacles — a close follow-up 120~170px later
      if (diff > 0.28 && count < maxCount && rng() < 0.22 + 0.28 * diff && ox + 180 < end - 30) {
        var ox2 = ox + 118 + Math.round(rng() * 46);
        var t2 = pickObstacle(diff);
        if (t2 === type && type === 'laser') t2 = 'barrier';
        var ob2 = mkObstacle(t2, ox2);
        G.obstacles.push(ob2);
        if (t2 === 'laser') {
          for (var q2 = 0; q2 < 3; q2++) G.coins.push(mkCoin(ox2 - 6 + q2 * 24, GROUND - 18));
        } else {
          G.coins.push(mkCoin(ox2 + ob2.w / 2, GROUND - 136));
        }
        count++;
        ox = ox2 + spacing * (0.85 + rng() * 0.3);
      } else {
        ox += spacing * (0.95 + rng() * 0.35);
      }
    }
    if (count === 0 && end - cx > 200) {
      for (var m = 0; m < 6; m++) G.coins.push(mkCoin(cx + 30 + m * 38, GROUND - 34));
    }
    G.genX = px0 + w;
  }

  function generateAhead() {
    var guard = 0;
    while (G.genX < G.scrollX + 1600 && guard < 6) { genNext(); guard++; }
  }

  function trimWorld() {
    var lim = G.scrollX - 220;
    var k;
    k = 0; while (k < G.platforms.length && G.platforms[k].x + G.platforms[k].w < lim) k++;
    if (k > 0) G.platforms.splice(0, k);
    k = 0; while (k < G.coins.length && G.coins[k].x < lim) k++;
    if (k > 0) G.coins.splice(0, k);
    k = 0; while (k < G.obstacles.length && G.obstacles[k].x + G.obstacles[k].w < lim) k++;
    if (k > 0) G.obstacles.splice(0, k);
    k = 0; while (k < G.pickups.length && G.pickups[k].x < lim) k++;
    if (k > 0) G.pickups.splice(0, k);
    k = 0; while (k < G.boosts.length && G.boosts[k].x + G.boosts[k].w < lim) k++;
    if (k > 0) G.boosts.splice(0, k);
  }

  // ------------------------------------------------------------------ FX helpers
  function spark(x, y, vx, vy, life, color, size, gravity) {
    G.particles.push({ x: x, y: y, vx: vx, vy: vy, life: life, maxLife: life, color: color, size: size || 3, g: gravity || 0, kind: 'spark' });
  }
  function ring(x, y, color, size) {
    G.particles.push({ x: x, y: y, vx: 0, vy: 0, life: 0.32, maxLife: 0.32, color: color, size: size || 10, kind: 'ring' });
  }
  function floater(x, y, text, color, vy) {
    G.floaters.push({ x: x, y: y, text: text, color: color || '#ffd24a', life: 0.75, maxLife: 0.75, vy: vy || -48 });
  }
  function spawnDust() {
    var p = G.player, wx = G.scrollX + PLAYER_X;
    spark(wx - 12, p.py - 2, -60 - rng() * 60, -30 - rng() * 50, 0.32, rng() < 0.5 ? 'rgba(95,243,255,0.8)' : 'rgba(255,95,224,0.8)', 2.4, 120);
  }
  function spawnGlideSpark() {
    var p = G.player, wx = G.scrollX + PLAYER_X;
    spark(wx + (rng() - 0.5) * 30, p.py - 18 - rng() * 10, -80 - rng() * 60, 30 + rng() * 40, 0.3, 'rgba(95,243,255,0.85)', 2.2, 0);
  }
  function fxLand(impact) {
    var p = G.player, wx = G.scrollX + PLAYER_X;
    var n = Math.min(14, 5 + Math.floor(impact / 160));
    for (var i = 0; i < n; i++) spark(wx + (rng() - 0.5) * 26, p.py - 2, (rng() - 0.5) * 240, -40 - rng() * 120, 0.32, 'rgba(95,243,255,0.8)', 2.8, 420);
    ring(wx, p.py - 2, 'rgba(95,243,255,0.85)', 14);
    ring(wx, p.py - 2, 'rgba(255,95,224,0.55)', 22);
    G.shake = Math.max(G.shake, Math.min(0.22, impact / 5200));
  }
  function fxCoin(x, y, lucky) {
    for (var i = 0; i < (lucky ? 10 : 6); i++) {
      var a = rng() * 6.283, sp = 60 + rng() * 130;
      spark(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 30, 0.4, lucky ? '#fff27a' : '#ffd24a', 2.6, 260);
    }
    ring(x, y, 'rgba(255,210,74,0.8)', 10);
  }
  function fxExplode(p, wx) {
    var col = ['#22e6ff', '#ff3fd8', '#ffcc4d', '#ffffff'];
    for (var i = 0; i < 34; i++) {
      var a = rng() * 6.283, sp = 80 + rng() * 340;
      spark(wx, p.py - 30 + (rng() - 0.5) * 20, Math.cos(a) * sp, Math.sin(a) * sp - 80, 0.5 + rng() * 0.4, col[i % 4], 2.5 + rng() * 3, 480);
    }
    ring(wx, p.py - 30, 'rgba(255,80,120,0.9)', 20);
  }
  function fxSmash(ob, wx) {
    var cx = ob.x + ob.w / 2, cy = ob.type === 'laser' ? 320 : (ob.top + ob.bottom) / 2;
    for (var i = 0; i < 24; i++) {
      var a = rng() * 6.283, sp = 90 + rng() * 300;
      spark(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 60, 0.5, i % 2 ? '#ffcc4d' : '#ff5fe0', 3.2, 380);
    }
    ring(cx, cy, 'rgba(255,204,77,0.95)', 18);
    ring(cx, cy, 'rgba(255,95,224,0.75)', 28);
    floater(cx, cy - 24, '+25', '#ffcc4d');
  }

  // ------------------------------------------------------------------ core simulation
  function pushTrail() {
    var p = G.player;
    var y = p.py - (p.sliding && p.grounded ? 14 : 36);
    G.trail.unshift({ x: PLAYER_X - 9, y: y });
    if (G.trail.length > 20) G.trail.pop();
  }

  function startFever() {
    G.feverTimer = feverDur();
    G.fever = FEVER_MAX;
    G.banner = { key: 'bannerFever', t: 0, dur: 1.5, hue: true };
    G.shake = Math.max(G.shake, 0.45);
    G.flash = Math.max(G.flash, 0.18);
    audio.fever();
    var wx = G.scrollX + PLAYER_X;
    for (var i = 0; i < 44; i++) {
      var a = rng() * 6.283, sp = 120 + rng() * 340;
      spark(wx, G.player.py - 32, Math.cos(a) * sp, Math.sin(a) * sp, 0.68, 'hsl(' + (i * 24) + ',100%,66%)', 3.8, 120);
    }
    ring(wx, G.player.py - 32, 'rgba(255,95,224,0.95)', 30);
    ring(wx, G.player.py - 32, 'rgba(95,243,255,0.65)', 46);
  }
  function addFever(n) {
    if (G.feverTimer > 0) return;
    if (G.mode !== 'playing') return;
    G.fever = Math.min(FEVER_MAX, G.fever + n);
    if (G.fever >= FEVER_MAX) startFever();
  }

  function doJump(v) {
    var p = G.player;
    p.vy = v; p.grounded = false; p.platform = null; p.sliding = false; p.slideQueued = false; p.glide = false;
  }
  function pressJump() {
    if (G.mode !== 'playing') return;
    var p = G.player;
    input.jumpHeld = true;
    if (p.grounded || p.coyote > 0) {
      doJump(JUMP_V);
      p.jumps = 1; p.coyote = 0;
      audio.jump();
      var wx = G.scrollX + PLAYER_X;
      for (var i = 0; i < 9; i++) spark(wx + (rng() - 0.5) * 22, p.py, (rng() - 0.5) * 170, 20 + rng() * 80, 0.3, i % 3 === 0 ? 'rgba(255,95,224,0.8)' : 'rgba(95,243,255,0.8)', 2.6, 60);
      ring(wx, p.py - 2, 'rgba(95,243,255,0.65)', 9);
    } else if (p.jumps < 2) {
      doJump(DJUMP_V);
      p.jumps = 2; p.spinT = 0;
      audio.doubleJump();
      ring(wxOf(p), p.py - 4, 'rgba(255,95,224,0.9)', 16);
      ring(wxOf(p), p.py - 4, 'rgba(95,243,255,0.6)', 26);
      G.shake = Math.max(G.shake, 0.12);
      for (var j = 0; j < 14; j++) spark(wxOf(p) + (rng() - 0.5) * 30, p.py - 4, (rng() - 0.5) * 220, 30 + rng() * 150, 0.34, j % 2 ? 'rgba(255,111,224,0.9)' : 'rgba(95,243,255,0.85)', 2.7, 120);
    }
  }
  function wxOf(p) { return G.scrollX + PLAYER_X; }
  function findSupport(px, feet) {
    var best = null, bestTop = 1e9;
    for (var i = 0; i < G.platforms.length; i++) {
      var pl = G.platforms[i];
      var top = platformTop(pl);
      if (Math.abs(top - feet) < 3 && overlapX(pl, px) && top < bestTop) { best = pl; bestTop = top; }
    }
    return best;
  }
  function releaseJump() { input.jumpHeld = false; }
  function startSlide() {
    var p = G.player;
    if (!p.grounded) return;
    p.sliding = true; p.slideElapsed = 0; p.slideT = 0.62;
    audio.slide();
    var wx = G.scrollX + PLAYER_X;
    for (var i = 0; i < 6; i++) spark(wx - 10, p.py - 3, -80 - rng() * 120, -20 - rng() * 50, 0.3, 'rgba(255,204,77,0.8)', 2.4, 120);
  }
  function pressSlide() {
    if (G.mode !== 'playing') return;
    var p = G.player;
    if (p.grounded) startSlide();
    else { p.slideQueued = true; p.vy = Math.max(p.vy + 650, 700); p.sliding = false; }
  }

  function collectCoin(c) {
    c.taken = true;
    var m = mult();
    var lucky = rng() < luckyChance();
    var v = lucky ? 2 : 1;
    G.runCoins += v; S.coins += v; S.earned += v;
    G.score += 10 * v * m;
    addFever(4);
    fxCoin(c.x, c.y, lucky);
    floater(c.x, c.y - 14, '+' + v, lucky ? '#fff27a' : '#ffd24a');
    audio.coin(lucky);
    persist();
  }

  function updateCoins(dt) {
    var p = G.player;
    var px = wxOf(p);
    var pcy = p.py - (p.sliding ? 15 : 31);
    var magnet = G.magnetTimer > 0;
    for (var i = 0; i < G.coins.length; i++) {
      var c = G.coins[i];
      if (c.taken) continue;
      if (magnet) {
        var dx = px - c.x, dy = pcy - c.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 250 * 250) {
          var d = Math.sqrt(d2) || 1;
          var pull = Math.min(d, 680 * dt);
          c.x += (dx / d) * pull; c.y += (dy / d) * pull;
        }
      }
      var ddx = px - c.x, ddy = pcy - c.y;
      if (ddx * ddx + ddy * ddy < 32 * 32) collectCoin(c);
    }
  }

  function updateObstacles(dt) {
    var p = G.player;
    var px = wxOf(p);
    var ph = p.sliding ? SLIDE_H : PLAYER_H;
    var pl = px - PLAYER_HALF, pr = px + PLAYER_HALF, pt = p.py - ph + 4, pb = p.py - 4;
    for (var i = 0; i < G.obstacles.length; i++) {
      var ob = G.obstacles[i];
      if (ob.dead) continue;
      if (ob.x + ob.w < px - 40 && !ob.scored) {
        ob.scored = true;
        addFever(2);
        G.score += 5 * mult();
      }
      if (pr > ob.x && pl < ob.x + ob.w && pb > ob.top && pt < ob.bottom) {
        if (G.shieldTimer > 0) {
          ob.dead = true;
          G.score += 25 * mult();
          G.shake = Math.max(G.shake, 0.3);
          fxSmash(ob);
          audio.smash();
        } else {
          die('hit');
          return;
        }
      }
    }
  }

  function updatePickups(dt) {
    var p = G.player;
    var px = wxOf(p), py = p.py - (p.sliding ? 15 : 31);
    for (var i = 0; i < G.pickups.length; i++) {
      var pk = G.pickups[i];
      if (pk.taken) continue;
      var dx = px - pk.x, dy = py - pk.y;
      if (dx * dx + dy * dy < 38 * 38) {
        pk.taken = true;
        G.score += 15 * mult();
        addFever(5);
        audio.power();
        ring(pk.x, pk.y, pk.type === 'magnet' ? 'rgba(34,230,255,0.9)' : 'rgba(255,204,77,0.9)', 18);
        if (pk.type === 'magnet') {
          G.magnetTimer = magnetDur();
          floater(pk.x, pk.y - 26, T('bannerMagnet'), '#5ff3ff');
        } else {
          G.shieldTimer = shieldDur();
          floater(pk.x, pk.y - 26, T('bannerShield'), '#ffcc4d');
        }
      }
    }
  }

  function updateBoosts(dt) {
    var p = G.player;
    var px = wxOf(p);
    for (var i = 0; i < G.boosts.length; i++) {
      var b = G.boosts[i];
      if (b.used) continue;
      if (px + PLAYER_HALF > b.x && px - PLAYER_HALF < b.x + b.w && p.grounded && Math.abs(p.py - GROUND) < 6) {
        b.used = true;
        G.boostTimer = BOOST_TIME;
        G.banner = { key: 'bannerBoost', t: 0, dur: 1.2, color: '#5ff3ff' };
        G.shake = Math.max(G.shake, 0.28);
        G.score += 30 * mult();
        addFever(6);
        audio.boost();
        for (var k = 0; k < 18; k++) spark(b.x + rng() * b.w, GROUND - 8, -160 - rng() * 240, -40 - rng() * 100, 0.42, 'rgba(95,243,255,0.9)', 3, 180);
        ring(b.x + b.w / 2, GROUND - 10, 'rgba(95,243,255,0.8)', 22);
      }
    }
  }

  function updatePlayer(dt) {
    var p = G.player;
    var px = wxOf(p);
    if (p.coyote > 0) p.coyote = Math.max(0, p.coyote - dt);
    if (p.spinT >= 0) { p.spinT += dt; if (p.spinT > 0.42) p.spinT = -1; }

    // slide state
    if (p.sliding) {
      if (!p.grounded) p.sliding = false;
      else {
        p.slideElapsed += dt;
        if (input.slideHeld && p.slideElapsed < 1.5) p.slideT = Math.max(p.slideT, 0.1);
        p.slideT -= dt;
        if (p.slideT <= 0) p.sliding = false;
      }
    }

    // riding a platform
    if (p.grounded) {
      if (!p.platform) {
        p.platform = findSupport(px, p.py);
        if (!p.platform) { p.grounded = false; p.jumps = 1; p.coyote = 0.09; }
      } else if (!overlapX(p.platform, px)) {
        p.grounded = false; p.platform = null; p.jumps = 1; p.coyote = 0.09;
      } else {
        p.py = platformTop(p.platform);
      }
    }

    if (!p.grounded) {
      p.glide = !!(p.jumps >= 2 && input.jumpHeld && p.vy > 0);
      p.vy += GRAV * dt;
      if (p.glide && p.vy > GLIDE_FALL) p.vy = GLIDE_FALL;
      var prevFeet = p.py;
      p.py += p.vy * dt;
      if (p.vy >= 0) {
        var land = null, landTop = 1e9;
        for (var i = 0; i < G.platforms.length; i++) {
          var pl = G.platforms[i];
          var t2 = platformTop(pl);
          if (prevFeet <= t2 + LAND_ASSIST && p.py >= t2 && overlapX(pl, px)) {
            if (t2 < landTop) { land = pl; landTop = t2; }
          }
        }
        if (land) {
          var impact = p.vy;
          p.py = landTop; p.vy = 0; p.grounded = true; p.platform = land; p.jumps = 0; p.spinT = -1; p.glide = false;
          if (p.slideQueued) { p.slideQueued = false; startSlide(); }
          if (impact > 420) { fxLand(impact); audio.land(); }
        }
      }
      if (p.glide) {
        p.glideT -= dt;
        if (p.glideT <= 0) { p.glideT = 0.045; spawnGlideSpark(); }
      }
      if (p.py > H + 90) { die('fall'); return; }
    } else {
      p.runPhase += dt * (G.speed / 36);
      p.dustT -= dt;
      if (p.dustT <= 0 && !p.sliding) { p.dustT = 0.09; spawnDust(); }
    }
  }

  function updateFx(dt) {
    var i;
    for (i = G.particles.length - 1; i >= 0; i--) {
      var q = G.particles[i];
      q.life -= dt;
      if (q.life <= 0) { G.particles.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt;
    }
    for (i = G.floaters.length - 1; i >= 0; i--) {
      var f = G.floaters[i];
      f.life -= dt;
      if (f.life <= 0) { G.floaters.splice(i, 1); continue; }
      f.y += (f.vy || -48) * dt;
    }
  }

  function simulateStep(dt) {
    var p = G.player;
    G.time += dt;

    var base = baseSpeed();
    if (G.boostTimer > 0) G.boostTimer = Math.max(0, G.boostTimer - dt);
    if (G.magnetTimer > 0) G.magnetTimer = Math.max(0, G.magnetTimer - dt);
    if (G.shieldTimer > 0) G.shieldTimer = Math.max(0, G.shieldTimer - dt);
    if (G.feverTimer > 0) {
      G.feverTimer -= dt;
      if (G.feverTimer <= 0) { G.feverTimer = 0; G.fever = 0; }
      else G.fever = FEVER_MAX * (G.feverTimer / feverDur());
    }
    var m = mult();
    G.speed = base * (G.boostTimer > 0 ? BOOST_MULT : 1) * (G.feverTimer > 0 ? FEVER_SPEED : 1);
    G.scrollX += G.speed * dt;
    G.meters = G.scrollX / PX_PER_M;
    G.score += (G.speed * dt / PX_PER_M) * m;
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.6);
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 3.2);
    if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }

    generateAhead();
    updatePlayer(dt);
    if (G.mode !== 'playing') { updateFx(dt); return; }
    updateCoins(dt);
    updateObstacles(dt);
    if (G.mode !== 'playing') { updateFx(dt); return; }
    updatePickups(dt);
    updateBoosts(dt);
    updateFx(dt);
    trimWorld();
    pushTrail();
    audio.setEnergy(Math.min(1, G.meters / 2200));
  }

  function simulate(sec) {
    var n = Math.max(1, Math.round(sec * 120));
    var dt = sec / n;
    for (var i = 0; i < n; i++) {
      if (G.mode !== 'playing') break;
      simulateStep(dt);
    }
  }

  function attractTick(dt) {
    G.time += dt;
    if (G.scrollX < 760) G.scrollX = Math.min(760, G.scrollX + 130 * dt);
    var p = G.player;
    p.grounded = true; p.py = GROUND; p.vy = 0; p.sliding = false; p.runPhase += dt * 10;
    pushTrail();
  }

  // ------------------------------------------------------------------ game flow
  function resetRun() {
    G.time = 0; G.scrollX = 0; G.speed = 340; G.meters = 0; G.score = 0; G.runCoins = 0;
    G.fever = 0; G.feverTimer = 0; G.magnetTimer = 0; G.shieldTimer = 0; G.boostTimer = 0;
    G.shake = 0; G.flash = 0; G.banner = null; G.deathReason = ''; G.newBest = false;
    G.finalScore = 0; G.finalMeters = 0; G.finalCoins = 0; G.frozen = false;
    input.jumpHeld = false; input.slideHeld = false;
    G.player = newPlayer();
    resetWorld();
  }

  function startGame(force) {
    if (G.mode === 'playing' && !force) return;
    audio.init(); audio.resume();
    G.mode = 'playing'; G.shopOpen = false;
    resetRun();
    G.banner = { key: 'bannerGo', t: 0, dur: 1.1, color: '#ffd35c' };
    document.body.dataset.state = 'playing';
    showScreen(null);
    el('btn-pause').hidden = false;
    el('btn-pause').classList.remove('is-paused');
    textCache = {};
    audio.setEnergy(0);
    audio.startMusic();
  }

  function die(reason) {
    if (G.mode !== 'playing') return;
    var p = G.player;
    G.mode = 'over';
    G.deathReason = reason || 'hit';
    G.finalScore = Math.floor(G.score);
    G.finalMeters = Math.floor(G.meters);
    G.finalCoins = G.runCoins;
    G.newBest = G.finalScore > S.best;
    if (G.newBest) S.best = G.finalScore;
    S.runs += 1;
    S.meters += G.finalMeters;
    persist();
    G.shake = 1; G.flash = 1; G.banner = null;
    fxExplode(p, wxOf(p));
    audio.hit(); audio.stopMusic();
    updateHud();
    refreshOver();
    document.body.dataset.state = 'over';
    showScreen('screen-over');
    el('btn-pause').hidden = true;
  }

  function togglePause() {
    if (G.shopOpen) return;
    if (G.mode === 'playing') {
      G.mode = 'paused';
      document.body.dataset.state = 'paused';
      audio.stopMusic();
      showScreen('screen-pause');
      el('btn-pause').classList.add('is-paused');
    } else if (G.mode === 'paused') {
      G.mode = 'playing';
      document.body.dataset.state = 'playing';
      showScreen(null);
      el('btn-pause').classList.remove('is-paused');
      audio.resume(); audio.startMusic();
    }
  }

  function toStart() {
    G.mode = 'start'; G.shopOpen = false; G.frozen = false;
    document.body.dataset.state = 'start';
    audio.stopMusic();
    G.time = 0; G.scrollX = 0; G.speed = 0; G.meters = 0; G.score = 0; G.runCoins = 0;
    G.fever = 0; G.feverTimer = 0; G.magnetTimer = 0; G.shieldTimer = 0; G.boostTimer = 0;
    G.shake = 0; G.flash = 0; G.banner = null;
    input.jumpHeld = false; input.slideHeld = false;
    G.player = newPlayer();
    resetWorld();
    refreshStart();
    showScreen('screen-start');
    el('btn-pause').hidden = true;
  }

  var SCREEN_IDS = ['screen-start', 'screen-pause', 'screen-over', 'panel-shop'];
  function showScreen(id) {
    for (var i = 0; i < SCREEN_IDS.length; i++) el(SCREEN_IDS[i]).classList.toggle('hidden', SCREEN_IDS[i] !== id);
    var hudOn = (G.mode === 'playing' || G.mode === 'paused');
    el('hud').classList.toggle('hidden', !hudOn);
  }

  function openShop() {
    G.shopOpen = true; G.shopFrom = G.mode;
    renderShop();
    showScreen('panel-shop');
  }
  function closeShop() {
    if (!G.shopOpen) return;
    G.shopOpen = false;
    if (G.shopFrom === 'over') { refreshOver(); showScreen('screen-over'); }
    else { refreshStart(); showScreen('screen-start'); }
  }

  function buyUpgrade(key) {
    var u = UPG[key];
    if (!u) return { ok: false, reason: 'unknown' };
    var lvl = S.upgrades[key] || 0;
    if (lvl >= u.max) return { ok: false, reason: 'max' };
    var cost = u.cost[lvl];
    if (S.coins < cost) return { ok: false, reason: 'coins' };
    S.coins -= cost;
    S.upgrades[key] = lvl + 1;
    persist();
    audio.buy();
    renderShop();
    refreshStart();
    return { ok: true, level: lvl + 1, cost: cost, coins: S.coins };
  }

  function nextCost(key) {
    var u = UPG[key]; var lvl = S.upgrades[key] || 0;
    return lvl >= u.max ? null : u.cost[lvl];
  }

  // ------------------------------------------------------------------ DOM
  var textCache = {};
  function setText(id, txt) {
    if (textCache[id] !== txt) { textCache[id] = txt; el(id).textContent = txt; }
  }

  function refreshStart() {
    setText('start-best', fmt(S.best));
    setText('start-rank', S.best > 0 ? T('ranks')[rankIndex(S.best)] : '');
    setText('start-coins', fmt(S.coins));
  }
  function refreshOver() {
    setText('final-score', fmt(G.finalScore));
    setText('final-best', fmt(S.best));
    setText('over-dist', fmt(G.finalMeters) + ' m');
    setText('over-coins', fmt(G.finalCoins));
    setText('over-wallet', fmt(S.coins));
    var ri = rankIndex(G.finalScore);
    setText('rank-title', T('ranks')[ri]);
    setText('rank-desc', T('rankDesc')[ri]);
    el('new-best').classList.toggle('hidden', !G.newBest);
  }
  function renderShop() {
    var rows = el('shop-rows');
    rows.innerHTML = '';
    UPG_KEYS.forEach(function (key) {
      var u = UPG[key], lvl = S.upgrades[key] || 0;
      var row = document.createElement('div');
      row.className = 'shop-row'; row.dataset.upg = key;

      var ic = document.createElement('div');
      ic.className = 'shop-ic shop-ic-' + key; ic.innerHTML = ICONS[key];

      var mid = document.createElement('div');
      mid.className = 'shop-mid';
      var nm = document.createElement('b'); nm.textContent = T('upg_' + key);
      var ds = document.createElement('span'); ds.textContent = T('upg_' + key + '_d');
      var pips = document.createElement('div'); pips.className = 'pips';
      for (var i = 0; i < u.max; i++) { var pip = document.createElement('i'); if (i < lvl) pip.className = 'on'; pips.appendChild(pip); }
      mid.appendChild(nm); mid.appendChild(ds); mid.appendChild(pips);

      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'buy-btn'; btn.dataset.upg = key;
      if (lvl >= u.max) { btn.textContent = T('maxed'); btn.disabled = true; }
      else {
        var cost = u.cost[lvl];
        btn.textContent = T('buy') + ' ' + fmt(cost);
        if (S.coins < cost) btn.disabled = true;
      }
      btn.addEventListener('click', function () { buyUpgrade(key); });

      row.appendChild(ic); row.appendChild(mid); row.appendChild(btn);
      rows.appendChild(row);
    });
    setText('shop-coins', fmt(S.coins));
  }

  function applyLang() {
    document.documentElement.lang = S.lang;
    document.title = T('docTitle');
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = T(nodes[i].getAttribute('data-i18n'));
    el('btn-lang').textContent = S.lang === 'ko' ? 'English' : '한국어';
    el('game').setAttribute('aria-label', T('canvasLabel'));
    el('btn-pause').setAttribute('aria-label', T('paused'));
    updateMuteUi();
    renderShop();
    refreshStart();
    if (G.mode === 'over') refreshOver();
  }
  function updateMuteUi() {
    el('btn-mute').setAttribute('aria-pressed', S.muted ? 'true' : 'false');
    el('btn-mute').setAttribute('aria-label', T('pwBoost') === '질주' ? '소리 끄기' : 'Mute sound');
  }
  function toggleMute() {
    S.muted = !S.muted;
    persist();
    audio.setMuted(S.muted);
    updateMuteUi();
  }
  function toggleLang() {
    S.lang = S.lang === 'ko' ? 'en' : 'ko';
    persist();
    textCache = {};
    applyLang();
  }
  function setSave(obj) {
    if (!obj) return;
    if (obj.best != null) S.best = Math.max(0, Math.floor(obj.best));
    if (obj.coins != null) S.coins = Math.max(0, Math.floor(obj.coins));
    if (obj.earned != null) S.earned = Math.max(0, Math.floor(obj.earned));
    if (obj.runs != null) S.runs = Math.max(0, Math.floor(obj.runs));
    if (obj.upgrades) UPG_KEYS.forEach(function (k) { if (obj.upgrades[k] != null) S.upgrades[k] = clamp(Math.floor(obj.upgrades[k]), 0, UPG[k].max); });
    if (obj.muted != null) { S.muted = !!obj.muted; audio.setMuted(S.muted); updateMuteUi(); }
    if (obj.lang === 'ko' || obj.lang === 'en') S.lang = obj.lang;
    persist();
    textCache = {};
    applyLang();
    if (G.mode === 'playing' || G.mode === 'paused') { /* live fields untouched */ }
  }

  function updateHud() {
    if (G.mode !== 'playing' && G.mode !== 'paused') return;
    setText('hud-score', fmt(Math.floor(G.score)));
    setText('hud-dist', fmt(Math.floor(G.meters)) + ' m');
    setText('hud-coins', String(G.runCoins));
    setText('hud-best', fmt(Math.max(S.best, Math.floor(G.score))));
    el('fever-fill').style.width = clamp(G.fever, 0, 100).toFixed(1) + '%';
    el('hud-fever').classList.toggle('on', G.feverTimer > 0);
    setPw('pw-magnet', G.magnetTimer, magnetDur());
    setPw('pw-shield', G.shieldTimer, shieldDur());
    setPw('pw-boost', G.boostTimer, BOOST_TIME);
  }
  function setPw(id, v, max) {
    var node = el(id);
    var on = v > 0;
    if (node.classList.contains('hidden') === on) node.classList.toggle('hidden', !on);
    if (on) node.querySelector('i b').style.width = clamp((v / max) * 100, 0, 100).toFixed(1) + '%';
  }

  function fitStage() {
    var st = el('stage');
    var w = st.clientWidth || 960;
    var u = Math.max(9.5, Math.min(16, w / 60));
    st.style.fontSize = u.toFixed(2) + 'px';
  }

  // ------------------------------------------------------------------ input binding
  function bindUi() {
    el('btn-play').addEventListener('click', function (e) { e.currentTarget.blur(); startGame(); });
    el('btn-retry').addEventListener('click', function (e) { e.currentTarget.blur(); startGame(); });
    el('btn-resume').addEventListener('click', function (e) { e.currentTarget.blur(); togglePause(); });
    el('btn-restart-pause').addEventListener('click', function (e) { e.currentTarget.blur(); togglePause(); startGame(true); });
    el('btn-menu').addEventListener('click', function (e) { e.currentTarget.blur(); toStart(); });
    el('btn-shop').addEventListener('click', function (e) { e.currentTarget.blur(); openShop(); });
    el('btn-shop-over').addEventListener('click', function (e) { e.currentTarget.blur(); openShop(); });
    el('btn-shop-close').addEventListener('click', function (e) { e.currentTarget.blur(); closeShop(); });
    el('btn-lang').addEventListener('click', function (e) { e.currentTarget.blur(); toggleLang(); });
    el('btn-mute').addEventListener('click', function (e) { e.currentTarget.blur(); toggleMute(); });
    el('btn-pause').addEventListener('click', function (e) { e.currentTarget.blur(); togglePause(); });

    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      audio.resume();
      if (G.mode === 'playing') pressJump();
    });
    cv.addEventListener('pointerup', function (e) { e.preventDefault(); releaseJump(); });
    cv.addEventListener('pointercancel', function () { releaseJump(); });
    cv.addEventListener('pointerleave', function () { releaseJump(); });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    var bj = el('btn-jump');
    bj.addEventListener('pointerdown', function (e) { e.preventDefault(); audio.resume(); pressJump(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { bj.addEventListener(t, function () { releaseJump(); }); });
    var bs = el('btn-slide');
    bs.addEventListener('pointerdown', function (e) { e.preventDefault(); audio.resume(); input.slideHeld = true; pressSlide(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { bs.addEventListener(t, function () { input.slideHeld = false; }); });

    global.addEventListener('keydown', function (e) {
      var k = e.code;
      if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') {
        e.preventDefault();
        if (e.repeat) return;
        if (G.shopOpen) return;
        if (G.mode === 'start' || G.mode === 'over') { startGame(); return; }
        if (G.mode === 'paused') { togglePause(); return; }
        if (G.mode === 'playing') { audio.resume(); pressJump(); }
      } else if (k === 'ArrowDown' || k === 'KeyS') {
        e.preventDefault();
        if (e.repeat) return;
        input.slideHeld = true;
        if (G.mode === 'playing') pressSlide();
      } else if (k === 'Enter') {
        if (G.shopOpen) return;
        if (G.mode === 'start' || G.mode === 'over') { e.preventDefault(); startGame(); }
      } else if (k === 'KeyP' || k === 'Escape') {
        if (G.shopOpen) { closeShop(); return; }
        if (G.mode === 'playing' || G.mode === 'paused') togglePause();
      } else if (k === 'KeyM') {
        toggleMute();
      }
    });
    global.addEventListener('keyup', function (e) {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') releaseJump();
      if (e.code === 'ArrowDown' || e.code === 'KeyS') input.slideHeld = false;
    });
    global.addEventListener('resize', fitStage);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && G.mode === 'playing') togglePause();
    });
    global.addEventListener('blur', function () {
      if (G.mode === 'playing' && !G.frozen) togglePause();
    });
  }

  // ================================================================== RENDER
  var STARS = [];
  (function () {
    for (var i = 0; i < 90; i++) {
      STARS.push({ x: hash(i * 3.1) * W, y: hash(i * 7.7 + 2) * 300, r: 1 + hash(i * 1.3 + 5) * 1.6, p: hash(i) * 6.28, s: 0.6 + hash(i + 9) * 2.2 });
    }
  })();
  var SIGN_TEXTS = ['NEON', '24H', 'RAMEN', 'CAT', '달빛', '夜', 'BAR', 'LIVE', '홈런'];

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function tri(x1, y1, x2, y2, x3, y3) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
  }

  function drawSun(x, y, r) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    var g = ctx.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, '#ffe27a');
    g.addColorStop(0.45, '#ff5fd0');
    g.addColorStop(1, '#7c3dff');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = '#180a3e';
    for (var i = 0; i < 7; i++) {
      var sy = y + 10 + i * i * 2.1 + i * 6;
      ctx.fillRect(x - r, sy, r * 2, 2.5 + i * 1.4);
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,95,208,0.30)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawSkyline(off, baseY, minH, maxH, bw, color, lit, seed, signs, t) {
    var first = Math.floor(off / bw) - 1;
    var last = first + Math.ceil(W / bw) + 3;
    for (var i = first; i <= last; i++) {
      var r1 = hash(i * 1.37 + seed), r2 = hash(i * 2.11 + seed * 3.3), r3 = hash(i * 5.7 + seed);
      var h = minH + r1 * (maxH - minH);
      var x = i * bw - off + (r2 - 0.5) * bw * 0.3;
      var w = bw * (0.62 + r3 * 0.34);
      var top = baseY - h;
      ctx.fillStyle = color;
      ctx.fillRect(x, top, w, h + (H - baseY) + 10);
      if (r2 > 0.7) {
        ctx.fillStyle = color;
        ctx.fillRect(x + w * 0.22, top - 16, 3, 16);
        ctx.fillStyle = lit;
        ctx.fillRect(x + w * 0.22 - 1.5, top - 20, 6, 4);
      }
      var cols = Math.max(2, Math.floor(w / 15));
      var rows = Math.min(14, Math.floor(h / 17));
      for (var c = 0; c < cols; c++) {
        for (var rr = 0; rr < rows; rr++) {
          var hv = hash(i * 13.3 + c * 7.1 + rr * 3.7 + seed);
          if (hv > 0.74) {
            ctx.globalAlpha = 0.3 + hv * 0.5;
            ctx.fillStyle = lit;
            ctx.fillRect(x + 5 + c * (w - 10) / cols, top + 8 + rr * 16, 5, 7);
          }
        }
      }
      ctx.globalAlpha = 1;
      if (signs && r3 > 0.56 && t != null) {
        var txt = SIGN_TEXTS[Math.floor(hash(i * 3.37 + seed) * SIGN_TEXTS.length) % SIGN_TEXTS.length];
        if (Math.sin(t * 2.3 + i * 1.7) < 0.94) {
          var sx = x + w * 0.5 - 18, sy = top + 24 + (i % 3) * 26;
          ctx.save();
          ctx.font = '900 11px ' + FONT;
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          var tw = ctx.measureText(txt).width + 12;
          var sc = i % 2 ? '#5ff3ff' : '#ff6ae0';
          ctx.shadowColor = sc; ctx.shadowBlur = 10;
          ctx.strokeStyle = sc; ctx.lineWidth = 1.6;
          ctx.strokeRect(sx, sy - 9, tw, 18);
          ctx.fillStyle = sc;
          ctx.fillText(txt, sx + 6, sy + 0.5);
          ctx.restore();
        }
      }
    }
  }

  function drawBackground(t, cam) {
    // sky
    var g = ctx.createLinearGradient(0, 0, 0, GROUND + 30);
    g.addColorStop(0, '#04021a');
    g.addColorStop(0.42, '#170a3c');
    g.addColorStop(0.78, '#431363');
    g.addColorStop(1, '#8a1c74');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // stars
    for (var i = 0; i < STARS.length; i++) {
      var st = STARS[i];
      var a = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * st.s + st.p));
      ctx.fillStyle = 'rgba(190,225,255,' + a.toFixed(3) + ')';
      ctx.fillRect(st.x, st.y, st.r, st.r);
    }

    // synthwave sun
    drawSun(716, 232, 124);

    // skyline layers (parallax)
    drawSkyline(cam * 0.08, GROUND - 16, 70, 150, 78, '#180b38', 'rgba(130,100,230,0.55)', 3.1, false, t);
    drawSkyline(cam * 0.22, GROUND - 4, 95, 215, 104, '#1d0d46', 'rgba(95,243,255,0.72)', 11.7, true, t);
    drawSkyline(cam * 0.46, GROUND + 26, 70, 190, 148, '#130a2e', 'rgba(255,95,224,0.62)', 23.3, false, t);

    // abyss below the roof line
    var ag = ctx.createLinearGradient(0, GROUND, 0, H);
    ag.addColorStop(0, '#120a2e');
    ag.addColorStop(0.55, '#070418');
    ag.addColorStop(1, '#02010a');
    ctx.fillStyle = ag;
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = 'rgba(124,77,255,0.10)';
    ctx.fillRect(0, GROUND, W, 22);
    for (var k = 0; k < 26; k++) {
      var lx = ((k * 173.3 - cam * 0.5) % (W + 100) + (W + 100)) % (W + 100) - 50;
      var ly = GROUND + 34 + hash(k * 4.7) * 76;
      var la = 0.16 + 0.32 * (0.5 + 0.5 * Math.sin(t * 1.7 + k * 1.9));
      ctx.fillStyle = 'rgba(255,190,255,' + la.toFixed(3) + ')';
      ctx.fillRect(lx, ly, 2.4, 2.4);
    }
  }

  function drawRoof(pl, cam, t) {
    var x = pl.x - cam, w = pl.w, top = pl.y;
    if (x > W || x + w < 0) return;
    var g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#1b1250');
    g.addColorStop(0.4, '#110a34');
    g.addColorStop(1, '#060314');
    ctx.fillStyle = g;
    ctx.fillRect(x, top, w, H - top);
    // panel grid
    ctx.strokeStyle = 'rgba(110,95,210,0.20)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var yy = top + 30; yy < H; yy += 30) { ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); }
    var bx0 = Math.floor(pl.x / 52) * 52;
    for (var bx = bx0; bx < pl.x + w; bx += 52) {
      var sx = Math.max(x, bx - cam) + 0.5;
      if (sx > x + 1 && sx < x + w - 1) { ctx.moveTo(sx, top + 6); ctx.lineTo(sx, Math.min(H, top + 150)); }
    }
    ctx.stroke();
    // neon top edge
    ctx.save();
    ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#5ff3ff';
    ctx.fillRect(x, top - 4, w, 5);
    ctx.restore();
    ctx.fillStyle = 'rgba(230,252,255,0.9)';
    ctx.fillRect(x, top - 4, w, 1.5);
    // pink end caps
    ctx.save();
    ctx.shadowColor = '#ff3fd8'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff5fe0';
    ctx.fillRect(x - 2, top - 4, 4, 30);
    ctx.fillRect(x + w - 2, top - 4, 4, 30);
    ctx.restore();
    // front-face vent panels
    var d0 = Math.ceil(pl.x / 240);
    for (var k = d0; k * 240 < pl.x + w; k++) {
      var dx = k * 240 - cam + 40;
      if (dx < x + 16 || dx + 86 > x + w - 16) continue;
      var dy = top + 26;
      ctx.fillStyle = 'rgba(12,8,40,0.85)';
      roundRect(dx, dy, 86, 26, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(95,243,255,0.35)'; ctx.lineWidth = 1.2; roundRect(dx, dy, 86, 26, 6); ctx.stroke();
      for (var s = 0; s < 5; s++) {
        var on = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + k * 1.7 + s * 2.1));
        ctx.fillStyle = s % 2 ? 'rgba(255,95,224,' + on.toFixed(2) + ')' : 'rgba(95,243,255,' + on.toFixed(2) + ')';
        ctx.fillRect(dx + 8 + s * 15, dy + 9, 9, 8);
      }
    }
  }

  function drawHover(pl, cam, t) {
    var x = pl.x - cam, y = pl.y, w = pl.w;
    if (x > W || x + w < 0) return;
    for (var i = 0; i < 3; i++) {
      var tx = x + w * (0.2 + i * 0.3);
      var fl = 0.65 + 0.35 * Math.sin(t * 14 + i * 2 + pl.x);
      var g = ctx.createLinearGradient(0, y + 15, 0, y + 15 + 26 * fl);
      g.addColorStop(0, 'rgba(95,243,255,0.55)');
      g.addColorStop(1, 'rgba(95,243,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(tx - 7, y + 15); ctx.lineTo(tx + 7, y + 15); ctx.lineTo(tx, y + 15 + 26 * fl); ctx.closePath(); ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = '#ffcc4d'; ctx.shadowBlur = 16;
    roundRect(x, y, w, 17, 8.5);
    ctx.fillStyle = '#241a5c'; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,204,77,0.78)'; ctx.lineWidth = 1.6; roundRect(x, y, w, 17, 8.5); ctx.stroke();
    ctx.fillStyle = '#ffd866';
    roundRect(x + 8, y + 1.5, w - 16, 3, 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(95,243,255,0.9)';
    ctx.beginPath(); ctx.arc(x + 10, y + 12, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w - 10, y + 12, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawLift(pl, cam, t) {
    var x = pl.x - cam, y = platformTop(pl), w = pl.w;
    if (x > W || x + w < 0) return;
    var jf = 0.55 + 0.45 * Math.sin(t * 16 + pl.phase);
    var g = ctx.createLinearGradient(0, y + 14, 0, y + 14 + 30 * jf);
    g.addColorStop(0, 'rgba(124,77,255,0.6)');
    g.addColorStop(1, 'rgba(124,77,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 14); ctx.lineTo(x + w - 16, y + 14); ctx.lineTo(x + w - 28, y + 14 + 30 * jf); ctx.lineTo(x + 28, y + 14 + 30 * jf); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.shadowColor = '#7c4dff'; ctx.shadowBlur = 18;
    roundRect(x, y, w, 15, 7.5);
    ctx.fillStyle = '#2c1c70'; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(180,150,255,0.85)'; ctx.lineWidth = 1.6; roundRect(x, y, w, 15, 7.5); ctx.stroke();
    ctx.fillStyle = '#c7a6ff';
    roundRect(x + 10, y + 1.5, w - 20, 3, 1.5); ctx.fill();
    var bl = 0.5 + 0.5 * Math.sin(t * 8 + pl.phase);
    ctx.fillStyle = 'rgba(95,243,255,' + (0.35 + 0.65 * bl).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(x + 9, y + 10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w - 9, y + 10, 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawBoost(b, cam, t) {
    var x = b.x - cam, w = b.w;
    if (x > W + 30 || x + w < -30) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, GROUND - 18, w, 18); ctx.clip();
    ctx.fillStyle = 'rgba(34,230,255,0.16)';
    ctx.fillRect(x, GROUND - 18, w, 18);
    var shift = (t * 110) % 34;
    ctx.strokeStyle = b.used ? 'rgba(95,243,255,0.28)' : 'rgba(120,246,255,0.95)';
    ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (!b.used) { ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 12; }
    for (var cx = x - 34 + shift; cx < x + w + 20; cx += 34) {
      ctx.beginPath();
      ctx.moveTo(cx, GROUND - 15);
      ctx.lineTo(cx + 12, GROUND - 9);
      ctx.lineTo(cx, GROUND - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCoin(c, cam, t) {
    var x = c.x - cam;
    if (c.taken || x < -30 || x > W + 30) return;
    var y = c.y + Math.sin(t * 3 + c.ph) * 3;
    var sc = 0.72 + 0.28 * Math.abs(Math.cos(t * 5 + c.ph));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, 1);
    ctx.shadowColor = '#ffcc4d'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 9.6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff0a8';
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.8, 0); ctx.lineTo(0, 6); ctx.lineTo(-4.8, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawPickup(pk, cam, t) {
    var x = pk.x - cam;
    if (pk.taken || x < -50 || x > W + 50) return;
    var y = pk.y + Math.sin(t * 2.6) * 5;
    var pulse = 0.5 + 0.5 * Math.sin(t * 4);
    var col = pk.type === 'magnet' ? '#22e6ff' : '#ffcc4d';
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = 18;
    ctx.strokeStyle = col; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 24 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(10,8,40,0.55)'; ctx.fill();
    ctx.shadowBlur = 0;
    if (pk.type === 'magnet') {
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#ff5f7a'; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.arc(x, y - 1, 9, 0, Math.PI); ctx.stroke();
      ctx.fillStyle = '#ff5f7a';
      ctx.fillRect(x - 12.2, y - 12, 6.5, 12);
      ctx.fillRect(x + 5.7, y - 12, 6.5, 12);
      ctx.fillStyle = '#e8fbff';
      ctx.fillRect(x - 12.2, y - 12, 6.5, 4);
      ctx.fillRect(x + 5.7, y - 12, 6.5, 4);
    } else {
      ctx.fillStyle = '#ffcc4d'; ctx.strokeStyle = '#fff6cf'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y - 12);
      ctx.lineTo(x + 10, y - 7.5);
      ctx.lineTo(x + 10, y + 1.5);
      ctx.quadraticCurveTo(x + 9, y + 8, x, y + 12.5);
      ctx.quadraticCurveTo(x - 9, y + 8, x - 10, y + 1.5);
      ctx.lineTo(x - 10, y - 7.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a4a00';
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 2.2, y - 1.2); ctx.lineTo(x + 7, y - 0.6); ctx.lineTo(x + 3.4, y + 2.6); ctx.lineTo(x + 4.4, y + 7.2); ctx.lineTo(x, y + 4.6); ctx.lineTo(x - 4.4, y + 7.2); ctx.lineTo(x - 3.4, y + 2.6); ctx.lineTo(x - 7, y - 0.6); ctx.lineTo(x - 2.2, y - 1.2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawObstacle(ob, cam, t) {
    if (ob.dead) return;
    var x = ob.x - cam;
    if (x > W + 40 || x + ob.w < -40) return;
    if (ob.type === 'barrier' || ob.type === 'tall') {
      var w = ob.w, top = ob.top, h = ob.bottom - ob.top;
      var col = ob.type === 'barrier' ? '#ff3b5c' : '#ff5fe0';
      var col2 = ob.type === 'barrier' ? '#ffcc4d' : '#5ff3ff';
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 14;
      roundRect(x, top, w, h, 6);
      ctx.fillStyle = '#2b0c2b';
      ctx.fill();
      ctx.restore();
      ctx.save();
      roundRect(x, top, w, h, 6); ctx.clip();
      ctx.strokeStyle = col2; ctx.lineWidth = 5; ctx.globalAlpha = 0.85;
      for (var k = -h; k < w + h; k += 16) {
        ctx.beginPath(); ctx.moveTo(x + k, ob.bottom); ctx.lineTo(x + k + h, top); ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      roundRect(x, top, w, h, 6); ctx.stroke();
      ctx.restore();
      var bl = 0.5 + 0.5 * Math.sin(t * 9 + ob.x);
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 14 + bl * 10;
      ctx.fillStyle = bl > 0.5 ? '#ffffff' : col;
      ctx.beginPath(); ctx.arc(x + w / 2, top - 6, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (ob.type === 'tall') {
        ctx.save();
        ctx.translate(x + w / 2, top + h * 0.42);
        ctx.rotate(Math.PI / 4);
        var cs = 9 + bl * 3;
        ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 14;
        ctx.fillStyle = '#bff7ff';
        ctx.fillRect(-cs / 2, -cs / 2, cs, cs);
        ctx.restore();
      }
    } else if (ob.type === 'laser') {
      var lx = x, lw = ob.w, cx = x + lw / 2;
      ctx.save();
      ctx.shadowColor = '#ff2d6f'; ctx.shadowBlur = 16;
      roundRect(cx - 22, ob.top - 14, 44, 18, 7);
      ctx.fillStyle = '#3a0d2e'; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#ff6a9a'; ctx.lineWidth = 1.8; roundRect(cx - 22, ob.top - 14, 44, 18, 7); ctx.stroke();
      ctx.fillStyle = '#ffe1ea';
      ctx.beginPath(); ctx.arc(cx, ob.top + 9, 2.6, 0, Math.PI * 2); ctx.fill();
      var fl = 0.65 + 0.35 * Math.sin(t * 34);
      ctx.save();
      ctx.shadowColor = '#ff2d6f'; ctx.shadowBlur = 12;
      for (var i2 = 0; i2 < 3; i2++) {
        var bx = lx + 3 + i2 * ((lw - 6) / 2);
        ctx.strokeStyle = 'rgba(255,70,120,' + (i2 === 1 ? 0.95 : 0.25 + 0.6 * fl).toFixed(2) + ')';
        ctx.lineWidth = i2 === 1 ? 3 : 1.6;
        ctx.beginPath();
        ctx.moveTo(bx, ob.top + 4);
        ctx.lineTo(bx + Math.sin(t * 22 + i2 * 1.7) * 2.2, ob.bottom);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.shadowColor = '#ff2d6f'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#ff9ab8';
      ctx.fillRect(lx - 3, ob.bottom - 3, lw + 6, 5);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,80,130,' + (0.28 + 0.2 * Math.sin(t * 8)).toFixed(2) + ')';
      for (var q = 0; q < 2; q++) {
        var ax = lx + 4 + q * 11;
        ctx.beginPath(); ctx.moveTo(ax, ob.bottom + 5); ctx.lineTo(ax + 5, ob.bottom + 12); ctx.lineTo(ax + 10, ob.bottom + 5); ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawTrail(t) {
    var tr = G.trail;
    if (tr.length < 3) return;
    var fever = G.feverTimer > 0;
    ctx.save();
    ctx.lineCap = 'round';
    // soft neon afterglow pass under the crisp trail
    ctx.shadowColor = fever ? '#ff6fe0' : '#ffcc4d';
    for (var pass = 0; pass < 2; pass++) {
      ctx.shadowBlur = pass === 0 ? 18 : 0;
      for (var i = tr.length - 1; i >= 1; i--) {
        var a = tr[i], b = tr[i - 1];
        var k = i / tr.length;
        var ax = a.x - i * 2.9, ay = a.y + Math.sin(t * 14 - i * 0.7) * 2.4;
        var bx = b.x - (i - 1) * 2.9, by = b.y + Math.sin(t * 14 - (i - 1) * 0.7) * 2.4;
        ctx.strokeStyle = fever ? 'hsl(' + ((t * 220 + i * 22) % 360) + ',100%,68%)' : (i % 2 ? '#ffb347' : '#ffcc4d');
        ctx.globalAlpha = pass === 0 ? (1 - k) * 0.45 : (1 - k * 0.82);
        ctx.lineWidth = pass === 0 ? 13 * (1 - k) + 4 : 7.5 * (1 - k) + 2;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCatRun(t, air, p) {
    var run = p.grounded ? Math.sin(p.runPhase) : 0;
    var run2 = p.grounded ? Math.sin(p.runPhase + Math.PI) : 0;

    // tail
    ctx.save();
    ctx.strokeStyle = '#ff6ad5'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.shadowColor = '#ff3fd8'; ctx.shadowBlur = 8;
    var tw = Math.sin(t * 6) * 5;
    ctx.beginPath();
    ctx.moveTo(-9, -30);
    ctx.quadraticCurveTo(-26, -34 + tw, -30, air ? -20 : -32 + tw * 0.6);
    ctx.stroke();
    ctx.restore();

    // legs
    function leg(swing, back) {
      var hx = back ? -5 : 4, hy = -22;
      var fx, fy;
      if (air) { fx = hx + (back ? -9 : 12); fy = back ? -8 : -11; }
      else { fx = hx + swing * 13; fy = -1 - Math.max(0, swing) * 5; }
      var kx = (hx + fx) / 2 + (air ? (back ? -2 : 5) : 4);
      var ky = (hy + fy) / 2 + (back ? 1 : 2);
      ctx.strokeStyle = back ? '#2c1f80' : '#4a38c8';
      ctx.lineWidth = 5.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = '#5ff3ff';
      ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    leg(run2, true);

    // body
    ctx.fillStyle = '#2d2184';
    roundRect(-11, -41, 23, 25, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(95,243,255,0.55)'; ctx.lineWidth = 1.5; roundRect(-11, -41, 23, 25, 9); ctx.stroke();
    var cg = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.fillStyle = 'rgba(95,243,255,' + (0.55 + cg * 0.4).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(2, -30, 4 + cg, 0, Math.PI * 2); ctx.fill();

    // arm
    ctx.strokeStyle = '#4a38c8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(4, -36); ctx.lineTo(4 + (air ? 12 : run * 11), air ? -47 : -29); ctx.stroke();

    leg(run, false);

    // head + ears
    var hx2 = 4, hy2 = -47 + (p.grounded ? Math.sin(p.runPhase * 2) * 1.2 : 0);
    ctx.fillStyle = '#2d2184';
    tri(-7, -54, -11, -68, 1, -59);
    tri(5, -58, 12, -70, 15, -56);
    ctx.fillStyle = '#ff7ad9';
    tri(-6, -57, -9, -65, -2, -60);
    tri(6, -60, 11, -67, 13, -59);
    ctx.fillStyle = '#3a2ba6';
    ctx.beginPath(); ctx.arc(hx2, hy2, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(95,243,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    // visor
    ctx.save();
    ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#5ff3ff';
    roundRect(hx2 - 4, hy2 - 5, 17, 7.5, 3.7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(hx2 - 1, hy2 - 3.5, 6, 2, 1); ctx.fill();
    ctx.fillStyle = '#ff9fe6';
    ctx.beginPath(); ctx.arc(hx2 + 11, hy2 + 4, 1.9, 0, Math.PI * 2); ctx.fill();
    // scarf knot
    ctx.fillStyle = '#ffb347';
    roundRect(-6, -43, 15, 6, 3); ctx.fill();

    // gliding energy fins
    if (p.glide) {
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = 'rgba(95,243,255,0.75)';
      ctx.shadowColor = '#22e6ff'; ctx.shadowBlur = 12;
      tri(-6, -38, -24, -30 + Math.sin(t * 20) * 2, -4, -30);
      tri(10, -38, 26, -32 + Math.sin(t * 20 + 1) * 2, 8, -30);
      ctx.restore();
    }
  }

  function drawCatSlide(t) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(-2, -1, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.strokeStyle = '#ff6ad5'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.shadowColor = '#ff3fd8'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(-18, -12); ctx.quadraticCurveTo(-32, -16, -36, -26 + Math.sin(t * 14) * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#2c1f80'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, -9); ctx.lineTo(-33, -4); ctx.stroke();
    ctx.fillStyle = '#5ff3ff'; ctx.beginPath(); ctx.arc(-34, -3.5, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2d2184';
    roundRect(-22, -23, 40, 17, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(95,243,255,0.55)'; ctx.lineWidth = 1.5; roundRect(-22, -23, 40, 17, 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(95,243,255,0.8)'; ctx.lineWidth = 1.6;
    for (var i = 0; i < 3; i++) {
      var sx = -28 - i * 9 - ((t * 60) % 9);
      ctx.beginPath(); ctx.moveTo(sx, -18 + i * 5); ctx.lineTo(sx - 9, -18 + i * 5); ctx.stroke();
    }
    var hx = 14, hy = -17;
    ctx.fillStyle = '#2d2184';
    tri(hx - 6, hy - 8, hx - 16, hy - 16, hx + 2, hy - 11);
    tri(hx - 1, hy - 11, hx - 8, hy - 20, hx + 7, hy - 12);
    ctx.fillStyle = '#ff7ad9';
    tri(hx - 4, hy - 10, hx - 11, hy - 15, hx - 1, hy - 11);
    ctx.fillStyle = '#3a2ba6';
    ctx.beginPath(); ctx.arc(hx, hy, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(95,243,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save();
    ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#5ff3ff';
    roundRect(hx - 1, hy - 4, 16, 7, 3.5); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(hx + 3, hy - 2.6, 5, 1.8, 0.9); ctx.fill();
    ctx.strokeStyle = '#4a38c8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(28, -3); ctx.stroke();
    ctx.fillStyle = '#5ff3ff'; ctx.beginPath(); ctx.arc(29, -2.5, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  function drawShieldAura(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    var r = 46 + Math.sin(t * 8) * 2;
    ctx.shadowColor = '#ffcc4d'; ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(255,204,77,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,204,77,0.10)'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.setLineDash([12, 12]); ctx.lineDashOffset = -t * 46;
    ctx.strokeStyle = 'rgba(255,240,180,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r - 8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawMagnetAura(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    var ph = (t * 90) % 60;
    ctx.strokeStyle = 'rgba(34,230,255,0.5)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]); ctx.lineDashOffset = t * 40;
    ctx.globalAlpha = 0.75 * (1 - ph / 60);
    ctx.beginPath(); ctx.arc(0, 0, 58 + ph, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawFeverAura(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      var a0 = t * 5 + i * Math.PI / 3;
      ctx.strokeStyle = 'hsl(' + ((t * 240 + i * 60) % 360) + ',100%,65%)';
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(0, 0, 45, a0, a0 + 0.62); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayer(t) {
    var p = G.player;
    var feet = p.py;
    drawTrail(t);
    ctx.save();
    ctx.translate(PLAYER_X, feet);
    if (p.sliding && p.grounded) {
      drawCatSlide(t);
    } else {
      if (p.spinT >= 0 && p.spinT < 0.42) {
        var ang = (p.spinT / 0.42) * Math.PI * 2;
        ctx.translate(0, -34); ctx.rotate(ang); ctx.translate(0, 34);
      }
      drawCatRun(t, !p.grounded, p);
    }
    ctx.restore();
    var cy = feet - (p.sliding && p.grounded ? 16 : 33);
    if (G.shieldTimer > 0) drawShieldAura(PLAYER_X, cy, t);
    if (G.magnetTimer > 0) drawMagnetAura(PLAYER_X, cy, t);
    if (G.feverTimer > 0) drawFeverAura(PLAYER_X, cy, t);
  }

  function drawParticles(cam) {
    for (var i = 0; i < G.particles.length; i++) {
      var q = G.particles[i];
      var a = clamp(q.life / q.maxLife, 0, 1);
      var x = q.x - cam;
      if (q.kind === 'ring') {
        ctx.strokeStyle = q.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = 3 * a + 1;
        ctx.beginPath(); ctx.arc(x, q.y, q.size * (1.6 - a), 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = q.color;
        ctx.fillRect(x - q.size / 2, q.y - q.size / 2, q.size, q.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(cam) {
    if (!G.floaters.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 18px ' + FONT;
    for (var i = 0; i < G.floaters.length; i++) {
      var f = G.floaters[i];
      var a = clamp(f.life / f.maxLife, 0, 1);
      var x = f.x - cam;
      if (x < -60 || x > W + 60) continue;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8,4,26,0.8)';
      ctx.strokeText(f.text, x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, f.y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFeverOverlay(t) {
    ctx.save();
    var hue = (t * 160) % 360;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'hsla(' + hue + ',100%,60%,0.10)');
    g.addColorStop(0.5, 'hsla(' + ((hue + 120) % 360) + ',100%,60%,0.04)');
    g.addColorStop(1, 'hsla(' + ((hue + 240) % 360) + ',100%,60%,0.10)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'hsla(' + hue + ',100%,65%,' + (0.5 + 0.35 * Math.sin(t * 12)).toFixed(2) + ')';
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.restore();
  }

  function drawSpeedLines(t) {
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < 12; i++) {
      var y = ((i * 97 + 31) % 400) + 24;
      var x = W + 200 - ((t * (1100 + (i % 4) * 160) + i * 211) % (W + 500));
      var len = 70 + (i % 4) * 34;
      ctx.strokeStyle = 'rgba(180,240,255,' + (0.2 + (i % 3) * 0.08) + ')';
      ctx.lineWidth = 2 + (i % 2);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBanner(t) {
    var b = G.banner;
    if (!b) return;
    var k = clamp(b.t / b.dur, 0, 1);
    var alpha = k > 0.8 ? (1 - k) / 0.2 : Math.min(1, k / 0.08);
    var scale = k < 0.15 ? (0.6 + (k / 0.15) * 0.5) : (k > 0.8 ? 1.1 - ((k - 0.8) / 0.2) * 0.15 : 1.08 - k * 0.08);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(W / 2, 148 - k * 12);
    ctx.scale(scale, scale);
    ctx.font = '900 50px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 9; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(8,4,26,0.85)';
    var txt = T(b.key);
    ctx.strokeText(txt, 0, 0);
    if (b.hue) {
      var gr = ctx.createLinearGradient(-180, 0, 180, 0);
      for (var i = 0; i <= 6; i++) gr.addColorStop(i / 6, 'hsl(' + ((t * 160 + i * 60) % 360) + ',100%,66%)');
      ctx.fillStyle = gr;
    } else {
      ctx.fillStyle = b.color || '#5ff3ff';
    }
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  }

  function render() {
    if (!ctx) return;
    var t = G.anim, cam = G.scrollX;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var shx = 0, shy = 0;
    if (G.shake > 0) {
      shx = (Math.sin(G.anim * 93) * 0.5 + (rng() - 0.5)) * 20 * G.shake;
      shy = (Math.cos(G.anim * 71) * 0.5 + (rng() - 0.5)) * 16 * G.shake;
    }

    ctx.save();
    ctx.translate(shx, shy);
    drawBackground(t, cam);

    var i, pl;
    for (i = 0; i < G.platforms.length; i++) {
      pl = G.platforms[i];
      if (pl.kind === 'roof') drawRoof(pl, cam, t);
    }
    for (i = 0; i < G.boosts.length; i++) drawBoost(G.boosts[i], cam, t);
    for (i = 0; i < G.platforms.length; i++) {
      pl = G.platforms[i];
      if (pl.kind === 'hover') drawHover(pl, cam, t);
      else if (pl.kind === 'lift') drawLift(pl, cam, t);
    }
    for (i = 0; i < G.coins.length; i++) drawCoin(G.coins[i], cam, t);
    for (i = 0; i < G.pickups.length; i++) drawPickup(G.pickups[i], cam, t);
    for (i = 0; i < G.obstacles.length; i++) drawObstacle(G.obstacles[i], cam, t);
    if (G.player) drawPlayer(t);
    drawParticles(cam);
    drawFloaters(cam);
    ctx.restore();

    if (G.feverTimer > 0) drawFeverOverlay(t);
    if (G.boostTimer > 0) drawSpeedLines(t);
    if (G.flash > 0) {
      ctx.fillStyle = 'rgba(255,60,90,' + (G.flash * 0.4).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    drawBanner(t);
  }

  // ================================================================== main loop
  var last = 0;
  function tick(dt) {
    G.anim += dt;
    if (G.mode === 'playing') {
      if (!G.frozen) simulateStep(dt);
    } else if (G.mode === 'start') {
      attractTick(dt);
    } else if (G.mode === 'over') {
      updateFx(dt);
      if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.6);
      if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 3.2);
      if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
    }
  }
  function frame(now) {
    global.requestAnimationFrame(frame);
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (dt > 0) tick(dt);
    render();
    updateHud();
  }

  // ================================================================== init
  function init() {
    cv = el('game');
    ctx = cv.getContext('2d');
    S = loadSave();
    audio = new global.NeonAudio();
    audio.setMuted(S.muted);
    G.player = newPlayer();
    bindUi();
    applyLang();
    fitStage();
    toStart();
    var isTouch = ('ontouchstart' in global) || (navigator.maxTouchPoints > 0) || (global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
    document.body.classList.toggle('touch-device', !!isTouch);
    global.requestAnimationFrame(frame);
  }

  // ================================================================== public test hooks
  function withPlayer(o) {
    if (!o) return;
    var p = G.player;
    ['py', 'vy', 'grounded', 'jumps', 'sliding', 'slideT', 'slideElapsed', 'slideQueued', 'glide', 'spinT', 'coyote', 'runPhase'].forEach(function (k) {
      if (o[k] !== undefined) p[k] = o[k];
    });
    if (o.platform === null) p.platform = null;
  }

  var NR = {
    version: VERSION,
    get state() { return G.mode; },
    get score() { return Math.floor(G.score); },
    get scoreRaw() { return G.score; },
    get meters() { return G.meters; },
    get runCoins() { return G.runCoins; },
    get best() { return S.best; },
    get coins() { return S.coins; },
    get earned() { return S.earned; },
    get runs() { return S.runs; },
    get fever() { return G.fever; },
    get feverTimer() { return G.feverTimer; },
    get magnetTimer() { return G.magnetTimer; },
    get shieldTimer() { return G.shieldTimer; },
    get boostTimer() { return G.boostTimer; },
    get speed() { return G.speed; },
    get ramp() { return difficulty(); },
    get baseSpeed() { return baseSpeed(); },
    get lang() { return S.lang; },
    get muted() { return S.muted; },
    get audioState() { return audio && audio.ctx ? audio.ctx.state : 'none'; },
    get musicOn() { return !!(audio && audio.musicOn); },
    get upgrades() { return { magnet: S.upgrades.magnet, lucky: S.upgrades.lucky, shield: S.upgrades.shield, fever: S.upgrades.fever }; },
    get player() {
      var p = G.player;
      return { py: p.py, vy: p.vy, grounded: p.grounded, jumps: p.jumps, sliding: p.sliding, glide: p.glide, spinT: p.spinT, platform: p.platform ? p.platform.kind : null };
    },
    get shopOpen() { return G.shopOpen; },
    get newBest() { return G.newBest; },
    get deathReason() { return G.deathReason; },
    get finalScore() { return G.finalScore; },
    get finalCoins() { return G.finalCoins; },
    get finalMeters() { return G.finalMeters; },
    get banner() { return G.banner ? G.banner.key : null; },
    get worldX() { return G.scrollX + PLAYER_X; },

    start: function (force) { startGame(!!force); },
    pause: togglePause,
    toStart: toStart,
    pressJump: pressJump,
    releaseJump: releaseJump,
    pressSlide: pressSlide,
    releaseSlide: function () { input.slideHeld = false; },
    holdSlide: function (b) { input.slideHeld = !!b; },
    simulate: simulate,
    openShop: openShop,
    closeShop: closeShop,
    buyUpgrade: buyUpgrade,
    toggleLang: toggleLang,
    toggleMute: toggleMute,
    magnetDur: magnetDur,
    shieldDur: shieldDur,
    feverDur: feverDur,
    luckyChance: luckyChance,
    nextCost: nextCost,

    debug: {
      clearEntities: function () {
        G.platforms = []; G.coins = []; G.obstacles = []; G.pickups = []; G.boosts = []; G.particles = []; G.floaters = []; G.banners = null; G.banner = null;
        G.genX = 1e9; G.nextPowerX = 1e12; G.nextBoostX = 1e12;
      },
      addRoof: function (x, w, y) { var pl = { x: x, w: w, y: y == null ? GROUND : y, kind: 'roof' }; G.platforms.push(pl); return pl; },
      addHover: function (x, w, y) { var pl = { x: x, w: w, y: y, kind: 'hover' }; G.platforms.push(pl); return pl; },
      addLift: function (x, w, y0, amp, omega, phase) { var pl = { x: x, w: w, y0: y0 == null ? 389 : y0, amp: amp == null ? 30 : amp, omega: omega == null ? 1.5 : omega, phase: phase || 0, kind: 'lift' }; G.platforms.push(pl); return pl; },
      addCoin: function (x, y) { var c = mkCoin(x, y); G.coins.push(c); return c; },
      addBarrier: function (x) { var ob = mkObstacle('barrier', x); G.obstacles.push(ob); return ob; },
      addTall: function (x) { var ob = mkObstacle('tall', x); G.obstacles.push(ob); return ob; },
      addLaser: function (x) { var ob = mkObstacle('laser', x); G.obstacles.push(ob); return ob; },
      addPickup: function (type, x, y) { var pk = { type: type, x: x, y: y, taken: false }; G.pickups.push(pk); return pk; },
      addBoost: function (x) { var b = { x: x, w: 92, used: false }; G.boosts.push(b); return b; },
      setPlayer: withPlayer,
      setScroll: function (x) { G.scrollX = x; G.meters = x / PX_PER_M; },
      setMeters: function (m) { G.meters = m; G.scrollX = m * PX_PER_M; },
      setFever: function (v) { G.fever = v; },
      forceFever: function () { if (G.mode === 'playing') startFever(); },
      setTimers: function (o) {
        if (!o) return;
        if (o.magnet != null) G.magnetTimer = o.magnet;
        if (o.shield != null) G.shieldTimer = o.shield;
        if (o.boost != null) G.boostTimer = o.boost;
        if (o.fever != null) G.feverTimer = o.fever;
      },
      setRandom: function (fn) { rngFn = typeof fn === 'function' ? fn : Math.random; },
      freeze: function (b) { G.frozen = !!b; },
      step: function (dt) { simulateStep(dt); },
      die: function (why) { die(why || 'hit'); },
      platformTop: function (i) { return platformTop(G.platforms[i]); },
      generateAhead: generateAhead,
      setGenX: function (x) { G.genX = x; },
      setNext: function (powerX, boostX) { G.nextPowerX = powerX; G.nextBoostX = boostX; },
      setSpeedMeter: function (m) { G.meters = m; },
      playerWorldX: function () { return G.scrollX + PLAYER_X; },
      addCoins: function (n) { S.coins = Math.max(0, S.coins + n); if (n > 0) S.earned += n; persist(); renderShop(); refreshStart(); },
      setSave: setSave,
      resetSave: function () { S = defaultSave(); persist(); textCache = {}; applyLang(); renderShop(); refreshStart(); },
      setUpgrades: function (u) { UPG_KEYS.forEach(function (k) { if (u[k] != null) S.upgrades[k] = clamp(Math.floor(u[k]), 0, UPG[k].max); }); persist(); renderShop(); refreshStart(); },
      world: function () {
        return {
          scrollX: G.scrollX, genX: G.genX, meters: G.meters,
          platforms: G.platforms.map(function (pl) { return { x: pl.x, w: pl.w, y: pl.kind === 'lift' ? platformTop(pl) : pl.y, y0: pl.y0, kind: pl.kind }; }),
          obstacles: G.obstacles.filter(function (o) { return !o.dead; }).map(function (o) { return { type: o.type, x: o.x, w: o.w, top: o.top, bottom: o.bottom, scored: !!o.scored }; }),
          pickups: G.pickups.map(function (p) { return { type: p.type, x: p.x, y: p.y, taken: !!p.taken }; }),
          boosts: G.boosts.map(function (b) { return { x: b.x, w: b.w, used: !!b.used }; }),
          coins: G.coins.filter(function (c) { return !c.taken; }).map(function (c) { return { x: c.x, y: c.y }; })
        };
      }
    }
  };
  global.__NEON__ = NR;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
