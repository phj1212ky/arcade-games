/* NEON SMASH — 하이퍼 네온 에어하키 (v1.0.0)
   Original one-player-vs-AI neon air hockey arcade game.
   Vanilla JS + Canvas 2D + Web Audio API. All art is drawn procedurally;
   no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 840;
  var TAU = Math.PI * 2;
  var SAVE_KEY = 'neonsmash.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ field
  var FL = 14, FR = 526, FT = 64, FB = 832;
  var MID_Y = (FT + FB) / 2;                 // 448
  var GOAL_HALF = 78;
  var GX1 = W / 2 - GOAL_HALF, GX2 = W / 2 + GOAL_HALF; // 192 .. 348
  var PR = 34, AR = 32, PUCK_R = 14, GHOST_R = 13;
  var P_MIN_X = FL + PR, P_MAX_X = FR - PR;  // 48 .. 492
  var P_MIN_Y = MID_Y + PR + 4, P_MAX_Y = FB - PR - 6; // 486 .. 792
  var A_MIN_X = FL + AR, A_MAX_X = FR - AR;  // 46 .. 494
  var A_MIN_Y = FT + AR + 6, A_MAX_Y = MID_Y - AR - 4; // 102 .. 412
  var P_HOME_X = W / 2, P_HOME_Y = 716;
  var A_HOME_Y = FT + 112;                   // 176

  // ------------------------------------------------------------------ tuning
  var MAX_LIVES = 3;
  var ROUND_INTRO = 1.55;
  var SERVE_SPEED = 540;
  var PLAYER_SPEED = 1400;     // max follow speed toward the pointer
  var PADDLE_SMOOTH = 26;      // exponential follow rate for pointer control
  var KEY_SPEED = 640;         // keyboard paddle speed (px/s)
  var DASH_SPEED = 1500;       // Space dash lunge speed
  var DASH_TIME = 0.13;
  var DASH_CD = 0.65;
  var SMASH_VY = -340;         // paddle upward speed at contact => FIRE SMASH
  var SMASH_SPEED_PLAYER = 1320;
  var SMASH_CAP = 1480;
  var SMASH_AI_BASE = 1050;
  var NORMAL_MAX = 1020;
  var MIN_RETURN = 540;
  var MAX_PUCK_SPEED = 1480;
  var SPIN_ACC = 980;          // lateral curve acceleration (px/s^2) at full offset
  var SPIN_DECAY = 1.15;       // spin exponential decay per second
  var CURVE_OFFSET = 0.34;     // |contact offset / paddle radius| => curve shot
  var RING_BOOST = 1.2;
  var RING_BONUS = 10;

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON SMASH — 하이퍼 네온 에어하키 | 아케이드 HTML5 웹게임',
      metaDesc: '패들을 앞으로 밀치며 때리는 무료 HTML5 네온 에어하키. 파이어 스매시·커브 스핀·3목숨 무한 라운드, 스피드 링·범퍼·더블 퍽 이벤트로 손에 땀을 쥐는 1인 vs AI 아케이드. PC·모바일 즉시 플레이.',
      ogTitle: 'NEON SMASH — 하이퍼 네온 에어하키',
      ogDesc: '밀치며 치면 파이어 스매시, 스치면 커브 스핀! 3목숨 무한 라운드 네온 에어하키.',
      canvasLabel: 'NEON SMASH 게임 화면',
      logoSub: '하이퍼 네온 에어하키',
      tagline: '패들을 앞으로 밀치며 때려라! 파이어 스매시와 커브로 AI를 뚫어라.',
      how1t: '패들 이동', how1d: '드래그 · 마우스 · 방향키',
      how2t: '파이어 스매시', how2d: '앞으로 밀치며 맞히면 초고속!',
      how3t: '커브 스핀', how3d: '비스듬히 스치면 휘어지는 샷',
      feat1: '3목숨 서바이벌', feat2: '무한 라운드 10+', feat3: '스피드 링 · 범퍼 · 더블 퍽',
      bestRound: '최고 라운드', bestStreak: '최고 연승', bestScore: '최고 점수',
      play: '스매시 시작',
      keysHint: '드래그/마우스 · WASD/방향키 · Space 대시 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터',
      menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      gameOver: 'GAME OVER', newBest: '신기록!', overReason: '3목숨을 모두 잃었어요!',
      finalRound: '도달 라운드', finalScore: '점수', maxStreak: '최고 연승',
      retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      muteLabel: '소리 끄기', muteLabelOn: '소리 켜기', muteTitle: '소리 (M)',
      pauseLabel: '일시정지', pauseTitle: '일시정지 (P)',
      langSwitch: 'English', langAria: 'Switch to English',
      hudRound: 'ROUND', hudScore: 'SCORE', hudStreak: '연승',
      bannerRound: 'ROUND {n}', bannerClear: 'ROUND {n} CLEAR!', bannerClearSub: '보너스 +{b} · 목숨 +1',
      bannerGoal: 'GOAL!', bannerGoalSmash: 'SMASH GOAL!', bannerGoalCurve: 'CURVE GOAL!', bannerGoalFireCurve: 'FIRE CURVE GOAL!',
      bannerConcede: '실점!', bannerConcedeSub: '남은 목숨 {l}',
      evRings: '스피드 링', evBumpers: '범퍼', evMulti: '더블 퍽', evMover: '무빙 게이트', evHyper: '하이퍼 오버드라이브', evNone: '클래식 랠리',
      bannerRound1Sub: '3골 클리어 · 밀치면 스매시!',
      txtSmash: 'FIRE SMASH!', txtCurve: 'CURVE SHOT!', txtFireCurve: 'FIRE CURVE SMASH!', txtRing: 'SPEED RING +10',
      txtAiSmash: 'AI SMASH!', txtAiCurve: 'AI CURVE!', txtDouble: 'DOUBLE PUCK!',
      hintFlick: '빠르게 위로 밀치며 치면 FIRE SMASH!'
    },
    en: {
      docTitle: 'NEON SMASH — Hyper Neon Air Hockey | Free HTML5 Arcade Game',
      metaDesc: 'A free HTML5 neon air-hockey arcade game: thrust the paddle forward for a blazing FIRE SMASH, glance the puck for a CURVE SPIN, and survive 3 lives across endless rounds with speed rings, bumpers and double pucks against an AI that sharpens every round.',
      ogTitle: 'NEON SMASH — Hyper Neon Air Hockey',
      ogDesc: 'Thrust for a FIRE SMASH, glance for a CURVE SPIN. 3 lives, endless rounds, neon air hockey vs AI.',
      canvasLabel: 'NEON SMASH game screen',
      logoSub: 'HYPER NEON AIR HOCKEY',
      tagline: 'Thrust your paddle into the puck! Break the AI with FIRE SMASH and curve shots.',
      how1t: 'MOVE PADDLE', how1d: 'Drag · mouse · arrow keys',
      how2t: 'FIRE SMASH', how2d: 'Thrust forward as you hit — blazing shot!',
      how3t: 'CURVE SPIN', how3d: 'Glance the edge — the shot bends!',
      feat1: '3-LIFE SURVIVAL', feat2: 'ENDLESS ROUNDS 10+', feat3: 'SPEED RINGS · BUMPERS · DOUBLE PUCK',
      bestRound: 'Best round', bestStreak: 'Best streak', bestScore: 'Best score',
      play: 'SMASH START',
      keysHint: 'Drag / mouse · WASD / arrows · Space dash · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'Take a short breather…', resume: 'RESUME', restart: 'RESTART',
      menu: 'Main menu', pauseHint: 'P / Esc to resume',
      gameOver: 'GAME OVER', newBest: 'NEW BEST!', overReason: 'You lost all 3 lives!',
      finalRound: 'Round reached', finalScore: 'Score', maxStreak: 'Max streak',
      retry: 'PLAY AGAIN', retryHint: 'Press Enter / Space to retry',
      muteLabel: 'Mute sound', muteLabelOn: 'Unmute sound', muteTitle: 'Sound (M)',
      pauseLabel: 'Pause', pauseTitle: 'Pause (P)',
      langSwitch: '한국어', langAria: '한국어로 바꾸기',
      hudRound: 'ROUND', hudScore: 'SCORE', hudStreak: 'STREAK',
      bannerRound: 'ROUND {n}', bannerClear: 'ROUND {n} CLEAR!', bannerClearSub: 'Bonus +{b} · Life +1',
      bannerGoal: 'GOAL!', bannerGoalSmash: 'SMASH GOAL!', bannerGoalCurve: 'CURVE GOAL!', bannerGoalFireCurve: 'FIRE CURVE GOAL!',
      bannerConcede: 'CONCEDED!', bannerConcedeSub: '{l} lives left',
      evRings: 'SPEED RINGS', evBumpers: 'BUMPERS', evMulti: 'DOUBLE PUCK', evMover: 'MOVING GATE', evHyper: 'HYPER OVERDRIVE', evNone: 'CLASSIC RALLY',
      bannerRound1Sub: '3 goals to clear · thrust to smash!',
      txtSmash: 'FIRE SMASH!', txtCurve: 'CURVE SHOT!', txtFireCurve: 'FIRE CURVE SMASH!', txtRing: 'SPEED RING +10',
      txtAiSmash: 'AI SMASH!', txtAiCurve: 'AI CURVE!', txtDouble: 'DOUBLE PUCK!',
      hintFlick: 'Flick upward as you hit for FIRE SMASH!'
    }
  };

  // ------------------------------------------------------------------ dom
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var stage = document.getElementById('stage');
  var langBtn = document.getElementById('btn-lang');
  var pauseBtn = document.getElementById('btn-pause');
  var muteBtn = document.getElementById('btn-mute');
  var dpr = 1;

  function $(id) { return document.getElementById(id); }

  // ------------------------------------------------------------------ helpers
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pseudo(n) { var x = Math.sin(n) * 43758.5453; return x - Math.floor(x); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function num(v) { v = +v; return (isFinite(v) && v > 0) ? Math.floor(v) : 0; }

  // ------------------------------------------------------------------ state
  var audio = new global.NeonSmashAudio();

  var state = 'start';      // start | playing | paused | over
  var phase = 'intro';      // intro | rally | goal
  var round = 1, score = 0, lives = MAX_LIVES, streak = 0, runBestStreak = 0, roundGoals = 0, target = 3;
  var best = { round: 0, streak: 0, score: 0 };
  var runStartBest = { round: 0, streak: 0, score: 0 };
  var muted = false, lang = 'ko';
  var time = 0;
  var curEvents = null, curCfg = null;
  var field = { rings: [], bumpers: [], mover: null };
  var pucks = [];
  var player = null, ai = null;
  var introT = 0, goalT = 0;
  var serveSide = 'player';
  var pendingClear = false, overPending = false, clearBonus = 0;
  var multiTimer = 0;
  var rallyHits = 0;
  var particles = [], texts = [];
  var banner = null;
  var hintT = 0;
  var shakeT = 0, shakeMax = 1, shakeMag = 0;
  var flashT = 0, flashMax = 1, flashAlpha = 0, flashColor = '255,255,255';
  var newBest = false;
  var aiFrozen = false, aiForceSmash = false, aiNoSmash = false;
  var lastWallSfx = -1, lastBumpSfx = -1;
  var pointer = { hasTarget: false, active: false, id: null, x: W / 2, y: 700 };
  var keys = { left: false, right: false, up: false, down: false };
  var lastTs = 0;

  var demo = { puck: { x: 270, y: 520, vx: 170, vy: -430, r: PUCK_R }, pp: { x: 270, y: 690 }, ap: { x: 270, y: 190 }, trail: [], sparkT: 0 };

  // ------------------------------------------------------------------ rules / difficulty
  function roundTarget(r) { return r <= 4 ? 3 : (r <= 8 ? 4 : 5); }

  function roundEvents(r) {
    return { rings: r >= 2, bumpers: r >= 3, multi: r >= 4, mover: r >= 5, hyper: r >= 10 };
  }

  function aiConfig(r) {
    var t = Math.min(r, 14);
    var x = Math.max(0, r - 14);          // endless rounds beyond 14 keep creeping up
    return {
      react: Math.max(0.05, 0.24 - 0.014 * (t - 1) - 0.004 * x),
      speed: Math.min(900, 340 + 32 * (t - 1) + 14 * x),
      predict: Math.min(0.98, 0.35 + 0.065 * (t - 1)),
      noise: Math.max(3, 62 - 5 * (t - 1)),
      aim: Math.min(0.95, 0.25 + 0.065 * (t - 1) + 0.01 * x),
      smashChance: t >= 3 ? Math.min(0.7, 0.10 + 0.05 * (t - 2) + 0.01 * x) : 0,
      curveChance: t >= 3 ? Math.min(0.65, 0.05 + 0.05 * (t - 2) + 0.01 * x) : 0,
      returnSpeed: Math.min(1250, 600 + 30 * (t - 1) + 14 * x),
      smashSpeed: Math.min(1480, 1080 + 22 * (t - 1) + 10 * x)
    };
  }

  function eventList(r) {
    var ev = roundEvents(r), T = I18N[lang], out = [];
    if (ev.rings) out.push(T.evRings);
    if (ev.bumpers) out.push(T.evBumpers);
    if (ev.multi) out.push(T.evMulti);
    if (ev.mover) out.push(T.evMover);
    if (ev.hyper) out.push(T.evHyper);
    if (!out.length) out.push(T.evNone);
    return out;
  }

  function makeRing(x, y, i) {
    return { x: x, y: y, r: 30, cd: 0, flash: 0, rgb: (i % 2) ? '125,255,176' : '255,210,74' };
  }

  function buildField(r) {
    var ev = roundEvents(r);
    var rng = mulberry32(((r * 2654435761) ^ 0x9E3779B1) >>> 0);
    var rings = [], bumpers = [], mover = null;
    var bumpPresets = [
      [[160, 296, 24], [380, 296, 24]],
      [[150, 318, 24], [390, 318, 24], [270, 286, 24]],
      [[160, 300, 24], [380, 300, 24], [270, 556, 24]],
      [[270, 288, 26], [140, 566, 22], [400, 566, 22]]
    ];
    function addBumper(x, y, br) { bumpers.push({ x: x, y: y, r: br, flash: 0 }); }
    function clearOf(x, y, rad) {
      for (var i = 0; i < bumpers.length; i++) {
        var b = bumpers[i];
        if (Math.sqrt((x - b.x) * (x - b.x) + (y - b.y) * (y - b.y)) < rad + b.r + 26) return false;
      }
      return true;
    }
    if (ev.bumpers) {
      var pre = bumpPresets[(r - 3) % bumpPresets.length];
      for (var i = 0; i < pre.length; i++) addBumper(pre[i][0], pre[i][1], pre[i][2]);
      if (r >= 7) {
        var extra = Math.min(2, 1 + Math.floor((r - 9) / 2));
        var tries = 0, added = 0;
        while (added < extra && tries++ < 80) {
          var ex = 105 + rng() * 330;
          var ey = rng() < 0.5 ? 232 + rng() * 96 : 545 + rng() * 95;
          if (clearOf(ex, ey, 22)) { addBumper(Math.round(ex), Math.round(ey), 22); added++; }
        }
      }
    }
    if (ev.rings) {
      var count = r <= 3 ? 2 : (r <= 5 ? 3 : 4);
      var pairCount = Math.floor(count / 2);
      var placed = 0, tries2 = 0;
      while (placed < pairCount && tries2++ < 90) {
        var rx = 108 + rng() * 112;
        var ry = (placed % 2 === 0) ? 206 + rng() * 120 : 548 + rng() * 116;
        if (!clearOf(rx, ry, 30) || !clearOf(W - rx, ry, 30)) continue;
        rings.push(makeRing(Math.round(rx), Math.round(ry), placed));
        rings.push(makeRing(Math.round(W - rx), Math.round(ry), placed + 1));
        placed++;
      }
      if (count % 2 === 1) {
        var tries3 = 0;
        while (tries3++ < 60) {
          var cx = 270 + (rng() * 2 - 1) * 70;
          var cy = rng() < 0.5 ? 236 + rng() * 70 : 566 + rng() * 70;
          if (clearOf(cx, cy, 30)) { rings.push(makeRing(Math.round(cx), Math.round(cy), 1)); break; }
        }
      }
    }
    if (ev.mover) {
      mover = { x: 270, y: MID_Y, baseX: 270, r: 22, amp: 136, phase: (r * 0.7) % TAU, speed: Math.min(1.55, 0.82 + 0.07 * (r - 5)), flash: 0 };
      mover.x = mover.baseX + Math.sin(time * mover.speed + mover.phase) * mover.amp;
    }
    return { rings: rings, bumpers: bumpers, mover: mover };
  }

  // ------------------------------------------------------------------ objects
  function makePaddle(x, y, r) {
    return { x: x, y: y, r: r, vx: 0, vy: 0, dashT: 0, dashCd: 0, smashReady: false };
  }

  function makePuck(x, y, vx, vy, r, ghost) {
    return {
      x: x, y: y, vx: vx, vy: vy, r: r, spin: 0, smash: false, curve: false, by: null,
      age: 0, ghost: !!ghost, hitP: 0, hitA: 0, trail: [], fxT: 0
    };
  }

  function buildRound() {
    curEvents = roundEvents(round);
    field = buildField(round);
    curCfg = aiConfig(round);
    target = roundTarget(round);
    roundGoals = 0;
    multiTimer = 5.2 + Math.random() * 1.2;
    if (!player) player = makePaddle(P_HOME_X, P_HOME_Y, PR);
    if (!ai) ai = makePaddle(W / 2, A_HOME_Y, AR);
    player.x = P_HOME_X; player.y = P_HOME_Y; player.vx = 0; player.vy = 0;
    player.dashT = 0; player.dashCd = 0; player.smashReady = false;
    ai.x = W / 2; ai.y = A_HOME_Y; ai.vx = 0; ai.vy = 0;
    ai.tx = W / 2; ai.ty = A_HOME_Y; ai.thinkT = 0; ai.smashPending = false; ai.curvePending = false;
    pucks = [];
    texts = [];
    rallyHits = 0;
    pointer.hasTarget = false; pointer.active = false;
    keys.left = keys.right = keys.up = keys.down = false;
    hintT = round === 1 ? 4.5 : 0;
  }

  // ------------------------------------------------------------------ run flow
  function startRun() {
    audio.unlock();
    runStartBest = { round: best.round, streak: best.streak, score: best.score };
    round = 1; score = 0; lives = MAX_LIVES; streak = 0; runBestStreak = 0; roundGoals = 0;
    newBest = false; pendingClear = false; overPending = false; clearBonus = 0;
    particles = []; texts = [];
    if (best.round < 1) best.round = 1;
    buildRound();
    state = 'playing';
    document.body.dataset.state = 'playing';
    showScreen(null);
    startRoundIntro();
    saveGame();
    updateStartBest();
    syncButtons();
  }

  function startRoundIntro() {
    phase = 'intro';
    introT = ROUND_INTRO;
    serveSide = 'player';
    banner = { kind: 'round', n: round, t: ROUND_INTRO, max: ROUND_INTRO };
    audio.roundStart();
  }

  function nextRound() {
    round += 1;
    if (round > best.round) best.round = round;
    buildRound();
    startRoundIntro();
    saveGame();
    updateStartBest();
  }

  function endGame() {
    state = 'over';
    document.body.dataset.state = 'over';
    phase = 'goal';
    pucks = [];
    newBest = (best.round > runStartBest.round) || (best.streak > runStartBest.streak) || (best.score > runStartBest.score);
    audio.gameOver();
    saveGame();
    updateStartBest();
    showOver();
    showScreen('over');
    syncButtons();
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      document.body.dataset.state = 'paused';
      showScreen('pause');
      syncButtons();
      audio.ui();
    } else if (state === 'paused') {
      state = 'playing';
      document.body.dataset.state = 'playing';
      showScreen(null);
      syncButtons();
      audio.ui();
    }
  }

  function goMenu() {
    state = 'start';
    document.body.dataset.state = 'start';
    phase = 'intro';
    pucks = []; particles = []; texts = []; banner = null;
    buildRound();
    resetDemo();
    showScreen('start');
    updateStartBest();
    syncButtons();
  }

  function toggleMute() {
    muted = !muted;
    audio.setMuted(muted);
    if (muteBtn) {
      muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      var T = I18N[lang];
      muteBtn.setAttribute('aria-label', muted ? T.muteLabelOn : T.muteLabel);
    }
    saveGame();
  }

  function toggleLang() {
    lang = (lang === 'ko') ? 'en' : 'ko';
    applyLang();
    saveGame();
  }

  function updateBestLive() {
    var changed = false;
    if (round > best.round) { best.round = round; changed = true; }
    if (runBestStreak > best.streak) { best.streak = runBestStreak; changed = true; }
    if (score > best.score) { best.score = score; changed = true; }
    return changed;
  }

  // ------------------------------------------------------------------ scoring
  function onGoal(side, puck) {
    if (phase !== 'rally') return;
    phase = 'goal';
    pendingClear = false;
    overPending = false;

    if (side === 'player') {
      streak += 1;
      if (streak > runBestStreak) runBestStreak = streak;
      var base = 100 + 25 * (round - 1);
      var smash = !!(puck && puck.smash && puck.by === 'player');
      var curve = !!(puck && puck.curve && puck.by === 'player');
      var gain = base + (smash ? 60 : 0) + (curve ? 35 : 0) + Math.min(streak, 15) * 10;
      score += gain;
      roundGoals += 1;
      goalT = 1.0;
      flash('125,243,255', 0.3, 0.28);
      if (smash || curve) shake(9, 0.25);
      burst(W / 2, FT + 20, smash ? '#ff9a3d' : (curve ? '#c07bff' : '#7df3ff'), 26, 300);
      addText(W / 2, FT + 168, '+' + fmt(gain), '#fff3b0', 30, 0.95);
      banner = { kind: 'goal', gain: gain, smash: smash, curve: curve, t: 1.0, max: 1.0 };
      audio.goal(smash);

      if (roundGoals >= target) {
        clearBonus = 300 + 100 * round;
        score += clearBonus;
        pendingClear = true;
        goalT = 1.6;
        lives = Math.min(MAX_LIVES, lives + 1);
        banner = { kind: 'clear', n: round, bonus: clearBonus, t: 1.6, max: 1.6 };
        flash('255,230,128', 0.45, 0.38);
        burst(W / 2, MID_Y, '#ffe680', 40, 360);
        audio.roundClear();
      }
      serveSide = 'ai';
      updateBestLive();
      saveGame();
    } else {
      lives -= 1;
      streak = 0;
      goalT = 1.15;
      flash('255,59,92', 0.5, 0.36);
      shake(16, 0.4);
      burst(W / 2, FB - 20, '#ff3b5c', 26, 300);
      banner = { kind: 'concede', lives: Math.max(0, lives), t: 1.15, max: 1.15 };
      audio.concede();
      serveSide = 'player';
      if (lives <= 0) { overPending = true; goalT = 1.4; }
      saveGame();
    }
    pucks = [];
    updateStartBest();
  }

  // ------------------------------------------------------------------ serve
  function serve(side) {
    var down = side === 'player';
    var x = W / 2 + (Math.random() * 2 - 1) * 70;
    var y = down ? MID_Y + 135 : MID_Y - 135;
    var tx = W / 2 + (Math.random() * 2 - 1) * 100;
    var ty = down ? P_MAX_Y - 110 : A_MIN_Y + 100;
    var dx = tx - x, dy = ty - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var pk = makePuck(x, y, dx / d * SERVE_SPEED, dy / d * SERVE_SPEED, PUCK_R, false);
    pk.age = 0.12;
    pucks = [pk];
    multiTimer = 5.2 + Math.random() * 1.2;
    rallyHits = 0;
  }

  function spawnGhostPuck() {
    if (pucks.length >= 2) return null;
    var vx = (Math.random() < 0.5 ? -1 : 1) * (130 + Math.random() * 210);
    var vy = (Math.random() < 0.5 ? -1 : 1) * (430 + Math.random() * 120);
    var g = makePuck(W / 2, MID_Y, vx, vy, GHOST_R, true);
    g.age = 0.12;
    pucks.push(g);
    multiTimer = 7.5 + Math.random() * 3;
    audio.spawn();
    addText(W / 2, MID_Y - 48, I18N[lang].txtDouble, '#7dffb0', 20, 0.9);
    burst(W / 2, MID_Y, '#7dffb0', 14, 220);
    return g;
  }

  // ------------------------------------------------------------------ fx helpers
  function shake(mag, dur) {
    if (mag < shakeMag * (shakeT / (shakeMax || 1))) return;
    shakeMag = mag; shakeT = dur; shakeMax = dur;
  }

  function flash(rgb, dur, alpha) {
    flashColor = rgb; flashT = dur; flashMax = dur; flashAlpha = alpha;
  }

  function burst(x, y, color, n, spd) {
    spd = spd || 260;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = spd * (0.35 + Math.random() * 0.9);
      particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.3 + Math.random() * 0.4, max: 0.7, color: color, size: 2 + Math.random() * 3 });
    }
    if (particles.length > 280) particles.splice(0, particles.length - 280);
  }

  function addText(x, y, text, color, size, life) {
    texts.push({ x: x, y: y, text: text, color: color || '#ffffff', size: size || 20, life: life || 0.8, max: life || 0.8 });
    if (texts.length > 24) texts.shift();
  }

  // ------------------------------------------------------------------ input: player
  function playerDash() {
    if (state !== 'playing' || phase !== 'rally') return false;
    var p = player;
    if (!p || p.dashCd > 0) return false;
    p.dashT = DASH_TIME;
    p.dashCd = DASH_CD;
    audio.dash();
    burst(p.x, p.y - p.r * 0.7, '#ffb45a', 7, 130);
    return true;
  }

  function resolvePaddleVsObstacles(p, minX, maxX, minY, maxY) {
    var i, b;
    for (i = 0; i < field.bumpers.length; i++) {
      b = field.bumpers[i];
      pushPaddleOut(p, b, minX, maxX, minY, maxY);
    }
    if (field.mover) pushPaddleOut(p, field.mover, minX, maxX, minY, maxY);
  }

  function pushPaddleOut(p, b, minX, maxX, minY, maxY) {
    var dx = p.x - b.x, dy = p.y - b.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var minD = b.r + p.r + 1;
    if (d < minD) {
      if (d < 0.01) { dx = 0; dy = p.y >= b.y ? 1 : -1; d = 1; }
      p.x = clamp(b.x + dx / d * minD, minX, maxX);
      p.y = clamp(b.y + dy / d * minD, minY, maxY);
    }
  }

  function updatePlayer(dt) {
    var p = player;
    if (!p) return;
    var ox = p.x, oy = p.y;
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.y -= DASH_SPEED * dt;
    } else {
      var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      var ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (kx || ky) {
        var kl = Math.sqrt(kx * kx + ky * ky) || 1;
        p.x += kx / kl * KEY_SPEED * dt;
        p.y += ky / kl * KEY_SPEED * dt;
      } else if (pointer.hasTarget) {
        var dx = pointer.x - p.x, dy = pointer.y - p.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > 0.5) {
          var ease = 1 - Math.exp(-PADDLE_SMOOTH * dt);
          var move = Math.min(d, PLAYER_SPEED * dt, d * ease);
          p.x += dx / d * move;
          p.y += dy / d * move;
        }
      }
    }
    p.x = clamp(p.x, P_MIN_X, P_MAX_X);
    p.y = clamp(p.y, P_MIN_Y, P_MAX_Y);
    if (field.bumpers.length || field.mover) resolvePaddleVsObstacles(p, P_MIN_X, P_MAX_X, P_MIN_Y, P_MAX_Y);
    p.vx = (p.x - ox) / (dt || 1);
    p.vy = (p.y - oy) / (dt || 1);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    p.smashReady = p.vy <= SMASH_VY;
  }

  // ------------------------------------------------------------------ AI
  function predictInterceptX(pk, lineY) {
    if (pk.vy >= -1) return pk.x;
    var px = pk.x, py = pk.y, vx = pk.vx, vy = pk.vy, spin = pk.spin;
    var step = 1 / 60, n = 0;
    while (py > lineY && n < 150) {
      if (spin) vx += spin * step;
      px += vx * step;
      py += vy * step;
      if (px < FL + PUCK_R) { px = FL + PUCK_R; vx = Math.abs(vx); }
      if (px > FR - PUCK_R) { px = FR - PUCK_R; vx = -Math.abs(vx); }
      spin *= Math.exp(-SPIN_DECAY * step);
      n++;
    }
    return px;
  }

  function computeAiTarget() {
    var cfg = curCfg;
    var pk = null, bestT = 1e9;
    for (var i = 0; i < pucks.length; i++) {
      var q = pucks[i];
      var t = q.vy < -10 ? (q.y - FT) / (-q.vy) : 1000 + q.y;
      if (t < bestT) { bestT = t; pk = q; }
    }
    if (!pk) {
      ai.tx = W / 2; ai.ty = A_HOME_Y;
      ai.smashPending = false; ai.curvePending = false;
      return;
    }
    if (pk.vy < -20 || pk.y < MID_Y) {
      var lineY = A_HOME_Y + (AR + pk.r);
      var predX = predictInterceptX(pk, lineY);
      var tx = pk.x + (predX - pk.x) * cfg.predict;
      tx += (Math.random() * 2 - 1) * cfg.noise;
      ai.tx = clamp(tx, A_MIN_X, A_MAX_X);
      ai.smashPending = aiForceSmash || (!aiNoSmash && Math.random() < cfg.smashChance);
      ai.curvePending = Math.random() < cfg.curveChance;
      // goalkeeper stance: hold the blocking line, except when lunging down to smash
      if (ai.smashPending && pk.y < A_MAX_Y + 40) {
        ai.ty = clamp(pk.y + 6, A_MIN_Y, A_MAX_Y);
      } else {
        ai.ty = A_HOME_Y;
      }
    } else {
      ai.tx = clamp(W / 2 + (pk.x - W / 2) * 0.4, A_MIN_X, A_MAX_X);
      ai.ty = A_HOME_Y;
      ai.smashPending = false; ai.curvePending = false;
    }
  }

  function updateAi(dt) {
    if (!ai) return;
    var cfg = curCfg;
    ai.thinkT -= dt;
    if (ai.thinkT <= 0) {
      ai.thinkT = cfg.react * (0.78 + Math.random() * 0.44);
      computeAiTarget();
    }
    var dx = ai.tx - ai.x, dy = ai.ty - ai.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var ox = ai.x, oy = ai.y;
    if (d > 0.5) {
      var step = Math.min(d, cfg.speed * dt);
      ai.x += dx / d * step;
      ai.y += dy / d * step;
    }
    ai.x = clamp(ai.x, A_MIN_X, A_MAX_X);
    ai.y = clamp(ai.y, A_MIN_Y, A_MAX_Y);
    if (field.bumpers.length || field.mover) resolvePaddleVsObstacles(ai, A_MIN_X, A_MAX_X, A_MIN_Y, A_MAX_Y);
    ai.vx = (ai.x - ox) / (dt || 1);
    ai.vy = (ai.y - oy) / (dt || 1);
  }

  // ------------------------------------------------------------------ puck physics
  function wallFx(pk) {
    if (time - lastWallSfx > 0.05) {
      lastWallSfx = time;
      audio.wall();
    }
    burst(pk.x, pk.y, 'rgba(150,220,255,0.9)', 2, 90);
  }

  function clampPuckSpeed(pk) {
    var sp = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy);
    if (sp > MAX_PUCK_SPEED) {
      pk.vx *= MAX_PUCK_SPEED / sp; pk.vy *= MAX_PUCK_SPEED / sp;
    }
  }

  function collideBumper(pk, b) {
    var dx = pk.x - b.x, dy = pk.y - b.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var minD = b.r + pk.r;
    if (d >= minD) return;
    if (d < 0.01) { dx = 0; dy = 1; d = 1; }
    var nx = dx / d, ny = dy / d;
    pk.x = b.x + nx * (minD + 0.3);
    pk.y = b.y + ny * (minD + 0.3);
    var vn = pk.vx * nx + pk.vy * ny;
    if (vn < 0) {
      pk.vx -= 2 * vn * nx;
      pk.vy -= 2 * vn * ny;
    }
    b.flash = 1;
    if (time - lastBumpSfx > 0.04) {
      lastBumpSfx = time;
      audio.bumper();
    }
    burst(b.x + nx * b.r, b.y + ny * b.r, '#b39bff', 6, 180);
  }

  function checkRings(pk) {
    var rings = field.rings;
    for (var i = 0; i < rings.length; i++) {
      var ring = rings[i];
      if (ring.cd > 0) continue;
      var dx = pk.x - ring.x, dy = pk.y - ring.y;
      if (dx * dx + dy * dy <= ring.r * ring.r) {
        var sp = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy) || 1;
        var ns = Math.min(MAX_PUCK_SPEED, Math.max(sp * RING_BOOST, sp + 70));
        pk.vx *= ns / sp; pk.vy *= ns / sp;
        ring.cd = 1.0;
        ring.flash = 1;
        score += RING_BONUS;
        updateBestLive();
        audio.ring();
        addText(ring.x, ring.y - 28, I18N[lang].txtRing, '#ffe680', 16, 0.8);
        burst(ring.x, ring.y, '#ffe680', 12, 200);
      }
    }
  }

  function paddleCollide(p, pk, who) {
    var dx = pk.x - p.x, dy = pk.y - p.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var minD = p.r + pk.r;
    if (dist >= minD) return null;
    var nx, ny;
    if (dist < 0.01) { nx = 0; ny = who === 'player' ? -1 : 1; dist = 0.01; }
    else { nx = dx / dist; ny = dy / dist; }

    var T = I18N[lang];
    var off = (pk.x - p.x) / p.r;
    var offAbs = Math.abs(off);
    var tx, ty, pin = false;

    // wall-pin: the puck is squeezed between this paddle and its own back wall.
    // Push it out sideways along the wall instead of grinding it into the wall.
    if (who === 'player' && pk.y + pk.r >= FB - 3 && ny > 0.05) pin = true;
    if (who === 'ai' && pk.y - pk.r <= FT + 3 && ny < -0.05) pin = true;

    if (pin) {
      var sgn = (pk.x >= p.x) ? 1 : -1;
      if (Math.abs(pk.x - p.x) < 1.5) sgn = (p.x < W / 2 ? 1 : -1);
      pk.x = clamp(p.x + sgn * (minD + 1.5), FL + pk.r, FR - pk.r);
      pk.y = who === 'player' ? FB - pk.r : FT + pk.r;
      tx = sgn;
      ty = who === 'player' ? -0.55 : 0.55;
    } else {
      // push the puck out of the paddle
      var overlap = minD - dist + 0.5;
      pk.x += nx * overlap;
      pk.y += ny * overlap;

      // relative-velocity reflection with the paddle as a heavy moving object
      var rvx = pk.vx - p.vx, rvy = pk.vy - p.vy;
      var vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        rvx -= 2 * vn * nx;
        rvy -= 2 * vn * ny;
        tx = rvx + p.vx * 0.9;
        ty = rvy + p.vy * 0.9;
      } else {
        tx = pk.vx; ty = pk.vy;
      }
      var out = tx * nx + ty * ny;
      if (out < 140) { tx += nx * (140 - out); ty += ny * (140 - out); }
      if (who === 'player' && ty > -120) ty = -Math.max(140, Math.abs(ty));
      if (who === 'ai' && ty < 120) ty = Math.max(140, Math.abs(ty));

      // keep every return angled away from the paddle line (stops flat dribble loops)
      var sp = Math.sqrt(tx * tx + ty * ty) || 1;
      var minV = 0.42 * sp;
      if (who === 'player' && -ty < minV) {
        ty = -minV;
        tx = (tx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, sp * sp - minV * minV));
      }
      if (who === 'ai' && ty < minV) {
        ty = minV;
        tx = (tx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, sp * sp - minV * minV));
      }
    }

    var dl = Math.sqrt(tx * tx + ty * ty) || 1;
    var ux = tx / dl, uy = ty / dl;

    var smash = false, curve = false, spin = 0, speed;
    var addSpin = function (factor) {
      spin = (off > 0 ? 1 : -1) * SPIN_ACC * Math.min(1, 0.45 + 0.55 * offAbs) * factor;
    };

    if (who === 'player') {
      if (p.vy <= SMASH_VY && ny < -0.30 && pk.age > 0.03) {
        smash = true;
        speed = Math.min(SMASH_CAP, SMASH_SPEED_PLAYER + 10 * (round - 1));
        if (offAbs >= CURVE_OFFSET) { curve = true; addSpin(0.55); }
      } else {
        if (offAbs >= CURVE_OFFSET) { curve = true; addSpin(1); }
        speed = Math.min(NORMAL_MAX, Math.max(MIN_RETURN, dl));
      }
      if (pin) {
        smash = p.vy <= SMASH_VY;
        curve = false; spin = 0;
        speed = smash ? Math.min(SMASH_CAP, SMASH_SPEED_PLAYER + 10 * (round - 1)) : Math.min(NORMAL_MAX, Math.max(MIN_RETURN, 600));
      }
      rallyHits += 1;
      speed = Math.min(MAX_PUCK_SPEED, speed * (1 + Math.min(0.25, rallyHits * 0.012)));
      pk.vx = ux * speed; pk.vy = uy * speed;
      pk.spin = spin;
      pk.smash = smash; pk.curve = curve; pk.by = 'player'; pk.hitP = smash ? 0.26 : 0.14;
      if (smash) {
        audio.smash();
        shake(9, 0.22);
        burst(pk.x, pk.y, '#ff9a3d', 18, 320);
        addText(pk.x, pk.y - 46, curve ? T.txtFireCurve : T.txtSmash, curve ? '#ffd24a' : '#ff9a3d', 26, 0.72);
      } else if (curve) {
        audio.curve();
        burst(pk.x, pk.y, '#c07bff', 10, 220);
        addText(pk.x, pk.y - 32, T.txtCurve, '#c07bff', 22, 0.66);
      } else {
        audio.hit(speed, 'player');
        burst(pk.x, pk.y, '#9ff4ff', 6, 170);
      }
    } else {
      var cfg = curCfg;
      if (ai.smashPending && ny > 0.25 && ai.vy > 40 && pk.age > 0.03) {
        smash = true;
        speed = cfg.smashSpeed;
        if (offAbs >= 0.5) { curve = true; addSpin(0.4); }
      } else {
        if (ai.curvePending && offAbs >= 0.28) { curve = true; addSpin(0.75); }
        speed = cfg.returnSpeed;
      }
      if (pin) {
        smash = false; curve = false; spin = 0;
        speed = cfg.returnSpeed;
      }
      // corner aiming: steer toward the goal corner farther from the player's paddle
      var aim = cfg.aim;
      if (aim > 0) {
        var tw = Math.min(1, aim * 1.7);
        var tgtX = (player.x > W / 2) ? (GX1 + 26) : (GX2 - 26);
        if (Math.abs(player.x - W / 2) < 24) tgtX = (Math.random() < 0.5 ? GX1 + 26 : GX2 - 26);
        var ax = tgtX - pk.x, ay = (FB - 24) - pk.y;
        var al = Math.sqrt(ax * ax + ay * ay) || 1;
        ax /= al; ay /= al;
        var bx = ux * (1 - tw) + ax * tw;
        var by = uy * (1 - tw) + ay * tw;
        var bl = Math.sqrt(bx * bx + by * by) || 1;
        ux = bx / bl; uy = by / bl;
        if (uy < 0.2) {
          uy = 0.2;
          var ul = Math.sqrt(ux * ux + uy * uy) || 1;
          ux /= ul; uy /= ul;
        }
      }
      rallyHits += 1;
      speed = Math.min(MAX_PUCK_SPEED, speed * (1 + Math.min(0.25, rallyHits * 0.012)));
      pk.vx = ux * speed; pk.vy = uy * speed;
      pk.spin = spin;
      pk.smash = smash; pk.curve = curve; pk.by = 'ai'; pk.hitA = smash ? 0.24 : 0.14;
      if (smash) {
        audio.aiSmash();
        shake(6, 0.18);
        burst(pk.x, pk.y, '#ff5fe0', 12, 240);
        addText(pk.x, pk.y + 36, T.txtAiSmash, '#ff7fe5', 20, 0.7);
      } else if (curve) {
        audio.curve();
        burst(pk.x, pk.y, '#c07bff', 7, 180);
        addText(pk.x, pk.y + 34, T.txtAiCurve, '#c07bff', 18, 0.62);
      } else {
        audio.hit(speed, 'ai');
        burst(pk.x, pk.y, '#ff9ae8', 5, 150);
      }
    }
    return { smash: smash, curve: curve, speed: speed };
  }

  function stepPuck(pk, h) {
    // curve spin: bend the velocity vector while keeping speed
    if (pk.spin) {
      var sp0 = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy) || 1;
      pk.vx += pk.spin * h;
      var sp1 = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy) || 1;
      pk.vx *= sp0 / sp1; pk.vy *= sp0 / sp1;
      pk.spin *= Math.exp(-SPIN_DECAY * h);
      if (Math.abs(pk.spin) < 8) pk.spin = 0;
    }

    pk.x += pk.vx * h;
    pk.y += pk.vy * h;

    // side walls
    if (pk.x < FL + pk.r) { pk.x = FL + pk.r; if (pk.vx < 0) pk.vx = -pk.vx; wallFx(pk); }
    if (pk.x > FR - pk.r) { pk.x = FR - pk.r; if (pk.vx > 0) pk.vx = -pk.vx; wallFx(pk); }

    // top goal (player attacks) / top wall
    if (pk.y - pk.r <= FT) {
      if (pk.x > GX1 + 2 && pk.x < GX2 - 2 && pk.vy < 0) { onGoal('player', pk); return; }
      pk.y = FT + pk.r;
      if (pk.vy < 0) pk.vy = -pk.vy;
      wallFx(pk);
    }
    // bottom goal (AI attacks) / bottom wall
    if (pk.y + pk.r >= FB) {
      if (pk.x > GX1 + 2 && pk.x < GX2 - 2 && pk.vy > 0) { onGoal('ai', pk); return; }
      pk.y = FB - pk.r;
      if (pk.vy > 0) pk.vy = -pk.vy;
      wallFx(pk);
    }

    // bumpers + moving gate
    for (var i = 0; i < field.bumpers.length; i++) collideBumper(pk, field.bumpers[i]);
    if (field.mover) collideBumper(pk, field.mover);

    // speed rings
    if (field.rings.length) checkRings(pk);

    // paddles
    if (phase !== 'rally') return;
    if (pk.hitP > 0) pk.hitP = Math.max(0, pk.hitP - h);
    if (pk.hitA > 0) pk.hitA = Math.max(0, pk.hitA - h);
    if (pk.hitP <= 0 && player) paddleCollide(player, pk, 'player');
    if (phase !== 'rally') return;
    if (pk.hitA <= 0 && ai) paddleCollide(ai, pk, 'ai');

    clampPuckSpeed(pk);
  }

  function updatePucks(dt) {
    var n = Math.max(1, Math.ceil(dt / (1 / 240)));
    var h = dt / n;
    var i, s;
    for (i = 0; i < pucks.length; i++) pucks[i].age += dt;
    for (s = 0; s < n; s++) {
      if (phase !== 'rally') break;
      for (i = 0; i < pucks.length; i++) {
        stepPuck(pucks[i], h);
        if (phase !== 'rally') break;
      }
    }
    // frame-resolution trails & smash embers
    for (i = 0; i < pucks.length; i++) {
      var pk = pucks[i];
      pk.trail.push({ x: pk.x, y: pk.y });
      if (pk.trail.length > 16) pk.trail.shift();
      if (pk.smash) {
        pk.fxT += dt;
        while (pk.fxT > 0.02) {
          pk.fxT -= 0.02;
          particles.push({
            x: pk.x + rand(-4, 4), y: pk.y + rand(-4, 4),
            vx: -pk.vx * 0.07 + rand(-40, 40), vy: -pk.vy * 0.07 + rand(-40, 40),
            life: 0.22 + Math.random() * 0.2, max: 0.42,
            color: pk.by === 'ai' ? '#ff7fe5' : '#ff9a3d', size: 3 + Math.random() * 3
          });
        }
        if (particles.length > 280) particles.splice(0, particles.length - 280);
      }
    }
  }

  function updateMover(dt) {
    var m = field.mover;
    if (!m) return;
    m.x = m.baseX + Math.sin(time * m.speed + m.phase) * m.amp;
    m.y = MID_Y;
  }

  function updateRingsCd(dt) {
    var rings = field.rings;
    for (var i = 0; i < rings.length; i++) {
      if (rings[i].cd > 0) rings[i].cd = Math.max(0, rings[i].cd - dt);
    }
  }

  function updateMulti(dt) {
    if (!curEvents || !curEvents.multi) return;
    if (pucks.length >= 2) return;
    multiTimer -= dt;
    if (multiTimer <= 0) {
      if (pucks.length < 1) { multiTimer = 1.5; return; }
      spawnGhostPuck();
      multiTimer = 7.5 + Math.random() * 3;
    }
  }

  function updateFx(dt) {
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (flashT > 0) flashT = Math.max(0, flashT - dt);
    if (banner && banner.t > 0) banner.t = Math.max(0, banner.t - dt);
    if (hintT > 0) hintT = Math.max(0, hintT - dt);
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2.2 * dt); pt.vy *= Math.exp(-2.2 * dt);
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i];
      tx.life -= dt;
      if (tx.life <= 0) { texts.splice(i, 1); continue; }
      tx.y -= 42 * dt;
    }
    for (i = 0; i < field.rings.length; i++) {
      if (field.rings[i].flash > 0) field.rings[i].flash = Math.max(0, field.rings[i].flash - dt * 3);
    }
    for (i = 0; i < field.bumpers.length; i++) {
      if (field.bumpers[i].flash > 0) field.bumpers[i].flash = Math.max(0, field.bumpers[i].flash - dt * 5);
    }
    if (field.mover && field.mover.flash > 0) field.mover.flash = Math.max(0, field.mover.flash - dt * 5);
    if (demo.sparkT > 0) demo.sparkT = Math.max(0, demo.sparkT - dt);
  }

  // ------------------------------------------------------------------ demo (attract mode)
  function resetDemo() {
    demo.puck.x = 270; demo.puck.y = 520; demo.puck.vx = 165; demo.puck.vy = -430;
    demo.pp.x = 270; demo.pp.y = 690; demo.ap.x = 270; demo.ap.y = 190;
    demo.trail = []; demo.sparkT = 0;
  }

  function demoBounce(p, pk, who) {
    var dx = pk.x - p.x, dy = pk.y - p.y;
    var d = Math.sqrt(dx * dx + dy * dy), minD = p.r + pk.r;
    if (d >= minD || d < 0.01) return;
    var nx = dx / d, ny = dy / d;
    pk.x = p.x + nx * (minD + 1); pk.y = p.y + ny * (minD + 1);
    var vn = pk.vx * nx + pk.vy * ny;
    if (vn < 0) { pk.vx -= 2 * vn * nx; pk.vy -= 2 * vn * ny; }
    if (who === 'player' && pk.vy > -220) pk.vy = -Math.abs(pk.vy) - 120;
    if (who === 'ai' && pk.vy < 220) pk.vy = Math.abs(pk.vy) + 120;
    demo.sparkT = 0.16; demo.sparkX = pk.x; demo.sparkY = pk.y;
  }

  function updateDemo(dt) {
    var pk = demo.puck, p = demo.pp, a = demo.ap;
    var ease = 1 - Math.exp(-4.2 * dt);
    p.x += (clamp(pk.x, P_MIN_X, P_MAX_X) - p.x) * ease;
    p.y += (clamp(pk.y, P_MIN_Y + 130, P_MAX_Y) - p.y) * ease * 0.85;
    a.x += (clamp(pk.x, A_MIN_X, A_MAX_X) - a.x) * ease;
    a.y += (clamp(pk.y, A_MIN_Y, A_MAX_Y - 30) - a.y) * ease * 0.85;
    var n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
    for (var i = 0; i < n; i++) {
      pk.x += pk.vx * h; pk.y += pk.vy * h;
      if (pk.x < FL + pk.r) { pk.x = FL + pk.r; pk.vx = Math.abs(pk.vx); }
      if (pk.x > FR - pk.r) { pk.x = FR - pk.r; pk.vx = -Math.abs(pk.vx); }
      if (pk.y < FT + pk.r) { pk.y = FT + pk.r; pk.vy = Math.abs(pk.vy); }
      if (pk.y > FB - pk.r) { pk.y = FB - pk.r; pk.vy = -Math.abs(pk.vy); }
      demoBounce({ x: p.x, y: p.y, r: PR }, pk, 'player');
      demoBounce({ x: a.x, y: a.y, r: AR }, pk, 'ai');
      var sp = Math.sqrt(pk.vx * pk.vx + pk.vy * pk.vy) || 1;
      var k = 600 / sp; pk.vx *= k; pk.vy *= k;
    }
    demo.trail.push({ x: pk.x, y: pk.y });
    if (demo.trail.length > 14) demo.trail.shift();
  }

  // ------------------------------------------------------------------ main update
  function update(dt) {
    if (state === 'paused') return;
    time += dt;
    updateFx(dt);
    if (state === 'start') { updateDemo(dt); return; }
    if (state !== 'playing') return;

    if (phase === 'intro') {
      introT -= dt;
      updatePlayer(dt);
      if (introT <= 0) {
        phase = 'rally';
        serve(serveSide);
      }
      return;
    }
    if (phase === 'goal') {
      goalT -= dt;
      updatePlayer(dt);
      if (goalT <= 0) {
        if (pendingClear) {
          pendingClear = false;
          nextRound();
        } else if (overPending) {
          overPending = false;
          endGame();
        } else {
          phase = 'rally';
          serve(serveSide);
        }
      }
      return;
    }
    // rally — sub-step long frames so a laggy frame cannot tunnel the paddle through the puck
    var steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    var h = dt / steps;
    updateMover(dt);
    for (var s = 0; s < steps; s++) {
      if (phase !== 'rally') break;
      updatePlayer(h);
      if (!aiFrozen) updateAi(h);
      updateRingsCd(h);
      updateMulti(h);
      updatePucks(h);
      if (phase !== 'rally') break;
    }
  }

  // ------------------------------------------------------------------ drawing
  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a0a2e');
    g.addColorStop(0.45, '#060524');
    g.addColorStop(1, '#0d0426');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var t = time;
    var b1 = ctx.createRadialGradient(W * 0.22 + Math.sin(t * 0.3) * 30, 170, 10, W * 0.22, 170, 280);
    b1.addColorStop(0, 'rgba(40,200,255,0.22)');
    b1.addColorStop(1, 'rgba(40,200,255,0)');
    ctx.fillStyle = b1; ctx.fillRect(0, 0, W, H);

    var b2 = ctx.createRadialGradient(W * 0.82 + Math.cos(t * 0.25) * 30, 690, 10, W * 0.82, 690, 320);
    b2.addColorStop(0, 'rgba(255,60,200,0.18)');
    b2.addColorStop(1, 'rgba(255,60,200,0)');
    ctx.fillStyle = b2; ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < 34; i++) {
      var sx = pseudo(i * 12.9898 + 1.3) * W;
      var sy = pseudo(i * 78.233 + 4.1) * H;
      var tw = 0.25 + 0.28 * (0.5 + 0.5 * Math.sin(t * 1.5 + i * 1.7));
      ctx.fillStyle = 'rgba(190,220,255,' + tw.toFixed(3) + ')';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  function drawGoalMouth(top) {
    var y0 = top ? FT : FB;
    var col = top ? '95,243,255' : '255,95,224';
    var hgt = 46;
    ctx.save();
    var g = ctx.createLinearGradient(0, top ? y0 : y0 - hgt, 0, top ? y0 + hgt : y0);
    g.addColorStop(top ? 0 : 1, 'rgba(' + col + ',0.55)');
    g.addColorStop(top ? 1 : 0, 'rgba(' + col + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(GX1, top ? y0 : y0 - hgt, GX2 - GX1, hgt);
    ctx.shadowColor = 'rgba(' + col + ',0.95)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(' + col + ',0.95)';
    if (top) {
      ctx.fillRect(GX1, y0 - 3, GX2 - GX1, 6);
      ctx.fillRect(GX1 - 5, y0 - 3, 5, 20);
      ctx.fillRect(GX2, y0 - 3, 5, 20);
    } else {
      ctx.fillRect(GX1, y0 - 3, GX2 - GX1, 6);
      ctx.fillRect(GX1 - 5, y0 - 17, 5, 20);
      ctx.fillRect(GX2, y0 - 17, 5, 20);
    }
    ctx.restore();
  }

  function drawRink() {
    ctx.save();
    // floor
    var fg = ctx.createLinearGradient(0, FT, 0, FB);
    fg.addColorStop(0, 'rgba(28,22,78,0.86)');
    fg.addColorStop(0.5, 'rgba(10,12,42,0.90)');
    fg.addColorStop(1, 'rgba(30,10,56,0.86)');
    roundRectPath(ctx, FL, FT, FR - FL, FB - FT, 28);
    ctx.fillStyle = fg;
    ctx.fill();

    // inner grid + sheen (clipped)
    ctx.save();
    roundRectPath(ctx, FL, FT, FR - FL, FB - FT, 28);
    ctx.clip();
    ctx.strokeStyle = 'rgba(110,150,255,0.075)';
    ctx.lineWidth = 1;
    for (var gx = FL + 40; gx < FR; gx += 44) {
      ctx.beginPath(); ctx.moveTo(gx, FT); ctx.lineTo(gx, FB); ctx.stroke();
    }
    for (var gy = FT + 40; gy < FB; gy += 44) {
      ctx.beginPath(); ctx.moveTo(FL, gy); ctx.lineTo(FR, gy); ctx.stroke();
    }
    var sh = ctx.createLinearGradient(FL, FT, FR, FB);
    sh.addColorStop(0, 'rgba(95,243,255,0.10)');
    sh.addColorStop(0.4, 'rgba(95,243,255,0)');
    sh.addColorStop(1, 'rgba(255,95,224,0.10)');
    ctx.fillStyle = sh;
    ctx.fillRect(FL, FT, FR - FL, FB - FT);
    ctx.restore();

    // border
    ctx.save();
    ctx.shadowColor = 'rgba(95,243,255,0.7)';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(130,230,255,0.85)';
    roundRectPath(ctx, FL, FT, FR - FL, FB - FT, 28);
    ctx.stroke();
    ctx.restore();

    // centre line + circle
    ctx.save();
    ctx.beginPath(); ctx.moveTo(FL, MID_Y); ctx.lineTo(FR, MID_Y);
    ctx.setLineDash([10, 10]); ctx.lineDashOffset = -time * 18;
    ctx.strokeStyle = 'rgba(150,200,255,0.32)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(W / 2, MID_Y, 78, 0, TAU);
    ctx.strokeStyle = 'rgba(150,200,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, MID_Y, 78, 0, TAU);
    ctx.setLineDash([4, 14]); ctx.lineDashOffset = time * 22;
    ctx.strokeStyle = 'rgba(255,95,224,0.38)'; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawGoalMouth(true);
    drawGoalMouth(false);
    ctx.restore();
  }

  function drawRings() {
    var rings = field.rings;
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var fl = r.flash || 0;
      var dim = r.cd > 0 ? 0.32 : 1;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(time * 1.5 * (i % 2 ? -1 : 1));
      ctx.globalAlpha = dim;
      ctx.shadowColor = 'rgba(' + r.rgb + ',0.9)';
      ctx.shadowBlur = 14 + fl * 22;
      ctx.lineWidth = 4 + fl * 5;
      ctx.strokeStyle = 'rgba(' + r.rgb + ',0.9)';
      for (var k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(0, 0, r.r, k * (TAU / 4) + 0.2, k * (TAU / 4) + TAU / 4 - 0.2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = dim;
      ctx.beginPath(); ctx.arc(r.x, r.y, 4, 0, TAU);
      ctx.fillStyle = 'rgba(' + r.rgb + ',0.85)'; ctx.fill();
      ctx.restore();
    }
  }

  function drawBumper(b, isMover) {
    var fl = b.flash || 0;
    var top = isMover ? '#ffe9a8' : '#d9ccff';
    var deep = isMover ? '#7a4a00' : '#35197a';
    var glow = isMover ? 'rgba(255,210,74,0.85)' : 'rgba(179,155,255,0.8)';
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14 + fl * 20;
    var g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.35, 2, b.x, b.y, b.r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, top);
    g.addColorStop(1, deep);
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (fl > 0) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4 + (1 - fl) * 8, 0, TAU);
      ctx.strokeStyle = 'rgba(255,255,255,' + (fl * 0.7).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  function drawBumpers() {
    for (var i = 0; i < field.bumpers.length; i++) drawBumper(field.bumpers[i], false);
    if (field.mover) drawBumper(field.mover, true);
  }

  function drawPaddleShape(p, who) {
    var isPlayer = who === 'player';
    var charged = isPlayer && p.vy <= SMASH_VY;
    var baseCol = isPlayer ? (charged ? '#ff9a3d' : '#5ff3ff') : '#ff5fe0';
    var rgb = isPlayer ? (charged ? '255,154,61' : '95,243,255') : '255,95,224';
    var r = p.r;
    ctx.save();
    var aura = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * 1.7);
    aura.addColorStop(0, 'rgba(' + rgb + ',0.5)');
    aura.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.7, 0, TAU); ctx.fill();

    var body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, isPlayer ? (charged ? '#fff0d0' : '#e8feff') : '#ffe4fb');
    body.addColorStop(0.55, baseCol);
    body.addColorStop(1, isPlayer ? (charged ? '#a13a00' : '#0b5e8a') : '#7a1368');
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();

    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.62, 0, TAU);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();

    // chevron showing the attack direction
    var dir = isPlayer ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.30, p.y - dir * r * 0.10);
    ctx.lineTo(p.x, p.y + dir * r * 0.32);
    ctx.lineTo(p.x + r * 0.30, p.y - dir * r * 0.10);
    ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke();

    if (isPlayer && charged) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 7 + Math.sin(time * 30) * 1.5, 0, TAU);
      ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(255,170,70,0.95)'; ctx.stroke();
    }
    ctx.restore();
  }

  function puckColors(pk) {
    if (pk.ghost) return { a: '#7dffb0', rgb: '125,255,176' };
    if (pk.smash) return { a: '#ff8a3d', rgb: '255,138,61' };
    if (pk.curve) return { a: '#c07bff', rgb: '192,123,255' };
    return { a: '#8ff4ff', rgb: '143,244,255' };
  }

  function drawPuck(pk) {
    var c = puckColors(pk);
    var tr = pk.trail || [];
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 1; i < tr.length; i++) {
      var a = i / tr.length;
      ctx.strokeStyle = 'rgba(' + c.rgb + ',' + (a * 0.5).toFixed(3) + ')';
      ctx.lineWidth = pk.r * 0.4 + pk.r * 1.05 * a;
      ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
    }
    var glow = ctx.createRadialGradient(pk.x, pk.y, pk.r * 0.4, pk.x, pk.y, pk.r * 2.3);
    glow.addColorStop(0, 'rgba(' + c.rgb + ',0.75)');
    glow.addColorStop(1, 'rgba(' + c.rgb + ',0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r * 2.3, 0, TAU); ctx.fill();

    var g = ctx.createRadialGradient(pk.x - pk.r * 0.3, pk.y - pk.r * 0.35, pk.r * 0.1, pk.x, pk.y, pk.r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, c.a);
    g.addColorStop(1, 'rgba(10,14,40,0.95)');
    ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r, 0, TAU); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();

    if (pk.smash) {
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pk.r + 5 + Math.sin(time * 40) * 2, 0, TAU);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,190,110,0.9)'; ctx.stroke();
    }
    if (pk.curve) {
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(215,160,255,0.9)';
      ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r + 6, time * 8, time * 8 + 1.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r + 6, time * 8 + Math.PI, time * 8 + Math.PI + 1.8); ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var pt = particles[i];
      var a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (0.5 + a * 0.5), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < texts.length; i++) {
      var tx = texts[i];
      var a = Math.max(0, Math.min(1, tx.life / (tx.max * 0.45)));
      ctx.globalAlpha = a;
      ctx.font = '900 ' + tx.size + 'px ' + FONT;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
    }
    ctx.restore();
  }

  function bannerContent(b, T) {
    if (b.kind === 'round') {
      var sub = (b.n === 1) ? (T.evNone + ' · ' + T.bannerRound1Sub) : eventList(b.n).join(' · ');
      return { text: T.bannerRound.replace('{n}', String(b.n)), sub: sub, colors: ['#8ff4ff', '#b39bff'], size: b.n >= 10 ? 58 : 64 };
    }
    if (b.kind === 'clear') {
      return { text: T.bannerClear.replace('{n}', String(b.n)), sub: T.bannerClearSub.replace('{b}', fmt(b.bonus)), colors: ['#ffe680', '#ff9a3d'], size: 50 };
    }
    if (b.kind === 'goal') {
      var key = (b.smash && b.curve) ? 'bannerGoalFireCurve' : (b.smash ? 'bannerGoalSmash' : (b.curve ? 'bannerGoalCurve' : 'bannerGoal'));
      return {
        text: T[key], sub: '+' + fmt(b.gain),
        colors: b.smash ? ['#ffe680', '#ff8a3d'] : (b.curve ? ['#e2b3ff', '#a06bff'] : ['#9ff4ff', '#5ff3ff']),
        size: b.smash || b.curve ? 46 : 56
      };
    }
    return { text: T.bannerConcede, sub: T.bannerConcedeSub.replace('{l}', String(b.lives)), colors: ['#ff8a9a', '#ff3b5c'], size: 54 };
  }

  function drawBanner() {
    if (!banner || banner.t <= 0) return;
    var T = I18N[lang];
    var c = bannerContent(banner, T);
    var age = banner.max - banner.t;
    var a = Math.min(1, banner.t / 0.3) * Math.min(1, 0.25 + age / 0.1);
    var pop = 1 + 0.3 * Math.exp(-age * 10);
    var y = MID_Y - 26;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // backdrop band
    var band = ctx.createLinearGradient(0, y - 70, 0, y + 84);
    band.addColorStop(0, 'rgba(3,4,18,0)');
    band.addColorStop(0.5, 'rgba(3,4,18,0.62)');
    band.addColorStop(1, 'rgba(3,4,18,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, y - 70, W, 154);

    ctx.font = '900 ' + Math.round(c.size * pop) + 'px ' + FONT;
    var grad = ctx.createLinearGradient(W / 2 - 170, 0, W / 2 + 170, 0);
    grad.addColorStop(0, c.colors[0]);
    grad.addColorStop(1, c.colors[1]);
    ctx.fillStyle = grad;
    ctx.shadowColor = c.colors[1];
    ctx.shadowBlur = 26;
    ctx.fillText(c.text, W / 2, y);
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.font = '800 19px ' + FONT;
    ctx.fillStyle = '#e6eeff';
    ctx.fillText(c.sub, W / 2, y + 52);
    ctx.restore();
  }

  function drawHeart(cx, cy, s, filled) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.95);
    ctx.bezierCurveTo(cx - s * 1.45, cy - s * 0.1, cx - s * 0.8, cy - s * 1.15, cx, cy - s * 0.35);
    ctx.bezierCurveTo(cx + s * 0.8, cy - s * 1.15, cx + s * 1.45, cy - s * 0.1, cx, cy + s * 0.95);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = '#ff5f8a';
      ctx.shadowColor = 'rgba(255,70,120,0.85)';
      ctx.shadowBlur = 8;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHud() {
    var T = I18N[lang];
    ctx.save();
    var g = ctx.createLinearGradient(0, 0, 0, 112);
    g.addColorStop(0, 'rgba(3,4,18,0.94)');
    g.addColorStop(0.72, 'rgba(3,4,18,0.62)');
    g.addColorStop(1, 'rgba(3,4,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 112);

    ctx.textBaseline = 'alphabetic';
    // round (shifted right of the language chip in the top-left corner)
    ctx.textAlign = 'left';
    ctx.font = '800 10px ' + MONO;
    ctx.fillStyle = 'rgba(140,200,255,0.85)';
    ctx.fillText(T.hudRound, 106, 22);
    ctx.font = '900 30px ' + FONT;
    ctx.fillStyle = '#ffffff';
    ctx.save(); ctx.shadowColor = 'rgba(95,243,255,0.9)'; ctx.shadowBlur = 12;
    ctx.fillText(String(round), 104, 54);
    ctx.restore();

    // hearts (lives)
    for (var i = 0; i < MAX_LIVES; i++) drawHeart(176 + i * 24, 27, 9.5, i < lives);
    // round goal pips
    for (var p = 0; p < target; p++) {
      var px = 177 + p * 15, py = 49;
      ctx.beginPath();
      if (p < roundGoals) {
        ctx.arc(px, py, 5.5, 0, TAU);
        ctx.fillStyle = '#ffe36b';
        ctx.save(); ctx.shadowColor = 'rgba(255,210,74,0.8)'; ctx.shadowBlur = 8; ctx.fill(); ctx.restore();
      } else {
        ctx.arc(px, py, 4.6, 0, TAU);
        ctx.strokeStyle = 'rgba(160,200,255,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }

    // score
    ctx.textAlign = 'center';
    ctx.font = '800 10px ' + MONO;
    ctx.fillStyle = 'rgba(140,200,255,0.85)';
    ctx.fillText(T.hudScore, 316, 22);
    ctx.font = '900 30px ' + MONO;
    ctx.fillStyle = '#fff6b8';
    ctx.save(); ctx.shadowColor = 'rgba(255,210,74,0.55)'; ctx.shadowBlur = 10;
    ctx.fillText(fmt(score), 316, 54);
    ctx.restore();

    // streak (kept clear of the pause / mute buttons in the top-right corner)
    ctx.textAlign = 'right';
    ctx.font = '800 10px ' + MONO;
    ctx.fillStyle = 'rgba(140,200,255,0.85)';
    ctx.fillText(T.hudStreak, 422, 22);
    ctx.font = '900 26px ' + MONO;
    ctx.fillStyle = streak >= 2 ? '#ffd24a' : (streak > 0 ? '#ffffff' : 'rgba(190,205,240,0.5)');
    ctx.save();
    if (streak >= 2) { ctx.shadowColor = 'rgba(255,210,74,0.7)'; ctx.shadowBlur = 10; }
    ctx.fillText('×' + streak, 422, 54);
    ctx.restore();
    ctx.restore();
  }

  function drawFlash() {
    if (flashT <= 0) return;
    ctx.save();
    ctx.fillStyle = 'rgba(' + flashColor + ',' + (flashAlpha * (flashT / flashMax)).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBackground();

    ctx.save();
    if (shakeT > 0) {
      var sm = shakeMag * (shakeT / (shakeMax || 1));
      ctx.translate((Math.random() * 2 - 1) * sm, (Math.random() * 2 - 1) * sm);
    }
    drawRink();
    if (state === 'start') {
      // attract-mode rally behind the start screen
      drawPuck({ x: demo.puck.x, y: demo.puck.y, r: PUCK_R, trail: demo.trail, ghost: false, smash: false, curve: false });
      drawPaddleShape({ x: demo.pp.x, y: demo.pp.y, r: PR, vy: 0 }, 'player');
      drawPaddleShape({ x: demo.ap.x, y: demo.ap.y, r: AR, vy: 0 }, 'ai');
    } else {
      drawRings();
      drawBumpers();
      for (var i = 0; i < pucks.length; i++) drawPuck(pucks[i]);
      if (player) drawPaddleShape(player, 'player');
      if (ai) drawPaddleShape(ai, 'ai');
    }
    drawParticles();
    drawTexts();
    drawBanner();
    ctx.restore();

    if (state !== 'start') drawHud();
    drawFlash();

    // first-round shot hint
    if (state === 'playing' && phase === 'rally' && hintT > 0 && round === 1) {
      var T = I18N[lang];
      var a = Math.min(1, hintT / 0.6) * (0.62 + 0.3 * Math.sin(time * 6));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '800 16px ' + FONT;
      ctx.fillStyle = 'rgba(190,240,255,' + a.toFixed(3) + ')';
      ctx.fillText(T.hintFlick, W / 2, FB - 64);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------ i18n / DOM
  function setMeta(attr, name, val) {
    var el = document.head.querySelector('meta[' + attr + '="' + name + '"]');
    if (el) el.setAttribute('content', val);
  }

  function updateStartBest() {
    var r = $('start-best-round'), s = $('start-best-streak'), sc = $('start-best-score');
    if (r) r.textContent = String(best.round);
    if (s) s.textContent = String(best.streak);
    if (sc) sc.textContent = fmt(best.score);
  }

  function showOver() {
    var T = I18N[lang];
    $('final-round').textContent = String(round);
    $('final-score').textContent = fmt(score);
    $('final-streak').textContent = String(runBestStreak);
    $('final-best-round').textContent = String(best.round);
    $('final-best-streak').textContent = String(best.streak);
    $('final-best-score').textContent = fmt(best.score);
    $('over-reason').textContent = T.overReason;
    $('new-best').classList.toggle('hidden', !newBest);
  }

  function showScreen(name) {
    var ids = ['start', 'pause', 'over'];
    for (var i = 0; i < ids.length; i++) {
      var el = $('screen-' + ids[i]);
      if (!el) continue;
      el.classList.toggle('hidden', ids[i] !== name);
    }
  }

  function syncButtons() {
    if (!pauseBtn) return;
    var show = state === 'playing' || state === 'paused';
    pauseBtn.classList.toggle('hidden', !show);
    pauseBtn.classList.toggle('is-paused', state === 'paused');
  }

  function applyLang() {
    var T = I18N[lang];
    document.documentElement.lang = lang;
    document.title = T.docTitle;
    setMeta('name', 'description', T.metaDesc);
    setMeta('property', 'og:title', T.ogTitle);
    setMeta('property', 'og:description', T.ogDesc);
    setMeta('name', 'twitter:title', T.ogTitle);
    setMeta('name', 'twitter:description', T.ogDesc);
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (T[key] != null) nodes[i].textContent = T[key];
    }
    canvas.setAttribute('aria-label', T.canvasLabel);
    if (langBtn) {
      langBtn.textContent = T.langSwitch;
      langBtn.setAttribute('aria-label', T.langAria);
    }
    if (muteBtn) {
      muteBtn.setAttribute('aria-label', muted ? T.muteLabelOn : T.muteLabel);
      muteBtn.setAttribute('title', T.muteTitle);
    }
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-label', T.pauseLabel);
      pauseBtn.setAttribute('title', T.pauseTitle);
    }
    updateStartBest();
    if (state === 'over') showOver();
  }

  // ------------------------------------------------------------------ persistence
  function saveGame() {
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1, bestRound: best.round, bestStreak: best.streak, bestScore: best.score,
        muted: !!muted, lang: lang
      }));
    } catch (e) { /* ignore */ }
  }

  function loadSave() {
    try {
      var raw = global.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return null;
      return d;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ input binding
  function canvasPoint(e) {
    var r = canvas.getBoundingClientRect();
    var cx = (e.clientX - r.left) / (r.width || 1) * W;
    var cy = (e.clientY - r.top) / (r.height || 1) * H;
    return { x: cx, y: cy };
  }

  function fromButton(e) {
    var t = e.target;
    return !!(t && t.closest && t.closest('button'));
  }

  var KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down'
  };

  function onKeyDown(e) {
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state === 'playing' || state === 'paused') { e.preventDefault(); togglePause(); }
      return;
    }
    if (state === 'start' || state === 'over') {
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { e.preventDefault(); startRun(); }
      return;
    }
    if (state === 'paused') {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); togglePause(); }
      return;
    }
    // playing
    if (KEYMAP[e.code]) {
      e.preventDefault();
      keys[KEYMAP[e.code]] = true;
      pointer.hasTarget = false;
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) playerDash();
    }
  }

  function onKeyUp(e) {
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
  }

  function bindInput() {
    global.addEventListener('keydown', onKeyDown, { passive: false });
    global.addEventListener('keyup', onKeyUp);
    global.addEventListener('blur', function () { keys.left = keys.right = keys.up = keys.down = false; });

    stage.addEventListener('pointerdown', function (e) {
      if (state !== 'playing') return;
      if (fromButton(e)) return;
      e.preventDefault();
      var pt = canvasPoint(e);
      pointer.active = true;
      pointer.id = e.pointerId;
      pointer.x = pt.x; pointer.y = pt.y;
      pointer.hasTarget = true;
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    stage.addEventListener('pointermove', function (e) {
      if (state !== 'playing') return;
      if (fromButton(e)) return;
      var pt;
      if (e.pointerType === 'mouse') {
        pt = canvasPoint(e);
        pointer.x = pt.x; pointer.y = pt.y;
        pointer.hasTarget = true;
      } else if (pointer.active && e.pointerId === pointer.id) {
        e.preventDefault();
        pt = canvasPoint(e);
        pointer.x = pt.x; pointer.y = pt.y;
        pointer.hasTarget = true;
      }
    });
    function endPointer(e) {
      if (pointer.active && (e.pointerId === pointer.id || e.pointerId === undefined)) {
        pointer.active = false;
        pointer.id = null;
      }
    }
    stage.addEventListener('pointerup', endPointer);
    stage.addEventListener('pointercancel', endPointer);
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    var bind = function (id, fn) {
      var el = $(id);
      if (el) el.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    };
    bind('btn-play', function () { audio.unlock(); startRun(); });
    bind('btn-retry', function () { audio.unlock(); startRun(); });
    bind('btn-resume', togglePause);
    bind('btn-restart-pause', function () { audio.unlock(); startRun(); });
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
  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!(dt > 0)) dt = 1 / 60;
    if (dt > 0.05) dt = 0.05;
    update(dt);
    draw();
    global.requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ public API (tests / debugging)
  var NS = {
    version: VERSION,
    getState: function () { return state; },
    getPhase: function () { return phase; },
    getRound: function () { return round; },
    getScore: function () { return score; },
    getLives: function () { return lives; },
    getStreak: function () { return streak; },
    getRunBestStreak: function () { return runBestStreak; },
    getRoundGoals: function () { return roundGoals; },
    getTarget: function () { return target; },
    getBest: function () { return { round: best.round, streak: best.streak, score: best.score }; },
    getPucks: function () {
      return pucks.map(function (p) {
        return {
          x: p.x, y: p.y, vx: p.vx, vy: p.vy, r: p.r,
          speed: Math.sqrt(p.vx * p.vx + p.vy * p.vy), spin: p.spin,
          smash: p.smash, curve: p.curve, by: p.by, ghost: !!p.ghost, age: p.age
        };
      });
    },
    getPlayer: function () {
      return { x: player.x, y: player.y, vx: player.vx, vy: player.vy, r: player.r, dashT: player.dashT, dashCd: player.dashCd, smashReady: player.smashReady };
    },
    getAi: function () {
      return { x: ai.x, y: ai.y, vx: ai.vx, vy: ai.vy, r: ai.r, tx: ai.tx, ty: ai.ty, thinkT: ai.thinkT, smashPending: ai.smashPending, curvePending: ai.curvePending };
    },
    getEvents: function () {
      return {
        rings: field.rings.map(function (r) { return { x: r.x, y: r.y, r: r.r, cd: r.cd }; }),
        bumpers: field.bumpers.map(function (b) { return { x: b.x, y: b.y, r: b.r }; }),
        mover: field.mover ? { x: field.mover.x, y: field.mover.y, r: field.mover.r } : null,
        multi: !!(curEvents && curEvents.multi),
        hyper: !!(curEvents && curEvents.hyper)
      };
    },
    getBanner: function () { return banner ? { kind: banner.kind, t: banner.t, max: banner.max } : null; },
    getTexts: function () { return texts.map(function (t) { return { text: t.text, x: t.x, y: t.y }; }); },
    getParticles: function () { return particles.length; },
    isNewBest: function () { return newBest; },
    isMuted: function () { return muted; },
    isAudioReady: function () { return !!(audio && audio.ctx); },
    getLang: function () { return lang; },
    getCfgForRound: function (r) { return aiConfig(r); },
    getEventsForRound: function (r) { return roundEvents(r); },
    getTargetForRound: function (r) { return roundTarget(r); },
    getConfig: function () {
      return {
        W: W, H: H, FL: FL, FR: FR, FT: FT, FB: FB, MID_Y: MID_Y, GX1: GX1, GX2: GX2,
        PR: PR, AR: AR, PUCK_R: PUCK_R, GHOST_R: GHOST_R,
        P_MIN_X: P_MIN_X, P_MAX_X: P_MAX_X, P_MIN_Y: P_MIN_Y, P_MAX_Y: P_MAX_Y,
        A_MIN_X: A_MIN_X, A_MAX_X: A_MAX_X, A_MIN_Y: A_MIN_Y, A_MAX_Y: A_MAX_Y,
        MAX_LIVES: MAX_LIVES, ROUND_INTRO: ROUND_INTRO, SERVE_SPEED: SERVE_SPEED,
        SMASH_VY: SMASH_VY, SMASH_SPEED_PLAYER: SMASH_SPEED_PLAYER, SMASH_CAP: SMASH_CAP,
        NORMAL_MAX: NORMAL_MAX, MIN_RETURN: MIN_RETURN, MAX_PUCK_SPEED: MAX_PUCK_SPEED,
        SPIN_ACC: SPIN_ACC, CURVE_OFFSET: CURVE_OFFSET, RING_BOOST: RING_BOOST, RING_BONUS: RING_BONUS,
        DASH_SPEED: DASH_SPEED, DASH_TIME: DASH_TIME, DASH_CD: DASH_CD, KEY_SPEED: KEY_SPEED,
        SAVE_KEY: SAVE_KEY
      };
    },
    start: startRun,
    debug: null
  };

  var debugApi = {
    step: function (seconds) {
      var n = Math.max(1, Math.round((seconds || 0) * 120));
      for (var i = 0; i < n; i++) update(1 / 120);
      return { state: state, phase: phase, round: round, score: score, lives: lives, streak: streak, roundGoals: roundGoals };
    },
    skipIntro: function () {
      if (state === 'playing' && phase === 'intro') {
        introT = 0; phase = 'rally'; banner = null; serve(serveSide);
      }
      return phase;
    },
    gotoRound: function (r) {
      if (state !== 'playing') startRun();
      round = Math.max(1, r | 0);
      if (best.round < round) best.round = round;
      pendingClear = false; overPending = false;
      buildRound();
      startRoundIntro();
      introT = 0.01;
      return round;
    },
    placePlayer: function (x, y) {
      player.x = clamp(+x, P_MIN_X, P_MAX_X);
      player.y = clamp(+y, P_MIN_Y, P_MAX_Y);
      player.vx = 0; player.vy = 0; player.dashT = 0;
      pointer.hasTarget = false; pointer.active = false;
      return { x: player.x, y: player.y };
    },
    setPointer: function (x, y) { pointer.x = +x; pointer.y = +y; pointer.hasTarget = true; pointer.active = false; return { x: pointer.x, y: pointer.y }; },
    clearPointer: function () { pointer.hasTarget = false; pointer.active = false; },
    placeAi: function (x, y) {
      ai.x = clamp(+x, A_MIN_X, A_MAX_X);
      ai.y = clamp(+y, A_MIN_Y, A_MAX_Y);
      ai.tx = ai.x; ai.ty = ai.y; ai.vx = 0; ai.vy = 0; ai.thinkT = 999;
      ai.smashPending = false; ai.curvePending = false;
      return { x: ai.x, y: ai.y };
    },
    freezeAi: function (on) { aiFrozen = !!on; if (!on) ai.thinkT = 0; },
    forceAiSmash: function (on) { aiForceSmash = !!on; ai.thinkT = 0; },
    noAiSmash: function (on) { aiNoSmash = !!on; ai.thinkT = 0; },
    clearPucks: function () { pucks = []; },
    clearField: function () { field.bumpers = []; field.rings = []; field.mover = null; multiTimer = 999; return true; },
    placePuck: function (o) {
      var pk = makePuck(+o.x, +o.y, +o.vx || 0, +o.vy || 0, o.r || PUCK_R, !!o.ghost);
      pk.age = 0.2;
      pucks = [pk];
      return 1;
    },
    addPuck: function (o) {
      var pk = makePuck(+o.x, +o.y, +o.vx || 0, +o.vy || 0, o.r || PUCK_R, !!o.ghost);
      pk.age = 0.2;
      pucks.push(pk);
      return pucks.length;
    },
    dash: function () { return playerDash(); },
    setLives: function (n) { lives = clamp(n | 0, 0, MAX_LIVES); return lives; },
    setMultiTimer: function (sec) { multiTimer = +sec; return multiTimer; },
    spawnGhost: function () { return spawnGhostPuck() ? pucks.length : pucks.length; },
    forceGoal: function (side) {
      if (phase !== 'rally') return false;
      if (side === 'player') pucks = [makePuck(W / 2, FT + 90, 0, -900, PUCK_R, false)];
      else pucks = [makePuck(W / 2, FB - 90, 0, 900, PUCK_R, false)];
      pucks[0].age = 0.3;
      return true;
    },
    getSave: function () {
      try { return JSON.parse(global.localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; }
    }
  };
  NS.debug = debugApi;
  global.__NEONSMASH__ = NS;

  // ------------------------------------------------------------------ boot
  function boot() {
    var sv = loadSave();
    if (sv) {
      best.round = num(sv.bestRound);
      best.streak = num(sv.bestStreak);
      best.score = num(sv.bestScore);
      muted = !!sv.muted;
      lang = sv.lang === 'en' ? 'en' : 'ko';
    }
    runStartBest = { round: best.round, streak: best.streak, score: best.score };
    audio.setMuted(muted);
    if (muteBtn) muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    resizeCanvas();
    bindInput();
    state = 'start';
    document.body.dataset.state = 'start';
    phase = 'intro';
    buildRound();
    resetDemo();
    showScreen('start');
    applyLang();
    syncButtons();
    global.requestAnimationFrame(frame);
  }

  boot();
})(window);
