/* NEON STRIKER 1999 — 레트로 전투기 탄막 슈팅 (v1.0.0)
   An original retro corner-store arcade vertical bullet-hell shooter:
   pixel-dot fighters, neon vector bosses, chiptune audio. Vanilla JS + Canvas 2D +
   Web Audio API. All art is drawn procedurally; no external images, fonts,
   libraries or audio files — no copyrighted characters, names or melodies. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 840, TAU = Math.PI * 2;
  var SAVE_KEY = 'neonstriker.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ layout / tuning
  var HUD_H = 66;
  var FIELD = { left: 22, right: W - 22, top: 86, bottom: H - 16 };
  var PB = { x1: FIELD.left + 14, x2: FIELD.right - 14, y1: HUD_H + 46, y2: FIELD.bottom - 16 };
  var START_X = W / 2, START_Y = H - 118;
  var PLAYER_HIT_R = 5;
  var PLAYER_SPEED = 350, POINTER_SPEED = 680;
  var START_LIVES = 3, START_BOMBS = 3, MAX_BOMBS = 5;
  var INVULN_TIME = 2.4, BOMB_INVULN = 3.2, BOMB_COOLDOWN = 0.35;
  var POWER_MAX = 4, HOMING_MAX = 4;
  var FIRE_INTERVAL = 0.085, MISSILE_INTERVAL = 0.72;
  var LASER_DPS0 = 30, LASER_DPS_STEP = 16;
  var MAX_BULLETS = 620, MAX_PBULLETS = 240, MAX_PARTICLES = 420;
  var STAGE_BOSS_T = 40, BOSS_WARN_T = 37.4;
  var MINI_TIMES = [13.0, 26.0];
  var WAVE_START_T = 0.5;

  var ENEMY_DEFS = {
    grunt:  { hp: 3,    r: 15, score: 120,   shootEvery: 1.3,  drop: 0.07 },
    weaver: { hp: 5,    r: 17, score: 220,   shootEvery: 1.65, drop: 0.20 },
    tank:   { hp: 26,   r: 27, score: 800,   shootEvery: 1.45, drop: 1.00 },
    mini:   { hp: 150,  r: 34, score: 2500,  shootEvery: 1.05, drop: 1.00 },
    boss:   { hp: 1100, r: 56, score: 20000, shootEvery: 1.15, drop: 0 }
  };

  var ITEM_COLORS = { P: '#ffd24a', L: '#5ff3ff', H: '#ff8adf', B: '#7dffb0' };
  var BULLET_COLORS = { orb: '#ff5fe0', dart: '#5ff3ff', big: '#b39bff' };

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON STRIKER 1999 — 레트로 전투기 탄막 슈팅 | 아케이드 HTML5 웹게임',
      metaDesc: '옛날 문방구 오락기 감성 그대로! 네온 레트로 전투기를 조종해 적 편대·조준 탄막·미니보스를 뚫고 매 스테이지 끝의 3페이즈 거대 보스를 격파하는 종스크롤 탄막 슈팅. 자동 연사, 필살기 BOMB 3회, 파워업 P·레이저·호밍 미사일. 최고 기록은 브라우저에 저장되며 PC·모바일에서 설치 없이 바로 플레이.',
      canvasLabel: 'NEON STRIKER 1999 게임 화면',
      logoSub: '레트로 전투기 탄막 슈팅',
      tagline: '문방구 오락기에서 뽑아 온 레트로 전투기! 쉴 틈 없는 탄막을 뚫고 3페이즈 보스를 격파하라.',
      how1t: '이동 · 자동 연사', how1d: '드래그 · WASD/방향키 · 사격은 자동',
      how2t: '필살기 BOMB', how2d: '탄막 소거 + 무적 폭발 (3회 · Space)',
      how3t: '파워업', how3d: 'P 파워 · L 레이저 · H 호밍 미사일',
      feat1: '오락실 동전 순삭 난이도', feat2: '보스 3페이즈 탄막', feat3: '레트로 칩튠 사운드',
      bestScore: '최고 점수', bestStage: '최고 스테이지', bestNone: '—',
      play: '코인 투입 · 시작',
      keysHint: '드래그/WASD 이동 · 자동 연사 · Space 폭탄 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      gameOver: 'GAME OVER', newBest: '신기록!',
      finalScore: '최종 점수', overStage: '도달 스테이지', overKills: '격파한 적', overBosses: '격파 보스', overBombs: '사용 폭탄',
      bestScoreLbl: '최고 점수', bestStageLbl: '최고 스테이지',
      retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      bombLabel: '필살기 폭탄', bombTitle: '폭탄 (Space)',
      muteLabel: '소리 끄기', muteTitle: '소리 (M)', pauseLabel: '일시정지', pauseTitle: '일시정지 (P)',
      hudScore: 'SCORE', hudHi: 'HI', hudStage: 'STAGE', hudBombs: 'BOMB',
      hudVulcan: 'VULCAN', hudLaser: 'LASER', hudHoming: 'HOMING', hudPower: 'PWR',
      bossLabel: 'BOSS', phaseLabel: 'PHASE',
      bannerStage: 'STAGE {n}', bannerStageSub: '적 편대 → 미니보스 → 3페이즈 보스',
      bannerMini: 'MINI BOSS', bannerMiniSub: '미니보스 접근!',
      bannerWarning: 'WARNING!!', bannerWarningSub: '거대 보스 접근 중',
      bannerBoss: 'BOSS', bannerBossSub: '3페이즈 탄막을 뚫어라!',
      bannerPhase: 'PHASE {n}', bannerPhase2Sub: '페이즈 전환 — 탄막 강화!', bannerPhase3Sub: '최종 페이즈 — 탄막 폭주!',
      bannerClear: 'STAGE CLEAR!', bannerClearSub: '+{n}점 · 다음 스테이지로!',
      insertCoin: 'INSERT COIN', credit: 'CREDIT 00', onePlayer: '1 PLAYER'
    },
    en: {
      docTitle: 'NEON STRIKER 1999 — Retro Fighter Bullet-Hell Shooter | Free HTML5 Arcade Game',
      metaDesc: 'A retro corner-store arcade vertical bullet-hell shooter: pilot a neon fighter through relentless formations, aimed barrages and mini-bosses, and down the 3-phase giant boss at the end of every stage. Auto-fire, BOMB ×3, power-ups (P, Laser, Homing missiles). High scores save in your browser — no install, PC and mobile.',
      canvasLabel: 'NEON STRIKER 1999 game screen',
      logoSub: 'RETRO FIGHTER BULLET-HELL',
      tagline: 'A retro fighter straight from a corner-store arcade! Blast through relentless barrages and down the 3-phase boss.',
      how1t: 'MOVE · AUTO-FIRE', how1d: 'Drag · WASD/Arrows · firing is automatic',
      how2t: 'BOMB', how2d: 'Clear bullets + invincible blast (×3 · Space)',
      how3t: 'POWER-UPS', how3d: 'P Power · L Laser · H Homing missiles',
      feat1: 'COIN-MUNCHING DIFFICULTY', feat2: '3-PHASE BOSS BARRAGE', feat3: 'RETRO CHIPTUNE AUDIO',
      bestScore: 'Best score', bestStage: 'Best stage', bestNone: '—',
      play: 'INSERT COIN · START',
      keysHint: 'Drag / WASD move · auto-fire · Space bomb · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'Taking a short breather…', resume: 'RESUME', restart: 'RESTART', menu: 'Main menu', pauseHint: 'P / Esc also resumes',
      gameOver: 'GAME OVER', newBest: 'NEW BEST!',
      finalScore: 'Final score', overStage: 'Stage reached', overKills: 'Kills', overBosses: 'Bosses downed', overBombs: 'Bombs used',
      bestScoreLbl: 'Best score', bestStageLbl: 'Best stage',
      retry: 'PLAY AGAIN!', retryHint: 'Press Enter / Space to retry',
      bombLabel: 'Special bomb', bombTitle: 'Bomb (Space)',
      muteLabel: 'Mute sound', muteTitle: 'Sound (M)', pauseLabel: 'Pause', pauseTitle: 'Pause (P)',
      hudScore: 'SCORE', hudHi: 'HI', hudStage: 'STAGE', hudBombs: 'BOMB',
      hudVulcan: 'VULCAN', hudLaser: 'LASER', hudHoming: 'HOMING', hudPower: 'PWR',
      bossLabel: 'BOSS', phaseLabel: 'PHASE',
      bannerStage: 'STAGE {n}', bannerStageSub: 'Formations → Mini-boss → 3-phase boss',
      bannerMini: 'MINI BOSS', bannerMiniSub: 'Mini-boss incoming!',
      bannerWarning: 'WARNING!!', bannerWarningSub: 'Giant boss approaching',
      bannerBoss: 'BOSS', bannerBossSub: 'Break through the 3-phase barrage!',
      bannerPhase: 'PHASE {n}', bannerPhase2Sub: 'Phase shift — barrage upgraded!', bannerPhase3Sub: 'Final phase — bullet storm!',
      bannerClear: 'STAGE CLEAR!', bannerClearSub: '+{n} pts · Next stage!',
      insertCoin: 'INSERT COIN', credit: 'CREDIT 00', onePlayer: '1 PLAYER'
    }
  };

  // ------------------------------------------------------------------ helpers
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rand(a, b) { return a + (b - a) * rnd(); }
  function hexRgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hexA(hex, a) { var c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function fmt(n) {
    n = Math.round(n);
    var s = String(Math.abs(n));
    var out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return (n < 0 ? '-' : '') + s + out;
  }
  function round2(v) { return Math.round(v * 100) / 100; }
  function normAng(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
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

  // ------------------------------------------------------------------ pixel sprites
  var SPR_PLAYER = [
    '.....#.....',
    '....###....',
    '....#O#....',
    '...#.O.#...',
    '...#.O.#...',
    '..##.O.##..',
    '.#.#.O.#.#.',
    '##...O...##',
    '#....O....#',
    '.....#.....',
    '....###....',
    '....#.#....'
  ];
  var SPR_GRUNT = [
    '..#...#..',
    '.##.#.##.',
    '####O####',
    '.##.#.##.',
    '..##.##..',
    '...###...',
    '....#....'
  ];
  var SPR_WEAVER = [
    '#.........#',
    '##..###..##',
    '.##.###.##.',
    '..###O###..',
    '...##O##...',
    '....###....',
    '.....#.....',
    '.....#.....'
  ];
  var SPR_TANK = [
    '..#.......#..',
    '.###.....###.',
    '#############',
    '##..##O##..##',
    '#############',
    '.###########.',
    '..###OOO###..',
    '..##..#..##..',
    '...#..#..#...',
    '..###.#.###..',
    '..#.......#..'
  ];
  var PAL_PLAYER = { '#': '#bffcff', 'O': '#ffd24a' };
  var PAL_PLAYER_HIT = { '#': '#ffffff', 'O': '#ffffff' };
  var PAL_GRUNT = { '#': '#ff5fe0', 'O': '#ffd24a' };
  var PAL_WEAVER = { '#': '#b39bff', 'O': '#5ff3ff' };
  var PAL_TANK = { '#': '#ffb347', 'O': '#5ff3ff' };
  var PAL_HIT = { '#': '#ffffff', 'O': '#ffffff' };

  // ------------------------------------------------------------------ state
  var canvas = null, ctx2d = null;
  var audio = null;
  var state = 'start';
  var score = 0, stage = 1, stageTime = 0, gameTime = 0, renderTime = 0;
  var lives = START_LIVES, bombs = START_BOMBS, power = 0, weapon = 'vulcan', homing = 0;
  var invuln = 0, bombCooldown = 0, bombFlash = 0;
  var kills = 0, bossKills = 0, bombsUsed = 0;
  var stageClearing = false, clearT = 0;
  var miniSpawned = 0, bossWarned = false, bossSpawned = false;
  var waveIdx = 0, waveT = WAVE_START_T;
  var enemies = [], bullets = [], pbullets = [], missiles = [], items = [], particles = [], rings = [], texts = [], banners = [];
  var boss = null;
  var shake = 0, flash = 0, frozen = false, ghost = false, invincible = false;
  var laserOn = false, laserSparkT = 0;
  var rnd = Math.random;
  var lastTs = 0, enemySeq = 0;
  var activePointer = null, drag = null;
  var keys = { left: false, right: false, up: false, down: false };
  var player = { x: START_X, y: START_Y, tx: START_X, ty: START_Y, fireT: 0, missileT: 0, dead: false };
  var stars = [];
  var save = defaultSave();
  var SCREENS = ['screen-start', 'screen-pause', 'screen-over'];

  // ------------------------------------------------------------------ save / i18n
  function defaultSave() { return { v: 1, best: 0, bestStage: 0, plays: 0, muted: false, lang: 'ko' }; }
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

  function updateBombBtn() {
    var bc = byId('bomb-count');
    if (bc) bc.textContent = '×' + bombs;
    var bb = byId('btn-bomb');
    if (bb) bb.classList.toggle('is-empty', bombs <= 0);
  }

  function syncButtons() {
    var bp = byId('btn-pause'), bm = byId('btn-mute'), bb = byId('btn-bomb');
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
    if (bb) {
      bb.hidden = state !== 'playing';
      bb.setAttribute('aria-label', t('bombLabel'));
      bb.title = t('bombTitle');
    }
    updateBombBtn();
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

  // ------------------------------------------------------------------ scaling
  function hpScale() { return 1 + 0.30 * (stage - 1); }
  function bossHpScale() { return 1 + 0.45 * (stage - 1); }
  function bulletSpeedScale() { return 1 + 0.065 * (stage - 1); }
  function fireRateScale() { return 1 + 0.055 * (stage - 1); }

  // ------------------------------------------------------------------ run / stage flow
  function resetRunVars() {
    score = 0; gameTime = 0; stageTime = 0;
    lives = START_LIVES; bombs = START_BOMBS; power = 0; weapon = 'vulcan'; homing = 0;
    invuln = 0; bombCooldown = 0; bombFlash = 0;
    kills = 0; bossKills = 0; bombsUsed = 0;
    stageClearing = false; clearT = 0;
    boss = null; miniSpawned = 0; bossWarned = false; bossSpawned = false;
    waveIdx = 0; waveT = WAVE_START_T;
    enemies.length = 0; bullets.length = 0; pbullets.length = 0; missiles.length = 0; items.length = 0;
    particles.length = 0; rings.length = 0; texts.length = 0; banners.length = 0;
    shake = 0; flash = 0; ghost = false; invincible = false; laserOn = false; laserSparkT = 0;
    player.x = player.tx = START_X; player.y = player.ty = START_Y; player.fireT = 0; player.missileT = 0; player.dead = false;
    drag = null; activePointer = null;
    keys.left = keys.right = keys.up = keys.down = false;
  }

  function startRun() {
    if (state === 'playing') return;
    resetRunVars();
    save.plays++;
    persist();
    if (audio) { audio.init(); audio.resume(); audio.setIntensity(1); audio.startMusic(); audio.start(); }
    setState('playing');
    hideScreens();
    startStage(1);
  }

  function startStage(n) {
    stage = n;
    stageTime = 0; waveIdx = (n - 1) * 2; waveT = WAVE_START_T + 0.35;
    miniSpawned = 0; bossWarned = false; bossSpawned = false;
    boss = null;
    enemies.length = 0; bullets.length = 0; pbullets.length = 0; missiles.length = 0;
    if (n > 1) texts.length = 0;
    save.bestStage = Math.max(save.bestStage, n);
    persist();
    if (audio) audio.setIntensity(n);
    banners.push({ text: t('bannerStage', { n: n }), sub: t('bannerStageSub'), life: 1.5, maxLife: 1.5, color: n % 2 ? '#5ff3ff' : '#ffd24a', big: true });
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
    enemies.length = 0; bullets.length = 0; pbullets.length = 0; missiles.length = 0; items.length = 0;
    boss = null; laserOn = false; stageClearing = false;
    showScreen('screen-start');
    updateStartInfo();
    if (audio) { audio.stopMusic(); audio.click(); }
  }

  function gameOver() {
    if (state !== 'playing') return false;
    var nb = score > save.best;
    if (nb) save.best = score;
    if (stage > save.bestStage) save.bestStage = stage;
    persist();
    laserOn = false;
    setState('over');
    var el;
    el = byId('final-score'); if (el) el.textContent = fmt(score);
    el = byId('over-stage'); if (el) el.textContent = String(stage);
    el = byId('over-kills'); if (el) el.textContent = fmt(kills);
    el = byId('over-bosses'); if (el) el.textContent = String(bossKills);
    el = byId('over-bombs'); if (el) el.textContent = String(bombsUsed);
    el = byId('best-score'); if (el) el.textContent = fmt(save.best);
    el = byId('best-stage'); if (el) el.textContent = String(save.bestStage);
    var badge = byId('new-best'); if (badge) badge.classList.toggle('hidden', !(nb && score > 0));
    showScreen('screen-over');
    if (audio) { audio.stopMusic(); audio.gameOver(); if (nb) audio.newBest(); }
    return nb;
  }

  // ------------------------------------------------------------------ bullets / items
  function spawnBullet(x, y, ang, spd, r, color, kind) {
    if (bullets.length >= MAX_BULLETS) return null;
    var b = {
      x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      r: r, color: color || BULLET_COLORS.orb, kind: kind || 'orb', t: 0
    };
    bullets.push(b);
    return b;
  }
  function fan(x, y, ang, count, spread, spd, r, color, kind) {
    if (count <= 0) return;
    for (var i = 0; i < count; i++) {
      var a = count === 1 ? ang : ang - spread / 2 + spread * i / (count - 1);
      spawnBullet(x, y, a, spd, r, color, kind);
    }
  }
  function ring(x, y, count, spd, r, color, offsetAng, kind) {
    for (var i = 0; i < count; i++) spawnBullet(x, y, (offsetAng || 0) + TAU * i / count, spd, r, color, kind);
  }
  function aimedAngle(x, y) { return Math.atan2(player.y - y, player.x - x); }

  function spawnItem(kind, x, y) {
    items.push({ kind: kind, x: clamp(x, FIELD.left + 20, FIELD.right - 20), y: y, vy: 92, t: 0, phase: rnd() * TAU });
  }

  function collectItem(it) {
    var kind = it.kind;
    if (kind === 'P') {
      if (power < POWER_MAX) { power++; pushText(player.x, player.y - 42, 'POWER UP!', '#ffd24a'); }
      else { score += 500; pushText(player.x, player.y - 42, '+500', '#ffd24a'); }
    } else if (kind === 'L') {
      if (weapon === 'laser') {
        if (power < POWER_MAX) power++;
        else score += 500;
        pushText(player.x, player.y - 42, 'LASER UP!', '#5ff3ff');
      } else {
        weapon = 'laser';
        pushText(player.x, player.y - 42, 'LASER!', '#5ff3ff');
      }
    } else if (kind === 'H') {
      if (homing < HOMING_MAX) { homing++; pushText(player.x, player.y - 42, 'HOMING ×' + homing, '#ff8adf'); }
      else { score += 500; pushText(player.x, player.y - 42, '+500', '#ff8adf'); }
    } else if (kind === 'B') {
      if (bombs < MAX_BOMBS) { bombs++; pushText(player.x, player.y - 42, 'BOMB +1', '#7dffb0'); }
      else { score += 500; pushText(player.x, player.y - 42, '+500', '#7dffb0'); }
    }
    score += 50;
    updateBombBtn();
    if (audio) audio.powerup();
  }

  // ------------------------------------------------------------------ effects
  function spawnSpark(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      var a = rnd() * TAU, sp = 20 + rnd() * 80;
      particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.16 + rnd() * 0.2, maxLife: 0.36, size: 1.5 + rnd() * 2, color: color });
    }
  }
  function spawnExplosion(x, y, count, color) {
    for (var i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      var a = rnd() * TAU, sp = 40 + rnd() * 230;
      particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + rnd() * 0.45, maxLife: 0.75, size: 2 + rnd() * 3.5, color: color });
    }
  }
  function pushText(x, y, text, color) {
    texts.push({ x: clamp(x, 60, W - 60), y: y, text: text, color: color || '#fff', life: 0.85, maxLife: 0.85 });
  }
  function bigBurst(x, y) {
    for (var i = 0; i < 5; i++) {
      var ox = x + (rnd() - 0.5) * 150, oy = y + (rnd() - 0.5) * 100;
      spawnExplosion(ox, oy, 22, i % 2 ? '#ffd24a' : '#ff5fe0');
      rings.push({ x: ox, y: oy, r: 8, maxR: 120 + rnd() * 160, life: 0.5 + rnd() * 0.3, maxLife: 0.8, color: i % 2 ? '#ffd24a' : '#ff5fe0', lw: 5 });
    }
    shake = Math.max(shake, 28);
    flash = Math.max(flash, 1.0);
  }

  // ------------------------------------------------------------------ spawning
  function spawnEnemy(type, x, y, opts) {
    opts = opts || {};
    var d = ENEMY_DEFS[type];
    var scale = type === 'boss' ? bossHpScale() : hpScale();
    var e = {
      id: ++enemySeq, type: type, x: x, y: y, baseX: x, t: 0, age: 0,
      hp: d.hp * scale, maxHp: d.hp * scale, r: d.r,
      score: Math.round(d.score * (1 + 0.25 * (stage - 1))),
      shootT: opts.shootDelay != null ? opts.shootDelay : (0.55 + rnd() * 0.7),
      entering: true, dead: false, hitT: 0, volley: 0,
      movePhase: rnd() * TAU,
      driftAmp: opts.driftAmp != null ? opts.driftAmp : (type === 'grunt' ? 22 : type === 'weaver' ? 125 : 0),
      speed: opts.speed != null ? opts.speed : (type === 'grunt' ? 108 + stage * 9 : type === 'weaver' ? 64 + stage * 5 : 90),
      targetY: opts.targetY != null ? opts.targetY : (type === 'boss' ? 150 : type === 'mini' ? 134 : 138),
      phase: type === 'boss' ? 1 : 0,
      miniIndex: 0, spiralA: rnd() * TAU, spiralT: 0.2, sweepT: 1.2
    };
    enemies.push(e);
    return e;
  }

  function spawnWave(k) {
    var roll = k % 7;
    if (roll === 0) {
      // V formation of 5 grunts
      for (var i = -2; i <= 2; i++) {
        spawnEnemy('grunt', W / 2 + i * 54, -42 - Math.abs(i) * 30, { driftAmp: 14, shootDelay: 1.0 + Math.abs(i) * 0.12 });
      }
    } else if (roll === 1) {
      // diagonal line sweep
      for (var j = 0; j < 5; j++) {
        spawnEnemy('grunt', 70 + j * 95, -36 - j * 22, { shootDelay: 0.75 + j * 0.12 });
      }
    } else if (roll === 2) {
      spawnEnemy('weaver', 150, -42, { shootDelay: 0.8 });
      spawnEnemy('weaver', W - 150, -64, { shootDelay: 1.0 });
    } else if (roll === 3) {
      spawnEnemy('tank', W / 2 + ((k % 2) ? 90 : -90), -64, { shootDelay: 1.2, targetY: 138 });
      spawnEnemy('grunt', 120, -40, { shootDelay: 1.1 });
      spawnEnemy('grunt', W - 120, -40, { shootDelay: 1.25 });
    } else if (roll === 4) {
      spawnEnemy('weaver', W / 2, -42, { shootDelay: 0.8 });
      for (var m = 0; m < 2; m++) {
        spawnEnemy('grunt', 110 + m * 60, -30 - m * 26, { shootDelay: 0.6 + m * 0.12 });
        spawnEnemy('grunt', W - 110 - m * 60, -30 - m * 26, { shootDelay: 0.72 + m * 0.12 });
      }
    } else if (roll === 5) {
      for (var n = 0; n < 4; n++) spawnEnemy('grunt', 80 + n * 126, -38 - (n % 2) * 32, { driftAmp: 18, shootDelay: 0.6 + n * 0.09 });
    } else {
      spawnEnemy('weaver', 130, -42, { shootDelay: 0.7 });
      spawnEnemy('weaver', 410, -42, { shootDelay: 0.9 });
      spawnEnemy('tank', W / 2, -86, { shootDelay: 1.6, targetY: 132 });
    }
  }

  function spawnMini(idx) {
    var e = spawnEnemy('mini', W / 2, -84, { shootDelay: 1.0, targetY: 134 });
    e.miniIndex = idx;
    banners.push({ text: idx === 0 ? t('bannerMini') : t('bannerMini') + '!!', sub: t('bannerMiniSub'), life: 1.0, maxLife: 1.0, color: '#5ff3ff', big: false });
  }

  function spawnBoss() {
    var b = spawnEnemy('boss', W / 2, -110, { shootDelay: 1.4, targetY: 150 });
    b.phase = 1; b.volley = 0; b.spiralA = rnd() * TAU; b.spiralT = 0.25; b.sweepT = 1.2;
    boss = b;
    return b;
  }

  // ------------------------------------------------------------------ player actions
  function setTarget(x, y) {
    player.tx = clamp(x, PB.x1, PB.x2);
    player.ty = clamp(y, PB.y1, PB.y2);
  }

  function triggerBomb() {
    if (state !== 'playing' || bombs <= 0 || bombCooldown > 0 || player.dead) return false;
    bombs--; bombsUsed++;
    bombCooldown = BOMB_COOLDOWN;
    invuln = Math.max(invuln, BOMB_INVULN);
    bombFlash = 1.0;
    shake = Math.max(shake, 22);
    flash = Math.max(flash, 1.0);
    var cleared = bullets.length;
    var gain = Math.min(cleared, 240) * 10;
    for (var i = 0; i < bullets.length; i += 2) spawnSpark(bullets[i].x, bullets[i].y, '#ffd24a', 2);
    bullets.length = 0;
    score += gain;
    rings.push({ x: player.x, y: player.y, r: 14, maxR: 640, life: 0.6, maxLife: 0.6, color: '#ffd24a', lw: 8 });
    rings.push({ x: player.x, y: player.y, r: 6, maxR: 400, life: 0.45, maxLife: 0.45, color: '#ff5fe0', lw: 6 });
    for (var j = enemies.length - 1; j >= 0; j--) {
      var e = enemies[j];
      if (e.dead) continue;
      damageEnemy(e, e.type === 'boss' ? 60 + 10 * stage : (e.type === 'mini' ? 70 : 99999));
    }
    pushText(player.x, player.y - 48, 'BOMB!', '#ffd24a');
    updateBombBtn();
    if (audio) audio.bomb();
    return true;
  }

  function playerHit() {
    if (state !== 'playing' || invuln > 0 || ghost || invincible || player.dead) return;
    if (bombFlash > 0.55) return; // expanding bomb blast gives a short grace
    lives--;
    invuln = INVULN_TIME;
    if (power > 0) power--;
    shake = Math.max(shake, 18);
    flash = Math.max(flash, 0.85);
    spawnExplosion(player.x, player.y, 26, '#5ff3ff');
    rings.push({ x: player.x, y: player.y, r: 10, maxR: 190, life: 0.4, maxLife: 0.4, color: '#5ff3ff', lw: 5 });
    bullets.length = 0; // arcade mercy clear
    updateBombBtn();
    if (audio) audio.hit();
    if (lives <= 0) { lives = 0; gameOver(); }
  }

  function fireVulcan() {
    var p = power;
    var n = [2, 3, 4, 5, 6][p];
    var dmg = 1.25 + 0.3 * p;
    var spread = 0.05 + 0.022 * p;
    var base = -Math.PI / 2;
    for (var i = 0; i < n; i++) {
      var off = i - (n - 1) / 2;
      var a = base + off * spread;
      if (pbullets.length >= MAX_PBULLETS) pbullets.shift();
      pbullets.push({
        x: player.x + off * 7, y: player.y - 26,
        vx: Math.cos(a) * 980, vy: Math.sin(a) * 980,
        r: 5, dmg: dmg, kind: 'vulcan', life: 2.0, color: '#bffcff'
      });
    }
    if (audio) audio.shoot();
  }

  function fireMissiles() {
    var salvo = Math.min(homing, 4);
    for (var i = 0; i < salvo; i++) {
      var side = i % 2 === 0 ? -1 : 1;
      var off = 22 + Math.floor(i / 2) * 10;
      missiles.push({
        x: player.x + side * off, y: player.y + 4,
        vx: side * 90, vy: -180, r: 5,
        dmg: 3 + 0.6 * power, life: 3.6, t: 0, target: null
      });
    }
    if (audio) audio.missile();
  }

  function findNearestEnemy(x, y) {
    var best = null, bd = Infinity;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      var dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // ------------------------------------------------------------------ damage / kills
  function damageEnemy(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg;
    e.hitT = 0.07;
    if (e.hp <= 0) killEnemy(e);
  }

  function dropItemsFor(e) {
    if (e.type === 'tank') {
      spawnItem('P', e.x, e.y);
      if (rnd() < 0.25) spawnItem('H', e.x + 26, e.y);
    } else if (e.type === 'weaver') {
      if (rnd() < 0.22) {
        var r = rnd();
        spawnItem(r < 0.55 ? 'P' : (r < 0.8 ? 'H' : (r < 0.92 ? 'L' : 'B')), e.x, e.y);
      }
    } else if (e.type === 'grunt') {
      if (rnd() < 0.06) {
        var r2 = rnd();
        spawnItem(r2 < 0.6 ? 'P' : (r2 < 0.82 ? 'B' : 'H'), e.x, e.y);
      }
    }
  }

  function killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    kills++;
    score += e.score;
    if (e.type === 'boss') {
      bossKills++;
      bigBurst(e.x, e.y);
      bullets.length = 0;
      if (boss === e) boss = null;
      onBossDown(e);
      return;
    }
    if (e.type === 'mini') {
      spawnExplosion(e.x, e.y, 36, '#5ff3ff');
      rings.push({ x: e.x, y: e.y, r: 14, maxR: 230, life: 0.45, maxLife: 0.45, color: '#5ff3ff', lw: 6 });
      shake = Math.max(shake, 14);
      if (audio) audio.bigExplosion();
      spawnItem('P', e.x - 26, e.y);
      spawnItem(e.miniIndex === 0 ? 'L' : 'H', e.x + 26, e.y);
      if (rnd() < 0.6) spawnItem('B', e.x, e.y + 24);
      return;
    }
    spawnExplosion(e.x, e.y, e.type === 'tank' ? 20 : 9, e.type === 'tank' ? '#ffb347' : '#ff5fe0');
    if (e.type === 'tank') {
      rings.push({ x: e.x, y: e.y, r: 10, maxR: 130, life: 0.35, maxLife: 0.35, color: '#ffb347', lw: 5 });
      shake = Math.max(shake, 8);
      if (audio) audio.bigExplosion();
    } else if (audio) audio.explosion();
    dropItemsFor(e);
  }

  function onBossDown(e) {
    var bonus = 5000 * stage;
    score += bonus;
    stageClearing = true;
    clearT = 2.3;
    save.bestStage = Math.max(save.bestStage, stage);
    if (score > save.best) save.best = score;
    persist();
    rings.push({ x: e.x, y: e.y, r: 20, maxR: 620, life: 0.8, maxLife: 0.8, color: '#ffd24a', lw: 9 });
    rings.push({ x: e.x, y: e.y, r: 10, maxR: 400, life: 0.6, maxLife: 0.6, color: '#ff5fe0', lw: 7 });
    banners.push({ text: t('bannerClear'), sub: t('bannerClearSub', { n: fmt(bonus) }), life: 2.0, maxLife: 2.0, color: '#ffd24a', big: true });
    if (audio) { audio.bigExplosion(); audio.stageClear(); }
  }

  // ------------------------------------------------------------------ enemy movement & fire
  function moveEnemy(e, dt) {
    if (e.type === 'grunt') {
      e.y += e.speed * dt;
      e.x = e.baseX + Math.sin(e.t * 2.2 + e.movePhase) * e.driftAmp;
    } else if (e.type === 'weaver') {
      e.y += e.speed * dt;
      e.x = e.baseX + Math.sin(e.t * 1.5 + e.movePhase) * e.driftAmp;
    } else if (e.type === 'tank') {
      if (e.entering) {
        e.y += 95 * dt;
        if (e.y >= e.targetY) { e.y = e.targetY; e.entering = false; }
      } else if (e.age > 16) {
        e.y += 110 * dt;
        if (e.y > H + 80) e.dead = true;
      } else {
        e.x = e.baseX + Math.sin(e.t * 0.85 + e.movePhase) * 95;
      }
      e.x = clamp(e.x, FIELD.left + e.r, FIELD.right - e.r);
    } else if (e.type === 'mini') {
      if (e.entering) {
        e.y += 100 * dt;
        if (e.y >= e.targetY) { e.y = e.targetY; e.entering = false; }
      } else {
        e.x = W / 2 + Math.sin(e.t * 0.72 + e.movePhase) * 150;
      }
      e.x = clamp(e.x, FIELD.left + e.r + 4, FIELD.right - e.r - 4);
    } else if (e.type === 'boss') {
      if (e.entering) {
        e.y += 78 * dt;
        if (e.y >= e.targetY) { e.y = e.targetY; e.entering = false; }
      } else {
        e.x = W / 2 + Math.sin(e.t * 0.55) * 132;
      }
      e.x = clamp(e.x, FIELD.left + e.r + 8, FIELD.right - e.r - 8);
    }
  }

  function enemyShoot(e, dt) {
    if (e.y < 16) return;
    if (e.type === 'boss') { bossShoot(e, dt); return; }
    e.shootT -= dt * fireRateScale();
    if (e.shootT > 0) return;
    var bs = bulletSpeedScale();
    var a = aimedAngle(e.x, e.y);
    if (e.type === 'grunt') {
      e.shootT = ENEMY_DEFS.grunt.shootEvery + rnd() * 0.4;
      var spd = (168 + stage * 7) * bs;
      if (stage >= 2) fan(e.x, e.y + 8, a, 2, 0.18, spd, 5, '#ff5fe0', 'orb');
      else spawnBullet(e.x, e.y + 8, a, spd, 5, '#ff5fe0', 'orb');
    } else if (e.type === 'weaver') {
      e.shootT = ENEMY_DEFS.weaver.shootEvery;
      fan(e.x, e.y + 8, a, 3, 0.44, (156 + stage * 6) * bs, 5, '#b39bff', 'orb');
    } else if (e.type === 'tank') {
      e.shootT = ENEMY_DEFS.tank.shootEvery;
      e.volley++;
      if (e.volley % 2 === 1) ring(e.x, e.y, 10 + Math.min(6, stage), (118 + stage * 5) * bs, 6, '#ffb347', rnd() * TAU, 'orb');
      else fan(e.x, e.y + 12, a, 3, 0.32, (188 + stage * 6) * bs, 5, '#ffd24a', 'orb');
    } else if (e.type === 'mini') {
      e.shootT = ENEMY_DEFS.mini.shootEvery / fireRateScale();
      e.volley++;
      var v = e.volley % 3;
      if (v === 1) fan(e.x, e.y + 24, a, 5 + Math.min(3, stage), 0.6, 182 * bs, 5.5, '#5ff3ff', 'orb');
      else if (v === 2) ring(e.x, e.y, 14 + Math.min(8, stage * 2), 132 * bs, 6, '#ff8adf', rnd() * TAU, 'orb');
      else {
        var aa = aimedAngle(e.x, e.y);
        for (var d = -1; d <= 1; d++) spawnBullet(e.x + d * 40, e.y + 22, aa + d * 0.17, 285 * bs, 4, '#5ff3ff', 'dart');
      }
    }
  }

  function onBossPhase(e, ph) {
    var cleared = bullets.length;
    for (var i = 0; i < bullets.length; i += 2) spawnSpark(bullets[i].x, bullets[i].y, '#ffd24a', 2);
    bullets.length = 0;
    score += Math.min(cleared, 200) * 10;
    e.shootT = 0.75; e.spiralT = 0.25; e.sweepT = 1.1; e.volley = 0;
    shake = Math.max(shake, 16);
    flash = Math.max(flash, 0.7);
    rings.push({ x: e.x, y: e.y, r: 20, maxR: 430, life: 0.55, maxLife: 0.55, color: ph === 3 ? '#ff3b5c' : '#ffd24a', lw: 7 });
    banners.push({
      text: t('bannerPhase', { n: ph }),
      sub: ph === 3 ? t('bannerPhase3Sub') : t('bannerPhase2Sub'),
      life: 1.1, maxLife: 1.1, color: ph === 3 ? '#ff3b5c' : '#ffd24a', big: true
    });
    if (audio) audio.phase();
  }

  function bossShoot(e, dt) {
    var ratio = e.hp / e.maxHp;
    var np = ratio > 0.66 ? 1 : (ratio > 0.33 ? 2 : 3);
    if (np !== e.phase) {
      e.phase = np;
      onBossPhase(e, np);
    }
    var bs = bulletSpeedScale();
    var fr = fireRateScale();
    e.shootT -= dt * fr;
    if (e.shootT <= 0) {
      var a = aimedAngle(e.x, e.y + 30);
      e.volley++;
      if (e.phase === 1) {
        e.shootT = 1.1;
        if (e.volley % 3 === 0) ring(e.x, e.y + 14, 16 + Math.min(8, stage * 2), 122 * bs, 6, '#ff5fe0', rnd() * TAU, 'orb');
        else if (e.volley % 3 === 1) fan(e.x, e.y + 34, a, 7 + Math.min(4, stage), 0.72, 178 * bs, 5, '#ff5fe0', 'orb');
        else {
          for (var s = -1; s <= 1; s += 2) {
            var tx = e.x + s * 98, ty = e.y + 16;
            fan(tx, ty, Math.atan2(player.y - ty, player.x - tx), 3, 0.28, 238 * bs, 4, '#5ff3ff', 'dart');
          }
        }
      } else if (e.phase === 2) {
        e.shootT = 0.84;
        if (e.volley % 2 === 0) ring(e.x, e.y + 10, 18 + Math.min(8, stage * 2), 132 * bs, 6, '#ffd24a', rnd() * TAU, 'orb');
        else fan(e.x, e.y + 34, a, 9 + Math.min(4, stage * 2), 0.98, 192 * bs, 5, '#ff5fe0', 'orb');
      } else {
        e.shootT = 0.6;
        if (e.volley % 2 === 0) ring(e.x, e.y + 10, 22 + Math.min(8, stage * 2), 142 * bs, 6, '#ff5fe0', rnd() * TAU, 'orb');
        else {
          fan(e.x, e.y + 34, a, 11 + Math.min(5, stage * 2), 1.26, 208 * bs, 5, '#ffd24a', 'orb');
          for (var k2 = 0; k2 < 4; k2++) spawnBullet(e.x, e.y + 18, TAU * k2 / 4 + e.spiralA, 92 * bs, 8, '#b39bff', 'big');
        }
      }
    }
    if (e.phase >= 2) {
      e.spiralT -= dt;
      if (e.spiralT <= 0) {
        var arms = e.phase === 3 ? 3 : 2;
        e.spiralT = e.phase === 3 ? 0.09 : 0.12;
        e.spiralA += 0.31;
        for (var i2 = 0; i2 < arms; i2++) {
          spawnBullet(e.x, e.y + 10, e.spiralA + TAU * i2 / arms, (e.phase === 3 ? 182 : 162) * bs, 5.5, e.phase === 3 ? '#ff8adf' : '#b39bff', 'orb');
        }
      }
      e.sweepT -= dt;
      if (e.sweepT <= 0) {
        e.sweepT = e.phase === 3 ? 1.2 : 1.7;
        for (var s2 = -1; s2 <= 1; s2 += 2) {
          var sx = e.x + s2 * 104, sy = e.y + 14;
          spawnBullet(sx, sy, Math.PI / 2 + s2 * 0.12, 258 * bs, 4, '#5ff3ff', 'dart');
          spawnBullet(sx, sy, Math.PI / 2 - s2 * 0.18, 228 * bs, 4, '#5ff3ff', 'dart');
        }
      }
    } else {
      e.spiralT = 0.2;
      e.sweepT = 1.2;
    }
  }

  // ------------------------------------------------------------------ update systems
  function updatePlayer(dt) {
    if (player.dead) return;
    var dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    var dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (dx || dy) {
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      player.x = clamp(player.x + dx / len * PLAYER_SPEED * dt, PB.x1, PB.x2);
      player.y = clamp(player.y + dy / len * PLAYER_SPEED * dt, PB.y1, PB.y2);
      player.tx = player.x; player.ty = player.y;
    } else {
      var ddx = player.tx - player.x, ddy = player.ty - player.y;
      var dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist > 0.5) {
        var step = Math.min(dist, POINTER_SPEED * dt);
        player.x += ddx / dist * step;
        player.y += ddy / dist * step;
      }
    }
    player.x = clamp(player.x, PB.x1, PB.x2);
    player.y = clamp(player.y, PB.y1, PB.y2);

    player.fireT -= dt;
    if (player.fireT <= 0) {
      if (weapon !== 'laser') fireVulcan();
      player.fireT = FIRE_INTERVAL;
    }
    if (homing > 0) {
      player.missileT -= dt;
      if (player.missileT <= 0) {
        fireMissiles();
        player.missileT = MISSILE_INTERVAL;
      }
    }
  }

  function updateStage(dt) {
    if (stageClearing) return;
    stageTime += dt;
    if (miniSpawned < MINI_TIMES.length && stageTime >= MINI_TIMES[miniSpawned]) {
      spawnMini(miniSpawned);
      miniSpawned++;
    }
    if (!bossWarned && stageTime >= BOSS_WARN_T) {
      bossWarned = true;
      banners.push({ text: t('bannerWarning'), sub: t('bannerWarningSub'), life: 1.7, maxLife: 1.7, color: '#ff3b5c', big: true });
      if (audio) audio.warning();
    }
    if (!bossSpawned && stageTime >= STAGE_BOSS_T) {
      bossSpawned = true;
      spawnBoss();
      banners.push({ text: t('bannerBoss'), sub: t('bannerBossSub'), life: 1.4, maxLife: 1.4, color: '#ff3b5c', big: true });
      if (audio) audio.phase();
    }
    if (bossSpawned) return;
    waveT -= dt;
    if (waveT <= 0) {
      spawnWave(waveIdx);
      waveIdx++;
      waveT = Math.max(1.35, 2.15 - 0.12 * (stage - 1));
    }
  }

  function updateEnemies(dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.dead) { enemies.splice(i, 1); continue; }
      e.t += dt;
      e.age += dt;
      if (e.hitT > 0) e.hitT -= dt;
      moveEnemy(e, dt);
      if (e.dead) { enemies.splice(i, 1); continue; }
      if ((e.mode === 'dive' || e.mode === 'weave') && e.y > H + 70) { enemies.splice(i, 1); continue; }
      if ((e.type === 'grunt' || e.type === 'weaver') && e.y > H + 70) { enemies.splice(i, 1); continue; }
      enemyShoot(e, dt);
      if (state !== 'playing') return;
      if (invuln <= 0 && !ghost && !invincible && !player.dead) {
        var dx = e.x - player.x, dy = e.y - player.y;
        var rr = e.r * 0.72 + PLAYER_HIT_R;
        if (dx * dx + dy * dy < rr * rr) {
          playerHit();
          if (state !== 'playing') return;
          damageEnemy(e, 20);
          if (state !== 'playing') return;
        }
      }
    }
  }

  function updateLaser(dt) {
    laserOn = false;
    if (state !== 'playing' || player.dead || weapon !== 'laser') return;
    laserOn = true;
    var halfW = 8 + 3.4 * power;
    var dps = LASER_DPS0 + LASER_DPS_STEP * power;
    laserSparkT -= dt;
    var spark = false;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      if (e.y > player.y - 6) continue;
      if (Math.abs(e.x - player.x) <= halfW + e.r * 0.75) {
        damageEnemy(e, dps * dt * (e.type === 'boss' ? 1.15 : 1));
        spark = true;
        if (laserSparkT <= 0) spawnSpark(player.x + (rnd() - 0.5) * halfW * 1.6, e.y + (rnd() - 0.5) * e.r, '#5ff3ff', 1);
      }
    }
    if (spark && laserSparkT <= 0) laserSparkT = 0.045;
  }

  function updatePbullets(dt) {
    for (var i = pbullets.length - 1; i >= 0; i--) {
      var b = pbullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.y < -30 || b.x < -20 || b.x > W + 20) { pbullets.splice(i, 1); continue; }
      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j];
        if (e.dead) continue;
        var dx = e.x - b.x, dy = e.y - b.y;
        var rr = e.r * 0.85 + b.r;
        if (dx * dx + dy * dy <= rr * rr) {
          damageEnemy(e, b.dmg);
          spawnSpark(b.x, b.y, b.color, 1);
          if (state !== 'playing') return;
          pbullets.splice(i, 1);
          break;
        }
      }
    }
  }

  function explodeMissile(m) {
    rings.push({ x: m.x, y: m.y, r: 6, maxR: 50, life: 0.24, maxLife: 0.24, color: '#ff8adf', lw: 4 });
    spawnExplosion(m.x, m.y, 6, '#ff8adf');
    for (var j = 0; j < enemies.length; j++) {
      var e = enemies[j];
      if (e.dead) continue;
      var dx = e.x - m.x, dy = e.y - m.y;
      if (dx * dx + dy * dy <= Math.pow(52 + e.r * 0.5, 2)) damageEnemy(e, m.dmg);
    }
  }

  function updateMissiles(dt) {
    for (var i = missiles.length - 1; i >= 0; i--) {
      var m = missiles[i];
      m.t += dt; m.life -= dt;
      if (m.life <= 0) { explodeMissile(m); missiles.splice(i, 1); continue; }
      if (!m.target || m.target.dead) m.target = findNearestEnemy(m.x, m.y);
      var ang = Math.atan2(m.vy, m.vx);
      if (m.target) {
        var want = Math.atan2(m.target.y - m.y, m.target.x - m.x);
        ang += clamp(normAng(want - ang), -5.2 * dt, 5.2 * dt);
      } else {
        ang += clamp(normAng(-Math.PI / 2 - ang), -3 * dt, 3 * dt);
      }
      var speed = 430;
      m.vx = Math.cos(ang) * speed; m.vy = Math.sin(ang) * speed;
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.y < -30 || m.x < -30 || m.x > W + 30) { missiles.splice(i, 1); continue; }
      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j];
        if (e.dead) continue;
        var dx = e.x - m.x, dy = e.y - m.y;
        var rr = e.r * 0.85 + m.r;
        if (dx * dx + dy * dy <= rr * rr) {
          explodeMissile(m);
          missiles.splice(i, 1);
          break;
        }
      }
    }
  }

  function updateItems(dt) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.t += dt;
      it.y += it.vy * dt;
      it.x += Math.sin(it.t * 2.4 + it.phase) * 24 * dt;
      if (it.y > H + 30) { items.splice(i, 1); continue; }
      if (state === 'playing' && !player.dead) {
        var dx = it.x - player.x, dy = it.y - player.y;
        if (dx * dx + dy * dy < 34 * 34) {
          collectItem(it);
          items.splice(i, 1);
        }
      }
    }
  }

  function updateEnemyBullets(dt) {
    var hit = false;
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.t += dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -40 || b.y > H + 40 || b.x < -40 || b.x > W + 40) { bullets.splice(i, 1); continue; }
      if (!hit && invuln <= 0 && !ghost && !invincible && !player.dead) {
        var dx = b.x - player.x, dy = b.y - player.y;
        var rr = PLAYER_HIT_R + b.r * 0.62;
        if (dx * dx + dy * dy <= rr * rr) hit = true;
      }
    }
    if (hit) playerHit();
  }

  function updateEffects(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= (1 - 2.2 * dt); p.vy = p.vy * (1 - 2.2 * dt) + 90 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (i = rings.length - 1; i >= 0; i--) {
      var r = rings[i];
      r.life -= dt;
      r.r += (r.maxR - r.r) * Math.min(1, dt * 6);
      if (r.life <= 0) rings.splice(i, 1);
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i];
      tx.y -= 46 * dt;
      tx.life -= dt;
      if (tx.life <= 0) texts.splice(i, 1);
    }
    for (i = banners.length - 1; i >= 0; i--) {
      banners[i].life -= dt;
      if (banners[i].life <= 0) banners.splice(i, 1);
    }
  }

  function update(dt) {
    if (state !== 'playing') return;
    gameTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 40);
    if (flash > 0) flash = Math.max(0, flash - dt * 2.8);
    if (bombFlash > 0) bombFlash -= dt;
    if (bombCooldown > 0) bombCooldown -= dt;
    if (invuln > 0) invuln -= dt;

    updatePlayer(dt);
    updateStage(dt);
    updateEnemies(dt);
    if (state !== 'playing') return;
    updateLaser(dt);
    updatePbullets(dt);
    if (state !== 'playing') return;
    updateMissiles(dt);
    if (state !== 'playing') return;
    updateItems(dt);
    updateEnemyBullets(dt);
    if (state !== 'playing') return;
    updateEffects(dt);

    if (stageClearing) {
      clearT -= dt;
      if (clearT <= 0) {
        stageClearing = false;
        startStage(stage + 1);
      }
    }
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
    return snapshot();
  }

  function snapshot() {
    return {
      state: state, score: Math.round(score), stage: stage,
      stageTime: round2(stageTime), gameTime: round2(gameTime),
      lives: lives, bombs: bombs, power: power, weapon: weapon, homing: homing,
      invuln: round2(invuln), clearing: stageClearing,
      enemies: enemies.filter(function (e) { return !e.dead; }).length, bullets: bullets.length, pbullets: pbullets.length,
      missiles: missiles.length, items: items.length,
      boss: (boss && !boss.dead) ? { hp: Math.round(boss.hp), maxHp: Math.round(boss.maxHp), phase: boss.phase, x: Math.round(boss.x), y: Math.round(boss.y) } : null,
      kills: kills, bossKills: bossKills, bombsUsed: bombsUsed,
      player: { x: Math.round(player.x * 10) / 10, y: Math.round(player.y * 10) / 10 }
    };
  }

  // ------------------------------------------------------------------ rendering
  function buildStars() {
    stars.length = 0;
    var cols = ['#ffffff', '#9fdcff', '#ff9de9', '#ffe58a', '#b39bff'];
    for (var i = 0; i < 80; i++) {
      stars.push({ x: rnd() * W, y: rnd() * H, sp: 14 + rnd() * 78, s: rnd() < 0.25 ? 2 : 1, color: cols[Math.floor(rnd() * cols.length)] });
    }
  }

  function drawBackground(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#100736');
    g.addColorStop(0.55, '#080320');
    g.addColorStop(1, '#04020f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // scrolling neon grid
    ctx.strokeStyle = 'rgba(95,243,255,0.05)';
    ctx.lineWidth = 1;
    var off = (renderTime * 70) % 60;
    for (var y = off; y < H; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(95,243,255,0.03)';
    for (var x = 30; x < W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    // pixel stars
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var sy = (st.y + renderTime * st.sp) % H;
      ctx.fillStyle = st.color;
      ctx.globalAlpha = 0.35 + 0.55 * (st.sp / 92);
      ctx.fillRect(Math.round(st.x), Math.round(sy), st.s, st.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawSprite(ctx, rows, pal, cx, cy, px) {
    var h = rows.length, w = rows[0].length;
    var x0 = Math.round(cx - w * px / 2), y0 = Math.round(cy - h * px / 2);
    var size = Math.ceil(px);
    for (var r = 0; r < h; r++) {
      var line = rows[r];
      for (var c = 0; c < w; c++) {
        var ch = line.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x0 + c * px, y0 + r * px, size, size);
      }
    }
  }

  function glowCircle(ctx, x, y, r, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexA(color, alpha));
    g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function drawItems(ctx) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var col = ITEM_COLORS[it.kind] || '#fff';
      var pulse = 1 + 0.08 * Math.sin(renderTime * 7 + it.phase);
      var s = 13 * pulse;
      ctx.save();
      ctx.translate(it.x, it.y);
      glowCircle(ctx, 0, 0, 28, col, 0.45);
      roundRectPath(ctx, -s, -s, s * 2, s * 2, 7);
      ctx.fillStyle = 'rgba(8,6,28,0.92)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '900 17px ' + MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.kind, 0, 1);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawEnemies(ctx) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      if (e.type === 'grunt') {
        glowCircle(ctx, e.x, e.y, 24, '#ff5fe0', 0.32);
        drawSprite(ctx, SPR_GRUNT, e.hitT > 0 ? PAL_HIT : PAL_GRUNT, e.x, e.y, 2.6);
      } else if (e.type === 'weaver') {
        glowCircle(ctx, e.x, e.y, 28, '#b39bff', 0.34);
        drawSprite(ctx, SPR_WEAVER, e.hitT > 0 ? PAL_HIT : PAL_WEAVER, e.x, e.y, 2.4);
      } else if (e.type === 'tank') {
        glowCircle(ctx, e.x, e.y, 40, '#ffb347', 0.34);
        drawSprite(ctx, SPR_TANK, e.hitT > 0 ? PAL_HIT : PAL_TANK, e.x, e.y, 3.2);
        drawHpPip(ctx, e, 30, -(e.r + 12));
      } else if (e.type === 'mini') {
        drawMini(ctx, e);
        drawHpPip(ctx, e, 46, -(e.r + 16));
      } else if (e.type === 'boss') {
        drawBoss(ctx, e);
      }
    }
  }

  function drawHpPip(ctx, e, w, dy) {
    var y = e.y + dy;
    var pr = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(e.x - w / 2, y, w, 4);
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(e.x - w / 2, y, w * pr, 4);
  }

  function drawMini(ctx, e) {
    var r = e.r;
    var killedFlash = e.hitT > 0;
    ctx.save();
    ctx.translate(e.x, e.y);
    glowCircle(ctx, 0, 0, r * 2.1, '#5ff3ff', 0.4);
    // wings
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0); ctx.lineTo(-r * 1.6, r * 0.5); ctx.lineTo(-r * 1.2, -r * 0.25); ctx.closePath();
    ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 1.6, r * 0.5); ctx.lineTo(r * 1.2, -r * 0.25); ctx.closePath();
    ctx.fillStyle = killedFlash ? '#ffffff' : 'rgba(26,20,70,0.95)';
    ctx.fill();
    ctx.strokeStyle = killedFlash ? '#ffffff' : '#5ff3ff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // hull
    ctx.beginPath();
    ctx.moveTo(0, r * 0.95);
    ctx.lineTo(r * 1.05, r * 0.1);
    ctx.lineTo(r * 0.7, -r * 0.72);
    ctx.lineTo(-r * 0.7, -r * 0.72);
    ctx.lineTo(-r * 1.05, r * 0.1);
    ctx.closePath();
    ctx.fillStyle = killedFlash ? '#ffffff' : 'rgba(16,12,52,0.96)';
    ctx.fill();
    ctx.strokeStyle = killedFlash ? '#ffffff' : '#ff8adf';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // turrets
    ctx.fillStyle = killedFlash ? '#ffffff' : '#5ff3ff';
    ctx.beginPath(); ctx.arc(-r * 0.62, r * 0.2, r * 0.19, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.62, r * 0.2, r * 0.19, 0, TAU); ctx.fill();
    // core eye
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 0.26 + Math.sin(renderTime * 8) * 1.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBoss(ctx, e) {
    var phase = e.phase || 1;
    var col = phase === 3 ? '#ff3b5c' : (phase === 2 ? '#ffd24a' : '#5ff3ff');
    var col2 = phase === 3 ? '#ffd24a' : '#ff8adf';
    var flashHit = e.hitT > 0;
    var r = e.r;
    ctx.save();
    ctx.translate(e.x, e.y);
    glowCircle(ctx, 0, 0, r * 2.5, col, 0.36);

    // shoulder pods
    for (var s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(s * r * 1.1, -r * 0.55);
      ctx.lineTo(s * r * 1.95, -r * 0.1);
      ctx.lineTo(s * r * 1.85, r * 0.65);
      ctx.lineTo(s * r * 1.05, r * 0.5);
      ctx.closePath();
      ctx.fillStyle = flashHit ? '#ffffff' : 'rgba(18,12,58,0.96)';
      ctx.fill();
      ctx.strokeStyle = flashHit ? '#ffffff' : col2;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // turret
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(s * r * 1.5, r * 0.25, r * 0.2, 0, TAU); ctx.fill();
    }

    // main hull
    ctx.beginPath();
    ctx.moveTo(0, r * 1.12);
    ctx.lineTo(r * 0.95, r * 0.5);
    ctx.lineTo(r * 1.1, -r * 0.5);
    ctx.lineTo(r * 0.6, -r * 0.95);
    ctx.lineTo(-r * 0.6, -r * 0.95);
    ctx.lineTo(-r * 1.1, -r * 0.5);
    ctx.lineTo(-r * 0.95, r * 0.5);
    ctx.closePath();
    ctx.fillStyle = flashHit ? '#ffffff' : 'rgba(12,8,44,0.97)';
    ctx.fill();
    ctx.strokeStyle = flashHit ? '#ffffff' : col;
    ctx.lineWidth = 3;
    ctx.stroke();

    // armor lines
    ctx.strokeStyle = hexA(col, 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, 0); ctx.lineTo(r * 0.7, 0);
    ctx.moveTo(0, -r * 0.7); ctx.lineTo(0, r * 0.55);
    ctx.stroke();

    // core eye
    var pulse = 0.85 + 0.15 * Math.sin(renderTime * 7);
    glowCircle(ctx, 0, r * 0.05, r * 0.6, col2, 0.65);
    ctx.fillStyle = flashHit ? '#ffffff' : '#ffd24a';
    ctx.beginPath();
    ctx.arc(0, r * 0.05, r * 0.27 * pulse, 0, TAU);
    ctx.fill();
    ctx.fillStyle = phase === 3 ? '#ff3b5c' : '#0a0420';
    ctx.beginPath();
    ctx.arc(0, r * 0.05, r * 0.12, 0, TAU);
    ctx.fill();

    // turrets
    ctx.fillStyle = col;
    for (var t2 = -1; t2 <= 1; t2++) {
      ctx.beginPath();
      ctx.arc(t2 * r * 0.55, r * 0.66, r * 0.15, 0, TAU);
      ctx.fill();
    }

    // phase pips
    for (var p = 0; p < 3; p++) {
      ctx.fillStyle = (3 - p) <= phase ? col : 'rgba(255,255,255,0.15)';
      var px = (p - 1) * 14;
      ctx.beginPath(); ctx.arc(px, -r * 0.72, 3.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayerBullets(ctx) {
    for (var i = 0; i < pbullets.length; i++) {
      var b = pbullets[i];
      ctx.fillStyle = 'rgba(95,243,255,0.35)';
      ctx.beginPath(); ctx.ellipse(b.x, b.y, 5, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = b.color || '#bffcff';
      ctx.beginPath(); ctx.ellipse(b.x, b.y, 2.2, 7, 0, 0, TAU); ctx.fill();
    }
  }

  function drawMissiles(ctx) {
    for (var i = 0; i < missiles.length; i++) {
      var m = missiles[i];
      var ang = Math.atan2(m.vy, m.vx);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = 'rgba(255,138,223,0.4)';
      ctx.beginPath(); ctx.ellipse(0, 4, 5, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff8adf';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-1.5, -2, 3, 5);
      ctx.restore();
    }
  }

  function drawEnemyBullets(ctx) {
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      var r = b.r;
      ctx.fillStyle = hexA(b.color, 0.36);
      ctx.beginPath(); ctx.arc(b.x, b.y, r * 1.85, 0, TAU); ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(b.x, b.y, Math.max(1.2, r * 0.42), 0, TAU); ctx.fill();
    }
  }

  function drawPlayer(ctx) {
    if (player.dead) return;
    var blink = invuln > 0 && Math.floor(renderTime * 20) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.4;
    glowCircle(ctx, player.x, player.y, 34, '#5ff3ff', 0.42);
    // engine flames (pixel blocks)
    var fl = 7 + (Math.sin(renderTime * 42) > 0 ? 4 : 0);
    ctx.fillStyle = 'rgba(255,180,80,0.9)';
    ctx.fillRect(player.x - 5, player.y + 16, 3, fl);
    ctx.fillRect(player.x + 2, player.y + 16, 3, fl);
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    ctx.fillRect(player.x - 5, player.y + 16, 3, Math.max(3, fl - 4));
    ctx.fillRect(player.x + 2, player.y + 16, 3, Math.max(3, fl - 4));
    drawSprite(ctx, SPR_PLAYER, PAL_PLAYER, player.x, player.y, 3);
    // hit core dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(player.x, player.y, 2.6, 0, TAU); ctx.fill();
    ctx.restore();

    // bomb blast overlay ring
    if (bombFlash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(bombFlash, 0, 1) * 0.5;
      ctx.strokeStyle = '#ffd24a';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(player.x, player.y, (1 - bombFlash) * 560 + 20, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawLaser(ctx) {
    if (!laserOn || weapon !== 'laser' || player.dead) return;
    var halfW = 8 + 3.4 * power;
    var flick = 0.72 + 0.28 * Math.sin(renderTime * 62);
    var topY = HUD_H + 2;
    var len = Math.max(0, player.y - 22 - topY);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createLinearGradient(player.x - halfW * 2, 0, player.x + halfW * 2, 0);
    g.addColorStop(0, 'rgba(95,243,255,0)');
    g.addColorStop(0.5, 'rgba(170,248,255,' + (0.8 * flick) + ')');
    g.addColorStop(1, 'rgba(95,243,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(player.x - halfW * 2, topY, halfW * 4, len);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * flick) + ')';
    ctx.fillRect(player.x - halfW * 0.3, topY, halfW * 0.6, len);
    ctx.fillStyle = 'rgba(180,250,255,0.9)';
    ctx.beginPath(); ctx.arc(player.x, player.y - 22, halfW * 0.7 + 2 * Math.sin(renderTime * 40), 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawParticles(ctx) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.ceil(p.size), Math.ceil(p.size));
    }
    ctx.globalAlpha = 1;
  }

  function drawRings(ctx) {
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var a = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.lw * a);
      ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(1, r.r), 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawTexts(ctx) {
    for (var i = 0; i < texts.length; i++) {
      var tx = texts[i];
      ctx.save();
      ctx.globalAlpha = clamp(tx.life / tx.maxLife, 0, 1);
      ctx.font = '900 14px ' + MONO;
      ctx.textAlign = 'center';
      ctx.fillStyle = tx.color;
      ctx.shadowColor = tx.color;
      ctx.shadowBlur = 8;
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.restore();
    }
  }

  function drawBanners(ctx) {
    for (var i = 0; i < banners.length; i++) {
      var b = banners[i];
      var a = clamp(b.life / 0.35, 0, 1) * clamp((b.maxLife - b.life) / 0.12 + 0.25, 0, 1);
      var y = H * 0.34;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = b.color;
      ctx.font = '900 ' + (b.big ? 40 : 25) + 'px ' + MONO;
      ctx.fillText(b.text, W / 2, y);
      if (b.sub) {
        ctx.shadowBlur = 8;
        ctx.font = '800 14px ' + FONT;
        ctx.fillStyle = '#eef2ff';
        ctx.fillText(b.sub, W / 2, y + 30);
      }
      ctx.restore();
    }
  }

  function drawHud(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,3,24,0.8)';
    ctx.fillRect(0, 0, W, HUD_H);
    var lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, 'rgba(95,243,255,0)');
    lg.addColorStop(0.5, 'rgba(95,243,255,0.6)');
    lg.addColorStop(1, 'rgba(255,95,224,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, HUD_H - 1.5, W, 1.5);

    ctx.textAlign = 'left';
    ctx.font = '800 10px ' + FONT;
    ctx.fillStyle = '#8fa4d8';
    ctx.fillText(t('hudScore'), 16, 16);
    ctx.font = '900 24px ' + MONO;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(fmt(score), 16, 42);
    ctx.font = '800 10px ' + FONT;
    ctx.fillStyle = '#8fa4d8';
    ctx.fillText(t('hudHi') + ' ' + fmt(Math.max(save.best, score)), 16, 58);

    ctx.textAlign = 'center';
    ctx.font = '900 16px ' + MONO;
    ctx.fillStyle = '#ffd24a';
    ctx.fillText(t('hudStage') + ' ' + stage, W / 2, 27);
    ctx.font = '800 10px ' + FONT;
    ctx.fillStyle = '#c9b8ff';
    var wlabel = (weapon === 'laser' ? t('hudLaser') : t('hudVulcan')) + ' ' + t('hudPower') + ' ' + power + (homing > 0 ? ' · ' + t('hudHoming') + '×' + homing : '');
    ctx.fillText(wlabel, W / 2, 50);

    ctx.textAlign = 'right';
    ctx.font = '900 18px ' + FONT;
    ctx.fillStyle = '#ff5fe0';
    ctx.fillText(lives > 0 ? '♥'.repeat(Math.min(5, lives)) : '—', W - 102, 26);
    ctx.font = '900 11px ' + MONO;
    ctx.fillStyle = '#ffd24a';
    ctx.fillText(t('hudBombs') + '×' + bombs, W - 102, 48);

    var b = boss && !boss.dead ? boss : null;
    if (b) {
      var bx = 64, bw = W - 128, by = HUD_H + 8, bh = 10;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      roundRectPath(ctx, bx, by, bw, bh, 5);
      ctx.fill();
      var pr = clamp(b.hp / b.maxHp, 0, 1);
      var bc = b.phase === 3 ? '#ff3b5c' : (b.phase === 2 ? '#ffd24a' : '#5ff3ff');
      var bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bg.addColorStop(0, bc);
      bg.addColorStop(1, '#ff5fe0');
      ctx.fillStyle = bg;
      roundRectPath(ctx, bx, by, Math.max(4, bw * pr), bh, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (var p = 1; p <= 2; p++) {
        var lx = bx + bw * (p === 1 ? 0.33 : 0.67);
        ctx.beginPath(); ctx.moveTo(lx, by); ctx.lineTo(lx, by + bh); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.font = '900 10px ' + FONT;
      ctx.fillStyle = bc;
      ctx.fillText(t('bossLabel') + ' · ' + t('phaseLabel') + ' ' + b.phase, bx, by + bh + 13);
    }
    ctx.restore();
  }

  function drawAttract(ctx) {
    // decorative fighter drifting at the bottom
    var px = W / 2 + Math.sin(renderTime * 1.1) * 150;
    var py = H - 168 + Math.sin(renderTime * 2.2) * 12;
    glowCircle(ctx, px, py, 40, '#5ff3ff', 0.4);
    var fl = 7 + (Math.sin(renderTime * 42) > 0 ? 4 : 0);
    ctx.fillStyle = 'rgba(255,180,80,0.85)';
    ctx.fillRect(px - 5, py + 18, 3, fl);
    ctx.fillRect(px + 2, py + 18, 3, fl);
    drawSprite(ctx, SPR_PLAYER, PAL_PLAYER, px, py, 3.6);

    // scrolling grunt formation
    for (var i = 0; i < 5; i++) {
      var ex = 90 + i * 90;
      var ey = ((renderTime * 36 + i * 120) % (H + 160)) - 80;
      drawSprite(ctx, SPR_GRUNT, PAL_GRUNT, ex, ey, 2.4);
    }

    if (Math.sin(renderTime * 4.5) > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 28px ' + MONO;
      ctx.fillStyle = '#ffd24a';
      ctx.shadowColor = '#ffd24a';
      ctx.shadowBlur = 16;
      ctx.fillText(t('insertCoin'), W / 2, H * 0.42);
      ctx.restore();
    }
    ctx.font = '800 12px ' + MONO;
    ctx.fillStyle = '#8fd8ff';
    ctx.textAlign = 'left';
    ctx.fillText(t('credit'), 18, H - 18);
    ctx.textAlign = 'right';
    ctx.fillText(t('onePlayer'), W - 18, H - 18);
    ctx.textAlign = 'left';
  }

  function render() {
    if (!ctx2d) return;
    var ctx = ctx2d;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(ctx);
    if (state === 'start') {
      drawAttract(ctx);
      return;
    }
    ctx.save();
    if (shake > 0.2) ctx.translate(Math.sin(renderTime * 97) * shake * 0.5, Math.cos(renderTime * 113) * shake * 0.5);
    drawItems(ctx);
    drawEnemies(ctx);
    drawLaser(ctx);
    drawPlayerBullets(ctx);
    drawMissiles(ctx);
    drawPlayer(ctx);
    drawEnemyBullets(ctx);
    drawParticles(ctx);
    drawRings(ctx);
    drawTexts(ctx);
    drawBanners(ctx);
    ctx.restore();
    drawHud(ctx);
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, flash * 0.4) + ')';
      ctx.fillRect(0, 0, W, H);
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
  var api = {
    version: VERSION,
    W: W, H: H, HUD_H: HUD_H, FIELD: FIELD, PB: PB, START_X: START_X, START_Y: START_Y,
    PLAYER_HIT_R: PLAYER_HIT_R, START_LIVES: START_LIVES, START_BOMBS: START_BOMBS,
    MAX_BOMBS: MAX_BOMBS, POWER_MAX: POWER_MAX, HOMING_MAX: HOMING_MAX,
    STAGE_BOSS_T: STAGE_BOSS_T, BOSS_WARN_T: BOSS_WARN_T, MINI_TIMES: MINI_TIMES,
    ENEMY_DEFS: ENEMY_DEFS,
    startRun: startRun,
    pause: pause,
    resume: resume,
    toMenu: toMenu,
    update: update,
    simulate: simulate,
    snapshot: snapshot,
    triggerBomb: triggerBomb,
    persist: persist,
    fmt: fmt,
    t: t,
    toggleMute: toggleMute,
    toggleLang: toggleLang,
    repair: function () { if (state === 'playing' && player.dead) player.dead = false; }
  };
  function defGetter(name, fn) { Object.defineProperty(api, name, { get: fn, enumerable: true }); }
  defGetter('state', function () { return state; });
  defGetter('score', function () { return score; });
  defGetter('stage', function () { return stage; });
  defGetter('stageTime', function () { return stageTime; });
  defGetter('gameTime', function () { return gameTime; });
  defGetter('lives', function () { return lives; });
  defGetter('bombs', function () { return bombs; });
  defGetter('power', function () { return power; });
  defGetter('weapon', function () { return weapon; });
  defGetter('homing', function () { return homing; });
  defGetter('invuln', function () { return invuln; });
  defGetter('kills', function () { return kills; });
  defGetter('bossKills', function () { return bossKills; });
  defGetter('bombsUsed', function () { return bombsUsed; });
  defGetter('stageClearing', function () { return stageClearing; });
  defGetter('bossPhase', function () { return boss && !boss.dead ? boss.phase : 0; });
  defGetter('bossHp', function () { return boss && !boss.dead ? boss.hp : 0; });
  defGetter('boss', function () { return boss && !boss.dead ? boss : null; });
  defGetter('enemies', function () { return enemies; });
  defGetter('bullets', function () { return bullets; });
  defGetter('pbullets', function () { return pbullets; });
  defGetter('missiles', function () { return missiles; });
  defGetter('items', function () { return items; });
  defGetter('particles', function () { return particles; });
  defGetter('rings', function () { return rings; });
  defGetter('texts', function () { return texts; });
  defGetter('banners', function () { return banners; });
  defGetter('player', function () { return player; });
  defGetter('save', function () { return save; });
  defGetter('waveT', function () { return waveT; });
  defGetter('miniSpawned', function () { return miniSpawned; });
  defGetter('bossSpawned', function () { return bossSpawned; });
  defGetter('bossWarned', function () { return bossWarned; });
  defGetter('frozen', function () { return frozen; });
  defGetter('invincible', function () { return invincible; });
  defGetter('ghost', function () { return ghost; });
  defGetter('lang', function () { return save.lang; });
  defGetter('muted', function () { return save.muted; });

  api.debug = {
    newRun: function () { state = 'start'; startRun(); },
    resetSave: function () {
      save = defaultSave();
      try { global.localStorage && global.localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
      applyLang();
      updateStartInfo();
      syncButtons();
    },
    freeze: function (v) { frozen = !!v; },
    setRandom: function (fn) { rnd = typeof fn === 'function' ? fn : Math.random; },
    setSeed: function (n) { rnd = mulberry32(n); },
    ghost: function (v) { ghost = !!v; },
    invincible: function (v) { invincible = !!v; },
    setPlayer: function (x, y) {
      player.x = player.tx = clamp(x, PB.x1, PB.x2);
      player.y = player.ty = clamp(y, PB.y1, PB.y2);
    },
    setTarget: function (x, y) { setTarget(x, y); },
    setScore: function (v) { score = Math.max(0, Math.floor(v)); },
    setLives: function (n) { lives = clamp(Math.floor(n), 0, 9); updateBombBtn(); },
    setBombs: function (n) { bombs = clamp(Math.floor(n), 0, MAX_BOMBS); updateBombBtn(); },
    setPower: function (n) { power = clamp(Math.floor(n), 0, POWER_MAX); },
    setWeapon: function (w) { weapon = w === 'laser' ? 'laser' : 'vulcan'; },
    setHoming: function (n) { homing = clamp(Math.floor(n), 0, HOMING_MAX); },
    setInvuln: function (v) { invuln = Math.max(0, v); },
    setStageTime: function (v) { stageTime = Math.max(0, v); },
    startStage: function (n) { if (state === 'playing') startStage(clamp(Math.floor(n), 1, 99)); },
    skipToBoss: function () {
      if (state !== 'playing') return null;
      enemies.length = 0; bullets.length = 0; boss = null;
      stageTime = STAGE_BOSS_T - 0.05;
      miniSpawned = MINI_TIMES.length; bossWarned = true; bossSpawned = false; waveT = 999;
      return stageTime;
    },
    skipToMini: function () {
      if (state !== 'playing') return null;
      enemies.length = 0; bullets.length = 0;
      stageTime = MINI_TIMES[0] - 0.05;
      miniSpawned = 0; bossWarned = false; bossSpawned = false; waveT = 999;
      return stageTime;
    },
    damageBoss: function (n) {
      if (boss && !boss.dead) { damageEnemy(boss, n); return true; }
      return false;
    },
    setBossHp: function (n) {
      if (boss && !boss.dead) { boss.hp = clamp(n, 1, boss.maxHp); return boss.hp; }
      return 0;
    },
    spawnEnemy: function (type, x, y, opts) {
      if (!ENEMY_DEFS[type]) return null;
      var e = spawnEnemy(type, x != null ? x : W / 2, y != null ? y : 120, opts || {});
      if (type === 'boss') boss = e;
      return e;
    },
    addItem: function (kind, x, y) {
      if (!ITEM_COLORS[kind]) return null;
      spawnItem(kind, x != null ? x : player.x, y != null ? y : player.y - 40);
      return items[items.length - 1];
    },
    giveItem: function (kind) { if (ITEM_COLORS[kind]) collectItem({ kind: kind }); },
    addBullet: function (x, y, ang, spd, r, color, kind) {
      return spawnBullet(x != null ? x : W / 2, y != null ? y : 100, ang != null ? ang : Math.PI / 2, spd != null ? spd : 150, r != null ? r : 5, color || '#ff5fe0', kind || 'orb');
    },
    clearBullets: function () { bullets.length = 0; },
    clearEnemies: function () { enemies.length = 0; boss = null; },
    killAllEnemies: function () {
      for (var i = enemies.length - 1; i >= 0; i--) {
        var e = enemies[i];
        if (e.dead || e.type === 'boss') continue;
        damageEnemy(e, 1e9);
      }
    },
    hitPlayer: function () { playerHit(); },
    triggerBomb: function () { return triggerBomb(); },
    forceOver: function () { if (state === 'playing') gameOver(); }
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
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      keys.up = true;
      if (state === 'playing') e.preventDefault();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      keys.down = true;
      if (state === 'playing') e.preventDefault();
    } else if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing') pause(); else if (state === 'paused') resume();
    } else if (code === 'KeyM') {
      toggleMute();
    } else if (code === 'Space' || code === 'KeyX' || code === 'KeyZ') {
      if (e.repeat) { if (state === 'playing') e.preventDefault(); return; }
      if (state === 'playing') { e.preventDefault(); triggerBomb(); }
      else if (state === 'start') { e.preventDefault(); startRun(); }
      else if (state === 'paused') { e.preventDefault(); resume(); }
      else if (state === 'over') { e.preventDefault(); startRun(); }
    } else if (code === 'Enter') {
      if (e.repeat) return;
      if (state === 'playing') e.preventDefault();
      else if (state === 'start') { e.preventDefault(); startRun(); }
      else if (state === 'paused') { e.preventDefault(); resume(); }
      else if (state === 'over') { e.preventDefault(); startRun(); }
    }
  }
  function onKeyUp(e) {
    var code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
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
      if (e.pointerType === 'touch') {
        drag = { px: p.x, py: p.y, tx: player.tx, ty: player.ty };
      } else {
        drag = null;
        setTarget(p.x, p.y);
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (state !== 'playing') return;
      var p = canvasPos(e);
      if (e.pointerType === 'touch') {
        if (drag && (activePointer === null || e.pointerId === activePointer)) {
          setTarget(drag.tx + (p.x - drag.px), drag.ty + (p.y - drag.py));
        }
      } else {
        setTarget(p.x, p.y);
      }
    });
    canvas.addEventListener('pointerup', function (e) {
      if (e.pointerId === activePointer) { activePointer = null; drag = null; }
    });
    canvas.addEventListener('pointercancel', function (e) {
      if (e.pointerId === activePointer) { activePointer = null; drag = null; }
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
    wire('btn-bomb', function () { triggerBomb(); });
    wire('btn-resume', function () { resume(); });
    wire('btn-restart-pause', function () { startRun(); });
    wire('btn-menu-pause', function () { toMenu(); });
    wire('btn-retry', function () { startRun(); });
    wire('btn-menu', function () { toMenu(); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'playing') pause();
    });
  }

  // ------------------------------------------------------------------ boot
  function init() {
    canvas = byId('game');
    ctx2d = canvas.getContext('2d');
    save = loadSave();
    audio = global.StrikerAudio ? new global.StrikerAudio() : null;
    if (audio) audio.setMuted(save.muted);
    buildStars();
    bindEvents();
    applyLang();
    updateStartInfo();
    syncButtons();
    setState('start');
    showScreen('screen-start');
    global.__STRIKER__ = api;
    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
