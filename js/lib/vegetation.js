// Vegetação estilizada: árvores fofas, pinheiros, grama, samambaias, flores, pedras (InstancedMesh em blocos).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js?v=d39fd54fb3';
import { mulberry32, fbm, lerp, smoothstep } from './noise.js?v=d39fd54fb3';
import { worldMaterials } from './materials.js?v=d39fd54fb3';
import { rockGeometry } from './builders.js?v=d39fd54fb3';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Define cores por vértice por função (x,y,z locais) */
function paint(geo, fn) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { fn(p.getX(i), p.getY(i), p.getZ(i), _c); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
function clean(geo) {
  if (geo.index) geo = geo.toNonIndexed();
  for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) geo.deleteAttribute(n);
  return geo;
}

/** Conjunto instanciado em blocos (chunks) com culling e densidade ajustável. */
export class InstanceSet {
  constructor(geometry, material, { chunk = 40, castShadow = true, receiveShadow = true, maxDist = 400, name = 'inst', shadowDist = 70, lodGeometry = null, lodDist = 60 } = {}) {
    this.shadowDist = shadowDist; this.lodGeometry = lodGeometry; this.lodDist = lodDist;
    this.geometry = geometry; this.material = material; this.chunk = chunk;
    this.castShadow = castShadow; this.receiveShadow = receiveShadow; this.maxDist = maxDist;
    this.cells = new Map(); this.group = new THREE.Group(); this.group.name = name; this.meshes = [];
    this.density = 1;
  }
  add(x, y, z, { ry = 0, sx = 1, sy = sx, sz = sx, color = null, tilt = 0 } = {}) {
    const ci = Math.floor(x / this.chunk), cj = Math.floor(z / this.chunk), k = ci + ',' + cj;
    let c = this.cells.get(k); if (!c) { c = { ci, cj, items: [] }; this.cells.set(k, c); }
    c.items.push([x, y, z, ry, sx, sy, sz, color, tilt]);
  }
  build(seed = 1) {
    const rnd = mulberry32(seed);
    for (const c of this.cells.values()) {
      const items = c.items;
      for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      const mesh = new THREE.InstancedMesh(this.geometry, this.material, items.length);
      items.forEach(([x, y, z, ry, sx, sy, sz, color, tilt], i) => {
        _e.set(tilt * Math.sin(ry * 3), ry, tilt * Math.cos(ry * 3), 'YXZ'); _q.setFromEuler(_e);
        _p.set(x, y, z); _s.set(sx, sy, sz);
        mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
        mesh.setColorAt(i, color ? (color.isColor ? color : _c.set(color)) : _c.set(0xffffff));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = this.castShadow; mesh.receiveShadow = this.receiveShadow;
      mesh.userData.total = items.length;
      mesh.computeBoundingSphere();
      mesh.userData.center = mesh.boundingSphere.center.clone();
      mesh.userData.radius = mesh.boundingSphere.radius;
      this.meshes.push(mesh); this.group.add(mesh);
      if (this.lodGeometry) {   // versão de baixo polígono compartilhando os mesmos buffers de instância
        const lo = new THREE.InstancedMesh(this.lodGeometry, this.material, items.length);
        lo.instanceMatrix = mesh.instanceMatrix; lo.instanceColor = mesh.instanceColor;
        lo.castShadow = false; lo.receiveShadow = this.receiveShadow; lo.visible = false; lo.frustumCulled = true;
        lo.boundingSphere = mesh.boundingSphere; lo.name = mesh.name + '-lod';
        mesh.userData.lo = lo; this.group.add(lo);
      }
    }
    return this;
  }
  setDensity(d) {
    this.density = d;
    for (const m of this.meshes) { m.count = Math.max(0, Math.floor(m.userData.total * d)); m.computeBoundingSphere(); if (m.userData.lo) { m.userData.lo.count = m.count; m.userData.lo.boundingSphere = m.boundingSphere; } }
  }
  update(camPos, maxDist = this.maxDist) {
    for (const m of this.meshes) {
      const c = m.userData.center;
      const d = Math.hypot(c.x - camPos.x, c.z - camPos.z) - m.userData.radius;
      const on = d < maxDist && m.count > 0, lo = m.userData.lo, near = !lo || d < this.lodDist;
      m.visible = on && near; if (lo) lo.visible = on && !near;
      m.castShadow = this.castShadow && d < this.shadowDist;
    }
  }
  get total() { return this.meshes.reduce((a, m) => a + m.userData.total, 0); }
}

/** Funde geometrias já posicionadas (entries: {geo, mat, tint, ox, oz, sy}) numa malha estática; guarda altura local + fase p/ o vento (aWd). */
function mergeTreeEntries(entries) {
  let nv = 0; for (const e of entries) nv += e.geo.attributes.position.count;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), wd = new Float32Array(nv * 2);
  let o = 0; const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const { geo, mat, tint, ox, oz, sy } of entries) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color; nm.getNormalMatrix(mat);
    const ph = ox * 0.11 + oz * 0.13;
    for (let i = 0; i < P.count; i++, o++) {
      const ly = P.getY(i) * sy;
      v.fromBufferAttribute(P, i).applyMatrix4(mat); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[o * 3] = v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = v.z;
      if (U) { uv[o * 2] = U.getX(i); uv[o * 2 + 1] = U.getY(i); }
      col[o * 3] = (C ? C.getX(i) : 1) * tint.r; col[o * 3 + 1] = (C ? C.getY(i) : 1) * tint.g; col[o * 3 + 2] = (C ? C.getZ(i) : 1) * tint.b;
      wd[o * 2] = ly; wd[o * 2 + 1] = ph;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aWd', new THREE.BufferAttribute(wd, 2));
  g.computeBoundingSphere(); return g;
}
const _white = new THREE.Color(1, 1, 1);
function treeMatrix([x, y, z, ry, sx, sy, sz, , tilt]) {
  _e.set(tilt * Math.sin(ry * 3), ry, tilt * Math.cos(ry * 3), 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(sx, sy, sz));
}

/**
 * LOD de árvores por célula (grade dos InstanceSets, `chunk`), tudo malha estática fundida (poucas chamadas de desenho):
 *  - PERTO (centro da célula < nearDist): tronco+copa em alto polígono de TODAS as variantes numa malha só (2 chamadas: casca + folhas), sob demanda;
 *  - MÉDIO (< ultraDist): copas/troncos de baixo polígono fundidos por macro-célula (group x group células), SEM as células que já estão em "perto";
 *  - LONGE (< maxDist): uma silhueta de ~10 triângulos por árvore, também por macro-célula.
 * variants: [{ trunk: InstanceSet, canopy: InstanceSet, lowTrunk, lowCanopy, ultra }] — os InstanceSets só guardam dados (não vão à cena).
 */
export class TreeLOD {
  constructor(variants, barkMat, leafMat, { nearDist = 40, nearKeep = 48, ultraDist = 105, maxDist = 195, shadowDist = 18, group = 2 } = {}) {
    Object.assign(this, { variants, mats: [barkMat, leafMat], leafMat, nearDist, nearKeep, ultraDist, maxDist, shadowDist, groupN: group });
    this.group = new THREE.Group(); this.group.name = 'tree-lod'; this.density = 1;
    this.cells = new Map(); this.macros = new Map();
    const ch = variants[0].canopy.chunk;
    for (const v of variants) for (const c of v.canopy.cells.values()) {
      const k = c.ci + ',' + c.cj; if (this.cells.has(k)) continue;
      const cell = { k, ci: c.ci, cj: c.cj, cx: (c.ci + 0.5) * ch, cz: (c.cj + 0.5) * ch, near: false, mesh: null, tried: -1 };
      this.cells.set(k, cell);
      const mk = Math.floor(c.ci / group) + ',' + Math.floor(c.cj / group); let m = this.macros.get(mk);
      if (!m) this.macros.set(mk, m = { cells: [], sig: null, lo: null, ul: null, cx: 0, cz: 0, r: 0 });
      m.cells.push(cell);
    }
    for (const m of this.macros.values()) {   // esfera envolvente da macro-célula
      m.cx = m.cells.reduce((a, c) => a + c.cx, 0) / m.cells.length; m.cz = m.cells.reduce((a, c) => a + c.cz, 0) / m.cells.length;
      m.r = Math.max(...m.cells.map(c => Math.hypot(c.cx - m.cx, c.cz - m.cz))) + ch * 0.75;
    }
  }
  _entries(cell, kind) {   // kind: 'near' | 'lo' | 'ul' -> { bark, leaf }
    const bark = [], leaf = [];
    for (const v of this.variants) {
      const cc = v.canopy.cells.get(cell.k); if (!cc) continue; const tc = v.trunk.cells.get(cell.k);
      const n = Math.floor(cc.items.length * this.density);
      for (let i = 0; i < n; i++) {
        const it = cc.items[i], m = treeMatrix(it), tint = it[7] && it[7].isColor ? it[7] : _white;
        const cg = kind === 'near' ? v.canopy.geometry : kind === 'lo' ? v.lowCanopy : v.ultra;
        leaf.push({ geo: cg, mat: m, tint, ox: it[0], oz: it[2], sy: it[5] });
        if (kind === 'ul') continue;
        const tg = kind === 'near' ? v.trunk.geometry : v.lowTrunk, ti = tc && tc.items[i];
        if (ti) bark.push({ geo: tg, mat: kind === 'near' ? treeMatrix(ti) : m, tint: _white, ox: ti[0], oz: ti[2], sy: ti[5] });
      }
    }
    return { bark, leaf };
  }
  _mesh(entriesList, split) {   // split: casca e folha em grupos de material distintos
    const bark = [], leaf = []; for (const e of entriesList) { bark.push(...e.bark); leaf.push(...e.leaf); }
    if (!bark.length && !leaf.length) return null;
    const g = mergeTreeEntries([...bark, ...leaf]);
    let nb = 0; for (const e of bark) nb += e.geo.attributes.position.count;
    let mesh;
    if (split) { g.addGroup(0, nb, 0); g.addGroup(nb, g.attributes.position.count - nb, 1); mesh = new THREE.Mesh(g, this.mats); }
    else mesh = new THREE.Mesh(g, bark.length ? this.mats[1] : this.leafMat);
    mesh.frustumCulled = true; mesh.receiveShadow = true; mesh.castShadow = false; mesh.visible = false; this.group.add(mesh); return mesh;
  }
  _dispose(mesh) { if (mesh) { mesh.geometry.dispose(); this.group.remove(mesh); } return null; }
  setDensity(d) {
    if (Math.abs(d - this.density) < 1e-3) return; this.density = d;
    for (const c of this.cells.values()) { c.mesh = this._dispose(c.mesh); c.tried = -1; }
    for (const m of this.macros.values()) { m.lo = this._dispose(m.lo); m.ul = this._dispose(m.ul); m.sig = null; }
  }
  update(cam) {
    let nb = 0, mb = 0;
    for (const c of this.cells.values()) {
      const d = Math.hypot(c.cx - cam.x, c.cz - cam.z);
      if (!c.near && d < this.nearDist) c.near = true; else if (c.near && d > this.nearKeep) c.near = false;
      if (c.near) {
        if (!c.mesh && c.tried !== this.density && nb < 2) { c.mesh = this._mesh([this._entries(c, 'near')], true); c.tried = this.density; nb++; }
        if (c.mesh) { c.mesh.visible = true; c.mesh.castShadow = d - 18 < this.shadowDist; }
      } else if (c.mesh) { c.mesh.visible = false; if (d > this.nearKeep + 70) c.mesh = this._dispose(c.mesh); }
    }
    for (const m of this.macros.values()) {
      const d = Math.hypot(m.cx - cam.x, m.cz - cam.z);
      if (d - m.r > this.maxDist) { if (m.lo) m.lo.visible = false; if (m.ul) m.ul.visible = false; if (d - m.r > this.maxDist + 80) { m.lo = this._dispose(m.lo); m.ul = this._dispose(m.ul); m.sig = null; } continue; }
      const sig = m.cells.map(c => (c.near && c.mesh) ? 1 : 0).join('');
      if (sig !== m.sig) { m.lo = this._dispose(m.lo); m.ul = this._dispose(m.ul); m.sig = sig; }
      const wantLo = d < this.ultraDist;
      if (wantLo && !m.lo && mb < 1) { m.lo = this._mesh(m.cells.filter(c => !(c.near && c.mesh)).map(c => this._entries(c, 'lo')), false) || false; mb++; }
      if (!wantLo && !m.ul && mb < 1) { m.ul = this._mesh(m.cells.filter(c => !(c.near && c.mesh)).map(c => this._entries(c, 'ul')), false) || false; mb++; }
      if (m.lo) m.lo.visible = wantLo; if (m.ul) m.ul.visible = !wantLo;
    }
  }
}

/** Silhueta de ~10 triângulos por árvore (só copa; cor em degradê) para o LOD distante. */
export function makeUltraTreeGeometry(variant = 'puffy') {
  const tops = { puffy: ['#c4e05e', '#3f8a38'], broad: ['#d9e86a', '#4f9a3a'], autumn: ['#ffd25a', '#c8651f'], pine: ['#aee38a', '#1f6a4a'] }[variant];
  let g;
  if (variant === 'pine') { g = new THREE.ConeGeometry(2.3, 7.6, 5, 1); g.translate(0, 2.2 + 3.8, 0); }
  else if (variant === 'broad') { g = new THREE.SphereGeometry(1, 6, 3); g.scale(3.7, 2.1, 3.7); g.translate(0, 4.3, 0); }
  else { g = new THREE.SphereGeometry(1, 5, 3); g.scale(2.8, 2.7, 2.8); g.translate(0, 4.9, 0); }
  const hi = new THREE.Color(tops[0]), lo = new THREE.Color(tops[1]);
  paint(g, (x, y, z, c) => lerpC(lo, hi, smoothstep(1.5, 8.5, y), c).multiplyScalar(0.8));
  return clean(g);
}

const lerpC = (a, b, t, out) => out.copy(a).lerp(b, t);

/** Árvore fofa: tronco + copa de blobs (3 variações) */
export function makeTreeGeometries(variant = 'puffy', { low = false } = {}) {
  const rnd = mulberry32(variant.length * 31 + 7);
  const trunk = [], canopy = [];
  const barkLo = new THREE.Color('#5a3b24'), barkHi = new THREE.Color('#9a6b42');
  const addTrunk = (r0, r1, h, bend = 0.1, seg = 7) => {
    const g = low ? new THREE.CylinderGeometry(r1, r0, h, 4, 1, false) : new THREE.CylinderGeometry(r1, r0, h, Math.min(seg, 6), 3, false);
    g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = y / h;
      p.setX(i, p.getX(i) * (1 + 0.9 * Math.pow(1 - t, 6)) + Math.sin(t * 3.1) * bend * h * 0.1);
      p.setZ(i, p.getZ(i) * (1 + 0.9 * Math.pow(1 - t, 6)) + Math.cos(t * 2.3) * bend * h * 0.06);
    }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * h / 2);
    paint(g, (x, y, z, c) => lerpC(barkLo, barkHi, 0.35 + 0.55 * smoothstep(0, h, y), c).multiplyScalar(0.82 + 0.3 * Math.abs(Math.sin(Math.atan2(z, x) * 3 + 0.4))));
    g.computeVertexNormals();
    trunk.push(clean(g));
  };
  const blob = (cx, cy, cz, r, top, bot, squash = 0.82, seg = 10) => {
    const g = low ? new THREE.SphereGeometry(r, 5, 3) : new THREE.SphereGeometry(r, Math.max(7, seg - 2), 5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + (fbm(x * 1.7 + cx * 3, z * 1.7 + cy * 3 + y * 1.3, 2, 33) - 0.5) * 0.45;
      p.setXYZ(i, x * n, y * n * squash, z * n);
    }
    g.translate(cx, cy, cz);
    const tc = new THREE.Color(top), bc = new THREE.Color(bot);
    paint(g, (x, y, z, c) => {
      const t = smoothstep(cy - r * squash, cy + r * squash, y);
      lerpC(bc, tc, t, c);
      // AO pintada: mais escuro perto do eixo do tronco
      const ao = smoothstep(0.0, 2.6, Math.hypot(x, z) + (y - 3) * 0.12);
      c.multiplyScalar(0.62 + 0.42 * ao);
    });
    g.computeVertexNormals();
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 1.6);
    canopy.push(clean(g));
  };
  if (variant === 'puffy') {
    addTrunk(0.3, 0.14, 3.6, 0.9);
    blob(0, 5.0, 0, 2.15, '#c4e05e', '#3f8a38');
    blob(1.4, 4.2, 0.5, 1.45, '#b4d84f', '#357f34');
    blob(-1.35, 4.4, -0.55, 1.55, '#bcdc55', '#3b8434');
    blob(0.3, 6.2, 0.1, 1.35, '#d6ea6c', '#4a9a3a');
    blob(-0.5, 3.7, 1.3, 1.2, '#a7d04a', '#2f7a30');
    blob(0.6, 3.9, -1.4, 1.2, '#a2cd47', '#2f7a30');
  } else if (variant === 'broad') {
    addTrunk(0.38, 0.16, 3.0, 1.2);
    blob(0, 4.3, 0, 2.7, '#d9e86a', '#4f9a3a', 0.55, 11);
    blob(2.2, 3.7, 0.4, 1.8, '#c9df5c', '#3f8a34', 0.6);
    blob(-2.1, 3.8, -0.7, 1.9, '#cce05e', '#438c35', 0.6);
    blob(0.4, 5.0, 0.2, 1.7, '#e6f07a', '#5aa63e', 0.6);
    blob(-0.3, 3.5, 2.0, 1.5, '#b8d754', '#37832f', 0.6);
  } else if (variant === 'autumn') {
    addTrunk(0.3, 0.14, 3.4, 0.8);
    blob(0, 4.8, 0, 2.1, '#ffd25a', '#c8651f');
    blob(1.3, 4.0, 0.5, 1.45, '#ffbf45', '#b4551c');
    blob(-1.3, 4.2, -0.5, 1.5, '#ffc84f', '#bf5c1f');
    blob(0.2, 6.0, 0.1, 1.3, '#ffe27a', '#d97a28');
    blob(-0.4, 3.6, 1.2, 1.15, '#f4a93a', '#a94a1a');
  } else { // pine
    addTrunk(0.28, 0.12, 4.0, 0.2, 6);
    const tops = ['#7fc96a', '#8fd372', '#9ddb7c', '#aee38a', '#c4ee9e'];
    for (let i = 0; i < 5; i++) {
      const r = 2.3 - i * 0.38, h = 2.2 - i * 0.12, y = 2.2 + i * 1.35;
      const g = low ? new THREE.ConeGeometry(r, h, 5, 1) : new THREE.ConeGeometry(r, h, 8, 2);
      g.translate(0, y + h / 2, 0);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), z = p.getZ(k), yy = p.getY(k);
        const a = Math.atan2(z, x); const rad = Math.hypot(x, z);
        const wob = 1 + Math.sin(a * 5 + i * 2) * 0.12 * (rad / r);
        p.setXYZ(k, x * wob, yy - Math.pow(rad / r, 3) * 0.35, z * wob);
      }
      const top = new THREE.Color(tops[i]), bot = new THREE.Color('#1f6a4a');
      paint(g, (x, yy, z, c) => { lerpC(bot, top, smoothstep(y - 0.4, y + h, yy), c); c.multiplyScalar(0.7 + 0.35 * smoothstep(0, 2.0, Math.hypot(x, z))); });
      g.computeVertexNormals();
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2, uv.getY(k) * 1.4);
      canopy.push(clean(g));
    }
  }
  return { trunk: mergeGeometries(trunk), canopy: mergeGeometries(canopy) };
}

