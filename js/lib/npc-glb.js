// NPCs com corpo Quaternius CC0 (esqueleto de 65 ossos + clipes da UAL). Cada NPC vira UM SkinnedMesh com cores por vértice:
//  - o corpo-base (Superhero) é "vestido" pintando os vértices pelo osso dominante (pele, manga, calça, bota);
//  - cabelo vem dos GLB de cabelo; chapéu, barba, capa, saia, avental, bolsa e objetos (cajado, martelo, arco, mapa...) são geometria
//    procedural presa rigidamente a um osso e fundida na mesma malha. Um material compartilhado => 1 chamada de desenho por NPC.
//  - LOD: malha completa (< 14 m) e versão simplificada por agrupamento de vértices (longe). Animação congelada longe.
//  - Boca: elipse escura presa ao osso da cabeça, escala com `speech.amp` (o mesmo valor que voice.js já calcula).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js?v=d39fd54fb3';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js?v=d39fd54fb3';
import { loadModel, MODEL_ROOT, UAL1, UAL2 } from './assets.js?v=d39fd54fb3';
import { stylize } from './materials.js?v=d39fd54fb3';
import { CHARACTER_PRESETS } from './characters.js?v=d39fd54fb3';

const BASE = MODEL_ROOT + 'quaternius-universal-base-characters/';
const HAIR_FILES = ['Hair_SimpleParted', 'Hair_Long', 'Hair_Buns', 'Hair_Buzzed', 'Hair_BuzzedFemale', 'Hair_Beard', 'Eyebrows_Regular', 'Eyebrows_Female'];
const M = { male: null, female: null, hair: {}, clips: new Map(), lm: {}, ready: false };

const FEMALE = new Set(['repB', 'luzia', 'bia', 'rosa', 'ines', 'lia', 'nara', 'mira', 'selena', 'aldeao2', 'aldeao3', 'responsavel', 'curandeira', 'ferreiro2']);

// Olhar de cada Guardião segundo as artes do Lucas (docs/MATERIAL_LUCAS.md §4). Campos extras vencem o preset procedural.
const LOOKS = {
  aldren: { height: 1.82, cloak: null, skin: '#d9a47a', hair: '#e8e6e0', hairFile: 'Hair_Long', beard: 'long', beardColor: '#f2f0ea', top: '#4a5a78', sleeve: 2, bottom: '#3d4a66', boots: '#3a2a1e', robe: '#4a5a78', hat: 'wizard', hatColor: '#44547a', prop: 'staff', bag: '#7a5a34', belt: '#8a6a3a', bulk: 1.0, stars: true },
  borin: { height: 1.32, cloak: null, skin: '#e3b08c', hair: '#a8441a', hairFile: 'Hair_Buzzed', beard: 'long', beardColor: '#a8441a', braids: true, top: '#74382a', sleeve: 1, bottom: '#4a3426', boots: '#2e2018', apron: '#6a4a2a', belt: '#5a3a20', prop: 'hammer', bulk: 1.38, bracers: '#5a3a20' },
  aprendiz: { height: 1.22, skin: '#e8b890', hair: '#7a3a1a', hairFile: 'Hair_SimpleParted', top: '#8a5a3a', sleeve: 1, bottom: '#4a3a2a', boots: '#2e2018', apron: '#5a3a22', belt: '#4a3018', prop: 'hammer', bulk: 1.24, bracers: '#5a3a20' },
  ferreiros: { height: 1.34, skin: '#d9a47a', hair: '#2a2024', hairFile: 'Hair_Buzzed', beard: 'long', beardColor: '#4a3a30', top: '#5a4a5a', sleeve: 1, bottom: '#3a3238', boots: '#241c1c', apron: '#3a2a22', belt: '#2a2024', prop: 'scroll', bulk: 1.36, bracers: '#3a2a22' },
  ferreiro2: { height: 1.3, skin: '#c99874', hair: '#5a2a1a', hairFile: 'Hair_Long', braids: true, beard: 'short', beardColor: '#5a2a1a', top: '#6a4a4a', sleeve: 1, bottom: '#3a3238', boots: '#241c1c', apron: '#3a2a22', belt: '#2a2024', prop: 'hammer', bulk: 1.32, bracers: '#3a2a22' },
  cael: { height: 1.8, skin: '#d9a47a', hair: '#2a1a12', hairFile: 'Hair_SimpleParted', top: '#2f4a38', sleeve: 2, bottom: '#4a3a28', boots: '#3a2a1e', cloak: '#b08a3a', prop: 'bow', quiver: true, belt: '#5a4028', bulk: 0.95, bracers: '#6a4a2a' },
  patrulheiro: { height: 1.76, skin: '#d4a07a', hair: '#3a2a1e', hairFile: 'Hair_Buzzed', top: '#3f5a3a', sleeve: 2, bottom: '#4a3a28', boots: '#3a2a1e', cloak: '#b08a3a', prop: 'none', belt: '#5a4028', bulk: 1.0, bracers: '#6a4a2a' },
  selena: { height: 1.74, skin: '#e8b88d', hair: '#8c8698', hairFile: 'Hair_Long', top: '#262244', sleeve: 2, bottom: '#262244', boots: '#2a2030', robe: '#262244', trim: '#c9cdd8', belt: '#c9cdd8', cloak: '#1c1938', prop: 'crystal', crystalColor: '#a060ff', bulk: 0.92 },
  rei: { height: 1.8, skin: '#d9a47a', hair: '#6a4a30', hairFile: 'Hair_Long', beard: 'short', beardColor: '#7a6650', top: '#1c2650', sleeve: 2, bottom: '#1b2850', boots: '#2e2018', robe: '#1c2650', trim: '#e0b552', cloak: '#22305e', ermine: true, hat: 'crown', prop: 'none', belt: '#e0b552', bulk: 1.18, chain: true },
  aldrenCastelo: { height: 1.82, cloak: null, skin: '#d9a47a', hair: '#e8e6e0', hairFile: 'Hair_Long', beard: 'long', beardColor: '#f2f0ea', top: '#4a5a78', sleeve: 2, bottom: '#3d4a66', boots: '#3a2a1e', robe: '#4a5a78', hat: 'wizard', hatColor: '#44547a', prop: 'staff', bag: '#7a5a34', belt: '#8a6a3a', bulk: 1.0, stars: true },
  representantes: { height: 1.7, skin: '#cf9266', hair: '#2a1a10', hairFile: 'Hair_Buns', top: '#2c6f73', sleeve: 2, bottom: '#5a4a2a', boots: '#3a2a1e', robe: '#2c6f73', trim: '#e0b552', cloak: '#c9822e', prop: 'map', bulk: 1.0 },
  repA: { height: 1.55, skin: '#e3b08c', hair: '#a8441a', hairFile: 'Hair_Buzzed', beard: 'short', beardColor: '#a8441a', top: '#8a3b22', sleeve: 1, bottom: '#4a3426', boots: '#2e2018', apron: '#6a4a2a', prop: 'scroll', bulk: 1.3, bracers: '#5a3a20' },
  repB: { height: 1.7, skin: '#e0ad84', hair: '#6a4a2a', hairFile: 'Hair_Long', top: '#6f8f58', sleeve: 2, bottom: '#5a4a32', boots: '#3a2a1e', robe: '#6f8f58', trim: '#efe4c0', prop: 'basket', bulk: 0.96 },
  lia: { height: 1.74, cloak: null, skin: '#c48b66', hair: '#20130e', hairFile: 'Hair_Long', top: '#2f4468', sleeve: 2, bottom: '#3a3226', boots: '#3a2a1e', coat: '#2f4468', prop: 'map', bag: '#7a5230', belt: '#7a5230', bulk: 0.96 },
  mira: { height: 1.7, cloak: null, skin: '#e8b88d', hair: '#4a3020', hairFile: 'Hair_SimpleParted', top: '#2c6f73', sleeve: 2, bottom: '#2c6f73', boots: '#3a2a1e', robe: '#2c6f73', coat: '#6a2f5a', prop: 'crystal', bag: '#8a6a3a', trim: '#e0b552', bulk: 0.94 },
  nara: { height: 1.78, skin: '#e2b48a', hair: '#dcc277', hairFile: 'Hair_Long', top: '#e6d9b0', sleeve: 2, bottom: '#5a4a2a', boots: '#4a3622', cloak: '#5d6b33', ears: true, prop: 'vinestaff', bag: '#7a5a34', trim: '#d6a83a', bulk: 0.93 },
};

