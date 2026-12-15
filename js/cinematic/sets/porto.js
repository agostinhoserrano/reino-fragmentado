// SET porto (arrival): proxy harbour + the ship prop `conves`. Ship-local frame: the ship sits at the set origin
// (bow toward -z, deck y = 0) and the harbour group slides past it, so ship-local cameras need no moving origin.
import * as THREE from 'three';
import { P } from '../palette.js?v=aed5dbba19';
import { TEX, SPR } from '../textures.js?v=aed5dbba19';
import { Kit, GEO, mat, track, rng, lerp, clamp, v3, canvasTex } from '../util.js?v=aed5dbba19';
import { spriteOf } from '../vfx.js?v=aed5dbba19';
import { makeHouses, boatGeo, foamTex, lighthouse, treeGeo, instanced } from './builders.js?v=aed5dbba19';
import { VM, GM, table, crate, sack, WOOD, WOOD_D } from './props.js?v=aed5dbba19';

export const H_FINAL = [-10, 0, -15];     // harbour offset when the ship is moored at the south pier tip
export const SPAWN_H = [0, 1.65, -4];     // spawn (eye) in harbour-local coordinates

export function build(ctx) {
  const root = new THREE.Group(); root.name = 'porto';
  const V = VM(), G = GM(); const S = { rem: 90, sail: null, t: 0, spin: 0 };
  // origin override so that origin + spawnLocal == handoff.position (the gameplay spawn)
  const hp = (ctx.opts && ctx.opts.handoff && ctx.opts.handoff.position) || [0, 1.65, 0];
  const spawnLocal = new THREE.Vector3(H_FINAL[0] + SPAWN_H[0], SPAWN_H[1], H_FINAL[2] + SPAWN_H[2]);
  const origin = new THREE.Vector3(hp[0] - spawnLocal.x, hp[1] - spawnLocal.y, hp[2] - spawnLocal.z);

  // ---- sea (static around the ship; texture scrolls to show motion)
  const seaTex = canvasTex(256, (c, W, r) => { c.fillStyle = '#3f9ccf'; c.fillRect(0, 0, W, W); for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, l = 14 + r() * 26; c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(20,70,130,0.35)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 3, x + l, y); c.stroke(); } }, 71);
  seaTex.wrapS = seaTex.wrapT = THREE.RepeatWrapping; seaTex.repeat.set(120, 120);
  const sea = new THREE.Mesh(track(new THREE.PlaneGeometry(1800, 1800)), new THREE.MeshLambertMaterial({ map: seaTex, color: '#ffffff' })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2; sea.receiveShadow = true; root.add(sea);
  // glitter
  const glit = []; const rg = rng(4); for (let i = 0; i < 90; i++) { const s = spriteOf('star', '#ffe9b8', 0.7 + rg() * 0.7, 0.0); s.position.set((rg() - 0.5) * 70, -1.1, -8 - rg() * 120); s.userData.ph = rg() * 20; root.add(s); glit.push(s); }

  // ---- harbour (moves)
  const harbour = new THREE.Group(); root.add(harbour); const hk = new Kit();
  // quay slab, plaza, land
  hk.add(GEO.box(), { p: [0, -0.6, -7], s: [48, 1.2, 14], c: '#cfc6b0', uv: 0.3, shade: [0.65, 1.0] });
  hk.add(GEO.box(), { p: [0, 0.07, -0.05], s: [48, 0.16, 0.5], c: '#b9b09a', uv: 0.3 });
  for (let i = 0; i < 16; i++) hk.add(GEO.cyl(6), { p: [-22 + i * 2.9, 0.35, 0.1], s: [0.12, 0.7, 0.12], c: i % 4 ? '#5a3a28' : '#3a3a4a' });
  const landM = mat('lambert', '#ffffff', { map: TEX.grass('porto'), vc: false });
  const landGeo = track(new THREE.PlaneGeometry(200, 120)); landGeo.rotateX(-Math.PI / 2); { const uv = landGeo.attributes.uv, ps = landGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) * 0.1, ps.getZ(i) * 0.1); }
  const land = new THREE.Mesh(landGeo, landM); land.position.set(0, -0.02, -74); land.receiveShadow = true; harbour.add(land);
  // piers
  for (const [px, len] of [[5.5, 16], [-14, 10]]) { hk.add(GEO.box(), { p: [px, -0.08, len / 2], s: [3, 0.2, len], c: '#a8773e', shade: [0.8, 1.05], uv: 0 }); for (let i = 0; i <= len / 2; i++) for (const sx of [-1.35, 1.35]) hk.add(GEO.cyl(6), { p: [px + sx, -0.6, i * 2], s: [0.14, 1.2, 0.14], c: WOOD_D }); for (let i = 0; i <= len / 2.5; i++) for (const sx of [-1.45, 1.45]) hk.add(GEO.cyl(5), { p: [px + sx, 0.4, i * 2.5], s: [0.05, 0.8, 0.05], c: WOOD }); }
  // north stair at x=-10
  for (let i = 0; i < 4; i++) hk.add(GEO.box(), { p: [-10, -0.3 - i * 0.28, 0.5 + i * 0.4], s: [2.4, 0.3, 0.5], c: '#b9b09a', uv: 0.4 });
  // Luzia's stall, crates, sacks
  const st = new Kit(); table(st, 2.2, 0.9, 0.9, '#9a6a3a'); const stm = st.mesh(V); stm.position.set(4, 0, -3); harbour.add(stm);
  for (let i = 0; i < 5; i++) { hk.add(GEO.cyl(5), { p: [2.9 + (i % 2) * 2.2, 1.2, -3.55 + (i > 1 ? 0.9 : 0)], s: [0.03, 2.4, 0.03], c: WOOD }); }
  for (let i = 0; i < 6; i++) hk.add(GEO.box(), { p: [4 - 1.3 + i * 0.52, 2.4, -3.2], r: [0.3, 0, 0], s: [0.5, 0.05, 1.3], c: i % 2 ? '#f4efe2' : '#4f8f4a' });
  for (let i = 0; i < 4; i++) crate(hk, 1.0 + i * 0.3, 0, -1.5 + (i % 2) * 0.4, 0.5, i); for (let i = 0; i < 3; i++) sack(hk, 6.4 + i * 0.5, 0, -2.2, 0.6, 1, '#d8c79a', false);
  harbour.add(hk.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })));
  // houses
  const hl = []; [-18, -11, -4, 4, 11, 18].forEach((x, i) => hl.push({ x, y: 0, z: -16 - (i % 2) * 0.8, rot: 0, s: 1.15, roof: i % 2 ? 'teal' : 'terra' })); [-14, -2, 8, 16].forEach((x, i) => hl.push({ x, y: 0, z: -25, rot: 0.2 * (i - 2), s: 1.1, roof: i % 2 ? 'terra' : 'teal' }));
  const houses = makeHouses(hl); harbour.add(houses); S.houseGlow = houses.userData.glow;
  // lighthouse at the end of the north pier
  const lh = lighthouse(10); lh.position.set(-14, 0, 10.5); harbour.add(lh); S.lh = lh;
  // moored boats
  const bg = boatGeo(true); const bm = mat('lambert', '#ffffff', {}); const bo = [[11.6, -1.0, 6, 0.1], [-11.2, -1.0, 5, -0.15], [11.8, -1.0, 12, 0.05]]; for (const [x, y, z, r] of bo) { const b = new THREE.Mesh(bg, bm); b.position.set(x, y + 0.3, z); b.rotation.y = r; b.castShadow = true; harbour.add(b); }
  // hills + trees behind
  const hill = new Kit(); const rr = rng(21); for (let i = 0; i < 9; i++) hill.add(GEO.ico(1), { p: [-90 + i * 24 + rr() * 8, 0, -95 - rr() * 20], s: [26 + rr() * 14, 12 + rr() * 14, 24], c: i % 2 ? '#7aa860' : '#6a9850', shade: [0.7, 1.05], jitter: 0.1 }); harbour.add(hill.mesh(V));
  const tr = new Kit(); for (let i = 0; i < 16; i++) { const x = -34 + i * 4.4 + rr() * 2, z = -32 - rr() * 14; tr.add(GEO.cyl(6), { p: [x, 1.6, z], s: [0.3, 3.2, 0.3], c: '#5a3a28' }); tr.add(GEO.ico(1), { p: [x, 4.2, z], s: [2.2, 2.0, 2.2], c: i % 3 ? '#3a8f4a' : '#4aa050', shade: [0.7, 1.1], jitter: 0.2 }); } harbour.add(tr.mesh(V));
  // window / lantern glows
  const glows = []; for (const [x, y, z] of [[-4, 2.2, -13.6], [4, 2.2, -13.6], [-11, 2.2, -13.6], [11, 2.2, -13.6], [4, 2.0, -3.5], [-9.8, 1.2, -0.6]]) { const g = spriteOf('glow', '#ffc66a', 2.4, 0.7); g.position.set(x, y, z); harbour.add(g); glows.push(g); }
  harbour.userData.glows = glows;
  const flags = []; for (const [x, z] of [[-18, -18], [18, -18], [0, -16]]) { const f = new THREE.Mesh(track(new THREE.PlaneGeometry(1.2, 0.7, 6, 1)), new THREE.MeshLambertMaterial({ color: '#c9344a', side: THREE.DoubleSide })); f.position.set(x + 0.6, 6.8, z); harbour.add(f); const pk = new Kit(); pk.add(GEO.cyl(5), { p: [x, 3.4, z], s: [0.05, 6.8, 0.05], c: WOOD_D }); harbour.add(pk.mesh(V)); flags.push(f); }
  S.flags = flags;

  // ---- ship `conves` (deck 6 x 3, rail 1.0, mast base, sail 4 x 5)
  const ship = new THREE.Group(); root.add(ship); const sk = new Kit(); const gk = new Kit();
  sk.add(GEO.box(), { p: [0, -0.55, 0], s: [3.0, 1.1, 6.0], c: '#8a5a34', shade: [0.55, 1.0], uv: 0 }); sk.add(GEO.box(), { p: [0, -0.04, 0], s: [2.9, 0.08, 5.9], c: '#b98a52', shade: [0.9, 1.1] });
  sk.add(GEO.cone(4), { p: [0, -0.55, -4.1], r: [-Math.PI / 2, Math.PI / 4, 0], s: [2.1, 2.4, 0.85], c: '#8a5a34', shade: [0.55, 1.0] }); sk.add(GEO.cone(4), { p: [0, -0.04, -4.05], r: [-Math.PI / 2, Math.PI / 4, 0], s: [2.0, 2.3, 0.04], c: '#b98a52' });
  sk.add(GEO.box(), { p: [0, -0.7, 3.2], s: [2.6, 1.1, 0.5], c: '#7a4a28' });
  for (let i = 0; i <= 6; i++) for (const sx of [-1.45, 1.45]) sk.add(GEO.cyl(5), { p: [sx, 0.5, -2.8 + i * 0.95], s: [0.05, 1.0, 0.05], c: WOOD }); for (const sx of [-1.45, 1.45]) sk.add(GEO.box(), { p: [sx, 1.0, 0], s: [0.07, 0.07, 5.9], c: '#a8773e' });
  sk.add(GEO.box(), { p: [0, 1.0, 2.95], s: [2.9, 0.07, 0.07], c: '#a8773e' }); sk.add(GEO.box(), { p: [-0.78, 1.0, -3.33], r: [0, 0.74, 0], s: [0.07, 0.07, 1.8], c: '#a8773e' }); sk.add(GEO.box(), { p: [0.78, 1.0, -3.33], r: [0, -0.74, 0], s: [0.07, 0.07, 1.8], c: '#a8773e' });
  sk.add(GEO.cyl(8), { p: [0, 3.5, -0.4], s: [0.12, 7.0, 0.12], c: '#6a4a30' }); sk.add(GEO.cyl(8), { p: [0, 0.15, -0.4], s: [0.3, 0.3, 0.3], c: '#5a3a28' }); sk.add(GEO.cyl(6), { p: [0, 2.1, -0.6], r: [Math.PI / 2, 0, 0], s: [0.07, 4.0, 0.07], c: '#6a4a30' });
  for (let i = 0; i < 3; i++) crate(sk, -0.9 + i * 0.1, 0, 1.6 + i * 0.5, 0.5, i * 0.5); sk.add(GEO.cyl(8), { p: [1.0, 0.35, 2.2], s: [0.3, 0.7, 0.3], c: '#7a4a28' });
  ship.add(sk.mesh(V));
  const sailGeo = track(new THREE.PlaneGeometry(4, 5, 8, 8)); sailGeo.rotateY(Math.PI / 2); const sail = new THREE.Mesh(sailGeo, new THREE.MeshLambertMaterial({ map: TEX.cloth('#f4efe2'), side: THREE.DoubleSide })); sail.position.set(0.05, 4.7, -0.6); sail.castShadow = true; ship.add(sail); S.sail0 = sailGeo.attributes.position.array.slice(); S.sailMesh = sail;
  const bannerF = new THREE.Mesh(track(new THREE.PlaneGeometry(0.9, 0.5, 5, 1)), new THREE.MeshLambertMaterial({ color: '#c9344a', side: THREE.DoubleSide })); bannerF.position.set(0, 7.1, -0.4); bannerF.rotation.y = Math.PI / 2; ship.add(bannerF); S.shipFlag = bannerF;
  // hands on the rail (only visible in POV beats): two chunky hands + sleeves
  const hands = new THREE.Group(); const hk2 = new Kit(); for (const sx of [-1, 1]) { hk2.add(GEO.box(), { p: [sx * 0.24, 1.04, -2.93], s: [0.13, 0.1, 0.16], c: '#e8b890', shade: [0.9, 1.05] }); for (let f = 0; f < 4; f++) hk2.add(GEO.box(), { p: [sx * 0.24 + (f - 1.5) * 0.028, 1.04, -3.04], s: [0.025, 0.05, 0.08], c: '#e8b890' }); hk2.add(GEO.cyl(8), { p: [sx * 0.26, 0.98, -2.6], r: [Math.PI / 2 - 0.1, 0, 0], s: [0.085, 0.7, 0.085], c: '#7a4e2b' }); } hands.add(hk2.mesh(V)); hands.visible = false; ship.add(hands); S.hands = hands;
  // spray at the bow
  const spray = []; for (let i = 0; i < 14; i++) { const s = spriteOf('dot', '#ffffff', 0.35, 0.0); s.userData = { ph: i / 14 }; ship.add(s); spray.push(s); } S.spray = spray;
  // gulls come from vfx events

  const api = {
    root, origin, ship, harbour, actorParent: harbour, spawnLocal, anchors: { spawn: spawnLocal },
    setState() { },
    update(dt, t) {
      S.t = t;
      if (S.sail) { const s = S.sail; s.t += dt; const k = clamp(s.t / s.dur); const v = lerp(s.v0, s.v1, k); const d = Math.min(S.rem, v * dt); if (k < 1 || true) S.rem = Math.max(0, S.rem - d); s.v = v; if (k >= 1) S.sail = null; }
      const v = S.sail ? S.sail.v : 0;
      harbour.position.set(H_FINAL[0], 0, H_FINAL[2] - S.rem); seaTex.offset.y = (seaTex.offset.y + (v * dt) / 15 * 0.12) % 1; seaTex.offset.x = (t * 0.004) % 1;
      // ship bob + sail flap
      ship.position.y = Math.sin(t * 1.3) * 0.05; ship.rotation.z = Math.sin(t * 0.9) * 0.012; ship.rotation.x = Math.sin(t * 1.1 + 1) * 0.008;
      const sp = S.sailMesh.geometry.attributes.position, p0 = S.sail0; for (let i = 0; i < sp.count; i++) { const y = p0[i * 3 + 1], z = p0[i * 3 + 2]; sp.setX(i, p0[i * 3] + Math.sin(t * 3.2 + z * 1.4 + y * 0.8) * 0.12 * (0.4 + (y + 2.5) / 5) + 0.25 * Math.sin((z + 2) / 4 * Math.PI)); } sp.needsUpdate = true;
      for (const f of [S.shipFlag, ...S.flags]) { const fp = f.geometry.attributes.position; if (!f.userData.p0) f.userData.p0 = fp.array.slice(); const q = f.userData.p0; for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(t * 6 + q[i * 3] * 5) * 0.12 * (q[i * 3] + 0.6)); fp.needsUpdate = true; }
      if (S.lh) { S.lh.userData.beam && (S.lh.userData.beam.rotation.y = t * 0.4); S.lh.userData.lamp && (S.lh.userData.lamp.material.opacity = 0.75 + 0.2 * Math.sin(t * 3)); }
      for (const g of glit) g.material.opacity = Math.max(0, Math.sin(t * 2.4 + g.userData.ph)) * 0.8;
      spray.forEach((s, i) => { const k = (t * 1.1 + s.userData.ph) % 1; s.position.set((i % 2 ? 1 : -1) * (0.7 + k * 1.1), -0.5 + Math.sin(k * Math.PI) * 0.9, -4.0 + k * 3.6); s.material.opacity = (v > 0.2 ? 0.8 : 0.2) * Math.sin(k * Math.PI); });
    },
    endShot() { },
    dispose() { },
    actions: {
      'porto.sail': a => { if (a.from != null) S.rem = a.from; S.sail = { t: 0, dur: a.seconds || 1, v0: a.v0 ?? 6, v1: a.v1 ?? 6, v: a.v0 ?? 6 }; },
      'porto.hands': a => { hands.visible = a.on !== false; },
      'porto.liftHands': a => { hands.userData.lift = a.seconds || 1; },
      'porto.lamp': a => { glows.forEach(g => g.material.opacity = a.on === false ? 0 : 0.8); },
    },
  };
  return api;
}
