/* NEON STRIKER 1999 — procedural audio (Web Audio API).
   Retro chiptune synth loop and every sound effect are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // Original 4-bar chiptune loop: Am – F – C – G (MIDI notes, 64 sixteenth steps).
  var BASS_ROOT = [45, 41, 48, 43];
  var MELODY = [
    69, 0, 72, 76, 0, 76, 74, 72, 69, 0, 67, 69, 72, 0, 76, 74,
    65, 0, 69, 72, 0, 72, 69, 65, 64, 0, 65, 69, 72, 0, 71, 69,
    67, 0, 72, 76, 0, 79, 76, 72, 74, 0, 76, 79, 0, 76, 72, 74,
    74, 0, 71, 67, 0, 74, 71, 67, 69, 71, 74, 76, 79, 76, 74, 71
  ];
  var HARMONY = [
    57, 0, 60, 64, 0, 64, 62, 60, 57, 0, 55, 57, 60, 0, 64, 62,
    53, 0, 57, 60, 0, 60, 57, 53, 52, 0, 53, 57, 60, 0, 59, 57,
    55, 0, 60, 64, 0, 67, 64, 60, 62, 0, 64, 67, 0, 64, 60, 62,
    62, 0, 59, 55, 0, 62, 59, 55, 57, 59, 62, 64, 67, 64, 62, 59
  ];
  var KICK_STEPS = [0, 4, 8, 12, 14];
  var SNARE_STEPS = [4, 12];
  var HAT_STEPS = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function StrikerAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = false;
    this.musicOn = false;
    this.bpm = 150;
    this._timer = null;
    this._step = 0;
    this._nextTime = 0;
    this._noiseBuf = null;
    this._lastShoot = 0;
  }

  StrikerAudio.prototype.init = function () {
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
      this.musicBus.gain.value = 0.36;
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

  StrikerAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  StrikerAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.82, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.82; }
    }
  };

  StrikerAudio.prototype.setIntensity = function (stage) {
    this.bpm = 148 + Math.min(26, Math.max(0, (stage || 1) - 1) * 7);
  };

  /* ---------- voices ---------- */

  StrikerAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  StrikerAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q) {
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

  StrikerAudio.prototype._now = function () {
    if (!this.ctx) return -1;
    this.resume();
    return this.ctx.currentTime;
  };

  /* ---------- chiptune BGM ---------- */

  StrikerAudio.prototype.startMusic = function () {
    if (!this.init()) return;
    if (this.musicOn) return;
    this.musicOn = true;
    this._step = 0;
    this._nextTime = this.ctx.currentTime + 0.08;
    var self = this;
    this._timer = global.setInterval(function () { self._schedule(); }, 30);
  };

  StrikerAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { global.clearInterval(this._timer); this._timer = null; }
  };

  StrikerAudio.prototype._schedule = function () {
    if (!this.ctx || !this.musicOn) return;
    var stepDur = 60 / this.bpm / 4;
    while (this._nextTime < this.ctx.currentTime + 0.12) {
      this._playStep(this._step, this._nextTime, stepDur);
      this._step += 1;
      this._nextTime += stepDur;
    }
  };

  StrikerAudio.prototype._playStep = function (step, t, stepDur) {
    var s = step % 64;
    var bar = Math.floor(s / 16) % 4;
    var inBar = s % 16;
    var root = BASS_ROOT[bar];

    // lead square melody
    var m = MELODY[s];
    if (m) {
      this._tone(this.musicBus, 'square', midi(m), t, stepDur * 1.65, 0.052);
      this._tone(this.musicBus, 'triangle', midi(m) * 2, t, stepDur * 0.9, 0.022);
    }
    // harmony arpeggio
    var h = HARMONY[s];
    if (h) this._tone(this.musicBus, 'triangle', midi(h), t, stepDur * 1.4, 0.05);

    // bass pulse
    if (inBar % 4 === 0) this._tone(this.musicBus, 'triangle', midi(root), t, stepDur * 2.8, 0.15);
    else if (inBar % 4 === 2) this._tone(this.musicBus, 'square', midi(root + 12), t, stepDur * 1.2, 0.036);

    // drums
    if (KICK_STEPS.indexOf(inBar) >= 0 && (inBar !== 14 || bar === 3)) {
      this._tone(this.musicBus, 'sine', 150, t, 0.12, 0.2, 44);
    }
    if (SNARE_STEPS.indexOf(inBar) >= 0) this._noise(this.musicBus, t, 0.1, 0.11, 'bandpass', 1900, 0.8);
    if (HAT_STEPS.indexOf(inBar) >= 0) this._noise(this.musicBus, t, 0.03, 0.032, 'highpass', 6500);
  };

  /* ---------- SFX ---------- */

  StrikerAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 880, t, 0.05, 0.05, 660);
  };

  StrikerAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 554.37, 659.25, 880];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.07, 0.16, 0.08);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.07, 0.18, 0.09);
    }
  };

  StrikerAudio.prototype.shoot = function () {
    var t = this._now(); if (t < 0) return;
    if (t - this._lastShoot < 0.055) return;
    this._lastShoot = t;
    this._tone(this.sfxBus, 'square', 1180, t, 0.035, 0.018, 720);
  };

  StrikerAudio.prototype.missile = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.12, 0.045, 'bandpass', 1500, 0.7);
    this._tone(this.sfxBus, 'sawtooth', 300, t, 0.12, 0.035, 760);
  };

  StrikerAudio.prototype.hitEnemy = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.035, 0.035, 'highpass', 4200);
  };

  StrikerAudio.prototype.explosion = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.22, 0.15, 'lowpass', 1700);
    this._tone(this.sfxBus, 'square', 190, t, 0.18, 0.07, 55);
  };

  StrikerAudio.prototype.bigExplosion = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.55, 0.26, 'lowpass', 1300);
    this._tone(this.sfxBus, 'sawtooth', 160, t, 0.5, 0.16, 34);
    this._tone(this.sfxBus, 'sine', 95, t, 0.5, 0.18, 30);
  };

  StrikerAudio.prototype.bomb = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.7, 0.3, 'lowpass', 1600);
    this._tone(this.sfxBus, 'sawtooth', 190, t, 0.65, 0.2, 28);
    this._tone(this.sfxBus, 'sine', 78, t, 0.6, 0.22, 24);
    for (var i = 0; i < 6; i++) {
      var f = 320 * Math.pow(2, i / 4);
      this._tone(this.sfxBus, 'square', f, t + 0.04 + i * 0.05, 0.18, 0.06, f * 1.5);
    }
  };

  StrikerAudio.prototype.powerup = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.055, 0.14, 0.07);
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.055, 0.16, 0.06);
    }
  };

  StrikerAudio.prototype.warning = function () {
    var t = this._now(); if (t < 0) return;
    for (var i = 0; i < 4; i++) {
      this._tone(this.sfxBus, 'sawtooth', 880, t + i * 0.32, 0.2, 0.085);
      this._tone(this.sfxBus, 'square', 660, t + i * 0.32 + 0.16, 0.15, 0.07);
    }
  };

  StrikerAudio.prototype.phase = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.45, 0.18, 'highpass', 1400);
    this._tone(this.sfxBus, 'sawtooth', 130, t, 0.45, 0.14, 520);
    this._tone(this.sfxBus, 'square', 520, t + 0.2, 0.24, 0.08, 1040);
  };

  StrikerAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5, 1568];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.095, 0.24, 0.075);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.095, 0.26, 0.08);
    }
  };

  StrikerAudio.prototype.hit = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.42, 0.26, 'lowpass', 1200);
    this._tone(this.sfxBus, 'sawtooth', 320, t, 0.4, 0.18, 55);
    this._tone(this.sfxBus, 'square', 160, t, 0.32, 0.12, 40);
  };

  StrikerAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.08 + i * 0.11, 0.3, 0.11);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.08 + i * 0.11, 0.32, 0.1);
    }
    this._noise(this.sfxBus, t, 0.7, 0.16, 'lowpass', 600);
  };

  StrikerAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.11);
    }
  };

  global.StrikerAudio = StrikerAudio;
})(typeof window !== 'undefined' ? window : this);
