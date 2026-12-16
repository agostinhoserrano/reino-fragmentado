// Malhas das ilhas flutuantes: topo (grade polar com a mesma função de altura da colisão), borda de rocha e ponta inferior em estratos,
// cascatas que caem das bordas, rochas flutuantes e o mar de nuvens. Uma chamada de desenho por ilha (corpo) + uma pelas cascatas.
import * as THREE from 'three';
import { mulberry32, fbm, smoothstep, lerp } from '../lib/noise.js?v=d39fd54fb3';
import { worldMaterials, timeUniform } from '../lib/materials.js?v=d39fd54fb3';
import { GeoBatch, M4 } from '../lib/builders.js?v=d39fd54fb3';
import { rockGeometry } from '../lib/builders.js?v=d39fd54fb3';
import { ISLANDS, CLOUD_SEA_Y, outline, rimPoint, islandHeight, islandColor, rockColor, qOf } from './island-shape.js?v=d39fd54fb3';

const S = 156, NR = 42, NU = 19;

export function buildIslandBody(def) {
  const rnd = mulberry32(def.seed * 7);
  const pos = [], col = [], uv = [], idx = [];
  const c = new THREE.Color();
  const D = def.depth;
  const hAt = (x, z) => { const h = islandHeight(def, x, z); return h === -Infinity ? def.y0 - 1.3 : h; };
  const slopeOf = (x, z) => { const e = 1.2; return Math.hypot(hAt(x + e, z) - hAt(x - e, z), hAt(x, z + e) - hAt(x, z - e)) / (2 * e); };
  // centro
  { const x = def.c[0], z = def.c[1], h = hAt(x, z); islandColor(def, x, z, h, 0, 0, c); pos.push(x, h, z); col.push(c.r, c.g, c.b); uv.push(x / 7, z / 7); }
  const ring = [];                                             // vértices (y de borda) por ângulo, para a rocha
  for (let k = 1; k <= NR; k++) {
    const t = k / NR, q = Math.min(0.9996, 1 - Math.pow(1 - t, 1.5));
    for (let j = 0; j < S; j++) {
      const a = j / S * Math.PI * 2, [x, z] = rimPoint(def, a, q), h = hAt(x, z);
      islandColor(def, x, z, h, q, slopeOf(x, z), c);
      pos.push(x, h, z); col.push(c.r, c.g, c.b); uv.push(x / 7, z / 7);
      if (k === NR) ring.push([x, h, z]);
    }
  }
  // borda e ponta: anéis que descem e se estreitam
  const depthAt = a => D * (0.82 + 0.55 * fbm(Math.cos(a) * 1.6 + def.seed, Math.sin(a) * 1.6, 3, def.seed + 1)) * (1 + 0.28 * Math.max(0, Math.sin(a * 4 + def.seed * 2)) ** 3);
  for (let m = 1; m < NU; m++) {
    const u = m / NU;
    for (let j = 0; j < S; j++) {
      const a = j / S * Math.PI * 2, base = ring[j], dep = depthAt(a);
      const wob = 1 + (fbm(Math.cos(a) * 2.6 + def.seed, Math.sin(a) * 2.6 + u * 3.5, 3, def.seed + 2) - 0.5) * 0.5 * Math.min(1, u * 3);
      const f = Math.pow(1 - Math.pow(u, 1.55), 0.62) * wob * (m === 1 ? 1.012 : 1);
      const [x, z] = rimPoint(def, a, Math.max(0.02, f));
      const y = base[1] - 1.3 - dep * Math.pow(u, 1.1) - (fbm(x * 0.15, z * 0.15 + u * 4, 2, def.seed + 3) - 0.5) * 5 * u;
      rockColor(def, x, y, z, u, c);
      pos.push(x, y, z); col.push(c.r, c.g, c.b); uv.push(j / S * 34, y / 8);
    }
  }
  // ponta
  const tip = pos.length / 3; { const y = def.y0 - D * 1.25; pos.push(def.c[0], y, def.c[1]); rockColor(def, def.c[0], y, def.c[1], 1, c); col.push(c.r, c.g, c.b); uv.push(0, y / 8); }
  // índices
  const vi = (k, j) => k === 0 ? 0 : 1 + (k - 1) * S + (j % S);       // k = 0 centro, 1..NR + (NU-1) anéis
  for (let j = 0; j < S; j++) idx.push(0, vi(1, j + 1), vi(1, j));
  for (let k = 1; k < NR + NU - 1; k++) for (let j = 0; j < S; j++) { const a = vi(k, j), b = vi(k, j + 1), cc = vi(k + 1, j), d = vi(k + 1, j + 1); idx.push(a, b, cc, b, d, cc); }
  const last = NR + NU - 1; for (let j = 0; j < S; j++) idx.push(vi(last, j), vi(last, j + 1), tip);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // orientação: a normal do topo deve apontar para cima
  const ny = g.attributes.normal.getY(1 + S * 5); if (ny < 0) { const ia = g.index.array; for (let i = 0; i < ia.length; i += 3) { const t = ia[i + 1]; ia[i + 1] = ia[i + 2]; ia[i + 2] = t; } g.computeVertexNormals(); }
  g.computeBoundingSphere(); g.computeBoundingBox();
  const mesh = new THREE.Mesh(g, worldMaterials().ground); mesh.name = 'island-body-' + def.id; mesh.receiveShadow = true; mesh.castShadow = false;
  void rnd; return mesh;
}

