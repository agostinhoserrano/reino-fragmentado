// Character rig (art bible §1.4/1.7): chunky 5-head characters, pose library, mouth flap, figurantes.
import * as THREE from 'three';
import { P } from './palette.js?v=aed5dbba19';
import { faceTexture, mouthTexture } from './textures.js?v=aed5dbba19';
import { Kit, GEO, mat, track, rng, lerp, clamp, noise1, v3 } from './util.js?v=aed5dbba19';
import { spriteOf } from './vfx.js?v=aed5dbba19';

const D2R = Math.PI / 180;
const matBody = () => mat('lambert', '#ffffff', {});

// ---------------- props ----------------
function propKit(build) { const k = new Kit(); build(k); return k.mesh(matBody()); }
const PROPS = {
  staff: () => { const g = new THREE.Group(); g.add(propKit(k => { k.add(GEO.cyl(6), { p: [0, 0, 0], s: [0.035, 2.0, 0.035], c: '#6b4226' }); k.add(GEO.tor(0.04, 12), { p: [0, 1.05, 0], r: [0, 0, 0], s: [0.17, 0.17, 1], c: '#cfd6e6' }); k.add(GEO.oct(), { p: [0, 1.08, 0], s: [0.04, 0.07, 0.04], c: '#a04dff' }); })); const gl = spriteOf('glow', '#a04dff', 0.6, 0.6); gl.position.set(0, 1.08, 0); g.add(gl); g.userData.glow = gl; return g; },
  tube: () => propKit(k => { k.add(GEO.cyl(8), { s: [0.045, 0.7, 0.045], c: '#c9a56a' }); k.add(GEO.cyl(8), { p: [0, 0.36, 0], s: [0.052, 0.06, 0.052], c: '#c2413a' }); k.add(GEO.cyl(8), { p: [0, -0.36, 0], s: [0.052, 0.06, 0.052], c: '#c2413a' }); }),
  book: () => propKit(k => { k.add(GEO.box(), { s: [0.25, 0.04, 0.32], c: '#6b3a2a' }); k.add(GEO.box(), { p: [0, 0.025, 0], s: [0.23, 0.03, 0.3], c: '#ead9b0' }); }),
  lantern: () => { const g = new THREE.Group(); g.add(propKit(k => { k.add(GEO.cyl(6), { p: [0, -0.1, 0], s: [0.06, 0.2, 0.06], c: '#ffb347' }); k.add(GEO.cyl(6), { p: [0, 0.02, 0], s: [0.08, 0.03, 0.08], c: '#45291a' }); k.add(GEO.cyl(6), { p: [0, -0.22, 0], s: [0.08, 0.03, 0.08], c: '#45291a' }); k.add(GEO.tor(0.012, 8), { p: [0, 0.07, 0], s: [0.05, 0.06, 1], c: '#45291a' }); })); const gl = spriteOf('glow', P.lantern, 1.1, 0.5); gl.position.y = -0.1; g.add(gl); return g; },
  hammer: () => propKit(k => { k.add(GEO.cyl(6), { s: [0.03, 0.5, 0.03], c: '#6b4226' }); k.add(GEO.box(), { p: [0, 0.26, 0], s: [0.18, 0.12, 0.12], c: '#5b5f7a' }); }),
  coffer: () => { const g = new THREE.Group(); const base = propKit(k => { k.add(GEO.box(), { p: [0, 0.07, 0], s: [0.30, 0.14, 0.20], c: '#6b4226' }); k.add(GEO.box(), { p: [0, 0.145, 0], s: [0.26, 0.015, 0.16], c: '#3f6fd8' }); k.add(GEO.box(), { p: [-0.1, 0.07, 0], s: [0.03, 0.15, 0.21], c: P.gold }); k.add(GEO.box(), { p: [0.1, 0.07, 0], s: [0.03, 0.15, 0.21], c: P.gold }); }); g.add(base); const lid = propKit(k => { k.add(GEO.box(), { p: [0, 0.0, 0.1], s: [0.30, 0.04, 0.20], c: '#6b4226' }); k.add(GEO.box(), { p: [-0.1, 0.0, 0.1], s: [0.03, 0.05, 0.21], c: P.gold }); k.add(GEO.box(), { p: [0.1, 0.0, 0.1], s: [0.03, 0.05, 0.21], c: P.gold }); }); lid.position.set(0, 0.15, -0.1); g.add(lid); g.userData.lid = lid; const gl = spriteOf('glow', P.heartPoint, 0.8, 0.0); gl.position.set(0, 0.2, 0); g.add(gl); g.userData.glow = gl; return g; },
  spyglass: () => propKit(k => { k.add(GEO.cyl(8), { r: [Math.PI / 2, 0, 0], s: [0.025, 0.4, 0.025], c: '#c9a040' }); k.add(GEO.cyl(8), { p: [0, 0, 0.22], r: [Math.PI / 2, 0, 0], s: [0.035, 0.06, 0.035], c: '#5a3d2b' }); }),
  quill: () => propKit(k => { k.add(GEO.cyl(4), { r: [0.5, 0, 0], s: [0.006, 0.28, 0.006], c: '#f4efe2' }); k.add(GEO.cone(4), { p: [0, 0.12, -0.06], r: [0.5, 0, 0], s: [0.04, 0.2, 0.01], c: '#f4efe2' }); }),
  scroll: () => propKit(k => { k.add(GEO.cyl(8), { r: [0, 0, Math.PI / 2], s: [0.04, 0.3, 0.04], c: '#ead9b0' }); k.add(GEO.cyl(8), { r: [0, 0, Math.PI / 2], p: [0, 0, 0], s: [0.05, 0.03, 0.05], c: '#c2413a' }); }),
  mapboard: () => propKit(k => { k.add(GEO.box(), { s: [0.3, 0.02, 0.4], c: '#8a6242' }); k.add(GEO.box(), { p: [0, 0.015, 0], s: [0.27, 0.01, 0.36], c: P.parchment }); }),
  spear: () => propKit(k => { k.add(GEO.cyl(6), { s: [0.025, 2.0, 0.025], c: '#6b4226' }); k.add(GEO.cone(4), { p: [0, 1.1, 0], s: [0.06, 0.25, 0.06], c: '#cfd6e6' }); }),
  tray: () => propKit(k => { k.add(GEO.box(), { s: [0.45, 0.03, 0.3], c: '#b89a62' }); for (let i = 0; i < 4; i++) k.add(GEO.sph(6), { p: [-0.15 + i * 0.1, 0.05, 0], s: [0.045, 0.035, 0.07], c: '#d8a860' }); }),
  basket: () => propKit(k => { k.add(GEO.cyl(8), { s: [0.17, 0.16, 0.17], c: '#b89a62' }); for (let i = 0; i < 4; i++) k.add(GEO.sph(6), { p: [Math.cos(i * 1.6) * 0.07, 0.1, Math.sin(i * 1.6) * 0.07], s: 0.07, c: '#ff9a2a' }); }),
  fishrod: () => propKit(k => { k.add(GEO.cyl(4), { r: [0.7, 0, 0], s: [0.012, 2.4, 0.012], c: '#8a6242' }); }),
  peel: () => propKit(k => { k.add(GEO.cyl(4), { s: [0.02, 1.4, 0.02], c: '#8a6242' }); k.add(GEO.box(), { p: [0, 0.75, 0], s: [0.3, 0.02, 0.3], c: '#c8a870' }); }),
  chalk: () => propKit(k => { k.add(GEO.box(), { s: [0.3, 0.4, 0.02], c: '#2a3a2a' }); k.add(GEO.box(), { p: [0, 0, 0.012], s: [0.33, 0.43, 0.01], c: '#6b4226' }); }),
  bundle: () => propKit(k => { k.add(GEO.sph(8), { s: [0.2, 0.17, 0.15], c: '#8f6a8a' }); k.add(GEO.box(), { p: [0, 0.1, 0], s: [0.05, 0.02, 0.16], c: '#6b4226' }); }),
  sheet: () => propKit(k => { k.add(GEO.box(), { s: [0.22, 0.01, 0.3], c: P.parchment }); }),
  trailstaff: () => propKit(k => { k.add(GEO.cyl(6), { s: [0.03, 1.9, 0.03], c: '#6b4226' }); k.add(GEO.box(), { p: [0.09, 0.85, 0], s: [0.22, 0.08, 0.02], c: '#c9b037' }); k.add(GEO.box(), { p: [-0.08, 0.7, 0], s: [0.2, 0.08, 0.02], c: '#8a6242' }); }),
  tongs: () => propKit(k => { k.add(GEO.cyl(4), { r: [Math.PI / 2, 0, 0.08], p: [0.02, 0, 0], s: [0.012, 0.55, 0.012], c: '#5b5f7a' }); k.add(GEO.cyl(4), { r: [Math.PI / 2, 0, -0.08], p: [-0.02, 0, 0], s: [0.012, 0.55, 0.012], c: '#5b5f7a' }); }),
  stick: () => propKit(k => { k.add(GEO.cyl(5), { s: [0.022, 1.3, 0.022], c: '#8a6242' }); }),
  point: () => { const g = new THREE.Group(); const m = new THREE.Mesh(GEO.oct(), mat('std', P.heartPoint, { emissive: P.heartPoint, ei: 1.6, rough: 0.2, flat: true })); m.scale.set(0.045, 0.17, 0.045); g.add(m); const gl = spriteOf('glow', P.heartPointHot, 0.7, 0.8); g.add(gl); g.userData.glow = gl; return g; },
  kettle: () => propKit(k => { k.add(GEO.sph(8), { s: 0.12, c: '#5b5f7a' }); k.add(GEO.cyl(6), { p: [0.1, 0.03, 0], r: [0, 0, -1], s: [0.02, 0.1, 0.02], c: '#5b5f7a' }); }),
  tools: () => propKit(k => { k.add(GEO.box(), { s: [0.28, 0.02, 0.1], c: '#5b5f7a' }); }),
};
export function makeProp(name) { return PROPS[name] ? PROPS[name]() : null; }

