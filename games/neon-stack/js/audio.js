/* NEON TOWER STACK — procedural audio (Web Audio API).
   Every sound effect (ascending stack notes, PERFECT chimes, NEON SURGE arpeggio,
   slice thuds, game-over fall) and the low ambient space drone are synthesized at
   runtime: no audio files, samples or third-party melodies — all original. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;
  var PENTA = [0, 2, 4, 7, 9]; // major pentatonic, one octave per 5 floors

  function StackAudio() {
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.music = null;
    this.muted = false;
    this._noiseBuf = null;
    this.ambient = null;
    this._ambBase = 250;
  }

  StackAudio.prototype.init = function () {
    if (this.ctx || !AC) return this.ctx;
    try {
      var ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;

      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 16;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;
      this.master.connect(comp);
      comp.connect(ctx.destination);

      this.sfx = ctx.createGain();
      this.sfx.gain.value = 0.92;
      this.sfx.connect(this.master);

      this.music = ctx.createGain();
      this.music.gain.value = 0.34;
      this.music.connect(this.master);

      var len = Math.floor(ctx.sampleRate * 0.6);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  };

  StackAudio.prototype.unlock = function () {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  StackAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.9; }
    }
  };

  StackAudio.prototype._midi = function (n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  };

  /* ---------- primitives ---------- */

  StackAudio.prototype._tone = function (type, freq, t0, dur, vol, toFreq) {
    var ctx = this.ctx;
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.sfx);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch (e) { /* ignore */ }
  };

  StackAudio.prototype._noise = function (t0, dur, vol, f0, f1, q, type) {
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

  // A normal (or sliced) placement: the note climbs one pentatonic step per floor.
  StackAudio.prototype.note = function (floor, combo) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    var idx = Math.max(0, (floor | 0) - 1);
    var oct = Math.min(2, Math.floor(idx / 5));
    var midi = 60 + oct * 12 + PENTA[idx % 5];
    var f = this._midi(midi);
    this._tone('triangle', f, t0, 0.44, 0.42);
    this._tone('sine', f * 2, t0, 0.24, 0.13);
    if (combo >= 3) this._tone('sine', this._midi(midi + 7), t0 + 0.015, 0.34, 0.11);
  };

  // PERFECT!: the same climbing note plus a bright arpeggio that rises with combo.
  StackAudio.prototype.perfect = function (combo, floor) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    var idx = Math.max(0, (floor | 0) - 1);
    var oct = Math.min(2, Math.floor(idx / 5));
    var midi = 60 + oct * 12 + PENTA[idx % 5];
    var lift = Math.min(12, (combo | 0) * 1.5);
    var notes = [0, 4, 7, 12];
    for (var i = 0; i < notes.length; i++) {
      var m = midi + notes[i] + lift;
      this._tone('triangle', this._midi(m), t0 + i * 0.045, 0.4, 0.3 - i * 0.03);
      this._tone('sine', this._midi(m + 12), t0 + i * 0.045, 0.24, 0.09);
    }
    this._noise(t0, 0.9, 0.05, 5200, 7600, 1.4, 'bandpass');
  };

  // 5-combo NEON SURGE: rising arpeggio + sub boom + shimmer sweep.
  StackAudio.prototype.surge = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.01;
    var seq = [60, 64, 67, 72, 76, 79, 84];
    for (var i = 0; i < seq.length; i++) {
      this._tone('square', this._midi(seq[i]), t0 + i * 0.055, 0.34, 0.13);
      this._tone('sine', this._midi(seq[i] + 12), t0 + i * 0.055, 0.3, 0.14);
    }
    this._tone('sine', 130, t0, 0.55, 0.5, 48);
    this._noise(t0, 0.6, 0.12, 600, 6000, 1.1, 'bandpass');
    this._noise(t0 + 0.35, 0.7, 0.05, 7000, 9000, 2.0, 'bandpass');
  };

  // Overhang sliced off: filtered noise snip + low thump.
  StackAudio.prototype.slice = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._noise(t0, 0.16, 0.32, 1400, 260, 0.8, 'bandpass');
    this._tone('sine', 170, t0, 0.16, 0.34, 60);
  };

  // Game over: falling two-tone + thud (collapse adds a longer rumble).
  StackAudio.prototype.miss = function (collapse) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.01;
    this._tone('sawtooth', 330, t0, 0.5, 0.2, 90);
    this._tone('triangle', 220, t0 + 0.14, 0.6, 0.24, 62);
    this._tone('sine', 110, t0 + 0.28, 0.7, 0.45, 40);
    this._noise(t0 + 0.2, collapse ? 0.8 : 0.35, collapse ? 0.28 : 0.16, 500, 90, 0.7, 'lowpass');
    if (collapse) {
      for (var i = 0; i < 3; i++) {
        this._tone('triangle', 196 - i * 34, t0 + 0.42 + i * 0.13, 0.42, 0.16, 70);
      }
    }
  };

  StackAudio.prototype.ui = function () {
    this.unlock();
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + 0.004;
    this._tone('sine', 720, t0, 0.07, 0.14, 900);
  };

  /* ---------- ambient space drone ---------- */

  StackAudio.prototype.startAmbient = function () {
    this.unlock();
    var ctx = this.ctx;
    if (!ctx || this.ambient) return;
    try {
      var g = ctx.createGain();
      g.gain.value = 0.0001;
      g.connect(this.music);

      var flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = this._ambBase;
      flt.Q.value = 1.2;
      flt.connect(g);

      var a = ctx.createOscillator(); a.type = 'sawtooth'; a.frequency.value = 55;
      var b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = 55.35;
      var c = ctx.createOscillator(); c.type = 'triangle'; c.frequency.value = 82.41;
      var cg = ctx.createGain(); cg.gain.value = 0.4;
      var mix = ctx.createGain(); mix.gain.value = 0.5;
      a.connect(mix); b.connect(mix); c.connect(cg); cg.connect(mix); mix.connect(flt);
      a.start(); b.start(); c.start();

      var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.09;
      var lg = ctx.createGain(); lg.gain.value = 90;
      lfo.connect(lg); lg.connect(flt.frequency); lfo.start();

      g.gain.setTargetAtTime(0.16, ctx.currentTime, 0.7);
      this.ambient = { g: g, flt: flt, nodes: [a, b, c, lfo] };
    } catch (e) {
      this.ambient = null;
    }
  };

  StackAudio.prototype.stopAmbient = function () {
    var ctx = this.ctx;
    var amb = this.ambient;
    if (!ctx || !amb) return;
    this.ambient = null;
    try {
      var now = ctx.currentTime;
      amb.g.gain.cancelScheduledValues(now);
      amb.g.gain.setTargetAtTime(0.0001, now, 0.12);
      var nodes = amb.nodes;
      setTimeout(function () {
        for (var i = 0; i < nodes.length; i++) { try { nodes[i].stop(); } catch (e) { /* ignore */ } }
      }, 520);
    } catch (e) { /* ignore */ }
  };

  StackAudio.prototype.setAmbientMood = function (zone) {
    this._ambBase = 250 + Math.max(0, zone | 0) * 95;
    if (this.ambient && this.ctx) {
      try { this.ambient.flt.frequency.setTargetAtTime(this._ambBase, this.ctx.currentTime, 0.6); }
      catch (e) { /* ignore */ }
    }
  };

  global.NeonStackAudio = StackAudio;
})(window);
