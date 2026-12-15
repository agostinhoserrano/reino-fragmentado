// Pontes entre as ilhas (MUNDO_ABERTO §2.2): arco dourado com guarda-corpo dourado e dois pináculos com esfera em cada cabeceira
// (ou ponte de pedra, no caso da Estrada Velha). O tabuleiro entra em island-shape.DECKS (colisão/pés). Fechada, a ponte tem um vão
// ("vão central caído") que só volta a existir depois do encontro que a abre; a abertura é animada.
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr } from '../lib/builders.js?v=aed5dbba19';
import { worldMaterials } from '../lib/materials.js?v=aed5dbba19';
import { clamp, lerp, smoothstep } from '../lib/noise.js?v=aed5dbba19';
import { DECKS } from './island-shape.js?v=aed5dbba19';

/** Definições (coordenadas do jogo). pts = trecho SOBRE O VAZIO (+ alguns metros em cada margem); gap = [s0, s1] em metros do vão. */
export const BRIDGES = [
  { id: 'estrada-velha', name: 'Estrada Velha', style: 'stone', pts: [[31, -245], [31, -268]], w: 4.6, yA: 10.1, yB: 10.1, arch: 0.7, gap: null },
  { id: 'ponte-brasas', name: 'Ponte das Brasas', style: 'gold', pts: [[98, -350], [112, -350], [160, -348.5], [210, -346], [222, -345.5]], w: 4.4, yA: 10.1, yB: 14, arch: 3.4, gap: [48, 70] },
  // Passagem (Forja -> Colinas): arco dourado curto; Travessia sinalizada (Colinas -> Fortaleza): ponte de cordas; Ponte da Aurora (Fortaleza -> Castelo)
  { id: 'passagem', name: 'A Passagem', style: 'gold', pts: [[322, -280], [324, -262], [327, -246], [328, -236]], w: 3.8, yA: 13, yB: 12, arch: 2.2, gap: [14, 26] },
  { id: 'travessia', name: 'Travessia sinalizada', style: 'rope', pts: [[330, -72], [329, -58], [327, -44], [326, -33]], w: 3, yA: 11.4, yB: 10.3, arch: -0.5, gap: [11, 24] },
  { id: 'ponte-aurora', name: 'Ponte da Aurora', style: 'gold', pts: [[260, -8], [250, -24], [234, -48], [220, -70], [208, -88], [201, -95]], w: 4.2, yA: 11, yB: 16.4, arch: 4.2, gap: [34, 62] },
];

function polyline(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { cum, len: cum[cum.length - 1] }; }
function at(pts, cum, s) {
  s = clamp(s, 0, cum[cum.length - 1]);
  let i = 1; while (i < pts.length - 1 && cum[i] < s) i++;
  const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), [ax, az] = pts[i - 1], [bx, bz] = pts[i];
  return { x: lerp(ax, bx, t), z: lerp(az, bz, t), ang: Math.atan2(bx - ax, bz - az) };
}