// ---- cascatas ----
const fallVS = `attribute float aKind; varying vec2 vUv; varying float vKind; varying vec3 vWp;
#include <fog_pars_vertex>
void main(){ vUv = uv; vKind = aKind; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vWp = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const fallFS = `uniform float uTime; varying vec2 vUv; varying float vKind; varying vec3 vWp;
#include <fog_pars_fragment>
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec4 outc;
  if (vKind > 0.5) {
    vec2 d = vUv - 0.5; float r = length(d) * 2.0; float n = vn(vUv * 9.0 + uTime * 0.4);
    float a = smoothstep(1.0, 0.1, r) * (0.55 + 0.45 * n); outc = vec4(vec3(0.95, 0.98, 1.0), a * 0.8);
  } else {
    float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float L = vUv.y * 80.0; float s1 = vn(vec2(vUv.x * 14.0, L * 0.55 + uTime * 2.6));
    float s2 = vn(vec2(vUv.x * 30.0 + 3.0, L * 0.9 + uTime * 3.6));
    float st = smoothstep(0.28, 0.85, s1 * 0.6 + s2 * 0.5);
    float fade = smoothstep(1.0, 0.7, vUv.y) * smoothstep(0.0, 0.015, vUv.y);
    vec3 base = mix(vec3(0.42, 0.78, 0.95), vec3(0.98, 1.0, 1.0), st);
    outc = vec4(base * 1.1, (0.52 + 0.4 * st) * edge * fade);
  }
  gl_FragColor = outc;
  #include <fog_fragment>
}`;

export function buildWaterfalls(def) {
  const pos = [], uv = [], kind = [], idx = [];
  const bottom = CLOUD_SEA_Y - 6;
  const quad = (p0, p1, p2, p3, uv0, k) => { const b = pos.length / 3; for (const p of [p0, p1, p2, p3]) { pos.push(...p); kind.push(k); } uv.push(...uv0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const f of def.falls || []) {
    const rimQ = 0.975, rim = rimPoint(def, f.a, rimQ), edge = rimPoint(def, f.a, 0.998);
    const tx = -Math.sin(f.a), tz = Math.cos(f.a), nx = Math.cos(f.a), nz = Math.sin(f.a);
    const path = [];
    for (let i = 0; i <= 6; i++) { const q = lerp(0.9, 0.998, i / 6), p = rimPoint(def, f.a, q), h = islandHeight(def, p[0], p[1]); path.push([p[0], (h === -Infinity ? def.y0 - 1.3 : h) + 0.12, p[1]]); }
    const yTop = path[path.length - 1][1];
    const n = 16; for (let i = 1; i <= n; i++) { const tt = i / n, y = lerp(yTop, bottom, Math.pow(tt, 1.0)); path.push([edge[0] + nx * (0.6 + 0.9 * tt), y, edge[1] + nz * (0.6 + 0.9 * tt)]); }
    let acc = 0; const vs = [0];
    for (let i = 1; i < path.length; i++) { acc += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); vs.push(acc); }
    const w = f.w, widthAt = i => i <= 7 ? w * lerp(0.7, 1, i / 7) : w * (1 + (i - 7) / n * 0.35);
    for (let i = 1; i < path.length; i++) {
      const A = path[i - 1], B = path[i], va = vs[i - 1] / acc, vb = vs[i] / acc, wa = widthAt(i - 1), wb = widthAt(i);
      quad([A[0] - tx * wa / 2, A[1], A[2] - tz * wa / 2], [A[0] + tx * wa / 2, A[1], A[2] + tz * wa / 2], [B[0] + tx * wb / 2, B[1], B[2] + tz * wb / 2], [B[0] - tx * wb / 2, B[1], B[2] - tz * wb / 2], [0, va, 1, va, 1, vb, 0, vb], 0);
    }
    // espuma/respingo no mar de nuvens
    const e2 = path[path.length - 1], r = w * 2.4;
    quad([e2[0] - r, CLOUD_SEA_Y + 0.8, e2[2] - r], [e2[0] + r, CLOUD_SEA_Y + 0.8, e2[2] - r], [e2[0] + r, CLOUD_SEA_Y + 0.8, e2[2] + r], [e2[0] - r, CLOUD_SEA_Y + 0.8, e2[2] + r], [0, 0, 1, 0, 1, 1, 0, 1], 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: timeUniform }]), vertexShader: fallVS, fragmentShader: fallFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const m = new THREE.Mesh(g, mat); m.name = 'island-falls-' + def.id; m.renderOrder = 3; m.frustumCulled = true; return m;
}

/** Rochas que flutuam em volta da ilha (uma malha). `avoid` = ângulos das pontes. */
export function buildFloatingRocks(def, mats, avoid = []) {
  const rnd = mulberry32(def.seed * 13 + 5), batch = new GeoBatch({ ...mats }), c = new THREE.Color();
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.7) / n * Math.PI * 2;
    if (avoid.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.42)) continue;
    const dist = 1.12 + rnd() * 0.5, [x, z] = rimPoint(def, a, dist);
    const y = def.y0 - 6 - rnd() * 52, sc = 2.2 + rnd() * rnd() * 8;
    rockColor(def, x, y, z, 0.5 + rnd() * 0.3, c);
    batch.add('stone', rockGeometry(i + def.seed, 1), M4(x, y, z, rnd() * 0.5, rnd() * 6.28, rnd() * 0.5, sc * 1.1, sc * 1.35, sc), c.clone(), { jitter: 0.08 });
    batch.add('stone', new THREE.ConeGeometry(sc * 0.55, sc * 1.6, 7).rotateX(Math.PI), M4(x, y - sc * 1.0, z, 0, rnd() * 6, 0), c.clone().multiplyScalar(0.8), { jitter: 0.1 });
    if (rnd() > 0.45) batch.add('plain', new THREE.SphereGeometry(sc * 0.95, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2.4), M4(x, y + sc * 0.45, z, 0, 0, 0, 1.15, 0.5, 1.15), new THREE.Color(def.palette.grassB).multiplyScalar(0.85), { jitter: 0.05 });
  }
  return batch.build({ shadows: false, name: 'island-rocks-' + def.id });
}

/** Ilha completa (corpo + cascatas + rochas). Fica sempre na cena (silhueta); props próximos ficam no grupo da zona. */
export function createIsland(def, avoid = []) {
  const group = new THREE.Group(); group.name = 'island-' + def.id;
  group.add(buildIslandBody(def), buildWaterfalls(def), buildFloatingRocks(def, worldMaterials(), avoid));
  return { group, def };
}

// ---- mar de nuvens ----
const seaVS = `varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const seaFS = `uniform float uTime; uniform vec3 uFog; uniform float uDens; uniform vec3 uCam; varying vec3 vWp;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
void main(){
  vec2 p = vWp.xz * 0.017 + vec2(uTime * 0.004, uTime * 0.0025);
  float n = fbm(p + fbm(p * 1.7) * 0.9);
  float lit = smoothstep(0.36, 0.72, n);
  vec3 shadow = vec3(0.50, 0.58, 0.82), light = vec3(1.0, 0.93, 0.86);
  vec3 c = mix(shadow, light, lit) + vec3(0.06, 0.04, 0.0) * smoothstep(0.7, 0.95, n);
  float d = length(vWp - uCam); float f = 1.0 - exp(-uDens * uDens * d * d);
  c = mix(c, uFog, clamp(f, 0.0, 0.5));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function createCloudSea(scene) {
  const u = { uTime: timeUniform, uFog: { value: new THREE.Color('#c8a384') }, uDens: { value: 0.0016 }, uCam: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: seaVS, fragmentShader: seaFS, fog: false, toneMapped: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1).rotateX(-Math.PI / 2), mat);
  mesh.position.y = CLOUD_SEA_Y; mesh.name = 'cloud-sea'; mesh.frustumCulled = false; mesh.renderOrder = -2;
  mesh.userData.update = (cam, fog) => { mesh.position.x = cam.x; mesh.position.z = cam.z; u.uCam.value.copy(cam); u.uFog.value.copy(fog.color); u.uDens.value = fog.density; };
  scene.add(mesh); return mesh;
}

export { ISLANDS, qOf, outline };
