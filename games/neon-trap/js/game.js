/* NEON BUBBLE TRAP: 사이버 방 클리어 액션 — original arcade bubble-trap platformer.
   Vanilla JS + Canvas 2D + Web Audio. No external libraries, images or audio assets. */
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 960, H = 540;
  var TAU = Math.PI * 2;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function sign(v) { return v < 0 ? -1 : (v > 0 ? 1 : 0); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function hypot(a, b) { return Math.sqrt(a * a + b * b); }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }

  /* ===================================================================== i18n */
  var I18N = {
    ko: {
      pageTitle: 'NEON BUBBLE TRAP — 사이버 방 클리어 액션 | 오리지널 오락실 버블 트랩 HTML5 웹게임',
      logoSub: '사이버 방 클리어 액션',
      tagline: '버블탄으로 로봇을 가두고 — 터뜨리거나 굴려 연쇄 격파하라!',
      how1t: '버블탄 포획', how1d: 'Z·X·J·K로 에너지 버블탄을 쏴 로봇을 감싸세요. 완전히 가두면 빛나는 구체가 됩니다',
      how2t: '터뜨리기 · 굴리기', how2d: '구체에 다가가면 터지고, 움직이며 닿으면 그 방향으로 굴러가 적을 쓸어버립니다',
      how3t: '연쇄 콤보 ×32', how3d: '폭발이 다른 구체에 닿으면 연쇄 폭발! 배수(×1→×2→×4→×8…)가 치솟고 아이템이 쏟아집니다',
      how4t: 'HURRY UP! 팬텀', how4d: '제한 시간이 다하면 무적 추적자 팬텀이 등장! 목숨 3개, 오락실 동전 순삭 난도',
      pill1: '버블 포획', pill2: '터뜨리기', pill3: '굴려 격파', pill4: '연쇄 콤보', pill5: 'HURRY UP!', pill6: '목숨 · 오락실 난도',
      bestScore: '최고 점수', bestStage: '최고 스테이지', bestChain: '최고 연쇄',
      play: '플레이 시작',
      keysHint: 'A·D / ←→ 이동 · Space·↑·W 점프 · Z·X·J·K 발사 · P 일시정지 · M 소리 · Enter 시작',
      score: 'SCORE', chainWord: 'CHAIN', secUnit: '초', secShort: '초', hurryUp: 'HURRY UP!', goalLabel: 'ALL BOTS',
      hudBots: 'BOTS', buffSpeed: 'SPD', buffPower: 'PWR', buffRapid: 'RPD', buffShield: 'SHD',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중… (제한 시간도 멈춰요)',
      resume: '계속하기', restartStage: '스테이지 다시 시작', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      stageClearBadge: 'STAGE CLEAR', clearTitle: 'STAGE {n} CLEARED',
      clearTime: '남은 시간', clearChain: '최고 연쇄', clearBonus: '보너스', clearTotal: '총 점수',
      clearNote: '보너스 = 남은 시간×20 + 남은 목숨×250 + 500×스테이지 (팬텀 등장 후엔 시간 보너스 0)',
      nextStage: '다음 스테이지',
      newBest: '신기록!', gameOver: 'GAME OVER', finalScore: '점수', finalStage: '스테이지', finalChain: '최고 연쇄', overBest: '최고 점수',
      newGame: '새 게임', retryHint: 'Enter 로 다시 도전 · 동전 한 닢 넣는 기분으로',
      overNote: '스테이지 {n}에서 목숨 3개를 모두 잃었다 · 최고 연쇄 ×{c} — 다음엔 연쇄로 뚫어보자!',
      rotateHint: '가로로 돌리면 게임 화면이 더 커져요', jumpBtn: '점프', fireBtn: '발사',
      ariaPause: '일시정지', ariaMute: '소리 끄기', ariaUnmute: '소리 켜기', ariaLang: '언어 바꾸기',
      ariaLeft: '왼쪽 이동', ariaRight: '오른쪽 이동', ariaJump: '점프', ariaFire: '버블 발사',
      canvasAria: 'NEON BUBBLE TRAP 게임 화면', langLabel: 'English',
      bannerStage: 'STAGE {n}', bannerReady: 'READY!', bannerHurry: 'HURRY UP!', bannerHurrySub: '무적 팬텀 등장!',
      bannerClear: 'STAGE CLEAR!', bannerClearSub: '모든 로봇 격파!',
      lifeLost: 'LIFE LOST!', capturedText: 'TRAPPED!', shieldBreakText: 'SHIELD BREAK!',
      buffGot: { speed: 'SPEED UP!', power: 'POWER UP!', rapid: 'RAPID FIRE!', shield: 'SHIELD ON!' }
    },
    en: {
      pageTitle: 'NEON BUBBLE TRAP — Cyber Room Clear Action | Original HTML5 Arcade Web Game',
      logoSub: 'CYBER ROOM CLEAR ACTION',
      tagline: 'Trap robots in bubble shots — pop them up close or roll them to wipe out the whole room!',
      how1t: 'Bubble shot trap', how1d: 'Shoot energy bubbles with Z·X·J·K to wrap a robot. Fully wrapped, it turns into a glowing orb',
      how2t: 'Pop · Roll', how2d: 'Walk into an orb to pop it, or hit it while moving to roll it across and sweep other robots',
      how3t: 'Chain combo ×32', how3d: 'A blast that touches another orb sets off a chain! The multiplier (×1→×2→×4→×8…) soars and items drop',
      how4t: 'HURRY UP! Phantom', how4d: 'When time runs out, an invincible phantom chaser appears! 3 lives, arcade coin-eating difficulty',
      pill1: 'bubble trap', pill2: 'pop', pill3: 'roll wipe', pill4: 'chain combo', pill5: 'HURRY UP!', pill6: 'lives · arcade hard',
      bestScore: 'Best score', bestStage: 'Best stage', bestChain: 'Best chain',
      play: 'PLAY',
      keysHint: 'A·D / ←→ move · Space·↑·W jump · Z·X·J·K fire · P pause · M sound · Enter start',
      score: 'SCORE', chainWord: 'CHAIN', secUnit: 's', secShort: 's', hurryUp: 'HURRY UP!', goalLabel: 'ALL BOTS',
      hudBots: 'BOTS', buffSpeed: 'SPD', buffPower: 'PWR', buffRapid: 'RPD', buffShield: 'SHD',
      paused: 'PAUSED', pauseNote: 'Catch your breath… (the timer stops too)',
      resume: 'Resume', restartStage: 'Restart stage', menu: 'Main menu', pauseHint: 'P / Esc to resume',
      stageClearBadge: 'STAGE CLEAR', clearTitle: 'STAGE {n} CLEARED',
      clearTime: 'TIME LEFT', clearChain: 'BEST CHAIN', clearBonus: 'BONUS', clearTotal: 'TOTAL SCORE',
      clearNote: 'Bonus = time left ×20 + lives left ×250 + 500 × stage (no time bonus after the phantom appears)',
      nextStage: 'Next stage',
      newBest: 'NEW RECORD!', gameOver: 'GAME OVER', finalScore: 'SCORE', finalStage: 'STAGE', finalChain: 'BEST CHAIN', overBest: 'BEST',
      newGame: 'New game', retryHint: 'Press Enter to retry · drop another coin',
      overNote: 'Lost all 3 lives on stage {n} · best chain ×{c} — break through with a chain next time!',
      rotateHint: 'Rotate to landscape for a bigger view', jumpBtn: 'JUMP', fireBtn: 'FIRE',
      ariaPause: 'Pause', ariaMute: 'Mute sound', ariaUnmute: 'Unmute sound', ariaLang: 'Switch language',
      ariaLeft: 'Move left', ariaRight: 'Move right', ariaJump: 'Jump', ariaFire: 'Fire bubble',
      canvasAria: 'NEON BUBBLE TRAP game screen', langLabel: '한국어',
      bannerStage: 'STAGE {n}', bannerReady: 'READY!', bannerHurry: 'HURRY UP!', bannerHurrySub: 'INVINCIBLE PHANTOM!',
      bannerClear: 'STAGE CLEAR!', bannerClearSub: 'ALL BOTS DOWN!',
      lifeLost: 'LIFE LOST!', capturedText: 'TRAPPED!', shieldBreakText: 'SHIELD BREAK!',
      buffGot: { speed: 'SPEED UP!', power: 'POWER UP!', rapid: 'RAPID FIRE!', shield: 'SHIELD ON!' }
    }
  };
  var lang = 'ko';
  function tx(k) { return I18N[lang][k]; }

  /* ===================================================================== config */
  var ARENA = { left: 16, right: 944, ceil: 64, floor: 500 };

  var PLAYER = {
    w: 26, h: 34, speed: 255, accel: 3200, airAccel: 2300, friction: 3200,
    jumpV: -690, gravity: 1550, maxFall: 1150,
    fireCd: 0.34, bubbleSpeed: 620, bubbleLife: 0.54, bubbleR: 11,
    coyote: 0.085, jumpBuf: 0.11, invulnTime: 2.2, introInvuln: 1.5
  };

  var CFG = {
    W: W, H: H, ARENA: ARENA, GRAVITY: PLAYER.gravity, LIVES_START: 3,
    PLAYER: PLAYER,
    CAPTURE_TIME: 4.2, CHAIN_WINDOW: 0.95, BUFF_TIME: 8, SHIELD_TIME: 7,
    BURST_RADIUS: 74, BURST_LIFE: 0.28, ROLL_SPEED: 520, ROLL_LIFE: 1.15, ROLL_BOUNCES: 2,
    ITEM_LIFE: 10, MAX_CHAIN_MULT: 32,
    POP_SCORE: 100, BLAST_SCORE: 60, ROLL_SCORE: 150, ITEM_SCORE: 200,
    TIME_BONUS_PER_SEC: 20, LIFE_BONUS: 250, CLEAR_BONUS_PER_STAGE: 500,
    PHANTOM_SPEED: 140, PHANTOM_R: 26
  };

  var ENEMY_STATS = {
    hopper: { w: 30, h: 30, wrapMax: 1, patrol: 84, jumpEvery: 1.3 },
    gunner: { w: 32, h: 34, wrapMax: 2, patrol: 54, jumpEvery: 2.8 },
    brute: { w: 44, h: 42, wrapMax: 3, patrol: 48, jumpEvery: 2.8 },
    drone: { w: 34, h: 28, wrapMax: 1, patrol: 0, jumpEvery: 0 }
  };

  var ITEM_TYPES = ['speed', 'power', 'rapid', 'shield'];
  var BUFF_COLORS = { speed: '#5ff3ff', power: '#ff5fe0', rapid: '#ffcc4d', shield: '#7dffb0' };

  // 3 platform layouts (all gaps reachable with one jump: max 112px < jump height ~153px)
  var LAYOUTS = [
    { plats: [
      { x: 150, y: 388, w: 660, h: 14 },
      { x: 40,  y: 276, w: 320, h: 14 },
      { x: 600, y: 276, w: 320, h: 14 },
      { x: 280, y: 168, w: 400, h: 14 }
    ] },
    { plats: [
      { x: 40,  y: 388, w: 380, h: 14 },
      { x: 540, y: 388, w: 380, h: 14 },
      { x: 230, y: 276, w: 500, h: 14 },
      { x: 40,  y: 168, w: 290, h: 14 },
      { x: 630, y: 168, w: 290, h: 14 }
    ] },
    { plats: [
      { x: 40,  y: 400, w: 300, h: 14 },
      { x: 620, y: 400, w: 300, h: 14 },
      { x: 340, y: 320, w: 280, h: 14 },
      { x: 140, y: 240, w: 320, h: 14 },
      { x: 560, y: 240, w: 320, h: 14 },
      { x: 330, y: 152, w: 300, h: 14 }
    ] }
  ];

  // Hand-tuned stage rosters (stage 1..5); stage 6+ extend the richest template of the same layout.
  var STAGE_DEFS = [
    { layout: 0, time: 46, enemies: [
      { type: 'hopper', plat: -1, x: 150 },
      { type: 'hopper', plat: -1, x: 810 },
      { type: 'gunner', plat: 0,  x: 280 },
      { type: 'gunner', plat: 0,  x: 720 },
      { type: 'hopper', plat: 1,  x: 180 },
      { type: 'gunner', plat: 2,  x: 800 },
      { type: 'hopper', plat: 3,  x: 480 }
    ] },
    { layout: 1, time: 48, enemies: [
      { type: 'hopper', plat: -1, x: 200 },
      { type: 'gunner', plat: 0,  x: 150 },
      { type: 'hopper', plat: 1,  x: 760 },
      { type: 'brute',  plat: 1,  x: 860 },
      { type: 'gunner', plat: 2,  x: 380 },
      { type: 'gunner', plat: 2,  x: 640 },
      { type: 'drone',  x: 120, y: 170 },
      { type: 'hopper', plat: 3,  x: 150 }
    ] },
    { layout: 2, time: 46, enemies: [
      { type: 'hopper', plat: -1, x: 120 },
      { type: 'hopper', plat: -1, x: 820 },
      { type: 'gunner', plat: 0,  x: 180 },
      { type: 'hopper', plat: 1,  x: 760 },
      { type: 'gunner', plat: 2,  x: 480 },
      { type: 'brute',  plat: 3,  x: 260 },
      { type: 'gunner', plat: 4,  x: 720 },
      { type: 'drone',  x: 480, y: 110 },
      { type: 'hopper', plat: 5,  x: 480 }
    ] },
    { layout: 0, time: 46, enemies: [
      { type: 'hopper', plat: -1, x: 120 },
      { type: 'hopper', plat: -1, x: 840 },
      { type: 'gunner', plat: 0,  x: 250 },
      { type: 'gunner', plat: 0,  x: 710 },
      { type: 'brute',  plat: 0,  x: 480 },
      { type: 'hopper', plat: 1,  x: 140 },
      { type: 'gunner', plat: 2,  x: 820 },
      { type: 'drone',  x: 140, y: 150 },
      { type: 'drone',  x: 820, y: 150 },
      { type: 'brute',  plat: 3,  x: 480 }
    ] },
    { layout: 1, time: 44, enemies: [
      { type: 'hopper', plat: -1, x: 140 },
      { type: 'hopper', plat: -1, x: 820 },
      { type: 'gunner', plat: 0,  x: 120 },
      { type: 'brute',  plat: 0,  x: 330 },
      { type: 'gunner', plat: 1,  x: 760 },
      { type: 'brute',  plat: 1,  x: 860 },
      { type: 'gunner', plat: 2,  x: 320 },
      { type: 'gunner', plat: 2,  x: 680 },
      { type: 'drone',  x: 120, y: 150 },
      { type: 'drone',  x: 840, y: 150 },
      { type: 'hopper', plat: 3,  x: 120 },
      { type: 'hopper', plat: 4,  x: 840 }
    ] }
  ];

  function stageCfg(n) {
    var def = n <= STAGE_DEFS.length ? STAGE_DEFS[n - 1] : null;
    var layout = def ? def.layout : ((n - 1) % 3);
    var time = def ? def.time : Math.max(34, 44 - (n - STAGE_DEFS.length) * 2);
    return {
      n: n, layout: layout, time: time,
      enemySpeed: +(1.08 + 0.05 * (n - 1)).toFixed(3),
      fireInterval: +Math.max(1.1, 2.4 - 0.12 * (n - 1)).toFixed(3),
      bulletSpeed: Math.min(430, 260 + 12 * (n - 1)),
      phantomSpeed: Math.min(215, 140 + 8 * (n - 1)),
      jumpEvery: +Math.max(0.62, 1.3 - 0.06 * (n - 1)).toFixed(3)
    };
  }

  function rosterFor(n) {
    if (n <= STAGE_DEFS.length) {
      return STAGE_DEFS[n - 1].enemies.map(function (e) {
        return { type: e.type, plat: e.plat, x: e.x, y: e.y };
      });
    }
    var layout = (n - 1) % 3;
    var tmplIdx = layout === 0 ? 3 : (layout === 1 ? 4 : 2);
    var base = STAGE_DEFS[tmplIdx].enemies.map(function (e) {
      return { type: e.type, plat: e.plat, x: e.x, y: e.y };
    });
    var extra = Math.min(4, n - 5);
    var cycle = ['hopper', 'gunner', 'brute', 'drone'];
    for (var i = 0; i < extra; i++) {
      var t = cycle[i % cycle.length];
      if (t === 'drone') base.push({ type: 'drone', x: 220 + i * 170, y: 120 + i * 30 });
      else base.push({ type: t, plat: -1, x: 170 + i * 200 });
    }
    return base;
  }

  function chainMult(c) {
    if (c <= 1) return 1;
    return Math.min(CFG.MAX_CHAIN_MULT, Math.pow(2, Math.min(5, c - 1)));
  }

  /* ===================================================================== save */
  var SAVE_KEY = 'neontrap.save.v1';
  function defaultSave() {
    return { v: 1, best: 0, bestStage: 0, bestChain: 0, plays: 0, clears: 0, muted: false, lang: 'ko' };
  }
  function loadSave() {
    var d = defaultSave();
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return d;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return d;
      for (var k in d) {
        if (Object.prototype.hasOwnProperty.call(d, k) && typeof o[k] === typeof d[k]) d[k] = o[k];
      }
    } catch (err) { /* corrupt save -> defaults */ }
    return d;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* ignore */ }
  }
  var save = loadSave();
  lang = save.lang === 'en' ? 'en' : 'ko';

  /* ===================================================================== rng + audio */
  var rngState = 0x7EA71234;
  function seedRng(s) { rngState = (s >>> 0) || 1; }
  function rng() {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  var audio = (typeof window.TrapAudio === 'function') ? new window.TrapAudio() : {
    init: function () {}, resume: function () {}, setMuted: function () {}, setIntensity: function () {},
    startMusic: function () {}, stopMusic: function () {}, click: function () {}, start: function () {},
    jump: function () {}, shoot: function () {}, wrap: function () {}, capture: function () {}, pop: function () {},
    blast: function () {}, roll: function () {}, bounce: function () {}, release: function () {}, item: function () {},
    buff: function () {}, enemyShot: function () {}, playerHit: function () {}, shieldBreak: function () {},
    playerDie: function () {}, phantom: function () {}, stageClear: function () {}, gameOver: function () {},
    newBest: function () {}, tick: function () {}
  };
  audio.setMuted(save.muted);

  /* ===================================================================== state */
  var state = 'start';
  var stage = 1;
  var cfgCur = stageCfg(1);
  var layoutIdx = 0;
  var plats = [];
  var solids = [];
  var lives = CFG.LIVES_START;
  var score = 0;
  var chain = 0;
  var chainTimer = 0;
  var maxChainMult = 1;
  var stageMaxChainMult = 1;
  var timeLeft = 48;
  var timeLimit = 48;
  var stageTime = 0;
  var animT = 0;
  var gameTime = 0;
  var nextEnemyId = 1;
  var phantom = null;
  var phantomSpawned = false;
  var flags = { frozen: false, invincible: false };
  var events = [];
  var shake = 0;
  var flash = { a: 0, r: 255, g: 255, b: 255 };
  var banner = { text: '', sub: '', t: 0, life: 0, c1: '#f0feff', c2: '#5ff3ff' };
  var particles = [];
  var texts = [];
  var bursts = [];
  var bubbles = [];
  var rolls = [];
  var items = [];
  var enemyBullets = [];
  var enemies = [];
  var player = null;
  var buffs = { speed: 0, power: 0, rapid: 0, shield: 0 };
  var jumpPrev = false;
  var lastClear = { time: 0, chain: 1, bonus: 0, total: 0 };
  var lastRun = { isBest: false };

  /* ===================================================================== geometry helpers */
  function circleRect(cx, cy, r, e) {
    var dx = Math.abs(cx - e.x) - e.w / 2;
    var dy = Math.abs(cy - e.y) - e.h / 2;
    if (dx > r || dy > r) return false;
    if (dx <= 0 || dy <= 0) return true;
    return dx * dx + dy * dy <= r * r;
  }

  function hasSupport(e, atX) {
    var feet = e.y + e.h / 2;
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (atX >= s.x + 1 && atX <= s.x + s.w - 1 && Math.abs(feet - s.y) < 5) return true;
    }
    return false;
  }

  function bubbleHitsSolid(px, py, r) {
    if (py + r >= ARENA.floor) return true;
    if (px - r <= ARENA.left || px + r >= ARENA.right || py - r <= ARENA.ceil) return true;
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (px + r * 0.6 > p.x && px - r * 0.6 < p.x + p.w && py + r * 0.6 > p.y && py - r * 0.6 < p.y + p.h) return true;
    }
    return false;
  }

  /* ===================================================================== fx helpers */
  function logEvent(e) {
    events.push(e);
    if (events.length > 260) events.shift();
  }
  function addShake(n) { shake = Math.max(shake, Math.min(18, n)); }
  function addFlash(a, r, g, b) {
    if (a > flash.a) { flash.a = a; flash.r = r; flash.g = g; flash.b = b; }
  }
  function addText(x, y, text, color, size, life) {
    texts.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 16, life: life || 0.8, maxLife: life || 0.8 });
    if (texts.length > 40) texts.shift();
  }
  function showBanner(text, sub, life, c1, c2) {
    banner.text = text; banner.sub = sub || ''; banner.t = 0; banner.life = life || 1.2;
    banner.c1 = c1 || '#f0feff'; banner.c2 = c2 || '#5ff3ff';
  }
  function spawnParticles(x, y, color, n, spd, life) {
    for (var i = 0; i < n; i++) {
      var ang = rng() * TAU;
      var s = (spd || 160) * (0.35 + rng() * 0.65);
      var lf = (life || 0.45) * (0.6 + rng() * 0.7);
      particles.push({
        x: x, y: y, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s - 40,
        life: lf, maxLife: lf, color: color, size: 2 + rng() * 3.2, g: 260
      });
    }
    if (particles.length > 340) particles.splice(0, particles.length - 340);
  }
  function sparkle(x, y) {
    spawnParticles(x, y, '#9ff8ff', 3, 90, 0.22);
  }

  /* ===================================================================== setup */
  function makeEnemy(def, index) {
    var type = def.type;
    var st = ENEMY_STATS[type];
    var e = {
      id: nextEnemyId++, type: type, w: st.w, h: st.h, wrapMax: st.wrapMax, wrap: 0, state: 'alive',
      x: def.x, y: 0, dir: index % 2 === 0 ? -1 : 1, onGround: false, vx: 0, vy: 0,
      timer: rng() * 0.5, jumpTimer: st.jumpEvery * (0.55 + rng() * 0.8), fireTimer: 0.9 + rng() * 1.1,
      bob: rng() * TAU, hitFlash: 0, bubbleTimer: 0, passive: false, baseY: 0
    };
    if (type === 'drone') {
      e.y = def.y; e.baseY = def.y; e.onGround = false;
    } else {
      var top = def.plat < 0 ? ARENA.floor : LAYOUTS[cfgCur.layout].plats[def.plat].y;
      e.y = top - e.h / 2; e.onGround = true;
    }
    return e;
  }

  function setupStage(n) {
    stage = n;
    cfgCur = stageCfg(n);
    layoutIdx = cfgCur.layout;
    plats = LAYOUTS[layoutIdx].plats.map(function (p) { return { x: p.x, y: p.y, w: p.w, h: p.h }; });
    solids = plats.concat([{ x: 0, y: ARENA.floor, w: W, h: H - ARENA.floor }]);

    player = {
      x: 480, y: ARENA.floor - PLAYER.h / 2, w: PLAYER.w, h: PLAYER.h,
      vx: 0, vy: 0, facing: 1, onGround: true, coyote: 0, jumpBuf: 0, fireCd: 0, invuln: PLAYER.introInvuln
    };
    jumpPrev = false;

    enemies = rosterFor(n).map(function (def, i) { return makeEnemy(def, i); });
    bubbles = []; rolls = []; bursts = []; items = []; enemyBullets = []; particles = []; texts = [];
    phantom = null; phantomSpawned = false;
    buffs.speed = 0; buffs.power = 0; buffs.rapid = 0; buffs.shield = 0;

    timeLimit = cfgCur.time; timeLeft = timeLimit; stageTime = 0;
    chain = 0; chainTimer = 0; stageMaxChainMult = 1;
    shake = 0; flash.a = 0;
    showBanner(tx('bannerStage').replace('{n}', String(n)), tx('bannerReady'), 1.25, '#f0feff', '#5ff3ff');
    audio.setIntensity(n);
    hudCache.force = true;
    updateHud();
  }

  /* ===================================================================== flow */
  function newGame() {
    score = 0; lives = CFG.LIVES_START; maxChainMult = 1; stage = 1;
    save.plays = (save.plays || 0) + 1;
    persist();
    setupStage(1);
    state = 'playing';
    showScreen(null);
    audio.start();
    audio.startMusic();
    refreshDom();
    logEvent({ type: 'start' });
    lastT = performance.now();
  }

  function nextStage() {
    if (state !== 'clear') return;
    audio.click();
    setupStage(stage + 1);
    state = 'playing';
    showScreen(null);
    refreshDom();
    audio.startMusic();
    lastT = performance.now();
  }

  function restartStage() {
    if (state !== 'playing' && state !== 'paused') return;
    audio.click();
    setupStage(stage);
    state = 'playing';
    showScreen(null);
    refreshDom();
    lastT = performance.now();
  }

  function toMenu() {
    state = 'start';
    audio.stopMusic();
    setupStage(1);
    showScreen('start');
    refreshDom();
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    showScreen('pause');
  }

  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    showScreen(null);
    lastT = performance.now();
  }

  function stageClear() {
    state = 'clear';
    var tb = phantomSpawned ? 0 : Math.ceil(Math.max(0, timeLeft)) * CFG.TIME_BONUS_PER_SEC;
    var lb = lives * CFG.LIFE_BONUS;
    var cb = CFG.CLEAR_BONUS_PER_STAGE * stage;
    var bonus = tb + lb + cb;
    score += bonus;
    save.clears = (save.clears || 0) + 1;
    if (score > save.best) save.best = score;
    if (stage > save.bestStage) save.bestStage = stage;
    if (maxChainMult > save.bestChain) save.bestChain = maxChainMult;
    persist();
    lastClear = { time: Math.max(0, timeLeft), chain: stageMaxChainMult, bonus: bonus, total: score };
    audio.stopMusic();
    audio.stageClear();
    addShake(8);
    spawnParticles(480, 280, '#5ff3ff', 34, 360, 0.7);
    spawnParticles(480, 280, '#ffcc4d', 18, 260, 0.8);
    showBanner(tx('bannerClear'), tx('bannerClearSub'), 1.1, '#fff6c2', '#ffcc4d');
    logEvent({
      type: 'clear', stage: stage, bonus: bonus, timeBonus: tb, lifeBonus: lb, clearBonus: cb,
      timeLeft: Math.max(0, +timeLeft.toFixed(2)), maxChain: stageMaxChainMult, score: score
    });
    showScreen('clear');
    refreshDom();
  }

  function endRun() {
    if (state === 'over') return;
    state = 'over';
    var isBest = score > save.best;
    if (isBest) save.best = score;
    if (stage > save.bestStage) save.bestStage = stage;
    if (maxChainMult > save.bestChain) save.bestChain = maxChainMult;
    persist();
    lastRun.isBest = isBest && score > 0;
    audio.stopMusic();
    audio.playerDie();
    audio.gameOver();
    if (lastRun.isBest) audio.newBest();
    logEvent({ type: 'over', score: score, stage: stage, maxChain: maxChainMult, isBest: lastRun.isBest });
    showScreen('over');
    refreshDom();
  }

  /* ===================================================================== input */
  var input = {
    keys: {},
    touch: { left: false, right: false, jump: false, fire: false },
    override: null
  };
  function inputLeft() { return input.override ? !!input.override.left : !!(input.keys['ArrowLeft'] || input.keys['KeyA'] || input.touch.left); }
  function inputRight() { return input.override ? !!input.override.right : !!(input.keys['ArrowRight'] || input.keys['KeyD'] || input.touch.right); }
  function inputJump() { return input.override ? !!input.override.jump : !!(input.keys['ArrowUp'] || input.keys['KeyW'] || input.keys['Space'] || input.touch.jump); }
  function inputFire() { return input.override ? !!input.override.fire : !!(input.keys['KeyZ'] || input.keys['KeyX'] || input.keys['KeyJ'] || input.keys['KeyK'] || input.touch.fire); }

  /* ===================================================================== player */
  function shootBubble() {
    var p = player;
    var pw = buffs.power > 0;
    bubbles.push({
      x: p.x + p.facing * 20, y: p.y - 5,
      vx: p.facing * PLAYER.bubbleSpeed * (pw ? 1.15 : 1), vy: 0,
      r: PLAYER.bubbleR * (pw ? 1.2 : 1), life: PLAYER.bubbleLife * (pw ? 1.1 : 1),
      pierce: pw ? 1 : 0, hit: [], dead: false
    });
    audio.shoot();
    spawnParticles(p.x + p.facing * 24, p.y - 5, '#9ff8ff', 3, 90, 0.18);
  }

  function updatePlayer(dt) {
    var p = player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.coyote = p.onGround ? PLAYER.coyote : Math.max(0, p.coyote - dt);
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);

    var dir = (inputRight() ? 1 : 0) - (inputLeft() ? 1 : 0);
    var spd = PLAYER.speed * (buffs.speed > 0 ? 1.35 : 1);
    if (dir !== 0) {
      p.facing = dir;
      p.vx += dir * (p.onGround ? PLAYER.accel : PLAYER.airAccel) * dt;
      p.vx = clamp(p.vx, -spd, spd);
    } else {
      var fr = (p.onGround ? PLAYER.friction : PLAYER.airAccel * 0.4) * dt;
      if (p.vx > fr) p.vx -= fr; else if (p.vx < -fr) p.vx += fr; else p.vx = 0;
    }

    var jumpHeld = inputJump();
    if (jumpHeld && !jumpPrev) p.jumpBuf = PLAYER.jumpBuf;
    if (!jumpHeld && jumpPrev && p.vy < -280) p.vy = -280;
    jumpPrev = jumpHeld;
    if (p.jumpBuf > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = PLAYER.jumpV;
      p.onGround = false; p.coyote = 0; p.jumpBuf = 0;
      audio.jump();
      spawnParticles(p.x, p.y + p.h / 2, '#9ff8ff', 5, 110, 0.25);
    }

    p.vy += PLAYER.gravity * dt;
    if (p.vy > PLAYER.maxFall) p.vy = PLAYER.maxFall;
    var prevBottom = p.y + p.h / 2;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.x - p.w / 2 < ARENA.left) { p.x = ARENA.left + p.w / 2; if (p.vx < 0) p.vx = 0; }
    if (p.x + p.w / 2 > ARENA.right) { p.x = ARENA.right - p.w / 2; if (p.vx > 0) p.vx = 0; }
    if (p.y - p.h / 2 < ARENA.ceil) { p.y = ARENA.ceil + p.h / 2; if (p.vy < 0) p.vy = 0; }

    var landed = false;
    if (p.vy >= 0) {
      for (var s = 0; s < solids.length; s++) {
        var so = solids[s];
        if (prevBottom <= so.y + 0.5 && p.y + p.h / 2 >= so.y && p.x + p.w / 2 - 5 > so.x && p.x - p.w / 2 + 5 < so.x + so.w) {
          p.y = so.y - p.h / 2; p.vy = 0; landed = true; break;
        }
      }
    }
    p.onGround = landed;

    if (inputFire() && p.fireCd <= 0) {
      p.fireCd = PLAYER.fireCd * (buffs.rapid > 0 ? 0.55 : 1);
      shootBubble();
    }

    for (var k in buffs) {
      if (Object.prototype.hasOwnProperty.call(buffs, k) && buffs[k] > 0) buffs[k] = Math.max(0, buffs[k] - dt);
    }
  }

  /* ===================================================================== enemies */
  function applyWrap(e) {
    var gain = 1 + (buffs.power > 0 ? 1 : 0);
    e.wrap = Math.min(e.wrapMax, e.wrap + gain);
    e.hitFlash = 0.16;
    logEvent({ type: 'wrap', id: e.id, kind: e.type, wrap: e.wrap, max: e.wrapMax });
    if (e.wrap >= e.wrapMax) {
      captureEnemy(e);
    } else {
      audio.wrap();
      spawnParticles(e.x, e.y, '#5ff3ff', 5, 130, 0.25);
    }
  }

  function captureEnemy(e) {
    e.state = 'captured';
    e.wrap = e.wrapMax;
    e.vx = 0; e.vy = 0;
    e.bubbleTimer = CFG.CAPTURE_TIME;
    e.bob = rng() * TAU;
    // rest the bubble (r=25) on the surface right below so it never sinks into a platform or floor
    for (var s = 0; s < solids.length; s++) {
      var so = solids[s];
      if (e.x + 8 > so.x && e.x - 8 < so.x + so.w && so.y >= e.y - 2 && so.y < e.y + 26) {
        e.y = Math.min(e.y, so.y - 25);
      }
    }
    audio.capture();
    spawnParticles(e.x, e.y, '#bff8ff', 12, 170, 0.4);
    logEvent({ type: 'capture', id: e.id, kind: e.type });
  }

  function hopToward(e, power) {
    var dx = player.x - e.x;
    e.dir = dx >= 0 ? 1 : -1;
    e.vx = e.dir * (150 + 6 * Math.min(10, stage)) * power;
    e.vy = -(610 + 5 * Math.min(10, stage));
    e.onGround = false;
  }

  function updateEnemyAI(e, dt) {
    var spd = cfgCur.enemySpeed;
    if (e.type === 'drone') {
      if (e.passive) return;
      var tx = player.x, ty = player.y - 40;
      var dx = tx - e.x, dy = ty - e.y;
      var d = hypot(dx, dy) || 1;
      var wantVx = dx / d * (95 * spd), wantVy = dy / d * (70 * spd);
      e.vx += (wantVx - e.vx) * Math.min(1, dt * 2.2);
      e.vy += (wantVy - e.vy) * Math.min(1, dt * 2.2);
      e.x += e.vx * dt;
      e.y += e.vy * dt + Math.sin(animT * 3 + e.bob) * 30 * dt;
      e.x = clamp(e.x, 40, W - 40);
      e.y = clamp(e.y, 100, 450);
      return;
    }

    if (e.passive) { e.vx = 0; return; }

    e.timer -= dt;
    if (e.onGround) {
      var aheadX = e.x + e.dir * (e.w / 2 + 5);
      if (aheadX < ARENA.left + 4 || aheadX > ARENA.right - 4 || !hasSupport(e, aheadX)) e.dir *= -1;
      e.vx = e.dir * ENEMY_STATS[e.type].patrol * spd;
    }

    if (e.type === 'hopper') {
      e.jumpTimer -= dt;
      if (e.onGround && e.jumpTimer <= 0) {
        hopToward(e, 1);
        e.jumpTimer = Math.max(0.5, cfgCur.jumpEvery / spd) + rng() * 0.2;
      } else if (!e.onGround) {
        var dxh = player.x - e.x;
        e.vx += sign(dxh) * 120 * dt;
        e.vx = clamp(e.vx, -280, 280);
      }
    } else if (e.type === 'gunner') {
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.onGround) {
        var dxp = (player.x + player.vx * 0.12) - e.x, dyp = (player.y - 6) - (e.y - 4);
        var dist = hypot(dxp, dyp);
        if (dist < 640) {
          var sp = cfgCur.bulletSpeed;
          var ang = Math.atan2(dyp, dxp);
          enemyBullets.push({
            x: e.x + e.dir * 14, y: e.y - 4,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 6, life: 4.5, dead: false
          });
          e.fireTimer = cfgCur.fireInterval * (0.85 + rng() * 0.3);
          audio.enemyShot();
          if (stage >= 2) {
            e.vy = -420; e.onGround = false;
            e.vx = (dxp >= 0 ? 1 : -1) * 130;
          }
        } else {
          e.fireTimer = 0.3;
        }
      }
    } else if (e.type === 'brute') {
      e.jumpTimer -= dt;
      if (e.onGround && e.jumpTimer <= 0) {
        hopToward(e, 0.85);
        e.jumpTimer = 2.5 + rng() * 0.8;
      }
    }

    // physics
    e.vy += PLAYER.gravity * dt;
    if (e.vy > 1100) e.vy = 1100;
    var prevBottom = e.y + e.h / 2;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x - e.w / 2 < ARENA.left) { e.x = ARENA.left + e.w / 2; e.dir = 1; e.vx = Math.abs(e.vx); }
    if (e.x + e.w / 2 > ARENA.right) { e.x = ARENA.right - e.w / 2; e.dir = -1; e.vx = -Math.abs(e.vx); }
    if (e.y - e.h / 2 < ARENA.ceil) { e.y = ARENA.ceil + e.h / 2; if (e.vy < 0) e.vy = 0; }
    var landed = false;
    if (e.vy >= 0) {
      for (var s = 0; s < solids.length; s++) {
        var so = solids[s];
        if (prevBottom <= so.y + 0.5 && e.y + e.h / 2 >= so.y && e.x + e.w / 2 - 4 > so.x && e.x - e.w / 2 + 4 < so.x + so.w) {
          e.y = so.y - e.h / 2; e.vy = 0; landed = true; break;
        }
      }
    }
    e.onGround = landed;
  }

  function updateEnemies(dt) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.state === 'dead') continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.state === 'captured') {
        e.bubbleTimer -= dt;
        if (e.bubbleTimer <= 0) {
          e.state = 'alive'; e.wrap = 0; e.vy = -180; e.onGround = false; e.vx = 0;
          e.fireTimer = 0.9; e.jumpTimer = 0.5; e.passive = false;
          audio.release();
          spawnParticles(e.x, e.y, '#ff9dea', 8, 140, 0.3);
          logEvent({ type: 'release', id: e.id, kind: e.type });
        }
        continue;
      }
      updateEnemyAI(e, dt);
    }
  }

  function compactDead() {
    enemies = enemies.filter(function (e) { return e.state !== 'dead'; });
  }

  /* ===================================================================== chain + bursts + pops */
  function pulseChain() {
    var el = $('hud-chain');
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }

  function bumpChain() {
    if (chainTimer <= 0) chain = 0;
    chain++;
    chainTimer = CFG.CHAIN_WINDOW;
    var mult = chainMult(chain);
    if (mult > maxChainMult) maxChainMult = mult;
    if (mult > stageMaxChainMult) stageMaxChainMult = mult;
    pulseChain();
    return mult;
  }

  function dropItem(x, y, forceType) {
    var type = forceType || ITEM_TYPES[Math.floor(rng() * ITEM_TYPES.length)];
    items.push({
      x: x, y: y, vx: (rng() - 0.5) * 80, vy: -150, type: type,
      age: 0, life: CFG.ITEM_LIFE, landed: false, done: false
    });
    logEvent({ type: 'drop', item: type, x: x, y: y });
  }

  function popBubble(e, cause) {
    if (e.state !== 'captured') return 0;
    e.state = 'dead';
    var mult = bumpChain();
    var pts = CFG.POP_SCORE * mult;
    score += pts;
    var radius = CFG.BURST_RADIUS + Math.min(24, chain * 3);
    bursts.push({ x: e.x, y: e.y, r: 14, maxR: radius, age: 0, life: CFG.BURST_LIFE, hit: [] });
    addShake(5 + Math.min(8, chain));
    spawnParticles(e.x, e.y, '#5ff3ff', 14, 210, 0.45);
    addText(e.x, e.y - 28, '+' + pts + (mult > 1 ? ' ×' + mult : ''), mult > 1 ? '#ffd24a' : '#bff8ff', 17 + Math.min(9, chain), 0.8);
    audio.pop(chain);
    if (rng() < 0.42 + 0.08 * Math.min(3, chain)) dropItem(e.x, e.y);
    logEvent({ type: 'pop', id: e.id, kind: e.type, chain: chain, mult: mult, points: pts, x: e.x, y: e.y, cause: cause || 'pop' });
    return pts;
  }

  function killByBurst(e) {
    var mult = bumpChain();
    var pts = CFG.BLAST_SCORE * mult;
    e.state = 'dead';
    score += pts;
    addText(e.x, e.y - 22, '+' + pts + (mult > 1 ? ' ×' + mult : ''), '#7dffb0', 15 + Math.min(6, chain), 0.7);
    spawnParticles(e.x, e.y, '#5ff3ff', 11, 190, 0.4);
    audio.blast(chain);
    logEvent({ type: 'blast', id: e.id, kind: e.type, chain: chain, mult: mult, points: pts, cause: 'burst', x: e.x, y: e.y });
  }

  function killByRoll(e) {
    var mult = bumpChain();
    var pts = CFG.ROLL_SCORE * mult;
    e.state = 'dead';
    score += pts;
    addText(e.x, e.y - 24, '+' + pts + (mult > 1 ? ' ×' + mult : ''), '#ffd24a', 17 + Math.min(7, chain), 0.75);
    spawnParticles(e.x, e.y, '#ff5fe0', 13, 220, 0.45);
    audio.blast(chain);
    logEvent({ type: 'blast', id: e.id, kind: e.type, chain: chain, mult: mult, points: pts, cause: 'roll', x: e.x, y: e.y });
  }

  function rollBubble(e, dir) {
    if (e.state !== 'captured') return;
    e.state = 'dead';
    var mult = bumpChain();
    var pts = CFG.POP_SCORE * mult;
    score += pts;
    rolls.push({
      x: e.x, y: e.y, r: 24, vx: dir * CFG.ROLL_SPEED, vy: -60,
      life: CFG.ROLL_LIFE, bounces: CFG.ROLL_BOUNCES, onGround: false, hit: [], spin: 0, done: false
    });
    audio.roll();
    spawnParticles(e.x, e.y, '#ff5fe0', 9, 180, 0.35);
    addText(e.x, e.y - 28, '+' + pts + (mult > 1 ? ' ×' + mult : ''), '#ffd24a', 17, 0.7);
    logEvent({ type: 'roll', id: e.id, kind: e.type, chain: chain, mult: mult, points: pts, dir: dir, x: e.x, y: e.y });
  }

  function updateBursts(dt) {
    for (var i = 0; i < bursts.length; i++) {
      var b = bursts[i];
      if (b.done) continue;
      b.age += dt;
      var k = Math.min(1, b.age / b.life);
      b.r = 14 + (b.maxR - 14) * easeOut(k);
      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j];
        if (e.state !== 'alive') continue;
        if (b.hit.indexOf(e.id) >= 0) continue;
        if (circleRect(b.x, b.y, b.r, e)) {
          b.hit.push(e.id);
          killByBurst(e);
        }
      }
      // chain: captured bubbles caught by the shockwave pop recursively (new bursts appended)
      for (var m = 0; m < enemies.length; m++) {
        var c = enemies[m];
        if (c.state !== 'captured') continue;
        if (b.hit.indexOf(c.id) >= 0) continue;
        if (hypot(c.x - b.x, c.y - b.y) <= b.r + 16) {
          b.hit.push(c.id);
          popBubble(c, 'chain');
        }
      }
      if (b.age >= b.life) b.done = true;
    }
    bursts = bursts.filter(function (b) { return !b.done; });
  }

  /* ===================================================================== shots / rolls / items / bullets / phantom */
  function updateBubbles(dt) {
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      if (b.dead) continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || bubbleHitsSolid(b.x, b.y, b.r)) { b.dead = true; sparkle(b.x, b.y); continue; }
      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j];
        if (e.state !== 'alive') continue;
        if (b.hit.indexOf(e.id) >= 0) continue;
        if (Math.abs(b.x - e.x) <= e.w / 2 + b.r && Math.abs(b.y - e.y) <= e.h / 2 + b.r) {
          b.hit.push(e.id);
          applyWrap(e);
          if (e.state === 'captured') { b.dead = true; break; }
          if (b.pierce > 0) { b.pierce--; } else { b.dead = true; break; }
        }
      }
    }
    bubbles = bubbles.filter(function (b) { return !b.dead; });
  }

  function updateRolls(dt) {
    for (var i = 0; i < rolls.length; i++) {
      var r = rolls[i];
      if (r.done) continue;
      r.life -= dt; r.spin += dt * 16;
      r.vy += PLAYER.gravity * dt;
      if (r.vy > 1000) r.vy = 1000;
      var prevBottom = r.y + r.r;
      r.x += r.vx * dt; r.y += r.vy * dt;
      if (r.x - r.r < ARENA.left) { r.x = ARENA.left + r.r; r.vx = Math.abs(r.vx); r.bounces--; audio.bounce(); addShake(3); }
      else if (r.x + r.r > ARENA.right) { r.x = ARENA.right - r.r; r.vx = -Math.abs(r.vx); r.bounces--; audio.bounce(); addShake(3); }
      if (r.y - r.r < ARENA.ceil) { r.y = ARENA.ceil + r.r; r.vy = Math.abs(r.vy) * 0.4; }
      if (r.vy >= 0) {
        for (var s = 0; s < solids.length; s++) {
          var so = solids[s];
          if (prevBottom <= so.y + 0.5 && r.y + r.r >= so.y && r.x + r.r - 6 > so.x && r.x - r.r + 6 < so.x + so.w) {
            r.y = so.y - r.r; r.vy = 0; r.onGround = true; break;
          }
        }
      }
      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j];
        if (e.state !== 'alive') continue;
        if (r.hit.indexOf(e.id) >= 0) continue;
        if (Math.abs(r.x - e.x) < e.w / 2 + r.r * 0.8 && Math.abs(r.y - e.y) < e.h / 2 + r.r * 0.8) {
          r.hit.push(e.id);
          killByRoll(e);
        }
      }
      for (var k = 0; k < enemies.length; k++) {
        var c = enemies[k];
        if (c.state !== 'captured') continue;
        if (hypot(c.x - r.x, c.y - r.y) < r.r + 20) {
          popBubble(c, 'roll');
          bursts.push({ x: r.x, y: r.y, r: 14, maxR: 70, age: 0, life: 0.24, hit: [] });
          r.done = true;
          break;
        }
      }
      if (r.y > H + 80) r.done = true;
      if (!r.done && (r.life <= 0 || r.bounces < 0)) {
        bursts.push({ x: r.x, y: r.y, r: 14, maxR: 80, age: 0, life: 0.26, hit: [] });
        audio.pop(2);
        r.done = true;
      }
    }
    rolls = rolls.filter(function (r) { return !r.done; });
  }

  function updateItems(dt) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.done) continue;
      it.age += dt; it.life -= dt;
      if (!it.landed) {
        it.vy += PLAYER.gravity * 0.55 * dt;
        if (it.vy > 700) it.vy = 700;
        var prevBottom = it.y + 14;
        it.x += it.vx * dt; it.y += it.vy * dt;
        if (it.x < ARENA.left + 16) { it.x = ARENA.left + 16; it.vx = 0; }
        if (it.x > ARENA.right - 16) { it.x = ARENA.right - 16; it.vx = 0; }
        if (it.vy >= 0) {
          for (var s = 0; s < solids.length; s++) {
            var so = solids[s];
            if (prevBottom <= so.y + 0.5 && it.y + 14 >= so.y && it.x + 10 > so.x && it.x - 10 < so.x + so.w) {
              it.y = so.y - 14; it.vy = 0; it.landed = true; break;
            }
          }
        }
      }
      if (Math.abs(player.x - it.x) < 26 && Math.abs(player.y - it.y) < 34) {
        pickupItem(it);
        continue;
      }
      if (it.life <= 0) it.done = true;
    }
    items = items.filter(function (it) { return !it.done; });
  }

  function pickupItem(it) {
    it.done = true;
    var T = it.type === 'shield' ? CFG.SHIELD_TIME : CFG.BUFF_TIME;
    buffs[it.type] = Math.max(buffs[it.type], T);
    score += CFG.ITEM_SCORE;
    var col = BUFF_COLORS[it.type];
    addText(it.x, it.y - 26, tx('buffGot')[it.type] + ' +' + CFG.ITEM_SCORE, col, 18, 0.95);
    spawnParticles(it.x, it.y, col, 14, 220, 0.45);
    audio.item();
    logEvent({ type: 'item', item: it.type, x: it.x, y: it.y });
  }

  function updateEnemyBullets(dt) {
    for (var i = 0; i < enemyBullets.length; i++) {
      var b = enemyBullets[i];
      if (b.dead) continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < 40 || b.y > H + 20) { b.dead = true; continue; }
      if (hypot(player.x - b.x, player.y - b.y) < 18 + b.r) {
        var res = hurtPlayer('bullet');
        if (res !== 'none') b.dead = true;
      }
    }
    enemyBullets = enemyBullets.filter(function (b) { return !b.dead; });
  }

  function spawnPhantom() {
    phantomSpawned = true;
    phantom = { x: 480, y: ARENA.ceil + 46, vx: 0, vy: 0, speed: cfgCur.phantomSpeed, age: 0, hist: [] };
    showBanner(tx('bannerHurry'), tx('bannerHurrySub'), 1.4, '#ffd6dc', '#ff4a66');
    addShake(12);
    addFlash(0.32, 255, 74, 102);
    audio.phantom();
    logEvent({ type: 'phantom', x: phantom.x, y: phantom.y });
  }

  function updatePhantom(dt) {
    if (!phantom) return;
    phantom.age += dt;
    phantom.speed = Math.min(cfgCur.phantomSpeed + 100, phantom.speed + 5 * dt);
    var dx = player.x - phantom.x, dy = player.y - phantom.y;
    var d = hypot(dx, dy) || 1;
    phantom.vx = dx / d * phantom.speed;
    phantom.vy = dy / d * phantom.speed;
    phantom.x += phantom.vx * dt;
    phantom.y += phantom.vy * dt;
    phantom.hist.push({ x: phantom.x, y: phantom.y });
    if (phantom.hist.length > 9) phantom.hist.shift();
    if (d < CFG.PHANTOM_R + 14) hurtPlayer('phantom');
  }

  /* ===================================================================== hurt */
  function hurtPlayer(cause) {
    if (state !== 'playing') return 'none';
    if (flags.invincible) return 'none';
    if (player.invuln > 0) return 'none';
    if (buffs.shield > 0) {
      buffs.shield = 0;
      player.invuln = 1.1;
      addShake(9);
      addFlash(0.28, 125, 255, 176);
      spawnParticles(player.x, player.y, '#7dffb0', 18, 240, 0.5);
      addText(player.x, player.y - 32, tx('shieldBreakText'), '#7dffb0', 17, 0.8);
      audio.shieldBreak();
      logEvent({ type: 'shield', x: player.x, y: player.y });
      return 'shield';
    }
    lives--;
    chain = 0; chainTimer = 0;
    player.invuln = PLAYER.invulnTime;
    player.vy = -320;
    player.vx = -player.facing * 200;
    player.onGround = false;
    addShake(14);
    addFlash(0.34, 255, 74, 102);
    spawnParticles(player.x, player.y, '#ff4a66', 18, 260, 0.5);
    audio.playerHit();
    logEvent({ type: 'hurt', cause: cause || 'hit', lives: lives });
    if (lives <= 0) {
      lives = 0;
      addText(player.x, player.y - 34, tx('lifeLost'), '#ff6c86', 20, 0.9);
      endRun();
      return 'hit';
    }
    addText(player.x, player.y - 34, tx('lifeLost'), '#ff6c86', 18, 0.85);
    return 'hit';
  }

  /* ===================================================================== fx update */
  function updateFx(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 36);
    if (flash.a > 0) flash.a = Math.max(0, flash.a - dt * 2.4);
    if (banner.t < banner.life) banner.t += dt;
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= (1 - Math.min(1, dt * 1.4));
    }
    for (var j = texts.length - 1; j >= 0; j--) {
      var tt = texts[j];
      tt.life -= dt;
      if (tt.life <= 0) { texts.splice(j, 1); continue; }
      tt.y -= 36 * dt;
    }
  }

  /* ===================================================================== update */
  function update(dt) {
    if (state !== 'playing') return;
    animT += dt; gameTime += dt; stageTime += dt;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      if (!phantomSpawned) spawnPhantom();
    } else if (timeLeft <= 5) {
      audio.tick();
    }

    if (chainTimer > 0) {
      chainTimer -= dt;
      if (chainTimer <= 0) chain = 0;
    }

    updateFx(dt);
    updatePlayer(dt);
    if (state !== 'playing') return;

    updateEnemies(dt);
    updateBubbles(dt);
    updateRolls(dt);
    updateBursts(dt);
    updateItems(dt);
    updateEnemyBullets(dt);
    if (state !== 'playing') return;
    updatePhantom(dt);
    if (state !== 'playing') return;

    // touching a captured bubble: moving = roll, standing = pop
    var touch = enemies.slice();
    for (var i = 0; i < touch.length; i++) {
      var e = touch[i];
      if (e.state !== 'captured') continue;
      var dx = player.x - e.x, dy = player.y - e.y;
      if (dx * dx + dy * dy < 44 * 44) {
        if (Math.abs(player.vx) > 70) rollBubble(e, sign(player.vx));
        else popBubble(e, 'touch');
      }
      if (state !== 'playing') return;
    }

    // contact damage
    for (var j = 0; j < enemies.length; j++) {
      var en = enemies[j];
      if (en.state !== 'alive') continue;
      if (Math.abs(player.x - en.x) < player.w / 2 + en.w / 2 - 5 && Math.abs(player.y - en.y) < player.h / 2 + en.h / 2 - 6) {
        var res = hurtPlayer('enemy');
        if (state !== 'playing') return;
        if (res !== 'none') break;
      }
    }
    compactDead();
    if (state !== 'playing') return;
    if (enemies.length === 0) { stageClear(); return; }
    updateHud();
  }

  function updateIdle(dt) {
    animT += dt;
    updateFx(dt);
  }

  /* ===================================================================== render */
  var bgDots = (function () {
    var a = [];
    var s = 12345;
    function r() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    for (var i = 0; i < 46; i++) {
      a.push({ x: r() * W, y: r() * H, r: 1 + r() * 2.4, s: 0.15 + r() * 0.5, p: r() * TAU, c: r() < 0.5 ? '#5ff3ff' : '#ff5fe0' });
    }
    return a;
  })();

  var FONT = '"Segoe UI", system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", Arial, sans-serif';

  function rrPath(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawBackground(t) {
    var g = ctx.createRadialGradient(W / 2, H * 0.52, 60, W / 2, H * 0.52, 600);
    g.addColorStop(0, '#1b1258');
    g.addColorStop(0.55, '#0c0836');
    g.addColorStop(1, '#05031a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // scrolling cyber grid
    ctx.save();
    ctx.strokeStyle = 'rgba(110,150,255,.09)';
    ctx.lineWidth = 1;
    var off = (t * 14) % 48;
    for (var x = -48 + off; x < W + 48; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (var y = -48 + off; y < H + 48; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    // drifting neon bokeh
    for (var i = 0; i < bgDots.length; i++) {
      var d = bgDots[i];
      var yy = (d.y - t * 16 * d.s) % H;
      if (yy < 0) yy += H;
      var xx = d.x + Math.sin(t * d.s + d.p) * 14;
      ctx.globalAlpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.6 + d.p));
      ctx.fillStyle = d.c;
      ctx.beginPath(); ctx.arc(xx, yy, d.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawCeilingAndWalls(t) {
    // ceiling band
    var cg = ctx.createLinearGradient(0, 0, 0, ARENA.ceil);
    cg.addColorStop(0, 'rgba(4,2,18,.96)');
    cg.addColorStop(1, 'rgba(12,8,46,.72)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, W, ARENA.ceil);
    ctx.save();
    ctx.strokeStyle = '#ff5fe0';
    ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 12]);
    ctx.lineDashOffset = -t * 34;
    ctx.beginPath(); ctx.moveTo(0, ARENA.ceil); ctx.lineTo(W, ARENA.ceil); ctx.stroke();
    ctx.restore();

    // side walls
    for (var s = 0; s < 2; s++) {
      var wx = s === 0 ? 0 : ARENA.right;
      var wg = ctx.createLinearGradient(wx, 0, wx + (s === 0 ? 16 : 0) + (s === 0 ? 0 : 16), 0);
      wg.addColorStop(0, 'rgba(8,5,30,.95)');
      wg.addColorStop(1, 'rgba(90,160,255,.16)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx, ARENA.ceil, 16, ARENA.floor - ARENA.ceil);
      ctx.save();
      ctx.strokeStyle = 'rgba(95,243,255,.65)';
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      var lx = s === 0 ? ARENA.left : ARENA.right;
      ctx.beginPath(); ctx.moveTo(lx, ARENA.ceil); ctx.lineTo(lx, ARENA.floor); ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlatform(p, t, isFloor) {
    ctx.save();
    var bottom = isFloor ? H : p.y + p.h + 6;
    var grad = ctx.createLinearGradient(0, p.y, 0, bottom);
    grad.addColorStop(0, isFloor ? '#182066' : '#1b2470');
    grad.addColorStop(0.4, isFloor ? '#0b0e38' : '#111a52');
    grad.addColorStop(1, isFloor ? '#05061c' : 'rgba(10,14,48,.9)');
    ctx.fillStyle = grad;
    if (isFloor) {
      ctx.fillRect(p.x, p.y, p.w, H - p.y);
    } else {
      rrPath(p.x, p.y, p.w, p.h + 5, 6);
      ctx.fill();
      // inner circuit dots
      ctx.fillStyle = 'rgba(120,170,255,.22)';
      for (var cx = p.x + 18; cx < p.x + p.w - 14; cx += 36) {
        ctx.beginPath(); ctx.arc(cx, p.y + p.h + 0.5, 1.6, 0, TAU); ctx.fill();
      }
    }
    // hazard diagonal stripes on the floor face
    if (isFloor) {
      ctx.save();
      ctx.beginPath(); ctx.rect(p.x, p.y + 16, p.w, 24); ctx.clip();
      ctx.strokeStyle = 'rgba(95,243,255,.08)';
      ctx.lineWidth = 10;
      var off = (t * 26) % 36;
      for (var hx = -60 + off; hx < W + 60; hx += 36) {
        ctx.beginPath(); ctx.moveTo(hx, p.y + 40); ctx.lineTo(hx + 24, p.y + 10); ctx.stroke();
      }
      ctx.restore();
    }
    // neon top edge
    ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 16;
    ctx.strokeStyle = '#9ff8ff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x + (isFloor ? 0 : 8), p.y + 1);
    ctx.lineTo(p.x + p.w - (isFloor ? 0 : 8), p.y + 1);
    ctx.stroke();
    if (!isFloor) {
      ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 10; ctx.fillStyle = '#ff8fe8';
      ctx.beginPath(); ctx.arc(p.x + 5, p.y + 1, 3.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + p.w - 5, p.y + 1, 3.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawItems(t) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.life < 2 && Math.floor(t * 12) % 2 === 0) continue;
      var bob = it.landed ? Math.sin(t * 5 + it.x * 0.05) * 3 : 0;
      var col = BUFF_COLORS[it.type];
      ctx.save();
      ctx.translate(it.x, it.y + bob);
      ctx.shadowColor = col; ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(8,6,30,.92)';
      rrPath(-13, -13, 26, 26, 8); ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = col; ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = col;
      if (it.type === 'speed') {
        ctx.beginPath();
        ctx.moveTo(2.5, -8.5); ctx.lineTo(-5, 1); ctx.lineTo(-0.5, 1); ctx.lineTo(-2.5, 8.5); ctx.lineTo(5, -1); ctx.lineTo(0.5, -1);
        ctx.closePath(); ctx.fill();
      } else if (it.type === 'power') {
        ctx.beginPath();
        for (var s = 0; s < 10; s++) {
          var rad = s % 2 === 0 ? 8.2 : 3.8;
          var ang = -Math.PI / 2 + s * Math.PI / 5;
          var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      } else if (it.type === 'rapid') {
        ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = col;
        for (var c = -1; c <= 1; c++) {
          ctx.beginPath();
          ctx.moveTo(c * 4.6 - 2.5, -6); ctx.lineTo(c * 4.6 + 2.5, 0); ctx.lineTo(c * 4.6 - 2.5, 6);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -8.5); ctx.lineTo(7, -5); ctx.lineTo(7, 2);
        ctx.quadraticCurveTo(6.5, 6.5, 0, 8.8);
        ctx.quadraticCurveTo(-6.5, 6.5, -7, 2);
        ctx.lineTo(-7, -5); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBursts() {
    for (var i = 0; i < bursts.length; i++) {
      var b = bursts[i];
      var k = Math.min(1, b.age / b.life);
      var a = 1 - k;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 20;
      ctx.strokeStyle = '#9ff8ff'; ctx.lineWidth = 5 * (1 - k) + 1.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke();
      ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 12;
      ctx.strokeStyle = '#ff9dea'; ctx.lineWidth = 2.5 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.76, 0, TAU); ctx.stroke();
      ctx.globalAlpha = a * 0.22;
      ctx.fillStyle = '#5ff3ff';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawEnemies(t) {
    for (var i = 0; i < enemies.length; i++) drawEnemy(enemies[i], t);
  }

  function drawEnemy(e, t) {
    if (e.state !== 'alive') return;
    ctx.save();
    ctx.translate(e.x, e.y);
    var flash = e.hitFlash > 0;
    var wob = e.onGround ? Math.sin(t * 9 + e.bob) * 1.2 : 0;

    if (e.type === 'hopper') {
      ctx.strokeStyle = flash ? '#fff' : '#ffb24d'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, 10); ctx.lineTo(-10, 14.5); ctx.lineTo(-6, 14.5); ctx.lineTo(-9, 19);
      ctx.moveTo(8, 10); ctx.lineTo(6, 14.5); ctx.lineTo(10, 14.5); ctx.lineTo(7, 19);
      ctx.stroke();
      var g = ctx.createLinearGradient(0, -14, 0, 11);
      g.addColorStop(0, flash ? '#ffffff' : '#ffd27a'); g.addColorStop(1, flash ? '#ffffff' : '#ff8a2e');
      ctx.fillStyle = g; ctx.shadowColor = '#ff9d3f'; ctx.shadowBlur = 12;
      rrPath(-13, -14 + wob, 26, 24, 8); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#2a1200'; rrPath(-9, -8 + wob, 18, 9, 4); ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#ffe39a';
      ctx.beginPath();
      ctx.arc(-3 + e.dir * 2, -3.5 + wob, 2.2, 0, TAU);
      ctx.arc(4 + e.dir * 2, -3.5 + wob, 2.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffcc4d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -14 + wob); ctx.lineTo(2, -19 + wob); ctx.stroke();
      ctx.fillStyle = '#ff5fe0'; ctx.beginPath(); ctx.arc(2, -20 + wob, 2.2, 0, TAU); ctx.fill();
    } else if (e.type === 'gunner') {
      // barrel
      ctx.fillStyle = flash ? '#fff' : '#c9b6ff';
      if (e.dir > 0) ctx.fillRect(10, -5 + wob, 13, 8); else ctx.fillRect(-23, -5 + wob, 13, 8);
      ctx.fillStyle = '#ff5fe0';
      if (e.dir > 0) ctx.fillRect(21, -4 + wob, 3, 6); else ctx.fillRect(-24, -4 + wob, 3, 6);
      var g2 = ctx.createLinearGradient(0, -16, 0, 16);
      g2.addColorStop(0, flash ? '#ffffff' : '#c9a8ff'); g2.addColorStop(1, flash ? '#ffffff' : '#6b3dff');
      ctx.fillStyle = g2; ctx.shadowColor = '#b08cff'; ctx.shadowBlur = 12;
      rrPath(-14, -14 + wob, 28, 28, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#150a3a'; rrPath(-9, -9 + wob, 18, 10, 4); ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#ff6ce0';
      ctx.beginPath(); ctx.arc(e.dir * 4, -4 + wob, 3, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-10, 3 + wob, 20, 2.4);
      // feet
      ctx.fillStyle = '#3a2390'; rrPath(-12, 13 + wob, 9, 5, 2); ctx.fill(); rrPath(3, 13 + wob, 9, 5, 2); ctx.fill();
    } else if (e.type === 'brute') {
      var g3 = ctx.createLinearGradient(0, -20, 0, 20);
      g3.addColorStop(0, flash ? '#ffffff' : '#ff7a8f'); g3.addColorStop(0.5, flash ? '#ffffff' : '#c4204f'); g3.addColorStop(1, flash ? '#ffffff' : '#6e0d33');
      ctx.fillStyle = g3; ctx.shadowColor = '#ff2d5c'; ctx.shadowBlur = 14;
      rrPath(-20, -19 + wob, 40, 36, 10); ctx.fill(); ctx.shadowBlur = 0;
      // shoulder plates
      ctx.fillStyle = flash ? '#fff' : '#ffb347';
      rrPath(-25, -12 + wob, 8, 14, 3); ctx.fill();
      rrPath(17, -12 + wob, 8, 14, 3); ctx.fill();
      // visor (angry)
      ctx.fillStyle = '#2a0614'; rrPath(-12, -9 + wob, 24, 11, 4); ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#ffd24a';
      ctx.beginPath();
      ctx.moveTo(-8, -7 + wob); ctx.lineTo(-1, -4 + wob); ctx.lineTo(-1, -1 + wob); ctx.lineTo(-8, -4 + wob); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, -7 + wob); ctx.lineTo(1, -4 + wob); ctx.lineTo(1, -1 + wob); ctx.lineTo(8, -4 + wob); ctx.closePath(); ctx.fill();
      // rivets
      ctx.fillStyle = 'rgba(255,220,140,.65)';
      ctx.beginPath(); ctx.arc(-13, 8 + wob, 2, 0, TAU); ctx.arc(13, 8 + wob, 2, 0, TAU); ctx.arc(0, 11 + wob, 2, 0, TAU); ctx.fill();
    } else if (e.type === 'drone') {
      // rotor blur
      ctx.strokeStyle = 'rgba(255,170,240,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -12, 16 + Math.sin(t * 30) * 4, 3, 0, 0, TAU); ctx.stroke();
      var g4 = ctx.createLinearGradient(0, -8, 0, 12);
      g4.addColorStop(0, flash ? '#ffffff' : '#ff9dea'); g4.addColorStop(1, flash ? '#ffffff' : '#c42aa8');
      ctx.fillStyle = g4; ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(0, 2, 17, 9, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#24071f'; rrPath(-7, -8, 14, 9, 4); ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#bff8ff'; ctx.beginPath(); ctx.arc(e.dir * 2, -3.5, 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-6, 0, 5, 2.4, -0.3, 0, TAU); ctx.fill();
    }

    // partial wrap indicator
    if (e.wrap > 0) {
      var fr = e.wrap / e.wrapMax;
      var rad = Math.max(e.w, e.h) * 0.72 + 6;
      ctx.strokeStyle = 'rgba(95,243,255,.3)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.stroke();
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10; ctx.strokeStyle = '#9ff8ff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, rad, -Math.PI / 2, -Math.PI / 2 + TAU * fr); ctx.stroke();
    }
    ctx.restore();
  }

  function drawTrappedSilhouette(type) {
    ctx.fillStyle = '#071032';
    if (type === 'hopper') {
      rrPath(-10, -9, 20, 18, 5); ctx.fill();
      ctx.fillRect(-10, 9, 6, 5); ctx.fillRect(4, 9, 6, 5);
    } else if (type === 'gunner') {
      rrPath(-10, -11, 20, 22, 4); ctx.fill();
      ctx.fillRect(10, -4, 10, 7); ctx.fillRect(-20, -4, 10, 7);
    } else if (type === 'brute') {
      rrPath(-14, -12, 28, 24, 6); ctx.fill();
      ctx.fillRect(-18, -8, 5, 10); ctx.fillRect(13, -8, 5, 10);
    } else {
      ctx.beginPath(); ctx.ellipse(0, 2, 14, 7, 0, 0, TAU); ctx.fill();
      rrPath(-6, -9, 12, 9, 3); ctx.fill();
    }
  }

  function drawCaptured(t) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.state !== 'captured') continue;
      var bob = Math.sin(t * 3 + e.bob) * 5;
      ctx.save();
      ctx.translate(e.x, e.y + bob);
      var r = 25;
      var hg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
      hg.addColorStop(0, 'rgba(95,243,255,.32)');
      hg.addColorStop(1, 'rgba(95,243,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, TAU); ctx.fill();

      var g = ctx.createRadialGradient(-9, -10, 3, 0, 0, r);
      g.addColorStop(0, 'rgba(244,254,255,.96)');
      g.addColorStop(0.35, 'rgba(140,246,255,.74)');
      g.addColorStop(0.8, 'rgba(56,150,255,.46)');
      g.addColorStop(1, 'rgba(120,90,255,.58)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();

      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.scale(0.82, 0.82);
      drawTrappedSilhouette(e.type);
      ctx.restore();

      ctx.lineWidth = 2.5; ctx.strokeStyle = '#c9fbff'; ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r - 7, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();

      // fuse timer ring
      var fr = Math.max(0, e.bubbleTimer / CFG.CAPTURE_TIME);
      var low = e.bubbleTimer < 1.6;
      var col = low ? ((Math.floor(t * 14) % 2 === 0) ? '#ff4a66' : '#ffcc4d') : '#ffcc4d';
      ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * fr); ctx.stroke();
      ctx.restore();
    }
  }

  function drawRolls(t) {
    for (var i = 0; i < rolls.length; i++) {
      var r = rolls[i];
      ctx.save();
      ctx.translate(r.x, r.y);
      // motion streaks
      ctx.strokeStyle = 'rgba(255,95,224,.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      var d = sign(r.vx) || 1;
      ctx.beginPath(); ctx.moveTo(-d * (r.r + 6), -6); ctx.lineTo(-d * (r.r + 34), -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-d * (r.r + 4), 7); ctx.lineTo(-d * (r.r + 24), 7); ctx.stroke();

      var hg = ctx.createRadialGradient(0, 0, r.r * 0.4, 0, 0, r.r * 2);
      hg.addColorStop(0, 'rgba(255,95,224,.34)'); hg.addColorStop(1, 'rgba(255,95,224,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, r.r * 2, 0, TAU); ctx.fill();

      var g = ctx.createRadialGradient(-8, -9, 3, 0, 0, r.r);
      g.addColorStop(0, 'rgba(255,244,253,.95)');
      g.addColorStop(0.4, 'rgba(255,150,236,.78)');
      g.addColorStop(0.85, 'rgba(190,70,255,.5)');
      g.addColorStop(1, 'rgba(95,243,255,.6)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r.r, 0, TAU); ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#ffd6f8'; ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(0, 0, r.r, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0;
      // spinning dashes
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (var k = 0; k < 3; k++) {
        var a0 = r.spin + k * TAU / 3;
        ctx.beginPath(); ctx.arc(0, 0, r.r - 7, a0, a0 + 0.7); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBubbles() {
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      var d = sign(b.vx) || 1;
      ctx.save();
      ctx.strokeStyle = 'rgba(95,243,255,.3)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x - d * (b.r + 2), b.y); ctx.lineTo(b.x - d * (b.r + 26), b.y); ctx.stroke();
      var g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.35, 1, b.x, b.y, b.r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#9ff8ff'); g.addColorStop(1, 'rgba(42,140,255,.75)');
      ctx.fillStyle = g; ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.32, b.r * 0.24, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawEnemyBullets() {
    for (var i = 0; i < enemyBullets.length; i++) {
      var b = enemyBullets[i];
      var len = hypot(b.vx, b.vy) || 1;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,74,102,.4)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx / len * 20, b.y - b.vy / len * 20); ctx.stroke();
      var g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r + 4);
      g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff8ea4'); g.addColorStop(1, 'rgba(255,74,102,.15)');
      ctx.fillStyle = g; ctx.shadowColor = '#ff4a66'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawPhantom(t) {
    if (!phantom) return;
    var hist = phantom.hist;
    for (var i = 0; i < hist.length; i++) {
      var h = hist[i];
      var a = (i + 1) / hist.length * 0.24;
      ctx.fillStyle = 'rgba(255,74,102,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(h.x, h.y, 17 - i * 0.8, 0, TAU); ctx.fill();
    }
    ctx.save();
    ctx.translate(phantom.x, phantom.y + Math.sin(t * 6) * 4);
    var g = ctx.createLinearGradient(0, -26, 0, 24);
    g.addColorStop(0, 'rgba(255,170,190,.96)');
    g.addColorStop(0.45, 'rgba(255,74,102,.94)');
    g.addColorStop(1, 'rgba(130,16,80,.9)');
    ctx.fillStyle = g;
    ctx.shadowColor = '#ff4a66'; ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.moveTo(-20, 20);
    ctx.lineTo(-20, -2);
    ctx.arc(0, -4, 20, Math.PI, 0);
    ctx.lineTo(20, 20);
    ctx.lineTo(10, 12); ctx.lineTo(0, 22); ctx.lineTo(-10, 12); ctx.lineTo(-20, 20);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // eyes
    ctx.fillStyle = '#fff8d8'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(-7, -6, 4.2, 5.6, 0.25, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -6, 4.2, 5.6, -0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a0018';
    ctx.beginPath(); ctx.arc(-7, -5, 2, 0, TAU); ctx.arc(7, -5, 2, 0, TAU); ctx.fill();
    // jagged mouth
    ctx.strokeStyle = '#2a0012'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(-3.5, 8); ctx.lineTo(0, 5); ctx.lineTo(3.5, 8); ctx.lineTo(7, 5); ctx.stroke();
    ctx.restore();
  }

  function drawPlayer(t) {
    var p = player;
    if (!p) return;
    var blink = p.invuln > 0 && state === 'playing' && Math.floor(t * 18) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (!blink) {
      var bob = p.onGround ? Math.sin(t * 12) * (Math.abs(p.vx) > 20 ? 1.2 : 0.4) : 0;
      ctx.save();
      ctx.translate(0, bob);
      ctx.scale(p.facing, 1);
      // legs
      ctx.fillStyle = '#1a3aa0';
      var step = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(t * 18) * 4 : 0;
      rrPath(-11 + step, 10, 8, 6, 3); ctx.fill();
      rrPath(1 - step, 10, 8, 6, 3); ctx.fill();
      // body
      var bg = ctx.createLinearGradient(0, -16, 0, 12);
      bg.addColorStop(0, '#d8fcff'); bg.addColorStop(0.45, '#5ff3ff'); bg.addColorStop(1, '#2a6dff');
      ctx.fillStyle = bg; ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 16;
      rrPath(-12, -16, 24, 27, 10); ctx.fill(); ctx.shadowBlur = 0;
      // visor
      ctx.fillStyle = '#06122e'; rrPath(-4, -11, 14, 10, 5); ctx.fill();
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath(); ctx.arc(1.5, -6, 2.1, 0, TAU); ctx.arc(8, -6, 2.1, 0, TAU); ctx.fill();
      // chest core
      ctx.fillStyle = '#ff5fe0'; ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(-4, 3, 3.2, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      // gun arm
      ctx.fillStyle = '#ff9dea'; rrPath(8, -3, 13, 6, 3); ctx.fill();
      // antenna
      ctx.strokeStyle = '#bff8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(-9, -22); ctx.stroke();
      ctx.fillStyle = '#ffcc4d'; ctx.beginPath(); ctx.arc(-9, -23, 2.4, 0, TAU); ctx.fill();
      ctx.restore();

      if (buffs.shield > 0) {
        var a = 0.5 + 0.25 * Math.sin(t * 8);
        ctx.strokeStyle = 'rgba(125,255,176,' + a.toFixed(3) + ')';
        ctx.lineWidth = 3; ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(125,255,176,.08)';
        ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < texts.length; i++) {
      var tt = texts[i];
      var a = Math.min(1, tt.life / tt.maxLife * 1.6);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = '900 ' + tt.size + 'px ' + FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,3,26,.85)'; ctx.lineJoin = 'round';
      ctx.strokeText(tt.text, tt.x, tt.y);
      ctx.fillStyle = tt.color;
      ctx.shadowColor = tt.color; ctx.shadowBlur = 10;
      ctx.fillText(tt.text, tt.x, tt.y);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function drawBanner() {
    if (!banner || banner.t >= banner.life) return;
    var k = banner.t / banner.life;
    var scale = k < 0.15 ? 0.72 + (k / 0.15) * 0.38 : 1.1 - Math.min(0.1, (k - 0.15) * 0.3);
    var alpha = k > 0.75 ? (1 - k) / 0.25 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(W / 2, 248);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 72px ' + FONT;
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(5,3,26,.88)'; ctx.lineJoin = 'round';
    ctx.strokeText(banner.text, 0, 0);
    var g = ctx.createLinearGradient(0, -40, 0, 40);
    g.addColorStop(0, banner.c1); g.addColorStop(1, banner.c2);
    ctx.fillStyle = g; ctx.shadowColor = banner.c2; ctx.shadowBlur = 26;
    ctx.fillText(banner.text, 0, 0);
    if (banner.sub) {
      ctx.font = '900 24px ' + FONT;
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,3,26,.88)';
      ctx.strokeText(banner.sub, 0, 58);
      ctx.fillStyle = '#ffd9f8'; ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 14;
      ctx.fillText(banner.sub, 0, 58);
    }
    ctx.restore();
  }

  function drawScanlines() {
    ctx.save();
    ctx.globalAlpha = 0.06; ctx.fillStyle = '#000';
    for (var y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.globalAlpha = 1;
    var v = ctx.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, H * 0.96);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function render(t) {
    var sx = shake > 0 ? Math.sin(t * 137) * shake * 0.5 : 0;
    var sy = shake > 0 ? Math.cos(t * 173) * shake * 0.4 : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBackground(t);

    ctx.save();
    ctx.translate(sx, sy);
    drawCeilingAndWalls(t);
    for (var i = 0; i < plats.length; i++) drawPlatform(plats[i], t, false);
    drawPlatform({ x: 0, y: ARENA.floor, w: W, h: H - ARENA.floor }, t, true);

    if (state !== 'start' || true) {
      drawItems(t);
      drawBursts();
      drawCaptured(t);
      drawEnemies(t);
      drawRolls(t);
      drawBubbles();
      drawEnemyBullets();
      drawPhantom(t);
      drawPlayer(t);
      drawParticles();
      drawTexts();
    }    ctx.restore();

    if (flash.a > 0) {
      ctx.fillStyle = 'rgba(' + flash.r + ',' + flash.g + ',' + flash.b + ',' + flash.a.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (state !== 'start') drawBanner();
    drawScanlines();
  }

  /* ===================================================================== HUD / DOM */
  var hudCache = { force: true, stage: '', score: '', chain: '', lives: -1, time: '', timePct: '', hurry: null, bots: '', hot: null };

  function updateHud() {
    if (!player) return;
    var s;
    s = String(stage);
    if (hudCache.stage !== s) { $('hud-stage').textContent = s; hudCache.stage = s; }
    s = fmt(score);
    if (hudCache.score !== s) { $('hud-score').textContent = s; hudCache.score = s; }
    var mult = chainMult(Math.max(1, chain));
    s = '×' + mult;
    if (hudCache.chain !== s) { $('hud-chain-mult').textContent = s; hudCache.chain = s; }
    var hot = chain >= 2;
    if (hudCache.hot !== hot) { $('hud-chain').classList.toggle('hot', hot); hudCache.hot = hot; }
    if (hudCache.lives !== lives) {
      var ips = document.querySelectorAll('#hud-lives i');
      for (var i = 0; i < ips.length; i++) {
        ips[i].classList.toggle('on', i < lives);
        ips[i].classList.toggle('off', i >= lives);
      }
      hudCache.lives = lives;
    }
    var sec = Math.ceil(Math.max(0, timeLeft));
    s = String(sec);
    if (hudCache.time !== s) { $('hud-time').textContent = s; hudCache.time = s; }
    var pct = timeLimit > 0 ? Math.max(0, Math.min(100, timeLeft / timeLimit * 100)) : 0;
    var wkey = pct.toFixed(1);
    if (hudCache.timePct !== wkey) {
      var bar = $('hud-timer-bar');
      bar.style.width = wkey + '%';
      bar.classList.toggle('warn', timeLeft <= 10 && timeLeft > 5);
      bar.classList.toggle('danger', timeLeft <= 5);
      hudCache.timePct = wkey;
    }
    var hurry = !!phantomSpawned;
    if (hudCache.hurry !== hurry) {
      $('hud-hurry').classList.toggle('hidden', !hurry);
      $('hud-timer').classList.toggle('hidden', hurry);
      hudCache.hurry = hurry;
    }
    s = String(enemies.length);
    if (hudCache.bots !== s) { $('hud-bots').textContent = s; hudCache.bots = s; }
    for (var k in buffs) {
      if (!Object.prototype.hasOwnProperty.call(buffs, k)) continue;
      var on = buffs[k] > 0;
      var key = on ? '1' : '0';
      var el = document.querySelector('.buff-chip[data-buff="' + k + '"]');
      if (hudCache['buff_' + k] !== key) {
        if (el) el.classList.toggle('on', on);
        hudCache['buff_' + k] = key;
      }
      if (on && el) {
        var em = el.querySelector('em');
        var w = Math.round(Math.min(1, buffs[k] / (k === 'shield' ? CFG.SHIELD_TIME : CFG.BUFF_TIME)) * 100);
        if (em && em.getAttribute('data-w') !== String(w)) { em.style.width = w + '%'; em.setAttribute('data-w', String(w)); }
      }
    }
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
    $('btn-left').setAttribute('aria-label', L.ariaLeft);
    $('btn-right').setAttribute('aria-label', L.ariaRight);
    $('btn-jump').setAttribute('aria-label', L.ariaJump);
    $('btn-fire').setAttribute('aria-label', L.ariaFire);
    $('start-best').textContent = fmt(save.best || 0);
    $('start-best-stage').textContent = String(save.bestStage || 0);
    $('start-best-chain').textContent = '×' + (save.bestChain || 0);
    $('over-best').textContent = fmt(save.best || 0);
    $('clear-title').textContent = L.clearTitle.replace('{n}', String(stage));
    $('final-score').textContent = fmt(score);
    $('final-stage').textContent = String(stage);
    $('final-chain').textContent = '×' + maxChainMult;
    $('over-note').textContent = L.overNote.replace('{n}', String(stage)).replace('{c}', String(maxChainMult));
    $('new-best').classList.toggle('hidden', !lastRun.isBest);
    $('clear-time').textContent = Math.ceil(lastClear.time) + L.secShort;
    $('clear-chain').textContent = '×' + lastClear.chain;
    $('clear-bonus').textContent = fmt(lastClear.bonus);
    $('clear-total').textContent = fmt(lastClear.total);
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

  /* ===================================================================== UI binding + touch */
  function bindHold(el, key) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      audio.resume();
      input.touch[key] = true;
      el.classList.add('active');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    function up() { input.touch[key] = false; el.classList.remove('active'); }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function clearTouchState() {
    input.touch.left = input.touch.right = input.touch.jump = input.touch.fire = false;
    var ids = ['btn-left', 'btn-right', 'btn-jump', 'btn-fire'];
    for (var i = 0; i < ids.length; i++) { var el = $(ids[i]); if (el) el.classList.remove('active'); }
  }

  function bindUi() {
    $('btn-play').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); newGame(); });
    $('btn-newgame').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); newGame(); });
    $('btn-resume').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); resume(); });
    $('btn-restart-stage').addEventListener('click', function (e) { e.currentTarget.blur(); restartStage(); });
    $('btn-quit').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-next').addEventListener('click', function (e) { e.currentTarget.blur(); nextStage(); });
    $('btn-clear-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-over-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-lang').addEventListener('click', function (e) { e.currentTarget.blur(); setLang(lang === 'ko' ? 'en' : 'ko'); });
    $('btn-mute').addEventListener('click', function (e) { e.currentTarget.blur(); toggleMute(); });
    $('btn-pause').addEventListener('click', function (e) {
      e.currentTarget.blur();
      if (state === 'playing') pause(); else if (state === 'paused') resume();
    });

    bindHold($('btn-left'), 'left');
    bindHold($('btn-right'), 'right');
    bindHold($('btn-jump'), 'jump');
    bindHold($('btn-fire'), 'fire');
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
      clearTouchState();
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
      x: player.x, y: player.y, vx: player.vx, vy: player.vy, facing: player.facing,
      onGround: player.onGround, invuln: player.invuln, fireCd: player.fireCd,
      coyote: player.coyote, jumpBuf: player.jumpBuf
    };
  }
  function snapEnemy(e) {
    return {
      id: e.id, type: e.type, x: e.x, y: e.y, w: e.w, h: e.h, state: e.state, wrap: e.wrap, wrapMax: e.wrapMax,
      dir: e.dir, vx: e.vx, vy: e.vy, onGround: e.onGround, bubbleTimer: e.bubbleTimer, passive: e.passive
    };
  }
  function findEnemy(id) {
    for (var i = 0; i < enemies.length; i++) if (enemies[i].id === id) return enemies[i];
    return null;
  }

  var api = {
    version: VERSION, CFG: CFG, PLAYER: PLAYER, ARENA: ARENA, ENEMY_STATS: ENEMY_STATS,
    LAYOUTS: LAYOUTS, STAGE_DEFS: STAGE_DEFS
  };
  Object.defineProperties(api, {
    state: { get: function () { return state; } },
    stage: { get: function () { return stage; } },
    score: { get: function () { return Math.round(score); } },
    lives: { get: function () { return lives; } },
    chain: { get: function () { return chain; } },
    chainMult: { get: function () { return chainMult(Math.max(1, chain)); } },
    chainTimer: { get: function () { return chainTimer; } },
    maxChainMult: { get: function () { return maxChainMult; } },
    stageMaxChain: { get: function () { return stageMaxChainMult; } },
    timeLeft: { get: function () { return timeLeft; } },
    timeLimit: { get: function () { return timeLimit; } },
    stageTime: { get: function () { return stageTime; } },
    phantomSpawned: { get: function () { return phantomSpawned; } },
    phantom: { get: function () { return phantom ? { x: phantom.x, y: phantom.y, vx: phantom.vx, vy: phantom.vy, speed: phantom.speed } : null; } },
    player: { get: function () { return player ? snapPlayer() : null; } },
    buffs: { get: function () { return { speed: buffs.speed, power: buffs.power, rapid: buffs.rapid, shield: buffs.shield }; } },
    enemies: { get: function () { return enemies.map(snapEnemy); } },
    enemyCount: { get: function () { return enemies.length; } },
    aliveCount: { get: function () { return enemies.filter(function (e) { return e.state === 'alive'; }).length; } },
    capturedCount: { get: function () { return enemies.filter(function (e) { return e.state === 'captured'; }).length; } },
    bubbles: { get: function () { return bubbles.map(function (b) { return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, life: b.life, pierce: b.pierce }; }); } },
    rolls: { get: function () { return rolls.map(function (r) { return { x: r.x, y: r.y, vx: r.vx, vy: r.vy, r: r.r, life: r.life, bounces: r.bounces }; }); } },
    bursts: { get: function () { return bursts.map(function (b) { return { x: b.x, y: b.y, r: b.r, maxR: b.maxR, age: b.age }; }); } },
    items: { get: function () { return items.map(function (it) { return { x: it.x, y: it.y, type: it.type, landed: it.landed, life: it.life }; }); } },
    enemyBullets: { get: function () { return enemyBullets.map(function (b) { return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, life: b.life }; }); } },
    events: { get: function () { return events.slice(); } },
    save: { get: function () { return JSON.parse(JSON.stringify(save)); } },
    lang: { get: function () { return lang; } },
    frozen: { get: function () { return flags.frozen; } },
    invincible: { get: function () { return flags.invincible; } },
    stageCfgCur: { get: function () { return JSON.parse(JSON.stringify(cfgCur)); } },
    layout: { get: function () { return layoutIdx; } },
    platforms: { get: function () { return plats.map(function (p) { return { x: p.x, y: p.y, w: p.w, h: p.h }; }); } },
    audioState: { get: function () { return { ctx: audio.ctx ? audio.ctx.state : 'none', music: audio.musicOn, muted: audio.muted, bpm: audio.bpm }; } }
  });

  api.debug = {
    freeze: function (b) { flags.frozen = !!b; if (!b) lastT = performance.now(); },
    newGame: function () { newGame(); },
    startStage: function (n) { setupStage(n); state = 'playing'; showScreen(null); refreshDom(); lastT = performance.now(); },
    nextStage: function () { if (state !== 'clear') { state = 'clear'; } nextStage(); },
    restartStage: function () { restartStage(); },
    toMenu: function () { toMenu(); },
    pause: function () { pause(); },
    resume: function () { resume(); },
    endRun: function () { if (state === 'playing') endRun(); },
    simulate: function (sec) {
      var dt = 1 / 60;
      var n = Math.max(1, Math.round(sec / dt));
      for (var i = 0; i < n && state === 'playing'; i++) update(dt);
      if (state !== 'playing') updateIdle(dt);
      render(animT);
    },
    step: function (dt) {
      dt = dt || 1 / 60;
      if (state === 'playing') update(dt); else updateIdle(dt);
    },
    render: function () { render(animT); },
    setInvincible: function (b) { flags.invincible = !!b; },
    setSeed: function (n) { seedRng(n); },
    clearEvents: function () { events.length = 0; },
    setInput: function (o) { input.override = { left: !!(o && o.left), right: !!(o && o.right), jump: !!(o && o.jump), fire: !!(o && o.fire) }; },
    clearInput: function () { input.override = null; input.touch.left = input.touch.right = input.touch.jump = input.touch.fire = false; jumpPrev = false; },
    setLives: function (n) { lives = clamp(Math.round(n), 0, 9); hudCache.lives = -1; updateHud(); },
    setScore: function (n) { score = n; hudCache.score = ''; updateHud(); },
    setChain: function (n) { chain = Math.max(0, n | 0); chainTimer = chain ? CFG.CHAIN_WINDOW : 0; hudCache.chain = ''; updateHud(); },
    setTimeLeft: function (sec) { timeLeft = Math.max(0, sec); },
    forcePhantom: function () { if (!phantomSpawned) spawnPhantom(); },
    setInvuln: function (n) { player.invuln = n || 0; },
    setPlayer: function (x, y, vx) {
      player.x = x; player.y = y; player.vx = vx || 0; player.vy = 0; player.onGround = false;
      player.coyote = 0; player.jumpBuf = 0;
    },
    hurt: function (cause) { player.invuln = 0; return hurtPlayer(cause || 'debug'); },
    killPlayer: function () { lives = 1; player.invuln = 0; buffs.shield = 0; hudCache.lives = -1; return hurtPlayer('debug'); },
    addEnemy: function (type, x, topY) {
      var st = ENEMY_STATS[type];
      if (!st) return null;
      var e = {
        id: nextEnemyId++, type: type, w: st.w, h: st.h, wrapMax: st.wrapMax, wrap: 0, state: 'alive',
        x: x, y: 0, dir: -1, onGround: false, vx: 0, vy: 0, timer: 0, jumpTimer: 9999, fireTimer: 9999,
        bob: 0, hitFlash: 0, bubbleTimer: 0, passive: false, baseY: 0
      };
      if (type === 'drone') { e.x = x; e.y = topY; e.baseY = topY; }
      else { e.y = topY - e.h / 2; e.onGround = true; }
      enemies.push(e);
      hudCache.bots = ''; updateHud();
      return e.id;
    },
    setEnemyPassive: function (id, b) { var e = findEnemy(id); if (e) { e.passive = !!b; if (b) { e.vx = 0; e.vy = 0; } } },
    setEnemyPos: function (id, x, y) { var e = findEnemy(id); if (e) { e.x = x; e.y = y; e.vx = 0; e.vy = 0; e.onGround = false; } },
    setEnemyWrap: function (id, n) {
      var e = findEnemy(id);
      if (!e || e.state !== 'alive') return null;
      e.wrap = Math.max(0, Math.min(e.wrapMax, n | 0));
      if (e.wrap >= e.wrapMax) captureEnemy(e);
      return e.wrap;
    },
    captureEnemy: function (id) {
      var e = findEnemy(id);
      if (!e || e.state !== 'alive') return false;
      e.wrap = e.wrapMax;
      captureEnemy(e);
      return true;
    },
    removeEnemy: function (id) {
      var e = findEnemy(id);
      if (e) e.state = 'dead';
      compactDead(); hudCache.bots = ''; updateHud();
      if (state === 'playing' && enemies.length === 0) stageClear();
    },
    clearEnemies: function () { enemies = []; hudCache.bots = ''; updateHud(); },
    spawnBubble: function (x, y, dir, life) {
      bubbles.push({
        x: x, y: y, vx: (dir || 1) * PLAYER.bubbleSpeed, vy: 0, r: PLAYER.bubbleR,
        life: life || 0.8, pierce: 0, hit: [], dead: false
      });
      return bubbles.length;
    },
    clearBubbles: function () { bubbles = []; },
    popAt: function (x, y, radius) {
      bursts.push({ x: x, y: y, r: 14, maxR: radius || CFG.BURST_RADIUS, age: 0, life: CFG.BURST_LIFE, hit: [] });
      return bursts.length;
    },
    clearBursts: function () { bursts = []; },
    dropItem: function (x, y, type) { dropItem(x, y, type); return items.length; },
    clearItems: function () { items = []; },
    setBuff: function (type, sec) {
      if (Object.prototype.hasOwnProperty.call(buffs, type)) {
        buffs[type] = Math.max(0, sec === undefined ? CFG.BUFF_TIME : sec);
        updateHud();
      }
    },
    clearEnemyBullets: function () { enemyBullets = []; },
    spawnEnemyBullet: function (x, y, vx, vy) {
      enemyBullets.push({ x: x, y: y, vx: vx || 0, vy: vy || 0, r: 6, life: 4.5, dead: false });
      return enemyBullets.length;
    },
    clearFx: function () { particles = []; texts = []; shake = 0; flash.a = 0; banner.t = banner.life; },
    chainMult: function (c) { return chainMult(c); },
    stageCfg: function (n) { return stageCfg(n); },
    rosterFor: function (n) { return rosterFor(n); },
    timeBonus: function () { return phantomSpawned ? 0 : Math.ceil(Math.max(0, timeLeft)) * CFG.TIME_BONUS_PER_SEC; }
  };
  window.__TRAP__ = api;

  /* ===================================================================== boot */
  function boot() {
    fitStage();
    bindUi();
    state = 'start';
    seedRng(0x7EA70000 + 7919);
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
