// Shared procedural builders used by several sets: houses, trees, rocks, towers, boats, props.
import * as THREE from 'three';
import { P } from '../palette.js?v=d39fd54fb3';
import { TEX, SPR } from '../textures.js?v=d39fd54fb3';
import { Kit, GEO, mat, track, rng, lerp, v3, clamp, canvasTex } from '../util.js?v=d39fd54fb3';
import { spriteOf } from '../vfx.js?v=d39fd54fb3';

export function gableRoof(w, d, h, oh = 0.6, sag = 0.15, curl = 0.25, N = 6) {
  // ridge along z. returns BufferGeometry with uv
  const pos = [], uv = [], idx = []; const prof = [];
  for (let i = 0; i <= N; i++) { const k = i / N, z = (k - 0.5) * (d + 2 * oh); const sg = sag * (1 - Math.pow(2 * k - 1, 2)); const cl = curl * Math.pow(Math.abs(2 * k - 1), 2) * 0.5;
    prof.push([z, [-w / 2 - oh, -cl * 0.0 + 0.0 + curl * 0.4 * (1 - Math.abs(2 * k - 1) * 0)], [0, h - sg], [w / 2 + oh, curl * 0.4]]); }
  for (let i = 0; i <= N; i++) { const [z, L, R0, R] = prof[i]; pos.push(L[0], L[1], z, R0[0], R0[1], z, R[0], R[1], z); uv.push(0, i / N * 3, 0.5, i / N * 3 + 0.0, 1, i / N * 3); }
  // left/right slopes
  for (let i = 0; i < N; i++) { const a = i * 3, b = (i + 1) * 3; idx.push(a, b, a + 1, a + 1, b, b + 1); idx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
  // gable ends
  const f = prof[0], bk = prof[N]; const base = pos.length / 3;
  pos.push(-w / 2, 0, f[0], 0, h - sag * 0, f[0], w / 2, 0, f[0], -w / 2, 0, bk[0], 0, h, bk[0], w / 2, 0, bk[0]); uv.push(0, 0, 0.5, 1, 1, 0, 0, 0, 0.5, 1, 1, 0);
  idx.push(base, base + 2, base + 1, base + 3, base + 4, base + 5);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return track(g);
}

export function houseKits(opts = {}) {
  const r = rng(opts.seed || 3); const W = 5, Dp = 4, Hh = 2.6;
  const walls = new Kit(), trim = new Kit(), glow = new Kit();
  // plinth
  trim.add(GEO.box(), { p: [0, 0.25, 0], s: [W + 0.2, 0.5, Dp + 0.2], c: P.quayLit, shade: [0.6, 1.0] });
  // leaning walls (frustum, top wider): 4-sided cylinder rotated 45deg
  const frus = new THREE.CylinderGeometry(0.5 * 1.0 * Math.SQRT2 * 1.05, 0.5 * Math.SQRT2, 1, 4, 1); frus.rotateY(Math.PI / 4);
  walls.add(frus, { p: [0, 0.5 + Hh / 2, 0], s: [W, Hh, Dp], c: '#ffffff', shade: [0.85, 1.05], uv: 0.35 });
  // upper storey overhang beam
  trim.add(GEO.box(), { p: [0, 0.5 + Hh * 0.55, Dp / 2 + 0.08], s: [W + 0.3, 0.2, 0.25], c: P.timber });
  // corner posts
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) trim.add(GEO.box(), { p: [sx * (W / 2 + 0.02), 0.5 + Hh / 2, sz * (Dp / 2 + 0.02)], r: [0, 0, -sx * 0.07], s: [0.22, Hh + 0.1, 0.22], c: P.timber, shade: [0.8, 1.0] });
  // door w/ round top (front +z)
  trim.add(GEO.box(), { p: [-0.9, 0.5 + 1.05, Dp / 2 + 0.12], s: [1.45, 2.1, 0.25], c: P.timberDark });
  trim.add(GEO.cyl(10), { p: [-0.9, 0.5 + 2.1, Dp / 2 + 0.12], r: [Math.PI / 2, 0, 0], s: [0.72, 0.25, 0.72], c: P.timberDark });
  trim.add(GEO.box(), { p: [-0.9, 0.5 + 1.0, Dp / 2 + 0.2], s: [1.05, 2.0, 0.1], c: P.timber, shade: [0.8, 1.0] });
  // windows with shutters
  for (const wx of [1.2]) { trim.add(GEO.box(), { p: [wx, 0.5 + 1.5, Dp / 2 + 0.1], s: [0.96, 1.16, 0.12], c: P.timberDark }); glow.add(GEO.box(), { p: [wx, 0.5 + 1.5, Dp / 2 + 0.17], s: [0.72, 0.9, 0.04], c: P.lantern }); trim.add(GEO.box(), { p: [wx, 0.5 + 1.5, Dp / 2 + 0.2], s: [0.7, 0.05, 0.04], c: P.timberDark }); trim.add(GEO.box(), { p: [wx, 0.5 + 1.5, Dp / 2 + 0.2], s: [0.05, 0.9, 0.04], c: P.timberDark }); for (const sx of [-1, 1]) trim.add(GEO.box(), { p: [wx + sx * 0.7, 0.5 + 1.5, Dp / 2 + 0.2], r: [0, sx * 0.4, 0], s: [0.45, 1.1, 0.05], c: '#ffffff', tint: '#c2413a', tintK: 0.0 }); }
  // side window glow
  glow.add(GEO.box(), { p: [W / 2 + 0.1, 0.5 + 1.5, 0], s: [0.04, 0.9, 0.7], c: P.lantern });
  // chimney
  trim.add(GEO.box(), { p: [1.6, 0.5 + Hh + 1.6, -0.8], r: [0, 0, 0.09], s: [0.6, 1.4, 0.6], c: P.quayLit, shade: [0.7, 1.0] });
  trim.add(GEO.box(), { p: [1.7, 0.5 + Hh + 2.4, -0.8], r: [0, 0, 0.09], s: [0.85, 0.2, 0.85], c: P.quayShadow });
  return { walls, trim, glow, roofW: W, roofD: Dp, wallH: 0.5 + Hh };
}