const bonesList = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'];
const CAT = name => /^(Head|neck)/i.test(name) ? 'skin' : /^(hand|index|middle|pinky|ring|thumb)/.test(name) ? 'skin' : /^(clavicle|upperarm)/.test(name) ? 'sleeve1' : /^lowerarm/.test(name) ? 'sleeve2' : /^(thigh|calf)/.test(name) ? 'bottom' : /^(foot|ball)/.test(name) ? 'boots' : name === 'pelvis' ? 'hips' : 'top';

export async function preloadNpcGLB() {
  if (M.ready) return true;
  const [m, f, ...rest] = await Promise.all([loadModel(BASE + 'Superhero_Male_FullBody.glb'), loadModel(BASE + 'Superhero_Female_FullBody.glb'), loadModel(UAL1), loadModel(UAL2), ...HAIR_FILES.map(h => loadModel(BASE + 'hair/' + h + '.glb'))]);
  if (!m || !f) return false;
  M.male = m; M.female = f;
  [rest[0], rest[1]].forEach(g => g?.animations?.forEach(c => M.clips.set(c.name, c)));
  HAIR_FILES.forEach((h, i) => { M.hair[h] = rest[2 + i]; });
  M.ready = true; return true;
}
export const npcGLBReady = () => M.ready;
/** Registra a aparência de um NPC criado por dados (questionadores de mundo-aberto.js): preset procedural + sexo do corpo GLB. */
export function registerLook(key, preset, female = false) { CHARACTER_PRESETS[key] = preset; if (female) FEMALE.add(key); else FEMALE.delete(key); }
export const hasNpcLook = id => Boolean(LOOKS[id]);

// ---------- geometria ----------
const _c = new THREE.Color();
function skinPiece(g, boneIdx, color, m = null) {
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  _c.set(color); for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; si[i * 4] = boneIdx; sw[i * 4] = 1; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}
const place = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));

