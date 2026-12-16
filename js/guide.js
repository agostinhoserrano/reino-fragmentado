// Guia do jogador: SEMPRE um único "próximo passo" calculado do estado do motor de missões, mostrado de cinco jeitos:
//  1) rastreador ("PRÓXIMO PASSO": Fale com X, lugar, distância);  2) marcador dourado sobre o alvo (DOM projetado: aparece através de
//  obstáculos, com distância) e seta na borda da tela quando o alvo está fora de quadro; ícone na bússola/minimapa/mapa (via visibleWaypoints);
//  3) trilha de luz (Points, 1 chamada) + coluna de luz e anel no alvo (2 chamadas): do jogador até o alvo, pela "espinha" de caminhos do
//  mundo (escadaria, trilha da floresta, pontes e estradas das ilhas) ou em linha reta dentro da mesma região;
//  4) frase do NPC em termos do mundo (phrase/phraseNext) para o fim dos diálogos;  5) dicas de controle contextuais (uma por vez).
// Custo no desenho: ≤ 3 chamadas e ~150 triângulos. Nada aqui mexe em texto canônico dos encontros.
import * as THREE from 'three';
import * as L from './world/layout.js?v=d39fd54fb3';
import { groundY } from './world/terrain.js?v=d39fd54fb3';
import { islandAt } from './world/island-shape.js?v=d39fd54fb3';
import { BRIDGES } from './world/bridges.js?v=d39fd54fb3';
import { ZONES } from './data/content.js?v=d39fd54fb3';
import { refName, cap } from './names.js?v=d39fd54fb3';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LS_TIPS = 'reino3d-dicas', LS_TRAIL = 'reino3d-guia-luz';
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };

// ---------- espinha de caminhos do mundo ----------
/** Sequência única Porto -> Floresta -> Aldeia -> Forja -> Colinas -> Fortaleza -> Castelo. Nós com `label` são marcos que a frase cita. */
const SPINE = [];
{
  const add = (x, z, label) => SPINE.push({ x, z, label });
  add(0, 40); add(0, -5, 'a escadaria'); add(0, -31);
  for (const p of L.FOREST_PATHS[0].pts.slice(1)) add(p[0], p[1], p[1] === -150 ? 'a ponte da floresta' : undefined);
  const br = id => BRIDGES.find(b => b.id === id), bridge = (id, label) => br(id).pts.forEach((p, i) => add(p[0], p[1], i === 0 ? label : undefined));
  bridge('estrada-velha', 'a Estrada Velha');
  for (const p of [[31, -290], [33, -318], [35, -345], [40, -346], [70, -348]]) add(p[0], p[1]);
  bridge('ponte-brasas', 'a Ponte das Brasas');
  for (const p of [[250, -344], [290, -340], [300, -340], [314, -328], [322, -296]]) add(p[0], p[1]);
  bridge('passagem', 'a Passagem');
  for (const p of [[331, -214], [323, -192], [333, -172], [330, -152], [336, -128], [324, -106], [333, -90]]) add(p[0], p[1]);
  bridge('travessia', 'a Travessia');
  for (const p of [[323, -14], [320, 8], [292, 2], [262, -4]]) add(p[0], p[1]);
  bridge('ponte-aurora', 'a Ponte da Aurora');
  for (const p of [[190, -103], [176, -113], [165, -124], [165, -150], [165, -178]]) add(p[0], p[1]);
}
const regionId = (x, z) => islandAt(x, z)?.id || (z < -34 ? 'floresta' : 'porto');
const IN = { porto: 'no Porto dos Ventos', floresta: 'na Floresta dos Marcos', aldeia: 'na Aldeia dos Curandeiros', forja: 'na Forja das Centelhas', colinas: 'nas Colinas das Travessias', eclipse: 'na Fortaleza do Eclipse', castelo: 'no Castelo da Aurora' };
const CARD = [['ao norte', 0], ['a nordeste', 45], ['a leste', 90], ['a sudeste', 135], ['ao sul', 180], ['a sudoeste', 225], ['a oeste', 270], ['a noroeste', 315]];
/** Ponto cardeal do ponto 0 para o ponto 1 (+x leste, -z norte). */
const cardinal = (x0, z0, x1, z1) => CARD[Math.round(((Math.atan2(x1 - x0, -(z1 - z0)) * 180 / Math.PI + 360) % 360) / 45) % 8][0];