// instanced house set; list items {x,y,z,rot,s,roof:'teal'|'terra'}
export function makeHouses(list, shutterTints) {
  const hk = houseKits(); const g = new THREE.Group();
  const roofGeoT = gableRoof(hk.roofD, hk.roofW, hk.roofW * 0.66 * 0.8 * 1.3, 0.6, 0.15, 0.25); // ridge along z => rotate so ridge runs along x of house
  const parts = [];
  const wallsM = hk.walls.mesh(mat('lambert', '#ffffff', { map: TEX.plaster() }), { cast: true });
  const trimM = hk.trim.mesh(mat('lambert', '#ffffff', {}));
  const glowM = hk.glow.mesh(mat('basic', '#ffffff', { vc: true, fog: true }), { cast: false });
  const roofMats = { teal: mat('lambert', '#ffffff', { map: TEX.roof('teal'), vc: false, side: THREE.DoubleSide }), terra: mat('lambert', '#ffffff', { map: TEX.roof('terra'), vc: false, side: THREE.DoubleSide }) };
  const inst = (geo, material, items, cast = true) => { const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)); const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); items.forEach((it, i) => { e.set(0, it.rot, 0); q.setFromEuler(e); s.setScalar(it.s || 1); p.set(it.x, it.y, it.z); mx.compose(p, q, s); m.setMatrixAt(i, mx); }); m.count = items.length; m.instanceMatrix.needsUpdate = true; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; return m; };
  g.add(inst(wallsM.geometry, wallsM.material, list)); g.add(inst(trimM.geometry, trimM.material, list));
  const gl = inst(glowM.geometry, glowM.material, list, false); g.add(gl); g.userData.glow = gl;
  for (const k of ['teal', 'terra']) { const items = list.filter(it => (it.roof || 'teal') === k).map(it => ({ ...it, y: it.y + hk.wallH - 0.05, rot: it.rot + Math.PI / 2 })); if (items.length) { const rm = inst(roofGeoT, roofMats[k], items); g.add(rm); } }
  // roof geo ridge along z with width = roofD... rotate +90deg so ridge runs along house x (width 5). width param = depth
  return g;
}

