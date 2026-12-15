// SET reino: the whole kingdom on a 110 m disc, with states inteiro | partido | provisorio | religado.
import * as THREE from 'three';
import { P } from '../palette.js?v=aed5dbba19';
import { TEX, SPR } from '../textures.js?v=aed5dbba19';
import { Kit, GEO, mat, track, rng, lerp, clamp, smoothstep, fbm2, noise2, v3, catmull, EASE, canvasTex } from '../util.js?v=aed5dbba19';
import { spriteOf } from '../vfx.js?v=aed5dbba19';
import { makeHouses, treeGeo, rockGeo, instanced, addTower, boatGeo, foamTex, lighthouse } from './builders.js?v=aed5dbba19';
import { REGION_BEARING } from '../heart.js?v=aed5dbba19';

const ANCH = { castelo: [0, 12, 0], torre: [0, 40, 0], porto: [-49.5, 0.5, 49.5], floresta: [-69, 3, -12], aldeia: [-30, 5, -63], colinas: [61, 16, -35], forja: [54, 6, 45], eclipse: [15, 24, -87] };
const REG = { porto: [-49.5, 49.5, 0.5, 13], floresta: [-69, -12, 3.5, 26], aldeia: [-30, -63, 5, 17], colinas: [61, -35, 16, 24], forja: [54, 45, 6, 16], eclipse: [15, -87, 24, 11] };
const bearingDir = b => [Math.sin(b * Math.PI / 180), -Math.cos(b * Math.PI / 180)];
const BRIDGE_REG = ['porto', 'floresta', 'aldeia', 'colinas', 'forja'];

function canyonH(r) {
  if (r < 21.4) return 12;
  if (r < 23.4) return lerp(12, -5, smoothstep(21.7, 23.2, r));
  if (r < 28.4) return -5 + 0.8 * Math.sin((r - 23.4) / 5 * Math.PI);
  return lerp(-5, 12, smoothstep(28.6, 31.2, r));
}
export function terrainH(x, z) {
  const r = Math.hypot(x, z); const th = Math.atan2(x, -z);
  let h = canyonH(r);
  if (r > 31) {
    let reg = 2.5 + 1.4 * fbm2(x * 0.05 + 3, z * 0.05 + 7, 3);
    for (const k in REG) { const [rx, rz, ty, sg] = REG[k]; const d = Math.hypot(x - rx, z - rz); const g = Math.exp(-d * d / (2 * sg * sg)); let tgt = ty + (k === 'colinas' ? 3 * fbm2(x * 0.09, z * 0.09, 3) : k === 'eclipse' ? 7 * fbm2(x * 0.18, z * 0.18, 3) * g : k === 'forja' ? 2.5 * fbm2(x * 0.12, z * 0.12, 3) : 1.2 * fbm2(x * 0.1, z * 0.1, 2)); if (k === 'colinas') { for (const [hx, hz, hs] of [[61, -35, 1], [46, -52, 0.6], [75, -20, 0.55]]) tgt = Math.max(tgt, 4 + 13 * hs * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (2 * 11 * 11))); } reg = lerp(reg, tgt, Math.pow(g, 0.7)); }
    // the old causeway toward the eclipse keeps a ridge
    h = lerp(12, reg, smoothstep(33, 64, r));
    h += 0.4 * noise2(x * 0.3, z * 0.3) * smoothstep(33, 50, r);
  } else if (r < 21.4) h += 0.25 * noise2(x * 0.4, z * 0.4);
  // coast
  const portAng = 225 * Math.PI / 180; let da = Math.atan2(Math.sin(th - portAng), Math.cos(th - portAng));
  const R = 93 - 20 * Math.exp(-da * da / (2 * 0.5 * 0.5)) + 3 * noise2(th * 3, 1) - 2;
  const cb = smoothstep(R - 9, R + 3, r); h = lerp(h, -4, cb);
  // flat quay at the port
  const dp = Math.hypot(x - ANCH.porto[0], z - ANCH.porto[2]); h = lerp(h, 0.5, 1 - smoothstep(9, 17, dp)) ;
  return h;
}
// road polylines (world x,z)
function roadPts(name) {
  const [dx, dz] = bearingDir(REGION_BEARING[name]); const a = ANCH[name];
  const s = [dx * 31.5, dz * 31.5];
  const mid1 = [lerp(s[0], a[0], 0.4) + (name === 'floresta' ? 0 : 3), lerp(s[1], a[2], 0.4) + 2], mid2 = [lerp(s[0], a[0], 0.75) - 2, lerp(s[1], a[2], 0.75) + 3];
  return [s, mid1, mid2, [a[0], a[2]]];
}

