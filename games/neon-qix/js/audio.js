/* NEON QIX — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar synth loop: Am – F – C – G (MIDI numbers). Original driving neon-grid pulse.
  var CHORDS = [
    [57, 60, 64, 69], // Am
    [53, 57, 60, 65], // F
    [48, 52, 55, 60], // C
    [55, 59, 62, 67]  // G
  ];
  var BASS_ROOT = [45, 41, 36, 43];
  var ARP_PATTERN = [0, 2, 1, 3, 2, 3, 1, 2, 0, 2, 3, 1, 2, 1, 0, 3];
  var BASS_PATTERN = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1];
  var KICK_STEPS = [0, 4, 8, 10, 12];
  var HAT_STEPS = [0, 2, 3, 5, 6, 8, 10, 11, 13, 14, 15];
  var SNARE_STEPS = [4, 12];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function QixAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = false;
    this.musicOn = false;
    this.bpm = 118;
    this._timer = null;
    this._step = 0;
    this._nextTime = 0;
    this._noiseBuf = null;
    this._last = {};
  }

  QixAudio.prototype.init = function () {
    if (this.ctx || !AC) return this.ctx;
    try {
      var ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.86;

      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      this.master.connect(comp);
      comp.connect(ctx.destination);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.95;
      this.sfxBus.connect(this.master);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.3;
      this.musicBus.connect(this.master);

      var len = Math.floor(ctx.sampleRate * 0.5);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  };

  QixAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  QixAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  QixAudio.prototype.setIntensity = function (stage) {
    var k = Math.max(0, Math.min(1, ((stage || 1) - 1) / 7));
    this.bpm = 118 + Math.round(k * 34);
  };

  /* ---------- voices ---------- */

  QixAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
    var ctx = this.ctx;
    if (!ctx) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.04);
  };

  QixAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q, freqTo) {
    var ctx = this.ctx;
    if (!ctx || !this._noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = filterType || 'lowpass';
    f.frequency.setValueAtTime(freq || 1200, t);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + dur);
    if (q) f.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.2, dur + 0.03);
  };

  /* ---------- music loop ---------- */

  QixAudio.prototype.startMusic = function () {
    this.init();
    if (!this.ctx || this.musicOn) return;
    this.resume();
    this.musicOn = true;
    this._step = 0;
    this._nextTime = this.ctx.currentTime + 0.06;
    var self = this;
    if (this._timer) clearInterval(this._timer);
    this._timer = setInterval(function () { self._schedule(); }, 30);
    this._schedule();
  };

  QixAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  QixAudio.prototype._schedule = function () {
    var ctx = this.ctx;
    if (!ctx || !this.musicOn) return;
    var now = ctx.currentTime;
    if (this._nextTime < now - 0.08) this._nextTime = now + 0.04;
    while (this._nextTime < now + 0.16) {
      this._playStep(this._step, this._nextTime);
      this._step = (this._step + 1) % 64;
      this._nextTime += 60 / this.bpm / 4;
    }
  };

  QixAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // bright 16th arpeggio (square) + sparkle echo (triangle)
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.4, 0.024);
    if (s % 4 === 2) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.2, 0.018);

    // driving bass pulse (saw + sine sub)
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (s % 8 === 5 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.7, 0.085);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.7, 0.12);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 160, t, 0.13, 0.34, 42);
    if (SNARE_STEPS.indexOf(s) >= 0) this._noise(bus, t, 0.1, 0.07, 'bandpass', 1900, 0.9);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s === 6 || s === 14);
      this._noise(bus, t, open ? 0.06 : 0.022, open ? 0.038 : 0.022, 'highpass', 8600);
    }

    // chord pad at each bar
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midi(chord[i] + 12);
        var dur = stepDur * 16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.018, t + 0.2);
        g.gain.setValueAtTime(0.018, t + dur - 0.26);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- sound effects ---------- */

  QixAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  // Throttled play: keeps rapid sounds crisp instead of stacking oscillators.
  QixAudio.prototype._gate = function (name, gapMs) {
    var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (this._last[name] && now - this._last[name] < gapMs) return false;
    this._last[name] = now;
    return true;
  };

  QixAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 780, t, 0.045, 0.055);
  };

  QixAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 554.37, 659.25, 880, 1108.73];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.055, 0.18, 0.1, notes[i] * 1.08);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.055, 0.12, 0.055);
    }
    this._noise(this.sfxBus, t, 0.3, 0.07, 'highpass', 2600);
  };

  // leaving the safe rail into the field
  QixAudio.prototype.launch = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 380, t, 0.1, 0.06, 860);
    this._tone(this.sfxBus, 'triangle', 760, t, 0.08, 0.04, 1500);
  };

  QixAudio.prototype.deny = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 190, t, 0.1, 0.06, 120);
  };

  // small / medium area claimed
  QixAudio.prototype.claimSmall = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 880, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.05, 0.13, 0.085);
      this._tone(this.sfxBus, 'square', notes[i] * 2, t + i * 0.05, 0.06, 0.03);
    }
    this._noise(this.sfxBus, t, 0.16, 0.035, 'highpass', 5200);
  };

  // MEGA CLAIM: arpeggio grows with the multiplier (2..5)
  QixAudio.prototype.claimMega = function (mult) {
    var t = this._now(); if (t < 0) return;
    var m = Math.max(2, Math.min(6, mult || 2));
    var scale = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093];
    var n = Math.min(scale.length, m + 2);
    for (var i = 0; i < n; i++) {
      this._tone(this.sfxBus, 'sawtooth', scale[i], t + i * 0.045, 0.26, 0.085, scale[i] * 1.04);
      this._tone(this.sfxBus, 'triangle', scale[i] / 2, t + i * 0.045, 0.28, 0.085);
    }
    this._tone(this.sfxBus, 'sine', 130.8, t, 0.32, 0.16, 65);
    this._noise(this.sfxBus, t + 0.04, 0.34, 0.07, 'highpass', 4800);
  };

  QixAudio.prototype.comboUp = function (combo) {
    if (!this._gate('combo', 120)) return;
    var t = this._now(); if (t < 0) return;
    var f = 700 + Math.min(9, combo) * 55;
    this._tone(this.sfxBus, 'triangle', f, t, 0.09, 0.06, f * 1.5);
  };

  // enemy core fires a volley
  QixAudio.prototype.bulletShot = function () {
    if (!this._gate('bs', 70)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 320, t, 0.12, 0.055, 130);
    this._noise(this.sfxBus, t, 0.06, 0.03, 'bandpass', 1200, 1.2);
  };

  QixAudio.prototype.playerHit = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 340, t, 0.3, 0.19, 50);
    this._noise(this.sfxBus, t, 0.24, 0.18, 'lowpass', 1500, 0.8, 160);
  };

  QixAudio.prototype.playerDie = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.55, 0.24, 'lowpass', 1400, 0.8, 90);
    this._tone(this.sfxBus, 'sawtooth', 440, t, 0.5, 0.16, 46);
    this._tone(this.sfxBus, 'square', 220, t + 0.05, 0.45, 0.09, 40);
  };

  QixAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.09, 0.24, 0.085);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.09, 0.26, 0.085);
    }
    this._noise(this.sfxBus, t + 0.5, 0.5, 0.055, 'highpass', 6000);
  };

  QixAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.08 + i * 0.12, 0.32, 0.1);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.08 + i * 0.12, 0.34, 0.095);
    }
    this._noise(this.sfxBus, t, 0.8, 0.13, 'lowpass', 600, 0.7, 120);
  };

  QixAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.1);
    }
  };

  global.QixAudio = QixAudio;
})(typeof window !== 'undefined' ? window : this);
