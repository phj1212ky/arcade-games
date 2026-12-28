/* NEON SNAKE DX — 네온 아레나 스네이크 (Slither-style neon battle royale snake)
   Original vanilla JS + Canvas 2D + Web Audio game. No external libraries.
   - 360° free steering (mouse / touch joystick / keys), boost burns length for speed
   - 14 aggressive AI snakes that eat, grow, avoid bodies and boost to cut you off
   - Your head hits an AI body -> you die. An AI head hits your body -> it bursts into orbs
   - Electric wall arena, live TOP 5 leaderboard, minimap, golden orb, chain multiplier
*/
(function () {
  'use strict';

  /* ===================================================================== DOM */
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 540, H = 840;
  var TAU = Math.PI * 2;

  function $(id) { return document.getElementById(id); }

  /* ===================================================================== i18n */
  var I18N = {
    ko: {
      pageTitle: 'NEON SNAKE DX — 네온 아레나 스네이크 | 아케이드 HTML5 웹게임',
      logoSub: '네온 아레나 스네이크',
      tagline: '먹고, 끊고, 거대해져라! 14마리 네온 뱀의 배틀 로얄.',
      how1t: '에너지 먹기', how1d: '구슬을 먹어 길이·굵기·점수 성장',
      how2t: '끊어 먹기', how2d: '부스터로 가로막아 AI 뱀 머리를 내 몸통에!',
      how3t: '부스트', how3d: 'Space·클릭 홀드·버튼 — 길이를 태워 질주',
      pill1: '경쟁 뱀', pill2: '실시간 랭킹', pill3: '미니맵', pill4: '전기벽', pill5: '골든 오브', pill6: '끊어 먹기 보너스',
      bestScore: '최고 점수', bestLength: '최고 길이', play: '플레이 시작',
      keysHint: '마우스·방향키 조종 · 클릭/Space 부스트 · P 일시정지 · M 소리',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      newBest: '신기록!', gameOver: 'GAME OVER', finalScore: '최종 점수', finalLength: '최대 길이', finalKills: '킬', finalRank: '최고 순위', finalRankOf: '생존 뱀',
      overBest: '최고 점수', overBestLen: '최고 길이', retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작', boostBtn: '부스트',
      chain: 'CHAIN', goldBanner: '골든 오브 등장!', goldSub: '9초 안에 먼저 삼켜라', leaderBanner: '1위 등극!', leaderSub: 'YOU ARE THE LEADER',
      kill: 'KILL', ariaPause: '일시정지', ariaMute: '소리 끄기', ariaUnmute: '소리 켜기', ariaLang: '언어 바꾸기', ariaBoost: '부스트 (홀드)',
      langLabel: 'English'
    },
    en: {
      pageTitle: 'NEON SNAKE DX — Neon Arena Snake | HTML5 Arcade Web Game',
      logoSub: 'NEON ARENA SNAKE',
      tagline: 'Eat, cut, dominate! A 14-snake neon battle royale.',
      how1t: 'Eat cores', how1d: 'Swipe energy orbs to grow length, width & score',
      how2t: 'Cut them off', how2d: 'Boost in front — let an AI head hit your body to burst it!',
      how3t: 'Boost', how3d: 'Space / hold click / button — burn length to sprint',
      pill1: 'rival snakes', pill2: 'live ranking', pill3: 'minimap', pill4: 'electric wall', pill5: 'golden orb', pill6: 'kill bonus',
      bestScore: 'Best score', bestLength: 'Best length', play: 'PLAY',
      keysHint: 'Mouse / arrows to steer · click or Space to boost · P pause · M sound',
      paused: 'PAUSED', pauseNote: 'Take a breath…', resume: 'Resume', restart: 'Restart', menu: 'Main menu', pauseHint: 'P / Esc to resume',
      newBest: 'NEW RECORD!', gameOver: 'GAME OVER', finalScore: 'Final score', finalLength: 'Max length', finalKills: 'Kills', finalRank: 'Best rank', finalRankOf: 'Alive snakes',
      overBest: 'Best score', overBestLen: 'Best length', retry: 'Play again', retryHint: 'Enter / Space to retry', boostBtn: 'BOOST',
      chain: 'CHAIN', goldBanner: 'GOLDEN ORB!', goldSub: 'Grab it within 9 seconds', leaderBanner: '#1 LEADER!', leaderSub: 'YOU ARE THE LEADER',
      kill: 'KILL', ariaPause: 'Pause', ariaMute: 'Mute', ariaUnmute: 'Unmute', ariaLang: 'Switch language', ariaBoost: 'Boost (hold)',
      langLabel: '한국어'
    }
  };

  /* ===================================================================== config */
  var CFG = {
    ARENA_R: 1400,
    AI_COUNT: 14,
    PLAYER_START: 14,
    BASE_SPEED: 195,
    BOOST_MULT: 1.7,
    BOOST_DRAIN: 6.5,        // length per second while boosting
    BOOST_MIN: 16,           // cannot boost below this length
    BOOST_DROP_CHUNK: 2.2,   // mass dropped as an orb behind the tail
    RAD_MIN: 6.2, RAD_MAX: 32, RAD_SLOPE: 0.082,
    TURN_BASE: 4.3,          // rad/s at minimum radius
    BODY_BASE: 84, BODY_PER_LEN: 4.3, BODY_MAX: 3200,
    EAT_SCORE: 10,           // points per mass unit (before chain multiplier)
    CHAIN_WINDOW: 2.4,
    CHAIN_MAX_MULT: 6,
    GOLD_VALUE: 40, GOLD_SCORE: 400, GOLD_TTL: 9, GOLD_FIRST: 8,
    GOLD_GAP_MIN: 12, GOLD_GAP_MAX: 18,
    AMBIENT_TARGET: 420,
    KILL_BONUS: 250,
    BURST_RATIO: 0.8,
    RESPAWN_MIN: 1.0, RESPAWN_MAX: 2.2,
    SPAWN_IMMUNE: 1.1,
    PLAYER_SHIELD: 0.9,
    // Hard difficulty: 15% giants, 24% large, 27% medium, 34% small at every spawn.
    SPAWN_BUCKETS: [
      { min: 14, max: 30, w: 0.34 },
      { min: 35, max: 95, w: 0.27 },
      { min: 105, max: 220, w: 0.24 },
      { min: 240, max: 480, w: 0.15 }
    ]
  };

  var SAVE_KEY = 'neonsnake.save.v1';
  var AI_NAMES = ['VYPER', 'VOLT', 'SYNTH', 'GLITCH', 'ZAP', 'PRISM', 'NOVA', 'RIVAL', 'ECHO', 'HAVOC', 'ONYX', 'BLITZ', 'CIPHER', 'PULSE', 'QUARK', 'RAZOR'];
  var AI_COLORS = [
    ['#ff5fe0', '#ffd0f6'], ['#7dffb0', '#dcffe9'], ['#ffd24a', '#fff1b8'], ['#b39bff', '#e8dfff'],
    ['#ffb347', '#ffe3c2'], ['#ff5470', '#ffc7d1'], ['#4d9bff', '#c6ddff'], ['#5ff0c8', '#d0fff4'],
    ['#c77dff', '#f0dfff'], ['#ffe066', '#fff8cc'], ['#35e0e0', '#c0fbfb'], ['#ff7ab8', '#ffd9ea'],
    ['#9dff5f', '#e6ffd0'], ['#ff8f5f', '#ffdcc9']
  ];
  var ORB_COLORS = ['#5ff3ff', '#7dffb0', '#ffd24a', '#ff5fe0', '#b39bff', '#ffb347'];

  /* ===================================================================== save */
  function defaultSave() {
    return { v: 1, bestScore: 0, bestLength: 0, bestRank: 99, totalKills: 0, runs: 0, muted: false, lang: 'ko' };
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
  var lang = save.lang === 'en' ? 'en' : 'ko';

  /* ===================================================================== helpers */
  var rngState = 123456789;
  function rng() {
    // mulberry32 — deterministic when seeded via debug.setSeed
    rngState = (rngState + 0x6D2B79F5) | 0;
    var t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function wrapAngle(a) {
    a = (a + Math.PI) % TAU;
    if (a < 0) a += TAU;
    return a - Math.PI;
  }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  var hexCache = {};
  function hexA(hex, a) {
    var c = hexCache[hex];
    if (!c) { c = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; hexCache[hex] = c; }
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  /* ===================================================================== state */
  var state = 'start';      // 'start' | 'playing' | 'paused' | 'over'
  var frozen = false;
  var ghostMode = false;
  var invincibleMode = false;
  var lastDeath = null;
  var stats = { aiDeaths: {}, aiDeathsByPlayer: 0, aiRespawns: 0, playerKills: 0 };
  var deathLog = [];
  var manualInput = false;
  var manualBoost = false;
  var respawnEnabled = true;
  var ambientEnabled = true;
  var gameTime = 0;
  var score = 0;
  var chain = 0;
  var chainTimer = 0;
  var kills = 0;
  var maxLength = CFG.PLAYER_START;
  var rank = 1;
  var bestRank = 99;
  var wasLeader = false;
  var prevPlayerBoost = false;
  var intensityT = 0;
  var shake = 0;

  var player = null;
  var ais = [];
  var orbs = [];
  var gold = null;
  var goldTimer = CFG.GOLD_FIRST;
  var particles = [];
  var texts = [];
  var rings = [];
  var banner = null;
  var cam = { x: 0, y: 0, zoom: 0.9 };

  var input = {
    mx: W / 2, my: H / 2 - 140, hasMouse: false, mouseDown: false,
    keys: {}, keysX: 0, keysY: 0,
    joyActive: false, joyId: null, joyOx: 0, joyOy: 0, joyX: 0, joyY: 0,
    boostIds: [], boostBtn: false, boostKey: false
  };

  /* ===================================================================== snake math */
  function radiusOf(len) {
    return Math.max(CFG.RAD_MIN, Math.min(CFG.RAD_MAX, CFG.RAD_MIN + CFG.RAD_SLOPE * (len - CFG.PLAYER_START)));
  }
  function bodyLenPx(s) {
    return Math.max(50, Math.min(CFG.BODY_MAX, CFG.BODY_BASE + CFG.BODY_PER_LEN * (s.length - CFG.PLAYER_START)));
  }
  function baseSpeedOf(s) {
    return CFG.BASE_SPEED * (1 - 0.05 * clamp((s.radius - CFG.RAD_MIN) / 26, 0, 1));
  }
  function turnRateOf(s) {
    return clamp(CFG.TURN_BASE * Math.pow(7 / Math.max(7, s.radius), 0.42), 2.0, CFG.TURN_BASE);
  }
  function zoomFor(r) {
    return clamp(0.95 - (r - CFG.RAD_MIN) * 0.0155, 0.54, 0.95);
  }
  function chainMult() {
    if (chain <= 0) return 1;
    return Math.min(CFG.CHAIN_MAX_MULT, 1 + Math.floor((chain - 1) / 4));
  }

  /* ===================================================================== snake lifecycle */
  function makeSnake(id, isPlayer) {
    return {
      id: id, isPlayer: !!isPlayer, name: '', color: '#fff', color2: '#fff',
      x: 0, y: 0, ang: 0, targetAng: 0, speed: 0, vx: 0, vy: 0,
      length: CFG.PLAYER_START, radius: CFG.RAD_MIN,
      pts: [], traveled: 0, body: [], poly: [], minX: 0, minY: 0, maxX: 0, maxY: 0,
      boosting: false, kills: 0, alive: false, spawnImmune: 0, respawnT: 0,
      boostDropAcc: 0, eatFlash: 0, ai: null
    };
  }

  function initTrail(s) {
    var BL = bodyLenPx(s);
    var dx = Math.cos(s.ang), dy = Math.sin(s.ang);
    var STEP = 5;
    var n = Math.max(2, Math.ceil(BL / STEP));
    var pts = [];
    for (var i = n; i >= 1; i--) {
      pts.push({ x: s.x - dx * i * STEP, y: s.y - dy * i * STEP, d: -i * STEP });
    }
    s.pts = pts;
    s.traveled = 0;
    s.body = [{ x: s.x, y: s.y }];
    s.poly = [{ x: s.x, y: s.y }, { x: s.x - dx * BL, y: s.y - dy * BL }];
    s.minX = Math.min(s.x, s.x - dx * BL) - s.radius;
    s.maxX = Math.max(s.x, s.x - dx * BL) + s.radius;
    s.minY = Math.min(s.y, s.y - dy * BL) - s.radius;
    s.maxY = Math.max(s.y, s.y - dy * BL) + s.radius;
  }

  function resetSnake(s, o) {
    s.name = o.name; s.color = o.color; s.color2 = o.color2;
    s.x = o.x; s.y = o.y; s.ang = o.ang; s.targetAng = o.ang;
    s.speed = CFG.BASE_SPEED; s.vx = 0; s.vy = 0;
    s.length = o.length; s.radius = radiusOf(o.length);
    s.boosting = false; s.kills = 0; s.alive = true;
    s.spawnImmune = 0; s.respawnT = 0; s.boostDropAcc = 0; s.eatFlash = 0;
    s.ai = null;
    initTrail(s);
  }

  function allAlive() {
    var out = [];
    if (player && player.alive) out.push(player);
    for (var i = 0; i < ais.length; i++) if (ais[i].alive) out.push(ais[i]);
    return out;
  }

  function rollSpawnLength() {
    var r = rng(), acc = 0;
    for (var i = 0; i < CFG.SPAWN_BUCKETS.length; i++) {
      var b = CFG.SPAWN_BUCKETS[i];
      acc += b.w;
      if (r <= acc) return Math.round(b.min + rng() * (b.max - b.min));
    }
    return 20;
  }

  function findSpawnPoint(forPlayer) {
    for (var tries = 0; tries < 110; tries++) {
      var maxR = forPlayer ? CFG.ARENA_R * 0.55 : CFG.ARENA_R * 0.86;
      var a = rng() * TAU;
      var rad = Math.sqrt(rng()) * maxR;
      var x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      var minHead = tries < 60 ? (forPlayer ? 360 : 260) : (forPlayer ? 220 : 150);
      var minBody = tries < 60 ? (forPlayer ? 160 : 120) : (forPlayer ? 90 : 60);
      var ok = true;
      var live = allAlive();
      for (var i = 0; i < live.length && ok; i++) {
        var s = live[i];
        if (Math.hypot(s.x - x, s.y - y) < minHead) { ok = false; break; }
        var pts = s.pts;
        for (var j = pts.length - 1; j >= 0; j -= 6) {
          var p = pts[j];
          if (Math.abs(p.x - x) < minBody && Math.abs(p.y - y) < minBody) {
            if (Math.hypot(p.x - x, p.y - y) < minBody) { ok = false; break; }
          }
        }
      }
      if (!ok) continue;
      var ang = forPlayer ? rng() * TAU : Math.atan2(-y, -x) + (rng() - 0.5) * 0.8;
      return { x: x, y: y, ang: ang };
    }
    var fa = rng() * TAU, fr = CFG.ARENA_R * 0.7;
    return { x: Math.cos(fa) * fr, y: Math.sin(fa) * fr, ang: Math.atan2(-Math.sin(fa), -Math.cos(fa)) };
  }

  function pickAIName(s) {
    var used = {};
    for (var i = 0; i < ais.length; i++) if (ais[i] !== s && ais[i].alive) used[ais[i].name] = 1;
    var free = [];
    for (var j = 0; j < AI_NAMES.length; j++) if (!used[AI_NAMES[j]]) free.push(AI_NAMES[j]);
    if (!free.length) return 'BOT' + Math.floor(rng() * 90 + 10);
    return free[Math.floor(rng() * free.length)];
  }
  function pickAIColor(s) {
    var used = {};
    for (var i = 0; i < ais.length; i++) if (ais[i] !== s && ais[i].alive) used[ais[i].color] = 1;
    var free = [];
    for (var j = 0; j < AI_COLORS.length; j++) if (!used[AI_COLORS[j][0]]) free.push(AI_COLORS[j]);
    return free.length ? free[Math.floor(rng() * free.length)] : AI_COLORS[Math.floor(rng() * AI_COLORS.length)];
  }

  function spawnAI(s, slot) {
    var name = pickAIName(s);
    var col = pickAIColor(s);
    var len = rollSpawnLength();
    var pt = findSpawnPoint(false);
    resetSnake(s, { x: pt.x, y: pt.y, ang: pt.ang, length: len, name: name, color: col[0], color2: col[1] });
    s.spawnImmune = CFG.SPAWN_IMMUNE;
    // 40% hunters (aggression 0.86–1.0), rest 0.52–0.86 — hard mode.
    var aggr = rng() < 0.4 ? 0.86 + rng() * 0.14 : 0.52 + rng() * 0.34;
    s.ai = {
      aggression: aggr,
      thinkT: rng() * 0.05,
      boostUntil: 0,
      boostReadyAt: gameTime + 0.6 + rng() * 1.6,
      wanderAng: s.ang,
      wanderT: 0.4 + rng() * 1.2,
      targetKind: 'wander',
      frozen: false
    };
    s.respawnT = 0;
  }

  function spawnAmbientOrb() {
    var a = rng() * TAU;
    var rad = Math.sqrt(rng()) * (CFG.ARENA_R - 46);
    var value = 1 + rng() * 2;
    orbs.push({
      x: Math.cos(a) * rad, y: Math.sin(a) * rad, vx: 0, vy: 0,
      value: value, r: 3 + value * 0.55,
      color: ORB_COLORS[Math.floor(rng() * ORB_COLORS.length)],
      kind: 'core', age: 0, ph: rng() * TAU
    });
  }

  function resetWorld(withPlayer) {
    ghostMode = false; invincibleMode = false; manualInput = false; manualBoost = false;
    gameTime = 0; score = 0; chain = 0; chainTimer = 0; kills = 0;
    maxLength = CFG.PLAYER_START; rank = 1; bestRank = 99; wasLeader = false;
    prevPlayerBoost = false; intensityT = 0; shake = 0; lastDeath = null;
    stats = { aiDeaths: {}, aiDeathsByPlayer: 0, aiRespawns: 0, playerKills: 0 };
    deathLog = [];
    particles.length = 0; texts.length = 0; rings.length = 0; banner = null;
    orbs.length = 0; gold = null; goldTimer = CFG.GOLD_FIRST;

    // AIs first so the player can spawn in a clear gap.
    ais = [];
    for (var i = 0; i < CFG.AI_COUNT; i++) {
      var a = makeSnake(i + 1, false);
      ais.push(a);
      spawnAI(a, i);
    }
    player = makeSnake(0, true);
    if (withPlayer) {
      var pt = findSpawnPoint(true);
      resetSnake(player, { x: pt.x, y: pt.y, ang: pt.ang, length: CFG.PLAYER_START, name: 'YOU', color: '#5ff3ff', color2: '#d4fbff' });
      player.spawnImmune = CFG.PLAYER_SHIELD;
      cam.x = player.x; cam.y = player.y; cam.zoom = zoomFor(player.radius);
    } else {
      player.alive = false;
      cam.x = 0; cam.y = 0; cam.zoom = 0.78;
    }
    for (var k = 0; k < CFG.AMBIENT_TARGET; k++) spawnAmbientOrb();
  }

  /* ===================================================================== FX helpers */
  function addParticle(x, y, vx, vy, life, color, size) {
    if (particles.length > 700) particles.shift();
    particles.push({ x: x, y: y, vx: vx, vy: vy, life: life, maxLife: life, color: color, size: size });
  }
  function addRing(x, y, r, vr, life, color, width) {
    rings.push({ x: x, y: y, r: r, vr: vr, life: life, maxLife: life, color: color, width: width || 5 });
  }
  function addText(x, y, text, color, size) {
    if (texts.length > 40) texts.shift();
    texts.push({ x: x, y: y, text: text, color: color, size: size || 14, life: 0.95, maxLife: 0.95 });
  }

  /* ===================================================================== eating */
  function eatOrb(s, o) {
    s.length += o.value;
    s.radius = radiusOf(s.length);
    if (s.isPlayer) {
      chain = chainTimer > 0 ? chain + 1 : 1;
      chainTimer = CFG.CHAIN_WINDOW;
      var mult = chainMult();
      var gain = Math.round(o.value * CFG.EAT_SCORE * mult);
      score += gain;
      if (s.length > maxLength) maxLength = s.length;
      s.eatFlash = 0.16;
      if (o.value >= 2.5 || mult > 1) addText(o.x, o.y - 8, '+' + gain + (mult > 1 ? ' ×' + mult : ''), o.color, o.value >= 2.5 ? 17 : 13);
      audio.eat(chain);
    }
  }

  function updateChain(dt) {
    if (chainTimer > 0) {
      chainTimer -= dt;
      if (chainTimer <= 0) { chainTimer = 0; chain = 0; }
    }
  }

  function updateOrbs(dt) {
    var live = allAlive();
    var nLive = live.length;
    for (var i = orbs.length - 1; i >= 0; i--) {
      var o = orbs[i];
      o.age += dt;
      if (o.vx !== 0 || o.vy !== 0) {
        o.x += o.vx * dt; o.y += o.vy * dt;
        var k = Math.exp(-dt * 3.4);
        o.vx *= k; o.vy *= k;
        if (Math.abs(o.vx) + Math.abs(o.vy) < 5) { o.vx = 0; o.vy = 0; }
        var dc = Math.hypot(o.x, o.y);
        if (dc > CFG.ARENA_R - 14) {
          var f = (CFG.ARENA_R - 14) / dc;
          o.x *= f; o.y *= f; o.vx = -o.vx * 0.4; o.vy = -o.vy * 0.4;
        }
      }
      var eaten = false;
      for (var j = 0; j < nLive; j++) {
        var s = live[j];
        var dx = s.x - o.x, dy = s.y - o.y;
        var d2 = dx * dx + dy * dy;
        var er = s.radius + o.r + 3;
        if (d2 < er * er) { eatOrb(s, o); eaten = true; break; }
        var mr = s.radius * 2.2 + 44 + o.r;
        if (d2 < mr * mr) {
          var d = Math.sqrt(d2) || 1;
          var pull = ((1 - d / mr) * 620 + 55) * dt;
          o.x += dx / d * pull; o.y += dy / d * pull;
          o.vx *= 0.9; o.vy *= 0.9;
        }
      }
      if (eaten) { orbs.splice(i, 1); continue; }
      if (o.kind !== 'core' && o.age > 45) orbs.splice(i, 1);
    }
  }

  function updateAmbient() {
    if (!ambientEnabled) return;
    var added = 0;
    while (orbs.length < CFG.AMBIENT_TARGET && added < 3) {
      spawnAmbientOrb();
      added++;
    }
  }

  function spawnGold(fixedX, fixedY) {
    if (fixedX !== undefined && fixedY !== undefined) {
      gold = { x: fixedX, y: fixedY, r: 9, age: 0, ttl: CFG.GOLD_TTL, value: CFG.GOLD_VALUE };
    } else {
      for (var tries = 0; tries < 60; tries++) {
        var a = rng() * TAU, rad = Math.sqrt(rng()) * CFG.ARENA_R * 0.82;
        var x = Math.cos(a) * rad, y = Math.sin(a) * rad;
        var ok = true;
        var live = allAlive();
        for (var i = 0; i < live.length; i++) {
          if (Math.hypot(live[i].x - x, live[i].y - y) < 230) { ok = false; break; }
        }
        if (!ok) continue;
        gold = { x: x, y: y, r: 9, age: 0, ttl: CFG.GOLD_TTL, value: CFG.GOLD_VALUE };
        break;
      }
      if (!gold) gold = { x: 0, y: 0, r: 9, age: 0, ttl: CFG.GOLD_TTL, value: CFG.GOLD_VALUE };
    }
    banner = { text: I18N[lang].goldBanner, sub: I18N[lang].goldSub, color: '#ffd24a', t: 0, dur: 2.0 };
    addRing(gold.x, gold.y, 12, 260, 0.6, '#ffd24a', 5);
    audio.goldSpawn();
  }

  function updateGold(dt, playing) {
    if (gold) {
      gold.age += dt;
      gold.ttl -= dt;
      var live = allAlive();
      var eatenBy = null;
      for (var i = 0; i < live.length; i++) {
        var s = live[i];
        var dx = s.x - gold.x, dy = s.y - gold.y;
        var d2 = dx * dx + dy * dy;
        var er = s.radius + gold.r + 5;
        if (d2 < er * er) { eatenBy = s; break; }
        var mr = s.radius * 2.4 + 54 + gold.r;
        if (d2 < mr * mr) {
          var d = Math.sqrt(d2) || 1;
          var pull = ((1 - d / mr) * 420 + 30) * dt;
          gold.x += dx / d * pull; gold.y += dy / d * pull;
        }
      }
      if (eatenBy) {
        var gx = gold.x, gy = gold.y;
        eatenBy.length += CFG.GOLD_VALUE;
        eatenBy.radius = radiusOf(eatenBy.length);
        if (eatenBy.isPlayer) {
          chain = chainTimer > 0 ? chain + 1 : 1;
          chainTimer = CFG.CHAIN_WINDOW;
          var mult = chainMult();
          var gain = CFG.GOLD_SCORE * mult;
          score += gain;
          if (eatenBy.length > maxLength) maxLength = eatenBy.length;
          eatenBy.eatFlash = 0.25;
          addText(gx, gy - 12, 'GOLD +' + gain + (mult > 1 ? ' ×' + mult : ''), '#ffd24a', 21);
          addRing(gx, gy, 14, 300, 0.5, '#ffd24a', 6);
          shake = Math.max(shake, 7);
          audio.gold();
        }
        for (var p = 0; p < 22; p++) {
          var pa = rng() * TAU, ps = 60 + rng() * 200;
          addParticle(gx, gy, Math.cos(pa) * ps, Math.sin(pa) * ps, 0.45 + rng() * 0.4, '#ffd24a', 2 + rng() * 3);
        }
        gold = null;
        goldTimer = CFG.GOLD_GAP_MIN + rng() * (CFG.GOLD_GAP_MAX - CFG.GOLD_GAP_MIN);
      } else if (gold.ttl <= 0) {
        gold = null;
        goldTimer = CFG.GOLD_GAP_MIN + rng() * (CFG.GOLD_GAP_MAX - CFG.GOLD_GAP_MIN);
      }
      if (gold) {
        var gd = Math.hypot(gold.x, gold.y);
        if (gd > CFG.ARENA_R - 24) { var f = (CFG.ARENA_R - 24) / gd; gold.x *= f; gold.y *= f; }
      }
    } else if (playing) {
      goldTimer -= dt;
      if (goldTimer <= 0) spawnGold();
    }
  }

  /* ===================================================================== collisions */
  function resolveCollisions() {
    if (ghostMode) return;
    var live = allAlive();
    var killed = [];
    var seen = {};
    function addDeath(s, killer, cause) {
      if (s.spawnImmune > 0 || seen[s.id]) return;
      if (s.isPlayer && invincibleMode) return;
      seen[s.id] = 1;
      killed.push({ snake: s, killer: killer || null, cause: cause });
    }
    for (var i = 0; i < live.length; i++) {
      var A = live[i];
      if (A.spawnImmune > 0) continue;
      var dc = Math.hypot(A.x, A.y);
      if (dc + A.radius * 0.35 > CFG.ARENA_R) { addDeath(A, null, 'wall'); continue; }
      var hr = A.radius * 0.8;
      for (var j = 0; j < live.length; j++) {
        if (i === j) continue;
        var B = live[j];
        var hd = Math.hypot(B.x - A.x, B.y - A.y);
        if (hd < (A.radius + B.radius) * 0.82) {
          addDeath(A, B, 'headon');
          addDeath(B, A, 'headon');
          continue;
        }
        var rsum = hr + B.radius * 0.84;
        if (A.x < B.minX - rsum || A.x > B.maxX + rsum || A.y < B.minY - rsum || A.y > B.maxY + rsum) continue;
        var rsum2 = rsum * rsum;
        var body = B.body;
        for (var k = 1; k < body.length; k++) {
          var p = body[k];
          var dx = p.x - A.x, dy = p.y - A.y;
          if (dx * dx + dy * dy < rsum2) { addDeath(A, B, 'body'); break; }
        }
      }
    }
    if (!killed.length) return;
    for (var d = 0; d < killed.length; d++) killSnake(killed[d].snake, killed[d].killer, killed[d].cause);
  }

  function explodeSnake(s) {
    var total = Math.max(8, s.length * CFG.BURST_RATIO);
    var n = Math.max(8, Math.min(90, Math.round(s.length * 0.55)));
    var per = total / n;
    var body = s.body && s.body.length ? s.body : [{ x: s.x, y: s.y }];
    for (var i = 0; i < n; i++) {
      var p = body[Math.floor(rng() * body.length)];
      var ang = rng() * TAU;
      var sp = 26 + rng() * 95;
      orbs.push({
        x: p.x + (rng() - 0.5) * s.radius * 1.6, y: p.y + (rng() - 0.5) * s.radius * 1.6,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        value: per, r: 3.2 + Math.min(3.2, per * 0.55), color: s.color, kind: 'burst', age: 0, ph: rng() * TAU
      });
    }
    var pc = Math.min(70, 20 + Math.round(s.length * 0.18));
    for (var j = 0; j < pc; j++) {
      var q = body[Math.floor(rng() * body.length)];
      var pa = rng() * TAU, ps = 50 + rng() * 230;
      addParticle(q.x, q.y, Math.cos(pa) * ps, Math.sin(pa) * ps, 0.45 + rng() * 0.55, j % 3 === 0 ? '#ffffff' : s.color, 2 + rng() * 3.5);
    }
    addRing(s.x, s.y, s.radius * 0.7, 330, 0.5, s.color, 6);
    addRing(s.x, s.y, s.radius * 1.4, 210, 0.7, '#ffffff', 3);
    if (player && player.alive && !s.isPlayer) {
      var pd = Math.hypot(player.x - s.x, player.y - s.y);
      if (pd < 900) shake = Math.max(shake, 6 + 10 * (1 - pd / 900));
    }
  }

  function killSnake(s, killer, cause) {
    if (!s.alive) return;
    s.alive = false;
    s.boosting = false;
    explodeSnake(s);
    if (s.isPlayer) {
      shake = 32;
      audio.death();
      if (state === 'playing') endRun(cause, killer);
      return;
    }
    if (state === 'playing' || state === 'start') {
      var dcKey = cause || 'other';
      if (deathLog.length > 60) deathLog.shift();
      deathLog.push({ t: +gameTime.toFixed(1), v: s.name, vl: Math.round(s.length), k: killer ? killer.name : '-', kl: killer ? Math.round(killer.length) : 0, c: dcKey });
      stats.aiDeaths[dcKey] = (stats.aiDeaths[dcKey] || 0) + 1;
      if (killer === player) stats.aiDeathsByPlayer++;
    }
    if ((state === 'playing' || state === 'start') && killer && killer !== s) {
      killer.kills++;
      if (killer.isPlayer && state === 'playing') {
        kills++;
        stats.playerKills++;
        score += CFG.KILL_BONUS;
        addText(s.x, s.y - s.radius - 16, I18N[lang].kill + ' +' + CFG.KILL_BONUS, '#ffd24a', 24);
        shake = Math.max(shake, 12);
        audio.kill();
      }
    }
    s.respawnT = CFG.RESPAWN_MIN + rng() * (CFG.RESPAWN_MAX - CFG.RESPAWN_MIN);
  }

  function updateRespawns(dt) {
    if (!respawnEnabled) return;
    for (var i = 0; i < ais.length; i++) {
      var a = ais[i];
      if (a.alive) continue;
      a.respawnT -= dt;
      if (a.respawnT <= 0) { spawnAI(a, i); stats.aiRespawns++; }
    }
  }

  /* ===================================================================== movement */
  function moveSnake(s, dt) {
    var spd = baseSpeedOf(s) * (s.boosting ? CFG.BOOST_MULT : 1);
    var maxTurn = turnRateOf(s) * (s.boosting ? 0.86 : 1) * dt;
    var diff = wrapAngle(s.targetAng - s.ang);
    if (diff > maxTurn) diff = maxTurn; else if (diff < -maxTurn) diff = -maxTurn;
    s.ang = wrapAngle(s.ang + diff);
    var dx = Math.cos(s.ang), dy = Math.sin(s.ang);
    s.x += dx * spd * dt; s.y += dy * spd * dt;
    s.vx = dx * spd; s.vy = dy * spd; s.speed = spd;
    s.traveled += spd * dt;
    var lp = s.pts[s.pts.length - 1];
    if (!lp) { s.pts.push({ x: s.x, y: s.y, d: s.traveled }); }
    else {
      var mdx = s.x - lp.x, mdy = s.y - lp.y;
      if (mdx * mdx + mdy * mdy > 2.25) s.pts.push({ x: s.x, y: s.y, d: s.traveled });
    }
    s.radius = radiusOf(s.length);
    var BL = bodyLenPx(s);
    while (s.pts.length > 2 && s.traveled - s.pts[0].d > BL + 40) s.pts.shift();
    if (s.spawnImmune > 0) s.spawnImmune = Math.max(0, s.spawnImmune - dt);
    if (s.eatFlash > 0) s.eatFlash = Math.max(0, s.eatFlash - dt);

    // Boost: burn length, drop orbs behind the tail
    if (s.boosting) {
      if (s.length <= CFG.BOOST_MIN) {
        s.boosting = false;
      } else {
        var drain = Math.min(CFG.BOOST_DRAIN * dt, s.length - CFG.BOOST_MIN);
        s.length -= drain;
        s.boostDropAcc += drain;
        s.radius = radiusOf(s.length);
        if (s.boostDropAcc >= CFG.BOOST_DROP_CHUNK) {
          s.boostDropAcc -= CFG.BOOST_DROP_CHUNK;
          BL = bodyLenPx(s);
          var tail = s.pts[0] || { x: s.x, y: s.y };
          for (var i = 0; i < s.pts.length; i++) {
            if (s.traveled - s.pts[i].d <= BL) { tail = s.pts[i]; break; }
          }
          var oa = s.ang + Math.PI + (rng() - 0.5) * 1.1;
          var osp = 24 + rng() * 46;
          orbs.push({
            x: tail.x + (rng() - 0.5) * 8, y: tail.y + (rng() - 0.5) * 8,
            vx: Math.cos(oa) * osp, vy: Math.sin(oa) * osp,
            value: CFG.BOOST_DROP_CHUNK, r: 3.4, color: s.color, kind: 'drop', age: 0, ph: rng() * TAU
          });
        }
      }
    }
  }

  function buildBody(s) {
    var pts = s.pts;
    var r = s.radius;
    var BL = bodyLenPx(s);
    var spacing = Math.max(4, r * 0.7);
    var maxN = Math.max(1, Math.floor(BL / spacing));
    var body = [{ x: s.x, y: s.y }];
    var ax = s.x, ay = s.y, acc = 0, target = spacing;
    var i = pts.length - 1;
    while (body.length <= maxN && i >= 0) {
      var bx = pts[i].x, by = pts[i].y;
      var dx = bx - ax, dy = by - ay;
      var seg = Math.sqrt(dx * dx + dy * dy);
      if (seg > 1e-6 && acc + seg >= target) {
        var t = (target - acc) / seg;
        ax += dx * t; ay += dy * t;
        body.push({ x: ax, y: ay });
        acc = target;
        target += spacing;
        continue;
      }
      acc += seg;
      ax = bx; ay = by;
      i--;
    }
    if (body.length <= maxN) {
      var last = body[body.length - 1];
      while (body.length <= maxN) body.push({ x: last.x, y: last.y });
    }
    s.body = body;
    // drawing polyline (head -> tail, exact body length)
    var poly = [{ x: s.x, y: s.y }];
    var px = s.x, py = s.y, pacc = 0;
    for (var k = pts.length - 1; k >= 0; k--) {
      var qx = pts[k].x, qy = pts[k].y;
      var ddx = qx - px, ddy = qy - py;
      var dseg = Math.sqrt(ddx * ddx + ddy * ddy);
      if (pacc + dseg >= BL) {
        var tt = (BL - pacc) / (dseg || 1);
        poly.push({ x: px + ddx * tt, y: py + ddy * tt });
        break;
      }
      pacc += dseg;
      poly.push({ x: qx, y: qy });
      px = qx; py = qy;
    }
    s.poly = poly;
    // AABB over body samples
    var minX = body[0].x, maxX = body[0].x, minY = body[0].y, maxY = body[0].y;
    for (var m = 1; m < body.length; m++) {
      var b = body[m];
      if (b.x < minX) minX = b.x; else if (b.x > maxX) maxX = b.x;
      if (b.y < minY) minY = b.y; else if (b.y > maxY) maxY = b.y;
    }
    s.minX = minX; s.maxX = maxX; s.minY = minY; s.maxY = maxY;
  }

  /* ===================================================================== AI brain */
  function dangerGrid(a) {
    var cs = 100;
    var g = {};
    function add(x, y, r) {
      var cx = Math.floor(x / cs), cy = Math.floor(y / cs);
      var key = cx * 10000 + cy;
      var arr = g[key];
      if (!arr) { arr = g[key] = []; }
      arr.push({ x: x, y: y, r: r });
    }
    var live = allAlive();
    for (var i = 0; i < live.length; i++) {
      var B = live[i];
      if (B === a) continue;
      var reach = 760;
      if (a.x < B.minX - reach || a.x > B.maxX + reach || a.y < B.minY - reach || a.y > B.maxY + reach) continue;
      var body = B.body, br = B.radius * 0.86;
      for (var k = 0; k < body.length; k += 2) add(body[k].x, body[k].y, br);
      // predicted head positions: head-on / T-bone avoidance
      var hs = B.speed || baseSpeedOf(B);
      var ex = Math.cos(B.ang), ey = Math.sin(B.ang);
      for (var t = 1; t <= 3; t++) {
        add(B.x + ex * hs * 0.14 * t, B.y + ey * hs * 0.14 * t, B.radius * 0.9 + 4);
      }
    }
    return { g: g, cs: cs };
  }

  function gridClear(grid, x, y) {
    var cs = grid.cs, g = grid.g;
    var cx = Math.floor(x / cs), cy = Math.floor(y / cs);
    var min = 1e9;
    for (var ix = cx - 1; ix <= cx + 1; ix++) {
      for (var iy = cy - 1; iy <= cy + 1; iy++) {
        var arr = g[ix * 10000 + iy];
        if (!arr) continue;
        for (var j = 0; j < arr.length; j++) {
          var c = arr[j];
          var dx = x - c.x, dy = y - c.y;
          var d = Math.sqrt(dx * dx + dy * dy) - c.r;
          if (d < min) min = d;
        }
      }
    }
    return min;
  }

  // Simulate turning toward heading h (respecting the turn-rate limit) for ~0.63s
  // and report whether that curved path hits a wall or another snake.
  function candidateClear(a, h, grid, r) {
    var ang = a.ang, x = a.x, y = a.y;
    var tr = turnRateOf(a) * (a.boosting ? 0.86 : 1);
    var spd = baseSpeedOf(a) * (a.boosting ? CFG.BOOST_MULT : 1);
    var stepT = 0.07, steps = 9;
    var minClear = 1e9, blocked = false;
    for (var s = 0; s < steps; s++) {
      var diff = wrapAngle(h - ang);
      var mt = tr * stepT;
      ang = wrapAngle(ang + (diff > mt ? mt : diff < -mt ? -mt : diff));
      x += Math.cos(ang) * spd * stepT;
      y += Math.sin(ang) * spd * stepT;
      var wc = CFG.ARENA_R - Math.hypot(x, y) - r;
      if (wc < 0) blocked = true;
      if (wc < minClear) minClear = wc;
      var gc = gridClear(grid, x, y) - r * 0.85;
      if (gc < 0) blocked = true;
      if (gc < minClear) minClear = gc;
    }
    return { blocked: blocked, clear: Math.min(minClear, 200) };
  }

  function aiThink(a, dt) {
    var ai = a.ai;
    if (!ai || ai.frozen) return;
    ai.thinkT -= dt;
    if (ai.thinkT > 0) return;
    ai.thinkT = 0.065;

    var r = a.radius;
    var speed = baseSpeedOf(a);
    var live = allAlive();

    // 1. prey / threat scan
    var prey = null, preyD = 1e9, threat = null, threatD = 1e9;
    for (var i = 0; i < live.length; i++) {
      var b = live[i];
      if (b === a) continue;
      var dx = b.x - a.x, dy = b.y - a.y;
      var d = Math.hypot(dx, dy);
      if (d > 540) continue;
      if (b.length < a.length * 0.94) {
        if (d < preyD) { preyD = d; prey = b; }
      } else if (b.length > a.length * 1.08) {
        if (d < threatD) { threatD = d; threat = b; }
      }
    }

    var desired = a.ang;
    var wantBoost = false;
    var kind = 'wander';

    // 2. flee a bigger snake bearing down on us
    var fleeing = false;
    if (threat && threatD < 235) {
      var tdir = Math.atan2(a.y - threat.y, a.x - threat.x);
      var towardMe = Math.cos(threat.ang) * Math.cos(tdir) + Math.sin(threat.ang) * Math.sin(tdir);
      if (towardMe > 0.15 || threatD < 130) {
        var side = wrapAngle(tdir - threat.ang) >= 0 ? 0.5 : -0.5;
        desired = tdir + side;
        kind = 'flee';
        fleeing = true;
        if (threatD < 170 && a.length > 40 && ai.aggression > 0.45) wantBoost = true;
      }
    }

    // 3. hunt: cut across the prey's nose (players weighted heavier)
    if (!fleeing && prey && preyD < (prey.isPlayer ? 430 : 390) && ai.aggression > 0.35) {
      var pSpeed = baseSpeedOf(prey) * (prey.boosting ? CFG.BOOST_MULT : 1);
      var lead = clamp(preyD / (speed * 1.15), 0.1, 1.05);
      var tx = prey.x + Math.cos(prey.ang) * pSpeed * lead * 1.08;
      var ty = prey.y + Math.sin(prey.ang) * pSpeed * lead * 1.08;
      desired = Math.atan2(ty - a.y, tx - a.x);
      kind = 'prey';
      if (preyD < (prey.isPlayer ? 360 : 320) && preyD > r + prey.radius * 2 && a.length > 44 && ai.aggression > 0.5) {
        wantBoost = true;
      }
    }

    // 4. otherwise: food (burst orbs & golden orb are extra tempting) or wander
    if (!fleeing && kind === 'wander') {
      var FOOD_R = 480;
      var best = null, bestVal = 0;
      var goldD = 1e9;
      for (var o = 0; o < orbs.length; o++) {
        var ob = orbs[o];
        var odx = ob.x - a.x, ody = ob.y - a.y;
        if (odx > FOOD_R || odx < -FOOD_R || ody > FOOD_R || ody < -FOOD_R) continue;
        var od2 = odx * odx + ody * ody;
        if (od2 > FOOD_R * FOOD_R) continue;
        var od = Math.sqrt(od2);
        var val = (ob.kind === 'burst' ? ob.value * 1.7 : ob.value) / (od + 70);
        if (ob.kind === 'drop') val *= 0.6;
        if (val > bestVal) { bestVal = val; best = ob; }
      }
      if (gold) {
        goldD = Math.hypot(gold.x - a.x, gold.y - a.y);
        if (goldD < 430) {
          var gv = 34 / (goldD + 70);
          if (gv > bestVal) { bestVal = gv; best = gold; }
        }
      }
      if (best) {
        desired = Math.atan2(best.y - a.y, best.x - a.x);
        kind = 'food';
        if (best === gold && goldD > 150 && a.length > 55 && ai.aggression > 0.5) wantBoost = true;
      } else {
        ai.wanderT -= 0.05;
        if (ai.wanderT <= 0) {
          ai.wanderT = 0.9 + rng() * 1.6;
          ai.wanderAng = a.ang + (rng() - 0.5) * 1.8;
        }
        desired = ai.wanderAng;
        if (Math.hypot(a.x, a.y) > CFG.ARENA_R * 0.72) desired = Math.atan2(-a.y, -a.x) + (rng() - 0.5) * 0.5;
      }
    }

    // 5. avoidance: pick the reachable heading closest to desired that stays clear
    var grid = dangerGrid(a);
    var offs = [-1.15, -0.75, -0.38, 0, 0.38, 0.75, 1.15];
    var bestOff = 0, bestCost = 1e9, bestBlocked = true;
    for (var ci = 0; ci < offs.length; ci++) {
      var off = offs[ci];
      var h = a.ang + off;
      var dg = candidateClear(a, h, grid, r);
      var cost = Math.abs(wrapAngle(h - desired));
      if (dg.blocked) cost += 1000 - dg.clear * 0.7;
      else if (dg.clear < 34) cost += (34 - dg.clear) * 0.22;
      if (cost < bestCost) { bestCost = cost; bestOff = off; bestBlocked = dg.blocked; }
    }
    a.targetAng = wrapAngle(a.ang + bestOff);
    ai.targetKind = kind;

    // 6. boost management — boosting is faster but turns worse, so only on a clear line
    var clearAhead = !bestBlocked;
    if (clearAhead && wantBoost && a.length > CFG.BOOST_MIN + 6 && gameTime >= ai.boostReadyAt) {
      var aggr = ai.aggression;
      ai.boostUntil = gameTime + 0.65 + 0.35 * aggr;
      ai.boostReadyAt = gameTime + (1.5 + rng() * 1.5 - aggr * 0.55) * (prey && prey.isPlayer ? 0.78 : 1);
    }
    a.boosting = clearAhead && gameTime < ai.boostUntil && a.length > CFG.BOOST_MIN + 4;
    if (!clearAhead) ai.boostUntil = Math.min(ai.boostUntil, gameTime);
  }

  /* ===================================================================== player input */
  function updatePlayerInput(dt) {
    if (!player || !player.alive) return;
    if (manualInput) {
      player.boosting = manualBoost && player.length > CFG.BOOST_MIN;
      return;
    }
    var target = player.targetAng;
    if (input.joyActive) {
      var jdx = input.joyX - input.joyOx, jdy = input.joyY - input.joyOy;
      if (jdx * jdx + jdy * jdy > 100) target = Math.atan2(jdy, jdx);
    } else if (input.keysX || input.keysY) {
      target = Math.atan2(input.keysY, input.keysX);
    } else if (input.hasMouse) {
      var hsx = W / 2 + (player.x - cam.x) * cam.zoom;
      var hsy = H / 2 + (player.y - cam.y) * cam.zoom;
      var mdx = input.mx - hsx, mdy = input.my - hsy;
      if (mdx * mdx + mdy * mdy > 36) target = Math.atan2(mdy, mdx);
    }
    player.targetAng = target;
    var want = input.mouseDown || input.boostKey || input.boostBtn || input.boostIds.length > 0;
    player.boosting = want && player.length > CFG.BOOST_MIN;
  }

  /* ===================================================================== rank & camera */
  function leaderboard() {
    var live = allAlive();
    live.sort(function (a, b) { return b.length - a.length || a.id - b.id; });
    var out = [];
    for (var i = 0; i < live.length; i++) {
      out.push({ rank: i + 1, id: live[i].id, name: live[i].name, length: Math.floor(live[i].length), isPlayer: !!live[i].isPlayer, color: live[i].color });
    }
    return out;
  }

  function updateRank() {
    var lb = leaderboard();
    var r = 1;
    for (var i = 0; i < lb.length; i++) if (lb[i].isPlayer) { r = lb[i].rank; break; }
    rank = r;
    if (r < bestRank) bestRank = r;
    if (r === 1 && !wasLeader) {
      wasLeader = true;
      if (state === 'playing') {
        banner = { text: I18N[lang].leaderBanner, sub: I18N[lang].leaderSub, color: '#ffd24a', t: 0, dur: 2.2 };
        audio.rankUp();
      }
    } else if (r > 1) {
      wasLeader = false;
    }
  }

  function updateCamera(dt) {
    var tx, ty, tz;
    if (state === 'playing' || state === 'paused' || state === 'over') {
      tx = player.x; ty = player.y; tz = zoomFor(player.radius);
    } else {
      var live = allAlive();
      var lead = null;
      for (var i = 0; i < live.length; i++) if (!lead || live[i].length > lead.length) lead = live[i];
      if (lead) { tx = lead.x; ty = lead.y; tz = zoomFor(lead.radius) * 0.9; }
      else { tx = 0; ty = 0; tz = 0.72; }
    }
    var k = 1 - Math.exp(-dt * 8);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    cam.zoom += (tz - cam.zoom) * (1 - Math.exp(-dt * 2.2));
  }

  function updateFx(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      var k = Math.exp(-dt * 2.4);
      p.vx *= k; p.vy *= k;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (var j = rings.length - 1; j >= 0; j--) {
      var rg = rings[j];
      rg.r += rg.vr * dt;
      rg.life -= dt;
      if (rg.life <= 0) rings.splice(j, 1);
    }
    for (var t = texts.length - 1; t >= 0; t--) {
      var tx = texts[t];
      tx.y -= 26 * dt;
      tx.life -= dt;
      if (tx.life <= 0) texts.splice(t, 1);
    }
    if (banner) {
      banner.t += dt;
      if (banner.t >= banner.dur) banner = null;
    }
    if (shake > 0) {
      shake *= Math.exp(-dt * 7);
      if (shake < 0.4) shake = 0;
    }
  }

  /* ===================================================================== simulation step */
  function step(dt) {
    if (state !== 'playing' && state !== 'start') return;
    var playing = state === 'playing';
    gameTime += dt;

    if (playing) {
      updatePlayerInput(dt);
      if (player.boosting && !prevPlayerBoost) audio.boost();
      prevPlayerBoost = player.boosting;
    }
    for (var i = 0; i < ais.length; i++) if (ais[i].alive) aiThink(ais[i], dt);

    var live = allAlive();
    for (var j = 0; j < live.length; j++) moveSnake(live[j], dt);
    for (var k = 0; k < live.length; k++) buildBody(live[k]);

    resolveCollisions();
    if (state !== 'playing' && state !== 'start') return;

    updateOrbs(dt);
    if (playing) {
      updateGold(dt, true);
      updateChain(dt);
      updateRank();
      intensityT -= dt;
      if (intensityT <= 0) {
        intensityT = 0.7;
        audio.setIntensity(clamp((player.length - 14) / 220 + (rank === 1 ? 0.55 : 0), 0, 1));
      }
    }
    updateRespawns(dt);
    updateFx(dt);
    updateCamera(dt);
    updateAmbient();
  }

  /* ===================================================================== rendering */
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function strokePoly(poly) {
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (var i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.stroke();
  }

  function drawWall(tSec) {
    var R = CFG.ARENA_R;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,59,92,0.20)';
    ctx.lineWidth = 36;
    ctx.beginPath(); ctx.arc(0, 0, R + 15, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,60,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
    // animated lightning arcs
    var N = 46;
    ctx.strokeStyle = 'rgba(255,215,110,0.9)';
    ctx.lineWidth = 2.6;
    for (var k = 0; k < N; k++) {
      var seed = k * 12.9898;
      var flick = Math.sin(tSec * (6 + (k % 5)) + seed * 3.7);
      if (flick < -0.15) continue;
      var a0 = (k / N) * TAU + Math.sin(tSec * 0.7 + k) * 0.02;
      var span = (TAU / N) * 1.15;
      var steps = 4;
      ctx.beginPath();
      for (var j = 0; j <= steps; j++) {
        var a = a0 + span * (j / steps);
        var jitter = (Math.sin(seed + j * 3.1 + Math.floor(tSec * 12 + k) * 1.7) * 0.5 + 0.5) * 26 - 8;
        var rj = R - jitter;
        var x = Math.cos(a) * rj, y = Math.sin(a) * rj;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,80,110,' + (0.24 + 0.14 * Math.sin(tSec * 5)).toFixed(3) + ')';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 22]);
    ctx.beginPath(); ctx.arc(0, 0, R - 46, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawOrbs(tSec, vx0, vy0, vx1, vy1) {
    for (var i = 0; i < orbs.length; i++) {
      var o = orbs[i];
      if (o.x < vx0 || o.x > vx1 || o.y < vy0 || o.y > vy1) continue;
      var pulse = 1 + 0.12 * Math.sin(tSec * 4 + o.ph);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = o.color;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2.4 * pulse, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * pulse, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.36, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGold(tSec) {
    if (!gold) return;
    var g = gold;
    ctx.save();
    var pulse = 1 + 0.12 * Math.sin(tSec * 6);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath(); ctx.arc(g.x, g.y, 36 * pulse, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r * pulse, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff7c2';
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r * 0.5, 0, TAU); ctx.fill();
    ctx.translate(g.x, g.y);
    ctx.rotate(tSec * 2.2);
    ctx.strokeStyle = '#fff3a8';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-g.r * 1.6, -g.r * 1.6, g.r * 3.2, g.r * 3.2);
    ctx.rotate(-tSec * 2.2);
    ctx.translate(-g.x, -g.y);
    var frac = Math.max(0, Math.min(1, g.ttl / CFG.GOLD_TTL));
    ctx.strokeStyle = 'rgba(255,210,74,0.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r + 13, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
    ctx.restore();
  }

  function drawRings() {
    for (var i = 0; i < rings.length; i++) {
      var rg = rings[i];
      var a = Math.max(0, rg.life / rg.maxLife);
      ctx.globalAlpha = a * 0.8;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.width * a + 1;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawSnake(s, tSec) {
    var poly = s.poly;
    if (!poly || poly.length < 2) return;
    var r = s.radius;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = hexA(s.color, 0.16);
    ctx.lineWidth = r * 2 + Math.max(8, r * 0.9);
    strokePoly(poly);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = r * 2;
    strokePoly(poly);
    ctx.strokeStyle = hexA(s.color2, 0.5);
    ctx.lineWidth = r * 1.05;
    strokePoly(poly);
    // head
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 1.06, 0, TAU); ctx.fill();
    ctx.strokeStyle = hexA(s.color2, 0.9);
    ctx.lineWidth = Math.max(1.5, r * 0.16);
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 1.06, 0, TAU); ctx.stroke();
    // eyes
    var ex = Math.cos(s.ang), ey = Math.sin(s.ang);
    var px = -ey, py = ex;
    var eyeF = r * 0.42, eyeS = r * 0.46, eyeR = Math.max(2.1, r * 0.3);
    for (var side = -1; side <= 1; side += 2) {
      var cx = s.x + ex * eyeF + px * side * eyeS;
      var cy = s.y + ey * eyeF + py * side * eyeS;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, eyeR, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0a0a2a';
      ctx.beginPath(); ctx.arc(cx + ex * eyeR * 0.4, cy + ey * eyeR * 0.4, eyeR * 0.55, 0, TAU); ctx.fill();
    }
    // spawn immunity aura
    if (s.spawnImmune > 0) {
      ctx.strokeStyle = hexA('#ffffff', 0.22 + 0.34 * Math.abs(Math.sin(tSec * 14)));
      ctx.lineWidth = Math.max(2, r * 0.2);
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 1.9, 0, TAU); ctx.stroke();
    }
    // boost flare behind the head
    if (s.boosting) {
      ctx.fillStyle = hexA('#ffd24a', 0.32 + 0.2 * Math.sin(tSec * 30));
      ctx.beginPath(); ctx.arc(s.x - ex * r * 1.7, s.y - ey * r * 1.7, r * 0.95, 0, TAU); ctx.fill();
    }
    // name tag
    if (!s.isPlayer) {
      var fs = 12 / cam.zoom;
      ctx.font = '800 ' + fs + 'px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = hexA(s.color, 0.6);
      ctx.fillText(s.name, s.x, s.y - r - 8 / cam.zoom);
    }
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
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (var i = 0; i < texts.length; i++) {
      var tx = texts[i];
      var a = Math.min(1, tx.life / tx.maxLife * 2.2);
      ctx.globalAlpha = a;
      ctx.font = '900 ' + (tx.size / cam.zoom) + 'px ui-sans-serif, system-ui, sans-serif';
      ctx.lineWidth = 4 / cam.zoom;
      ctx.strokeStyle = 'rgba(4,4,20,0.8)';
      ctx.strokeText(tx.text, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawWorld(tSec) {
    var zoom = cam.zoom;
    var vx0 = cam.x - W / 2 / zoom - 40, vx1 = cam.x + W / 2 / zoom + 40;
    var vy0 = cam.y - H / 2 / zoom - 40, vy1 = cam.y + H / 2 / zoom + 40;

    // arena floor + grid clipped to the circle
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, CFG.ARENA_R, 0, TAU); ctx.clip();
    ctx.fillStyle = '#070428';
    ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    ctx.strokeStyle = 'rgba(110,140,255,0.075)';
    ctx.lineWidth = 1.5 / zoom;
    var G = 140;
    ctx.beginPath();
    var gx0 = Math.floor(vx0 / G) * G;
    for (var x = gx0; x <= vx1; x += G) { ctx.moveTo(x, vy0); ctx.lineTo(x, vy1); }
    var gy0 = Math.floor(vy0 / G) * G;
    for (var y = gy0; y <= vy1; y += G) { ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(95,243,255,0.055)';
    ctx.lineWidth = 2 / zoom;
    ctx.beginPath();
    for (var rrr = 350; rrr < CFG.ARENA_R; rrr += 350) { ctx.moveTo(rrr, 0); ctx.arc(0, 0, rrr, 0, TAU); }
    ctx.stroke();
    // subtle center emblem
    ctx.strokeStyle = 'rgba(179,155,255,0.12)';
    ctx.lineWidth = 4 / zoom;
    ctx.beginPath(); ctx.arc(0, 0, 80, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.stroke();
    ctx.restore();

    drawWall(tSec);
    drawRings();
    drawOrbs(tSec, vx0, vy0, vx1, vy1);
    drawGold(tSec);

    var live = allAlive();
    for (var i = 0; i < live.length; i++) {
      var s = live[i];
      if (s.maxX < vx0 || s.minX > vx1 || s.maxY < vy0 || s.minY > vy1) continue;
      drawSnake(s, tSec);
    }
    drawParticles();
    drawTexts();
  }

  function drawVignette() {
    if (!player || !player.alive || state !== 'playing') return;
    var dc = Math.hypot(player.x, player.y);
    var danger = (dc - (CFG.ARENA_R - 240)) / 240;
    if (danger <= 0) return;
    danger = Math.min(1, danger);
    var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.26, W / 2, H / 2, H * 0.62);
    g.addColorStop(0, 'rgba(255,40,80,0)');
    g.addColorStop(1, 'rgba(255,40,80,' + (0.45 * danger).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawHud(tSec) {
    if (!player) return;
    var L = I18N[lang];
    ctx.save();
    ctx.textBaseline = 'alphabetic';

    // ---- score panel (top-left)
    rr(12, 10, 216, 100, 16);
    ctx.fillStyle = 'rgba(8,12,36,0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4d8';
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('SCORE', 26, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(fmt(score), 26, 62);
    ctx.fillStyle = '#8ea4d8';
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('LENGTH', 142, 30);
    ctx.fillStyle = '#5ff3ff';
    ctx.font = '900 22px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(fmt(Math.floor(player.length)), 142, 56);
    ctx.fillStyle = '#7f8fb8';
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('BEST ' + fmt(save.bestScore), 26, 86);
    if (chain > 0) {
      var mult = chainMult();
      ctx.fillStyle = mult > 1 ? '#ffd24a' : '#cfd9f5';
      ctx.font = '900 12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('×' + mult + ' ' + L.chain, 142, 86);
      ctx.fillStyle = 'rgba(120,140,200,0.25)';
      ctx.fillRect(142, 92, 72, 4);
      ctx.fillStyle = '#ffd24a';
      ctx.fillRect(142, 92, 72 * clamp(chainTimer / CFG.CHAIN_WINDOW, 0, 1), 4);
    }

    // ---- TOP 5 leaderboard (top-right, below the icon buttons)
    var lb = leaderboard().slice(0, 5);
    var pxx = 540 - 12 - 164, pyy = 58, pww = 164;
    var phh = 32 + lb.length * 22 + 6;
    rr(pxx, pyy, pww, phh, 14);
    ctx.fillStyle = 'rgba(8,12,36,0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#8ea4d8';
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TOP 5', pxx + 12, pyy + 20);
    ctx.textAlign = 'right';
    ctx.fillText('LEN', pxx + pww - 12, pyy + 20);
    for (var i = 0; i < lb.length; i++) {
      var e = lb[i];
      var ry = pyy + 40 + i * 22;
      if (e.isPlayer) {
        rr(pxx + 6, ry - 15, pww - 12, 20, 6);
        ctx.fillStyle = 'rgba(95,243,255,0.16)';
        ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.font = '900 11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = i === 0 ? '#ffd24a' : (i === 1 ? '#d8e4ff' : (i === 2 ? '#ffa25c' : '#8ea4d8'));
      ctx.fillText(String(e.rank), pxx + 12, ry);
      ctx.fillStyle = e.isPlayer ? '#5ff3ff' : '#dbe4ff';
      ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
      var nm = e.name.length > 8 ? e.name.slice(0, 8) : e.name;
      ctx.fillText(nm, pxx + 26, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = e.isPlayer ? '#5ff3ff' : '#cfd9f5';
      ctx.font = '900 11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(fmt(e.length), pxx + pww - 12, ry);
    }

    // ---- rank + boost (bottom-left)
    var bx = 12, by = H - 12 - 72, bw = 232, bh = 72;
    rr(bx, by, bw, bh, 14);
    ctx.fillStyle = 'rgba(8,12,36,0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4d8';
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('RANK', bx + 14, by + 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('#' + rank + ' / ' + Math.max(1, allAlive().length), bx + 14, by + 54);
    ctx.fillStyle = player.boosting ? '#ffd24a' : '#8ea4d8';
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('BOOST', bx + 122, by + 24);
    var fuel = clamp((player.length - CFG.BOOST_MIN) / 40, 0, 1);
    rr(bx + 122, by + 34, 96, 11, 5.5);
    ctx.fillStyle = 'rgba(120,140,200,0.22)';
    ctx.fill();
    if (fuel > 0) {
      rr(bx + 122, by + 34, Math.max(8, 96 * fuel), 11, 5.5);
      ctx.fillStyle = player.boosting ? '#ffd24a' : '#ff5fe0';
      ctx.fill();
    }
    ctx.fillStyle = '#7f8fb8';
    ctx.font = '800 9px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('SPACE / CLICK', bx + 122, by + 60);

    // ---- minimap (bottom-right)
    var mc = { x: W - 54, y: H - 54, r: 42 };
    ctx.beginPath(); ctx.arc(mc.x, mc.y, mc.r, 0, TAU);
    ctx.fillStyle = 'rgba(6,10,30,0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,255,0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    var mapR = mc.r - 6;
    ctx.beginPath(); ctx.arc(mc.x, mc.y, mapR, 0, TAU);
    ctx.strokeStyle = 'rgba(255,90,110,0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // view window
    var vw = W / 2 / cam.zoom, vh = H / 2 / cam.zoom;
    var vx = mc.x + (cam.x - vw) / CFG.ARENA_R * mapR, vy = mc.y + (cam.y - vh) / CFG.ARENA_R * mapR;
    ctx.strokeStyle = 'rgba(200,220,255,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(vx, vy, (vw * 2) / CFG.ARENA_R * mapR, (vh * 2) / CFG.ARENA_R * mapR);
    if (gold) {
      var gmx = mc.x + gold.x / CFG.ARENA_R * mapR, gmy = mc.y + gold.y / CFG.ARENA_R * mapR;
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath(); ctx.arc(gmx, gmy, 2.6 + 1.2 * Math.sin(tSec * 8), 0, TAU); ctx.fill();
    }
    var live2 = allAlive();
    for (var m = 0; m < live2.length; m++) {
      var sm = live2[m];
      var mx = mc.x + sm.x / CFG.ARENA_R * mapR, my = mc.y + sm.y / CFG.ARENA_R * mapR;
      ctx.fillStyle = sm.color;
      ctx.beginPath(); ctx.arc(mx, my, sm.isPlayer ? 3.4 : 2, 0, TAU); ctx.fill();
      if (sm.isPlayer) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(mx, my, 5.2, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBanner() {
    if (!banner) return;
    var b = banner;
    var k = b.t / b.dur;
    var a = k < 0.14 ? k / 0.14 : (k > 0.78 ? Math.max(0, (1 - k) / 0.22) : 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '900 34px ui-sans-serif, system-ui, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(4,4,20,0.85)';
    ctx.strokeText(b.text, W / 2, 246);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, W / 2, 246);
    if (b.sub) {
      ctx.font = '800 15px ui-sans-serif, system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(b.sub, W / 2, 274);
      ctx.fillStyle = '#e6edff';
      ctx.fillText(b.sub, W / 2, 274);
    }
    ctx.restore();
  }

  function drawJoystick() {
    if (!input.joyActive || state !== 'playing') return;
    ctx.save();
    ctx.strokeStyle = 'rgba(150,200,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.joyOx, input.joyOy, 46, 0, TAU); ctx.stroke();
    var dx = input.joyX - input.joyOx, dy = input.joyY - input.joyOy;
    var d = Math.hypot(dx, dy);
    if (d > 46) { dx = dx / d * 46; dy = dy / d * 46; }
    ctx.fillStyle = 'rgba(95,243,255,0.42)';
    ctx.beginPath(); ctx.arc(input.joyOx + dx, input.joyOy + dy, 20, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(220,250,255,0.8)';
    ctx.stroke();
    ctx.restore();
  }

  function render(tSec) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#03020f';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    var ox = 0, oy = 0;
    if (shake > 0) {
      ox = Math.sin(tSec * 137.3) * shake * 0.6;
      oy = Math.cos(tSec * 113.7) * shake * 0.6;
    }
    ctx.translate(W / 2 + ox, H / 2 + oy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    drawWorld(tSec);
    ctx.restore();

    if (state !== 'start') {
      drawVignette();
      drawHud(tSec);
    }
    drawBanner();
    drawJoystick();
  }

  /* ===================================================================== audio + DOM screens */
  var audio = new window.SnakeAudio();
  audio.setMuted(!!save.muted);

  function refreshDom() {
    var L = I18N[lang];
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (L[key] !== undefined) nodes[i].textContent = L[key];
    }
    document.title = L.pageTitle;
    document.documentElement.lang = lang;
    $('btn-lang').textContent = L.langLabel;
    $('btn-lang').setAttribute('aria-label', L.ariaLang);
    $('btn-pause').setAttribute('aria-label', L.ariaPause);
    $('btn-mute').setAttribute('aria-label', save.muted ? L.ariaUnmute : L.ariaMute);
    $('btn-boost').setAttribute('aria-label', L.ariaBoost);
    $('start-best-score').textContent = fmt(save.bestScore);
    $('start-best-length').textContent = fmt(save.bestLength);
    $('over-best-score').textContent = fmt(save.bestScore);
    $('over-best-length').textContent = fmt(save.bestLength);
    $('btn-mute').setAttribute('aria-pressed', save.muted ? 'true' : 'false');
  }

  function showScreen(name) {
    var names = ['start', 'pause', 'over'];
    for (var i = 0; i < names.length; i++) {
      var el = $('screen-' + names[i]);
      if (el) el.classList.toggle('hidden', names[i] !== name);
    }
    document.body.dataset.state = state;
    $('btn-pause').classList.toggle('is-paused', state === 'paused');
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

  function startRun() {
    audio.init();
    audio.resume();
    state = 'playing';
    resetWorld(true);
    updateRank();
    showScreen(null);
    audio.click();
    audio.start();
    audio.startMusic();
    refreshDom();
  }

  function toMenu() {
    audio.stopMusic();
    state = 'start';
    resetWorld(false);
    showScreen('start');
    refreshDom();
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    if (player) player.boosting = false;
    input.mouseDown = false; input.boostKey = false; input.boostBtn = false; input.boostIds.length = 0;
    input.joyActive = false; input.joyId = null;
    audio.stopMusic();
    showScreen('pause');
  }

  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    showScreen(null);
    audio.startMusic();
  }

  function endRun(cause, killer) {
    state = 'over';
    lastDeath = {
      cause: cause || 'unknown', killer: killer ? killer.name : null,
      killerDist: killer ? Math.round(Math.hypot(killer.x - player.x, killer.y - player.y)) : null,
      time: +gameTime.toFixed(2), x: Math.round(player.x), y: Math.round(player.y),
      length: Math.round(player.length), rank: rank
    };
    player.boosting = false;
    audio.stopMusic();
    audio.gameOver();

    var fs = Math.round(score);
    var fl = Math.floor(maxLength);
    var isBest = fs > save.bestScore;
    save.runs = (save.runs || 0) + 1;
    if (fs > save.bestScore) save.bestScore = fs;
    if (fl > save.bestLength) save.bestLength = fl;
    save.totalKills = (save.totalKills || 0) + kills;
    if (bestRank < (save.bestRank || 99)) save.bestRank = bestRank;
    persist();

    $('final-score').textContent = fmt(fs);
    $('final-length').textContent = fmt(fl);
    $('final-kills').textContent = String(kills);
    $('final-rank').textContent = '#' + (bestRank < 99 ? bestRank : rank);
    $('final-alive').textContent = String(allAlive().length);
    refreshDom();
    $('new-best').classList.toggle('hidden', !isBest);
    showScreen('over');
    if (isBest) audio.newBest();
  }

  /* ===================================================================== input wiring */
  function toCanvas(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / (rect.width || 1) * W,
      y: (e.clientY - rect.top) / (rect.height || 1) * H
    };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (state !== 'playing') return;
    var p = toCanvas(e);
    if (e.pointerType === 'mouse') {
      input.mx = p.x; input.my = p.y; input.hasMouse = true;
      if (e.button === 0) input.mouseDown = true;
    } else if (!input.joyActive && input.joyId === null) {
      input.joyActive = true; input.joyId = e.pointerId;
      input.joyOx = p.x; input.joyOy = p.y; input.joyX = p.x; input.joyY = p.y;
    } else {
      input.boostIds.push(e.pointerId);
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    e.preventDefault();
  });

  canvas.addEventListener('pointermove', function (e) {
    var p = toCanvas(e);
    if (e.pointerType === 'mouse') {
      input.mx = p.x; input.my = p.y; input.hasMouse = true;
    } else if (input.joyId === e.pointerId) {
      input.joyX = p.x; input.joyY = p.y;
    }
  });

  function endPointer(e) {
    if (e.pointerType === 'mouse') {
      if (e.button === 0 || e.type !== 'pointerup') input.mouseDown = false;
    } else {
      if (input.joyId === e.pointerId) { input.joyActive = false; input.joyId = null; }
      var idx = input.boostIds.indexOf(e.pointerId);
      if (idx >= 0) input.boostIds.splice(idx, 1);
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') input.mouseDown = false; });

  var KEY_DIRS = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0]
  };
  function recomputeKeys() {
    var x = 0, y = 0;
    if (input.keys.ArrowLeft || input.keys.KeyA) x -= 1;
    if (input.keys.ArrowRight || input.keys.KeyD) x += 1;
    if (input.keys.ArrowUp || input.keys.KeyW) y -= 1;
    if (input.keys.ArrowDown || input.keys.KeyS) y += 1;
    input.keysX = x; input.keysY = y;
  }

  window.addEventListener('keydown', function (e) {
    if (KEY_DIRS[e.code]) {
      input.keys[e.code] = true;
      recomputeKeys();
      if (state === 'playing') e.preventDefault();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (state === 'start' || state === 'over') { startRun(); return; }
      if (state === 'playing') { input.boostKey = true; }
      return;
    }
    if (e.code === 'Enter') {
      if (state === 'start' || state === 'over') { e.preventDefault(); startRun(); }
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
      return;
    }
    if (e.code === 'KeyM') { toggleMute(); }
  });

  window.addEventListener('keyup', function (e) {
    if (KEY_DIRS[e.code]) { input.keys[e.code] = false; recomputeKeys(); }
    if (e.code === 'Space') input.boostKey = false;
  });

  window.addEventListener('blur', function () {
    input.keys = {}; input.keysX = 0; input.keysY = 0;
    input.boostKey = false; input.mouseDown = false; input.boostBtn = false;
    input.boostIds.length = 0; input.joyActive = false; input.joyId = null;
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'playing') pause();
  });

  $('btn-play').addEventListener('click', function (e) { e.currentTarget.blur(); startRun(); });
  $('btn-retry').addEventListener('click', function (e) { e.currentTarget.blur(); startRun(); });
  $('btn-restart-pause').addEventListener('click', function (e) { e.currentTarget.blur(); startRun(); });
  $('btn-resume').addEventListener('click', function (e) { e.currentTarget.blur(); resume(); });
  $('btn-menu').addEventListener('click', function (e) { e.currentTarget.blur(); toMenu(); });
  $('btn-menu-pause').addEventListener('click', function (e) { e.currentTarget.blur(); toMenu(); });
  $('btn-pause').addEventListener('click', function () {
    if (state === 'playing') pause(); else if (state === 'paused') resume();
  });
  $('btn-mute').addEventListener('click', function () { toggleMute(); });
  $('btn-lang').addEventListener('click', function () { setLang(lang === 'ko' ? 'en' : 'ko'); });

  var boostBtnEl = $('btn-boost');
  function boostDown(e) { input.boostBtn = true; boostBtnEl.classList.add('held'); try { boostBtnEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } e.preventDefault(); }
  function boostUp() { input.boostBtn = false; boostBtnEl.classList.remove('held'); }
  boostBtnEl.addEventListener('pointerdown', boostDown);
  boostBtnEl.addEventListener('pointerup', boostUp);
  boostBtnEl.addEventListener('pointercancel', boostUp);
  boostBtnEl.addEventListener('lostpointercapture', boostUp);
  boostBtnEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ===================================================================== main loop */
  var lastT = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0.0001, (now - lastT) / 1000));
    lastT = now;
    if (!frozen) step(dt);
    render(now / 1000);
    window.requestAnimationFrame(frame);
  }

  function simulate(sec) {
    var dt = 1 / 60;
    var n = Math.max(1, Math.round(sec / dt));
    for (var i = 0; i < n; i++) step(dt);
    render(performance.now() / 1000);
  }

  /* ===================================================================== debug API */
  var api = {};
  Object.defineProperties(api, {
    state: { get: function () { return state; } },
    score: { get: function () { return score; } },
    length: { get: function () { return player ? player.length : 0; } },
    radius: { get: function () { return player ? player.radius : 0; } },
    ang: { get: function () { return player ? player.ang : 0; } },
    targetAng: { get: function () { return player ? player.targetAng : 0; } },
    x: { get: function () { return player ? player.x : 0; } },
    y: { get: function () { return player ? player.y : 0; } },
    rank: { get: function () { return rank; } },
    bestRank: { get: function () { return bestRank; } },
    aliveCount: { get: function () { return allAlive().length; } },
    aiCount: { get: function () { var n = 0; for (var i = 0; i < ais.length; i++) if (ais[i].alive) n++; return n; } },
    kills: { get: function () { return kills; } },
    maxLength: { get: function () { return maxLength; } },
    chain: { get: function () { return chain; } },
    chainTimer: { get: function () { return chainTimer; } },
    chainMult: { get: function () { return chainMult(); } },
    gameTime: { get: function () { return gameTime; } },
    boosting: { get: function () { return player ? player.boosting : false; } },
    player: { get: function () { return player; } },
    ais: { get: function () { return ais; } },
    snakes: { get: function () { return allAlive(); } },
    orbs: { get: function () { return orbs; } },
    orbsCount: { get: function () { return orbs.length; } },
    gold: { get: function () { return gold; } },
    goldTimer: { get: function () { return goldTimer; } },
    particles: { get: function () { return particles; } },
    texts: { get: function () { return texts; } },
    rings: { get: function () { return rings; } },
    banner: { get: function () { return banner; } },
    save: { get: function () { return save; } },
    frozen: { get: function () { return frozen; } },
    invincible: { get: function () { return invincibleMode; } },
    lastDeath: { get: function () { return lastDeath; } },
    stats: { get: function () { return stats; } },
    deathLog: { get: function () { return deathLog; } },
    manual: { get: function () { return manualInput; } },
    cam: { get: function () { return cam; } },
    leaderboard: { get: function () { return leaderboard(); } },
    CFG: { get: function () { return CFG; } },
    W: { get: function () { return W; } },
    H: { get: function () { return H; } }
  });

  api.debug = {
    freeze: function (b) { frozen = !!b; },
    newRun: function () { state = 'playing'; resetWorld(true); updateRank(); showScreen(null); refreshDom(); },
    toMenu: function () { toMenu(); },
    pause: function () { pause(); },
    resume: function () { resume(); },
    resetSave: function () { save = defaultSave(); persist(); refreshDom(); },
    setSeed: function (n) { rngState = (n >>> 0) || 1; },
    rand: function () { return rng(); },
    ghost: function (b) { ghostMode = !!b; },
    setInvincible: function (b) { invincibleMode = !!b; },
    manual: function (b) { manualInput = !!b; },
    setBoost: function (b) { manualBoost = !!b; },
    setTargetAng: function (a) { player.targetAng = a; },
    setAng: function (a) { player.ang = a; player.targetAng = a; },
    setScore: function (n) { score = n; },
    setLength: function (n) { player.length = n; player.radius = radiusOf(n); maxLength = Math.max(maxLength, n); },
    setPos: function (x, y, ang) { if (ang !== undefined) { player.ang = ang; player.targetAng = ang; } player.x = x; player.y = y; initTrail(player); },
    setKills: function (n) { kills = n; },
    setChain: function (n, t) { chain = n; chainTimer = t === undefined ? (n > 0 ? CFG.CHAIN_WINDOW : 0) : t; },
    setTime: function (t) { gameTime = t; },
    setGoldTimer: function (t) { goldTimer = t; },
    simulate: function (sec) { simulate(sec); },
    step: function (dt) { step(dt || 1 / 60); },
    render: function () { render(performance.now() / 1000); },
    placeOrb: function (x, y, value, color) {
      var v = value === undefined ? 1 : value;
      var o = { x: x, y: y, vx: 0, vy: 0, value: v, r: 3.2 + Math.min(3.2, v * 0.55), color: color || '#7dffb0', kind: 'core', age: 0, ph: rng() * TAU };
      orbs.push(o);
      return o;
    },
    clearOrbs: function () { orbs.length = 0; },
    placeGold: function (x, y, ttl) {
      gold = { x: x, y: y, r: 9, age: 0, ttl: ttl === undefined ? CFG.GOLD_TTL : ttl, value: CFG.GOLD_VALUE };
      return gold;
    },
    clearGold: function () { gold = null; },
    spawnGold: function (x, y) { spawnGold(x, y); },
    configureAI: function (index, opts) {
      var a = ais[index];
      if (!a) return null;
      var o = opts || {};
      a.alive = o.alive === undefined ? true : !!o.alive;
      if (a.alive && o.respawnT === undefined) a.respawnT = 0;
      if (o.length !== undefined) { a.length = o.length; }
      if (o.x !== undefined && o.y !== undefined) { a.x = o.x; a.y = o.y; }
      if (o.ang !== undefined) { a.ang = o.ang; a.targetAng = o.ang; }
      if (o.x !== undefined || o.ang !== undefined) initTrail(a);
      a.radius = radiusOf(a.length);
      if (!a.ai) a.ai = { aggression: 0.7, thinkT: 0, boostUntil: 0, boostReadyAt: 1e9, wanderAng: a.ang, wanderT: 1, targetKind: 'wander', frozen: true };
      if (o.aggression !== undefined) a.ai.aggression = o.aggression;
      if (o.frozen !== undefined) a.ai.frozen = !!o.frozen;
      if (o.boostUntil !== undefined) a.ai.boostUntil = o.boostUntil;
      if (o.boostReadyAt !== undefined) a.ai.boostReadyAt = o.boostReadyAt;
      if (o.name !== undefined) a.name = o.name;
      if (o.spawnImmune !== undefined) a.spawnImmune = o.spawnImmune;
      if (o.respawnT !== undefined) a.respawnT = o.respawnT;
      if (o.boosting !== undefined) a.boosting = !!o.boosting;
      if (o.kills !== undefined) a.kills = o.kills;
      buildBody(a);
      return a;
    },
    killAI: function (index, byPlayer) {
      var a = ais[index];
      if (!a || !a.alive) return false;
      killSnake(a, byPlayer ? player : null, 'debug');
      return true;
    },
    killPlayer: function (cause) { if (player && player.alive) killSnake(player, null, cause || 'debug'); },
    forceOver: function () { if (state === 'playing') endRun('debug', null); },
    clearAI: function () { for (var i = 0; i < ais.length; i++) { ais[i].alive = false; ais[i].respawnT = 99999; } },
    setRespawns: function (b) { respawnEnabled = !!b; },
    setAmbient: function (b) { ambientEnabled = !!b; },
    spawnImmuneAll: function (sec) { var l = allAlive(); for (var i = 0; i < l.length; i++) l[i].spawnImmune = sec; },
    rollSpawnLength: function () { return rollSpawnLength(); }
  };

  window.__SNAKE__ = api;

  /* ===================================================================== boot */
  state = 'start';
  resetWorld(false);
  refreshDom();
  showScreen('start');
  window.requestAnimationFrame(frame);
})();