export function build(ctx) {
  const root = new THREE.Group(); root.name = 'reino';
  const vfx = ctx.vfx; const S = { state: 'inteiro', t: 0, lightsOn: {}, bridges: [], beaconsOn: true, trafficOn: true };
  // ---------------- terrain ----------------
  const radii = [0, 3, 6, 9, 12, 15, 18, 20, 21, 21.6, 22, 22.4, 22.8, 23.2, 23.6, 24.2, 25, 26, 27, 28, 28.6, 29.2, 29.8, 30.4, 31, 31.8, 32.8, 34, 36, 38.5, 41, 44, 47.5, 51, 54.5, 58, 61.5, 65, 68.5, 72, 75.5, 79, 82.5, 86, 90, 94, 98, 102, 106, 110];
  const nSec = 200; const verts = [], cols = [], uvs = [], idx = []; const rr = rng(11); const cA = new THREE.Color();
  const roads = {}; for (const n of BRIDGE_REG) roads[n] = roadPts(n);
  roads.eclipse = [[3.8, -22], [8, -50], [12, -70], [15, -87]]; roads.castle = [[0, 0], [0, 8], [0, 16], [0, 22]];
  const segDist = (x, z, pts) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const vx = bx - ax, vz = bz - az; const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return best; };
  const Hs = []; // heights
  for (let i = 0; i < radii.length; i++) for (let j = 0; j < nSec; j++) { const a = j / nSec * Math.PI * 2, r = radii[i]; const x = Math.sin(a) * r, z = -Math.cos(a) * r; const h = terrainH(x, z); verts.push(x, h, z); Hs.push(h); uvs.push(x / 9, z / 9); }
  const colorFor = (x, z, h, nrm) => {
    const r = Math.hypot(x, z); const c = cA;
    if (r < 21.8) c.set(P.plateau).lerp(new THREE.Color('#6f9f40'), 0.5 * (0.5 + 0.5 * noise2(x * 0.2, z * 0.2)));
    else if (r < 31.4 && h < 11) { c.set(P.cliff); c.lerp(new THREE.Color('#6a6050'), clamp((11 - h) / 16)); if (h < -3.2) c.set('#4a5a58'); }
    else {
      const dP = Math.hypot(x - ANCH.porto[0], z - ANCH.porto[2]);
      c.set(P.grassLit).lerp(new THREE.Color(P.grassShadow), 0.4 + 0.4 * noise2(x * 0.08 + 9, z * 0.08));
      const dF = Math.hypot(x - REG.floresta[0], z - REG.floresta[1]); c.lerp(new THREE.Color('#3e8f3f'), Math.exp(-dF * dF / 700) * 0.8);
      const dA = Math.hypot(x - REG.aldeia[0], z - REG.aldeia[1]); c.lerp(new THREE.Color('#9ab25a'), Math.exp(-dA * dA / 400) * 0.6);
      const dC = Math.hypot(x - REG.colinas[0], z - REG.colinas[1]); c.lerp(new THREE.Color('#9fbf5a'), Math.exp(-dC * dC / 700) * 0.6);
      const dFo = Math.hypot(x - REG.forja[0], z - REG.forja[1]); c.lerp(new THREE.Color('#4a3c3c'), Math.exp(-dFo * dFo / 300) * 0.85);
      const dE = Math.hypot(x - REG.eclipse[0], z - REG.eclipse[1]); c.lerp(new THREE.Color('#2a2540'), Math.exp(-dE * dE / 260) * 0.95);
      c.lerp(new THREE.Color(P.quayLit), 1 - smoothstep(7, 14, dP));
      if (h < 0.4 && r > 60) c.lerp(new THREE.Color('#d8c090'), 0.8);
      if (h < -1) c.set('#3a8a8a').lerp(new THREE.Color('#1f5f7a'), clamp(-h / 4));
    }
    if (nrm < 0.82) c.lerp(new THREE.Color(P.cliff), (0.82 - nrm) * 2.2);
    return c;
  };
  const geo = new THREE.BufferGeometry();
  for (let i = 0; i < radii.length - 1; i++) for (let j = 0; j < nSec; j++) { const a = i * nSec + j, b = i * nSec + (j + 1) % nSec, c = (i + 1) * nSec + j, d = (i + 1) * nSec + (j + 1) % nSec; idx.push(a, b, c, b, d, c); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const nA = geo.attributes.normal; for (let i = 0; i < verts.length / 3; i++) { const c2 = colorFor(verts[i * 3], verts[i * 3 + 2], verts[i * 3 + 1], nA.getY(i)); const v = 0.88 + 0.2 * (nA.getX(i) * -0.3 + nA.getY(i) * 0.6 + nA.getZ(i) * 0.2); cols.push(c2.r * v, c2.g * v, c2.b * v); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); track(geo);
  const terrainMat = mat('lambert', '#ffffff', { map: TEX.grass('porto') });
  const CHAN = [35, 95, 177.5, 252.5, 307, 352]; const fullIdx = idx.slice(); const carvedIdx = [];
  for (let q = 0; q < fullIdx.length; q += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += verts[fullIdx[q + k] * 3] / 3; cz += verts[fullIdx[q + k] * 3 + 2] / 3; } let cut = false; if (Math.hypot(cx, cz) > 31) for (const b of CHAN) { const ar = b * Math.PI / 180, dx = Math.sin(ar), dz = -Math.cos(ar); const al = cx * dx + cz * dz, pe = Math.abs(cx * -dz + cz * dx); if (al > 31 && pe < 4.2 + 1.8 * Math.sin(al * 0.21 + b)) { cut = true; break; } } if (!cut) carvedIdx.push(fullIdx[q], fullIdx[q + 1], fullIdx[q + 2]); }
  S.setCarve = on => { geo.setIndex(on ? carvedIdx : fullIdx); };
  const terrain = new THREE.Mesh(geo, terrainMat); terrain.receiveShadow = true; root.add(terrain);
  // sea
  const seaG = track(new THREE.CircleGeometry(900, 48)); seaG.rotateX(-Math.PI / 2);
  const seaPos = seaG.attributes.position; const seaCol = []; for (let i = 0; i < seaPos.count; i++) { const d = Math.hypot(seaPos.getX(i), seaPos.getZ(i)); const c = new THREE.Color(P.seaShallow).lerp(new THREE.Color(P.seaDeep), smoothstep(90, 190, d)); seaCol.push(c.r, c.g, c.b); } seaG.setAttribute('color', new THREE.Float32BufferAttribute(seaCol, 3));
  const foam = foamTex(); foam.repeat.set(40, 40);
  const seaM = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.0, transparent: true, opacity: 0.93, emissiveMap: foam, emissive: '#7fb8c0', emissiveIntensity: 0.35 }));
  const sea = new THREE.Mesh(seaG, seaM); sea.position.y = -0.55; sea.receiveShadow = true; root.add(sea);
  // river in the canyon
  const riverG = track(new THREE.RingGeometry(23.4, 28.6, 72, 1)); riverG.rotateX(-Math.PI / 2);
  const foam2 = foamTex(); foam2.repeat.set(6, 6);
  const riverM = track(new THREE.MeshStandardMaterial({ color: P.seaShallow, roughness: 0.25, transparent: true, opacity: 0.85, emissiveMap: foam2, emissive: '#cfeedd', emissiveIntensity: 0.5 }));
  const river = new THREE.Mesh(riverG, riverM); river.position.y = -3.9; root.add(river);
  // ---------------- castle ----------------
  const ck = new Kit(), gk = new Kit(), roofK = new Kit(); const WALL_UV = 0.28;
  // plateau rim wall (stone cliff face skirt hides terrain seams)
  ck.add(GEO.box(), { p: [0, 12 + 8, 0], s: [13, 16, 13], c: P.stoneLit, shade: [0.7, 1.05], uv: WALL_UV }); // keep
  ck.add(GEO.box(), { p: [0, 12 + 16.4, 0], s: [14.4, 0.8, 14.4], c: P.stoneWarm, uv: WALL_UV });
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { ck.add(GEO.box(), { p: [i * 2, 12 + 17.2, s * 7], s: [1.0, 1.0, 0.8], c: P.stoneLit }); ck.add(GEO.box(), { p: [s * 7, 12 + 17.2, i * 2], s: [0.8, 1.0, 1.0], c: P.stoneLit }); }
  // heart tower shaft
  for (let i = 0; i < 6; i++) { const y = 28 + i * 2.0; const rr2 = 4.0 - 0.3 * Math.sin(i / 5 * Math.PI) + 0.0; ck.add(GEO.cyl(18), { p: [0, y + 1, 0], s: [rr2, 2.02, rr2], c: P.stoneLit, shade: [0.75, 1.05], uv: WALL_UV }); }
  ck.add(GEO.cylT(1.5, 20), { p: [0, 39.1, 0], s: [4.0, 1.6, 4.0], c: P.stoneWarm, uv: WALL_UV }); ck.add(GEO.cyl(24), { p: [0, 39.8, 0], s: [6.5, 0.7, 6.5], c: P.stoneLit, uv: WALL_UV });
  gk.add(GEO.tor(0.1, 24), { p: [0, 39.5, 0], r: [Math.PI / 2, 0, 0], s: [4.6, 4.6, 1], c: P.gold });
  // towers
  const towerRoofY = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) towerRoofY.push(addTower(ck, gk, sx * 12.2, sz * 12.2, 12, 4.6, 18.4, { uv: WALL_UV }));
  // curtain walls
  for (const s of [-1, 1]) { ck.add(GEO.box(), { p: [0, 12 + 4, s * 12.2], s: [20, 8, 1.6], c: P.stoneLit, shade: [0.7, 1.05], uv: WALL_UV }); ck.add(GEO.box(), { p: [s * 12.2, 12 + 4, 0], s: [1.6, 8, 20], c: P.stoneLit, shade: [0.7, 1.05], uv: WALL_UV }); for (let i = -4; i <= 4; i++) { ck.add(GEO.box(), { p: [i * 2.2, 12 + 8.5, s * 12.2], s: [1.0, 1.0, 1.7], c: P.stoneLit }); ck.add(GEO.box(), { p: [s * 12.2, 12 + 8.5, i * 2.2], s: [1.7, 1.0, 1.0], c: P.stoneLit }); } }
  // gate (south)
  ck.add(GEO.box(), { p: [0, 12 + 2.2, 13.1], s: [4.2, 4.4, 0.5], c: P.timberDark }); ck.add(GEO.cyl(12), { p: [0, 12 + 4.4, 13.1], r: [Math.PI / 2, 0, 0], s: [2.1, 0.5, 2.1], c: P.timberDark });
  // keep roofs (blue) and windows glow
  roofK.add(GEO.cone(4), { p: [0, 12 + 16.9 + 2.2, 0], r: [0, Math.PI / 4, 0], s: [8.2, 4.4, 8.2], c: P.roofBlue, shade: [0.6, 1.15] });
  const winK = new Kit(); const wr = rng(7);
  for (let i = 0; i < 18; i++) { const a = wr() * 4 * Math.PI / 2, side = wr.int(0, 3); const y = 12 + 4 + wr() * 10; const u = (wr() - 0.5) * 9; const off = 6.55; const pos = [[u, y, off], [u, y, -off], [off, y, u], [-off, y, u]][side]; winK.add(GEO.box(), { p: pos, s: side < 2 ? [0.9, 1.7, 0.1] : [0.1, 1.7, 0.9], c: P.lantern }); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; winK.add(GEO.box(), { p: [Math.cos(a) * 4.05, 30 + (i % 3) * 3, Math.sin(a) * 4.05], r: [0, -a, 0], s: [0.1, 1.5, 0.7], c: P.lantern }); }
  const castle = ck.mesh(mat('lambert', '#ffffff', { map: TEX.castleWall() })); const castleRoof = roofK.mesh(mat('lambert', '#ffffff', { map: TEX.roof('blue') })); const castleGold = gk.mesh(mat('std', P.gold, { vc: true, rough: 0.35, metal: 0.55 }));
  const castleWin = winK.mesh(mat('basic', '#ffffff', { vc: true }), { cast: false });
  root.add(castle, castleRoof, castleGold, castleWin); S.castleWin = castleWin;
  // tower roofs tinted (they are part of ck with roof colour); banners
  const bm = mat('lambert', '#ffffff', { map: TEX.banner(), vc: false, side: THREE.DoubleSide }); S.banners = [];
  for (const [bx, bz, ry] of [[-3, 13.4, 0], [3, 13.4, 0], [-6.7, 6, Math.PI / 2], [6.7, -4, -Math.PI / 2], [0, -6.7, Math.PI]]) { const b = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 5)), bm); b.position.set(bx, 12 + 11.5, bz * (Math.abs(bz) > 10 ? 0.5 : 1) * 1.0); b.rotation.y = ry; if (Math.abs(bz) > 10) b.position.z = 7.1; root.add(b); S.banners.push(b); }
  // waterfalls from the plateau (NE and W)
  const wfTex = canvasTex(64, (c, s, r) => { const g = c.createLinearGradient(0, 0, s, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(190,234,255,${0.2 + r() * 0.5})`; c.fillRect(r() * s, r() * s, 2 + r() * 3, 8 + r() * 22); } }, 61, { clamp: false });
  wfTex.wrapS = THREE.ClampToEdgeWrapping; wfTex.repeat.set(1, 2); S.wf = wfTex;
  for (const b of [45, 270]) { const [dx, dz] = bearingDir(b); const m = new THREE.Mesh(track(new THREE.PlaneGeometry(4, 17.5)), mat('basic', '#bfeaff', { map: wfTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, fog: true })); m.position.set(dx * 22.4, 12 - 8.5, dz * 22.4); m.lookAt(0, m.position.y, 0); m.rotateY(Math.PI); root.add(m); const mist = spriteOf('cloud', '#f0fbff', 9, 0.6, false); mist.position.set(dx * 24.5, -3, dz * 24.5); mist.material.fog = true; root.add(mist); S.mist = (S.mist || []).concat([mist]); }
  // ---------------- bridges (instanced decks) ----------------
  const deckK = new Kit(); deckK.add(GEO.box(), { p: [0, 11.75, 0], s: [4, 0.5, 1.25], c: P.stoneLit, shade: [0.7, 1.05], uv: 0.33 }); for (const s of [-1, 1]) { deckK.add(GEO.box(), { p: [s * 1.75, 12.45, 0], s: [0.5, 0.9, 1.25], c: P.stoneLit, shade: [0.8, 1.1], uv: 0.33 }); deckK.add(GEO.box(), { p: [s * 1.75, 12.95, 0], s: [0.65, 0.16, 1.3], c: P.stoneWarm }); }
  deckK.add(GEO.box(), { p: [0, 11.3, 0], s: [3.4, 0.5, 1.2], c: P.stoneWarm, shade: [0.5, 0.9] });
  const deckGeo = deckK.geometry(); const decks = new THREE.InstancedMesh(deckGeo, mat('lambert', '#ffffff', { map: TEX.stone('quay') }), 40); decks.castShadow = true; decks.receiveShadow = true; decks.frustumCulled = false; root.add(decks); S.decks = decks;
  const abut = new Kit(); const lant = new Kit(); const lg = new Kit();
  BRIDGE_REG.forEach((name, bi) => {
    const b = REGION_BEARING[name]; const [dx, dz] = bearingDir(b); const yaw = Math.atan2(dx, dz) + Math.PI / 2; // deck long axis (local x of segment geometry is width; z is length) -> we align z with radial direction
    const rotY = Math.atan2(dx, dz); const segs = [];
    for (let i = 0; i < 8; i++) { const rad = 21.0 + 1.25 * (i + 0.5); const home = { x: dx * rad, y: 0, z: dz * rad, ry: rotY, rx: 0, rz: 0 }; const r2 = rng(bi * 31 + i * 7 + 1); const fallen = { x: dx * rad + (r2() - 0.5) * 4, y: -15.6 + (r2() - 0.5) * 1.2, z: dz * rad + (r2() - 0.5) * 4, ry: rotY + (r2() - 0.5) * 0.6, rx: (r2() - 0.5) * 1.1, rz: (r2() - 0.5) * 1.4 }; segs.push({ home, fallen, cur: { ...home }, state: 'home', t: 0, delay: 0, from: null, to: null, idx: bi * 8 + i }); }
    S.bridges.push({ name, segs, dir: [dx, dz], rotY, rope: null });
    // abutments + lantern posts at both ends
    for (const rad of [20.8, 31.4]) { abut.add(GEO.box(), { p: [dx * rad, 11.1, dz * rad], r: [0, rotY, 0], s: [4.4, 1.6, 1.4], c: P.stoneLit, shade: [0.6, 1.0], uv: 0.33 }); for (const s of [-1, 1]) { const px = dx * rad * 1 + (-dz) * s * 1.9, pz = dz * rad + dx * s * 1.9; lant.add(GEO.cyl(6), { p: [px, 13.4, pz], s: [0.14, 2.4, 0.14], c: P.timberDark }); lg.add(GEO.box(), { p: [px, 14.75, pz], s: [0.34, 0.4, 0.34], c: P.lantern }); lant.add(GEO.cone(4), { p: [px, 15.1, pz], r: [0, Math.PI / 4, 0], s: [0.3, 0.25, 0.3], c: P.timberDark }); } }
  });
  root.add(abut.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })), lant.mesh(mat('lambert', '#ffffff', {}))); const lantGlow = lg.mesh(mat('basic', '#ffffff', { vc: true }), { cast: false }); root.add(lantGlow); S.lantGlow = lantGlow;
  // rope bridges (provisional)
  S.ropeG = new THREE.Group(); root.add(S.ropeG); S.ropeG.visible = false;
  S.bridges.forEach((br, bi) => { const [dx, dz] = br.dir; const k = new Kit(); const lat = 3.2; for (let i = 0; i < 20; i++) { const u = i / 19, rad = 20.5 + 11 * u; const sag = 0.8 * Math.sin(u * Math.PI); const r2 = rng(i + bi * 50); k.add(GEO.box(), { p: [dx * rad + -dz * lat, 11.9 - sag, dz * rad + dx * lat], r: [0, br.rotY + (r2() - 0.5) * 0.18, (r2() - 0.5) * 0.1], s: [1.6, 0.1, 0.4], c: P.timber, shade: [0.8, 1] }); } for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const u = i / 11, rad = 20.5 + 11 * u; const sag = 0.8 * Math.sin(u * Math.PI); k.add(GEO.box(), { p: [dx * rad + -dz * lat + (-dz) * s * 0.8, 12.9 - sag, dz * rad + dx * lat + dx * s * 0.8], r: [0, br.rotY, 0], s: [0.05, 0.05, 1.0], c: P.rope }); } const m = k.mesh(mat('lambert', '#ffffff', {})); m.visible = false; br.rope = m; S.ropeG.add(m); });
  // ---------------- fissures ----------------
  const fk = new THREE.BufferGeometry(); const fpos = [], fcol = []; const fr = rng(99);
  const crackTo = [...BRIDGE_REG.map(n => ANCH[n]), ANCH.eclipse];
  crackTo.forEach((a, ci) => { let px = Math.sin(REGION_BEARING[[...BRIDGE_REG, 'eclipse'][ci]] * Math.PI / 180) * 21, pz = -Math.cos(REGION_BEARING[[...BRIDGE_REG, 'eclipse'][ci]] * Math.PI / 180) * 21; const tx = a[0], tz = a[2]; const N = 28; for (let i = 0; i < N; i++) { const u = (i + 1) / N; const nx = lerp(px, tx, 1 / (N - i)) + (fr() - 0.5) * 4, nz = lerp(pz, tz, 1 / (N - i)) + (fr() - 0.5) * 4; const w = 1.4 + fr() * 2.2; const dxx = nx - px, dzz = nz - pz, l = Math.hypot(dxx, dzz) || 1; const sx = -dzz / l * w, sz = dxx / l * w; const y0 = terrainH(px, pz) + 0.12, y1 = terrainH(nx, nz) + 0.12; if (Math.hypot(px, pz) > 31.5 || Math.hypot(nx, nz) > 31.5) { fpos.push(px - sx, y0, pz - sz, px + sx, y0, pz + sz, nx - sx, y1, nz - sz, px + sx, y0, pz + sz, nx + sx, y1, nz + sz, nx - sx, y1, nz - sz); const hot = 0.6 + fr() * 0.4; for (let q = 0; q < 6; q++) fcol.push(0.9 * hot, 0.3 * hot, 1.0 * hot); } px = nx; pz = nz; } });
  fk.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fk.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3)); track(fk);
  const fissMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  S.fissU = { value: 0 }; S.fissI = { value: 2.0 };
  fissMat.onBeforeCompile = sh => { sh.uniforms.uReveal = S.fissU; sh.uniforms.uInt = S.fissI; sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW; void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix*vec4(transformed,1.0)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uReveal; uniform float uInt; varying vec3 vW; void main() { if (length(vW.xz) > uReveal) discard;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= uInt;'); };
  const fissures = new THREE.Mesh(fk, fissMat); fissures.renderOrder = 3; fissures.frustumCulled = false; root.add(fissures); S.fissures = fissures;
  // ---------------- roads ----------------
  const rk = new THREE.Group(); const roadMat = mat('lambert', '#ffffff', { map: TEX.grass('path'), vc: false });
  const mkRoad = (pts, wdt) => { const cp = pts.map(p => new THREE.Vector3(p[0], 0, p[1])); const N = Math.floor(cp.length * 14); const pos = [], uv = [], ix = []; let lenAcc = 0; let prev; for (let i = 0; i <= N; i++) { const p = catmull(cp, i / N); const q = catmull(cp, Math.min(1, (i + 0.5) / N)); const t = new THREE.Vector3().subVectors(q, p).setY(0); if (t.lengthSq() < 1e-6 && prev) t.copy(prev); t.normalize(); prev = t.clone(); const nx = -t.z * wdt / 2, nz = t.x * wdt / 2; if (i > 0) lenAcc += p.distanceTo(cp[0]) * 0 + 1; const h = terrainH(p.x, p.z) + 0.09; pos.push(p.x - nx, terrainH(p.x - nx, p.z - nz) + 0.09, p.z - nz, p.x + nx, terrainH(p.x + nx, p.z + nz) + 0.09, p.z + nz); uv.push(0, i * 0.5, 1, i * 0.5); if (i > 0) { const a = (i - 1) * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); track(g); const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; m.userData.pts = cp; return m; };
  for (const n of BRIDGE_REG) { const m = mkRoad(roads[n], 3.0); rk.add(m); S.roads = S.roads || {}; S.roads[n] = m; }
  rk.add(mkRoad(roads.eclipse, 2.6)); rk.add(mkRoad([[0, 5], [0, 11], [2, 18], [4, 24]].map(p => [p[0], p[1]]), 0.001));
  root.add(rk);
  // ---------------- porto cluster ----------------
  const pa = ANCH.porto; const portoG = new THREE.Group(); root.add(portoG);
  const houseList = []; const addH = (x, z, rot, roof = 'teal', s = 1, yy) => houseList.push({ x, y: yy ?? terrainH(x, z), z, rot, s, roof });
  for (let i = 0; i < 8; i++) { const a = -0.55 + i * 0.28 + (i > 3 ? 0.18 : 0); const rad = 11 + (i % 2) * 2.5; addH(pa[0] + Math.cos(a + 2.0) * rad * 1.1, pa[2] + Math.sin(a + 2.0) * rad * 0.9 - 4, -a - 2.0 + Math.PI / 2 + 0.2 * (i % 3 - 1), i % 3 ? 'terra' : 'teal', 1 + (i % 4) * 0.05); }
  // castle town ring on the plateau rim + villages
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.2, rad = 17.8; if (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) > 0.9) continue; addH(Math.sin(a) * rad, Math.cos(a) * rad, a + Math.PI, i % 2 ? 'terra' : 'teal', 0.9, 12); }
  for (let i = 0; i < 6; i++) addH(REG.colinas[0] - 12 + i * 4 + (i % 2) * 3, REG.colinas[1] + 18 + (i % 3) * 3, i * 0.7, 'terra', 0.9);
  for (let i = 0; i < 5; i++) addH(REG.forja[0] - 14 + i * 5, REG.forja[1] - 10 + (i % 2) * 5, 0.4 + i, 'teal', 0.9);
  for (let i = 0; i < 4; i++) addH(REG.floresta[0] + 14 + i * 5, REG.floresta[1] + 14 - i * 2, 1 + i, 'terra', 0.85);
  const houses = makeHouses(houseList); root.add(houses); S.houseGlow = houses.userData.glow;
  // quay + piers
  const qk = new Kit(); qk.add(GEO.box(), { p: [pa[0] + 4, 0.0, pa[2] + 4], r: [0, Math.PI / 4, 0], s: [30, 1.0, 8], c: P.quayLit, shade: [0.5, 1.0], uv: 0.25 }); for (const [ox, oz, len] of [[-3, 9, 22], [10, 2, 17]]) { qk.add(GEO.box(), { p: [pa[0] + ox + len * 0.35, 0.05, pa[2] + oz + len * 0.35], r: [0, Math.PI / 4, 0], s: [2.6, 0.35, len], c: P.timber, shade: [0.7, 1.0], uv: 0.3 }); for (let i = 0; i < 7; i++) { const t = i / 6; qk.add(GEO.cyl(5), { p: [pa[0] + ox + len * 0.35 * (0.2 + t * 1.6) + 0.9, -0.8, pa[2] + oz + len * 0.35 * (0.2 + t * 1.6) - 0.9], s: [0.18, 2.4, 0.18], c: P.timberDark }); } }
  root.add(qk.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })));
  const lh = lighthouse(10); lh.position.set(pa[0] + 11, 0.5, pa[2] + 9); root.add(lh); S.lighthouse = lh;
  // boats
  const bgeo = boatGeo(true); const bmat = mat('lambert', '#ffffff', {}); S.boats = [];
  [[pa[0] + 14, pa[2] + 11, 0.7], [pa[0] + 20, pa[2] + 16, 2.4], [pa[0] + 9, pa[2] + 22, 4.0]].forEach(([x, z, ph], i) => { const b = new THREE.Mesh(bgeo, bmat); b.position.set(x, -0.45, z); b.rotation.y = 0.8 + i; b.castShadow = true; root.add(b); S.boats.push({ m: b, home: new THREE.Vector3(x, -0.45, z), ph, leave: null, ry: 0.8 + i }); });
  // ---------------- trees, rocks ----------------
  const tgeo = treeGeo('broad', 0, 3), pgeo = treeGeo('pine', 0, 5), rgeo = rockGeo(4);
  const treeMat = mat('lambert', '#ffffff', {}); const trees = [], pines = [], rocks = []; const tr = rng(41);
  const okTree = (x, z) => { const r = Math.hypot(x, z); if (r < 33 || r > 85) return false; const h = terrainH(x, z); if (h < 0.8) return false; for (const n of BRIDGE_REG) { if (segDist(x, z, roads[n]) < 3.5) return false; } if (segDist(x, z, roads.eclipse) < 3) return false; const dP = Math.hypot(x - pa[0], z - pa[2]); if (dP < 14) return false; for (const hh of houseList) if (Math.hypot(x - hh.x, z - hh.z) < 5) return false; return true; };
  const tryT = (cx, cz, rad, n, list, sMin = 0.85, sMax = 1.2) => { let c = 0, tries = 0; while (c < n && tries++ < n * 8) { const a = tr() * 6.28, d = rad * Math.sqrt(tr()); const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!okTree(x, z)) continue; list.push({ x, y: terrainH(x, z) - 0.1, z, rot: tr() * 6.28, s: sMin + tr() * (sMax - sMin) * 0.8, rx: (tr() - 0.5) * 0.08, rz: (tr() - 0.5) * 0.08, c: new THREE.Color().setHSL(0.27 + (tr() - 0.5) * 0.04, 0.35 + tr() * 0.1, 0.5 + (tr() - 0.5) * 0.12) }); c++; } };
  tryT(REG.floresta[0], REG.floresta[1], 26, 230, trees); tryT(REG.aldeia[0], REG.aldeia[1] + 8, 24, 36, trees); tryT(0, 0, 80, 120, trees, 0.9, 1.3); tryT(REG.colinas[0], REG.colinas[1], 30, 30, pines, 0.9, 1.3); tryT(REG.forja[0] - 20, REG.forja[1] - 15, 20, 25, pines, 0.8, 1.2); tryT(REG.floresta[0] - 10, REG.floresta[1] - 15, 18, 40, pines, 0.9, 1.4);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, d = 6 + tr() * 14; const x = REG.floresta[0] + Math.cos(a) * d - 4, z = REG.floresta[1] + Math.sin(a) * d; trees.push({ x, y: terrainH(x, z) - 0.2, z, rot: tr() * 6, s: 2.1 + tr() * 0.5, c: new THREE.Color('#5a9a40') }); }
  // castle garden trees on plateau
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.5, d = 16.5; const x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 4 && z > 0) continue; trees.push({ x, y: 11.9, z, rot: tr() * 6, s: 0.55, c: new THREE.Color('#7fbf5a') }); }
  S.trees = instanced(tgeo, treeMat, trees, { cast: false }); S.pines = instanced(pgeo, treeMat, pines, { cast: false }); root.add(S.trees, S.pines); S.treeItems = trees;
  for (let i = 0; i < 90; i++) { const a = tr() * 6.28, d = 34 + tr() * 50; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!okTree(x, z)) continue; const s = 0.5 + tr() * 1.1; for (const [k, ox, oz] of [[1, 0, 0], [0.6, 1.5, 0.7], [0.35, -1.1, 1.2]]) rocks.push({ x: x + ox * s, y: terrainH(x + ox * s, z + oz * s) + 0.1, z: z + oz * s, rot: tr() * 6, s: s * k, c: new THREE.Color().setHSL(0.6, 0.08, 0.5 + tr() * 0.12) }); }
  root.add(instanced(rgeo, mat('lambert', '#ffffff', {}), rocks, { cast: false }));
  // aldeia huts (round thatch) + herb fields
  const hutK = new Kit(), hutR = new Kit(); const hutList = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, d = 7 + (i % 2) * 3; hutList.push({ x: REG.aldeia[0] + Math.cos(a) * d, z: REG.aldeia[1] + Math.sin(a) * d * 0.8 + 6 }); }
  hutK.add(GEO.cyl(10), { p: [0, 1.0, 0], s: [1.9, 2.0, 1.9], c: '#d8c08a', shade: [0.75, 1.05], uv: 0.3 }); hutK.add(GEO.box(), { p: [0, 0.85, 1.85], s: [0.9, 1.7, 0.2], c: P.timberDark }); hutR.add(GEO.cone(10), { p: [0, 3.0, 0], r: [0.04, 0, 0.03], s: [2.9, 2.5, 2.9], c: '#b89a52', shade: [0.65, 1.1], uv: 0 });
  const hutGeoW = track(hutK.geometry()), hutGeoR = track(hutR.geometry()); const hItems = hutList.map((h, i) => ({ x: h.x, y: terrainH(h.x, h.z), z: h.z, rot: i, s: 1 }));
  root.add(instanced(hutGeoW, mat('lambert', '#ffffff', { map: TEX.plaster() }), hItems, { cast: true }), instanced(hutGeoR, mat('lambert', '#ffffff', { map: TEX.roof('thatch') }), hItems, { cast: true })); hutList.forEach(h => houseList.push({ x: h.x, y: terrainH(h.x, h.z), z: h.z, rot: 0, s: 0.01, roof: 'teal' }));
  const fieldK = new Kit(); for (let i = 0; i < 8; i++) { const x = REG.aldeia[0] - 14 + (i % 4) * 5.5, z = REG.aldeia[1] - 8 + Math.floor(i / 4) * 5; fieldK.add(GEO.box(), { p: [x, terrainH(x, z) + 0.12, z], s: [4.6, 0.12, 4.0], c: i % 2 ? '#8fbf55' : '#c9b037', shade: [0.8, 1.05] }); }
  root.add(fieldK.mesh(mat('lambert', '#ffffff', {}), { cast: false }));
  // marker stones in the forest
  const mk = new Kit(), mg = new Kit(); for (let i = 0; i < 6; i++) { const a = i * 1.1, d = 10 + (i % 3) * 5; const x = REG.floresta[0] + 10 + Math.cos(a) * d, z = REG.floresta[1] + Math.sin(a) * d; const y = terrainH(x, z); mk.add(GEO.box(), { p: [x, y + 0.9, z], r: [0.04, a, 0.05], s: [0.9, 1.9, 0.5], c: P.markerStone, shade: [0.6, 1.05], uv: 0.4 }); mg.add(GEO.box(), { p: [x + Math.sin(a) * 0.0, y + 1.1, z], r: [0.04, a, 0.05], s: [0.35, 0.7, 0.54], c: P.markerRune }); } root.add(mk.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })), mg.mesh(mat('basic', '#ffffff', { vc: true }), { cast: false }));
  // ---------------- colinas towers + beacons ----------------
  const tk = new Kit(), tg = new Kit(); S.beacons = []; const towerPos = [[61, -35], [46, -52], [75, -20]];
  towerPos.forEach(([x, z], i) => { const y = terrainH(x, z); tk.add(GEO.cylT(0.8, 8), { p: [x, y + 3.5, z], s: [1.35, 7, 1.35], c: P.quayLit, shade: [0.6, 1.05], uv: 0.35, r: [0.03, 0, 0.03] }); tk.add(GEO.cyl(8), { p: [x, y + 7.2, z], s: [2, 0.5, 2], c: P.timber }); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.28; tk.add(GEO.box(), { p: [x + Math.cos(a) * 1.85, y + 7.8, z + Math.sin(a) * 1.85], s: [0.5, 0.6, 0.5], c: P.quayLit }); } tk.add(GEO.cyl(6), { p: [x, y + 7.6, z], s: [0.7, 0.4, 0.7], c: '#2a2020' }); const flame = spriteOf('flame', '#ffd890', 2.4, 1); flame.position.set(x, y + 9, z); root.add(flame); const halo = spriteOf('glow', P.lantern, 12, 0.5); halo.position.copy(flame.position); root.add(halo); const pl = new THREE.Group(); S.beacons.push({ flame, halo, i }); });
  root.add(tk.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })));
  // ---------------- forja ----------------
  const fo = new Kit(), fg = new Kit(); const fx = REG.forja[0], fz = REG.forja[1], fy = terrainH(fx, fz);
  fo.add(GEO.box(), { p: [fx, fy + 2.2, fz], r: [0, 0.4, 0], s: [11, 4.4, 8], c: '#4a3c3c', shade: [0.55, 1.0], uv: 0.3 }); fo.add(GEO.box(), { p: [fx, fy + 5.2, fz], r: [0, 0.4, 0], s: [12.4, 0.8, 9.4], c: '#2a2030' }); fo.add(GEO.cone(4), { p: [fx, fy + 7.4, fz], r: [0, 0.4 + Math.PI / 4, 0], s: [8.6, 4.4, 6.6], c: '#2a2030', shade: [0.6, 1.1] });
  for (const [ox, oz] of [[-3, -2], [3, -2.5]]) { fo.add(GEO.cylT(1.15, 8), { p: [fx + ox, fy + 8.5, fz + oz], s: [1.0, 8, 1.0], c: '#3a3030', shade: [0.6, 1.0], uv: 0.3 }); } fg.add(GEO.box(), { p: [fx + Math.sin(0.4) * 4.1, fy + 1.4, fz + Math.cos(0.4) * 4.1], r: [0, 0.4, 0], s: [3.2, 2.5, 0.15], c: '#ff7a2a' });
  root.add(fo.mesh(mat('lambert', '#ffffff', { map: TEX.stone('ecl') })), fg.mesh(mat('basic', '#ffffff', { vc: true }), { cast: false })); S.forgeMouth = spriteOf('glow', '#ff7a2a', 14, 0.6); S.forgeMouth.position.set(fx + 2, fy + 1.8, fz + 4.2); root.add(S.forgeMouth); S.chimneys = [[fx - 3, fy + 12.8, fz - 2], [fx + 3, fy + 12.8, fz - 2.5]];
  // ---------------- eclipse fortress ----------------
  const ek = new Kit(), eg = new Kit(); const ex = REG.eclipse[0], ez = REG.eclipse[1], ey = terrainH(ex, ez) + 0.5;
  ek.add(GEO.cone(7), { p: [ex, ey - 4, ez], s: [14, 14, 12], c: '#2a2540', shade: [0.5, 1.0], jitter: 0.3, uv: 0.2 });
  const tw = [[0, 0, 5.2, 34], [-6.5, 1.5, 3.4, 22], [6.5, 2.5, 3.2, 19]];
  tw.forEach(([ox, oz, rad, h], i) => { const lean = -Math.sign(ox) * 0.105; ek.add(GEO.cylT(0.85, 8), { p: [ex + ox, ey + h / 2, ez + oz], r: [0, 0, lean], s: [rad, h, rad], c: P.eclStone, shade: [0.55, 1.1], uv: 0.25 }); for (let q = 0; q < 8; q++) { const a = q / 8 * 6.28; ek.add(GEO.cone(4), { p: [ex + ox + Math.cos(a) * rad * 0.95 + lean * h * 0.5, ey + h + 0.7, ez + oz + Math.sin(a) * rad * 0.95], s: [0.5, 1.6, 0.5], c: P.eclEdge }); } ek.add(GEO.cone(8), { p: [ex + ox + lean * h * 0.55, ey + h + rad * 1.3, ez + oz], r: [0, 0, lean + (i === 0 ? 0.0 : 0.3 * Math.sign(ox))], s: [rad * 1.05, rad * 2.4, rad * 1.05], c: P.eclRoof, shade: [0.55, 1.1] }); for (let w = 0; w < 4; w++) eg.add(GEO.box(), { p: [ex + ox + lean * (h * (0.3 + 0.15 * w)) * 1.0, ey + h * (0.35 + 0.14 * w), ez + oz + rad * 0.86], s: [0.35, 1.3, 0.2], c: P.eclWindow }); });
  ek.add(GEO.box(), { p: [ex, ey + 3, ez + 5], s: [17, 6, 5], c: P.eclStone, shade: [0.55, 1.05], uv: 0.25 }); for (let q = -4; q <= 4; q++) ek.add(GEO.cone(4), { p: [ex + q * 2, ey + 6.8, ez + 5], s: [0.7, 1.7, 0.7], c: P.eclEdge });
  root.add(ek.mesh(mat('lambert', '#ffffff', { map: TEX.stone('ecl') })), eg.mesh(mat('basic', '#ffffff', { vc: true }), { cast: false }));
  S.eclipseSun = new THREE.Group(); { const disc = new THREE.Mesh(track(new THREE.CircleGeometry(15, 40)), track(new THREE.MeshBasicMaterial({ color: '#0b0716', fog: false }))); const corona = spriteOf('glow', P.eclGlow === undefined ? '#ffb070' : '#ffb070', 62, 0.9); const ring = new THREE.Mesh(track(new THREE.RingGeometry(15, 20, 48)), track(new THREE.MeshBasicMaterial({ map: SPR('glow'), color: '#ffb070', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }))); S.eclipseSun.add(corona, disc, ring); disc.position.z = 0.1; S.eclipseSun.position.set(ex + 6, ey + 44, ez - 70); root.add(S.eclipseSun); S.eclipseSun.visible = true; }
  // ---------------- village lights ----------------
  const lightPts = {}; const lcolor = new THREE.Color(P.lantern);
  const mkLights = (name, pts) => { const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); const m = track(new THREE.PointsMaterial({ color: lcolor, size: 2.4, map: SPR('glow'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false })); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; root.add(p); lightPts[name] = p; };
  const nearHouses = (cx, cz, rad) => houseList.filter(h => Math.hypot(h.x - cx, h.z - cz) < rad && h.s > 0.5).map(h => [h.x, h.y + 2.2, h.z]);
  mkLights('porto', nearHouses(pa[0], pa[2], 18)); mkLights('floresta', nearHouses(REG.floresta[0] + 20, REG.floresta[1] + 20, 20)); mkLights('aldeia', hutList.map(h => [h.x, terrainH(h.x, h.z) + 1.8, h.z])); mkLights('colinas', nearHouses(REG.colinas[0] - 6, REG.colinas[1] + 24, 16)); mkLights('forja', nearHouses(REG.forja[0], REG.forja[1], 20).concat([[fx + 2, fy + 2, fz + 4.2]])); mkLights('castelo', nearHouses(0, 0, 20).concat([[0, 12 + 3, 13.5], [-3, 24, 7], [3, 24, 7]]));
  S.lightPts = lightPts;
  // ---------------- traffic ----------------
  const trafficG = new THREE.Group(); root.add(trafficG); S.traffic = { g: trafficG, walkers: [], wagons: [], rider: null };
  { const wk = new Kit(); wk.add(GEO.cyl(6), { p: [0, 0.8, 0], s: [0.3, 1.0, 0.3], c: '#ffffff' }); wk.add(GEO.sph(6), { p: [0, 1.5, 0], s: 0.24, c: '#e9c4a6' }); wk.add(GEO.cyl(5), { p: [0.0, 1.1, -0.28], s: [0.2, 0.5, 0.15], c: '#8a6a3a' }); const wg = wk.geometry(); const wm = new THREE.InstancedMesh(wg, mat('lambert', '#ffffff', {}), 12); wm.frustumCulled = false; wm.castShadow = false; trafficG.add(wm); S.traffic.mesh = wm; const wr2 = rng(77); const tints = ['#b98f6b', '#7a8f5a', '#8f6a8a', '#c9a56a', '#5a7a9a']; for (let i = 0; i < 12; i++) { const br = S.bridges[i % 5]; S.traffic.walkers.push({ br, u: wr2(), dir: wr2() < 0.5 ? 1 : -1, sp: 0.5 + wr2() * 0.5, lane: (wr2() - 0.5) * 2.2 }); wm.setColorAt(i, new THREE.Color(tints[i % 5])); } wm.instanceColor.needsUpdate = true; }
  { const rk2 = new Kit(); rk2.add(GEO.box(), { p: [0, 1.2, 0], s: [0.5, 0.6, 1.8], c: '#6b4226' }); rk2.add(GEO.box(), { p: [0, 1.7, 0.9], s: [0.3, 0.6, 0.4], c: '#6b4226' }); for (const [x, z] of [[-0.18, 0.7], [0.18, 0.7], [-0.18, -0.7], [0.18, -0.7]]) rk2.add(GEO.box(), { p: [x, 0.5, z], s: [0.12, 1.0, 0.12], c: '#45291a' }); rk2.add(GEO.cyl(6), { p: [0, 2.1, 0], s: [0.3, 0.8, 0.3], c: '#2c6fb0' }); rk2.add(GEO.sph(6), { p: [0, 2.7, 0], s: 0.22, c: '#e9c4a6' }); const rider = rk2.mesh(mat('lambert', '#ffffff', {})); rider.scale.setScalar(1.8); trafficG.add(rider); S.traffic.rider = { m: rider, u: 0, path: roads.porto.map(p => new THREE.Vector3(p[0], 0, p[1])).concat([new THREE.Vector3(-8, 0, 12), new THREE.Vector3(0, 0, 21)]) }; }
  for (let i = 0; i < 2; i++) { const wk2 = new Kit(); wk2.add(GEO.box(), { p: [0, 0.9, 0], s: [1.6, 0.9, 3.0], c: '#8a5a34' }); wk2.add(GEO.cyl(8), { p: [0, 1.9, 0], r: [0, 0, Math.PI / 2], s: [0.9, 0.6, 0.9], c: '#f2e6c8' }); const m = wk2.mesh(mat('lambert', '#ffffff', {})); m.scale.setScalar(1.5); trafficG.add(m); S.traffic.wagons.push({ m, u: i * 0.5, path: roads.forja.map(p => new THREE.Vector3(p[0], 0, p[1])).concat([new THREE.Vector3(24, 0, 20)]).reverse() }); }
  // clouds for C1
  S.clouds = null;
  // ---------------- floating-islands dressing (broken states) ----------------
  const isl = new THREE.Group(); isl.visible = false; root.add(isl); S.isl = isl; const ir = rng(41);
  { const cloudT = canvasTex(256, (c, s, r) => { c.fillStyle = '#cfe3fb'; c.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, rad = 14 + r() * 40; const g = c.createRadialGradient(x, y, 0, x, y, rad); const l = r() < 0.5; g.addColorStop(0, l ? 'rgba(255,255,255,0.9)' : 'rgba(150,185,235,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
    cloudT.wrapS = cloudT.wrapT = THREE.RepeatWrapping; cloudT.repeat.set(14, 14); S.cloudT = cloudT;
    const cs = new THREE.Mesh(track(new THREE.PlaneGeometry(2400, 2400)), mat('basic', '#ffffff', { map: cloudT, fog: true })); cs.rotation.x = -Math.PI / 2; cs.position.y = -22; isl.add(cs);
    const rockM = mat('lambert', '#7a6a5c', { side: THREE.DoubleSide, vc: false }); const under = new THREE.Mesh(track(new THREE.ConeGeometry(112, 78, 40, 3, true)), rockM); under.rotation.x = Math.PI; under.position.y = -40; isl.add(under);
    const fallM = mat('basic', '#bfeaff', { map: wfTex, transparent: true, opacity: 0.8, side: THREE.DoubleSide, fog: true });
    for (let i = 0; i < 16; i++) { const ang = i < 6 ? [35, 95, 177.5, 252.5, 307, 352][i] : ir() * 360; const [dx, dz] = bearingDir(ang); const rad = i < 6 ? 108 : 100 + ir() * 8; const f = new THREE.Mesh(track(new THREE.PlaneGeometry(i < 6 ? 7 : 4 + ir() * 3, 24)), fallM); f.position.set(dx * rad, -12, dz * rad); f.lookAt(0, -12, 0); f.rotateY(Math.PI); isl.add(f); }
    for (let i = 0; i < 14; i++) { const a = ir() * 6.28, d = 135 + ir() * 130; const g = new THREE.Group(); const s = 6 + ir() * 12; const bot = new THREE.Mesh(track(new THREE.ConeGeometry(s, s * 1.8, 7, 1)), rockM); bot.rotation.x = Math.PI; bot.position.y = -s * 0.9; const top = new THREE.Mesh(track(new THREE.CylinderGeometry(s, s * 0.98, 0.8, 7)), mat('lambert', i % 3 ? '#6aa84a' : '#8fb85a', { vc: false })); g.add(bot, top); if (ir() < 0.7) { const tr = new THREE.Mesh(track(new THREE.ConeGeometry(s * 0.22, s * 0.7, 6)), mat('lambert', '#3f7f3a', { vc: false })); tr.position.set(s * 0.2, s * 0.4, 0); g.add(tr); } g.position.set(Math.cos(a) * d, -6 + ir() * 16, Math.sin(a) * d); isl.add(g); } }
  // ---------------- state & update ----------------
  const anchors = {}; for (const k in ANCH) anchors[k] = new THREE.Vector3(...ANCH[k]);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3(1, 1, 1);
  const applySeg = (seg) => { const c = seg.cur; tmpE.set(c.rx, c.ry, c.rz, 'YXZ'); tmpQ.setFromEuler(tmpE); tmpP.set(c.x, c.y, c.z); tmpM.compose(tmpP, tmpQ, tmpS); decks.setMatrixAt(seg.idx, tmpM); };
  const setSeg = (seg, which) => { seg.cur = { ...seg[which] }; seg.state = which; seg.anim = null; applySeg(seg); };
  S.bridges.forEach(b => b.segs.forEach(s => applySeg(s))); decks.instanceMatrix.needsUpdate = true;
  const brByName = n => S.bridges.find(b => b.name === n);
  const setLights = (name, on) => { S.lightsOn[name] = on; if (lightPts[name]) lightPts[name].visible = on; };
  const setAllLights = on => { Object.keys(lightPts).forEach(n => setLights(n, on)); S.castleWin.visible = on; S.houseGlow.visible = on; S.lantGlow.visible = on; };
  const api = {
    root, anchors, S, terrainH,
    setState(st) {
      S.state = st; const ropeNames = ['porto', 'floresta', 'colinas'];
      const down = st === 'partido' || st === 'provisorio';
      S.bridges.forEach(b => { b.segs.forEach(s => setSeg(s, down ? 'fallen' : 'home')); b.rope.visible = st === 'provisorio' && ropeNames.includes(b.name); }); decks.instanceMatrix.needsUpdate = true;
      S.fissU.value = down ? 200 : 0; S.fissI.value = st === 'partido' ? 2.0 : st === 'provisorio' ? 0.08 : 0; fissures.visible = down;
      const broken = st !== 'inteiro'; S.setCarve(broken); isl.visible = broken; sea.visible = !broken; river.visible = !broken;
      setAllLights(st !== 'partido'); if (st === 'provisorio') { setLights('colinas', false); setLights('forja', false); }
      S.beaconsOn = st === 'inteiro' || st === 'religado'; S.trafficOn = st === 'inteiro' || st === 'religado'; S.trafficK = st === 'religado' ? 1 : 0.6; trafficG.visible = S.trafficOn;
      S.banners.forEach(b => b.visible = true); S.ropeG.visible = st === 'provisorio';
    },
    update(dt, t, camPos) {
      S.t += dt; const T = S.t;
      wfTex.offset.y = -(T * 0.9) % 1; if (S.cloudT) S.cloudT.offset.x = (T * 0.002) % 1; foam.offset.set(T * 0.01, T * 0.02); foam2.offset.set(T * 0.01, T * 0.02); riverM.emissiveIntensity = 0.4;
      // segments anim
      let dirty = false;
      for (const b of S.bridges) for (const s of b.segs) if (s.anim) { const a = s.anim; a.t += dt; const k = clamp((a.t - a.delay) / a.dur); if (a.t >= a.delay) { dirty = true; if (a.type === 'fall') { const g = EASE.easeInQuad(k); for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz']) s.cur[key] = lerp(a.from[key], a.to[key], key === 'y' ? g : EASE.easeOutSine(k)); if (k >= 1 && !a.splashed) { a.splashed = true; vfx.puff([s.cur.x, -3.5, s.cur.z], 6, '#e9fff4', 1.8, 2.2); } } else { const g = EASE.easeOutCubic(k); for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz']) s.cur[key] = lerp(a.from[key], a.to[key], g); } applySeg(s); if (k >= 1) { s.state = a.type === 'fall' ? 'fallen' : 'home'; s.anim = null; } } }
      if (dirty) decks.instanceMatrix.needsUpdate = true;
      if (S.revealSpeed) { S.fissU.value = Math.min(260, S.fissU.value + S.revealSpeed * dt); if (S.fissU.value >= 260) S.revealSpeed = 0; }
      if (S.fissFade) { const f = S.fissFade; f.t += dt; const k = clamp(f.t / f.dur); S.fissI.value = lerp(f.a, f.b, k); if (k >= 1) { S.fissFade = null; if (f.b <= 0.001) fissures.visible = false; } }
      // beacons
      S.beacons.forEach((b, i) => { const on = S.beaconsOn; const pulse = on ? (0.55 + 0.45 * Math.max(0, Math.sin(T * 2.2 - i * 1.2))) : 0; b.flame.visible = on; b.halo.visible = on; b.flame.scale.set(1.6 + 0.2 * pulse, 2.4 + 0.5 * pulse, 1); b.halo.material.opacity = 0.2 + 0.4 * pulse; });
      // forge
      S.forgeMouth.material.opacity = (S.state === 'partido' ? 0.2 : 0.55) + 0.1 * Math.sin(T * 3);
      if (S.state !== 'partido' && Math.random() < dt * 14) for (const c of S.chimneys) vfx.smoke.emit({ pos: [c[0] + (Math.random() - 0.5) * 0.4, c[1], c[2] + (Math.random() - 0.5) * 0.4], vel: [1.0, 3, 0.3], life: 5, size0: 1.8, size1: 6, c0: '#6a6068', c1: '#9a96a0', alpha: 0.4, drag: 0.1 });
      // lighthouse beam / boats
      if (S.lighthouse.userData.beam) S.lighthouse.userData.beam.rotation.y += dt * 0.4;
      S.boats.forEach(b => { const bb = b.leave; if (bb) { bb.t += dt; const k = clamp((bb.t - bb.delay) / bb.dur); if (bb.t >= bb.delay) { const p = catmull(bb.pts, k); b.m.position.set(p.x, -0.45 + Math.sin(T * 1.3 + b.ph) * 0.08, p.z); const q = catmull(bb.pts, Math.min(1, k + 0.02)); b.m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); } } else { b.m.position.y = b.home.y + Math.sin(T * 1.3 + b.ph) * 0.1; b.m.rotation.z = Math.sin(T * 1.1 + b.ph) * 0.05; } });
      // traffic
      if (S.trafficOn) {
        const wm = S.traffic.mesh; S.traffic.walkers.forEach((w, i) => { w.u += dt * 0.04 * w.sp * w.dir; if (w.u > 1) { w.u = 1; w.dir = -1; } if (w.u < 0) { w.u = 0; w.dir = 1; } const [dx, dz] = w.br.dir; const rad = 14 + 24 * w.u; const x = dx * rad + -dz * w.lane, z = dz * rad + dx * w.lane; let y = rad > 21 && rad < 31.4 ? 12.25 : terrainH(x, z); tmpE.set(0, Math.atan2(dx * w.dir, dz * w.dir), 0); tmpQ.setFromEuler(tmpE); tmpP.set(x, y + Math.abs(Math.sin(T * 6 + i)) * 0.06, z); tmpS.set(1, 1, 1); tmpM.compose(tmpP, tmpQ, tmpS); wm.setMatrixAt(i, tmpM); }); wm.instanceMatrix.needsUpdate = true; tmpS.set(1, 1, 1);
        const r = S.traffic.rider; if (r && r.run) { r.u = Math.min(1, r.u + dt / (r.dur || 8)); const p = catmull(r.path, r.u), q = catmull(r.path, Math.min(1, r.u + 0.02)); r.m.position.set(p.x, terrainH(p.x, p.z) + (p.x * p.x + p.z * p.z < 31 * 31 && p.x * p.x + p.z * p.z > 21 * 21 ? 0.2 : 0), p.z); if (Math.hypot(p.x, p.z) > 21 && Math.hypot(p.x, p.z) < 31.5) r.m.position.y = 12; r.m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); r.m.visible = true; } else if (r) r.m.visible = !!r.run;
        S.traffic.wagons.forEach(w => { w.u = (w.u + dt * 0.02) % 1; const p = catmull(w.path, w.u), q = catmull(w.path, Math.min(1, w.u + 0.02)); w.m.position.set(p.x, Math.hypot(p.x, p.z) < 31.5 && Math.hypot(p.x, p.z) > 21 ? 12 : terrainH(p.x, p.z), p.z); w.m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); });
      }
      if (S.storm) { S.storm.t += dt; const k = clamp(S.storm.t / 4); S.storm.L.sprites.forEach(sp => { sp.material.opacity = 0.9 * k; }); }
    },
    beginBeat(beat) { S.eclipseSun.visible = !!beat.eclipseSun; },
    endShot() { },
    dispose() { },
    actions: {
      'reino.collapseBridge': a => { const b = brByName(a.region); if (!b) return; b.segs.forEach((s, i) => { s.anim = { type: 'fall', t: 0, delay: i * 0.06, dur: 1.4 + Math.random() * 0.4, from: { ...s.cur }, to: { ...s.fallen } }; }); },
      'reino.rebuildBridge': a => { const b = brByName(a.region); if (!b) return; b.segs.forEach((s, i) => { s.anim = { type: 'rise', t: 0, delay: i * 0.06, dur: 1.2, from: { ...s.cur }, to: { ...s.home } }; }); },
      'reino.impact': a => { const b = brByName(a.region); api.actions['reino.collapseBridge']({ region: a.region }); S.revealSpeed = 60; vfx.puff([ANCH[a.region][0], ANCH[a.region][1] + 2, ANCH[a.region][2]], 20, '#cfc8d8', 3, 3); const [dx, dz] = bearingDir(REGION_BEARING[a.region]); for (let i = 0; i < 20; i++) vfx.puff([dx * (21 + i * 0.5), 12.6, dz * (21 + i * 0.5)], 1, '#bdb5c8', 2.2, 2); fissures.visible = true; S.fissI.value = 2.0; if (S.fissU.value < 22) S.fissU.value = 22; },
      'reino.fissures': a => { fissures.visible = true; if (a.reveal != null) S.revealSpeed = a.reveal; if (a.intensity != null) { S.fissFade = { t: 0, dur: a.seconds || 3, a: S.fissI.value, b: a.intensity }; } if (a.hide) { fissures.visible = false; } },
      'reino.closeFissures': a => { S.fissFade = { t: 0, dur: a.seconds || 3, a: S.fissI.value, b: 0 }; },
      'reino.state': a => api.setState(a.state),
      'reino.lights': a => setLights(a.region, a.on !== false),
      'reino.allLights': a => setAllLights(a.on !== false),
      'reino.lightsSeq': a => { (a.regions || ['porto', 'floresta', 'aldeia', 'forja', 'colinas']).forEach((r, i) => setTimeout(() => setLights(r, a.on !== false), (a.gap ?? 0.3) * 1000 * i)); },
      'reino.beacons': a => { S.beaconsOn = a.on !== false; },
      'reino.boats': a => { S.boats.forEach((b, i) => { const p0 = b.m.position.clone(); const dirv = new THREE.Vector3(1, 0, 1).normalize(); b.leave = { t: 0, delay: i * 1.2, dur: a.dur || 14, pts: [p0, p0.clone().addScaledVector(dirv, 14).add(new THREE.Vector3(-4, 0, 3)), p0.clone().addScaledVector(dirv, 40).add(new THREE.Vector3(6, 0, -10)), p0.clone().addScaledVector(dirv, 90).add(new THREE.Vector3(-10, 0, 8))] }; }); },
      'reino.rider': a => { const r = S.traffic.rider; r.run = true; r.u = 0; r.dur = a.dur || 8; },
      'reino.clouds': a => { if (a.on === false) return; vfx.clouds(a.count || 20, a.y || 70, a.size || 34, a.color || '#ffffff', 190, 0.9); },
      'reino.stormClouds': a => { const L = vfx.clouds(a.count || 30, a.y || 90, 46, '#2b3550', 190, 0.95); L.speed = 6; L.sprites.forEach(s => { s.material.opacity = 0.2; }); S.storm = { L, t: 0 }; },
      'reino.timelapse': a => { S.treeGrow = { t: 0, dur: a.dur || 4 }; },
      'reino.banners': a => { S.banners.forEach(b => b.visible = a.on !== false); },
    },
  };
  S.api = api; setAllLights(true); api.setState('inteiro');
  return api;
}
