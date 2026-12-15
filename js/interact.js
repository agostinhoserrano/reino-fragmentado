// Interações, diálogos de mundo, descoberta (áreas, tesouros, mirantes) e névoa de exploração do mapa.
import * as THREE from 'three';
import * as L from './world/layout.js?v=aed5dbba19';
import { groundY } from './world/terrain.js?v=aed5dbba19';
import { NPC_DEFS, renderPortrait } from './npc.js?v=aed5dbba19';
import { createQuestDialogs } from './quest-dialog.js?v=aed5dbba19';
import { bridgeGame, suppliesGame } from './ui/minigames.js?v=aed5dbba19';
import { el } from './ui/encounter.js?v=aed5dbba19';
import { retratoUrl } from './guardians.js?v=aed5dbba19';
import { islandAt } from './world/island-shape.js?v=aed5dbba19';
import { XP } from './quests.js?v=aed5dbba19';
import { STOP_LINES, MARKER_TEXT, AREAS, COLLECTIBLES, ZONES } from './data/content.js?v=aed5dbba19';
import { GREETING, greetingFor, QUEST_LINES, RESIDENT_LINES, IDLE_LINES } from './data/falas.js?v=aed5dbba19';
import { createSparkles } from './lib/fx.js?v=aed5dbba19';
import { MAP } from './ui/map.js?v=aed5dbba19';

const FOG_CELL = 6, FOG_W = Math.ceil((MAP.x1 - MAP.x0) / FOG_CELL), FOG_H = Math.ceil((MAP.z1 - MAP.z0) / FOG_CELL);

/** Névoa de exploração: células reveladas conforme o jogador caminha. */
/** NPCs com retrato do Lucas em assets/lucas/retratos/ (os demais usam o busto 3D) */
const RETRATOS = new Set(['aldren', 'borin', 'cael', 'lia', 'mira', 'nara']);
export class FogOfWar {
  constructor(saved = '') {
    this.cells = new Uint8Array(FOG_W * FOG_H);
    if (saved && saved.length === this.cells.length) for (let i = 0; i < saved.length; i++) this.cells[i] = saved.charCodeAt(i) === 49 ? 1 : 0;
    this.canvas = document.createElement('canvas'); this.canvas.width = FOG_W; this.canvas.height = FOG_H; this.dirty = true;
  }
  idx(x, z) { const i = Math.floor((x - MAP.x0) / FOG_CELL), j = Math.floor((z - MAP.z0) / FOG_CELL); return i < 0 || j < 0 || i >= FOG_W || j >= FOG_H ? -1 : j * FOG_W + i; }
  has(x, z) { const k = this.idx(x, z); return k >= 0 && this.cells[k] === 1; }
  reveal(x, z, r = 28) {
    const ci = (x - MAP.x0) / FOG_CELL, cj = (z - MAP.z0) / FOG_CELL, rr = r / FOG_CELL; let n = 0;
    for (let j = Math.max(0, Math.floor(cj - rr)); j <= Math.min(FOG_H - 1, Math.ceil(cj + rr)); j++)
      for (let i = Math.max(0, Math.floor(ci - rr)); i <= Math.min(FOG_W - 1, Math.ceil(ci + rr)); i++)
        if ((i + 0.5 - ci) ** 2 + (j + 0.5 - cj) ** 2 <= rr * rr && !this.cells[j * FOG_W + i]) { this.cells[j * FOG_W + i] = 1; n++; }
    if (n) this.dirty = true; return n;
  }
  serialize() { let s = ''; for (const c of this.cells) s += c ? '1' : '0'; return s; }
  /** Canvas pequeno: pergaminho onde não explorado, transparente onde revelado (o suavizado do zoom borra a borda). */
  paint() {
    if (!this.dirty) return this.canvas; this.dirty = false;
    const ctx = this.canvas.getContext('2d'), img = ctx.createImageData(FOG_W, FOG_H);
    for (let k = 0; k < this.cells.length; k++) {
      // vizinhança revelada suaviza a borda
      const j = Math.floor(k / FOG_W), i = k % FOG_W; let n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < FOG_W && jj < FOG_H) n += this.cells[jj * FOG_W + ii]; }
      const a = this.cells[k] ? Math.max(0, 0.25 - n * 0.03) * 0 : 235 - n * 6;
      img.data[k * 4] = 196; img.data[k * 4 + 1] = 164; img.data[k * 4 + 2] = 108; img.data[k * 4 + 3] = this.cells[k] ? 0 : Math.max(120, a);
    }
    ctx.putImageData(img, 0, 0); return this.canvas;
  }
}