function projectSpine(x, z) {
  let best = null;
  for (let i = 0; i < SPINE.length - 1; i++) {
    const a = SPINE[i], b = SPINE[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { i, x: px, z: pz, d };
  }
  return best;
}
// ---------- caminho a pé: A* em grade sobre colisão real (ruas preferidas), com atalhos por linha de visada ----------
const colis = () => (typeof window !== 'undefined' ? window.__reino?.collision : null) || null;
const STREET_PTS = (() => {   // ruas do Porto amostradas a cada 2 m: custo menor em cima delas
  const out = [];
  for (const st of L.STREETS) for (let i = 0; i < st.pts.length - 1; i++) {
    const [x0, z0] = st.pts[i], [x1, z1] = st.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2));
    for (let k = 0; k <= n; k++) out.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, st.w / 2 + 1]);
  }
  return out;
})();
const onStreet = (x, z) => { if (z < -6 || z > 70 || Math.abs(x) > 90) return false; for (const p of STREET_PTS) if (Math.abs(p[0] - x) < p[2] && Math.abs(p[1] - z) < p[2]) return true; return false; };
const PAD = 0.9, LOS_PAD = 0.55;
const solid = (c, x, z, pad) => c.inside(x, z, pad) || groundY(x, z) < 0.3;
/** true se o segmento a-b não cruza colisor (amostra a cada 0.5 m). */
export function clearSeg(a, b, pad = LOS_PAD) {
  const c = colis(); if (!c) return true;
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
  for (let k = 1; k < n; k++) { const t = k / n; if (solid(c, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, pad)) return false; }
  return true;
}
/** Pontos intermediários (sem as pontas) de um caminho de a a b que contorna casas/barracas: retorna [] se a reta serve. */
export function walkPath(a, b) {
  const c = colis(), D = Math.hypot(b.x - a.x, b.z - a.z);
  if (!c || D < 2 || clearSeg(a, b)) return [];
  const M = 22, x0 = Math.min(a.x, b.x) - M, z0 = Math.min(a.z, b.z) - M, W = Math.abs(a.x - b.x) + 2 * M, H = Math.abs(a.z - b.z) + 2 * M;
  const cs = Math.max(1.5, Math.max(W, H) / 130), nx = Math.ceil(W / cs) + 1, nz = Math.ceil(H / cs) + 1;
  if (nx * nz > 20000) return [];
  const idx = (i, j) => j * nx + i, px = i => x0 + i * cs, pz = j => z0 + j * cs;
  const state = new Int8Array(nx * nz), g = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1);
  const si = Math.round((a.x - x0) / cs), sj = Math.round((a.z - z0) / cs), ti = Math.round((b.x - x0) / cs), tj = Math.round((b.z - z0) / cs), S = idx(si, sj), T = idx(ti, tj);
  const free = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return false; const k = idx(i, j); if (k === S || k === T) return true; if (!state[k]) { const x = px(i), z = pz(j); state[k] = solid(c, x, z, Math.hypot(x - a.x, z - a.z) < 3 || Math.hypot(x - b.x, z - b.z) < 3 ? 0.3 : PAD) ? 2 : 1; } return state[k] === 1; };
  const h = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * cs; };
  const heap = [], push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  g[S] = 0; push(S, h(si, sj)); let found = false;
  while (heap.length) {
    const k = pop(); if (k === T) { found = true; break; }
    const i = k % nx, j = (k - i) / nx;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj;
      if (!free(ni, nj) || (di && dj && (!free(i + di, j) || !free(i, j + dj)))) continue;
      const q = idx(ni, nj), w = Math.hypot(di, dj) * cs * (onStreet(px(ni), pz(nj)) ? 1 : 1.5), ng = g[k] + w;
      if (ng < g[q]) { g[q] = ng; from[q] = k; push(q, ng + h(ni, nj)); }
    }
  }
  if (!found) return [];
  let raw = []; for (let k = T; k !== -1; k = from[k]) raw.push({ x: k === S ? a.x : k === T ? b.x : px(k % nx), z: k === S ? a.z : k === T ? b.z : pz((k - (k % nx)) / nx) });
  raw.reverse();
  const out = [{ x: a.x, z: a.z }]; let at = 0;   // puxa o fio: o ponto mais longe com linha de visada
  while (at < raw.length - 1) { let nxt = at + 1; for (let k = raw.length - 1; k > at + 1; k--) if (clearSeg(raw[at], raw[k], PAD - 0.2)) { nxt = k; break; } out.push(raw[nxt]); at = nxt; }
  return out.slice(1, -1);
}
/** Rota do ponto a ao ponto b: dentro da mesma região, a pé (contornando casas); entre regiões, pela espinha. Retorna { pts, cum, len }. */
export function routeBetween(a, b) {
  const ra = regionId(a.x, a.z), rb = regionId(b.x, b.z), near = Math.hypot(a.x - b.x, a.z - b.z) < 30;
  const pts = [{ x: a.x, z: a.z }];
  const go = q => { const p = pts[pts.length - 1]; const rp = regionId(p.x, p.z); if (rp === regionId(q.x, q.z) && rp !== 'floresta') for (const m of walkPath(p, q)) pts.push(m); pts.push(q); };   // contorna casas/barracas (Porto e ilhas; a floresta tem trilhas livres)
  if (!(ra === rb && (ra !== 'floresta' || near))) {
    const pa = projectSpine(a.x, a.z), pb = projectSpine(b.x, b.z);
    go({ x: pa.x, z: pa.z });
    if (pa.i <= pb.i) for (let k = pa.i + 1; k <= pb.i; k++) go(SPINE[k]); else for (let k = pa.i; k > pb.i; k--) go(SPINE[k]);
    go({ x: pb.x, z: pb.z });
  }
  go({ x: b.x, z: b.z });
  const out = [pts[0]], cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], q = out[out.length - 1], d = Math.hypot(p.x - q.x, p.z - q.z);
    if (d < 0.05 && i < pts.length - 1) { if (p.label && !q.label) out[out.length - 1] = { ...q, label: p.label }; continue; }
    out.push(p); cum.push(cum[cum.length - 1] + d);
  }
  return { pts: out, cum, len: cum[cum.length - 1] };
}

