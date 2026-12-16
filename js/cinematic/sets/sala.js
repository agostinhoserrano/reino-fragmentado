// SET sala: one interior, five dressings (conselho, estudo, eclipse, guardioes, arquivo).
import * as THREE from 'three';
import { P } from '../palette.js?v=d39fd54fb3';
import { TEX, SPR } from '../textures.js?v=d39fd54fb3';
import { Kit, GEO, mat, track, rng, lerp, clamp, v3 } from '../util.js?v=d39fd54fb3';
import { spriteOf } from '../vfx.js?v=d39fd54fb3';
import { prop } from '../props3d.js?v=d39fd54fb3';
import { VM, GM, table, chair, candle, scrollMesh, WOOD, WOOD_D, IRON, fractionTex } from './props.js?v=d39fd54fb3';

export const SEATS = { lia: [-2.0, 1.35], nara: [-2.27, -1.35], borin: [-1.48, -1.35], cael: [1.48, -1.35], mira: [2.27, -1.35] };
const DIM = { conselho: [12, 8, 5], estudo: [12, 8, 5], guardioes: [12, 8, 5], arquivo: [12, 8, 5], eclipse: [18, 12, 9] };
const SKY = { conselho: '#bfe0ff', estudo: '#232c4a', guardioes: '#ffeab8', arquivo: '#ffd9a0', eclipse: '#3a2a5a' };

