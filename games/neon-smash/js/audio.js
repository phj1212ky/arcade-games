/* NEON SMASH — procedural audio (Web Audio API).
   Every sound effect (paddle hits, FIRE SMASH blast, curve whoosh, wall / bumper
   clicks, speed-ring chime, goal arpeggio, concede buzz, round-cleared fanfare,
   game-over fall, UI ticks) is synthesized at runtime: no audio files, samples,
   melodies or third-party sounds — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  function SmashAudio() {
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.muted = false;
    this._noiseBuf = null;
  }

  SmashAudio.prototype.init = function () {
    if (this.ctx || !AC) return this.ctx;
    try {
      var ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.85;

      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      this.master.connect(comp);
      comp.connect(ctx.destination);

      this.sfx = ctx.createGain();
      this.sfx.gain.value = 0.94;
      this.sfx.connect(this.master);

      var len = Math.floor(ctx.sampleRate * 0.7);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  };

  SmashAudio.prototype.unlock = function () {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  SmashAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.85; }
    }
  };

  SmashAudio.prototype._midi = function (n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  };

  /* ---------- primitives ---------- */

  SmashAudio.prototype._tone = function (type, freq, t0, dur, vol, toFreq) {
    var ctx = this.ctx;
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.sfx);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch (e) { /* ignore */ }
  };

  SmashAudio.prototype._noise = function (t0, dur, vol, f0, f1, q, type) {
    var ctx = this.ctx;
    if (!ctx || !this._noiseBuf) return;
    try {
      var src = ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      var flt = ctx.createBiquadFilter();
      flt.type = type || 'bandpass';
      flt.frequency.setValueAtTime(Math.max(30, f0), t0);
      if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      flt.Q.value = q == null ? 0.9 : q;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfx);
      src.start(t0);
      src.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  };

  /* ---------- game voices ---------- */

  // Normal paddle hit: crisp pong blip, a touch higher when the puck is faster.
  SmashAudio.prototype.hit = function (speed, who) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.003;
    var k = Math.max(0, Math.min(1, ((speed || 600) - 500) / 600));
    var base = (who === 'ai' ? 250 : 400) + k * 140;
    this._tone('triangle', base, t0, 0.11, 0.5, base * 0.62);
    this._tone('square', base * 2, t0, 0.05, 0.12);
    this._noise(t0, 0.045, 0.16, 2200 + k * 1800, 900, 1.0, 'bandpass');
  };

  // FIRE SMASH: noise blast + falling saw + sub boom.
  SmashAudio.prototype.smash = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._noise(t0, 0.3, 0.42, 5200, 600, 0.8, 'bandpass');
    this._tone('sawtooth', 880, t0, 0.28, 0.3, 110);
    this._tone('square', 440, t0 + 0.01, 0.16, 0.16, 90);
    this._tone('sine', 120, t0, 0.34, 0.55, 42);
    this._tone('triangle', 1320, t0, 0.12, 0.16, 1980);
  };

  // AI smash counter: same family, heavier and lower.
  SmashAudio.prototype.aiSmash = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._noise(t0, 0.24, 0.3, 3000, 400, 0.8, 'bandpass');
    this._tone('sawtooth', 520, t0, 0.26, 0.24, 80);
    this._tone('sine', 96, t0, 0.3, 0.46, 38);
  };

  // Curve spin: quick rising wobble.
  SmashAudio.prototype.curve = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._tone('sine', 520, t0, 0.26, 0.3, 1120);
    this._tone('sine', 560, t0 + 0.03, 0.24, 0.16, 1260);
    this._noise(t0, 0.2, 0.12, 1400, 3600, 2.4, 'bandpass');
  };

  SmashAudio.prototype.wall = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.002;
    this._tone('triangle', 190, t0, 0.06, 0.2, 130);
    this._noise(t0, 0.03, 0.08, 900, 500, 0.9, 'bandpass');
  };

  SmashAudio.prototype.bumper = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.002;
    this._tone('triangle', 760, t0, 0.12, 0.28, 520);
    this._tone('sine', 1520, t0, 0.07, 0.12);
  };

  SmashAudio.prototype.ring = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    var seq = [84, 88, 91, 96];
    for (var i = 0; i < seq.length; i++) {
      this._tone('sine', this._midi(seq[i]), t0 + i * 0.045, 0.22, 0.22 - i * 0.025);
    }
    this._noise(t0, 0.18, 0.1, 2600, 7000, 2.0, 'bandpass');
  };

  SmashAudio.prototype.spawn = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._tone('square', 330, t0, 0.09, 0.14, 660);
    this._tone('square', 660, t0 + 0.09, 0.12, 0.14, 440);
  };

  SmashAudio.prototype.dash = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.002;
    this._noise(t0, 0.16, 0.22, 700, 3200, 1.3, 'bandpass');
    this._tone('sine', 240, t0, 0.12, 0.16, 520);
  };

  // Player scored: bright rising arpeggio (smash goals add a sparkle burst).
  SmashAudio.prototype.goal = function (smash) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.006;
    var seq = [72, 76, 79, 84, 88];
    for (var i = 0; i < seq.length; i++) {
      this._tone('triangle', this._midi(seq[i]), t0 + i * 0.05, 0.3, 0.26 - i * 0.02);
      this._tone('sine', this._midi(seq[i] + 12), t0 + i * 0.05, 0.2, 0.1);
    }
    this._noise(t0, 0.55, 0.06, 4800, 8200, 1.6, 'bandpass');
    if (smash) {
      this._tone('sawtooth', 160, t0, 0.36, 0.24, 60);
      this._noise(t0, 0.34, 0.16, 2600, 600, 0.9, 'bandpass');
    }
  };

  // AI scored: descending buzz.
  SmashAudio.prototype.concede = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._tone('sawtooth', 300, t0, 0.32, 0.26, 110);
    this._tone('sawtooth', 210, t0 + 0.12, 0.36, 0.2, 80);
    this._tone('sine', 90, t0 + 0.05, 0.4, 0.36, 44);
    this._noise(t0, 0.22, 0.14, 600, 200, 0.8, 'lowpass');
  };

  // Round cleared: fanfare.
  SmashAudio.prototype.roundClear = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.006;
    var seq = [72, 76, 79, 84, 88, 91];
    for (var i = 0; i < seq.length; i++) {
      this._tone('square', this._midi(seq[i]), t0 + i * 0.07, 0.28, 0.12);
      this._tone('triangle', this._midi(seq[i]), t0 + i * 0.07, 0.4, 0.24);
      this._tone('sine', this._midi(seq[i] + 12), t0 + i * 0.07, 0.24, 0.1);
    }
    this._tone('sine', 130, t0 + 0.44, 0.5, 0.34, 65);
  };

  // Round intro: two rising beeps.
  SmashAudio.prototype.roundStart = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.005;
    this._tone('square', 440, t0, 0.1, 0.14);
    this._tone('square', 660, t0 + 0.12, 0.14, 0.16);
    this._tone('triangle', 880, t0 + 0.24, 0.22, 0.18);
  };

  SmashAudio.prototype.gameOver = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.008;
    var seq = [67, 63, 58, 46];
    for (var i = 0; i < seq.length; i++) {
      this._tone('sawtooth', this._midi(seq[i]), t0 + i * 0.16, 0.42, 0.2);
      this._tone('triangle', this._midi(seq[i] - 12), t0 + i * 0.16, 0.5, 0.26);
    }
    this._tone('sine', 80, t0 + 0.5, 0.7, 0.4, 34);
    this._noise(t0 + 0.4, 0.5, 0.12, 500, 120, 0.7, 'lowpass');
  };

  SmashAudio.prototype.ui = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._tone('sine', 720, t0, 0.07, 0.14, 900);
  };

  global.NeonSmashAudio = SmashAudio;
})(window);
