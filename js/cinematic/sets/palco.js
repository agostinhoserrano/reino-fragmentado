// SET palco: vignette stage (ground disc + painted backdrop) with six kits.
import * as THREE from 'three';
import { P } from '../palette.js?v=d39fd54fb3';
import { TEX, SPR } from '../textures.js?v=d39fd54fb3';
import { Kit, GEO, mat, track, rng, lerp, clamp, v3, canvasTex } from '../util.js?v=d39fd54fb3';
import { spriteOf } from '../vfx.js?v=d39fd54fb3';
import { foamTex } from './builders.js?v=d39fd54fb3';
import { prop, scatter } from '../props3d.js?v=d39fd54fb3';
import { VM, GM, table, crate, sack, hut, post, signpost, cart, stoneBlock, tree, WOOD, WOOD_D, IRON } from './props.js?v=d39fd54fb3';

const BD = { travessia: 'day', padaria: 'golden', nascente: 'forest', curandeiros: 'day', forja: 'storm', colinas: 'hills' };
const ENV_GROUND = { travessia: 'porto', padaria: 'quay', nascente: 'forest', curandeiros: 'porto', forja: 'quay', colinas: 'porto' };

function canvasMat(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; track(t); const m = mat('basic', '#ffffff', { map: t, side: THREE.DoubleSide }); return { c, x, t, m, draw, redraw(k) { draw(x, w, h, k); t.needsUpdate = true; } }; }

