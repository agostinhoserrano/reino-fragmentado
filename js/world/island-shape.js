// Forma e altura das ilhas flutuantes (funções puras, sem malha): usadas por terrain.groundY (colisão/pés), pelo construtor de malhas
// (islands.js), pelo mapa e pelas zonas. Cada ilha é uma elipse com contorno irregular (polar), topo ondulado, platôs planos para
// estações/prédios (`pads`), trilhas de terra (`paths`) e riacho (`stream`). Fora do contorno não há chão (vazio: o jogador não anda).
// Convenção do mundo: +x leste, -z norte. Centros e limites vêm de js/data/mundo-aberto.js (docs/MUNDO_ABERTO.md §2.1).
import * as THREE from 'three';
import { fbm, smoothstep, lerp, clamp, distToPolyline } from '../lib/noise.js?v=aed5dbba19';

/** Altura do mar de nuvens (plano opaco sob todas as ilhas). */
export const CLOUD_SEA_Y = -26;

const A = (a, b) => [a, b];
export const ISLANDS = {
  aldeia: {
    id: 'aldeia', name: 'Aldeia dos Curandeiros', c: [36, -340], rx: 74, rz: 79, y0: 10.1, hills: 2.1, seed: 11, depth: 64, edge: 0.0,
    // platôs planos [x, z, raio]: cozinha, depósito, tinturas, campos de ervas, cabeceira da ponte, chegada da Estrada Velha, praça
    pads: [[35, -350, 15], [14, -346, 10], [64, -362, 10], [70, -320, 15], [98, -350, 11], [32, -271, 11], [38, -318, 9]],
    paths: [{ pts: [[31, -262], [31, -290], [33, -318], [35, -345]], w: 4.2 }, { pts: [[35, -348], [24, -347], [14, -346]], w: 3 }, { pts: [[35, -350], [50, -356], [64, -362]], w: 3 },
      { pts: [[40, -346], [70, -348], [98, -350]], w: 3.6 }, { pts: [[34, -322], [52, -322], [70, -320]], w: 2.8 }],
    stream: { pts: [[-30, -318], [-22, -336], [-14, -354], [-6, -372], [8, -388], [22, -402], [30, -414], [32, -428]], w: 3.4 },
    falls: [{ a: -Math.PI / 2, w: 6.5 }, { a: 0.85, w: 5 }, { a: 2.35, w: 7 }],
    palette: { grassA: '#8ccb4a', grassB: '#b4dc5c', grassC: '#6fb84a', dirt: '#d0a468', lilac: '#a98ae0', rockTop: '#9a8d7c', rockA: '#8a7c6c', rockB: '#6d6272', moss: '#5fa046' },
    flowerBeds: [[70, -320, 13], [-2, -304, 11], [50, -300, 7], [-4, -362, 8], [44, -384, 8]],
  },
  forja: {
    id: 'forja', name: 'Forja das Centelhas', c: [300, -346], rx: 86, rz: 70, y0: 14, hills: 2.6, seed: 23, depth: 66, edge: 0.0,
    pads: [[300, -340, 20], [216, -346, 11], [288, -350, 8], [290, -330, 8], [314, -328, 8], [322, -292, 10], [280, -356, 6], [300, -372, 17], [268, -374, 8], [342, -351, 9], [270, -318, 8], [320, -321, 6]],
    paths: [{ pts: [[216, -346], [250, -344], [290, -340], [300, -340]], w: 4 }, { pts: [[300, -340], [314, -328], [322, -296], [322, -282]], w: 3.8 }, { pts: [[300, -340], [288, -350]], w: 3 }, { pts: [[296, -336], [290, -330]], w: 3 }, { pts: [[300, -340], [300, -362]], w: 3.4 }, { pts: [[288, -350], [280, -356]], w: 2.6 }, { pts: [[314, -328], [320, -321]], w: 2.6 }],
    stream: null,
    falls: [{ a: 2.0, w: 6 }, { a: 1.2, w: 5 }, { a: -2.5, w: 5.5 }],
    palette: { grassA: '#7aa04a', grassB: '#98b455', grassC: '#5f8a44', dirt: '#8a7260', lilac: '#c4a070', rockTop: '#6b6470', rockA: '#5e5662', rockB: '#463e50', moss: '#4c7a42' },
    ash: [[330, -380, 40]],
  },
  colinas: {
    id: 'colinas', name: 'Colinas das Travessias', c: [330, -150], rx: 86, rz: 90, y0: 12, hills: 5.2, seed: 31, depth: 72, edge: 0.0,
    // platôs: chegada da Passagem, posto das patrulhas (grande), oficina de Cael, depósito de placas, torres de vigia, cabeceira da travessia
    pads: [[328, -231, 9], [330, -150, 19], [314, -134, 10], [346, -140, 9], [372, -190, 20], [330, -75, 11], [320, -163, 7]],
    paths: [{ pts: [[328, -236], [331, -214], [323, -192], [333, -172], [330, -152]], w: 4 }, { pts: [[330, -150], [322, -142], [314, -134]], w: 3 }, { pts: [[332, -148], [346, -140]], w: 3 },
      { pts: [[334, -156], [350, -168], [362, -180], [372, -190]], w: 3.2 }, { pts: [[330, -150], [336, -128], [324, -106], [333, -90], [330, -72]], w: 3.6 }, { pts: [[330, -152], [320, -163]], w: 2.6 }],
    stream: null,
    falls: [{ a: 0.4, w: 6.5 }, { a: 2.55, w: 6 }, { a: -2.55, w: 6.5 }, { a: -0.45, w: 5 }],
    palette: { grassA: '#74c23a', grassB: '#a4d84a', grassC: '#58ae3e', dirt: '#dba35c', lilac: '#ffd23a', rockTop: '#b0a384', rockA: '#9d8c6c', rockB: '#7a6652', moss: '#5fa046' },
    flowerBeds: [[292, -196, 14], [392, -118, 12], [276, -122, 10], [372, -232, 9]],
  },
  eclipse: {
    id: 'eclipse', name: 'Fortaleza do Eclipse', c: [320, 30], rx: 80, rz: 72, y0: 11, hills: 1.5, seed: 41, depth: 70, edge: 0.0,
    pads: [[326, -30, 9], [320, 8, 18], [320, 34, 16], [262, -4, 9], [358, 40, 8], [284, 48, 8]],
    paths: [{ pts: [[326, -38], [323, -14], [320, 8]], w: 4.4 }, { pts: [[320, 8], [320, 34]], w: 4.4 }, { pts: [[320, 8], [292, 2], [262, -4]], w: 3.6 }],
    stream: null,
    falls: [{ a: 1.5, w: 6 }, { a: 0.3, w: 5.5 }, { a: 2.6, w: 6 }],
    palette: { grassA: '#55507a', grassB: '#6a6490', grassC: '#46426a', dirt: '#6e607e', lilac: '#b476ff', rockTop: '#4e4762', rockA: '#40394f', rockB: '#2a2540', moss: '#4a4a82' },
    ash: [[320, 20, 46]],
  },
  castelo: {
    id: 'castelo', name: 'Castelo da Aurora', c: [165, -150], rx: 52, rz: 82, y0: 17, hills: 1.1, seed: 53, depth: 80, edge: 0.0,
    pads: [[207, -92, 8], [165, -118, 20], [165, -150, 17], [165, -181, 12], [146, -168, 9]],
    paths: [{ pts: [[207, -92], [190, -103], [176, -113], [165, -124]], w: 4.4 }, { pts: [[165, -124], [165, -150], [165, -178]], w: 5 }, { pts: [[165, -150], [155, -160], [146, -168]], w: 3 }],
    stream: null,
    falls: [{ a: -1.571, w: 7.5 }, { a: 3.14, w: 6.5 }, { a: 0.0, w: 6.5 }, { a: 2.15, w: 7 }],
    palette: { grassA: '#8ed65a', grassB: '#b6e46c', grassC: '#6cc058', dirt: '#f1e2ba', lilac: '#ffffff', rockTop: '#ebe2ca', rockA: '#dcd2bc', rockB: '#b6aac4', moss: '#6fba5a' },
    flowerBeds: [[130, -120, 9], [200, -170, 9], [130, -190, 8]],
  },
};

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** Raio relativo do contorno (1 = elipse perfeita) na direção a. */
export function outline(def, a) {
  const s = def.seed;
  return 1 + 0.065 * Math.sin(3 * a + s) + 0.05 * Math.sin(5 * a + 2 * s) + 0.032 * Math.sin(8 * a + 3 * s) + 0.02 * Math.sin(13 * a + s * 1.7);
}
/** Distância normalizada ao centro dentro do contorno: < 1 = dentro. */
export function qOf(def, x, z) {
  const dx = (x - def.c[0]) / def.rx, dz = (z - def.c[1]) / def.rz;
  const r = Math.hypot(dx, dz); if (r < 1e-6) return 0;
  return r / outline(def, Math.atan2(dz, dx));
}
/** Ponto no contorno (q = 1) na direção a. */
export function rimPoint(def, a, q = 1) {
  const o = outline(def, a) * q;
  return [def.c[0] + Math.cos(a) * def.rx * o, def.c[1] + Math.sin(a) * def.rz * o];
}

