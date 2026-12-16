// Shared small props for the interior and vignette sets (vertex-coloured Kits).
import * as THREE from 'three';
import { P } from '../palette.js?v=d39fd54fb3';
import { TEX, SPR, paintMap } from '../textures.js?v=d39fd54fb3';
import { Kit, GEO, mat, track, rng, canvasTex } from '../util.js?v=d39fd54fb3';
import { spriteOf } from '../vfx.js?v=d39fd54fb3';

export const VM = () => mat('lambert', '#ffffff', {});
export const GM = () => mat('std', P.gold, { rough: 0.35, metal: 0.6, vc: true });
const WOOD = '#8a5a34', WOOD_D = '#5a3a28', IRON = '#4a4e5e';

export function table(k, w = 5, d = 1.8, h = 0.9, c = WOOD) {
  k.add(GEO.box(), { p: [0, h - 0.05, 0], s: [w, 0.1, d], c, shade: [0.9, 1.05], uv: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(GEO.box(), { p: [sx * (w / 2 - 0.2), (h - 0.1) / 2, sz * (d / 2 - 0.2)], s: [0.14, h - 0.1, 0.14], c: WOOD_D });
  k.add(GEO.box(), { p: [0, h - 0.18, 0], s: [w - 0.4, 0.1, 0.12], c: WOOD_D });
}
export function chair(k, x, z, yaw, c = WOOD_D, tall = 0.9) {
  const r = [0, yaw, 0]; const cs = Math.cos(yaw), sn = Math.sin(yaw); const L = (lx, ly, lz) => [x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs];
  k.add(GEO.box(), { p: L(0, 0.45, 0), r, s: [0.5, 0.07, 0.5], c });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(GEO.box(), { p: L(a * 0.2, 0.22, b * 0.2), r, s: [0.06, 0.44, 0.06], c: WOOD_D });
  k.add(GEO.box(), { p: L(0, 0.45 + tall / 2, -0.23), r, s: [0.5, tall, 0.06], c });
}
export function crate(k, x, y, z, s = 0.5, yaw = 0, c = '#a8773e') { k.add(GEO.box(), { p: [x, y + s / 2, z], r: [0, yaw, 0], s: [s, s, s], c, shade: [0.75, 1.0], jitter: 0.12 }); k.add(GEO.box(), { p: [x, y + s / 2, z], r: [0, yaw, 0], s: [s * 1.03, s * 0.12, s * 1.03], c: WOOD_D }); }
export function sack(k, x, y, z, h = 0.55, fill = 1, c = '#d8c79a', open = true) {
  k.add(GEO.cyl(8), { p: [x, y + h * 0.4, z], s: [h * 0.42, h * 0.8, h * 0.42], c, shade: [0.75, 1.0], jitter: 0.1 });
  k.add(GEO.sph(7), { p: [x, y + h * 0.28, z], s: [h * 0.5, h * 0.45, h * 0.5], c, shade: [0.8, 1.0] });
  if (open) k.add(GEO.cyl(8), { p: [x, y + h * (0.55 + 0.35 * fill), z], s: [h * 0.34, 0.03, h * 0.34], c: '#c8a050', jitter: 0.2 });
}
export function hut(k, x, z, yaw = 0, w = 3.2, d = 2.8, thatch = '#b89a50') {
  const cs = Math.cos(yaw), sn = Math.sin(yaw); const L = (lx, ly, lz) => [x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs]; const r = [0, yaw, 0];
  k.add(GEO.box(), { p: L(0, 0.9, 0), r, s: [w, 1.8, d], c: '#e0cfa8', shade: [0.7, 1.0], jitter: 0.1 });
  k.add(GEO.box(), { p: L(0, 0.9, d / 2 + 0.01), r, s: [0.7, 1.4, 0.05], c: WOOD_D });
  k.add(GEO.box(), { p: L(0.9, 1.1, d / 2 + 0.01), r, s: [0.45, 0.4, 0.05], c: '#ffd88a' });
  k.add(GEO.cone(4), { p: L(0, 2.3, 0), r: [0, yaw + Math.PI / 4, 0], s: [w * 0.82, 1.4, d * 0.95], c: thatch, shade: [0.7, 1.05], jitter: 0.15 });
}
export function post(k, x, z, h = 1.4, c = WOOD) { k.add(GEO.cyl(6), { p: [x, h / 2, z], s: [0.07, h, 0.07], c, jitter: 0.1 }); }
export function signpost(k, x, z, boards = 3, yaw = 0) {
  k.add(GEO.cyl(6), { p: [x, 1.2, z], s: [0.08, 2.4, 0.08], c: WOOD_D });
  for (let i = 0; i < boards; i++) k.add(GEO.box(), { p: [x + 0.2, 2.1 - i * 0.32, z], r: [0, yaw + (i - 1) * 0.5, 0], s: [0.8, 0.22, 0.04], c: '#c8a05a' });
}
export function cart(k, x, z, yaw = 0, crates = true) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw); const L = (lx, ly, lz) => [x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs]; const r = [0, yaw, 0];
  k.add(GEO.box(), { p: L(0, 0.62, 0), r, s: [1.0, 0.1, 1.9], c: WOOD });
  for (const sx of [-1, 1]) { k.add(GEO.cyl(12), { p: L(sx * 0.58, 0.4, 0.1), r: [0, yaw, Math.PI / 2], s: [0.4, 0.07, 0.4], c: WOOD_D }); k.add(GEO.box(), { p: L(sx * 0.5, 0.88, 0), r, s: [0.05, 0.4, 1.9], c: WOOD }); }
  k.add(GEO.box(), { p: L(0, 0.45, -1.4), r: [0, yaw, 0.05], s: [0.1, 0.1, 1.4], c: WOOD_D });
  if (crates) { crate(k, ...L(0, 0.67, 0.3).map((v, i) => i === 1 ? 0.67 : v), 0.55, yaw); crate(k, ...L(0.1, 1.2, -0.3).map((v, i) => i === 1 ? 0.67 + 0.55 : v), 0.45, yaw + 0.3, '#8f6a3a'); }
}
export function scrollMesh(len = 0.4, c = '#efe3c4') { const k = new Kit(); k.add(GEO.cyl(8), { r: [0, 0, Math.PI / 2], s: [0.035, len, 0.035], c, shade: [0.9, 1.05] }); k.add(GEO.cyl(8), { r: [0, 0, Math.PI / 2], s: [0.04, 0.02, 0.04], c: '#7a1f3a', p: [len * 0.2, 0, 0] }); return k.mesh(VM()); }
export function sheet(w, d, tex, y = 0, emissive = null) {
  const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), mat('basic', '#ffffff', { map: tex, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m;
}
export function boardTex(draw, seed = 7) { return canvasTex(256, (c, S, r) => { c.fillStyle = '#d9c9a2'; c.fillRect(0, 0, S, S); c.strokeStyle = '#6b4a2a'; c.lineWidth = 8; c.strokeRect(4, 4, S - 8, S - 8); draw(c, S, r); }, seed, { clamp: true }); }
export const fractionTex = (txt, seed = 5, col = '#3a2a1a') => boardTex((c, S) => { c.fillStyle = col; c.font = 'bold 92px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, S / 2, S / 2); }, seed);
export function glowSprite(color, size, op = 0.8) { return spriteOf('glow', color, size, op); }
export function candle(k, x, y, z, h = 0.22) { k.add(GEO.cyl(6), { p: [x, y + h / 2, z], s: [0.03, h, 0.03], c: '#f4ecd0', shade: [0.8, 1.1] }); k.add(GEO.cyl(6), { p: [x, y + 0.01, z], s: [0.055, 0.02, 0.055], c: '#b08a3a' }); }
export function tree(k, x, z, h = 6, r0 = 0.45, c = '#4a3a24', canopy = '#2d7a3a') {
  k.add(GEO.cylT(0.7, 8), { p: [x, h * 0.4, z], s: [r0, h * 0.8, r0], c, shade: [0.6, 1.0], jitter: 0.15 });
  for (let i = 0; i < 4; i++) k.add(GEO.ico(1), { p: [x + Math.sin(i * 2.1) * r0 * 3, h * 0.85 + i * 0.5, z + Math.cos(i * 2.1) * r0 * 3], s: [r0 * 6.5 - i * 0.4, r0 * 4.5, r0 * 6.5 - i * 0.4], c: canopy, shade: [0.65, 1.1], jitter: 0.2 });
}
export function stoneBlock(k, x, y, z, w, h, d, c = '#b9b2a2', yaw = 0) { k.add(GEO.box(), { p: [x, y + h / 2, z], r: [0, yaw, 0], s: [w, h, d], c, shade: [0.7, 1.05], jitter: 0.12, uv: 0.4 }); }
export { WOOD, WOOD_D, IRON };
