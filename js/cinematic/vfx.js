// VFX kit (art bible §1.6): particles, ribbons, comets, shockwave, rain, bolts, god rays, wisps, gulls, motes, flames.
import * as THREE from 'three';
import { P } from './palette.js?v=d39fd54fb3';
import { SPR } from './textures.js?v=d39fd54fb3';
import { clamp, lerp, rng, noise1, track, smoothstep, EASE, v3 } from './util.js?v=d39fd54fb3';

const PV = `attribute vec3 aColor; attribute float aSize; attribute float aAlpha; uniform float uK; varying vec3 vC; varying float vA;
void main(){ vC=aColor; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=max(0.0,aSize*uK/max(0.1,-mv.z)); }`;
const PF = `uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ vec4 t=texture2D(uTex,gl_PointCoord); gl_FragColor=vec4(vC*t.rgb, t.a*vA); if(gl_FragColor.a<0.003) discard; }`;

export class Particles {
  constructor(parent, max, tex = 'glow', additive = true) {
    this.max = max; this.n = 0; this.next = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max); this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.a0 = new Float32Array(max);
    this.c0 = new Float32Array(max * 3); this.c1 = new Float32Array(max * 3); this.grav = new Float32Array(max); this.drag = new Float32Array(max);
    const g = this.geo = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.uK = { value: 800 };
    this.mat = track(new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { uTex: { value: SPR(tex) }, uK: this.uK }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5; parent.add(this.points);
    this.life.fill(0);
  }
  emit(o) {
    const i = this.next; this.next = (this.next + 1) % this.max; const p = o.pos, v = o.vel || [0, 0, 0];
    this.pos[i * 3] = p.x ?? p[0]; this.pos[i * 3 + 1] = p.y ?? p[1]; this.pos[i * 3 + 2] = p.z ?? p[2];
    this.vel[i * 3] = v.x ?? v[0]; this.vel[i * 3 + 1] = v.y ?? v[1]; this.vel[i * 3 + 2] = v.z ?? v[2];
    this.life[i] = this.maxLife[i] = o.life || 1; this.s0[i] = o.size0 ?? 0.2; this.s1[i] = o.size1 ?? 0; this.a0[i] = o.alpha ?? 1; this.grav[i] = o.gravity || 0; this.drag[i] = o.drag || 0;
    const a = new THREE.Color(o.c0 || '#ffffff'), b = new THREE.Color(o.c1 || o.c0 || '#ffffff');
    this.c0[i * 3] = a.r; this.c0[i * 3 + 1] = a.g; this.c0[i * 3 + 2] = a.b; this.c1[i * 3] = b.r; this.c1[i * 3 + 1] = b.g; this.c1[i * 3 + 2] = b.b;
    this.alpha[i] = o.alpha ?? 1; this.size[i] = this.s0[i];
  }
  update(dt, k) {
    this.uK.value = k;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt; const t = 1 - this.life[i] / this.maxLife[i];
      if (this.life[i] <= 0) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      const d = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - this.grav[i] * dt; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] = lerp(this.s0[i], this.s1[i], t); this.alpha[i] = this.a0[i] * Math.min(1, t * 8) * (1 - t * t);
      for (let c = 0; c < 3; c++) this.col[i * 3 + c] = lerp(this.c0[i * 3 + c], this.c1[i * 3 + c], t);
    }
    const g = this.geo.attributes; g.position.needsUpdate = g.aColor.needsUpdate = g.aSize.needsUpdate = g.aAlpha.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.alpha.fill(0); }
}