// ---------------- figure builder ----------------
function mkFace(skin, opts) {
  const g = new THREE.Group();
  const fm = new THREE.MeshLambertMaterial({ map: faceTexture(opts), transparent: true, alphaTest: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const f = new THREE.Mesh(GEO.plane(), fm); f.scale.set(0.28, 0.28, 1); f.position.set(0, 0.012, 0.172); f.renderOrder = 2; g.add(f);
  const mm = new THREE.MeshLambertMaterial({ map: mouthTexture(false), transparent: true, alphaTest: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(GEO.plane(), mm); m.scale.set(0.12, 0.12, 1); m.position.set(0, -0.085, 0.168); m.renderOrder = 3; g.add(m);
  const nose = new THREE.Mesh(GEO.cone(4), new THREE.MeshLambertMaterial({ color: skin })); nose.scale.set(0.025, 0.05, 0.025); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.025, 0.185); g.add(nose);
  return { g, mouth: m, mm, fm };
}
const sc = (c, k) => new THREE.Color(c).multiplyScalar(k);

export class Character {
  constructor(cfg, key) {
    this.cfg = cfg; this.key = key; const H = cfg.H || 1.7; this.H = H; const s = H / 1.7; this.s = s;
    this.root = new THREE.Group(); this.root.name = 'actor:' + key; this.root.visible = false;
    const legL = H * 0.36, headH = H * 0.2, torsoH = H * 0.41 * (cfg.torsoK || 1), shoulder = 0.26 * s * (cfg.wide || 1), waist = 0.20 * s * (cfg.wide || 1) * (cfg.belly ? 1.25 : 1);
    this.legLen = legL; this.torsoH = torsoH; this.speed = 0;
    const body = matBody();
    this.hips = new THREE.Group(); this.hips.position.y = legL; this.root.add(this.hips);
    this.torso = new THREE.Group(); this.hips.add(this.torso);
    const skin = cfg.skin || '#e9c4a6';
    // ----- torso kit
    const tk = new Kit();
    const robeLong = cfg.robe && cfg.robe.long; const top = cfg.tunic || (cfg.robe && cfg.robe.color) || '#8a8a8a';
    tk.add(GEO.cylT(shoulder / waist, 12), { p: [0, torsoH / 2, 0], s: [waist, torsoH, waist * 0.85], c: top, shade: [0.8, 1.05], uv: 0 });
    if (cfg.belly) tk.add(GEO.sph(10), { p: [0, torsoH * 0.28, waist * 0.45], s: [waist * 1.0, torsoH * 0.34, waist * 0.8], c: top });
    if (cfg.apron) tk.add(GEO.box(), { p: [0, torsoH * 0.42, waist * 0.88], s: [waist * 1.3, torsoH * 0.8, 0.03], c: cfg.apron });
    if (cfg.sash) tk.add(GEO.cyl(12), { p: [0, 0.04 * s, 0], s: [waist * 1.12, 0.1 * s, waist * 0.98], c: cfg.sash });
    if (cfg.belt) tk.add(GEO.cyl(12), { p: [0, 0.02, 0], s: [waist * 1.08, 0.07 * s, waist * 0.95], c: cfg.belt });
    if (cfg.shoulderPads) for (const x of [-1, 1]) tk.add(GEO.sph(8), { p: [x * shoulder * 0.95, torsoH - 0.05, 0], s: [0.13 * s, 0.07 * s, 0.14 * s], c: cfg.shoulderPads });
    if (cfg.collar) { const ch = cfg.collar.h * s; for (const x of [-1, 1]) tk.add(GEO.cone(4), { p: [x * 0.17 * s, torsoH + ch * 0.4, -0.06], r: [0, Math.PI / 4, x * 0.15], s: [0.1 * s, ch, 0.04], c: cfg.collar.color }); }
    if (cfg.ermine) tk.add(GEO.cyl(12), { p: [0, torsoH - 0.04, 0], s: [shoulder * 1.1, 0.12 * s, shoulder * 0.95], c: cfg.ermine });
    if (cfg.scarf) { tk.add(GEO.cyl(10), { p: [0, torsoH + 0.02, 0], s: [0.15 * s, 0.1 * s, 0.15 * s], c: cfg.scarf }); }
    if (cfg.tabard) tk.add(GEO.box(), { p: [0, torsoH * 0.5, waist * 0.9], s: [waist * 1.2, torsoH * 0.9, 0.03], c: cfg.tabard });
    if (cfg.satchel) { tk.add(GEO.box(), { p: [-0.2 * s, torsoH * 0.1, 0.02], s: [0.18, 0.16, 0.1], c: cfg.satchel }); tk.add(GEO.box(), { p: [0, torsoH * 0.55, 0], r: [0, 0, 0.7], s: [0.05, torsoH * 1.15, waist * 1.8], c: cfg.satchel }); }
    if (cfg.cloak) { tk.add(GEO.cyl(12), { p: [0, torsoH - 0.03, 0], s: [shoulder * 1.15, 0.16 * s, shoulder * 1.0], c: cfg.cloak }); }
    this.torsoMesh = tk.mesh(body); this.torso.add(this.torsoMesh);
    // robe / skirt
    if (robeLong || cfg.skirt) { const rk = new Kit(); const rc = cfg.robe ? cfg.robe.color : cfg.skirt; const len = legL + 0.02; rk.add(GEO.cylT(waist * 1.05, 14), { p: [0, -len / 2 + 0.02, 0], s: [(cfg.robe && cfg.robe.flare || 0.55) * s, len, (cfg.robe && cfg.robe.flare || 0.55) * s], c: rc, shade: [0.65, 1.05] }); if (cfg.robe && cfg.robe.trim) rk.add(GEO.cyl(14), { p: [0, -len + 0.05, 0], s: [(cfg.robe.flare || 0.55) * s * 1.02, 0.08, (cfg.robe.flare || 0.55) * s * 1.02], c: cfg.robe.trim }); this.robe = rk.mesh(body); this.hips.add(this.robe); }
    // ----- head
    this.head = new THREE.Group(); this.head.position.y = torsoH + 0.02 * s; this.torso.add(this.head);
    const hk = new Kit(); const hr = headH / 2;
    hk.add(GEO.sph(14), { p: [0, hr + 0.01, 0], s: [0.165 * s * 1.0, hr * 1.02, 0.17 * s], c: skin, shade: [0.92, 1.05] });
    hk.add(GEO.cyl(8), { p: [0, 0.0, -0.01], s: [0.06 * s, 0.07 * s, 0.06 * s], c: sc(skin, 0.9) });
    const hair = cfg.hair; if (hair && hair.style !== 'bald') {
      const hc = hair.color; const hy = hr + 0.045 * s;
      hk.add(GEO.sph(12), { p: [0, hy + 0.01, -0.035 * s], s: [0.178 * s, hr * 1.02, 0.18 * s], c: hc, shade: [0.8, 1.1] });
      if (hair.style === 'bob') { hk.add(GEO.sph(10), { p: [0, hy - 0.08, -0.03 * s], s: [0.19 * s, hr * 0.75, 0.185 * s], c: hc }); }
      if (hair.style === 'long') hk.add(GEO.cyl(10), { p: [0, hy - 0.2, -0.08 * s], s: [0.17 * s, 0.36 * s, 0.1 * s], c: hc });
      if (hair.style === 'bun') hk.add(GEO.sph(8), { p: [0, hy + hr * 0.9, -0.07 * s], s: 0.075 * s, c: hc });
      if (hair.streak) hk.add(GEO.box(), { p: [-0.06 * s, hy + 0.06, 0.1 * s], r: [0.5, 0, 0.1], s: [0.035 * s, 0.01, 0.2 * s], c: hair.streak });
      if (hair.style === 'copper') hk.add(GEO.sph(10), { p: [0, hy + 0.02, 0.0], s: [0.18 * s, hr * 1.0, 0.185 * s], c: hc });
    }
    if (cfg.beard) { const b = cfg.beard; hk.add(GEO.cone(7), { p: [0, -0.04 * s - (b.len || 0.1) / 2 + 0.0, 0.1 * s], r: [Math.PI, 0, 0], s: [0.125 * s, b.len || 0.2, 0.09 * s], c: b.color }); hk.add(GEO.sph(8), { p: [0, 0.02 * s, 0.08 * s], s: [0.15 * s, 0.07 * s, 0.1 * s], c: b.color }); if (b.mustache) hk.add(GEO.box(), { p: [0, -0.055 * s + hr, 0.17 * s], s: [0.12 * s, 0.025, 0.03], c: b.color }); }
    if (cfg.hat) { const h = cfg.hat, hc = h.color; const hy = hr * 2 - 0.01; if (h.type === 'cone') hk.add(GEO.cone(8), { p: [0, hy + 0.2, 0], s: [0.17 * s, 0.42, 0.17 * s], c: hc }); else if (h.type === 'cylinder') hk.add(GEO.cyl(10), { p: [0, hy + 0.14, 0], s: [0.15 * s, 0.3, 0.15 * s], c: hc }); else if (h.type === 'mitre') { hk.add(GEO.cone(4), { p: [0, hy + 0.17, 0], r: [0, Math.PI / 4, 0], s: [0.16 * s, 0.36, 0.1 * s], c: hc }); } else if (h.type === 'flat') hk.add(GEO.cyl(10), { p: [0, hy - 0.01, 0], s: [0.22 * s, 0.05, 0.22 * s], c: hc }); else if (h.type === 'straw') { hk.add(GEO.cyl(14), { p: [0, hy - 0.01, 0], s: [0.3 * s, 0.025, 0.3 * s], c: hc }); hk.add(GEO.cyl(10), { p: [0, hy + 0.06, 0], s: [0.16 * s, 0.12, 0.16 * s], c: hc }); } else if (h.type === 'toque') hk.add(GEO.cyl(10), { p: [0, hy + 0.14, 0], s: [0.17 * s, 0.3, 0.17 * s], c: hc }); else if (h.type === 'cap') { hk.add(GEO.sph(10), { p: [0, hy - 0.04, 0], s: [0.18 * s, 0.1, 0.18 * s], c: hc }); hk.add(GEO.box(), { p: [0, hy - 0.06, 0.16 * s], s: [0.2 * s, 0.02, 0.1], c: hc }); if (h.feather) hk.add(GEO.box(), { p: [0.1 * s, hy + 0.06, -0.02], r: [0.2, 0, -0.5], s: [0.02, 0.2, 0.05], c: h.feather }); } else if (h.type === 'baker') hk.add(GEO.sph(10), { p: [0, hy + 0.03, 0], s: [0.2 * s, 0.14, 0.2 * s], c: hc }); else if (h.type === 'hood') { hk.add(GEO.sph(12), { p: [0, hr + 0.02, -0.03], s: [0.2 * s, hr * 1.12, 0.2 * s], c: hc }); hk.add(GEO.cone(6), { p: [0, hy + 0.14, -0.1], r: [-0.5, 0, 0], s: [0.1 * s, 0.25, 0.1 * s], c: hc }); } else if (h.type === 'crown') { hk.add(GEO.cyl(12), { p: [0, hy - 0.02, 0], s: [0.175 * s, 0.07, 0.175 * s], c: P.gold }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; hk.add(GEO.cone(4), { p: [Math.sin(a) * 0.16 * s, hy + 0.08, Math.cos(a) * 0.16 * s], s: [0.035, 0.12, 0.035], c: P.gold }); } for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.55; hk.add(GEO.sph(6), { p: [Math.sin(a) * 0.178 * s, hy - 0.02, Math.cos(a) * 0.178 * s], s: 0.025, c: P.heartPoint }); } } }
    if (cfg.glasses) for (const x of [-1, 1]) hk.add(GEO.tor(0.14, 10), { p: [x * 0.06 * s, hr * 1.0 + 0.0, 0.175 * s], s: [0.07 * s, 0.07 * s, 0.07 * s], c: '#33243a' });
    if (cfg.goggles) { hk.add(GEO.cyl(10), { p: [0, hr * 2 - 0.02, 0.05], r: [Math.PI / 2 - 0.4, 0, 0], s: [0.13 * s, 0.05, 0.13 * s], c: '#8a6a3a' }); }
    this.headMesh = hk.mesh(body); this.head.add(this.headMesh);
    const face = mkFace(skin, cfg.face || {}); face.g.position.y = hr + 0.01; this.head.add(face.g); this.mouth = face.mouth; this.mouthOpenTex = mouthTexture(true); this.mouthClosedTex = mouthTexture(false);
    if (cfg.braid) { this.braid = new THREE.Group(); this.braid.position.set(0.0, hr * 1.6, -0.14 * s); this.head.add(this.braid); const bk = new Kit(); for (let i = 0; i < 6; i++) bk.add(GEO.sph(6), { p: [0, -i * 0.11 * s, 0], s: [0.045 * s, 0.06 * s, 0.045 * s], c: cfg.braid }); this.braid.add(bk.mesh(body)); }
    if (cfg.ponytailScarf) { this.scarfTail = new THREE.Group(); this.scarfTail.position.set(0.05, torsoH, -0.12); this.torso.add(this.scarfTail); const sk = new Kit(); sk.add(GEO.box(), { p: [0, -0.2, 0], s: [0.08, 0.4, 0.015], c: cfg.ponytailScarf }); this.scarfTail.add(sk.mesh(body)); }
    // ----- cape
    if (cfg.cape) { this.cape = new THREE.Group(); this.cape.position.set(0, torsoH - 0.02, -shoulder * 0.7); this.torso.add(this.cape); const ck = new Kit(); const len = (cfg.cape.len || 0.62) * H; ck.add(GEO.cylT(0.8, 8), { p: [0, -len / 2, -0.05], s: [0.3 * s * (cfg.cape.w || 1), len, 0.03], c: cfg.cape.color, shade: [0.6, 1.05] }); this.cape.add(ck.mesh(mat('lambert', '#ffffff', { side: THREE.DoubleSide }))); }
    // ----- arms
    const armLen = 0.30 * s, foreLen = 0.30 * s; const sleeve = cfg.sleeve || top; const wrist = cfg.wrist || sc(sleeve, 0.8);
    const mkArm = side => {
      const arm = new THREE.Group(); arm.position.set(side * (shoulder + 0.03 * s), torsoH - 0.07 * s, 0); this.torso.add(arm);
      const ak = new Kit(); ak.add(GEO.cylT(1.0, 8), { p: [0, -armLen / 2, 0], s: [0.07 * s, armLen, 0.07 * s], c: sleeve, shade: [0.8, 1.05] }); ak.add(GEO.sph(8), { s: [0.08 * s, 0.075 * s, 0.08 * s], c: sleeve }); arm.add(ak.mesh(body));
      const fore = new THREE.Group(); fore.position.y = -armLen; arm.add(fore);
      const fk = new Kit(); fk.add(GEO.cylT(0.7, 8), { p: [0, -foreLen / 2, 0], s: [0.085 * s, foreLen, 0.085 * s], c: cfg.forearm || sleeve, shade: [0.8, 1.05] }); fk.add(GEO.cyl(8), { p: [0, -foreLen + 0.015, 0], s: [0.095 * s, 0.05 * s, 0.095 * s], c: wrist });
      fk.add(GEO.box(), { p: [0, -foreLen - 0.07 * s, 0], s: [0.13 * s * 0.8, 0.15 * s, 0.09 * s], c: cfg.glove || skin, shade: [0.9, 1.05] }); fk.add(GEO.box(), { p: [-side * 0.055 * s, -foreLen - 0.04 * s, 0.045 * s], r: [0.4, 0, 0], s: [0.04 * s, 0.09 * s, 0.045 * s], c: cfg.glove || skin });
      if (cfg.inkHand && side === -1) fk.add(GEO.box(), { p: [0, -foreLen - 0.07 * s, 0], s: [0.135 * s * 0.8, 0.1 * s, 0.095 * s], c: cfg.inkHand });
      fore.add(fk.mesh(body));
      const hand = new THREE.Group(); hand.position.y = -foreLen - 0.07 * s; fore.add(hand);
      return { arm, fore, hand };
    };
    const aL = mkArm(1), aR = mkArm(-1); this.armL = aL.arm; this.foreL = aL.fore; this.handL = aL.hand; this.armR = aR.arm; this.foreR = aR.fore; this.handR = aR.hand;
    // ----- legs
    const thigh = legL / 2, shin = legL / 2; const pants = cfg.pants || '#6b4226', boots = cfg.boots || '#45291a';
    const mkLeg = side => {
      const t = new THREE.Group(); t.position.set(side * 0.11 * s * (cfg.wide || 1), 0, 0); this.hips.add(t);
      const tk2 = new Kit(); tk2.add(GEO.cylT(1.0, 8), { p: [0, -thigh / 2, 0], s: [0.09 * s, thigh, 0.09 * s], c: pants, shade: [0.75, 1.05] }); t.add(tk2.mesh(body));
      const sh = new THREE.Group(); sh.position.y = -thigh; t.add(sh);
      const sk2 = new Kit(); sk2.add(GEO.cylT(1.0, 8), { p: [0, -shin / 2, 0], s: [0.075 * s, shin, 0.075 * s], c: pants, shade: [0.7, 1.0] }); sk2.add(GEO.cyl(8), { p: [0, -shin * 0.35, 0], s: [0.085 * s, shin * 0.7, 0.085 * s], c: boots }); sk2.add(GEO.box(), { p: [0, -shin + 0.05 * s, 0.07 * s], s: [0.14 * s, 0.1 * s, 0.3 * s], c: boots, shade: [0.7, 1.0] }); sh.add(sk2.mesh(body));
      return { t, sh };
    };
    const lL = mkLeg(1), lR = mkLeg(-1); this.thighL = lL.t; this.shinL = lL.sh; this.thighR = lR.t; this.shinR = lR.sh;
    if (cfg.long || robeLong) { this.thighL.visible = this.thighR.visible = !robeLong; }
    if (robeLong) { this.thighL.visible = this.thighR.visible = true; /* hidden inside robe cone but keeps kneel readable */ }
    // props
    this.props = {};
    this.attach = (name, hand, pos, rot) => { const p = makeProp(name); if (!p) return null; (hand === 'back' ? this.torso : hand === 'handL' ? this.handL : this.handR).add(p); if (pos) p.position.set(...pos); if (rot) p.rotation.set(...rot); this.props[name] = p; return p; };
    for (const pr of (cfg.props || [])) this.attach(...pr);
    // state
    this.J = ['torso', 'head', 'armL', 'armR', 'foreL', 'foreR', 'thighL', 'thighR', 'shinL', 'shinR'];
    this.cur = {}; this.tgt = {}; this.J.forEach(j => { this.cur[j] = [0, 0, 0]; this.tgt[j] = [0, 0, 0]; }); this.curHipsY = 0; this.tgtHipsY = 0; this.curHipsPitch = 0; this.tgtHipsPitch = 0;
    this.poseName = 'idle'; this.poseSpeed = 1; this.talking = false; this.path = null; this.t = 0; this.seed = Math.random() * 100; this.opacityK = 1; this.faceYawTarget = null; this.speedMul = 1;
    this.setPose('idle');
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  setPose(name, speed = 1) { this.poseName = name; this.poseSpeed = speed; const p = POSES[name] || POSES.idle; const L = this.legLen; this.J.forEach(j => { this.tgt[j] = (p[j] || [0, 0, 0]).slice(); }); this.tgtHipsY = (p.hipsY || 0) * L; this.tgtHipsPitch = p.hipsPitch || 0; }
  face(x, z) { const dx = x - this.root.position.x, dz = z - this.root.position.z; this.root.rotation.y = Math.atan2(dx, dz); }
  walk(points, speed = 1.2, after = 'idle', faceAfter) { this.path = { pts: points.map(p => new THREE.Vector3(p[0], p[1] ?? 0, p[2])), i: 0, speed, after, faceAfter }; this.setPose('walk'); }
  update(dt, t) {
    this.t += dt; const T = this.t + this.seed;
    // path
    if (this.path) { const pa = this.path, tgt = pa.pts[pa.i]; const d = tgt.clone().sub(this.root.position); d.y = 0; const dist = d.length(); const step = pa.speed * dt; if (dist <= step) { this.root.position.x = tgt.x; this.root.position.z = tgt.z; pa.i++; if (pa.i >= pa.pts.length) { this.path = null; this.setPose(pa.after || 'idle'); if (pa.faceAfter) this.face(pa.faceAfter[0], pa.faceAfter[2] ?? pa.faceAfter[1]); } } else { d.normalize(); this.root.position.x += d.x * step; this.root.position.z += d.z * step; const ty = Math.atan2(d.x, d.z); let dy = ty - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * Math.min(1, dt * 8); } }
    const k = 1 - Math.exp(-8 * dt * this.poseSpeed);
    const add = {}; this.J.forEach(j => add[j] = [0, 0, 0]); let hipsAdd = 0;
    const n = this.poseName; const s = this.s;
    if (n === 'walk') { const w = T * 6.2 * this.speedMul; add.thighL[0] = Math.sin(w) * 0.6; add.thighR[0] = -Math.sin(w) * 0.6; add.shinL[0] = Math.max(0, -Math.sin(w)) * 0.8; add.shinR[0] = Math.max(0, Math.sin(w)) * 0.8; add.armL[0] = -Math.sin(w) * 0.5; add.armR[0] = Math.sin(w) * 0.5; hipsAdd = Math.abs(Math.sin(w)) * 0.03; add.torso[1] = Math.sin(w) * 0.06; }
    else { // idle breathing & sway
      this.torso.scale.y = 1 + 0.015 * Math.sin(T * Math.PI * 0.5); add.head[1] += Math.sin(T * 0.6) * 0.035; add.head[0] += Math.sin(T * 0.45 + 1) * 0.02; }
    if (this.talking || n === 'talk') { const g = Math.sin(T * 3.1) * 0.3; add.armR[0] += g * 0.5; add.foreR[0] += Math.sin(T * 4.3) * 0.25; add.head[0] += Math.sin(T * 5.2) * 0.04; if (this.talking && n === 'idle') { add.armR[0] += -0.35; add.foreR[0] += -0.6; add.armL[0] += -0.1; } }
    if (n === 'hammer') { const w = Math.max(0, Math.sin(T * 5)); add.armR[0] += -w * 1.0; add.foreR[0] += -w * 0.8; }
    if (n === 'wave') { add.armR[2] += Math.sin(T * 7) * 0.3; }
    if (n === 'weigh') { add.foreL[0] += Math.sin(T * 1.6) * 0.15; add.foreR[0] -= Math.sin(T * 1.6) * 0.15; }
    if (n === 'write') { add.foreR[0] += Math.sin(T * 6) * 0.06; add.armR[2] += Math.sin(T * 4) * 0.04; }
    if (n === 'cast') { add.armL[2] += Math.sin(T * 2) * 0.05; add.armR[2] -= Math.sin(T * 2) * 0.05; }
    for (const j of this.J) { const o = this[j]; for (let a = 0; a < 3; a++) { this.cur[j][a] += (this.tgt[j][a] - this.cur[j][a]) * k; } o.rotation.set(this.cur[j][0] + add[j][0], this.cur[j][1] + add[j][1], this.cur[j][2] + add[j][2]); }
    this.curHipsY += (this.tgtHipsY - this.curHipsY) * k; this.curHipsPitch += (this.tgtHipsPitch - this.curHipsPitch) * k; this.hips.position.y = this.legLen + this.curHipsY + hipsAdd * this.s; this.hips.rotation.x = this.curHipsPitch;
    if (this.cape) this.cape.rotation.x = 0.12 + Math.sin(T * 1.7) * 0.06 + (this.path ? 0.25 : 0) + (this.capeLift || 0);
    if (this.braid) this.braid.rotation.x = Math.sin(T * 2.1) * 0.12 + (this.path ? 0.2 : 0) + (this.hairLift || 0);
    if (this.scarfTail) { this.scarfTail.rotation.x = 0.5 + Math.sin(T * 7) * 0.25 * (this.windK || 1); this.scarfTail.rotation.z = Math.sin(T * 5.3) * 0.2; }
    // mouth flap
    if (this.mouth) { this.mouth.material.map = (this.talking && Math.sin(T * 6 * Math.PI) > 0) ? this.mouthOpenTex : this.mouthClosedTex; }
    if (this.props.staff && this.props.staff.userData.glow) this.props.staff.userData.glow.material.opacity = 0.35 + (this.staffGlow || 0) + 0.08 * Math.sin(T * 3);
  }
  setOpacity(k) { if (k === this.opacityK) return; this.opacityK = k; this.root.traverse(o => { if (o.isMesh && o.material && !o.userData.keep) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (!m.userData.origT) { m.userData.origT = m.transparent; } m.transparent = k < 1 || m.userData.origT; } if (!o.userData.mc) { o.userData.mc = true; o.material = ms[0].clone(); o.material.userData.origT = ms[0].userData.origT; } o.material.opacity = k; o.material.transparent = k < 1 || !!o.material.userData.origT; o.visible = k > 0.01; } }); }
}

// ---------------- poses (radians). arm.x < 0 raises forward; arm.z > 0 left arm out; right arm out = negative z ----------------
const POSES = {
  idle: { armL: [0, 0, 0.1], armR: [0, 0, -0.1], foreL: [-0.18, 0, 0], foreR: [-0.18, 0, 0] },
  walk: { armL: [0, 0, 0.08], armR: [0, 0, -0.08], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] },
  talk: { armR: [-0.7, 0, -0.25], foreR: [-1.1, 0, 0], armL: [0, 0, 0.1], foreL: [-0.2, 0, 0] },
  kneel: { hipsY: -0.5, thighL: [-1.55, 0, 0.05], shinL: [1.55, 0, 0], thighR: [-0.12, 0, -0.05], shinR: [1.5, 0, 0], armL: [-0.5, 0, 0.1], armR: [-0.5, 0, -0.1], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], torso: [0.12, 0, 0], head: [0.1, 0, 0] },
  write: { torso: [0.28, 0, 0], head: [0.5, 0, 0], armR: [-0.9, 0, -0.1], foreR: [-1.1, 0, 0], armL: [-0.8, 0, 0.1], foreL: [-0.9, 0, 0] },
  offer: { armL: [-1.3, 0, 0.1], armR: [-1.3, 0, -0.1], foreL: [-0.2, 0, 0], foreR: [-0.2, 0, 0] },
  hold: { armL: [-0.75, 0, -0.25], armR: [-0.75, 0, 0.25], foreL: [-1.55, 0, 0], foreR: [-1.55, 0, 0], head: [0.15, 0, 0] },
  point: { armR: [-1.5, 0, -0.1], foreR: [-0.05, 0, 0], armL: [0, 0, 0.1], head: [0, -0.15, 0] },
  reach: { armR: [-1.45, 0, -0.2], foreR: [-0.1, 0, 0], torso: [0.18, 0, 0], armL: [0, 0, 0.1] },
  cast: { armL: [-2.7, 0, 0.5], armR: [-2.7, 0, -0.5], foreL: [-0.1, 0, 0], foreR: [-0.1, 0, 0], head: [-0.35, 0, 0], torso: [-0.08, 0, 0] },
  recoil: { torso: [-0.3, 0, 0], head: [-0.35, 0, 0], armL: [-0.6, 0, 1.0], armR: [-0.6, 0, -1.0], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0], hipsPitch: -0.05 },
  hammer: { armR: [-1.1, 0, -0.1], foreR: [-0.9, 0, 0], armL: [-0.6, 0, 0.1], foreL: [-0.8, 0, 0], torso: [0.1, 0, 0] },
  lantern: { armR: [-1.15, 0, -0.35], foreR: [-1.0, 0, 0], armL: [0, 0, 0.1], head: [0, -0.1, 0] },
  lookUp: { head: [-0.45, 0, 0], armL: [0, 0, 0.1], armR: [-0.2, 0, -0.1], foreR: [-0.9, 0, 0] },
  wave: { armR: [-0.2, 0, -2.4], foreR: [-0.5, 0, 0], armL: [0, 0, 0.1] },
  weigh: { armL: [-0.9, 0, 0.5], armR: [-0.9, 0, -0.5], foreL: [-1.0, 0, 0], foreR: [-1.0, 0, 0] },
  sit: { hipsY: -0.5, thighL: [-1.55, 0, 0], thighR: [-1.55, 0, 0], shinL: [1.55, 0, 0], shinR: [1.55, 0, 0], armL: [-0.5, 0, 0.1], armR: [-0.5, 0, -0.1], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0] },
  bow: { torso: [0.35, 0, 0], head: [0.3, 0, 0] },
  carry: { armL: [-0.9, 0, -0.2], armR: [-0.9, 0, 0.2], foreL: [-1.3, 0, 0], foreR: [-1.3, 0, 0] },
  shrug: { armL: [0, 0, 0.5], armR: [0, 0, -0.5], foreL: [-0.9, 0, 0], foreR: [-0.9, 0, 0], head: [0, 0.1, 0.15] },
  spyglass: { armR: [-1.6, 0, -0.1], foreR: [-1.3, 0, 0], armL: [-0.4, 0, 0.1], foreL: [-1.0, 0, 0], head: [0, 0, 0.1] },
  tilt: { head: [0, 0, 0.17], armL: [0, 0, 0.1], armR: [0, 0, -0.1] },
};
// leg-posed hipsY values are fractions of leg length
Object.values(POSES).forEach(p => { if (p.hipsY) p.hipsY = p.hipsY; });

