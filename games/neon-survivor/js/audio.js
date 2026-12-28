/* NEON SURVIVOR — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, no samples, no third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar progression (Dm – Bb – F – C) in MIDI numbers.
  var CHORDS = [
    [50, 53, 57, 62, 65], // Dm
    [46, 50, 53, 58, 62], // Bb
    [53, 57, 60, 65, 69], // F
    [48, 52, 55, 60, 64]  // C
  ];
  var BASS_ROOT = [38, 34, 41, 36]; // D2, Bb1, F2, C2
  var ARP_PATTERN = [0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 4, 3, 2, 1];
  var BASS_PATTERN = [1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 2, 1]; // 1 = root, 2 = octave, 0 = rest
  var KICK_STEPS = [0, 3, 4, 8, 11, 12];
  var SNARE_STEPS = [4, 12];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function NeonAudio() {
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
  }

  NeonAudio.prototype.init = function () {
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
      this.musicBus.gain.value = 0.46;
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

  NeonAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  NeonAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); } catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  NeonAudio.prototype.setEnergy = function (v) {
    v = Math.max(0, Math.min(1, v || 0));
    this.bpm = 118 + v * 26;
    if (this.musicBus && this.ctx) {
      try { this.musicBus.gain.setTargetAtTime(0.44 + v * 0.1, this.ctx.currentTime, 0.2); } catch (e) { /* ignore */ }
    }
  };

  /* ---------- voices ---------- */

  NeonAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  NeonAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q) {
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

  NeonAudio.prototype.startMusic = function () {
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

  NeonAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  NeonAudio.prototype._schedule = function () {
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

  NeonAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // arpeggio (16th notes, plucky square)
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.7, 0.04);
    if (s % 4 === 2) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.2, 0.028);

    // bass pulse
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (BASS_PATTERN[s] === 2 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.9, 0.15);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.9, 0.15);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 150, t, 0.16, 0.46, 44);
    if (SNARE_STEPS.indexOf(s) >= 0) {
      this._noise(bus, t, 0.13, 0.18, 'bandpass', 1900, 0.8);
      this._tone(bus, 'triangle', 190, t, 0.09, 0.1, 120);
    }
    if (s % 2 === 1) this._noise(bus, t, 0.035, 0.06, 'highpass', 7500);
    else if (s % 4 === 2) this._noise(bus, t, 0.025, 0.035, 'highpass', 8000);

    // soft pad on bar start
    if (s === 0) {
      [0, 1, 2].forEach(function (k) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midi(chord[k] + 12);
        var dur = stepDur * 16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.03, t + 0.25);
        g.gain.setValueAtTime(0.03, t + dur - 0.3);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      });
    }
  };

  /* ---------- sound effects ---------- */

  NeonAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  NeonAudio.prototype.shoot = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 880, t, 0.05, 0.05, 420);
  };

  NeonAudio.prototype.hit = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.05, 0.07, 'bandpass', 2600, 1.1);
    this._tone(this.sfxBus, 'triangle', 520, t, 0.05, 0.05, 300);
  };

  NeonAudio.prototype.kill = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.09, 0.1, 'lowpass', 1400);
    this._tone(this.sfxBus, 'square', 340, t, 0.09, 0.07, 110);
  };

  NeonAudio.prototype.pickup = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 980, t, 0.05, 0.07, 1320);
  };

  NeonAudio.prototype.coin = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 988, t, 0.055, 0.08);
    this._tone(this.sfxBus, 'square', 1319, t + 0.05, 0.14, 0.09);
  };

  NeonAudio.prototype.heal = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 523.25, t, 0.12, 0.14);
    this._tone(this.sfxBus, 'triangle', 659.25, t + 0.08, 0.12, 0.14);
    this._tone(this.sfxBus, 'triangle', 783.99, t + 0.16, 0.18, 0.14);
  };

  NeonAudio.prototype.levelup = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.055, 0.18, 0.14);
      this._tone(this.sfxBus, 'square', notes[i] / 2, t + i * 0.055, 0.12, 0.045);
    }
  };

  NeonAudio.prototype.select = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 784, t, 0.09, 0.14);
    this._tone(this.sfxBus, 'triangle', 1175, t + 0.07, 0.14, 0.14);
  };

  NeonAudio.prototype.hurt = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.2, 0.28, 'lowpass', 900);
    this._tone(this.sfxBus, 'sawtooth', 300, t, 0.24, 0.18, 70);
  };

  NeonAudio.prototype.die = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 523.25, 392, 329.63, 261.63];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.11, 0.3, 0.13);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.11, 0.32, 0.12);
    }
    this._noise(this.sfxBus, t, 0.6, 0.22, 'lowpass', 700);
  };

  NeonAudio.prototype.boss = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 110, t, 0.5, 0.22, 55);
    this._tone(this.sfxBus, 'square', 220, t + 0.05, 0.4, 0.09, 110);
    this._noise(this.sfxBus, t, 0.5, 0.16, 'bandpass', 500, 0.9);
  };

  NeonAudio.prototype.thunder = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 1400, t, 0.12, 0.07, 220);
    this._noise(this.sfxBus, t, 0.16, 0.12, 'highpass', 3200);
  };

  NeonAudio.prototype.beam = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 1800, t, 0.24, 0.12, 260);
    this._tone(this.sfxBus, 'square', 900, t, 0.2, 0.06, 180);
    this._noise(this.sfxBus, t, 0.22, 0.12, 'bandpass', 2400, 0.8);
  };

  NeonAudio.prototype.nova = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sine', 220, t, 0.34, 0.24, 60);
    this._noise(this.sfxBus, t, 0.3, 0.16, 'lowpass', 1100);
  };

  NeonAudio.prototype.revive = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.06, 0.22, 0.14);
    this._noise(this.sfxBus, t, 0.5, 0.14, 'highpass', 2600);
  };

  NeonAudio.prototype.buy = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 660, t, 0.1, 0.15);
    this._tone(this.sfxBus, 'triangle', 990, t + 0.09, 0.18, 0.15);
  };

  NeonAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 720, t, 0.045, 0.06);
  };

  global.NeonAudio = NeonAudio;
})(typeof window !== 'undefined' ? window : this);
