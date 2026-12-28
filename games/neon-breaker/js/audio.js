/* NEON BREAKER — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar progression (Am – F – C – G) in MIDI numbers.
  var CHORDS = [
    [57, 60, 64, 69], // Am
    [53, 57, 60, 65], // F
    [48, 52, 55, 60], // C
    [55, 59, 62, 67]  // G
  ];
  var BASS_ROOT = [45, 41, 36, 43]; // A2, F2, C2, G2
  var ARP_PATTERN = [0, 1, 2, 3, 2, 1, 0, 2, 1, 2, 3, 2, 0, 1, 2, 1];
  var BASS_PATTERN = [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 2, 1];
  var KICK_STEPS = [0, 4, 8, 12];
  var HAT_STEPS = [0, 2, 4, 6, 8, 10, 12, 14];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function BrickAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = false;
    this.musicOn = false;
    this.bpm = 122;
    this._timer = null;
    this._step = 0;
    this._nextTime = 0;
    this._noiseBuf = null;
  }

  BrickAudio.prototype.init = function () {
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
      this.sfxBus.gain.value = 0.92;
      this.sfxBus.connect(this.master);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.42;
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

  BrickAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  BrickAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  BrickAudio.prototype.setStage = function (n) {
    // The higher the stage, the faster the synth loop runs.
    this.bpm = 118 + Math.min(22, Math.max(0, (n - 1) * 3));
  };

  /* ---------- voices ---------- */

  BrickAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  BrickAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q) {
    var ctx = this.ctx;
    if (!ctx || !this._noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = filterType || 'highpass';
    f.frequency.setValueAtTime(freq || 6000, t);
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

  BrickAudio.prototype.startMusic = function () {
    this.init();
    if (!this.ctx || this.musicOn) return;
    this.resume();
    this.musicOn = true;
    this._step = 0;
    this._nextTime = this.ctx.currentTime + 0.08;
    var self = this;
    if (this._timer) clearInterval(this._timer);
    this._timer = setInterval(function () { self._schedule(); }, 30);
    this._schedule();
  };

  BrickAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  BrickAudio.prototype._schedule = function () {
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

  BrickAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // plucky 16th-note arpeggio
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.6, 0.036);
    if (s % 4 === 2) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.2, 0.024);

    // bass pulse
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (BASS_PATTERN[s] === 2 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.9, 0.13);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.9, 0.14);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 150, t, 0.15, 0.44, 44);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s % 4 === 2);
      this._noise(bus, t, open ? 0.075 : 0.035, open ? 0.06 : 0.035, 'highpass', 7800);
    }
    if (s === 4 || s === 12) this._noise(bus, t, 0.1, 0.1, 'bandpass', 1900, 0.9);

    // soft pad on bar start
    if (s === 0) {
      var i;
      for (i = 0; i < 3; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midi(chord[i] + 12);
        var dur = stepDur * 16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.026, t + 0.25);
        g.gain.setValueAtTime(0.026, t + dur - 0.3);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- sound effects ---------- */

  BrickAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  BrickAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 720, t, 0.045, 0.06);
  };

  BrickAudio.prototype.serve = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 240, t, 0.16, 0.1, 720);
    this._tone(this.sfxBus, 'triangle', 480, t + 0.02, 0.12, 0.08, 960);
  };

  BrickAudio.prototype.paddle = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 520, t, 0.06, 0.08, 300);
    this._tone(this.sfxBus, 'triangle', 780, t, 0.05, 0.07, 520);
  };

  BrickAudio.prototype.wall = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 860, t, 0.04, 0.05, 620);
  };

  BrickAudio.prototype.brick = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 660, t, 0.045, 0.055, 520);
    this._noise(this.sfxBus, t, 0.04, 0.05, 'bandpass', 2900, 1.1);
  };

  BrickAudio.prototype.tough = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 340, t, 0.07, 0.08, 250);
    this._noise(this.sfxBus, t, 0.06, 0.07, 'bandpass', 1700, 1.0);
  };

  BrickAudio.prototype.laserHit = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 1500, t, 0.055, 0.055, 620);
  };

  BrickAudio.prototype.fireHit = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.07, 0.065, 'bandpass', 1500, 0.8);
    this._tone(this.sfxBus, 'sawtooth', 260, t, 0.06, 0.05, 140);
  };

  BrickAudio.prototype.brickBreak = function (hp) {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.07, 0.09, 'highpass', 2500);
    this._tone(this.sfxBus, 'square', 460, t, 0.08, 0.075, 190);
    if (hp >= 2) {
      this._noise(this.sfxBus, t, 0.14, 0.11, 'lowpass', 1200);
      this._tone(this.sfxBus, 'triangle', 220, t, 0.14, 0.11, 90);
    }
  };

  BrickAudio.prototype.tnt = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.46, 0.3, 'lowpass', 900);
    this._tone(this.sfxBus, 'sawtooth', 170, t, 0.46, 0.2, 42);
    this._tone(this.sfxBus, 'sine', 90, t, 0.4, 0.2, 36);
    this._noise(this.sfxBus, t, 0.28, 0.14, 'bandpass', 500, 0.8);
  };

  BrickAudio.prototype.coreHit = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 190, t, 0.09, 0.11, 130);
    this._tone(this.sfxBus, 'square', 380, t, 0.06, 0.06, 300);
    this._noise(this.sfxBus, t, 0.06, 0.07, 'bandpass', 850, 1.0);
  };

  BrickAudio.prototype.coreDown = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 330, 262, 196, 131];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.09, 0.3, 0.15, notes[i] * 0.6);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.09, 0.3, 0.12);
    }
    this._noise(this.sfxBus, t, 0.85, 0.24, 'lowpass', 1000);
  };

  BrickAudio.prototype.laser = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 1800, t, 0.09, 0.06, 420);
    this._tone(this.sfxBus, 'square', 900, t, 0.07, 0.03, 300);
  };

  BrickAudio.prototype.powerup = function (type) {
    var t = this._now(); if (t < 0) return;
    var seqs = {
      multi: [523.25, 659.25, 783.99, 1046.5],
      wide: [392, 523.25, 659.25],
      laser: [659.25, 880, 1174.66, 1568],
      fire: [440, 554.37, 659.25, 880],
      slow: [880, 659.25, 523.25]
    };
    var notes = seqs[type] || seqs.multi;
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.055, 0.18, 0.14);
      this._tone(this.sfxBus, 'square', notes[i] / 2, t + i * 0.055, 0.1, 0.04);
    }
  };

  BrickAudio.prototype.comboUp = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 880, t, 0.05, 0.05);
    this._tone(this.sfxBus, 'square', 1318.5, t + 0.05, 0.09, 0.05);
  };

  BrickAudio.prototype.lifeLost = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 392, 293.66, 196];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.1, 0.2, 0.14, notes[i] * 0.7);
    }
    this._noise(this.sfxBus, t, 0.4, 0.1, 'lowpass', 700);
  };

  BrickAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5, 1568];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.075, 0.24, 0.15);
      this._tone(this.sfxBus, 'square', notes[i] / 2, t + i * 0.075, 0.14, 0.05);
    }
    this._noise(this.sfxBus, t + 0.3, 0.5, 0.08, 'highpass', 3000);
  };

  BrickAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 523.25, 392, 329.63, 261.63, 196];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.12, 0.32, 0.13);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.12, 0.34, 0.12);
    }
    this._noise(this.sfxBus, t, 0.7, 0.2, 'lowpass', 650);
  };

  global.BrickAudio = BrickAudio;
})(typeof window !== 'undefined' ? window : this);