export function treeGeo(kind = 'broad', detail = 0, seed = 1) {
  const r = rng(seed); const k = new Kit();
  if (kind === 'pine') {
    k.add(GEO.cyl(6), { p: [0, 0.6, 0], s: [0.22, 1.2, 0.22], c: P.trunk, shade: [0.7, 1] });
    const rad = [2.0, 1.5, 1.0], hh = [2.6, 2.2, 1.8], y0 = [1.0, 2.6, 4.0];
    for (let i = 0; i < 3; i++) k.add(GEO.cone(7), { p: [0.15 * i * (r() - 0.5), y0[i] + hh[i] / 2, 0], r: [0, i * 0.26, 0], s: [rad[i], hh[i], rad[i]], c: i === 0 ? P.canopyDark : i === 1 ? '#2a7040' : P.canopyMid, shade: [0.75, 1.1] });
    return track(k.geometry());
  }
  // broadleaf 8m: trunk 35% = 2.8m, canopy
  const bend = [0.1, -0.12];
  k.add(GEO.cylT(0.55, 7), { p: [0, 0.7, 0], s: [0.45, 1.4, 0.45], c: P.trunk, shade: [0.65, 1.0], r: [0, 0, 0.07] });
  k.add(GEO.cylT(0.8, 7), { p: [0.1, 2.1, 0], s: [0.32, 1.5, 0.32], c: P.trunk, shade: [0.7, 1.0], r: [0, 0, -0.1] });
  const lobes = [[0, 4.2, 0, 2.2, P.canopyMid], [1.3, 4.9, 0.4, 1.7, P.canopyLit], [-1.2, 4.6, -0.5, 1.8, P.canopyMid], [0.2, 5.7, -0.2, 1.6, P.canopyLit]];
  lobes.forEach(([x, y, z, rr, c], i) => k.add(GEO.ico(detail), { p: [x, y, z], s: [rr, rr * 0.75, rr], c, shade: [0.6, 1.15], r: [r(), r() * 6, r()], jitter: 0.22 }));
  return track(k.geometry());
}
export function rockGeo(seed = 2) {
  const r = rng(seed); const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  const k = new Kit(); k.add(g, { s: [1.4, 0.8, 1.1], c: '#8d98a3', shade: [0.6, 1.1], jitter: 0.2 }); return track(k.geometry());
}

export function instanced(geo, material, items, opts = {}) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)); const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  items.forEach((it, i) => { e.set(it.rx || 0, it.rot || 0, it.rz || 0); q.setFromEuler(e); const sc = it.s || 1; s.set(it.sx ?? sc, it.sy ?? sc, it.sz ?? sc); p.set(it.x, it.y, it.z); mx.compose(p, q, s); m.setMatrixAt(i, mx); if (it.c) { c.set(it.c); m.setColorAt(i, c); } });
  m.count = items.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = !!opts.cast; m.receiveShadow = true; m.frustumCulled = false; return m;
}

// tower with waist, machicolation ring, cone roof, gold finial. returns {kit, gold}
export function addTower(kit, gold, x, z, y0, dia, height, o = {}) {
  const r = dia / 2; const stone = o.stone || P.stoneLit, roof = o.roof || P.roofBlue;
  const seg = 4; for (let i = 0; i < seg; i++) { const k0 = i / seg, k1 = (i + 1) / seg; const waist = (k) => 1 - 0.06 * Math.sin(k * Math.PI); const rm = r * waist((k0 + k1) / 2); kit.add(GEO.cyl(16), { p: [x, y0 + (k0 + k1) / 2 * height * 0.85, z], s: [rm, height * 0.85 / seg + 0.02, rm], c: stone, shade: [0.75, 1.05], uv: o.uv || 0.3 }); }
  kit.add(GEO.cylT(1.25, 16), { p: [x, y0 + height * 0.87, z], s: [r * 1.0, height * 0.06, r * 1.0], c: o.ring || P.stoneWarm, uv: o.uv || 0.3 });
  kit.add(GEO.cyl(16), { p: [x, y0 + height * 0.92, z], s: [r * 1.28, height * 0.05, r * 1.28], c: P.stoneWarm, uv: o.uv || 0.3 });
  // crenellations
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; kit.add(GEO.box(), { p: [x + Math.cos(a) * r * 1.2, y0 + height * 0.96, z + Math.sin(a) * r * 1.2], r: [0, -a, 0], s: [r * 0.38, height * 0.04, r * 0.2], c: P.stoneLit }); }
  const rh = dia * 1.6; kit.add(GEO.cone(14), { p: [x, y0 + height * 0.94 + rh / 2, z], r: [0.035, 0, 0.035], s: [r * 1.3, rh, r * 1.3], c: roof, shade: [0.6, 1.15] });
  gold.add(GEO.sph(8), { p: [x + 0.02 * rh, y0 + height * 0.94 + rh + 0.15, z], s: 0.4, c: P.gold });
  gold.add(GEO.cyl(5), { p: [x + 0.02 * rh, y0 + height * 0.94 + rh - 0.2, z], s: [0.05, 0.6, 0.05], c: P.gold });
  return y0 + height * 0.94 + rh;
}