export { refName };
const sparkTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,236,170,.85)'); g.addColorStop(0.6, 'rgba(255,190,70,.25)'); g.addColorStop(1, 'rgba(255,170,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

const TIPS = [
  { id: 'andar', pc: '<span class="k">W</span><span class="k">A</span><span class="k">S</span><span class="k">D</span> Andar', touch: 'Arraste o dedo no lado esquerdo da tela para andar', max: 90 },
  { id: 'olhar', pc: 'Mova o mouse para olhar ao redor', touch: 'Arraste o dedo no lado direito da tela para olhar', max: 30 },
  { id: 'falar', pc: '<span class="k">E</span> Falar com quem tem o sinal <b>!</b>', touch: 'Toque em <b>Falar</b> para conversar', max: 30 },
  { id: 'luz', pc: '<span class="k">G</span> Liga e desliga a luz-guia no chão', touch: 'Toque em <b>Luz</b> para ligar ou desligar a luz-guia', max: 25 },
  { id: 'diario', pc: '<span class="k">J</span> Abre o Diário de missões', touch: 'Toque em <b>Diário</b> para ver as missões', max: 25 },
  { id: 'perdido', pc: 'Perdido? Siga a <b>luz dourada</b> ou o losango da bússola. <span class="k">G</span> luz <span class="k">M</span> mapa', touch: 'Perdido? Siga a <b>luz dourada</b>. Botão <b>Luz</b> liga e desliga; <b>Mapa</b> mostra o destino', max: 16, repeat: true },
  { id: 'mapa', pc: '<span class="k">M</span> Abre o mapa: a estrela dourada é o seu destino', touch: 'Toque em <b>Mapa</b>: a estrela dourada é o seu destino', max: 25 },
];

export function createGuide({ scene, camera, player, state, engine, ui, npcs, zonesName, busy = () => false, getInteract = () => null }) {
  const dbg = { hold: false, force: null };
  const mundo = engine.d.mundo, touchMode = document.body.classList.contains('touch');
  let now = 0, acc = 0, target = null, route = null, lastRoutePos = null, lastRouteAt = -9, best = Infinity, lastProgress = 0, assistUntil = -1;
  let mode = lsGet(LS_TRAIL, 'auto'); if (!['auto', 'on', 'off'].includes(mode)) mode = 'auto';
  let trailShown = false, markerMode = 'hidden', lastNext = '', userToggleAt = -99, dist = 0, sampleLen = 0;
  const seen = lsGet(LS_TIPS, null) || (state.s.playTime > 180 ? Object.fromEntries(TIPS.map(t => [t.id, 1])) : {});

  // ---------- 3D: trilha de luz, coluna e anel ----------
  const N = 110, SP = 0.9, SPAN = N * SP, STEP = 1.2, MAXS = 98;
  const tgeo = new THREE.BufferGeometry(), tpos = new Float32Array(N * 3), tcol = new Float32Array(N * 3);
  tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3).setUsage(THREE.DynamicDrawUsage)); tgeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3).setUsage(THREE.DynamicDrawUsage));
  const tmat = new THREE.PointsMaterial({ size: 0.62, map: sparkTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
  const trail = new THREE.Points(tgeo, tmat); trail.name = 'guide-trail'; trail.frustumCulled = false; trail.visible = false; trail.renderOrder = 5; scene.add(trail);
  const sx = new Float32Array(Math.ceil(MAXS / STEP) + 2), sz = new Float32Array(sx.length), sy = new Float32Array(sx.length);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 }, uFade: { value: 0 } },
    vertexShader: 'varying float vH; varying vec2 vUv; void main(){ vH = position.y / 70.0; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; uniform float uFade; varying float vH; varying vec2 vUv; void main(){ float a = pow(clamp(1.0 - vH, 0.0, 1.0), 1.7) * (0.8 + 0.2 * sin(uTime * 2.2 + vH * 7.0)) * uFade; gl_FragColor = vec4(vec3(1.0, 0.76, 0.28) * 1.5 * a, a); }',
  });
  const ringMat = beamMat.clone(); ringMat.fragmentShader = 'uniform float uTime; uniform float uFade; varying float vH; varying vec2 vUv; void main(){ float a = (0.55 + 0.35 * sin(uTime * 3.0)) * uFade; gl_FragColor = vec4(vec3(1.0, 0.78, 0.3) * 1.4 * a, a); }';
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 70, 10, 1, true).translate(0, 35, 0), beamMat);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.7, 28).rotateX(-Math.PI / 2), ringMat);
  beam.frustumCulled = ring.frustumCulled = false; beam.renderOrder = ring.renderOrder = 5;
  const beamGroup = new THREE.Group(); beamGroup.name = 'guide-beam'; beamGroup.visible = false; beamGroup.add(beam, ring); scene.add(beamGroup);

  // ---------- alvo ----------
  const pending = o => !o.done && !o.locked && o.target;
  /** O único próximo passo: principal pronta/aberta > principal disponível > secundária pronta/aberta > secundária disponível > região nova. */
  function pickTarget() {
    if (dbg.force) return { quest: null, npc: null, title: '', ...dbg.force, key: 'force|' + dbg.force.x + ',' + dbg.force.z };
    const rank = q => (q.kind === 'main' ? 0 : 4) + ({ ready: 0, open: 1, available: 2 }[q.status] ?? 3);
    const qs = engine.objectives().filter(q => !q.done && q.status !== 'locked').map((q, i) => ({ q, i, r: rank(q) })).sort((a, b) => a.r - b.r || a.i - b.i);
    for (const { q } of qs) {
      const o = q.objectives.find(pending); if (!o) continue;
      const npc = o.npc || null, meta = npc ? L.NPC_POSITIONS[npc] : null, live = npc ? npcs?.byId?.[npc]?.group?.position : null;   // NPC vivo em cena (npcMoves); layout só se ainda não existe
      return { x: live ? live.x : o.target.x, z: live ? live.z : o.target.z, key: o.key + '|' + o.text, quest: q.id, kind: npc ? 'npc' : 'station', npc, text: o.text, title: meta?.title || '' };
    }
    for (const z of ZONES) if (z.built && z.id !== 'porto' && z.id !== 'floresta' && !state.s.areas['zona-' + z.id]) return { x: z.spawn.x, z: z.spawn.z, key: 'regiao-' + z.id, quest: null, kind: 'region', npc: null, text: 'Explore ' + z.name, title: '' };
    return null;
  }
  function recompute(force = false) {
    const tg = pickTarget();
    if ((tg?.key || null) !== (target?.key || null)) { best = Infinity; lastProgress = now; lastRoutePos = null; }
    target = tg;
    if (!tg) { route = null; dist = 0; return; }
    const p = player.pos;
    if (force || !lastRoutePos || Math.hypot(p.x - lastRoutePos.x, p.z - lastRoutePos.z) > 1.2 || now - lastRouteAt > 1.2) {
      route = routeBetween(p, tg); lastRoutePos = { x: p.x, z: p.z }; lastRouteAt = now;
      if (trailShown) sample();
    }
    dist = route ? route.len : 0;
  }
  function sample() {
    const { pts, cum, len } = route; let seg = 0, k = 0, prev = null;
    for (let s = 0; s <= Math.min(len, MAXS); s += STEP, k++) {
      while (seg < pts.length - 2 && cum[seg + 1] < s) seg++;
      const t = clamp((s - cum[seg]) / ((cum[seg + 1] - cum[seg]) || 1), 0, 1), x = pts[seg].x + (pts[seg + 1].x - pts[seg].x) * t, z = pts[seg].z + (pts[seg + 1].z - pts[seg].z) * t, y = groundY(x, z);
      if (prev !== null && y < prev - 2.2) break;   // vão de ponte fechada: a trilha termina na borda
      sx[k] = x; sz[k] = z; sy[k] = y; prev = y;
    }
    sampleLen = Math.max(0, (k - 1) * STEP);
  }

  // ---------- trilha: liga sozinha nos primeiros minutos e quando o jogador está parado/perdido ----------
  const early = () => state.s.playTime < 300;
  const stalled = () => now - lastProgress > 40;
  const wantTrail = () => mode === 'on' || (mode === 'auto' && (early() || stalled() || now < assistUntil));

  // ---------- marcador DOM ----------
  const mk = $('guide-mark'), mkIco = mk?.querySelector('.gm-ico'), mkArrow = mk?.querySelector('.gm-arrow'), mkD = mk?.querySelector('.gm-d');
  const v3 = new THREE.Vector3(); let avoidRects = [], avoidAt = -9;
  /** O losango/seta e a pílula de distância não ficam sobre o minimapa, o rótulo da zona sob ele nem os botões de toque: empurra para fora (desktop e toque). */
  function avoidHud(px, py) {
    if (now - avoidAt > 0.5) {
      avoidAt = now; avoidRects = ['mm', 'zone-label', 'nextstep', 'tbtns'].map($).filter(e => e && !e.hidden).map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
    }
    const mx = touchMode ? 36 : 44, mt = 56, mb = 42, inside = r => px > r.left - mx && px < r.right + mx && py > r.top - mt && py < r.bottom + mb;
    for (let pass = 0; pass < 4; pass++) {
      const r = avoidRects.find(inside); if (!r) break;
      const L = r.left - mx, R = r.right + mx, T = r.top - mt, B = r.bottom + mb;
      // candidatos fora do retângulo, dentro da tela e livres dos outros; o mais próximo vence
      const cand = [[L, py], [R, py], [px, T], [px, B]].map(([x, y]) => [clamp(x, 40, innerWidth - 40), clamp(y, 40, innerHeight - 52)]).filter(([x, y]) => !(x > L && x < R && y > T && y < B));
      const free = cand.filter(([x, y]) => !avoidRects.some(q => x > q.left - mx && x < q.right + mx && y > q.top - mt && y < q.bottom + mb));
      const best = (free.length ? free : cand).sort((u, v) => Math.hypot(u[0] - px, u[1] - py) - Math.hypot(v[0] - px, v[1] - py))[0];
      if (!best) break; px = best[0]; py = best[1];
    }
    return [px, py];
  }
  function placeMarker(show) {
    if (!mk) return;
    if (!show || !target || dist < 4.5) { if (markerMode !== 'hidden') { mk.hidden = true; markerMode = 'hidden'; } return; }
    camera.updateMatrixWorld();
    const W = innerWidth, H = innerHeight, y = groundY(target.x, target.z) + (target.kind === 'npc' ? 3.1 : 2.3);
    v3.set(target.x, y, target.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = v3.z > -0.05;
    let px = 0, py = 0, edge = false, ang = 0;
    if (!behind) {
      v3.set(target.x, y, target.z).project(camera); px = (v3.x * 0.5 + 0.5) * W; py = (-v3.y * 0.5 + 0.5) * H;
      edge = px < 40 || px > W - 40 || py < 80 || py > H - 70;
    } else edge = true;
    if (edge) {
      const mx = touchMode ? 44 : 60, mt = touchMode ? 52 : 92, mb = touchMode ? 56 : 84, cx = W / 2, cy = H / 2;
      let dx, dy;
      if (behind) { v3.set(target.x, y, target.z).applyMatrix4(camera.matrixWorldInverse); dx = Math.abs(v3.x) < 0.05 ? 1 : Math.sign(v3.x); dy = 0.35; }
      else { dx = px - cx; dy = py - cy; }
      const tx = dx > 0 ? (W - mx - cx) / dx : dx < 0 ? (mx - cx) / dx : 1e9, ty = dy > 0 ? (H - mb - cy) / dy : dy < 0 ? (mt - cy) / dy : 1e9, t = Math.min(tx, ty);
      px = cx + dx * t; py = cy + dy * t; ang = Math.atan2(dy, dx);
    }
    [px, py] = avoidHud(px, py);
    const m = edge ? 'edge' : 'mark';
    if (m !== markerMode) { mk.hidden = false; mk.classList.toggle('edge', edge); markerMode = m; }
    mk.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    if (edge && mkArrow) mkArrow.style.transform = `rotate(${ang.toFixed(3)}rad)`;
    const txt = Math.round(dist) + ' m'; if (mkD && mkD.textContent !== txt) mkD.textContent = txt;
  }

  // ---------- rastreador ----------
  const nextEl = $('nextstep');
  function renderNext(show) {
    if (!nextEl) return;
    if (!show || !target) { if (!nextEl.hidden) nextEl.hidden = true; return; }
    const here = zonesName?.(player.pos.x, player.pos.z) || '', there = zonesName?.(target.x, target.z) || '';
    const where = target.kind === 'npc' && target.title && there === here ? target.title : there;
    const d = dist < 5 ? 'você chegou' : Math.round(dist) + ' m';
    const html = `<h4>Próximo passo</h4><div class="nx-t">${target.text}</div><div class="nx-s">${where ? where + ' <i>·</i> ' : ''}<b>${d}</b></div>`;
    if (html !== lastNext) { nextEl.innerHTML = html; lastNext = html; }
    if (nextEl.hidden) nextEl.hidden = false;
  }

  // ---------- frase do NPC ----------
  /** Frase curta em termos do mundo (região + ponto cardeal + marco). Só texto. `from` = onde está quem fala (padrão: o jogador). */
  function phrase(tg = target, from = player.pos) {
    if (!tg) return '';
    const siga = trailShown || wantTrail() ? 'Siga a luz' : 'Siga o marcador dourado', rt = routeBetween(from, tg), rf = regionId(from.x, from.z), rg = regionId(tg.x, tg.z);
    const who = tg.kind === 'npc' ? refName(tg.npc, mundo) : null, land = rt.pts.slice(1, -1).find(p => p.label);
    if (rf !== rg && land) {
      const s1 = `${siga} até ${land.label}, ${cardinal(from.x, from.z, land.x, land.z)}.`;
      return s1 + ' ' + (who ? cap(who) + ' está ' + IN[rg] + ', depois ' + land.label.replace(/^a /, 'da ') + '.' : 'O que você procura fica ' + IN[rg] + ', depois ' + land.label.replace(/^a /, 'da ') + '.');
    }
    const d = rt.len, dir = cardinal(from.x, from.z, tg.x, tg.z);
    if (d < 15) return (who ? cap(who) : 'O lugar') + ' está logo ali, ' + dir + '.';
    return (who ? cap(who) : 'O lugar que você procura') + ' fica ' + dir + ' daqui, a uns ' + Math.max(10, Math.round(d / 10) * 10) + ' metros. ' + siga + ' até lá.';
  }

  // ---------- dicas de controle ----------
  const tipEl = $('tip'); let tip = null, tipAt = 0, cool = 3, tipStart = null, lastModalClose = -99, wasModal = false;
  /** Travado (sem progresso)? sugere contornar pela rua, na direção do próximo ponto da rota. */
  const stallHint = () => {
    if (!route || route.pts.length < 3) return '';
    const p = player.pos, n = route.pts.slice(1).find(q => Math.hypot(q.x - p.x, q.z - p.z) > 4) || route.pts[1];
    return `Travou? <b>Contorne pela rua</b>, ${cardinal(p.x, p.z, n.x, n.z)}. Siga a <b>luz dourada</b>`;
  };
  const showTip = t => {
    if (!tipEl) return; tip = t; tipAt = now; tipStart = { x: player.pos.x, z: player.pos.z, yaw: player.yaw, pitch: player.pitch };
    tipEl.innerHTML = t.id === 'perdido' && stallHint() || (touchMode ? t.touch : t.pc); tipEl.classList.remove('ok'); tipEl.hidden = false; void tipEl.offsetWidth; tipEl.classList.add('on'); tipEl.dataset.tip = t.id;
  };
  const endTip = (ok) => {
    if (!tip) return; const id = tip.id, tip0 = tip; tip = null; cool = now + 6;
    if (ok !== 'pause' && !tip0.repeat) { seen[id] = 1; lsSet(LS_TIPS, seen); }
    if (ok === true) { tipEl.classList.add('ok'); setTimeout(() => { if (!tip) { tipEl.classList.remove('on'); setTimeout(() => { if (!tip) tipEl.hidden = true; }, 400); } }, 500); }
    else { tipEl.classList.remove('on'); setTimeout(() => { if (!tip) tipEl.hidden = true; }, 400); }
  };
  const tipDone = t => {
    const dx = player.pos.x - tipStart.x, dz = player.pos.z - tipStart.z;
    if (t.id === 'andar') { const k = player.keys; return Boolean(k && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some(c => k.has(c))) || Math.abs(player.touch?.mx || 0) + Math.abs(player.touch?.mz || 0) > 0.2; }
    if (t.id === 'olhar') return Math.abs(player.yaw - tipStart.yaw) > 0.5 || Math.abs(player.pitch - tipStart.pitch) > 0.25;
    if (t.id === 'falar') return ui.modal === 'dialog';
    if (t.id === 'luz') return userToggleAt >= tipAt;
    if (t.id === 'diario') return ui.modal === 'journal';
    if (t.id === 'mapa') return ui.modal === 'map';
    if (t.id === 'perdido') return !stalled();
    return false;
  };
  const tipReady = (t, it) => {
    if (t.id === 'andar') return now > 1.5;
    if (t.id === 'olhar') return seen.andar && now > 4;
    if (t.id === 'falar') return Boolean(it) && now > 3;
    if (t.id === 'luz') return seen.andar && trailShown;
    if (t.id === 'diario') return seen.andar && Object.keys(engine.s.opened || {}).length > 0 && now - lastModalClose > 8;
    if (t.id === 'mapa') return seen.diario && now - lastModalClose > 8;
    return false;
  };
  let nextStallTip = 0;
  function tipsTick(play, it) {
    const blocked = !play || ui.isModal() || busy() || dbg.hold;
    const modal = ui.isModal(); if (wasModal && !modal) lastModalClose = now; wasModal = modal;
    if (tip) {
      if (dbg.hold) return endTip('pause');
      if (tipDone(tip)) return endTip(true);
      if (blocked) return endTip('pause');   // abriu painel/diálogo/filme: some sem contar como vista (volta depois)
      if (now - tipAt > tip.max) return endTip(false);
      return;
    }
    if (blocked || now < cool) return;
    const next = TIPS.find(t => !t.repeat && !seen[t.id] && tipReady(t, it));
    if (next) return showTip(next);
    if (stalled() && now >= nextStallTip) { nextStallTip = now + 90; showTip(TIPS.find(t => t.id === 'perdido')); }
  }

  // ---------- laço ----------
  const goldR = 1.0, goldG = 0.76, goldB = 0.3;
  function updateTrail(on) {
    if (!on || !route || sampleLen < 3) { trail.visible = false; return; }
    trail.visible = true; const total = route.len;
    for (let i = 0; i < N; i++) {
      const s = 2.2 + ((i * SP + now * 2.1) % SPAN), f = s / STEP, i0 = Math.floor(f), fr = f - i0;
      if (s > sampleLen - 0.1 || i0 + 1 >= sx.length) { tcol[i * 3] = tcol[i * 3 + 1] = tcol[i * 3 + 2] = 0; tpos[i * 3 + 1] = -1000; continue; }
      const x = sx[i0] + (sx[i0 + 1] - sx[i0]) * fr, z = sz[i0] + (sz[i0 + 1] - sz[i0]) * fr, y = sy[i0] + (sy[i0 + 1] - sy[i0]) * fr;
      tpos[i * 3] = x + Math.sin(now * 1.7 + i * 2.3) * 0.18; tpos[i * 3 + 1] = y + 0.32 + Math.sin(now * 3 + i) * 0.09; tpos[i * 3 + 2] = z + Math.cos(now * 1.4 + i * 1.9) * 0.18;
      const a = sstep(2.5, 7, s) * (1 - sstep(MAXS * 0.55, MAXS, s)) * sstep(0, 5, total - s) * (0.7 + 0.3 * Math.sin(now * 5 + i * 1.7)) * 2.1;
      tcol[i * 3] = goldR * a; tcol[i * 3 + 1] = goldG * a; tcol[i * 3 + 2] = goldB * a;
    }
    tgeo.attributes.position.needsUpdate = true; tgeo.attributes.color.needsUpdate = true;
  }
  function updateBeam(on) {
    if (!on || !target || dist < 6) { beamGroup.visible = false; return; }
    beamGroup.visible = true; const dc = Math.hypot(target.x - player.pos.x, target.z - player.pos.z), k = clamp(dc / 60, 1, 8);
    beamGroup.position.set(target.x, groundY(target.x, target.z), target.z); beam.scale.set(k, clamp(dc / 90, 1, 5), k); ring.scale.setScalar(1 + (k - 1) * 0.25);
    beamMat.uniforms.uTime.value = ringMat.uniforms.uTime.value = now; beamMat.uniforms.uFade.value = ringMat.uniforms.uFade.value = clamp((dc - 5) / 12, 0, 1);
  }
  const syncBtns = () => {
    const b = $('touch-guide'); if (b) b.setAttribute('aria-pressed', String(trailShown));
    document.querySelectorAll('#guide-opt [data-g]').forEach(x => x.classList.toggle('on', x.dataset.g === mode));
  };
  function setMode(m, manual = true) { mode = m; lsSet(LS_TRAIL, m); if (manual) userToggleAt = now; syncBtns(); }
  function toggleTrail() {
    const show = !trailShown;
    setMode(show ? 'on' : 'off');
    ui.toast('Luz-guia <b>' + (show ? 'ligada' : 'desligada') + '</b>', 1800);
    return show;
  }
  function hide() { trail.visible = false; beamGroup.visible = false; if (mk && !mk.hidden) { mk.hidden = true; markerMode = 'hidden'; } if (nextEl && !nextEl.hidden) nextEl.hidden = true; trailShown = false; if (tip) endTip('pause'); }

  function update(dt, { play = true } = {}) {
    if (!play || busy()) { hide(); return; }
    now += dt; acc += dt;
    const modal = ui.isModal();
    if (acc >= 0.25 || !route) { acc = 0; recompute(); }
    // progresso: a distância a pé encolheu ≥ 6 m abaixo da melhor; diálogo/painéis e "já chegou" não contam como parado
    if (target) {
      if (dist < best - 6) { best = dist; lastProgress = now; assistUntil = -1; }
      if (modal || dist < 8) lastProgress = now;
      if (stalled() && now >= assistUntil) assistUntil = now + 30;
    }
    const show = Boolean(target) && !modal;
    const on = show && dist > 6 && wantTrail();
    if (on !== trailShown) { trailShown = on; if (on && route) sample(); syncBtns(); }
    updateTrail(on); updateBeam(show && dist > 6);
    placeMarker(show); renderNext(show);
    tipsTick(true, modal ? null : getInteract()?.current?.());
  }
  document.querySelectorAll('#guide-opt [data-g]').forEach(b => b.addEventListener('click', () => { setMode(b.dataset.g); }));
  $('touch-guide')?.addEventListener('click', () => toggleTrail());
  syncBtns();

  return {
    update, hide, toggleTrail, setMode, phrase,
    /** Frase para o fim do diálogo: recalcula o alvo agora (o estado acabou de mudar) e aponta o caminho. */
    phraseNext() { recompute(true); return phrase(); },
    refresh() { recompute(true); },
    /** Waypoint do alvo para bússola/minimapa/mapa (sempre visível, marcado guide: true). */
    waypoint() { return target ? { x: target.x, z: target.z, label: 'Seu destino', quest: target.quest, key: target.key, guide: true, dist } : null; },
    get target() { return target; }, get mode() { return mode; }, get trailShown() { return trailShown; },
    info: () => ({ target, dist, mode, trailShown, marker: markerMode, trailVisible: trail.visible, beamVisible: beamGroup.visible, sampleLen, stalled: stalled(), tip: tip?.id || null, seen: { ...seen }, nextText: nextEl?.textContent || '' }),
    debug: { hold(v) { dbg.hold = v; }, force(t) { dbg.force = t; recompute(true); }, stall() { lastProgress = now - 41; }, fakeSeen: () => seen, get now() { return now; } },
  };
}