/** Tufo de grama (lâminas arqueadas) */
export function makeGrassGeometry(blades = 7) {
  const rnd = mulberry32(3);
  const parts = [];
  for (let b = 0; b < blades; b++) {
    const h = 0.55 + rnd() * 0.55, w = 0.085 + rnd() * 0.05, a = rnd() * 6.28, r = rnd() * 0.12, lean = 0.12 + rnd() * 0.3;
    const g = new THREE.BufferGeometry();
    const v = [-w, 0, 0, w, 0, 0, -w * 0.7, h * 0.5, lean * 0.4 * h, w * 0.7, h * 0.5, lean * 0.4 * h, 0, h, lean * h];
    const idx = [0, 1, 2, 1, 3, 2, 2, 3, 4];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);   // normais para cima: iluminação suave do solo
    const cols = [0.55, 0.62, 0.45, 0.5, 0.35];
    const bottom = new THREE.Color('#2f6f2a'), top = new THREE.Color('#d8e86a');
    const colArr = [];
    [0, 0, 0.5, 0.5, 1].forEach(t => { const c = bottom.clone().lerp(top, t); colArr.push(c.r, c.g, c.b); });
    g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(10), 2));
    g.rotateY(a); g.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    parts.push(g.toNonIndexed());
  }
  return mergeGeometries(parts);
}

