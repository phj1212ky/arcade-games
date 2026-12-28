/* NEON DODGE — 네온 탄막 회피 챌린지 (v1.0.0)
   Original neon bullet-hell graze survival arcade game.
   Vanilla JS + Canvas 2D + Web Audio API. All art is drawn procedurally;
   no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 840;
  var TAU = Math.PI * 2;
  var SAVE_KEY = 'neondodge.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ geometry
  var HUD_H = 76;
  var FIELD = { left: 16, right: W - 16, top: 84, bottom: H - 16 };
  var PB = { x1: FIELD.left + 12, x2: FIELD.right - 12, y1: FIELD.top + 12, y2: FIELD.bottom - 12 };
  var FIELD_CX = (FIELD.left + FIELD.right) / 2;
  var FIELD_CY = (FIELD.top + FIELD.bottom) / 2;
  var START_X = W / 2;
  var START_Y = FIELD.top + (FIELD.bottom - FIELD.top) * 0.58;

  var PLAYER_R = 7;
  var HIT_R = 4.5;         // true hitbox radius (white core)
  var GRAZE_R = 30;        // graze band around the player
  var PLAYER_SPEED = 440;  // keyboard px/s (diagonal normalised)

  var COMBO_WINDOW = 2.4;  // seconds a graze combo stays alive
  var FEVER_MAX = 100;
  var FEVER_PER_GRAZE = 6;
  var FEVER_COMBO_BONUS = 5; // extra gauge every 10 combo
  var FEVER_DUR = 4.0;
  var FEVER_BULLET_PTS = 25;
  var FEVER_BEAM_PTS = 50;
  var MAX_BULLETS = 520;

  var GRAZE_BASE = 50;
  var GRAZE_STEP = 10;
  var GRAZE_CAP_COMBO = 40;   // combo beyond 41 still gives the max graze points

  var TIERS = [
    { id: 'none', t: 0, bonus: 0 },
    { id: 'bronze', t: 30, bonus: 500 },
    { id: 'silver', t: 60, bonus: 1500 },
    { id: 'gold', t: 100, bonus: 4000 }
  ];

  // Difficulty: hard from the first second. Patterns unlock every few seconds so that by
  // 15-30s cross lasers, homing missiles and fast darts are all flying at once.
  var PATTERN_UNLOCK = { aimed: 0, ring: 5, xcross: 10, swarm: 14, homing: 17, spin: 22 };
  var PATTERN_ORDER = ['aimed', 'ring', 'xcross', 'swarm', 'homing', 'spin'];
  var PATTERN_DUR = { aimed: 5.5, ring: 5.4, xcross: 5.4, swarm: 5.2, homing: 5.4, spin: 5.1 };
  var PATTERN_COLOR = { aimed: '#ff5fe0', ring: '#5ff3ff', xcross: '#ff3f7a', swarm: '#7dffb0', homing: '#ffb347', spin: '#b39bff' };

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON DODGE — 네온 탄막 회피 챌린지 | 아케이드 HTML5 웹게임',
      metaDesc: '사방에서 날아오는 네온 탄막·레이저·유도탄을 스치듯 피하며 버티는 무료 HTML5 회피 아케이드 게임. 아슬아슬한 GRAZE 콤보로 피버 게이지를 채우면 무적 폭풍으로 화면 탄막이 전부 점수로 변신! 30초·60초·100초 등급 챌린지에 도전하세요.',
      canvasLabel: 'NEON DODGE 게임 화면',
      logoSub: '탄막 회피 챌린지',
      tagline: '스치듯 피하고, 피버로 쓸어라! 3초 만에 쏟아지기 시작하는 탄막을 버텨라.',
      how1t: '생존 이동', how1d: '드래그 · 마우스 · WASD/방향키',
      how2t: 'GRAZE', how2d: '탄막을 아슬아슬하게 스치면 콤보·피버 상승',
      how3t: 'FEVER', how3d: '게이지 100% → 무적 폭풍, 탄막 전부 점수!',
      tier_none: '등급 없음', tier_bronze: '브론즈', tier_silver: '실버', tier_gold: '골드',
      bestTime: '최고 생존 시간', bestScore: '최고 점수', bestNone: '—',
      play: '플레이 시작',
      keysHint: '드래그/마우스/WASD 이동 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      gameOver: 'GAME OVER', newBest: '신기록!',
      finalTime: '생존 시간', finalScore: '최종 점수', bestTimeLbl: '최고 시간', bestScoreLbl: '최고 점수',
      overCombo: '최고 콤보', overGraze: '총 GRAZE', overFever: '피버 발동', tierLabel: '생존 등급',
      retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      muteLabel: '소리 끄기', muteTitle: '소리 (M)', pauseLabel: '일시정지', pauseTitle: '일시정지 (P)',
      secUnit: '초',
      hudTime: '시간', hudScore: '점수', hudCombo: 'COMBO', hudGraze: 'GRAZE', hudFever: 'FEVER', hudFeverActive: 'FEVER!!', hudNext: '다음', hudMaxTier: '최고 등급!',
      pattern_aimed: '조준 탄막', pattern_ring: '원형 탄막', pattern_xcross: 'X자 레이저', pattern_spin: '회전 빔', pattern_swarm: '웨이브 스웜', pattern_homing: '유도탄',
      bannerNewPattern: '새 패턴 해금!', bannerStart: 'SURVIVE!', bannerStartSub: '3초 뒤부터 탄막이 쏟아진다!',
      bannerTier_bronze: '브론즈 등급 달성!', bannerTier_silver: '실버 등급 달성!', bannerTier_gold: '골드 등급 달성!', bannerTierSub: '{n}초 생존 · +{bonus}점',
      bannerCombo: 'COMBO ×{n}!', bannerFever: 'FEVER!!', bannerFeverSub: '탄막 {n}점 변환!', bannerFeverEnd: 'FEVER 종료'
    },
    en: {
      docTitle: 'NEON DODGE — Neon Bullet-Hell Graze Challenge | Free HTML5 Arcade Game',
      metaDesc: 'Dodge neon bullets, lasers and homing missiles by a hair in this free HTML5 arcade survival game. Graze for combo and fill the Fever gauge to turn every bullet on screen into points. Survive the 30s, 60s and 100s tier challenges.',
      canvasLabel: 'NEON DODGE game screen',
      logoSub: 'BULLET-HELL GRAZE CHALLENGE',
      tagline: 'Graze to survive, unleash FEVER! The barrage floods in within 3 seconds.',
      how1t: 'MOVE', how1d: 'Drag · Mouse · WASD/Arrows',
      how2t: 'GRAZE', how2d: 'Skim bullets for combo and Fever charge',
      how3t: 'FEVER', how3d: 'Gauge 100% → invincible storm, all bullets become points!',
      tier_none: 'No tier', tier_bronze: 'BRONZE', tier_silver: 'SILVER', tier_gold: 'GOLD',
      bestTime: 'Best time', bestScore: 'Best score', bestNone: '—',
      play: 'START GAME',
      keysHint: 'Drag / Mouse / WASD move · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'Taking a short breather…', resume: 'RESUME', restart: 'RESTART', menu: 'Main menu', pauseHint: 'P / Esc also resumes',
      gameOver: 'GAME OVER', newBest: 'NEW BEST!',
      finalTime: 'Time survived', finalScore: 'Final score', bestTimeLbl: 'Best time', bestScoreLbl: 'Best score',
      overCombo: 'Max combo', overGraze: 'Total grazes', overFever: 'Fevers', tierLabel: 'Survival tier',
      retry: 'PLAY AGAIN!', retryHint: 'Press Enter / Space to retry',
      muteLabel: 'Mute sound', muteTitle: 'Sound (M)', pauseLabel: 'Pause', pauseTitle: 'Pause (P)',
      secUnit: 's',
      hudTime: 'TIME', hudScore: 'SCORE', hudCombo: 'COMBO', hudGraze: 'GRAZE', hudFever: 'FEVER', hudFeverActive: 'FEVER!!', hudNext: 'NEXT', hudMaxTier: 'MAX TIER!',
      pattern_aimed: 'AIMED SHOT', pattern_ring: 'RING BARRAGE', pattern_xcross: 'X-CROSS LASER', pattern_spin: 'SPIN BEAM', pattern_swarm: 'WAVE SWARM', pattern_homing: 'HOMING MISSILE',
      bannerNewPattern: 'NEW PATTERN!', bannerStart: 'SURVIVE!', bannerStartSub: 'The barrage floods in after 3s!',
      bannerTier_bronze: 'BRONZE TIER!', bannerTier_silver: 'SILVER TIER!', bannerTier_gold: 'GOLD TIER!', bannerTierSub: 'Survived {n}s · +{bonus}',
      bannerCombo: 'COMBO ×{n}!', bannerFever: 'FEVER!!', bannerFeverSub: 'Bullets converted: {n} pts', bannerFeverEnd: 'FEVER END'
    }
  };

  // ------------------------------------------------------------------ small utils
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
  function fmtTime(s) { return (Math.round(s * 10) / 10).toFixed(1); }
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
  var score = 0, gameTime = 0, renderTime = 0;
  var combo = 0, maxCombo = 0, comboTimer = 0, grazeCount = 0, fevers = 0;
  var feverGauge = 0, feverTime = 0, feverJustTriggered = false, lastFever = null;
  var tierIndex = 0, survivalAcc = 0;
  var bullets = [], beams = [], particles = [], rings = [], texts = [], banners = [], toasts = [];
  var tracks = [], spawnTimer = 0.3, patternLog = [], playedKinds = {}, seenKinds = {}, lastStartedKind = null, dirSerial = 0;
  var bulletSeq = 0;
  var shake = 0, flash = 0, frozen = false, invincible = false, ghost = false;
  var rnd = Math.random;
  var lastTs = 0;
  var activePointer = null, drag = null;
  var keys = { left: false, right: false, up: false, down: false };
  var player = { x: START_X, y: START_Y, tx: START_X, ty: START_Y, px: START_X, py: START_Y, vx: 0, vy: 0, trail: [], trailT: 0, pulse: 0, dead: false };
  var stars = [];
  var save = defaultSave();

  // ------------------------------------------------------------------ save / i18n
  function defaultSave() { return { v: 1, bestTime: 0, bestScore: 0, bestCombo: 0, bestGraze: 0, bestTier: 0, runs: 0, muted: false, lang: 'ko' }; }
  function loadSave() {
    var d = defaultSave();
    try {
      var raw = global.localStorage && global.localStorage.getItem(SAVE_KEY);
      if (!raw) return d;
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        if (typeof o.bestTime === 'number' && isFinite(o.bestTime)) d.bestTime = Math.max(0, Math.round(o.bestTime * 10) / 10);
        if (typeof o.bestScore === 'number' && isFinite(o.bestScore)) d.bestScore = Math.max(0, Math.floor(o.bestScore));
        if (typeof o.bestCombo === 'number' && isFinite(o.bestCombo)) d.bestCombo = Math.max(0, Math.floor(o.bestCombo));
        if (typeof o.bestGraze === 'number' && isFinite(o.bestGraze)) d.bestGraze = Math.max(0, Math.floor(o.bestGraze));
        if (typeof o.bestTier === 'number' && isFinite(o.bestTier)) d.bestTier = clamp(Math.floor(o.bestTier), 0, TIERS.length - 1);
        if (typeof o.runs === 'number' && isFinite(o.runs)) d.runs = Math.max(0, Math.floor(o.runs));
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
    var bt = byId('start-best-time');
    if (bt) bt.textContent = save.bestTime > 0 ? fmtTime(save.bestTime) + t('secUnit') : t('bestNone');
    var bs = byId('start-best-score');
    if (bs) bs.textContent = save.bestScore > 0 ? fmt(save.bestScore) : t('bestNone');
    var tb = byId('start-best-tier');
    if (tb) {
      if (save.bestTier > 0) {
        tb.className = 'tier-pill tier-' + TIERS[save.bestTier].id;
        tb.textContent = t('tier_' + TIERS[save.bestTier].id);
      } else {
        tb.className = 'tier-pill tier-none hidden';
        tb.textContent = t('tier_none');
      }
    }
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
  var SCREENS = ['screen-start', 'screen-pause', 'screen-over'];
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

  // ------------------------------------------------------------------ difficulty rules
  function speedScale(gt) { return 1.25 + Math.min(0.75, Math.max(0, gt) / 60); }
  function rateScale(gt) { return 1.5 + Math.min(1.1, Math.max(0, gt) / 22); }
  function maxTracks(gt) { return gt < 8 ? 1 : (gt < 18 ? 2 : 3); }
  function trackGap(gt) { return gt < 8 ? 0.35 : (gt < 18 ? 0.7 : 0.6); }
  function grazePoints(c) { return GRAZE_BASE + Math.min(Math.max(0, c - 1), GRAZE_CAP_COMBO) * GRAZE_STEP; }
  function unlockedPatterns(gt) {
    var out = [];
    for (var i = 0; i < PATTERN_ORDER.length; i++) if (PATTERN_UNLOCK[PATTERN_ORDER[i]] <= gt + 1e-9) out.push(PATTERN_ORDER[i]);
    return out;
  }

  // ------------------------------------------------------------------ flow
  function startRun() {
    if (state === 'playing') return;
    score = 0; gameTime = 0; survivalAcc = 0; combo = 0; maxCombo = 0; comboTimer = 0; grazeCount = 0; fevers = 0;
    feverGauge = 0; feverTime = 0; feverJustTriggered = false; lastFever = null; tierIndex = 0;
    bullets.length = 0; beams.length = 0; particles.length = 0; rings.length = 0; texts.length = 0; banners.length = 0; toasts.length = 0;
    tracks.length = 0; spawnTimer = 0.2; patternLog.length = 0; playedKinds = {}; seenKinds = {}; lastStartedKind = null;
    shake = 0; flash = 0; invincible = false; ghost = false;
    player.x = START_X; player.y = START_Y; player.tx = START_X; player.ty = START_Y; player.px = START_X; player.py = START_Y;
    player.vx = 0; player.vy = 0; player.trail.length = 0; player.trailT = 0; player.pulse = 0; player.dead = false;
    drag = null; activePointer = null;
    keys.left = keys.right = keys.up = keys.down = false;
    if (audio) { audio.init(); audio.resume(); audio.setIntensity(0); audio.startMusic(); audio.start(); }
    setState('playing');
    hideScreens();
    banners.push({ text: t('bannerStart'), sub: t('bannerStartSub'), life: 0.9, maxLife: 0.9, color: '#5ff3ff', big: true });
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
    showScreen('screen-start');
    updateStartInfo();
    if (audio) { audio.stopMusic(); audio.click(); }
  }

  function gameOver() {
    var rt = Math.round(gameTime * 10) / 10;
    var newBestTime = rt > save.bestTime;
    var newBestScore = score > save.bestScore;
    if (newBestTime) save.bestTime = rt;
    if (newBestScore) save.bestScore = score;
    if (maxCombo > save.bestCombo) save.bestCombo = maxCombo;
    if (grazeCount > save.bestGraze) save.bestGraze = grazeCount;
    if (tierIndex > save.bestTier) save.bestTier = tierIndex;
    save.runs++;
    persist();
    setState('over');
    var el;
    el = byId('final-time'); if (el) el.textContent = fmtTime(gameTime) + t('secUnit');
    el = byId('final-score'); if (el) el.textContent = fmt(score);
    el = byId('best-time'); if (el) el.textContent = fmtTime(save.bestTime) + t('secUnit');
    el = byId('best-score'); if (el) el.textContent = fmt(save.bestScore);
    el = byId('over-combo'); if (el) el.textContent = String(maxCombo);
    el = byId('over-graze'); if (el) el.textContent = String(grazeCount);
    el = byId('over-fever'); if (el) el.textContent = String(fevers);
    el = byId('over-tier');
    if (el) { el.className = 'tier-pill tier-' + TIERS[tierIndex].id; el.textContent = t('tier_' + TIERS[tierIndex].id); }
    el = byId('new-best'); if (el) el.classList.toggle('hidden', !(newBestTime || newBestScore));
    showScreen('screen-over');
    if (audio) { audio.stopMusic(); audio.gameOver(); if (newBestTime || newBestScore) audio.newBest(); }
  }

  function hitPlayer() {
    if (state !== 'playing' || invincible || feverTime > 0 || ghost) return;
    spawnSparks(player.x, player.y, '#ff5fe0', 46, 460);
    rings.push({ x: player.x, y: player.y, r0: 6, r1: 160, t: 0, life: 0.55, color: '#ff5fe0', w: 6 });
    shake = 24; flash = 1; player.dead = true;
    if (audio) audio.hit();
    gameOver();
  }

  // ------------------------------------------------------------------ effects
  function spawnSparks(x, y, color, n, speedMax) {
    for (var k = 0; k < n; k++) {
      if (particles.length >= 420) break;
      var a = rnd() * TAU, sp = 70 + rnd() * (speedMax || 220);
      particles.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.34 + rnd() * 0.3, maxLife: 0.64, color: color || '#5ff3ff', size: 1.8 + rnd() * 2.2 });
    }
  }
  function muzzle(x, y, color) {
    rings.push({ x: x, y: y, r0: 2, r1: 18, t: 0, life: 0.26, color: color || '#5ff3ff', w: 2 });
  }

  // ------------------------------------------------------------------ graze / fever / tiers
  function grazeAt(x, y, color) {
    if (feverTime > 0) return false;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    comboTimer = COMBO_WINDOW;
    grazeCount++;
    var pts = grazePoints(combo);
    score += pts;
    feverGauge = Math.min(FEVER_MAX, feverGauge + FEVER_PER_GRAZE);
    if (combo % 10 === 0) feverGauge = Math.min(FEVER_MAX, feverGauge + FEVER_COMBO_BONUS);
    var n = 3 + Math.min(5, Math.floor(combo / 5));
    for (var k = 0; k < n; k++) {
      if (particles.length >= 420) break;
      var a = rnd() * TAU, sp = 70 + rnd() * 180;
      particles.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + rnd() * 0.22, maxLife: 0.52, color: color || '#5ff3ff', size: 1.6 + rnd() * 2 });
    }
    if (texts.length < 36) texts.push({ text: '+' + pts, x: x, y: y - 8, vy: -46, life: 0.62, maxLife: 0.62, color: '#ffffff', size: 10 + Math.min(6, Math.floor(combo / 8)) });
    player.pulse = 1;
    if (combo % 25 === 0) banners.push({ text: t('bannerCombo', { n: combo }), sub: '', life: 0.9, maxLife: 0.9, color: '#ff5fe0', big: false });
    if (audio) audio.graze(combo);
    if (feverGauge >= FEVER_MAX) { triggerFever(); return true; }
    return false;
  }

  function triggerFever() {
    feverTime = FEVER_DUR; feverGauge = 0; fevers++; feverJustTriggered = true;
    var nBul = bullets.length, nBeam = beams.length;
    var gain = nBul * FEVER_BULLET_PTS + nBeam * FEVER_BEAM_PTS;
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      for (var k = 0; k < 2; k++) {
        if (particles.length >= 420) break;
        var a = rnd() * TAU, sp = 90 + rnd() * 240;
        particles.push({ kind: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45 + rnd() * 0.35, maxLife: 0.8, color: b.color || '#5ff3ff', size: 2 + rnd() * 2 });
      }
    }
    bullets.length = 0;
    beams.length = 0;
    score += gain;
    lastFever = { bullets: nBul, beams: nBeam, gain: gain, at: gameTime };
    shake = Math.max(shake, 16); flash = 1;
    rings.push({ x: player.x, y: player.y, r0: 20, r1: 760, t: 0, life: 0.7, color: '#5ff3ff', w: 10 });
    rings.push({ x: player.x, y: player.y, r0: 10, r1: 540, t: 0, life: 0.55, color: '#ff5fe0', w: 6 });
    spawnSparks(player.x, player.y, '#ffd24a', 34, 420);
    banners.push({ text: t('bannerFever'), sub: t('bannerFeverSub', { n: fmt(gain) }), life: 1.4, maxLife: 1.4, color: '#5ff3ff', big: true });
    if (audio) audio.fever();
  }

  function endFever() {
    banners.push({ text: t('bannerFeverEnd'), sub: '', life: 0.85, maxLife: 0.85, color: '#ffd24a', big: false });
  }

  function checkTiers() {
    while (tierIndex + 1 < TIERS.length && gameTime >= TIERS[tierIndex + 1].t - 1e-9) {
      tierIndex++;
      var ti = TIERS[tierIndex];
      score += ti.bonus;
      banners.push({
        text: t('bannerTier_' + ti.id),
        sub: t('bannerTierSub', { n: ti.t, bonus: fmt(ti.bonus) }),
        life: 1.7, maxLife: 1.7,
        color: ti.id === 'gold' ? '#ffd24a' : (ti.id === 'silver' ? '#d8e4ff' : '#ffa25c'),
        big: true
      });
      rings.push({ x: player.x, y: player.y, r0: 20, r1: 420, t: 0, life: 0.7, color: '#ffd24a', w: 6 });
      if (audio) audio.tier(tierIndex);
    }
  }

  // ------------------------------------------------------------------ director
  function pickKind(pool) {
    for (var i = 0; i < pool.length; i++) if (!playedKinds[pool[i]]) return pool[i];
    if (!lastStartedKind) return pool[0];
    var idx = pool.indexOf(lastStartedKind);
    if (idx < 0) return pool[0];
    return pool[(idx + 1) % pool.length];
  }

  function startTrack(kind) {
    var st = {
      cd: kind === 'aimed' ? 0.06 : (kind === 'ring' ? 0.55 : (kind === 'xcross' ? 0.18 : (kind === 'swarm' ? 0.35 : (kind === 'homing' ? 0.35 : 0)))),
      volley: 0, spawned: false
    };
    var tr = { id: ++dirSerial, kind: kind, t: 0, dur: PATTERN_DUR[kind], st: st };
    tracks.push(tr);
    lastStartedKind = kind;
    playedKinds[kind] = true;
    patternLog.push({ kind: kind, start: Math.round(gameTime * 1000) / 1000, concurrent: tracks.length });
    if (!seenKinds[kind]) {
      seenKinds[kind] = true;
      banners.push({ text: t('bannerNewPattern'), sub: t('pattern_' + kind), life: 1.35, maxLife: 1.35, color: PATTERN_COLOR[kind], big: false });
      if (audio) audio.unlock();
    } else {
      toasts.push({ text: t('pattern_' + kind), life: 0.95, maxLife: 0.95, color: PATTERN_COLOR[kind] });
    }
  }

  function updateDirector(dt) {
    if (spawnTimer > 0) spawnTimer -= dt;
    if (spawnTimer <= 0 && tracks.length < maxTracks(gameTime)) {
      var pool = unlockedPatterns(gameTime);
      startTrack(pickKind(pool));
      spawnTimer = trackGap(gameTime);
    }
    for (var i = tracks.length - 1; i >= 0; i--) {
      var tr = tracks[i];
      tr.t += dt;
      if (tr.kind === 'aimed') patAimed(dt, tr.st, gameTime);
      else if (tr.kind === 'ring') patRing(dt, tr.st, gameTime);
      else if (tr.kind === 'xcross') patXCross(dt, tr.st, gameTime);
      else if (tr.kind === 'swarm') patSwarm(dt, tr.st, gameTime);
      else if (tr.kind === 'homing') patHoming(dt, tr.st, gameTime);
      else if (tr.kind === 'spin') patSpin(dt, tr.st, gameTime);
      if (tr.t >= tr.dur) tracks.splice(i, 1);
    }
  }

  function addBullet(o) {
    if (bullets.length >= MAX_BULLETS) return null;
    o.id = ++bulletSeq;
    o.grazed = false;
    o.age = 0;
    bullets.push(o);
    return o;
  }

  function edgePoint(minDist) {
    var x = 0, y = 0;
    for (var tries = 0; tries < 12; tries++) {
      var side = Math.floor(rnd() * 4);
      if (side === 0) { x = FIELD.left + 2; y = rand(FIELD.top + 24, FIELD.bottom - 24); }
      else if (side === 1) { x = FIELD.right - 2; y = rand(FIELD.top + 24, FIELD.bottom - 24); }
      else if (side === 2) { y = FIELD.top + 2; x = rand(FIELD.left + 24, FIELD.right - 24); }
      else { y = FIELD.bottom - 2; x = rand(FIELD.left + 24, FIELD.right - 24); }
      if (Math.hypot(x - player.x, y - player.y) >= (minDist || 100)) return { x: x, y: y };
    }
    return { x: x, y: y };
  }

  function patAimed(dt, st, gt) {
    st.cd -= dt;
    if (st.cd > 0) return;
    var rate = rateScale(gt), sp = speedScale(gt);
    st.cd += 0.44 / rate;
    if (st.cd < 0) st.cd = 0.05;
    st.volley++;
    var p = edgePoint(110);
    if (st.volley % 3 === 0) {
      var cnt = 1 + (gt >= 25 ? 1 : 0);
      for (var i = 0; i < cnt; i++) {
        var pp = i === 0 ? p : edgePoint(110);
        var a = Math.atan2(player.y - pp.y, player.x - pp.x) + rand(-0.06, 0.06);
        var v = 330 * sp;
        addBullet({ kind: 'dart', x: pp.x, y: pp.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4.5, color: '#ffd24a', life: 6 });
        muzzle(pp.x, pp.y, '#ffd24a');
      }
    } else {
      var n = 2 + (gt >= 18 ? 1 : 0) + (gt >= 40 ? 1 : 0);
      var base = Math.atan2(player.y - p.y, player.x - p.x);
      var spread = 0.22;
      for (var j = 0; j < n; j++) {
        var off = (j / (n - 1) - 0.5) * spread * 2 + rand(-0.03, 0.03);
        var ang = base + off;
        var spd = 215 * sp * rand(0.95, 1.06);
        addBullet({ kind: 'pellet', x: p.x, y: p.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 5.5, color: '#ff5fe0', life: 7 });
      }
      muzzle(p.x, p.y, '#ff5fe0');
    }
  }

  function patRing(dt, st, gt) {
    st.cd -= dt;
    if (st.cd > 0) return;
    var rate = rateScale(gt), sp = speedScale(gt);
    st.cd += 2.1 / rate;
    if (st.cd < 0) st.cd = 0.1;
    st.volley++;
    var cx = 0, cy = 0, tries = 0;
    do {
      cx = rand(FIELD.left + 72, FIELD.right - 72);
      cy = rand(FIELD.top + 84, FIELD.bottom - 96);
      tries++;
    } while (Math.hypot(cx - player.x, cy - player.y) < 150 && tries < 14);
    var N = 18 + Math.min(8, Math.floor(gt / 6) * 2);
    var spd = (120 + Math.min(70, gt * 0.8)) * sp;
    var base = rnd() * TAU;
    var gapSlots = 2;
    var gapStart = Math.floor(rnd() * N);
    var cols = ['#5ff3ff', '#b39bff', '#7c8bff'];
    var col = cols[(st.volley - 1) % cols.length];
    var r0 = 12;
    for (var i = 0; i < N; i++) {
      var rel = (i - gapStart + N) % N;
      if (rel < gapSlots) continue;
      var a = base + i * TAU / N;
      addBullet({ kind: 'orb', x: cx + Math.cos(a) * r0, y: cy + Math.sin(a) * r0, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 5.5, color: col, life: 12 });
    }
    rings.push({ x: cx, y: cy, r0: 12, r1: 60, t: 0, life: 0.45, color: col, w: 3 });
    if (audio) audio.ring();
  }

  function patXCross(dt, st, gt) {
    st.cd -= dt;
    if (st.cd > 0) return;
    var rate = rateScale(gt);
    st.cd += 2.6 / rate;
    if (st.cd < 0) st.cd = 0.12;
    st.volley++;
    var ax = 0, ay = 0, tries = 0;
    do {
      var a = rnd() * TAU, d = rand(58, 112);
      ax = player.x + Math.cos(a) * d; ay = player.y + Math.sin(a) * d;
      tries++;
    } while ((ax < FIELD.left + 34 || ax > FIELD.right - 34 || ay < FIELD.top + 34 || ay > FIELD.bottom - 34) && tries < 16);
    ax = clamp(ax, FIELD.left + 30, FIELD.right - 30);
    ay = clamp(ay, FIELD.top + 30, FIELD.bottom - 30);
    var toP = Math.atan2(player.y - ay, player.x - ax);
    var th = toP + rand(-0.22, 0.22);
    var lines = gt >= 35 ? 3 : 2;
    var col = '#ff3f7a';
    for (var k = 0; k < lines; k++) {
      beams.push({ type: 'line', ax: ax, ay: ay, ang: th + k * Math.PI / lines, len: 1000, width: 11, state: 'warn', t: 0, warn: 0.85, fire: 0.32, fade: 0.24, grazed: false, color: col });
    }
    rings.push({ x: ax, y: ay, r0: 4, r1: 34, t: 0, life: 0.5, color: col, w: 2 });
    if (audio) audio.laserWarn();
  }

  function patSwarm(dt, st, gt) {
    st.cd -= dt;
    if (st.cd > 0) return;
    var rate = rateScale(gt), sp = speedScale(gt);
    st.cd += 1.8 / rate;
    if (st.cd < 0) st.cd = 0.12;
    st.volley++;
    var side = (st.volley - 1) % 4;
    var count = 12 + Math.min(4, Math.floor(gt / 25) * 2);
    var gapStart = Math.floor(rnd() * count);
    var gapLen = 2;
    var speed = (165 + Math.min(30, gt * 0.4)) * sp;
    var amp = 22, freq = 1.5;
    var u0, u1, ox, oy, mx, my;
    if (side === 0) { ox = FIELD.left + 2; oy = 0; mx = 1; my = 0; u0 = FIELD.top + 26; u1 = FIELD.bottom - 26; }
    else if (side === 2) { ox = FIELD.right - 2; oy = 0; mx = -1; my = 0; u0 = FIELD.top + 26; u1 = FIELD.bottom - 26; }
    else if (side === 1) { ox = 0; oy = FIELD.top + 2; mx = 0; my = 1; u0 = FIELD.left + 26; u1 = FIELD.right - 26; }
    else { ox = 0; oy = FIELD.bottom - 2; mx = 0; my = -1; u0 = FIELD.left + 26; u1 = FIELD.right - 26; }
    var col = (st.volley % 2) ? '#7dffb0' : '#b39bff';
    for (var i = 0; i < count; i++) {
      var rel = (i - gapStart + count) % count;
      if (rel < gapLen) continue;
      var u = u0 + (u1 - u0) * (i / (count - 1));
      var x = (mx !== 0) ? ox : u;
      var y = (mx !== 0) ? u : oy;
      addBullet({ kind: 'wave', ox: x, oy: y, mx: mx, my: my, spd: speed * rand(0.94, 1.06), amp: amp, freq: freq, phase: i * 0.55 + rand(-0.15, 0.15), bt: 0, x: x, y: y, vx: mx * speed, vy: my * speed, r: 5, color: col, life: 10 });
    }
    rings.push({ x: (mx !== 0 ? ox : FIELD_CX), y: (mx !== 0 ? FIELD_CY : oy), r0: 8, r1: 30, t: 0, life: 0.3, color: col, w: 2 });
  }

  function patHoming(dt, st, gt) {
    st.cd -= dt;
    if (st.cd > 0) return;
    var rate = rateScale(gt), sp = speedScale(gt);
    st.cd += 2.0 / rate;
    if (st.cd < 0) st.cd = 0.12;
    st.volley++;
    var cnt = 1 + (gt >= 35 ? 1 : 0) + (gt >= 60 ? 1 : 0);
    for (var i = 0; i < cnt; i++) {
      var p = edgePoint(170);
      var a = Math.atan2(player.y - p.y, player.x - p.x) + rand(-0.05, 0.05);
      var spd = 150 * sp;
      addBullet({ kind: 'homing', x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, speed: spd, turn: 1.9, turnUntil: 2.2, r: 5.5, color: '#ffb347', life: 7.0, trail: [] });
      muzzle(p.x, p.y, '#ffb347');
    }
  }

  function patSpin(dt, st, gt) {
    if (st.spawned) return;
    st.spawned = true;
    var mode = rnd();
    var cx, cy, rays, omega, len, sepAngle;
    if (mode < 0.55) {
      cx = FIELD_CX; cy = FIELD_CY;
      rays = gt >= 40 ? 3 : 2;
      sepAngle = TAU / rays;
      len = 480;
      omega = (0.95 + Math.min(0.4, gt / 150)) * (rnd() < 0.5 ? 1 : -1);
    } else {
      var side = Math.floor(rnd() * 4);
      if (side === 0) { cx = FIELD.left + 10; cy = rand(FIELD.top + 70, FIELD.bottom - 70); }
      else if (side === 1) { cx = FIELD.right - 10; cy = rand(FIELD.top + 70, FIELD.bottom - 70); }
      else if (side === 2) { cx = FIELD_CX; cy = FIELD.top + 10; }
      else { cx = FIELD_CX; cy = FIELD.bottom - 10; }
      rays = 2;
      sepAngle = Math.PI / 4;
      len = 640;
      omega = (0.8 + Math.min(0.35, gt / 150)) * (rnd() < 0.5 ? 1 : -1);
    }
    var base = rnd() * TAU;
    var cols = ['#ff5fe0', '#5ff3ff', '#b39bff'];
    for (var i = 0; i < rays; i++) {
      beams.push({ type: 'pivot', px: cx, py: cy, ang: base + i * sepAngle, omega: omega, len: len, width: 11, state: 'warn', t: 0, warn: 0.75, fire: 4.1, fade: 0.25, grazed: false, color: cols[i % cols.length] });
    }
    rings.push({ x: cx, y: cy, r0: 4, r1: 38, t: 0, life: 0.5, color: '#b39bff', w: 2 });
    if (audio) audio.laserWarn();
  }

  // ------------------------------------------------------------------ bullets
  function absorbBullet(b, idx) {
    score += FEVER_BULLET_PTS;
    for (var k = 0; k < 3; k++) {
      if (particles.length >= 420) break;
      var a = rnd() * TAU, sp = 60 + rnd() * 170;
      particles.push({ kind: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + rnd() * 0.2, maxLife: 0.5, color: b.color || '#ffd24a', size: 2 + rnd() * 1.5 });
    }
    bullets.splice(idx, 1);
  }

  function updateBullets(dt) {
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.age += dt;
      if (b.kind === 'wave') {
        b.bt += dt;
        var w = TAU * b.freq;
        var s = b.amp * Math.sin(w * b.bt + b.phase);
        var c = b.amp * w * Math.cos(w * b.bt + b.phase);
        b.x = b.ox + b.mx * b.spd * b.bt + (-b.my) * s;
        b.y = b.oy + b.my * b.spd * b.bt + (b.mx) * s;
        b.vx = b.mx * b.spd + (-b.my) * c;
        b.vy = b.my * b.spd + (b.mx) * c;
      } else {
        if (b.kind === 'homing') {
          if (b.age < b.turnUntil) {
            var cur = Math.atan2(b.vy, b.vx);
            var want = Math.atan2(player.y - b.y, player.x - b.x);
            var diff = want - cur;
            while (diff > Math.PI) diff -= TAU;
            while (diff < -Math.PI) diff += TAU;
            var mt = b.turn * dt;
            var na = cur + clamp(diff, -mt, mt);
            b.vx = Math.cos(na) * b.speed;
            b.vy = Math.sin(na) * b.speed;
          }
          if (b.trail) {
            b.trail.push(b.x, b.y);
            if (b.trail.length > 16) b.trail.splice(0, 2);
          }
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      if (b.age > b.life || b.x < -46 || b.x > W + 46 || b.y < -46 || b.y > H + 46) {
        bullets.splice(i, 1);
        continue;
      }
      if (ghost) continue;
      var dx = b.x - player.x, dy = b.y - player.y;
      var d2 = dx * dx + dy * dy;
      var hitD = b.r + HIT_R;
      if (d2 < hitD * hitD) {
        if (feverTime > 0) { absorbBullet(b, i); continue; }
        hitPlayer();
        return;
      }
      var grD = b.r + GRAZE_R;
      if (!b.grazed && feverTime <= 0 && d2 < grD * grD) {
        b.grazed = true;
        var trig = grazeAt(b.x, b.y, b.color);
        if (trig) return;              // fever converted everything
        if (state !== 'playing') return;
      }
    }
  }

  // ------------------------------------------------------------------ beams
  function beamSegment(b) {
    if (b.type === 'line') {
      var dx = Math.cos(b.ang) * b.len, dy = Math.sin(b.ang) * b.len;
      return { x1: b.ax - dx, y1: b.ay - dy, x2: b.ax + dx, y2: b.ay + dy };
    }
    return { x1: b.px, y1: b.py, x2: b.px + Math.cos(b.ang) * b.len, y2: b.py + Math.sin(b.ang) * b.len };
  }
  function segClosest(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var u = l2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
    u = clamp(u, 0, 1);
    var cx = x1 + dx * u, cy = y1 + dy * u;
    return { x: cx, y: cy, d: Math.hypot(px - cx, py - cy) };
  }

  function updateBeams(dt) {
    for (var i = beams.length - 1; i >= 0; i--) {
      var b = beams[i];
      b.t += dt;
      if (b.state === 'warn') {
        if (b.t >= b.warn) { b.state = 'fire'; b.t = 0; if (audio) audio.laserFire(); }
      } else if (b.state === 'fire') {
        if (b.type === 'pivot') b.ang += b.omega * dt;
        if (b.t >= b.fire) { b.state = 'fade'; b.t = 0; }
      } else {
        if (b.t >= b.fade) { beams.splice(i, 1); continue; }
      }
      if (b.state !== 'fire' || ghost) continue;
      var seg = beamSegment(b);
      var cl = segClosest(player.x, player.y, seg.x1, seg.y1, seg.x2, seg.y2);
      var half = b.width / 2;
      if (cl.d < half + HIT_R) {
        if (feverTime > 0) {
          score += FEVER_BEAM_PTS;
          for (var k = 0; k < 4; k++) {
            if (particles.length < 420) particles.push({ kind: 'spark', x: cl.x, y: cl.y, vx: (rnd() - 0.5) * 260, vy: (rnd() - 0.5) * 260, life: 0.35 + rnd() * 0.2, maxLife: 0.55, color: b.color, size: 2.2 + rnd() * 2 });
          }
          beams.splice(i, 1);
          continue;
        }
        hitPlayer();
        return;
      }
      if (!b.grazed && feverTime <= 0 && cl.d < half + GRAZE_R) {
        b.grazed = true;
        var trig = grazeAt((cl.x + player.x) / 2, (cl.y + player.y) / 2, b.color);
        if (trig) return;
        if (state !== 'playing') return;
      }
    }
  }

  // ------------------------------------------------------------------ player
  function updatePlayer(dt) {
    var p = player;
    var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    var ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (kx !== 0 || ky !== 0) {
      var len = Math.hypot(kx, ky) || 1;
      var step = PLAYER_SPEED * dt / len;
      p.tx = clamp(p.tx + kx * step, PB.x1, PB.x2);
      p.ty = clamp(p.ty + ky * step, PB.y1, PB.y2);
      p.x = p.tx; p.y = p.ty;   // crisp keyboard control
    } else {
      var k = 1 - Math.exp(-26 * dt);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
      if (Math.abs(p.tx - p.x) < 0.01) p.x = p.tx;
      if (Math.abs(p.ty - p.y) < 0.01) p.y = p.ty;
    }
    p.vx = dt > 0 ? (p.x - p.px) / dt : 0;
    p.vy = dt > 0 ? (p.y - p.py) / dt : 0;
    p.px = p.x; p.py = p.y;
    p.trailT += dt;
    if (p.trailT >= 0.03) {
      p.trailT = 0;
      p.trail.push({ x: p.x, y: p.y, t: 0 });
      if (p.trail.length > 10) p.trail.shift();
    }
  }

  function setTarget(x, y) {
    player.tx = clamp(x, PB.x1, PB.x2);
    player.ty = clamp(y, PB.y1, PB.y2);
  }

  // ------------------------------------------------------------------ fx update
  function updateFx(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      var dragK = Math.max(0, 1 - 2.4 * dt);
      p.vx *= dragK; p.vy *= dragK;
    }
    for (i = rings.length - 1; i >= 0; i--) {
      var rg = rings[i];
      rg.t += dt;
      if (rg.t >= rg.life) rings.splice(i, 1);
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i];
      tx.life -= dt; tx.y += tx.vy * dt;
      if (tx.life <= 0) texts.splice(i, 1);
    }
    for (i = banners.length - 1; i >= 0; i--) {
      banners[i].life -= dt;
      if (banners[i].life <= 0) banners.splice(i, 1);
    }
    for (i = toasts.length - 1; i >= 0; i--) {
      toasts[i].life -= dt;
      if (toasts[i].life <= 0) toasts.splice(i, 1);
    }
    if (shake > 0) shake = Math.max(0, shake - 36 * dt);
    if (flash > 0) flash = Math.max(0, flash - 3.2 * dt);
    if (player.pulse > 0) player.pulse = Math.max(0, player.pulse - 5 * dt);
    for (i = player.trail.length - 1; i >= 0; i--) {
      player.trail[i].t += dt;
      if (player.trail[i].t > 0.28) player.trail.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ simulation step
  function step(dt) {
    if (state !== 'playing') return;
    gameTime += dt;
    survivalAcc += dt;
    while (survivalAcc >= 0.1 - 1e-9) { survivalAcc -= 0.1; score += 1; }
    if (feverTime > 0) {
      feverTime -= dt;
      if (feverTime <= 1e-9) { feverTime = 0; endFever(); }
    }
    updatePlayer(dt);
    updateDirector(dt);
    updateBullets(dt);
    if (state !== 'playing') return;
    updateBeams(dt);
    if (state !== 'playing') return;
    updateFx(dt);
    if (feverTime <= 0 && comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) { comboTimer = 0; combo = 0; }
    }
    checkTiers();
    if (audio) audio.setIntensity(gameTime);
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
  function buildStars() {
    stars.length = 0;
    var sr = mulberry32(31415);
    var cols = ['#8fd8ff', '#ffffff', '#b39bff', '#ff9be8'];
    for (var i = 0; i < 64; i++) {
      stars.push({ x: Math.floor(sr() * W), y: HUD_H + Math.floor(sr() * (H - HUD_H)), size: sr() < 0.25 ? 2 : 1, sp: 0.5 + sr() * 1.5, ph: sr() * TAU, c: cols[Math.floor(sr() * cols.length)] });
    }
  }

  function drawBackground(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#080624');
    g.addColorStop(0.55, '#050418');
    g.addColorStop(1, '#0a0528');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = 'rgba(96,126,255,0.055)';
    ctx.lineWidth = 1;
    var off = (renderTime * 12) % 54;
    for (var y = HUD_H + off - 54; y < H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (var x = 0; x < W; x += 54) { ctx.beginPath(); ctx.moveTo(x, HUD_H); ctx.lineTo(x, H); ctx.stroke(); }
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.globalAlpha = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(renderTime * s.sp + s.ph));
      ctx.fillStyle = s.c;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.restore();
  }

  function drawAttract(ctx) {
    ctx.save();
    var cx = W / 2 + Math.sin(renderTime * 0.85) * 105;
    var cy = H * 0.52 + Math.cos(renderTime * 1.25) * 140;
    var cols = ['#5ff3ff', '#ff5fe0', '#b39bff', '#ffd24a', '#7dffb0'];
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 14; i++) {
      var a = renderTime * 0.9 + i * TAU / 14;
      var rr = 130 + 46 * Math.sin(renderTime * 1.6 + i * 0.7);
      var bx = cx + Math.cos(a) * rr, by = cy + Math.sin(a) * rr * 0.85;
      var c = cols[i % cols.length];
      ctx.globalAlpha = 0.26; ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(bx, by, 2.3, 0, TAU); ctx.fill();
    }
    var gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, 46);
    gr.addColorStop(0, 'rgba(95,243,255,0.85)');
    gr.addColorStop(0.4, 'rgba(95,243,255,0.26)');
    gr.addColorStop(1, 'rgba(95,243,255,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(cx, cy, 46, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); ctx.arc(cx, cy, GRAZE_R, 0, TAU);
    ctx.strokeStyle = 'rgba(95,243,255,0.35)'; ctx.setLineDash([4, 7]); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, TAU);
    ctx.fillStyle = 'rgba(95,243,255,0.3)'; ctx.fill();
    ctx.strokeStyle = '#5ff3ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, HIT_R, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
  }

  function drawField(ctx) {
    ctx.save();
    var gs = 54;
    ctx.strokeStyle = 'rgba(110,140,255,0.05)';
    ctx.lineWidth = 1;
    for (var x = FIELD.left + gs; x < FIELD.right; x += gs) { ctx.beginPath(); ctx.moveTo(x, FIELD.top); ctx.lineTo(x, FIELD.bottom); ctx.stroke(); }
    for (var y = FIELD.top + gs; y < FIELD.bottom; y += gs) { ctx.beginPath(); ctx.moveTo(FIELD.left, y); ctx.lineTo(FIELD.right, y); ctx.stroke(); }
    if (feverTime > 0) {
      var a = 0.05 + 0.04 * Math.sin(renderTime * 18);
      ctx.fillStyle = 'rgba(255,210,74,' + a + ')';
      ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    }
    roundRectPath(ctx, FIELD.left - 4, FIELD.top - 4, (FIELD.right - FIELD.left) + 8, (FIELD.bottom - FIELD.top) + 8, 14);
    ctx.strokeStyle = feverTime > 0 ? 'rgba(255,210,74,0.6)' : 'rgba(95,243,255,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawBeams(ctx) {
    for (var i = 0; i < beams.length; i++) {
      var b = beams[i];
      var seg = beamSegment(b);
      var pulse = 0.5 + 0.35 * Math.sin(renderTime * 26);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      if (b.state === 'warn') {
        ctx.strokeStyle = hexA(b.color, 0.14 * pulse);
        ctx.lineWidth = b.width + 6;
        ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke();
        ctx.setLineDash([16, 10]);
        ctx.lineDashOffset = -renderTime * 90;
        ctx.strokeStyle = hexA(b.color, 0.9);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke();
        ctx.setLineDash([]);
      } else if (b.state === 'fire') {
        var k = b.t < 0.05 ? b.t / 0.05 : 1;
        ctx.strokeStyle = hexA(b.color, 0.32 * k);
        ctx.lineWidth = b.width * 2.6;
        ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke();
        ctx.strokeStyle = hexA(b.color, 0.9 * k);
        ctx.lineWidth = b.width;
        ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.95 * k) + ')';
        ctx.lineWidth = Math.max(2, b.width * 0.34);
        ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke();
      } else {
        var f = 1 - b.t / b.fade;
        ctx.strokeStyle = hexA(b.color, 0.5 * f);
        ctx.lineWidth = b.width * 1.2;
        ctx.beginPath(); ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBullets(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) continue;
      var fadeIn = b.age < 0.12 ? b.age / 0.12 : 1;
      var fadeOut = b.age > b.life - 0.35 ? Math.max(0, (b.life - b.age) / 0.35) : 1;
      var a = Math.min(fadeIn, fadeOut);
      if (b.kind === 'homing' && b.trail && b.trail.length >= 4) {
        ctx.globalAlpha = 0.38 * a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(b.trail[0], b.trail[1]);
        for (var k = 2; k < b.trail.length; k += 2) ctx.lineTo(b.trail[k], b.trail[k + 1]);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (b.kind === 'dart') {
        ctx.globalAlpha = 0.5 * a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalAlpha = 0.26 * a;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.3, 0, TAU); ctx.fill();
      ctx.globalAlpha = a;
      if (b.kind === 'homing') {
        var ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(b.r * 1.9, 0);
        ctx.lineTo(-b.r * 1.2, b.r * 0.95);
        ctx.lineTo(-b.r * 0.45, 0);
        ctx.lineTo(-b.r * 1.2, -b.r * 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, b.r * 0.42, 0, TAU); ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.46, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRings(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var p = clamp(r.t / r.life, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var rad = r.r0 + (r.r1 - r.r0) * eased;
      if (rad <= 0.5) continue;
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.w * (1 - p * 0.6);
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayer(ctx) {
    var p = player;
    var hot = feverTime > 0;
    ctx.save();
    for (var i = 0; i < p.trail.length; i++) {
      var tr = p.trail[i];
      var a = 1 - tr.t / 0.28;
      if (a <= 0) continue;
      ctx.globalAlpha = a * 0.35;
      ctx.fillStyle = hot ? '#ffd24a' : '#5ff3ff';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 5 * a + 1, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    var col = hot ? '255,210,74' : '95,243,255';
    var r = PLAYER_R * (1 + 0.25 * p.pulse + (hot ? 0.3 : 0));
    var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.6);
    g.addColorStop(0, 'rgba(' + col + ',0.9)');
    g.addColorStop(0.4, 'rgba(' + col + ',0.3)');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.6, 0, TAU); ctx.fill();
    ctx.restore();
    // graze ring
    ctx.beginPath();
    ctx.arc(p.x, p.y, GRAZE_R * (hot ? 1.15 : 1), 0, TAU);
    if (hot) {
      ctx.strokeStyle = 'rgba(255,210,74,' + (0.55 + 0.3 * Math.sin(renderTime * 22)) + ')';
      ctx.lineWidth = 2.5;
    } else {
      ctx.strokeStyle = 'rgba(95,243,255,' + (0.18 + 0.12 * p.pulse) + ')';
      ctx.lineWidth = 1.5 + p.pulse;
      ctx.setLineDash([4, 7]);
      ctx.lineDashOffset = -renderTime * 30;
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // body + hitbox
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fillStyle = hot ? 'rgba(255,210,74,0.34)' : 'rgba(95,243,255,0.28)';
    ctx.fill();
    ctx.strokeStyle = hot ? '#ffd24a' : '#5ff3ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, HIT_R, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  function drawTexts(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < texts.length; i++) {
      var tx = texts[i];
      ctx.globalAlpha = clamp(tx.life / tx.maxLife, 0, 1);
      ctx.fillStyle = tx.color;
      ctx.font = '900 ' + tx.size + 'px ' + MONO;
      ctx.fillText(tx.text, tx.x, tx.y);
    }
    ctx.restore();
  }

  function drawBanners(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < banners.length && i < 3; i++) {
      var b = banners[i];
      var alpha = Math.min(1, (b.maxLife - b.life) / 0.14, b.life / 0.3);
      if (alpha <= 0) continue;
      var y = H * 0.34 + i * 84;
      var size = b.big ? 46 : 32;
      ctx.globalAlpha = alpha;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 ' + size + 'px ' + FONT;
      ctx.fillText(b.text, W / 2, y);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, W / 2, y);
      if (b.sub) {
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#eef3ff';
        ctx.font = '800 18px ' + FONT;
        ctx.fillText(b.sub, W / 2, y + size * 0.68);
      }
    }
    ctx.restore();
  }

  function drawToasts(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px ' + FONT;
    for (var i = 0; i < toasts.length && i < 3; i++) {
      var ts = toasts[i];
      var a = Math.min(1, (ts.maxLife - ts.life) / 0.12, ts.life / 0.28);
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = ts.color;
      ctx.fillText(ts.text, W / 2, HUD_H + 28 + i * 22);
    }
    ctx.restore();
  }

  function drawHud(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,4,24,0.88)';
    ctx.fillRect(0, 0, W, HUD_H);
    var lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, 'rgba(95,243,255,0)');
    lg.addColorStop(0.5, 'rgba(95,243,255,0.55)');
    lg.addColorStop(1, 'rgba(255,95,224,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, HUD_H - 2, W, 2);

    // TIME
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8fa4d8';
    ctx.font = '800 10px ' + FONT;
    ctx.fillText(t('hudTime'), 18, 18);
    var timeStr = fmtTime(gameTime) + t('secUnit');
    ctx.fillStyle = '#5ff3ff';
    ctx.font = '900 30px ' + MONO;
    ctx.fillText(timeStr, 18, 48);
    var tw = ctx.measureText(timeStr).width;

    // tier pill next to the time
    var ti = TIERS[tierIndex];
    var pillX = 18 + tw + 10, pillY = 26, pillW = 0, pillH = 20;
    ctx.font = '900 11px ' + FONT;
    var pillLabel = t('tier_' + ti.id);
    pillW = Math.max(46, ctx.measureText(pillLabel).width + 18);
    if (ti.id === 'none') ctx.fillStyle = 'rgba(120,140,200,0.16)';
    else if (ti.id === 'bronze') ctx.fillStyle = 'rgba(255,162,92,0.9)';
    else if (ti.id === 'silver') ctx.fillStyle = 'rgba(216,228,255,0.95)';
    else ctx.fillStyle = 'rgba(255,210,74,0.95)';
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 10);
    ctx.fill();
    ctx.fillStyle = ti.id === 'none' ? '#8ea0c8' : '#12100a';
    ctx.textAlign = 'center';
    ctx.fillText(pillLabel, pillX + pillW / 2, pillY + 14);
    ctx.textAlign = 'left';

    // SCORE
    ctx.fillStyle = '#8fa4d8';
    ctx.font = '800 10px ' + FONT;
    ctx.fillText(t('hudScore'), 252, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px ' + MONO;
    ctx.fillText(fmt(score), 252, 47);

    // row 2: combo, graze, next tier, fever bar
    var rowY = 67;
    ctx.font = '900 14px ' + MONO;
    ctx.fillStyle = combo > 0 ? '#ff5fe0' : 'rgba(143,164,216,0.55)';
    ctx.fillText(t('hudCombo') + ' ' + combo, 18, rowY);
    ctx.fillStyle = '#b39bff';
    ctx.font = '900 13px ' + MONO;
    ctx.fillText(t('hudGraze') + ' ' + grazeCount, 118, rowY);
    ctx.font = '700 10px ' + FONT;
    ctx.fillStyle = '#7f8fb8';
    var nxt;
    if (tierIndex + 1 < TIERS.length) nxt = t('hudNext') + ' ' + TIERS[tierIndex + 1].id.toUpperCase() + ' ' + Math.max(0, TIERS[tierIndex + 1].t - gameTime).toFixed(1) + t('secUnit');
    else nxt = t('hudMaxTier');
    ctx.fillText(nxt, 214, rowY);

    var bx = 348, bw = 174, by = 53, bh = 15;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRectPath(ctx, bx, by, bw, bh, 7.5);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '900 10px ' + FONT;
    if (feverTime > 0) {
      var fp = clamp(feverTime / FEVER_DUR, 0, 1);
      var fg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      fg.addColorStop(0, '#ffd24a'); fg.addColorStop(0.5, '#ff5fe0'); fg.addColorStop(1, '#5ff3ff');
      ctx.fillStyle = fg;
      roundRectPath(ctx, bx, by, Math.max(10, bw * fp), bh, 7.5);
      ctx.fill();
      ctx.fillStyle = '#07101f';
      ctx.fillText(t('hudFeverActive') + ' ' + feverTime.toFixed(1), bx + bw / 2, by + 11);
    } else {
      var gp = clamp(feverGauge / FEVER_MAX, 0, 1);
      if (gp > 0) {
        var gg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        gg.addColorStop(0, '#5ff3ff'); gg.addColorStop(1, '#ff5fe0');
        ctx.fillStyle = gg;
        roundRectPath(ctx, bx, by, Math.max(8, bw * gp), bh, 7.5);
        ctx.fill();
      }
      ctx.fillStyle = gp > 0.56 ? '#07101f' : '#cfd9f5';
      ctx.fillText(t('hudFever') + ' ' + Math.round(feverGauge) + '%', bx + bw / 2, by + 11);
    }
    ctx.textAlign = 'left';
    ctx.restore();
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
    drawField(ctx);
    drawBeams(ctx);
    drawBullets(ctx);
    drawRings(ctx);
    drawParticles(ctx);
    if (!player.dead) drawPlayer(ctx);
    drawTexts(ctx);
    drawBanners(ctx);
    ctx.restore();
    drawHud(ctx);
    drawToasts(ctx);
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
    PLAYER_R: PLAYER_R, HIT_R: HIT_R, GRAZE_R: GRAZE_R, PLAYER_SPEED: PLAYER_SPEED,
    COMBO_WINDOW: COMBO_WINDOW, FEVER_MAX: FEVER_MAX, FEVER_PER_GRAZE: FEVER_PER_GRAZE, FEVER_COMBO_BONUS: FEVER_COMBO_BONUS,
    FEVER_DUR: FEVER_DUR, FEVER_BULLET_PTS: FEVER_BULLET_PTS, FEVER_BEAM_PTS: FEVER_BEAM_PTS,
    GRAZE_BASE: GRAZE_BASE, GRAZE_STEP: GRAZE_STEP, GRAZE_CAP_COMBO: GRAZE_CAP_COMBO, MAX_BULLETS: MAX_BULLETS,
    TIERS: TIERS, PATTERN_UNLOCK: PATTERN_UNLOCK, PATTERN_ORDER: PATTERN_ORDER, PATTERN_DUR: PATTERN_DUR,
    startRun: startRun,
    pause: pause,
    resume: resume,
    toMenu: toMenu,
    update: update,
    simulate: simulate,
    persist: persist,
    fmt: fmt,
    fmtTime: fmtTime,
    t: t,
    toggleMute: toggleMute,
    toggleLang: toggleLang,
    speedScale: speedScale,
    rateScale: rateScale,
    maxTracks: maxTracks,
    trackGap: trackGap,
    unlockedPatterns: unlockedPatterns,
    grazePoints: grazePoints,
    beamSegment: beamSegment,
    segClosest: segClosest
  };
  function defGetter(name, fn) { Object.defineProperty(api, name, { get: fn, enumerable: true }); }
  defGetter('state', function () { return state; });
  defGetter('save', function () { return save; });
  defGetter('score', function () { return score; });
  defGetter('gameTime', function () { return gameTime; });
  defGetter('combo', function () { return combo; });
  defGetter('maxCombo', function () { return maxCombo; });
  defGetter('comboTimer', function () { return comboTimer; });
  defGetter('grazeCount', function () { return grazeCount; });
  defGetter('fevers', function () { return fevers; });
  defGetter('feverGauge', function () { return feverGauge; });
  defGetter('feverTime', function () { return feverTime; });
  defGetter('tierIndex', function () { return tierIndex; });
  defGetter('player', function () { return player; });
  defGetter('bullets', function () { return bullets; });
  defGetter('beams', function () { return beams; });
  defGetter('particles', function () { return particles; });
  defGetter('rings', function () { return rings; });
  defGetter('texts', function () { return texts; });
  defGetter('banners', function () { return banners; });
  defGetter('toasts', function () { return toasts; });
  defGetter('tracks', function () { return tracks; });
  defGetter('patternLog', function () { return patternLog; });
  defGetter('spawnTimer', function () { return spawnTimer; });
  defGetter('frozen', function () { return frozen; });
  defGetter('shake', function () { return shake; });
  defGetter('flash', function () { return flash; });
  defGetter('lastFever', function () { return lastFever; });
  defGetter('ghost', function () { return ghost; });

  api.debug = {
    newRun: function () {
      if (state === 'playing' || state === 'paused' || state === 'over') setState('start');
      startRun();
    },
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
      player.x = player.tx = player.px = clamp(x, PB.x1, PB.x2);
      player.y = player.ty = player.py = clamp(y, PB.y1, PB.y2);
      player.vx = 0; player.vy = 0; player.trail.length = 0; player.trailT = 0;
    },
    setTarget: function (x, y) { setTarget(x, y); },
    setTime: function (v) { gameTime = Math.max(0, v); survivalAcc = 0; },
    goTime: function (v) {
      gameTime = Math.max(0, v); survivalAcc = 0;
      bullets.length = 0; beams.length = 0; particles.length = 0; rings.length = 0; texts.length = 0; banners.length = 0; toasts.length = 0;
      tracks.length = 0; spawnTimer = 0.05; lastStartedKind = null; playedKinds = {}; seenKinds = {}; patternLog.length = 0;
      feverTime = 0; feverGauge = 0; feverJustTriggered = false; combo = 0; comboTimer = 0;
      tierIndex = 0;
      for (var i = 1; i < TIERS.length; i++) if (gameTime >= TIERS[i].t) tierIndex = i;
      return gameTime;
    },
    startPattern: function (kind) {
      tracks.length = 0; spawnTimer = 999; lastStartedKind = null; playedKinds = {}; seenKinds = {}; patternLog.length = 0;
      startTrack(kind);
      return tracks.length ? tracks[0].kind : null;
    },
    setScore: function (v) { score = v; },
    setCombo: function (c, timer) { combo = c; comboTimer = timer == null ? (c > 0 ? COMBO_WINDOW : 0) : timer; },
    setMaxCombo: function (c) { maxCombo = c; },
    setFeverGauge: function (v) { feverGauge = clamp(v, 0, FEVER_MAX); },
    addBullet: function (o) {
      o = o || {};
      var b = {
        kind: o.kind || 'pellet',
        x: o.x != null ? o.x : player.x,
        y: o.y != null ? o.y : player.y - 30,
        vx: o.vx || 0, vy: o.vy || 0,
        r: o.r != null ? o.r : 5.5,
        color: o.color || '#5ff3ff',
        life: o.life != null ? o.life : 8
      };
      if (o.kind === 'homing') {
        b.speed = o.speed != null ? o.speed : 150;
        b.turn = o.turn != null ? o.turn : 1.9;
        b.turnUntil = o.turnUntil != null ? o.turnUntil : 2.2;
        b.trail = [];
      }
      return addBullet(b);
    },
    addBeam: function (o) {
      o = o || {};
      var b = {
        type: o.type || 'line',
        ax: o.ax != null ? o.ax : player.x, ay: o.ay != null ? o.ay : player.y,
        px: o.px != null ? o.px : player.x, py: o.py != null ? o.py : player.y,
        ang: o.ang || 0, omega: o.omega || 0,
        len: o.len != null ? o.len : 400, width: o.width != null ? o.width : 11,
        state: o.state || 'warn', t: 0,
        warn: o.warn != null ? o.warn : 0.85, fire: o.fire != null ? o.fire : 0.32, fade: o.fade != null ? o.fade : 0.24,
        grazed: false, color: o.color || '#ff3f7a'
      };
      beams.push(b);
      return b;
    },
    grazeAt: function (x, y, color) { return grazeAt(x, y, color); },
    hitPlayer: function () { hitPlayer(); },
    triggerFever: function () { if (state === 'playing' && feverTime <= 0) triggerFever(); },
    forceOver: function () { if (state === 'playing') gameOver(); },
    clearBullets: function () { bullets.length = 0; },
    clearBeams: function () { beams.length = 0; },
    spawnSparks: spawnSparks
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
    } else if (code === 'Space' || code === 'Enter') {
      if (e.repeat) { if (state === 'playing') e.preventDefault(); return; }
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
        // mouse / pen hover drives the target directly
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
    audio = global.DodgeAudio ? new global.DodgeAudio() : null;
    if (audio) audio.setMuted(save.muted);
    buildStars();
    bindEvents();
    applyLang();
    updateStartInfo();
    syncButtons();
    setState('start');
    showScreen('screen-start');
    global.__DODGE__ = api;
    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
