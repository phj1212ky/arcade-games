/* NEON POP — 동글 버블 아케이드 — procedural audio (Web Audio API).
   A bouncy original chiptune loop and every sound effect are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // Original 4-bar bouncy chiptune loop: C – Am – F – G (MIDI notes, 64 sixteenth steps).
  var BASS_ROOT = [48, 45, 41, 43];
  var MELODY = [
    72, 0, 76, 79, 0, 79, 76, 74, 72, 0, 74, 76, 0, 79, 76, 72,
    69, 0, 72, 76, 0, 76, 72, 71, 69, 0, 71, 72, 0, 76, 72, 69,
    65, 0, 69, 72, 0, 72, 69, 67, 65, 0, 67, 69, 0, 72, 69, 65,
    67, 0, 71, 74, 0, 74, 71, 69, 67, 71, 74, 76, 79, 76, 74, 71
  ];
  var HARMONY = [
    60, 0, 64, 67, 0, 67, 64, 62, 60, 0, 62, 64, 0, 67, 64, 60,
    57, 0, 60, 64, 0, 64, 60, 59, 57, 0, 59, 60, 0, 64, 60, 57,
    53, 0, 57, 60, 0, 60, 57, 55, 53, 0, 55, 57, 0, 60, 57, 53,
    55, 0, 59, 62, 0, 62, 59, 57, 55, 59, 62, 64, 67, 64, 62, 59
  ];
  var KICK_STEPS = [0, 4, 8, 12];
  var SNARE_STEPS = [4, 12];
  var HAT_STEPS = [0, 2, 4, 6, 8, 10, 12, 14, 15];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function PopAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = false;
    this.musicOn = false;
    this.bpm = 132;
    this._timer = null;
    this._step = 0;
    this._nextTime = 0;
    this._noiseBuf = null;
    this._lastShoot = 0;
    this._lastPop = 0;
  }

  PopAudio.prototype.init = function () {
    if (this.ctx || !AC) return this.ctx;
    try {
      var ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.82;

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
      this.musicBus.gain.value = 0.34;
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

  PopAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  PopAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.82, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.82; }
    }
  };

  PopAudio.prototype.setIntensity = function (stage) {
    this.bpm = 130 + Math.min(34, Math.max(0, (stage || 1) - 1) * 8);
  };

  /* ---------- voices ---------- */

  PopAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
    var ctx = this.ctx;
    if (!ctx) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.04);
  };

  PopAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q) {
    var ctx = this.ctx;
    if (!ctx || !this._noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = filterType || 'highpass';
    f.frequency.setValueAtTime(freq || 3000, t);
    if (q) f.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t);
    src.stop(t + dur + 0.03);
  };

  PopAudio.prototype._now = function () {
    if (!this.ctx) return -1;
    this.resume();
    return this.ctx.currentTime;
  };

  /* ---------- chiptune BGM ---------- */

  PopAudio.prototype.startMusic = function () {
    if (!this.init()) return;
    if (this.musicOn) return;
    this.musicOn = true;
    this._step = 0;
    this._nextTime = this.ctx.currentTime + 0.08;
    var self = this;
    this._timer = global.setInterval(function () { self._schedule(); }, 30);
  };

  PopAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { global.clearInterval(this._timer); this._timer = null; }
  };

  PopAudio.prototype._schedule = function () {
    if (!this.ctx || !this.musicOn) return;
    var stepDur = 60 / this.bpm / 4;
    while (this._nextTime < this.ctx.currentTime + 0.12) {
      this._playStep(this._step, this._nextTime, stepDur);
      this._step += 1;
      this._nextTime += stepDur;
    }
  };

  PopAudio.prototype._playStep = function (step, t, stepDur) {
    var s = step % 64;
    var bar = Math.floor(s / 16) % 4;
    var inBar = s % 16;
    var root = BASS_ROOT[bar];

    var m = MELODY[s];
    if (m) {
      this._tone(this.musicBus, 'square', midi(m), t, stepDur * 1.6, 0.05);
      this._tone(this.musicBus, 'triangle', midi(m) * 2, t, stepDur * 0.85, 0.02);
    }
    var h = HARMONY[s];
    if (h) this._tone(this.musicBus, 'triangle', midi(h), t, stepDur * 1.35, 0.048);

    if (inBar % 4 === 0) this._tone(this.musicBus, 'triangle', midi(root), t, stepDur * 2.6, 0.14);
    else if (inBar % 4 === 2) this._tone(this.musicBus, 'square', midi(root + 12), t, stepDur * 1.1, 0.034);

    if (KICK_STEPS.indexOf(inBar) >= 0) this._tone(this.musicBus, 'sine', 140, t, 0.12, 0.19, 44);
    if (SNARE_STEPS.indexOf(inBar) >= 0) this._noise(this.musicBus, t, 0.09, 0.1, 'bandpass', 1900, 0.8);
    if (HAT_STEPS.indexOf(inBar) >= 0) this._noise(this.musicBus, t, 0.03, 0.03, 'highpass', 6500);
  };

  /* ---------- SFX ---------- */

  PopAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 880, t, 0.05, 0.05, 660);
  };

  PopAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.07, 0.17, 0.1);
      this._tone(this.sfxBus, 'square', notes[i] / 2, t + i * 0.07, 0.15, 0.05);
    }
  };

  PopAudio.prototype.shoot = function () {
    var t = this._now(); if (t < 0) return;
    if (t - this._lastShoot < 0.05) return;
    this._lastShoot = t;
    this._tone(this.sfxBus, 'square', 720, t, 0.09, 0.07, 1320);
    this._tone(this.sfxBus, 'sine', 1500, t, 0.05, 0.03, 900);
  };

  PopAudio.prototype.bounce = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 920, t, 0.06, 0.06, 620);
  };

  PopAudio.prototype.attach = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sine', 420, t, 0.07, 0.07, 300);
    this._noise(this.sfxBus, t, 0.03, 0.03, 'highpass', 3000);
  };

  PopAudio.prototype.pop = function (combo) {
    var t = this._now(); if (t < 0) return;
    if (t - this._lastPop < 0.03) return;
    this._lastPop = t;
    var step = Math.min(12, Math.max(0, (combo || 1) - 1));
    var base = 523.25 * Math.pow(2, step / 12);
    this._tone(this.sfxBus, 'square', base, t, 0.09, 0.085, base * 1.7);
    this._tone(this.sfxBus, 'triangle', base * 1.5, t + 0.03, 0.1, 0.06, base * 2.2);
    this._noise(this.sfxBus, t, 0.05, 0.045, 'highpass', 4600);
  };

  PopAudio.prototype.miss = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 260, t, 0.1, 0.045, 180);
  };

  PopAudio.prototype.rainbow = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 1975.53];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.045, 0.16, 0.075);
      this._tone(this.sfxBus, 'square', notes[i] * 1.5, t + i * 0.045 + 0.02, 0.11, 0.03);
    }
  };

  PopAudio.prototype.bomb = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.62, 0.3, 'lowpass', 1500);
    this._tone(this.sfxBus, 'sawtooth', 190, t, 0.55, 0.2, 30);
    this._tone(this.sfxBus, 'sine', 82, t, 0.55, 0.22, 26);
    for (var i = 0; i < 5; i++) {
      var f = 340 * Math.pow(2, i / 4);
      this._tone(this.sfxBus, 'square', f, t + 0.04 + i * 0.05, 0.16, 0.055, f * 1.5);
    }
  };

  PopAudio.prototype.drop = function (n) {
    var t = this._now(); if (t < 0) return;
    var steps = Math.min(8, Math.max(1, n || 1));
    for (var i = 0; i < steps; i++) {
      var f = 880 - i * 70;
      this._tone(this.sfxBus, 'triangle', f, t + i * 0.045, 0.09, 0.06, f * 0.55);
    }
    this._noise(this.sfxBus, t + steps * 0.045, 0.12, 0.05, 'lowpass', 900);
  };

  PopAudio.prototype.descend = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 220, t, 0.3, 0.1, 110);
    this._tone(this.sfxBus, 'square', 330, t + 0.14, 0.26, 0.075, 165);
    this._noise(this.sfxBus, t, 0.3, 0.07, 'lowpass', 700);
  };

  PopAudio.prototype.warn = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 660, t, 0.1, 0.05);
    this._tone(this.sfxBus, 'square', 660, t + 0.16, 0.1, 0.05);
  };

  PopAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5, 1568];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.09, 0.22, 0.07);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.09, 0.24, 0.08);
    }
  };

  PopAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.08 + i * 0.11, 0.3, 0.105);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.08 + i * 0.11, 0.32, 0.095);
    }
    this._noise(this.sfxBus, t, 0.7, 0.16, 'lowpass', 600);
  };

  PopAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.11);
    }
  };

  global.PopAudio = PopAudio;
})(typeof window !== 'undefined' ? window : this);