// ---------------- cast table ----------------
const SK = { fair: '#e9c4a6', tan: '#c98f6a', dark: '#7a4f35', king: '#e0b090', ald: '#c99a72', lia: '#c98f6a' };
const hairC = c => ({ style: 'short', color: c });
function robeSel(color, lining) { return { color, long: true, trim: '#cfd6e6', flare: 0.5 }; }
export const CAST = {
  'selena:ch1': { H: 1.8, skin: SK.fair, robe: { color: '#5a2f8a', long: true, trim: P.gold, flare: 0.5 }, tunic: '#5a2f8a', sash: '#e0a526', collar: { h: 0.25, color: '#5a2f8a' }, hair: { style: 'long', color: '#2a1a22' }, braid: '#2a1a22', face: { iris: '#8f6fd0' }, props: [['staff', 'handR', [0, 0.5, 0], [0, 0, 0]], ['scroll', 'back', [0.2, 0.3, -0.18], [0, 0, 1.2]]], cape: null },
  'selena:ch2': { H: 1.8, skin: SK.fair, robe: { color: '#4b2a7a', long: true, trim: '#cfd6e6', flare: 0.5 }, tunic: '#4b2a7a', sash: '#b0398f', collar: { h: 0.35, color: '#4b2a7a' }, hair: { style: 'long', color: '#2a1a22' }, braid: '#2a1a22', face: { iris: '#c58cff' }, props: [['staff', 'handR', [0, 0.5, 0], [0, 0, 0]]], cape: { color: '#b0398f', len: 0.55 } },
  'selena:ecl': { H: 1.78, skin: SK.fair, robe: { color: '#4b2a7a', long: true, trim: '#cfd6e6', flare: 0.5 }, tunic: '#241c3a', sash: '#4b2a7a', collar: { h: 0.35, color: '#241c3a' }, shoulderPads: '#241c3a', hair: { style: 'long', color: '#e8e6f5' }, braid: '#e8e6f5', face: { iris: '#c58cff' }, inkHand: '#3a2140', cape: { color: '#241c3a', len: 0.7, w: 1.3 }, props: [['staff', 'handR', [0, 0.5, 0], [0, 0, 0]]] },
  'selena:off': { H: 1.78, skin: SK.fair, robe: { color: '#4b2a7a', long: true, trim: '#cfd6e6', flare: 0.5 }, tunic: '#4b2a7a', sash: '#b0398f', collar: { h: 0.3, color: '#4b2a7a' }, hair: { style: 'long', color: '#e8e6f5' }, braid: '#e8e6f5', face: { iris: '#c58cff' }, inkHand: '#3a2140', props: [['staff', 'handR', [0, 0.5, 0], [0, 0, 0]]] },
  'aldren:young': { H: 1.72, wide: 1.2, skin: SK.ald, tunic: '#26356a', pants: '#5a4a3a', cloak: '#2a3a72', cape: { color: '#2a3a72', len: 0.55, w: 1.2 }, sleeve: '#26356a', hair: { style: 'short', color: '#e8e4dc' }, beard: { color: '#f0ece4', len: 0.3 }, hat: { type: 'cone', color: '#2a3a72' }, belt: '#45291a', props: [['tube', 'back', [0.12, 0.3, -0.2], [0.15, 0, 0.6]], ['book', 'handL', [0, -0.03, 0.08], [0, 0, 0]]] },
  'aldren:old': { H: 1.7, wide: 1.2, skin: SK.ald, tunic: '#26356a', pants: '#5a4a3a', cloak: '#2a3a72', cape: { color: '#2a3a72', len: 0.55, w: 1.2 }, sleeve: '#26356a', hair: { style: 'short', color: '#e8e4dc' }, beard: { color: '#f0ece4', len: 0.3 }, hat: { type: 'cone', color: '#2a3a72' }, glasses: true, belt: '#45291a', props: [['tube', 'back', [0.12, 0.3, -0.2], [0.15, 0, 0.6]]], stoop: 0.07 },
  'rei:young': { H: 1.65, wide: 1.35, belly: true, skin: SK.king, tunic: '#1f2a55', sleeve: '#26356a', pants: '#45291a', ermine: '#f4efe2', cape: { color: '#1f2a55', len: 0.6, w: 1.4 }, hair: { style: 'short', color: '#f2f0ea' }, beard: { color: '#8a8078', len: 0.3 }, hat: { type: 'crown' }, props: [] },
  'rei': { H: 1.65, wide: 1.35, belly: true, skin: SK.king, tunic: '#1f2a55', sleeve: '#26356a', pants: '#45291a', ermine: '#f4efe2', cape: { color: '#1f2a55', len: 0.6, w: 1.4 }, hair: { style: 'short', color: '#f2f0ea' }, beard: { color: '#8a8078', len: 0.32 }, hat: { type: 'crown' }, props: [] },
  'lia': { H: 1.55, skin: SK.lia, tunic: '#2f6f9a', pants: '#e8dcc0', boots: '#6b4226', scarf: '#e0a526', ponytailScarf: '#e0a526', hair: { style: 'bob', color: '#3a2218' }, satchel: '#7a4e2b', face: { iris: '#4a3a30' }, props: [['mapboard', 'handL', [0, -0.02, 0.1], [0.5, 0, 0]], ['quill', 'back', [0, 0, 0], [0, 0, 0]]] },
  'nara': { H: 1.68, skin: SK.dark, tunic: '#6b4a2e', pants: '#6b4a2e', boots: '#4a3a24', cloak: '#2f6b3f', cape: { color: '#2f6b3f', len: 0.5 }, belt: '#c9b037', hair: { style: 'short', color: '#1f1a1a' }, braid: '#1f1a1a', hat: { type: 'hood', color: '#2f6b3f' }, props: [['trailstaff', 'handR', [0, 0.45, 0], [0, 0, 0]]] },
  'borin': { H: 1.5, wide: 1.5, torsoK: 1.05, skin: SK.fair, tunic: '#c8642a', apron: '#5a3a28', pants: '#4a3a2a', hair: { style: 'short', color: '#c8572a' }, beard: { color: '#c8572a', len: 0.12 }, goggles: true, glove: '#5a3a28', props: [['hammer', 'handR', [0, 0.2, 0], [0, 0, 0]]] },
  'cael': { H: 1.82, skin: SK.fair, tunic: '#f2eee0', pants: '#8a8a8a', cloak: '#5fa8d8', cape: { color: '#5fa8d8', len: 0.75, w: 1.3 }, sash: '#d9a520', hair: { style: 'short', color: '#e0c070' }, wide: 0.9, props: [['spyglass', 'handR', [0, 0, 0.1], [0, 0, 0]]] },
  'mira': { H: 1.6, skin: SK.fair, robe: { color: '#b79ae0', long: true, trim: '#f4efe2', flare: 0.5 }, tunic: '#b79ae0', sleeve: '#b79ae0', collar: { h: 0.1, color: '#f4efe2' }, hair: { style: 'bun', color: '#2a2330' }, glasses: true, props: [['chalk', 'handL', [0, -0.02, 0.1], [0.5, 0, 0]]] },
  'rui': { H: 1.7, skin: '#d4a07a', tunic: '#2c4a6b', pants: '#d9a520', boots: '#3a2a1a', hair: { style: 'short', color: '#a8a8a8' }, beard: { color: '#b8b8b8', len: 0.18 }, hat: { type: 'straw', color: '#d8c070' }, props: [['fishrod', 'handR', [0, 0.5, 0], [0.3, 0, 0]]] },
  'luzia': { H: 1.6, wide: 1.3, belly: true, skin: SK.tan, robe: { color: '#4f8f4a', long: true, flare: 0.55 }, tunic: '#4f8f4a', apron: '#f2e6c8', hat: { type: 'baker', color: '#e07b2a' }, hair: { style: 'short', color: '#3a2a1a' }, props: [['basket', 'handL', [0, -0.05, 0.1], [0, 0, 0]], ['basket', 'handR', [0, -0.05, 0.1], [0, 0, 0]]] },
  'teo': { H: 1.5, skin: SK.tan, tunic: '#2c6fb0', pants: '#4a3a2a', hat: { type: 'cap', color: '#c2413a', feather: '#ffffff' }, satchel: '#7a4e2b', hair: { style: 'short', color: '#3a2a1a' }, props: [['scroll', 'handR', [0, -0.05, 0.05], [0, 0, 0]]] },
  'bia': { H: 1.4, skin: SK.lia, tunic: '#c97b6b', apron: '#f4efe2', hat: { type: 'baker', color: '#f4efe2' }, hair: { style: 'short', color: '#4a2a1a' }, braid: '#4a2a1a', robe: { color: '#c97b6b', long: true, flare: 0.5 }, props: [['tray', 'handR', [0, 0, 0.2], [0, 0, 0]]] },
  'rosa': { H: 1.58, skin: SK.fair, robe: { color: '#b9a98f', long: true, flare: 0.5 }, tunic: '#7a4f8f', cloak: '#7a4f8f', hair: { style: 'bun', color: '#b0b0b0' }, props: [] },
  'tome': { H: 1.68, belly: true, wide: 1.4, skin: SK.fair, tunic: '#b5482f', apron: '#f4efe2', hat: { type: 'toque', color: '#f4efe2' }, hair: { style: 'short', color: '#4a3a2a' }, beard: { color: '#4a3a2a', len: 0.02, mustache: true }, props: [['peel', 'handR', [0, 0.4, 0.05], [0.7, 0, 0]]] },
  'guarda': { H: 1.75, skin: SK.fair, tunic: '#cfd6e6', tabard: '#2f55a4', pants: '#4a4a5a', hair: { style: 'short', color: '#3a2a1a' }, hat: { type: 'cap', color: '#5b5f7a' }, props: [['spear', 'handR', [0, 0.5, 0], [0, 0, 0]]] },
  'curandeiro': { H: 1.6, skin: SK.tan, robe: { color: '#e8dcc0', long: true, flare: 0.5 }, tunic: '#e8dcc0', sash: '#4f8f4a', hair: { style: 'bun', color: '#3a2a1a' }, props: [] },
  'ferreiro': { H: 1.8, wide: 1.5, belly: true, skin: SK.fair, tunic: '#8a5a3a', apron: '#4a3020', pants: '#3a2a1a', hair: { style: 'short', color: '#b0b0b0' }, beard: { color: '#b0b0b0', len: 0.22 }, glove: '#4a3020', props: [['tongs', 'handR', [0, 0, 0.2], [0, 0, 0]]] },
  'guardacolina': { H: 1.75, skin: SK.fair, tunic: '#5fa8d8', cloak: '#5fa8d8', cape: { color: '#5fa8d8', len: 0.6 }, hair: { style: 'short', color: '#5a3a22' }, belt: '#c9a040', props: [] },
  'viajante': { H: 1.68, skin: SK.fair, tunic: '#7a4e2b', cloak: '#7a4e2b', cape: { color: '#7a4e2b', len: 0.85, w: 1.4 }, hat: { type: 'hood', color: '#7a4e2b' }, hair: null, props: [], noFace: true },
  'idoso': { H: 1.6, skin: SK.tan, tunic: '#8f6a8a', cloak: '#6a5a7a', cape: { color: '#6a5a7a', len: 0.55 }, hat: { type: 'straw', color: '#c8b070' }, hair: { style: 'short', color: '#d0d0d0' }, beard: { color: '#d0d0d0', len: 0.15 }, props: [['stick', 'handR', [0, 0.1, 0], [0, 0, 0]]] },
  'crianca': { H: 1.1, skin: SK.tan, tunic: '#c9a56a', hair: { style: 'short', color: '#3a2a1a' }, props: [] },
  'con1': { H: 1.7, skin: SK.fair, robe: { color: '#7a1f3a', long: true, flare: 0.5, trim: P.gold }, hat: { type: 'cone', color: '#7a1f3a' }, hair: { style: 'short', color: '#9a9a9a' }, beard: { color: '#c8c8c8', len: 0.2 }, props: [['scroll', 'handR', [0, -0.05, 0.05], [0, 0, 0]]] },
  'con2': { H: 1.7, skin: SK.tan, robe: { color: '#2f55a4', long: true, flare: 0.5, trim: P.gold }, hat: { type: 'cylinder', color: '#2f55a4' }, hair: { style: 'short', color: '#3a2a1a' }, props: [] },
  'con3': { H: 1.7, skin: SK.fair, robe: { color: '#5a5f7a', long: true, flare: 0.5, trim: P.gold }, hat: { type: 'mitre', color: '#5a5f7a' }, hair: { style: 'short', color: '#6a6a6a' }, beard: { color: '#aaaaaa', len: 0.1 }, props: [] },
  'con4': { H: 1.7, skin: SK.dark, robe: { color: '#a8771e', long: true, flare: 0.5, trim: P.gold }, hat: { type: 'flat', color: '#a8771e' }, hair: { style: 'short', color: '#1f1a1a' }, props: [] },
};
const FIG_TUNICS = ['#b98f6b', '#7a8f5a', '#8f6a8a', '#c9a56a', '#5a7a9a'], FIG_SKINS = ['#e9c4a6', '#c98f6a', '#7a4f35'];
export function figuranteCfg(n) {
  const r = rng(1000 + n); const hat = r.pick([null, null, { type: 'straw', color: '#c8b070' }, { type: 'hood', color: r.pick(FIG_TUNICS) }, { type: 'cap', color: '#7a4e2b' }]);
  return { H: r.range(1.45, 1.75), skin: r.pick(FIG_SKINS), tunic: r.pick(FIG_TUNICS), pants: '#5a4a3a', hair: { style: r() < 0.5 ? 'short' : 'bob', color: r.pick(['#3a2a1a', '#6a4a2a', '#1f1a1a', '#9a8a7a']) }, hat, props: r() < 0.5 ? [['bundle', 'back', [0, 0.35, -0.2], [0, 0, 0]]] : [], wide: r.range(0.9, 1.2) };
}

