// Motor de missões orientado a dados: lê js/data/mundo-aberto.js (missões, requisitos, recompensas, posições) e
// js/data/encontros-lucas.js (narrativa, questões, oficina). Nada de missão está escrito aqui: para acrescentar uma, edite os dados.
// Usa os globais dos scripts clássicos: mundoAberto, encontrosLucas, insigniasLucas, coracaoLucas, reviewTutorAnswer.
import * as L from './world/layout.js';

// const de script clássico não vira propriedade de globalThis: lê pelo escopo global (typeof não lança se faltar)
const glob = () => ({
  mundo: typeof mundoAberto !== 'undefined' ? mundoAberto : null,
  encontros: typeof encontrosLucas !== 'undefined' ? encontrosLucas : [],
  insignias: typeof insigniasLucas !== 'undefined' ? insigniasLucas : [],
  coracao: typeof coracaoLucas !== 'undefined' ? coracaoLucas : null,
  review: typeof reviewTutorAnswer !== 'undefined' ? reviewTutorAnswer : null,
});

/** Índice (0..6) da peça do Coração entregue pelo encontro n, segundo coracaoLucas.pecas[].quests_js. */
export function pieceIndexForEncounter(n, data = glob()) { const p = data.coracao?.pecas.find(x => x.encontro === n); return p ? p.quests_js : -1; }

/** Fração em texto ("3/4", "0,5", "2") -> número. */
export function parseValue(v) {
  if (typeof v === 'number') return v;
  const t = String(v).replace(/\s/g, '').replace(',', '.');
  if (t.includes('/')) { const [a, b] = t.split('/').map(Number); return b ? a / b : NaN; }
  return Number(t);
}

/**
 * Avalia uma resposta. answer: { text?, option?, value?, values?[] , vote? }.
 * Retorna { correct: true|false|null, valid: bool }  (null = item sem certo ou errado: voto, aberta, diagnóstico).
 */
export function evaluateAnswer(q, answer, { diagnostic = false, review = glob().review } = {}) {
  const kind = q.interacao;
  if (kind === 'aberta' || q.aberta) return { valid: Boolean(answer.text && answer.text.trim().length >= 2), correct: null };
  if (kind === 'voto') return { valid: Boolean(answer.vote), correct: null };
  if (kind === 'reta') {
    const ln = q.linha, tol = ln.tolerancia ?? 0.04, targets = (ln.alvos ? ln.alvos.map(a => parseValue(a.valor)) : [parseValue(ln.alvo)]);
    const vals = answer.values ?? (answer.value !== undefined ? [answer.value] : []);
    if (vals.length !== targets.length) return { valid: false, correct: null };
    const ok = targets.every((t, i) => Math.abs(vals[i] - t) <= tol);
    return { valid: true, correct: diagnostic ? null : ok, perTarget: targets.map((t, i) => Math.abs(vals[i] - t) <= tol) };
  }
  if (q.choices) {
    const opt = answer.option; if (!opt) return { valid: false, correct: null };
    return { valid: true, correct: diagnostic ? null : opt.correct === true };
  }
  // digitar (target ou rule): mesmo verificador do aluno (reviewTutorAnswer)
  const text = (answer.text || '').trim(); if (!text) return { valid: false, correct: null };
  return { valid: true, correct: diagnostic ? null : Boolean(review(q, text)) };
}