export function makeFernGeometry() {
  const parts = [];
  const lo = new THREE.Color('#2e6f33'), hi = new THREE.Color('#9acb56');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, len = 0.9 + (i % 3) * 0.2;
    const g = new THREE.PlaneGeometry(0.34, len, 1, 4);
    const p = g.attributes.position; const col = [];
    for (let k = 0; k < p.count; k++) {
      const y = Math.max(0, p.getY(k) + len / 2); const t = Math.min(1, y / len);
      p.setZ(k, 0);
      p.setX(k, p.getX(k) * (1 - t * 0.85) * (1 + Math.sin(t * 20) * 0.1));
      p.setY(k, y);
      const c = lo.clone().lerp(hi, t); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.rotateX(-1.0 - (i % 3) * 0.1);
    g.rotateY(a);
    g.translate(0, 0.05, 0);
    parts.push(clean(g));
  }
  const m = mergeGeometries(parts);
  m.computeVertexNormals();
  const n = m.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return m;
}

export function makeFlowerGeometry() {
  const stem = new THREE.CylinderGeometry(0.012, 0.012, 0.34, 4); stem.translate(0, 0.17, 0);
  paint(stem, (x, y, z, c) => c.set('#4d8f34'));
  const parts = [clean(stem)];
  const head = new THREE.SphereGeometry(0.085, 6, 4); head.scale(1, 0.55, 1); head.translate(0, 0.36, 0);
  paint(head, (x, y, z, c) => c.set('#ffffff').multiplyScalar(0.9 + (y - 0.3) * 1.2));
  parts.push(clean(head));
  const mid = new THREE.SphereGeometry(0.035, 5, 4); mid.translate(0, 0.4, 0);
  paint(mid, (x, y, z, c) => c.set('#ffcc33'));
  parts.push(clean(mid));
  return mergeGeometries(parts);
}

export function makeRockSet() {
  return [1, 2, 3].map(seed => paint(clean(rockGeometry(seed * 5, 1)), (x, y, z, c) => {
    c.set('#b6a58f').lerp(new THREE.Color('#ece0c5'), smoothstep(0, 0.8, y) * 0.7).multiplyScalar(0.75 + 0.35 * Math.abs(Math.sin(x * 3 + z * 2)));
    // musgo no topo
    if (y > 0.3) c.lerp(new THREE.Color('#78a04a'), smoothstep(0.3, 0.7, y) * 0.55);
  }));
}

export { worldMaterials };
