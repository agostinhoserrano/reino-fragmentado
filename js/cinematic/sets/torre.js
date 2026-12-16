// SET torre: the Heart chamber (circular belvedere, 8 columns, pointed arches, ribbed roof, pedestal).
import * as THREE from 'three';
import { P } from '../palette.js?v=d39fd54fb3';
import { TEX } from '../textures.js?v=d39fd54fb3';
import { Kit, GEO, mat, track, rng, v3 } from '../util.js?v=d39fd54fb3';
import { Heart } from '../heart.js?v=d39fd54fb3';
import { spriteOf } from '../vfx.js?v=d39fd54fb3';

export function build(ctx) {
  const root = new THREE.Group(); root.name = 'torre';
  const stoneM = mat('lambert', '#ffffff', { map: TEX.castleWall() });
  const marbleM = mat('lambert', '#ffffff', {});
  const goldM = mat('std', P.gold, { rough: 0.35, metal: 0.6, vc: true });
  const roofM = mat('lambert', '#ffffff', { map: TEX.roof('blue'), side: THREE.DoubleSide });
  const kit = new Kit(), gold = new Kit();
  const r = rng(5);
  // floor: thick disc with compass rose on top
  const floorTop = new THREE.Mesh(track(new THREE.CircleGeometry(6, 64)), mat('lambert', '#ffffff', { map: TEX.compass(), vc: false })); floorTop.rotation.x = -Math.PI / 2; floorTop.position.y = 0.012; floorTop.receiveShadow = true; root.add(floorTop);
  kit.add(GEO.cyl(48), { p: [0, -0.4, 0], s: [6.35, 0.8, 6.35], c: P.stoneLit, shade: [0.7, 1], uv: 0.25 });
  kit.add(GEO.cyl(48), { p: [0, -1.4, 0], s: [5.4, 1.4, 5.4], c: P.stoneWarm, shade: [0.5, 0.9], uv: 0.25 });
  kit.add(GEO.cyl(48), { p: [0, 0.05, 0], s: [6.4, 0.18, 6.4], c: P.stoneLit, uv: 0.25 }); // lip
  // gold inlay ring
  gold.add(GEO.tor(0.03, 48), { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], s: [6.0, 6.0, 1], c: P.gold });
  // columns + arches
  for (let i = 0; i < 8; i++) {
    const a = (i * 45 + 22.5) * Math.PI / 180, x = Math.sin(a) * 5.4, z = Math.cos(a) * 5.4;
    kit.add(GEO.cyl(12), { p: [x, 0.35, z], s: [0.7, 0.7, 0.7], c: P.stoneWarm, uv: 0.3 }); // plinth
    kit.add(GEO.cylT(0.9, 12), { p: [x, 2.7, z], s: [0.5, 4.4, 0.5], c: P.stoneLit, shade: [0.75, 1.05], uv: 0.4, r: [0.02 * (r() - 0.5), 0, 0.02 * (r() - 0.5)] });
    kit.add(GEO.cyl(12), { p: [x, 5.05, z], s: [0.62, 0.35, 0.62], c: P.stoneWarm, uv: 0.3 });
    gold.add(GEO.tor(0.07, 14), { p: [x, 4.88, z], r: [Math.PI / 2, 0, 0], s: [0.52, 0.52, 1], c: P.gold });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * 45) * Math.PI / 180, cx = Math.sin(a) * 5.4, cz = Math.cos(a) * 5.4; const span = 2 * 5.4 * Math.sin(Math.PI / 8) - 0.9;
    const arc = new THREE.TorusGeometry(span, 0.32, 6, 14, Math.PI / 3);
    // local frame: x tangent, y up, z outward
    const rotY = a; // face outward along (sin a, cos a)
    for (const sgn of [1, -1]) {
      const g = arc.clone(); g.rotateZ(sgn > 0 ? Math.PI * 2 / 3 : 0); g.translate(sgn * span / 2, 0, 0);
      kit.add(g, { p: [cx, 5.05, cz], r: [0, rotY, 0], c: P.stoneLit, shade: [0.85, 1.05], uv: 0.35 });
    }
    arc.dispose();
    // keystone
    kit.add(GEO.box(), { p: [cx + Math.sin(a) * 0.0, 5.05 + span * 0.866 + 0.1, cz], r: [0, rotY, 0], s: [0.5, 0.5, 0.7], c: P.gold });
  }
  // ribbed roof
  const prof = []; for (let i = 0; i <= 12; i++) { const k = i / 12; const rad = 5.55 - 4.5 * (1 - Math.pow(1 - k, 1.6)) * 1.0; prof.push(new THREE.Vector2(rad, 7.95 + Math.sin(k * Math.PI * 0.5) * 2.2 + k * 0.4)); }
  const lathe = new THREE.Mesh(track(new THREE.LatheGeometry(prof, 32)), roofM); lathe.castShadow = true; root.add(lathe);
  for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * Math.PI / 180; const pts = prof.map((p, j) => new THREE.Vector3(Math.sin(a) * (p.x + 0.04), p.y + 0.04, Math.cos(a) * (p.x + 0.04))); const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.16, 6, false); kit.add(tube, { c: P.stoneLit, uv: 0.4 }); tube.dispose(); }
  gold.add(GEO.tor(0.18, 20), { p: [0, prof[12].y + 0.05, 0], r: [Math.PI / 2, 0, 0], s: [1.05, 1.05, 1], c: P.gold });
  // spire base on top (finial)
  gold.add(GEO.sph(8), { p: [0, prof[12].y + 0.6, 0], s: 0.3, c: P.gold });
  // pedestal
  kit.add(GEO.cyl(8), { p: [0, 0.5, 0], s: [0.55, 1.0, 0.55], c: P.marble, shade: [0.7, 1.05] });
  kit.add(GEO.cyl(8), { p: [0, 1.07, 0], s: [0.65, 0.14, 0.65], c: P.marble });
  gold.add(GEO.cyl(8), { p: [0, 0.28, 0], s: [0.58, 0.07, 0.58], c: P.gold });
  gold.add(GEO.cyl(8), { p: [0, 0.78, 0], s: [0.58, 0.07, 0.58], c: P.gold });
  // stair exit (west)
  for (let i = 0; i < 5; i++) kit.add(GEO.box(), { p: [-5.9 - i * 0.55, -0.15 - i * 0.3, 0], s: [0.6, 0.3, 2.2], c: P.stoneWarm, uv: 0.4 });
  root.add(kit.mesh(stoneM)); const gm = gold.mesh(goldM); root.add(gm);
  // banners on 2 columns
  const bm = mat('lambert', '#ffffff', { map: TEX.banner(), vc: false, side: THREE.DoubleSide });
  for (const i of [1, 5]) { const a = (i * 45 + 22.5) * Math.PI / 180; const b = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 4)), bm); b.position.set(Math.sin(a) * 4.88, 2.7, Math.cos(a) * 4.88); b.rotation.y = a + Math.PI; b.castShadow = true; root.add(b); }
  const heart = new Heart(root, ctx.vfx, ctx.lights);
  const anchors = { floorCentre: new THREE.Vector3(0, 0, 0), heart: new THREE.Vector3(0, 1.9, 0), core: new THREE.Vector3(0.3, 0.25, 3.4), sixth: new THREE.Vector3(5.0, 0.12, 0.8) };
  // coffer on the pedestal (P10, P21), held blue point, round map on the floor (P21)
  const cof = new THREE.Group(); { const ck = new Kit(); ck.add(GEO.box(), { p: [0, 0.09, 0], s: [0.55, 0.18, 0.38], c: '#2a2f5a', shade: [0.7, 1.0] }); ck.add(GEO.box(), { p: [0, 0.171, 0], s: [0.5, 0.02, 0.33], c: '#0c1020' }); ck.add(GEO.box(), { p: [0, 0.09, 0.19], s: [0.1, 0.06, 0.02], c: P.gold }); cof.add(ck.mesh(mat('lambert', '#ffffff', {}))); const lid = new THREE.Group(); lid.position.set(0, 0.18, -0.19); const lk = new Kit(); lk.add(GEO.box(), { p: [0, 0.04, 0.19], s: [0.57, 0.08, 0.4], c: '#2a2f5a' }); lk.add(GEO.box(), { p: [0, 0.085, 0.19], s: [0.3, 0.01, 0.15], c: P.gold }); lid.add(lk.mesh(mat('lambert', '#ffffff', {}))); cof.add(lid); cof.userData.lid = lid; const slit = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.3)), new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); slit.rotation.x = -Math.PI / 2; slit.position.y = 0.19; cof.add(slit); cof.userData.slit = slit; }
  cof.position.set(0, 1.14, 0); cof.visible = false; root.add(cof); const cofS = { open: 0, target: 0 };
  const held = new THREE.Group(); { const m = new THREE.Mesh(track(new THREE.OctahedronGeometry(1, 0)), track(new THREE.MeshStandardMaterial({ color: '#7fd0ff', emissive: '#3fa9ff', emissiveIntensity: 2.2, roughness: 0.2, flatShading: true }))); m.scale.set(0.07, 0.22, 0.07); held.add(m); const gl = spriteOf('glow', '#6fc0ff', 1.6, 0.9); held.add(gl); } held.visible = false; root.add(held); const heldS = { anim: null };
  const mapDisc = new THREE.Mesh(track(new THREE.CircleGeometry(2.4, 48)), new THREE.MeshLambertMaterial({ map: TEX.map('reino'), side: THREE.DoubleSide })); mapDisc.rotation.x = -Math.PI / 2; mapDisc.position.y = 0.02; mapDisc.visible = false; mapDisc.receiveShadow = true; root.add(mapDisc);
  // H0 hook crystal: faceted hexagonal bipyramid, physical glass look with a procedural env map
  const hookG = new THREE.Group(); hookG.position.set(0, 1.9, 0); hookG.visible = false; root.add(hookG); const hookS = { on: false, pulses: [], t0: 0, crack: 0, lights: [] };
  function makeEnv() { const r = ctx.renderer; if (!r) return null; const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: '#07040f', side: THREE.BackSide }))); const strip = (c, x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); }; strip('#ffffff', 5, 6, 4, 2, 7, 6); strip('#8fb0ff', -6, 2, 3, 1.4, 8, 4); strip('#c070ff', 0, -3, -7, 8, 1.4, 4); strip('#ffd9a0', 3, 7, -6, 3, 3, 3); const pm = new THREE.PMREMGenerator(r); const rt = pm.fromScene(sc, 0.02); const t = rt.texture; pm.dispose(); sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); track(rt); return t; }
  { const env = makeEnv(); const gm = new THREE.MeshPhysicalMaterial({ color: '#9a6cff', metalness: 0.05, roughness: 0.06, transmission: 0.5, thickness: 1.0, ior: 1.6, envMap: env, envMapIntensity: 2.4, emissive: '#4a1fa8', emissiveIntensity: 0.25, flatShading: true, clearcoat: 1, clearcoatRoughness: 0.04, attenuationColor: new THREE.Color('#7a3fff'), attenuationDistance: 0.7 }); track(gm);
    const octo = (r, n = 8) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); return s; };
    const bevGeo = (shape, depth, bt, bs, seg) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: seg, curveSegments: 1, steps: 1 }); g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return g; };
    const cr = new THREE.Group(); gm.flatShading = false; gm.transmission = 0; gm.iridescence = 1; gm.iridescenceIOR = 1.5; gm.iridescenceThicknessRange = [200, 600]; gm.thickness = 0.5; gm.roughness = 0.05; gm.metalness = 0.1; gm.color.set('#9a5cff'); gm.attenuationColor.set('#7a3fff'); gm.attenuationDistance = 1.2; gm.emissive.set('#6a2ae0'); gm.emissiveIntensity = 0.35; gm.envMapIntensity = 2.2; gm.needsUpdate = true;
    const body = new THREE.Mesh(track(bevGeo(octo(0.27), 0.12, 0.13, 0.10, 4)), gm); const tf = new THREE.Mesh(track(bevGeo(octo(0.14), 0.02, 0.07, 0.06, 3)), gm); tf.position.z = 0.17; const tb = tf.clone(); tb.position.z = -0.17; cr.add(body, tf, tb); cr.scale.setScalar(1.3); cr.rotation.y = 0.3; hookG.add(cr); hookS.cr = cr;
    const core = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.19, 4)), track(new THREE.MeshBasicMaterial({ color: '#e1b8ff' }))); hookG.add(core); hookS.core = core; const glow = spriteOf('glow', '#a04dff', 1.8, 0.3); glow.visible = false; hookG.add(glow); hookS.glow = glow;
    const pk = new THREE.Group(); const pm = new THREE.MeshPhysicalMaterial({ color: '#0590fc', emissive: '#0370fa', emissiveIntensity: 0.9, roughness: 0.12, iridescence: 0.6, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 2 }); track(pm); const gmat = new THREE.MeshStandardMaterial({ color: '#f2b233', emissive: '#a06a10', emissiveIntensity: 0.5, metalness: 0.9, roughness: 0.25, envMap: env, envMapIntensity: 2 }); track(gmat);
    const blade = (len, w, rim) => { const s = new THREE.Shape(); s.moveTo(0, -len * 0.5); s.lineTo(w, -len * 0.18); s.lineTo(0, len * 0.5); s.lineTo(-w, -len * 0.18); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: rim ? 0.02 : 0.025, bevelEnabled: true, bevelThickness: rim ? 0.014 : 0.02, bevelSize: rim ? 0.012 : 0.016, bevelSegments: 3, curveSegments: 1 }); e.translate(0, 0, rim ? -0.01 : -0.0125); e.computeVertexNormals(); return track(e); };
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const len = (i === 0 || i === 3) ? 0.62 : 0.42; const d = 0.56 + len * 0.5; const g = new THREE.Group(); const bl = new THREE.Mesh(blade(len, 0.075, false), pm); const rim = new THREE.Mesh(blade(len + 0.06, 0.095, true), gmat); rim.position.z = -0.012; g.add(rim, bl); g.position.set(Math.sin(a) * d, Math.cos(a) * d, 0); g.rotation.z = -a; pk.add(g); } pk.rotation.z = 0; hookG.add(pk); hookS.pk = pk;
    const crk = new THREE.Group(); const cmat = new THREE.MeshBasicMaterial({ color: '#ffffff' }); for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.7, 0.012)), cmat); l.position.set((i - 1) * 0.12, 0, 0.2); l.rotation.z = (i - 1) * 0.5; crk.add(l); } crk.visible = false; hookG.add(crk); hookS.crk = crk; }
  const api = {
    root, anchors, heart,
    setState(name) { if (name === 'hook') { heart.setMode('whole'); } },
    update(dt, t, camPos) { heart.update(dt, camPos);
      if (hookS.on) { hookS.t += dt; hookS.cr.rotation.y = 0.3 + Math.sin(hookS.t * 0.55) * 0.5;  let k = 0; for (const p of hookS.pulses) { const d = hookS.t - p; if (d > 0 && d < 0.5) k = Math.max(k, Math.exp(-d * 6)); } const sc = 1 + 0.06 * k; hookG.scale.setScalar(sc); hookS.core.scale.setScalar(1 + 0.5 * k); hookS.glow.material.opacity = 0.2 + 0.3 * k; hookS.cr.children[0].material.emissiveIntensity = 0.3 + 0.7 * k; if (hookS.crack > 0) { hookS.crk.visible = true; hookS.crk.scale.y = Math.min(1, hookS.crack); hookS.crack += dt * 2; } hookS.lights.forEach((l, i) => { if (i === 2) l.intensity = 2 + 5 * k; }); } cofS.open += (cofS.target - cofS.open) * Math.min(1, dt * 5); cof.userData.lid.rotation.x = -cofS.open * 1.9; cof.userData.slit.material.opacity = cofS.open * (heldS.in ? 0.7 : 0.0);
      if (heldS.anim) { const a = heldS.anim; a.t += dt; const k = Math.min(1, a.t / a.dur); const e = k * k * (3 - 2 * k); held.position.lerpVectors(a.a, a.b, e); if (k >= 1) heldS.anim = null; } held.rotation.y += dt * 1.5; },
    endShot() { hookS.on = false; hookG.visible = false; hookS.lights = []; cofS.open = cofS.target = 0; cof.visible = false; held.visible = false; heldS.anim = null; mapDisc.visible = false; },
    dispose() { heart.dispose(); },
    actions: {
      'torre.hook': a => { hookS.on = a.on !== false; hookG.visible = hookS.on; hookS.t = 0; hookS.pulses = []; hookS.crack = 0; hookS.crk.visible = false; heart.setMode('none'); if (hookS.on) { const L = ctx.lights; const k1 = L.acquire('#ffffff', 30, 12); k1.position.set(1.6, 3.4, 2.0).add(root.position); const k2 = L.acquire('#8fb0ff', 8, 9); k2.position.set(-2.2, 1.8, -1.6).add(root.position); const k3 = L.acquire('#a04dff', 3, 5); k3.position.set(0, 1.9, 0).add(root.position); hookS.lights = [k1, k2, k3]; } },
      'torre.coffer': a => { cof.visible = true; cofS.target = a.open ? 1 : 0; heldS.in = a.light !== false; if (a.snap) cofS.open = cofS.target; },
      'torre.point': a => { held.visible = a.visible !== false; const A = v3(a.pos || [0, 0, 0]); const B = v3(a.to || a.pos || [0, 0, 0]); held.position.copy(A); heldS.anim = { t: 0, dur: a.seconds || 0.01, a: A, b: B }; },
      'torre.map': a => { mapDisc.visible = a.on !== false; },
      'heart.crack': a => { heart.crack(a); if (hookS.on) hookS.crack = 0.01; }, 'heart.shatter': a => heart.shatter(a), 'heart.mode': a => heart.setMode(a.mode), 'heart.pulse': a => { heart.pulse(a.times); if (hookS.on) hookS.pulses = a.times.slice(); },
      'heart.flare': a => { heart.flarePoint(a.i); heart.pulseThread(a.i); }, 'heart.threads': a => heart.showThreads(a.on !== false, a.seconds || 2), 'heart.dock': a => heart.dock(a.starts, a.seconds), 'heart.ignite': () => heart.ignite(),
    },
  };
  return api;
}
