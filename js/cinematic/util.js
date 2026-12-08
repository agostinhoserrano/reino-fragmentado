import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function rng(seed = 1) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}

// 1D value noise in [-1,1]
const _n = (() => { const r = rng(7); const a = []; for (let i = 0; i < 256; i++) a.push(r() * 2 - 1); return a; })();
export function noise1(t) { const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return lerp(_n[i & 255], _n[(i + 1) & 255], s); }
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => _n[(a * 31 + b * 17 + ((a ^ b) & 15) * 7) & 255];
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), sx), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), sx), sy);
}
export function fbm2(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise2(x * f, y * f); f *= 2; a *= 0.5; } return s; }

export const EASE = {
  linear: t => t,
  easeInSine: t => 1 - Math.cos(t * Math.PI / 2),
  easeOutSine: t => Math.sin(t * Math.PI / 2),
  easeInOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  easeInQuad: t => t * t,
  easeOutQuad: t => 1 - (1 - t) * (1 - t),
  easeInCubic: t => t * t * t,
  easeOutCubic: t => 1 - Math.pow(1 - t, 3),
  easeInOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutExpo: t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
};
export const ease = (name, t) => (EASE[name] || EASE.linear)(clamp(t));

export const v3 = a => (a && a.isVector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
export const col = hex => new THREE.Color(hex);
export function colLerp(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k); }

// ---------------- cleanup registry ----------------
const _reg = new Set();
export function track(o) { _reg.add(o); return o; }
export function disposeAll() {
  for (const o of _reg) { try { o.dispose && o.dispose(); } catch (e) { /* ignore */ } }
  _reg.clear();
}
export function disposeTree(root) {
  root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); } });
}

// ---------------- textures ----------------
export function canvasTex(size, painter, seed = 1, opts = {}) {
  const w = opts.w || size, h = opts.h || size;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  painter(ctx, w, rng(seed), h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return track(t);
}

// ---------------- geometry kit builder (merged, vertex-coloured) ----------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _nm = new THREE.Matrix3();
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  // geom: BufferGeometry; o: {p:[x,y,z], r:[rx,ry,rz] (rad), s:[sx,sy,sz]|n, c: color hex|Color, jitter, shade:[bottom,top] }
  add(geom, o = {}) {
    let g = geom.index ? geom.toNonIndexed() : geom.clone();
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0];
    const sc = o.s == null ? [1, 1, 1] : (typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s);
    _e.set(r[0], r[1], r[2], 'YXZ'); _q.setFromEuler(_e); _s.set(sc[0], sc[1], sc[2]); _p.set(p[0], p[1], p[2]);
    _m.compose(_p, _q, _s); _nm.getNormalMatrix(_m);
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
    const c = new THREE.Color(o.c == null ? '#cccccc' : o.c);
    const lo = o.shade ? o.shade[0] : 0.8, hi = o.shade ? o.shade[1] : 1.0;
    // vertical extents for shade gradient
    let y0 = Infinity, y1 = -Infinity; const tmp = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { tmp.fromBufferAttribute(pa, i).applyMatrix4(_m); if (tmp.y < y0) y0 = tmp.y; if (tmp.y > y1) y1 = tmp.y; }
    const hy = (y1 - y0) || 1;
    const jit = o.jitter || 0; const jr = jit ? rng((Math.abs(p[0] * 13 + p[1] * 7 + p[2] * 3) * 1000) | 0) : null;
    const shadow = new THREE.Color('#2a2140'), light = new THREE.Color('#ffe9b8');
    const nv = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) {
      tmp.fromBufferAttribute(pa, i).applyMatrix4(_m);
      nv.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize();
      this.pos.push(tmp.x, tmp.y, tmp.z); this.nor.push(nv.x, nv.y, nv.z);
      const k = (tmp.y - y0) / hy; let sh = lerp(lo, hi, k);
      const cc = c.clone();
      if (sh < 1) cc.lerp(shadow, (1 - sh) * 0.6).multiplyScalar(0.6 + 0.4 * sh); else cc.lerp(light, (sh - 1) * 0.6);
      if (o.tint) cc.lerp(new THREE.Color(o.tint), o.tintK || 0.2);
      if (jit) { const j = 1 + (jr() - 0.5) * jit; cc.multiplyScalar(j); }
      // top-facing light, bottom-facing dark (painted AO)
      cc.multiplyScalar(0.9 + 0.1 * nv.y);
      this.col.push(cc.r, cc.g, cc.b);
      // box-projected uv (metres * uvScale)
      const us = o.uv || 0;
      if (us) { const ax = Math.abs(nv.x), ay = Math.abs(nv.y), az = Math.abs(nv.z);
        if (ay >= ax && ay >= az) this.uv.push(tmp.x * us, tmp.z * us); else if (ax >= az) this.uv.push(tmp.z * us, tmp.y * us); else this.uv.push(tmp.x * us, tmp.y * us);
      } else if (ua) this.uv.push(ua.getX(i), ua.getY(i)); else this.uv.push(0, 0);
    }
    g.dispose();
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return track(g);
  }
  mesh(material, o = {}) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; return m; }
}