// ---------------- cast manager ----------------
export class Cast {
  constructor() { this.chars = new Map(); this.active = new Set(); this.talkSpeaker = null; }
  get(key) {
    let c = this.chars.get(key); if (c) return c;
    let cfg = CAST[key]; if (!cfg && key.startsWith('fig:')) cfg = figuranteCfg(parseInt(key.slice(4)) || 1);
    if (!cfg) { const base = key.split(':')[0]; cfg = CAST[base] || CAST[Object.keys(CAST).find(k => k.startsWith(base))]; }
    if (!cfg) throw new Error('unknown cast ' + key);
    c = Cast.factory ? Cast.factory(cfg, key) : new Character(cfg, key); this.chars.set(key, c); return c;
  }
  place(a, parent, origin) {
    const c = this.get(a.id); if (c.root.parent !== parent) parent.add(c.root);
    c.root.visible = true; c.setOpacity(1); this.active.add(c);
    c.root.position.set(a.at[0], a.at[1] || 0, a.at[2]); c.path = null; c.root.rotation.y = a.yaw != null ? a.yaw * Math.PI / 180 : 0; c.root.scale.setScalar(a.scale || 1);
    if (a.face) c.face(a.face[0] + 0, a.face[2] ?? a.face[1]);
    c.setPose(a.pose || 'idle', a.speed || 1); if (a.walk) c.walk(a.walk, a.walkSpeed || 1.2, a.after || 'idle', a.faceAfter); if (a.talk) c.talking = true; else c.talking = false;
    if (a.visible === false) c.root.visible = false;
    return c;
  }
  hideAll() { for (const c of this.active) { c.root.visible = false; c.path = null; c.talking = false; c.staffGlow = 0; c.capeLift = 0; c.hairLift = 0; c.root.position.y = 0; } this.active.clear(); }
  byId(id) { return this.chars.get(id) || [...this.chars.values()].find(c => c.key.startsWith(id)); }
  act(name, a) {
    const c = this.byId(a.id); if (!c) return;
    if (name === 'pose') c.setPose(a.pose, a.speed || 1);
    else if (name === 'move') c.walk([a.to], a.speed || 1.2, a.after || 'idle', a.faceAfter);
    else if (name === 'path') c.walk(a.path, a.speed || 1.2, a.after || 'idle', a.faceAfter);
    else if (name === 'face') c.face(a.at[0], a.at[2] ?? a.at[1]);
    else if (name === 'visible') c.root.visible = a.v !== false;
    else if (name === 'fade') c.fadeTo = { k: a.to ?? 0, rate: 1 / (a.seconds || 1) };
    else if (name === 'talk') c.talking = a.on !== false;
    else if (name === 'lift') { c.root.position.y = a.y || 0; c.capeLift = a.cape || 0; c.hairLift = a.hair || 0; c.staffGlow = a.glow || 0; }
    else if (name === 'prop') { const p = c.props[a.name]; if (p) p.visible = a.v !== false; }
    else if (name === 'yaw') c.root.rotation.y = a.deg * D2R;
    else if (name === 'setPos') c.root.position.set(a.at[0], a.at[1] || 0, a.at[2]);
  }
  update(dt, t, camera, speaker) {
    for (const c of this.active) {
      if (c.fadeTo) { const o = c.opacityK; const n = o + Math.sign(c.fadeTo.k - o) * c.fadeTo.rate * dt; const d = Math.abs(c.fadeTo.k - o); c.setOpacity(d < c.fadeTo.rate * dt ? c.fadeTo.k : n); if (c.opacityK === c.fadeTo.k) c.fadeTo = null; }
      const key = c.key.split(':')[0]; const sp = speaker ? speaker.toLowerCase() : null; if (sp) { const match = (sp === 'rei' && key === 'rei') || key === sp; if (match) c.talking = true; else if (c.autoTalk) c.talking = false; c.autoTalk = c.autoTalk || match; } else if (c.autoTalk) { c.talking = false; c.autoTalk = false; }
      c.update(dt, t);
    }
  }
}
Cast.factory = null;
