// Áudio sintetizado com WebAudio: ambiente (vento, ondas, pássaros, grilos), trilha em pad, passos e fanfarras.
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export class GameAudio {
  constructor() {
    this.ctx = null; this.ready = false;
    this.vol = { master: 0.8, music: 0.55, amb: 0.8, sfx: 0.9 };
    this.zone = { port: 1, forest: 0 };
    this._nextChord = 0; this._chordIx = 0; this._nextBird = 0; this._nextGull = 0; this._nextPluck = 0; this._nextCricket = 0;
    this.musicOn = true; this.ducked = 0;
  }
  /** Deve ser chamado dentro de um gesto do usuário */
  async init(ctx = null) {
    if (this.ready) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return this.ctx; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    this.ctx = ctx || new C();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.vol.master;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    this.master.connect(comp); comp.connect(c.destination);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.vol.music * 0.5;
    this.ambBus = c.createGain(); this.ambBus.gain.value = this.vol.amb;
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.vol.sfx;
    this.reverb = c.createConvolver(); this.reverb.buffer = this._impulse(3.2, 2.4);
    this.revGain = c.createGain(); this.revGain.gain.value = 0.55;
    this.reverb.connect(this.revGain); this.revGain.connect(this.master);
    for (const b of [this.musicBus, this.ambBus, this.sfxBus]) b.connect(this.master);
    this.musicBus.connect(this.reverb);
    this.sfxBus.connect(this.reverb);
    this.noiseBuf = this._noise(4);
    this._buildAmbience();
    this.ready = true;
    this._nextChord = c.currentTime + 0.5;
    return c;
  }
  _impulse(sec, decay) {
    const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  _noise(sec) {
    const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = w * 0.5 + l * 3; }
    return b;
  }
  _src(loop = true) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = loop; s.loopStart = Math.random() * 2; return s; }

  _buildAmbience() {
    const c = this.ctx;
    // vento
    const wind = this._src(); const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = 0.6;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.18;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.09; const lg = c.createGain(); lg.gain.value = 0.11; lfo.connect(lg); lg.connect(this.windGain.gain);
    const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.05; const lg2 = c.createGain(); lg2.gain.value = 260; lfo2.connect(lg2); lg2.connect(wf.frequency);
    wind.connect(wf); wf.connect(this.windGain); this.windGain.connect(this.ambBus); wind.start(); lfo.start(); lfo2.start();
    // ondas
    const wave = this._src(); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    this.waveGain = c.createGain(); this.waveGain.gain.value = 0;
    this.waveSwell = c.createGain(); this.waveSwell.gain.value = 0.35;
    const wl = c.createOscillator(); wl.frequency.value = 0.11; const wlg = c.createGain(); wlg.gain.value = 0.3; wl.connect(wlg); wlg.connect(this.waveSwell.gain);
    wave.connect(lp); lp.connect(this.waveSwell); this.waveSwell.connect(this.waveGain); this.waveGain.connect(this.ambBus); wave.start(); wl.start();
    const hiss = this._src(); const hf = c.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 3000; const hg = c.createGain(); hg.gain.value = 0.02;
    const hl = c.createOscillator(); hl.frequency.value = 0.13; const hlg = c.createGain(); hlg.gain.value = 0.02; hl.connect(hlg); hlg.connect(hg.gain);
    hiss.connect(hf); hf.connect(hg); hg.connect(this.waveGain); hiss.start(); hl.start();
    // folhagem
    const leaf = this._src(); const lf = c.createBiquadFilter(); lf.type = 'bandpass'; lf.frequency.value = 3200; lf.Q.value = 0.4;
    this.leafGain = c.createGain(); this.leafGain.gain.value = 0;
    const ll = c.createOscillator(); ll.frequency.value = 0.17; const llg = c.createGain(); llg.gain.value = 0.02; ll.connect(llg); llg.connect(this.leafGain.gain);
    leaf.connect(lf); lf.connect(this.leafGain); this.leafGain.connect(this.ambBus); leaf.start(); ll.start();
    // fonte (praça)
    const fo = this._src(); const ff = c.createBiquadFilter(); ff.type = 'bandpass'; ff.frequency.value = 2400; ff.Q.value = 0.5;
    this.fountainGain = c.createGain(); this.fountainGain.gain.value = 0;
    fo.connect(ff); ff.connect(this.fountainGain); this.fountainGain.connect(this.ambBus); fo.start();
    // riacho / lagoa
    const br = this._src(); const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1400; bf.Q.value = 1.5;
    this.brookGain = c.createGain(); this.brookGain.gain.value = 0;
    br.connect(bf); bf.connect(this.brookGain); this.brookGain.connect(this.ambBus); br.start();
    // grilos (pulso)
    this.cricketGain = c.createGain(); this.cricketGain.gain.value = 0; this.cricketGain.connect(this.ambBus);
    for (const f of [4200, 4650]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const am = c.createGain(); am.gain.value = 0.0; const lo = c.createOscillator(); lo.type = 'square'; lo.frequency.value = f === 4200 ? 26 : 31; const lgn = c.createGain(); lgn.gain.value = 0.006; lo.connect(lgn); lgn.connect(am.gain); o.connect(am); am.connect(this.cricketGain); o.start(); lo.start(); }
  }

  setZone(portF, forestF, nearFountain = 0, nearWater = 0) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const set = (g, v) => g.gain.setTargetAtTime(v, t, 0.6);
    set(this.waveGain, 0.9 * portF * (1 - forestF));
    set(this.leafGain, 0.9 * forestF);
    set(this.cricketGain, 0.5 * forestF);
    set(this.fountainGain, 0.12 * nearFountain * portF);
    set(this.brookGain, 0.1 * nearWater);
    this.zone.port = portF; this.zone.forest = forestF;
  }

  setVolume(kind, v) {
    this.vol[kind] = v;
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    if (kind === 'master') this.master.gain.setTargetAtTime(v, t, 0.05);
    if (kind === 'music') this.musicBus.gain.setTargetAtTime(v * 0.5, t, 0.05);
    if (kind === 'amb') this.ambBus.gain.setTargetAtTime(v, t, 0.05);
    if (kind === 'sfx') this.sfxBus.gain.setTargetAtTime(v, t, 0.05);
  }
  duck(on) { if (!this.ready) return; this.musicBus.gain.setTargetAtTime(this.vol.music * 0.5 * (on ? 0.35 : 1), this.ctx.currentTime, 0.4); }

  // ---------- música ----------
  _pad(freqs, when, dur, { cutoff = 1100, gain = 0.07, type = 'sawtooth' } = {}) {
    const c = this.ctx;
    freqs.forEach((f, i) => {
      for (const det of [-6, 6]) {
        const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det + (Math.random() - 0.5) * 4;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cutoff * 0.5, when); lp.frequency.linearRampToValueAtTime(cutoff, when + dur * 0.5); lp.frequency.linearRampToValueAtTime(cutoff * 0.6, when + dur);
        const g = c.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain / freqs.length, when + dur * 0.35); g.gain.linearRampToValueAtTime(0, when + dur + 1.5);
        o.connect(lp); lp.connect(g); g.connect(this.musicBus); o.start(when); o.stop(when + dur + 1.6);
      }
    });
  }
  _pluck(freq, when, gain = 0.1) {
    const c = this.ctx, o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
    const g = c.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, when + 2.0);
    o.connect(g); o2.connect(g); g.connect(this.musicBus); o.start(when); o2.start(when); o.stop(when + 2.1); o2.stop(when + 2.1);
  }
  tick() {
    if (!this.ready) return;
    const c = this.ctx, now = c.currentTime;
    const chords = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 55, 62, 67, 71], [45, 57, 61, 64, 69]];
    if (this.musicOn && now > this._nextChord - 0.2) {
      const ch = chords[this._chordIx++ % 4];
      const forest = this.zone.forest;
      this._pad(ch.map(mtof), this._nextChord, 8.5, { cutoff: 900 + (1 - forest) * 500, gain: 0.16 });
      this._pad([ch[0] - 12].map(mtof), this._nextChord, 8.5, { cutoff: 300, gain: 0.12, type: 'sine' });
      this._nextChord += 8.5;
    }
    if (this.musicOn && now > this._nextPluck) {
      const scale = [62, 64, 66, 69, 71, 74, 76, 78];
      const n = scale[(Math.random() * scale.length) | 0];
      this._pluck(mtof(n), now + 0.05, 0.05 + Math.random() * 0.04);
      if (Math.random() > 0.6) this._pluck(mtof(scale[(Math.random() * scale.length) | 0]), now + 0.4, 0.04);
      this._nextPluck = now + 2.2 + Math.random() * 4.5;
    }
    // aves
    if (now > this._nextBird) {
      const f = this.zone.forest;
      if (Math.random() < 0.3 + f * 0.7) this._bird(); this._nextBird = now + 1.2 + Math.random() * (5 - f * 3);
    }
    if (now > this._nextGull) { if (this.zone.port > 0.5 && this.zone.forest < 0.5) this._gull(); this._nextGull = now + 4 + Math.random() * 7; }
  }
  _bird() {
    const c = this.ctx, t = c.currentTime + 0.02, n = 2 + ((Math.random() * 4) | 0), base = 2200 + Math.random() * 1800;
    for (let i = 0; i < n; i++) {
      const o = c.createOscillator(), g = c.createGain(), s = t + i * 0.11;
      o.type = 'sine'; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.5), s + 0.07); o.frequency.exponentialRampToValueAtTime(base * 0.9, s + 0.1);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.03, s + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, s + 0.1);
      o.connect(g); g.connect(this.ambBus); o.start(s); o.stop(s + 0.12);
    }
  }
  _gull() {
    const c = this.ctx, t = c.currentTime + 0.05;
    for (let i = 0; i < 3; i++) {
      const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), s = t + i * 0.34;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(1500, s); o.frequency.exponentialRampToValueAtTime(950, s + 0.28);
      f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 3;
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.025, s + 0.04); g.gain.exponentialRampToValueAtTime(0.0005, s + 0.3);
      o.connect(f); f.connect(g); g.connect(this.ambBus); o.start(s); o.stop(s + 0.32);
    }
  }

  // ---------- efeitos ----------
  footstep(surface = 'grass', run = false) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime, v = run ? 1.25 : 1;
    const n = this._src(false); const f = c.createBiquadFilter(); const g = c.createGain();
    let dur = 0.09, q = 1, freq = 700, gain = 0.28;
    if (surface === 'stone') { f.type = 'bandpass'; freq = 2200; q = 1.5; gain = 0.22; dur = 0.06; }
    else if (surface === 'wood') { f.type = 'bandpass'; freq = 1000; q = 2.5; gain = 0.25; dur = 0.08; }
    else if (surface === 'sand') { f.type = 'lowpass'; freq = 1800; gain = 0.2; dur = 0.12; }
    else if (surface === 'water') { f.type = 'bandpass'; freq = 1800; q = 0.8; gain = 0.22; dur = 0.2; }
    else { f.type = 'lowpass'; freq = 650 + Math.random() * 150; gain = 0.28; dur = 0.1; }
    f.frequency.value = freq * (0.9 + Math.random() * 0.2); f.Q.value = q;
    g.gain.setValueAtTime(gain * v * this.vol.sfx, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t, Math.random() * 3); n.stop(t + dur + 0.02);
    if (surface === 'wood' || surface === 'stone') {
      const o = c.createOscillator(), og = c.createGain(); o.frequency.value = surface === 'wood' ? 130 : 90; og.gain.setValueAtTime(0.12 * v, t); og.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); o.connect(og); og.connect(this.master); o.start(t); o.stop(t + 0.1);
    }
  }
  _tone(freq, when, dur, { type = 'sine', gain = 0.12, bus = this.sfxBus, attack = 0.01, slide = null } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, when); if (slide) o.frequency.exponentialRampToValueAtTime(slide, when + dur);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + attack); g.gain.exponentialRampToValueAtTime(0.0005, when + dur);
    o.connect(g); g.connect(bus); o.start(when); o.stop(when + dur + 0.05);
  }
  click() { if (!this.ready) return; const t = this.ctx.currentTime; this._tone(1100, t, 0.07, { type: 'triangle', gain: 0.08, slide: 1500 }); }
  paper() { if (!this.ready) return; const c = this.ctx, t = c.currentTime, n = this._src(false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t); f.frequency.linearRampToValueAtTime(4200, t + 0.25); f.Q.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3); n.connect(f); f.connect(g); g.connect(this.sfxBus); n.start(t, Math.random() * 2); n.stop(t + 0.32); }
  xp() { if (!this.ready) return; const t = this.ctx.currentTime; this._tone(mtof(86), t, 0.25, { type: 'sine', gain: 0.07 }); this._tone(mtof(91), t + 0.07, 0.35, { type: 'sine', gain: 0.07 }); }
  correct() { if (!this.ready) return; const t = this.ctx.currentTime; [74, 78, 81, 86].forEach((n, i) => { this._tone(mtof(n), t + i * 0.08, 0.6, { type: 'triangle', gain: 0.1 }); this._tone(mtof(n + 12), t + i * 0.08, 0.5, { type: 'sine', gain: 0.04 }); }); }
  wrong() { if (!this.ready) return; const t = this.ctx.currentTime; this._tone(220, t, 0.35, { type: 'triangle', gain: 0.1, slide: 170 }); this._tone(165, t + 0.12, 0.4, { type: 'triangle', gain: 0.08, slide: 130 }); }
  jump() { if (!this.ready) return; const c = this.ctx, t = c.currentTime, n = this._src(false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1200, t + 0.15); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.18); n.connect(f); f.connect(g); g.connect(this.sfxBus); n.start(t, 1); n.stop(t + 0.2); }
  land(surface) { this.footstep(surface, true); }
  timpani(when = null, gain = 0.4) {
    if (!this.ready) return; const c = this.ctx, t = when ?? c.currentTime;
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.35);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.2); o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + 1.3);
    const n = this._src(false), f = c.createBiquadFilter(), ng = c.createGain(); f.type = 'lowpass'; f.frequency.value = 400; ng.gain.setValueAtTime(gain * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.15); n.connect(f); f.connect(ng); ng.connect(this.sfxBus); n.start(t, 1); n.stop(t + 0.2);
  }
  _brass(notes, when, dur, gain = 0.07) {
    const c = this.ctx;
    notes.forEach(n => { for (const det of [-5, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, when); f.frequency.linearRampToValueAtTime(2400, when + dur * 0.35); f.frequency.linearRampToValueAtTime(900, when + dur); const g = c.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + 0.08); g.gain.setValueAtTime(gain, when + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0005, when + dur + 0.5); o.connect(f); f.connect(g); g.connect(this.sfxBus); o.start(when); o.stop(when + dur + 0.6); } });
  }
  fanfare() {
    if (!this.ready) return; const t = this.ctx.currentTime + 0.05;
    this.timpani(t, 0.45); this.timpani(t + 0.3, 0.3);
    this._brass([62, 66, 69], t, 0.5); this._brass([67, 71, 74], t + 0.5, 0.5); this._brass([69, 73, 76], t + 1.0, 0.4); this._brass([74, 78, 81, 86], t + 1.45, 1.8, 0.09);
    [86, 90, 93, 98].forEach((n, i) => this._tone(mtof(n), t + 1.6 + i * 0.12, 1.4, { type: 'sine', gain: 0.05 }));
  }
  levelUp() {
    if (!this.ready) return; const t = this.ctx.currentTime + 0.02;
    [69, 73, 76, 81, 85, 88, 93].forEach((n, i) => this._tone(mtof(n), t + i * 0.07, 1.2, { type: 'triangle', gain: 0.08 }));
    this._brass([62, 69, 74], t + 0.3, 1.2, 0.06); this.timpani(t, 0.3);
  }
  questAccept() { if (!this.ready) return; const t = this.ctx.currentTime + 0.02; this._brass([62, 69], t, 0.35, 0.06); this._brass([66, 74], t + 0.35, 0.8, 0.07); }
  bridge() { if (!this.ready) return; const c = this.ctx, t = c.currentTime; for (let i = 0; i < 9; i++) this._tone(120 + Math.random() * 60, t + i * 0.18, 0.18, { type: 'square', gain: 0.07, slide: 80 }); this.timpani(t + 1.7, 0.35); this._brass([62, 69, 74, 78], t + 1.75, 1.8, 0.07); }
  gate() { if (!this.ready) return; const t = this.ctx.currentTime; this._tone(55, t, 2.5, { type: 'sawtooth', gain: 0.1, slide: 40 }); [74, 81, 86, 90].forEach((n, i) => this._tone(mtof(n), t + 0.6 + i * 0.18, 1.8, { type: 'sine', gain: 0.07 })); }
  marker() { if (!this.ready) return; const t = this.ctx.currentTime; [81, 88, 93].forEach((n, i) => this._tone(mtof(n), t + i * 0.1, 1.4, { type: 'sine', gain: 0.07 })); this.timpani(t, 0.18); }
}
