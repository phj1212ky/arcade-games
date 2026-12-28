/* NEON SNAKE DX — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar synth loop: Am – F – C – G (MIDI numbers). Original pattern.
  var CHORDS = [
    [57, 60, 64, 69], // Am
    [53, 57, 60, 65], // F
    [48, 52, 55, 60], // C
    [55, 59, 62, 67]  // G
  ];
  var BASS_ROOT = [45, 41, 36, 43];
  var ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 3, 1, 3, 2, 1, 2];
  var BASS_PATTERN = [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
  var KICK_STEPS = [0, 4, 8, 12, 14];
  var HAT_STEPS = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function SnakeAudio() {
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
    this._lastEat = 0;
    this._lastText = 0;
  }

  SnakeAudio.prototype.init = function () {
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

  SnakeAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  SnakeAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  SnakeAudio.prototype.setIntensity = function (t) {
    // 0..1 → the synth loop speeds up as the arena heats up (cap at +28 bpm).
    var k = Math.max(0, Math.min(1, t || 0));
    this.bpm = 122 + Math.round(k * 28);
  };

  /* ---------- voices ---------- */

  SnakeAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  SnakeAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q) {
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

  SnakeAudio.prototype.startMusic = function () {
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

  SnakeAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  SnakeAudio.prototype._schedule = function () {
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

  SnakeAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // bright 16th arpeggio
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.5, 0.032);
    if (s % 4 === 2) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.3, 0.024);

    // driving bass pulse
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (s % 8 === 3 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.8, 0.115);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.8, 0.135);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 155, t, 0.14, 0.4, 44);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s === 6 || s === 14);
      this._noise(bus, t, open ? 0.07 : 0.028, open ? 0.05 : 0.028, 'highpass', 8200);
    }
    if (s === 4 || s === 12) this._noise(bus, t, 0.09, 0.085, 'bandpass', 1900, 0.9);

    // pad on each bar start
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midi(chord[i] + 12);
        var dur = stepDur * 16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.022, t + 0.22);
        g.gain.setValueAtTime(0.022, t + dur - 0.28);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- sound effects ---------- */

  SnakeAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  SnakeAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 760, t, 0.045, 0.06);
  };

  SnakeAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [392, 523.25, 659.25, 880];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.055, 0.18, 0.11, notes[i] * 1.1);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.055, 0.12, 0.06);
    }
    this._noise(this.sfxBus, t, 0.3, 0.08, 'highpass', 2600);
  };

  // Eat blip: pitch climbs with the chain, throttled so an orb burst stays crisp.
  SnakeAudio.prototype.eat = function (chain) {
    var t = this._now(); if (t < 0) return;
    if (t - this._lastEat < 0.032) return;
    this._lastEat = t;
    var step = Math.min(22, Math.max(0, (chain || 1) - 1));
    var f = 520 * Math.pow(2, step / 22);
    this._tone(this.sfxBus, 'triangle', f, t, 0.06, 0.085, f * 1.4);
    this._tone(this.sfxBus, 'square', f * 1.5, t, 0.035, 0.03, f * 1.2);
  };

  SnakeAudio.prototype.gold = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 830.61, 987.77, 1318.5, 1661.2];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.05, 0.22, 0.11);
      this._tone(this.sfxBus, 'square', notes[i] / 2, t + i * 0.05, 0.1, 0.035);
    }
    this._noise(this.sfxBus, t, 0.3, 0.06, 'highpass', 5200);
  };

  SnakeAudio.prototype.goldSpawn = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 880, t, 0.16, 0.07, 1320);
    this._tone(this.sfxBus, 'triangle', 1320, t + 0.12, 0.2, 0.07, 1760);
  };

  SnakeAudio.prototype.kill = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.42, 0.22, 'lowpass', 1700);
    this._tone(this.sfxBus, 'sawtooth', 260, t, 0.38, 0.17, 50);
    this._tone(this.sfxBus, 'sine', 90, t, 0.42, 0.2, 36);
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + 0.06 + i * 0.05, 0.16, 0.07);
    }
  };

  SnakeAudio.prototype.boost = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.16, 0.07, 'bandpass', 2400, 0.8);
    this._tone(this.sfxBus, 'sawtooth', 180, t, 0.16, 0.06, 420);
  };

  SnakeAudio.prototype.rankUp = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 783.99, t, 0.14, 0.08);
    this._tone(this.sfxBus, 'triangle', 1046.5, t + 0.09, 0.2, 0.09);
  };

  SnakeAudio.prototype.death = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.5, 0.26, 'lowpass', 1200);
    this._tone(this.sfxBus, 'sawtooth', 320, t, 0.45, 0.18, 55);
    this._tone(this.sfxBus, 'square', 160, t, 0.36, 0.12, 40);
  };

  SnakeAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.1 + i * 0.11, 0.3, 0.11);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.1 + i * 0.11, 0.32, 0.1);
    }
    this._noise(this.sfxBus, t, 0.7, 0.16, 'lowpass', 600);
  };

  SnakeAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.11);
    }
  };

  global.SnakeAudio = SnakeAudio;
})(typeof window !== 'undefined' ? window : this);
