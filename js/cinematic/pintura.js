// "Living paintings": Lucas's paintings turned into real 3D (depth-displaced, edge-aware) with parallax camera,
// depth-of-field blur, light flicker on bright regions, 3D particles between depth layers, glows, water shimmer.
import * as THREE from 'three';
import { clamp, lerp, ease, rng } from './util.js?v=d39fd54fb3';

const W = 16, H = 9;            // plane size in world units (16:9)
const SEG_X = 480, SEG_Y = 270; // mesh subdivision
const ASSET = n => new URL('../../assets/lucas/' + n, import.meta.url).href;

const VS = /* glsl */`
uniform sampler2D tDepth; uniform float uAmp, uFocus, uScale, uFloor;
varying vec2 vUv; varying float vD;
void main(){
  vUv = uv; float d = uFloor + (1.0 - uFloor) * texture2D(tDepth, uv).r; vD = d;
  vec3 p = position * vec3(uScale, uScale, 1.0); p.z += (d - uFocus) * uAmp;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */`
uniform sampler2D tMap, tDepth; uniform float uTime, uFocus, uDof, uBack, uFlick, uPulse, uVig, uEdge, uFade, uShimA, uShimV0, uShimV1, uExposure;
uniform vec3 uTint; uniform vec2 uTexel;
varying vec2 vUv; varying float vD;
float hash(float n){ return fract(sin(n*91.345)*47453.5453); }
float vn(float t){ float i=floor(t), f=fract(t); f=f*f*(3.-2.*f); return mix(hash(i),hash(i+1.),f); }
void main(){
  vec2 uv = vUv;
  if (uShimA > 0.0) { float m = smoothstep(uShimV0, uShimV0+0.02, uv.y) * (1.0 - smoothstep(uShimV1-0.02, uShimV1, uv.y)); uv.x += m * uShimA * (sin(uv.y*140.0 + uTime*1.8) + 0.6*sin(uv.y*310.0 - uTime*2.6) ); uv.y += m * uShimA * 0.5 * sin(uv.x*90.0 + uTime*1.3); }
  float edge = 0.0;
  if (uBack < 0.5) {
    float dx = texture2D(tDepth, vUv + vec2(uTexel.x*3.0,0.)).r - texture2D(tDepth, vUv - vec2(uTexel.x*3.0,0.)).r;
    float dy = texture2D(tDepth, vUv + vec2(0.,uTexel.y*3.0)).r - texture2D(tDepth, vUv - vec2(0.,uTexel.y*3.0)).r;
    edge = length(vec2(dx,dy));
    float a = 1.0 - smoothstep(uEdge, uEdge*2.2, edge);
    if (a < 0.02) discard;
  }
  float vig = length((vUv - 0.5) * vec2(1.0, 0.8));
  float bias = uBack > 0.5 ? 3.5 : clamp(abs(vD - uFocus) * uDof + smoothstep(0.5, 0.85, vig) * 0.8, 0.0, 3.5);
  vec3 c = texture2D(tMap, uv, bias).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float em = smoothstep(0.55, 0.92, lum);
  float warm = clamp((c.r - c.b) * 2.5, 0.0, 1.0);
  float cool = clamp((c.b - c.r*0.55) * 2.2, 0.0, 1.0);
  float fl = (vn(uTime*9.0 + uv.x*3.0) * 0.6 + vn(uTime*23.0 + uv.y*5.0) * 0.4) - 0.5;
  c *= 1.0 + em * warm * uFlick * fl * 1.6;
  float pl = 0.5 + 0.5 * sin(uTime * 2.1);
  c += c * em * cool * uPulse * (pl - 0.35) * 1.2;
  c *= uTint;
  c *= 1.0 - uVig * smoothstep(0.35, 0.95, vig);
  c *= uExposure * uFade;
  float a = 1.0;
  if (uBack < 0.5) a = 1.0 - smoothstep(uEdge, uEdge*2.2, edge);
  gl_FragColor = vec4(c, a);
}`;

const PVS = /* glsl */`
uniform float uTime, uSize, uScaleY; uniform vec3 uBox, uVel, uCenter; uniform float uWrap, uStretch;
attribute vec4 aSeed; attribute float aEnd;
varying float vA; varying float vT;
void main(){
  vec3 p = uCenter + (aSeed.xyz - 0.5) * uBox;
  vec3 v = uVel * (0.6 + 0.8 * aSeed.w);
  vec3 q = p + v * uTime;
  q = uCenter + (fract((q - uCenter) / uBox + 0.5) - 0.5) * uBox;
  q.x += sin(uTime * 0.7 + aSeed.w * 40.0) * uWrap;
  q.y += cos(uTime * 0.5 + aSeed.w * 23.0) * uWrap * 0.6;
  q -= v * aEnd * uStretch;
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.5 + aSeed.w) * uScaleY / -mv.z;
  vT = aSeed.w; vA = 1.0;
}`;
const PFS = /* glsl */`
uniform vec3 uColor; uniform float uAlpha, uTime, uTwinkle, uLine;
varying float vA; varying float vT;
void main(){
  float a;
  if (uLine > 0.5) a = uAlpha;
  else { vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; a = smoothstep(1.0, 0.0, r); a *= a; a *= uAlpha; }
  a *= 1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * (1.5 + vT * 4.0) + vT * 60.0));
  gl_FragColor = vec4(uColor * a, a);
}`;
const GVS = /* glsl */`
uniform float uScaleY; uniform float uSize; varying vec2 vP;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * uScaleY / -mv.z; }`;
const GFS = /* glsl */`
uniform vec3 uColor; uniform float uI;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.2); gl_FragColor = vec4(uColor * a * uI, a * uI); }`;

const texCache = new Map();
function loadTex(url, srgb) {
  if (texCache.has(url)) return texCache.get(url);
  const p = new Promise((res, rej) => { let tries = 0; const go = () => new THREE.TextureLoader().load(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.generateMipmaps = true; res(t); }, undefined, e => { if (++tries < 3) setTimeout(go, 150 * tries); else { texCache.delete(url); rej(e); } }); go(); });
  texCache.set(url, p); return p;
}

export class Pintura {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.geo = new THREE.PlaneGeometry(W, H, SEG_X, SEG_Y); this.fx = []; this.t = 0; this.cur = null; this.loaded = new Map(); this.disposables = [this.geo];
    this.depthPix = null;
  }
  key(sp) { return sp.img + '|' + sp.depth; }
  async load(sp) {
    const k = this.key(sp); if (this.loaded.has(k)) return this.loaded.get(k);
    const [map, depth] = await Promise.all([loadTex(ASSET(sp.img), true), loadTex(ASSET(sp.depth), false)]);
    const o = { map, depth, pix: null }; this.loaded.set(k, o); return o;
  }
  _pix(o) { // CPU copy of the depth (for placing glows on the surface)
    if (o.pix) return o.pix; const im = o.depth.image; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; o.pix = { w: c.width, h: c.height, d }; return o.pix;
  }
  depthAt(o, u, v) { const p = this._pix(o); const x = Math.min(p.w - 1, Math.max(0, Math.round(u * (p.w - 1)))), y = Math.min(p.h - 1, Math.max(0, Math.round((1 - v) * (p.h - 1)))); return p.d[(y * p.w + x) * 4] / 255; }
  clearFx() { for (const f of this.fx) { this.group.remove(f.obj); f.obj.geometry.dispose(); f.obj.material.dispose(); } this.fx = []; }
  hide() { this.group.visible = false; this.cur = null; this.clearFx(); if (this.main) { this.group.remove(this.main, this.back); this.main.material.dispose(); this.back.material.dispose(); this.main = this.back = null; } }
  show(sp) {
    const o = this.loaded.get(this.key(sp)); if (!o) { console.warn('[pintura] not preloaded', sp.img); return; } this.hide(); this.cur = sp; this.o = o;
    const shared = () => ({ tMap: { value: o.map }, tDepth: { value: o.depth }, uTime: { value: 0 }, uFocus: { value: sp.focus ?? 0.72 }, uDof: { value: sp.dof ?? 5 }, uFlick: { value: sp.flick ?? 0.5 }, uPulse: { value: sp.pulse ?? 0.35 }, uVig: { value: sp.vig ?? 0.38 }, uEdge: { value: sp.edge ?? 0.10 }, uFloor: { value: sp.floor ?? 0.4 }, uFade: { value: 1 }, uShimA: { value: sp.shimmer ? sp.shimmer[2] : 0 }, uShimV0: { value: sp.shimmer ? sp.shimmer[0] : 0 }, uShimV1: { value: sp.shimmer ? sp.shimmer[1] : 0 }, uExposure: { value: sp.exposure ?? 1 }, uTint: { value: new THREE.Color(...(sp.tint || [1, 1, 1])) }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uAmp: { value: sp.amp ?? 3.0 }, uBack: { value: 0 }, uScale: { value: 1 } });
    const um = shared(), ub = shared(); ub.uBack.value = 1; ub.uScale.value = 1.45; ub.uAmp.value = (sp.amp ?? 3) * 0.25;
    const mk = u => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: false });
    this.back = new THREE.Mesh(this.geo, mk(ub)); this.back.position.z = -(sp.amp ?? 3) * 0.45; this.back.frustumCulled = false;
    const mm = mk(um); mm.transparent = true; this.main = new THREE.Mesh(this.geo, mm); this.main.frustumCulled = false; this.main.renderOrder = 2;
    this.group.add(this.back, this.main); this.group.visible = true;
    this.amp = sp.amp ?? 3; this.floor = sp.floor ?? 0.4; this.focus = sp.focus ?? 0.72; this.t = 0;
    const R = rng(sp.seed || 7);
    for (const f of (sp.fx || [])) this._addFx(f, R);
    for (const gl of (sp.glows || [])) this._addGlow(gl, o);
  }
  surfaceZ(d) { return (this.floor + (1 - this.floor) * d - this.focus) * this.amp; }
  _addFx(f, R) {
    const n = f.n || 200; const isLine = f.type === 'rain'; const cnt = isLine ? n * 2 : n;
    const seed = new Float32Array(cnt * 4), end = new Float32Array(cnt), pos = new Float32Array(cnt * 3);
    for (let i = 0; i < n; i++) { const a = R(), b = R(), c = R(), d = R(); for (let k = 0; k < (isLine ? 2 : 1); k++) { const j = isLine ? i * 2 + k : i; seed.set([a, b, c, d], j * 4); end[j] = k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const P = {
      rain: { box: [22, 14, 7], vel: [-1.2, -16, 0], size: 1, color: '#bcd0ff', alpha: 0.32, line: true, stretch: 0.06, center: [0, 0, 0.5] },
      embers: { box: [16, 9, 6], vel: [0.12, 0.55, 0], size: 0.07, color: '#ffb25a', alpha: 0.95, twinkle: 0.6, wrap: 0.25, center: [0, 0, 0.5] },
      motes: { box: [16, 9, 6], vel: [0.03, 0.05, 0], size: 0.06, color: '#fff0c0', alpha: 0.75, twinkle: 0.7, wrap: 0.3, center: [0, 0, 0.8] },
      sparkle: { box: [16, 9, 6], vel: [0, 0.02, 0], size: 0.09, color: '#cfe8ff', alpha: 0.9, twinkle: 0.95, wrap: 0.12, center: [0, 0, 0.8] },
      mist: { box: [22, 7, 5], vel: [0.18, 0, 0], size: 4.2, color: '#c9d4f0', alpha: 0.07, twinkle: 0, wrap: 0.2, center: [0, -1, 0.2] },
      magic: { box: [10, 7, 4], vel: [0.0, 0.35, 0], size: 0.1, color: '#c585ff', alpha: 0.95, twinkle: 0.7, wrap: 0.5, center: [0, 0, 1.0] },
      snow: { box: [18, 12, 7], vel: [-0.2, -0.6, 0], size: 0.08, color: '#ffffff', alpha: 0.8, twinkle: 0.2, wrap: 0.4, center: [0, 0, 0.5] },
    }[f.type] || {};
    const p = { ...P, ...f };
    const mat = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: f.type === 'mist' && !f.additive ? THREE.NormalBlending : THREE.AdditiveBlending, premultipliedAlpha: false,
      uniforms: { uTime: { value: 0 }, uSize: { value: p.size }, uScaleY: { value: 700 }, uBox: { value: new THREE.Vector3(...p.box) }, uVel: { value: new THREE.Vector3(...p.vel) }, uCenter: { value: new THREE.Vector3(...p.center) }, uWrap: { value: p.wrap || 0 }, uStretch: { value: p.stretch || 0 }, uColor: { value: new THREE.Color(p.color) }, uAlpha: { value: p.alpha }, uTwinkle: { value: p.twinkle || 0 }, uLine: { value: p.line ? 1 : 0 } } });
    if (f.type === 'mist' && !f.additive) mat.blending = THREE.CustomBlending, mat.blendSrc = THREE.OneFactor, mat.blendDst = THREE.OneMinusSrcAlphaFactor, mat.blendEquation = THREE.AddEquation;
    const obj = p.line ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat); obj.frustumCulled = false; obj.renderOrder = 5; this.group.add(obj); this.fx.push({ obj, mat, spec: f });
  }
  _addGlow(gl, o) {
    const d = this.depthAt(o, gl.u, gl.v); const x = (gl.u - 0.5) * W, y = (gl.v - 0.5) * H, z = this.surfaceZ(d) + (gl.dz ?? 0.25);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, y, z]), 3));
    const mat = new THREE.ShaderMaterial({ vertexShader: GVS, fragmentShader: GFS, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, uniforms: { uScaleY: { value: 700 }, uSize: { value: gl.size || 1.2 }, uColor: { value: new THREE.Color(gl.color || '#ffcf80') }, uI: { value: gl.i ?? 0.5 } } });
    const obj = new THREE.Points(g, mat); obj.frustumCulled = false; obj.renderOrder = 6; this.group.add(obj); this.fx.push({ obj, mat, glow: gl });
  }
  // beat fraction k (0..1) -> camera. spec: zoom [a,b], pan [[x,y],[x,y]] (world units), orbit [a,b] deg (yaw), orbitV [a,b] deg (pitch), fov
  camera(cam, k, aspect, ease0 = 'easeInOutSine') {
    const sp = this.cur; if (!sp) return; const c = sp.cam || {}; const e = ease(c.ease || ease0, k);
    const L2 = (a, d) => a == null ? d : (Array.isArray(a) ? lerp(a[0], a[1], e) : a);
    const zoom = L2(c.zoom, 1.12) * 1.13, fov = L2(c.fov, 38); const pan = c.pan || [[0, 0], [0, 0]]; let px = lerp(pan[0][0], pan[1][0], e), py = lerp(pan[0][1], pan[1][1], e);
    const th = THREE.MathUtils.degToRad(L2(c.orbit, 0)), ph = THREE.MathUtils.degToRad(L2(c.orbitV, 0));
    const tf = Math.tan(THREE.MathUtils.degToRad(fov) / 2); const dFill = Math.max(H / (2 * tf), W / (aspect * 2 * tf)); const d = dFill / zoom;
    const visH = 2 * d * tf, visW = visH * aspect; const mx = Math.max(0, (W - visW) / 2 - 0.9 - Math.abs(th) * 3.2), my = Math.max(0, (H - visH) / 2 - 0.4); px = Math.max(-mx, Math.min(mx, px)); py = Math.max(-my, Math.min(my, py));
    const tz = c.targetZ ?? 0; const tgt = new THREE.Vector3(px, py, tz);
    cam.position.set(px + Math.sin(th) * d * Math.cos(ph), py + Math.sin(ph) * d, tz + Math.cos(th) * d * Math.cos(ph)); cam.up.set(0, 1, 0); cam.lookAt(tgt);
    const roll = L2(c.roll, 0); if (roll) cam.rotateZ(THREE.MathUtils.degToRad(roll));
    if (Math.abs(cam.fov - fov) > 1e-4) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.scaleY = this.renderer.domElement.height / (2 * tf);
  }
  setFade(v) { if (this.main) { this.main.material.uniforms.uFade.value = v; this.back.material.uniforms.uFade.value = v; } }
  update(dt, k) {
    if (!this.cur) return; this.t += dt; const t = this.t; const sy = this.scaleY || 700;
    for (const u of [this.main.material.uniforms, this.back.material.uniforms]) u.uTime.value = t;
    for (const f of this.fx) {
      const u = f.mat.uniforms; u.uScaleY.value = sy;
      if (f.glow) { const gl = f.glow; u.uI.value = (gl.i ?? 0.5) * (1 + (gl.flick ?? 0.2) * (Math.sin(t * (gl.speed || 7) + (gl.u || 0) * 50) * 0.5 + Math.sin(t * 17.3 + (gl.v || 0) * 80) * 0.3)) * (gl.at != null ? clamp((k - gl.at) / 0.1) : 1); }
      else u.uTime.value = t;
    }
  }
  dispose() { this.hide(); this.scene.remove(this.group); for (const p of this.loaded.values()) { p.map.dispose(); p.depth.dispose(); } for (const [u, p] of texCache) { p.then(t => t.dispose()).catch(() => { }); } texCache.clear(); this.loaded.clear(); this.geo.dispose(); }
}