/** Posições dos ossos em repouso (bind) e na pose idle, por sexo (o esqueleto é o mesmo, mas a altura muda). */
function landmarks(sex) {
  if (M.lm[sex]) return M.lm[sex];
  const root = SkeletonUtils.clone(M[sex].scene); root.updateMatrixWorld(true);
  let sk = null; root.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; });
  const bind = {}; sk.skeleton.bones.forEach(b => { bind[b.name] = b.matrixWorld.clone(); });
  const mixer = new THREE.AnimationMixer(root); mixer.clipAction(M.clips.get('Idle_Loop')).play(); mixer.update(0); root.updateMatrixWorld(true);
  const idle = {}; sk.skeleton.bones.forEach(b => { idle[b.name] = b.matrixWorld.clone(); });
  return (M.lm[sex] = { bind, idle, names: sk.skeleton.bones.map(b => b.name) });
}
const posOf = m => new THREE.Vector3().setFromMatrixPosition(m);

function bodyGeometry(sex, look, LM) {
  const root = SkeletonUtils.clone(M[sex].scene);
  const meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const body = meshes.find(m => m.geometry.attributes.position.count > 3000) || meshes[0];
  const eyes = meshes.find(m => m.name === 'Eyes'), brows = meshes.find(m => /Eyebrows/i.test(m.name));
  const g = body.geometry.clone(); g.deleteAttribute('uv'); g.deleteAttribute('uv1');
  const n = g.attributes.position.count, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const names = LM.names, col = new Float32Array(n * 3);
  const C = { skin: new THREE.Color(look.skin), sleeve1: new THREE.Color(look.sleeve >= 1 ? look.top : look.skin), sleeve2: new THREE.Color(look.sleeve >= 2 ? look.top : look.skin), bottom: new THREE.Color(look.bottom), boots: new THREE.Color(look.boots), hips: new THREE.Color(look.bottom), top: new THREE.Color(look.top) };
  if (look.bracers) { C.sleeve2 = new THREE.Color(look.bracers); }
  const pelvisY = posOf(LM.bind.pelvis).y;
  const head = { min: new THREE.Vector3(1e9, 1e9, 1e9), max: new THREE.Vector3(-1e9, -1e9, -1e9) };
  const tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const acc = {}; let domBone = -1, domW = -1;
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w <= 0) continue; const b = si.getComponent(i, k); const c = CAT(names[b]); acc[c] = (acc[c] || 0) + w; if (w > domW) { domW = w; domBone = b; } }
    let best = 'top', bw = -1; for (const c in acc) if (acc[c] > bw) { bw = acc[c]; best = c; }
    let color = C[best];
    if (best === 'hips') color = pos.getY(i) > pelvisY - 0.05 ? C.top : C.bottom;
    const j = i * 3, v = 0.93 + 0.14 * (Math.sin(pos.getX(i) * 91.7 + pos.getY(i) * 57.3 + pos.getZ(i) * 33.1) * 0.5 + 0.5);
    const k = best === 'skin' ? 1 : v;
    col[j] = color.r * k; col[j + 1] = color.g * k; col[j + 2] = color.b * k;
    if (names[domBone] === 'Head') { tmp.fromBufferAttribute(pos, i); head.min.min(tmp); head.max.max(tmp); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // pele: lábios/bochecha ficam como a pele; olhos e sobrancelhas vêm do GLB (cores próprias)
  const parts = [g];
  const asSkin = (geo, colorFn) => {
    const c2 = geo.clone(); if (c2.attributes.uv) c2.deleteAttribute('uv'); if (c2.attributes.uv1) c2.deleteAttribute('uv1');
    const cnt = c2.attributes.position.count, cc = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) { const c = colorFn(tmp.fromBufferAttribute(c2.attributes.position, i)); cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; }
    c2.setAttribute('color', new THREE.BufferAttribute(cc, 3)); return c2;
  };
  let eyeInfo = null;
  if (eyes) {
    const ge = eyes.geometry; ge.computeBoundingBox();
    const cx = (ge.boundingBox.min.x + ge.boundingBox.max.x) / 2, cy = (ge.boundingBox.min.y + ge.boundingBox.max.y) / 2, ez = (ge.boundingBox.min.z + ge.boundingBox.max.z) / 2;
    const hc = head.min.clone().add(head.max).multiplyScalar(0.5);
    const fwd = Math.sign(ez - hc.z) || 1; // direção do rosto no eixo z
    const centers = [-1, 1].map(sx => { const b = new THREE.Box3(); const p = new THREE.Vector3(); for (let i = 0; i < ge.attributes.position.count; i++) { p.fromBufferAttribute(ge.attributes.position, i); if (Math.sign(p.x - cx) === sx) b.expandByPoint(p); } return b.getCenter(new THREE.Vector3()); });
    const rad = (ge.boundingBox.max.y - ge.boundingBox.min.y) / 2;
    const eg = asSkin(ge, p => {
      const e = centers[p.x < cx ? 0 : 1], dx = p.x - e.x, dy = p.y - e.y, dz = (p.z - e.z) * fwd, r = Math.hypot(dx, dy);
      if (dz > 0 && r < rad * 0.28) return _c.set('#101010').clone();
      if (dz > 0 && r < rad * 0.62) return _c.set(look.eye || '#5a3a22').clone();
      return _c.set('#f4f1ea').clone();
    });
    parts.push(eg); eyeInfo = { fwd, centers, rad, hc };
  }
  if (brows) parts.push(asSkin(brows.geometry, () => new THREE.Color(look.hair).multiplyScalar(0.8)));
  // índices de pele/cor dos extras já usam os mesmos ossos (mesmo esqueleto): só garantir tipos
  return { parts, head, eyeInfo, bodyMesh: body };
}

