// Voice playback: pre-rendered MP3s (audio/voz/<id>.mp3) via WebAudio, speechSynthesis fallback, timed subtitles.
import { splitSentences, estimateSeconds } from './util.js?v=aed5dbba19';

const BASE = new URL('../../audio/voz/', import.meta.url);

export class Voice {
  constructor(ctx, music, ui, opts = {}) {
    this.ctx = ctx; this.music = music; this.ui = ui; this.opts = opts; this.muted = !!opts.mute;
    this.manifest = {}; this.buffers = new Map(); this.misses = new Map(); this.active = []; this.plan = []; this.sentenceIdx = -1;
    this.gain = ctx.createGain(); this.gain.gain.value = this.muted ? 0 : 1; this.gain.connect(ctx.destination);
    this.rate = opts.speechRate || 1; this.ptVoice = null; this.fast = !!opts.fast;
  }
  async init() {
    try { const r = await fetch(new URL('manifest.json?v=aed5dbba19', BASE)); if (r.ok) this.manifest = await r.json(); } catch (e) { /* manifest optional */ }
    try { if (window.speechSynthesis) { const pick = () => { const vs = speechSynthesis.getVoices(); this.ptVoice = vs.find(v => /pt-BR/i.test(v.lang) && /Luciana|Francisca|Google/i.test(v.name)) || vs.find(v => /pt-BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null; }; pick(); speechSynthesis.onvoiceschanged = pick; } } catch (e) { /* */ }
  }
  async load(id) {
    if (this.buffers.has(id)) return this.buffers.get(id);
    const miss = this.misses.get(id); if (miss && performance.now() - miss < 4000) return null;
    try {
      const r = await fetch(new URL(id + '.mp3', BASE)); if (!r.ok) throw new Error('404');
      const ab = await r.arrayBuffer(); const buf = await this.ctx.decodeAudioData(ab); this.buffers.set(id, buf); return buf;
    } catch (e) { this.misses.set(id, performance.now()); return null; }
  }
  preload(ids) { ids.forEach(id => { this.load(id); }); }
  // item: {id, text, speaker}; returns duration in seconds
  async prepare(item) {
    const buf = this.fast ? null : await Promise.race([this.load(item.id), new Promise(r => setTimeout(() => r(null), 2500))]);
    item.buffer = buf;
    item.dur = buf ? buf.duration : (this.manifest[item.id] && this.manifest[item.id].dur) || estimateSeconds(item.text);
    item.sentences = splitSentences(item.text);
    const total = item.sentences.reduce((a, s) => a + s.length, 0);
    let acc = 0; item.sentTimes = item.sentences.map(s => { const t = acc / total * item.dur; acc += s.length; return t; });
    item.state = 0; return item.dur;
  }
  setPlan(items) { this.stop(); this.plan = items; this.cur = null; this.sentenceIdx = -1; }
  update(tShot) {
    for (const it of this.plan) {
      if (it.state === 0 && tShot >= it.start) { it.state = 1; this._play(it); }
      if (it.state === 1 && tShot >= it.start + it.dur) { it.state = 2; this._end(it); }
      if (it.state === 1) {
        const lt = tShot - it.start; let idx = 0; for (let i = 0; i < it.sentTimes.length; i++) if (lt >= it.sentTimes[i]) idx = i;
        if (this.cur !== it || this.sentenceIdx !== idx) { this.cur = it; this.sentenceIdx = idx; this.ui.sub(it.sentences[idx], it.speaker && it.speaker !== 'Narrador' ? it.speaker : null); }
      }
    }
    if (!this.plan.some(i => i.state === 1) && this.cur) { this.cur = null; this.sentenceIdx = -1; this.ui.subClear(); }
  }
  get busy() { return this.plan.some(i => i.state === 1); }
  _play(it) {
    this.music.duck(true);
    if (it.buffer && !this.muted) { const s = this.ctx.createBufferSource(); s.buffer = it.buffer; s.connect(this.gain); s.start(); it.src = s; this.active.push(s); }
    else if (!it.buffer && !this.fast && !this.muted && window.speechSynthesis) {
      try { it.sentences.forEach(sent => { const u = new SpeechSynthesisUtterance(sent); u.lang = 'pt-BR'; if (this.ptVoice) u.voice = this.ptVoice; u.rate = this.rate; u.pitch = it.speaker === 'Rei' ? 0.55 : it.speaker === 'Aldren' ? 0.75 : it.speaker === 'Lia' ? 1.35 : it.speaker === 'Selena' ? 1.15 : 0.9; speechSynthesis.speak(u); }); it.spoke = true; } catch (e) { /* */ }
    }
  }
  _end(it) { this.music.duck(this.plan.some(i => i.state === 1)); }
  stop() {
    for (const s of this.active) { try { s.stop(); } catch (e) { /* */ } } this.active = [];
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ }
    this.music && this.music.duck(false); this.plan = []; this.cur = null; this.ui && this.ui.subClear();
  }
  dispose() { this.stop(); try { this.gain.disconnect(); } catch (e) { /* */ } }
}
