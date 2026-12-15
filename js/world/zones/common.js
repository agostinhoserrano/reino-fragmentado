// Peças comuns dos construtores de ilha (zonas): placas de uma só chamada, decalques no chão, cercas, vegetação instanciada
// com LOD (mesmo pipeline da floresta) e NPCs/estações a partir dos dados.
import * as THREE from 'three';
import { boxGeo, cylGeo, M4 } from '../../lib/builders.js?v=aed5dbba19';
import { InstanceSet, TreeLOD, makeUltraTreeGeometry, makeTreeGeometries, makeGrassGeometry, makeFernGeometry, makeFlowerGeometry } from '../../lib/vegetation.js?v=aed5dbba19';
import * as TX from '../../lib/textures.js?v=aed5dbba19';
import { mulberry32, fbm, smoothstep } from '../../lib/noise.js?v=aed5dbba19';
import { stylize } from '../../lib/materials.js?v=aed5dbba19';
import { qOf, islandHeight, pathWeightI, streamWeight } from '../island-shape.js?v=aed5dbba19';

/** Placa (1 chamada): painel com texto nos dois lados. */
export function plaque(text, { w = 2.6, h = 0.8, color = '#6b4423', ink = '#ffe9b0', font = 'bold 46px Cinzel, Georgia, serif' } = {}) {
  const c = TX.makeCanvas(512, Math.round(512 * h / w)), ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, c.width, c.height);
  const rnd = mulberry32(text.length * 7 + 3);
  TX.brush(ctx, c.width, c.height, rnd, { count: 160, len: [40, 140], width: [1, 3], colors: ['#2a160a', '#a97b48'], alpha: [0.1, 0.4], angle: 0, jitter: 0.08 });
  ctx.strokeStyle = '#2b1709'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const lines = text.split('\n'), lh = c.height / (lines.length + 0.4);
  lines.forEach((ln, i) => { const y = lh * (i + 0.9); ctx.lineWidth = 8; ctx.strokeStyle = '#2b1709'; ctx.strokeText(ln, c.width / 2, y); ctx.fillStyle = ink; ctx.fillText(ln, c.width / 2, y); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: TX.toTexture(c, { repeat: false }), roughness: 0.85, side: THREE.DoubleSide }));
  m.castShadow = false; m.name = 'plaque'; return m;
}

/** Decalque plano no chão a partir de um canvas. */
export function groundDecal(canvas, w, d, x, y, z, rot = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: TX.toTexture(canvas, { repeat: false }), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.position.set(x, y + 0.04, z); m.rotation.y = rot; m.receiveShadow = true; m.name = 'decal'; return m;
}

/** Rabisco de texto (linhas de caderno) para livros e quadros. */
export function scribbleCanvas(w, h, { bg = '#f3e7c6', ink = '#6a4a2a', rows = 9, title = null, seed = 1 } = {}) {
  const c = TX.makeCanvas(w, h), ctx = c.getContext('2d'), rnd = mulberry32(seed);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  TX.brush(ctx, w, h, rnd, { count: 140, len: [30, 120], width: [1, 3], colors: ['#c9b27a', '#e8d6a2'], alpha: [0.1, 0.3], angle: 0, jitter: 0.1 });
  ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  let y0 = 14; if (title) { ctx.font = `bold ${Math.round(h * 0.12)}px Cinzel, serif`; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText(title, w / 2, h * 0.14); y0 = h * 0.22; }
  for (let i = 0; i < rows; i++) {
    const y = y0 + (h - y0 - 10) * (i + 0.5) / rows; let x = 14;
    while (x < w - 24) { const l = 8 + rnd() * 34; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 3 - rnd() * 3, x + l, y); ctx.stroke(); x += l + 6 + rnd() * 6; }
  }
  return c;
}

/** Cerca de estacas e duas travessas ao longo de uma polilinha. */
export function fence(batch, pts, H, { color = '#8a5d37', post = 2.2, h = 1.0 } = {}) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / post)), ang = Math.atan2(bx - ax, bz - az);
    for (let k = 0; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; batch.add('timber', boxGeo(0.14, h + 0.3, 0.14, 1), M4(x, H(x, z) + (h + 0.3) / 2 - 0.1, z), color, { jitter: 0.06 }); }
    for (const yy of [0.35, 0.8]) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; batch.add('timber', boxGeo(0.08, 0.1, L, 1), M4(mx, (H(ax, az) + H(bx, bz)) / 2 + yy, mz, 0, ang, 0), color, { jitter: 0.05 }); }
  }
}