// camera-facing triangle-strip ribbon
export class Ribbon {
  constructor(parent, n, opts = {}) {
    this.n = n; this.pts = []; const pos = new Float32Array(n * 2 * 3), col = new Float32Array(n * 2 * 3), idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = this.geo = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mat = track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; parent.add(this.mesh);
    this.width = opts.width || 0.3; this.cA = new THREE.Color(opts.c0 || '#3fa9ff'); this.cB = new THREE.Color(opts.c1 || '#2f55a4'); this.fade = 1;
  }
  setPoints(points, camPos, fade = 1) { // points[0] = head
    const n = Math.min(this.n, points.length); const pos = this.geo.attributes.position.array, col = this.geo.attributes.color.array;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < this.n; i++) {
      const p = points[Math.min(i, n - 1)]; const k = i / (this.n - 1);
      a.copy(points[Math.max(0, Math.min(i, n - 1) - 1)]); b.copy(points[Math.min(n - 1, Math.min(i, n - 1) + 1)]); t.subVectors(b, a); if (t.lengthSq() < 1e-8) t.set(0, 1, 0); t.normalize();
      s.crossVectors(t, b.copy(p).sub(camPos).normalize()); if (s.lengthSq() < 1e-8) s.set(1, 0, 0); s.normalize();
      const w = this.width * (1 - k) * (i >= n ? 0 : 1) * (this.widthFn ? this.widthFn(k) : 1);
      pos.set([p.x + s.x * w, p.y + s.y * w, p.z + s.z * w, p.x - s.x * w, p.y - s.y * w, p.z - s.z * w], i * 6);
      c.copy(this.cA).lerp(this.cB, k).multiplyScalar(Math.pow(1 - k, 1.4) * fade * (i >= n ? 0 : 1)); col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
  dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); }
}

export function spriteOf(kind, color, size, opacity = 1, additive = true) {
  const m = track(new THREE.SpriteMaterial({ map: SPR(kind), color, transparent: true, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, fog: false }));
  const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.renderOrder = 6; return s;
}