// primitive geometry cache (shared, never mutated)
const _gc = {};
function G(key, f) { return _gc[key] || (_gc[key] = track(f())); }
export const GEO = {
  box: () => G('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (seg = 10) => G('cyl' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg)),
  cylT: (rt, seg = 10) => G('cylT' + rt + '_' + seg, () => new THREE.CylinderGeometry(rt, 1, 1, seg)),
  cone: (seg = 8) => G('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg)),
  sph: (seg = 10) => G('sph' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(6, seg - 2))),
  ico: (d = 1) => G('ico' + d, () => new THREE.IcosahedronGeometry(1, d)),
  oct: () => G('oct', () => new THREE.OctahedronGeometry(1, 0)),
  tor: (tube = 0.1, seg = 14) => G('tor' + tube + '_' + seg, () => new THREE.TorusGeometry(1, tube, 6, seg)),
  plane: () => G('plane', () => new THREE.PlaneGeometry(1, 1)),
};

// materials (cached by key)
const _mc = {};
export function mat(kind, color, opts = {}) {
  const key = kind + '|' + (color && color.uuid ? color.uuid : color) + '|' + JSON.stringify(opts, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (_mc[key]) return _mc[key];
  let m;
  if (kind === 'lambert') m = new THREE.MeshLambertMaterial({ color: color ?? '#ffffff', vertexColors: opts.vc !== false, map: opts.map || null, flatShading: false, side: opts.side || THREE.FrontSide, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
  else if (kind === 'std') m = new THREE.MeshStandardMaterial({ color: color ?? '#ffffff', roughness: opts.rough ?? 0.4, metalness: opts.metal ?? 0, vertexColors: !!opts.vc, map: opts.map || null, emissive: opts.emissive || '#000000', emissiveIntensity: opts.ei ?? 1, flatShading: !!opts.flat, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side || THREE.FrontSide });
  else if (kind === 'basic') m = new THREE.MeshBasicMaterial({ color: color ?? '#ffffff', vertexColors: !!opts.vc, map: opts.map || null, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side || THREE.FrontSide, blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: opts.depthWrite ?? !opts.additive, fog: opts.fog ?? true });
  m.userData.key = key; _mc[key] = track(m); return m;
}
export function clearMatCache() { for (const k in _mc) delete _mc[k]; for (const k in _gc) delete _gc[k]; }

export function catmull(keys, k) {
  const n = keys.length - 1; const x = clamp(k) * n; const i = Math.min(n - 1, Math.floor(x)); const f = x - i;
  const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(n, i + 2)];
  const out = new THREE.Vector3();
  const c = (a, b, c2, d, t) => 0.5 * ((2 * b) + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t);
  out.set(c(p0.x, p1.x, p2.x, p3.x, f), c(p0.y, p1.y, p2.y, p3.y, f), c(p0.z, p1.z, p2.z, p3.z, f));
  return out;
}

export function splitSentences(text) {
  const out = []; const re = /[^.!?…]+[.!?…]+["”»]?\s*|[^.!?…]+$/g; let m;
  while ((m = re.exec(text))) { const s = m[0].trim(); if (s) out.push(s); }
  return out.length ? out : [text];
}
export const estimateSeconds = t => t.trim().split(/\s+/).length / 2.6 + 1;
