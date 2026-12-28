/*!
 * JoyScoreCard (score-card.js) — JoyDrop "내 기록 도전장 카드" PNG 생성기 + 도전 링크
 * 버전: 1.2.0 · 무의존 · Canvas 2D + 내장 QR(byte mode, ECC M, 버전 1~10) · 외부 요청 0 · 쿠키 0
 *
 * 쓰임:
 *   - 게임오버/클리어 화면의 [data-score-card] 버튼 (next-game.js가 연결)
 *   - 도전 링크: https://playjoydrop.netlify.app/games/<slug>/?target=<점수>
 *     → 친구가 링크로 들어오면 상단에 "🔥 친구 기록 N점 도전 중!" 배지 표시
 *
 * API 요약
 *   JoyScoreCard.SITE                                    'https://playjoydrop.netlify.app'
 *   JoyScoreCard.challengeUrl(slug, score)               도전 링크 URL
 *   JoyScoreCard.parseScoreText(rawText, slug)           화면 숫자 텍스트 → {value, text}
 *   JoyScoreCard.formatValue(slug, value)                {text, unit, prefix, label, display}
 *   JoyScoreCard.qrMatrix(text)                          {size, version, mask, modules}
 *   JoyScoreCard.createCanvas(data, options)             <canvas> (1080×1350 기본, 1080×1080 옵션)
 *   JoyScoreCard.toDataURL(data, options)                PNG data URL
 *   JoyScoreCard.toBlob(data, options)                   Promise<{blob, filename, bytes, canvas}>
 *   JoyScoreCard.download(data, options)                 Promise<{filename, bytes}>
 *   JoyScoreCard.copyLink(slug, score)                   Promise<{ok, url}>
 *   JoyScoreCard.copyText(text)                          Promise<boolean>
 *   JoyScoreCard.shareText(data)                         공유용 한 줄 문구
 *   JoyScoreCard.attachChallenge(screenEl, opts)         게임오버/클리어 화면에 버튼 2개 부착
 *   JoyScoreCard.initTargetBadge()                       ?target= 배지 표시 (자동 실행)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JoyScoreCard = factory();
  }
}(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var VERSION = '1.2.0';
  var SITE = 'https://playjoydrop.netlify.app';
  var BRAND = 'JoyDrop';
  var FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", "맑은 고딕", sans-serif';
  var EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

  /* 게임별 기록 단위/라벨 (KO / EN). 기본은 "점" / "pts" */
  var METRICS = {
    'hoho-bungeoppang': {
      ko: { unit: '원', prefix: false, sep: '', label: '판매액' },
      en: { unit: '₩', prefix: true, sep: '', label: 'Sales' }
    },
    'gate-rush': {
      ko: { unit: '스테이지', prefix: true, sep: ' ', label: '도달 스테이지' },
      en: { unit: 'Stage', prefix: true, sep: ' ', label: 'Stage reached' }
    },
    'neon-survivor': {
      ko: { unit: '', prefix: false, sep: '', label: '생존 시간', time: true },
      en: { unit: '', prefix: false, sep: '', label: 'Survival time', time: true }
    }
  };
  var DEFAULT_METRIC = {
    ko: { unit: '점', prefix: false, sep: '', label: '내 기록' },
    en: { unit: 'pts', prefix: false, sep: ' ', label: 'My best' }
  };

  function pageLang() {
    try {
      if (typeof window !== 'undefined' && window.JoyDropLang && window.JoyDropLang.get) return window.JoyDropLang.get();
    } catch (e) { /* ignore */ }
    return 'ko';
  }
  function isEn() { return pageLang() === 'en'; }
  function t(ko, en) { return isEn() ? en : ko; }

  /* ------------------------------------------------------------------ *
   *  작은 유틸
   * ------------------------------------------------------------------ */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatNumber(n) {
    if (n === null || n === undefined || n === '') return '';
    var num = Number(n);
    if (!isFinite(num)) return String(n);
    var neg = num < 0 ? '-' : '';
    var parts = Math.abs(Math.round(num)).toString().split('');
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      if (i > 0 && (parts.length - i) % 3 === 0) out += ',';
      out += parts[i];
    }
    return neg + out;
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(s / 60);
    return pad2(m) + ':' + pad2(s % 60);
  }

  function todayLabel(d) {
    var dt = d || new Date();
    return dt.getFullYear() + '.' + pad2(dt.getMonth() + 1) + '.' + pad2(dt.getDate());
  }

  function todayCompact(d) {
    var dt = d || new Date();
    return '' + dt.getFullYear() + pad2(dt.getMonth() + 1) + pad2(dt.getDate());
  }

  function slugFromPath(pathname) {
    var p = (pathname !== undefined ? pathname : (typeof location !== 'undefined' ? location.pathname : ''));
    var parts = String(p || '').split('/').filter(Boolean);
    var i = parts.indexOf('games');
    if (i >= 0 && parts[i + 1]) return parts[i + 1];
    return parts.length ? parts[parts.length - 1] : '';
  }

  function metricFor(slug) {
    var m = METRICS[slug] || DEFAULT_METRIC;
    return m[pageLang()] || m.ko;
  }

  function challengeUrl(slug, score) {
    var n = Math.max(0, Math.round(Number(score) || 0));
    return SITE + '/games/' + encodeURIComponent(String(slug || '')) + '/?target=' + n;
  }

  /* 화면에 표시된 점수 텍스트("12,340", "12,340원", "01:23") → {value, text} */
  function parseScoreText(raw, slug) {
    var m = metricFor(slug);
    var s = String(raw === null || raw === undefined ? '' : raw).trim();
    if (m.time) {
      var tm = /(\d+)\s*:\s*(\d+)/.exec(s);
      if (tm) {
        var sec = (parseInt(tm[1], 10) * 60) + parseInt(tm[2], 10);
        return { value: sec, text: pad2(parseInt(tm[1], 10)) + ':' + pad2(parseInt(tm[2], 10)) };
      }
      var only = s.replace(/[^0-9]/g, '');
      if (!only) return null;
      var secs = parseInt(only, 10);
      return { value: secs, text: formatTime(secs) };
    }
    var digits = s.replace(/[^0-9]/g, '');
    if (!digits) return null;
    var val = parseInt(digits, 10);
    return { value: val, text: formatNumber(val) };
  }

  function formatValue(slug, value) {
    var m = metricFor(slug);
    var num = Math.max(0, Math.round(Number(value) || 0));
    var text = m.time ? formatTime(num) : formatNumber(num);
    var sep = m.sep !== undefined ? m.sep : '';
    var display = m.prefix ? (m.unit + sep + text) : (text + (m.unit ? sep + m.unit : ''));
    return { text: text, unit: m.unit || '', prefix: !!m.prefix, sep: sep, label: m.label, display: display };
  }

  function parseTargetFromSearch(search) {
    var q = search !== undefined ? search : (typeof location !== 'undefined' ? location.search : '');
    var m = /[?&]target=([0-9]+)/.exec(String(q || ''));
    if (!m) return null;
    var n = parseInt(m[1], 10);
    return n > 0 ? n : null;
  }

  /* ------------------------------------------------------------------ *
   *  내장 QR 인코더 (byte mode · ECC M · version 1~10)
   * ------------------------------------------------------------------ */

  var QR_M = {
    1:  { data: 16,  ecc: 10, blocks: [[1, 16]] },
    2:  { data: 28,  ecc: 16, blocks: [[1, 28]] },
    3:  { data: 44,  ecc: 26, blocks: [[1, 44]] },
    4:  { data: 64,  ecc: 18, blocks: [[2, 32]] },
    5:  { data: 86,  ecc: 24, blocks: [[2, 43]] },
    6:  { data: 108, ecc: 16, blocks: [[4, 27]] },
    7:  { data: 124, ecc: 18, blocks: [[4, 31]] },
    8:  { data: 154, ecc: 22, blocks: [[2, 38], [2, 39]] },
    9:  { data: 182, ecc: 22, blocks: [[3, 36], [2, 37]] },
    10: { data: 216, ecc: 26, blocks: [[4, 43], [1, 44]] }
  };
  var QR_ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
    7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };
  var QR_PAT_A = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  var QR_PAT_B = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];

  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  }());

  function gfMul(a, b) {
    return (a && b) ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0;
  }

  function rsGeneratorPoly(deg) {
    var g = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(g.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      for (var j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= gfMul(g[j], GF_EXP[i]);
      }
      g = next;
    }
    return g;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var msg = data.concat(new Array(ecLen).fill(0));
    for (var i = 0; i < data.length; i++) {
      var coef = msg[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
    return msg.slice(data.length);
  }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else {
        out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return out;
  }

  function appendBits(arr, val, len) {
    for (var i = len - 1; i >= 0; i--) arr.push((val >>> i) & 1);
  }

  function qrMaskBit(m, x, y) {
    switch (m) {
      case 0: return ((x + y) % 2) === 0;
      case 1: return (y % 2) === 0;
      case 2: return (x % 3) === 0;
      case 3: return ((x + y) % 3) === 0;
      case 4: return ((Math.floor(x / 3) + Math.floor(y / 2)) % 2) === 0;
      case 5: return ((x * y) % 2 + (x * y) % 3) === 0;
      case 6: return (((x * y) % 2 + (x * y) % 3) % 2) === 0;
      default: return (((x + y) % 2 + (x * y) % 3) % 2) === 0;
    }
  }

  function qrFormatBits(mask) {
    var d = mask; /* ECC level M = 0b00 → 상위 2비트 0 */
    var rem = d;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((d << 10) | rem) ^ 0x5412;
  }

  function qrApplyFormat(mtx, size, mask) {
    var b = qrFormatBits(mask);
    var i;
    for (i = 0; i <= 5; i++) mtx[i][8] = (b >>> i) & 1;
    mtx[7][8] = (b >>> 6) & 1;
    mtx[8][8] = (b >>> 7) & 1;
    mtx[8][7] = (b >>> 8) & 1;
    for (i = 9; i < 15; i++) mtx[8][14 - i] = (b >>> i) & 1;
    for (i = 0; i < 8; i++) mtx[8][size - 1 - i] = (b >>> i) & 1;
    for (i = 8; i < 15; i++) mtx[size - 15 + i][8] = (b >>> i) & 1;
    mtx[size - 8][8] = 1;
  }

  function qrPenalty(mtx, size) {
    var p = 0, dark = 0, x, y, run;
    for (y = 0; y < size; y++) {
      run = 1;
      for (x = 0; x < size; x++) {
        if (mtx[y][x]) dark++;
        if (x > 0) {
          if (mtx[y][x] === mtx[y][x - 1]) {
            run++;
            if (run === 5) p += 3;
            else if (run > 5) p += 1;
          } else run = 1;
        }
      }
    }
    for (x = 0; x < size; x++) {
      run = 1;
      for (y = 1; y < size; y++) {
        if (mtx[y][x] === mtx[y - 1][x]) {
          run++;
          if (run === 5) p += 3;
          else if (run > 5) p += 1;
        } else run = 1;
      }
    }
    for (y = 0; y < size - 1; y++) {
      for (x = 0; x < size - 1; x++) {
        var v = mtx[y][x];
        if (v === mtx[y][x + 1] && v === mtx[y + 1][x] && v === mtx[y + 1][x + 1]) p += 3;
      }
    }
    var s, q, a, b;
    for (y = 0; y < size; y++) {
      for (s = 0; s + 11 <= size; s++) {
        a = 1; b = 1;
        for (q = 0; q < 11; q++) {
          if (mtx[y][s + q] !== QR_PAT_A[q]) a = 0;
          if (mtx[y][s + q] !== QR_PAT_B[q]) b = 0;
        }
        if (a || b) p += 40;
      }
    }
    for (x = 0; x < size; x++) {
      for (s = 0; s + 11 <= size; s++) {
        a = 1; b = 1;
        for (q = 0; q < 11; q++) {
          if (mtx[s + q][x] !== QR_PAT_A[q]) a = 0;
          if (mtx[s + q][x] !== QR_PAT_B[q]) b = 0;
        }
        if (a || b) p += 40;
      }
    }
    var total = size * size;
    var pct = dark * 100 / total;
    p += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return p;
  }

  function qrMatrix(text) {
    var str = String(text === null || text === undefined ? '' : text);
    var bytes = utf8Bytes(str);
    var ver = 0, v;
    for (v = 1; v <= 10; v++) {
      var ccBits0 = v < 10 ? 8 : 16;
      var cap = Math.floor((QR_M[v].data * 8 - 4 - ccBits0) / 8);
      if (bytes.length <= cap) { ver = v; break; }
    }
    if (!ver) throw new Error('JoyScoreCard: QR text is too long (' + bytes.length + ' bytes)');
    var meta = QR_M[ver];
    var ccBits = ver < 10 ? 8 : 16;
    var totalBits = meta.data * 8;
    var bits = [];
    appendBits(bits, 4, 4); /* byte mode */
    appendBits(bits, bytes.length, ccBits);
    for (var i = 0; i < bytes.length; i++) appendBits(bits, bytes[i], 8);
    var term = Math.min(4, totalBits - bits.length);
    appendBits(bits, 0, term);
    while (bits.length % 8 !== 0) bits.push(0);
    var pads = [0xEC, 0x11], pi = 0;
    while (bits.length < totalBits) { appendBits(bits, pads[pi & 1], 8); pi++; }

    var dataCw = [];
    for (var bi = 0; bi < bits.length; bi += 8) {
      var byteVal = 0;
      for (var k = 0; k < 8; k++) byteVal = (byteVal << 1) | bits[bi + k];
      dataCw.push(byteVal);
    }

    var blocks = [], off = 0;
    for (var g = 0; g < meta.blocks.length; g++) {
      var count = meta.blocks[g][0], len = meta.blocks[g][1];
      for (var c = 0; c < count; c++) {
        var d = dataCw.slice(off, off + len);
        off += len;
        blocks.push({ data: d, ecc: rsEncode(d, meta.ecc) });
      }
    }
    var cw = [], di, bx;
    var maxData = 0;
    for (bx = 0; bx < blocks.length; bx++) maxData = Math.max(maxData, blocks[bx].data.length);
    for (di = 0; di < maxData; di++) {
      for (bx = 0; bx < blocks.length; bx++) {
        if (di < blocks[bx].data.length) cw.push(blocks[bx].data[di]);
      }
    }
    for (var ei = 0; ei < meta.ecc; ei++) {
      for (var by = 0; by < blocks.length; by++) cw.push(blocks[by].ecc[ei]);
    }

    var size = 17 + 4 * ver;
    var mod = [], fn = [];
    for (var r = 0; r < size; r++) {
      mod.push(new Uint8Array(size));
      fn.push(new Uint8Array(size));
    }
    function setF(x, y, dark) {
      if (x >= 0 && y >= 0 && x < size && y < size) { mod[y][x] = dark ? 1 : 0; fn[y][x] = 1; }
    }
    function markF(x, y) {
      if (x >= 0 && y >= 0 && x < size && y < size) fn[y][x] = 1;
    }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dd = Math.max(Math.abs(dx), Math.abs(dy));
          setF(cx + dx, cy + dy, dd !== 2 && dd !== 4);
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

    for (var t = 0; t < size; t++) {
      if (!fn[6][t]) setF(t, 6, t % 2 === 0);
      if (!fn[t][6]) setF(6, t, t % 2 === 0);
    }

    var ap = QR_ALIGN[ver];
    for (var ai = 0; ai < ap.length; ai++) {
      for (var aj = 0; aj < ap.length; aj++) {
        if ((ai === 0 && aj === 0) || (ai === ap.length - 1 && aj === 0) || (ai === 0 && aj === ap.length - 1)) continue;
        var acx = ap[ai], acy = ap[aj];
        for (var ay = -2; ay <= 2; ay++) {
          for (var ax = -2; ax <= 2; ax++) {
            setF(acx + ax, acy + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
          }
        }
      }
    }
    setF(8, size - 8, true);

    var f;
    for (f = 0; f <= 5; f++) markF(8, f);
    markF(8, 7); markF(8, 8); markF(7, 8);
    for (f = 9; f < 15; f++) markF(14 - f, 8);
    for (f = 0; f < 8; f++) markF(size - 1 - f, 8);
    for (f = 8; f < 15; f++) markF(8, size - 15 + f);

    if (ver >= 7) {
      var vrem = ver;
      for (var vi = 0; vi < 12; vi++) vrem = (vrem << 1) ^ ((vrem >>> 11) * 0x1F25);
      var vbits = (ver << 12) | vrem;
      for (var vj = 0; vj < 18; vj++) {
        var bitv = (vbits >>> vj) & 1;
        var posA = size - 11 + (vj % 3), posB = Math.floor(vj / 3);
        setF(posA, posB, bitv);
        setF(posB, posA, bitv);
      }
    }

    var dataLenBits = cw.length * 8;
    var idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var xx = right - j;
          var upward = ((right + 1) & 2) === 0;
          var yy = upward ? size - 1 - vert : vert;
          if (!fn[yy][xx] && idx < dataLenBits) {
            mod[yy][xx] = (cw[idx >> 3] >>> (7 - (idx & 7))) & 1;
            idx++;
          }
        }
      }
    }

    var bestMask = 0, bestP = Infinity, bestMod = null;
    for (var m = 0; m < 8; m++) {
      var cand = [];
      for (var cy2 = 0; cy2 < size; cy2++) cand.push(Array.prototype.slice.call(mod[cy2]));
      for (var my = 0; my < size; my++) {
        for (var mx = 0; mx < size; mx++) {
          if (!fn[my][mx] && qrMaskBit(m, mx, my)) cand[my][mx] ^= 1;
        }
      }
      qrApplyFormat(cand, size, m);
      var pen = qrPenalty(cand, size);
      if (pen < bestP) { bestP = pen; bestMask = m; bestMod = cand; }
    }

    return { size: size, version: ver, mask: bestMask, modules: bestMod };
  }

  /* ------------------------------------------------------------------ *
   *  Canvas 그리기 (JoyDrop 네온 다크 · 1080×1350)
   * ------------------------------------------------------------------ */

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function setFont(ctx, weight, size, emoji) {
    ctx.font = weight + ' ' + Math.round(size) + 'px ' + (emoji ? EMOJI_FONT : FONT);
  }

  function fitSize(ctx, text, weight, maxSize, minSize, maxW, emoji) {
    var size = maxSize;
    setFont(ctx, weight, size, emoji);
    while (size > minSize && ctx.measureText(text).width > maxW) {
      size -= 2;
      setFont(ctx, weight, size, emoji);
    }
    return size;
  }

  function fitOneLine(ctx, text, maxW) {
    var t = String(text === null || text === undefined ? '' : text);
    if (ctx.measureText(t).width <= maxW) return t;
    var cut = t;
    while (cut.length > 1 && ctx.measureText(cut + '…').width > maxW) cut = cut.slice(0, -1);
    return cut.replace(/\s+$/, '') + '…';
  }

  function glowCircle(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function normalize(data, options) {
    options = options || {};
    if (!data || typeof data !== 'object') throw new TypeError('JoyScoreCard: data 객체가 필요합니다.');
    var slug = String(data.slug || '').trim();
    if (!slug) throw new TypeError('JoyScoreCard: data.slug 가 필요합니다.');
    var value = Math.max(0, Math.round(Number(data.score) || 0));
    var fmt = formatValue(slug, value);
    var scoreText = String(data.scoreText || fmt.text);
    var unit = (data.unit !== undefined ? String(data.unit) : fmt.unit);
    var prefix = (data.unitPrefix !== undefined ? !!data.unitPrefix : fmt.prefix);
    var layout = (options.layout || data.layout) === 'square' ? 'square' : 'portrait';
    var scoreDisplay = prefix ? (unit + (fmt.sep || '') + scoreText) : (scoreText + (unit ? (fmt.sep || '') + unit : ''));
    return {
      slug: slug,
      name: String(data.name || slug).trim(),
      icon: String(data.icon || '🎮').trim(),
      genre: String(data.genre || '').trim(),
      diff: String(data.diff || '').trim(),
      score: value,
      scoreText: scoreText,
      unit: unit,
      prefix: prefix,
      display: scoreDisplay,
      label: String(data.label || fmt.label || t('내 기록', 'My best')).trim(),
      isRecord: !!data.isRecord,
      date: String(data.date || todayLabel()).trim(),
      url: String(data.url || challengeUrl(slug, value)),
      siteUrl: SITE,
      displayUrl: SITE.replace(/^https?:\/\//i, ''),
      pathText: '/games/' + slug + '/?target=' + value,
      headline: String(data.headline || t('이 점수 깰 수 있어?', 'Think you can beat this?')).trim(),
      brand: BRAND,
      layout: layout
    };
  }

  function drawBackground(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#05060f');
    g.addColorStop(0.52, '#0a1030');
    g.addColorStop(1, '#160a30');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    glowCircle(ctx, 130, 80, 520, 'rgba(63,230,255,0.24)');
    glowCircle(ctx, 1000, 1300, 560, 'rgba(255,79,210,0.22)');
    glowCircle(ctx, 880, 140, 380, 'rgba(143,107,255,0.20)');

    /* neon grid */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 2;
    for (var x = 0; x <= W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (var y = 0; y <= H; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    /* diagonal neon streak */
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(-0.42);
    var s = ctx.createLinearGradient(-W, 0, W, 0);
    s.addColorStop(0, 'rgba(95,243,255,0)');
    s.addColorStop(0.5, 'rgba(95,243,255,0.07)');
    s.addColorStop(1, 'rgba(255,95,224,0)');
    ctx.fillStyle = s;
    ctx.fillRect(-W, -140, W * 2, 280);
    ctx.restore();
  }

  function drawFrame(ctx, W, H) {
    ctx.save();
    var fg = ctx.createLinearGradient(0, 0, W, H);
    fg.addColorStop(0, 'rgba(95,243,255,0.95)');
    fg.addColorStop(0.5, 'rgba(176,140,255,0.85)');
    fg.addColorStop(1, 'rgba(255,95,224,0.95)');
    ctx.strokeStyle = fg;
    ctx.lineWidth = 4;
    ctx.shadowColor = 'rgba(95,243,255,0.55)';
    ctx.shadowBlur = 24;
    roundRect(ctx, 30, 30, W - 60, H - 60, 46);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 46, 46, W - 92, H - 92, 36);
    ctx.stroke();
  }

  function drawHeader(ctx, W) {
    /* logo tile */
    var lg = ctx.createLinearGradient(74, 76, 144, 146);
    lg.addColorStop(0, '#ff4fd2');
    lg.addColorStop(0.55, '#8f6bff');
    lg.addColorStop(1, '#3fe6ff');
    ctx.save();
    ctx.shadowColor = 'rgba(143,107,255,0.85)';
    ctx.shadowBlur = 26;
    roundRect(ctx, 74, 76, 70, 70, 20);
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    setFont(ctx, 400, 40, true);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('🎮', 109, 114);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    setFont(ctx, 900, 40);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('JOYDROP', 164, 82);

    setFont(ctx, 800, 18);
    ctx.fillStyle = '#8fd8ff';
    ctx.fillText('ARCADE · 17 GAMES', 166, 128);

    /* right chip: 도전장 */
    var chipText = t('🏆 도전장', '🏆 CHALLENGE');
    setFont(ctx, 800, 24);
    var tw = ctx.measureText(chipText).width;
    var cw = tw + 52;
    var cx = W - 74 - cw;
    roundRect(ctx, cx, 84, cw, 52, 26);
    ctx.fillStyle = 'rgba(125,233,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(143,216,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eef6ff';
    ctx.fillText(chipText, cx + cw / 2, 112);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }

  function drawQR(ctx, matrix, x, y, boxSize) {
    /* white rounded tile */
    roundRect(ctx, x, y, boxSize, boxSize, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(95,243,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    var pad = 12;
    var inner = boxSize - pad * 2;
    var n = matrix.size;
    var cell = Math.floor(inner / n);
    var qrSize = cell * n;
    var ox = x + Math.round((boxSize - qrSize) / 2);
    var oy = y + Math.round((boxSize - qrSize) / 2);
    ctx.fillStyle = '#05060f';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (matrix.modules[r][c]) ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
      }
    }
  }

  function drawPortrait(ctx, d) {
    var W = 1080, H = 1350;
    drawBackground(ctx, W, H);
    drawFrame(ctx, W, H);
    drawHeader(ctx, W);

    /* ---- game icon tile ---- */
    ctx.save();
    roundRect(ctx, 488, 192, 104, 104, 28);
    ctx.fillStyle = 'rgba(125,233,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,233,255,0.40)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    setFont(ctx, 400, 56, true);
    ctx.fillText(d.icon, 540, 246);

    /* ---- game name ---- */
    ctx.textBaseline = 'top';
    var nameSize = fitSize(ctx, d.name, 900, 68, 38, 940);
    ctx.save();
    ctx.shadowColor = 'rgba(95,243,255,0.55)';
    ctx.shadowBlur = 22;
    setFont(ctx, 900, nameSize);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(d.name, 540, 318 + Math.round((68 - nameSize) / 2));
    ctx.restore();

    /* ---- genre / difficulty ---- */
    var meta = [d.genre, d.diff].filter(Boolean).join('  ·  ');
    if (meta) {
      setFont(ctx, 700, 27);
      ctx.fillStyle = '#9fd9ff';
      ctx.fillText(meta, 540, 404);
    }

    /* ---- score block ---- */
    var y = 466;
    if (d.isRecord) {
      var rt = '🏆 NEW RECORD!';
      setFont(ctx, 900, 26);
      var rw = ctx.measureText(rt).width + 60;
      var rx = (W - rw) / 2;
      var rg = ctx.createLinearGradient(rx, y, rx + rw, y + 50);
      rg.addColorStop(0, '#ffe27a');
      rg.addColorStop(1, '#ffb53d');
      ctx.save();
      ctx.shadowColor = 'rgba(255,204,77,0.7)';
      ctx.shadowBlur = 24;
      roundRect(ctx, rx, y, rw, 50, 25);
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1a1200';
      ctx.fillText(rt, 540, y + 27);
      y += 74;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    setFont(ctx, 800, 28);
    ctx.fillStyle = '#b9c8ef';
    ctx.fillText(d.label, 540, y);
    y += 46;

    /* big score with unit */
    var unitSize = d.prefix ? 46 : 54;
    var numMaxW = d.prefix ? 720 : 860;
    var numSize = 162;
    setFont(ctx, 900, numSize);
    while (numSize > 72 && ctx.measureText(d.scoreText).width > numMaxW) {
      numSize -= 4;
      setFont(ctx, 900, numSize);
    }
    var numW = ctx.measureText(d.scoreText).width;
    setFont(ctx, 800, unitSize);
    var unitW = d.unit ? ctx.measureText(d.unit).width : 0;
    var gap = d.unit ? 18 : 0;
    var totalW = numW + gap + unitW;
    if (totalW > 920) {
      numSize -= 6;
      setFont(ctx, 900, numSize);
      numW = ctx.measureText(d.scoreText).width;
      totalW = numW + gap + unitW;
    }
    var startX = Math.max(60, (W - totalW) / 2);
    var baseline = y + Math.round(numSize * 0.86);

    var ng = ctx.createLinearGradient(0, baseline - numSize, 0, baseline);
    ng.addColorStop(0, '#ffffff');
    ng.addColorStop(0.55, '#9df3ff');
    ng.addColorStop(1, '#b08cff');
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(95,243,255,0.65)';
    ctx.shadowBlur = 34;
    setFont(ctx, 900, numSize);
    ctx.fillStyle = ng;
    ctx.fillText(d.scoreText, startX + (d.prefix ? unitW + gap : 0), baseline);
    ctx.restore();

    if (d.unit) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      setFont(ctx, 800, unitSize);
      ctx.fillStyle = '#9fd9ff';
      if (d.prefix) {
        /* e.g. "스테이지"는 숫자 앞에 두는 편이 자연스럽다 */
        ctx.fillText(d.unit, startX, baseline - 26);
      } else {
        ctx.fillText(d.unit, startX + numW + gap, baseline - 26);
      }
    }

    /* ---- challenge headline ---- */
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    var hSize = fitSize(ctx, d.headline, 900, 62, 44, 920);
    ctx.save();
    ctx.shadowColor = 'rgba(255,95,224,0.55)';
    ctx.shadowBlur = 24;
    setFont(ctx, 900, hSize);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(d.headline, 540, 812 + Math.round((62 - hSize) / 2));
    ctx.restore();

    setFont(ctx, 600, 26);
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText(t('QR 찍거나 링크로 바로 도전!  ·  Can you beat it?', 'Scan the QR or tap the link to challenge!  ·  Can you beat it?'), 540, 888);

    /* ---- footer card: QR + URL ---- */
    var fx = 72, fy = 1000, fw = W - 144, fh = 250;
    roundRect(ctx, fx, fy, fw, fh, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    var qrBox = 200;
    var qr = qrMatrix(d.url);
    drawQR(ctx, qr, fx + 28, fy + 25, qrBox);

    var tx = fx + 28 + qrBox + 30;
    var tw = fx + fw - 26 - tx;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    setFont(ctx, 800, 22);
    ctx.fillStyle = '#5ff3ff';
    ctx.fillText(t('바로 도전 · CHALLENGE LINK', 'CHALLENGE LINK'), tx, fy + 34);

    setFont(ctx, 900, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(d.displayUrl, tx, fy + 68);

    setFont(ctx, 600, 22);
    ctx.fillStyle = '#9fd9ff';
    ctx.fillText(fitOneLine(ctx, d.pathText, tw), tx, fy + 124);

    setFont(ctx, 600, 20);
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText(t('JoyDrop 17종 무료 미니게임  ·  ', 'JoyDrop · 17 free mini games  ·  ') + d.date, tx, fy + 186);

    /* ---- bottom strip ---- */
    ctx.textAlign = 'center';
    setFont(ctx, 600, 20);
    ctx.fillStyle = '#7b8a9d';
    ctx.fillText(t('JoyDrop — 1분 킬링타임 무료 미니게임  ·  ', 'JoyDrop — Free 1-minute mini-game arcade  ·  ') + d.displayUrl, 540, 1292);
  }

  function createCanvas(data, options) {
    options = options || {};
    var d = normalize(data, options);
    var canvas = document.createElement('canvas');
    if (d.layout === 'square') {
      canvas.width = 1080;
      canvas.height = 1080;
      var c2 = canvas.getContext('2d');
      if (!c2) throw new Error('JoyScoreCard: Canvas 2D를 사용할 수 없습니다.');
      drawBackground(c2, 1080, 1080);
      c2.save();
      c2.translate(108, 0);
      c2.scale(0.8, 0.8);
      drawPortrait(c2, d);
      c2.restore();
    } else {
      canvas.width = 1080;
      canvas.height = 1350;
      var ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('JoyScoreCard: Canvas 2D를 사용할 수 없습니다.');
      drawPortrait(ctx, d);
    }
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', d.name + t(' 도전장 카드: ', ' challenge card: ') + d.display);
    canvas.setAttribute('data-score-card-canvas', d.slug);
    return canvas;
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl).split(',');
    var mime = /data:([^;]+)/.exec(parts[0]);
    var bin = atob(parts[1]);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime ? mime[1] : 'image/png' });
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(function (blob) {
          if (blob) return resolve(blob);
          try { resolve(dataUrlToBlob(canvas.toDataURL('image/png'))); } catch (e) { reject(e); }
        }, 'image/png');
      } else {
        try { resolve(dataUrlToBlob(canvas.toDataURL('image/png'))); } catch (e) { reject(e); }
      }
    });
  }

  function filename(data, options) {
    var d = normalize(data, options || {});
    return 'joydrop-challenge-' + d.slug + '-' + d.score + '.png';
  }

  function toDataURL(data, options) {
    return createCanvas(data, options || {}).toDataURL('image/png');
  }

  function toBlob(data, options) {
    options = options || {};
    var d, canvas;
    try {
      d = normalize(data, options);
      canvas = createCanvas(data, options);
    } catch (e) {
      return Promise.reject(e);
    }
    return canvasToBlob(canvas).then(function (blob) {
      return {
        blob: blob,
        filename: 'joydrop-challenge-' + d.slug + '-' + d.score + '.png',
        bytes: blob.size,
        canvas: canvas,
        data: d
      };
    });
  }

  function triggerDownload(blob, fname) {
    if (typeof document === 'undefined') throw new Error('JoyScoreCard: 다운로드는 브라우저에서만 가능합니다.');
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fname;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1500);
  }

  function download(data, options) {
    return toBlob(data, options).then(function (res) {
      triggerDownload(res.blob, res.filename);
      return { filename: res.filename, bytes: res.bytes };
    });
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    var t = String(text === null || text === undefined ? '' : text);
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return legacyCopy(t); });
    }
    return Promise.resolve(legacyCopy(t));
  }

  function copyLink(slug, score) {
    var url = challengeUrl(slug, score);
    return copyText(url).then(function (ok) { return { ok: ok, url: url }; });
  }

  function shareText(data) {
    var d = normalize(data, {});
    return '[JoyDrop] ' + d.name + ' ' + d.display + t(' 돌파! ', ' — ') + d.headline + ' → ' + d.url;
  }

  /* ------------------------------------------------------------------ *
   *  ?target= 도전 배지
   * ------------------------------------------------------------------ */

  function targetBadgeMessage(slug, target) {
    var fv = formatValue(slug, target);
    return t('🔥 친구 기록 ' + fv.display + ' 도전 중!', '🔥 Friend\'s record: ' + fv.display + ' — beat it!');
  }

  function refreshTargetBadge() {
    if (typeof document === 'undefined') return;
    var badge = document.getElementById('jd-target-badge');
    if (!badge) return;
    var target = parseInt(badge.getAttribute('data-target-badge'), 10);
    if (!target) return;
    var span = badge.querySelector('.jd-tb-txt');
    if (span) span.textContent = targetBadgeMessage(slugFromPath(), target);
    var close = badge.querySelector('.jd-tb-x');
    if (close) close.setAttribute('aria-label', t('도전 배지 닫기', 'Dismiss challenge badge'));
  }

  function initTargetBadge() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (document.getElementById('jd-target-badge')) return document.getElementById('jd-target-badge');
    var target = parseTargetFromSearch();
    if (!target) return null;
    var slug = slugFromPath();
    var badge = document.createElement('div');
    badge.id = 'jd-target-badge';
    badge.className = 'jd-target-badge';
    badge.setAttribute('data-target-badge', String(target));
    badge.setAttribute('role', 'status');
    badge.setAttribute('aria-live', 'polite');

    var span = document.createElement('span');
    span.className = 'jd-tb-txt';
    span.textContent = targetBadgeMessage(slug, target);
    badge.appendChild(span);

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'jd-tb-x';
    close.setAttribute('aria-label', t('도전 배지 닫기', 'Dismiss challenge badge'));
    close.textContent = '×';
    close.addEventListener('click', function () { badge.parentNode && badge.parentNode.removeChild(badge); });
    badge.appendChild(close);

    document.body.appendChild(badge);

    /* "살짝" 뜨는 배지 — 12초 뒤 서서히 사라진다 */
    setTimeout(function () {
      badge.classList.add('is-hiding');
      setTimeout(function () { badge.parentNode && badge.parentNode.removeChild(badge); }, 700);
    }, 12000);
    return badge;
  }

  /* ------------------------------------------------------------------ *
   *  게임오버/클리어 화면 버튼 부착
   * ------------------------------------------------------------------ */

  function attachChallenge(screenEl, opts) {
    if (!screenEl || !opts || !opts.slug) return null;
    if (screenEl.querySelector('[data-score-card]')) return { existing: true };
    var inner = screenEl.querySelector('.screen-inner') || screenEl;

    function labels() {
      return {
        card: t('🏆 기록 도전장 카드', '🏆 Challenge card'),
        link: t('🔗 도전 링크 복사', '🔗 Copy challenge link'),
        cardAria: t('기록 도전장 카드 PNG 저장', 'Save the challenge card PNG'),
        linkAria: t('도전 링크 복사', 'Copy the challenge link')
      };
    }

    var bar = document.createElement('div');
    bar.className = 'score-challenge';
    bar.setAttribute('data-score-card', opts.slug);
    var lb0 = labels();
    bar.innerHTML =
      '<button type="button" class="sc-btn sc-btn-card" data-sc-action="card" aria-label="' + lb0.cardAria + '">' + lb0.card + '</button>' +
      '<button type="button" class="sc-btn sc-btn-link" data-sc-action="link" aria-label="' + lb0.linkAria + '">' + lb0.link + '</button>';

    var ng = inner.querySelector('[data-next-game]');
    if (ng && ng.parentNode === inner) inner.insertBefore(bar, ng);
    else inner.appendChild(bar);

    var timers = [];
    var cardBtn = bar.querySelector('[data-sc-action="card"]');
    var linkBtn = bar.querySelector('[data-sc-action="link"]');

    function refreshButtons() {
      var l = labels();
      if (cardBtn) {
        cardBtn.setAttribute('aria-label', l.cardAria);
        if (!cardBtn.disabled) cardBtn.textContent = l.card;
      }
      if (linkBtn) {
        linkBtn.setAttribute('aria-label', l.linkAria);
        if (!linkBtn.disabled) linkBtn.textContent = l.link;
      }
    }

    function flash(btn, key, text) {
      btn.textContent = text;
      var tm = setTimeout(function () {
        btn.textContent = labels()[key];
        btn.disabled = false;
      }, 1900);
      timers.push(tm);
    }

    function onClick(e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-sc-action]') : null;
      if (!btn || btn.disabled) return;
      var action = btn.getAttribute('data-sc-action');
      var data;
      try { data = typeof opts.getData === 'function' ? opts.getData() : null; } catch (err) { data = null; }
      if (!data) return;

      if (action === 'card') {
        btn.disabled = true;
        btn.textContent = t('카드 만드는 중…', 'Building card…');
        download(data).then(function () {
          flash(btn, 'card', t('카드 저장됨 ✓', 'Card saved ✓'));
        }, function () {
          flash(btn, 'card', t('저장 실패…', 'Save failed…'));
        });
      } else if (action === 'link') {
        btn.disabled = true;
        copyLink(data.slug, data.score).then(function (res) {
          flash(btn, 'link', res.ok ? t('도전 링크 복사됨 ✓', 'Link copied ✓') : t('복사 실패…', 'Copy failed…'));
        }, function () {
          flash(btn, 'link', t('복사 실패…', 'Copy failed…'));
        });
      }
    }

    bar.addEventListener('click', onClick);
    var unsub = (typeof window !== 'undefined' && window.JoyDropLang && window.JoyDropLang.onChange)
      ? window.JoyDropLang.onChange(refreshButtons) : function () {};
    return {
      bar: bar,
      destroy: function () {
        bar.removeEventListener('click', onClick);
        if (typeof unsub === 'function') unsub();
        for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
        if (bar.parentNode) bar.parentNode.removeChild(bar);
      }
    };
  }

  /* defer 로딩 시 DOM 준비 완료 — 자동으로 ?target= 배지 표시 */
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    try { initTargetBadge(); } catch (e) { /* ignore */ }
    if (window.JoyDropLang && window.JoyDropLang.onChange) {
      window.JoyDropLang.onChange(function () { try { refreshTargetBadge(); } catch (e) { /* ignore */ } });
    }
  }

  return {
    version: VERSION,
    SITE: SITE,
    BRAND: BRAND,
    METRICS: METRICS,
    challengeUrl: challengeUrl,
    parseScoreText: parseScoreText,
    formatValue: formatValue,
    formatNumber: formatNumber,
    formatTime: formatTime,
    parseTargetFromSearch: parseTargetFromSearch,
    targetBadgeMessage: targetBadgeMessage,
    qrMatrix: qrMatrix,
    normalize: normalize,
    createCanvas: createCanvas,
    toDataURL: toDataURL,
    toBlob: toBlob,
    download: download,
    filename: filename,
    copyText: copyText,
    copyLink: copyLink,
    shareText: shareText,
    attachChallenge: attachChallenge,
    initTargetBadge: initTargetBadge
  };
}));
