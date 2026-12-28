/* NEON BLOCK 2048 — BlockAudio: Web Audio API 실시간 합성 SFX + BGM (외부 오디오 파일 0) */
(function (global) {
  'use strict';

  function BlockAudio() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.music = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.intensity = 0;
  }

  BlockAudio.prototype.init = function () {
    if (this.ctx) return this.ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
    return this.ctx;
  };

  BlockAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
  };

  BlockAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.02); } catch (e) {}
    }
  };

  BlockAudio.prototype.tone = function (freq, dur, type, gain, when, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      var t0 = (when || 0) + this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.2), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    } catch (e) {}
  };

  BlockAudio.prototype.noise = function (dur, gain, when, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      var t0 = (when || 0) + this.ctx.currentTime;
      var len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = this.ctx.createBufferSource(); src.buffer = buf;
      var g = this.ctx.createGain(); g.gain.value = gain || 0.3;
      var flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = lowpass || 1400;
      src.connect(flt); flt.connect(g); g.connect(this.master);
      src.start(t0);
    } catch (e) {}
  };

  // ---------------------------------------------------------------- SFX
  BlockAudio.prototype.click = function () { this.tone(520, 0.06, 'triangle', 0.14); };
  BlockAudio.prototype.slide = function () { this.tone(190, 0.07, 'sine', 0.1, 0, 150); };
  BlockAudio.prototype.spawn = function () { this.tone(680, 0.05, 'sine', 0.07); };
  BlockAudio.prototype.merge = function (tier) {
    var n = Math.max(0, Math.min(10, tier || 0));
    var f = 300 * Math.pow(2, n / 6);
    this.tone(f, 0.11, 'triangle', 0.2);
    this.tone(f * 1.5, 0.09, 'sine', 0.1, 0.02);
  };
  BlockAudio.prototype.combo = function (n) {
    var f = 520 + Math.min(8, n || 0) * 60;
    this.tone(f, 0.08, 'square', 0.07);
    this.tone(f * 1.26, 0.08, 'square', 0.05, 0.04);
  };
  BlockAudio.prototype.hazardSpawn = function () { this.tone(140, 0.16, 'sawtooth', 0.12, 0, 90); };
  BlockAudio.prototype.lockCrack = function () { this.tone(240, 0.07, 'square', 0.1, 0, 180); this.noise(0.05, 0.12, 0, 2200); };
  BlockAudio.prototype.lockBreak = function () {
    this.noise(0.16, 0.24, 0, 3200);
    this.tone(420, 0.1, 'triangle', 0.16, 0, 180);
  };
  BlockAudio.prototype.bombTick = function () { this.tone(880, 0.04, 'square', 0.08); };
  BlockAudio.prototype.bombExplode = function () {
    this.noise(0.42, 0.5, 0, 700);
    this.tone(120, 0.34, 'sawtooth', 0.28, 0, 38);
  };
  BlockAudio.prototype.defuse = function () {
    this.tone(660, 0.08, 'triangle', 0.16);
    this.tone(880, 0.1, 'triangle', 0.14, 0.06);
    this.tone(1180, 0.14, 'triangle', 0.12, 0.12);
  };
  BlockAudio.prototype.big2048 = function () {
    var seq = [523, 659, 784, 1047, 1319];
    for (var i = 0; i < seq.length; i++) this.tone(seq[i], 0.2, 'triangle', 0.18, i * 0.08);
  };
  BlockAudio.prototype.timeUp = function () { this.tone(440, 0.3, 'sawtooth', 0.16, 0, 130); this.tone(220, 0.4, 'square', 0.1, 0.15, 80); };
  BlockAudio.prototype.gameOver = function () {
    var seq = [440, 349, 294, 220];
    for (var i = 0; i < seq.length; i++) this.tone(seq[i], 0.24, 'triangle', 0.16, i * 0.12);
  };

  // ---------------------------------------------------------------- BGM (4-bar synth loop)
  BlockAudio.prototype.startMusic = function () {
    if (!this.ctx || this.music) return;
    var self = this;
    this.music = true;
    this.musicStep = 0;
    var BASS = [110, 110, 130.8, 98, 110, 110, 146.8, 130.8];
    var LEAD = [440, 523, 659, 523, 440, 587, 523, 392];
    this.musicTimer = setInterval(function () {
      if (!self.music || self.muted || !self.ctx) return;
      if (self.ctx.state === 'suspended') return;
      var i = self.musicStep % 8;
      self.tone(BASS[i], 0.22, 'triangle', 0.06 + 0.02 * self.intensity);
      if (i % 2 === 0) self.tone(LEAD[i], 0.12, 'sine', 0.035 + 0.02 * self.intensity);
      self.musicStep++;
    }, 235);
  };

  BlockAudio.prototype.stopMusic = function () {
    this.music = false;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  };

  BlockAudio.prototype.setIntensity = function (v) { this.intensity = Math.max(0, Math.min(1, v || 0)); };

  global.BlockAudio = BlockAudio;
})(typeof window !== 'undefined' ? window : this);
