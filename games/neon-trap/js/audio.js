/* NEON BUBBLE TRAP — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar synth loop: Dm – Bb – F – C (MIDI numbers). Original bouncy arcade bubble groove.
  var CHORDS = [
    [50, 53, 57, 62], // Dm
    [46, 50, 53, 58], // Bb
    [41, 45, 48, 53], // F
    [48, 52, 55, 60]  // C
  ];
  var BASS_ROOT = [38, 34, 29, 36];
  var ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 1, 2, 3, 2];
  var BASS_PATTERN = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1];
  var KICK_STEPS = [0, 3, 8, 11, 14];
  var HAT_STEPS = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15];
  var SNARE_STEPS = [4, 12];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function TrapAudio() {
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
    this._last = {};
  }

  TrapAudio.prototype.init = function () {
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

  TrapAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  TrapAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  TrapAudio.prototype.setIntensity = function (stage) {
    var k = Math.max(0, Math.min(1, ((stage || 1) - 1) / 6));
    this.bpm = 132 + Math.round(k * 40);
  };

  /* ---------- voices ---------- */

  TrapAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  TrapAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q, freqTo) {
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

  TrapAudio.prototype.startMusic = function () {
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

  TrapAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  TrapAudio.prototype._schedule = function () {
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

  TrapAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // bouncy 16th arpeggio (triangle + square octave sparkle)
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.25, 0.022);
    this._tone(bus, 'triangle', midi(arpNote + (s % 4 === 3 ? 12 : 0)), t, stepDur * 1.5, 0.04);

    // bass pulse (saw + sine sub)
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (s % 8 === 6 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.7, 0.085);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.7, 0.12);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 165, t, 0.12, 0.32, 44);
    if (SNARE_STEPS.indexOf(s) >= 0) this._noise(bus, t, 0.1, 0.065, 'bandpass', 2000, 0.9);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s === 6 || s === 14);
      this._noise(bus, t, open ? 0.055 : 0.02, open ? 0.036 : 0.02, 'highpass', 8600);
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
        g.gain.linearRampToValueAtTime(0.016, t + 0.2);
        g.gain.setValueAtTime(0.016, t + dur - 0.26);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- sound effects ---------- */

  TrapAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  TrapAudio.prototype._gate = function (name, gapMs) {
    var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (this._last[name] && now - this._last[name] < gapMs) return false;
    this._last[name] = now;
    return true;
  };

  TrapAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 820, t, 0.045, 0.055);
  };

  TrapAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [392, 523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.055, 0.16, 0.085, notes[i] * 1.05);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.055, 0.12, 0.05);
    }
    this._noise(this.sfxBus, t, 0.26, 0.06, 'highpass', 2800);
  };

  TrapAudio.prototype.jump = function () {
    if (!this._gate('jump', 60)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 300, t, 0.12, 0.055, 640);
  };

  TrapAudio.prototype.shoot = function () {
    if (!this._gate('shoot', 45)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 880, t, 0.09, 0.075, 480);
    this._tone(this.sfxBus, 'square', 1320, t, 0.05, 0.03, 760);
  };

  // bubble shot wrapped an enemy one layer
  TrapAudio.prototype.wrap = function () {
    if (!this._gate('wrap', 40)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 520, t, 0.07, 0.06, 780);
    this._tone(this.sfxBus, 'sine', 1040, t, 0.08, 0.05);
  };

  // enemy fully encased in a glowing bubble
  TrapAudio.prototype.capture = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [587.33, 783.99, 987.77, 1174.66];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.04, 0.14, 0.085);
      this._tone(this.sfxBus, 'square', notes[i] * 2, t + i * 0.04, 0.06, 0.024);
    }
    this._noise(this.sfxBus, t, 0.14, 0.03, 'highpass', 5600);
  };

  // bubble pop — chain height raises the pitch and adds sparkle
  TrapAudio.prototype.pop = function (chain) {
    var t = this._now(); if (t < 0) return;
    var c = Math.max(1, Math.min(10, chain || 1));
    var base = 420 + c * 70;
    this._tone(this.sfxBus, 'square', base, t, 0.1, 0.1, base * 2.4);
    this._tone(this.sfxBus, 'triangle', base * 1.5, t + 0.015, 0.14, 0.075, base * 2.9);
    this._noise(this.sfxBus, t, 0.13, 0.085, 'bandpass', 2400 + c * 180, 0.9);
    if (c >= 3) this._tone(this.sfxBus, 'sine', base * 3, t + 0.04, 0.16, 0.045);
  };

  // burst shockwave killed a robot
  TrapAudio.prototype.blast = function (chain) {
    if (!this._gate('blast', 35)) return;
    var t = this._now(); if (t < 0) return;
    var c = Math.max(1, Math.min(10, chain || 1));
    this._tone(this.sfxBus, 'sawtooth', 220 + c * 25, t, 0.12, 0.075, 90);
    this._noise(this.sfxBus, t, 0.07, 0.045, 'lowpass', 1800, 0.8, 300);
  };

  TrapAudio.prototype.roll = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 340, t, 0.18, 0.09, 760);
    this._noise(this.sfxBus, t, 0.16, 0.04, 'bandpass', 1500, 1.2, 3000);
  };

  TrapAudio.prototype.bounce = function () {
    if (!this._gate('bounce', 60)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 260, t, 0.07, 0.055, 180);
  };

  TrapAudio.prototype.release = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 620, t, 0.2, 0.065, 190);
    this._noise(this.sfxBus, t, 0.12, 0.045, 'bandpass', 900, 1);
  };

  TrapAudio.prototype.item = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 880, 1174.66, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.05, 0.12, 0.07);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.05, 0.14, 0.07);
    }
  };

  TrapAudio.prototype.buff = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 880, t, 0.1, 0.08, 1760);
    this._tone(this.sfxBus, 'square', 1320, t + 0.05, 0.12, 0.05, 1980);
  };

  TrapAudio.prototype.enemyShot = function () {
    if (!this._gate('eshot', 70)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 420, t, 0.12, 0.05, 150);
    this._noise(this.sfxBus, t, 0.05, 0.025, 'bandpass', 1300, 1.2);
  };

  TrapAudio.prototype.playerHit = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 320, t, 0.3, 0.18, 48);
    this._noise(this.sfxBus, t, 0.24, 0.17, 'lowpass', 1500, 0.8, 150);
  };

  TrapAudio.prototype.shieldBreak = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 1400, t, 0.18, 0.1, 300);
    this._noise(this.sfxBus, t, 0.2, 0.09, 'highpass', 3600, 0.8, 800);
  };

  TrapAudio.prototype.playerDie = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.5, 0.2, 'lowpass', 1300, 0.8, 90);
    this._tone(this.sfxBus, 'sawtooth', 400, t, 0.46, 0.14, 44);
  };

  TrapAudio.prototype.phantom = function () {
    var t = this._now(); if (t < 0) return;
    for (var i = 0; i < 2; i++) {
      this._tone(this.sfxBus, 'sawtooth', 660, t + i * 0.22, 0.24, 0.1, 330);
      this._tone(this.sfxBus, 'square', 330, t + i * 0.22, 0.22, 0.05, 165);
    }
    this._noise(this.sfxBus, t, 0.45, 0.08, 'bandpass', 600, 2, 240);
  };

  TrapAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1568];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.085, 0.22, 0.08);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.085, 0.24, 0.085);
    }
    this._noise(this.sfxBus, t + 0.55, 0.5, 0.05, 'highpass', 6200);
  };

  TrapAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 220, 164.81];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.06 + i * 0.13, 0.32, 0.095);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.06 + i * 0.13, 0.34, 0.09);
    }
    this._noise(this.sfxBus, t, 0.8, 0.12, 'lowpass', 600, 0.7, 120);
  };

  TrapAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.22, 0.1);
    }
  };

  TrapAudio.prototype.tick = function () {
    if (!this._gate('tick', 400)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 1200, t, 0.035, 0.035);
  };

  global.TrapAudio = TrapAudio;
})(typeof window !== 'undefined' ? window : this);