export function createBridges({ isOpen = () => false, only = null } = {}) {
  const mats = worldMaterials(), group = new THREE.Group(); group.name = 'bridges';
  const list = {};
  for (const def of BRIDGES) {
    if (only && !only.includes(def.id)) continue;
    const { cum, len } = polyline(def.pts);
    const yAt = s => { const k = len ? s / len : 0, ramp = smoothstep(0, 0.1, k) * smoothstep(1, 0.9, k); return lerp(def.yA, def.yB, smoothstep(0.08, 0.92, k)) + def.arch * Math.sin(Math.PI * clamp(k, 0, 1)) * ramp; };
    const xs = def.pts.map(p => p[0]), zs = def.pts.map(p => p[1]), m = def.w;
    const deck = { id: def.id, pts: def.pts, cum, w: def.w, yAt, gap: def.gap, isOpen: () => list[def.id]?.open ?? true, bb: [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Math.max(...zs) + m] };
    DECKS.push(deck);
    const gold = def.style === 'gold', rope = def.style === 'rope';
    const base = new GeoBatch({ ...mats }), gapB = new GeoBatch({ ...mats }), broken = new GeoBatch({ ...mats });
    const inGap = s => def.gap && s > def.gap[0] && s < def.gap[1];
    const target = s => (inGap(s) ? gapB : base);
    const step = 1.25, n = Math.ceil(len / step);
    const deckCol = gold ? '#c9a05a' : rope ? '#a9814a' : '#b8aa90', railCol = rope ? '#9c7a44' : '#e8b84a';
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * len / n, p = at(def.pts, cum, s), y = yAt(s), y2 = yAt(s + 0.4), y1 = yAt(s - 0.4), pitch = Math.atan2(y1 - y2, 0.8);
      const b = target(s), tone = i % 2 ? deckCol : new THREE.Color(deckCol).multiplyScalar(0.92);
      b.add(gold || rope ? 'planks' : 'stone', boxGeo(def.w, rope ? 0.2 : 0.34, len / n + 0.06, 1.6), M4(p.x, y - 0.17, p.z, pitch, p.ang, 0), tone, { jitter: 0.04 });
      // viga inferior (curva): ouro em arco ou pedra grossa
      if (i % 2 === 0 && !rope) b.add(gold ? 'metal' : 'stone', boxGeo(def.w - 0.8, gold ? 0.3 : 1.1, len / n * 2 + 0.1, 2), M4(p.x, y - (gold ? 0.58 : 0.9), p.z, pitch, p.ang, 0), gold ? '#d9a63c' : '#a89a82', { jitter: 0.05 });
      // guarda-corpos
      for (const sd of [-1, 1]) {
        const ox = Math.cos(p.ang) * sd * (def.w / 2 - 0.12), oz = -Math.sin(p.ang) * sd * (def.w / 2 - 0.12);
        if (rope) {   // corrimão de corda e postes de madeira com bandeirolas azuis
          b.add('plain', boxGeo(0.07, 0.07, len / n + 0.12, 1), M4(p.x + ox, y + 1.0, p.z + oz, pitch, p.ang, 0), railCol);
          b.add('plain', boxGeo(0.05, 0.05, len / n + 0.12, 1), M4(p.x + ox, y + 0.5, p.z + oz, pitch, p.ang, 0), railCol);
          if (i % 3 === 0) { b.add('timber', boxGeo(0.14, 1.25, 0.14, 1), M4(p.x + ox, y + 0.62, p.z + oz, 0, p.ang, 0), '#6a4a2a'); }
          if (i % 6 === 0 && s > 3 && s < len - 3) b.add('cloth', boxGeo(0.04, 0.34, 0.5, 1), M4(p.x + ox, y + 1.3, p.z + oz + 0.3, 0, p.ang, 0), '#2f6fc0');
        } else if (gold) {
          b.add('metal', boxGeo(0.16, 0.16, len / n + 0.12, 1), M4(p.x + ox, y + 1.0, p.z + oz, pitch, p.ang, 0), railCol, { jitter: 0.03 });
          b.add('metal', boxGeo(0.08, 0.08, len / n + 0.12, 1), M4(p.x + ox, y + 0.45, p.z + oz, pitch, p.ang, 0), railCol, { jitter: 0.03 });
          if (i % 3 === 0) { b.add('metal', boxGeo(0.2, 1.1, 0.2, 1), M4(p.x + ox, y + 0.5, p.z + oz, 0, p.ang, 0), railCol); }
          if (i % 6 === 0 && s > 4 && s < len - 4) b.add('glow', new THREE.IcosahedronGeometry(0.2, 1), M4(p.x + ox, y + 1.35, p.z + oz), hdr(3.6, 2.5, 0.9));
        } else {
          b.add('stone', boxGeo(0.42, 0.95, len / n + 0.06, 2), M4(p.x + ox, y + 0.47, p.z + oz, pitch, p.ang, 0), '#c8bba2', { jitter: 0.07 });
        }
      }
    }
    // cabeceiras: encontros de pedra e pináculos com esfera dourada
    for (const [s, dir] of [[0, 1], [len, -1]]) {
      const p = at(def.pts, cum, s), y = yAt(s);
      if (rope) { for (const sd of [-1, 1]) { const ox = Math.cos(p.ang) * sd * (def.w / 2 + 0.4), oz = -Math.sin(p.ang) * sd * (def.w / 2 + 0.4);
        base.add('timber', cylGeo(0.14, 0.18, 3.6, 7, 1), M4(p.x + ox, y + 1.5, p.z + oz), '#6a4a2a'); base.add('metal', new THREE.SphereGeometry(0.2, 8, 6), M4(p.x + ox, y + 3.4, p.z + oz), '#e8b84a');
        base.add('cloth', boxGeo(0.05, 0.9, 1.1, 1), M4(p.x + ox, y + 2.7, p.z + oz + 0.6), '#2f6fc0'); } continue; }
      base.add('stone', boxGeo(def.w + 2.4, 1.2, 2.6, 2.4), M4(p.x, y - 0.75, p.z, 0, p.ang, 0), '#d8cdb0', { jitter: 0.05 });
      for (const sd of [-1, 1]) {
        const ox = Math.cos(p.ang) * sd * (def.w / 2 + 0.55), oz = -Math.sin(p.ang) * sd * (def.w / 2 + 0.55);
        base.add('stone', boxGeo(0.95, 1.5, 0.95, 2), M4(p.x + ox, y + 0.6, p.z + oz, 0, p.ang, 0), '#dccfb0', { jitter: 0.04 });
        base.add('metal', cylGeo(0.16, 0.26, 2.0, 8, 1), M4(p.x + ox, y + 2.2, p.z + oz), railCol);
        base.add('metal', new THREE.SphereGeometry(0.42, 12, 8), M4(p.x + ox, y + 3.4, p.z + oz), '#f4c75a');
        base.add('glow', new THREE.SphereGeometry(0.2, 8, 6), M4(p.x + ox, y + 3.4, p.z + oz), hdr(2.2, 1.5, 0.5));
      }
      void dir;
    }
    // vão caído: tábuas pendendo e cordas (visível só enquanto fechada)
    if (def.gap) {
      for (const [s, dir] of [[def.gap[0], 1], [def.gap[1], -1]]) {                       // dir = sentido para dentro do vão
        for (let i = 0; i < 4; i++) {
          const ss = s + dir * (i * 1.1 + 0.6), p = at(def.pts, cum, ss), y = yAt(ss);
          broken.add('planks', boxGeo(def.w - 0.5, 0.26, 1.0, 1.5), M4(p.x, y - 0.25 - i * 0.7, p.z, dir * (0.15 + i * 0.3), p.ang, (i % 2 ? 0.06 : -0.05)), '#9a7448', { jitter: 0.08 });
        }
        const p0 = at(def.pts, cum, s), y0 = yAt(s);
        for (const sd of [-1, 1]) broken.add('plain', cylGeo(0.05, 0.05, 7, 5, 1), M4(p0.x + Math.cos(p0.ang) * sd * (def.w / 2 - 0.2), y0 - 3.4, p0.z - Math.sin(p0.ang) * sd * (def.w / 2 - 0.2), dir * 0.14, 0, 0), '#a8854a');
      }
    }
    const gBase = base.build({ name: 'bridge-' + def.id }), gGap = gapB.build({ name: 'bridge-gap-' + def.id }), gBroken = broken.build({ name: 'bridge-broken-' + def.id });
    const holder = new THREE.Group(); holder.name = 'bridge-' + def.id; holder.add(gBase, gGap, gBroken);
    const st = { def, open: isOpen(def.id), anim: 0, gGap, gBroken, holder, len };
    list[def.id] = st; group.add(holder);
    apply(st);
  }
  function apply(st) { st.gGap.visible = st.open; st.gBroken.visible = !st.open; }
  return {
    group, list,
    /** Abre/fecha a ponte. animate = o vão sobe das nuvens. */
    set(id, open, animate = false) {
      const st = list[id]; if (!st) return; const was = st.open; st.open = open; apply(st);
      if (open && !was && animate && st.def.gap) { st.anim = 0.0001; }
      else { st.anim = 0; st.gGap.position.y = 0; st.gGap.scale.setScalar(1); }
    },
    update(dt) {
      for (const id in list) { const st = list[id]; if (st.anim > 0 && st.anim < 1) { st.anim = Math.min(1, st.anim + dt / 2.4); const e = 1 - Math.pow(1 - st.anim, 3); st.gGap.position.y = (1 - e) * -9; if (st.anim >= 1) { st.anim = 0; st.gGap.position.y = 0; } } }
    },
  };
}