export class VFX {
  constructor(scene, ctx) {
    this.scene = scene; this.ctx = ctx; this.root = new THREE.Group(); this.root.name = 'vfx'; scene.add(this.root);
    this.glow = new Particles(this.root, 3200, 'glow'); this.star = new Particles(this.root, 700, 'star'); this.dust = new Particles(this.root, 900, 'dot'); this.smoke = new Particles(this.root, 500, 'cloud', false);
    this.temps = []; this.comets = []; this.rings = []; this.motes = []; this.rays = []; this.cloudLayer = null; this.rain = null; this.bolts = []; this.flames = []; this.wisps = []; this.gulls = null; this.t = 0; this.k = 800; this.ring_tex = SPR('ring');
  }
  setView(heightPx, fov) { this.k = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2)); }
  temp(obj) { this.temps.push(obj); return obj; }
  // ----- bursts -----
  sparkleBurst(pos, n = 80, c0 = P.heartPointHot, c1 = P.gold, beam = true) {
    const r = rng((Math.random() * 1e6) | 0); pos = v3(pos);
    for (let i = 0; i < n; i++) { const d = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize().multiplyScalar(r.range(1.5, 3)); this.star.emit({ pos, vel: d, life: 0.9 + r() * 0.4, size0: 0.25, size1: 0, c0, c1, drag: 2 }); }
    if (beam) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 6), new THREE.MeshBasicMaterial({ map: SPR('streak'), color: c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.position.copy(pos).y += 3; this.root.add(b); b.userData.life = 0.8; b.userData.max = 0.8; b.userData.billboard = true; this.temp(b); }
    const g = spriteOf('glow', c0, 3, 0.9); g.position.copy(pos); g.userData = { life: 0.5, max: 0.5, grow: 2 }; this.root.add(g); this.temp(g);
  }
  sparks(pos, n = 40, dir = [0, 1, 0], cone = 0.5) { const r = rng((Math.random() * 1e6) | 0); pos = v3(pos); const d0 = v3(dir).normalize(); for (let i = 0; i < n; i++) { const d = d0.clone().add(new THREE.Vector3(r.range(-cone, cone), r.range(-cone, cone) * 0.5, r.range(-cone, cone))).normalize().multiplyScalar(r.range(3, 6)); this.glow.emit({ pos, vel: d, life: 0.6, size0: 0.12, size1: 0.02, c0: '#ffd27a', c1: '#ff5a2a', gravity: 9.8, drag: 0.5 }); } }
  puff(pos, n = 10, color = '#d8cdb8', size = 0.7, up = 0.5) { const r = rng((Math.random() * 1e6) | 0); pos = v3(pos); for (let i = 0; i < n; i++) this.smoke.emit({ pos, vel: [r.range(-0.4, 0.4), r.range(0.1, up), r.range(-0.4, 0.4)], life: r.range(1.0, 1.8), size0: size * 0.5, size1: size * 1.6, c0: color, c1: color, alpha: 0.45, drag: 1 }); }
  drips(pos, n = 20, color = '#9fc0ff') { const r = rng(5); pos = v3(pos); for (let i = 0; i < n; i++) this.glow.emit({ pos: pos.clone().add(new THREE.Vector3(r.range(-0.3, 0.3), r.range(-0.2, 0.2), r.range(-0.3, 0.3))), vel: [0, -1, 0], life: r.range(0.5, 1.2), size0: 0.05, size1: 0.03, c0: color, gravity: 9, alpha: 0.9 }); }
  flare(pos, color = '#c8f0ff', size = 12, secs = 0.3) { const g = spriteOf('glow', color, size, 1); g.position.copy(v3(pos)); g.userData = { life: secs, max: secs }; this.root.add(g); this.temp(g); }
  ring(pos, color = P.heartPointHot, r1 = 10, secs = 1.0, flat = false) { const g = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); g.position.copy(v3(pos)); if (flat) g.rotation.x = -Math.PI / 2; g.userData = { life: secs, max: secs, r1, ring: true, billboard: !flat }; this.root.add(g); this.temp(g); }
  shockwave(pos, color = P.heartPointHot, r1 = 40, secs = 1.2) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = Math.PI / 2; m.position.copy(v3(pos)); m.userData = { life: secs, max: secs, r1, wave: true }; this.root.add(m); this.temp(m); const m2 = m.clone(); m2.material = m.material.clone(); m2.rotation.set(0.3, 0, 0.2); m2.userData = { life: secs * 0.9, max: secs * 0.9, r1: r1 * 0.9, wave: true }; this.root.add(m2); this.temp(m2); }
  // ----- comets -----
  comet(from, to, flight, delay, opts = {}) {
    const rib = new Ribbon(this.root, 40, { width: opts.width ?? 0.6, c0: opts.c0 || P.heartPoint, c1: opts.c1 || '#2f55a4' });
    const head = spriteOf('glow', opts.head || P.heartPointHot, opts.size ?? 3, 1); this.root.add(head);
    const A = v3(from), B = v3(to); const apex = A.clone().lerp(B, 0.5); apex.y += opts.apex ?? 60;
    const c = { A, B, apex, flight, delay, t: -delay, hist: [], rib, head, done: false, onImpact: opts.onImpact, light: null, opts };
    this.comets.push(c); return c;
  }
  _cometPos(c, k) { const a = c.A, b = c.B, h = c.apex; const u = 1 - k; return new THREE.Vector3(u * u * a.x + 2 * u * k * h.x + k * k * b.x, u * u * a.y + 2 * u * k * h.y + k * k * b.y, u * u * a.z + 2 * u * k * h.z + k * k * b.z); }
  // ----- ambient fields -----
  moteField(center, radius, n, color = P.heartPointHot, size = 0.06, speed = 0.15) {
    const r = rng(77); const g = track(new THREE.BufferGeometry()); const pos = new Float32Array(n * 3), ph = [];
    for (let i = 0; i < n; i++) { const d = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize().multiplyScalar(radius * Math.cbrt(r())); pos.set([d.x, d.y, d.z], i * 3); ph.push(r() * 6.28); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = track(new THREE.PointsMaterial({ color, size, map: SPR('dot'), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false }));
    const pts = new THREE.Points(g, m); pts.position.copy(v3(center)); pts.frustumCulled = false; pts.renderOrder = 5; this.root.add(pts);
    const f = { pts, base: pos.slice(), ph, speed, update: (dt, t) => { const a = pts.geometry.attributes.position.array; for (let i = 0; i < n; i++) { a[i * 3] = f.base[i * 3] + Math.sin(t * speed * 2 + ph[i]) * 0.3 * radius * 0.2; a[i * 3 + 1] = f.base[i * 3 + 1] + Math.sin(t * speed * 1.7 + ph[i] * 1.3) * 0.3 * radius * 0.2 + ((t * speed * 0.3) % 1) * 0; a[i * 3 + 2] = f.base[i * 3 + 2] + Math.cos(t * speed * 1.4 + ph[i]) * 0.3 * radius * 0.2; } pts.geometry.attributes.position.needsUpdate = true; } };
    this.motes.push(f); this.temp(pts); return f;
  }
  godRays(origin, dir, count, color, opts = {}) {
    const rays = []; const len = opts.length || 12; const r = rng(opts.seed || 9); const g = new THREE.Group(); const d = v3(dir).normalize(); // d points from light source toward the ground
    for (let i = 0; i < count; i++) {
      const geo = new THREE.PlaneGeometry(1, 1, 1, 1); const p = geo.attributes.position; // taper: top narrow, bottom wide
      const w0 = (opts.w0 ?? 0.6) , w1 = (opts.w1 ?? 2.5); for (let v = 0; v < p.count; v++) { const top = p.getY(v) > 0; p.setX(v, p.getX(v) * (top ? w0 : w1)); p.setY(v, p.getY(v) * len); }
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: SPR('ray'), color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.userData = { a: opts.alpha ?? (0.10 + r() * 0.06), ph: r() * 6 }; const off = new THREE.Vector3(r.range(-1, 1), 0, r.range(-1, 1)).multiplyScalar(opts.spread ?? 3);
      m.position.copy(off).addScaledVector(d, -len / 2 * 0); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); m.quaternion.copy(q); m.position.addScaledVector(d, len / 2); m.renderOrder = 3; g.add(m); rays.push(m);
    }
    g.position.copy(v3(origin)); this.root.add(g); const obj = { g, rays, update: (dt, t, cam) => { for (const m of rays) { const dist = cam.distanceTo(m.getWorldPosition(new THREE.Vector3())); const near = smoothstep(1.0, 3.0, dist); m.material.opacity = m.userData.a * (0.8 + 0.2 * Math.sin(t * 0.3 + m.userData.ph)) * near * (obj.k ?? 1); } } };
    this.rays.push(obj); this.temp(g); return obj;
  }
  clouds(count, y, size, color = '#ffffff', area = 220, opacity = 0.9) {
    const g = new THREE.Group(); const r = rng(3); const sprites = [];
    for (let i = 0; i < count; i++) { const s = spriteOf('cloud', color, size * r.range(0.8, 1.6), opacity * r.range(0.5, 1), false); s.material.fog = true; s.position.set(r.range(-area, area), y + r.range(-6, 6), r.range(-area, area)); s.scale.y *= 0.55; s.userData.v = r.range(0.5, 2); s.renderOrder = 2; g.add(s); sprites.push(s); }
    this.root.add(g); const o = { g, sprites, update: dt => { for (const s of sprites) { s.position.x += s.userData.v * dt * (o.speed ?? 1); if (s.position.x > area) s.position.x = -area; } } }; this.cloudLayer = o; this.temp(g); return o;
  }
  rainOn(count = 3000, camera, opts = {}) {
    if (this.rain) this.rainOff(); const n = count; const g = track(new THREE.BufferGeometry()); const pos = new Float32Array(n * 6); const r = rng(21); const off = [];
    for (let i = 0; i < n; i++) off.push([r.range(-15, 15), r.range(0, 20), r.range(-15, 15)]);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const m = track(new THREE.LineBasicMaterial({ color: P.rain, transparent: true, opacity: opts.alpha ?? 0.35, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    const ls = new THREE.LineSegments(g, m); ls.frustumCulled = false; ls.renderOrder = 7; this.root.add(ls);
    this.rain = { ls, off, n, speed: opts.speed ?? 22, slant: 12 * Math.PI / 180, cam: camera, t: 0 }; this.temp(ls);
  }
  rainOff() { if (this.rain) { this.root.remove(this.rain.ls); this.rain.ls.geometry.dispose(); this.rain.ls.material.dispose(); this.rain = null; } }
  bolt(from, to, secs = 0.14) {
    const pts = [v3(from)]; const A = v3(from), B = v3(to); let segs = [[A, B]]; let disp = 6;
    for (let lvl = 0; lvl < 4; lvl++) { const nx = []; for (const [a, b] of segs) { const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3((Math.random() - 0.5) * disp, 0, (Math.random() - 0.5) * disp)); nx.push([a, mid], [mid, b]); } segs = nx; disp *= 0.5; }
    const arr = []; for (const [a, b] of segs) arr.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', fog: false, transparent: true })); l.userData = { life: secs, max: secs, bolt: true };
    // halo
    const h = spriteOf('glow', P.rain, 40, 0.8); h.position.copy(A); l.add(h); l.frustumCulled = false; this.root.add(l); this.temp(l);
  }
  fogWisps(n, center, area = 40, color = '#cfd6e6', alpha = 0.12, size = 8) { const g = new THREE.Group(); const r = rng(8); for (let i = 0; i < n; i++) { const s = spriteOf('cloud', color, size * r.range(0.8, 1.4), alpha, false); s.position.set(center[0] + r.range(-area, area), center[1] + r.range(0.5, 2), center[2] + r.range(-area, area)); s.userData.v = r.range(-0.2, 0.2); s.userData.vz = r.range(-0.1, 0.1); s.renderOrder = 2; g.add(s); } this.root.add(g); this.temp(g); this.wisps.push(g); return g; }
  flame(pos, scale = 1, withHalo = true) {
    const s = spriteOf('flame', '#ffd890', 0.16 * scale, 1); s.position.copy(v3(pos)); this.root.add(s); const h = withHalo ? spriteOf('glow', P.lantern, 0.7 * scale, 0.35) : null; if (h) { h.position.copy(s.position); this.root.add(h); }
    const f = { s, h, scale, seed: Math.random() * 10, on: true }; this.flames.push(f); this.temp(s); if (h) this.temp(h); return f;
  }
  gullFlock(center, n = 6, radius = 15, y = 28) {
    const g = new THREE.Group(); const r = rng(33); const geo = track(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, 0, -0.3, 0, 0, 0.2, 1, 0, 0, 0, 0, -0.3, 0, 0, 0.2], 3)); geo.computeVertexNormals();
    const mat = track(new THREE.MeshBasicMaterial({ color: '#f4efe2', side: THREE.DoubleSide, fog: false })); const birds = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(0.9); g.add(m); birds.push({ m, a: r() * 6.28, rr: radius * r.range(0.6, 1.2), y: y + r.range(-4, 6), sp: r.range(0.18, 0.3), ph: r() * 6 }); }
    g.position.copy(v3(center)); this.root.add(g); this.gulls = { g, birds }; this.temp(g); return this.gulls;
  }
  swirl(centerY = 1.9, parent) { // magic swirl: 3 ribbon helices + points
    const ribs = []; for (let i = 0; i < 3; i++) { const rb = new Ribbon(parent || this.root, 60, { width: 0.18, c0: P.heartCore, c1: P.eclSick }); rb.widthFn = k => Math.sin(Math.min(1, k * 8) * 1.57) ; ribs.push(rb); }
    const sw = { ribs, intensity: 0, ang: 0, y: centerY, update: (dt, camPos, parentPos) => { if (sw.intensity <= 0.001) { ribs.forEach(r => r.mesh.visible = false); return; } sw.ang += dt * 1.5 * (1 + 2 * sw.intensity);
      ribs.forEach((rb, i) => { rb.mesh.visible = true; const pts = []; for (let j = 0; j < 60; j++) { const k = j / 59; const a = sw.ang + i * 2.094 + k * 12; const rad = lerp(1.2, 2.6, k) * (0.4 + 0.6 * sw.intensity); const y = sw.y - 1.4 + k * 2.8 * 1.0; pts.push(new THREE.Vector3(parentPos.x + Math.cos(a) * rad, parentPos.y + y, parentPos.z + Math.sin(a) * rad)); } rb.setPoints(pts, camPos, sw.intensity); });
      if (Math.random() < 0.9) for (let q = 0; q < 6 * sw.intensity; q++) { const i = (Math.random() * 3) | 0, k = Math.random(); const a = sw.ang + i * 2.094 + k * 12; const rad = lerp(1.2, 2.6, k) * (0.4 + 0.6 * sw.intensity) + (Math.random() - 0.5) * 0.3; this.glow.emit({ pos: [parentPos.x + Math.cos(a) * rad, parentPos.y + sw.y - 1.4 + k * 2.8, parentPos.z + Math.sin(a) * rad], vel: [0, 0.2, 0], life: 0.8, size0: 0.1, size1: 0, c0: P.heartCoreHot, c1: P.eclSick, alpha: 0.9 }); } } };
    this.swirlObj = sw; return sw;
  }
  // ----- per frame -----
  update(dt, camera, simDt = dt) {
    this.t += simDt; const t = this.t; this.setView(this.viewH || 720, camera.fov);
    this.glow.update(simDt, this.k); this.star.update(simDt, this.k); this.dust.update(simDt, this.k); this.smoke.update(simDt, this.k);
    // temps
    for (let i = this.temps.length - 1; i >= 0; i--) { const o = this.temps[i], u = o.userData; if (u && u.max) { u.life -= simDt; const k = 1 - clamp(u.life / u.max); const mat = o.material;
        if (u.ring) { o.scale.setScalar(Math.max(0.01, u.r1 * EASE.easeOutCubic(k))); mat.opacity = 1 - k; if (u.billboard) o.quaternion.copy(camera.quaternion); }
        else if (u.wave) { o.scale.setScalar(Math.max(0.01, u.r1 * EASE.easeOutCubic(k))); mat.opacity = 1 - k; }
        else if (u.bolt) { mat.opacity = u.life > u.max * 0.55 ? 1 : (u.life > u.max * 0.4 ? 0.1 : (u.life > u.max * 0.25 ? 0.9 : 0.3)); if (o.children[0]) o.children[0].material.opacity = mat.opacity * 0.8; }
        else { if (mat) mat.opacity = (o.isSprite ? 1 : 0.5) * (1 - k) * (u.billboard ? 1 : 1); if (u.grow) o.scale.multiplyScalar(1 + u.grow * simDt); if (u.billboard) o.quaternion.copy(camera.quaternion); }
        if (u.life <= 0) { o.parent && o.parent.remove(o); if (o.geometry && !o.isSprite) o.geometry.dispose(); if (mat && mat.dispose) mat.dispose(); this.temps.splice(i, 1); } } }
    // comets
    for (const c of this.comets) {
      c.t += simDt; if (c.t < 0) { c.head.visible = false; c.rib.mesh.visible = false; continue; }
      const k = clamp(c.t / c.flight);
      if (!c.done) { const p = this._cometPos(c, k); c.hist.unshift(p); if (c.hist.length > 40) c.hist.pop(); c.head.position.copy(p); c.head.visible = true; c.rib.mesh.visible = true;
        if (c.opts.onStep) c.opts.onStep(p, k, c);
        if (k >= 1) { c.done = true; this.flare(c.B, '#c8f0ff', 12, 0.3); this.ring(c.B, '#c8f0ff', 10, 0.8, true); this.sparkleBurst(c.B, 40, P.heartPointHot, P.heartPoint, false); if (c.onImpact) c.onImpact(c); c.head.visible = false; c.fadeT = 0; } }
      else { c.fadeT += simDt; c.hist.pop(); if (c.hist.length < 2) c.rib.mesh.visible = false; }
      if (c.rib.mesh.visible && c.hist.length > 1) c.rib.setPoints(c.hist, camera.position, c.done ? 1 - c.fadeT : 1);
      if (c.light) c.light.position.copy(c.hist[0] || c.A);
    }
    // rain
    if (this.rain) { const r = this.rain, cp = r.cam.position; const a = r.ls.geometry.attributes.position.array; const sl = Math.sin(r.slant), cs = Math.cos(r.slant);
      for (let i = 0; i < r.n; i++) { const o = r.off[i]; o[1] -= r.speed * simDt; if (o[1] < 0) o[1] += 20; const x = cp.x + ((o[0] + 15 + (cp.x % 30) * -1) % 30 + 30) % 30 - 15, z = cp.z + ((o[2] + 15 + (cp.z % 30) * -1) % 30 + 30) % 30 - 15; const y = cp.y - 8 + o[1]; a[i * 6] = x; a[i * 6 + 1] = y; a[i * 6 + 2] = z; a[i * 6 + 3] = x + sl * 0.9; a[i * 6 + 4] = y + cs * 0.9; a[i * 6 + 5] = z; }
      r.ls.geometry.attributes.position.needsUpdate = true; }
    for (const m of this.motes) m.update(simDt, t);
    for (const r of this.rays) r.update(simDt, t, camera.position);
    if (this.cloudLayer) this.cloudLayer.update(simDt);
    for (const f of this.flames) { const fl = 1 + 0.12 * noise1(t * 10 + f.seed); f.s.scale.set(0.14 * f.scale * (f.on ? 1 : 0.0001), 0.2 * f.scale * fl * (f.on ? 1 : 0.0001), 1); if (f.h) { f.h.material.opacity = f.on ? 0.3 + 0.08 * noise1(t * 7 + f.seed) : 0; } }
    for (const w of this.wisps) w.children.forEach(s => { s.position.x += s.userData.v * simDt; s.position.z += s.userData.vz * simDt; });
    if (this.gulls) for (const b of this.gulls.birds) { b.a += b.sp * simDt; b.m.position.set(Math.cos(b.a) * b.rr, b.y + Math.sin(t + b.ph) * 0.8, Math.sin(b.a) * b.rr); b.m.rotation.set(0, -b.a, Math.sin(t * 6 + b.ph) * 0.45); b.m.rotateY(Math.PI / 2); }
    if (this.swirlObj) { this.swirlObj.update(simDt, camera.position, this.swirlParentPos || new THREE.Vector3()); }
  }
  // remove everything shot-local
  reset() {
    for (const o of this.temps) { o.parent && o.parent.remove(o); o.traverse && o.traverse(x => { if (x.geometry && !x.isSprite) x.geometry.dispose(); if (x.material && x.material.dispose) x.material.dispose(); }); }
    this.temps = []; for (const c of this.comets) { c.rib.dispose(); c.rib.geo.dispose(); c.rib.mat.dispose(); this.root.remove(c.head); c.head.material.dispose(); } this.comets = [];
    this.motes = []; this.rays = []; this.cloudLayer = null; this.flames = []; this.wisps = []; this.gulls = null; this.rainOff(); [this.glow, this.star, this.dust, this.smoke].forEach(p => p.clear());
    if (this.swirlObj) { this.swirlObj.ribs.forEach(r => { r.mesh.parent && r.mesh.parent.remove(r.mesh); r.geo.dispose(); r.mat.dispose(); }); this.swirlObj = null; }
  }
  dispose() { this.reset(); this.root.parent && this.root.parent.remove(this.root); }
}