export function build(ctx) {
  const root = new THREE.Group(); root.name = 'sala';
  const S = { dress: null, groups: {}, flame: [], flameShot: false, anim: [], t: 0, light: null };
  const wallM = mat('lambert', '#ffffff', { map: TEX.plasterStone() });
  const woodFloorM = mat('lambert', '#ffffff', { map: TEX.wood('light') });
  const V = VM(), G = GM();
  const sheetM = (tex, extra = {}) => mat('lambert', '#ffffff', { map: tex, vc: false, side: THREE.DoubleSide, ...extra });

  function buildDressing(name) {
    const [W, D, H] = DIM[name]; const g = new THREE.Group(); g.name = name; const k = new Kit(), gold = new Kit(); const eclipse = name === 'eclipse';
    const wallC = eclipse ? '#8a7fa8' : name === 'estudo' ? '#cfc0a8' : '#ffffff';
    // shell
    const wk = new Kit();
    wk.add(GEO.box(), { p: [0, H / 2, -D / 2 - 0.15], s: [W + 0.6, H, 0.3], c: wallC, uv: 0.25 });
    wk.add(GEO.box(), { p: [0, H / 2, D / 2 + 0.15], s: [W + 0.6, H, 0.3], c: wallC, uv: 0.25 });
    wk.add(GEO.box(), { p: [-W / 2 - 0.15, H / 2, 0], s: [0.3, H, D], c: wallC, uv: 0.25 });
    wk.add(GEO.box(), { p: [W / 2 + 0.15, H / 2, 0], s: [0.3, H, D], c: wallC, uv: 0.25 });
    wk.add(GEO.box(), { p: [0, H + 0.2, 0], s: [W + 0.6, 0.4, D + 0.6], c: eclipse ? '#4a4060' : '#8a7a68', uv: 0.25 });
    for (let i = -2; i <= 2; i++) wk.add(GEO.box(), { p: [i * W / 5, H - 0.2, 0], s: [0.3, 0.4, D], c: WOOD_D, uv: 0 });
    const wm = wk.mesh(wallM, { cast: false }); g.add(wm);
    const fl = new Kit(); fl.add(GEO.box(), { p: [0, -0.1, 0], s: [W, 0.2, D], c: eclipse ? '#6a5a7a' : '#d8b890', uv: 0.35 }); const fm = fl.mesh(woodFloorM, { cast: false }); g.add(fm);
    // windows on -z wall (lancet: 1.2 x 3 m, pointed arch)
    const wx = eclipse ? [-5.5, 0, 5.5] : [-3, 0, 3]; const wy = eclipse ? 3.6 : 2.3; const wh = eclipse ? 4.2 : 3; const ww = eclipse ? 1.4 : 1.2;
    const sh = new THREE.Shape(); sh.moveTo(-ww / 2, -wh / 2); sh.lineTo(ww / 2, -wh / 2); sh.lineTo(ww / 2, wh / 2 - ww * 0.7); sh.quadraticCurveTo(ww / 2, wh / 2 - ww * 0.15, 0, wh / 2); sh.quadraticCurveTo(-ww / 2, wh / 2 - ww * 0.15, -ww / 2, wh / 2 - ww * 0.7); sh.lineTo(-ww / 2, -wh / 2);
    const wg = track(new THREE.ShapeGeometry(sh)); const winM = mat('basic', SKY[name], { side: THREE.DoubleSide });
    S.windows = S.windows || {};
    const wins = [];
    for (const x of wx) {
      const m = new THREE.Mesh(wg, winM); m.position.set(x, wy, -D / 2 + 0.02); g.add(m); wins.push(m);
      k.add(GEO.box(), { p: [x - ww / 2 - 0.08, wy - 0.1, -D / 2 + 0.05], s: [0.16, wh - 0.1, 0.16], c: '#d8d0c0', uv: 0 }); k.add(GEO.box(), { p: [x + ww / 2 + 0.08, wy - 0.1, -D / 2 + 0.05], s: [0.16, wh - 0.1, 0.16], c: '#d8d0c0', uv: 0 }); k.add(GEO.box(), { p: [x, wy - wh / 2 - 0.05, -D / 2 + 0.08], s: [ww + 0.5, 0.12, 0.3], c: '#d8d0c0' });
      k.add(GEO.box(), { p: [x, wy, -D / 2 + 0.03], s: [0.05, wh * 0.9, 0.05], c: '#4a3a28' }); k.add(GEO.box(), { p: [x, wy + 0.3, -D / 2 + 0.03], s: [ww, 0.05, 0.05], c: '#4a3a28' });
    }
    if (eclipse) { const slit = new THREE.Mesh(track(new THREE.PlaneGeometry(0.18, 2.2)), mat('basic', '#7a4cc0', { side: THREE.DoubleSide })); for (const z of [-1, 1]) for (const x of [-6, 6]) { const s = slit.clone(); s.position.set(x, 4.5, z * (D / 2 - 0.02)); s.rotation.y = z > 0 ? Math.PI : 0; g.add(s); } }
    // door on -x wall (dark / bright opening)
    const doorM = mat('basic', name === 'eclipse' ? '#fff0c8' : '#2a2018', { side: THREE.DoubleSide });
    const door = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 2.5)), doorM); door.position.set(-W / 2 + 0.02, 1.25, 0); door.rotation.y = Math.PI / 2; g.add(door);
    k.add(GEO.box(), { p: [-W / 2 + 0.06, 1.3, -0.75], s: [0.18, 2.7, 0.2], c: WOOD_D }); k.add(GEO.box(), { p: [-W / 2 + 0.06, 1.3, 0.75], s: [0.18, 2.7, 0.2], c: WOOD_D }); k.add(GEO.box(), { p: [-W / 2 + 0.06, 2.6, 0], s: [0.18, 0.2, 1.7], c: WOOD_D });
    // fireplace on +z wall
    if (!eclipse) { k.add(GEO.box(), { p: [0, 1.0, D / 2 - 0.35], s: [2.6, 2.0, 0.7], c: '#9a8f80', uv: 0.4 }); k.add(GEO.box(), { p: [0, 0.65, D / 2 - 0.62], s: [1.5, 1.15, 0.2], c: '#1c1612' }); k.add(GEO.box(), { p: [0, 2.05, D / 2 - 0.35], s: [3.0, 0.14, 0.9], c: WOOD_D }); }
    // table (eclipse shifts left to leave room for the core stand)
    const tx = eclipse ? -0.8 : 0; const tg = new Kit(); table(tg, 5, 1.8, 0.9, name === 'eclipse' ? '#4a3a5a' : WOOD); { const tm = tg.mesh(V); tm.position.set(tx, 0, 0); g.add(tm); }
    S.tableX = tx;
    // dressing-specific
    const anim = [];
    if (name === 'conselho') {
      for (const x of [-1.5, 0, 1.5]) chair(k, x, -1.4, 0, '#6a2a3a'); chair(k, 3.4, 0, -Math.PI / 2, '#7a1f3a', 1.6); chair(k, 2.2, 1.6, Math.PI, '#6a2a3a');
      const bm = mat('lambert', '#ffffff', { map: TEX.banner(), vc: false, side: THREE.DoubleSide });
      for (const [x, z, ry] of [[5.8, -2.6, -Math.PI / 2], [5.8, 2.6, -Math.PI / 2], [-5.8, -2.8, Math.PI / 2], [-5.8, 2.8, Math.PI / 2]]) { const b = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 3.4)), bm); b.position.set(x, 2.7, z); b.rotation.y = ry; g.add(b); }
    } else if (name === 'estudo') {
      for (let i = 0; i < 6; i++) { const x = -1.8 + i * 0.7 + Math.sin(i * 3) * 0.1, z = Math.sin(i * 5.3) * 0.5; candle(k, x, 0.9, z, 0.2 + (i % 3) * 0.04); S.candleXZ = S.candleXZ || []; S.candleXZ.push([x, 1.12 + (i % 3) * 0.04, z]); }
      chair(k, 0.4, -1.2, 0, '#5a3a28'); chair(k, -2.6, 1.2, Math.PI / 2, '#5a3a28');
      const mm = mat('lambert', '#ffffff', { map: TEX.map('reino'), vc: false, side: THREE.DoubleSide });
      for (const [x, y, z, ry] of [[-4, 2.2, -D / 2 + 0.06, 0], [4, 2.0, -D / 2 + 0.06, 0], [-W / 2 + 0.06, 2.0, 2.5, Math.PI / 2], [W / 2 - 0.06, 2.1, -2.2, -Math.PI / 2], [W / 2 - 0.06, 2.1, 2.2, -Math.PI / 2]]) { const p = new THREE.Mesh(track(new THREE.PlaneGeometry(1.5, 1.1)), mm); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); }
    } else if (name === 'guardioes' || name === 'arquivo') {
      for (const [id, [x, z]] of Object.entries(SEATS)) { if (name === 'arquivo' && id === 'lia') continue; const yaw = Math.atan2(-x, -z); chair(k, x, z, yaw, WOOD, 0.45); k.add(GEO.cyl(8), { p: [x, 0.22, z], r: [0, 0, 0], s: [0.25, 0.44, 0.25], c: WOOD, shade: [0.8, 1.0] }); }
      chair(k, 2.9, 0, -Math.PI / 2, WOOD_D, 0.9);
      // kettle on the hearth
      k.add(GEO.cyl(10), { p: [0.6, 0.12, D / 2 - 0.5], s: [0.18, 0.24, 0.18], c: '#5a5f7a' }); k.add(GEO.sph(8), { p: [0.6, 0.3, D / 2 - 0.5], s: [0.15, 0.1, 0.15], c: '#5a5f7a' });
      if (name === 'arquivo') {
        for (let s = 0; s < 3; s++) { k.add(GEO.box(), { p: [0, 0.6 + s * 1.0, D / 2 - 0.16], s: [W * 0.7, 0.07, 0.4], c: WOOD }); }
        for (const side of [-1, 1]) k.add(GEO.box(), { p: [side * W * 0.35, 1.5, D / 2 - 0.16], s: [0.08, 3.1, 0.4], c: WOOD });
        const r = rng(12); for (let s = 0; s < 3; s++) for (let i = 0; i < 22; i++) k.add(GEO.cyl(6), { p: [-W * 0.33 + i * (W * 0.66 / 22), 0.78 + s * 1.0, D / 2 - 0.16], r: [Math.PI / 2, 0, 0], s: [0.07, 0.34, 0.07], c: r() < 0.2 ? '#c8b080' : '#efe3c4', jitter: 0.1 });
        // empty chair at the -x end, blank register and quill
        chair(k, -3.2, 0, Math.PI / 2, WOOD_D, 0.9);
      }
    } else if (eclipse) {
      // iron stand + hanging maps + chains
      k.add(GEO.cyl(8), { p: [2.0, 0.45, 0], s: [0.5, 0.9, 0.5], c: IRON, shade: [0.6, 1.0] }); for (let i = 0; i < 3; i++) k.add(GEO.box(), { p: [2.0 + Math.cos(i * 2.1) * 0.35, 1.0, Math.sin(i * 2.1) * 0.35], r: [Math.sin(i * 2.1) * 0.3, 0, -Math.cos(i * 2.1) * 0.3], s: [0.05, 0.5, 0.05], c: IRON });
      for (let i = 0; i < 6; i++) { const x = -7 + i * 2.8, z = ((i * 37) % 7) / 7 * 6 - 3; k.add(GEO.cyl(5), { p: [x, H - 1.5, z], s: [0.03, 3, 0.03], c: '#3a3a4a' }); }
      const hm = new THREE.Group(); const rr = rng(33); const vars = ['reino', 'gaps', 'handwriting']; const mats = vars.map(v => sheetM(TEX.map(v)));
      for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1 + rr() * 0.5, 0.8 + rr() * 0.4)), mats[i % 3]); m.position.set(-7.5 + rr() * 15, 3.2 + rr() * 4.5, -4.6 + rr() * 9.2); m.rotation.y = rr() * Math.PI; const s0 = rr() * 6; m.userData = { s0, y: m.rotation.y }; hm.add(m); anim.push(t => { for (const m of hm.children) m.rotation.z = Math.sin(t * 0.8 + m.userData.s0) * 0.05; }); }
      anim.length = 1; g.add(hm);
      const fm2 = new THREE.Group(); fm2.visible = false; const f2 = mats[0]; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 0.8)), mats[i % 3]); m.rotation.x = -Math.PI / 2; m.rotation.z = rr() * 6; m.position.set(-8 + rr() * 16, 0.012 + (i % 7) * 0.003, -5 + rr() * 10); fm2.add(m); } g.add(fm2); S.floorMaps = fm2;
      chair(k, -3.2, 0, Math.PI / 2, WOOD_D, 0.9);
    }
    // Quaternius dressing: bookcases, chandelier, table clutter, chests, wall lights
    { const gp = new THREE.Group(); g.add(gp); const A = (n, x, y, z, ry = 0, sc = 1) => { const p = prop(n, { s: sc, p: [x, y, z], ry }); p && gp.add(p); return p; };
      const sx = eclipse ? 1.35 : 1;
      for (const z of eclipse ? [-3.5, 0, 3.5] : [-2.6, 2.6]) A('Bookcase_2', W / 2 - 0.35, 0, z, -Math.PI / 2, 1.5 * sx);
      if (!eclipse) { A('Bookcase_2', -W / 2 + 0.35, 0, -3.0, Math.PI / 2, 1.5); A('Cabinet', -W / 2 + 0.4, 0, 3.0, Math.PI / 2, 1.4); A('Chest_Wood', 4.6, 0, 3.2, -0.5, 1.3); A('Chest_Wood', -4.2, 0, -3.2, 0.3, 1.2); A('Chandelier', tx, H - 1.0, 0, 0, 1.6); for (const x of [-4.5, 4.5]) A('Lantern_Wall', x, 2.2, D / 2 - 0.3, Math.PI, 1.3); for (const x of [-2, 2]) A('Torch_Metal', x, 1.2, -D / 2 + 0.35, 0, 1.2); }
      else { A('Chest_Wood', -6, 0, 4, 0.3, 1.5); A('Cauldron', 6.5, 0, -4, 0, 1.4); for (const x of [-7, 7]) A('Torch_Metal', x, 1.8, -D / 2 + 0.35, 0, 1.6); }
      A('CandleStick_Triple', tx - 2.1, 0.9, 0.45, 0, 1.2); A('Chalice', tx + 2.1, 0.9, -0.5, 0, 1.2); A('Book_Stack_1', tx - 2.0, 0.9, -0.5, 0.4, 1.3); A('Scroll_1', tx + 2.0, 0.92, 0.4, 1.0, 1.3); A('BookGroup_Small_2', tx + 1.7, 0.9, 0.55, 0.2, 1.2);
      if (name === 'conselho') { for (const [x, z, ry] of [[5.85, -2.6, -Math.PI / 2], [5.85, 2.6, -Math.PI / 2]]) A('Banner_1', x, 0.4, z, ry, 1.5); }
      if (name === 'guardioes' || name === 'arquivo') { A('Potion_1', tx - 1.4, 0.9, 0.6, 0, 1.4); A('Bench', -2, 0, D / 2 - 0.9, Math.PI, 1.3); }
    }
    g.add(k.mesh(V)); g.add(gold.mesh(G));
    // table-top sheets
    const top = 0.915; const ttx = tx;
    const mapPl = new THREE.Mesh(track(new THREE.PlaneGeometry(2.4, 1.5)), sheetM(TEX.map(name === 'guardioes' || name === 'arquivo' ? 'gaps' : name === 'eclipse' ? 'handwriting' : 'reino'))); mapPl.rotation.x = -Math.PI / 2; mapPl.position.set(ttx - (name === 'conselho' ? 0 : 0), top, 0); mapPl.receiveShadow = true; mapPl.visible = name !== 'conselho' && name !== 'estudo' && name !== 'eclipse'; g.add(mapPl); g.userData.map = mapPl;
    const mapGlow = spriteOf('glow', '#a04dff', 3.2, 0); mapGlow.position.set(ttx, top + 0.2, 0); g.add(mapGlow); g.userData.mapGlow = mapGlow;
    // registers (two open books) and loose scrolls group
    const regs = new THREE.Group(); const rg = new Kit();
    const reg = (x, z, yaw, c = '#6b3a2a') => { rg.add(GEO.box(), { p: [x, top + 0.02, z], r: [0, yaw, 0], s: [0.5, 0.04, 0.34], c }); rg.add(GEO.box(), { p: [x, top + 0.05, z], r: [0, yaw, 0], s: [0.46, 0.03, 0.3], c: '#efe3c4' }); };
    const regPos = name === 'arquivo' ? [[-1.4, -0.45, 0.2], [-0.6, -0.4, -0.1], [0.2, -0.5, 0.1], [1.0, -0.4, 0], [-1.1, 0.4, 0.15], [0.4, 0.45, -0.1]] : name === 'eclipse' ? [[-2.4, 0.3, 0.1], [-1.5, -0.3, -0.2], [-0.8, 0.35, 0.1], [0, -0.1, 0]] : [[-0.3, 0.1, 0.1], [0.4, 0.1, -0.1]];
    regPos.forEach(([x, z, y], i) => reg(ttx + x, z, y, i % 2 ? '#2f55a4' : '#6b3a2a')); const regM = rg.mesh(V); regs.add(regM); regs.visible = name === 'arquivo'; g.add(regs); g.userData.regs = regs;
    if (name === 'arquivo') { const bk = new Kit(); bk.add(GEO.box(), { p: [-2.9, top + 0.02, 0], s: [0.5, 0.04, 0.34], c: '#6b3a2a' }); bk.add(GEO.box(), { p: [-2.9, top + 0.05, 0], s: [0.46, 0.03, 0.3], c: '#fffaf0' }); bk.add(GEO.cyl(5), { p: [-2.6, top + 0.12, 0.12], r: [0, 0.5, Math.PI / 2 - 0.4], s: [0.01, 0.3, 0.01], c: '#f4ecd0' }); g.add(bk.mesh(V)); }
    const scr = new THREE.Group(); g.add(scr); g.userData.scr = scr;
    // lights / flames
    g.userData.cfg = { W, D, H, top, tx: ttx };
    g.userData.anim = anim; g.visible = false; root.add(g); S.groups[name] = g;
    // core on iron stand (eclipse)
    if (eclipse) {
      const core = new THREE.Group(); core.position.set(2.0, 1.2, 0);
      const cm = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.28, 1)), track(new THREE.MeshStandardMaterial({ color: '#b080ff', emissive: '#8a4cff', emissiveIntensity: 1.6, roughness: 0.3, flatShading: true }))); core.add(cm);
      const cr = new Kit(); for (let i = 0; i < 3; i++) cr.add(GEO.box(), { p: [Math.sin(i * 2.1) * 0.1, Math.cos(i * 2.1) * 0.08, 0.2], r: [0.2 * i, i * 1.3, i], s: [0.012, 0.3, 0.012], c: '#fff0ff' }); const crm = cr.mesh(mat('basic', '#ffffff', { vc: true })); core.add(crm);
      const gl = spriteOf('glow', '#a04dff', 1.3, 0.5); core.add(gl); g.add(core); g.userData.core = { g: core, cm, gl, k: 1, warm: 0 };
    }
    return g;
  }

  function setDressing(name, beat) {
    for (const n in S.groups) S.groups[n].visible = false;
    const g = S.groups[name] || buildDressing(name); g.visible = true; S.dress = name; S.cur = g; S.cfg = g.userData.cfg;
    // lights
    ctx.lights.releaseAll(); S.light = null;
    if (name === 'estudo') S.light = ctx.lights.acquire('#ffb060', 7, 9); else if (name === 'eclipse') S.light = ctx.lights.acquire('#9a5cff', 6, 11); else if (name === 'guardioes' || name === 'arquivo') S.light = ctx.lights.acquire('#ffd9a0', 3, 9);
    if (S.light) S.light.position.set(g.userData.cfg.tx, name === 'estudo' ? 1.5 : 2.2, 0).add(root.position);
    S.flameShot = false; S.flames = []; S.candlesOn = true;
    if (name === 'estudo') { for (const [x, y, z] of S.candleXZ || []) { const f = ctx.vfx.flame(v3([x, y, z]).add(root.position), 0.5, true); S.flames.push(f); } }
    S.mapT = null;
    if (name === 'conselho') { g.userData.map.visible = false; g.userData.scr.clear(); }
    if (name === 'estudo') { g.userData.map.visible = false; g.userData.scr.clear(); }
    if (name === 'eclipse') { g.userData.map.visible = true; }
  }
  const api = {
    root, anchors: { table: new THREE.Vector3(0, 0.9, 0), core: new THREE.Vector3(2, 1.2, 0) },
    setState() { }, setDressing,
    beginBeat(beat) { if (beat.dressing) { } if (S.dress === 'guardioes' && false) { } },
    update(dt, t) {
      S.t = t; const g = S.cur; if (!g) return;
      for (const a of g.userData.anim || []) a(t);
      if (S.light && S.dress === 'estudo') S.light.intensity = (S.candlesOn ? 7 : 0) * (0.92 + 0.08 * Math.sin(t * 17) + 0.04 * Math.sin(t * 29));
      const c = g.userData.core;
      if (c) { // wounded heartbeat: intervals 0.9, 0.4, 1.3 s
        const T = 2.6, ph = t % T; const beats = [0, 0.9, 1.3]; let k = 0; for (const b of beats) { const d = ph - b; if (d > 0 && d < 0.5) k = Math.max(k, Math.exp(-d * 7)); }
        const warm = c.warm; c.cm.material.emissive.set(warm > 0.5 ? '#ff9a6a' : '#8a4cff').lerp(new THREE.Color('#c58cff'), 0.4); c.cm.material.emissiveIntensity = 0.5 + 0.8 * k; c.gl.material.opacity = 0.25 + 0.3 * k; c.g.scale.setScalar(1 + 0.05 * k);
        if (S.light && S.dress === 'eclipse') { S.light.intensity = 5 + 6 * k; S.light.position.set(root.position.x + c.g.position.x, c.g.position.y + 0.3, root.position.z + c.g.position.z); S.light.color.set(warm > 0.5 ? '#ffc890' : '#9a5cff'); }
        if (c.move) { c.move.t += dt; const kk = clamp(c.move.t / c.move.dur); const e = kk * kk * (3 - 2 * kk); c.g.position.lerpVectors(c.move.a, c.move.b, e); c.g.position.y += Math.sin(e * Math.PI) * 0.15; if (kk >= 1) c.move = null; }
      }
      if (S.mapT) { S.mapT.t += dt; const k = clamp(S.mapT.t / S.mapT.dur); const e = 1 - Math.pow(1 - k, 3); const m = g.userData.map; m.visible = true; m.scale.setScalar(Math.max(0.001, e)); m.position.y = 0.915 + 0.25 * (1 - e); if (k >= 1) S.mapT = null; }
      if (S.drop) for (const d of S.drop) { if (d.t < d.delay) { d.t += dt; continue; } d.v += -9 * dt; d.m.position.y = Math.max(d.y1, d.m.position.y + d.v * dt); if (d.m.position.y <= d.y1) { d.v = 0; } d.m.rotation.y += d.spin * dt * (d.m.position.y > d.y1 ? 1 : 0); d.m.visible = true; }
      if (S.slide) { const s = S.slide; s.t += dt; const k = clamp(s.t / s.dur); const e = k * k * (3 - 2 * k); s.m.position.lerpVectors(s.a, s.b, e); if (k >= 1) S.slide = null; }
    },
    endShot() { S.flames = []; S.mapT = null; S.drop = null; S.slide = null; S.candlesOn = true; const g = S.cur; if (g) { g.userData.scr.clear(); if (S.dress === 'conselho' || S.dress === 'estudo') g.userData.map.visible = false; } },
    dispose() { },
    actions: {
      'sala.map': a => { S.mapT = { t: 0, dur: a.seconds || 1.2 }; const m = S.cur.userData.map; m.visible = true; m.scale.setScalar(0.001); },
      'sala.scrolls': a => {
        const g = S.cur; const n = a.n || 5; S.drop = S.drop || [];
        for (let i = 0; i < n; i++) { const m = scrollMesh(0.42 + (i % 3) * 0.06); const far = a.far; const x = (a.pile ? -2.2 + (i % 4) * 0.45 : -2 + i * 0.9) + S.cfg.tx, z = a.pile ? -0.5 + Math.floor(i / 4) * 0.4 : (far ? -0.55 + (i % 2) * 0.4 : 0.1); m.position.set(x, 3, z); m.rotation.y = i * 0.9; m.visible = false; g.userData.scr.add(m); S.drop.push({ m, t: 0, delay: i * (a.gap || 0.5), v: 0, y1: 0.97 + (a.pile ? Math.floor(i / 4) * 0.07 : 0), spin: 0 }); }
      },
      'sala.violetMap': () => { const g = S.cur; const m = g.userData.map; m.material = sheetM(TEX.map('violet')); S.mapT = { t: 0, dur: 1.4 }; m.visible = true; m.scale.setScalar(0.001); const gl = g.userData.mapGlow; gl.material.opacity = 0.7; gl.scale.set(3.2, 3.2, 1); },
      'sala.blowCandles': a => { S.candlesOn = false; ctx.vfx.puff && S.flames && S.flames.forEach(f => { f && (f.visible = false); }); const g = S.cur; g.userData.mapGlow.material.opacity = 0.0; },
      'sala.registers': a => { S.cur.userData.regs.visible = a.on !== false; },
      'sala.mapVariant': a => { const m = S.cur.userData.map; m.material = sheetM(TEX.map(a.v)); m.visible = true; m.scale.setScalar(1); },
      'sala.floorMaps': a => { S.floorMaps && (S.floorMaps.visible = a.on !== false); },
      'sala.core': a => { const c = S.cur.userData.core; if (!c) return; if (a.warm != null) c.warm = a.warm; if (a.to) { c.move = { t: 0, dur: a.seconds || 1.5, a: c.g.position.clone(), b: v3(a.to) }; } if (a.visible != null) c.g.visible = a.visible; },
      'sala.slide': a => { const g = S.cur; const m = g.userData.regs; S.slide = { m, t: 0, dur: a.seconds || 1.5, a: m.position.clone(), b: m.position.clone().add(v3(a.by)) }; },
      'sala.window': a => { const g = S.cur; g.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'ShapeGeometry') ch.material = mat('basic', a.color, { side: THREE.DoubleSide }); }); },
    },
  };
  return api;
}