export function boatGeo(sail = true) {
  const k = new Kit(); k.add(GEO.box(), { p: [0, 0.4, 0], s: [1.6, 0.8, 4.6], c: '#8a5a34', shade: [0.6, 1.0] }); k.add(GEO.cone(4), { p: [0, 0.4, 2.7], r: [Math.PI / 2, Math.PI / 4, 0], s: [1.0, 1.5, 0.55], c: '#8a5a34' }); k.add(GEO.box(), { p: [0, 0.82, 0], s: [1.7, 0.1, 4.6], c: P.timberDark }); k.add(GEO.cyl(5), { p: [0, 3, -0.3], s: [0.07, 4.4, 0.07], c: P.timber });
  if (sail) k.add(GEO.box(), { p: [0.1, 3.4, -0.5], r: [0, 0.15, 0.04], s: [0.04, 3.2, 2.8], c: P.sail, shade: [0.85, 1.05] });
  k.add(GEO.cyl(5), { p: [0, 4.6, 0.6], r: [Math.PI / 2, 0, 0], s: [0.04, 0.8, 0.04], c: P.timber }); k.add(GEO.box(), { p: [0.05, 4.9, 0.25], s: [0.03, 0.4, 0.6], c: P.flagRed });
  return track(k.geometry());
}
export function foamTex() { return canvasTex(256, (c, S, r) => { c.clearRect(0, 0, S, S); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2.5; c.lineCap = 'round'; for (let i = 0; i < 38; i++) { const x = r() * S, y = r() * S, w = 14 + r() * 26; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.quadraticCurveTo(x + dx + w / 2, y + dy - 6, x + dx + w, y + dy); c.stroke(); } } }, 51); }
export function lighthouse(h = 10) {
  const g = new THREE.Group(); const k = new Kit(), gold = new Kit();
  for (let i = 0; i < 5; i++) { const t = i / 5; const rr = 1.5 - 0.5 * t; k.add(GEO.cyl(12), { p: [0, i * h * 0.17 + h * 0.085, 0], s: [rr, h * 0.17, rr], c: i % 2 ? P.flagRed : '#efe6d2', shade: [0.7, 1.05], uv: 0.4 }); }
  k.add(GEO.cyl(12), { p: [0, h * 0.86, 0], s: [1.45, 0.25, 1.45], c: P.timberDark }); k.add(GEO.cyl(10), { p: [0, h * 0.86 + 0.8, 0], s: [0.85, 1.2, 0.85], c: '#ffe9b8', tint: P.lantern }); k.add(GEO.cone(10), { p: [0, h * 0.86 + 2.0, 0], s: [1.2, 1.1, 1.2], c: P.roofTerra });
  gold.add(GEO.sph(6), { p: [0, h * 0.86 + 2.7, 0], s: 0.18, c: P.gold });
  g.add(k.mesh(mat('lambert', '#ffffff', { map: TEX.plaster() }))); g.add(gold.mesh(mat('std', P.gold, { vc: true, rough: 0.4, metal: 0.5 })));
  const lamp = spriteOf('glow', P.lantern, 9, 0.9); lamp.position.y = h * 0.86 + 0.8; g.add(lamp); g.userData.lamp = lamp;
  const cone = new THREE.Mesh(track(new THREE.ConeGeometry(4, 40, 12, 1, true)), track(new THREE.MeshBasicMaterial({ map: SPR('ray'), color: '#ffe2a0', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  cone.geometry.translate(0, -20, 0); cone.rotation.z = Math.PI / 2; const beam = new THREE.Group(); beam.add(cone); beam.position.y = h * 0.86 + 0.8; g.add(beam); g.userData.beam = beam;
  return g;
}
