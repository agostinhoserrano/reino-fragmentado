// Voz dos NPCs: lê audio/npc/<npcId>/<chave>.mp3 (chave = 10 primeiros hex do SHA-1 do texto exato, UTF-8, sem espaços nas pontas).
// Sem manifesto ou sem arquivo: só legenda (boca anima com amplitude sintética, sem speechSynthesis).
// A voz passa por um AnalyserNode; RMS e centroide espectral alimentam a boca; picos de energia viram acenos de cabeça.

export function sha1hex(str) {
  const bytes = new TextEncoder().encode(str);
  const ml = bytes.length * 8, pad = ((bytes.length + 9 + 63) >> 6) << 6, buf = new Uint8Array(pad);
  buf.set(bytes); buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer); dv.setUint32(pad - 4, ml >>> 0); dv.setUint32(pad - 8, Math.floor(ml / 4294967296));
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
  const w = new Uint32Array(80), rol = (x, n) => (x << n) | (x >>> (32 - n));
  for (let o = 0; o < pad; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999; } else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; } else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; } else { f = b ^ c ^ d; k = 0xCA62C1D6; }
      const t = (rol(a, 5) + f + e + k + w[i]) >>> 0; e = d; d = c; c = rol(b, 30) >>> 0; b = a; a = t;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
  }
  return [h0, h1, h2, h3, h4].map(x => x.toString(16).padStart(8, '0')).join('');
}
export const lineKey = text => sha1hex(String(text).trim()).slice(0, 10);

export class Voice {
  constructor(audio, npcs) {
    this.audio = audio; this.npcs = npcs; this.manifest = null; this.cache = new Map(); this.cur = null; this.volume = 1;
  }
  async loadManifest() {
    try { const r = await fetch('audio/npc/manifest.json?v=aed5dbba19', { cache: 'no-cache' }); if (r.ok) this.manifest = await r.json(); } catch { /* sem vozes */ }
    return Boolean(this.manifest);
  }
  has(npcId, text) { return Boolean(this.manifest && this.manifest[npcId + '/' + lineKey(text)]); }
  async _load(npcId, text) {
    const id = npcId + '/' + lineKey(text);
    if (this.cache.has(id)) return this.cache.get(id);
    let buf = null;
    if (this.manifest?.[id] && this.audio.ctx) {
      try { const r = await fetch('audio/npc/' + id + '.mp3'); if (r.ok) buf = await this.audio.ctx.decodeAudioData(await r.arrayBuffer()); } catch { buf = null; }
    }
    this.cache.set(id, buf); return buf;
  }
  /** Fala uma sequência de trechos (texto exato de cada clipe). Retorna { dur, voiced, stop } depois de carregar os áudios. */
  async say(npcId, parts, animId = npcId) {
    this.stop();
    parts = (Array.isArray(parts) ? parts : [parts]).filter(Boolean);
    const bufs = await Promise.all(parts.map(t => this._load(npcId, t)));
    const est = parts.map(t => Math.max(0.8, t.length * 0.062));
    const durs = bufs.map((b, i) => b ? b.duration : est[i]);
    const total = durs.reduce((a, b) => a + b, 0);
    const npc = this.npcs?.byId?.[animId];
    const session = { npcId, parts, bufs, durs, i: -1, t: 0, total, voiced: bufs.some(Boolean), stopped: false, srcs: [], amp: 0, shape: 0.5, avg: 0.05, emphCd: 0, question: parts.at(-1)?.trim().endsWith('?'), npc };
    this.cur = session;
    const ctx = this.audio.ctx;
    if (ctx && session.voiced) {
      if (!this.bus) { this.bus = ctx.createGain(); this.bus.gain.value = this.volume; this.an = ctx.createAnalyser(); this.an.fftSize = 512; this.an.smoothingTimeConstant = 0.5; this.bus.connect(this.an); this.an.connect(this.audio.master || ctx.destination); this.td = new Uint8Array(this.an.fftSize); this.fd = new Uint8Array(this.an.frequencyBinCount); }
      let at = ctx.currentTime + 0.12;
      bufs.forEach((b, i) => { if (b) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(this.bus); s.start(at); session.srcs.push(s); } at += durs[i] + 0.12; });
      session.total += 0.12 * parts.length;
      session.startAt = ctx.currentTime;
    } else session.startAt = null;
    session.clock = 0;
    return { dur: session.total, voiced: session.voiced, stop: () => this.stop() };
  }
  stop() {
    const s = this.cur; if (!s) return;
    s.stopped = true; s.srcs.forEach(x => { try { x.stop(); } catch { /* já parou */ } });
    if (s.npc) s.npc.speech = null; this.cur = null;
  }
  get speaking() { return Boolean(this.cur); }
  /** A cada quadro: calcula amplitude/forma da boca e escreve em npc.speech. */
  update(dt) {
    const s = this.cur; if (!s) return;
    s.clock += dt;
    if (s.clock >= s.total + 0.1) { this.stop(); return; }
    let amp = 0, shape = 0.5, emph = false;
    if (s.voiced && this.an) {
      this.an.getByteTimeDomainData(this.td); this.an.getByteFrequencyData(this.fd);
      let sum = 0; for (let i = 0; i < this.td.length; i++) { const v = (this.td[i] - 128) / 128; sum += v * v; }
      amp = Math.min(1, Math.sqrt(sum / this.td.length) * 4.2);
      let num = 0, den = 0; for (let i = 2; i < this.fd.length; i++) { num += i * this.fd[i]; den += this.fd[i]; }
      const centroid = den > 0 ? (num / den) / this.fd.length : 0.1;   // 0..1
      shape = Math.min(1, Math.max(0, (centroid - 0.04) / 0.18));
    } else {
      // legenda sem áudio: pseudo-fala (sílabas) para a boca não ficar parada
      const t = s.clock; amp = Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 7.3 + 1) * 0.35 + 0.2) * (Math.sin(t * 1.7) > -0.6 ? 1 : 0.15); shape = 0.5 + 0.5 * Math.sin(t * 5.1);
    }
    s.avg += (amp - s.avg) * Math.min(1, dt * 1.6); s.emphCd -= dt;
    if (amp > s.avg * 1.7 + 0.12 && s.emphCd <= 0) { emph = true; s.emphCd = 0.55; }
    s.amp += (amp - s.amp) * Math.min(1, dt * 28);
    if (s.npc) s.npc.speech = { amp: s.amp, shape, emph, question: s.question };
  }
  setVolume(v) { this.volume = v; if (this.bus) this.bus.gain.value = v; }
}
