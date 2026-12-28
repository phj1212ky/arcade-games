/* NEON BLOCK 2048 — 무한 네온 퍼즐 (v1.0.0, 하드코어 에디션)
   Original neon 2048 puzzle: 75-second Time Attack (default) + Classic mode,
   chain combo multiplier, locked obstacle blocks and countdown bomb tiles.
   Vanilla JS + Canvas 2D + Web Audio API. All art is drawn procedurally;
   no external images, fonts, libraries or audio files. */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var W = 540, H = 840;
  var TAU = Math.PI * 2;
  var SAVE_KEY = 'neonblock2048.save.v1';
  var FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ board geometry
  var N = 4;
  var CELL = 116, GAP = 12;
  var BOARD_X = 20, BOARD_Y = 156;
  var BOARD_W = N * CELL + (N - 1) * GAP;      // 500
  var PANEL = { x: 12, y: 148, w: 516, h: 516, r: 22 };

  // ------------------------------------------------------------------ rules / balance (hardcore)
  var TIME_START = 75;             // seconds on the clock (Time Attack, default)
  var TIME_MAX = 120;
  var TIME_MERGE_GAIN = 0.30;      // seconds per merge
  var TIME_BOMB_PENALTY = 8;       // seconds lost when a bomb explodes
  var TIME_DEFUSE_GAIN = 3;
  var TIME_HAZARD_EVERY = 5;       // Time Attack: a hazard every 5 moves
  var TIME_FIRST_HAZARD = 4;
  var CLASSIC_HAZARD_EVERY = 6;    // Classic: a hazard every 6 moves
  var CLASSIC_FIRST_HAZARD = 5;
  var BOMB_COUNT = 5;              // moves until the bomb explodes
  var MAX_HAZARDS = 6;             // at most 6 hazards on the board at once
  var SPAWN_W_TIME = [70, 25, 5];      // new tile value weights: 2 / 4 / 8
  var SPAWN_W_CLASSIC = [65, 30, 5];
  var SCORE_LOCK = 150;
  var SCORE_DEFUSE = 200;
  var SCORE_BOMB_PENALTY = 150;
  var START_TILES = 3;
  var MOVE_ANIM = 0.085;
  var SWIPE_MIN = 24;

  var TILE_STYLE = {
    2:    { c1: '#c9f6ff', c2: '#1aa6e8', ink: '#03121f', glow: '#5ff3ff' },
    4:    { c1: '#9ef3ff', c2: '#2f7bff', ink: '#04101f', glow: '#5ff3ff' },
    8:    { c1: '#b6ffd8', c2: '#19c27a', ink: '#04200f', glow: '#7dffb0' },
    16:   { c1: '#d9ffb6', c2: '#6ad81a', ink: '#0c2003', glow: '#a6ff4d' },
    32:   { c1: '#fff3ad', c2: '#f0b400', ink: '#241900', glow: '#ffe14d' },
    64:   { c1: '#ffd89a', c2: '#ff7a10', ink: '#241100', glow: '#ffb347' },
    128:  { c1: '#ffb69a', c2: '#ff4a2e', ink: '#2a0700', glow: '#ff8a5c' },
    256:  { c1: '#ffb0ea', c2: '#ff22b8', ink: '#2a0021', glow: '#ff5fe0' },
    512:  { c1: '#d5c2ff', c2: '#7a3cff', ink: '#12003a', glow: '#b39bff' },
    1024: { c1: '#c0b4ff', c2: '#4a1fe0', ink: '#ffffff', glow: '#9d7bff' },
    2048: { c1: '#fff0a8', c2: '#ffa600', ink: '#2a1700', glow: '#ffd24a' },
    4096: { c1: '#ffb8c6', c2: '#ff1650', ink: '#2a0008', glow: '#ff4d5e' },
    8192: { c1: '#c8ffe0', c2: '#00c2a8', ink: '#06231f', glow: '#3df0d0' }
  };
  function tileStyle(v) { return TILE_STYLE[v] || { c1: '#ffe6b0', c2: '#ff5a6a', ink: '#2a0008', glow: '#ffd24a' }; }

  // ------------------------------------------------------------------ i18n
  var I18N = {
    ko: {
      docTitle: 'NEON BLOCK 2048 — 무한 네온 퍼즐 | 아케이드 HTML5 웹게임',
      canvasLabel: 'NEON BLOCK 2048 게임 화면',
      logoSub: '무한 네온 퍼즐',
      tagline: '스와이프로 합치고, 폭탄을 해제하라! 75초 타임어택.',
      modeTimeBadge: '기본 · 추천', modeTimeTitle: '타임어택 75초', modeTimeDesc: '합칠수록 시간이 늘고, 시간이 0이 되면 끝!',
      modeClassicBadge: '무한 도전', modeClassicTitle: '클래식', modeClassicDesc: '시간 제한 없음 — 이동 불가가 되는 순간 끝!',
      how1t: '밀고 합치기', how1d: '스와이프 · ←→↑↓ / WASD',
      how2t: '콤보', how2d: '연속 합치기로 배수 최대 ×3',
      how3t: '폭탄·잠금', how3d: '옆에서 합쳐 해제·파괴!',
      hzLock: '잠긴 블록: 옆에서 합치면 부숴짐 (+150)',
      hzBomb: '폭탄: 5턴 안에 옆에서 합쳐 해제 (+200) — 0이 되면 주변 폭발!',
      bestTime: '타임어택 최고', bestClassic: '클래식 최고',
      play: '플레이 시작',
      keysHint: '←→↑↓/WASD 또는 스와이프 이동 · P 일시정지 · M 소리 · Enter 시작',
      paused: '일시정지', pauseNote: '잠깐 숨을 고르는 중…', resume: '계속하기', restart: '처음부터', menu: '메인 화면으로', pauseHint: 'P / Esc 로 계속하기',
      gameOver: 'GAME OVER', timeUpTitle: 'TIME UP!', newBest: '신기록!',
      finalScore: '최종 점수', bestScore: '최고 점수', overTile: '최대 타일', overMerges: '합친 횟수', overCombo: '최고 콤보', overTurns: '이동 횟수',
      retry: '한 판 더!', retryHint: 'Enter / Space 로 다시 시작',
      hudScore: 'SCORE', hudBest: 'BEST', hudTime: 'TIME ATTACK', hudClassic: 'CLASSIC', hudMoves: 'MOVES',
      chain: 'CHAIN', nextHazard: '다음 장애물까지 {n}턴', hazardCap: '장애물 가득!', locked: '잠금', bomb: '폭탄',
      footerHint: '스와이프 / ←→↑↓ · 옆에서 합치면 잠금 파괴 · 폭탄 해제',
      bTimeUp: 'TIME UP!', bBoom: 'BOOM!', bDefuse: 'DEFUSED!', bLock: 'LOCK BREAK!', b2048: '2048 ACHIEVED!', bCombo: 'CHAIN ×{n}',
      defused: '해제!', lockBroke: '파괴!', timeBonus: '시간 +{n}', mutedOn: '소리 꺼짐', mutedOff: '소리 켜짐'
    },
    en: {
      docTitle: 'NEON BLOCK 2048 — Endless Neon Puzzle | Arcade HTML5 Web Game',
      canvasLabel: 'NEON BLOCK 2048 game screen',
      logoSub: 'ENDLESS NEON PUZZLE',
      tagline: 'Swipe to merge, defuse the bombs! 75-second Time Attack.',
      modeTimeBadge: 'DEFAULT · BEST', modeTimeTitle: 'Time Attack 75s', modeTimeDesc: 'Merges add time — hit zero and it is over!',
      modeClassicBadge: 'ENDLESS', modeClassicTitle: 'Classic', modeClassicDesc: 'No clock — ends the moment you cannot move!',
      how1t: 'Slide & merge', how1d: 'Swipe · arrows / WASD',
      how2t: 'Chain combo', how2d: 'Consecutive merges up to ×3',
      how3t: 'Bomb · Lock', how3d: 'Merge beside them to clear!',
      hzLock: 'Locked block: merge beside it to smash (+150)',
      hzBomb: 'Bomb: merge beside it within 5 moves to defuse (+200) — at 0 it blasts around!',
      bestTime: 'Time Attack best', bestClassic: 'Classic best',
      play: 'START GAME',
      keysHint: 'Arrows/WASD or swipe · P pause · M mute · Enter start',
      paused: 'PAUSED', pauseNote: 'Take a breath…', resume: 'RESUME', restart: 'RESTART', menu: 'MAIN MENU', pauseHint: 'Press P / Esc to resume',
      gameOver: 'GAME OVER', timeUpTitle: 'TIME UP!', newBest: 'NEW BEST!',
      finalScore: 'FINAL SCORE', bestScore: 'BEST', overTile: 'MAX TILE', overMerges: 'MERGES', overCombo: 'BEST CHAIN', overTurns: 'MOVES',
      retry: 'PLAY AGAIN', retryHint: 'Press Enter / Space to retry',
      hudScore: 'SCORE', hudBest: 'BEST', hudTime: 'TIME ATTACK', hudClassic: 'CLASSIC', hudMoves: 'MOVES',
      chain: 'CHAIN', nextHazard: 'Next hazard in {n}', hazardCap: 'HAZARDS FULL!', locked: 'LOCK', bomb: 'BOMB',
      footerHint: 'Swipe / arrows · merge beside locks & bombs to clear',
      bTimeUp: 'TIME UP!', bBoom: 'BOOM!', bDefuse: 'DEFUSED!', bLock: 'LOCK BREAK!', b2048: '2048 ACHIEVED!', bCombo: 'CHAIN ×{n}',
      defused: 'DEFUSED!', lockBroke: 'SMASHED!', timeBonus: '+{n}s', mutedOn: 'Sound off', mutedOff: 'Sound on'
    }
  };
  function t(key, vars) {
    var d = I18N[save && save.lang === 'en' ? 'en' : 'ko'];
    var s = d[key] != null ? d[key] : (I18N.ko[key] != null ? I18N.ko[key] : key);
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
    return s;
  }

  // ------------------------------------------------------------------ utils
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function fmt(n) {
    n = Math.round(n);
    var s = String(Math.abs(n)), out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return (n < 0 ? '-' : '') + s + out;
  }
  function fmtTime(sec) {
    sec = Math.max(0, sec);
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60), d = Math.floor((sec % 1) * 10);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + (m === 0 ? '.' + d : '');
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t2 = Math.imul(a ^ (a >>> 15), 1 | a);
      t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2;
      return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296;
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
  function idx(r, c) { return r * N + c; }
  function cellX(c) { return BOARD_X + c * (CELL + GAP); }
  function cellY(r) { return BOARD_Y + r * (CELL + GAP); }
  function cellCenter(r, c) { return { x: cellX(c) + CELL / 2, y: cellY(r) + CELL / 2 }; }

  // ------------------------------------------------------------------ state
  var canvas = null, ctx2d = null, audio = null;
  var state = 'start';
  var mode = 'time';
  var grid = emptyGrid();
  var nextId = 1;
  var score = 0, moves = 0, combo = 0, maxCombo = 0, mergesTotal = 0, maxTile = 0;
  var timeLeft = TIME_START, gameTime = 0;
  var hazardsSpawned = 0, hazardsCleared = 0, nextHazardIn = TIME_FIRST_HAZARD;
  var achieved2048 = false;
  var anims = [], animT = 0;
  var particles = [], rings = [], texts = [], banners = [];
  var shake = 0, flash = 0, frozen = false, rnd = Math.random;
  var newBest = false, endReason = '';
  var renderTime = 0;
  var closed = false;
  var activePointer = null;
  var save = defaultSave();

  function defaultSave() { return { v: 1, bestTime: 0, bestClassic: 0, bestTimeTile: 0, bestClassicTile: 0, plays: 0, muted: false, lang: 'ko' }; }
  function emptyGrid() { return [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]; }

  function loadSave() {
    var s = defaultSave();
    try {
      var raw = global.localStorage ? global.localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          s.bestTime = Number(d.bestTime) || 0;
          s.bestClassic = Number(d.bestClassic) || 0;
          s.bestTimeTile = Number(d.bestTimeTile) || 0;
          s.bestClassicTile = Number(d.bestClassicTile) || 0;
          s.plays = Number(d.plays) || 0;
          s.muted = !!d.muted;
          s.lang = d.lang === 'en' ? 'en' : 'ko';
        }
      }
    } catch (e) {}
    return s;
  }
  function persist() {
    try { if (global.localStorage) global.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  function byId(id) { return document.getElementById(id); }

  // ------------------------------------------------------------------ tile / hazard constructors
  function makeTile(v) { return { kind: 'tile', id: nextId++, v: v, born: 0.16, pop: 0 }; }
  function makeLock(hp) { return { kind: 'lock', id: nextId++, hp: hp || 1, maxHp: hp || 1, born: 0.22, crack: 0 }; }
  function makeBomb(n) { return { kind: 'bomb', id: nextId++, n: n == null ? BOMB_COUNT : n, born: 0.22, tickFlash: 0 }; }

  function emptyCells(g) {
    var out = [];
    for (var i = 0; i < N * N; i++) if (!(g || grid)[i]) out.push(i);
    return out;
  }
  function countHazards(g) {
    var n = 0, a = g || grid;
    for (var i = 0; i < N * N; i++) if (a[i] && a[i].kind !== 'tile') n++;
    return n;
  }
  function hasTileValue(v) {
    for (var i = 0; i < N * N; i++) if (grid[i] && grid[i].kind === 'tile' && grid[i].v >= v) return true;
    return false;
  }
  function comboMult() { return 1 + Math.min(2, 0.1 * Math.max(0, combo - 1)); }

  // ------------------------------------------------------------------ pure slide simulation
  function lineCells(dir, i) {
    var c, out = [];
    for (var k = 0; k < N; k++) {
      if (dir === 0) { out.push([k, i]); }          // up
      else if (dir === 2) { out.push([N - 1 - k, i]); } // down
      else if (dir === 3) { out.push([i, k]); }     // left
      else { out.push([i, N - 1 - k]); }            // right
    }
    return out;
  }

  function slideGrid(src, dir) {
    var out = emptyGrid();
    var merges = [], moving = [], moved = false;

    function resolveSegment(segCells, tiles) {
      if (!tiles.length) return;
      var res = [];
      for (var j = 0; j < tiles.length; j++) {
        var o = tiles[j];
        var last = res.length ? res[res.length - 1] : null;
        if (last && !last.merged && last.v === o.tile.v) {
          last.v *= 2;
          last.merged = true;
          last.sources.push(o);
        } else {
          res.push({ v: o.tile.v, merged: false, sources: [o] });
        }
      }
      for (var q = 0; q < res.length; q++) {
        var dst = segCells[q];
        var rr = dst[0], cc = dst[1];
        var primary = res[q].sources[0].tile;
        var nt = { kind: 'tile', id: primary.id, v: res[q].v, born: 0, pop: res[q].merged ? 0.22 : 0 };
        out[idx(rr, cc)] = nt;
        for (var s = 0; s < res[q].sources.length; s++) {
          var so = res[q].sources[s];
          if (so.r !== rr || so.c !== cc) moved = true;
          moving.push({ v: so.tile.v, fromR: so.r, fromC: so.c, toR: rr, toC: cc });
        }
        if (res[q].merged) {
          merges.push({ r: rr, c: cc, v: res[q].v });
          moved = true;
        }
      }
    }

    for (var i = 0; i < N; i++) {
      var line = lineCells(dir, i);
      var segCells = [], tiles = [];
      for (var k = 0; k < N; k++) {
        var rr0 = line[k][0], cc0 = line[k][1];
        var cell = src[idx(rr0, cc0)];
        if (cell && cell.kind !== 'tile') {
          resolveSegment(segCells, tiles);
          segCells = []; tiles = [];
          out[idx(rr0, cc0)] = cell; // hazards stay put and block the line
        } else {
          segCells.push([rr0, cc0]);
          if (cell) tiles.push({ tile: cell, r: rr0, c: cc0 });
        }
      }
      resolveSegment(segCells, tiles);
    }
    return { moved: moved, grid: out, merges: merges, moving: moving };
  }

  function hasMoves(g) {
    var src = g || grid;
    for (var i = 0; i < N * N; i++) if (!src[i]) return true;
    for (var d = 0; d < 4; d++) if (slideGrid(src, d).moved) return true;
    return false;
  }

  // ------------------------------------------------------------------ spawning
  function spawnTile() {
    var cells = emptyCells();
    if (!cells.length) return null;
    var pick = cells[Math.floor(rnd() * cells.length) % cells.length];
    var r = rnd();
    var w = mode === 'time' ? SPAWN_W_TIME : SPAWN_W_CLASSIC;
    var v = r < w[0] / 100 ? 2 : (r < (w[0] + w[1]) / 100 ? 4 : 8);
    var tile = makeTile(v);
    grid[pick] = tile;
    if (v > maxTile) maxTile = v;
    audio && audio.spawn();
    return { r: Math.floor(pick / N), c: pick % N, v: v };
  }

  function trySpawnHazard() {
    if (countHazards() >= MAX_HAZARDS) return false;
    var cells = emptyCells();
    if (!cells.length) return false;
    var pick = cells[Math.floor(rnd() * cells.length) % cells.length];
    hazardsSpawned++;
    var r2 = rnd();
    if (r2 < 0.6) {
      var hp = hazardsSpawned >= 4 ? 2 : 1;
      grid[pick] = makeLock(hp);
    } else {
      grid[pick] = makeBomb(BOMB_COUNT);
    }
    audio && audio.hazardSpawn();
    return true;
  }

  // ------------------------------------------------------------------ FX helpers
  function addText(r, c, str, color, size, dy) {
    var p = cellCenter(r, c);
    texts.push({ x: p.x, y: p.y - 8 + (dy || 0), text: str, color: color || '#fff', size: size || 20, life: 0.75, max: 0.75, vy: -44 });
  }
  function addRing(r, c, color, maxR) {
    var p = cellCenter(r, c);
    rings.push({ x: p.x, y: p.y, r: 14, maxR: maxR || 78, life: 0.32, max: 0.32, color: color || '#5ff3ff', width: 4 });
  }
  function burst(r, c, color, n) {
    var p = cellCenter(r, c);
    for (var i = 0; i < n; i++) {
      var a = rnd() * TAU, sp = 60 + rnd() * 220;
      particles.push({ x: p.x + (rnd() - 0.5) * 30, y: p.y + (rnd() - 0.5) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.4 + rnd() * 0.25, max: 0.6, size: 2.5 + rnd() * 3.5, color: color, shape: rnd() < 0.4 ? 'shard' : 'dot', rot: rnd() * TAU, vr: (rnd() - 0.5) * 10, g: 260 });
    }
  }
  function addBanner(text, sub, color) {
    banners.push({ text: text, sub: sub || '', life: 1.2, max: 1.2, color: color || '#5ff3ff' });
  }

  // ------------------------------------------------------------------ hazards
  function reactHazards(r, c) {
    var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (var i = 0; i < 4; i++) {
      var rr = r + dirs[i][0], cc = c + dirs[i][1];
      if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
      var k = idx(rr, cc), h = grid[k];
      if (!h) continue;
      if (h.kind === 'lock') {
        h.hp--; h.crack = 0.28;
        audio && audio.lockCrack();
        burst(rr, cc, '#b8c6ea', 6);
        if (h.hp <= 0) {
          grid[k] = null;
          score += SCORE_LOCK;
          hazardsCleared++;
          addText(rr, cc, '+' + SCORE_LOCK, '#b8c6ea', 20);
          addRing(rr, cc, '#b8c6ea', 86);
          burst(rr, cc, '#dbe4ff', 16);
          addBanner(t('bLock'), '', '#b8c6ea');
          audio && audio.lockBreak();
          shake = Math.max(shake, 5);
        }
      } else if (h.kind === 'bomb') {
        grid[k] = null;
        score += SCORE_DEFUSE;
        hazardsCleared++;
        var bonusTxt = t('defused');
        if (mode === 'time') { timeLeft = Math.min(TIME_MAX, timeLeft + TIME_DEFUSE_GAIN); bonusTxt += ' ' + t('timeBonus', { n: TIME_DEFUSE_GAIN }); }
        addText(rr, cc, '+' + SCORE_DEFUSE, '#ffd24a', 20);
        addRing(rr, cc, '#ffd24a', 96);
        burst(rr, cc, '#ffe14d', 18);
        addBanner(t('bDefuse'), bonusTxt, '#ffd24a');
        audio && audio.defuse();
        shake = Math.max(shake, 4);
      }
    }
  }

  function explodeAt(r, c, depth) {
    var k = idx(r, c), b = grid[k];
    if (!b || b.kind !== 'bomb') return 0;
    depth = depth || 0;
    grid[k] = null;
    var killed = 0;
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
        var j = idx(rr, cc), o = grid[j];
        if (!o) continue;
        if (o.kind === 'bomb' && depth < 8) {
          killed += explodeAt(rr, cc, depth + 1);
          continue;
        }
        grid[j] = null;
        killed++;
        burst(rr, cc, o.kind === 'lock' ? '#b8c6ea' : tileStyle(o.v).glow, 8);
      }
    }
    score = Math.max(0, score - SCORE_BOMB_PENALTY);
    if (mode === 'time') timeLeft = Math.max(0, timeLeft - TIME_BOMB_PENALTY);
    shake = Math.max(shake, 15);
    flash = Math.max(flash, 0.55);
    addRing(r, c, '#ff5c3b', 210);
    burst(r, c, '#ff8a4c', 26);
    addText(r, c, '-' + SCORE_BOMB_PENALTY, '#ff6c86', 24);
    addBanner(t('bBoom'), mode === 'time' ? t('timeBonus', { n: -TIME_BOMB_PENALTY }) : '', '#ff5c3b');
    audio && audio.bombExplode();
    return killed + 1;
  }

  function tickBombs() {
    var list = [];
    for (var i = 0; i < N * N; i++) if (grid[i] && grid[i].kind === 'bomb') list.push([Math.floor(i / N), i % N]);
    for (var j = 0; j < list.length; j++) {
      var b = grid[idx(list[j][0], list[j][1])];
      if (!b || b.kind !== 'bomb') continue;
      b.n--;
      b.tickFlash = 0.26;
      if (b.n <= 0) explodeAt(list[j][0], list[j][1], 0);
      else audio && audio.bombTick();
    }
  }

  // ------------------------------------------------------------------ move
  function move(dir) {
    if (state !== 'playing') return false;
    var res = slideGrid(grid, dir);
    if (!res.moved) { shake = Math.max(shake, 1.6); return false; }
    grid = res.grid;
    anims = res.moving;
    animT = 0;
    moves++;

    if (res.merges.length > 0) {
      combo++;
      if (combo > maxCombo) maxCombo = combo;
    } else {
      combo = 0;
    }
    var mult = comboMult();
    for (var i = 0; i < res.merges.length; i++) {
      var m = res.merges[i];
      mergesTotal++;
      if (m.v > maxTile) maxTile = m.v;
      var g = Math.round(m.v * mult);
      score += g;
      addText(m.r, m.c, '+' + g, '#ffffff', 20);
      addRing(m.r, m.c, tileStyle(m.v).glow, 70);
      burst(m.r, m.c, tileStyle(m.v).glow, 5);
      var tier = Math.round(Math.log(m.v) / Math.LN2) - 1;
      audio && audio.merge(tier);
      if (mode === 'time') {
        timeLeft = Math.min(TIME_MAX, timeLeft + TIME_MERGE_GAIN);
        if (m.v >= 2048) timeLeft = Math.min(TIME_MAX, timeLeft + 15);
        else if (m.v >= 1024) timeLeft = Math.min(TIME_MAX, timeLeft + 8);
        else if (m.v >= 512) timeLeft = Math.min(TIME_MAX, timeLeft + 5);
        else if (m.v >= 256) timeLeft = Math.min(TIME_MAX, timeLeft + 3);
        if (m.v >= 256) addText(m.r, m.c, t('timeBonus', { n: m.v >= 2048 ? 15 : (m.v >= 1024 ? 8 : (m.v >= 512 ? 5 : 3)) }), '#ffd24a', 17, 30);
      }
      shake = Math.max(shake, m.v >= 256 ? 7 : (m.v >= 64 ? 4 : 2));
      if (m.v >= 2048 && !achieved2048) {
        achieved2048 = true;
        addBanner(t('b2048'), '', '#ffd24a');
        flash = Math.max(flash, 0.7);
        audio && audio.big2048();
      }
    }
    if (res.merges.length > 1 && combo >= 2) audio && audio.combo(combo);

    // hazards react to merges
    for (var q = 0; q < res.merges.length; q++) reactHazards(res.merges[q].r, res.merges[q].c);

    // new tile + bomb countdown + hazard schedule
    spawnTile();
    tickBombs();
    nextHazardIn--;
    if (nextHazardIn <= 0) {
      nextHazardIn = trySpawnHazard() ? (mode === 'time' ? TIME_HAZARD_EVERY : CLASSIC_HAZARD_EVERY) : 1;
    }
    if (combo >= 2 && combo % 5 === 0) addBanner(t('bCombo', { n: combo }), '', '#8fd8ff');

    audio && audio.slide();

    // end conditions
    if (mode === 'time' && timeLeft <= 0) { timeLeft = 0; endRun('time'); return true; }
    if (!hasMoves()) { endRun('stuck'); return true; }
    return true;
  }

  // ------------------------------------------------------------------ run lifecycle
  function startRun(m) {
    mode = m === 'classic' ? 'classic' : 'time';
    grid = emptyGrid();
    nextId = 1;
    score = 0; moves = 0; combo = 0; maxCombo = 0; mergesTotal = 0; maxTile = 0;
    timeLeft = TIME_START; gameTime = 0;
    hazardsSpawned = 0; hazardsCleared = 0;
    nextHazardIn = mode === 'time' ? TIME_FIRST_HAZARD : CLASSIC_FIRST_HAZARD;
    achieved2048 = false; newBest = false; endReason = '';
    anims = []; animT = 0; particles = []; rings = []; texts = []; banners = [];
    shake = 0; flash = 0;
    for (var i = 0; i < START_TILES; i++) spawnTile();
    if (audio) { audio.init(); audio.resume(); audio.startMusic(); audio.click(); }
    setState('playing');
    hideScreens();
    syncButtons();
  }

  function endRun(reason) {
    if (state === 'over') return;
    endReason = reason || 'stuck';
    state = 'over';
    if (audio) {
      if (endReason === 'time') audio.timeUp();
      audio.gameOver();
      audio.stopMusic();
    }
    newBest = false;
    if (mode === 'time') {
      if (score > save.bestTime) { if (save.bestTime > 0) newBest = true; save.bestTime = score; }
      if (maxTile > save.bestTimeTile) save.bestTimeTile = maxTile;
    } else {
      if (score > save.bestClassic) { if (save.bestClassic > 0) newBest = true; save.bestClassic = score; }
      if (maxTile > save.bestClassicTile) save.bestClassicTile = maxTile;
    }
    save.plays = (Number(save.plays) || 0) + 1;
    persist();

    var title = byId('over-title');
    if (title) title.textContent = endReason === 'time' ? t('timeUpTitle') : t('gameOver');
    byId('final-score').textContent = fmt(score);
    byId('final-best').textContent = fmt(mode === 'time' ? save.bestTime : save.bestClassic);
    byId('over-tile').textContent = String(maxTile || 0);
    byId('over-merges').textContent = String(mergesTotal);
    byId('over-combo').textContent = String(maxCombo);
    byId('over-turns').textContent = String(moves);
    var nb = byId('new-best');
    if (nb) nb.classList.toggle('hidden', !newBest);
    setState('over');
    showScreen('screen-over');
    syncButtons();
    updateStartInfo();
  }

  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    showScreen('screen-pause');
    syncButtons();
  }
  function resume() {
    if (state !== 'paused') return;
    setState('playing');
    hideScreens();
    syncButtons();
    audio && audio.resume();
  }
  function toMenu() {
    state = 'start';
    if (audio) audio.stopMusic();
    grid = emptyGrid();
    score = 0; moves = 0; combo = 0; timeLeft = TIME_START;
    setState('start');
    showScreen('screen-start');
    syncButtons();
    updateStartInfo();
  }

  function toggleMute() {
    save.muted = !save.muted;
    if (audio) audio.setMuted(save.muted);
    syncButtons();
    persist();
  }
  function toggleLang() {
    save.lang = save.lang === 'en' ? 'ko' : 'en';
    applyLang();
    persist();
    updateStartInfo();
  }

  // ------------------------------------------------------------------ DOM helpers
  function setState(s) {
    state = s;
    document.body.dataset.state = s;
  }
  function hideScreens() {
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.add('hidden');
  }
  function showScreen(id) {
    hideScreens();
    var el = byId(id);
    if (el) el.classList.remove('hidden');
  }
  function syncButtons() {
    var bp = byId('btn-pause'), bm = byId('btn-mute'), bl = byId('btn-lang');
    if (bp) {
      bp.hidden = !(state === 'playing' || state === 'paused');
      bp.classList.toggle('is-paused', state === 'paused');
      bp.setAttribute('aria-label', state === 'paused' ? t('resume') : t('paused'));
    }
    if (bm) bm.setAttribute('aria-pressed', save.muted ? 'true' : 'false');
    if (bl) bl.textContent = save.lang === 'ko' ? 'English' : '한국어';
    for (var i = 0; i < 2; i++) {
      var card = byId(i === 0 ? 'btn-mode-time' : 'btn-mode-classic');
      if (card) {
        var on = card.getAttribute('data-mode') === mode;
        card.classList.toggle('is-on', on);
        card.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
  }
  function updateStartInfo() {
    var bt = byId('start-best-time'), bc = byId('start-best-classic');
    if (bt) bt.textContent = fmt(save.bestTime || 0);
    if (bc) bc.textContent = fmt(save.bestClassic || 0);
  }
  function applyLang() {
    var lang = save.lang === 'en' ? 'en' : 'ko';
    document.documentElement.lang = lang;
    document.title = t('docTitle');
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      nodes[i].textContent = t(key);
    }
    var c = byId('game');
    if (c) c.setAttribute('aria-label', t('canvasLabel'));
    syncButtons();
  }

  function selectMode(m) {
    mode = m === 'classic' ? 'classic' : 'time';
    syncButtons();
    audio && audio.click();
  }

  // ------------------------------------------------------------------ input
  function dirFromDelta(dx, dy) {
    if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return -1;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
    return dy > 0 ? 2 : 0;
  }

  function bindEvents() {
    function on(id, fn) {
      var el = byId(id);
      if (el) el.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    }
    on('btn-play', function () { startRun(mode); });
    on('btn-mode-time', function () { selectMode('time'); });
    on('btn-mode-classic', function () { selectMode('classic'); });
    on('btn-pause', function () { if (state === 'playing') pause(); else if (state === 'paused') resume(); });
    on('btn-mute', function () { toggleMute(); audio && audio.click(); });
    on('btn-lang', function () { toggleLang(); audio && audio.click(); });
    on('btn-resume', function () { resume(); });
    on('btn-restart-pause', function () { startRun(mode); });
    on('btn-menu-pause', function () { toMenu(); });
    on('btn-retry', function () { startRun(mode); });
    on('btn-menu', function () { toMenu(); });

    document.addEventListener('keydown', function (e) {
      var k = e.key;
      if (state === 'playing') {
        if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); move(0); }
        else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); move(1); }
        else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); move(2); }
        else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); move(3); }
        else if (k === 'p' || k === 'P' || k === 'Escape') { e.preventDefault(); pause(); }
        else if (k === 'm' || k === 'M') { toggleMute(); }
      } else if (state === 'paused') {
        if (k === 'p' || k === 'P' || k === 'Escape' || k === ' ' || k === 'Enter') { e.preventDefault(); resume(); }
        else if (k === 'm' || k === 'M') { toggleMute(); }
      } else if (state === 'start') {
        if (k === 'Enter' || k === ' ') { e.preventDefault(); startRun(mode); }
        else if (k === 'm' || k === 'M') { toggleMute(); }
      } else if (state === 'over') {
        if (k === 'Enter' || k === ' ') { e.preventDefault(); startRun(mode); }
        else if (k === 'm' || k === 'M') { toggleMute(); }
      }
    });

    if (canvas) {
      canvas.addEventListener('pointerdown', function (e) {
        activePointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      });
      canvas.addEventListener('pointerup', function (e) {
        if (!activePointer || activePointer.id !== e.pointerId) return;
        var dx = e.clientX - activePointer.x, dy = e.clientY - activePointer.y;
        activePointer = null;
        if (state !== 'playing') return;
        if (Math.hypot(dx, dy) < SWIPE_MIN) return; // tap does nothing in play
        var d = dirFromDelta(dx, dy);
        if (d >= 0) move(d);
      });
      canvas.addEventListener('pointercancel', function () { activePointer = null; });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state === 'playing') pause();
    });
  }

  // ------------------------------------------------------------------ update
  function update(dt) {
    if (state !== 'playing') return;
    gameTime += dt;
    if (mode === 'time') {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; endRun('time'); return; }
      var last10 = timeLeft <= 10;
      if (last10 && Math.floor(timeLeft * 2) !== Math.floor((timeLeft + dt) * 2)) audio && audio.bombTick();
    }
    animT += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 36);
    if (flash > 0) flash = Math.max(0, flash - dt * 2.4);
    var i;
    for (i = grid.length - 1; i >= 0; i--) {
      var o = grid[i];
      if (!o) continue;
      if (o.born > 0) o.born = Math.max(0, o.born - dt);
      if (o.pop > 0) o.pop = Math.max(0, o.pop - dt);
      if (o.crack > 0) o.crack = Math.max(0, o.crack - dt);
      if (o.tickFlash > 0) o.tickFlash = Math.max(0, o.tickFlash - dt);
    }
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= (1 - 1.4 * dt); p.rot += p.vr * dt;
    }
    for (i = rings.length - 1; i >= 0; i--) {
      var rg = rings[i];
      rg.life -= dt; if (rg.life <= 0) { rings.splice(i, 1); continue; }
      var pr = 1 - rg.life / rg.max;
      rg.r = 14 + (rg.maxR - 14) * (1 - Math.pow(1 - pr, 2));
    }
    for (i = texts.length - 1; i >= 0; i--) {
      var tx = texts[i];
      tx.life -= dt; if (tx.life <= 0) { texts.splice(i, 1); continue; }
      tx.y += tx.vy * dt;
    }
    for (i = banners.length - 1; i >= 0; i--) {
      banners[i].life -= dt; if (banners[i].life <= 0) banners.splice(i, 1);
    }
    if (audio) audio.setIntensity(mode === 'time' ? 1 - clamp(timeLeft / TIME_START, 0, 1) : 0.4);
  }

  // ------------------------------------------------------------------ rendering
  function drawBackdrop(ctx) {
    ctx.fillStyle = '#05041a';
    ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(70, 60, 10, 70, 60, 420);
    g1.addColorStop(0, 'rgba(95,243,255,0.16)'); g1.addColorStop(1, 'rgba(95,243,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(480, 120, 10, 480, 120, 420);
    g2.addColorStop(0, 'rgba(255,95,224,0.16)'); g2.addColorStop(1, 'rgba(255,95,224,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    var g3 = ctx.createRadialGradient(270, 820, 10, 270, 820, 380);
    g3.addColorStop(0, 'rgba(143,107,255,0.22)'); g3.addColorStop(1, 'rgba(143,107,255,0)');
    ctx.fillStyle = g3; ctx.fillRect(0, 0, W, H);
  }

  function drawHud(ctx) {
    ctx.textBaseline = 'alphabetic';
    // left: score + best
    ctx.textAlign = 'left';
    ctx.font = '800 13px ' + FONT;
    ctx.fillStyle = '#8fa4d6';
    ctx.fillText(t('hudScore'), 24, 48);
    ctx.font = '900 36px ' + MONO;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(95,243,255,0.55)'; ctx.shadowBlur = 14;
    ctx.fillText(fmt(score), 22, 88);
    ctx.shadowBlur = 0;
    ctx.font = '800 13px ' + FONT;
    ctx.fillStyle = '#ffd24a';
    ctx.fillText(t('hudBest') + ' ' + fmt(mode === 'time' ? save.bestTime : save.bestClassic), 24, 114);

    // centre: mode pill, timer / moves, bar
    var pill = mode === 'time' ? t('hudTime') : t('hudClassic');
    ctx.font = '900 12px ' + FONT;
    var pw = ctx.measureText(pill).width + 26;
    ctx.fillStyle = mode === 'time' ? 'rgba(95,243,255,0.14)' : 'rgba(255,210,74,0.14)';
    roundRectPath(ctx, 270 - pw / 2, 22, pw, 24, 12); ctx.fill();
    ctx.strokeStyle = mode === 'time' ? 'rgba(95,243,255,0.6)' : 'rgba(255,210,74,0.6)';
    ctx.lineWidth = 1.5; roundRectPath(ctx, 270 - pw / 2, 22, pw, 24, 12); ctx.stroke();
    ctx.fillStyle = mode === 'time' ? '#9ff5ff' : '#ffe08a';
    ctx.textAlign = 'center';
    ctx.fillText(pill, 270, 39);

    if (mode === 'time') {
      var low = timeLeft <= 10;
      ctx.font = '900 32px ' + MONO;
      ctx.fillStyle = low ? (Math.floor(renderTime * 8) % 2 ? '#ff5c7a' : '#ffb3c0') : '#ffffff';
      ctx.shadowColor = low ? 'rgba(255,60,90,0.7)' : 'rgba(143,107,255,0.6)'; ctx.shadowBlur = 12;
      ctx.fillText(fmtTime(timeLeft), 270, 82);
      ctx.shadowBlur = 0;
      // timer bar
      var bw = 190, bx = 270 - bw / 2, by = 92;
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      roundRectPath(ctx, bx, by, bw, 9, 4.5); ctx.fill();
      var pct = clamp(timeLeft / TIME_START, 0, 1);
      var col = low ? '#ff4d6a' : (pct > 0.5 ? '#5ff3ff' : '#ffb347');
      ctx.fillStyle = col;
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      if (pct > 0.01) { roundRectPath(ctx, bx, by, Math.max(9, bw * pct), 9, 4.5); ctx.fill(); }
      ctx.shadowBlur = 0;
    } else {
      ctx.font = '900 30px ' + MONO;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(143,107,255,0.6)'; ctx.shadowBlur = 12;
      ctx.fillText(String(moves), 270, 82);
      ctx.shadowBlur = 0;
      ctx.font = '800 12px ' + FONT;
      ctx.fillStyle = '#8fa4d6';
      ctx.fillText(t('hudMoves'), 270, 100);
    }

    // right: chain combo badge (below hud buttons)
    ctx.textAlign = 'right';
    if (combo >= 2) {
      ctx.font = '900 15px ' + FONT;
      ctx.fillStyle = '#ffd24a';
      ctx.shadowColor = 'rgba(255,210,74,0.7)'; ctx.shadowBlur = 10;
      ctx.fillText(t('chain') + ' ×' + comboMult().toFixed(1), 518, 112);
      ctx.shadowBlur = 0;
    }
  }

  function drawBoard(ctx) {
    // panel
    ctx.fillStyle = 'rgba(8,10,30,0.82)';
    roundRectPath(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, PANEL.r); ctx.fill();
    ctx.strokeStyle = 'rgba(130,150,255,0.28)'; ctx.lineWidth = 1.6;
    roundRectPath(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, PANEL.r); ctx.stroke();
    // cells
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        roundRectPath(ctx, cellX(c), cellY(r), CELL, CELL, 16); ctx.fill();
      }
    }
    // tiles & hazards
    for (var i = 0; i < N * N; i++) {
      var o = grid[i];
      if (!o) continue;
      var rr = Math.floor(i / N), cc = i % N;
      if (o.kind === 'tile') drawTile(ctx, rr, cc, o, 1);
      else if (o.kind === 'lock') drawLock(ctx, rr, cc, o);
      else if (o.kind === 'bomb') drawBomb(ctx, rr, cc, o);
    }
    // moving tiles (slide animation)
    if (animT < MOVE_ANIM && anims.length) {
      var p = clamp(animT / MOVE_ANIM, 0, 1);
      var e = 1 - Math.pow(1 - p, 2);
      for (var j = 0; j < anims.length; j++) {
        var a = anims[j];
        var x = lerp(cellX(a.fromC), cellX(a.toC), e);
        var y = lerp(cellY(a.fromR), cellY(a.toR), e);
        drawTileAt(ctx, x, y, a.v, 1, 0.92);
      }
    }
  }

  function drawTileAt(ctx, x, y, v, scale, alpha) {
    var st = tileStyle(v);
    var s = scale == null ? 1 : scale;
    var size = CELL * s, off = (CELL - size) / 2;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    var grad = ctx.createLinearGradient(x, y, x + CELL, y + CELL);
    grad.addColorStop(0, st.c1); grad.addColorStop(1, st.c2);
    ctx.fillStyle = grad;
    ctx.shadowColor = st.glow; ctx.shadowBlur = v >= 64 ? 24 : 14;
    roundRectPath(ctx, x + off, y + off, size, size, 18 * s); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.40)'; ctx.lineWidth = 1.5;
    roundRectPath(ctx, x + off + 1, y + off + 1, size - 2, size - 2, 17 * s); ctx.stroke();
    var str = String(v);
    var fs = str.length <= 2 ? 46 : (str.length === 3 ? 40 : (str.length === 4 ? 33 : 27));
    ctx.font = '900 ' + Math.round(fs * s) + 'px ' + MONO;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = st.ink;
    ctx.fillText(str, x + CELL / 2, y + CELL / 2 + 2 * s);
    ctx.restore();
  }

  function drawTile(ctx, r, c, tile, alpha) {
    var scale = 1;
    if (tile.born > 0) {
      var p = 1 - tile.born / 0.16;
      scale = 0.45 + 0.55 * (1 - Math.pow(1 - p, 2)) + Math.sin(p * Math.PI) * 0.08;
    }
    if (tile.pop > 0) {
      var q = 1 - tile.pop / 0.22;
      scale *= 1 + Math.sin(q * Math.PI) * 0.17;
    }
    drawTileAt(ctx, cellX(c), cellY(r), tile.v, scale, alpha);
  }

  function drawLock(ctx, r, c, lock) {
    var x = cellX(c), y = cellY(r);
    var shakeX = lock.crack > 0 ? Math.sin(lock.crack * 60) * 4 * (lock.crack / 0.28) : 0;
    ctx.save();
    if (lock.born > 0) {
      var p = 1 - lock.born / 0.22;
      var s = 0.6 + 0.4 * p;
      ctx.translate(x + CELL / 2, y + CELL / 2); ctx.scale(s, s); ctx.translate(-(x + CELL / 2), -(y + CELL / 2));
    }
    ctx.translate(shakeX, 0);
    var g = ctx.createLinearGradient(x, y, x, y + CELL);
    g.addColorStop(0, '#6c7aa6'); g.addColorStop(1, '#2c3558');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(150,170,230,0.5)'; ctx.shadowBlur = 14;
    roundRectPath(ctx, x, y, CELL, CELL, 16); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = lock.crack > 0 ? '#ffffff' : 'rgba(190,205,245,0.55)'; ctx.lineWidth = 2;
    roundRectPath(ctx, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 15); ctx.stroke();
    // padlock body
    ctx.fillStyle = '#10162e';
    roundRectPath(ctx, x + 32, y + 52, 52, 42, 9); ctx.fill();
    ctx.strokeStyle = '#c8d5f5'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + 58, y + 52, 17, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#c8d5f5';
    ctx.beginPath(); ctx.arc(x + 58, y + 71, 6, 0, TAU); ctx.fill();
    // hp pips
    for (var i = 0; i < lock.maxHp; i++) {
      ctx.fillStyle = i < lock.hp ? '#7dffb0' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + CELL / 2 - (lock.maxHp - 1) * 9 + i * 18, y + CELL - 14, 5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawBomb(ctx, r, c, bomb) {
    var x = cellX(c), y = cellY(r);
    var urgent = bomb.n <= 2;
    var pulse = urgent ? (0.5 + 0.5 * Math.sin(renderTime * 12)) : 0;
    ctx.save();
    if (bomb.born > 0) {
      var p = 1 - bomb.born / 0.22;
      var s = 0.6 + 0.4 * p;
      ctx.translate(x + CELL / 2, y + CELL / 2); ctx.scale(s, s); ctx.translate(-(x + CELL / 2), -(y + CELL / 2));
    }
    var g = ctx.createLinearGradient(x, y, x + CELL, y + CELL);
    g.addColorStop(0, urgent ? '#ff7a6a' : '#ff5a4c'); g.addColorStop(1, '#b8123a');
    ctx.fillStyle = g;
    ctx.shadowColor = urgent ? 'rgba(255,70,90,' + (0.6 + 0.4 * pulse) + ')' : 'rgba(255,70,90,0.6)';
    ctx.shadowBlur = urgent ? 26 + 12 * pulse : 16;
    roundRectPath(ctx, x, y, CELL, CELL, 16); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = urgent ? '#ffe1e4' : 'rgba(255,200,200,0.55)'; ctx.lineWidth = 2;
    roundRectPath(ctx, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 15); ctx.stroke();
    // BOMB label + fuse spark + countdown number
    ctx.font = '900 12px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('BOMB', x + CELL / 2, y + 20);
    ctx.beginPath(); ctx.arc(x + CELL - 24, y + 20, 4 + pulse * 2, 0, TAU); ctx.fillStyle = '#ffe14d'; ctx.fill();
    ctx.font = '900 52px ' + MONO;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6;
    ctx.fillText(String(Math.max(0, bomb.n)), x + CELL / 2, y + CELL / 2 + 14);
    ctx.shadowBlur = 0;
    if (bomb.tickFlash > 0) {
      ctx.globalAlpha = bomb.tickFlash / 0.26 * 0.7;
      ctx.fillStyle = '#ffffff';
      roundRectPath(ctx, x, y, CELL, CELL, 16); ctx.fill();
    }
    ctx.restore();
  }

  function drawFx(ctx) {
    var i;
    for (i = 0; i < rings.length; i++) {
      var rg = rings[i];
      ctx.globalAlpha = clamp(rg.life / rg.max, 0, 1) * 0.9;
      ctx.strokeStyle = rg.color; ctx.lineWidth = rg.width;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.shape === 'shard') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.8, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < texts.length; i++) {
      var tx = texts[i];
      var ta = clamp(tx.life / tx.max, 0, 1);
      ctx.globalAlpha = Math.min(1, ta * 1.6);
      ctx.font = '900 ' + tx.size + 'px ' + MONO;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = tx.color;
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 4;
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    // banners
    if (banners.length) {
      var b = banners[banners.length - 1];
      var bp = 1 - b.life / b.max;
      var ba = Math.min(1, b.life / 0.25) * Math.min(1, bp / 0.12);
      var scale = 1 + Math.sin(Math.min(1, bp * 4) * Math.PI) * 0.08;
      ctx.save();
      ctx.globalAlpha = ba;
      ctx.translate(W / 2, 420);
      ctx.scale(scale, scale);
      ctx.font = '900 40px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = b.color; ctx.shadowBlur = 24;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(b.text, 0, 0);
      if (b.sub) {
        ctx.font = '800 19px ' + FONT;
        ctx.shadowBlur = 12;
        ctx.fillStyle = b.color;
        ctx.fillText(b.sub, 0, 34);
      }
      ctx.restore();
    }
  }

  function drawFooter(ctx) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // hazard countdown pill
    var hz = countHazards();
    var txt = hz >= MAX_HAZARDS ? t('hazardCap') : t('nextHazard', { n: Math.max(0, nextHazardIn) });
    var locks = 0, bombs = 0;
    for (var i = 0; i < N * N; i++) { if (grid[i]) { if (grid[i].kind === 'lock') locks++; else if (grid[i].kind === 'bomb') bombs++; } }
    var pillTxt = txt + '  ·  LOCK ' + locks + '  ·  BOMB ' + bombs;
    ctx.font = '800 16px ' + FONT;
    var pw = Math.min(500, ctx.measureText(pillTxt).width + 34);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRectPath(ctx, W / 2 - pw / 2, 690, pw, 36, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2;
    roundRectPath(ctx, W / 2 - pw / 2, 690, pw, 36, 18); ctx.stroke();
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(pillTxt, W / 2, 709);

    ctx.font = '700 13px ' + FONT;
    ctx.fillStyle = '#7f8fb8';
    ctx.fillText(t('footerHint'), W / 2, 766);
    // time-attack note
    ctx.font = '800 12px ' + FONT;
    ctx.fillStyle = 'rgba(143,216,255,0.65)';
    var note = mode === 'time' ? 'TIME +' + TIME_MERGE_GAIN.toFixed(1) + 's / merge · 256+ bonus · bomb -' + TIME_BOMB_PENALTY + 's' : 'CLASSIC · hazard every ' + CLASSIC_HAZARD_EVERY + ' moves · bomb ' + BOMB_COUNT + ' moves';
    ctx.fillText(note, W / 2, 800);
  }

  function render() {
    if (!ctx2d) return;
    var ctx = ctx2d;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBackdrop(ctx);
    if (state === 'start') return;
    ctx.save();
    if (shake > 0) ctx.translate((rnd() - 0.5) * shake * 1.2, (rnd() - 0.5) * shake * 1.2);
    drawHud(ctx);
    drawBoard(ctx);
    drawFooter(ctx);
    drawFx(ctx);
    ctx.restore();
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,120,120,' + (flash * 0.28) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ------------------------------------------------------------------ main loop
  var lastTs = 0;
  function frame(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    renderTime += dt;
    if (!frozen && state === 'playing') update(dt);
    render();
    global.requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ debug / test API
  function debugFreeze(v) { frozen = !!v; }
  function debugSetRandom(fn) { rnd = typeof fn === 'function' ? fn : Math.random; }
  function tileOf(r, c) { var o = grid[idx(r, c)]; return o || null; }
  function setCell(r, c, v) {
    if (v == null) { grid[idx(r, c)] = null; return; }
    var o = null;
    if (typeof v === 'number') o = makeTile(v);
    else if (typeof v === 'string' && v[0] === 'L') o = makeLock(parseInt(v.slice(1), 10) || 1);
    else if (typeof v === 'string' && v[0] === 'B') o = makeBomb(parseInt(v.slice(1), 10) || BOMB_COUNT);
    if (o) { o.born = 0; o.pop = 0; grid[idx(r, c)] = o; } // debug placement is settled immediately
  }
  function setGrid(rows) {
    grid = emptyGrid();
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) setCell(r, c, rows[r] ? rows[r][c] : null);
  }
  function forceOver(reason) { if (state === 'playing') endRun(reason || 'stuck'); }
  function addTime(sec) { timeLeft = clamp(timeLeft + sec, 0, TIME_MAX); }

  var api = {
    version: VERSION,
    start: function (m) { startRun(m || mode); },
    move: move,
    pause: pause,
    resume: resume,
    toMenu: toMenu,
    toggleMute: toggleMute,
    toggleLang: toggleLang,
    selectMode: selectMode,
    slide: function (rows, dir) {
      var g = emptyGrid();
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var v = rows[r] ? rows[r][c] : null;
        if (v == null) continue;
        if (typeof v === 'number') g[idx(r, c)] = makeTile(v);
        else if (v[0] === 'L') g[idx(r, c)] = makeLock(parseInt(v.slice(1), 10) || 1);
        else if (v[0] === 'B') g[idx(r, c)] = makeBomb(parseInt(v.slice(1), 10) || BOMB_COUNT);
      }
      var res = slideGrid(g, dir);
      return { moved: res.moved, merges: res.merges, rows: gridToRows(res.grid) };
    },
    hasMoves: function () { return hasMoves(); },
    gridRows: function () { return gridToRows(grid); },
    setGrid: setGrid,
    setCell: setCell,
    setScore: function (v) { score = Math.max(0, Math.floor(v) || 0); },
    setTime: function (v) { timeLeft = clamp(Number(v) || 0, 0, TIME_MAX); },
    setMoves: function (v) { moves = Math.max(0, Math.floor(v) || 0); },
    setCombo: function (v) { combo = Math.max(0, Math.floor(v) || 0); },
    setNextHazard: function (v) { nextHazardIn = Math.max(1, Math.floor(v) || 1); },
    setHazardsSpawned: function (v) { hazardsSpawned = Math.max(0, Math.floor(v) || 0); },
    setMaxTile: function (v) { maxTile = v; },
    setMerges: function (v) { mergesTotal = Math.max(0, Math.floor(v) || 0); },
    setMaxCombo: function (v) { maxCombo = Math.max(0, Math.floor(v) || 0); },
    addTime: addTime,
    forceOver: forceOver,
    spawnHazard: trySpawnHazard,
    spawnTile: spawnTile,
    rules: {
      N: N, TIME_START: TIME_START, TIME_MAX: TIME_MAX, TIME_MERGE_GAIN: TIME_MERGE_GAIN, TIME_BOMB_PENALTY: TIME_BOMB_PENALTY,
      TIME_DEFUSE_GAIN: TIME_DEFUSE_GAIN, TIME_HAZARD_EVERY: TIME_HAZARD_EVERY, TIME_FIRST_HAZARD: TIME_FIRST_HAZARD,
      CLASSIC_HAZARD_EVERY: CLASSIC_HAZARD_EVERY, CLASSIC_FIRST_HAZARD: CLASSIC_FIRST_HAZARD, BOMB_COUNT: BOMB_COUNT,
      MAX_HAZARDS: MAX_HAZARDS, SPAWN_W_TIME: SPAWN_W_TIME, SPAWN_W_CLASSIC: SPAWN_W_CLASSIC,
      SCORE_LOCK: SCORE_LOCK, SCORE_DEFUSE: SCORE_DEFUSE, SCORE_BOMB_PENALTY: SCORE_BOMB_PENALTY, START_TILES: START_TILES
    },
    simulate: function (n, step) {
      var total = Number(n) || 0, dt = step || 1 / 60, left = total;
      while (left > 0) { var d = Math.min(dt, left); if (state === 'playing') update(d); left -= d; }
      return { state: state, timeLeft: timeLeft };
    },
    debug: {
      freeze: debugFreeze,
      setRandom: debugSetRandom,
      tileAt: tileOf,
      setCell: setCell,
      addHazard: function (type, r, c, opt) {
        opt = opt || {};
        if (type === 'bomb') grid[idx(r, c)] = makeBomb(opt.n == null ? BOMB_COUNT : opt.n);
        else grid[idx(r, c)] = makeLock(opt.hp == null ? 1 : opt.hp);
        hazardsSpawned++;
        return grid[idx(r, c)];
      },
      explodeAt: function (r, c) { return explodeAt(r, c, 0); },
      clearHazards: function () { for (var i = 0; i < N * N; i++) if (grid[i] && grid[i].kind !== 'tile') grid[i] = null; }
    }
  };
  function gridToRows(g) {
    var out = [];
    for (var r = 0; r < N; r++) {
      var row = [];
      for (var c = 0; c < N; c++) {
        var o = g[idx(r, c)];
        if (!o) row.push(null);
        else if (o.kind === 'tile') row.push(o.v);
        else if (o.kind === 'lock') row.push('L' + o.hp);
        else row.push('B' + o.n);
      }
      out.push(row);
    }
    return out;
  }
  function defGetter(name, fn) { Object.defineProperty(api, name, { get: fn, enumerable: true }); }
  defGetter('state', function () { return state; });
  defGetter('mode', function () { return mode; });
  defGetter('score', function () { return score; });
  defGetter('timeLeft', function () { return timeLeft; });
  defGetter('moves', function () { return moves; });
  defGetter('combo', function () { return combo; });
  defGetter('comboMult', function () { return comboMult(); });
  defGetter('maxCombo', function () { return maxCombo; });
  defGetter('mergesTotal', function () { return mergesTotal; });
  defGetter('maxTile', function () { return maxTile; });
  defGetter('hazardsSpawned', function () { return hazardsSpawned; });
  defGetter('hazardsCleared', function () { return hazardsCleared; });
  defGetter('nextHazardIn', function () { return nextHazardIn; });
  defGetter('endReason', function () { return endReason; });
  defGetter('newBest', function () { return newBest; });
  defGetter('achieved2048', function () { return achieved2048; });
  defGetter('grid', function () { return grid; });
  defGetter('gridRows', function () { return gridToRows(grid); });
  defGetter('save', function () { return save; });
  defGetter('banners', function () { return banners; });
  defGetter('texts', function () { return texts; });
  defGetter('shake', function () { return shake; });
  defGetter('frozen', function () { return frozen; });

  // ------------------------------------------------------------------ boot
  function init() {
    canvas = byId('game');
    ctx2d = canvas ? canvas.getContext('2d') : null;
    save = loadSave();
    audio = global.BlockAudio ? new global.BlockAudio() : null;
    if (audio) audio.setMuted(save.muted);
    bindEvents();
    applyLang();
    updateStartInfo();
    syncButtons();
    setState('start');
    showScreen('screen-start');
    global.__BLOCK2048__ = api;
    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
