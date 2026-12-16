// Lighting presets (art bible §1.3), sky dome, lightning envelope, shadow focus.
import * as THREE from 'three';
import { SKY } from './palette.js?v=d39fd54fb3';
import { clamp, lerp, track } from './util.js?v=d39fd54fb3';

const C = h => new THREE.Color(h);
const mk = (az, el, sunC, sunI, hs, hg, hi, fog, fd, ex, b) => ({ sunAz: az, sunEl: el, sunColor: C(sunC), sunInt: sunI, hemiSky: C(hs), hemiGround: C(hg), hemiInt: hi, fogColor: C(fog), fogDensity: fd, exposure: ex, bloomS: b[0], bloomR: b[1], bloomT: b[2] });
export const PRESETS = {
  portoGolden: mk(250, 14, '#ffc98a', 2.8, '#9cc4ff', '#b8794a', 0.9, '#f2b98a', 0.0028, 1.05, [0.45, 0.6, 0.82]),
  florestaDia: mk(140, 55, '#fff2c4', 2.2, '#bfe8d0', '#3a5a2e', 1.0, '#a9d6b8', 0.006, 0.95, [0.35, 0.7, 0.85]),
  auroraDia: mk(120, 45, '#fff0d0', 3.0, '#a9d2ff', '#9fb070', 1.0, '#b9d6f4', 0.0015, 1.0, [0.35, 0.5, 0.85]),
  auroraAmanhecer: mk(95, 10, '#ffb4a0', 2.4, '#a8c0ff', '#e0b090', 0.9, '#ffd6c0', 0.0016, 1.1, [0.55, 0.7, 0.8]),
  posTempestade: mk(100, 8, '#c9d2e6', 1.2, '#9aa6c0', '#4a4650', 0.8, '#9aa3b8', 0.0055, 0.95, [0.3, 0.6, 0.85]),
  tempestade: mk(300, 40, '#7f9fe0', 0.5, '#26345c', '#0e1220', 0.45, '#141c30', 0.008, 0.85, [0.8, 0.8, 0.65]),
  eclipse: mk(0, 30, '#c070ff', 1.2, '#3a2a6a', '#150f24', 0.6, '#2a1f45', 0.011, 0.9, [0.55, 0.8, 0.85]),
  interiorDia: mk(180, 35, '#ffe2b0', 2.0, '#e0e6ff', '#9a7a58', 1.15, '#d8c8a8', 0.01, 1.0, [0.4, 0.6, 0.85]),
  interiorVelas: mk(0, 30, '#000000', 0.0, '#4a3a5a', '#2a1c14', 0.55, '#1a1210', 0.03, 1.0, [0.7, 0.6, 0.7]),
  forja: mk(315, 30, '#7a9ff0', 1.0, '#7a6a80', '#3a2a22', 1.15, '#2a1a14', 0.012, 1.1, [0.7, 0.7, 0.75]),
  colinasVento: mk(200, 50, '#fff6dc', 3.0, '#9fd0ff', '#8fae5a', 1.0, '#d6ecff', 0.006, 1.0, [0.3, 0.5, 0.88]),
  // extra: black macro (H0) and title sky
  hook: mk(0, 30, '#000000', 0.0, '#06040c', '#000004', 0.04, '#000004', 0.2, 0.8, [1.1, 0.9, 0.3]),
};
const SKYS = {};
for (const k in SKY) SKYS[k] = SKY[k].map(C);
SKYS.hook = [C('#000004'), C('#000004'), C('#000004')];
SKYS.eclipse = [C('#120c24'), C('#3a1f5a'), C('#7a2f6a')];

export function stateOf(spec) {
  // spec: string preset id | {preset, ...overrides}
  const s = typeof spec === 'string' ? { preset: spec } : spec;
  const base = PRESETS[s.preset]; if (!base) throw new Error('unknown preset ' + s.preset);
  const st = {}; for (const k in base) st[k] = base[k].isColor ? base[k].clone() : base[k];
  const sk = SKYS[s.preset] || SKYS.auroraDia; st.skyTop = sk[0].clone(); st.skyMid = sk[1].clone(); st.skyHor = sk[2].clone();
  st.stars = s.preset === 'tempestade' || s.preset === 'eclipse' || s.preset === 'hook' ? 1 : 0; st.sunDisc = s.preset === 'eclipse' ? 0 : (base.sunInt > 0.4 ? 1 : 0); st.sunSliver = 0;
  for (const k in s) { if (k === 'preset') continue; const v = s[k]; if (st[k] && st[k].isColor) st[k] = C(v); else st[k] = v; }
  return st;
}
export function lerpState(a, b, k) {
  const o = {};
  for (const key in a) { const x = a[key], y = b[key]; if (x && x.isColor) o[key] = x.clone().lerp(y, k); else if (typeof x === 'number') o[key] = lerp(x, y, k); else o[key] = x; }
  return o;
}