function padWeight(def, x, z) {
  let w = 0;
  for (const p of def.pads) { const d = Math.hypot(x - p[0], z - p[1]); w = Math.max(w, 1 - smoothstep(p[2] * 0.7, p[2] * 1.25, d)); }
  return w;
}
export function nearPath(def, x, z, m = 2.5) { for (const p of def.paths) if (distToPolyline(x, z, p.pts) < p.w / 2 + m) return true; return false; }
export function onPad(def, x, z, k = 1) { for (const p of def.pads) if (Math.hypot(x - p[0], z - p[1]) < p[2] * k) return true; return false; }
export function pathWeightI(def, x, z) {
  let w = 0;
  for (const p of def.paths) { const d = distToPolyline(x, z, p.pts); w = Math.max(w, 1 - smoothstep(p.w * 0.5 - 0.3, p.w * 0.5 + 0.9, d)); }
  return w;
}
export function streamWeight(def, x, z) {
  if (!def.stream) return 0;
  const d = distToPolyline(x, z, def.stream.pts);
  return 1 - smoothstep(def.stream.w * 0.5 - 0.2, def.stream.w * 0.5 + 1.1, d);
}

/** Altura do chão da ilha em (x,z); -Infinity se fora do contorno. */
export function islandHeight(def, x, z) {
  const q = qOf(def, x, z);
  if (q >= 1) return -Infinity;
  const hills = (fbm(x * 0.022 + def.seed, z * 0.022 - def.seed, 4, def.seed) - 0.5) * 2 * def.hills + (fbm(x * 0.09, z * 0.09, 2, def.seed + 3) - 0.5) * 0.7;
  let h = def.y0 + hills * (1 - padWeight(def, x, z)) * smoothstep(1.0, 0.82, q) * 1.0 + hills * 0.15;
  h = lerp(h, def.y0, padWeight(def, x, z));
  h -= 1.3 * smoothstep(0.88, 1.0, q);                 // beira arredondada
  h -= 0.28 * streamWeight(def, x, z);                 // leito do riacho
  return h;
}