function iconPortrait(glyph, color = '#ffd98a') {
  const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d');
  const g = x.createRadialGradient(96, 80, 8, 96, 96, 140); g.addColorStop(0, '#6a4a7a'); g.addColorStop(1, '#2b1c2e'); x.fillStyle = g; x.fillRect(0, 0, 192, 192);
  x.font = 'bold 110px Cinzel, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.shadowColor = '#ffb030'; x.shadowBlur = 24; x.fillText(glyph, 96, 100);
  return c;
}

export function createInteractions(ctx) {
  const { state, audio, ui, npcs, forest, port, scene, camera, player, renderer, voice, engine } = ctx;
  const s = () => state.s;
  const nick = () => state.name;
  const list = [];
  const walkers = [];

  const portrait = id => { const rid = id === 'aldrenCastelo' ? 'aldren' : id; return RETRATOS.has(rid) ? retratoUrl(rid) : renderPortrait(renderer, NPC_DEFS.find(d => d.id === id).preset, 192); };
  /** Rastreador enxuto: a missão principal ativa + até 2 secundárias da região atual; o resto fica só no Diário. */
  const trackerQuests = () => {
    const all = state.quests(), act = all.filter(q => !q.done);
    const zoneOf = (x, z) => islandAt(x, z)?.id || 'main', here = zoneOf(player.pos.x, player.pos.z);
    const main = act.filter(q => q.kind === 'main').slice(0, 1);
    const side = act.filter(q => q.kind !== 'main' && (!q.gpos || zoneOf(q.gpos[0], q.gpos[1]) === here)).slice(0, 2);
    return [...main, ...side].concat(all.filter(q => q.done));
  };
  const refresh = () => { for (const d of NPC_DEFS) npcs.setMarker(d.id, state.markerFor(d.id)); ui.tracker(trackerQuests()); ui.updateHUD(); };
  ctx.refresh = refresh;
  const close = () => ui.closeDialog();
  const talking = (id, v) => { const n = npcs.byId[id]; if (n) n.talking = v; };

  function npcDialog(id, opts) {
    const meta = L.NPC_POSITIONS[id];
    talking(id, true);
    const d = ui.dialog({ name: meta.name, sub: meta.title, speaker: opts.speaker || meta.full || meta.name, title: opts.title || meta.title, portrait: portrait(id), onClose: () => { talking(id, false); voice?.stop(); refresh(); setTimeout(() => window.__syncAskers?.(), 0); } });
    ui.setDialogNpc(id); return d;
  }
  /** Fala (voz + legenda sincronizada). parts = textos exatos dos clipes; shown = legenda. */
  async function speak(dlg, id, shown, parts, acts, animId = id) {
    let r = null; try { r = await voice?.say(id, parts, animId); } catch { r = null; }
    if (dlg.closed) { voice?.stop(); return; }
    dlg.say(shown, acts, { dur: r?.voiced ? r.dur : Math.min(r?.dur ?? 3, 3.2) });   // sem áudio, textos longos (narrativa do Lucas) não demoram mais que ~3 s
  }
  /** Moradores e NPCs de missão sem nada a oferecer agora. */
  /** NPC sem nada novo (sem "!"/"?", já conversado) que NÃO é o alvo atual do guia: prompt discreto e despedida curta. */
  const guideTarget = () => { try { return ctx.guide?.target || null; } catch { return null; } };
  function isIdleNpc(id) {
    const tg = guideTarget(); if (!tg || tg.npc === id) return false;
    return !state.markerFor(id) && Boolean(s().talked['talk-' + id]) && !engine.forNpc(id).length;
  }
  function dimPrompt(on) {
    const p = document.getElementById('prompt'); if (!p || p.dataset.dim === (on ? '1' : '0')) return; p.dataset.dim = on ? '1' : '0';
    p.style.opacity = on ? '0.62' : ''; p.style.fontSize = on ? '15px' : ''; p.style.borderColor = on ? '#8a8a96' : ''; p.style.filter = on ? 'grayscale(0.85)' : '';
  }
  function farewell() {
    const tg = guideTarget(), nome = tg?.npc ? (L.NPC_POSITIONS[tg.npc]?.name || '').split(',')[0] : '';
    return 'Seu caminho segue para ' + (nome || (tg?.kind === 'region' ? tg.text.replace(/^Explore\s+/, '') : tg?.text || 'o seu destino')) + ', boa sorte!';
  }
  function talkResident(id) {
    if (isIdleNpc(id)) { const line = farewell(), dlg = npcDialog(id, {}); speak(dlg, id, line, [line], [{ label: 'Até logo', fn: close }]); return; }
    const def = NPC_DEFS.find(d => d.id === id), line = def.line || IDLE_LINES[id] || RESIDENT_LINES[id] || 'Que o vento lhe seja favorável.';
    state.once('talk-' + id, XP.talk);
    const dlg = npcDialog(id, {});
    speak(dlg, id, greetingFor(nick()) + ' ' + line, [GREETING, line], [{ label: 'Até logo', fn: close }]);
  }
  const questDialogs = createQuestDialogs({
    state, audio, ui, voice, engine, guide: ctx.guide, npcDialog, speak, close, refresh, burst: () => ctx.burst?.(player.pos.clone().setY(player.pos.y + 1.5)),
    afterQuest: () => { placeNpcs(); refresh(); },
  });
  function talkNpc(id) {
    const qs = engine.forNpc(id);
    if (qs.length) questDialogs.open(id, qs[0]); else talkResident(id);
  }
  /** Posição dos NPCs de missão conforme os dados (mundoAberto.quests[].giver.pos): ex. Lia vai para a Oficina depois do encontro 3. */
  const npcCircles = {};
  function placeNpcs() {
    for (const n of npcs.list) {
      const p = engine.npcPosition(n.id); if (!p || Math.hypot(n.home.x - p.x, n.home.z - p.z) < 0.5) continue;
      n.home.set(p.x, groundY(p.x, p.z), p.z); n.group.position.copy(n.home);
      if (n.face === undefined) n.face = 0;
      if (npcCircles[n.id]) npcCircles[n.id].r = 0; npcCircles[n.id] = ctx.collision?.addCircle({ x: p.x, z: p.z, r: 0.5 });
    }
  }
  ctx.placeNpcs = placeNpcs;
  function forestDialog(title, text, extra = [], glyph = '✦', place = 'Floresta dos Marcos') {
    const dlg = ui.dialog({ name: title, sub: place, speaker: place, title, portrait: iconPortrait(glyph), onClose: refresh });
    dlg.say(text, [...extra, { label: 'Fechar', fn: close, cls: 'dark' }]); return dlg;
  }
  function visitMarker(i) {
    const first = state.forestMarker(i);
    const [frac, desc] = MARKER_TEXT[i];
    forestDialog('Marco ' + frac, desc + ' (' + s().forest.markers.filter(Boolean).length + ' de 3 registrados)', [], frac);
    if (first) audio.marker();
  }
  function gameDialog(title, sub, fn, glyph, copy = null) {
    const dlg = ui.dialog({ name: title, sub, speaker: sub, title, portrait: iconPortrait(glyph), onClose: refresh });
    const area = el('div'); dlg.body.append(area);
    const gctx = { state, audio, onClose: close, onBridgeRepaired: () => {}, copy };
    const reopen = () => { ui.closeDialog(true); openGame(title, sub, fn, glyph, copy); };
    gctx.reopen = reopen;
    const t = fn(gctx, area, text => { dlg.text.textContent = text; }, reopen);
    dlg.setTitle(t); return dlg;
  }
  const openGame = (...a) => gameDialog(...a);
  function gateDialog() {
    const f = s().forest, open = engine.isDone('E06');
    const dlg = forestDialog('Portão dos Curandeiros', open
      ? 'A trilha está orientada e o portão se abre. A Aldeia dos Curandeiros aguarda adiante; a estrada continua para o norte.'
      : 'O portão está fechado até a trilha estar orientada. Converse com Nara e conclua o encontro dos dois registros.', [], '⌂');
    if (open) {
      if (!f.gate) { state.setGate(); }
      dlg.button('Ver o mapa →', () => { ui.closeDialog(true); ui.openModal('map'); });
    }
  }

  // ---------- registro de interativos ----------
  for (const d of NPC_DEFS) {
    const meta = L.NPC_POSITIONS[d.id]; if (!meta) continue;
    list.push({
      id: d.id, kind: 'npc', reach: 4.3, pos: () => npcs.byId[d.id].group.position, height: 1.5, enabled: d.lazy ? () => Boolean(npcs.byId[d.id]) : undefined,
      label: () => { const idle = isIdleNpc(d.id); return idle ? 'Conversar' : 'Conversar com ' + meta.name.split(',')[0]; }, sub: () => isIdleNpc(d.id) ? '' : state.markerFor(d.id)?.startsWith('!') ? 'Tem algo a dizer' : state.markerFor(d.id) === '?' ? 'Tem uma resposta para você' : meta.title,
      act: () => talkNpc(d.id),
    });
  }
  L.FOREST_POINTS.markers.forEach((m, i) => list.push({
    id: 'marco' + i, kind: 'obj', reach: 3.6, pos: () => new THREE.Vector3(m.x, groundY(m.x, m.z), m.z), height: 1.4,
    label: () => s().forest.markers[i] ? 'Reler o marco ' + MARKER_TEXT[i][0] : 'Registrar o marco ' + MARKER_TEXT[i][0], sub: () => 'Marco de pedra', act: () => visitMarker(i),
  }));
  const B = L.FOREST_POINTS.bench, P = L.FOREST_POINTS.post, G = L.FOREST_POINTS.gate, LG = L.FOREST_POINTS.lagoonSpot;
  list.push({ id: 'bancada', kind: 'obj', reach: 4, pos: () => new THREE.Vector3(B.x, groundY(B.x, B.z), B.z), height: 1, label: () => 'Usar a bancada da ponte', sub: () => s().forest.bridge ? 'Ponte restaurada' : 'Ponte partida', act: () => gameDialog('Bancada da ponte', 'Floresta dos Marcos', bridgeGame, '⌗') });
  list.push({ id: 'posto', kind: 'obj', reach: 4.5, pos: () => new THREE.Vector3(P.x, groundY(P.x, P.z), P.z), height: 1, label: () => 'Examinar o posto de provisões', sub: () => 'Abrigo da trilha', act: () => forestDialog('Posto de provisões', 'As prateleiras do abrigo estão quase vazias: as reservas desta trilha foram levadas para a cozinha comunitária da Aldeia dos Curandeiros, além do portão. É lá que três sacos padrão esperam alguém que saiba qual abrir primeiro.', [], '⚖') });
  list.push({ id: 'portao', kind: 'obj', reach: 7, pos: () => new THREE.Vector3(G.x, groundY(G.x, G.z), G.z), height: 2, label: () => 'Examinar o portão', sub: () => 'Portão dos Curandeiros', act: gateDialog });
  list.push({ id: 'lagoa', kind: 'obj', reach: 6, pos: () => new THREE.Vector3(LG.x, groundY(LG.x, LG.z), LG.z), height: 0.5, label: () => 'Observar a lagoa', sub: () => 'Clareira da lagoa', act: () => forestDialog('Lagoa da clareira', 'Este desvio acompanha a margem da água. A ponte partida está no ramal do meio, depois da bifurcação.', [], '≈') });

  // ---------- estações das ilhas (zones/*.js: ctx.stations) ----------
  const SUPPLIES_COPY = { title: 'Cozinha comunitária', closed: 'A cozinha ainda não recebeu a trilha reparada: atravesse a ponte da floresta primeiro.', done: 'As reservas estão na ordem. Converse com a responsável pela cozinha para conferir o que você aprendeu.', intro: 'Os três sacos têm a mesma capacidade. Escolha primeiro o que contém menos e depois organize os outros em ordem crescente.', ready: 'As reservas estão prontas: o saco que contém menos será aberto primeiro.', back: 'Voltar à cozinha' };
  for (const st of ctx.stations || []) {
    const [sx, sz] = st.pos;
    list.push({
      id: st.id, kind: 'obj', reach: st.reach || 4, pos: () => new THREE.Vector3(sx, groundY(sx, sz), sz), height: 1,
      label: () => st.label, sub: () => st.sub,
      act: () => {
        if (st.kind === 'supplies') gameDialog(SUPPLIES_COPY.title, st.sub === 'Cozinha comunitária' ? 'Aldeia dos Curandeiros' : st.sub, suppliesGame, '⚖', SUPPLIES_COPY);
        else forestDialog(st.title, typeof st.text === 'function' ? st.text() : st.text, [], st.glyph || '✦', ZONES.find(z => z.id === (st.zone || 'aldeia'))?.name || st.sub);
      },
    });
  }

  // ---------- colecionáveis ----------
  const colGroup = new THREE.Group(); colGroup.name = 'collectibles'; scene.add(colGroup);
  const baseMat = {
    chest: new THREE.MeshStandardMaterial({ color: '#8a5a2a', roughness: 0.7 }), lid: new THREE.MeshStandardMaterial({ color: '#a8702e', roughness: 0.6 }),
    gold: new THREE.MeshStandardMaterial({ color: '#e8b648', metalness: 0.7, roughness: 0.3 }),
    shell: new THREE.MeshStandardMaterial({ color: '#ffd873', emissive: '#a86a10', emissiveIntensity: 1.2, roughness: 0.35 }),
    view: new THREE.MeshStandardMaterial({ color: '#d6c6a0', roughness: 0.9 }),
  };
  const collectibles = [];
  for (const c of COLLECTIBLES) {
    if (s().found[c.id]) continue;
    const y = groundY(c.x, c.z); const g = new THREE.Group(); g.position.set(c.x, y, c.z);
    if (c.kind === 'chest') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.5), baseMat.chest); b.position.y = 0.23; b.castShadow = true;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), baseMat.lid); lid.position.y = 0.45; lid.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.52), baseMat.gold); band.position.y = 0.25;
      g.add(b, lid, band);
    } else if (c.kind === 'shell') {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), baseMat.shell); m.scale.set(1, 0.6, 1); m.position.y = 0.16; g.add(m);
    } else {
      for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.9 - k * 0.18, 0.28, 0.9 - k * 0.18), baseMat.view); st.position.y = 0.14 + k * 0.27; st.rotation.y = k * 0.5; st.castShadow = true; g.add(st); }
      const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), baseMat.shell); fl.position.y = 1.5; g.add(fl); g.userData.float = fl;
    }
    const sp = createSparkles({ count: 14, radius: 0.5, height: c.kind === 'view' ? 2.4 : 1.4, color: new THREE.Color().setRGB(2.4, 1.8, 0.6), size: 0.18 }); g.add(sp);
    colGroup.add(g); collectibles.push({ def: c, g });
    list.push({
      id: c.id, kind: 'collect', reach: c.kind === 'view' ? 4 : 2.8, pos: () => g.position, height: 0.4,
      enabled: () => !s().found[c.id], label: () => c.kind === 'view' ? 'Admirar o ' + c.label.toLowerCase() : 'Recolher: ' + c.label, sub: () => '+' + c.xp + ' XP',
      act: () => {
        s().found[c.id] = true; state.addXP(c.xp, 'found'); state.save(); audio.marker(); colGroup.remove(g);
        ui.toast('<b>' + c.label + '</b> — ' + c.text, 6500);
        ctx.burst?.(g.position);
      },
    });
  }

  // ---------- aldeões ambulantes (vida no porto) ----------
  const routes = [
    { preset: 'aldeao1', name: 'Morador', pts: [[-30, 53], [-10, 53], [10, 53], [30, 53], [10, 53], [-10, 53]], speed: 1.15 },
    { preset: 'aldeao2', name: 'Moradora', pts: [[-52, 12], [-52, 28], [-40, 26], [-52, 40], [-52, 26]], speed: 1.0 },
    { preset: 'aldeao3', name: 'Moradora', pts: [[52, 12], [52, 28], [40, 26], [52, 40], [52, 26]], speed: 1.05 },
    { preset: 'aldeao1', name: 'Estivador', pts: [[-46, 62], [-46, 88], [-46, 62]], speed: 0.9 },
    { preset: 'aldeao2', name: 'Marinheira', pts: [[40, 62], [40, 84], [40, 62]], speed: 0.95 },
  ];
  const lines = QUEST_LINES.aldeao;
  routes.forEach((r, i) => {
    const def = { id: 'walker' + i, voiceId: r.preset, preset: r.preset, role: 'walker', route: true };
    const n = npcs.add(def, { x: r.pts[0][0], z: r.pts[0][1] }, 0, { name: r.name, title: 'Porto dos Ventos' });
    n.plate.visible = false; walkers.push({ n, r, k: 1, line: lines[i % lines.length] });
    list.push({
      id: def.id, kind: 'npc', reach: 3.2, pos: () => n.group.position, height: 1.5, label: () => 'Cumprimentar ' + r.name.toLowerCase(), sub: () => 'Porto dos Ventos',
      act: () => {
        const dlg = ui.dialog({ name: r.name, sub: 'Porto dos Ventos', speaker: r.name, title: 'Uma conversa rápida', portrait: RETRATOS.has(r.preset) ? retratoUrl(r.preset) : renderPortrait(renderer, r.preset, 192), onClose: () => { n.talking = false; voice?.stop(); } });
        n.talking = true; ui.setDialogNpc(def.id); const now = lines.filter(l => !/escadaria norte fica trancada/.test(l) || !engine.isDone('E04')), ln = now[(i + Math.floor(Math.random() * 3)) % now.length];   // a fala da escadaria trancada só vale antes de E04 speak(dlg, r.preset, greetingFor(nick()) + ' ' + ln, [GREETING, ln], [{ label: 'Até logo', fn: close }], def.id);
      },
    });
  });

  function updateWalkers(dt) {
    for (const w of walkers) {
      const n = w.n; if (!n.group.visible || n.talking) { n.walking = 0; continue; }
      const gp = n.group.position, tgt = w.r.pts[w.k % w.r.pts.length];
      const dx = tgt[0] - gp.x, dz = tgt[1] - gp.z, d = Math.hypot(dx, dz);
      if (d < 0.4) { w.k++; n.walking = 0; continue; }
      const step = Math.min(d, w.r.speed * dt);
      gp.x += dx / d * step; gp.z += dz / d * step; gp.y = groundY(gp.x, gp.z);
      n.yawTarget = Math.atan2(dx, dz); n.walking = 0.6;
    }
  }

  // ---------- alvo atual ----------
  const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
  function current() {
    fwd.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    let best = null, bd = 1e9;
    for (const it of list) {
      if (it.enabled && !it.enabled()) continue;
      const p = it.pos(); const dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d > it.reach || Math.abs(p.y - player.pos.y) > 3.2) continue;
      tmp.set(dx, 0, dz).normalize();
      const dot = tmp.x * fwd.x + tmp.z * fwd.z / Math.max(0.0001, Math.hypot(fwd.x, fwd.z)) * 1;
      const facing = (tmp.x * fwd.x + tmp.z * fwd.z) / Math.max(0.0001, Math.hypot(fwd.x, fwd.z));
      if (facing < 0.5) continue;   // o alvo precisa estar à frente (ângulo < 60°), mesmo colado ao jogador
      const score = d - facing * 1.5;
      if (score < bd) { bd = score; best = it; }
    }
    dimPrompt(Boolean(best && best.kind === 'npc' && isIdleNpc(best.id)));   // idempotente: vale qualquer que seja a ordem das chamadas no quadro
    return best;
  }

  // ---------- descoberta ----------
  let acc = 0, savedAt = 0;
  function discover(dt, nowSec) {
    acc += dt; if (acc < 0.25) return; acc = 0;
    const px = player.pos.x, pz = player.pos.z;
    ctx.fog.reveal(px, pz, 40);
    for (const a of AREAS) {
      if (s().areas[a.id]) continue;
      { const ia = islandAt(a.x, a.z); if (ia && !s().areas['zona-' + ia.id]) continue; } // a faixa da ilha vem antes da faixa da sub-área
      if (Math.hypot(px - a.x, pz - a.z) < a.r) {
        s().areas[a.id] = true; state.addXP(a.xp, 'area'); audio.marker();
        ui.banner(a.name, 'Área descoberta  ·  +' + a.xp + ' XP', 4200);
        state.save();
      }
    }
    for (const w of state.waypoints()) { const d = Math.hypot(px - w.x, pz - w.z); if (d < 40 && !s().disc[w.key]) s().disc[w.key] = true; }
    for (const d of NPC_DEFS) { if (d.lazy && !npcs.byId[d.id]) continue; const m = L.NPC_POSITIONS[d.id]; if (Math.hypot(px - m.x, pz - m.z) < 45) s().disc['npc-' + d.id] = true; }
    if (nowSec - savedAt > 6) { savedAt = nowSec; s().fog = ctx.fog.serialize(); s().pos = { x: px, z: pz, yaw: player.yaw }; state.save(); }
  }
  /** Marcadores visíveis (bússola/minimapa): só após descobertos ou perto (~60 m). */
  function visibleWaypoints() {
    const g = ctx.guide?.waypoint();   // o próximo passo do guia aparece sempre (bússola, minimapa, mapa), destacado
    const base = s().talked.met ? state.waypoints().filter(w => (s().disc[w.key] || Math.hypot(player.pos.x - w.x, player.pos.z - w.z) < 60) && !(g && Math.hypot(w.x - g.x, w.z - g.z) < 1)) : [];
    return g ? [...base, g] : base;
  }
  function npcMarks() {
    const out = [];
    for (const d of NPC_DEFS) {
      const m = state.markerFor(d.id); if (!m || (d.lazy && !npcs.byId[d.id])) continue; const p = L.NPC_POSITIONS[d.id];
      if (s().disc['npc-' + d.id] || Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 60) out.push({ x: p.x, z: p.z, m: m === '!s' ? '!' : m });
    }
    return out;
  }

  function animate(t, dt) {
    updateWalkers(dt);
    for (const c of collectibles) { c.g.rotation.y += dt * 0.6; if (c.g.userData.float) c.g.userData.float.position.y = 1.5 + Math.sin(t * 2) * 0.1; }
  }

  return { list, current, refresh, discover, visibleWaypoints, npcMarks, animate, talkNpc, placeNpcs, forestDialog };
}