function hairGeometry(file, color) {
  const g0 = M.hair[file]; if (!g0) return null;
  let sm = null; g0.scene.traverse(o => { if (o.isSkinnedMesh && !sm) sm = o; });
  const g = sm.geometry.clone(); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
  const n = g.attributes.position.count, cc = new Float32Array(n * 3); _c.set(color);
  for (let i = 0; i < n; i++) { const v = 0.9 + 0.2 * (Math.sin(g.attributes.position.getX(i) * 71 + g.attributes.position.getY(i) * 43) * 0.5 + 0.5); cc[i * 3] = _c.r * v; cc[i * 3 + 1] = _c.g * v; cc[i * 3 + 2] = _c.b * v; }
  g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); return g;
}

/** Normaliza tipos dos atributos para poder fundir tudo (índice, skinIndex Uint16, skinWeight Float32). */
function normalize(g) {
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count;
  const a = new Uint16Array(n * 4), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { a[i * 4 + k] = si.getComponent(i, k); w[i * 4 + k] = sw.getComponent(i, k); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
  for (const k of ['position', 'normal', 'color']) { const at = g.attributes[k]; if (!at) continue; const f = new Float32Array(at.count * at.itemSize); for (let i = 0; i < at.count; i++) for (let c = 0; c < at.itemSize; c++) f[i * at.itemSize + c] = at.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(f, at.itemSize)); }
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.index) { const idx = []; for (let i = 0; i < n; i++) idx.push(i); g.setIndex(idx); }
  return g;
}

/** Simplificação por agrupamento de vértices (LOD distante). */
function decimate(g, cell) {
  const P = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
  const map = new Map(), remap = new Int32Array(n), pos = [], nor = [], col = [], cnt = [], si = [], sw = [];
  for (let i = 0; i < n; i++) {
    const key = Math.round(P.getX(i) / cell) + '|' + Math.round(P.getY(i) / cell) + '|' + Math.round(P.getZ(i) / cell);
    let id = map.get(key);
    if (id === undefined) { id = cnt.length; map.set(key, id); cnt.push(0); pos.push(0, 0, 0); nor.push(0, 0, 0); col.push(0, 0, 0); si.push(SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)); sw.push(SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)); }
    remap[i] = id; cnt[id]++;
    pos[id * 3] += P.getX(i); pos[id * 3 + 1] += P.getY(i); pos[id * 3 + 2] += P.getZ(i);
    nor[id * 3] += N.getX(i); nor[id * 3 + 1] += N.getY(i); nor[id * 3 + 2] += N.getZ(i);
    col[id * 3] += Cc.getX(i); col[id * 3 + 1] += Cc.getY(i); col[id * 3 + 2] += Cc.getZ(i);
  }
  const m = cnt.length; for (let i = 0; i < m; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] /= cnt[i]; col[i * 3 + k] /= cnt[i]; } const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) nor[i * 3 + k] /= l; }
  const idx = [], src = g.index.array; const seen = new Set();
  for (let t = 0; t < src.length; t += 3) { const a = remap[src[t]], b = remap[src[t + 1]], c = remap[src[t + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(','); if (seen.has(k)) continue; seen.add(k); idx.push(a, b, c); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(sw), 4)); out.setIndex(idx);
  return out;
}

// ---------- montagem por look ----------
function lookFor(key) {
  const p = CHARACTER_PRESETS[key] || {};
  const base = { skin: p.skin || '#d9a47a', hair: p.hair || '#3a2a1a', top: p.top || '#6a5a4a', bottom: p.bottom || '#4a3a2a', boots: p.boots || '#3a2a1e', hat: p.hat, hatColor: p.hatColor, beard: p.beard, beardColor: p.beardColor, apron: p.apron, cloak: p.cloak, robe: p.robe && p.top, prop: p.prop, bulk: p.bulk || 1, height: (p.scale || 0.92) * 1.95, sleeve: 1, bag: null };
  base.hairFile = { short: 'Hair_SimpleParted', bun: 'Hair_Buns', braids: 'Hair_Long', long: 'Hair_Long', ponytail: 'Hair_Long', none: null }[p.hairStyle ?? 'short'];
  if (p.hat === 'scarf' || p.hat === 'chef' || p.hat === 'cap') base.hairFile = p.hairStyle === 'none' ? null : base.hairFile;
  return { ...base, ...(LOOKS[key] || {}) };
}