// ---- pontes: registro de tabuleiros (preenchido por bridges.js) ----
export const DECKS = [];
const _seg = { s: 0, d: 0 };
function nearest(pts, cum, x, z) {
  let best = 1e9, bs = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; bs = cum[i - 1] + t * Math.sqrt(l2); }
  }
  _seg.s = bs; _seg.d = best; return _seg;
}
export function deckHeight(x, z) {
  let h = -Infinity;
  for (const k of DECKS) {
    if (x < k.bb[0] || x > k.bb[1] || z < k.bb[2] || z > k.bb[3]) continue;
    const r = nearest(k.pts, k.cum, x, z);
    if (r.d > k.w / 2 + 0.25) continue;
    if (!k.isOpen() && k.gap && r.s > k.gap[0] && r.s < k.gap[1]) continue;
    h = Math.max(h, k.yAt(r.s));
  }
  return h;
}

/** Chão efetivo das ilhas e pontes (usado por terrain.groundY). */
export function skyGround(x, z) {
  let h = -Infinity;
  for (const id in ISLANDS) {
    const d = ISLANDS[id];
    if (Math.abs(x - d.c[0]) > d.rx * 1.2 || Math.abs(z - d.c[1]) > d.rz * 1.2) continue;
    const v = islandHeight(d, x, z); if (v > h) h = v;
  }
  if (DECKS.length) { const v = deckHeight(x, z); if (v > h) h = v; }
  return h;
}
export function islandAt(x, z) {
  for (const id in ISLANDS) { const d = ISLANDS[id]; if (qOf(d, x, z) < 1) return d; }
  return null;
}

