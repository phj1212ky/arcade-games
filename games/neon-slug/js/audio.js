/* NEON SLUG — procedural audio (Web Audio API).
   Every sound effect and the synth background loop are generated at runtime:
   no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // 4-bar synth loop: Dm – Bb – F – C (MIDI numbers). Original driving arcade pattern.
  var CHORDS = [
    [50, 53, 57, 62], // Dm
    [46, 50, 53, 58], // Bb
    [41, 45, 48, 53], // F
    [48, 52, 55, 60]  // C
  ];
  var BASS_ROOT = [38, 34, 29, 36];
  var ARP_PATTERN = [0, 2, 1, 3, 2, 3, 1, 2, 0, 2, 3, 1, 2, 1, 0, 3];
  var BASS_PATTERN = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1];
  var KICK_STEPS = [0, 3, 4, 8, 10, 12];
  var HAT_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  var SNARE_STEPS = [4, 12];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function SlugAudio() {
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

  SlugAudio.prototype.init = function () {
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
      this.musicBus.gain.value = 0.32;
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

  SlugAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  SlugAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  SlugAudio.prototype.setIntensity = function (t) {
    var k = Math.max(0, Math.min(1, t || 0));
    this.bpm = 126 + Math.round(k * 34);
  };

  /* ---------- voices ---------- */

  SlugAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  SlugAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q, freqTo) {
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

  SlugAudio.prototype.startMusic = function () {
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

  SlugAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  SlugAudio.prototype._schedule = function () {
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

  SlugAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // bright 16th arpeggio (square) + octave echo (triangle)
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.4, 0.026);
    if (s % 4 === 1) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.2, 0.02);

    // driving bass pulse (saw + sine sub)
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (s % 8 === 5 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.7, 0.095);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.7, 0.125);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 160, t, 0.13, 0.36, 42);
    if (SNARE_STEPS.indexOf(s) >= 0) this._noise(bus, t, 0.1, 0.075, 'bandpass', 1900, 0.9);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s === 6 || s === 14);
      this._noise(bus, t, open ? 0.06 : 0.024, open ? 0.042 : 0.024, 'highpass', 8600);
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
        g.gain.linearRampToValueAtTime(0.02, t + 0.2);
        g.gain.setValueAtTime(0.02, t + dur - 0.26);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- sound effects ---------- */

  SlugAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  // Throttled play: keeps rapid-fire sounds crisp instead of stacking 20 oscillators.
  SlugAudio.prototype._gate = function (name, gapMs) {
    var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (this._last[name] && now - this._last[name] < gapMs) return false;
    this._last[name] = now;
    return true;
  };

  SlugAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 760, t, 0.045, 0.06);
  };

  SlugAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [392, 523.25, 659.25, 880];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.055, 0.18, 0.11, notes[i] * 1.1);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.055, 0.12, 0.06);
    }
    this._noise(this.sfxBus, t, 0.3, 0.08, 'highpass', 2600);
  };

  SlugAudio.prototype.jump = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 240, t, 0.12, 0.07, 520);
  };

  SlugAudio.prototype.djump = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 420, t, 0.14, 0.08, 900);
    this._noise(this.sfxBus, t, 0.08, 0.04, 'highpass', 4200);
  };

  SlugAudio.prototype.land = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.06, 0.05, 'lowpass', 420);
  };

  SlugAudio.prototype.shootBlaster = function () {
    if (!this._gate('sb', 48)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 980 + Math.random() * 90, t, 0.07, 0.055, 320);
    this._tone(this.sfxBus, 'triangle', 1960, t, 0.04, 0.025, 700);
  };

  SlugAudio.prototype.shootH = function () {
    if (!this._gate('sh', 42)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 760 + Math.random() * 120, t, 0.045, 0.05, 240);
    this._noise(this.sfxBus, t, 0.035, 0.045, 'highpass', 2800);
  };

  SlugAudio.prototype.shootS = function () {
    if (!this._gate('ss', 55)) return;
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.2, 0.19, 'lowpass', 3200, 0.7, 320);
    this._tone(this.sfxBus, 'sawtooth', 180, t, 0.16, 0.11, 60);
  };

  SlugAudio.prototype.shootL = function () {
    if (!this._gate('sl', 50)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 1900 + Math.random() * 200, t, 0.12, 0.05, 380);
    this._tone(this.sfxBus, 'sine', 950, t, 0.1, 0.04, 190);
  };

  SlugAudio.prototype.grenade = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.16, 0.07, 'bandpass', 1400, 0.8, 4200);
    this._tone(this.sfxBus, 'triangle', 520, t, 0.14, 0.06, 240);
  };

  SlugAudio.prototype.explosion = function () {
    if (!this._gate('ex', 60)) return;
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.5, 0.3, 'lowpass', 1800, 0.8, 70);
    this._tone(this.sfxBus, 'sine', 130, t, 0.42, 0.24, 34);
    this._tone(this.sfxBus, 'sawtooth', 190, t, 0.2, 0.08, 50);
  };

  SlugAudio.prototype.barrel = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.42, 0.26, 'lowpass', 2400, 0.8, 90);
    this._tone(this.sfxBus, 'square', 240, t, 0.3, 0.13, 44);
  };

  SlugAudio.prototype.hit = function () {
    if (!this._gate('hit', 34)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 300 + Math.random() * 80, t, 0.04, 0.04, 140);
  };

  SlugAudio.prototype.enemyDie = function () {
    if (!this._gate('die', 36)) return;
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.22, 0.14, 'bandpass', 1600, 0.9, 300);
    this._tone(this.sfxBus, 'sawtooth', 420, t, 0.2, 0.085, 60);
  };

  SlugAudio.prototype.shieldBlock = function () {
    if (!this._gate('shb', 40)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 1300 + Math.random() * 200, t, 0.05, 0.045, 900);
    this._noise(this.sfxBus, t, 0.05, 0.05, 'highpass', 5000);
  };

  SlugAudio.prototype.shieldBreak = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.22, 0.18, 'highpass', 2200, 0.7, 600);
    this._tone(this.sfxBus, 'square', 700, t, 0.2, 0.07, 180);
  };

  SlugAudio.prototype.rocket = function () {
    if (!this._gate('rk', 60)) return;
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.3, 0.11, 'bandpass', 800, 0.7, 2600);
    this._tone(this.sfxBus, 'sawtooth', 200, t, 0.26, 0.07, 460);
  };

  SlugAudio.prototype.playerHit = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'sawtooth', 320, t, 0.3, 0.2, 50);
    this._noise(this.sfxBus, t, 0.25, 0.2, 'lowpass', 1400, 0.8, 160);
  };

  SlugAudio.prototype.playerDie = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.55, 0.26, 'lowpass', 1400, 0.8, 90);
    this._tone(this.sfxBus, 'sawtooth', 440, t, 0.5, 0.17, 46);
    this._tone(this.sfxBus, 'square', 220, t + 0.05, 0.45, 0.1, 40);
  };

  SlugAudio.prototype.pickup = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'triangle', 660, t, 0.08, 0.09);
    this._tone(this.sfxBus, 'triangle', 990, t + 0.06, 0.12, 0.09);
  };

  SlugAudio.prototype.weapon = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.045, 0.14, 0.07);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.045, 0.1, 0.035);
    }
  };

  SlugAudio.prototype.deny = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 190, t, 0.1, 0.06, 120);
  };

  SlugAudio.prototype.bossWarn = function () {
    var t = this._now(); if (t < 0) return;
    for (var i = 0; i < 4; i++) {
      this._tone(this.sfxBus, 'sawtooth', 330, t + i * 0.3, 0.16, 0.1, 560);
      this._tone(this.sfxBus, 'square', 165, t + i * 0.3, 0.16, 0.07, 280);
    }
  };

  SlugAudio.prototype.bossHit = function () {
    if (!this._gate('bh', 40)) return;
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 150 + Math.random() * 40, t, 0.06, 0.06, 80);
  };

  SlugAudio.prototype.bossDie = function () {
    var t = this._now(); if (t < 0) return;
    for (var i = 0; i < 5; i++) {
      this._noise(this.sfxBus, t + i * 0.18, 0.45, 0.26, 'lowpass', 2000 - i * 220, 0.8, 70);
      this._tone(this.sfxBus, 'sine', 130 - i * 12, t + i * 0.18, 0.4, 0.22, 32);
    }
    this._tone(this.sfxBus, 'sawtooth', 300, t, 1.1, 0.11, 30);
  };

  SlugAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.09, 0.24, 0.09);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.09, 0.26, 0.09);
    }
    this._noise(this.sfxBus, t + 0.5, 0.5, 0.06, 'highpass', 6000);
  };

  SlugAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.08 + i * 0.12, 0.32, 0.11);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.08 + i * 0.12, 0.34, 0.1);
    }
    this._noise(this.sfxBus, t, 0.8, 0.15, 'lowpass', 600, 0.7, 120);
  };

  SlugAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.11);
    }
  };

  global.SlugAudio = SlugAudio;
})(typeof window !== 'undefined' ? window : this);
