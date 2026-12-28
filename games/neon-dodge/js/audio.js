/* NEON DODGE — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar synth loop: Em – C – G – D (MIDI numbers). Original pattern.
  var CHORDS = [
    [52, 55, 59, 64], // Em
    [48, 52, 55, 60], // C
    [55, 59, 62, 67], // G
    [50, 54, 57, 62]  // D
  ];
  var BASS_ROOT = [40, 36, 43, 38];
  var ARP_PATTERN = [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 1, 2, 3, 2];
  var BASS_PATTERN = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
  var KICK_STEPS = [0, 4, 8, 12, 14];
  var HAT_STEPS = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function DodgeAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = false;
    this.musicOn = false;
    this.bpm = 128;
    this._timer = null;
    this._step = 0;
    this._nextTime = 0;
    this._noiseBuf = null;
    this._lastGraze = 0;
  }

  DodgeAudio.prototype.init = function () {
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
      this.musicBus.gain.value = 0.4;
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

  DodgeAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  DodgeAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  DodgeAudio.prototype.setIntensity = function (t) {
    // The synth loop speeds up as the run gets hotter (cap at +30 bpm).
    this.bpm = 128 + Math.min(30, Math.max(0, Math.floor(t * 0.5)));
  };

  /* ---------- voices ---------- */

  DodgeAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  DodgeAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q) {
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

  DodgeAudio.prototype.startMusic = function () {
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

  DodgeAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  DodgeAudio.prototype._schedule = function () {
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

  DodgeAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // bright 16th arpeggio
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.5, 0.034);
    if (s % 4 === 1) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.3, 0.026);

    // driving bass pulse
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (s % 8 === 3 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.8, 0.12);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.8, 0.14);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 160, t, 0.14, 0.42, 46);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s === 6 || s === 14);
      this._noise(bus, t, open ? 0.07 : 0.028, open ? 0.055 : 0.03, 'highpass', 8200);
    }
    if (s === 4 || s === 12) this._noise(bus, t, 0.09, 0.095, 'bandpass', 2000, 0.9);

    // pad on each bar start
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midi(chord[i] + 12);
        var dur = stepDur * 16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.024, t + 0.22);
        g.gain.setValueAtTime(0.024, t + dur - 0.28);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- sound effects ---------- */

  DodgeAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  DodgeAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 760, t, 0.045, 0.06);
  };

  DodgeAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [392, 523.25, 659.25, 880];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.055, 0.18, 0.11, notes[i] * 1.1);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.055, 0.12, 0.06);
    }
    this._noise(this.sfxBus, t, 0.3, 0.08, 'highpass', 2600);
  };

  // Graze spark: pitch rises with the combo (capped).
  DodgeAudio.prototype.graze = function (combo) {
    var t = this._now(); if (t < 0) return;
    // throttle dense graze bursts so a wall of grazes stays crisp, not harsh
    if (t - this._lastGraze < 0.028) return;
    this._lastGraze = t;
    var step = Math.min(28, Math.max(0, (combo || 1) - 1));
    var f = 660 * Math.pow(2, step / 24);
    this._tone(this.sfxBus, 'triangle', f, t, 0.055, 0.075, f * 1.35);
    this._tone(this.sfxBus, 'square', f * 1.5, t, 0.035, 0.028, f * 1.2);
    this._noise(this.sfxBus, t, 0.03, 0.035, 'highpass', 6500);
  };

  DodgeAudio.prototype.unlock = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 523.25, t, 0.08, 0.055);
    this._tone(this.sfxBus, 'square', 783.99, t + 0.08, 0.12, 0.055);
  };

  DodgeAudio.prototype.ring = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sine', 300, t, 0.16, 0.07, 150);
    this._noise(this.sfxBus, t, 0.09, 0.04, 'bandpass', 1200, 1.1);
  };

  DodgeAudio.prototype.laserWarn = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 1180, t, 0.06, 0.045, 1400);
    this._tone(this.sfxBus, 'square', 1180, t + 0.16, 0.06, 0.045, 1400);
  };

  DodgeAudio.prototype.laserFire = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.2, 0.11, 'lowpass', 2600);
    this._tone(this.sfxBus, 'sawtooth', 220, t, 0.2, 0.085, 90);
    this._tone(this.sfxBus, 'square', 900, t, 0.08, 0.045, 300);
  };

  DodgeAudio.prototype.tier = function (level) {
    var t = this._now(); if (t < 0) return;
    var seqs = {
      1: [523.25, 659.25, 783.99],
      2: [587.33, 739.99, 880, 1174.66],
      3: [659.25, 830.61, 987.77, 1318.5, 1568]
    };
    var notes = seqs[level] || seqs[1];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.07, 0.26, 0.13);
      this._tone(this.sfxBus, 'square', notes[i] / 2, t + i * 0.07, 0.14, 0.045);
    }
    this._noise(this.sfxBus, t + 0.1, 0.45, 0.07, 'highpass', 3200);
  };

  // Fever burst: rising sweep + sub drop + sparkle cascade.
  DodgeAudio.prototype.fever = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.55, 0.24, 'lowpass', 1500);
    this._tone(this.sfxBus, 'sawtooth', 110, t, 0.5, 0.2, 40);
    this._tone(this.sfxBus, 'sine', 80, t, 0.45, 0.2, 32);
    for (var i = 0; i < 8; i++) {
      var f = 440 * Math.pow(2, i / 6);
      this._tone(this.sfxBus, 'triangle', f, t + 0.02 + i * 0.045, 0.2, 0.085, f * 1.3);
      this._tone(this.sfxBus, 'square', f * 2, t + 0.02 + i * 0.045, 0.1, 0.032);
    }
    this._noise(this.sfxBus, t + 0.12, 0.5, 0.08, 'highpass', 5200);
  };

  DodgeAudio.prototype.hit = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.42, 0.26, 'lowpass', 1200);
    this._tone(this.sfxBus, 'sawtooth', 320, t, 0.4, 0.18, 55);
    this._tone(this.sfxBus, 'square', 160, t, 0.32, 0.12, 40);
  };

  DodgeAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.08 + i * 0.11, 0.3, 0.11);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.08 + i * 0.11, 0.32, 0.1);
    }
    this._noise(this.sfxBus, t, 0.7, 0.16, 'lowpass', 600);
  };

  DodgeAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.11);
    }
  };

  global.DodgeAudio = DodgeAudio;
})(typeof window !== 'undefined' ? window : this);
