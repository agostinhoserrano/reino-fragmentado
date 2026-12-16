// Estado do jogo, XP/nível, missões e persistência (localStorage).
import * as L from './world/layout.js?v=d39fd54fb3';

const KEY = 'reino3d-save-v1';
export const XP = { correct: 20, seal: 120, heart: 160, marker: 30, table: 60, bridge: 140, supplies: 140, gate: 150, talk: 10 };

// XP por acerto cai com as tentativas: 1ª = correct (base), 2ª = 75% da base, 3ª ou mais = 50% da base (20 / 15 / 10).
XP.correct2 = Math.round(XP.correct * 0.75); XP.correct3 = Math.round(XP.correct * 0.5);
export const xpForAttempt = n => (n <= 1 ? XP.correct : n === 2 ? XP.correct2 : XP.correct3);

export function xpForLevel(level) { return 100 + (level - 1) * 70; }

// Índices = coracaoLucas.pecas[].quests_js (MUNDO_ABERTO §7): 0 Porto (E4), 1 Floresta (E6), 2 Comunidade dos curandeiros (E8),
// 3 Forja das Centelhas (E11), 4 Colinas das Travessias (E16), 5 sexta ponta no Castelo (E18, guardada pelo rei), 6 núcleo violeta (E17, Fortaleza do Eclipse).
export const HEART_PIECES = [
  ['Primeira ponta azul', 'Porto dos Ventos · encontro 4, com Lia.'],
  ['Segunda ponta azul', 'Floresta dos Marcos · encontro 6, trilha de Nara.'],
  ['Terceira ponta azul', 'Comunidade dos curandeiros · encontro 8.'],
  ['Quarta ponta azul', 'Forja das Centelhas · encontro 11, com Borin.'],
  ['Quinta ponta azul', 'Colinas das Travessias · encontro 16, com Cael.'],
  ['Sexta ponta azul', 'Castelo da Aurora · encontro 18, guardada pelo rei.'],
  ['Núcleo violeta', 'Fortaleza do Eclipse · encontro 17, com Selena.'],
];
/** Encontro que entrega cada peça (mesma ordem de HEART_PIECES) */
export const HEART_ENCOUNTER = ['E04', 'E06', 'E08', 'E11', 'E16', 'E18', 'E17'];

export const STOP_KEYS = ['aldren', 'ines', 'tome', 'mira'];
export const STOP_NAMES = ['Arquivo do cais', 'Mercado das bandeiras', 'Padaria do porto', 'Oficina de partilha'];
export const STOP_SPEAKERS = ['Aldren', 'Inês, a mercadora', 'Tomé, o padeiro', 'Mira'];

function fresh() {
  return {
    name: 'Viajante', cloak: '#b8372f', cloakId: 'carmim', level: 1, xp: 0, created: false, seenPrologue: false, seenFinale: false, pieces: [false, false, false, false, false, false, false], coracaoRecomposto: false,
    seals: [false, false, false, false], heart: false, liaMet: false, naraMet: false,
    forest: { markers: [false, false, false], marked: false, bridge: false, supplies: false, gate: false },
    guardian: null, insignias: {}, eng: { done: {}, opened: {} }, progress: {},
    talked: {}, answered: {}, finished: false, playTime: 0, pos: null, disc: {}, areas: {}, found: {}, fog: '',
  };
}

export class GameState {
  constructor() { this.s = fresh(); this.listeners = {}; }
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, a, b) { (this.listeners[ev] || []).forEach(f => f(a, b)); }
  hasSave() { try { const d = JSON.parse(localStorage.getItem(KEY)); return Boolean(d?.created); } catch { return false; } }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d?.created) { this.s = { ...fresh(), ...d, forest: { ...fresh().forest, ...(d.forest || {}) }, eng: { done: {}, opened: {}, ...(d.eng || {}) }, progress: { ...(d.progress || {}) }, insignias: { ...(d.insignias || {}) } }; return true; }
    } catch { /* sem save */ }
    return false;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* storage indisponível */ } }
  reset() { try { localStorage.removeItem(KEY); } catch { /* */ } this.s = fresh(); this.emit('reset'); }

  get name() { return this.s.name; }
  sealCount() { return this.s.seals.filter(Boolean).length; }
  xpNeeded() { return xpForLevel(this.s.level); }

  addXP(n, where = null) {
    this.s.xp += n; this.emit('xp', n, where);
    while (this.s.xp >= this.xpNeeded()) { this.s.xp -= this.xpNeeded(); this.s.level++; this.emit('levelup', this.s.level); }
    this.save();
  }
  once(key, xp, where = null) { if (this.s.talked[key]) return false; this.s.talked[key] = true; if (xp) this.addXP(xp, where); else this.save(); return true; }

  /** E18: o Coração é recomposto. Dispara o final (cinemática playFinale + créditos) uma única vez. */
  restoreHeart() { if (this.s.coracaoRecomposto) return false; this.s.coracaoRecomposto = true; this.save(); this.emit('coracaoRecomposto'); return true; }
  grantPiece(i) { if (this.s.pieces[i]) return false; this.s.pieces[i] = true; this.save(); this.emit('piece', i); return true; }
  hasPiece(i) { return Boolean(this.s.pieces[i] || (i === 0 && this.s.heart) || (i === 1 && this.s.forest.bridge)); }
  grantSeal(i) { if (this.s.seals[i]) return false; this.s.seals[i] = true; this.addXP(XP.seal); this.emit('seal', i); this.save(); return true; }
  giveHeart() { if (this.s.heart || this.sealCount() < 4) return false; this.s.heart = true; this.addXP(XP.heart); this.emit('heart'); this.save(); return true; }
  forestMarker(i) { if (this.s.forest.markers[i]) return false; this.s.forest.markers[i] = true; this.addXP(XP.marker); this.emit('marker', i); this.save(); return true; }
  setMarked() { if (this.s.forest.marked) return; this.s.forest.marked = true; this.addXP(XP.table); this.save(); this.emit('marked'); }
  setBridge() { if (this.s.forest.bridge) return; this.s.forest.bridge = true; this.addXP(XP.bridge); this.save(); this.emit('bridge'); }
  setSupplies() { if (this.s.forest.supplies) return; this.s.forest.supplies = true; this.addXP(XP.supplies); this.save(); this.emit('supplies'); }
  setGate() { if (this.s.forest.gate) return; this.s.forest.gate = true; this.s.finished = true; this.addXP(XP.gate); this.save(); this.emit('gate'); }

  /** Marcador sobre a cabeça do NPC: '!' (missão disponível), '?' (pronta para entregar) ou null. Vem do motor de missões (dados). */
  markerFor(id) { return this.engine ? this.engine.markerFor(id) : null; }
  /** Missões para rastreador e diário (motor de missões, a partir de mundo-aberto.js + encontros-lucas.js). */
  quests() { return this.engine ? this.engine.objectives() : []; }
  /** Alvos para bússola/minimapa: primeiro objetivo pendente de cada missão ativa */
  waypoints() { return this.engine ? this.engine.waypoints() : []; }
}
