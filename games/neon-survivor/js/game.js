/* NEON SURVIVOR — 무한 탄막 서바이벌 (v1.0.0)
   Original top-down auto-attack survival game (Vampire-Survivors-like).
   Vanilla JS + Canvas 2D + Web Audio API. All art is drawn procedurally;
   no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 900;
  var TAU = Math.PI * 2;
  var SAVE_KEY = 'neonsurvivor.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

  // ------------------------------------------------------------------ rules / tables
  var MAX_ENEMIES = 260;

  var PERM = {
    vit: { max: 5, cost: [25, 50, 95, 160, 250] },
    pow: { max: 5, cost: [35, 70, 130, 210, 320] },
    spd: { max: 4, cost: [25, 55, 105, 175] },
    mag: { max: 4, cost: [20, 45, 85, 145] },
    ins: { max: 4, cost: [30, 60, 110, 180] },
    rev: { max: 1, cost: [350] }
  };
  var PERM_ORDER = ['vit', 'pow', 'spd', 'mag', 'ins', 'rev'];

  var WEAPONS = {
    blaster: { max: 5 },
    orbit: { max: 5 },
    aura: { max: 5 },
    missile: { max: 5 },
    beam: { max: 5 },
    nova: { max: 5 },
    drone: { max: 4 }
  };
  var WEAPON_ORDER = ['blaster', 'orbit', 'aura', 'missile', 'beam', 'nova', 'drone'];
  var MAX_WEAPONS = 6;
  var WEAPON_ICON = { blaster: '✦', orbit: '🌀', aura: '⚡', missile: '🚀', beam: '🔆', nova: '💥', drone: '🛸' };

  var PASSIVES = {
    power: { max: 5 },
    haste: { max: 5 },
    magnet: { max: 5 },
    swift: { max: 4 },
    vital: { max: 5 },
    insight: { max: 4 }
  };
  var PASSIVE_ORDER = ['power', 'haste', 'magnet', 'swift', 'vital', 'insight'];
  var PASSIVE_ICON = { power: '🔥', haste: '⏩', magnet: '🧲', swift: '👟', vital: '❤️', insight: '📘' };

  var ETYPES = {
    orb: { hp: 7, spd: 58, r: 13, dmg: 9, xp: 1, coin: 0.14, col: '#ff4fd2' },
    dart: { hp: 4, spd: 112, r: 10, dmg: 6, xp: 1, coin: 0.12, col: '#ffb347' },
    tank: { hp: 28, spd: 40, r: 20, dmg: 15, xp: 3, coin: 0.3, col: '#9a7bff' },
    boss: { hp: 230, spd: 44, r: 34, dmg: 22, xp: 25, coin: 1, col: '#ff3b5c' }
  };

  var RANK_T = [0, 30, 60, 120, 180, 300];

  var WSTATS = {
    blaster: function (l) { return { cd: 0.82 - 0.07 * (l - 1), dmg: 10 + 4 * (l - 1), shots: 1 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0), pierce: (l >= 2 ? 1 : 0) + (l >= 4 ? 1 : 0) }; },
    orbit: function (l) { return { count: 2 + Math.ceil(l / 2), radius: 60 + 5 * l, dmg: 11 + 4 * (l - 1), spin: 2.5 + 0.22 * l }; },
    aura: function (l) { return { radius: 84 + 15 * l, tick: 0.58 - 0.03 * l, dmg: 7 + 4 * (l - 1) }; },
    missile: function (l) { return { cd: 2.0 - 0.14 * (l - 1), count: 1 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0), dmg: 22 + 9 * (l - 1), aoe: 52 + 5 * l }; },
    beam: function (l) { return { cd: 2.3 - 0.15 * (l - 1), dmg: 28 + 12 * (l - 1), width: 16 + 2 * l, len: 820 }; },
    nova: function (l) { return { cd: 3.1 - 0.2 * (l - 1), radius: 130 + 24 * l, dmg: 14 + 6 * (l - 1), knock: 70 + 8 * l }; },
    drone: function (l) { return { cd: 0.9 - 0.08 * (l - 1), dmg: 6 + 3 * (l - 1), count: 1 + (l >= 3 ? 1 : 0) + (l >= 4 ? 1 : 0) }; }
  };

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON SURVIVOR — 무한 탄막 서바이벌 | 자동 공격 뱀서라이크 HTML5 웹게임',
      canvasLabel: 'NEON SURVIVOR 게임 화면',
      logoSub: '무한 탄막 서바이벌',
      tagline: '이동만 하세요. 공격은 알아서 합니다!',
      how1t: '이동', how1d: 'WASD · 방향키 · 드래그',
      how2t: '자동 공격', how2d: '무기가 가까운 적을 알아서 공격',
      how3t: '레벨업', how3d: '경험치를 모으면 3지선다 강화!',
      best: '최고 생존 시간', bestShort: '최고', play: '생존 시작', playAgain: '한 판 더!',
      shop: '영구 강화', menu: '메인 화면으로',
      keysHint: 'WASD/방향키 이동 · P 일시정지 · M 소리 · Enter 시작',
      pauseHint: 'P / Esc 로도 계속할 수 있어요',
      retryHint: 'Enter / Space로 다시 시작',
      paused: '잠깐 휴식', pauseNote: '생존을 잠시 멈췄어요.', resume: '계속하기', restart: '처음부터',
      levelUpSub: '강화를 하나 선택하세요', cardHint: '터치 · 클릭 · 1 ~ 3 키로 선택',
      shopTitle: '영구 강화 상점', wallet: '내 코인', back: '돌아가기',
      gameOver: '생존 종료', newBest: '신기록!', rankLabel: '오늘의 등급',
      timeLabel: '생존 시간', killsLabel: '처치한 적', levelLabel: '도달 레벨', coinsLabel: '모은 코인',
      cardNew: 'NEW!', cardLv: 'Lv {a} → {b}', cardMax: 'MAX',
      healName: '응급 회복', healDesc: '체력을 45 회복합니다.',
      bonusName: '보너스 코인', bonusDesc: '코인 15개를 즉시 획득합니다.',
      ranks: ['신입 생존자', '네온 순찰자', '탄막 회피러', '야간 학살자', '무한 웨이브 마스터', '전설의 서바이버'],
      rankDesc: ['아직 30초도 버티지 못했어요. 한 판 더!', '감을 잡았네요. 이제 1분을 노려봐요.', '1분 생존! 레벨업 선택이 힘을 발휘하기 시작합니다.', '2분 돌파! 보스를 잡는 손맛이 붙었어요.', '3분 생존! 이쯤이면 네온 거리의 지배자입니다.', '5분 이상! 전설로 남을 생존 기록입니다.'],
      bossBanner: '⚠ BOSS 등장!', bossDown: 'BOSS 격파!', reviveBanner: '부활!', waveBanner: 'WAVE {n}',
      w_blaster: '네온 블래스터', w_blaster_d: '가장 가까운 적을 자동 조준해 연사합니다.',
      w_orbit: '궤도 블레이드', w_orbit_d: '몸 주위를 도는 회전 칼날이 닿는 적을 베어냅니다.',
      w_aura: '번개 오라', w_aura_d: '주기적으로 주변 적 전체에게 번개를 내리칩니다.',
      w_missile: '유도 미사일', w_missile_d: '적을 추적하는 미사일을 발사해 폭발시킵니다.',
      w_beam: '레이저 빔', w_beam_d: '가장 가까운 적을 향해 관통하는 레이저를 쏩니다.',
      w_nova: '충격파 노바', w_nova_d: '퍼져 나가는 충격파가 적을 밀쳐내며 피해를 줍니다.',
      w_drone: '서포트 드론', w_drone_d: '함께 날아다니는 드론이 추가로 사격합니다.',
      p_power: '화력 강화', p_power_d: '모든 무기 공격력 +15%',
      p_haste: '연사 가속', p_haste_d: '모든 무기 공격 속도 +10%',
      p_magnet: '자석 코어', p_magnet_d: '경험치·코인 획득 범위 +30%',
      p_swift: '스프린트', p_swift_d: '이동 속도 +7%',
      p_vital: '강화 장갑', p_vital_d: '최대 체력 +22 (즉시 22 회복)',
      p_insight: '전술 분석', p_insight_d: '경험치 획득 +18%',
      perm_vit: '기본 체력', perm_vit_d: '시작 최대 체력 +12',
      perm_pow: '기본 화력', perm_pow_d: '모든 공격력 +7%',
      perm_spd: '기본 이동 속도', perm_spd_d: '이동 속도 +5%',
      perm_mag: '기본 자석', perm_mag_d: '획득 범위 +15%',
      perm_ins: '기본 학습', perm_ins_d: '경험치 획득 +8%',
      perm_rev: '부활 모듈', perm_rev_d: '한 판에 1회, 체력 50%로 부활'
    },
    en: {
      docTitle: 'NEON SURVIVOR — Infinite Bullet-Hell Survival | Free HTML5 Auto-Attack Game',
      canvasLabel: 'NEON SURVIVOR game screen',
      logoSub: 'INFINITE SURVIVAL',
      tagline: 'Just move. Your weapons do the rest!',
      how1t: 'MOVE', how1d: 'WASD · Arrows · Drag',
      how2t: 'AUTO-ATTACK', how2d: 'Weapons fire at nearby foes by themselves',
      how3t: 'LEVEL UP', how3d: 'Collect XP and pick 1 of 3 upgrades!',
      best: 'Best survival time', bestShort: 'Best', play: 'START RUN', playAgain: 'PLAY AGAIN!',
      shop: 'UPGRADES', menu: 'Main menu',
      keysHint: 'WASD/Arrows move · P pause · M sound · Enter start',
      pauseHint: 'P / Esc also resumes',
      retryHint: 'Press Enter / Space to retry',
      paused: 'PAUSED', pauseNote: 'Taking a short break.', resume: 'RESUME', restart: 'RESTART',
      levelUpSub: 'Choose one upgrade', cardHint: 'Tap · click · keys 1 ~ 3',
      shopTitle: 'Permanent Upgrades', wallet: 'My coins', back: 'Back',
      gameOver: 'RUN OVER', newBest: 'NEW BEST!', rankLabel: "Today's rank",
      timeLabel: 'Time survived', killsLabel: 'Enemies defeated', levelLabel: 'Level reached', coinsLabel: 'Coins earned',
      cardNew: 'NEW!', cardLv: 'Lv {a} → {b}', cardMax: 'MAX',
      healName: 'Field Medkit', healDesc: 'Restore 45 HP right now.',
      bonusName: 'Bonus Coins', bonusDesc: 'Gain 15 coins instantly.',
      ranks: ['Fresh Survivor', 'Neon Patroller', 'Bullet Dodger', 'Night Slayer', 'Endless Wave Master', 'Legendary Survivor'],
      rankDesc: ['Didn\'t last 30 seconds yet. One more run!', 'Getting the hang of it. Aim for one minute.', 'One minute in! Your upgrade picks start to shine.', 'Past two minutes! Beating bosses feels great.', 'Three minutes! You own the neon streets now.', 'Over five minutes — a legendary run.'],
      bossBanner: '⚠ BOSS INCOMING!', bossDown: 'BOSS DEFEATED!', reviveBanner: 'REVIVED!', waveBanner: 'WAVE {n}',
      w_blaster: 'Neon Blaster', w_blaster_d: 'Auto-aims and fires at the nearest enemy.',
      w_orbit: 'Orbit Blades', w_orbit_d: 'Spinning blades around you slice anything they touch.',
      w_aura: 'Storm Aura', w_aura_d: 'Periodically zaps every enemy around you.',
      w_missile: 'Homing Missiles', w_missile_d: 'Launches missiles that chase enemies and explode.',
      w_beam: 'Laser Beam', w_beam_d: 'Fires a piercing laser at the nearest enemy.',
      w_nova: 'Shock Nova', w_nova_d: 'An expanding shockwave damages and knocks back foes.',
      w_drone: 'Support Drones', w_drone_d: 'Little drones fly with you and add extra fire.',
      p_power: 'Power Up', p_power_d: 'All weapon damage +15%',
      p_haste: 'Rapid Fire', p_haste_d: 'All weapon attack speed +10%',
      p_magnet: 'Magnet Core', p_magnet_d: 'XP and coin pickup range +30%',
      p_swift: 'Sprint', p_swift_d: 'Move speed +7%',
      p_vital: 'Reinforced Plating', p_vital_d: 'Max HP +22 (heals 22 now)',
      p_insight: 'Tactical Analysis', p_insight_d: 'XP gain +18%',
      perm_vit: 'Base HP', perm_vit_d: 'Starting max HP +12',
      perm_pow: 'Base Power', perm_pow_d: 'All damage +7%',
      perm_spd: 'Base Speed', perm_spd_d: 'Move speed +5%',
      perm_mag: 'Base Magnet', perm_mag_d: 'Pickup range +15%',
      perm_ins: 'Base Study', perm_ins_d: 'XP gain +8%',
      perm_rev: 'Revive Module', perm_rev_d: 'Once per run, revive at 50% HP'
    }
  };

  // ------------------------------------------------------------------ save data
  function defaultSave() {
    return { v: 1, bestTime: 0, bestKills: 0, coins: 0, runs: 0, totalKills: 0, upgrades: { vit: 0, pow: 0, spd: 0, mag: 0, ins: 0, rev: 0 }, muted: false, lang: 'ko' };
  }
  function loadSave() {
    var d = defaultSave();
    try {
      var raw = global.localStorage && global.localStorage.getItem(SAVE_KEY);
      if (!raw) return d;
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        if (typeof o.bestTime === 'number') d.bestTime = o.bestTime;
        if (typeof o.bestKills === 'number') d.bestKills = o.bestKills;
        if (typeof o.coins === 'number') d.coins = o.coins;
        if (typeof o.runs === 'number') d.runs = o.runs;
        if (typeof o.totalKills === 'number') d.totalKills = o.totalKills;
        if (o.upgrades && typeof o.upgrades === 'object') {
          for (var k in d.upgrades) if (typeof o.upgrades[k] === 'number') d.upgrades[k] = o.upgrades[k];
        }
        if (typeof o.muted === 'boolean') d.muted = o.muted;
        if (o.lang === 'ko' || o.lang === 'en') d.lang = o.lang;
      }
    } catch (e) { /* ignore corrupt save */ }
    return d;
  }
  function writeSave() {
    try { global.localStorage && global.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }
  var save = loadSave();

  // ------------------------------------------------------------------ runtime state
  var canvas = null, ctx = null, stageEl = null, vignette = null;
  var audio = null;
  var state = 'start';          // start | playing | levelup | paused | over
  var frozen = false;
  var rng = Math.random;
  var now = 0;                  // seconds in current run (also weapon clock)
  var eid = 1;
  var run = null;
  var player = { x: 0, y: 0, r: 14, hp: 100, maxHp: 100, inv: 0, level: 1, xp: 0, dirX: 0, dirY: 1 };
  var enemies = [], shots = [], pickups = [], particles = [], floaters = [], effects = [];
  var weapons = {}, passives = {}, wt = {};
  var offers = [];
  var spawnT = 0, nextBoss = 90, shake = 0, banner = null, flashT = 0;
  var lastKillSfx = -1, lastHurtT = -1, lastPickupSfx = -1;
  var shopReturn = 'start';
  var input = { keys: {}, joy: { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0, kx: 0, ky: 0 }, dbg: null, god: false, noSpawn: false };

  function el(id) { return document.getElementById(id); }
  function t(key) {
    var d = I18N[save.lang] || I18N.ko;
    if (d[key] !== undefined) return d[key];
    if (I18N.ko[key] !== undefined) return I18N.ko[key];
    return key;
  }
  function fmtTime(sec) {
    sec = Math.max(0, sec || 0);
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function rankIndex(time) {
    var idx = 0;
    for (var i = 0; i < RANK_T.length; i++) if (time >= RANK_T[i]) idx = i;
    return idx;
  }
  function xpNeed(l) { return Math.floor(6 + 4 * (l - 1) + 0.55 * (l - 1) * (l - 1)); }
  function waveNum() { return Math.floor(run.time / 30) + 1; }

  function getStats() {
    var p = passives;
    var u = save.upgrades;
    return {
      dmgMult: (1 + 0.15 * p.power) * (1 + 0.07 * u.pow),
      cdMult: Math.max(0.35, 1 - 0.10 * p.haste),
      magnet: 58 * (1 + 0.30 * p.magnet) * (1 + 0.15 * u.mag),
      speed: 155 * (1 + 0.07 * p.swift) * (1 + 0.05 * u.spd),
      xpMult: (1 + 0.18 * p.insight) * (1 + 0.08 * u.ins),
      maxHp: Math.round(100 + 22 * p.vital + 12 * u.vit)
    };
  }

  // ------------------------------------------------------------------ run setup
  function resetRun() {
    now = 0; eid = 1;
    run = { time: 0, kills: 0, coins: 0, revives: (save.upgrades.rev || 0) > 0 ? 1 : 0, bossN: 0, wave: 1, banked: false, earned: 0, bonus: 0, newBest: false };
    enemies.length = 0; shots.length = 0; pickups.length = 0; particles.length = 0; floaters.length = 0; effects.length = 0;
    weapons = { blaster: 1, orbit: 0, aura: 0, missile: 0, beam: 0, nova: 0, drone: 0 };
    passives = { power: 0, haste: 0, magnet: 0, swift: 0, vital: 0, insight: 0 };
    wt = { blaster: 0.12, missile: 0.5, beam: 0.9, nova: 1.1, aura: 0.25, drone: 0.3 };
    player.x = 0; player.y = 0; player.r = 14; player.inv = 1.2; player.level = 1; player.xp = 0; player.dirX = 0; player.dirY = 1;
    player.maxHp = getStats().maxHp; player.hp = player.maxHp;
    spawnT = 0.7; nextBoss = 90; shake = 0; banner = null; flashT = 0;
    offers = [];
    input.dbg = null; input.god = false; input.noSpawn = false;
    input.joy.active = false; input.joy.x = 0; input.joy.y = 0;
  }

  // ------------------------------------------------------------------ spawning
  // First ~15s stay gentle; after that the spawn pace tightens sharply every wave.
  function spawnInterval() { return Math.max(0.11, 0.82 - now * 0.0072); }
  function spawnBatch() { return Math.min(9, 1 + Math.floor(Math.max(0, now - 15) / 26)); }
  function pickType() {
    var r = rng();
    if (now < 15) return 'orb';
    if (now < 35) return r < 0.68 ? 'orb' : 'dart';
    if (now < 75) return r < 0.5 ? 'orb' : (r < 0.82 ? 'dart' : 'tank');
    return r < 0.36 ? 'orb' : (r < 0.72 ? 'dart' : 'tank');
  }
  function makeEnemy(type, x, y) {
    var d = ETYPES[type] || ETYPES.orb;
    var hpScale = 1 + Math.pow(now / 40, 1.18);
    var elite = type !== 'boss' && now > 45 && rng() < Math.min(0.16, 0.03 + (now - 45) / 900);
    var e = {
      id: eid++, type: type, x: x, y: y, r: d.r + (elite ? 3 : 0), col: elite ? '#ffd24a' : d.col,
      hp: Math.max(1, Math.round(d.hp * hpScale * (elite ? 2.6 : 1))), maxHp: 1,
      spd: d.spd * (1 + now / 700) * (elite ? 1.12 : 1), dmg: d.dmg * (1 + now / 190) * (elite ? 1.25 : 1), xp: d.xp * (elite ? 3 : 1),
      elite: elite, isBoss: type === 'boss', flash: 0, kbx: 0, kby: 0, hitOrbitT: -9, hitNovaT: -9, dead: false
    };
    e.maxHp = e.hp;
    return e;
  }
  function spawnAt(type, x, y) {
    if (type !== 'boss' && enemies.length >= MAX_ENEMIES) return null;
    var e = makeEnemy(type, x, y);
    enemies.push(e);
    return e;
  }
  function spawnRing(type) {
    if (enemies.length >= MAX_ENEMIES && type !== 'boss') return null;
    var a = rng() * TAU;
    var dist = 560 + rng() * 70;
    return spawnAt(type, player.x + Math.cos(a) * dist, player.y + Math.sin(a) * dist);
  }
  function spawnBoss() {
    run.bossN++;
    var a = rng() * TAU;
    var e = spawnAt('boss', player.x + Math.cos(a) * 560, player.y + Math.sin(a) * 560);
    if (!e) return null;
    e.hp = e.maxHp = Math.round((270 + 65 * (run.bossN - 1)) * (1 + now / 60));
    e.r = 34 + 4 * Math.min(4, run.bossN - 1);
    e.spd = e.spd * (1 + 0.08 * (run.bossN - 1));
    e.dmg = 22 * (1 + now / 190) * (1 + 0.15 * (run.bossN - 1));
    e.xp = 25 + 10 * (run.bossN - 1);
    banner = { text: t('bossBanner'), t: 0, dur: 2.0, col: '#ff5c7a' };
    shake = Math.max(shake, 8);
    audio.boss();
    return e;
  }

  // ------------------------------------------------------------------ combat helpers
  function nearestEnemies(x, y, range, count, skip) {
    var out = [];
    var r2 = range * range;
    var cand = [];
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      var dx = e.x - x, dy = e.y - y;
      var d2 = dx * dx + dy * dy;
      if (d2 <= r2 && (!skip || skip.indexOf(e.id) < 0)) cand.push({ e: e, d2: d2 });
    }
    cand.sort(function (a, b) { return a.d2 - b.d2; });
    for (var k = 0; k < cand.length && k < count; k++) out.push(cand[k].e);
    return out;
  }
  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var u = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
    u = Math.max(0, Math.min(1, u));
    var qx = x1 + u * dx, qy = y1 + u * dy;
    return Math.hypot(px - qx, py - qy);
  }
  function addFloater(x, y, text, col, size) {
    if (floaters.length > 60) floaters.shift();
    floaters.push({ x: x, y: y, text: text, col: col || '#fff', size: (size || 15) + 1, life: 0.6, max: 0.6, pop: 1 });
  }
  function burst(x, y, col, n) {
    if (particles.length > 320) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, sp = 60 + Math.random() * 220;
      particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + Math.random() * 0.3, max: 0.6, col: col, size: 2 + Math.random() * 2.6 });
    }
  }
  function damageEnemy(e, base) {
    if (e.dead) return;
    var s = getStats();
    var dmg = Math.max(1, Math.round(base * s.dmgMult));
    e.hp -= dmg;
    e.flash = 0.09;
    burst(e.x, e.y, e.isBoss || e.elite ? '#ffe14d' : '#ffffff', 2);
    if (floaters.length < 46 && (e.isBoss || e.elite || dmg >= 12 || rng() < 0.24)) addFloater(e.x + (rng() - 0.5) * 12, e.y - e.r - 6, String(dmg), e.isBoss ? '#ffd24a' : (e.elite ? '#ffe9a8' : '#ffffff'), e.isBoss ? 22 : (e.elite ? 18 : 16));
    if (e.hp <= 0) killEnemy(e);
  }
  function killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    run.kills++;
    dropPickup('xp', e.x, e.y, e.xp);
    if (rng() < Math.min(0.9, (ETYPES[e.type] ? ETYPES[e.type].coin : 0.1) * (e.elite ? 1.6 : 1))) dropPickup('coin', e.x, e.y, 1);
    if (e.isBoss) {
      for (var k = 0; k < 4; k++) dropPickup('coin', e.x, e.y, 1);
      dropPickup('heart', e.x, e.y, 25);
      banner = { text: t('bossDown'), t: 0, dur: 1.6, col: '#ffd24a' };
      shake = Math.max(shake, 16);
    } else if (rng() < 0.018) {
      dropPickup('heart', e.x, e.y, 25);
    }
    burst(e.x, e.y, e.col, e.isBoss ? 40 : (e.elite ? 16 : 10));
    effects.push({ type: 'ring', x: e.x, y: e.y, r: 6, maxR: e.isBoss ? 140 : (e.elite ? 42 : 26), ttl: 0.24, t: 0, col: e.col });
    if (now - lastKillSfx > 0.045) { lastKillSfx = now; audio.kill(); }
  }
  function dropPickup(kind, x, y, v) {
    pickups.push({ kind: kind, x: x, y: y, v: v, r: kind === 'xp' ? 7 : (kind === 'coin' ? 6 : 8), vx: (rng() - 0.5) * 90, vy: (rng() - 0.5) * 90, pulled: false, ph: rng() * TAU });
  }

  function hurtPlayer(rawDmg) {
    if (state !== 'playing' || player.inv > 0 || input.god) return;
    var d = Math.max(1, Math.round(rawDmg));
    player.hp -= d;
    player.inv = 0.8;
    shake = Math.min(18, shake + 10);
    lastHurtT = now;
    addFloater(player.x, player.y - 28, '-' + d, '#ff6b8a', 22);
    audio.hurt();
    updateHud();
    if (player.hp <= 0) {
      if (run.revives > 0) doRevive();
      else gameOver();
    }
  }
  function doRevive() {
    run.revives--;
    var s = getStats();
    player.hp = Math.round(s.maxHp * 0.5);
    player.inv = 2.2;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (e.dead) continue;
      var dx = e.x - player.x, dy = e.y - player.y; var d = Math.hypot(dx, dy) || 1;
      if (d < 260) { e.kbx += dx / d * 620; e.kby += dy / d * 620; }
    }
    effects.push({ type: 'nova', x: player.x, y: player.y, r: 20, maxR: 260, dmg: 0, knock: 0, ttl: 0.5, t: 0, speed: 260 / 0.34, col: '#7dffb0' });
    banner = { text: t('reviveBanner'), t: 0, dur: 1.8, col: '#7dffb0' };
    shake = Math.max(shake, 12);
    audio.revive();
  }
  function bankRun() {
    if (!run || run.banked) return;
    run.banked = true;
    save.coins = (save.coins || 0) + (run.coins || 0);
    if (run.time > (save.bestTime || 0)) save.bestTime = run.time;
    if (run.kills > (save.bestKills || 0)) save.bestKills = run.kills;
    save.runs = (save.runs || 0) + 1;
    save.totalKills = (save.totalKills || 0) + run.kills;
    writeSave();
  }
  function gameOver() {
    state = 'over';
    run.bonus = Math.floor(run.time / 15) + Math.floor(run.kills / 20);
    run.earned = run.coins + run.bonus;
    run.newBest = run.time > (save.bestTime || 0);
    bankRun();
    save.coins += run.bonus;
    writeSave();
    fillOver();
    showOnly('over');
    audio.die();
    updateHud();
  }

  // ------------------------------------------------------------------ level up
  function countWeapons() {
    var n = 0;
    for (var i = 0; i < WEAPON_ORDER.length; i++) if ((weapons[WEAPON_ORDER[i]] || 0) > 0) n++;
    return n;
  }
  function rollOffers() {
    var pool = [];
    var wcount = countWeapons();
    WEAPON_ORDER.forEach(function (k) {
      var lv = weapons[k] || 0;
      if (lv > 0 && lv < WEAPONS[k].max) pool.push({ type: 'weapon', key: k, next: lv + 1 });
      else if (lv === 0 && wcount < MAX_WEAPONS) pool.push({ type: 'weapon', key: k, next: 1, isNew: true });
    });
    PASSIVE_ORDER.forEach(function (k) {
      var lv = passives[k] || 0;
      if (lv < PASSIVES[k].max) pool.push({ type: 'passive', key: k, next: lv + 1 });
    });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var out = pool.slice(0, 3);
    if (out.length < 3) out.push({ type: 'heal' });
    if (out.length < 3) out.push({ type: 'bonus' });
    return out;
  }
  function offerName(o) {
    if (o.type === 'weapon') return t('w_' + o.key);
    if (o.type === 'passive') return t('p_' + o.key);
    if (o.type === 'heal') return t('healName');
    return t('bonusName');
  }
  function offerDesc(o) {
    if (o.type === 'weapon') return t('w_' + o.key + '_d');
    if (o.type === 'passive') return t('p_' + o.key + '_d');
    if (o.type === 'heal') return t('healDesc');
    return t('bonusDesc');
  }
  function offerLevel(o) {
    if (o.type === 'weapon' || o.type === 'passive') {
      if (o.isNew) return t('cardNew');
      return t('cardLv').replace('{a}', o.next - 1).replace('{b}', o.next);
    }
    return '';
  }
  function offerIcon(o) {
    if (o.type === 'weapon') return WEAPON_ICON[o.key] || '✦';
    if (o.type === 'passive') return PASSIVE_ICON[o.key] || '★';
    if (o.type === 'heal') return '➕';
    return '🪙';
  }
  function applyOffer(o) {
    if (o.type === 'weapon') {
      if (o.next === 1) { weapons[o.key] = 1; wt[o.key] = 0; } else weapons[o.key] = o.next;
      updateWeaponChips();
    } else if (o.type === 'passive') {
      passives[o.key] = o.next;
      if (o.key === 'vital') {
        var s = getStats();
        player.hp = Math.min(s.maxHp, player.hp + 22);
        player.maxHp = s.maxHp;
      }
    } else if (o.type === 'heal') {
      var st = getStats();
      player.hp = Math.min(st.maxHp, player.hp + 45);
    } else if (o.type === 'bonus') {
      run.coins += 15;
    }
  }
  function addXp(v) {
    var s = getStats();
    player.xp += v * s.xpMult;
    if (state === 'playing' && player.xp >= xpNeed(player.level)) openLevelUp();
  }
  function openLevelUp() {
    player.level += 1;
    player.xp = Math.max(0, player.xp - xpNeed(player.level - 1));
    state = 'levelup';
    offers = rollOffers();
    renderLevelUp();
    showOnly('levelup');
    updateHud();
    // level-up flash: a quick cyan shock ring + white screen flash
    flashT = 1;
    shake = Math.max(shake, 5);
    effects.push({ type: 'nova', x: player.x, y: player.y, r: 12, maxR: 150, dmg: 0, knock: 0, ttl: 0.45, t: 0, speed: 340, col: '#8fd8ff' });
    audio.levelup();
  }
  function pickCard(i) {
    if (state !== 'levelup') return false;
    var o = offers[i];
    if (!o) return false;
    applyOffer(o);
    audio.select();
    updateHud();
    if (player.xp >= xpNeed(player.level)) {
      openLevelUp();
    } else {
      state = 'playing';
      showOnly(null);
      document.body.dataset.state = state;
    }
    return true;
  }
  function renderLevelUp() {
    el('lu-level').textContent = 'Lv ' + player.level;
    var wrap = el('lv-cards');
    wrap.innerHTML = '';
    offers.forEach(function (o, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lv-card ' + (o.type === 'weapon' ? 'is-weapon' : (o.type === 'passive' ? 'is-passive' : 'is-bonus'));
      btn.setAttribute('data-idx', String(i));
      var key = document.createElement('span'); key.className = 'lv-key'; key.textContent = String(i + 1);
      var ic = document.createElement('span'); ic.className = 'lv-ic'; ic.textContent = offerIcon(o);
      var body = document.createElement('span'); body.className = 'lv-body';
      var top = document.createElement('span'); top.className = 'lv-top';
      var nm = document.createElement('b'); nm.className = 'lv-name'; nm.textContent = offerName(o);
      var lv = document.createElement('em'); lv.className = 'lv-lv'; lv.textContent = offerLevel(o);
      top.appendChild(nm); top.appendChild(lv);
      var ds = document.createElement('span'); ds.className = 'lv-desc'; ds.textContent = offerDesc(o);
      body.appendChild(top); body.appendChild(ds);
      btn.appendChild(key); btn.appendChild(ic); btn.appendChild(body);
      btn.addEventListener('click', function () { pickCard(i); });
      wrap.appendChild(btn);
    });
  }

  // ------------------------------------------------------------------ weapons update
  function fireBolt(ang, dmg, pierce, speed, col, r, life, type) {
    shots.push({ type: type || 'bolt', x: player.x, y: player.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: r, dmg: dmg, pierce: pierce, life: life, hits: [], col: col, ang: ang });
  }
  function droneCount() { return weapons.drone > 0 ? WSTATS.drone(weapons.drone).count : 0; }
  function dronePos(i) {
    var n = Math.max(1, droneCount());
    var a = now * 1.4 + i * (TAU / n) + Math.PI;
    return { x: player.x + Math.cos(a) * 74, y: player.y + Math.sin(a) * 74 };
  }
  function updateOrbit() {
    var o = WSTATS.orbit(weapons.orbit);
    var n = o.count;
    var base = now * o.spin;
    var blades = [];
    for (var i = 0; i < n; i++) { var a = base + i * TAU / n; blades.push({ x: player.x + Math.cos(a) * o.radius, y: player.y + Math.sin(a) * o.radius }); }
    for (var m = 0; m < enemies.length; m++) {
      var e = enemies[m];
      if (e.dead || now - e.hitOrbitT < 0.45) continue;
      var dx = e.x - player.x, dy = e.y - player.y;
      var rmax = o.radius + e.r + 18;
      if (dx * dx + dy * dy > rmax * rmax) continue;
      for (var b = 0; b < n; b++) {
        var bdx = e.x - blades[b].x, bdy = e.y - blades[b].y;
        var rr = e.r + 15;
        if (bdx * bdx + bdy * bdy <= rr * rr) { e.hitOrbitT = now; damageEnemy(e, o.dmg); break; }
      }
    }
  }
  function updateWeapons(dt, s) {
    // --- blaster
    if (weapons.blaster > 0) {
      wt.blaster -= dt;
      if (wt.blaster <= 0) {
        var st = WSTATS.blaster(weapons.blaster);
        var targets = nearestEnemies(player.x, player.y, 440, st.shots);
        if (targets.length) {
          for (var i = 0; i < targets.length; i++) {
            var tgt = targets[i];
            var ang = Math.atan2(tgt.y - player.y, tgt.x - player.x);
            if (i > 0) ang += (i % 2 ? 1 : -1) * 0.14 * Math.ceil(i / 2);
            fireBolt(ang, st.dmg, st.pierce, 580, '#5ff3ff', 5, 1.05, 'bolt');
          }
          wt.blaster = st.cd * s.cdMult;
          if (now - lastPickupSfx > 0.1) audio.shoot();
        } else wt.blaster = 0.06;
      }
    }
    // --- homing missiles
    if (weapons.missile > 0) {
      wt.missile -= dt;
      if (wt.missile <= 0) {
        var ms = WSTATS.missile(weapons.missile);
        var mt = nearestEnemies(player.x, player.y, 520, ms.count);
        if (mt.length) {
          for (var j = 0; j < mt.length; j++) {
            var ta = Math.atan2(mt[j].y - player.y, mt[j].x - player.x) + (j - (mt.length - 1) / 2) * 0.5;
            shots.push({ type: 'missile', x: player.x, y: player.y, vx: Math.cos(ta) * 220, vy: Math.sin(ta) * 220, r: 6, dmg: ms.dmg, aoe: ms.aoe, speed: 340, life: 3.2, target: mt[j], ang: ta, hits: [], col: '#ffb347' });
          }
          wt.missile = ms.cd * s.cdMult;
          audio.shoot();
        } else wt.missile = 0.08;
      }
    }
    // --- laser beam
    if (weapons.beam > 0) {
      wt.beam -= dt;
      if (wt.beam <= 0) {
        var bs = WSTATS.beam(weapons.beam);
        var bt = nearestEnemies(player.x, player.y, 800, 1);
        if (bt.length) {
          var b = bt[0];
          var ba = Math.atan2(b.y - player.y, b.x - player.x);
          var x2 = player.x + Math.cos(ba) * bs.len, y2 = player.y + Math.sin(ba) * bs.len;
          for (var k = 0; k < enemies.length; k++) {
            var e = enemies[k];
            if (e.dead) continue;
            if (distToSegment(e.x, e.y, player.x, player.y, x2, y2) <= e.r + bs.width / 2) damageEnemy(e, bs.dmg);
          }
          effects.push({ type: 'beam', x1: player.x, y1: player.y, x2: x2, y2: y2, w: bs.width, ttl: 0.22, t: 0 });
          wt.beam = bs.cd * s.cdMult;
          audio.beam();
        } else wt.beam = 0.1;
      }
    }
    // --- shock nova
    if (weapons.nova > 0) {
      wt.nova -= dt;
      if (wt.nova <= 0) {
        var ns = WSTATS.nova(weapons.nova);
        effects.push({ type: 'nova', x: player.x, y: player.y, r: 12, maxR: ns.radius, dmg: ns.dmg, knock: ns.knock, ttl: 0.5, t: 0, speed: ns.radius / 0.34, col: '#8fd8ff' });
        wt.nova = ns.cd * s.cdMult;
        audio.nova();
      }
    }
    // --- storm aura
    if (weapons.aura > 0) {
      wt.aura -= dt;
      if (wt.aura <= 0) {
        var as = WSTATS.aura(weapons.aura);
        var hits = 0, pts = [];
        for (var m = 0; m < enemies.length; m++) {
          var ae = enemies[m];
          if (ae.dead) continue;
          var ddx = ae.x - player.x, ddy = ae.y - player.y;
          if (ddx * ddx + ddy * ddy <= as.radius * as.radius) {
            damageEnemy(ae, as.dmg); hits++;
            if (pts.length < 4) pts.push([ae.x, ae.y]);
          }
        }
        if (hits) {
          effects.push({ type: 'zap', x: player.x, y: player.y, radius: as.radius, ttl: 0.2, t: 0, pts: pts });
          audio.thunder();
        }
        wt.aura = as.tick * s.cdMult;
      }
    }
    // --- support drones
    if (weapons.drone > 0) {
      var ds = WSTATS.drone(weapons.drone);
      wt.drone -= dt;
      if (wt.drone <= 0) {
        var dtar = nearestEnemies(player.x, player.y, 440, ds.count);
        if (dtar.length) {
          var dn = droneCount();
          for (var q = 0; q < dn; q++) {
            var dpos = dronePos(q);
            var tq = dtar[q % dtar.length];
            var da = Math.atan2(tq.y - dpos.y, tq.x - dpos.x);
            shots.push({ type: 'drone', x: dpos.x, y: dpos.y, vx: Math.cos(da) * 520, vy: Math.sin(da) * 520, r: 4, dmg: ds.dmg, pierce: 0, life: 0.95, hits: [], col: '#b39bff' });
          }
          wt.drone = ds.cd * s.cdMult;
          audio.shoot();
        } else wt.drone = 0.08;
      }
    }
    // --- orbit blades (continuous)
    if (weapons.orbit > 0) updateOrbit();
  }

  function explodeShot(b) {
    effects.push({ type: 'ring', x: b.x, y: b.y, r: 8, maxR: b.aoe, ttl: 0.26, t: 0, col: '#ffb347' });
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      var dx = e.x - b.x, dy = e.y - b.y;
      var rr = b.aoe + e.r;
      if (dx * dx + dy * dy <= rr * rr) damageEnemy(e, b.dmg);
    }
    burst(b.x, b.y, '#ffb347', 8);
    shake = Math.max(shake, 3);
  }

  function updateShots(dt) {
    for (var i = shots.length - 1; i >= 0; i--) {
      var b = shots[i];
      b.life -= dt;
      if (b.life <= 0) {
        if (b.type === 'missile') explodeShot(b);
        shots.splice(i, 1);
        continue;
      }
      if (b.type === 'missile') {
        var tg = b.target;
        if (!tg || tg.dead) {
          var nt = nearestEnemies(b.x, b.y, 480, 1);
          tg = b.target = nt.length ? nt[0] : null;
        }
        if (tg) {
          var want = Math.atan2(tg.y - b.y, tg.x - b.x);
          var diff = want - b.ang;
          while (diff > Math.PI) diff -= TAU;
          while (diff < -Math.PI) diff += TAU;
          var turn = 6.5 * dt;
          b.ang += Math.max(-turn, Math.min(turn, diff));
        }
        b.vx = Math.cos(b.ang) * b.speed;
        b.vy = Math.sin(b.ang) * b.speed;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      var dead = false;
      for (var k = 0; k < enemies.length; k++) {
        var e = enemies[k];
        if (e.dead) continue;
        var dx = e.x - b.x, dy = e.y - b.y;
        var rr = e.r + b.r;
        if (dx * dx + dy * dy > rr * rr) continue;
        if (b.hits.indexOf(e.id) >= 0) continue;
        b.hits.push(e.id);
        if (b.type === 'missile') { explodeShot(b); dead = true; break; }
        damageEnemy(e, b.dmg);
        if (b.pierce > 0) b.pierce--; else { dead = true; break; }
      }
      if (dead) shots.splice(i, 1);
    }
  }

  function updateEnemies(dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.dead) { enemies.splice(i, 1); continue; }
      var dx = player.x - e.x, dy = player.y - e.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      e.x += (dx / d) * e.spd * dt + e.kbx * dt;
      e.y += (dy / d) * e.spd * dt + e.kby * dt;
      var dec = Math.max(0, 1 - 7 * dt);
      e.kbx *= dec; e.kby *= dec;
      if (e.flash > 0) e.flash -= dt;
      if (d < e.r + player.r - 2) {
        hurtPlayer(e.dmg);
        if (state !== 'playing') return;
      }
    }
  }

  function updateEffects(dt) {
    for (var i = effects.length - 1; i >= 0; i--) {
      var f = effects[i];
      f.t += dt;
      if (f.type === 'nova') {
        f.r = Math.min(f.maxR, f.r + f.speed * dt);
        if (f.dmg > 0) {
          for (var k = 0; k < enemies.length; k++) {
            var e = enemies[k];
            if (e.dead || now - e.hitNovaT < 0.45) continue;
            var dx = e.x - f.x, dy = e.y - f.y;
            var dist = Math.sqrt(dx * dx + dy * dy) || 1;
            if (Math.abs(dist - f.r) <= 22 + e.r) {
              e.hitNovaT = now;
              damageEnemy(e, f.dmg);
              if (!e.dead) { e.kbx += dx / dist * f.knock; e.kby += dy / dist * f.knock; }
            }
          }
        }
      } else if (f.type === 'ring') {
        f.r = f.maxR * Math.min(1, f.t / (f.ttl * 0.7));
      }
      if (f.t >= f.ttl) effects.splice(i, 1);
    }
  }
  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      var dec = Math.max(0, 1 - 4 * dt);
      p.vx *= dec; p.vy *= dec;
    }
  }
  function updateFloaters(dt) {
    for (var i = floaters.length - 1; i >= 0; i--) {
      var f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) { floaters.splice(i, 1); continue; }
      f.y -= 36 * dt;
    }
  }

  function collectPickup(p) {
    if (p.kind === 'xp') {
      if (now - lastPickupSfx > 0.05) { lastPickupSfx = now; audio.pickup(); }
      addXp(p.v);
    } else if (p.kind === 'coin') {
      run.coins += p.v;
      audio.coin();
      addFloater(player.x, player.y - 32, '+' + p.v, '#ffd24a', 16);
    } else if (p.kind === 'heart') {
      var s = getStats();
      player.hp = Math.min(s.maxHp, player.hp + p.v);
      audio.heal();
      addFloater(player.x, player.y - 32, '+' + p.v + ' HP', '#7dffb0', 17);
    }
  }
  function updatePickups(dt, s) {
    var prad = s.magnet;
    for (var i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      var dx = player.x - p.x, dy = player.y - p.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (!p.pulled && d < prad + p.r) p.pulled = true;
      if (p.pulled) {
        var sp = 300 + (prad - d) * 3;
        sp = Math.max(280, Math.min(950, sp));
        var stepd = Math.min(d, sp * dt);
        p.x += dx / d * stepd;
        p.y += dy / d * stepd;
      } else if (p.vx || p.vy) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        var dec = Math.max(0, 1 - 6 * dt);
        p.vx *= dec; p.vy *= dec;
        if (Math.abs(p.vx) < 2 && Math.abs(p.vy) < 2) { p.vx = 0; p.vy = 0; }
      }
      if (d < 22) {
        collectPickup(p);
        pickups.splice(i, 1);
        if (state !== 'playing') return;
      }
    }
  }

  // ------------------------------------------------------------------ input helpers
  function moveVector() {
    if (input.dbg) return input.dbg;
    var x = 0, y = 0;
    if (input.keys.left) x -= 1;
    if (input.keys.right) x += 1;
    if (input.keys.up) y -= 1;
    if (input.keys.down) y += 1;
    if (input.joy.active) { x += input.joy.x; y += input.joy.y; }
    var m = Math.sqrt(x * x + y * y);
    if (m > 1) { x /= m; y /= m; }
    return { x: x, y: y };
  }

  // ------------------------------------------------------------------ simulation step
  function step(dt) {
    if (state !== 'playing' || !(dt > 0)) return;
    now += dt;
    run.time = now;

    if (player.inv > 0) player.inv = Math.max(0, player.inv - dt);
    if (shake > 0) shake = Math.max(shake, 0) - Math.max(0, dt * 40);
    if (flashT > 0) flashT = Math.max(0, flashT - dt * 2.2);
    if (banner) { banner.t += dt; if (banner.t >= banner.dur) banner = null; }

    var wn = waveNum();
    if (wn !== run.wave && wn >= 2) {
      run.wave = wn;
      banner = { text: t('waveBanner').replace('{n}', wn), t: 0, dur: 1.4, col: '#8fd8ff' };
    }

    // ---------- spawning
    if (!input.noSpawn) {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = spawnInterval();
        var batch = spawnBatch();
        for (var i = 0; i < batch; i++) spawnRing(pickType());
      }
      if (now >= nextBoss) { nextBoss += 90; spawnBoss(); }
    }

    // ---------- player movement
    var s = getStats();
    var mv = moveVector();
    if (mv.x || mv.y) {
      player.x += mv.x * s.speed * dt;
      player.y += mv.y * s.speed * dt;
      player.dirX = mv.x; player.dirY = mv.y;
    }
    player.maxHp = s.maxHp;

    // ---------- weapons & projectiles
    updateWeapons(dt, s);
    if (state !== 'playing') return;
    updateShots(dt);
    if (state !== 'playing') return;

    // ---------- enemies
    updateEnemies(dt);
    if (state !== 'playing') return;

    // ---------- effects
    updateEffects(dt);
    updateParticles(dt);
    updateFloaters(dt);

    // ---------- pickups & XP
    updatePickups(dt, s);
    if (state !== 'playing') return;

    audio.setEnergy(Math.min(1, now / 180));
    updateHud();
  }

  function simulate(seconds, stepSize) {
    var h = stepSize || 1 / 60;
    var n = Math.max(1, Math.ceil(seconds / h));
    var d = seconds / n;
    for (var i = 0; i < n; i++) {
      if (state !== 'playing') break;
      step(d);
    }
    return state;
  }

  // ------------------------------------------------------------------ UI
  function setText(node, str) {
    if (!node) return;
    if (node._v !== str) { node._v = str; node.textContent = str; }
  }
  function setWidth(node, pct) {
    if (!node) return;
    var v = pct.toFixed(1) + '%';
    if (node._w !== v) { node._w = v; node.style.width = v; }
  }
  function updateHud() {
    if (!run) return;
    var s = getStats();
    player.maxHp = s.maxHp;
    var need = xpNeed(player.level);
    var xpPct = need ? Math.max(0, Math.min(100, (player.xp / need) * 100)) : 0;
    setWidth(el('xp-fill'), xpPct);
    setWidth(el('hp-fill'), Math.max(0, Math.min(100, (player.hp / s.maxHp) * 100)));
    setText(el('hud-level'), 'Lv ' + player.level);
    setText(el('hud-hp'), Math.max(0, Math.ceil(player.hp)) + ' / ' + s.maxHp);
    setText(el('hud-time'), fmtTime(run.time));
    setText(el('hud-kills'), String(run.kills));
    setText(el('hud-wave'), String(waveNum()));
    setText(el('hud-coins'), String(run.coins));
    var hpTrack = el('hp-fill') && el('hp-fill').parentNode;
    if (hpTrack) hpTrack.classList.toggle('is-low', player.hp / s.maxHp <= 0.3);
    var boss = null;
    for (var i = 0; i < enemies.length; i++) { if (enemies[i].isBoss && !enemies[i].dead) { boss = enemies[i]; break; } }
    var bb = el('boss-bar');
    if (bb) bb.classList.toggle('hidden', !boss);
    if (boss) setWidth(el('boss-fill'), Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)));
  }
  function updateWeaponChips() {
    var wrap = el('hud-weapons');
    if (!wrap) return;
    wrap.innerHTML = '';
    WEAPON_ORDER.forEach(function (k) {
      var lv = weapons[k] || 0;
      if (!lv) return;
      var d = document.createElement('span');
      d.className = 'w-chip';
      d.setAttribute('data-w', k);
      d.innerHTML = '<i>' + WEAPON_ICON[k] + '</i><b>' + lv + '</b>';
      wrap.appendChild(d);
    });
  }
  function refreshStart() {
    setText(el('start-best'), fmtTime(save.bestTime || 0));
    var rk = el('start-rank');
    if (rk) rk.textContent = (save.bestTime || 0) > 0 ? t('ranks')[rankIndex(save.bestTime)] : '';
    setText(el('start-coins'), String(save.coins || 0));
  }
  function fillOver() {
    var idx = rankIndex(run.time);
    setText(el('final-time'), fmtTime(run.time));
    setText(el('final-best'), fmtTime(save.bestTime || 0));
    setText(el('over-kills'), String(run.kills));
    setText(el('over-level'), String(player.level));
    setText(el('over-coins'), String(run.earned));
    setText(el('rank-title'), t('ranks')[idx]);
    setText(el('rank-desc'), t('rankDesc')[idx]);
    el('new-best').classList.toggle('hidden', !run.newBest);
    refreshStart();
  }
  function renderShop() {
    setText(el('shop-coins'), String(save.coins || 0));
    var wrap = el('shop-rows');
    wrap.innerHTML = '';
    PERM_ORDER.forEach(function (k) {
      var def = PERM[k];
      var lv = save.upgrades[k] || 0;
      var maxed = lv >= def.max;
      var cost = maxed ? 0 : def.cost[lv];
      var row = document.createElement('div');
      row.className = 'shop-row' + (maxed ? ' is-max' : '');
      row.setAttribute('data-k', k);
      var info = document.createElement('div'); info.className = 'shop-info';
      var nm = document.createElement('b'); nm.textContent = t('perm_' + k);
      var ds = document.createElement('span'); ds.textContent = t('perm_' + k + '_d');
      var pips = document.createElement('i'); pips.className = 'pips';
      for (var i = 0; i < def.max; i++) { var pp = document.createElement('em'); if (i < lv) pp.className = 'on'; pips.appendChild(pp); }
      info.appendChild(nm); info.appendChild(ds); info.appendChild(pips);
      var buy = document.createElement('button');
      buy.type = 'button'; buy.className = 'btn btn-buy'; buy.setAttribute('data-buy', k);
      if (maxed) { buy.textContent = t('cardMax'); buy.disabled = true; }
      else {
        buy.innerHTML = '<span class="coin-ic"></span>' + cost;
        buy.disabled = (save.coins || 0) < cost;
        buy.addEventListener('click', function () { buyPerm(k); });
      }
      row.appendChild(info); row.appendChild(buy);
      wrap.appendChild(row);
    });
  }
  function buyPerm(k) {
    var def = PERM[k];
    var lv = save.upgrades[k] || 0;
    if (lv >= def.max) return;
    var cost = def.cost[lv];
    if ((save.coins || 0) < cost) return;
    save.coins -= cost;
    save.upgrades[k] = lv + 1;
    writeSave();
    audio.buy();
    renderShop();
    refreshStart();
  }
  function openShop() {
    shopReturn = (state === 'over') ? 'over' : 'start';
    renderShop();
    showOnly('shop');
    audio.click();
  }
  function closeShop() {
    showOnly(shopReturn);
    refreshStart();
    audio.click();
  }

  function showOnly(name) {
    var map = { start: 'screen-start', levelup: 'screen-levelup', pause: 'screen-pause', over: 'screen-over', shop: 'panel-shop' };
    for (var k in map) {
      var node = el(map[k]);
      if (node) node.classList.toggle('hidden', k !== name);
    }
    var hudVisible = (state === 'playing' || state === 'paused' || state === 'levelup');
    el('hud').classList.toggle('hidden', !hudVisible);
    el('btn-pause').hidden = !(state === 'playing' || state === 'paused');
    el('btn-pause').classList.toggle('is-paused', state === 'paused');
    document.body.dataset.state = state;
  }

  function applyLang() {
    var d = I18N[save.lang] || I18N.ko;
    document.documentElement.lang = save.lang === 'en' ? 'en' : 'ko';
    document.title = d.docTitle;
    if (canvas) canvas.setAttribute('aria-label', d.canvasLabel);
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (d[key] !== undefined) nodes[i].textContent = d[key];
    }
    var langBtn = el('btn-lang');
    if (langBtn) langBtn.textContent = save.lang === 'ko' ? 'English' : '한국어';
    var pauseBtn = el('btn-pause');
    if (pauseBtn) { pauseBtn.setAttribute('aria-label', save.lang === 'ko' ? '일시정지' : 'Pause'); pauseBtn.title = save.lang === 'ko' ? '일시정지 (P)' : 'Pause (P)'; }
    var muteBtn = el('btn-mute');
    if (muteBtn) {
      muteBtn.setAttribute('aria-label', save.lang === 'ko' ? '소리 끄기' : 'Mute sound');
      muteBtn.title = save.lang === 'ko' ? '소리 (M)' : 'Sound (M)';
      muteBtn.setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    }
    refreshStart();
    if (state === 'levelup') renderLevelUp();
    if (state === 'over') fillOver();
    if (state === 'start' || state === 'over') renderShop();
    updateHud();
  }

  function toggleLang() {
    save.lang = save.lang === 'ko' ? 'en' : 'ko';
    writeSave();
    applyLang();
    audio.click();
  }
  function toggleMute() {
    save.muted = !save.muted;
    writeSave();
    audio.setMuted(save.muted);
    el('btn-mute').setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    audio.click();
  }
  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      showOnly('pause');
      audio.click();
    } else if (state === 'paused') {
      state = 'playing';
      showOnly(null);
      audio.click();
    }
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    showOnly(null);
    audio.click();
  }
  function start(silent) {
    if (state === 'playing' || state === 'levelup') return;
    resetRun();
    state = 'playing';
    showOnly(null);
    audio.init();
    audio.setMuted(save.muted);
    if (!silent) audio.startMusic(); else audio.stopMusic();
    updateWeaponChips();
    updateHud();
    document.body.dataset.state = state;
  }
  function goMenu() {
    if (state === 'playing' || state === 'levelup' || state === 'paused') {
      if (state === 'paused') bankRun();
      else return;
    }
    audio.stopMusic();
    state = 'start';
    resetRun();
    showOnly('start');
    refreshStart();
    updateHud();
  }

  // ------------------------------------------------------------------ drawing
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawHpBar(cx, y, w, pct, col) {
    ctx.fillStyle = 'rgba(5,6,26,.78)';
    ctx.fillRect(cx - w / 2, y, w, 5);
    ctx.fillStyle = col;
    ctx.fillRect(cx - w / 2 + 1, y + 1, Math.max(0, (w - 2) * Math.max(0, Math.min(1, pct))), 3);
  }

  function drawPickups(ox, oy) {
    for (var i = 0; i < pickups.length; i++) {
      var p = pickups[i];
      var sx = p.x + ox, sy = p.y + oy;
      if (sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;
      if (p.kind === 'xp') {
        var sz = 4.5 + Math.min(5, p.v * 0.7);
        var bob = Math.sin(now * 5 + p.ph) * 2;
        ctx.save();
        ctx.translate(sx, sy + bob);
        ctx.rotate(Math.PI / 4);
        ctx.globalAlpha = 0.28; ctx.fillStyle = '#7dffb0'; ctx.fillRect(-sz * 1.6, -sz * 1.6, sz * 3.2, sz * 3.2);
        ctx.globalAlpha = 1; ctx.fillStyle = '#7dffb0'; ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
        ctx.fillStyle = '#eafff2'; ctx.fillRect(-sz * 0.45, -sz * 0.45, sz * 0.9, sz * 0.9);
        ctx.restore();
      } else if (p.kind === 'coin') {
        var r = 7;
        ctx.globalAlpha = 0.28; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(sx, sy, r * 1.9, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#a86a00'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.55, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff2b8'; ctx.beginPath(); ctx.arc(sx - 2, sy - 2, r * 0.24, 0, TAU); ctx.fill();
      } else {
        var bob2 = Math.sin(now * 4 + p.ph) * 2;
        ctx.save();
        ctx.translate(sx, sy + bob2);
        ctx.globalAlpha = 0.3; ctx.fillStyle = '#ff6b9d'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = '#ff6b9d';
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-11, -2, -6, -10, 0, -4); ctx.bezierCurveTo(6, -10, 11, -2, 0, 8); ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawEnemy(e, sx, sy) {
    if (sx < -70 || sx > W + 70 || sy < -70 || sy > H + 70) return;
    var r = e.r;
    var col = e.flash > 0 ? '#ffffff' : e.col;
    if (e.elite) {
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(sx, sy, r + 5 + Math.sin(now * 7 + e.id) * 1.5, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 0.22; ctx.fillStyle = e.col;
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.7, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = col;
    if (e.type === 'orb') {
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(10,10,30,.55)'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.55, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(sx - r * 0.3, sy - r * 0.3, r * 0.18, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    } else if (e.type === 'dart') {
      var ang = Math.atan2(player.y - e.y, player.x - e.x);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r * 0.9, r * 0.85); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.9, -r * 0.85); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (e.type === 'tank') {
      roundRect(sx - r, sy - r, r * 2, r * 2, 5); ctx.fill();
      ctx.fillStyle = 'rgba(10,10,30,.5)'; roundRect(sx - r * 0.55, sy - r * 0.55, r * 1.1, r * 1.1, 3); ctx.fill();
      ctx.strokeStyle = e.col; ctx.lineWidth = 2; roundRect(sx - r, sy - r, r * 2, r * 2, 5); ctx.stroke();
      if (e.hp < e.maxHp) drawHpBar(sx, sy - r - 9, r * 2, e.hp / e.maxHp, '#b39bff');
    } else if (e.type === 'boss') {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(now * 0.5);
      ctx.beginPath();
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; var px = Math.cos(a) * r, py = Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill();
      ctx.rotate(-now * 1.1);
      ctx.fillStyle = 'rgba(10,6,24,.6)';
      ctx.beginPath();
      for (i = 0; i < 8; i++) { a = i * TAU / 8; px = Math.cos(a) * r * 0.62; py = Math.sin(a) * r * 0.62; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.22, 0, TAU); ctx.fill();
      drawHpBar(sx, sy - r - 13, r * 2.4, e.hp / e.maxHp, '#ff5c7a');
    }
    if (e.elite && e.type !== 'boss') drawHpBar(sx, sy - r - 9, r * 2, e.hp / e.maxHp, '#ffd24a');
  }

  function drawShots(ox, oy) {
    for (var i = 0; i < shots.length; i++) {
      var b = shots[i];
      var sx = b.x + ox, sy = b.y + oy;
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      if (b.type === 'missile') {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(b.ang);
        ctx.globalAlpha = 0.3; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, 5); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-3, 2.4); ctx.lineTo(-3, -2.4); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        var r = b.r;
        var sp = Math.hypot(b.vx, b.vy) || 1;
        ctx.strokeStyle = b.col; ctx.globalAlpha = 0.45; ctx.lineWidth = r * 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - b.vx / sp * 16, sy - b.vy / sp * 16); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.45, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawEffects(ox, oy) {
    for (var i = 0; i < effects.length; i++) {
      var f = effects[i];
      var a = Math.max(0, 1 - f.t / f.ttl);
      if (f.type === 'beam') {
        var x1 = f.x1 + ox, y1 = f.y1 + oy, x2 = f.x2 + ox, y2 = f.y2 + oy;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.25 * a; ctx.strokeStyle = '#5ff3ff'; ctx.lineWidth = f.w * 2.2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.globalAlpha = 0.95 * a; ctx.strokeStyle = '#eafcff'; ctx.lineWidth = f.w;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'nova') {
        var nx = f.x + ox, ny = f.y + oy;
        ctx.globalAlpha = 0.18 * a; ctx.fillStyle = f.col || '#8fd8ff';
        ctx.beginPath(); ctx.arc(nx, ny, f.r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.85 * a; ctx.strokeStyle = f.col || '#8fd8ff'; ctx.lineWidth = 8 * a + 2;
        ctx.beginPath(); ctx.arc(nx, ny, f.r, 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'ring') {
        ctx.globalAlpha = 0.85 * a; ctx.strokeStyle = f.col || '#ffb347'; ctx.lineWidth = 6 * a + 1;
        ctx.beginPath(); ctx.arc(f.x + ox, f.y + oy, f.r, 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'zap') {
        var zx = f.x + ox, zy = f.y + oy;
        ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(zx, zy, f.radius, 0, TAU); ctx.stroke();
        ctx.lineWidth = 2.4;
        for (var p = 0; p < f.pts.length; p++) {
          var tx = f.pts[p][0] + ox, ty = f.pts[p][1] + oy;
          ctx.beginPath(); ctx.moveTo(zx, zy);
          var mx = (zx + tx) / 2 + Math.sin(p * 7 + i * 3) * 26;
          var my = (zy + ty) / 2 + Math.cos(p * 5 + i * 3) * 26;
          ctx.lineTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawPlayer(ox, oy) {
    var sx = player.x + ox, sy = player.y + oy;

    if (weapons.aura > 0) {
      var a = WSTATS.aura(weapons.aura);
      var pul = 0.5 + 0.5 * Math.sin(now * 6);
      ctx.globalAlpha = 0.07 + 0.04 * pul; ctx.fillStyle = '#ffe14d';
      ctx.beginPath(); ctx.arc(sx, sy, a.radius, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.3 + 0.2 * pul; ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath(); ctx.arc(sx, sy, a.radius, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    var blink = player.inv > 0 && Math.floor(now * 16) % 2 === 0;
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#5ff3ff';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, TAU); ctx.fill();
    ctx.globalAlpha = blink ? 0.4 : 1;
    ctx.fillStyle = '#0b2a4a'; ctx.strokeStyle = '#5ff3ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, player.r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eaffff'; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, TAU); ctx.fill();
    var ang = Math.atan2(player.dirY, player.dirX);
    ctx.fillStyle = '#5ff3ff';
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(player.r + 9, 0); ctx.lineTo(player.r + 1, 5); ctx.lineTo(player.r + 1, -5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;

    if (weapons.orbit > 0) {
      var o = WSTATS.orbit(weapons.orbit);
      var base = now * o.spin;
      for (var i = 0; i < o.count; i++) {
        var a2 = base + i * TAU / o.count;
        var bx = sx + Math.cos(a2) * o.radius, by = sy + Math.sin(a2) * o.radius;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(a2 + Math.PI / 2);
        ctx.globalAlpha = 0.25; ctx.fillStyle = '#b39bff'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#b39bff'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(8, 10); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f1eaff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(4, 6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (weapons.drone > 0) {
      var n = droneCount();
      for (var d = 0; d < n; d++) {
        var dp = dronePos(d);
        var dx = dp.x + ox, dy = dp.y + oy;
        ctx.save(); ctx.translate(dx, dy); ctx.rotate(Math.PI / 4 + now);
        ctx.globalAlpha = 0.28; ctx.fillStyle = '#b39bff'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#b39bff'; ctx.fillRect(-7, -7, 14, 14);
        ctx.fillStyle = '#eafcff'; ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }
  }

  function draw() {
    if (!ctx) return;
    var ox = W / 2 - player.x, oy = H / 2 - player.y;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#05061a';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (shake > 0.3 && state === 'playing') ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // neon floor grid
    ctx.strokeStyle = 'rgba(90,130,255,0.10)';
    ctx.lineWidth = 1;
    var g = 90;
    var x0 = Math.floor((player.x - W / 2) / g) * g;
    var y0 = Math.floor((player.y - H / 2) / g) * g;
    for (var gx = x0; gx <= player.x + W / 2; gx += g) {
      var lx = gx + ox;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H); ctx.stroke();
    }
    for (var gy = y0; gy <= player.y + H / 2; gy += g) {
      var ly = gy + oy;
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke();
    }
    drawPickups(ox, oy);

    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      drawEnemy(e, e.x + ox, e.y + oy);
    }

    drawShots(ox, oy);
    drawPlayer(ox, oy);
    drawEffects(ox, oy);

    // particles
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.col;
      ctx.beginPath(); ctx.arc(pt.x + ox, pt.y + oy, pt.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // floating damage numbers — dark outline + pop scale for readability
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f];
      var fa = Math.max(0, fl.life / fl.max);
      var fk = Math.min(1, (1 - fa) * 8);
      var fsz = Math.round(fl.size * (0.75 + 0.45 * fk));
      ctx.globalAlpha = fa;
      ctx.font = '900 ' + fsz + 'px ' + FONT;
      ctx.lineWidth = Math.max(3, fsz * 0.22);
      ctx.strokeStyle = 'rgba(5,6,26,0.88)';
      ctx.strokeText(fl.text, fl.x + ox, fl.y + oy);
      ctx.fillStyle = fl.col;
      ctx.fillText(fl.text, fl.x + ox, fl.y + oy);
    }
    ctx.globalAlpha = 1;

    // joystick
    if (input.joy.active) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(input.joy.ox, input.joy.oy, 50, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.25; ctx.fillStyle = '#8fd8ff';
      ctx.beginPath(); ctx.arc(input.joy.ox, input.joy.oy, 50, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#eafcff';
      ctx.beginPath(); ctx.arc(input.joy.kx || input.joy.ox, input.joy.ky || input.joy.oy, 22, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    if (vignette) { ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H); }
    if (flashT > 0.01) {
      ctx.fillStyle = 'rgba(190,245,255,' + (flashT * 0.16).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    if (banner) {
      var ba = Math.min(1, banner.t / 0.15) * Math.min(1, (banner.dur - banner.t) / 0.3);
      var pop = 1 + 0.25 * Math.max(0, 1 - banner.t / 0.2);
      ctx.save();
      ctx.globalAlpha = Math.max(0, ba);
      ctx.translate(W / 2, 210);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 44px ' + FONT;
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(5,6,26,.9)';
      ctx.strokeText(banner.text, 0, 0);
      ctx.fillStyle = banner.col || '#fff';
      ctx.fillText(banner.text, 0, 0);
      ctx.restore();
    }
  }

  function buildVignette() {
    if (!ctx || !ctx.createRadialGradient) return;
    try {
      var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(2,3,14,0.55)');
      vignette = g;
    } catch (e) { vignette = null; }
  }

  // ------------------------------------------------------------------ events
  function toCanvas(ev) {
    var rect = canvas.getBoundingClientRect();
    return { x: (ev.clientX - rect.left) / (rect.width || 1) * W, y: (ev.clientY - rect.top) / (rect.height || 1) * H };
  }
  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };

  function bind() {
    window.addEventListener('keydown', function (ev) {
      var m = KEYMAP[ev.key];
      if (m) { input.keys[m] = true; ev.preventDefault(); }
      if (ev.repeat) return;
      var k = ev.key;
      if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'playing' || state === 'paused') { togglePause(); ev.preventDefault(); } return; }
      if (k === 'm' || k === 'M') { toggleMute(); return; }
      if (k === 'Enter' || k === ' ') {
        if (state === 'start' || state === 'over') { start(false); ev.preventDefault(); }
        else if (state === 'paused') { resume(); ev.preventDefault(); }
        return;
      }
      if (state === 'levelup' && (k === '1' || k === '2' || k === '3')) { pickCard(parseInt(k, 10) - 1); ev.preventDefault(); }
    });
    window.addEventListener('keyup', function (ev) {
      var m = KEYMAP[ev.key];
      if (m) input.keys[m] = false;
    });
    window.addEventListener('blur', function () { input.keys = {}; });

    canvas.addEventListener('pointerdown', function (ev) {
      if (state !== 'playing') return;
      ev.preventDefault();
      var p = toCanvas(ev);
      input.joy.active = true; input.joy.id = ev.pointerId;
      input.joy.ox = p.x; input.joy.oy = p.y; input.joy.kx = p.x; input.joy.ky = p.y;
      input.joy.x = 0; input.joy.y = 0;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!input.joy.active || ev.pointerId !== input.joy.id) return;
      var p = toCanvas(ev);
      var dx = p.x - input.joy.ox, dy = p.y - input.joy.oy;
      var len = Math.hypot(dx, dy);
      var dead = 6, maxr = 46;
      if (len < dead) {
        input.joy.x = 0; input.joy.y = 0; input.joy.kx = input.joy.ox; input.joy.ky = input.joy.oy;
        return;
      }
      var mm = Math.min(1, len / maxr);
      input.joy.x = dx / len * mm; input.joy.y = dy / len * mm;
      input.joy.kx = input.joy.ox + dx / len * Math.min(len, maxr);
      input.joy.ky = input.joy.oy + dy / len * Math.min(len, maxr);
    });
    function endJoy(ev) {
      if (input.joy.id !== null && ev.pointerId !== undefined && ev.pointerId !== input.joy.id) return;
      input.joy.active = false; input.joy.id = null; input.joy.x = 0; input.joy.y = 0;
    }
    canvas.addEventListener('pointerup', endJoy);
    canvas.addEventListener('pointercancel', endJoy);
    window.addEventListener('pointerup', endJoy);

    el('btn-play').addEventListener('click', function () { start(false); });
    el('btn-retry').addEventListener('click', function () { start(false); });
    el('btn-shop').addEventListener('click', openShop);
    el('btn-shop-over').addEventListener('click', openShop);
    el('btn-shop-close').addEventListener('click', closeShop);
    el('btn-resume').addEventListener('click', resume);
    el('btn-restart-pause').addEventListener('click', function () { bankRun(); start(false); });
    el('btn-menu').addEventListener('click', goMenu);
    el('btn-pause').addEventListener('click', togglePause);
    el('btn-mute').addEventListener('click', toggleMute);
    el('btn-lang').addEventListener('click', toggleLang);

    window.addEventListener('resize', fit);
  }

  function fit() {
    if (!stageEl) return;
    var w = stageEl.clientWidth || W;
    stageEl.style.fontSize = (w / W * 20) + 'px';
  }

  var lastTs = 0;
  function loop(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (!frozen && state === 'playing') step(dt);
    draw();
    global.requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ public API / debug
  var api = {
    version: VERSION,
    player: player,
    enemies: enemies,
    shots: shots,
    pickups: pickups,
    effects: effects,
    particles: particles,
    start: start,
    restart: function (silent) { state = 'start'; start(silent); },
    simulate: simulate,
    pick: pickCard,
    togglePause: togglePause,
    toggleMute: toggleMute,
    toggleLang: toggleLang,
    shop: { open: openShop, close: closeShop, buy: buyPerm },
    xpNeed: xpNeed,
    get stats() { return getStats(); },
    get run() { return run; },
    get time() { return run ? run.time : 0; },
    get kills() { return run ? run.kills : 0; },
    get spawnInterval() { return spawnInterval(); },
    get spawnBatch() { return spawnBatch(); },
    get level() { return player.level; },
    get coins() { return run ? run.coins : 0; },
    get weapons() { return weapons; },
    get passives() { return passives; },
    get offers() { return offers; },
    get save() { return save; },
    debug: {
      freeze: function (v) { frozen = !!v; },
      clearEntities: function () { enemies.length = 0; shots.length = 0; pickups.length = 0; particles.length = 0; floaters.length = 0; effects.length = 0; },
      spawnEnemy: function (type, x, y) { return spawnAt(type || 'orb', x == null ? player.x + 100 : x, y == null ? player.y : y); },
      spawnBoss: function () { return spawnBoss(); },
      setPlayer: function (o) { Object.assign(player, o); },
      setInput: function (x, y) { input.dbg = (x == null) ? null : { x: x, y: y }; },
      setRandom: function (fn) { rng = fn || Math.random; },
      setTime: function (t) { now = t; if (run) run.time = t; },
      setGod: function (v) { input.god = !!v; },
      setSpawn: function (on) { input.noSpawn = !on; },
      setInvuln: function (v) { player.inv = v || 0; },
      giveXp: function (v) { addXp(v); },
      grant: function (key, lv) {
        if (weapons[key] !== undefined) { weapons[key] = lv || 1; }
        else if (passives[key] !== undefined) { passives[key] = lv || 1; }
        updateWeaponChips();
      },
      setWeapons: function (obj) { Object.assign(weapons, obj); updateWeaponChips(); },
      setPassives: function (obj) { Object.assign(passives, obj); },
      hurt: function (d) { player.inv = 0; hurtPlayer(d); },
      killAll: function () { for (var i = 0; i < enemies.length; i++) if (!enemies[i].dead) killEnemy(enemies[i]); },
      damageEnemy: function (e, d) { damageEnemy(e, d); },
      addPickup: function (kind, x, y, v) { dropPickup(kind, x, y, v); },
      setCoins: function (v) { run.coins = v; },
      setKills: function (v) { run.kills = v; },
      offerNames: function () { return offers.map(function (o) { return o.type + ':' + (o.key || ''); }); }
    }
  };
  Object.defineProperty(api, 'state', { get: function () { return state; }, enumerable: true });

  // ------------------------------------------------------------------ boot
  function init() {
    canvas = el('game');
    stageEl = el('stage');
    ctx = canvas.getContext('2d');
    audio = new global.NeonAudio();
    audio.setMuted(save.muted);
    buildVignette();
    fit();
    bind();
    resetRun();
    state = 'start';
    applyLang();
    showOnly('start');
    refreshStart();
    updateHud();
    global.requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.__SURV__ = api;
  global.NeonSurvivor = api;
})(typeof window !== 'undefined' ? window : this);