function buildMergedGeometry(key, look, sex) {
  const LM = landmarks(sex), idxOf = n => LM.names.indexOf(n);
  const B = n => posOf(LM.bind[n]);
  const { parts, head, eyeInfo } = bodyGeometry(sex, look, LM);
  const out = parts.slice();
  const add = (g, bone, color, m = null) => out.push(skinPiece(g, idxOf(bone), color, m));
  // idle-space -> bind-space para objetos nas mãos
  const toBind = bone => LM.bind[bone].clone().multiply(LM.idle[bone].clone().invert());
  const hc = head.min.clone().add(head.max).multiplyScalar(0.5), headR = Math.max(head.max.x - head.min.x, head.max.z - head.min.z) / 2, headTop = head.max.y, headBot = head.min.y;
  const fwd = eyeInfo?.fwd || 1;
  // cabelo
  if (look.hairFile) { const hg = hairGeometry(look.hairFile, look.hair); if (hg) out.push(hg); }
  if (!look.hairFile && look.hair && look.hat !== 'chef') { /* careca */ }
  // sobrancelha fica na cor do cabelo (já acima). nariz + boca fechada
  add(new THREE.SphereGeometry(0.009, 8, 6), 'Head', look.skin, place([hc.x, hc.y - (headTop - headBot) * 0.14, head.max.z * 0 + hc.z + fwd * headR * 0.95], [0, 0, 0], [1, 1.2, 1.1]));
  add(new THREE.BoxGeometry(0.05, 0.006, 0.006), 'Head', '#7a3a30', place([hc.x, headBot + (headTop - headBot) * 0.2, hc.z + fwd * headR * 0.88]));
  if (look.ears) for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.02, 0.1, 6), 'Head', look.skin, place([hc.x + sx * (headR + 0.02), hc.y + 0.03, hc.z], [0, 0, -sx * 1.15]));
  // saia / manto / capa / avental
  const pel = B('pelvis'), ankle = Math.min(B('foot_l').y, B('foot_r').y) + 0.1, sp3 = B('spine_03'), sp1 = B('spine_01'), neck = B('neck_01');
  const hipW = 0.19, torsoD = 0.16;
  const skirt = (color, bottomY, rb = 0.32, ytop = pel.y + 0.05) => { add(new THREE.CylinderGeometry(hipW + 0.035, rb * 1.3, ytop - bottomY, 20, 1, true), 'pelvis', color, place([pel.x, (ytop + bottomY) / 2, pel.z], [0, 0, 0], [1, 1, 1])); };   // mais larga e sem achatar em z: as pernas em passada não furam mais a saia
  if (look.robe) { skirt(look.robe, ankle, 0.34); if (look.trim) add(new THREE.CylinderGeometry(0.335, 0.34, 0.05, 20, 1, true), 'pelvis', look.trim, place([pel.x, ankle + 0.03, pel.z], [0, 0, 0], [1, 1, 0.82])); }
  if (look.coat) { skirt(look.coat, pel.y - 0.42, 0.29); }
  else if (!look.robe && look.tunic !== false) skirt(look.top, pel.y - 0.3, 0.27, pel.y + 0.1);
  if (look.belt || look.robe || look.coat) { add(new THREE.CylinderGeometry(hipW + 0.04, hipW + 0.04, 0.05, 18), 'pelvis', look.belt || '#6a4a2a', place([pel.x, pel.y + 0.08, pel.z], [0, 0, 0], [1, 1, 0.82])); add(new THREE.BoxGeometry(0.04, 0.045, 0.012), 'pelvis', '#e0b552', place([pel.x, pel.y + 0.08, pel.z + 0.155])); }
  if (look.apron) { add(new THREE.BoxGeometry(0.34, 0.62, 0.02), 'pelvis', look.apron, place([pel.x, pel.y - 0.22, pel.z + 0.17], [-0.04, 0, 0])); add(new THREE.BoxGeometry(0.28, 0.3, 0.02), 'spine_02', look.apron, place([pel.x, pel.y + 0.2, pel.z + 0.15])); }
  const cloakColor = look.cloak;
  if (cloakColor) {
    const top = neck.y - 0.02, bot = pel.y - 0.55, h = top - bot;
    add(new THREE.CylinderGeometry(0.2, 0.3, h, 16, 1, true, Math.PI - 1.15, 2.3), 'spine_03', cloakColor, place([sp3.x, (top + bot) / 2, sp3.z - 0.02], [0, 0, 0], [1, 1, 0.9]));
    add(new THREE.TorusGeometry(0.15, 0.04, 6, 14), 'spine_03', cloakColor, place([neck.x, neck.y - 0.03, neck.z], [Math.PI / 2, 0, 0], [1, 0.9, 0.55]));
    if (look.trim) add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 16, 1, true, Math.PI - 1.15, 2.3), 'spine_03', look.trim, place([sp3.x, bot + 0.02, sp3.z - 0.02], [0, 0, 0], [1, 1, 0.9]));
  }
  if (look.ermine) {   // gola de arminho (branca com pintas pretas) como nas artes do rei
    add(new THREE.TorusGeometry(0.215, 0.06, 8, 18), 'spine_03', '#f4f1ea', place([neck.x, neck.y - 0.15, neck.z - 0.01], [Math.PI / 2, 0, 0], [1, 0.95, 0.75]));
    for (let k = 0; k < 9; k++) { const a = Math.PI * 0.18 + k / 8 * Math.PI * 1.64 - Math.PI * 0.82 + Math.PI; add(new THREE.SphereGeometry(0.017, 5, 4), 'spine_03', '#1a1620', place([neck.x + Math.sin(a) * 0.215, neck.y - 0.1, neck.z - 0.01 + Math.cos(a) * 0.215 * 0.95], [0, 0, 0], [1, 0.5, 1])); }
  }
  if (look.chain) { add(new THREE.TorusGeometry(0.11, 0.008, 5, 16), 'spine_03', '#f0c14a', place([neck.x, neck.y - 0.17, neck.z + 0.09], [0.35, 0, 0], [1, 1.2, 1])); add(new THREE.OctahedronGeometry(0.03), 'spine_03', '#3a7aff', place([neck.x, neck.y - 0.27, neck.z + 0.115], [0, 0, 0], [1, 1.3, 0.6])); }
  if (look.collar) add(new THREE.TorusGeometry(0.17, 0.055, 6, 14), 'spine_03', look.collar, place([neck.x, neck.y - 0.04, neck.z], [Math.PI / 2, 0, 0], [1, 0.9, 0.6]));
  // chapéus
  const hatBase = new THREE.Vector3(hc.x, headTop - 0.035, hc.z);
  const H = look.hat, HC = look.hatColor || '#6a4a2a';
  const brim = (r, color, y = 0) => add(new THREE.CylinderGeometry(r, r, 0.012, 20), 'Head', color, place([hatBase.x, hatBase.y + y, hatBase.z]));
  if (H === 'wizard') { brim(headR * 2.05, HC); add(new THREE.ConeGeometry(headR * 1.25, 0.46, 16), 'Head', HC, place([hatBase.x, hatBase.y + 0.23, hatBase.z - 0.02], [-0.18, 0, 0])); add(new THREE.CylinderGeometry(headR * 1.28, headR * 1.28, 0.025, 16), 'Head', '#c9a24a', place([hatBase.x, hatBase.y + 0.04, hatBase.z])); }
  else if (H === 'wide' || H === 'fisher') { brim(headR * 1.9, HC); add(new THREE.CylinderGeometry(headR * 1.06, headR * 1.15, 0.1, 16), 'Head', HC, place([hatBase.x, hatBase.y + 0.05, hatBase.z])); }
  else if (H === 'cap') { add(new THREE.SphereGeometry(headR * 1.08, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'Head', HC, place([hatBase.x, hatBase.y - 0.02, hatBase.z], [0, 0, 0], [1, 0.8, 1.05])); add(new THREE.BoxGeometry(headR * 1.3, 0.012, headR * 0.8), 'Head', HC, place([hatBase.x, hatBase.y + 0.0, hatBase.z + fwd * headR * 1.15])); }
  else if (H === 'scarf') add(new THREE.SphereGeometry(headR * 1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), 'Head', HC, place([hatBase.x, hatBase.y - 0.04, hatBase.z - fwd * 0.01], [0, 0, 0], [1, 0.95, 1.08]));
  else if (H === 'chef') { add(new THREE.CylinderGeometry(headR * 1.0, headR * 1.05, 0.1, 14), 'Head', '#f6f1e4', place([hatBase.x, hatBase.y + 0.03, hatBase.z])); add(new THREE.SphereGeometry(headR * 1.35, 14, 10), 'Head', '#f6f1e4', place([hatBase.x, hatBase.y + 0.17, hatBase.z], [0, 0, 0], [1, 0.8, 1])); }
  else if (H === 'crown') {
    add(new THREE.CylinderGeometry(headR * 1.08, headR * 1.0, 0.07, 14), 'Head', '#e8b84a', place([hatBase.x, hatBase.y + 0.035, hatBase.z]));
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rx = Math.sin(a) * headR * 1.04, rz = Math.cos(a) * headR * 1.04; add(new THREE.ConeGeometry(0.018, 0.1, 5), 'Head', '#f4c75a', place([hatBase.x + rx, hatBase.y + 0.115, hatBase.z + rz], [0, 0, 0])); add(new THREE.SphereGeometry(0.011, 6, 5), 'Head', '#f4d56a', place([hatBase.x + rx, hatBase.y + 0.172, hatBase.z + rz])); }
    for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) add(new THREE.SphereGeometry(0.013, 6, 5), 'Head', '#3a7aff', place([hatBase.x + Math.sin(a) * headR * 1.09, hatBase.y + 0.04, hatBase.z + Math.cos(a) * headR * 1.09]));
  }
  // barba
  if (look.beard) {
    const long = look.beard === 'long', bc = look.beardColor || look.hair, H = headTop - headBot;
    // barba: abaixo da boca (a boca fica em headBot + 0,2 H), com costeletas laterais; o rosto (olhos, nariz, boca) fica livre
    add(new THREE.SphereGeometry(headR * 0.92, 14, 10), 'Head', bc, place([hc.x, headBot + H * 0.03, hc.z + fwd * headR * 0.5], [0, 0, 0], [0.98, 0.34, 0.62]));
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(headR * 0.3, 8, 6), 'Head', bc, place([hc.x + sx * headR * 0.82, headBot + H * 0.14, hc.z + fwd * headR * 0.1], [0, 0, 0], [0.5, 1.2, 1.0]));
    add(new THREE.BoxGeometry(headR * 0.62, 0.014, 0.02), 'Head', bc, place([hc.x, headBot + H * 0.275, hc.z + fwd * headR * 0.93]));   // bigode curto
    if (long) add(new THREE.ConeGeometry(headR * 0.8, 0.3, 10), 'Head', bc, place([hc.x, headBot - 0.1, hc.z + fwd * headR * 0.5], [Math.PI, 0, 0], [1, 1, 0.6]));
    if (look.braids) for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.02, 0.012, 0.26, 6), 'Head', bc, place([hc.x + sx * 0.06, headBot - 0.2, hc.z + fwd * headR * 0.95]));
  }
  // adereços
  const rh = B('hand_r'), lh = B('hand_l'), hr = posOf(LM.idle.hand_r), hl = posOf(LM.idle.hand_l);
  const mR = toBind('hand_r'), mL = toBind('hand_l');
  const hold = (g, bone, color, p, r = [0, 0, 0], s = [1, 1, 1]) => add(g, bone, color, toBind(bone).multiply(place(p, r, s)));
  const P = look.prop;
  // cajado/arco/vara: apoiados na vertical ao lado do NPC (presos à pélvis), sem atravessar o corpo durante os gestos
  const gy = Math.min(posOf(LM.idle.foot_l).y, posOf(LM.idle.foot_r).y) - 0.04, pIdle = posOf(LM.idle.pelvis);
  const sgn = Math.sign(hr.x - pIdle.x) || 1, restX = pIdle.x + sgn * 0.36, restZ = hr.z + 0.05;
  const rest = (g, color, p, r = [0, 0, 0], s = [1, 1, 1]) => add(g, 'pelvis', color, toBind('pelvis').multiply(place(p, r, s)));
  if (P === 'staff' || P === 'vinestaff') {
    rest(new THREE.CylinderGeometry(0.018, 0.024, 1.8, 8), P === 'staff' ? '#6b4a2b' : '#5a4426', [restX, gy + 0.9, restZ]);
    if (P === 'staff') { rest(new THREE.SphereGeometry(0.045, 10, 8), '#ffb33a', [restX, gy + 1.94, restZ]); rest(new THREE.TorusGeometry(0.05, 0.012, 6, 12), '#6b4a2b', [restX, gy + 1.87, restZ], [Math.PI / 2, 0, 0]); }
    else rest(new THREE.TorusKnotGeometry(0.05, 0.012, 24, 5), '#6a8a3a', [restX, gy + 1.92, restZ]);
  }
  if (P === 'bow') { rest(new THREE.TorusGeometry(0.55, 0.014, 6, 24, Math.PI * 1.05), '#6b4a2b', [restX - sgn * 0.3, gy + 0.62, restZ], [0, 0, -Math.PI * 0.525 + (sgn < 0 ? Math.PI : 0)]); rest(new THREE.CylinderGeometry(0.004, 0.004, 1.1, 4), '#e8e0c0', [restX - sgn * 0.03, gy + 0.62, restZ]); }
  if (P === 'rod') rest(new THREE.CylinderGeometry(0.01, 0.014, 1.9, 6), '#8a6a3a', [restX, gy + 0.95, restZ], [0, 0, 0.04]);
  if (P === 'hammer') { hold(new THREE.CylinderGeometry(0.02, 0.022, 0.5, 8), 'hand_r', '#6b4a2b', [hr.x, hr.y, hr.z + 0.04]); hold(new THREE.BoxGeometry(0.16, 0.09, 0.09), 'hand_r', '#7d838c', [hr.x, hr.y + 0.27, hr.z + 0.04]); }
  if (P === 'map' || P === 'scroll') { hold(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), 'hand_r', '#efe0b0', [hr.x, hr.y + 0.02, hr.z + 0.05], [0, 0, 0.3]); hold(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 10), 'hand_r', '#8a6a3a', [hr.x + 0.01, hr.y - 0.16, hr.z + 0.05], [0, 0, 0.3]); }
  if (P === 'map') hold(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14), 'hand_l', '#d6a83a', [hl.x, hl.y, hl.z + 0.04], [Math.PI / 2, 0, 0]);
  if (P === 'crystal') { hold(new THREE.OctahedronGeometry(0.05), 'hand_r', look.crystalColor || '#3fd6c8', [hr.x, hr.y + 0.04, hr.z + 0.04], [0, 0.4, 0], [0.8, 1.5, 0.8]); hold(new THREE.BoxGeometry(0.2, 0.026, 0.16), 'hand_l', '#7a4a2a', [hl.x, hl.y, hl.z + 0.06]); }
  if (P === 'basket') hold(new THREE.CylinderGeometry(0.15, 0.11, 0.14, 12), 'hand_r', '#a8742f', [hr.x, hr.y - 0.05, hr.z + 0.1]);
  if (P === 'bread') hold(new THREE.SphereGeometry(0.09, 10, 8), 'hand_r', '#c98a3f', [hr.x, hr.y + 0.03, hr.z + 0.07], [0, 0, 0], [1.4, 0.6, 0.8]);
  // bolsa a tiracolo, aljava
  if (look.bag || P === 'satchel') add(new THREE.BoxGeometry(0.2, 0.17, 0.08), 'pelvis', look.bag || '#7a5a34', place([pel.x + 0.2, pel.y - 0.05, pel.z + 0.02], [0, 0, 0.1]));
  if (look.bag) add(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), 'spine_02', look.bag, place([sp1.x + 0.02, pel.y + 0.25, pel.z + 0.1], [0, 0, 0.55]));
  if (look.quiver) { add(new THREE.CylinderGeometry(0.05, 0.045, 0.5, 10), 'spine_03', '#6a4a2a', place([sp3.x - 0.1, sp3.y + 0.05, sp3.z - 0.2], [0.3, 0, 0.35])); for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 4), 'spine_03', '#e8d8a0', place([sp3.x - 0.14 + i * 0.02, sp3.y + 0.33, sp3.z - 0.25], [0.3, 0, 0.35])); }
  if (look.stars) for (let i = 0; i < 5; i++) add(new THREE.OctahedronGeometry(0.018), 'pelvis', '#e8d27a', place([pel.x + (i - 2) * 0.12, pel.y - 0.35 - (i % 2) * 0.2, pel.z + 0.3]));
  const geos = out.map(normalize);
  const merged = mergeGeometries(geos, false);
  merged.userData = { fwd, headTop, mouth: { x: hc.x, y: headBot + (headTop - headBot) * 0.2, z: hc.z + fwd * headR * 0.9 }, bodyH: 0 };
  return merged;
}