export class QuestEngine {
  constructor(state, { zoneBuilt = () => true, hasNpc = () => true } = {}) {
    this.state = state; this.zoneBuilt = zoneBuilt; this.hasNpc = hasNpc; this.d = glob(); this.listeners = {};
    if (!this.d.mundo) throw new Error('mundoAberto não carregado (js/data/mundo-aberto.js)');
    this.byId = Object.fromEntries(this.d.mundo.quests.map(q => [q.id, q]));
    this.encById = Object.fromEntries(this.d.encontros.map(e => [e.id, e]));
    this.insById = Object.fromEntries(this.d.insignias.map(i => [i.id, i]));
    // NPC questionador -> { q, idx }: idx = índice da questão (0..n-1) que ele faz. Cada NPC aparece uma única vez.
    this.askerOf = {};
    for (const q of this.d.mundo.quests) for (const [i, n] of this.askerNpcs(q).entries()) if (n) this.askerOf[n] ||= { q, idx: i };
  }
  /** NPC que faz cada questão do encontro (índice = ordem do Lucas). Missões sem `askers` (ou sem questões) ficam só com o giver. */
  askerNpcs(q) {
    const ec = q.encounter?.source === 'lucas' ? this.encById[q.encounter.id] : null;
    const qs = ec ? (q.encounter.tema ? ec.temaBreve?.questions : ec.questions) || [] : [];
    const rest = (q.askers || []).map(a => a.npc), first = q.giverAsks === false ? 0 : 1;
    return qs.map((_, i) => (i < first ? q.giver.npc : rest[i - first] || q.giver.npc));
  }
  /** Questões já respondidas deste encontro (a retomada continua dali, também depois de recarregar a página). */
  progress(q) { return this.state.s.progress?.[q.id] || 0; }
  /** NPC da vez: quem faz a próxima questão; terminadas as questões, quem fecha (o giver, se há oficina; senão o último questionador). */
  turnNpc(q) {
    const ec = this.encounterOf(q); if (!ec) return q.giver.npc;
    const who = this.askerNpcs(q), p = this.progress(q);
    if (p < who.length) return who[p];
    return ec.oficina ? q.giver.npc : who[who.length - 1] || q.giver.npc;
  }
  /** Texto "k/n" da questão atual (1-based). */
  turnLabel(q) { const n = this.encounterOf(q)?.questions.length || 0; return Math.min(this.progress(q) + 1, n) + '/' + n; }
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, ...a) { (this.listeners[ev] || []).forEach(f => f(...a)); this.state.emit('engine:' + ev, ...a); }
  get s() { return (this.state.s.eng ||= { done: {}, opened: {} }); }

  get quests() { return this.d.mundo.quests; }
  /** Dados de encontro de uma missão: { enc, questions, tema, oficina, narrativa } */
  encounterOf(q) {
    const src = q.encounter; if (src.source !== 'lucas') return null;
    const enc = this.encById[src.id]; if (!enc) return null;
    if (src.tema) return { enc, tema: true, questions: enc.temaBreve?.questions || [], oficina: null, narrativa: null, titulo: enc.temaBreve?.titulo || q.title, diagnostico: false };
    return { enc, tema: false, questions: enc.questions, oficina: enc.oficina || null, narrativa: enc.narrativa, titulo: enc.titulo, diagnostico: Boolean(enc.diagnostico), pendente: enc.pendente };
  }
  questionId(q, i) { return q.id + '-q' + (i + 1); }

  isDone(id) { return Boolean(this.s.done[id]); }
  isOpen(q) { return Boolean(this.s.opened[q.id]); }
  requiresMet(q) { return q.requires.every(r => this.isDone(r)); }
  playable(q) { return q.encounter.source === 'lucas' && this.zoneBuilt(q.zone) && this.hasNpc(q.giver.npc) && !this.encounterOf(q)?.pendente; }
  available(q) { return !this.isDone(q.id) && this.requiresMet(q) && this.playable(q); }

  /** Atividade do jogo 2D que precede as questões (enc.jogo): só as etapas físicas da floresta existem no 3D. */
  jogo(q) { const j = q.encounter.jogo; return j && j.source === 'forest' ? j : null; }
  jogoDone(q) {
    const j = this.jogo(q); if (!j) return true;
    const f = this.state.s.forest;
    if (j.part === 'markers') return f.markers.every(Boolean);
    if (j.part === 'bridge') return Boolean(f.bridge);
    if (j.part === 'supplies') return Boolean(f.supplies);
    return true;
  }
  status(q) {
    if (this.isDone(q.id)) return 'done';
    if (!this.available(q)) return 'locked';
    if (!this.isOpen(q)) return 'available';
    return this.jogoDone(q) ? 'ready' : 'open';
  }
  /** Missões que o NPC pode oferecer agora, a mais urgente primeiro (pronta > aberta > nova; principal antes de tema). */
  forNpc(npcId) {
    const rank = { ready: 0, open: 1, available: 2 };
    return this.quests.filter(q => (q.giver.npc === npcId || this.askerNpcs(q).includes(npcId)) && this.status(q) in rank
      && (q.giver.npc === npcId || (this.status(q) === 'ready' && this.turnNpc(q) === npcId)))
      .sort((a, b) => rank[this.status(a)] - rank[this.status(b)] || (a.kind === 'main' ? 0 : 1) - (b.kind === 'main' ? 0 : 1));
  }
  /** '!' = missão nova, '?' = pronta para entregar, null = nada */
  markerFor(npcId) {
    let m = null;
    for (const q of this.quests) {
      const st = this.status(q);
      if (st === 'ready' && this.turnNpc(q) === npcId) { if (q.giver.npc === npcId) return '?'; m = q.kind === 'main' ? '!' : (m || '!s'); continue; }
      if (q.giver.npc !== npcId) continue;
      if (st === 'available') m = q.kind === 'main' ? '!' : (m || '!s');
    }
    return m;
  }
  open(q) { if (!this.s.opened[q.id]) { this.s.opened[q.id] = true; this.state.save(); this.emit('open', q); } }

  /** Posição do NPC segundo os dados: a da próxima missão disponível dele (npcMoves/giver.pos de mundoAberto). */
  npcPosition(npcId) {
    const q = this.quests.find(x => x.giver.npc === npcId && x.kind === 'main' && this.available(x)) || this.quests.find(x => x.giver.npc === npcId && this.available(x));
    if (q) return { x: q.giver.pos[0], z: q.giver.pos[1], quest: q.id };
    const mv = (this.d.mundo.npcMoves || []).filter(m => m.npc === npcId && this.isDone(m.after)).pop();   // Guardiões que seguem viagem (npcMoves)
    return mv ? { x: mv.pos[0], z: mv.pos[1], quest: null } : null;
  }

  /** Conclui a missão: marca, entrega as recompensas dos dados (XP, peça do Coração, insígnia, desbloqueios). Retorna o resumo p/ a tela. */
  complete(q) {
    if (this.isDone(q.id)) return null;
    this.s.done[q.id] = true; this.s.opened[q.id] = true;
    const st = this.state, r = q.rewards || {}, out = { quest: q, xp: r.xp || 0, piece: null, insignia: null, unlocks: r.unlocks || [] };
    const ec = this.encounterOf(q);
    if (r.heartPiece && ec) { const idx = pieceIndexForEncounter(ec.enc.n, this.d); if (idx >= 0) { st.grantPiece(idx); out.piece = { index: idx, name: r.heartPiece }; } }
    if (r.insignia) { (st.s.insignias ||= {})[r.insignia] = true; out.insignia = this.insById[r.insignia] || { id: r.insignia }; }
    if (r.coracaoRecomposto) out.coracaoRecomposto = true;
    if (r.xp) st.addXP(r.xp, 'quest');
    for (const u of out.unlocks) {
      if (u === 'road:escadaria') { st.s.heart = true; st.emit('heart'); }
      st.emit('unlock', u);
    }
    st.save(); this.emit('done', q, out);
    return out;   // coracaoRecomposto: quem chama dispara state.restoreHeart() depois de fechar o diálogo
  }

  /** Objetivos para rastreador/diário/bússola (formato antigo de state.quests()). */
  objectives() {
    const out = [], f = this.state.s.forest, N = id => L.NPC_POSITIONS[id] || { x: 0, z: 0 };
    for (const q of this.quests) {
      if (!this.playable(q)) continue;
      const st = this.status(q); if (st === 'locked' || st === 'done') continue;   // concluídas entram na lista de histórico (abaixo)
      const gp = { x: q.giver.pos[0], z: q.giver.pos[1] }, name = (L.NPC_POSITIONS[q.giver.npc]?.name || this.d.mundo.npcs[q.giver.npc]?.name || q.giver.npc).split(',')[0];
      const obj = [];
      const talk = (text, done, key) => obj.push({ text, done, target: gp, key: key || ('q-' + q.id) });
      talk('Conversar com ' + name, st !== 'available', 'g-' + q.id);
      const j = this.jogo(q);
      if (j && st !== 'available') {
        if (j.part === 'markers') { const c = f.markers.filter(Boolean).length, i = f.markers.findIndex(m => !m); obj.push({ text: 'Registrar os marcos de pedra (' + c + '/3)', done: c === 3, target: i < 0 ? L.FOREST_POINTS.bench : L.FOREST_POINTS.markers[i], key: 'marcos' }); }
        if (j.part === 'supplies') obj.push({ text: 'Organizar as três reservas na cozinha comunitária', done: f.supplies, target: { x: 38, z: -352 }, key: 'reservas' });
        if (j.part === 'bridge') {
          obj.push({ text: 'Montar o registro em quartos na bancada da ponte', done: f.marked, target: L.FOREST_POINTS.bench, key: 'bancada' });
          obj.push({ text: 'Alinhar quartos e oitavos para reparar a ponte', done: f.bridge, target: L.FOREST_POINTS.bench, key: 'ponte' });
        }
      }
      if (st === 'ready') {   // uma questão por NPC: o alvo é quem faz a próxima (ou o giver, se só falta a oficina/fechamento)
        const tn = this.turnNpc(q), tm = L.NPC_POSITIONS[tn], tname = (tm?.name || this.d.mundo.npcs[tn]?.name || tn).split(',')[0], n = this.encounterOf(q).questions.length;
        const closing = this.progress(q) >= n;
        obj.push({ text: closing ? 'Volte a ' + tname + ' para concluir' : 'Fale com ' + tname + ' (' + this.turnLabel(q) + ')', done: false, target: tm ? { x: tm.x, z: tm.z } : gp, key: 'e-' + q.id });
      } else if (st !== 'available') talk('Fazer o encontro com ' + name + ' (' + this.encounterOf(q).questions.length + ' questões)', false, 'e-' + q.id);
      if (st === 'open') obj[obj.length - 1].locked = true;
      out.push({ id: q.id, title: q.title, giver: name, gpos: [gp.x, gp.z], desc: q.discover?.bark || '', kind: q.kind, objectives: obj, done: false, status: st });
    }
    for (const q of this.quests) if (this.isDone(q.id) && q.kind === 'main' && this.playable(q)) {
      const name = (L.NPC_POSITIONS[q.giver.npc]?.name || q.giver.npc).split(',')[0];
      out.push({ id: q.id, title: q.title, giver: name, desc: '', kind: q.kind, objectives: [{ text: 'Encontro concluído', done: true }], done: true, status: 'done' });
    }
    return out;
  }
  /** Alvos da bússola/minimapa: primeiro objetivo pendente (não travado) de cada missão ativa. */
  waypoints() {
    const w = [];
    for (const q of this.objectives()) {
      if (q.done) continue; const p = q.objectives.find(o => !o.done && !o.locked && o.target);
      if (p) w.push({ x: p.target.x, z: p.target.z, label: p.text, quest: q.id, key: p.key });
    }
    return w;
  }
}