// ---- cor do chão ----
const _c = new THREE.Color(), _t = new THREE.Color();
const cache = {};
const col = (h) => (cache[h] ||= new THREE.Color(h));
export function islandColor(def, x, z, h, q, slope, out = _c) {
  const P = def.palette;
  const n1 = fbm(x * 0.05, z * 0.05, 3, def.seed + 1), n2 = fbm(x * 0.2 + 7, z * 0.2, 2, def.seed + 2), n3 = fbm(x * 0.7, z * 0.7, 2, def.seed + 5);
  out.copy(col(P.grassA)).lerp(col(P.grassB), smoothstep(0.35, 0.7, n1)).lerp(col(P.grassC), smoothstep(0.55, 0.85, n2) * 0.75);
  if (def.flowerBeds) for (const b of def.flowerBeds) { const d = Math.hypot(x - b[0], z - b[1]); const f = (1 - smoothstep(b[2] * 0.55, b[2], d)) * smoothstep(0.42, 0.62, n3 + n2 * 0.3); if (f > 0) out.lerp(_t.copy(col(P.lilac)).multiplyScalar(0.9 + n3 * 0.2), f * 0.8); }
  if (def.ash) for (const a of def.ash) { const d = Math.hypot(x - a[0], z - a[1]); out.lerp(col(P.rockA), (1 - smoothstep(a[2] * 0.4, a[2], d)) * 0.7); }
  const pw = pathWeightI(def, x, z); if (pw > 0) out.lerp(_t.copy(col(P.dirt)).multiplyScalar(0.93 + n3 * 0.16), Math.min(1, pw * 1.1));
  const sw = streamWeight(def, x, z); if (sw > 0) out.lerp(_t.set('#4fc3d9').multiplyScalar(0.85 + n3 * 0.25), Math.min(1, sw * 1.15));
  // beira de rocha e musgo
  const rk = smoothstep(0.55, 1.1, slope) + smoothstep(0.93, 1.0, q) * 0.6;
  out.lerp(col(P.rockTop), Math.min(1, rk) * 0.9);
  return out;
}
/** Cor da rocha lateral/inferior: camadas (estratos) e musgo no alto. u = 0 (borda) .. 1 (ponta). */
export function rockColor(def, x, y, z, u, out = _c) {
  const P = def.palette, band = Math.sin(y * 0.85 + fbm(x * 0.08, z * 0.08, 2, def.seed + 9) * 5.5) * 0.5 + 0.5;
  out.copy(col(P.rockA)).lerp(col(P.rockB), band * 0.6 + u * 0.5);
  out.multiplyScalar(0.8 + 0.3 * fbm(x * 0.4 + y * 0.2, z * 0.4, 2, def.seed + 4) + (1 - u) * 0.18);
  const moss = (1 - smoothstep(0.0, 0.13, u + (fbm(x * 0.12, z * 0.12, 3, def.seed + 6) - 0.5) * 0.12));
  if (moss > 0) out.lerp(col(P.moss), moss * 0.85);
  return out;
}