const clipFor = k => M.clips.get({ idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', walk: 'Walk_Loop' }[k]);
let sharedMat = null;
const material = () => sharedMat ||= stylize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.55 }), { rim: 0.5 });
const mouthMat = new THREE.MeshBasicMaterial({ color: '#3a0f12', side: THREE.DoubleSide });
const mouthGeo = new THREE.CircleGeometry(0.5, 12);
const geoCache = new Map();

/** Cria o NPC (mesma interface do buildCharacter procedural): { group, update(t, dt, {walking, look, gesture, speech}), setLOD(d) }. */
export function buildNpcGLB(key) {
  const look = lookFor(key), sex = FEMALE.has(key) ? 'female' : 'male';
  let cached = geoCache.get(key);
  if (!cached) { const hi = buildMergedGeometry(key, look, sex); hi.computeBoundingBox(); cached = { hi, lo: decimate(hi, 0.045), look, sex }; geoCache.set(key, cached); }
  const root = SkeletonUtils.clone(M[sex].scene);
  let base = null; const kill = []; root.traverse(o => { if (o.isSkinnedMesh) { if (!base) base = o; kill.push(o); } });
  const mk = geo => { const m = new THREE.SkinnedMesh(geo, material()); m.bind(base.skeleton, base.bindMatrix); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.35); m.userData.cs = true; return m; };
  const hiM = mk(cached.hi), loM = mk(cached.lo); const parent = base.parent;
  kill.forEach(o => o.parent.remove(o));
  parent.add(hiM, loM);
  // altura final e proporção
  const g = new THREE.Group(); g.add(root);
  const bodyH = (() => { const lm = landmarks(sex); return posOf(lm.bind.Head).y + 0.14; })();
  const sy = look.height / bodyH, sx = sy * (0.55 + 0.45 * look.bulk) * (look.bulk > 1.3 ? 1.0 : 1);
  root.scale.set(sx, sy, sx); if (cached.hi.userData.fwd < 0) root.rotation.y = Math.PI; // a malha olha para -z: vira para +z como os demais NPCs
  g.userData.height = look.height;
  // boca (visível só enquanto fala)
  const mp = cached.hi.userData.mouth, headBone = base.skeleton.bones.find(b => b.name === 'Head');
  const mouth = new THREE.Mesh(mouthGeo, mouthMat); mouth.visible = false; mouth.userData.cs = false; mouth.castShadow = false;
  const fwd = Math.sign(mp.z - landmarksZ(sex)) || 1;
  { const hm = landmarks(sex).bind.Head.clone().invert(); const p = new THREE.Vector3(mp.x, mp.y, mp.z + fwd * 0.004).applyMatrix4(hm); mouth.position.copy(p);
    // orientação: o disco olha para +z do espaço da malha
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(hm)); mouth.quaternion.copy(q); if (fwd < 0) mouth.rotateY(Math.PI); }
  headBone.add(mouth);
  const mixer = new THREE.AnimationMixer(root); const acts = {}; let cur = null, curName = '';
  const play = name => { if (curName === name) return; const clip = clipFor(name); if (!clip) return; const a = acts[name] ||= mixer.clipAction(clip); a.reset().fadeIn(0.3).play(); cur?.fadeOut(0.3); cur = a; curName = name; };
  play('idle'); mixer.update(Math.random() * 3);
  let lod = 0, acc = 0, frozen = false;
  const api = {
    group: g, mouth, userData: g.userData,
    setLOD(d) { const far = d >= 14; if (far !== Boolean(lod)) { lod = far ? 1 : 0; } hiM.visible = !lod; loM.visible = Boolean(lod); frozen = d > 38; },
    update(t, dt, { walking = 0, gesture = 0, speech = null } = {}) {
      play(walking > 0.05 ? 'walk' : gesture ? 'talk' : 'idle');
      if (cur && walking > 0.05) cur.timeScale = Math.min(1.4, walking * 2.2);
      if (frozen) return;
      acc += dt; if (lod && acc < 1 / 15) return; mixer.update(acc); acc = 0;
      if (speech && speech.amp > 0.02) { mouth.visible = !lod; const a = Math.min(1, speech.amp * 1.6); mouth.scale.set(0.03 + 0.008 * (speech.shape === "o" ? -1 : 1) * a, 0.005 + 0.024 * a, 1); } else mouth.visible = false;
    },
  };
  return api;
}
function landmarksZ(sex) { return posOf(landmarks(sex).bind.Head).z; }

export { LOOKS as NPC_GLB_LOOKS };
