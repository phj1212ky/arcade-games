/* NEON OVERDRIVE — procedural audio (Web Audio API).
   Everything is synthesised at runtime: engine drone, wind, turbo whoosh, near-miss
   plucks, crash boom, checkpoint fanfare, and an original 4-bar synthwave loop.
   No audio files, samples or third-party melodies. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;

  // Original 4-bar synthwave progression: Am – F – C – G (MIDI note numbers).
  var CHORDS = [
    [57, 60, 64, 69], // Am
    [53, 57, 60, 65], // F
    [48, 52, 55, 60], // C
    [55, 59, 62, 67]  // G
  ];
  var BASS_ROOT = [45, 41, 36, 43];
  var ARP_PATTERN = [0, 1, 2, 3, 2, 1, 0, 2, 1, 3, 2, 1, 0, 2, 3, 1];
  var BASS_PATTERN = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1];
  // 64-step (4 bar) lead phrase: semitone offsets from the chord root + 24, or null for a rest.
  var LEAD_PATTERN = [
    7, null, null, 7, null, 5, null, null, 7, null, 10, null, 7, null, null, null,
    5, null, null, 5, null, 3, null, null, 5, null, 7, null, 5, null, null, null,
    12, null, null, 12, null, 10, null, null, 12, null, 14, null, 12, null, 10, null,
    7, null, 5, null, 3, null, 5, null, 7, null, 10, null, 12, null, null, null
  ];
  var KICK_STEPS = [0, 4, 8, 12];
  var SNARE_STEPS = [4, 12];
  var HAT_STEPS = [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function RacerAudio() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.muted = false;
    this.musicOn = false;
    this.bpm = 126;
    this._timer = null;
    this._step = 0;
    this._nextTime = 0;
    this._noiseBuf = null;
    this._last = {};
    this.engineOn = false;
    this.eng = null;
  }

  RacerAudio.prototype.init = function () {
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
      this.musicBus.gain.value = 0.28;
      this.musicBus.connect(this.master);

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

  RacerAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
  };

  RacerAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime, 0.02); }
      catch (e) { this.master.gain.value = this.muted ? 0 : 0.86; }
    }
  };

  RacerAudio.prototype.setIntensity = function (stage) {
    var k = Math.max(0, Math.min(1, ((stage || 1) - 1) / 7));
    this.bpm = 122 + Math.round(k * 34);
  };

  /* ---------- low-level voices ---------- */

  RacerAudio.prototype._tone = function (bus, type, freq, t, dur, vol, slideTo) {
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

  RacerAudio.prototype._noise = function (bus, t, dur, vol, filterType, freq, q, freqTo) {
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
    src.start(t, Math.random() * 0.25, dur + 0.03);
  };

  /* ---------- music loop ---------- */

  RacerAudio.prototype.startMusic = function () {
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

  RacerAudio.prototype.stopMusic = function () {
    this.musicOn = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  RacerAudio.prototype._schedule = function () {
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

  RacerAudio.prototype._playStep = function (step, t) {
    var bar = Math.floor(step / 16);
    var s = step % 16;
    var chord = CHORDS[bar];
    var bus = this.musicBus;
    var ctx = this.ctx;
    var stepDur = 60 / this.bpm / 4;

    // 16th arpeggio (square) with sparkle octave
    var arpNote = chord[ARP_PATTERN[s]] + 12;
    this._tone(bus, 'square', midi(arpNote), t, stepDur * 1.35, 0.022);
    if (s % 4 === 2) this._tone(bus, 'triangle', midi(arpNote + 12), t, stepDur * 1.2, 0.018);

    // driving bass pulse (saw + sine sub)
    if (BASS_PATTERN[s]) {
      var bassNote = BASS_ROOT[bar] + (s % 8 === 5 ? 12 : 0);
      this._tone(bus, 'sawtooth', midi(bassNote), t, stepDur * 1.65, 0.08);
      this._tone(bus, 'sine', midi(bassNote), t, stepDur * 1.65, 0.115);
    }

    // lead riff
    var lead = LEAD_PATTERN[step];
    if (lead !== null && lead !== undefined) {
      this._tone(bus, 'sawtooth', midi(chord[0] + 24 + lead), t, stepDur * 2.6, 0.026, midi(chord[0] + 24 + lead) * 1.002);
      this._tone(bus, 'triangle', midi(chord[0] + 12 + lead), t, stepDur * 2.8, 0.028);
    }

    // drums
    if (KICK_STEPS.indexOf(s) >= 0) this._tone(bus, 'sine', 155, t, 0.14, 0.36, 40);
    if (SNARE_STEPS.indexOf(s) >= 0) this._noise(bus, t, 0.1, 0.07, 'bandpass', 1900, 0.9);
    if (HAT_STEPS.indexOf(s) >= 0) {
      var open = (s === 6 || s === 14);
      this._noise(bus, t, open ? 0.062 : 0.022, open ? 0.036 : 0.02, 'highpass', 8600);
    }

    // chord pad at the start of each bar
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midi(chord[i] + 12);
        var dur = stepDur * 16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.017, t + 0.2);
        g.gain.setValueAtTime(0.017, t + dur - 0.26);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  };

  /* ---------- engine drone ---------- */

  RacerAudio.prototype.startEngine = function () {
    this.init();
    var ctx = this.ctx;
    if (!ctx || this.engineOn) return;
    this.resume();
    this.engineOn = true;
    try {
      var bus = ctx.createGain();
      bus.gain.value = 0.0001;
      bus.connect(this.sfxBus);

      var o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 62;
      var o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 31;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 1.6;
      var g1 = ctx.createGain(); g1.gain.value = 0.5;
      var g2 = ctx.createGain(); g2.gain.value = 0.32;
      o1.connect(g1); o2.connect(g2); g1.connect(lp); g2.connect(lp); lp.connect(bus);

      var noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuf;
      noise.loop = true;
      var nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 620; nf.Q.value = 0.7;
      var ng = ctx.createGain(); ng.gain.value = 0.0001;
      noise.connect(nf); nf.connect(ng); ng.connect(bus);

      o1.start(); o2.start(); noise.start();
      bus.gain.setTargetAtTime(0.2, ctx.currentTime, 0.08);
      this.eng = { o1: o1, o2: o2, noise: noise, lp: lp, bus: bus, nf: nf, ng: ng };
    } catch (e) {
      this.engineOn = false;
    }
  };

  RacerAudio.prototype.stopEngine = function () {
    if (!this.eng || !this.ctx) { this.engineOn = false; return; }
    var e = this.eng;
    this.eng = null;
    this.engineOn = false;
    try {
      var t = this.ctx.currentTime;
      e.bus.gain.cancelScheduledValues(t);
      e.bus.gain.setTargetAtTime(0.0001, t, 0.04);
      e.o1.stop(t + 0.3); e.o2.stop(t + 0.3); e.noise.stop(t + 0.3);
    } catch (err) { /* ignore */ }
  };

  RacerAudio.prototype.updateEngine = function (speedPct, boosting) {
    if (!this.ctx || !this.eng) return;
    var t = this.ctx.currentTime;
    var p = Math.max(0, Math.min(1.35, speedPct || 0));
    var f = 52 + p * 118 + (boosting ? 26 : 0);
    try {
      this.eng.o1.frequency.setTargetAtTime(f, t, 0.04);
      this.eng.o2.frequency.setTargetAtTime(f / 2, t, 0.04);
      this.eng.lp.frequency.setTargetAtTime(360 + p * 1500 + (boosting ? 650 : 0), t, 0.05);
      this.eng.nf.frequency.setTargetAtTime(480 + p * 1900, t, 0.08);
      this.eng.ng.gain.setTargetAtTime(0.015 + p * 0.075 + (boosting ? 0.05 : 0), t, 0.08);
    } catch (err) { /* ignore */ }
  };

  /* ---------- sound effects ---------- */

  RacerAudio.prototype._now = function () {
    var ctx = this.init();
    if (!ctx) return -1;
    this.resume();
    return ctx.currentTime;
  };

  RacerAudio.prototype._gate = function (name, gapMs) {
    var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (this._last[name] && now - this._last[name] < gapMs) return false;
    this._last[name] = now;
    return true;
  };

  RacerAudio.prototype.click = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 780, t, 0.045, 0.05);
  };

  RacerAudio.prototype.start = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [330, 440, 554.37, 659.25, 880, 1108.73];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + i * 0.05, 0.2, 0.09, notes[i] * 1.06);
      this._tone(this.sfxBus, 'triangle', notes[i] * 2, t + i * 0.05, 0.12, 0.05);
    }
    this._noise(this.sfxBus, t, 0.34, 0.06, 'highpass', 2400);
  };

  RacerAudio.prototype.turboOn = function () {
    var t = this._now(); if (t < 0) return;
    if (!this._gate('turbo', 200)) return;
    this._tone(this.sfxBus, 'sawtooth', 150, t, 0.42, 0.1, 1100);
    this._tone(this.sfxBus, 'square', 75, t, 0.36, 0.06, 480);
    this._noise(this.sfxBus, t, 0.4, 0.1, 'bandpass', 700, 0.8, 4200);
  };

  // near-miss: quick ascending double pluck whose pitch climbs with the combo
  RacerAudio.prototype.nearMiss = function (combo) {
    var t = this._now(); if (t < 0) return;
    var c = Math.max(1, Math.min(14, combo || 1));
    var base = 587.33 * Math.pow(2, Math.floor((c - 1) / 4) / 12);
    this._tone(this.sfxBus, 'triangle', base, t, 0.1, 0.11, base * 1.5);
    this._tone(this.sfxBus, 'square', base * 1.5, t + 0.045, 0.1, 0.055, base * 2);
    this._tone(this.sfxBus, 'sawtooth', base * 2, t + 0.09, 0.14, 0.045, base * 2.6);
    this._noise(this.sfxBus, t, 0.16, 0.06, 'highpass', 4200, 0.8, 7000);
    if (c >= 4) this._tone(this.sfxBus, 'sine', 98, t, 0.16, 0.12, 60);
  };

  RacerAudio.prototype.crash = function () {
    var t = this._now(); if (t < 0) return;
    this._noise(this.sfxBus, t, 0.42, 0.26, 'lowpass', 2200, 0.8, 140);
    this._tone(this.sfxBus, 'sawtooth', 300, t, 0.34, 0.19, 48);
    this._tone(this.sfxBus, 'square', 150, t + 0.03, 0.3, 0.1, 36);
  };

  RacerAudio.prototype.checkpoint = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 880, 1108.73, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.075, 0.2, 0.08);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.075, 0.22, 0.09);
    }
    this._noise(this.sfxBus, t + 0.24, 0.4, 0.05, 'highpass', 5600);
  };

  RacerAudio.prototype.stageClear = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'square', notes[i], t + i * 0.085, 0.26, 0.085);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + i * 0.085, 0.28, 0.09);
    }
    this._tone(this.sfxBus, 'sine', 130.8, t, 0.4, 0.16, 65);
    this._noise(this.sfxBus, t + 0.6, 0.55, 0.055, 'highpass', 6000);
  };

  RacerAudio.prototype.gameOver = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [440, 392, 329.63, 261.63, 196, 146.83, 110];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'sawtooth', notes[i], t + 0.06 + i * 0.13, 0.34, 0.1);
      this._tone(this.sfxBus, 'triangle', notes[i] / 2, t + 0.06 + i * 0.13, 0.36, 0.095);
    }
    this._noise(this.sfxBus, t, 0.9, 0.13, 'lowpass', 600, 0.7, 110);
  };

  RacerAudio.prototype.warn = function () {
    var t = this._now(); if (t < 0) return;
    this._tone(this.sfxBus, 'square', 880, t, 0.07, 0.05);
    this._tone(this.sfxBus, 'square', 880, t + 0.1, 0.07, 0.05);
  };

  RacerAudio.prototype.newBest = function () {
    var t = this._now(); if (t < 0) return;
    var notes = [659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      this._tone(this.sfxBus, 'triangle', notes[i], t + i * 0.08, 0.24, 0.1);
    }
  };

  global.RacerAudio = RacerAudio;
})(typeof window !== 'undefined' ? window : this);
