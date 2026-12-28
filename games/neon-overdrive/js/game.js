/* NEON OVERDRIVE: 하이웨이 터보 레이서 — pseudo-3D arcade highway racer (original).
   All graphics are drawn procedurally on a 960x540 canvas; all sound is synthesised in js/audio.js. */
(function () {
  'use strict';

  // =================================================================== helpers
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function fmt(n) {
    var s = String(Math.round(n));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mod(a, n) { return ((a % n) + n) % n; }

  // =================================================================== constants
  var W = 960, H = 540;
  var CX = W / 2, CY = Math.round(H * 0.45);           // projection centre / horizon line
  var SEG_LEN = 200;
  var RUMBLE_LEN = 3;
  var ROAD_W = 2200;                                    // half road width, world units
  var LANES = 3;
  var LANE_OFFSETS = [-0.64, 0, 0.64];
  var FOV = 100;
  var CAMERA_DEPTH = 1 / Math.tan((FOV / 2) * Math.PI / 180);
  var CAMERA_HEIGHT = 1100;
  var DRAW_DIST = 200;
  var PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;          // ~923
  var PLAYER_W_OFF = 0.21;                              // player car width in road-offset units
  var PLAYER_LEN = 420;
  var MAX_SPEED = 12000;
  var TURBO_MAX = MAX_SPEED * 1.3;
  var OFF_ROAD_LIMIT = MAX_SPEED * 0.30;
  var ACCEL = MAX_SPEED / 4.4;
  var TURBO_ACCEL = MAX_SPEED / 1.45;
  var BRAKE_DECEL = MAX_SPEED / 1.05;
  var COAST_DECEL = MAX_SPEED / 3.4;
  var OFFROAD_DECEL = MAX_SPEED / 1.15;
  var TURBO_DRAIN = 27;                                 // gauge per second while boosting
  var TURBO_NEAR_GAIN = 11;
  var CRASH_SHIELD = 40;
  var CRASH_TIME = 3;
  var NEAR_MISS_PAD = 0.10;
  var NEAR_MISS_MIN_SPEED = 0.55 * MAX_SPEED;
  var SAVE_KEY = 'neonoverdrive.save.v1';
  var FONT_CANVAS = '"Segoe UI",Roboto,"Liberation Sans","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",Arial,sans-serif';
  var CAR_COLORS = ['#ff4fd8', '#39e6ff', '#ffd23f', '#7dff9a', '#ff7a3d', '#b08cff', '#ff5a6e', '#f2f6ff'];

  // =================================================================== i18n
  var I18N = {
    ko: {
      logoSub: '하이웨이 터보 레이서',
      tagline: '제한 시간 안에 체크포인트를 돌파하고 목표 지점까지! 차 옆을 스치는 NEAR MISS로 터보와 배수를 폭발시켜라.',
      how1t: '가속 · 조향',
      how1d: '자동 가속. ←→ / A·D(모바일 ◀▶)로 차선을 고르고 ↓/S·브레이크로 감속. 도로 밖은 급감속!',
      how2t: '터보 부스트',
      how2d: '↑/W/Space(모바일 ▲터보) 홀드로 게이지를 태워 최고 속도 돌파! 게이지는 NEAR MISS와 체크포인트로 충전.',
      how3t: 'NEAR MISS',
      how3d: '차 옆을 스칠 듯 추월하면 콤보·점수 배수(최대 ×8)·터보가 폭발! 충돌하면 실드 -40, 시간 -3초.',
      how4t: '체크포인트 · 목표',
      how4d: '제한 시간 안에 체크포인트를 지나 +시간을 받고 목표 지점을 돌파하면 스테이지 클리어. 시간 0 또는 실드 0(충돌 3회)이면 게임 오버!',
      pill1: '아슬아슬 추월 보너스',
      pill2: '콤보 배수 상한',
      pill3: '게이지 부스트',
      pill4: '야간 네온 구간',
      pill5: '충돌 3회 사망',
      pill6: '오락실 난도',
      bestScore: '최고 점수', bestStage: '최고 스테이지', bestDist: '최고 거리',
      play: '플레이 시작',
      keysHint: '←→ / A·D 조향 · ↑ / W / Space 터보 · ↓ / S 브레이크 · P 일시정지 · M 소리 · Enter 시작',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중… (남은 시간도 멈춰 있어요)',
      resume: '계속하기', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      stageClearBadge: 'STAGE CLEAR',
      clearTime: '남은 시간', clearShield: '실드', clearCombo: '최고 콤보', clearBonus: '보너스', clearTotal: '총 점수',
      clearNote: '보너스 = 3,000 + 남은 시간 × 200 + 실드 × 15 + 최고 콤보 × 100 · 다음 스테이지는 더 빠르고 더 빡세다',
      nextStage: '다음 스테이지',
      newBest: '신기록!', gameOver: 'GAME OVER',
      finalScore: '점수', finalStage: '스테이지', finalDist: '주행 거리', finalNearMiss: 'NEAR MISS', finalCombo: '최고 콤보', overBest: '최고 점수',
      newGame: '새 게임', retryHint: 'Enter 로 다시 도전 · 동전 한 닢 넣는 기분으로',
      score: 'SCORE', shield: 'SHIELD', combo: 'COMBO', time: 'TIME',
      rotateHint: '가로로 돌리면 게임 화면이 더 커져요', turboBtn: '터보', brakeBtn: '브레이크',
      clearTitle: 'STAGE {n} CLEARED',
      reasonTime: 'TIME UP — 제한 시간 초과', reasonWrecked: 'WRECKED — 실드 0 (충돌 3회)'
    },
    en: {
      logoSub: 'HIGHWAY TURBO RACER',
      tagline: 'Beat the clock through checkpoints to the goal. Shave past traffic for NEAR MISS combos, multipliers and turbo surge.',
      how1t: 'THROTTLE · STEER',
      how1d: 'Auto-accelerate. ←→ / A·D (mobile ◀▶) to pick a lane, ↓/S or BRAKE to slow. Off-road kills your speed!',
      how2t: 'TURBO BOOST',
      how2d: 'Hold ↑/W/Space (mobile ▲ TURBO) to burn the gauge past top speed. Refill it with NEAR MISSes and checkpoints.',
      how3t: 'NEAR MISS',
      how3d: 'Slip past traffic at a hair\'s width: combo, score multiplier (up to ×8) and turbo explode. Crashing costs -40 shield and -3 s.',
      how4t: 'CHECKPOINT · GOAL',
      how4d: 'Cross checkpoints for time bonuses and reach the goal before the clock hits zero. Time 0 or shield 0 (3 crashes) ends the run!',
      pill1: 'hair-razor overtake bonus',
      pill2: 'combo multiplier cap',
      pill3: 'gauge boost',
      pill4: 'night neon section',
      pill5: '3 crashes = wrecked',
      pill6: 'arcade hard',
      bestScore: 'BEST SCORE', bestStage: 'BEST STAGE', bestDist: 'BEST DISTANCE',
      play: 'PLAY',
      keysHint: '←→ / A·D steer · ↑ / W / Space turbo · ↓ / S brake · P pause · M sound · Enter start',
      paused: 'PAUSED', pauseNote: 'Take a breath… (the clock is frozen too)',
      resume: 'RESUME', menu: 'MAIN MENU', pauseHint: 'P / Esc to resume',
      stageClearBadge: 'STAGE CLEAR',
      clearTime: 'TIME LEFT', clearShield: 'SHIELD', clearCombo: 'BEST COMBO', clearBonus: 'BONUS', clearTotal: 'TOTAL SCORE',
      clearNote: 'Bonus = 3,000 + time left × 200 + shield × 15 + best combo × 100 · Next stage is faster and meaner',
      nextStage: 'NEXT STAGE',
      newBest: 'NEW RECORD!', gameOver: 'GAME OVER',
      finalScore: 'SCORE', finalStage: 'STAGE', finalDist: 'DISTANCE', finalNearMiss: 'NEAR MISS', finalCombo: 'BEST COMBO', overBest: 'BEST SCORE',
      newGame: 'NEW GAME', retryHint: 'Press Enter to retry · one more coin, go on',
      score: 'SCORE', shield: 'SHIELD', combo: 'COMBO', time: 'TIME',
      rotateHint: 'Rotate to landscape for a bigger view', turboBtn: 'TURBO', brakeBtn: 'BRAKE',
      clearTitle: 'STAGE {n} CLEARED',
      reasonTime: 'TIME UP — out of time', reasonWrecked: 'WRECKED — shield 0 (3 crashes)'
    }
  };

  // =================================================================== canvas
  var canvas = $('game');
  var g = canvas.getContext('2d');

  // =================================================================== state
  var state = 'start';           // start | playing | paused | clear | over
  var stage = 1;
  var cfg = null;
  var segments = [];
  var segCount = 0;
  var position = 0;              // camera position along track (world units)
  var speed = 0;
  var playerX = 0;               // -1..1 across the road (beyond = shoulder)
  var lean = 0;
  var timeLeft = 0;
  var shield = 100;
  var combo = 0, comboTimer = 0, comboBest = 0, runBestCombo = 0;
  var turbo = 30;
  var boosting = false, wasBoosting = false;
  var score = 0, scoreFrac = 0;
  var nearMisses = 0, crashes = 0;
  var cpPassed = [false, false];
  var vehicles = [];
  var floating = [];
  var particles = [];
  var banner = null;
  var invuln = 0, shake = 0, flash = 0;
  var bgOffset = 0;
  var animT = 0, nowT = 0, warnTimer = 0;
  var overReason = 'time';
  var lastClear = null, lastOver = null;
  var isNewBest = false;
  var events = [];
  var frozen = false;
  var driftLock = false;
  var lastTs = 0;
  var lang = 'ko';
  var muted = false;
  var save = { v: 1, bestScore: 0, bestStage: 0, bestDist: 0, totalNearMiss: 0, runs: 0, lang: 'ko', muted: false };
  var input = { left: false, right: false, turbo: false, brake: false, drag: 0 };
  var dragging = false, dragStartX = 0, dragId = null;

  var audio = new window.RacerAudio();

  function t(key) {
    var d = I18N[lang] || I18N.ko;
    return (d[key] !== undefined) ? d[key] : (I18N.ko[key] || key);
  }

  // =================================================================== palettes
  var DUSK = {
    skyTop: [26, 10, 64], skyMid: [98, 30, 118], skyBot: [255, 122, 110],
    ground: [[26, 13, 60], [20, 10, 48]],
    road: [[48, 38, 96], [39, 30, 80]],
    rumble: [[255, 95, 162], [70, 232, 255]],
    lane: [247, 238, 255],
    fog: [255, 122, 110]
  };
  var NIGHT = {
    skyTop: [4, 2, 20], skyMid: [16, 6, 52], skyBot: [42, 12, 98],
    ground: [[8, 3, 28], [11, 5, 36]],
    road: [[25, 18, 60], [20, 14, 50]],
    rumble: [[255, 79, 216], [63, 243, 255]],
    lane: [200, 240, 255],
    fog: [42, 12, 98]
  };

  function mixRGB(a, b, tt) {
    return [Math.round(lerp(a[0], b[0], tt)), Math.round(lerp(a[1], b[1], tt)), Math.round(lerp(a[2], b[2], tt))];
  }
  function css(c, a) {
    return (a === undefined) ? ('rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')') : ('rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')');
  }
  function mixHex(a, b, tt) { return css(mixRGB(a, b, tt)); }

  function paletteFor(night) {
    var p = { f: night };
    p.skyTop = mixHex(DUSK.skyTop, NIGHT.skyTop, night);
    p.skyMid = mixHex(DUSK.skyMid, NIGHT.skyMid, night);
    p.skyBot = mixHex(DUSK.skyBot, NIGHT.skyBot, night);
    p.ground = [mixHex(DUSK.ground[0], NIGHT.ground[0], night), mixHex(DUSK.ground[1], NIGHT.ground[1], night)];
    p.road = [mixHex(DUSK.road[0], NIGHT.road[0], night), mixHex(DUSK.road[1], NIGHT.road[1], night)];
    p.rumble = [mixHex(DUSK.rumble[0], NIGHT.rumble[0], night), mixHex(DUSK.rumble[1], NIGHT.rumble[1], night)];
    p.lane = mixHex(DUSK.lane, NIGHT.lane, night);
    p.fogRGB = mixRGB(DUSK.fog, NIGHT.fog, night);
    p.fog = css(p.fogRGB);
    return p;
  }

  // deterministic star / mountain / skyline tables
  var STARS = [];
  (function () {
    var r = mulberry32(777);
    for (var i = 0; i < 80; i++) {
      STARS.push({ x: Math.floor(r() * W), y: Math.floor(r() * (CY - 55)), r: r() < 0.7 ? 1.4 : 2.2, ph: r() * 6.28, a: 0.4 + r() * 0.6 });
    }
  })();
  var MOUNT_N = 14, MOUNT_PERIOD = 280;
  var MOUNT_H = (function () {
    var r = mulberry32(991), a = [];
    for (var i = 0; i < MOUNT_N; i++) a.push(0.18 + r() * 0.82);
    return a;
  })();
  var CITY_N = 18, CITY_PERIOD = 104;
  var BUILD = (function () {
    var r = mulberry32(313), a = [];
    for (var i = 0; i < CITY_N; i++) {
      var bw = 54 + Math.floor(r() * 40);
      a.push({ w: bw, h: 46 + Math.floor(r() * 124), win: Math.floor(r() * 5), ant: r() < 0.35, col: Math.floor(r() * 3) });
    }
    return a;
  })();
  var WIN_COLORS = ['rgba(95,243,255,XX)', 'rgba(255,95,224,XX)', 'rgba(255,204,77,XX)'];

  // =================================================================== stage config
  function stageCfg(n) {
    var goal = 330000 + (n - 1) * 90000;
    var base = goal / 10000;                     // seconds of travel at 10,000 u/s
    var t0 = Math.round((base * 0.42 + 4.0) * 10) / 10;
    var c1 = Math.round((base * 0.34 + 2.0) * 10) / 10;
    var c2 = Math.round((base * 0.24 + 2.0) * 10) / 10;
    return {
      n: n, goal: goal,
      timeStart: t0,
      cps: [{ frac: 0.42, bonus: c1 }, { frac: 0.76, bonus: c2 }],
      maxCurve: n === 1 ? 1.3 : Math.min(2.6, 1.1 + 0.35 * n),
      nightSplit: n === 1 ? [0.50, 0.66] : [0, 0.0001],
      spacing: Math.max(1500, 2650 - 190 * (n - 1)),
      fastChance: n >= 2 ? 0.12 + 0.03 * (n - 2) : 0,
      oncomingEvery: n >= 2 ? Math.max(7000, 13000 - 1000 * (n - 2)) : 0,
      laneChangerChance: n >= 2 ? 0.11 + 0.03 * (n - 2) : 0,
      truckChance: 0.16,
      barrierChance: n === 1 ? 0.10 : 0.12,
      speedMul: 1 + 0.035 * (n - 1),
      oncomingSpeed: 0.46 + 0.02 * Math.min(4, n - 2)
    };
  }

  function nightAt(prog) {
    if (cfg.n >= 2) return 1;              // stage 2+ is full neon night from the start line
    var sp = cfg.nightSplit;
    if (sp[1] <= sp[0]) return 0;
    return clamp((prog - sp[0]) / (sp[1] - sp[0]), 0, 1);
  }

  // =================================================================== track build
  function buildTrack(c) {
    var n = c.n;
    var rng = mulberry32((0x9E3779B1 ^ (n * 7919)) >>> 0);
    segCount = Math.ceil((c.goal + 320 * SEG_LEN) / SEG_LEN) + 2;
    segments = new Array(segCount);
    var sections = [];
    sections.push({ len: 60, curve: 0, y: 0 });
    var idx = 60;
    var sign = rng() < 0.5 ? 1 : -1;
    while (idx < segCount - 30) {
      var r = rng();
      var len, curve = 0, yc = 0;
      if (r < 0.24) {
        len = 40 + Math.floor(rng() * 50);
      } else {
        len = 46 + Math.floor(rng() * 54);
        if (rng() < 0.55) sign = -sign;
        var strength = c.maxCurve * (0.55 + rng() * 0.45);
        curve = sign * Math.round(strength * 100) / 100;
      }
      if (idx > 110 && rng() < 0.5) {
        yc = (rng() < 0.5 ? 1 : -1) * (350 + Math.floor(rng() * 1100));
      }
      sections.push({ len: len, curve: curve, y: yc });
      idx += len;
    }
    var total = 0, s;
    for (s = 0; s < sections.length; s++) total += sections[s].len;
    sections[sections.length - 1].len -= (total - segCount);
    if (sections[sections.length - 1].len < 5) sections.pop();
    total = 0;
    for (s = 0; s < sections.length; s++) total += sections[s].len;
    if (total < segCount) sections.push({ len: segCount - total, curve: 0, y: 0 });

    // curve values with eased ramps
    var curveVals = new Array(segCount);
    for (var z0 = 0; z0 < segCount; z0++) curveVals[z0] = 0;
    var cursor = 0;
    for (s = 0; s < sections.length; s++) {
      var sc = sections[s];
      var ramp = Math.min(18, Math.floor(sc.len / 3));
      for (var k = 0; k < sc.len && cursor + k < segCount; k++) {
        var env = 1;
        if (sc.curve !== 0) {
          if (k < ramp) env = easeInOut(k / Math.max(1, ramp));
          else if (k >= sc.len - ramp) env = easeInOut((sc.len - 1 - k) / Math.max(1, ramp));
        }
        curveVals[cursor + k] = sc.curve * env;
      }
      cursor += sc.len;
    }
    // elevation waypoints
    var elevWp = [0];
    for (s = 0; s < sections.length; s++) elevWp.push(elevWp[s] + (sections[s].y || 0));
    var elev = new Array(segCount + 1);
    var segIndex = 0;
    for (s = 0; s < sections.length && segIndex < segCount; s++) {
      var sec = sections[s];
      var ya = elevWp[s], yb = elevWp[s + 1];
      for (var q = 0; q < sec.len && segIndex < segCount; q++, segIndex++) {
        var tt = sec.len > 1 ? q / (sec.len - 1) : 1;
        elev[segIndex] = ya + (yb - ya) * easeInOut(tt);
      }
    }
    elev[segCount] = elev[segCount - 1] || 0;
    for (var i = segIndex; i < segCount; i++) elev[i] = elev[segIndex - 1] || 0;

    for (i = 0; i < segCount; i++) {
      segments[i] = {
        index: i,
        curve: curveVals[i],
        p1: { world: { x: 0, y: elev[i], z: i * SEG_LEN }, camera: { x: 0, y: 0, z: 0 }, screen: { x: 0, y: 0, w: 0, scale: 0 } },
        p2: { world: { x: 0, y: elev[i + 1], z: (i + 1) * SEG_LEN }, camera: { x: 0, y: 0, z: 0 }, screen: { x: 0, y: 0, w: 0, scale: 0 } },
        band: Math.floor(i / RUMBLE_LEN) % 2,
        rc: Math.floor(i / RUMBLE_LEN) % 2,
        lane: Math.floor(i / 5) % 2 === 0,
        visible: false
      };
    }
  }

  // =================================================================== vehicles
  var VEH_SPECS = {
    car: { wOff: 0.215, len: 520 },
    fast: { wOff: 0.205, len: 520 },
    truck: { wOff: 0.30, len: 860 },
    barrier: { wOff: 0.36, len: 260 },
    oncoming: { wOff: 0.225, len: 540 },
    lanechanger: { wOff: 0.215, len: 520 }
  };

  function makeVehicle(rng, type, dist, offset, speedFrac, dir) {
    var spec = VEH_SPECS[type] || VEH_SPECS.car;
    return {
      type: type,
      dist: dist,
      offset: offset,
      targetOffset: offset,
      laneDir: rng() < 0.5 ? 1 : -1,
      speed: speedFrac * MAX_SPEED,
      dir: dir || 1,
      wOff: spec.wOff,
      len: spec.len,
      color: CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)],
      prevRel: undefined,
      passed: false,
      crashed: false,
      laneTimer: 1.0 + rng() * 2.4,
      blink: 0,
      phase: rng() * 6.28
    };
  }

  function laneIndexOf(off) {
    var best = 0, bd = 1e9;
    for (var k = 0; k < 3; k++) {
      var d = Math.abs(LANE_OFFSETS[k] - off);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  function generateVehicles(c) {
    var n = c.n;
    var rng = mulberry32((0xC0FFEE ^ (n * 2654435761)) >>> 0);
    var list = [];
    var end = c.goal + 24000;
    var lastByLane = [-1e9, -1e9, -1e9];
    var d = 6400;
    while (d < end) {
      var lane = Math.floor(rng() * 3);
      if (d - lastByLane[lane] < 1100) { d += 240; continue; }
      var r = rng();
      var type = 'car', speedFrac, dir = 1;
      var off = LANE_OFFSETS[lane] + (rng() - 0.5) * 0.07;
      if (r < c.barrierChance) {
        type = 'barrier'; speedFrac = 0;
      } else if (r < c.barrierChance + c.truckChance) {
        type = 'truck'; speedFrac = 0.30 + rng() * 0.10;
      } else if (rng() < c.fastChance) {
        type = 'fast'; speedFrac = 0.69 + rng() * 0.08;
      } else if (rng() < c.laneChangerChance) {
        type = 'lanechanger'; speedFrac = 0.42 + rng() * 0.12;
      } else {
        type = 'car'; speedFrac = 0.34 + rng() * 0.24;
      }
      if (type === 'truck' || type === 'barrier') off = clamp(off, -0.70, 0.70);
      speedFrac *= c.speedMul;
      if (speedFrac > 0.86) speedFrac = 0.86;
      list.push(makeVehicle(rng, type, d, off, speedFrac, dir));
      lastByLane[lane] = d;
      d += c.spacing * (0.72 + rng() * 0.6);
    }
    // oncoming traffic (stage 2+) — head-on in the outer lanes
    if (c.oncomingEvery > 0) {
      var od = 9500 + rng() * c.oncomingEvery;
      var guard = 0;
      while (od < end && guard < 400) {
        guard++;
        var lane2 = rng() < 0.7 ? 0 : 2;
        var off2 = LANE_OFFSETS[lane2] + (rng() - 0.5) * 0.06;
        var clash = false;
        for (var i = 0; i < list.length; i++) {
          var v = list[i];
          if (v.dir === 1 && Math.abs(v.dist - od) < 900 && Math.abs(v.offset - off2) < 0.34) { clash = true; break; }
        }
        if (clash) { od += 300; continue; }
        list.push(makeVehicle(rng, 'oncoming', od, off2, c.oncomingSpeed, -1));
        od += c.oncomingEvery * (0.7 + rng() * 0.7);
      }
    }
    return list;
  }

  // =================================================================== projection
  function project(p, cameraX, cameraY, cameraZ) {
    p.camera.x = p.world.x - cameraX;
    p.camera.y = p.world.y - cameraY;
    p.camera.z = p.world.z - cameraZ;
    p.screen.scale = CAMERA_DEPTH / p.camera.z;
    p.screen.x = Math.round(CX + p.screen.scale * p.camera.x * W / 2);
    p.screen.y = Math.round(CY - p.screen.scale * p.camera.y * H / 2);
    p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
  }

  // =================================================================== game flow
  function writeSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      if (typeof o.bestScore === 'number' && isFinite(o.bestScore)) save.bestScore = Math.max(0, Math.floor(o.bestScore));
      if (typeof o.bestStage === 'number' && isFinite(o.bestStage)) save.bestStage = Math.max(0, Math.floor(o.bestStage));
      if (typeof o.bestDist === 'number' && isFinite(o.bestDist)) save.bestDist = Math.max(0, Math.floor(o.bestDist));
      if (typeof o.totalNearMiss === 'number' && isFinite(o.totalNearMiss)) save.totalNearMiss = Math.max(0, Math.floor(o.totalNearMiss));
      if (typeof o.runs === 'number' && isFinite(o.runs)) save.runs = Math.max(0, Math.floor(o.runs));
      if (o.lang === 'en' || o.lang === 'ko') save.lang = o.lang;
      if (typeof o.muted === 'boolean') save.muted = o.muted;
    } catch (e) { /* corrupt save -> defaults */ }
  }

  function comboMult() { return Math.min(8, 1 + combo * 0.5); }
  function comboMultOf(c) { return Math.min(8, 1 + c * 0.5); }

  function resetRun() {
    score = 0; scoreFrac = 0;
    crashes = 0; nearMisses = 0; comboBest = 0; runBestCombo = 0;
    overReason = 'time';
  }

  function startStage(n) {
    stage = n;
    cfg = stageCfg(n);
    buildTrack(cfg);
    vehicles = generateVehicles(cfg);
    position = 0; speed = 0; playerX = 0; lean = 0;
    timeLeft = cfg.timeStart;
    shield = 100;
    combo = 0; comboTimer = 0; comboBest = 0;
    turbo = 30;
    boosting = false; wasBoosting = false;
    cpPassed = [false, false];
    invuln = 0; shake = 0; flash = 0;
    floating = []; particles = []; banner = null;
    bgOffset = 0;
    input.drag = 0; dragging = false;
    warnTimer = 0;
    input.left = false; input.right = false; input.turbo = false; input.brake = false;
    $('cp1-mark').style.left = (cfg.cps[0].frac * 100) + '%';
    $('cp2-mark').style.left = (cfg.cps[1].frac * 100) + '%';

    state = 'playing';
    setScreen('playing');
    banner = { t: 0, life: 1.5, text: 'STAGE ' + n, sub: 'GO!!', color: '#5ff3ff' };
    audio.setIntensity(n);
    audio.startMusic();
    audio.startEngine();
    updateHud();
    render();
  }

  function startGame() {
    resetRun();
    audio.init(); audio.resume();
    startStage(1);
    audio.start();
  }

  function nextStage() { startStage(stage + 1); }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    setScreen('paused');
    audio.stopEngine();
  }
  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    setScreen('playing');
    audio.startEngine();
  }
  function togglePause() {
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
  }
  function toMenu() {
    audio.stopEngine();
    audio.stopMusic();
    state = 'start';
    attract();
    setScreen('start');
    refreshStart();
  }
  function attract() {
    cfg = stageCfg(1);
    buildTrack(cfg);
    vehicles = generateVehicles(cfg);
    position = 0; speed = 0; playerX = 0; timeLeft = cfg.timeStart;
    invuln = 0; shake = 0; flash = 0; floating = []; particles = []; banner = null;
    cpPassed = [false, false];
  }

  function updateBest() {
    if (score > save.bestScore) save.bestScore = Math.floor(score);
    if (stage > save.bestStage) save.bestStage = stage;
    var m = Math.floor(position / 100);
    if (m > save.bestDist) save.bestDist = m;
    if (nearMisses > save.totalNearMiss) save.totalNearMiss = nearMisses;
    writeSave();
  }

  function stageClear() {
    if (state !== 'playing') return;
    var timeBonus = Math.round(Math.max(0, timeLeft) * 200);
    var shieldBonus = Math.round(shield) * 15;
    var comboBonus = comboBest * 100;
    var bonus = 3000 + timeBonus + shieldBonus + comboBonus;
    score += bonus;
    lastClear = {
      stage: stage, timeLeft: Math.max(0, timeLeft), shield: Math.round(shield),
      combo: comboBest, bonus: bonus, total: Math.floor(score)
    };
    events.push({ type: 'clear', stage: stage, bonus: bonus, score: Math.floor(score), time: +timeLeft.toFixed(2) });
    var prevBest = save.bestScore;
    updateBest();
    isNewBest = score > prevBest;
    state = 'clear';
    setScreen('clear');
    fillClear();
    audio.stopEngine();
    audio.stopMusic();
    audio.stageClear();
  }

  function gameOver(reason) {
    if (state !== 'playing') return;
    overReason = reason;
    var dist = Math.floor(position / 100);
    events.push({ type: 'gameover', reason: reason, score: Math.floor(score), stage: stage, dist: dist });
    var prevBest = save.bestScore;
    updateBest();
    isNewBest = score > prevBest && score > 0;
    save.runs = (save.runs || 0) + 1;
    writeSave();
    lastOver = {
      reason: reason, score: Math.floor(score), stage: stage, dist: dist,
      nearMiss: nearMisses, combo: runBestCombo, best: save.bestScore, newBest: isNewBest
    };
    state = 'over';
    setScreen('over');
    fillOver();
    audio.stopEngine();
    audio.stopMusic();
    audio.gameOver();
    if (isNewBest) audio.newBest();
  }

  // =================================================================== update
  function update(dt) {
    if (state !== 'playing') return;
    if (dt <= 0) return;
    if (dt > 0.05) dt = 0.05;
    animT += dt;
    if (invuln > 0) invuln = Math.max(0, invuln - dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 2.6);
    if (flash > 0) flash = Math.max(0, flash - dt * 2.4);
    if (combo > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) { combo = 0; comboTimer = 0; events.push({ type: 'comboEnd' }); }
    }

    var pSegIdx = clamp(Math.floor((position + PLAYER_Z) / SEG_LEN), 0, segCount - 1);
    var pSeg = segments[pSegIdx];
    var speedPct = speed / MAX_SPEED;

    // steering
    var steer = (input.right ? 1 : 0) - (input.left ? 1 : 0) + clamp(input.drag, -1, 1);
    steer = clamp(steer, -1, 1);
    playerX += steer * dt * 2.35 * (0.34 + 0.66 * speedPct);
    lean += (steer - lean) * Math.min(1, dt * 11);

    // centrifugal drift in curves
    if (!driftLock) playerX -= dt * 2 * speedPct * speedPct * pSeg.curve * 0.30;

    // throttle / turbo / brake
    var wantTurbo = input.turbo && turbo > 0;
    if (wantTurbo) {
      if (!wasBoosting) audio.turboOn();
      boosting = true;
      turbo = Math.max(0, turbo - TURBO_DRAIN * dt);
      speed = Math.min(TURBO_MAX, speed + TURBO_ACCEL * dt);
      if (turbo <= 0) boosting = false;
    } else {
      boosting = false;
      if (input.brake) {
        speed = Math.max(0, speed - BRAKE_DECEL * dt);
      } else if (speed < MAX_SPEED) {
        speed = Math.min(MAX_SPEED, speed + ACCEL * dt);
      } else {
        speed = Math.max(MAX_SPEED, speed - COAST_DECEL * 1.5 * dt);
      }
    }
    wasBoosting = boosting;

    // off-road penalty
    if (Math.abs(playerX) > 1) {
      if (speed > OFF_ROAD_LIMIT) speed = Math.max(OFF_ROAD_LIMIT, speed - OFFROAD_DECEL * dt);
      shake = Math.max(shake, 0.16);
      if (Math.random() < 0.55) spawnDust();
    }
    playerX = clamp(playerX, -1.75, 1.75);

    // advance
    position += speed * dt;
    timeLeft -= dt;
    bgOffset += dt * pSeg.curve * 120 * (0.3 + 0.7 * speedPct);

    // distance points (scaled by combo multiplier)
    scoreFrac += (speed * dt / 100) * comboMult();
    if (scoreFrac >= 1) { var add = Math.floor(scoreFrac); score += add; scoreFrac -= add; }

    // traffic
    updateVehicles(dt);
    if (state !== 'playing') { updateHud(); return; }

    // checkpoints / goal
    checkProgress();
    if (state !== 'playing') { updateHud(); return; }

    updateFx(dt);
    audio.updateEngine(Math.min(1.32, speed / MAX_SPEED), boosting);

    // low-time warning beep
    if (timeLeft <= 5 && timeLeft > 0) {
      warnTimer -= dt;
      if (warnTimer <= 0) { warnTimer = 1.0; audio.warn(); }
    } else {
      warnTimer = 0;
    }

    if (timeLeft <= 0) {
      timeLeft = 0;
      gameOver('time');
    }
  }

  function updateVehicles(dt) {
    var playerPlane = position + PLAYER_Z;
    for (var i = vehicles.length - 1; i >= 0; i--) {
      var v = vehicles[i];
      if (v.type === 'lanechanger') updateLaneChanger(v, dt);
      if (v.speed > 0) v.dist += v.dir * v.speed * dt;

      if (v.dist < position - 2500) { vehicles.splice(i, 1); continue; }

      var rel = v.dist - playerPlane;
      var prevRel = (v.prevRel === undefined) ? rel : v.prevRel;
      v.prevRel = rel;
      if (v.crashed) continue;

      var dx = Math.abs(playerX - v.offset);
      var latHit = (v.wOff + PLAYER_W_OFF) * 0.5 * 0.86;
      var halfLen = (v.len + PLAYER_LEN) * 0.5;

      if (invuln <= 0 && Math.abs(rel) < halfLen && dx < latHit) {
        crash(v);
        if (state !== 'playing') return;
        continue;
      }
      if (prevRel > 0 && rel <= 0) {
        if (!v.passed && invuln <= 0 && speed > NEAR_MISS_MIN_SPEED && dx >= latHit && dx < latHit + NEAR_MISS_PAD) {
          nearMiss(v);
        }
        v.passed = true;
      }
    }
  }

  function updateLaneChanger(v, dt) {
    v.laneTimer -= dt;
    if (v.laneTimer <= 0 && Math.abs(v.offset - v.targetOffset) < 0.01) {
      v.laneTimer = 2.2 + ((v.dist * 0.00017) % 1.8);
      var cur = laneIndexOf(v.targetOffset);
      var next = cur + v.laneDir;
      if (next < 0 || next > 2) { v.laneDir = -v.laneDir; next = cur + v.laneDir; }
      v.targetOffset = LANE_OFFSETS[next];
      v.blink = 0;
    }
    var dl = v.targetOffset - v.offset;
    if (Math.abs(dl) > 0.001) {
      var step = 0.8 * dt;
      v.offset += clamp(dl, -step, step);
      v.blink += dt;
    }
  }

  function crash(v) {
    v.crashed = true;
    v.passed = true;
    shield -= CRASH_SHIELD;
    timeLeft = Math.max(0, timeLeft - CRASH_TIME);
    combo = 0; comboTimer = 0;
    speed = Math.max(speed * 0.30, MAX_SPEED * 0.10);
    invuln = 1.35;
    shake = 1; flash = 1;
    crashes++;
    spawnCrashSparks(v);
    floatText('CRASH! -3s', '#ff5a6e', 40);
    events.push({ type: 'crash', vehicle: v.type, shield: shield, time: +timeLeft.toFixed(2) });
    audio.crash();
    if (shield <= 0) {
      shield = 0;
      gameOver('wrecked');
    }
  }

  function nearMiss(v) {
    combo++;
    comboTimer = 4.5;
    if (combo > comboBest) comboBest = combo;
    if (combo > runBestCombo) runBestCombo = combo;
    nearMisses++;
    var mult = comboMult();
    var gain = Math.round(300 * mult);
    score += gain;
    turbo = Math.min(100, turbo + TURBO_NEAR_GAIN + Math.min(combo, 5) * 1.5);
    var txt = 'NEAR MISS +' + gain + ' ×' + mult.toFixed(1);
    floatText(txt, combo >= 6 ? '#ffd23f' : (combo >= 3 ? '#7dffb0' : '#5ff3ff'), 20 + Math.min(combo, 8) * 2);
    spawnSparks(v);
    var pulse = $('hud-combo');
    pulse.classList.remove('pulse');
    void pulse.offsetWidth;
    pulse.classList.add('pulse');
    events.push({ type: 'nearmiss', combo: combo, mult: mult, gain: gain, turbo: Math.round(turbo), vehicle: v.type, offset: +v.offset.toFixed(3) });
    audio.nearMiss(combo);
  }

  function checkProgress() {
    for (var i = 0; i < cfg.cps.length; i++) {
      if (!cpPassed[i] && position >= cfg.goal * cfg.cps[i].frac) {
        cpPassed[i] = true;
        var bonus = cfg.cps[i].bonus;
        timeLeft += bonus;
        var pts = 800 + i * 400;
        score += pts;
        banner = { t: 0, life: 1.9, text: 'CHECKPOINT ' + (i + 1), sub: '+' + bonus.toFixed(1) + 's  ·  +' + pts, color: '#7dffb0' };
        floatText('+' + bonus.toFixed(1) + 's', '#7dffb0', 36);
        turbo = Math.min(100, turbo + 20);
        events.push({ type: 'checkpoint', index: i, bonus: bonus, time: +timeLeft.toFixed(2), pts: pts });
        audio.checkpoint();
      }
    }
    if (position >= cfg.goal) stageClear();
  }

  // =================================================================== fx
  function floatText(text, color, size) {
    floating.push({ text: text, x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.60, vy: -46, life: 1.15, max: 1.15, color: color, size: size || 24 });
    if (floating.length > 14) floating.shift();
  }
  function spawnSparks(v) {
    for (var i = 0; i < 16; i++) {
      var a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 320;
      particles.push({
        x: W / 2 + (Math.random() - 0.5) * 260, y: H * 0.62 + (Math.random() - 0.5) * 80,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 60, grav: 200,
        life: 0.35 + Math.random() * 0.4, max: 0.75, color: i % 2 ? '#5ff3ff' : '#ffd23f', size: 2 + Math.random() * 2.5
      });
    }
    if (particles.length > 240) particles.splice(0, particles.length - 240);
  }
  function spawnCrashSparks() {
    for (var i = 0; i < 34; i++) {
      var a = Math.random() * Math.PI * 2, sp = 160 + Math.random() * 520;
      particles.push({
        x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.72,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - 120, grav: 520,
        life: 0.4 + Math.random() * 0.6, max: 1.0, color: i % 3 === 0 ? '#fff2b8' : (i % 3 === 1 ? '#ff7a3d' : '#ff4a66'), size: 2.5 + Math.random() * 3.5
      });
    }
    if (particles.length > 240) particles.splice(0, particles.length - 240);
  }
  function spawnDust() {
    particles.push({
      x: W / 2 + (Math.random() - 0.5) * 300, y: H - 20 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 80, grav: -20,
      life: 0.3 + Math.random() * 0.3, max: 0.6, color: 'rgba(200,190,255,0.5)', size: 3 + Math.random() * 4
    });
  }
  function updateFx(dt) {
    var i;
    for (i = floating.length - 1; i >= 0; i--) {
      var f = floating[i]; f.life -= dt; f.y += f.vy * dt; if (f.life <= 0) floating.splice(i, 1);
    }
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (banner) { banner.t += dt; if (banner.t >= banner.life) banner = null; }
  }

  // =================================================================== drawing helpers
  function rr(c2, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    c2.beginPath();
    c2.moveTo(x + r, y);
    c2.arcTo(x + w, y, x + w, y + h, r);
    c2.arcTo(x + w, y + h, x, y + h, r);
    c2.arcTo(x, y + h, x, y, r);
    c2.arcTo(x, y, x + w, y, r);
    c2.closePath();
  }
  function poly(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4);
    g.closePath(); g.fill();
  }

  function drawTiles(offset, N, period, cb) {
    var total = N * period;
    var o = mod(offset, total);
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < N; i++) {
        var x = i * period - o + pass * total;
        if (x > W + 40 || x + period < -40) continue;
        cb(i, x);
      }
    }
  }

  // =================================================================== background
  function drawBackground(night, pal) {
    var ctx = g;
    // sky
    var sky = ctx.createLinearGradient(0, 0, 0, CY);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.55, pal.skyMid);
    sky.addColorStop(1, pal.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(-30, -30, W + 60, CY + 32);

    // stars
    if (night > 0.05) {
      for (var i = 0; i < STARS.length; i++) {
        var st = STARS[i];
        var tw = 0.55 + 0.45 * Math.sin(animT * 2.2 + st.ph);
        ctx.globalAlpha = night * tw * st.a;
        ctx.fillStyle = '#dff6ff';
        ctx.fillRect(st.x, st.y, st.r, st.r);
      }
      ctx.globalAlpha = 1;
    }

    // synthwave sun with horizontal cut stripes
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, CY); ctx.clip();
    var sunX = W * 0.5, sunY = CY - 36, sunR = 92;
    var sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, mixHex([255, 232, 120], [170, 250, 255], night));
    sg.addColorStop(0.55, mixHex([255, 170, 70], [255, 95, 224], night));
    sg.addColorStop(1, mixHex([255, 84, 130], [140, 80, 255], night));
    ctx.fillStyle = sg;
    ctx.shadowColor = mixHex([255, 120, 120], [255, 95, 224], night);
    ctx.shadowBlur = 54;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = pal.skyBot;
    for (var k = 0; k < 6; k++) {
      var sy2 = sunY + 12 + k * 13;
      var hh = 2 + k * 1.8;
      ctx.fillRect(sunX - sunR - 2, sy2, sunR * 2 + 4, hh);
    }
    ctx.restore();

    // far mountain ridge
    var mCol1 = mixHex([74, 38, 132], [24, 13, 70], night);
    var mCol2 = mixHex([50, 23, 100], [15, 8, 46], night);
    drawTiles(bgOffset * 0.9, MOUNT_N, MOUNT_PERIOD, function (i, x) {
      var hh = 40 + MOUNT_H[i] * 78;
      ctx.fillStyle = mCol1;
      ctx.beginPath();
      ctx.moveTo(x - 30, CY + 1);
      ctx.lineTo(x + MOUNT_PERIOD * 0.5, CY - hh);
      ctx.lineTo(x + MOUNT_PERIOD + 30, CY + 1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,95,224,' + (0.10 + 0.32 * night).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + MOUNT_PERIOD * 0.5, CY - hh);
      ctx.lineTo(x + MOUNT_PERIOD + 30, CY + 1);
      ctx.stroke();
    });
    drawTiles(bgOffset * 1.5 + 260, MOUNT_N, MOUNT_PERIOD, function (i, x) {
      var hh = 20 + MOUNT_H[(i + 5) % MOUNT_N] * 52;
      ctx.fillStyle = mCol2;
      ctx.beginPath();
      ctx.moveTo(x - 20, CY + 1);
      ctx.lineTo(x + MOUNT_PERIOD * 0.46, CY - hh);
      ctx.lineTo(x + MOUNT_PERIOD + 20, CY + 1);
      ctx.closePath(); ctx.fill();
    });

    // city skyline (lights up at night)
    drawTiles(bgOffset * 2.4 + 90, CITY_N, CITY_PERIOD, function (i, x) {
      var b = BUILD[i];
      var bx = x + (CITY_PERIOD - b.w) / 2;
      var gy = CY + 1;
      ctx.fillStyle = mixHex([58, 28, 108], [10, 5, 34], night);
      ctx.fillRect(bx, gy - b.h, b.w, b.h);
      if (b.ant) {
        ctx.fillRect(bx + b.w / 2 - 1, gy - b.h - 16, 2, 16);
        if (night > 0.4 && Math.sin(animT * 4 + i) > 0.2) {
          ctx.fillStyle = '#ff4a66';
          ctx.fillRect(bx + b.w / 2 - 2, gy - b.h - 19, 4, 4);
        }
      }
      if (night > 0.05) {
        var cols = Math.floor((b.w - 10) / 12);
        var rows = Math.floor((b.h - 10) / 15);
        for (var r2 = 1; r2 < rows; r2++) {
          for (var c2 = 0; c2 < cols; c2++) {
            if (((b.win + r2 * 3 + c2 * 7) % 5) < 2) continue;
            var col = WIN_COLORS[(b.col + r2 + c2) % 3].replace('XX', (night * (0.45 + 0.4 * (((b.win + r2 * 5 + c2) % 3) / 2))).toFixed(2));
            ctx.fillStyle = col;
            ctx.fillRect(bx + 6 + c2 * 12, gy - b.h + 8 + r2 * 15, 6, 8);
          }
        }
      }
    });

    // neon horizon glow
    var hg = ctx.createLinearGradient(0, CY - 26, 0, CY + 4);
    hg.addColorStop(0, 'rgba(95,243,255,0)');
    hg.addColorStop(1, mixHex([255, 150, 200], [95, 243, 255], night).replace('rgb', 'rgba').replace(')', ',0.5)'));
    ctx.fillStyle = hg;
    ctx.fillRect(-30, CY - 26, W + 60, 30);
  }

  // =================================================================== road
  function drawSegment(seg, pal) {
    var ctx = g;
    var p1 = seg.p1.screen, p2 = seg.p2.screen;
    var y1 = p1.y, y2 = p2.y;
    // ground band
    ctx.fillStyle = pal.ground[seg.band];
    ctx.fillRect(-30, y2, W + 60, y1 - y2 + 1);

    // rumble strips
    var r1 = Math.max(1, p1.w / 5.2), r2 = Math.max(1, p2.w / 5.2);
    var rc = pal.rumble[seg.rc];
    poly(p1.x - p1.w - r1, y1, p1.x - p1.w, y1, p2.x - p2.w, y2, p2.x - p2.w - r2, y2, rc);
    poly(p1.x + p1.w, y1, p1.x + p1.w + r1, y1, p2.x + p2.w + r2, y2, p2.x + p2.w, y2, rc);

    // road
    poly(p1.x - p1.w, y1, p1.x + p1.w, y1, p2.x + p2.w, y2, p2.x - p2.w, y2, pal.road[seg.band]);

    // lane dashes
    if (seg.lane && p1.w > 6) {
      var lw1 = Math.max(1, p1.w * 0.009), lw2 = Math.max(1, p2.w * 0.009);
      for (var f = -1; f <= 1; f += 2) {
        var lx1 = p1.x + p1.w * f / 3, lx2 = p2.x + p2.w * f / 3;
        poly(lx1 - lw1, y1, lx1 + lw1, y1, lx2 + lw2, y2, lx2 - lw2, y2, pal.lane);
      }
    }
  }

  // =================================================================== vehicles draw
  function drawVehicle(v, sx, sy, w, alpha) {
    if (w < 3) return;
    var ctx = g;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (w > 9) {
      ctx.fillStyle = 'rgba(0,0,0,.42)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, w * 0.55, Math.max(1.5, w * 0.055), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (v.type === 'barrier') drawBarrier(v, sx, sy, w);
    else if (v.type === 'truck') drawTruck(v, sx, sy, w);
    else if (v.type === 'oncoming') drawCarFront(v, sx, sy, w);
    else drawCarRear(v, sx, sy, w, v.type === 'fast', v.type === 'lanechanger');
    ctx.restore();
  }

  function drawCarRear(v, sx, sy, w, sporty, changer) {
    var ctx = g;
    var h = w * 0.72;
    var top = sy - h;
    // wheels
    ctx.fillStyle = '#070718';
    ctx.fillRect(sx - w * 0.5, sy - h * 0.26, w * 0.15, h * 0.26);
    ctx.fillRect(sx + w * 0.35, sy - h * 0.26, w * 0.15, h * 0.26);
    // body
    var bg = ctx.createLinearGradient(0, top, 0, sy);
    bg.addColorStop(0, v.color);
    bg.addColorStop(0.6, '#231a5a');
    bg.addColorStop(1, '#100e30');
    ctx.fillStyle = bg;
    rr(ctx, sx - w * 0.5, sy - h * 0.66, w, h * 0.62, w * 0.08);
    ctx.fill();
    // cabin
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.36, sy - h * 0.62);
    ctx.lineTo(sx - w * 0.25, top);
    ctx.lineTo(sx + w * 0.25, top);
    ctx.lineTo(sx + w * 0.36, sy - h * 0.62);
    ctx.closePath(); ctx.fill();
    // rear window
    ctx.fillStyle = 'rgba(16,26,64,.92)';
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.26, sy - h * 0.60);
    ctx.lineTo(sx - w * 0.19, top + h * 0.10);
    ctx.lineTo(sx + w * 0.19, top + h * 0.10);
    ctx.lineTo(sx + w * 0.26, sy - h * 0.60);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,220,255,.22)';
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.21, sy - h * 0.60);
    ctx.lineTo(sx - w * 0.155, top + h * 0.14);
    ctx.lineTo(sx - w * 0.01, top + h * 0.14);
    ctx.lineTo(sx - w * 0.07, sy - h * 0.60);
    ctx.closePath(); ctx.fill();
    // neon outline
    if (w > 14) {
      ctx.strokeStyle = v.color;
      ctx.lineWidth = Math.max(1, w * 0.022);
      ctx.shadowColor = v.color;
      ctx.shadowBlur = w * 0.12;
      rr(ctx, sx - w * 0.5, sy - h * 0.66, w, h * 0.62, w * 0.08);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // spoiler for fast cars
    if (sporty) {
      ctx.fillStyle = '#0c0a2a';
      ctx.fillRect(sx - w * 0.44, top - h * 0.05, w * 0.88, Math.max(1.5, h * 0.09));
    }
    // taillights
    var tc = changer ? '#ffb03a' : '#ff3550';
    ctx.fillStyle = '#ff3550';
    if (w > 10) { ctx.shadowColor = '#ff3550'; ctx.shadowBlur = w * 0.16; }
    ctx.fillRect(sx - w * 0.43, sy - h * 0.47, w * 0.23, Math.max(2, h * 0.10));
    ctx.fillRect(sx + w * 0.20, sy - h * 0.47, w * 0.23, Math.max(2, h * 0.10));
    ctx.shadowBlur = 0;
    // bumper
    ctx.fillStyle = 'rgba(8,8,26,.9)';
    ctx.fillRect(sx - w * 0.46, sy - h * 0.15, w * 0.92, h * 0.09);
    // lane-change blinker
    if (changer) {
      var dirSign = v.targetOffset - v.offset;
      if (Math.abs(dirSign) > 0.01) {
        var on = Math.sin(animT * 22 + v.phase) > 0;
        ctx.globalAlpha = on ? 1 : 0.25;
        ctx.fillStyle = tc;
        ctx.shadowColor = tc; ctx.shadowBlur = w * 0.25;
        var bx = sx + (dirSign > 0 ? w * 0.42 : -w * 0.42);
        ctx.beginPath(); ctx.arc(bx, sy - h * 0.5, Math.max(1.2, w * 0.06), 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }
    }
    if (sporty) {
      ctx.fillStyle = 'rgba(95,243,255,.5)';
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = w * 0.2;
      ctx.fillRect(sx - w * 0.34, sy - h * 0.06, w * 0.68, Math.max(1.2, h * 0.045));
      ctx.shadowBlur = 0;
    }
  }

  function drawCarFront(v, sx, sy, w) {
    var ctx = g;
    var h = w * 0.72;
    var top = sy - h;
    ctx.fillStyle = '#070718';
    ctx.fillRect(sx - w * 0.5, sy - h * 0.26, w * 0.15, h * 0.26);
    ctx.fillRect(sx + w * 0.35, sy - h * 0.26, w * 0.15, h * 0.26);
    var bg = ctx.createLinearGradient(0, top, 0, sy);
    bg.addColorStop(0, v.color);
    bg.addColorStop(0.55, '#2a1a5a');
    bg.addColorStop(1, '#100e30');
    ctx.fillStyle = bg;
    rr(ctx, sx - w * 0.5, sy - h * 0.66, w, h * 0.62, w * 0.08);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.36, sy - h * 0.62);
    ctx.lineTo(sx - w * 0.25, top);
    ctx.lineTo(sx + w * 0.25, top);
    ctx.lineTo(sx + w * 0.36, sy - h * 0.62);
    ctx.closePath(); ctx.fill();
    // windshield
    ctx.fillStyle = 'rgba(14,22,58,.94)';
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.27, sy - h * 0.60);
    ctx.lineTo(sx - w * 0.2, top + h * 0.12);
    ctx.lineTo(sx + w * 0.2, top + h * 0.12);
    ctx.lineTo(sx + w * 0.27, sy - h * 0.60);
    ctx.closePath(); ctx.fill();
    // neon outline
    if (w > 14) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = Math.max(1, w * 0.024);
      ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = w * 0.14;
      rr(ctx, sx - w * 0.5, sy - h * 0.66, w, h * 0.62, w * 0.08);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // grille
    ctx.fillStyle = '#0a0a24';
    ctx.fillRect(sx - w * 0.2, sy - h * 0.34, w * 0.4, h * 0.14);
    // blazing headlights
    var lr = Math.max(1.6, w * 0.085);
    ctx.fillStyle = '#fff7c2';
    ctx.shadowColor = '#fff07a'; ctx.shadowBlur = w * 0.42;
    ctx.beginPath(); ctx.arc(sx - w * 0.33, sy - h * 0.40, lr, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + w * 0.33, sy - h * 0.40, lr, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    // hazard emblem on the hood
    if (w > 18) {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(sx, sy - h * 0.80);
      ctx.lineTo(sx - w * 0.07, sy - h * 0.64);
      ctx.lineTo(sx + w * 0.07, sy - h * 0.64);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawTruck(v, sx, sy, w) {
    var ctx = g;
    var h = w * 1.02;
    var top = sy - h;
    // cab base
    ctx.fillStyle = '#0a0a22';
    ctx.fillRect(sx - w * 0.44, sy - h * 0.20, w * 0.88, h * 0.20);
    ctx.fillStyle = '#070718';
    ctx.fillRect(sx - w * 0.5, sy - h * 0.14, w * 0.15, h * 0.14);
    ctx.fillRect(sx + w * 0.35, sy - h * 0.14, w * 0.15, h * 0.14);
    // container
    var cg = ctx.createLinearGradient(0, top, 0, sy - h * 0.2);
    cg.addColorStop(0, v.color);
    cg.addColorStop(0.45, '#2b2462');
    cg.addColorStop(1, '#151338');
    ctx.fillStyle = cg;
    rr(ctx, sx - w * 0.5, top, w, h * 0.8, w * 0.04); ctx.fill();
    // hazard chevron band
    ctx.save();
    rr(ctx, sx - w * 0.5, top, w, h * 0.8, w * 0.04); ctx.clip();
    ctx.fillStyle = 'rgba(255,204,77,.85)';
    ctx.fillRect(sx - w * 0.5, top + h * 0.56, w, h * 0.12);
    ctx.fillStyle = '#1a1030';
    for (var i = -3; i < 8; i++) {
      ctx.beginPath();
      var bx = sx - w * 0.5 + i * w * 0.26;
      ctx.moveTo(bx, top + h * 0.68);
      ctx.lineTo(bx + w * 0.12, top + h * 0.68);
      ctx.lineTo(bx + w * 0.12 + h * 0.12, top + h * 0.56);
      ctx.lineTo(bx + h * 0.12, top + h * 0.56);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // door seam
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = Math.max(1, w * 0.02);
    ctx.beginPath(); ctx.moveTo(sx, top + h * 0.04); ctx.lineTo(sx, top + h * 0.76); ctx.stroke();
    // neon outline
    if (w > 14) {
      ctx.strokeStyle = v.color;
      ctx.lineWidth = Math.max(1, w * 0.018);
      ctx.shadowColor = v.color; ctx.shadowBlur = w * 0.1;
      rr(ctx, sx - w * 0.5, top, w, h * 0.8, w * 0.04); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // tail lights
    ctx.fillStyle = '#ff3550';
    if (w > 10) { ctx.shadowColor = '#ff3550'; ctx.shadowBlur = w * 0.14; }
    ctx.fillRect(sx - w * 0.4, sy - h * 0.15, w * 0.12, Math.max(2, h * 0.05));
    ctx.fillRect(sx + w * 0.28, sy - h * 0.15, w * 0.12, Math.max(2, h * 0.05));
    ctx.shadowBlur = 0;
    // roof marker lights
    ctx.fillStyle = '#ffb03a';
    ctx.fillRect(sx - w * 0.2, top + h * 0.015, w * 0.4, Math.max(1.4, h * 0.025));
  }

  function drawBarrier(v, sx, sy, w) {
    var ctx = g;
    var h = w * 0.62;
    var top = sy - h;
    // legs
    ctx.fillStyle = '#0c0a24';
    ctx.fillRect(sx - w * 0.4, sy - h * 0.58, w * 0.07, h * 0.58);
    ctx.fillRect(sx + w * 0.33, sy - h * 0.58, w * 0.07, h * 0.58);
    // board
    var bg = ctx.createLinearGradient(0, top, 0, top + h * 0.5);
    bg.addColorStop(0, '#ffd24a');
    bg.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = bg;
    rr(ctx, sx - w * 0.5, top, w, h * 0.48, w * 0.03); ctx.fill();
    // diagonal stripes
    ctx.save();
    rr(ctx, sx - w * 0.5, top, w, h * 0.48, w * 0.03); ctx.clip();
    ctx.fillStyle = '#1a1030';
    for (var i = -2; i < 9; i++) {
      var bx = sx - w * 0.5 + i * w * 0.24;
      ctx.beginPath();
      ctx.moveTo(bx, top + h * 0.5);
      ctx.lineTo(bx + w * 0.11, top + h * 0.5);
      ctx.lineTo(bx + w * 0.11 + h * 0.3, top);
      ctx.lineTo(bx + h * 0.3, top);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // neon outline
    if (w > 14) {
      ctx.strokeStyle = '#ff5fe0';
      ctx.lineWidth = Math.max(1, w * 0.02);
      ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = w * 0.12;
      rr(ctx, sx - w * 0.5, top, w, h * 0.48, w * 0.03); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // blinking lamps
    var on = Math.sin(animT * 9 + v.phase) > 0;
    var lr = Math.max(1.6, w * 0.055);
    for (var side = -1; side <= 1; side += 2) {
      var lx = sx + side * w * 0.4, ly = top - lr * 0.4;
      ctx.fillStyle = on ? '#fff3a0' : '#7a5c1e';
      if (on) { ctx.shadowColor = '#ffcc4d'; ctx.shadowBlur = w * 0.3; }
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // =================================================================== player car
  function drawPlayer() {
    var ctx = g;
    var cx = W / 2 + playerX * 16;
    var baseY = H - 4;
    var w = 168, h = 86;
    var blink = invuln > 0 && Math.floor(animT * 16) % 2 === 0;
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.rotate(lean * 0.045);
    if (blink) ctx.globalAlpha = 0.4;

    // underglow while boosting
    if (boosting) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = 'rgba(95,243,255,.45)';
      ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.ellipse(0, -4, w * 0.62, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.ellipse(0, 2, w * 0.58, 10, 0, 0, Math.PI * 2); ctx.fill();

    // exhaust flames
    if (boosting) {
      for (var f = -1; f <= 1; f += 2) {
        var fl = 26 + Math.random() * 30;
        var grd = ctx.createLinearGradient(0, -18, 0, -18 + fl);
        grd.addColorStop(0, 'rgba(255,255,255,.95)');
        grd.addColorStop(0.35, 'rgba(95,243,255,.85)');
        grd.addColorStop(1, 'rgba(255,95,224,0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.moveTo(f * 44 - 11, -18);
        ctx.lineTo(f * 44 + 11, -18);
        ctx.lineTo(f * 44 + (Math.random() - 0.5) * 5, -18 + fl);
        ctx.closePath(); ctx.fill();
      }
    }

    // wheels
    ctx.fillStyle = '#060614';
    rr(ctx, -w / 2 - 2, -30, 20, 26, 4); ctx.fill();
    rr(ctx, w / 2 - 18, -30, 20, 26, 4); ctx.fill();

    // lower body
    var bodyG = ctx.createLinearGradient(0, -62, 0, -8);
    bodyG.addColorStop(0, '#3148b4');
    bodyG.addColorStop(0.5, '#1a2468');
    bodyG.addColorStop(1, '#0c0f36');
    ctx.fillStyle = bodyG;
    rr(ctx, -w / 2, -52, w, 46, 10); ctx.fill();
    ctx.strokeStyle = boosting ? '#b4f9ff' : '#5ff3ff';
    ctx.lineWidth = 2.2;
    ctx.shadowColor = '#5ff3ff'; ctx.shadowBlur = boosting ? 20 : 10;
    rr(ctx, -w / 2, -52, w, 46, 10); ctx.stroke();
    ctx.shadowBlur = 0;

    // cabin
    var cabG = ctx.createLinearGradient(0, -86, 0, -50);
    cabG.addColorStop(0, '#4462d8');
    cabG.addColorStop(1, '#141c58');
    ctx.fillStyle = cabG;
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -51);
    ctx.lineTo(-w * 0.26, -82);
    ctx.lineTo(w * 0.26, -82);
    ctx.lineTo(w * 0.34, -51);
    ctx.closePath(); ctx.fill();
    // rear window
    ctx.fillStyle = 'rgba(120, 220, 255, .32)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.24, -55);
    ctx.lineTo(-w * 0.19, -77);
    ctx.lineTo(w * 0.19, -77);
    ctx.lineTo(w * 0.24, -55);
    ctx.closePath(); ctx.fill();

    // spoiler
    ctx.fillStyle = '#0b0f30';
    rr(ctx, -w * 0.48, -68, w * 0.96, 8, 3); ctx.fill();
    ctx.fillStyle = '#1b2a7a';
    ctx.fillRect(-w * 0.3, -61, 6, 10);
    ctx.fillRect(w * 0.3 - 6, -61, 6, 10);

    // taillights
    var brake = input.brake && state === 'playing';
    ctx.fillStyle = brake ? '#ff9aa3' : '#ff3550';
    ctx.shadowColor = '#ff3550'; ctx.shadowBlur = brake ? 24 : 12;
    rr(ctx, -w * 0.44, -44, w * 0.28, 9, 3); ctx.fill();
    rr(ctx, w * 0.16, -44, w * 0.28, 9, 3); ctx.fill();
    ctx.shadowBlur = 0;

    // plate
    ctx.fillStyle = '#0b1030';
    ctx.fillRect(-18, -30, 36, 12);
    ctx.fillStyle = '#9ddcff';
    ctx.font = '900 9px ' + FONT_CANVAS;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N-17', 0, -24);

    ctx.restore();
  }

  // =================================================================== render
  function render() {
    var ctx = g;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!cfg) { ctx.fillStyle = '#070420'; ctx.fillRect(0, 0, W, H); return; }

    var prog = clamp(position / cfg.goal, 0, 1);
    var night = nightAt(prog);
    var pal = paletteFor(night);

    var pIdx = clamp(Math.floor(position / SEG_LEN), 0, segCount - 1);
    var basePct = (position - pIdx * SEG_LEN) / SEG_LEN;
    var plIdx = clamp(Math.floor((position + PLAYER_Z) / SEG_LEN), 0, segCount - 1);
    var plSeg = segments[plIdx];
    var plPct = clamp(((position + PLAYER_Z) - plIdx * SEG_LEN) / SEG_LEN, 0, 1);
    var playerY = lerp(plSeg.p1.world.y, plSeg.p2.world.y, plPct);

    var shx = 0, shy = 0;
    if (shake > 0) {
      shx = (Math.random() - 0.5) * 14 * shake;
      shy = (Math.random() - 0.5) * 10 * shake;
    }
    ctx.save();
    ctx.translate(shx, shy);

    drawBackground(night, pal);

    // ground base under the horizon
    ctx.fillStyle = pal.ground[0];
    ctx.fillRect(-30, CY, W + 60, H - CY + 40);

    // ---- road strip
    var maxy = H;
    var x = 0, dx = -(segments[pIdx].curve * basePct);
    var n, si, seg;
    for (n = 0; n < DRAW_DIST; n++) {
      si = pIdx + n;
      if (si >= segCount) break;
      seg = segments[si];
      seg.visible = false;
      project(seg.p1, (playerX * ROAD_W) - x, playerY + CAMERA_HEIGHT, position);
      project(seg.p2, (playerX * ROAD_W) - x - dx, playerY + CAMERA_HEIGHT, position);
      x += dx;
      dx += seg.curve;
      if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
      seg.visible = true;
      drawSegment(seg, pal);
      maxy = seg.p2.screen.y;
    }

    // horizon fog band
    var fogGrad = ctx.createLinearGradient(0, CY, 0, CY + 92);
    fogGrad.addColorStop(0, css(pal.fogRGB, 0.62));
    fogGrad.addColorStop(0.4, css(pal.fogRGB, 0.26));
    fogGrad.addColorStop(1, css(pal.fogRGB, 0));
    ctx.fillStyle = fogGrad;
    ctx.fillRect(-30, CY, W + 60, 94);

    // ---- vehicles (far to near)
    var vis = [];
    for (var i = 0; i < vehicles.length; i++) {
      var v = vehicles[i];
      var vsi = Math.floor(v.dist / SEG_LEN);
      if (vsi < pIdx || vsi >= pIdx + DRAW_DIST || vsi >= segCount) continue;
      if (!segments[vsi].visible) continue;
      vis.push(v);
    }
    vis.sort(function (a, b) { return b.dist - a.dist; });
    for (var j = 0; j < vis.length; j++) {
      var v2 = vis[j];
      var vsi2 = Math.floor(v2.dist / SEG_LEN);
      var sgm = segments[vsi2];
      var pct = (v2.dist - vsi2 * SEG_LEN) / SEG_LEN;
      var s1 = sgm.p1.screen, s2 = sgm.p2.screen;
      if (s1.scale <= 0) continue;
      var depth = vsi2 - pIdx;
      var alpha = clamp((DRAW_DIST - depth) / 24, 0, 1);
      if (alpha <= 0.02) continue;
      var sx = s1.x + (s2.x - s1.x) * pct + s1.w * v2.offset;
      var sy = s1.y + (s2.y - s1.y) * pct;
      var wpx = s1.w * v2.wOff * 1.18;   // s1.w = half-road px; wOff is fraction of half-road world width (slight visual bump)
      drawVehicle(v2, sx, sy, wpx, alpha);
    }

    // ---- player car
    drawPlayer();

    // ---- particles
    for (var pi = 0; pi < particles.length; pi++) {
      var pt = particles[pi];
      ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // ---- speed lines
    var sp = speed / MAX_SPEED;
    if (sp > 0.82 || boosting) {
      var inten = boosting ? 1 : (sp - 0.82) / 0.18;
      ctx.strokeStyle = boosting ? 'rgba(180,249,255,' + (0.25 + 0.35 * inten).toFixed(2) + ')' : 'rgba(220,235,255,' + (0.20 * inten).toFixed(2) + ')';
      ctx.lineWidth = 2;
      var lines = boosting ? 22 : 12;
      ctx.beginPath();
      for (var li = 0; li < lines; li++) {
        var a = Math.random() * Math.PI * 2;
        var r0 = 190 + Math.random() * 190;
        var r1 = r0 + 50 + Math.random() * 140 * inten;
        ctx.moveTo(CX + Math.cos(a) * r0, CY + Math.sin(a) * r0 * 0.62);
        ctx.lineTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1 * 0.62);
      }
      ctx.stroke();
    }

    // ---- floating texts
    for (var fi = 0; fi < floating.length; fi++) {
      var ft = floating[fi];
      var fa = clamp(ft.life / 0.45, 0, 1);
      ctx.globalAlpha = fa;
      ctx.font = 'italic 900 ' + ft.size + 'px ' + FONT_CANVAS;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(4,2,18,.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color; ctx.shadowBlur = 14;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;

    // ---- banner (STAGE / CHECKPOINT)
    if (banner) {
      var bt = banner.t, bl = banner.life;
      var ba = bt < bl - 0.4 ? 1 : clamp((bl - bt) / 0.4, 0, 1);
      var pop = 1 + 0.3 * Math.max(0, 1 - bt / 0.16);
      ctx.save();
      ctx.globalAlpha = ba;
      ctx.translate(W / 2, H * 0.27);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 48px ' + FONT_CANVAS;
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(4,2,18,.85)';
      ctx.strokeText(banner.text, 0, 0);
      ctx.fillStyle = banner.color;
      ctx.shadowColor = banner.color; ctx.shadowBlur = 22;
      ctx.fillText(banner.text, 0, 0);
      ctx.shadowBlur = 0;
      ctx.font = '900 26px ' + FONT_CANVAS;
      ctx.fillStyle = '#ffffff';
      ctx.strokeText(banner.sub, 0, 44);
      ctx.fillText(banner.sub, 0, 44);
      ctx.restore();
    }

    // ---- crash flash
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,70,90,' + (flash * 0.38).toFixed(2) + ')';
      ctx.fillRect(-30, -30, W + 60, H + 60);
    }
    // ---- boost tint
    if (boosting) {
      ctx.fillStyle = 'rgba(95,243,255,0.05)';
      ctx.fillRect(-30, -30, W + 60, H + 60);
    }
    ctx.restore();

    // ---- low time warning vignette
    if (state === 'playing' && timeLeft <= 5 && timeLeft > 0) {
      var pulseA = 0.20 + 0.14 * Math.sin(animT * 9);
      var vg1 = ctx.createLinearGradient(0, 0, 0, 110);
      vg1.addColorStop(0, 'rgba(255,40,70,' + pulseA.toFixed(2) + ')');
      vg1.addColorStop(1, 'rgba(255,40,70,0)');
      ctx.fillStyle = vg1;
      ctx.fillRect(0, 0, W, 110);
      var vg2 = ctx.createLinearGradient(0, H - 90, 0, H);
      vg2.addColorStop(0, 'rgba(255,40,70,0)');
      vg2.addColorStop(1, 'rgba(255,40,70,' + pulseA.toFixed(2) + ')');
      ctx.fillStyle = vg2;
      ctx.fillRect(0, H - 90, W, 90);
    }
  }

  // =================================================================== HUD
  var hudCache = {};
  function setText(id, val) {
    if (hudCache[id] === val) return;
    hudCache[id] = val;
    var el = $(id);
    if (el) el.textContent = val;
  }
  function updateHud() {
    if (!cfg) return;
    setText('hud-stage', String(stage));
    setText('hud-score', fmt(score));
    var tl = Math.max(0, timeLeft);
    setText('hud-time', tl.toFixed(1));
    var timeEl = $('hud-time');
    if (timeEl) timeEl.classList.toggle('low', tl <= 5 && state === 'playing');
    var prog = clamp(position / cfg.goal, 0, 1);
    var pf = $('hud-progress');
    if (pf) pf.style.width = (prog * 100).toFixed(1) + '%';
    setText('hud-dist', fmt(Math.floor(position / 100)) + ' m');
    setText('hud-dist-goal', '/ ' + fmt(cfg.goal / 100) + ' m');
    setText('hud-speed', String(Math.round(speed / MAX_SPEED * 320)));
    var tf = $('hud-turbo-fill');
    if (tf) tf.style.width = clamp(turbo, 0, 100).toFixed(0) + '%';
    var tw = $('hud-turbo');
    if (tw) tw.classList.toggle('boosting', !!boosting);
    var sf = $('hud-shield-fill');
    if (sf) sf.style.width = clamp(shield, 0, 100) + '%';
    var sw = $('hud-shield');
    if (sw) sw.classList.toggle('danger', shield <= 40);
    setText('hud-combo-mult', '×' + comboMult().toFixed(1));
    var ce = $('hud-combo');
    if (ce) {
      ce.classList.toggle('hot', combo >= 4);
      ce.classList.toggle('on', combo > 0);
    }
  }

  // =================================================================== screens
  var SCREEN_IDS = { start: 'screen-start', paused: 'screen-pause', clear: 'screen-clear', over: 'screen-over' };
  function setScreen(name) {
    for (var k in SCREEN_IDS) {
      if (!Object.prototype.hasOwnProperty.call(SCREEN_IDS, k)) continue;
      var el = $(SCREEN_IDS[k]);
      if (el) el.classList.toggle('hidden', k !== name);
    }
    document.body.dataset.state = name;
    $('hud').classList.toggle('hidden', !(name === 'playing' || name === 'paused'));
    var pb = $('btn-pause');
    pb.hidden = !(name === 'playing' || name === 'paused');
    pb.classList.toggle('is-paused', name === 'paused');
  }

  function refreshStart() {
    $('start-best').textContent = fmt(save.bestScore);
    $('start-best-stage').textContent = String(save.bestStage);
    $('start-best-dist').textContent = fmt(save.bestDist) + ' m';
  }

  function fillClear() {
    if (!lastClear) return;
    $('clear-title').textContent = t('clearTitle').replace('{n}', lastClear.stage);
    $('clear-time').textContent = lastClear.timeLeft.toFixed(1) + 's';
    $('clear-shield').textContent = String(lastClear.shield);
    $('clear-combo').textContent = String(lastClear.combo);
    $('clear-bonus').textContent = '+' + fmt(lastClear.bonus);
    $('clear-total').textContent = fmt(lastClear.total);
  }

  function fillOver() {
    if (!lastOver) return;
    $('over-reason').textContent = t(lastOver.reason === 'time' ? 'reasonTime' : 'reasonWrecked');
    $('final-score').textContent = fmt(lastOver.score);
    $('final-stage').textContent = String(lastOver.stage);
    $('final-dist').textContent = fmt(lastOver.dist) + ' m';
    $('final-nearmiss').textContent = String(lastOver.nearMiss);
    $('final-combo').textContent = String(lastOver.combo);
    $('over-best').textContent = fmt(lastOver.best);
    $('new-best').classList.toggle('hidden', !lastOver.newBest);
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.body.dataset.lang = lang;
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'));
    }
    $('btn-lang').textContent = lang === 'ko' ? 'English' : '한국어';
    refreshStart();
    if (state === 'clear') fillClear();
    if (state === 'over') fillOver();
    hudCache = {};
    updateHud();
  }

  function toggleLang() {
    lang = (lang === 'ko') ? 'en' : 'ko';
    save.lang = lang;
    writeSave();
    applyLang();
  }

  function toggleMute() {
    muted = !muted;
    save.muted = muted;
    writeSave();
    audio.setMuted(muted);
    $('btn-mute').setAttribute('aria-pressed', muted ? 'true' : 'false');
    $('btn-mute').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  }

  // =================================================================== input
  function onKeyDown(e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { input.left = true; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { input.right = true; e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { input.turbo = true; e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { input.brake = true; e.preventDefault(); }
    else if (k === 'p' || k === 'P' || k === 'Escape') { togglePause(); e.preventDefault(); }
    else if (k === 'm' || k === 'M') { toggleMute(); }
    else if (k === 'Enter') { handleEnter(); e.preventDefault(); }
  }
  function onKeyUp(e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = false;
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') input.turbo = false;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') input.brake = false;
  }
  function handleEnter() {
    if (state === 'start') startGame();
    else if (state === 'over') startGame();
    else if (state === 'clear') nextStage();
    else if (state === 'paused') resumeGame();
  }

  function bindHoldButton(el, prop) {
    if (!el) return;
    var down = function (e) {
      e.preventDefault();
      input[prop] = true;
      el.classList.add('active');
      if (el.setPointerCapture && e.pointerId !== undefined) { try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
    };
    var up = function (e) {
      if (e) e.preventDefault();
      input[prop] = false;
      el.classList.remove('active');
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function bindUi() {
    $('btn-play').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); startGame(); });
    $('btn-newgame').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); startGame(); });
    $('btn-next').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); nextStage(); });
    $('btn-clear-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-over-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-pause-menu').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toMenu(); });
    $('btn-resume').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); resumeGame(); });
    $('btn-pause').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); togglePause(); });
    $('btn-mute').addEventListener('click', function (e) { e.currentTarget.blur(); toggleMute(); });
    $('btn-lang').addEventListener('click', function (e) { e.currentTarget.blur(); audio.click(); toggleLang(); });

    bindHoldButton($('btn-left'), 'left');
    bindHoldButton($('btn-right'), 'right');
    bindHoldButton($('btn-turbo'), 'turbo');
    bindHoldButton($('btn-brake'), 'brake');

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () {
      input.left = false; input.right = false; input.turbo = false; input.brake = false; input.drag = 0; dragging = false;
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'playing') pauseGame();
    });

    // canvas drag steering (touch or mouse)
    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing') return;
      dragging = true;
      dragId = e.pointerId;
      dragStartX = e.clientX;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== dragId) return;
      var rect = canvas.getBoundingClientRect();
      var span = Math.max(40, rect.width * 0.16);
      input.drag = clamp((e.clientX - dragStartX) / span, -1, 1);
    });
    var endDrag = function (e) {
      if (!dragging) return;
      if (e && e.pointerId !== undefined && e.pointerId !== dragId) return;
      dragging = false;
      dragId = null;
      input.drag = 0;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);

    window.addEventListener('resize', resizeStage);
  }

  function resizeStage() {
    var stageEl = $('stage');
    var w = stageEl.getBoundingClientRect().width;
    var fs = Math.max(9.5, w / 60);
    stageEl.style.fontSize = fs.toFixed(2) + 'px';
    stageEl.classList.toggle('compact', w < 620);
  }

  // =================================================================== boot
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (isTouch) document.body.classList.add('touch-device');

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    nowT = ts / 1000;
    if (!frozen) {
      if (state === 'playing') update(dt);
      else if (state === 'clear' || state === 'over') { animT += dt; updateFx(dt); }
    }
    render();
    updateHud();
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    loadSave();
    lang = save.lang || 'ko';
    muted = !!save.muted;
    audio.setMuted(muted);
    $('btn-mute').setAttribute('aria-pressed', muted ? 'true' : 'false');
    resizeStage();
    bindUi();
    attract();
    applyLang();
    setScreen('start');
    refreshStart();
    requestAnimationFrame(frame);
  }

  // =================================================================== debug / test API
  function syncPrev() {
    var plane = position + PLAYER_Z;
    for (var i = 0; i < vehicles.length; i++) vehicles[i].prevRel = vehicles[i].dist - plane;
  }

  var api = {
    version: '1.0.0',
    CFG: { W: W, H: H, SEG_LEN: SEG_LEN, ROAD_W: ROAD_W, MAX_SPEED: MAX_SPEED, TURBO_MAX: TURBO_MAX, PLAYER_Z: PLAYER_Z, PLAYER_W_OFF: PLAYER_W_OFF, PLAYER_LEN: PLAYER_LEN, NEAR_MISS_PAD: NEAR_MISS_PAD, CRASH_SHIELD: CRASH_SHIELD, CRASH_TIME: CRASH_TIME, SAVE_KEY: SAVE_KEY },
    get state() { return state; },
    get stage() { return stage; },
    get cfg() { return cfg; },
    get score() { return Math.floor(score); },
    get scoreExact() { return score; },
    get timeLeft() { return timeLeft; },
    get speed() { return speed; },
    get position() { return position; },
    get playerX() { return playerX; },
    get combo() { return combo; },
    get comboMult() { return comboMult(); },
    get comboBest() { return comboBest; },
    get runBestCombo() { return runBestCombo; }, 
    get turbo() { return turbo; },
    get shield() { return shield; },
    get boosting() { return boosting; },
    get nearMisses() { return nearMisses; },
    get crashes() { return crashes; },
    get invuln() { return invuln; },
    get goal() { return cfg ? cfg.goal : 0; },
    get progress() { return cfg ? position / cfg.goal : 0; },
    get night() { return cfg ? nightAt(clamp(position / cfg.goal, 0, 1)) : 0; },
    get lang() { return lang; },
    get muted() { return muted; },
    get save() { return JSON.parse(JSON.stringify(save)); },
    get events() { return events.slice(); },
    get vehicles() {
      return vehicles.map(function (v) { return { type: v.type, dist: +v.dist.toFixed(1), offset: +v.offset.toFixed(3), speed: v.speed, dir: v.dir, wOff: v.wOff, len: v.len, passed: v.passed, crashed: v.crashed }; });
    },
    get well() { return segments.length; },
    get overReason() { return overReason; },
    get lastOver() { return lastOver; },
    get lastClear() { return lastClear; },
    get audioState() { return { ctx: audio.ctx ? audio.ctx.state : 'none', music: audio.musicOn, engine: audio.engineOn, muted: audio.muted }; },
    get input() { return { left: input.left, right: input.right, turbo: input.turbo, brake: input.brake, drag: input.drag }; },
    debug: {
      freeze: function (v) { frozen = !!v; if (v) lastTs = 0; },
      setDriftLock: function (v) { driftLock = !!v; },
      step: function (dt) { update(dt); render(); updateHud(); },
      simulate: function (sec) {
        var n = Math.round(sec * 60);
        for (var i = 0; i < n; i++) update(1 / 60);
        render(); updateHud();
      },
      render: function () { render(); updateHud(); },
      setTime: function (v) { timeLeft = v; },
      setShield: function (v) { shield = v; },
      setSpeed: function (v) { speed = v; },
      setPosition: function (d) { position = d; syncPrev(); },
      setPlayerX: function (x) { playerX = x; },
      setTurbo: function (v) { turbo = v; },
      setInvuln: function (v) { invuln = v; },
      setCombo: function (c, tt) { combo = c; comboTimer = tt === undefined ? 4.5 : tt; if (c > comboBest) comboBest = c; },
      setCpPassed: function (a) { cpPassed = [!!a[0], !!a[1]]; },
      clearFx: function () { floating = []; particles = []; banner = null; },
      setBanner: function (text, sub, color, life) { banner = { t: 0, life: life || 1.8, text: text, sub: sub || '', color: color || '#5ff3ff' }; },
      setState: function (s) { state = s; },
      startStage: function (n) { if (n === 1) resetRun(); startStage(n); },
      startGame: function () { startGame(); },
      nextStage: function () { nextStage(); },
      toMenu: function () { toMenu(); },
      pause: function () { pauseGame(); },
      resume: function () { resumeGame(); },
      clearVehicles: function () { vehicles = []; },
      addVehicle: function (type, dist, offset, speedFrac, dir) {
        var v = makeVehicle(Math.random, type, dist, offset, speedFrac === undefined ? 0.45 : speedFrac, dir === undefined ? 1 : dir);
        v.prevRel = v.dist - (position + PLAYER_Z);
        vehicles.push(v);
        return vehicles.length - 1;
      },
      syncVehicles: syncPrev,
      setInput: function (o) { if (!o) return; ['left', 'right', 'turbo', 'brake', 'drag'].forEach(function (k) { if (o[k] !== undefined) input[k] = o[k]; }); },
      clearInput: function () { input.left = false; input.right = false; input.turbo = false; input.brake = false; input.drag = 0; },
      clearEvents: function () { events = []; },
      stageCfg: stageCfg,
      vehiclesOfType: function (ty) { return vehicles.filter(function (v) { return v.type === ty; }).length; },
      nearMissThreshold: function () { return (VEH_SPECS.car.wOff + PLAYER_W_OFF) * 0.5 * 0.86; },
      setScoreReset: function () { score = 0; scoreFrac = 0; },
      latHitOf: function (type) { var sp = VEH_SPECS[type] || VEH_SPECS.car; return (sp.wOff + PLAYER_W_OFF) * 0.5 * 0.86; },
      trackStats: function () {
        var maxAbsCurve = 0, minY = 1e9, maxY = -1e9, curves = 0;
        for (var i = 0; i < segments.length; i++) {
          var s = segments[i];
          if (Math.abs(s.curve) > maxAbsCurve) maxAbsCurve = Math.abs(s.curve);
          if (Math.abs(s.curve) > 0.5) curves++;
          if (s.p1.world.y < minY) minY = s.p1.world.y;
          if (s.p1.world.y > maxY) maxY = s.p1.world.y;
        }
        return { segCount: segments.length, maxAbsCurve: maxAbsCurve, curvedSegs: curves, minY: minY, maxY: maxY };
      },
      nextCurve: function (fromPos) {
        var start = Math.max(0, Math.floor((fromPos || position) / SEG_LEN));
        for (var i = start; i < Math.min(segments.length, start + 400); i++) {
          if (Math.abs(segments[i].curve) > 0.6) return { index: i, curve: segments[i].curve };
        }
        return null;
      },
      vehicleCounts: function () {
        var c = { car: 0, fast: 0, truck: 0, barrier: 0, oncoming: 0, lanechanger: 0 };
        for (var i = 0; i < vehicles.length; i++) { if (c[vehicles[i].type] !== undefined) c[vehicles[i].type]++; }
        return c;
      }
    }
  };
  window.__RACER__ = api;

  window.addEventListener('DOMContentLoaded', boot);
  if (document.readyState === 'interactive' || document.readyState === 'complete') boot();
})();
