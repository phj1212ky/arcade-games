/* NEON SLUG: 사이버 런앤건 — original cyber run & gun arcade (vanilla JS + Canvas 2D + Web Audio).
   Everything on screen is drawn procedurally (no external images, fonts or libraries) and every
   character, enemy, boss and sound is an original design — not based on any existing game's art.

   - Side-scrolling run & gun: move, double jump (hover platforms), crouch-dodge, 8-way aim
     (forward / up / diagonal), hold-to-fire, arcing grenades with radial blast
   - Weapon capsules: H Heavy MG (rapid) · S Shotgun (close burst) · L Laser (piercing) -> Blaster
   - Enemies: grunt gunners, charging rushers, riot shield bearers, bazooka troopers, hover drones
   - Barrels chain-explode; supply crates pop weapon capsules
   - Boss at the end of every stage: ARC-TANK (heavy hover-tread assault tank) / VIPER-X (attack heli)
   - Arcade difficulty: 3 lives, one hit = one life, dense aimed bullet patterns from the first wave
*/
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 960, H = 540;
  var GROUND_Y = 452;
  var TAU = Math.PI * 2;
  var HALF_PI = Math.PI / 2;

  function $(id) { return document.getElementById(id); }

  /* ===================================================================== i18n */
  var I18N = {
    ko: {
      pageTitle: 'NEON SLUG — 사이버 런앤건 | 오리지널 아케이드 HTML5 웹게임',
      logoSub: '사이버 런앤건',
      tagline: '탄막을 뚫고 달려라! 오리지널 사이버 횡스크롤 런앤건.',
      how1t: '이동 · 2단 점프', how1d: 'A/D·←/→ 이동 · K/X·Space 점프(공중 한 번 더!) · S/↓ 앉아 회피',
      how2t: '사격 · 조준', how2d: 'J/Z 사격(홀드 연사) · ↑ 위로 · ↑+방향 대각선 · ↓ 앉으면 탄막 회피',
      how3t: '수류탄', how3d: 'L/C 광역 폭발 — 방패병·드럼통·탄막까지 한 번에 날린다',
      how4t: '무기 교체', how4d: '상자를 쏴서 H 머신건 · S 샷건 · L 레이저 캡슐 획득 — 탄 소진 시 블래스터',
      pill1: '무기', pill2: '적 유닛', pill3: '탱크 · 헬기', pill4: '목숨(한 방 사망)', pill5: '광역 폭발', pill6: '오락실 난도',
      bestScore: '최고 점수', bestStage: '최고 스테이지',
      play: '플레이 시작',
      keysHint: '이동 A/D·←/→ · 점프 K/X·Space · 사격 J/Z · 수류탄 L/C · 앉기 S/↓ · P 일시정지 · M 소리 · Enter 시작',
      score: 'SCORE',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중… (목숨이 다시 차지는 않아요)',
      resume: '계속하기', restartStage: '스테이지 다시 시작', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      stageClearBadge: 'STAGE CLEAR', clearTitle: 'STAGE {n} CLEARED',
      clearKills: '킬', clearTime: '시간', clearBonus: '보너스', clearTotal: '총 점수',
      clearNote: '다음 스테이지에서 수류탄 +5 · 무기와 목숨 유지', nextStage: '다음 스테이지',
      newBest: '신기록!', gameOver: 'GAME OVER', finalScore: '점수', finalStage: '스테이지', finalKills: '킬', overBest: '최고 점수',
      continueBtn: 'CONTINUE — STAGE {n}', newGame: '새 게임',
      retryHint: 'Enter 로 이어서 계속 · 동전 한 닢 넣는 기분으로',
      overNote: 'STAGE {n}에서 쓰러졌다. 이어서 같은 스테이지부터 다시 도전!',
      rotateHint: '가로로 돌리면 게임 화면이 더 커져요',
      grenBtn: '수류탄', fireBtn: '사격', jumpBtn: '점프',
      ariaPause: '일시정지', ariaMute: '소리 끄기', ariaUnmute: '소리 켜기', ariaLang: '언어 바꾸기', padAria: '이동 패드 (끌어서 조종)',
      canvasAria: 'NEON SLUG 게임 화면', langLabel: 'English',
      warnSub: '거대 병기 접근 — WARNING', bossTank: '사이버 장갑 탱크', bossHeli: '강습 헬기',
      stageWord: 'STAGE', lifeLost: 'LIFE LOST', respawn: 'READY!', ammoOut: 'AMMO OUT', supply: 'SUPPLY DROP!',
      shieldBreak: 'SHIELD BREAK', bossDown: 'BOSS DESTROYED', bonus: 'STAGE BONUS',
      wBlaster: 'BLASTER', wH: 'HEAVY MG', wS: 'SHOTGUN', wL: 'LASER'
    },
    en: {
      pageTitle: 'NEON SLUG — Cyber Run & Gun | Original HTML5 Arcade Web Game',
      logoSub: 'CYBER RUN & GUN',
      tagline: 'Blast through the neon army — an original cyber run & gun arcade.',
      how1t: 'Move · Double jump', how1d: 'A/D · ←/→ move · K/X · Space jumps (one more in mid-air!) · S/↓ crouch-dodge',
      how2t: 'Shoot · Aim', how2d: 'J/Z hold to fire · ↑ aims up · ↑+direction diagonal · ↓ crouch under bullets',
      how3t: 'Grenade', how3d: 'L/C radial blast — wipes shields, barrels and bullet storms in one throw',
      how4t: 'Swap weapons', how4d: 'Shoot crates for H Heavy MG · S Shotgun · L Laser capsules — back to Blaster when empty',
      pill1: 'weapons', pill2: 'enemy types', pill3: 'tank · heli', pill4: 'lives (one-hit death)', pill5: 'area blast', pill6: 'arcade hard',
      bestScore: 'Best score', bestStage: 'Best stage',
      play: 'PLAY',
      keysHint: 'Move A/D · ←/→ · Jump K/X · Space · Fire J/Z · Grenade L/C · Crouch S/↓ · P pause · M sound · Enter start',
      score: 'SCORE',
      paused: 'PAUSED', pauseNote: 'Catch your breath… (lives do not refill)',
      resume: 'Resume', restartStage: 'Restart stage', menu: 'Main menu', pauseHint: 'P / Esc to resume',
      stageClearBadge: 'STAGE CLEAR', clearTitle: 'STAGE {n} CLEARED',
      clearKills: 'KILLS', clearTime: 'TIME', clearBonus: 'BONUS', clearTotal: 'TOTAL SCORE',
      clearNote: 'Next stage: +5 grenades · weapons and lives carry over', nextStage: 'Next stage',
      newBest: 'NEW RECORD!', gameOver: 'GAME OVER', finalScore: 'SCORE', finalStage: 'STAGE', finalKills: 'KILLS', overBest: 'BEST',
      continueBtn: 'CONTINUE — STAGE {n}', newGame: 'New game',
      retryHint: 'Press Enter to continue · drop another coin',
      overNote: 'Down on STAGE {n}. Continue from the same stage!',
      rotateHint: 'Rotate to landscape for a bigger view',
      grenBtn: 'GRENADE', fireBtn: 'FIRE', jumpBtn: 'JUMP',
      ariaPause: 'Pause', ariaMute: 'Mute sound', ariaUnmute: 'Unmute sound', ariaLang: 'Switch language', padAria: 'Move pad (drag to steer)',
      canvasAria: 'NEON SLUG game screen', langLabel: '한국어',
      warnSub: 'MASSIVE WEAPON APPROACHING', bossTank: 'CYBER ARMORED TANK', bossHeli: 'ASSAULT HELICOPTER',
      stageWord: 'STAGE', lifeLost: 'LIFE LOST', respawn: 'READY!', ammoOut: 'AMMO OUT', supply: 'SUPPLY DROP!',
      shieldBreak: 'SHIELD BREAK', bossDown: 'BOSS DESTROYED', bonus: 'STAGE BONUS',
      wBlaster: 'BLASTER', wH: 'HEAVY MG', wS: 'SHOTGUN', wL: 'LASER'
    }
  };

  /* ===================================================================== config */
  var CFG = {
    W: W, H: H, GROUND_Y: GROUND_Y,
    PLAYER_SPEED: 224,
    JUMP_V: 770, DJUMP_V: 720, GRAVITY: 2050, FALL_MAX: 1180,
    PLAYER_W: 22, PLAYER_H: 54, CROUCH_H: 30,
    LIVES_START: 3, GRENADES_START: 10, GRENADES_MAX: 20, GRENADES_CLEAR: 5,
    GRENADE_FUSE: 1.05, GRENADE_RADIUS: 110, GRENADE_DMG: 60, GRENADE_BOSS_DMG: 65,
    BARREL_RADIUS: 105, BARREL_DMG: 45, BARREL_BOSS_DMG: 40, BARREL_PLAYER_RADIUS: 58,
    MAX_ENEMIES: 12, INVULN: 2.4, BOSS_TRIGGER: 230, BOSS_SCORE: 5000
  };

  var WEAPONS = {
    blaster: { key: 'blaster', label: 'BLASTER', letter: '', rate: 0.16, dmg: 2, speed: 840, r: 4.2, len: 16, color: '#5ff3ff', ammo: Infinity, spread: 0, pellets: 1, life: 1.2, pierce: false, recoil: 3, sfx: 'shootBlaster' },
    h: { key: 'h', label: 'HEAVY MG', letter: 'H', rate: 0.072, dmg: 1.6, speed: 940, r: 3.6, len: 22, color: '#ffcc4d', ammo: 160, spread: 0.05, pellets: 1, life: 1.1, pierce: false, recoil: 2.5, sfx: 'shootH' },
    s: { key: 's', label: 'SHOTGUN', letter: 'S', rate: 0.40, dmg: 1.6, speed: 790, r: 3.2, len: 10, color: '#ff9a3d', ammo: 32, spread: 0.34, pellets: 7, life: 0.30, pierce: false, recoil: 5, sfx: 'shootS' },
    l: { key: 'l', label: 'LASER', letter: 'L', rate: 0.12, dmg: 3.2, speed: 1500, r: 3.2, len: 48, color: '#ff5fe0', ammo: 150, spread: 0, pellets: 1, life: 0.8, pierce: true, recoil: 2, sfx: 'shootL' }
  };

  var ENEMY = {
    grunt: { w: 24, h: 52, hp: 5, speed: 76, score: 100, color: '#a45cff' },
    rusher: { w: 24, h: 48, hp: 4, speed: 152, score: 120, color: '#ff7a3c' },
    shield: { w: 34, h: 56, hp: 8, shieldHp: 12, speed: 46, score: 170, color: '#2ad0c8' },
    bazooka: { w: 32, h: 56, hp: 6, speed: 44, score: 230, color: '#ffb13d' },
    drone: { w: 36, h: 22, hp: 4, speed: 82, score: 150, color: '#ff5fe0' }
  };

  /* ===================================================================== save */
  var SAVE_KEY = 'neonslug.save.v1';
  function defaultSave() {
    return { v: 1, bestScore: 0, bestStage: 0, totalKills: 0, runs: 0, continues: 0, muted: false, lang: 'ko' };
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

  /* ===================================================================== rng + helpers */
  var rngState = 0x51A60111;
  function seedRng(s) { rngState = (s >>> 0) || 1; }
  function rng() {
    rngState = (rngState + 0x6D2B79F5) | 0;
    var t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rand(a, b) { return a + (b - a) * rng(); }
  function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function sgn(v) { return v < 0 ? -1 : (v > 0 ? 1 : 0); }
  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }
  function circleRect(cx, cy, cr, rx, ry, rw, rh) {
    var nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
    var dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy <= cr * cr;
  }
  function fmtTime(sec) {
    var s = Math.max(0, Math.floor(sec));
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  /* ===================================================================== state */
  var state = 'start';           // start | playing | paused | clear | over
  var stage = 1;
  var score = 0, lives = CFG.LIVES_START, grenades = CFG.GRENADES_START;
  var kills = 0, stageKills = 0, gameTime = 0, stageTime = 0, animT = 0;
  var weapon = 'blaster', ammo = Infinity;
  var player = null;
  var world = null;
  var cam = { x: 0, shake: 0, flash: 0 };
  var enemies = [], pbullets = [], ebullets = [], shells = [], rockets = [], nades = [];
  var pickups = [], explosions = [], particles = [], texts = [], rings = [], markers = [], banners = [];
  var boss = null, waveState = 'run', bossWarnT = 0, bossLock = false;
  var director = { t: 1, wave: 0, interval: 1.5 };
  var flags = { frozen: false, invincible: false };
  var events = [];
  var nextId = 1;

  var input = {
    keys: {},
    mv: 0, up: false, down: false, fire: false,
    jumpBuf: 0, grenBuf: 0,
    touch: { dx: 0, dy: 0, fire: false, pid: null }
  };

  function newPlayer() {
    return {
      x: 140, y: GROUND_Y, vx: 0, vy: 0, facing: 1, onGround: true, groundPlat: null,
      jumps: 1, coyote: 0, crouching: false, dead: false, deadT: 0, invuln: 1.4,
      fireCd: 0, recoil: 0, runPhase: 0, flashT: 0, flashAng: 0, flashX: 0, flashY: 0, flashColor: '#5ff3ff',
      aimAng: 0, aimMode: 'fwd', spinT: 0, hurtBlink: 0
    };
  }

  function logEvent(ev) {
    ev.t = +gameTime.toFixed(2);
    events.push(ev);
    if (events.length > 300) events.shift();
  }

  /* ===================================================================== static background layers (visual only) */
  var bgStars = [], bgFar = [], bgMid = [], bgNear = [], bgRain = [];
  (function buildBackground() {
    var s = 0x9E3779B9 >>> 0;
    function r() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    var i, x, w, h;
    for (i = 0; i < 80; i++) bgStars.push({ x: r() * W, y: r() * 300, r: 0.5 + r() * 1.3, p: r() * TAU });
    x = 0;
    while (x < 2400) {
      w = 44 + r() * 64; h = 60 + r() * 150;
      var wins = [];
      for (var wy = 10; wy < h - 8; wy += 14) for (var wx = 6; wx < w - 8; wx += 12) if (r() < 0.34) wins.push([wx, wy]);
      bgFar.push({ x: x, w: w, h: h, wins: wins });
      x += w + 4 + r() * 22;
    }
    x = 0;
    while (x < 3000) {
      w = 84 + r() * 92; h = 120 + r() * 200;
      bgMid.push({ x: x, w: w, h: h, sign: r() < 0.5, hue: r() < 0.5, top: r() < 0.35, lit: r() < 0.5 });
      x += w + 10 + r() * 36;
    }
    x = 0;
    while (x < 3400) {
      bgNear.push({ x: x, w: 26 + r() * 54, h: 54 + r() * 100, kind: r() < 0.4 ? 'tower' : 'block', hue: r() < 0.5 });
      x += 150 + r() * 170;
    }
    for (i = 0; i < 46; i++) bgRain.push({ x: r() * (W + 200), y: r() * H, len: 14 + r() * 22, spd: 520 + r() * 420, a: 0.08 + r() * 0.14 });
  })();

  /* ===================================================================== world generation */
  function generateStage(n) {
    var bossX = Math.min(5400, 3600 + (n - 1) * 350);
    var wW = bossX + W;
    var platforms = [];
    var x = 420;
    while (x < bossX - 320) {
      var r = rng();
      var y = r < 0.45 ? 356 : (r < 0.8 ? 262 : 184);
      var pw = 130 + Math.floor(rng() * 90);
      platforms.push({ x: x, y: y, w: pw });
      if (y > 200 && rng() < 0.4) platforms.push({ x: x + 50 + Math.floor(rng() * 70), y: y - 88, w: 110 + Math.floor(rng() * 50) });
      x += 300 + Math.floor(rng() * 140);
    }
    // fixed boss-arena hover platforms (dodging cover)
    platforms.push({ x: bossX + 70, y: 356, w: 170 });
    platforms.push({ x: bossX + 720, y: 356, w: 170 });
    platforms.push({ x: bossX + 395, y: 252, w: 170 });

    // supply crates
    var crates = [];
    var letters = ['h', 's', 'l', 'h', 'g', 's', 'l', 'h', 's', 'l', 'g'];
    var ci = 0;
    var cx = 480 + Math.floor(rng() * 100);
    while (cx < bossX - 280) {
      var onPlat = null;
      for (var i = 0; i < platforms.length; i++) {
        var pl = platforms[i];
        if (cx > pl.x + 24 && cx < pl.x + pl.w - 24) { onPlat = pl; break; }
      }
      crates.push({ id: nextId++, x: cx, y: onPlat ? onPlat.y : GROUND_Y, w: 34, h: 34, hp: 6, maxHp: 6, letter: letters[ci % letters.length], flash: 0, dead: false });
      ci++;
      cx += 540 + Math.floor(rng() * 240);
    }

    // explosive barrels
    var barrels = [];
    var bx = 680 + Math.floor(rng() * 180);
    while (bx < bossX - 220) {
      var nB = 1 + (rng() < 0.45 ? 1 : 0);
      for (var k = 0; k < nB; k++) barrels.push({ id: nextId++, x: bx + k * 36, y: GROUND_Y, w: 26, h: 40, hp: 2, fuse: -1, flash: 0, dead: false });
      bx += 440 + Math.floor(rng() * 260);
    }
    for (var j = 0; j < platforms.length; j++) {
      if (platforms[j].x < bossX - 200 && platforms[j].y >= 356 - 1 && rng() < 0.2) {
        barrels.push({ id: nextId++, x: platforms[j].x + platforms[j].w * 0.5, y: platforms[j].y, w: 26, h: 40, hp: 2, fuse: -1, flash: 0, dead: false });
      }
    }
    // arena barrels (tactical option against the boss)
    barrels.push({ id: nextId++, x: bossX + 500, y: GROUND_Y, w: 26, h: 40, hp: 2, fuse: -1, flash: 0, dead: false });
    barrels.push({ id: nextId++, x: bossX + 538, y: GROUND_Y, w: 26, h: 40, hp: 2, fuse: -1, flash: 0, dead: false });

    // street decor
    var decor = [];
    for (var dx = 150; dx < wW; dx += 230 + Math.floor(rng() * 130)) {
      decor.push({ x: dx, kind: rng() < 0.48 ? 'lamp' : 'sign', hue: rng() < 0.5 ? 0 : 1, s: 0.8 + rng() * 0.5 });
    }

    return { stage: n, bossX: bossX, W: wW, platforms: platforms, barrels: barrels, crates: crates, decor: decor };
  }

  /* ===================================================================== effects helpers */
  function sparks(x, y, color, n, spd) {
    n = n || 6;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, s = (spd || 160) * (0.35 + Math.random() * 0.85);
      particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.22 + Math.random() * 0.24, maxLife: 0.46, size: 1.6 + Math.random() * 2.4, color: color, grav: 420, drag: 0.94, kind: 'spark' });
    }
  }
  function smoke(x, y, color, n) {
    n = n || 4;
    for (var i = 0; i < n; i++) {
      particles.push({ x: x + rand(-8, 8), y: y + rand(-8, 8), vx: rand(-26, 26), vy: rand(-70, -18), life: 0.5 + Math.random() * 0.4, maxLife: 0.9, size: 6 + Math.random() * 8, color: color || '#5b4b9a', grav: -30, drag: 0.97, kind: 'smoke' });
    }
  }
  function burstAt(x, y, color, n) {
    sparks(x, y, color, n, 260);
    rings.push({ x: x, y: y, r: 4, maxR: 34, t: 0, dur: 0.26, color: color });
    smoke(x, y, color, 3);
  }
  function dust(x, y) {
    for (var i = 0; i < 4; i++) particles.push({ x: x + rand(-8, 8), y: y - 2, vx: rand(-40, 40), vy: rand(-30, -5), life: 0.28, maxLife: 0.28, size: 4 + Math.random() * 3, color: '#8f86c8', grav: 0, drag: 0.95, kind: 'smoke' });
  }
  function flashText(x, y, text, color, big) {
    texts.push({ x: x, y: y, text: text, color: color || '#ffcc4d', t: 0, dur: big ? 1.25 : 0.85, big: !!big });
    if (texts.length > 40) texts.shift();
  }
  function addScore(n, x, y, color, big) {
    score += n;
    if (x !== undefined) flashText(x, y, '+' + fmt(n), color || '#ffcc4d', big);
  }
  function addShake(n) { cam.shake = Math.max(cam.shake, n); }

  /* ===================================================================== player hitbox helpers */
  function topOfPlayer() { return player.y - (player.crouching ? CFG.CROUCH_H : CFG.PLAYER_H); }
  function playerH() { return player.crouching ? CFG.CROUCH_H : CFG.PLAYER_H; }
  function pointHitsPlayer(x, y, r) {
    if (player.dead) return false;
    r = r || 0;
    var half = 10 + r * 0.35;
    var top = topOfPlayer() - r * 0.35;
    return x > player.x - half && x < player.x + half && y > top && y < player.y + r * 0.35;
  }
  function rectHitsPlayer(x, y, w, h) {
    if (player.dead) return false;
    return rectsOverlap(player.x - 10, topOfPlayer(), 20, playerH(), x, y, w, h);
  }

  /* ===================================================================== spawning */
  function spawnPickup(kind, x, y) {
    var p = { id: nextId++, kind: kind, x: x, y: y, vy: -150, t: 16, landed: false, bob: rng() * TAU, dead: false };
    pickups.push(p);
    return p;
  }
  function spawnBarrel(x, y) {
    var b = { id: nextId++, x: x, y: y, w: 26, h: 40, hp: 2, fuse: -1, flash: 0, dead: false };
    world.barrels.push(b);
    return b;
  }
  function spawnCrate(x, y, letter) {
    var c = { id: nextId++, x: x, y: y, w: 34, h: 34, hp: 6, maxHp: 6, letter: letter || 'h', flash: 0, dead: false };
    world.crates.push(c);
    return c;
  }
  function spawnEnemy(type, x, opts) {
    opts = opts || {};
    var d = ENEMY[type];
    if (!d) return null;
    var hpMul = 1 + 0.16 * (stage - 1);
    var e = {
      id: nextId++, type: type, x: x, y: GROUND_Y, baseY: 0, w: d.w, h: d.h,
      hp: Math.round(d.hp * hpMul * 10) / 10, maxHp: Math.round(d.hp * hpMul * 10) / 10,
      speed: d.speed * (1 + 0.06 * (stage - 1)),
      face: -1, flash: 0, dead: false, t: 0, cd: rand(0.4, 0.85), telegraph: 0,
      burst: 0, burstT: 0, maxBurst: 0, anim: rng() * 10, score: d.score, add: !!opts.add, phase: rng() * TAU,
      windup: 0, slash: 0, hitDone: false, bash: 0, turnT: 0, offX: 0, shieldHp: 0
    };
    if (type === 'drone') {
      e.baseY = opts.y !== undefined ? opts.y : rand(150, 255);
      e.y = e.baseY;
      e.offX = (rng() < 0.5 ? -1 : 1) * (70 + rng() * 130);
    }
    if (type === 'shield') e.shieldHp = d.shieldHp;
    enemies.push(e);
    return e;
  }
  function spawnEBullet(x, y, ang, speed, kind) {
    var b = { x: x, y: y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: kind === 'big' ? 7 : 5, life: 4.2, kind: kind || 'orb' };
    ebullets.push(b);
    return b;
  }
  function aimShot(sx, sy, tx, ty, speed, inacc, kind) {
    var a = Math.atan2(ty - sy, tx - sx) + rand(-(inacc || 0), inacc || 0);
    return spawnEBullet(sx, sy, a, speed, kind);
  }
  function playerChestY() { return player.y - (player.crouching ? 13 : 29); }

  /* ===================================================================== weapons / aiming */
  function getAim() {
    var p = player;
    var ang, mx, my;
    if (p.crouching) {
      ang = p.facing > 0 ? 0 : Math.PI;
      mx = p.x + p.facing * 26; my = p.y - 16;
    } else if (input.up) {
      var d = input.mv !== 0 ? input.mv : 0;
      if (d !== 0) {
        ang = d > 0 ? -Math.PI / 4 : -Math.PI * 3 / 4;
        mx = p.x + d * 22; my = p.y - 47;
      } else {
        ang = -HALF_PI;
        mx = p.x + p.facing * 4; my = p.y - 61;
      }
    } else {
      ang = p.facing > 0 ? 0 : Math.PI;
      mx = p.x + p.facing * 26; my = p.y - 38;
    }
    return { ang: ang, mx: mx, my: my };
  }

  function fireWeapon() {
    var w = WEAPONS[weapon];
    var p = player;
    var aim = getAim();
    for (var i = 0; i < w.pellets; i++) {
      var a = aim.ang + (w.spread ? rand(-w.spread, w.spread) : 0);
      var sp = w.speed * (w.pellets > 1 ? rand(0.86, 1.06) : 1);
      pbullets.push({
        x: aim.mx, y: aim.my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ang: a,
        r: w.r, len: w.len, dmg: w.dmg, color: w.color, life: w.life, pierce: w.pierce,
        hitIds: [], hitBoss: false, kind: weapon
      });
    }
    p.recoil = w.recoil || 3;
    p.flashT = 0.06; p.flashAng = aim.ang; p.flashX = aim.mx; p.flashY = aim.my; p.flashColor = w.color;
    p.aimAng = aim.ang;
    addShake(weapon === 's' ? 3 : 1);
    // a tiny puff at the muzzle
    particles.push({ x: aim.mx, y: aim.my, vx: Math.cos(aim.ang) * 60, vy: Math.sin(aim.ang) * 60, life: 0.08, maxLife: 0.08, size: 4, color: w.color, grav: 0, drag: 0.9, kind: 'spark' });
    var sfx = w.sfx;
    if (audio && audio[sfx]) audio[sfx]();
    if (weapon !== 'blaster') {
      ammo -= 1;
      if (ammo <= 0) {
        ammo = Infinity; weapon = 'blaster';
        flashText(p.x, p.y - 74, I18N[lang].ammoOut, '#9d97cd');
        logEvent({ type: 'weaponOut' });
      }
    }
  }

  function throwGrenade() {
    if (player.dead) return false;
    if (grenades <= 0) { audio.deny(); return false; }
    grenades--;
    var p = player;
    var dir = input.mv !== 0 ? input.mv : p.facing;
    var vx = dir * 330, vy = -545;
    if (input.up) { vx = dir * 110; vy = -730; }
    nades.push({ x: p.x + dir * 12, y: p.y - (p.crouching ? 24 : 50), vx: vx + p.vx * 0.25, vy: vy, r: 7, fuse: CFG.GRENADE_FUSE, rot: 0 });
    audio.grenade();
    logEvent({ type: 'grenade' });
    return true;
  }

  /* ===================================================================== damage: enemies / props */
  function damageEnemy(e, dmg, cause) {
    if (e.dead) return;
    e.hp -= dmg; e.flash = 0.09;
    if (e.hp <= 0) killEnemy(e, cause);
  }
  function killEnemy(e, cause) {
    if (e.dead) return;
    e.dead = true;
    kills++; stageKills++;
    addScore(e.score, e.x, e.y - e.h - 10);
    var col = ENEMY[e.type].color;
    burstAt(e.x, e.y - e.h / 2, col, 16);
    sparks(e.x, e.y - e.h / 2, '#ffffff', 5, 240);
    audio.enemyDie();
    logEvent({ type: 'kill', enemy: e.type, cause: cause || '' });
    if ((e.type === 'shield' || e.type === 'bazooka') && rng() < 0.24) {
      spawnPickup(rng() < 0.3 ? 'g' : pick(['h', 's', 'l']), e.x, e.y - e.h - 10);
    }
  }
  function destroyCrate(c) {
    if (c.dead) return;
    c.dead = true;
    addScore(50, c.x, c.y - 52, '#5ff3ff');
    burstAt(c.x, c.y - 17, '#5ff3ff', 12);
    spawnPickup(c.letter, c.x, c.y - 44);
    logEvent({ type: 'crate', letter: c.letter });
  }
  function triggerBarrel(b, delay) {
    if (b.dead || b.fuse >= 0) return;
    b.fuse = Math.max(0, delay || 0);
    logEvent({ type: 'barrelFuse', x: Math.round(b.x) });
  }
  function explodeBarrel(b) {
    if (b.dead) return;
    b.dead = true;
    explosion(b.x, b.y - 20, CFG.BARREL_RADIUS, 'barrel');
    audio.barrel();
    addShake(17);
    logEvent({ type: 'barrel', x: Math.round(b.x) });
  }

  /* ===================================================================== explosions */
  function explosion(x, y, radius, team) {
    explosions.push({ x: x, y: y, r: radius, t: 0, dur: team === 'small' ? 0.26 : 0.42, team: team });
    if (team !== 'small') {
      rings.push({ x: x, y: y, r: radius * 0.3, maxR: radius * 1.15, t: 0, dur: 0.46, color: team === 'friendly' ? '#8ffcff' : (team === 'barrel' ? '#ffb347' : '#ff5a6e') });
      var pal = team === 'friendly' ? '#7dfcff' : '#ffb347';
      sparks(x, y, pal, 10, 280);
      sparks(x, y, '#ffffff', 5, 200);
      smoke(x, y - 8, '#4a3a7a', 5);
    } else {
      sparks(x, y, '#ffd24a', 5, 150);
      return;
    }

    var i;
    // chain barrels
    for (i = 0; i < world.barrels.length; i++) {
      var br = world.barrels[i];
      if (br.dead || br.fuse >= 0) continue;
      var db = Math.hypot(br.x - x, (br.y - 20) - y);
      if (db <= (team === 'barrel' ? 114 : radius)) triggerBarrel(br, rand(0.06, 0.16));
    }
    // crates
    for (i = 0; i < world.crates.length; i++) {
      var cr = world.crates[i];
      if (cr.dead) continue;
      if (Math.hypot(cr.x - x, (cr.y - 17) - y) <= radius + 8) destroyCrate(cr);
    }

    if (team === 'enemy') {
      if (!player.dead && player.invuln <= 0) {
        var py = player.y - (player.crouching ? 14 : 27);
        if (Math.hypot(player.x - x, py - y) <= radius * 0.9) playerHit('explosion');
      }
      return;
    }

    var dmgE = team === 'barrel' ? CFG.BARREL_DMG : CFG.GRENADE_DMG;
    for (i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      if (Math.hypot(e.x - x, (e.y - e.h / 2) - y) <= radius + 10) {
        damageEnemy(e, dmgE, team === 'barrel' ? 'barrel' : 'grenade');
      }
    }
    if (boss && !boss.dead && !boss.entering) {
      var bcy = boss.kind === 'tank' ? GROUND_Y - 58 : boss.y + (boss.bob || 0);
      if (Math.abs(boss.x - x) <= radius + boss.w / 2 && Math.abs(bcy - y) <= radius + boss.h / 2) {
        damageBoss(team === 'barrel' ? CFG.BARREL_BOSS_DMG : CFG.GRENADE_BOSS_DMG, x, y);
      }
    }
    // blast cancels enemy bullets (and shoots down rockets)
    var cr2 = radius + 18;
    for (i = ebullets.length - 1; i >= 0; i--) {
      var eb = ebullets[i];
      if (Math.hypot(eb.x - x, eb.y - y) <= cr2) { sparks(eb.x, eb.y, '#ffcc4d', 2, 90); ebullets.splice(i, 1); }
    }
    for (i = 0; i < rockets.length; i++) {
      var rk = rockets[i];
      if (!rk.dead && Math.hypot(rk.x - x, rk.y - y) <= cr2) explodeRocket(rk, true);
    }
    if (team === 'barrel' && !player.dead && player.invuln <= 0) {
      var py2 = player.y - (player.crouching ? 14 : 27);
      if (Math.hypot(player.x - x, py2 - y) <= CFG.BARREL_PLAYER_RADIUS) playerHit('barrel');
    }
  }

  function explodeRocket(rk, friendly) {
    if (rk.dead) return;
    rk.dead = true;
    explosion(rk.x, rk.y, 52, friendly ? 'friendly' : 'enemy');
    audio.explosion();
    addShake(10);
    if (friendly) logEvent({ type: 'rocketDown' });
  }

  /* ===================================================================== player hit / respawn */
  function playerHit(cause) {
    if (state !== 'playing' || flags.invincible || player.dead || player.invuln > 0) return false;
    lives = Math.max(0, lives - 1);
    player.dead = true; player.deadT = 0; player.crouching = false; player.vy = 0;
    addShake(18); cam.flash = 0.55;
    burstAt(player.x, player.y - 30, '#ff5a6e', 24);
    sparks(player.x, player.y - 30, '#ffffff', 8, 320);
    audio.playerHit();
    if (lives <= 0) audio.playerDie();
    logEvent({ type: 'playerHit', cause: cause || '', lives: lives });
    updateHud();
    return true;
  }

  function respawnPlayer() {
    player.dead = false; player.deadT = 0; player.invuln = CFG.INVULN;
    player.vy = 0; player.vx = 0; player.onGround = true; player.groundPlat = null; player.jumps = 1; player.crouching = false;
    player.y = GROUND_Y;
    player.x = clamp(player.x, bossLock ? world.bossX + 30 : 40, world.bossX + W - 50);
    // clear the immediate area so respawn is fair
    for (var i = ebullets.length - 1; i >= 0; i--) {
      if (Math.hypot(ebullets[i].x - player.x, ebullets[i].y - (player.y - 30)) < 280) { sparks(ebullets[i].x, ebullets[i].y, '#5ff3ff', 2, 80); ebullets.splice(i, 1); }
    }
    rings.push({ x: player.x, y: player.y - 28, r: 8, maxR: 70, t: 0, dur: 0.4, color: '#5ff3ff' });
    flashText(player.x, player.y - 80, I18N[lang].respawn, '#5ff3ff');
    logEvent({ type: 'respawn', lives: lives });
  }

  /* ===================================================================== stage / run flow */
  function setupStage(n) {
    seedRng(0x51A60000 + n * 7919 + 17);
    world = generateStage(n);
    enemies.length = 0; pbullets.length = 0; ebullets.length = 0; shells.length = 0; rockets.length = 0;
    nades.length = 0; pickups.length = 0; explosions.length = 0; particles.length = 0; texts.length = 0;
    rings.length = 0; markers.length = 0; banners.length = 0;
    boss = null; bossLock = false; waveState = 'run'; bossWarnT = 0;
    director = { t: 0.55, wave: 0, interval: clamp(1.5 - 0.13 * (n - 1), 0.72, 1.5) };
    stageTime = 0; stageKills = 0;
    cam.x = 0; cam.shake = 0; cam.flash = 0;
    player = newPlayer();
    player.x = 140; player.y = GROUND_Y;
    input.jumpBuf = 0; input.grenBuf = 0; input.mv = 0; input.up = false; input.down = false; input.fire = false;
    resetTouchState();
    // opening pair so the pressure starts right away
    spawnEnemy('grunt', 600);
    spawnEnemy('grunt', 720);
    var bossName = (n % 2 === 1) ? 'ARC-TANK' : 'VIPER-X';
    banners.push({ text: I18N[lang].stageWord + ' ' + n, sub: 'BOSS · ' + bossName, t: 0, dur: 1.6, color: '#5ff3ff' });
    logEvent({ type: 'stageStart', stage: n, boss: (n % 2 === 1) ? 'tank' : 'heli' });
    audio.setIntensity(Math.min(1, (n - 1) / 5));
    hudCache.force = true;
    updateHud();
  }

  function startStage(n) {
    stage = n;
    setupStage(n);
    state = 'playing';
    showScreen(null);
    refreshDom();
  }

  function newGame() {
    audio.init(); audio.resume();
    stage = 1; score = 0; kills = 0; lives = CFG.LIVES_START; grenades = CFG.GRENADES_START;
    weapon = 'blaster'; ammo = Infinity;
    gameTime = 0;
    startStage(1);
    audio.start(); audio.startMusic();
    logEvent({ type: 'newGame' });
  }

  function continueRun() {
    if (state !== 'over') return;
    save.continues = (save.continues || 0) + 1; persist();
    lives = CFG.LIVES_START; grenades = CFG.GRENADES_START; weapon = 'blaster'; ammo = Infinity;
    startStage(stage);
    audio.init(); audio.resume(); audio.startMusic();
    logEvent({ type: 'continue', stage: stage });
  }

  function nextStage() {
    if (state !== 'clear') return;
    grenades = Math.min(CFG.GRENADES_MAX, grenades + CFG.GRENADES_CLEAR);
    startStage(stage + 1);
    audio.startMusic();
    logEvent({ type: 'nextStage', stage: stage });
  }

  function restartStage() {
    if (state !== 'paused') return;
    lives = Math.max(1, lives);
    startStage(stage);
    audio.startMusic();
  }

  function toMenu() {
    audio.stopMusic();
    state = 'start';
    seedRng(0x51A60000 + 7919 + 17);
    world = generateStage(1);
    enemies.length = 0; pbullets.length = 0; ebullets.length = 0; shells.length = 0; rockets.length = 0;
    nades.length = 0; pickups.length = 0; explosions.length = 0; particles.length = 0; texts.length = 0;
    rings.length = 0; markers.length = 0; banners.length = 0;
    boss = null; bossLock = false; waveState = 'run';
    player = newPlayer(); player.x = 150; player.y = GROUND_Y;
    cam.x = 0; cam.shake = 0; cam.flash = 0;
    showScreen('start');
    refreshDom();
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    resetTouchState();
    audio.deny();
    showScreen('pause');
    updateHud();
  }

  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    showScreen(null);
    lastT = performance.now();
  }

  function stageClear() {
    if (state !== 'playing') return;
    state = 'clear';
    var bonus = 1000 + lives * 500;
    score += bonus;
    save.bestStage = Math.max(save.bestStage || 0, stage);
    if (score > save.bestScore) save.bestScore = score;
    persist();
    $('clear-kills').textContent = String(stageKills);
    $('clear-time').textContent = fmtTime(stageTime);
    $('clear-bonus').textContent = fmt(bonus);
    $('clear-total').textContent = fmt(score);
    banners.length = 0;
    banners.push({ text: I18N[lang].stageClearBadge, sub: I18N[lang].bonus + ' +' + fmt(bonus), t: 0, dur: 2.2, color: '#ffcc4d' });
    audio.stopMusic(); audio.stageClear();
    showScreen('clear');
    refreshDom();
    updateHud();
    logEvent({ type: 'stageClear', stage: stage, bonus: bonus, score: score });
  }

  function endRun() {
    if (state !== 'playing') return;
    state = 'over';
    var prevBest = save.bestScore || 0;
    var isBest = score > prevBest;
    save.runs = (save.runs || 0) + 1;
    save.totalKills = (save.totalKills || 0) + kills;
    if (score > save.bestScore) save.bestScore = score;
    if (stage > (save.bestStage || 0)) save.bestStage = stage;
    persist();
    audio.stopMusic(); audio.gameOver();
    if (isBest) audio.newBest();
    $('final-score').textContent = fmt(score);
    $('final-stage').textContent = String(stage);
    $('final-kills').textContent = String(kills);
    $('over-best').textContent = fmt(save.bestScore);
    $('over-note').textContent = I18N[lang].overNote.replace('{n}', stage);
    $('new-best').classList.toggle('hidden', !isBest);
    showScreen('over');
    refreshDom();
    logEvent({ type: 'gameOver', stage: stage, score: Math.round(score), isBest: isBest });
  }

  /* ===================================================================== input read */
  function readInput() {
    var k = input.keys;
    var L = !!(k.ArrowLeft || k.KeyA) || input.touch.dx < -0.35;
    var R = !!(k.ArrowRight || k.KeyD) || input.touch.dx > 0.35;
    input.mv = (R ? 1 : 0) - (L ? 1 : 0);
    input.up = !!(k.ArrowUp || k.KeyW) || input.touch.dy < -0.5;
    input.down = !!(k.ArrowDown || k.KeyS) || input.touch.dy > 0.55;
    input.fire = !!(k.KeyJ || k.KeyZ) || input.touch.fire;
  }

  /* ===================================================================== player update */
  function landPlayer(plat, fallSpeed) {
    player.onGround = true; player.groundPlat = plat; player.jumps = 1; player.coyote = 0;
    if (fallSpeed > 320) { dust(player.x, player.y); audio.land(); }
    player.vy = 0;
  }

  function updatePlayer(dt) {
    var p = player;
    if (p.flashT > 0) p.flashT -= dt;
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 42);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.spinT > 0) p.spinT -= dt;
    if (p.dead) {
      p.deadT += dt;
      if (p.deadT >= 1.0) { if (lives > 0) respawnPlayer(); else endRun(); }
      return;
    }

    var mv = input.mv;
    if (mv !== 0) p.facing = mv;
    p.crouching = input.down && p.onGround && mv === 0;

    // jump / double jump (with a little buffer)
    if (input.jumpBuf > 0) {
      if (p.onGround || p.coyote > 0) {
        p.vy = -CFG.JUMP_V; p.onGround = false; p.groundPlat = null; p.coyote = 0; p.jumps = 1;
        input.jumpBuf = 0; audio.jump(); dust(p.x, p.y);
      } else if (p.jumps > 0) {
        p.vy = -CFG.DJUMP_V; p.jumps--; input.jumpBuf = 0; audio.djump(); p.spinT = 0.3;
        rings.push({ x: p.x, y: p.y - 20, r: 6, maxR: 34, t: 0, dur: 0.3, color: '#5ff3ff' });
        sparks(p.x, p.y - 20, '#5ff3ff', 6, 140);
      }
    }
    if (input.jumpBuf > 0) input.jumpBuf = Math.max(0, input.jumpBuf - dt);

    // horizontal motion (full air control, crouch roots you)
    p.vx = p.crouching ? 0 : mv * CFG.PLAYER_SPEED;
    var minX = bossLock ? world.bossX + 24 : 26;
    var maxX = world.bossX + W - 36;
    p.x = clamp(p.x + p.vx * dt, minX, maxX);

    if (p.onGround) {
      if (p.groundPlat) {
        var sp = p.groundPlat;
        if (p.x + 8 < sp.x || p.x - 8 > sp.x + sp.w) { p.onGround = false; p.groundPlat = null; p.coyote = 0.09; }
      }
      if (p.onGround) {
        p.vy = 0;
        p.y = p.groundPlat ? p.groundPlat.y : GROUND_Y;
        p.runPhase += Math.abs(p.vx) * dt * 0.05;
      }
    }
    if (!p.onGround) {
      p.coyote = Math.max(0, p.coyote - dt);
      var g = CFG.GRAVITY * ((input.down && p.vy > -100) ? 2.1 : 1);
      p.vy = Math.min(CFG.FALL_MAX, p.vy + g * dt);
      var ny = p.y + p.vy * dt;
      if (p.vy >= 0) {
        if (ny >= GROUND_Y) { p.y = GROUND_Y; landPlayer(null, p.vy); }
        else {
          for (var i = 0; i < world.platforms.length; i++) {
            var pl = world.platforms[i];
            if (p.x + 8 > pl.x && p.x - 8 < pl.x + pl.w && p.y <= pl.y + 0.5 && ny >= pl.y) { p.y = pl.y; landPlayer(pl, p.vy); break; }
          }
          if (!p.onGround) p.y = ny;
        }
      } else {
        p.y = ny;
      }
    }

    // shooting (hold to auto-fire)
    p.fireCd -= dt;
    if (input.fire && p.fireCd <= 0) {
      fireWeapon();
      p.fireCd = Math.max(0.02, WEAPONS[weapon].rate);
    }
    if (p.fireCd < -0.5) p.fireCd = 0;

    // grenade
    if (input.grenBuf > 0) {
      input.grenBuf = 0;
      throwGrenade();
    }
    if (input.grenBuf > 0) input.grenBuf = Math.max(0, input.grenBuf - dt);

    // aim pose for rendering
    var aim = getAim();
    p.aimAng = aim.ang;
  }

  function updateCamera(dt) {
    var target = bossLock ? world.bossX : clamp(player.x - 300, 0, world.bossX);
    cam.x += (target - cam.x) * Math.min(1, dt * 7);
    if (Math.abs(target - cam.x) < 0.4) cam.x = target;
    if (cam.x < 0) cam.x = 0;
    if (cam.x > world.bossX) cam.x = world.bossX;
  }

  /* ===================================================================== enemy director */
  function rollEnemyType() {
    var wts = stage <= 1 ? { grunt: 42, rusher: 26, drone: 12, shield: 10, bazooka: 10 }
      : (stage === 2 ? { grunt: 34, rusher: 26, drone: 16, shield: 12, bazooka: 12 }
        : { grunt: 28, rusher: 26, drone: 16, shield: 15, bazooka: 15 });
    var counts = { grunt: 0, rusher: 0, shield: 0, bazooka: 0, drone: 0 };
    for (var i = 0; i < enemies.length; i++) counts[enemies[i].type]++;
    if (counts.drone >= 3) wts.drone = 0;
    if (counts.shield >= 2) wts.shield = 0;
    if (counts.bazooka >= 2) wts.bazooka = 0;
    var total = 0, key;
    for (key in wts) total += wts[key];
    var r = rng() * total;
    for (key in wts) { r -= wts[key]; if (r <= 0) return key; }
    return 'grunt';
  }

  function spawnWave() {
    director.wave++;
    var w = director.wave;
    var types = [];
    var i;
    if (w === 1) {
      types = ['grunt'];
    } else if (w % 4 === 0) {
      var rn = clamp(3 + Math.floor((stage - 1) / 2), 3, 5);
      for (i = 0; i < rn; i++) types.push('rusher');
    } else {
      var count = clamp(1 + Math.floor((stage - 1) / 2) + (rng() < 0.5 ? 1 : 0), 1, 4);
      for (i = 0; i < count; i++) types.push(rollEnemyType());
    }
    for (i = 0; i < types.length; i++) {
      var t = types[i];
      if (t === 'drone') {
        var d = spawnEnemy('drone', cam.x + W + 50 + i * 44);
        d.baseY = rand(150, 255);
      } else {
        spawnEnemy(t, cam.x + W + 40 + i * 52);
      }
    }
    logEvent({ type: 'wave', wave: w, types: types });
  }

  function updateDirector(dt) {
    if (boss || waveState !== 'run') return;
    director.t -= dt;
    if (director.t <= 0) {
      if (enemies.length < CFG.MAX_ENEMIES) { spawnWave(); director.t = director.interval; }
      else director.t = 0.25;
    }
  }

  function checkBossTrigger(dt) {
    if (waveState === 'run' && !boss && player.x >= world.bossX + CFG.BOSS_TRIGGER) {
      waveState = 'warn'; bossWarnT = 1.7; bossLock = true;
      audio.bossWarn();
      banners.push({ text: 'WARNING', sub: I18N[lang].warnSub, t: 0, dur: 1.7, color: '#ff4a66' });
      logEvent({ type: 'bossWarn' });
    }
    if (waveState === 'warn') {
      bossWarnT -= dt;
      if (bossWarnT <= 0) { spawnBoss(); waveState = 'boss'; }
    }
  }

  /* ===================================================================== enemy AI */
  function updateEnemies(dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.dead) { enemies.splice(i, 1); continue; }
      e.t += dt;
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
      var dx = player.x - e.x;
      if (e.type === 'drone') {
        updateDrone(e, dt, dx);
      } else {
        if (e.type !== 'shield') e.face = dx >= 0 ? 1 : -1;
        if (e.type === 'grunt') updateGrunt(e, dt, dx);
        else if (e.type === 'rusher') updateRusher(e, dt, dx);
        else if (e.type === 'shield') updateShield(e, dt, dx);
        else if (e.type === 'bazooka') updateBazooka(e, dt, dx);
        e.y = GROUND_Y;
        e.x = clamp(e.x, -80, world.bossX + W - 8);
      }
      e.anim += dt * (Math.abs(e.speed) * 0.02 + 0.6);
      if (!e.add && !boss && (e.x < cam.x - 240 || e.x > cam.x + W + 300)) enemies.splice(i, 1);
    }
  }

  function updateGrunt(e, dt, dx) {
    var adx = Math.abs(dx);
    if (e.burst > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) { gruntShoot(e); e.burst--; e.burstT = 0.15; }
      return;
    }
    if (e.telegraph > 0) {
      e.telegraph -= dt;
      if (e.telegraph <= 0) { e.burst = 2 + (stage >= 2 ? 1 : 0) + (stage >= 5 ? 1 : 0); e.burstT = 0; }
      return;
    }
    e.cd -= dt;
    if (e.cd <= 0 && adx < 560 && !player.dead) {
      e.telegraph = 0.36;
      e.cd = Math.max(0.85, 1.75 - 0.08 * (stage - 1)) + rand(0, 0.5);
      return;
    }
    if (adx > 250) e.x += e.face * e.speed * dt;
    else if (adx < 150) e.x -= e.face * e.speed * 0.8 * dt;
  }
  function gruntShoot(e) {
    var sx = e.x + e.face * 16, sy = e.y - 34;
    var sp = 285 + Math.min(80, 14 * (stage - 1));
    aimShot(sx, sy, player.x, playerChestY(), sp, 0.055);
    particles.push({ x: sx, y: sy, vx: e.face * 70, vy: 0, life: 0.07, maxLife: 0.07, size: 4, color: '#ff5fe0', grav: 0, drag: 0.9, kind: 'spark' });
  }

  function updateRusher(e, dt, dx) {
    var adx = Math.abs(dx);
    if (e.slash > 0) {
      e.slash -= dt;
      e.x += e.face * 96 * dt;
      if (!e.hitDone && rectHitsPlayer(e.x - 22, e.y - 56, 58, 56)) { e.hitDone = true; playerHit('rusher'); }
      if (e.slash <= 0) e.cd = 0.62;
      return;
    }
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) { e.slash = 0.2; e.hitDone = false; }
      return;
    }
    if (e.cd > 0) { e.cd -= dt; return; }
    if (adx > 46) e.x += e.face * e.speed * dt;
    else if (!player.dead) e.windup = 0.24;
  }

  function updateShield(e, dt, dx) {
    var want = dx >= 0 ? 1 : -1;
    if (want !== e.face) {
      e.turnT += dt;
      if (e.turnT >= 0.7) { e.face = want; e.turnT = 0; }
    } else e.turnT = 0;
    var adx = Math.abs(dx);
    if (e.bash > 0) {
      e.bash -= dt;
      e.x += e.face * 205 * dt;
      if (!e.hitDone && rectHitsPlayer(e.x - 24, e.y - 54, 60, 54)) { e.hitDone = true; playerHit('shield'); }
      if (e.bash <= 0) e.cd = 1.4;
      return;
    }
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) { e.bash = 0.3; e.hitDone = false; }
      return;
    }
    if (e.cd > 0) { e.cd -= dt; return; }
    if (adx > 76) e.x += e.face * e.speed * dt;
    else if (e.turnT === 0 && !player.dead) e.windup = 0.32;
  }

  function updateBazooka(e, dt, dx) {
    e.cd -= dt;
    var adx = Math.abs(dx);
    if (e.telegraph > 0) {
      e.telegraph -= dt;
      if (e.telegraph <= 0) {
        var sx = e.x + e.face * 22, sy = e.y - 44;
        var tx = player.x + player.vx * 0.1, ty = playerChestY();
        var a = Math.atan2(ty - sy, tx - sx);
        var sp = 235 + Math.min(60, 9 * (stage - 1));
        rockets.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, hp: 4, life: 3.2, dead: false, smokeT: 0 });
        audio.rocket();
        e.cd = Math.max(1.5, 2.5 - 0.1 * (stage - 1)) + rand(0, 0.5);
      }
      return;
    }
    if (adx < 210) e.x -= e.face * e.speed * 0.6 * dt;
    else if (adx > 520) e.x += e.face * e.speed * dt;
    if (e.cd <= 0 && adx < 640 && !player.dead) e.telegraph = 0.45;
  }

  function updateDrone(e, dt, dx) {
    var tx = clamp(player.x + e.offX, cam.x + 30, cam.x + W - 30);
    var d = tx - e.x;
    e.x += clamp(d, -1, 1) * e.speed * dt;
    e.x = clamp(e.x, cam.x + 24, cam.x + W - 24);
    e.y = e.baseY + Math.sin(e.t * 2.3 + e.phase) * 16;
    e.face = dx >= 0 ? 1 : -1;
    if (e.burst > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) {
        var k = e.maxBurst - e.burst;
        var base = Math.atan2(playerChestY() - e.y, player.x - e.x);
        var off = (k - (e.maxBurst - 1) / 2) * 0.22;
        spawnEBullet(e.x, e.y + 8, base + off, 255 + Math.min(60, 10 * (stage - 1)));
        e.burst--; e.burstT = 0.1;
      }
      return;
    }
    if (e.telegraph > 0) {
      e.telegraph -= dt;
      if (e.telegraph <= 0) { e.maxBurst = 3 + (stage >= 3 ? 1 : 0); e.burst = e.maxBurst; e.burstT = 0; }
      return;
    }
    e.cd -= dt;
    if (e.cd <= 0 && Math.abs(dx) < 460 && !player.dead) {
      e.telegraph = 0.34;
      e.cd = Math.max(1.0, 2.0 - 0.08 * (stage - 1)) + rand(0, 0.4);
    }
  }

  /* ===================================================================== boss: ARC-TANK / VIPER-X */
  function spawnBoss() {
    if (stage % 2 === 1) {
      var hp = 320 + 110 * (stage - 1);
      boss = {
        kind: 'tank', name: 'ARC-TANK', x: world.bossX + W + 150, y: GROUND_Y, w: 230, h: 116,
        hp: hp, maxHp: hp, entering: true, t: 0, flash: 0, dead: false, deathT: 0, phase: 1, drops: 0,
        mgT: 1.4, cannonT: 2.5, volleyT: 4.2, addT: 6.0, burst: 0, burstT: 0, maxBurst: 0,
        telegraph: 0, telegraphKind: null, goalX: world.bossX + W - 190, recoil: 0, smokeT: 0, exT: 0
      };
    } else {
      var hp2 = 290 + 100 * (stage - 1);
      boss = {
        kind: 'heli', name: 'VIPER-X', x: world.bossX + W + 150, y: 248, w: 200, h: 84,
        hp: hp2, maxHp: hp2, entering: true, t: 0, flash: 0, dead: false, deathT: 0, phase: 1, drops: 0,
        mgT: 1.5, rocketT: 2.8, addT: 6.2, burst: 0, burstT: 0, maxBurst: 0,
        telegraph: 0, telegraphKind: null, goalX: world.bossX + W - 250, bob: 0, exT: 0
      };
    }
    audio.bossWarn();
    banners.push({ text: boss.name, sub: I18N[lang][boss.kind === 'tank' ? 'bossTank' : 'bossHeli'], t: 0, dur: 1.5, color: '#ff4a66' });
    logEvent({ type: 'bossSpawn', kind: boss.kind, hp: boss.maxHp });
    hudCache.force = true;
  }

  function damageBoss(dmg, hx, hy) {
    if (!boss || boss.dead || boss.entering) return;
    var b = boss;
    b.hp -= dmg; b.flash = 0.06;
    if (hx !== undefined) sparks(hx, hy, '#ffcc4d', 2, 140);
    audio.bossHit();
    // supply pods at 66% and 33% HP — a fresh weapon keeps the fight fair
    while (b.drops < 2 && b.hp <= b.maxHp * (b.drops === 0 ? 0.66 : 0.33)) {
      b.drops++;
      var kind = b.drops === 1 ? (weapon === 'blaster' ? 'h' : 'l') : (weapon === 'blaster' ? 's' : 'h');
      spawnPickup(kind, world.bossX + 260 + b.drops * 190, 290);
      flashText(world.bossX + 380, 230, I18N[lang].supply, '#7dffb0', true);
      logEvent({ type: 'bossDrop', kind: kind });
    }
    if (b.hp <= 0) {
      b.hp = 0; b.dead = true; b.deathT = 0; b.exT = 0;
      addShake(24);
      audio.bossDie();
      for (var i = ebullets.length - 1; i >= 0; i--) { sparks(ebullets[i].x, ebullets[i].y, '#ffcc4d', 2, 90); ebullets.splice(i, 1); }
      shells.length = 0; markers.length = 0;
      for (var j = 0; j < rockets.length; j++) rockets[j].dead = true;
      for (var k = 0; k < enemies.length; k++) {
        var e = enemies[k];
        if (!e.dead) { e.dead = true; burstAt(e.x, e.y - e.h / 2, ENEMY[e.type].color, 12); }
      }
      logEvent({ type: 'bossDown', kind: b.kind, stage: stage });
    }
  }

  function bossDefeated() {
    if (!boss) return;
    var b = boss;
    var bx = b.x, by = b.y - 120;
    addScore(CFG.BOSS_SCORE + 1000 * (stage - 1), bx, by, '#ffcc4d', true);
    kills++; stageKills++;
    logEvent({ type: 'bossDefeated', kind: b.kind, stage: stage, score: CFG.BOSS_SCORE + 1000 * (stage - 1) });
    boss = null;
    stageClear();
  }

  function spawnBossAdd(type) {
    var adds = 0;
    for (var i = 0; i < enemies.length; i++) if (!enemies[i].dead) adds++;
    if (adds >= 3) return null;
    var e;
    if (type === 'drone') {
      e = spawnEnemy('drone', world.bossX + W - 90, { add: true });
      e.baseY = 200;
    } else {
      e = spawnEnemy(type, world.bossX + W - 30, { add: true });
      if (stage >= 4 && rng() < 0.4) e = spawnEnemy('rusher', world.bossX + W - 30, { add: true });
    }
    return e;
  }

  function launchShell(sx, sy, tx, ty) {
    var T = 1.0, g = 1500;
    var vx = (tx - sx) / T;
    var vy = (ty - sy - 0.5 * g * T * T) / T;
    shells.push({ x: sx, y: sy, vx: vx, vy: vy, g: g, t: 0, T: T, r: 9 });
    markers.push({ x: clamp(tx, world.bossX + 20, world.bossX + W - 20), y: GROUND_Y, r: 62, t: T, maxT: T, kind: 'shell' });
  }

  function updateTank(b, dt) {
    var wantX = clamp(player.x + 250, world.bossX + 560, world.bossX + W - 130);
    b.x += clamp(wantX - b.x, -1, 1) * (30 + stage * 4) * dt;
    b.x = clamp(b.x, world.bossX + 470, world.bossX + W - 120);
    if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 70);
    if (b.phase === 2) {
      b.smokeT -= dt;
      if (b.smokeT <= 0) { b.smokeT = 0.2; smoke(b.x + rand(-50, 50), b.y - 86, '#3a2f6a', 1); }
    }
    if (rectHitsPlayer(b.x - 106, GROUND_Y - 108, 212, 108)) playerHit('tank');

    if (b.burst > 0) {
      b.burstT -= dt;
      if (b.burstT <= 0) { tankMG(b); b.burst--; b.burstT = 0.095; }
    }
    if (b.telegraph > 0) {
      b.telegraph -= dt;
      if (b.telegraph <= 0) { tankAttack(b, b.telegraphKind); b.telegraphKind = null; }
      return;
    }
    b.mgT -= dt; b.cannonT -= dt; b.volleyT -= dt; b.addT -= dt;
    if (b.mgT <= 0 && b.burst <= 0) {
      b.telegraph = 0.42; b.telegraphKind = 'mg';
      b.mgT = Math.max(1.5, 2.4 - 0.12 * (stage - 1)) + rand(0, 0.4);
    } else if (b.cannonT <= 0 && b.burst <= 0) {
      b.telegraph = 0.45; b.telegraphKind = 'cannon';
      b.cannonT = Math.max(1.8, 3.0 - 0.15 * (stage - 1)) + rand(0, 0.4);
    } else if (b.phase === 2 && b.volleyT <= 0 && b.burst <= 0) {
      b.telegraph = 0.4; b.telegraphKind = 'volley'; b.volleyT = 4.2;
    }
    if (b.addT <= 0) { b.addT = 6.8; spawnBossAdd('grunt'); }
  }

  function tankMG(b) {
    spawnEBullet(b.x - 104, GROUND_Y - 38, Math.PI, 430, 'orb');
    particles.push({ x: b.x - 104, y: GROUND_Y - 38, vx: -120, vy: 0, life: 0.07, maxLife: 0.07, size: 5, color: '#ffcc4d', grav: 0, drag: 0.9, kind: 'spark' });
  }

  function tankAttack(b, kind) {
    if (kind === 'mg') {
      b.burst = 6 + (stage >= 3 ? 2 : 0);
      b.burstT = 0;
    } else if (kind === 'cannon') {
      b.recoil = 5;
      var tx = clamp(player.x + player.vx * 0.25, world.bossX + 20, world.bossX + W - 20);
      launchShell(b.x - 118, GROUND_Y - 104, tx, GROUND_Y - 4);
      if (b.phase === 2) launchShell(b.x - 118, GROUND_Y - 104, clamp(tx + (tx < b.x - 200 ? 150 : -150), world.bossX + 20, world.bossX + W - 20), GROUND_Y - 4);
      audio.rocket();
    } else if (kind === 'volley') {
      var sx = b.x - 70, sy = GROUND_Y - 78;
      var base = Math.atan2(playerChestY() - sy, player.x - sx);
      for (var i = -2; i <= 2; i++) spawnEBullet(sx, sy, base + i * 0.17, 285, 'orb');
      audio.shootS();
    }
  }

  function updateHeli(b, dt) {
    b.bob = Math.sin(b.t * 2.4) * 13;
    var wantX = clamp(player.x + 190, world.bossX + 250, world.bossX + W - 140);
    b.x += clamp(wantX - b.x, -1, 1) * (58 + stage * 5) * dt;
    b.x = clamp(b.x, world.bossX + 140, world.bossX + W - 110);
    if (b.phase === 2) {
      b.smokeT = (b.smokeT || 0) - dt;
      if (b.smokeT <= 0) { b.smokeT = 0.22; smoke(b.x + rand(-40, 40), b.y + b.bob, '#3a2f6a', 1); }
    }
    if (rectHitsPlayer(b.x - 84, b.y + b.bob - 30, 168, 64)) playerHit('heli');

    if (b.burst > 0) {
      b.burstT -= dt;
      if (b.burstT <= 0) { heliMG(b); b.burst--; b.burstT = 0.085; }
    }
    if (b.telegraph > 0) {
      b.telegraph -= dt;
      if (b.telegraph <= 0) { heliAttack(b, b.telegraphKind); b.telegraphKind = null; }
      return;
    }
    b.mgT -= dt; b.rocketT -= dt; b.addT -= dt;
    if (b.mgT <= 0 && b.burst <= 0) {
      b.telegraph = 0.38; b.telegraphKind = 'mg';
      b.mgT = Math.max(1.5, 2.3 - 0.1 * (stage - 1)) + rand(0, 0.35);
    } else if (b.rocketT <= 0 && b.burst <= 0) {
      b.telegraph = 0.42; b.telegraphKind = 'rocket';
      b.rocketT = Math.max(2.2, 3.3 - 0.12 * (stage - 1)) + rand(0, 0.4);
    }
    if (b.addT <= 0) { b.addT = 7.0; spawnBossAdd('drone'); }
    if (b.phase === 1 && b.hp < b.maxHp * 0.5) { b.phase = 2; spawnBossAdd('drone'); }
  }

  function heliMG(b) {
    var sx = b.x - 56, sy = b.y + b.bob + 12;
    aimShot(sx, sy, player.x, playerChestY(), 300 + Math.min(50, 8 * (stage - 1)), 0.05);
  }

  function heliAttack(b, kind) {
    if (kind === 'mg') {
      b.burst = 5 + (stage >= 3 ? 1 : 0);
      b.burstT = 0;
    } else if (kind === 'rocket') {
      var n = b.phase === 2 ? 3 : 2;
      for (var i = 0; i < n; i++) {
        var tx = clamp(player.x + player.vx * (0.15 + i * 0.1) + (i - (n - 1) / 2) * 90, world.bossX + 20, world.bossX + W - 20);
        var sx = b.x - 20 + (i - 1) * 16, sy = b.y + b.bob + 16;
        var T = 0.9, g = 1500;
        var vx = (tx - sx) / T, vy = (GROUND_Y - 4 - sy - 0.5 * g * T * T) / T;
        rockets.push({ x: sx, y: sy, vx: vx, vy: vy, r: 7, hp: 4, life: 3.2, dead: false, smokeT: 0 });
        markers.push({ x: tx, y: GROUND_Y, r: 52, t: T, maxT: T, kind: 'rocket' });
      }
      audio.rocket();
    }
  }

  function updateBoss(dt) {
    if (!boss) return;
    var b = boss;
    b.t += dt;
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
    if (b.dead) {
      b.deathT += dt;
      b.exT -= dt;
      if (b.exT <= 0) {
        b.exT = 0.11;
        var ex = b.x + rand(-b.w / 2, b.w / 2) * 0.8;
        var ey = b.kind === 'tank' ? GROUND_Y - rand(20, 110) : b.y + rand(-28, 28);
        explosion(ex, ey, 44 + rand(0, 26), 'small');
        addShake(7);
      }
      if (b.kind === 'heli') {
        b.y = Math.min(GROUND_Y - 26, b.y + (120 + b.deathT * 260) * dt);
        b.x -= 30 * dt;
      }
      if (b.deathT >= 1.55) bossDefeated();
      return;
    }
    if (b.entering) {
      b.x += (b.goalX - b.x) * Math.min(1, dt * 3);
      if (Math.abs(b.x - b.goalX) < 4) { b.x = b.goalX; b.entering = false; }
      return;
    }
    b.phase = (b.hp < b.maxHp * 0.55) ? 2 : 1;
    if (b.kind === 'tank') updateTank(b, dt); else updateHeli(b, dt);
  }

  /* ===================================================================== projectiles / pickups / effects update */
  function updatePlayerBullets(dt) {
    for (var i = pbullets.length - 1; i >= 0; i--) {
      var b = pbullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.x < cam.x - 80 || b.x > cam.x + W + 120 || b.y < -40 || b.y > GROUND_Y + 6) { pbullets.splice(i, 1); continue; }
      var done = false, j;
      for (j = 0; j < enemies.length && !done; j++) {
        var e = enemies[j];
        if (e.dead) continue;
        if (b.hitIds.indexOf(e.id) >= 0) continue;
        var extra = (e.type === 'shield' && e.shieldHp > 0) ? 12 : 4;
        if (!circleRect(b.x, b.y, b.r + 1, e.x - e.w / 2 - extra, e.y - e.h, e.w + extra * 2, e.h)) continue;
        if (e.type === 'shield' && e.shieldHp > 0 && b.vx * e.face < 0) {
          e.shieldHp -= (b.dmg >= 3 ? 2 : 1);
          e.flash = 0.04;
          sparks(b.x, b.y, '#2ad0c8', 4, 150);
          audio.shieldBlock();
          if (e.shieldHp <= 0) {
            e.shieldHp = 0;
            flashText(e.x, e.y - e.h - 12, I18N[lang].shieldBreak, '#2ad0c8');
            audio.shieldBreak();
            burstAt(e.x + e.face * 18, e.y - 30, '#2ad0c8', 12);
            logEvent({ type: 'shieldBreak' });
          }
          done = true;
          break;
        }
        e.hp -= b.dmg; e.flash = 0.08;
        sparks(b.x, b.y, '#ffcc4d', 2, 130);
        audio.hit();
        if (e.hp <= 0) killEnemy(e, 'bullet');
        if (b.pierce) b.hitIds.push(e.id); else done = true;
      }
      if (!done && boss && !boss.dead && !boss.entering && !b.hitBoss) {
        var hit = boss.kind === 'tank'
          ? (b.x > boss.x - 116 && b.x < boss.x + 116 && b.y > GROUND_Y - 130 && b.y < GROUND_Y)
          : circleRect(b.x, b.y, b.r + 1, boss.x - 98, boss.y + (boss.bob || 0) - 42, 196, 82);
        if (hit) { damageBoss(b.dmg, b.x, b.y); b.hitBoss = true; if (!b.pierce) done = true; }
      }
      if (!done) {
        for (j = 0; j < world.crates.length; j++) {
          var c = world.crates[j];
          if (c.dead) continue;
          if (circleRect(b.x, b.y, b.r + 1, c.x - c.w / 2, c.y - c.h, c.w, c.h)) {
            c.hp -= 1; c.flash = 0.07;
            sparks(b.x, b.y, '#5ff3ff', 3, 130);
            audio.hit();
            if (c.hp <= 0) destroyCrate(c);
            if (!b.pierce) done = true;
            break;
          }
        }
      }
      if (!done) {
        for (j = 0; j < world.barrels.length; j++) {
          var br = world.barrels[j];
          if (br.dead) continue;
          if (circleRect(b.x, b.y, b.r + 1, br.x - br.w / 2, br.y - br.h, br.w, br.h)) {
            br.hp -= 1; br.flash = 0.07;
            sparks(b.x, b.y, '#ffb347', 3, 130);
            if (br.hp <= 0) triggerBarrel(br, 0);
            if (!b.pierce) done = true;
            break;
          }
        }
      }
      if (!done) {
        for (j = 0; j < rockets.length; j++) {
          var rk = rockets[j];
          if (rk.dead) continue;
          if (circleRect(b.x, b.y, b.r + 2, rk.x - 12, rk.y - 7, 24, 14)) {
            rk.hp -= b.dmg;
            sparks(b.x, b.y, '#ffcc4d', 3, 130);
            if (rk.hp <= 0) explodeRocket(rk, true);
            if (!b.pierce) done = true;
            break;
          }
        }
      }
      if (done) pbullets.splice(i, 1);
    }
  }

  function updateEnemyProjectiles(dt) {
    var i;
    for (i = ebullets.length - 1; i >= 0; i--) {
      var b = ebullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.x < cam.x - 80 || b.x > cam.x + W + 120 || b.y < -40 || b.y > GROUND_Y + 6) { ebullets.splice(i, 1); continue; }
      if (pointHitsPlayer(b.x, b.y, b.r)) { ebullets.splice(i, 1); playerHit('bullet'); }
    }
    for (i = shells.length - 1; i >= 0; i--) {
      var s = shells[i];
      s.t += dt; s.x += s.vx * dt; s.vy += s.g * dt; s.y += s.vy * dt;
      if (s.t >= s.T || s.y >= GROUND_Y - 4) {
        var ex = clamp(s.x, cam.x + 4, cam.x + W - 4);
        shells.splice(i, 1);
        explosion(ex, GROUND_Y - 8, 62, 'enemy'); audio.explosion(); addShake(12);
        continue;
      }
      if (pointHitsPlayer(s.x, s.y, s.r)) { shells.splice(i, 1); explosion(s.x, s.y, 62, 'enemy'); audio.explosion(); addShake(12); }
    }
    for (i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      if (r.dead) { rockets.splice(i, 1); continue; }
      r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt;
      r.smokeT -= dt;
      if (r.smokeT <= 0) {
        r.smokeT = 0.035;
        particles.push({ x: r.x, y: r.y, vx: rand(-18, 18), vy: rand(-30, 10), life: 0.28, maxLife: 0.28, size: 3 + Math.random() * 3, color: '#ff9a3d', grav: -20, drag: 0.95, kind: 'smoke' });
      }
      if (r.life <= 0 || r.y >= GROUND_Y - 2 || r.x < cam.x - 120 || r.x > cam.x + W + 160) { explodeRocket(r, false); rockets.splice(i, 1); continue; }
      if (pointHitsPlayer(r.x, r.y, 8)) { explodeRocket(r, false); rockets.splice(i, 1); }
    }
    for (i = markers.length - 1; i >= 0; i--) {
      markers[i].t -= dt;
      if (markers[i].t <= 0) markers.splice(i, 1);
    }
  }

  function updateGrenades(dt) {
    for (var i = nades.length - 1; i >= 0; i--) {
      var g = nades[i];
      g.fuse -= dt; g.rot += dt * 12;
      g.vy += 1500 * dt;
      var nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
      if (g.vy > 0) {
        var surf = null;
        if (ny >= GROUND_Y) surf = GROUND_Y;
        else {
          for (var p = 0; p < world.platforms.length; p++) {
            var pl = world.platforms[p];
            if (g.x > pl.x && g.x < pl.x + pl.w && g.y <= pl.y + 0.5 && ny >= pl.y) { surf = pl.y; break; }
          }
        }
        if (surf !== null && g.y <= surf + 0.5) {
          ny = surf;
          if (g.vy > 150) { g.vy = -g.vy * 0.42; g.vx *= 0.62; dust(g.x, surf); }
          else { g.vy = 0; g.vx *= 0.5; }
        }
      }
      g.x = nx; g.y = ny;
      if (g.x < cam.x - 120 || g.x > cam.x + W + 160 || g.y > H + 40) { nades.splice(i, 1); continue; }
      var boom = g.fuse <= 0;
      if (!boom) {
        for (var j = 0; j < enemies.length; j++) {
          var e = enemies[j];
          if (e.dead) continue;
          if (Math.abs(e.x - g.x) < e.w / 2 + 10 && g.y > e.y - e.h - 8 && g.y < e.y + 8) { boom = true; break; }
        }
      }
      if (!boom && boss && !boss.dead && !boss.entering) {
        if (boss.kind === 'tank') boom = (g.x > boss.x - 112 && g.x < boss.x + 112 && g.y > GROUND_Y - 112);
        else boom = (Math.abs(g.x - boss.x) < 96 && Math.abs(g.y - (boss.y + (boss.bob || 0))) < 42);
      }
      if (boom) {
        nades.splice(i, 1);
        explosion(g.x, g.y, CFG.GRENADE_RADIUS, 'friendly');
        audio.explosion();
        addShake(15);
        logEvent({ type: 'explosion', x: Math.round(g.x), y: Math.round(g.y) });
      }
    }
  }

  function applyPickup(p) {
    if (p.kind === 'g') {
      if (grenades < CFG.GRENADES_MAX) { grenades = Math.min(CFG.GRENADES_MAX, grenades + 4); flashText(p.x, p.y - 28, '+4 GRENADE', '#7dffb0'); }
      else addScore(300, p.x, p.y - 28, '#ffcc4d');
      audio.pickup();
      logEvent({ type: 'pickup', kind: 'g' });
    } else {
      weapon = p.kind; ammo = WEAPONS[p.kind].ammo;
      audio.weapon();
      flashText(p.x, p.y - 32, WEAPONS[p.kind].label + '!', WEAPONS[p.kind].color, true);
      logEvent({ type: 'weapon', weapon: p.kind });
    }
    hudCache.force = true;
    updateHud();
  }

  function updatePickups(dt) {
    for (var i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      p.t -= dt;
      if (p.t <= 0) { pickups.splice(i, 1); continue; }
      if (!p.landed) {
        var prevY = p.y;
        p.vy += 1100 * dt;
        p.y += p.vy * dt;
        if (p.vy > 0) {
          var surf = null;
          if (p.y >= GROUND_Y - 14) surf = GROUND_Y - 14;
          else {
            for (var k = 0; k < world.platforms.length; k++) {
              var pl = world.platforms[k];
              if (p.x > pl.x && p.x < pl.x + pl.w && prevY <= pl.y - 14 + 2 && p.y >= pl.y - 14) { surf = pl.y - 14; break; }
            }
          }
          if (surf !== null && p.y >= surf) { p.y = surf; p.landed = true; p.vy = 0; }
        }
      }
      if (!player.dead && Math.abs(player.x - p.x) < 28 && Math.abs((player.y - 26) - p.y) < 44) {
        pickups.splice(i, 1);
        applyPickup(p);
      }
    }
  }

  function updateProps(dt) {
    var i, any = false;
    for (i = 0; i < world.barrels.length; i++) {
      var b = world.barrels[i];
      if (b.dead) { any = true; continue; }
      if (b.flash > 0) b.flash -= dt;
      if (b.fuse >= 0) {
        b.fuse -= dt;
        if (b.fuse <= 0) explodeBarrel(b);
      }
    }
    if (any) world.barrels = world.barrels.filter(function (x) { return !x.dead; });
    any = false;
    for (i = 0; i < world.crates.length; i++) {
      var c = world.crates[i];
      if (c.dead) { any = true; continue; }
      if (c.flash > 0) c.flash -= dt;
    }
    if (any) world.crates = world.crates.filter(function (x) { return !x.dead; });
  }

  function updateEffects(dt) {
    var i;
    for (i = explosions.length - 1; i >= 0; i--) {
      explosions[i].t += dt;
      if (explosions[i].t >= explosions[i].dur) explosions.splice(i, 1);
    }
    for (i = rings.length - 1; i >= 0; i--) {
      rings[i].t += dt;
      if (rings[i].t >= rings[i].dur) rings.splice(i, 1);
    }
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += (p.grav || 0) * dt;
      var dg = Math.pow(p.drag || 0.96, dt * 60);
      p.vx *= dg; p.vy *= dg;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    if (particles.length > 420) particles.splice(0, particles.length - 420);
    for (i = texts.length - 1; i >= 0; i--) {
      var t = texts[i];
      t.t += dt; t.y -= 34 * dt;
      if (t.t >= t.dur) texts.splice(i, 1);
    }
    for (i = banners.length - 1; i >= 0; i--) {
      banners[i].t += dt;
      if (banners[i].t >= banners[i].dur) banners.splice(i, 1);
    }
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 42);
    if (cam.flash > 0) cam.flash = Math.max(0, cam.flash - dt * 1.8);
  }

  /* ===================================================================== main update */
  function update(dt) {
    animT += dt;
    gameTime += dt; stageTime += dt;
    readInput();
    updatePlayer(dt);
    updateCamera(dt);
    updateDirector(dt);
    updateEnemies(dt);
    updateBoss(dt);
    updatePlayerBullets(dt);
    updateEnemyProjectiles(dt);
    updateGrenades(dt);
    updatePickups(dt);
    updateProps(dt);
    updateEffects(dt);
    if (state === 'playing') checkBossTrigger(dt);
    updateHud();
  }

  function updateIdle(dt) {
    animT += dt;
    updateEffects(dt);
  }

  /* ===================================================================== rendering */
  var FONT = '"Segoe UI", system-ui, Roboto, "Noto Sans KR", sans-serif';
  var LCOL = { h: '#ffcc4d', s: '#ff9a3d', l: '#ff5fe0', g: '#7dffb0' };

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawSky(t) {
    var g = ctx.createLinearGradient(0, 0, 0, GROUND_Y + 30);
    g.addColorStop(0, '#060318');
    g.addColorStop(0.42, '#180a44');
    g.addColorStop(0.75, '#37105f');
    g.addColorStop(1, '#641c7d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    var i, s;
    for (i = 0; i < bgStars.length; i++) {
      s = bgStars[i];
      var a = 0.3 + 0.3 * Math.sin(t * 1.6 + s.p);
      ctx.fillStyle = 'rgba(200,225,255,' + a.toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    var sx = 690 - cam.x * 0.025, sy = 200;
    var rg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 240);
    rg.addColorStop(0, 'rgba(255,120,230,.5)');
    rg.addColorStop(0.35, 'rgba(200,80,255,.2)');
    rg.addColorStop(1, 'rgba(120,60,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - 250, sy - 250, 500, 500);
    ctx.save();
    ctx.beginPath(); ctx.arc(sx, sy, 108, 0, TAU); ctx.clip();
    var sg = ctx.createLinearGradient(0, sy - 108, 0, sy + 108);
    sg.addColorStop(0, '#fff2a8');
    sg.addColorStop(0.45, '#ff8a5c');
    sg.addColorStop(1, '#ff3f8e');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 108, sy - 108, 216, 216);
    ctx.fillStyle = 'rgba(20,8,50,.88)';
    for (var k = 0; k < 8; k++) ctx.fillRect(sx - 110, sy + 8 + k * 14, 220, 3 + k * 1.2);
    ctx.restore();
  }

  function drawFar() {
    var total = 2400, off = (cam.x * 0.16) % total;
    var base = GROUND_Y - 40;
    for (var i = 0; i < bgFar.length; i++) {
      var b = bgFar[i];
      var x = b.x - off;
      if (x + b.w < 0) x += total;
      if (x > W) continue;
      ctx.fillStyle = '#140a3a';
      ctx.fillRect(x, base - b.h, b.w, b.h);
      ctx.fillStyle = 'rgba(95,200,255,.34)';
      for (var k = 0; k < b.wins.length; k++) ctx.fillRect(x + b.wins[k][0], base - b.h + b.wins[k][1], 5, 6);
    }
  }

  function drawMid(t) {
    var total = 3000, off = (cam.x * 0.38) % total;
    var base = GROUND_Y - 6;
    for (var i = 0; i < bgMid.length; i++) {
      var b = bgMid[i];
      var x = b.x - off;
      if (x + b.w < 0) x += total;
      if (x > W) continue;
      ctx.fillStyle = '#1c0f52';
      ctx.fillRect(x, base - b.h, b.w, b.h);
      ctx.fillStyle = '#2a1870';
      ctx.fillRect(x, base - b.h, b.w, 4);
      ctx.fillStyle = b.lit ? 'rgba(255,95,224,.18)' : 'rgba(95,243,255,.14)';
      for (var wy = base - b.h + 16; wy < base - 12; wy += 24) ctx.fillRect(x + 8, wy, b.w - 16, 4);
      if (b.top) {
        ctx.fillStyle = '#2a1870'; ctx.fillRect(x + b.w * 0.25, base - b.h - 26, 3, 26);
        ctx.fillStyle = Math.floor(t * 2 + i) % 2 ? '#ff5a6e' : '#5a2433';
        ctx.fillRect(x + b.w * 0.25 - 2, base - b.h - 30, 7, 5);
      }
      if (b.sign) {
        var sx = x + b.w * 0.55, sy = base - b.h + 26 + (i % 3) * 10;
        var col = b.hue ? '#ff5fe0' : '#5ff3ff';
        ctx.save();
        ctx.shadowColor = col; ctx.shadowBlur = 14;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.5 + 0.35 * Math.sin(t * 3 + i);
        rr(sx, sy, 26, 38, 5); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#0a0428';
        ctx.fillRect(sx + 6, sy + 8, 14, 3);
        ctx.fillRect(sx + 6, sy + 15, 10, 3);
        ctx.fillRect(sx + 6, sy + 22, 14, 3);
      }
    }
  }

  function drawNear() {
    var total = 3400, off = (cam.x * 0.68) % total;
    var base = GROUND_Y + 2;
    for (var i = 0; i < bgNear.length; i++) {
      var b = bgNear[i];
      var x = b.x - off;
      if (x + b.w < 0) x += total;
      if (x > W) continue;
      ctx.fillStyle = '#0c0630';
      ctx.fillRect(x, base - b.h, b.w, b.h);
      ctx.fillStyle = b.hue ? 'rgba(255,95,224,.5)' : 'rgba(95,243,255,.45)';
      ctx.fillRect(x + 4, base - b.h + 6, 3, b.h - 10);
      if (b.kind === 'tower') {
        ctx.fillStyle = '#0c0630'; ctx.fillRect(x + b.w / 2 - 2, base - b.h - 34, 4, 34);
        ctx.fillStyle = '#ffcc4d'; ctx.fillRect(x + b.w / 2 - 3, base - b.h - 38, 6, 5);
      }
    }
  }

  function drawRain(t) {
    var span = W + 220;
    ctx.strokeStyle = 'rgba(170,200,255,.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 0; i < bgRain.length; i++) {
      var d = bgRain[i];
      var y = (d.y + t * d.spd) % (H + 40) - 20;
      var x = ((d.x - cam.x * 0.4 - t * d.spd * 0.22) % span + span) % span - 60;
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * 0.22, y + d.len);
    }
    ctx.stroke();
  }

  function drawDecor(t) {
    for (var i = 0; i < world.decor.length; i++) {
      var d = world.decor[i];
      if (d.x < cam.x - 70 || d.x > cam.x + W + 70) continue;
      if (d.kind === 'lamp') {
        var hgt = 128 * d.s;
        ctx.fillStyle = '#1a1548';
        ctx.fillRect(d.x - 2, GROUND_Y - hgt, 4, hgt);
        ctx.fillRect(d.x - 2, GROUND_Y - hgt, 26, 4);
        var col = d.hue ? 'rgba(255,95,224,.9)' : 'rgba(95,243,255,.9)';
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillStyle = col;
        ctx.fillRect(d.x + 16, GROUND_Y - hgt + 3, 10, 5);
        ctx.restore();
        var lg = ctx.createLinearGradient(0, GROUND_Y - hgt + 4, 0, GROUND_Y);
        lg.addColorStop(0, d.hue ? 'rgba(255,95,224,.13)' : 'rgba(95,243,255,.13)');
        lg.addColorStop(1, 'rgba(95,243,255,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.moveTo(d.x + 14, GROUND_Y - hgt + 4); ctx.lineTo(d.x + 46, GROUND_Y); ctx.lineTo(d.x - 18, GROUND_Y); ctx.closePath(); ctx.fill();
      } else {
        var hs = 92 * d.s;
        ctx.fillStyle = '#171048';
        ctx.fillRect(d.x - 3, GROUND_Y - hs, 6, hs);
        var c2 = d.hue ? '#ff5fe0' : '#b08cff';
        ctx.save(); ctx.shadowColor = c2; ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(10,4,40,.92)';
        rr(d.x - 34, GROUND_Y - 150 * d.s, 68, 62 * d.s, 5); ctx.fill();
        ctx.strokeStyle = c2; ctx.lineWidth = 2; ctx.globalAlpha = 0.65 + 0.25 * Math.sin(t * 2.5 + i); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = c2;
        for (var k = 0; k < 3; k++) ctx.fillRect(d.x - 24, GROUND_Y - 142 * d.s + k * 16, 30 + ((i + k) % 3) * 7, 4);
      }
    }
  }

  function drawGround() {
    var x0 = cam.x - 10, ww = W + 20;
    var g = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    g.addColorStop(0, '#120a3a'); g.addColorStop(1, '#05031a');
    ctx.fillStyle = g;
    ctx.fillRect(x0, GROUND_Y, ww, H - GROUND_Y);
    var lg = ctx.createLinearGradient(cam.x, 0, cam.x + W, 0);
    lg.addColorStop(0, '#5ff3ff'); lg.addColorStop(0.5, '#b08cff'); lg.addColorStop(1, '#ff5fe0');
    ctx.fillStyle = lg;
    ctx.fillRect(x0, GROUND_Y, ww, 3);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.shadowColor = '#7fd8ff'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#cfefff'; ctx.fillRect(x0, GROUND_Y, ww, 1.5);
    ctx.restore();
    ctx.strokeStyle = 'rgba(110,130,255,.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    var start = Math.floor(cam.x / 80) * 80;
    for (var x = start; x < cam.x + W + 80; x += 80) { ctx.moveTo(x, GROUND_Y + 3); ctx.lineTo(x, H); }
    for (var yy = GROUND_Y + 24; yy < H; yy += 24) { ctx.moveTo(cam.x - 10, yy); ctx.lineTo(cam.x + W + 10, yy); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(95,243,255,.4)';
    var s2 = Math.floor(cam.x / 128) * 128;
    for (var x2 = s2; x2 < cam.x + W + 128; x2 += 128) ctx.fillRect(x2, GROUND_Y + 11, 46, 3);
    ctx.fillStyle = 'rgba(255,204,77,.5)';
    var s3 = Math.floor(cam.x / 512) * 512;
    for (var x3 = s3; x3 < cam.x + W + 512; x3 += 512) for (var k = 0; k < 5; k++) ctx.fillRect(x3 + k * 12, GROUND_Y + 4, 6, 4);
  }

  function drawPlatforms(t) {
    for (var i = 0; i < world.platforms.length; i++) {
      var pl = world.platforms[i];
      if (pl.x + pl.w < cam.x - 30 || pl.x > cam.x + W + 30) continue;
      var hg = ctx.createLinearGradient(0, pl.y + 14, 0, pl.y + 42);
      hg.addColorStop(0, 'rgba(95,243,255,.18)'); hg.addColorStop(1, 'rgba(95,243,255,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(pl.x + 10, pl.y + 14, pl.w - 20, 28);
      ctx.fillStyle = '#171048';
      rr(pl.x, pl.y, pl.w, 16, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(120,150,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 12; ctx.fillStyle = '#5ff3ff';
      ctx.fillRect(pl.x + 2, pl.y, pl.w - 4, 2.5);
      ctx.restore();
      for (var k = 28; k < pl.w - 14; k += 44) {
        ctx.fillStyle = 'rgba(176,140,255,' + (0.4 + 0.4 * Math.sin(t * 4 + i + k)).toFixed(3) + ')';
        ctx.fillRect(pl.x + k, pl.y + 8, 14, 3);
      }
      ctx.fillStyle = 'rgba(255,204,77,.8)';
      ctx.fillRect(pl.x + 2, pl.y + 4, 4, 10);
      ctx.fillRect(pl.x + pl.w - 6, pl.y + 4, 4, 10);
    }
  }

  function drawMarkers() {
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      var p = clamp(1 - m.t / m.maxT, 0, 1);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,74,102,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(m.x, m.y - 2, m.r, m.r * 0.3, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,74,102,' + (0.16 + 0.3 * p).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(m.x, m.y - 2, m.r * p, m.r * 0.3 * p, 0, 0, TAU); ctx.fill();
      var q = (animT * 3) % 1;
      var rr2 = m.r * (0.3 + 0.7 * q);
      ctx.strokeStyle = 'rgba(255,220,120,.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(m.x, m.y - 2, rr2, rr2 * 0.3, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,120,.9)';
      ctx.fillRect(m.x - 1.5, m.y - 14, 3, 22);
      ctx.fillRect(m.x - 8, m.y - 4, 16, 3);
      ctx.restore();
    }
  }

  function drawBarrels() {
    for (var i = 0; i < world.barrels.length; i++) {
      var b = world.barrels[i];
      if (b.dead || b.x < cam.x - 40 || b.x > cam.x + W + 40) continue;
      var x = b.x - 13, y = b.y - 40;
      var urgent = b.fuse >= 0 || b.flash > 0;
      ctx.save();
      if (urgent) { ctx.shadowColor = '#ffcc4d'; ctx.shadowBlur = 18; }
      var g = ctx.createLinearGradient(x, 0, x + 26, 0);
      g.addColorStop(0, '#4a1230'); g.addColorStop(0.4, '#ff5a4a'); g.addColorStop(1, '#7a1a2e');
      ctx.fillStyle = (urgent && Math.floor(animT * 20) % 2 === 0) ? '#fff2a8' : g;
      rr(x, y + 4, 26, 36, 5); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.ellipse(b.x, y + 5, 13, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffcc4d';
      ctx.fillRect(x, y + 14, 26, 3);
      ctx.fillRect(x, y + 27, 26, 3);
      ctx.fillStyle = '#1a0714';
      ctx.beginPath(); ctx.moveTo(b.x, y + 20); ctx.lineTo(b.x + 6, y + 32); ctx.lineTo(b.x - 6, y + 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff2a8';
      ctx.fillRect(b.x - 1, y + 23, 2, 5); ctx.fillRect(b.x - 1, y + 29, 2, 2);
    }
  }

  function drawCrates() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < world.crates.length; i++) {
      var c = world.crates[i];
      if (c.dead || c.x < cam.x - 40 || c.x > cam.x + W + 40) continue;
      var x = c.x - 17, y = c.y - 34;
      var col = LCOL[c.letter] || '#5ff3ff';
      ctx.fillStyle = c.flash > 0 ? '#ffffff' : '#141044';
      rr(x, y, 34, 34, 4); ctx.fill();
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 10 + 4 * Math.sin(animT * 5 + i);
      ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = col;
      ctx.font = '900 20px ' + FONT;
      ctx.fillText(c.letter.toUpperCase(), c.x, y + 18);
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(x + 5, y + 4, 5, 2); ctx.fillRect(x + 24, y + 4, 5, 2); ctx.fillRect(x + 5, y + 28, 5, 2); ctx.fillRect(x + 24, y + 28, 5, 2);
    }
  }

  function drawPickups() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < pickups.length; i++) {
      var p = pickups[i];
      if (p.t < 3 && Math.floor(p.t * 10) % 2 === 0) continue;
      var by = p.y + (p.landed ? Math.sin(animT * 3 + p.bob) * 4 : 0);
      var col = LCOL[p.kind] || '#5ff3ff';
      ctx.save();
      ctx.translate(p.x, by);
      ctx.shadowColor = col; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(8,5,30,.9)';
      rr(-15, -15, 30, 30, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p.x, by, 21 + 2 * Math.sin(animT * 5), 0, TAU); ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '900 19px ' + FONT;
      ctx.fillText(p.kind.toUpperCase(), p.x, by + 1);
    }
  }

  function drawEnemies(t) {
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      if (e.x < cam.x - 60 || e.x > cam.x + W + 60) continue;
      if (e.type === 'drone') {
        ctx.save(); ctx.translate(e.x, e.y);
        drawDrone(e, t);
        ctx.restore();
      } else {
        ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.face, 1);
        if (e.type === 'grunt') drawGrunt(e, t);
        else if (e.type === 'rusher') drawRusher(e, t);
        else if (e.type === 'shield') drawShield(e, t);
        else if (e.type === 'bazooka') drawBazooka(e, t);
        ctx.restore();
        // ground shadow
        ctx.fillStyle = 'rgba(0,0,0,.3)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 1, 16, 4, 0, 0, TAU); ctx.fill();
      }
      // tiny hp pips for tanky units
      if ((e.type === 'shield' || e.type === 'bazooka') && e.hp < e.maxHp) {
        var pct = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(e.x - 16, e.y - e.h - 12, 32, 4);
        ctx.fillStyle = ENEMY[e.type].color; ctx.fillRect(e.x - 16, e.y - e.h - 12, 32 * pct, 4);
      }
    }
  }

  function drawGrunt(e, t) {
    var f = e.flash > 0;
    var walk = Math.sin(e.anim * 2.2) * 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = f ? '#fff' : '#3a1a6e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-3, -24); ctx.lineTo(-3 - walk, -3); ctx.moveTo(4, -24); ctx.lineTo(4 + walk, -3); ctx.stroke();
    ctx.fillStyle = '#120a2e'; ctx.fillRect(-9 - walk, -6, 12, 6); ctx.fillRect(-1 + walk, -6, 12, 6);
    ctx.fillStyle = f ? '#fff' : '#6a34b8';
    rr(-9, -42, 19, 21, 5); ctx.fill();
    ctx.fillStyle = f ? '#fff' : '#8f54e0'; ctx.fillRect(-7, -40, 15, 5);
    ctx.fillStyle = '#ffcc4d'; ctx.fillRect(-9, -25, 19, 3);
    ctx.fillStyle = f ? '#fff' : '#7a3fd0';
    ctx.beginPath(); ctx.arc(1, -48, 8.5, 0, TAU); ctx.fill();
    var charging = e.telegraph > 0;
    ctx.save(); ctx.shadowColor = charging ? '#ffffff' : '#ff5fe0'; ctx.shadowBlur = 10;
    ctx.fillStyle = charging ? '#ffffff' : '#ff8df0';
    ctx.fillRect(2, -51, 9, 4.5); ctx.restore();
    ctx.fillStyle = '#141038'; ctx.fillRect(4, -35, 22, 5);
    ctx.fillStyle = '#2c2a66'; ctx.fillRect(18, -37, 4, 9);
    if (charging) {
      var ch = clamp(1 - e.telegraph / 0.36, 0, 1);
      ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(255,200,255,' + (0.4 + 0.5 * ch).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(27, -32, 2.5 + ch * 4, 0, TAU); ctx.fill(); ctx.restore();
    }
  }

  function drawRusher(e, t) {
    var f = e.flash > 0;
    if (e.windup <= 0 && e.slash <= 0 && e.cd <= 0) {
      ctx.strokeStyle = 'rgba(255,160,90,.4)'; ctx.lineWidth = 2;
      for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-16 - k * 6, -40 + k * 12); ctx.lineTo(-34 - k * 8, -40 + k * 12); ctx.stroke(); }
    }
    ctx.lineCap = 'round';
    var sw = Math.sin(e.anim * 3.2) * 8;
    ctx.strokeStyle = f ? '#fff' : '#7a2a12'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-2, -22); ctx.lineTo(-2 - sw, -3); ctx.moveTo(4, -22); ctx.lineTo(4 + sw, -3); ctx.stroke();
    ctx.fillStyle = f ? '#fff' : '#ff7a3c';
    ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-4, -44); ctx.lineTo(12, -42); ctx.lineTo(14, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.moveTo(-4, -44); ctx.lineTo(12, -42); ctx.lineTo(10, -36); ctx.lineTo(-2, -37); ctx.closePath(); ctx.fill();
    ctx.fillStyle = f ? '#fff' : '#a83a1c';
    ctx.beginPath(); ctx.arc(6, -46, 7.5, 0, TAU); ctx.fill();
    ctx.save(); ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 10;
    ctx.fillStyle = e.windup > 0 ? '#ffffff' : '#ffe14d';
    ctx.fillRect(6, -49, 8, 3.5); ctx.restore();
    var bx = e.windup > 0 ? -10 : (e.slash > 0 ? 14 : 4);
    var ang = e.windup > 0 ? -0.5 : (e.slash > 0 ? 0.1 : -0.18);
    ctx.save(); ctx.translate(bx + 8, -30); ctx.rotate(ang);
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(0, -2.5, 26, 2.2); ctx.fillRect(0, 4, 26, 2.2);
    ctx.fillStyle = f ? '#fff' : '#ff9a3d'; ctx.fillRect(-4, -4, 8, 12);
    ctx.restore();
    if (e.slash > 0) {
      ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 5;
      ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(8, -26, 36, -0.85, 0.85); ctx.stroke(); ctx.restore();
    }
  }

  function drawShield(e, t) {
    var f = e.flash > 0;
    var walk = Math.sin(e.anim * 1.6) * 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = f ? '#fff' : '#0f6a78'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-4, -24); ctx.lineTo(-4 - walk, -3); ctx.moveTo(4, -24); ctx.lineTo(4 + walk, -3); ctx.stroke();
    ctx.fillStyle = f ? '#fff' : '#1aa6b4';
    rr(-12, -46, 22, 25, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(-10, -44, 18, 6);
    ctx.fillStyle = f ? '#fff' : '#127e8c';
    ctx.beginPath(); ctx.arc(-2, -51, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#bff8ff'; ctx.fillRect(-4, -53, 8, 3);
    var sh = e.shieldHp > 0;
    var push = e.bash > 0 ? 6 : (e.windup > 0 ? -4 : 0);
    var sx = 12 + push, sy = -58;
    ctx.save();
    if (sh && !f) { ctx.shadowColor = '#2ad0c8'; ctx.shadowBlur = 14; }
    ctx.fillStyle = f ? '#fff' : (sh ? '#0c3f52' : '#241a4e');
    rr(sx, sy, 16, 58, 5); ctx.fill();
    ctx.strokeStyle = sh ? '#2ad0c8' : '#4a4570'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    if (sh) {
      ctx.strokeStyle = 'rgba(125,255,230,.5)'; ctx.lineWidth = 1;
      for (var k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx + 2, sy + k * 14); ctx.lineTo(sx + 14, sy + k * 14); ctx.stroke(); }
      if (e.shieldHp < 8) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(sx + 8, sy + 6); ctx.lineTo(sx + 3, sy + 22); ctx.lineTo(sx + 11, sy + 36); ctx.stroke(); }
      if (e.shieldHp < 4) { ctx.beginPath(); ctx.moveTo(sx + 12, sy + 16); ctx.lineTo(sx + 5, sy + 40); ctx.lineTo(sx + 12, sy + 52); ctx.stroke(); }
    }
  }

  function drawBazooka(e, t) {
    var f = e.flash > 0;
    var walk = Math.sin(e.anim * 1.5) * 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = f ? '#fff' : '#7a4a12'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(-4 - walk, -3); ctx.moveTo(4, -22); ctx.lineTo(4 + walk, -3); ctx.stroke();
    ctx.fillStyle = f ? '#fff' : '#8a5a1e'; rr(-18, -46, 12, 22, 3); ctx.fill();
    ctx.fillStyle = f ? '#fff' : '#ffb13d'; rr(-11, -44, 23, 24, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(-9, -42, 19, 6);
    ctx.fillStyle = f ? '#fff' : '#c97a1a'; ctx.beginPath(); ctx.arc(1, -50, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff2a8'; ctx.fillRect(2, -53, 9, 4);
    ctx.fillStyle = '#16123c'; rr(-6, -48, 40, 11, 4); ctx.fill();
    ctx.fillStyle = '#3a3570'; ctx.fillRect(30, -49, 5, 13);
    ctx.fillStyle = '#ff4a66'; ctx.fillRect(-6, -48, 4, 11);
    if (e.telegraph > 0) {
      var ch = clamp(1 - e.telegraph / 0.45, 0, 1);
      ctx.save(); ctx.shadowColor = '#ff4a66'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(255,150,120,' + (0.45 + 0.5 * ch).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(36, -42.5, 3 + ch * 6, 0, TAU); ctx.fill(); ctx.restore();
    }
  }

  function drawDrone(e, t) {
    var f = e.flash > 0;
    ctx.strokeStyle = 'rgba(200,225,255,' + (0.3 + 0.25 * Math.sin(t * 40 + e.phase)).toFixed(3) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18, -13); ctx.lineTo(18, -13); ctx.stroke();
    ctx.fillStyle = f ? '#fff' : '#2a1a52';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = f ? '#fff' : '#ff5fe0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 9, 0, 0, TAU); ctx.stroke();
    var charging = e.telegraph > 0;
    ctx.save(); ctx.shadowColor = charging ? '#ffffff' : '#ff3b5c'; ctx.shadowBlur = 12;
    ctx.fillStyle = charging ? '#ffffff' : '#ff5a6e';
    ctx.beginPath(); ctx.arc(e.face * 8, 1, 4.5, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#8a7ad0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-e.face * 6, 8); ctx.lineTo(-e.face * 10, 15); ctx.stroke();
    ctx.fillStyle = '#7dffb0'; ctx.fillRect(-e.face * 10 - 1.5, 13, 3, 3);
    if (charging) {
      var ch = clamp(1 - e.telegraph / 0.34, 0, 1);
      ctx.save(); ctx.shadowColor = '#ff5a6e'; ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(255,180,190,' + (0.35 + 0.5 * ch).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(e.face * 8, 1, 5 + ch * 6, 0, TAU); ctx.fill(); ctx.restore();
    }
  }

  function drawTank(b, t) {
    var f = b.flash > 0;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(0, 0, 122, 12, 0, 0, TAU); ctx.fill();
    var hg = ctx.createLinearGradient(0, 0, 0, 26);
    hg.addColorStop(0, b.phase === 2 ? 'rgba(255,74,102,.55)' : 'rgba(255,95,224,.45)');
    hg.addColorStop(1, 'rgba(255,95,224,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(-104, 2, 208, 26);
    // treads
    ctx.fillStyle = '#0e1030'; rr(-114, -42, 228, 42, 12); ctx.fill();
    ctx.strokeStyle = '#2c3170'; ctx.lineWidth = 2.5; ctx.stroke();
    var spin = b.x * 0.03;
    for (var i = 0; i < 6; i++) {
      var wx = -90 + i * 36;
      ctx.fillStyle = '#1c2160'; ctx.beginPath(); ctx.arc(wx, -21, 12, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3c46a0'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var k = 0; k < 3; k++) { var a = spin + k * 2.094; ctx.moveTo(wx, -21); ctx.lineTo(wx + Math.cos(a) * 9, -21 + Math.sin(a) * 9); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(95,243,255,.35)';
    for (var d = 0; d < 14; d++) {
      var dx = -110 + ((((d * 18 - spin * 30) % 224) + 224) % 224);
      ctx.fillRect(dx, -40, 9, 3);
    }
    // hull
    var hull = ctx.createLinearGradient(0, -98, 0, -40);
    hull.addColorStop(0, f ? '#ffffff' : '#2a2f72');
    hull.addColorStop(1, f ? '#ffffff' : '#151a48');
    ctx.fillStyle = hull;
    ctx.beginPath(); ctx.moveTo(-108, -40); ctx.lineTo(-98, -84); ctx.lineTo(84, -92); ctx.lineTo(108, -40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a439c'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 12;
    ctx.fillStyle = b.phase === 2 ? '#ff4a66' : '#ff5fe0';
    ctx.fillRect(-96, -66, 188, 5);
    ctx.restore();
    ctx.fillStyle = 'rgba(95,243,255,.55)';
    ctx.fillRect(-88, -76, 40, 3); ctx.fillRect(30, -80, 46, 3);
    // MG port
    ctx.fillStyle = '#343a82'; ctx.fillRect(-124, -44, 30, 9);
    ctx.fillStyle = '#0b0c26'; ctx.fillRect(-128, -43, 8, 7);
    // turret
    ctx.fillStyle = f ? '#ffffff' : '#272c6a';
    rr(-58, -130, 110, 44, 10); ctx.fill();
    ctx.strokeStyle = '#3f4aa8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1c2160'; rr(20, -138, 22, 12, 4); ctx.fill();
    ctx.strokeStyle = '#6b74c8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(44, -130); ctx.lineTo(50, -166); ctx.stroke();
    ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ff4a66' : '#7a2233';
    ctx.beginPath(); ctx.arc(50, -168, 3.5, 0, TAU); ctx.fill();
    // core
    var pulse = 0.75 + 0.25 * Math.sin(t * 7);
    ctx.save(); ctx.shadowColor = b.phase === 2 ? '#ff4a66' : '#ff5fe0'; ctx.shadowBlur = 22 * pulse;
    ctx.fillStyle = b.phase === 2 ? '#ff4a66' : '#ff5fe0';
    ctx.beginPath(); ctx.arc(-8, -106, 15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-8, -106, 6 * pulse, 0, TAU); ctx.fill();
    ctx.restore();
    // cannon
    var rx = b.recoil > 0 ? b.recoil * 4 : 0;
    ctx.fillStyle = f ? '#ffffff' : '#343a82';
    rr(-146 + rx, -120, 96, 17, 4); ctx.fill();
    ctx.fillStyle = '#0b0c26'; ctx.fillRect(-152 + rx, -122, 10, 21);
    ctx.fillStyle = '#5a64c0'; ctx.fillRect(-140 + rx, -116, 78, 3);
    if (b.telegraph > 0) {
      var ch = clamp(1 - b.telegraph / 0.45, 0, 1);
      var tc = b.telegraphKind === 'cannon' ? '255,120,110' : (b.telegraphKind === 'mg' ? '255,204,77' : '255,95,224');
      var tx0 = b.telegraphKind === 'cannon' ? -152 : (b.telegraphKind === 'mg' ? -128 : -70);
      var ty0 = b.telegraphKind === 'cannon' ? -110 : (b.telegraphKind === 'mg' ? -40 : -78);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(' + tc + ',' + (0.3 + 0.4 * ch).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(tx0, ty0, 8 + ch * 20, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHeli(b, t) {
    var f = b.flash > 0;
    ctx.save();
    ctx.translate(b.x, b.y + (b.bob || 0));
    if (b.dead) ctx.rotate(Math.min(0.7, b.deathT * 0.6));
    ctx.strokeStyle = '#4a54a8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-36, 34); ctx.lineTo(34, 34); ctx.moveTo(-20, 22); ctx.lineTo(-24, 34); ctx.moveTo(20, 22); ctx.lineTo(24, 34); ctx.stroke();
    ctx.fillStyle = f ? '#ffffff' : '#1c184a';
    ctx.beginPath(); ctx.moveTo(44, -14); ctx.lineTo(128, -30); ctx.lineTo(128, -18); ctx.lineTo(50, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3c46a0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,225,255,' + (0.35 + 0.3 * Math.sin(t * 45)).toFixed(3) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(128, -34); ctx.lineTo(128, -8); ctx.stroke();
    var bodyG = ctx.createLinearGradient(0, -42, 0, 30);
    bodyG.addColorStop(0, f ? '#ffffff' : '#33297a');
    bodyG.addColorStop(1, f ? '#ffffff' : '#161238');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.moveTo(-98, -2); ctx.lineTo(-74, -30); ctx.lineTo(-6, -40); ctx.lineTo(52, -26); ctx.lineTo(66, 0); ctx.lineTo(36, 24); ctx.lineTo(-46, 26); ctx.lineTo(-90, 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3f4aa8'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 12;
    ctx.fillStyle = b.phase === 2 ? '#ff4a66' : '#ff5fe0';
    ctx.fillRect(-78, 6, 132, 5);
    ctx.restore();
    ctx.fillStyle = 'rgba(95,243,255,.62)';
    ctx.beginPath(); ctx.moveTo(-76, -20); ctx.lineTo(-40, -30); ctx.lineTo(-30, -10); ctx.lineTo(-68, -4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#bff8ff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = f ? '#ffffff' : '#262058';
    rr(-30, 16, 34, 14, 5); ctx.fill(); rr(12, 14, 34, 14, 5); ctx.fill();
    ctx.fillStyle = '#ffcc4d';
    ctx.fillRect(-24, 21, 6, 5); ctx.fillRect(-12, 21, 6, 5); ctx.fillRect(18, 20, 6, 5); ctx.fillRect(30, 20, 6, 5);
    ctx.fillStyle = '#343a82'; ctx.fillRect(-112, 2, 26, 7);
    ctx.save(); ctx.shadowColor = '#ff4a66'; ctx.shadowBlur = 14;
    ctx.fillStyle = b.telegraph > 0 ? '#ffffff' : '#ff5a6e';
    ctx.beginPath(); ctx.arc(-80, 12, 5, 0, TAU); ctx.fill(); ctx.restore();
    var rot = t * 26;
    ctx.strokeStyle = 'rgba(190,220,255,.25)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-16, -54, 110, 6, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,235,255,.75)'; ctx.lineWidth = 4;
    for (var i = 0; i < 3; i++) {
      var a = rot + i * 2.094;
      var ex = Math.cos(a) * 96;
      ctx.beginPath(); ctx.moveTo(-16, -54); ctx.lineTo(-16 + ex, -54 + Math.sin(a) * 8); ctx.stroke();
    }
    ctx.fillStyle = '#4a54a8'; ctx.fillRect(-22, -60, 12, 12);
    if (b.telegraph > 0) {
      var ch = clamp(1 - b.telegraph / 0.45, 0, 1);
      var tc = b.telegraphKind === 'rocket' ? '255,180,90' : '255,220,120';
      var sx = b.telegraphKind === 'rocket' ? 0 : -56, sy = b.telegraphKind === 'rocket' ? 20 : 12;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(' + tc + ',' + (0.3 + 0.4 * ch).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, 8 + ch * 18, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlayer(t) {
    var p = player;
    if (!p || p.dead || state === 'start' || state === 'over' || state === 'clear') return;
    // shadow on the surface below
    var gy = GROUND_Y;
    if (p.groundPlat) gy = p.groundPlat.y;
    else if (!p.onGround) {
      for (var i = 0; i < world.platforms.length; i++) {
        var pl = world.platforms[i];
        if (p.x > pl.x && p.x < pl.x + pl.w && pl.y >= p.y - 2 && pl.y < gy) gy = pl.y;
      }
    }
    var shA = clamp(1 - (gy - p.y) / 260, 0.15, 0.45);
    ctx.fillStyle = 'rgba(0,0,0,' + shA.toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(p.x, gy + 1, 16, 4, 0, 0, TAU); ctx.fill();

    var blink = p.invuln > 0 && Math.floor(t * 22) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = blink ? 0.42 : 1;
    ctx.translate(p.x, p.y);
    ctx.scale(p.facing, 1);

    var la = Math.atan2(Math.sin(p.aimAng), Math.cos(p.aimAng) * p.facing);
    var up = la < -1.15;
    var diag = !up && la < -0.35;

    if (p.crouching) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#131c48'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(12, -12); ctx.stroke();
      ctx.fillStyle = '#0c1236'; rr(6, -8, 14, 8, 3); ctx.fill();
      ctx.fillStyle = '#1d2a66'; rr(-11, -32, 22, 20, 6); ctx.fill();
      ctx.fillStyle = '#5ff3ff'; rr(-8, -30, 13, 8, 2); ctx.fill();
      ctx.fillStyle = '#ffcc4d'; ctx.fillRect(-11, -15, 22, 3);
      ctx.fillStyle = '#16265c'; ctx.beginPath(); ctx.arc(4, -36, 8, 0, TAU); ctx.fill();
      ctx.save(); ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#bff8ff'; ctx.fillRect(4, -39, 10, 4); ctx.restore();
      ctx.strokeStyle = '#ff5fe0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, -28); ctx.quadraticCurveTo(-18, -26 + Math.sin(t * 8) * 3, -30, -22 + Math.sin(t * 8 + 1) * 4); ctx.stroke();
    } else {
      ctx.lineCap = 'round';
      var run = p.onGround && Math.abs(p.vx) > 20;
      var sw = run ? Math.sin(p.runPhase) * 10 : 0;
      if (p.onGround) {
        ctx.strokeStyle = '#131c48'; ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-2, -26); ctx.lineTo(-2 - sw, -4);
        ctx.moveTo(3, -26); ctx.lineTo(3 + sw, -4);
        ctx.stroke();
        ctx.fillStyle = '#0c1236'; ctx.fillRect(-9 - sw, -6, 13, 6); ctx.fillRect(-2 + sw, -6, 13, 6);
        ctx.fillStyle = '#5ff3ff'; ctx.fillRect(-9 - sw, -2, 13, 2); ctx.fillRect(-2 + sw, -2, 13, 2);
      } else {
        var flip = p.spinT > 0 ? (1 - p.spinT / 0.3) * TAU : 0;
        ctx.save();
        ctx.translate(0, -28); ctx.rotate(flip * (p.vy < 0 ? 1 : 0.35)); ctx.translate(0, 28);
        ctx.strokeStyle = '#131c48'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-2, -26); ctx.lineTo(9, -14); ctx.lineTo(7, -4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3, -26); ctx.lineTo(-7, -13); ctx.lineTo(-10, -4); ctx.stroke();
        ctx.fillStyle = '#0c1236'; ctx.fillRect(4, -8, 12, 6); ctx.fillRect(-15, -8, 12, 6);
        ctx.restore();
      }
      ctx.fillStyle = '#1d2a66'; rr(-9, -50, 20, 26, 6); ctx.fill();
      ctx.fillStyle = '#5ff3ff'; rr(-7, -46, 14, 9, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-6, -45, 11, 2);
      ctx.fillStyle = '#ffcc4d'; ctx.fillRect(-9, -27, 20, 3);
      ctx.fillStyle = '#16265c'; ctx.beginPath(); ctx.arc(1, -57, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#22387c'; ctx.beginPath(); ctx.arc(1, -58, 9, Math.PI, TAU); ctx.fill();
      ctx.save(); ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#bff8ff'; ctx.fillRect(1, -60, 10, 4.5); ctx.restore();
      ctx.strokeStyle = '#5ff3ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-5, -64); ctx.lineTo(-9, -72); ctx.stroke();
      ctx.fillStyle = '#ff5fe0'; ctx.beginPath(); ctx.arc(-9, -72, 2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ff5fe0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-6, -48); ctx.quadraticCurveTo(-18, -46 + Math.sin(t * 9) * 3, -30, -40 + Math.sin(t * 9 + 1) * 5); ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-6, -46); ctx.quadraticCurveTo(-16, -40 + Math.sin(t * 9 + 2) * 3, -24, -33 + Math.sin(t * 9 + 3) * 4); ctx.stroke();
    }

    // gun / arm pose by aim
    ctx.save();
    var rec = p.recoil || 0;
    if (p.crouching) ctx.translate(6 - rec, -20);
    else if (up) { ctx.translate(2, -52 + rec); ctx.rotate(-HALF_PI); }
    else if (diag) { ctx.translate(4 - rec * 0.6, -46 + rec * 0.6); ctx.rotate(-Math.PI / 4); }
    else ctx.translate(4 - rec, -40);
    ctx.strokeStyle = '#1d2a66'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(10, 0); ctx.stroke();
    ctx.fillStyle = '#101638'; rr(4, -6, 26, 9, 3); ctx.fill();
    ctx.fillStyle = WEAPONS[weapon].color; ctx.fillRect(8, -3, 20, 2.5);
    ctx.fillStyle = '#2a3578'; ctx.fillRect(4, -7, 6, 11);
    ctx.fillStyle = '#5ff3ff'; ctx.beginPath(); ctx.arc(12, 1, 3.4, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();

    if (p.flashT > 0) {
      ctx.save();
      ctx.translate(p.flashX, p.flashY);
      ctx.rotate(p.flashAng);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.flashColor;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(22, -8); ctx.lineTo(14, 0); ctx.lineTo(22, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(13, -3.5); ctx.lineTo(9, 0); ctx.lineTo(13, 3.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (p.invuln > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(95,243,255,' + (0.3 + 0.25 * Math.sin(t * 18)).toFixed(3) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y - 28, 36, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawPbullets() {
    for (var i = 0; i < pbullets.length; i++) {
      var b = pbullets[i];
      var cx = Math.cos(b.ang), cy = Math.sin(b.ang);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = b.color;
      ctx.shadowColor = b.color; ctx.shadowBlur = 12;
      ctx.lineWidth = b.r * 2;
      ctx.beginPath(); ctx.moveTo(b.x - cx * b.len, b.y - cy * b.len); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.4, b.r * 0.85);
      ctx.beginPath(); ctx.moveTo(b.x - cx * b.len * 0.55, b.y - cy * b.len * 0.55); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
    }
  }

  function drawEbullets() {
    for (var i = 0; i < ebullets.length; i++) {
      var b = ebullets[i];
      var k = b.r / 5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 14 * k);
      g.addColorStop(0, 'rgba(255,225,225,.95)');
      g.addColorStop(0.4, 'rgba(255,80,110,.65)');
      g.addColorStop(1, 'rgba(255,40,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, 14 * k, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ff2d5a'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x - b.vx * 0.004, b.y - b.vy * 0.004, b.r * 0.48, 0, TAU); ctx.fill();
    }
  }

  function drawShells() {
    for (var i = 0; i < shells.length; i++) {
      var s = shells[i];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillStyle = 'rgba(255,120,90,.35)'; rr(-36, -6, 34, 12, 6); ctx.fill();
      ctx.fillStyle = '#ffb347'; rr(-10, -6, 22, 12, 5); ctx.fill();
      ctx.fillStyle = '#ff4a66'; ctx.beginPath(); ctx.arc(10, 0, 5, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawRockets() {
    for (var i = 0; i < rockets.length; i++) {
      var r = rockets[i];
      if (r.dead) continue;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(Math.atan2(r.vy, r.vx));
      var fl = 10 + Math.random() * 9;
      ctx.fillStyle = 'rgba(255,170,70,.85)';
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-10 - fl, 0); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d8dcff'; rr(-12, -4, 22, 8, 3); ctx.fill();
      ctx.fillStyle = '#ff4a66';
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, -4); ctx.lineTo(2, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function drawNades() {
    for (var i = 0; i < nades.length; i++) {
      var g = nades[i];
      ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.rot);
      ctx.fillStyle = '#1a3a2e'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#7dffb0'; ctx.fillRect(-7, -1.5, 14, 3);
      ctx.fillStyle = '#ffcc4d'; ctx.fillRect(-2.5, -10, 5, 4);
      ctx.restore();
      if (Math.floor(animT * 16) % 2 === 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,220,90,.7)';
        ctx.beginPath(); ctx.arc(g.x, g.y - 9, 3, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
  }

  function drawExplosions() {
    for (var i = 0; i < explosions.length; i++) {
      var e = explosions[i];
      var p = clamp(e.t / e.dur, 0, 1);
      var ease = 1 - Math.pow(1 - p, 3);
      var rad = e.r * (0.35 + 0.7 * ease);
      var a = (1 - p) * (e.team === 'small' ? 0.85 : 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, rad);
      if (e.team === 'friendly') {
        g.addColorStop(0, 'rgba(255,255,255,' + (0.95 * a).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(140,255,255,' + (0.8 * a).toFixed(3) + ')');
        g.addColorStop(0.7, 'rgba(95,160,255,' + (0.45 * a).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(60,60,200,0)');
      } else {
        g.addColorStop(0, 'rgba(255,255,235,' + (0.95 * a).toFixed(3) + ')');
        g.addColorStop(0.3, 'rgba(255,210,90,' + (0.85 * a).toFixed(3) + ')');
        g.addColorStop(0.65, 'rgba(255,100,60,' + (0.55 * a).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(120,20,40,0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - p)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(e.x, e.y, rad * 0.28 * (1 - p * 0.4), 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawRings() {
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var p = clamp(r.t / r.dur, 0, 1);
      var rad = lerp(r.r, r.maxR, 1 - Math.pow(1 - p, 2));
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p) + 0.6;
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = clamp(p.life / p.maxLife, 0, 1);
      if (p.kind === 'smoke') {
        ctx.globalAlpha = a * 0.5;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, TAU); ctx.fill();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < texts.length; i++) {
      var t = texts[i];
      var p = clamp(t.t / t.dur, 0, 1);
      var a = p < 0.7 ? 1 : (1 - (p - 0.7) / 0.3);
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.font = '900 ' + (t.big ? 26 : 16) + 'px ' + FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,3,26,.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function drawBanners() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < banners.length; i++) {
      var b = banners[i];
      var p = clamp(b.t / b.dur, 0, 1);
      var a = p < 0.1 ? p / 0.1 : (p > 0.82 ? (1 - p) / 0.18 : 1);
      var sc = p < 0.1 ? 1.3 - 0.3 * (p / 0.1) : 1;
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.translate(W / 2, 168);
      ctx.scale(sc, sc);
      ctx.font = '900 56px ' + FONT;
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(5,3,26,.85)';
      ctx.strokeText(b.text, 0, 0);
      ctx.shadowColor = b.color; ctx.shadowBlur = 26;
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, 0, 0);
      ctx.shadowBlur = 0;
      ctx.font = '800 18px ' + FONT;
      ctx.lineWidth = 5;
      ctx.strokeText(b.sub, 0, 46);
      ctx.fillStyle = '#eef4ff';
      ctx.fillText(b.sub, 0, 46);
      ctx.restore();
    }
  }

  function drawForeground(t) {
    // subtle scanlines
    ctx.fillStyle = 'rgba(0,0,0,.07)';
    for (var y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    // vignette
    var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(2,1,12,.62)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (cam.flash > 0) {
      ctx.fillStyle = 'rgba(255,40,70,' + (cam.flash * 0.42).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    // low-life pulse
    if (state === 'playing' && lives === 1 && !player.dead) {
      var a = 0.1 + 0.08 * Math.sin(t * 6);
      var g2 = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 0.95);
      g2.addColorStop(0, 'rgba(255,40,70,0)');
      g2.addColorStop(1, 'rgba(255,40,70,' + a.toFixed(3) + ')');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawSky(t);
    drawFar();
    drawMid(t);
    drawNear();
    drawRain(t);
    ctx.save();
    var sx = 0, sy = 0;
    if (cam.shake > 0) { sx = (Math.random() * 2 - 1) * cam.shake * 0.6; sy = (Math.random() * 2 - 1) * cam.shake * 0.5; }
    ctx.translate(-cam.x + sx, sy);
    if (world) {
      drawDecor(t);
      drawGround();
      drawPlatforms(t);
      drawMarkers();
      drawBarrels();
      drawCrates();
      drawPickups();
      drawEnemies(t);
      if (boss) { if (boss.kind === 'tank') drawTank(boss, t); else drawHeli(boss, t); }
      drawPlayer(t);
      drawNades();
      drawShells();
      drawRockets();
      drawPbullets();
      drawEbullets();
      drawExplosions();
      drawRings();
      drawParticles();
      drawTexts();
    }
    ctx.restore();
    drawForeground(t);
    drawBanners();
  }

  /* ===================================================================== DOM: HUD, screens, i18n */
  var audio = new window.SlugAudio();
  audio.setMuted(!!save.muted);

  var hudCache = { stage: -1, score: -1, lives: -1, gren: -1, weapon: '', ammo: -1, prog: -1, bossName: '', bossPct: -1, bossShow: null, force: false };

  function updateHud() {
    if (!player || !world) return;
    var c = hudCache;
    if (c.force || c.stage !== stage) { c.stage = stage; $('hud-stage').textContent = stage; }
    var sc = Math.round(score);
    if (c.score !== sc) { c.score = sc; $('hud-score').textContent = fmt(sc); }
    if (c.force || c.lives !== lives) {
      c.lives = lives;
      var lis = $('hud-lives').children;
      for (var i = 0; i < lis.length; i++) lis[i].classList.toggle('off', i >= lives);
    }
    if (c.force || c.gren !== grenades) {
      c.gren = grenades;
      $('hud-gren').textContent = grenades;
      $('hud-gren').parentNode.classList.toggle('low', grenades <= 2);
    }
    if (c.force || c.weapon !== weapon || c.ammo !== ammo) {
      c.weapon = weapon; c.ammo = ammo;
      var w = WEAPONS[weapon];
      var chip = $('hud-weapon');
      chip.className = 'weapon-chip w-' + weapon;
      $('hud-weapon-key').textContent = w.letter || '∞';
      $('hud-weapon-name').textContent = I18N[lang]['w' + weapon.charAt(0).toUpperCase() + weapon.slice(1)] || w.label;
      var pct = weapon === 'blaster' ? 100 : clamp(ammo / w.ammo * 100, 0, 100);
      $('hud-ammo-fill').style.width = pct.toFixed(0) + '%';
    }
    var prog = (bossLock || waveState !== 'run') ? 1 : clamp(player.x / (world.bossX + CFG.BOSS_TRIGGER), 0, 1);
    var pctI = Math.round(prog * 100);
    if (c.force || c.prog !== pctI) { c.prog = pctI; $('hud-progress').style.width = pctI + '%'; $('hud-progress-lbl').textContent = pctI + '%'; }
    var b = boss;
    if (c.force || (!!b) !== c.bossShow) {
      c.bossShow = !!b;
      $('boss-bar').classList.toggle('hidden', !b);
    }
    if (b) {
      var bp = Math.round(clamp(b.hp / b.maxHp, 0, 1) * 100);
      if (c.force || c.bossName !== b.name) { c.bossName = b.name; $('boss-name').textContent = b.name; }
      if (c.force || c.bossPct !== bp) { c.bossPct = bp; $('boss-fill').style.width = bp + '%'; }
    } else { c.bossName = ''; c.bossPct = -1; }
    c.force = false;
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
    $('over-best').textContent = fmt(save.bestScore || 0);
    $('clear-title').textContent = L.clearTitle.replace('{n}', stage);
    $('btn-continue').textContent = L.continueBtn.replace('{n}', stage);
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
  }

  /* ===================================================================== touch controls */
  function resetTouchState() {
    input.touch.dx = 0; input.touch.dy = 0; input.touch.fire = false; input.touch.pid = null;
    var pad = $('pad'), knob = $('pad-knob');
    if (pad) pad.classList.remove('active');
    if (knob) knob.style.transform = '';
    var ids = ['btn-fire', 'btn-jump', 'btn-gren'];
    for (var i = 0; i < ids.length; i++) { var el = $(ids[i]); if (el) el.classList.remove('active'); }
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
    function up(e) { el.classList.remove('active'); onUp(e); }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function bindUi() {
    padEl = $('pad');
    knobEl = $('pad-knob');

    $('btn-play').addEventListener('click', function (e) { e.currentTarget.blur(); newGame(); });
    $('btn-continue').addEventListener('click', function (e) { e.currentTarget.blur(); continueRun(); });
    $('btn-newgame').addEventListener('click', function (e) { e.currentTarget.blur(); newGame(); });
    $('btn-resume').addEventListener('click', function (e) { e.currentTarget.blur(); resume(); });
    $('btn-restart-stage').addEventListener('click', function (e) { e.currentTarget.blur(); restartStage(); });
    $('btn-quit').addEventListener('click', function (e) { e.currentTarget.blur(); toMenu(); });
    $('btn-next').addEventListener('click', function (e) { e.currentTarget.blur(); nextStage(); });
    $('btn-clear-menu').addEventListener('click', function (e) { e.currentTarget.blur(); toMenu(); });
    $('btn-over-menu').addEventListener('click', function (e) { e.currentTarget.blur(); toMenu(); });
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

    bindHoldButton($('btn-fire'), function () { input.touch.fire = true; }, function () { input.touch.fire = false; });
    bindHoldButton($('btn-jump'), function () { if (state === 'playing') input.jumpBuf = 0.13; }, function () {});
    bindHoldButton($('btn-gren'), function () { if (state === 'playing') input.grenBuf = 0.13; }, function () {});

    window.addEventListener('keydown', function (e) {
      var k = e.code;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Space') e.preventDefault();
      var repeat = e.repeat;
      input.keys[k] = true;
      if (repeat) return;
      audio.resume();
      if (k === 'Space' || k === 'KeyK' || k === 'KeyX') {
        if (state === 'start') { newGame(); return; }
        if (state === 'over') { continueRun(); return; }
        if (state === 'clear') { nextStage(); return; }
        if (state === 'paused') { resume(); return; }
        if (state === 'playing') input.jumpBuf = 0.13;
        return;
      }
      if (k === 'Enter' || k === 'NumpadEnter') {
        if (state === 'start') { newGame(); return; }
        if (state === 'over') { continueRun(); return; }
        if (state === 'clear') { nextStage(); return; }
        if (state === 'paused') { resume(); return; }
        return;
      }
      if (k === 'KeyL' || k === 'KeyC') { if (state === 'playing') input.grenBuf = 0.13; return; }
      if (k === 'KeyP' || k === 'Escape') { if (state === 'playing') pause(); else if (state === 'paused') resume(); return; }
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
  var api = { version: VERSION, CFG: CFG, WEAPONS: WEAPONS, ENEMY: ENEMY };
  Object.defineProperties(api, {
    state: { get: function () { return state; } },
    stage: { get: function () { return stage; } },
    score: { get: function () { return Math.round(score); } },
    lives: { get: function () { return lives; } },
    grenades: { get: function () { return grenades; } },
    weapon: { get: function () { return weapon; } },
    ammo: { get: function () { return ammo === Infinity ? -1 : ammo; } },
    kills: { get: function () { return kills; } },
    stageKills: { get: function () { return stageKills; } },
    gameTime: { get: function () { return gameTime; } },
    stageTime: { get: function () { return stageTime; } },
    waveState: { get: function () { return waveState; } },
    boss: { get: function () { return boss ? { kind: boss.kind, name: boss.name, hp: boss.hp, maxHp: boss.maxHp, x: boss.x, y: boss.y, dead: boss.dead, deathT: boss.deathT, phase: boss.phase, entering: boss.entering, telegraph: boss.telegraph, telegraphKind: boss.telegraphKind, burst: boss.burst, drops: boss.drops, bob: boss.bob || 0, addT: boss.addT, mgT: boss.mgT, rocketT: boss.rocketT, cannonT: boss.cannonT, volleyT: boss.volleyT, smokeT: boss.smokeT || 0 } : null; } },
    player: { get: function () { return player; } },
    enemies: { get: function () { return enemies.filter(function (e) { return !e.dead; }).map(function (e) { return { id: e.id, type: e.type, x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp, face: e.face, shieldHp: e.shieldHp, telegraph: e.telegraph, cd: e.cd, burst: e.burst, windup: e.windup, slash: e.slash }; }); } },
    enemyCount: { get: function () { var n = 0; for (var i = 0; i < enemies.length; i++) if (!enemies[i].dead) n++; return n; } },
    pbulletCount: { get: function () { return pbullets.length; } },
    pbullets: { get: function () { return pbullets.map(function (b) { return { x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), kind: b.kind }; }); } },
    ebulletCount: { get: function () { return ebullets.length; } },
    ebullets: { get: function () { return ebullets.map(function (b) { return { x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy) }; }); } },
    shellCount: { get: function () { return shells.length; } },
    rocketCount: { get: function () { return rockets.length; } },
    nadeCount: { get: function () { return nades.length; } },
    nades: { get: function () { return nades.map(function (g) { return { x: Math.round(g.x), y: Math.round(g.y), fuse: +g.fuse.toFixed(2) }; }); } },
    pickupCount: { get: function () { return pickups.length; } },
    pickups: { get: function () { return pickups.map(function (p) { return { kind: p.kind, x: Math.round(p.x), y: Math.round(p.y), t: p.t }; }); } },
    explosionCount: { get: function () { return explosions.length; } },
    markerCount: { get: function () { return markers.length; } },
    barrelCount: { get: function () { return world ? world.barrels.filter(function (b) { return !b.dead; }).length : 0; } },
    crateCount: { get: function () { return world ? world.crates.filter(function (c) { return !c.dead; }).length : 0; } },
    worldInfo: { get: function () { return world ? { stage: world.stage, bossX: world.bossX, W: world.W, platforms: world.platforms.length, crates: world.crates.length, barrels: world.barrels.length } : null; } },
    platforms: { get: function () { return world ? world.platforms : []; } },
    camX: { get: function () { return cam.x; } },
    save: { get: function () { return JSON.parse(JSON.stringify(save)); } },
    lang: { get: function () { return lang; } },
    events: { get: function () { return events.slice(); } },
    bossLock: { get: function () { return bossLock; } },
    wave: { get: function () { return director.wave; } },
    invincible: { get: function () { return flags.invincible; } },
    frozen: { get: function () { return flags.frozen; } },
    directorInterval: { get: function () { return director.interval; } },
    audioState: { get: function () { return { ctx: audio.ctx ? audio.ctx.state : 'none', music: audio.musicOn, muted: audio.muted, bpm: audio.bpm }; } }
  });

  api.debug = {
    freeze: function (b) { flags.frozen = !!b; if (!b) lastT = performance.now(); },
    newGame: function () { newGame(); },
    startStage: function (n) { startStage(n); },
    nextStage: function () { nextStage(); },
    continueRun: function () { continueRun(); },
    endRun: function () { if (state === 'playing') endRun(); },
    pause: function () { pause(); },
    resume: function () { resume(); },
    toMenu: function () { toMenu(); },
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
    setSeed: function (n) { seedRng(n); },
    setPlayer: function (x, y) {
      player.x = x;
      if (y !== undefined) { player.y = y; player.vy = 0; player.onGround = false; player.groundPlat = null; }
      cam.x = bossLock ? world.bossX : clamp(player.x - 300, 0, world.bossX);
    },
    setFacing: function (f) { player.facing = f < 0 ? -1 : 1; },
    spawnEnemy: function (type, x, opts) { var e = spawnEnemy(type, x, opts || {}); return e ? { id: e.id, type: e.type, hp: e.hp, x: e.x } : null; },
    clearEnemies: function () { enemies.length = 0; },
    killAll: function () { for (var i = 0; i < enemies.length; i++) killEnemy(enemies[i], 'debug'); },
    damageBoss: function (n) { if (boss) damageBoss(n); },
    forceBoss: function () {
      if (!boss && waveState === 'run') {
        player.x = world.bossX + CFG.BOSS_TRIGGER; player.y = GROUND_Y; player.onGround = true; player.groundPlat = null; player.vy = 0;
        cam.x = world.bossX;
        checkBossTrigger(0);
        bossWarnT = 0.02;
      }
    },
    skipWarn: function () { if (waveState === 'warn') bossWarnT = 0.01; },
    setWeapon: function (k, n) {
      if (!WEAPONS[k]) return false;
      weapon = k; ammo = (n !== undefined) ? n : WEAPONS[k].ammo;
      hudCache.force = true; updateHud(); return true;
    },
    setAmmo: function (n) { ammo = n; hudCache.force = true; },
    addGrenades: function (n) { grenades = clamp(grenades + n, 0, CFG.GRENADES_MAX); hudCache.force = true; updateHud(); },
    setLives: function (n) { lives = clamp(n, 0, CFG.LIVES_START); hudCache.force = true; updateHud(); },
    setScore: function (n) { score = n; updateHud(); },
    hurtPlayer: function () { player.invuln = 0; return playerHit('debug'); },
    killPlayer: function () { lives = 1; player.invuln = 0; return playerHit('debug'); },
    clearBullets: function () { ebullets.length = 0; shells.length = 0; rockets.length = 0; markers.length = 0; pbullets.length = 0; nades.length = 0; },
    clearProps: function () { if (world) { world.crates.length = 0; world.barrels.length = 0; } pickups.length = 0; },
    spawnEBullet: function (x, y, ang, speed) { return spawnEBullet(x, y, ang, speed); },
    spawnPickup: function (kind, x, y) { var p = spawnPickup(kind, x, y); return { kind: p.kind, x: p.x, y: p.y }; },
    spawnBarrel: function (x, y) { var b = spawnBarrel(x, y === undefined ? GROUND_Y : y); return { id: b.id, x: b.x }; },
    spawnCrate: function (x, y, letter) { var c = spawnCrate(x, y === undefined ? GROUND_Y : y, letter); return { id: c.id, x: c.x, hp: c.hp }; },
    fireOnce: function () { fireWeapon(); },
    grenade: function () { return throwGrenade(); },
    explodeAt: function (x, y) { explosion(x, y, CFG.GRENADE_RADIUS, 'friendly'); },
    triggerBarrelAt: function (x) { for (var i = 0; i < world.barrels.length; i++) { if (Math.abs(world.barrels[i].x - x) < 20) { triggerBarrel(world.barrels[i], 0); return true; } } return false; },
    setDirector: function (t, interval) { director.t = t; if (interval !== undefined) director.interval = interval; },
    setWaveState: function (s) { waveState = s; }
  };
  window.__SLUG__ = api;

  /* ===================================================================== boot */
  function boot() {
    fitStage();
    bindUi();
    state = 'start';
    seedRng(0x51A60000 + 7919 + 17);
    world = generateStage(1);
    player = newPlayer();
    player.x = 150; player.y = GROUND_Y;
    showScreen('start');
    refreshDom();
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    document.body.classList.toggle('touch-device', !!isTouch);
    window.requestAnimationFrame(frame);
  }

  boot();
})();