const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.9999; }`;
const SKY_FS = `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSunDisc; uniform float uFlash; uniform vec3 uFlashCol; uniform float uSliver;
varying vec3 vDir;
void main(){ vec3 d = normalize(vDir); float h = d.y; vec3 c;
  if(h>0.0){ float a = pow(clamp(h,0.0,1.0),0.55); c = mix(uHor, uMid, smoothstep(0.0,0.18,h)); c = mix(c, uTop, smoothstep(0.12,0.85,h)); }
  else { c = mix(uHor, uHor*0.6, clamp(-h*3.0,0.0,1.0)); }
  float sd = max(dot(d,normalize(uSunDir)),0.0);
  c += uSunCol * (pow(sd,6.0)*0.28*uSunDisc + pow(sd,64.0)*0.5*uSunDisc + smoothstep(0.9993,0.9998,sd)*1.5*uSunDisc);
  c += uSunCol * pow(sd,14.0)*0.22*uSliver;
  c = mix(c, uFlashCol, uFlash*0.55);
  gl_FragColor = vec4(c,1.0); }`;

export class LightRig {
  constructor(scene) {
    this.scene = scene;
    this.sun = new THREE.DirectionalLight('#ffffff', 1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(this.hemi);
    this.rim = new THREE.DirectionalLight('#bfe0ff', 0); scene.add(this.rim, this.rim.target);
    this.bolt = new THREE.DirectionalLight('#dfe8ff', 0); scene.add(this.bolt);
    scene.fog = new THREE.FogExp2('#ffffff', 0.004);
    this.skyMat = track(new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunDisc: { value: 1 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color('#6f7fb0') }, uSliver: { value: 0 } } }));
    this.sky = new THREE.Mesh(track(new THREE.SphereGeometry(1000, 32, 20)), this.skyMat); this.sky.renderOrder = -10; this.sky.frustumCulled = false; scene.add(this.sky);
    // stars
    const n = 400, pos = new Float32Array(n * 3); const r = (() => { let s = 5; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, ph = Math.acos(0.05 + r() * 0.95); pos[i * 3] = Math.sin(ph) * Math.cos(th) * 900; pos[i * 3 + 1] = Math.cos(ph) * 900; pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 900; }
    const sg = track(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, track(new THREE.PointsMaterial({ color: '#dfe8ff', size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })));
    this.stars.frustumCulled = false; this.stars.renderOrder = -9; scene.add(this.stars);
    this.state = null; this.flashT = -1; this.flashScale = 1; this.focusOrigin = new THREE.Vector3(); this.focusExtent = 0; this.shadows = false;
    this.sunDir = new THREE.Vector3(0, 1, 0);
  }
  // set shadow focus. extent 0 => shadows off
  focus(origin, extent) {
    this.focusOrigin.copy(origin); this.focusExtent = extent; this.sun.castShadow = extent > 0;
    if (extent > 0) { const c = this.sun.shadow.camera; c.left = -extent; c.right = extent; c.top = extent; c.bottom = -extent; c.near = 1; c.far = 260; c.updateProjectionMatrix(); }
  }
  apply(st) {
    this.state = st;
    const az = THREE.MathUtils.degToRad(st.sunAz), el = THREE.MathUtils.degToRad(st.sunEl);
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    const d = this.focusExtent > 0 ? 100 : 200;
    this.sun.position.copy(this.focusOrigin).addScaledVector(this.sunDir, d); this.sun.target.position.copy(this.focusOrigin); this.sun.target.updateMatrixWorld();
    this.sun.color.copy(st.sunColor); this.sun.intensity = st.sunInt;
    this.hemi.color.copy(st.hemiSky); this.hemi.groundColor.copy(st.hemiGround); this.hemi.intensity = st.hemiInt;
    this.scene.fog.color.copy(st.fogColor); this.scene.fog.density = st.fogDensity;
    const u = this.skyMat.uniforms; u.uTop.value.copy(st.skyTop); u.uMid.value.copy(st.skyMid); u.uHor.value.copy(st.skyHor); u.uSunDir.value.copy(this.sunDir); u.uSunCol.value.copy(st.sunColor); u.uSunDisc.value = st.sunDisc; u.uSliver.value = st.sunSliver || 0;
    this.stars.material.opacity = st.stars;
    this.sky.visible = true;
  }
  // lightning envelope: 8 for 80ms, 0 60, 5 50, 0 120, 3 40
  flash(scale = 1) { this.flashT = 0; this.flashScale = scale; }
  _env(t) { t *= 1000; if (t < 80) return 8; if (t < 140) return 0; if (t < 190) return 5; if (t < 310) return 0; if (t < 350) return 3; return -1; }
  update(dt, camPos) {
    this.sky.position.copy(camPos);
    this.stars.position.copy(camPos);
    let f = 0;
    if (this.flashT >= 0) { this.flashT += dt; const e = this._env(this.flashT); if (e < 0) { this.flashT = -1; } else f = e / 8; }
    this.bolt.intensity = f * 8 * this.flashScale; this.bolt.position.copy(this.focusOrigin).add(new THREE.Vector3(10, 100, 20));
    this.skyMat.uniforms.uFlash.value = f * this.flashScale * 0.5;
    this.flashLevel = f * this.flashScale;
  }
  dispose() { this.sun.shadow.map && this.sun.shadow.map.dispose(); }
}

// Fixed pool of point lights (never add/remove lights at runtime: avoids shader recompiles)
export function makeLightPool(scene, n = 4) {
  const pool = [];
  for (let i = 0; i < n; i++) { const l = new THREE.PointLight('#ffffff', 0, 10, 2); l.userData.used = false; scene.add(l); pool.push(l); }
  return {
    pool,
    acquire(color = '#ffb060', intensity = 6, distance = 7) { const l = pool.find(x => !x.userData.used); if (!l) return null; l.userData.used = true; l.color.set(color); l.intensity = intensity; l.distance = distance; return l; },
    release(l) { if (!l) return; l.userData.used = false; l.intensity = 0; },
    releaseAll() { pool.forEach(l => { l.userData.used = false; l.intensity = 0; }); },
  };
}