/**
 * Vegetação instanciada da ilha: árvores com LOD (TreeLOD), grama, samambaias, flores e arbustos.
 * o: { def, mats, collision, rnd, ok(x,z) -> bool (livre?), trees: {variants[], step, density, scale, minQ, maxQ}, grass, ferns, flowers: {colors[], beds: [[x,z,r]]}, sunDir }
 */
export function createFlora(o) {
  const { def, mats, collision, ok } = o, rnd = o.rnd || mulberry32(def.seed * 5 + 1), group = new THREE.Group(); group.name = 'flora-' + def.id;
  const H = (x, z) => islandHeight(def, x, z);
  const sets = [];
  const T = Object.assign({ variants: ['puffy', 'broad'], step: 6.2, density: 0.45, scale: [0.85, 1.7], minQ: 0, maxQ: 0.97, pine: 0 }, o.trees || {});
  const treeSets = {};
  for (const v of ['puffy', 'broad', 'autumn', 'pine']) {
    if (!T.variants.includes(v)) continue;
    const g = makeTreeGeometries(v), gl = makeTreeGeometries(v, { low: true });
    treeSets[v] = {
      trunk: new InstanceSet(g.trunk, mats.bark, { chunk: 32, name: 'trunk-' + v, maxDist: 36, shadowDist: 18 }), canopy: new InstanceSet(g.canopy, mats.leaf, { chunk: 32, name: 'canopy-' + v, maxDist: 36, shadowDist: 18 }),
      lowTrunk: gl.trunk, lowCanopy: gl.canopy, ultra: makeUltraTreeGeometry(v),
    };
  }
  let nTrees = 0;
  const addTree = (x, z, v, sc, ry) => {
    const y = H(x, z); if (y === -Infinity) return;
    const tint = new THREE.Color().setHSL((o.hue ?? 0.02) + (rnd() - 0.5) * 0.08, 0.1 * rnd(), 0.92 + rnd() * 0.12);
    treeSets[v].trunk.add(x, y - 0.25, z, { ry, sx: sc * (0.9 + rnd() * 0.2), sy: sc, sz: sc, color: new THREE.Color(1, 1, 1), tilt: 0.04 });
    treeSets[v].canopy.add(x, y - 0.25, z, { ry, sx: sc * (0.92 + rnd() * 0.2), sy: sc, sz: sc, color: tint, tilt: 0.04 });
    collision?.addCircle({ x, z, r: 0.42 * sc + 0.1 }); nTrees++;
  };
  const [cx, cz] = def.c;
  if (Object.keys(treeSets).length) {
    for (let gz = cz - def.rz; gz < cz + def.rz; gz += T.step) for (let gx = cx - def.rx; gx < cx + def.rx; gx += T.step) {
      const x = gx + (rnd() - 0.5) * T.step * 0.95, z = gz + (rnd() - 0.5) * T.step * 0.95, q = qOf(def, x, z);
      if (q < T.minQ || q > T.maxQ || !ok(x, z, 3.2)) continue;
      const dens = fbm(x * 0.03 + 3, z * 0.03, 3, def.seed + 9) + smoothstep(0.7, 0.97, q) * 0.35;
      if (dens < 1 - T.density * 1.7 && rnd() > 0.1) continue;
      const vs = T.variants, r = rnd(); let v = vs[Math.floor(rnd() * vs.length)];
      if (T.pine && vs.includes('pine') && r < T.pine) v = 'pine';
      addTree(x, z, v, (T.scale[0] + rnd() * (T.scale[1] - T.scale[0])) * (v === 'pine' ? 1.1 : 1), rnd() * 6.28);
    }
    (o.extraTrees || []).forEach(([x, z, v, sc]) => addTree(x, z, v || T.variants[0], sc || 1.2, rnd() * 6.28));
  }
  const grass = new InstanceSet(makeGrassGeometry(7), mats.grass, { chunk: 128, castShadow: false, name: 'grass', maxDist: 32 });
  const ferns = new InstanceSet(makeFernGeometry(), mats.fern, { chunk: 128, castShadow: false, name: 'ferns', maxDist: 40 });
  const flowers = new InstanceSet(makeFlowerGeometry(), mats.plain, { chunk: 128, castShadow: false, name: 'flowers', maxDist: 30 });
  sets.push(grass, ferns, flowers);
  const gcol = o.grassColors || ['#ffffff', '#f4ffd0', '#e6ffa0', '#d0f0a0'];
  const Gs = o.grass ?? 1.9, Fs = o.ferns ?? 4.0;
  for (let z = cz - def.rz; z < cz + def.rz; z += Gs) for (let x = cx - def.rx; x < cx + def.rx; x += Gs) {
    const px = x + (rnd() - 0.5) * Gs * 0.9, pz = z + (rnd() - 0.5) * Gs * 0.9, q = qOf(def, px, pz);
    if (q > 0.985 || pathWeightI(def, px, pz) > 0.35 || streamWeight(def, px, pz) > 0.3 || !ok(px, pz, 0.6)) continue;
    const dens = 0.4 + fbm(px * 0.08, pz * 0.08, 2, def.seed + 14) * 0.6;
    if (rnd() > dens * (o.grassDensity ?? 0.65)) continue;
    const y = H(px, pz); grass.add(px, y - 0.03, pz, { ry: rnd() * 6.28, sx: 0.8 + rnd() * 0.9, sy: 0.7 + rnd() * 1.1, sz: 0.8 + rnd() * 0.9, color: new THREE.Color(gcol[(rnd() * gcol.length) | 0]).multiplyScalar(0.85 + rnd() * 0.25) });
  }
  if (Fs) for (let z = cz - def.rz; z < cz + def.rz; z += Fs) for (let x = cx - def.rx; x < cx + def.rx; x += Fs) {
    const px = x + (rnd() - 0.5) * Fs * 0.9, pz = z + (rnd() - 0.5) * Fs * 0.9, q = qOf(def, px, pz);
    if (q > 0.97 || pathWeightI(def, px, pz) > 0.3 || !ok(px, pz, 0.8)) continue;
    if (fbm(px * 0.06 + 4, pz * 0.06, 2, def.seed + 41) < (o.fernThreshold ?? 0.5) || rnd() > 0.6) continue;
    const y = H(px, pz); ferns.add(px, y - 0.05, pz, { ry: rnd() * 6.28, sx: 0.9 + rnd() * 0.9, sy: 0.9 + rnd() * 0.7, sz: 0.9 + rnd() * 0.9, color: new THREE.Color().setHSL(0.26 + rnd() * 0.07, 0.4, 0.78 + rnd() * 0.2) });
  }
  const fcols = (o.flowerColors || ['#b690f0', '#d6a8ff', '#fff3c2', '#ff8fb0']).map(c => new THREE.Color(c));
  const beds = o.beds || [];
  for (const [bx, bz, br] of beds) for (let i = 0; i < Math.floor(br * br * 0.9); i++) {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()) * br, x = bx + Math.cos(a) * r, z = bz + Math.sin(a) * r;
    if (!ok(x, z, 0.4) || pathWeightI(def, x, z) > 0.3) continue;
    const y = H(x, z); if (y === -Infinity) continue;
    flowers.add(x, y - 0.02, z, { ry: rnd() * 6.28, sx: 0.9 + rnd() * 0.8, sy: 0.9 + rnd() * 0.9, sz: 1, color: fcols[(rnd() * fcols.length) | 0] });
  }
  for (let k = 0; k < (o.wildFlowers ?? 40); k++) {
    const cx2 = cx + (rnd() - 0.5) * def.rx * 1.8, cz2 = cz + (rnd() - 0.5) * def.rz * 1.8, col = new THREE.Color(['#ffd84a', '#fff3c2', '#ff8fb0', '#b690f0'][(rnd() * 4) | 0]);
    for (let i = 0; i < 8; i++) { const x = cx2 + (rnd() - 0.5) * 5, z = cz2 + (rnd() - 0.5) * 5, y = H(x, z); if (y === -Infinity || !ok(x, z, 0.5) || qOf(def, x, z) > 0.96 || pathWeightI(def, x, z) > 0.3) continue; flowers.add(x, y - 0.02, z, { ry: rnd() * 6.28, sx: 1, sy: 1, sz: 1, color: col }); }
  }
  sets.forEach((s, i) => { s.build(i + 11); group.add(s.group); });
  let treeLod = null;
  if (Object.keys(treeSets).length) {
    Object.values(treeSets).forEach(t => { t.trunk.build(5); t.canopy.build(5); });
    treeLod = new TreeLOD(Object.values(treeSets), mats.bark, mats.leafBaked, { nearDist: 40, nearKeep: 48, ultraDist: 105, maxDist: 195, shadowDist: 14, group: 3 }); group.add(treeLod.group);
  }
  return {
    group, sets, treeLod, nTrees,
    update(cam) { const p = cam.position || cam; for (const s of sets) s.update(p); treeLod?.update(p); },
    setDensity(d, treeD = d) { grass.setDensity(d); ferns.setDensity(d); flowers.setDensity(d); treeLod?.setDensity(treeD); },
  };
}
export { cylGeo, stylize };