export function build(ctx) {
  const root = new THREE.Group(); root.name = 'palco';
  const S = { kit: null, kits: {}, A: [], t: 0, point: null, light: null, state: null, anim: {} };
  const V = VM(), G = GM();
  // backdrop cylinder (castle silhouette at north = -z)
  const bd = new THREE.Mesh(track(new THREE.CylinderGeometry(60, 60, 34, 48, 1, true)), mat('basic', '#ffffff', { map: TEX.backdrop('day'), side: THREE.BackSide, fog: false })); bd.position.y = 9; bd.rotation.y = Math.PI; bd.material.fog = false; root.add(bd); S.bd = bd;
  bd.material = new THREE.MeshBasicMaterial({ map: TEX.backdrop('day'), side: THREE.BackSide, fog: false, depthWrite: false }); bd.renderOrder = -5; track(bd.material);
  const bdTex = {}; const setBackdrop = k => { bd.material.map = bdTex[k] || (bdTex[k] = TEX.backdrop(k)); bd.material.needsUpdate = true; };

  function groundDisc(kind) {
    const g = new THREE.Group(); const m = mat('lambert', '#ffffff', { map: kind === 'quay' ? TEX.stone('quay') : TEX.grass(kind), vc: false });
    const geo = track(new THREE.CircleGeometry(14, 48)); geo.rotateX(-Math.PI / 2); const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 0.14, pos.getZ(i) * 0.14);
    const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; g.add(mesh); return g;
  }
  function addPoint(g, pos, color = '#4fb0ff') { /* handled by action */ }

  const BUILD = {
    travessia() {
      const g = new THREE.Group(); const k = new Kit(); const R = 14;
      // banks: extruded half discs with a 4 m river between them
      const bankMat = [mat('lambert', '#ffffff', { map: TEX.grass('porto'), vc: false }), mat('lambert', '#7a5a3a', { vc: false })];
      for (const sgn of [-1, 1]) {
        const a0 = Math.asin(2 / R); const sh = new THREE.Shape(); const xe = Math.sqrt(R * R - 4);
        if (sgn > 0) { sh.moveTo(-xe, 2); sh.lineTo(xe, 2); sh.absarc(0, 0, R, a0, Math.PI - a0, false); } else { sh.moveTo(xe, -2); sh.lineTo(-xe, -2); sh.absarc(0, 0, R, Math.PI + a0, 2 * Math.PI - a0, false); }
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 24 }); geo.rotateX(Math.PI / 2); const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 0.14, pos.getZ(i) * 0.14);
        track(geo); const mm = new THREE.Mesh(geo, bankMat); mm.receiveShadow = true; g.add(mm);
      }
      const bedGeo = track(new THREE.PlaneGeometry(2 * R, 4)); const bed = new THREE.Mesh(bedGeo, mat('lambert', '#6a5a4a', { vc: false })); bed.rotation.x = -Math.PI / 2; bed.position.y = -1.5; g.add(bed);
      const wt = canvasTex(256, (c, W, r) => { c.fillStyle = '#4a9fd0'; c.fillRect(0, 0, W, W); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = r() * W, y = r() * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18 + r() * 24, y + (r() - 0.5) * 3); c.stroke(); } }, 61); wt.repeat.set(7, 1); wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
      const water = new THREE.Mesh(track(new THREE.PlaneGeometry(2 * R, 4)), new THREE.MeshLambertMaterial({ map: wt, transparent: true, opacity: 0.88 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.35; g.add(water); S.anim.water = wt;
      // bridge (6 deck segments 1 m, along z, spanning the river)
      const deck = []; for (let i = 0; i < 6; i++) { const dk = new Kit(); dk.add(GEO.box(), { p: [0, 0, 0], s: [2.2, 0.3, 0.98], c: '#c9c1ad', shade: [0.8, 1.05], jitter: 0.1, uv: 0.4 }); dk.add(GEO.box(), { p: [-1.05, 0.3, 0], s: [0.14, 0.4, 0.98], c: '#a89f8a', uv: 0.4 }); dk.add(GEO.box(), { p: [1.05, 0.3, 0], s: [0.14, 0.4, 0.98], c: '#a89f8a', uv: 0.4 }); const m = dk.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })); m.position.set(0, 0.0, -2.5 + i); g.add(m); deck.push(m); }
      const rope = new THREE.Group(); const rk = new Kit(); for (let i = 0; i < 14; i++) rk.add(GEO.box(), { p: [0, -0.04 + Math.sin(i / 13 * Math.PI) * -0.25, -3 + i * 0.46], s: [1.6, 0.05, 0.4], c: '#9a7a4a', jitter: 0.2 }); for (const sx of [-0.85, 0.85]) { for (let i = 0; i < 13; i++) rk.add(GEO.cyl(4), { p: [sx, 0.5 + Math.sin((i + 0.5) / 13 * Math.PI) * -0.25, -2.77 + i * 0.46], r: [Math.PI / 2, 0, 0], s: [0.02, 0.5, 0.02], c: '#7a5a3a' }); rk.add(GEO.cyl(5), { p: [sx, 0.4, -3.1], s: [0.06, 1.1, 0.06], c: WOOD_D }); rk.add(GEO.cyl(5), { p: [sx, 0.4, 3.1], s: [0.06, 1.1, 0.06], c: WOOD_D }); } rope.add(rk.mesh(V)); g.add(rope);
      // abutments, planks, fissure glow
      k.add(GEO.box(), { p: [0, -0.3, -3.2], s: [2.6, 1.0, 1.2], c: '#b0a894', uv: 0.4 }); k.add(GEO.box(), { p: [0, -0.3, 3.2], s: [2.6, 1.0, 1.2], c: '#b0a894', uv: 0.4 });
      for (let i = 0; i < 3; i++) { k.add(GEO.box(), { p: [-0.7 + i * 0.7, -0.1 - i * 0.1, -2.2 + i * 0.05], r: [0.5 + i * 0.2, 0, 0.1 * i], s: [0.4, 0.06, 0.9], c: '#8a5a34' }); k.add(GEO.box(), { p: [-0.6 + i * 0.6, -0.1 - i * 0.12, 2.2], r: [-0.6, 0, 0.1], s: [0.4, 0.06, 0.8], c: '#8a5a34' }); }
      const fis = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 5)), new THREE.MeshBasicMaterial({ color: '#7a3fd0', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })); fis.rotation.x = -Math.PI / 2; fis.position.y = -1.0; g.add(fis);
      const fg = spriteOf('glow', '#a04dff', 6, 0); fg.position.y = -0.6; g.add(fg);
      hut(k, -5, -5, 0.4); hut(k, 5, -6, -0.5); signpost(k, 1.5, 3, 3, 0.4); cart(k, -1.5, 4, 0.2);
      g.add(k.mesh(mat('lambert', '#ffffff', { map: TEX.stone('quay') })));
      // rubble props etc.
      g.userData = { deck, rope, fis, fg, setState(st) { deck.forEach((m, i) => { m.visible = true; m.rotation.set(0, 0, 0); m.position.y = 0; }); rope.visible = false; fis.material.opacity = 0; fg.material.opacity = 0;
        if (st === 'quebrada') { deck[2].visible = false; deck[3].visible = false; }
        else if (st === 'partida') { deck.forEach((m, i) => { m.rotation.set(0.5 * (i % 2 ? 1 : -1), 0.1 * i, 0.2); m.position.y = -0.9 - 0.15 * (i % 3); }); fis.material.opacity = 0.4; fg.material.opacity = 0.5; }
        else if (st === 'provisoria') { deck.forEach((m, i) => { m.visible = false; }); deck[0].visible = deck[5].visible = true; rope.visible = true; } } };
      return g;
    },
    padaria() {
      const g = new THREE.Group(); const k = new Kit(); const R = 14;
      const sh = canvasTex(256, (c, W, r) => { c.fillStyle = '#4a9fd0'; c.fillRect(0, 0, W, W); }, 2);
      const seaM = new THREE.Mesh(track(new THREE.PlaneGeometry(60, 30)), new THREE.MeshLambertMaterial({ color: '#3a8fc0' })); seaM.rotation.x = -Math.PI / 2; seaM.position.set(0, -0.6, 19); g.add(seaM);
      const foam = new THREE.Mesh(track(new THREE.PlaneGeometry(60, 12)), new THREE.MeshBasicMaterial({ map: foamTex(), transparent: true, opacity: 0.5, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.55, 9.8); foam.material.map.wrapS = foam.material.map.wrapT = THREE.RepeatWrapping; foam.material.map.repeat.set(10, 2); g.add(foam); S.anim.foam = foam.material.map;
      k.add(GEO.box(), { p: [0, -0.4, -5], s: [34, 0.8, 18], c: '#d8cdb0', uv: 0.3 }); k.add(GEO.box(), { p: [0, -0.15, 4.0], s: [34, 0.3, 0.5], c: '#bfb398', uv: 0.3 });
      // bakery front (z = -4)
      k.add(GEO.box(), { p: [0, 1.5, -4.6], s: [5.6, 3.0, 2.6], c: '#f1e3c2', shade: [0.75, 1.0], uv: 0 }); for (const sx of [-2.8, 2.8]) k.add(GEO.box(), { p: [sx, 1.5, -3.3], s: [0.2, 3.0, 0.2], c: WOOD }); k.add(GEO.box(), { p: [0, 2.9, -3.3], s: [5.8, 0.2, 0.2], c: WOOD });
      k.add(GEO.cone(4), { p: [0, 4.3, -4.6], r: [0, Math.PI / 4, 0], s: [4.4, 2.2, 2.2], c: '#c8642a', shade: [0.7, 1.05], jitter: 0.1 }); k.add(GEO.box(), { p: [1.8, 4.6, -4.9], s: [0.6, 1.6, 0.6], c: '#9a8f80' });
      k.add(GEO.box(), { p: [0, 1.0, -3.28], s: [1.1, 2.0, 0.08], c: WOOD_D }); k.add(GEO.box(), { p: [1.9, 1.7, -3.28], s: [0.9, 0.9, 0.06], c: '#ffd88a' }); k.add(GEO.box(), { p: [-1.9, 1.7, -3.28], s: [0.9, 0.9, 0.06], c: '#ffd88a' });
      for (let i = 0; i < 8; i++) k.add(GEO.box(), { p: [-2.4 + i * 0.68, 2.55, -2.95], r: [0.45, 0, 0], s: [0.64, 0.05, 1.0], c: i % 2 ? '#f4efe2' : '#c9344a' });
      const kk = new Kit(); table(kk, 2.4, 0.9, 0.9, '#9a6a3a'); const tm = kk.mesh(V); tm.position.set(0, 0, -1.5); g.add(tm);
      // 4 half-loaves on the stall (cut faces visible)
      const lk = new Kit(); const half = (x, r, c) => { lk.add(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), { p: [x, 0.9, -1.5], s: [r, r * 0.7, r], c, shade: [0.8, 1.1], jitter: 0.1 }); lk.add(GEO.cyl(10), { p: [x, 0.9 + 0.005, -1.5], s: [r * 0.98, 0.01, r * 0.98], c: '#f6e2b0' }); };
      half(-0.62, 0.2, '#c8863a'); half(-0.2, 0.2, '#c8863a'); half(0.4, 0.12, '#c8863a'); half(0.68, 0.12, '#c8863a'); g.add(lk.mesh(V));
      for (let i = 0; i < 5; i++) crate(k, 3.5 + (i % 3) * 0.55 - (i > 2 ? 0.28 : 0), (i > 2 ? 0.5 : 0), 1 + (i % 2) * 0.1, 0.5, i * 0.4);
      for (let i = 0; i < 3; i++) sack(k, 4.4 + i * 0.1, 0, 0.5 + i * 0.5, 0.6, 1, '#d8c79a', false);
      k.add(GEO.cyl(6), { p: [-6, 0.25, 3.7], s: [0.15, 0.5, 0.15], c: '#3a3a4a' }); k.add(GEO.cyl(6), { p: [6, 0.25, 3.7], s: [0.15, 0.5, 0.15], c: '#3a3a4a' });
      g.add(k.mesh(mat('lambert', '#ffffff', { map: TEX.plasterStone() })));
      g.userData = { setState() { } }; return g;
    },
    nascente() {
      const g = new THREE.Group(); const k = new Kit(); const r = rng(9);
      for (let i = 0; i < 5; i++) { const a = (-0.9 + i * 0.5 + 3.14) ; const R = 9.5; tree(k, Math.sin(a * 1.0 + 1.1) * R, Math.cos(a * 1.0 + 1.1) * R, 14 + r() * 4, 0.9, '#4a3624', '#2a7a3a'); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; k.add(GEO.ico(1), { p: [Math.sin(a) * 6.5, 0.4, Math.cos(a) * 6.5], s: [1.2, 0.8, 1.2], c: '#3a8f4a', shade: [0.7, 1.1], jitter: 0.2 }); }
      signpost(k, -2, 1, 1, 0.3);
      const stones = [[0.5, 0, -3.2], [3.6, 0, -1.2], [3.0, 0, -3.8]]; stones.forEach(([x, y, z], i) => k.add(GEO.box(), { p: [x, 0.5, z], r: [0, i * 0.8, 0.08 * (i - 1)], s: [0.5, 1.0, 0.35], c: '#8f9aa4', shade: [0.6, 1.05], jitter: 0.15 }));
      k.add(GEO.cyl(18), { p: [2, 0.0, -2], s: [1.75, 0.2, 1.75], c: '#6a6f78' });
      g.add(k.mesh(V));
      const pool = new THREE.Mesh(track(new THREE.CircleGeometry(1.5, 28)), new THREE.MeshStandardMaterial({ color: '#4ab0d0', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.9, emissive: '#1a5a7a', emissiveIntensity: 0.4 })); pool.rotation.x = -Math.PI / 2; pool.position.set(2, 0.12, -2); g.add(pool);
      const runes = []; for (const [x, y, z] of stones) { const s = spriteOf('glow', '#7fd0ff', 1.3, 0.0); s.position.set(x, 0.7, z + 0.2); g.add(s); runes.push(s); }
      g.userData = { runes, setState() { } }; S.runes = runes; return g;
    },
    curandeiros() {
      const g = new THREE.Group(); const k = new Kit();
      hut(k, -3.5, -5, 0.2, 3.4, 2.8, '#b09a5a'); hut(k, 3.2, -5.2, -0.2, 3.2, 2.6, '#a89050');
      const fills = [0.4, 0.8, 0.6, 0.2, 0.9, 0.5]; for (let i = 0; i < 6; i++) sack(k, -2.25 + i * 0.9, 0, 0, 0.8, fills[i]);
      sack(k, 3.2, 0, 0.3, 0.8, 1); sack(k, 3.7, 0, 0.1, 0.8, 0.3);
      for (let i = 0; i < 2; i++) { k.add(GEO.cyl(5), { p: [-1.1 + i * 2.2, 1.0, -2.8], s: [0.04, 2.0, 0.04], c: WOOD }); } k.add(GEO.box(), { p: [0, 1.9, -2.8], s: [2.4, 0.04, 0.04], c: WOOD }); for (let i = 0; i < 8; i++) k.add(GEO.cone(5), { p: [-1 + i * 0.28, 1.65, -2.8], r: [Math.PI, 0, 0], s: [0.08, 0.4, 0.08], c: i % 2 ? '#6fae4a' : '#9fc060', jitter: 0.2 });
      for (let i = 0; i < 4; i++) crate(k, 5 + (i % 2) * 0.55, (i > 1 ? 0.5 : 0), -1 + (i % 2) * 0.1, 0.5, i);
      cart(k, 5.2, 2.2, 1.2);
      g.add(k.mesh(V));
      const lab = (txt, x, y, z, ry = 0) => { const c = canvasMat(128, 96, (cx, w, h) => { cx.fillStyle = '#e8d8b0'; cx.fillRect(0, 0, w, h); cx.strokeStyle = '#6b4a2a'; cx.lineWidth = 6; cx.strokeRect(3, 3, w - 6, h - 6); cx.fillStyle = '#3a2a1a'; cx.font = 'bold 54px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, w / 2, h / 2 + 3); }); c.redraw(); const m = new THREE.Mesh(track(new THREE.PlaneGeometry(0.36, 0.27)), c.m); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); const st = new Kit(); st.add(GEO.cyl(5), { p: [x, y / 2, z - 0.02], s: [0.025, y, 0.025], c: WOOD_D }); g.add(st.mesh(V)); return { m, c }; };
      lab('1/4', -2.25, 0.5, 0.5); lab('2/4', -1.35, 0.7, 0.5); lab('3/4', -0.45, 0.6, 0.5);
      const big = canvasMat(256, 192, (cx, w, h, kk) => { cx.fillStyle = '#e8d8b0'; cx.fillRect(0, 0, w, h); cx.strokeStyle = '#6b4a2a'; cx.lineWidth = 8; cx.strokeRect(4, 4, w - 8, h - 8); cx.fillStyle = '#3a2a1a'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        if (kk < 0.4) { cx.font = 'bold 100px serif'; cx.fillText('5/4', w / 2, h / 2 + 6); } else { const wipe = clamp((kk - 0.4) / 0.2); cx.fillStyle = '#e8d8b0'; cx.fillRect(0, 0, w * 0, h); if (kk < 0.6) { cx.fillStyle = '#e8d8b0'; cx.fillRect(10, 10, (w - 20) * wipe, h - 20); cx.fillStyle = '#3a2a1a'; cx.font = 'bold 100px serif'; cx.save(); cx.beginPath(); cx.rect((w - 20) * wipe + 10, 0, w, h); cx.clip(); cx.fillText('5/4', w / 2, h / 2 + 6); cx.restore(); } else { cx.fillStyle = '#c8a050'; const d = clamp((kk - 0.6) / 0.4); cx.fillRect(40, 130 - 80 * clamp(d * 2), 70, 80 * clamp(d * 2)); cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 5; cx.strokeRect(40, 50, 70, 80); if (d > 0.5) { cx.fillStyle = '#c8a050'; cx.fillRect(150, 130 - 20 * clamp((d - 0.5) * 2), 40, 20 * clamp((d - 0.5) * 2)); cx.strokeRect(150, 90, 40, 40); } } } });
      big.redraw(0); const bm = new THREE.Mesh(track(new THREE.PlaneGeometry(0.7, 0.52)), big.m); bm.position.set(2.9, 1.0, 0.1); bm.rotation.y = -0.15; g.add(bm); const bst = new Kit(); bst.add(GEO.cyl(5), { p: [2.9, 0.5, 0.05], s: [0.03, 1.0, 0.03], c: WOOD_D }); g.add(bst.mesh(V));
      g.userData = { board: big, setState() { } }; S.board = big; return g;
    },
    forja() {
      const g = new THREE.Group(); const k = new Kit();
      // shed
      for (const [x, z] of [[-3, -5.5], [3, -5.5], [-3, 1.5], [3, 1.5]]) k.add(GEO.cyl(6), { p: [x, 1.5, z], s: [0.14, 3, 0.14], c: WOOD_D });
      k.add(GEO.box(), { p: [0, 3.05, -2], r: [0.12, 0, 0], s: [7.2, 0.15, 7.4], c: '#6a4a30', shade: [0.7, 1.0] });
      // furnace
      stoneBlock(k, 0, 0, -4.2, 2.4, 1.8, 1.6, '#8a7f74'); k.add(GEO.box(), { p: [0, 0.8, -3.38], s: [1.0, 0.8, 0.1], c: '#ff8a2a' }); k.add(GEO.box(), { p: [0, 2.8, -4.4], s: [1.0, 2.2, 1.0], c: '#7a6f64', uv: 0.4 }); k.add(GEO.box(), { p: [1.1, 0.9, -3.2], s: [0.25, 0.4, 0.25], c: '#1c1612' });
      // anvil + stump
      k.add(GEO.cyl(8), { p: [0, 0.35, -1], s: [0.35, 0.7, 0.35], c: '#6a4a30' }); k.add(GEO.box(), { p: [0, 0.8, -1], s: [0.3, 0.2, 0.9], c: IRON, shade: [0.6, 1.1] }); k.add(GEO.box(), { p: [0, 0.68, -1], s: [0.18, 0.16, 0.4], c: IRON }); k.add(GEO.cone(4), { p: [0, 0.92, -1.55], r: [-Math.PI / 2, 0, 0], s: [0.1, 0.4, 0.1], c: IRON });
      // bench with bars and rulers
      const bk2 = new Kit(); table(bk2, 2.2, 1.2, 0.85, '#6a4a30'); const bm = bk2.mesh(V); bm.position.set(2.5, 0, -0.8); g.add(bm);
      const mk = (z, len, c, parts, off) => { const kk = new Kit(); kk.add(GEO.box(), { p: [len / 2, 0, 0], s: [len, 0.025, 0.07], c }); for (let i = 0; i <= parts; i++) kk.add(GEO.box(), { p: [len * i / parts, 0.02, 0], s: [0.012, 0.02, 0.07], c: '#222' }); const m = kk.mesh(V); m.position.set(2.5 - 0.6 + off, 0.86, z); g.add(m); return m; };
      mk(-0.62, 1.2, '#c0c4cc', 6, 0); mk(-0.5, 1.2, '#5a5f6a', 1, 0.0);
      const bar = mk(-0.32, 1.2, '#5a5f6a', 1, 0.0); const rulerB = mk(-0.2, 1.2, '#e0c078', 3, 0.0); const rulerA = mk(-0.62, 1.2, '#e0c078', 6, 0.2); rulerA.position.x += 0.2;
      const gold = new Kit(); for (const [z, f] of [[-0.2, 2 / 3]]) gold.add(GEO.box(), { p: [2.5 - 0.6 + 1.2 * f, 0.9, z], s: [0.03, 0.02, 0.1], c: '#ffd84a' });
      // portcullis
      const pg = new THREE.Group(); const pk = new Kit(); for (let i = 0; i < 7; i++) pk.add(GEO.box(), { p: [i * 0.28 - 0.84, 1.2, 0], s: [0.06, 2.4, 0.06], c: IRON }); for (let j = 0; j < 4; j++) pk.add(GEO.box(), { p: [0, 0.4 + j * 0.65, 0], s: [1.8, 0.06, 0.06], c: IRON }); pg.add(pk.mesh(V)); pg.position.set(-5, 0, -3); pg.rotation.y = Math.PI / 2; g.add(pg);
      const fk = new Kit(); fk.add(GEO.box(), { p: [-5, 1.3, -3], s: [0.4, 2.8, 2.4], c: '#7a6f64', uv: 0 }); // gate wall (portcullis passes in front)
      const wallL = new Kit(); wallL.add(GEO.box(), { p: [-5.3, 1.8, -3], s: [0.5, 3.6, 3.6], c: '#8a7f74', uv: 0.4 }); g.add(wallL.mesh(V));
      const day = new THREE.Mesh(track(new THREE.PlaneGeometry(2.0, 2.4)), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.0 })); day.position.set(-4.7, 1.2, -3); day.rotation.y = Math.PI / 2; g.add(day);
      g.add(k.mesh(V));
      const fireG = spriteOf('glow', '#ff8a2a', 4, 0.8); fireG.position.set(0, 0.9, -3.2); g.add(fireG);
      g.userData = { pg, day, rulerA, fireG, setState() { pg.position.y = 0; day.material.opacity = 0; rulerA.position.x = 2.5 - 0.6 + 0.2; }, ruler0: rulerA.position.x }; return g;
    },
    colinas() {
      const g = new THREE.Group(); const k = new Kit(); const r = rng(14);
      // cliff edge at z < -6
      k.add(GEO.box(), { p: [0, -4.5, -10], s: [30, 9, 8], c: '#7a6a5a', shade: [0.5, 1.0], jitter: 0.12, uv: 0.2 });
      // tower (7 m)
      k.add(GEO.cylT(0.9, 10), { p: [-4, 3.2, -3], s: [1.1, 6.4, 1.1], c: '#b9b2a2', uv: 0.4, shade: [0.7, 1.05] }); k.add(GEO.cyl(10), { p: [-4, 6.6, -3], s: [1.5, 0.3, 1.5], c: WOOD_D }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.add(GEO.box(), { p: [-4 + Math.cos(a) * 1.4, 7.1, -3 + Math.sin(a) * 1.4], s: [0.12, 1.0, 0.12], c: WOOD }); } k.add(GEO.cyl(10), { p: [-4, 7.65, -3], s: [1.5, 0.1, 1.5], c: WOOD_D }); k.add(GEO.cone(8), { p: [-4, 8.8, -3], s: [1.7, 2.0, 1.7], c: '#2f55a4', shade: [0.7, 1.05] }); k.add(GEO.box(), { p: [-4, 2, -1.9], s: [0.7, 4, 0.1], c: WOOD }); // ladder
      // trail posts (6, spacing 1.5), z = 2
      for (let i = 0; i < 6; i++) { const x = -3.75 + i * 1.5; k.add(GEO.cyl(6), { p: [x, 0.7, 2], s: [0.07, 1.4, 0.07], c: WOOD, jitter: 0.1 }); }
      // detour signs along the trail (static, finished)
      for (let i = 0; i < 5; i++) { const x = -3 + i * 1.6, z = 4.2 + (i % 2) * 0.3; k.add(GEO.cyl(5), { p: [x, 0.6, z], s: [0.04, 1.2, 0.04], c: WOOD_D }); k.add(GEO.box(), { p: [x + 0.17, 1.1, z], r: [0, 0.2, 0], s: [0.5, 0.2, 0.04], c: i % 2 ? '#e0a526' : '#c9344a' }); }
      // banner frame at [2,0,0]
      k.add(GEO.cyl(6), { p: [1.2, 1.4, 0], s: [0.07, 2.8, 0.07], c: WOOD }); k.add(GEO.cyl(6), { p: [2.8, 1.4, 0], s: [0.07, 2.8, 0.07], c: WOOD }); k.add(GEO.box(), { p: [2, 2.78, 0], s: [1.8, 0.07, 0.07], c: WOOD });
      for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 4 + r() * 6; k.add(GEO.ico(1), { p: [Math.sin(a) * d, 0.18, Math.cos(a) * d - 1], s: [0.5 + r() * 0.5, 0.3, 0.5 + r() * 0.5], c: '#8a9a6a', jitter: 0.2 }); }
      g.add(k.mesh(V));
      const bn = canvasMat(256, 256, (cx, w, h, kk) => { cx.fillStyle = '#f4efe2'; cx.fillRect(0, 0, w, h); const bands = 4; for (let i = 0; i < bands; i++) { cx.fillStyle = i < 3 ? '#e0a526' : '#f4efe2'; if (i === 3) { cx.setLineDash([8, 6]); cx.strokeStyle = '#6b4a2a'; cx.lineWidth = 4; cx.strokeRect(10, 10 + i * 60, w - 20, 56); cx.setLineDash([]); } else cx.fillRect(10, 10 + i * 60, w - 20, 56); } cx.strokeStyle = '#6b4a2a'; cx.lineWidth = 6; cx.strokeRect(2, 2, w - 4, h - 4); });
      bn.redraw(0); const banner = new THREE.Mesh(track(new THREE.PlaneGeometry(1.4, 1.6, 8, 8)), bn.m); banner.position.set(2, 1.9, 0.02); g.add(banner); S.banner = banner;
      // rope + hanging plates
      const plates = []; const ropeK = new Kit(); ropeK.add(GEO.cyl(5), { p: [0, 1.25, 2], r: [0, 0, Math.PI / 2], s: [0.02, 7.5, 0.02], c: '#9a7a4a' }); const rm = ropeK.mesh(V); rm.visible = false; g.add(rm);
      for (let i = 0; i < 6; i++) { const pk = new Kit(); pk.add(GEO.box(), { s: [0.3, 0.2, 0.03], c: '#e0a526' }); const m = pk.mesh(V); m.position.set(-3.75 + i * 1.5, 1.1, 2.05); m.visible = false; g.add(m); plates.push(m); }
      // eclipse on the horizon (fortress + black sun) far north
      const ec = new THREE.Group(); const sun = new THREE.Mesh(track(new THREE.CircleGeometry(7, 32)), new THREE.MeshBasicMaterial({ color: '#07040f', fog: false })); sun.position.set(0, 14, -54); ec.add(sun);
      const cor = spriteOf('glow', '#c070ff', 36, 0.8); cor.position.set(0, 14, -53); ec.add(cor); const corr = spriteOf('ring', '#e8b0ff', 26, 0.6); corr.position.set(0, 14, -53.5); ec.add(corr);
      const fk = new Kit(); fk.add(GEO.box(), { p: [0, 4, -50], s: [14, 8, 4], c: '#1d1630' }); for (const x of [-8, 0, 8]) fk.add(GEO.cone(6), { p: [x, 11, -50], s: [2.2, 8, 2.2], c: '#241c3a' }); ec.add(fk.mesh(mat('basic', '#ffffff', { vc: true, fog: false }))); g.add(ec); ec.traverse(o => { if (o.material) o.material.fog = false; });
      g.userData = { plates, rm, setState() { plates.forEach(p => p.visible = false); rm.visible = false; } }; S.plates = plates; return g;
    },
  };


  const TREES = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'Pine_1', 'Pine_2', 'TwistedTree_1'], SHRUB = ['Bush_Common', 'Bush_Common_Flowers', 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Fern_1', 'Plant_1_Big'], LOW = ['Flower_3_Group', 'Flower_4_Group', 'Grass_Common_Tall', 'Grass_Wispy_Tall', 'Clover_1', 'Pebble_Round_1', 'Pebble_Square_2', 'Mushroom_Common'];
  const DRESS = {
    travessia: { trees: 20, shrub: 26, low: 110, avoid: (x, z) => Math.abs(z) < 2.7 || (Math.abs(x) < 1.6 && Math.abs(z) < 4), extra: g => { for (let i = 0; i < 9; i++) for (const sz of [-1, 1]) { const f = prop('Prop_WoodenFence_Single', { s: 1.1, ry: 0 }); if (f) { f.position.set(-8 + i * 2.0 + (Math.abs(i - 4) < 1 ? 20 : 0), 0, sz * 2.75); g.add(f); } } scatter(g, { names: ['Barrel', 'Crate_Wooden', 'Bucket_Wooden_1'], n: 8, r0: 4, r1: 7, cx: -5, cz: -5, seed: 4, avoid: (x, z) => false }); } },
    padaria: { trees: 0, shrub: 0, low: 0, extra: g => { scatter(g, { names: ['Barrel', 'Crate_Wooden', 'FarmCrate_Apple', 'Bucket_Wooden_1', 'Bag'], n: 22, r0: 0, r1: 9, cx: -2, cz: 1.4, seed: 9, avoid: (x, z) => z > 3.4 || (z < -0.1 && z > -2.2 && x > -1.5 && x < 1.6) || x > 2.8 && x < 6.2 && z > 0.2 && z < 2.2 || Math.abs(x) < 1.2 && z > -0.9 }); const torchSpots = [[-6, 3.6], [6, 3.6], [-3, 3.6], [3, 3.6]]; for (const [x, z] of torchSpots) { const t = prop('Torch_Metal', { s: 1.2, p: [x, 0, z] }); t && g.add(t); } scatter(g, { names: TREES, n: 8, r0: 10, r1: 14, cz: -10, seed: 5, sMin: 1.1, sMax: 1.6, avoid: (x, z) => z > -8 }); const b = prop('Prop_Wagon', { s: 1.2, p: [-7.5, 0, -1.5], ry: 0.6 }); b && g.add(b); } },
    nascente: { trees: 8, shrub: 34, low: 130, treeS: [1.9, 2.8], avoid: (x, z) => Math.hypot(x - 2, z + 2) < 1.9, extra: g => { scatter(g, { names: ['Mushroom_Common', 'Fern_1', 'Plant_1_Big'], n: 24, r0: 1, r1: 6, cx: 2, cz: -2, seed: 7, avoid: (x, z) => Math.hypot(x - 2, z + 2) < 1.9 }); } },
    curandeiros: { trees: 12, shrub: 20, low: 120, avoid: (x, z) => false, extra: g => { scatter(g, { names: ['FarmCrate_Apple', 'FarmCrate_Carrot', 'Barrel', 'Pot_1', 'Bag', 'Bench'], n: 14, r0: 3.5, r1: 7, seed: 12, avoid: (x, z) => Math.abs(z) < 1.2 && Math.abs(x) < 4.6 }); } },
    forja: { trees: 0, shrub: 0, low: 0, extra: g => { scatter(g, { names: ['Barrel', 'Crate_Wooden', 'Bucket_Wooden_1', 'WeaponStand', 'Whetstone', 'Chain_Coil', 'Anvil', 'Cauldron'], n: 16, r0: 1.5, r1: 6.5, cx: 0, cz: -1.8, seed: 31, avoid: (x, z) => Math.abs(x) < 1.0 && z > -4.8 && z < -0.2 || x > 1.2 && x < 3.9 && z > -1.7 && z < 1.4 }); scatter(g, { names: TREES, n: 10, r0: 9, r1: 14, seed: 6, sMin: 1.2, sMax: 1.8, cx: 0, cz: -2 }); scatter(g, { names: ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Bush_Common'], n: 14, r0: 7, r1: 12, seed: 8 }); } },
    colinas: { trees: 12, shrub: 26, low: 140, treeS: [1.0, 1.7], avoid: (x, z) => z < -5.8 || (Math.abs(x + 4) < 1.6 && Math.abs(z + 3) < 1.6), extra: g => { for (let i = 0; i < 7; i++) { const f = prop('Prop_WoodenFence_Single', { s: 1.1, ry: Math.PI / 2 }); if (f) { f.position.set(6.5, 0, -4 + i * 2); g.add(f); } } } },
  };
  function dress(name, holder, ground) {
    const c = DRESS[name]; if (!c) return; const d = new THREE.Group(); d.name = 'dress'; holder.add(d);
    const av = c.avoid || (() => false); if (c.trees) scatter(d, { names: TREES, n: c.trees, r0: 9.5, r1: 17, sMin: (c.treeS || [1, 1.7])[0], sMax: (c.treeS || [1, 1.7])[1], seed: 3 + name.length, avoid: av });
    if (c.shrub) scatter(d, { names: SHRUB, n: c.shrub, r0: 5, r1: 13, sMin: 0.6, sMax: 1.2, seed: 11 + name.length, avoid: (x, z) => av(x, z) || (Math.abs(x) < 6 && Math.abs(z) < 6.2) });
    if (c.low) scatter(d, { names: LOW, n: c.low, r0: 0.5, r1: 12, sMin: 0.3, sMax: 0.65, seed: 21 + name.length, cast: false, avoid: av });
    c.extra && c.extra(d);
  }
  function setKit(name, state, beat) {
    if (S.kit && S.kit !== name) S.kits[S.kit].group.visible = false;
    let K = S.kits[name];
    if (!K) { const grp = BUILD[name](); const gr = groundDisc(ENV_GROUND[name]); gr.visible = !['travessia', 'padaria'].includes(name); const holder = new THREE.Group(); holder.add(gr); holder.add(grp); root.add(holder); K = S.kits[name] = { group: holder, g: grp, ground: gr }; try { dress(name, holder); } catch (e) { console.warn('[cine] dress', name, e); } }
    K.group.visible = true; S.kit = name; S.state = state; S.cur = K.g; setBackdrop(BD[name]); bd.visible = true;
    K.g.userData.setState && K.g.userData.setState(state);
    S.point && (S.point.parent && S.point.parent.remove(S.point), S.point = null);
    if (S.light) { ctx.lights.release(S.light); S.light = null; }
    if (name === 'forja') { S.light = ctx.lights.acquire('#ff8a2a', 12, 10); S.light.position.set(0.0, 1.4, -3.0).add(root.position); }
  }
  const api = {
    root, anchors: {}, setState() { }, setKit,
    update(dt, t) {
      S.t = t; if (S.anim.water) S.anim.water.offset.x = (t * 0.06) % 1; if (S.anim.foam) S.anim.foam.offset.x = (t * 0.03) % 1;
      const kg = S.cur; if (!kg) return;
      if (S.banner && S.kit === 'colinas') { const pos = S.banner.geometry.attributes.position; if (!S.banner.userData.p0) S.banner.userData.p0 = pos.array.slice(); const p0 = S.banner.userData.p0; const amp = 0.06 * (S.windK || 2.5); for (let i = 0; i < pos.count; i++) { const x = p0[i * 3], y = p0[i * 3 + 1]; pos.setZ(i, Math.sin(t * 4 + x * 3 + y * 2) * amp * (0.5 + (x + 0.7) / 1.4)); } pos.needsUpdate = true; }
      if (S.runes && S.kit === 'nascente') S.runes.forEach((r, i) => { r.material.opacity = S.runesOn ? 0.5 + 0.3 * Math.sin(t * 2 + i) : 0; });
      if (S.plateDrop) for (const d of S.plateDrop) { d.t += dt; if (d.t < d.delay) continue; d.m.visible = true; const k = clamp((d.t - d.delay) / 0.35); d.m.position.y = lerp(2.4, 1.1, k * k); }
      if (S.pointAnim) { const a = S.pointAnim; a.t += dt; const k = clamp(a.t / a.dur); const e = k * k * (3 - 2 * k); S.point.position.lerpVectors(a.a, a.b, e); S.point.rotation.y += dt * 1.5; const gl = S.point.userData.gl; gl.material.opacity = 0.85 + 0.15 * Math.sin(t * 6); if (S.light2) { S.light2.position.copy(S.point.position).add(root.position); } if (k >= 1) S.pointAnim = null; }
      else if (S.point) { S.point.rotation.y += dt * 1.5; if (S.light2) S.light2.position.copy(S.point.position).add(root.position); }
      if (S.portc) { const p = S.portc; p.t += dt; const k = clamp(p.t / p.dur); const e = k * k * (3 - 2 * k); kg.userData.pg.position.y = 2.5 * e; kg.userData.day.material.opacity = 0.85 * e; if (k >= 1) S.portc = null; }
      if (S.ruler) { const r = S.ruler; r.t += dt; const k = clamp(r.t / r.dur); const e = k * k * (3 - 2 * k); kg.userData.rulerA.position.x = lerp(kg.userData.ruler0, kg.userData.ruler0 - 0.2, e); if (k >= 1) S.ruler = null; }
      if (S.boardT) { const b = S.boardT; b.t += dt; const k = clamp(b.t / b.dur); b.board.redraw(k); if (k >= 1) S.boardT = null; }
      if (S.trails) { for (const tr of S.trails) { tr.t += dt; const n = Math.floor(clamp(tr.t / tr.dur) * tr.dots.length); tr.dots.forEach((d, i) => d.visible = i < n); } }
      if (S.streaks) { for (const s of S.streaks) { s.position.x += dt * 14; if (s.position.x > 9) s.position.x -= 18; } }
      if (S.plume) { for (const s of S.plume) { s.position.y += dt * 2; s.material.opacity = clamp(s.userData.o * (1 - (s.position.y - s.userData.y0) / 14) * 0.9); s.scale.multiplyScalar(1 + dt * 0.12); } }
    },
    endShot() { S.pointAnim = null; if (S.trails) S.trails.forEach(t => t.dots.forEach(d => d.parent && d.parent.remove(d))); S.trails = null; S.runesOn = false; S.plateDrop = null; S.portc = null; S.ruler = null; S.boardT = null; if (S.light2) { ctx.lights.release(S.light2); S.light2 = null; } if (S.point) { S.point.parent && S.point.parent.remove(S.point); S.point = null; } if (S.streaks) { S.streaks.forEach(s => s.parent && s.parent.remove(s)); S.streaks = null; } if (S.plume) { S.plume.forEach(s => s.parent && s.parent.remove(s)); S.plume = null; } if (S.cur && S.cur.userData.setState && S.kit) S.cur.userData.setState(S.state); },
    dispose() { },
    actions: {
      'palco.point': a => { // the blue crystal point
        if (S.point) S.point.parent.remove(S.point); const g = new THREE.Group(); const m = new THREE.Mesh(track(new THREE.OctahedronGeometry(1, 0)), track(new THREE.MeshStandardMaterial({ color: '#7fd0ff', emissive: '#3fa9ff', emissiveIntensity: 2.2, roughness: 0.2, flatShading: true }))); m.scale.set(0.07, 0.2, 0.07); g.add(m);
        const gl = spriteOf('glow', '#6fc0ff', 1.4, 0.9); g.add(gl); g.userData.gl = gl; const a0 = v3(a.pos), b0 = v3(a.to || a.pos); g.position.copy(a0); root.add(g); S.point = g; S.pointAnim = { t: 0, dur: a.seconds || 0.01, a: a0, b: b0 };
        if (!S.light2) S.light2 = ctx.lights.acquire('#5fb0ff', 4, 4);
      },
      'palco.crateGlow': a => { S.point || api.actions['palco.point']({ pos: a.pos, seconds: 0.01 }); },
      'palco.plume': a => { S.plume = []; for (let i = 0; i < 10; i++) { const s = spriteOf('cloud', '#8a8a92', 5 + (i % 3), 0.7, false); s.position.set(a.x + (i % 3 - 1) * 1.3, a.y0 + i * 0.5, a.z); s.userData = { o: 0.7, y0: a.y0 + i * 0.5 }; root.add(s); S.plume.push(s); } },
      'palco.plates': a => { const pl = S.cur.userData.plates; S.cur.userData.rm.visible = true; S.plateDrop = pl.map((m, i) => ({ m, t: 0, delay: i * (a.gap || 0.3) })); },
      'palco.portcullis': a => { S.portc = { t: 0, dur: a.seconds || 2 }; },
      'palco.alignRuler': a => { S.ruler = { t: 0, dur: a.seconds || 0.8 }; },
      'palco.board': a => { S.boardT = { t: 0, dur: a.seconds || 2, board: S.board }; },
      'palco.runes': a => { S.runesOn = a.on !== false; },
      'palco.wind': a => { S.windK = a.k || 2.5; if (!S.streaks && a.streaks) { S.streaks = []; for (let i = 0; i < 40; i++) { const s = spriteOf('streak', '#ffffff', 1.0, 0.35); s.scale.set(2.6, 0.04, 1); s.position.set(-9 + Math.random() * 18, 0.6 + Math.random() * 3.4, -3 + Math.random() * 8); s.material.rotation = Math.PI / 2; root.add(s); S.streaks.push(s); } } },
      'palco.trails': a => { // two dotted light trails, gold (4 steps) and blue (8 steps), same end point
        S.trails = []; for (const [n, col, dz] of [[4, '#ffd84a', -0.2], [8, '#5fb0ff', 0.2]]) { const dots = []; const A = v3([-0.6, 0.06, 1.0 + dz]), B = v3([1.1, 0.06, -1.5 + dz * 0.0]); for (let i = 0; i <= n; i++) { const m = spriteOf('dot', col, 0.32, 0.95); m.position.copy(A).lerp(B, i / n); m.position.x += (col === '#ffd84a' ? 0 : 0); m.visible = false; root.add(m); dots.push(m); } S.trails.push({ t: 0, dur: a.seconds || 3, dots }); }
      },
    },
  };
  return api;
}
