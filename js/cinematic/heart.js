// The Heart of Numerária: build, glow, light threads, crack, shatter, fall, dock, ignite.
import * as THREE from 'three';
import { P } from './palette.js?v=aed5dbba19';
import { SPR } from './textures.js?v=aed5dbba19';
import { clamp, lerp, rng, noise1, track, smoothstep, EASE, v3 } from './util.js?v=aed5dbba19';
import { spriteOf } from './vfx.js?v=aed5dbba19';

export const REGION_BEARING = { porto: 225, floresta: 280, aldeia: 335, colinas: 60, forja: 130, eclipse: 10 };
const REGION_ORDER = ['porto', 'floresta', 'aldeia', 'colinas', 'forja', 'eclipse'];
const dirOf = b => new THREE.Vector3(Math.sin(THREE.MathUtils.degToRad(b)), 0, -Math.cos(THREE.MathUtils.degToRad(b)));

const THREAD_FS = `uniform float uT; uniform float uA; uniform vec3 uC; varying vec2 vUv; void main(){ float d = fract(vUv.x*0.9 - uT*0.5); float dash = smoothstep(0.0,0.03,d)*smoothstep(0.1,0.03,d)*1.8; float edge = 1.0 - abs(vUv.y-0.5)*2.0; float base = 0.35*(1.0-vUv.x*0.6); gl_FragColor = vec4(uC*(base+dash)*edge, (base+dash)*edge*uA); }`;
const THREAD_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `;

export class Heart {
  constructor(parent, vfx, lights) {
    this.vfx = vfx; this.lights = lights; this.t = 0;
    this.loose = new THREE.Group(); this.loose.name = 'heartLoose'; parent.add(this.loose);
    const root = this.root = new THREE.Group(); root.position.set(0, 1.9, 0); parent.add(root);
    const coreGeo = track(new THREE.IcosahedronGeometry(0.25, 0));
    this.coreMat = track(new THREE.MeshStandardMaterial({ color: P.heartCore, emissive: P.heartCore, emissiveIntensity: 1.2, roughness: 0.15, metalness: 0, flatShading: true }));
    this.core = new THREE.Mesh(coreGeo, this.coreMat); root.add(this.core);
    this.shell = new THREE.Mesh(coreGeo, track(new THREE.MeshBasicMaterial({ color: P.heartCoreHot, side: THREE.BackSide, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, fog: false }))); this.shell.scale.setScalar(0.85); root.add(this.shell);
    // cracks
    const cr = new THREE.BufferGeometry(); const lines = []; const r = rng(4);
    for (let l = 0; l < 3; l++) { let a = r() * 6.28, b = (r() - 0.5) * 2.4; let p = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)).multiplyScalar(0.262); for (let s = 0; s < 8; s++) { a += (r() - 0.3) * 0.5; b += (r() - 0.5) * 0.6; const q = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)).multiplyScalar(0.262); lines.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q; } }
    cr.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); this.crackMat = track(new THREE.LineBasicMaterial({ color: '#ffffff', fog: false, transparent: true })); this.cracks = new THREE.LineSegments(cr, this.crackMat); this.cracks.geometry.setDrawRange(0, 0); this.crackTotal = lines.length / 3; root.add(this.cracks);
    this.crackP = 0; this.crackTarget = 0; this.crackRate = 0; this.crackMode = 'white';
    // ring of six points
    this.ringG = new THREE.Group(); this.ringG.rotation.z = THREE.MathUtils.degToRad(20); root.add(this.ringG);
    this.points = [];
    const ptGeo = track(new THREE.OctahedronGeometry(1, 0));
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(ptGeo, track(new THREE.MeshStandardMaterial({ color: P.heartPoint, emissive: P.heartPoint, emissiveIntensity: 1.1, roughness: 0.2, flatShading: true })));
      m.scale.set(0.09, 0.35, 0.09); const a = i * Math.PI / 3; m.userData.a = a; m.userData.home = new THREE.Vector3(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0); m.position.copy(m.userData.home); m.rotation.z = a - Math.PI / 2; m.userData.mode = 'ring'; m.userData.flare = 0; this.ringG.add(m); this.points.push(m);
      const h = spriteOf('glow', P.heartPointHot, 0.7, 0.55); h.name = 'phalo'; m.add(h); h.scale.set(3, 3, 3);
    }
    this.halo = spriteOf('glow', P.heartCoreHot, 2.2, 0.35); root.add(this.halo);
    this.motes = vfx.moteField([0, 0, 0], 1, 12, P.heartCoreHot, 0.05, 1.0); root.add(this.motes.pts); this.motes.pts.position.set(0, 0, 0);
    this.light = lights.acquire(P.heartCore, 8, 14); root.add(this.light);
    // threads
    this.threads = new THREE.Group(); root.add(this.threads); this.threadU = []; this.threadAlpha = 0;
    for (let i = 0; i < 6; i++) { const d = dirOf(REGION_BEARING[REGION_ORDER[i]]); const len = 60; const mats = { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color(P.heartPointHot) } }; this.threadU.push(mats);
      for (const rot of [0, Math.PI / 2]) { const g = new THREE.PlaneGeometry(len, 0.18); g.translate(len / 2, 0, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: THREAD_VS, fragmentShader: THREAD_FS, uniforms: mats, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.rotation.set(rot, Math.atan2(-d.z, d.x), 0, 'XYZ'); m.rotation.order = 'YXZ'; m.rotation.set(rot, Math.atan2(-d.z, d.x), 0); m.position.y = -0.55; this.threads.add(m); } }
    this.threads.visible = false;
    // shards
    this.shards = []; const shGeo = track(new THREE.TetrahedronGeometry(1, 0));
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(shGeo, track(new THREE.MeshStandardMaterial({ color: P.heartCore, emissive: P.heartCore, emissiveIntensity: 0.6, flatShading: true, roughness: 0.2 }))); m.scale.setScalar(0.05 + r() * 0.06); m.visible = false; this.loose.add(m); this.shards.push(m); }
    this.mode = 'whole'; this.pulses = []; this.glowL = 8; this.glowE = 1.2; this.anims = []; this.fall = null; this.pointFall = null; this.fx = { sixth: null };
    this.setMode('whole');
  }
  dispose() { this.lights.release(this.light); }
  setMode(mode) {
    this.mode = mode; this.anims = []; this.fall = null; this.pointFall = null;
    this.core.visible = this.shell.visible = this.halo.visible = this.cracks.visible = true; this.root.visible = true;
    this.root.position.set(0, 1.9, 0); this.root.attach(this.core); this.core.position.set(0, 0, 0); this.core.rotation.set(0, 0, 0); this.shell.position.set(0, 0, 0); this.cracks.position.set(0, 0, 0); this.cracks.rotation.set(0, 0, 0);
    this.shards.forEach(s => { s.visible = false; this.loose.add(s); });
    this.points.forEach((p, i) => { this.ringG.add(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, p.userData.a - Math.PI / 2); p.scale.set(0.09, 0.35, 0.09); p.visible = true; p.userData.mode = 'ring'; });
    this.threads.visible = false; this.threadAlpha = 0; this.light.intensity = 8; this.light.visible = true;
    if (mode === 'whole') { this.crackP = this.crackTarget = 0; this.cracks.geometry.setDrawRange(0, 0); }
    else if (mode === 'none') { this.root.visible = false; this.light.visible = false; this.points.forEach(p => p.visible = false); }
    else if (mode === 'brokenOnFloor') { // cracked core at Selena's hands; ring gone; sixth point and shards on the floor
      this.points.forEach((p, i) => { if (i < 5) p.visible = false; else this._dropPointToFloor(p); }); this.ringG.visible = false; this.halo.scale.set(1, 1, 1);
      this.root.position.set(0.3, 0.25, 3.4); this.crackP = 1; this.cracks.geometry.setDrawRange(0, this.crackTotal); this._scatterShards();
    } else if (mode === 'pointOnly') { // P10: pedestal empty, shards on floor, sixth point at east column
      this.root.visible = false; this.points.forEach((p, i) => { if (i < 5) p.visible = false; else this._dropPointToFloor(p); }); this._scatterShards(); this.light.visible = false;
    }
    if (mode !== 'brokenOnFloor') this.ringG.visible = true;
  }
  _scatterShards() { const r = rng(12); this.shards.forEach((s, i) => { s.visible = true; const a = r() * 6.28, d = 0.6 + r() * 2.2; s.position.set(Math.cos(a) * d, 0.03, Math.sin(a) * d + 1); s.rotation.set(r() * 6, r() * 6, r() * 6); }); }
  _dropPointToFloor(p) { this.loose.attach(p); p.position.set(5.0, 0.12, 0.8); p.rotation.set(0.4, 0.3, 1.2); p.userData.mode = 'floor'; p.visible = true; this.fx.sixth = p; }
  get sixthWorldLocal() { return new THREE.Vector3(5.0, 0.12, 0.8); }
  crack(args = {}) { this.crackMode = 'white'; this.crackTarget = 1; this.crackRate = 1 / (args.seconds || 0.5); if (args.from != null) this.crackP = args.from; this.crackPartial = args.lines ? args.lines / 3 : 1; this.crackTarget = args.lines ? args.lines / 3 : 1; }
  pulse(times) { this.pulses = times.slice(); this.pulseT = 0; }
  flarePoint(i) { const p = this.points[i]; if (p) p.userData.flare = 0.2; }
  showThreads(on = true, secs = 2) { this.threads.visible = true; this.threadTarget = on ? 0.25 : 0; this.threadRate = 0.25 / secs; }
  pulseThread(i) { const u = this.threadU[i]; if (u) u.uT.value = this.t; this.threadU[i].boost = 1; }
  setGlow(light, emissive) { this.glowL = light; this.glowE = emissive; }
  // ---- shatter ----
  shatter(args = {}) {
    this.mode = 'shattering'; this.t0 = this.t; const r = rng(17);
    this.shards.forEach(s => { s.visible = true; s.position.copy(this.root.position).add(new THREE.Vector3((r() - 0.5) * 0.2, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2)); s.userData.v = new THREE.Vector3(r.range(-1, 1), r.range(-0.2, 1.2), r.range(-1, 1)).normalize().multiplyScalar(r.range(1.5, 3.5)); s.userData.w = new THREE.Vector3(r() * 9, r() * 9, r() * 9); s.userData.rest = false; });
    this.root.updateMatrixWorld(); this.points.forEach((p, i) => { if (i < 5) { p.visible = false; } });
    // sixth point falls
    const p6 = this.points[5]; this.root.updateMatrixWorld(); const wp = new THREE.Vector3(); p6.getWorldPosition(wp); this.loose.worldToLocal(wp); this.loose.attach(p6); p6.position.copy(wp); p6.userData.mode = 'falling';
    const target = new THREE.Vector3(5.0, 0.12, 0.8); this.pointFall = { v: new THREE.Vector3((target.x - wp.x) / 1.35, 2, (target.z - wp.z) / 1.35), bounces: 0, target, done: false, tt: 0 };
    // core drops
    this.loose.attach(this.core); this.core.position.copy(this.root.position); this.cracks.visible = true; this.loose.attach(this.cracks); this.cracks.position.copy(this.core.position); this.shell.visible = false; this.halo.visible = true; this.ringG.visible = false;
    this.crackP = 1; this.cracks.geometry.setDrawRange(0, this.crackTotal); this.threadTarget = 0; this.threadRate = 1;
    const ct = new THREE.Vector3(0.3, 0.25, 3.4); this.fall = { start: this.core.position.clone(), target: ct, v: new THREE.Vector3((ct.x - this.core.position.x) / 2.2, 1.5, (ct.z - this.core.position.z) / 2.2), bounces: 0, done: false, delay: 1.0 };
    this.coreMat.emissiveIntensity = 5; this.light.intensity = 40;
  }
  // P21: pieces rise from given hand positions (torre-local), orbit, dock
  dock(starts, seconds = 4, order = [0, 1, 2, 3, 4, 5]) {
    this.mode = 'docking'; this.dockT0 = this.t; this.dockSecs = seconds; this.root.visible = true; this.root.position.set(0, 1.9, 0); this.ringG.visible = true; this.ringG.rotation.z = THREE.MathUtils.degToRad(20);
    this.points.forEach((p, i) => { this.loose.attach(p); p.visible = true; p.userData.mode = 'dock'; p.userData.start = v3(starts[i]); p.position.copy(p.userData.start); p.rotation.set(0, 0, 0); p.scale.set(0.09, 0.35, 0.09); p.userData.dockOrder = order.indexOf(i); p.userData.docked = false; });
    this.loose.attach(this.core); this.core.visible = true; this.core.userData.start = v3(starts[6]); this.core.position.copy(this.core.userData.start); this.core.userData.docked = false; this.cracks.visible = true; this.loose.attach(this.cracks); this.shell.visible = false; this.crackP = 1; this.cracks.geometry.setDrawRange(0, this.crackTotal); this.shards.forEach(s => s.visible = false);
    this.coreMat.emissiveIntensity = 0.8; this.light.intensity = 3; this.docked = 0;
  }
  ignite() { this.mode = 'whole'; this.root.attach(this.core); this.core.position.set(0, 0, 0); this.core.rotation.set(0, 0, 0); this.root.attach(this.cracks); this.cracks.position.set(0, 0, 0); this.shell.visible = true; this.cracks.visible = true; this.crackTarget = 0; this.crackRate = 1; this.crackMode = 'heal'; this.points.forEach((p, i) => { this.ringG.attach(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, p.userData.a - Math.PI / 2); p.userData.mode = 'ring'; }); this.healT = 0; this.igniteT = 0; this.threads.visible = true; this.threadTarget = 0.3; this.threadRate = 0.2; this.threadU.forEach((u, i) => { u.uT.value = this.t; }); }
  update(dt, camPos, lowDetail = false) {
    this.t += dt; const t = this.t;
    // ring rotation & halo pulse
    this.ringG.rotation.y += dt * 0.25; this.core.rotation.y += this.mode === 'whole' ? dt * 0.12 : 0;
    const pulse = 1 + 0.08 * Math.sin(2 * Math.PI * 0.8 * t); this.halo.scale.set(2.2 * pulse, 2.2 * pulse, 1);
    this.halo.material.opacity = 0.35 * (this.mode === 'brokenOnFloor' ? 0.5 : 1);
    // heartbeat envelope (H0)
    let beatI = 0; if (this.pulses.length) { this.pulseT += dt; for (const pt of this.pulses) { const x = this.pulseT - pt; if (x >= 0 && x < 0.6) beatI = Math.max(beatI, x < 0.06 ? x / 0.06 : Math.exp(-(x - 0.06) / 0.2)); } }
    // crack progress
    if (this.crackMode === 'white') { this.crackP = Math.min(this.crackTarget, this.crackP + this.crackRate * dt); this.cracks.geometry.setDrawRange(0, Math.floor(this.crackTotal * Math.min(1, this.crackP) / 2) * 2); }
    else if (this.crackMode === 'heal') { this.healT += dt; const k = clamp(this.healT / 2); this.crackMat.opacity = 1 - k; if (k >= 1) { this.cracks.visible = false; this.crackMat.opacity = 1; this.crackMode = 'white'; this.crackP = 0; } }
    // points flare / emissive
    for (const p of this.points) { if (p.userData.flare > 0) { p.userData.flare -= dt; p.material.emissiveIntensity = 8; p.children[0].material.opacity = 1; } else { p.material.emissiveIntensity = 1.1 + 0.2 * Math.sin(t * 3 + p.userData.a); p.children[0].material.opacity = 0.55; } }
    // light & core emissive
    if (this.mode === 'whole' || this.mode === 'docking' || this.mode === 'brokenOnFloor') {
      if (this.pulses.length) { this.light.intensity = 2 + 7 * beatI; this.coreMat.emissiveIntensity = 0.5 + 2.6 * beatI; this.halo.material.opacity = 0.1 + 0.4 * beatI; }
      else if (this.mode === 'whole') { this.light.intensity = this.glowL * (0.95 + 0.05 * Math.sin(t * 5)); this.coreMat.emissiveIntensity = this.glowE; }
    }
    this.light.position.set(0, 0, 0);
    if (this.mode === 'brokenOnFloor') { this.light.intensity = 2.5; this.coreMat.emissiveIntensity = 0.9; this.core.rotation.y += dt * 0.05; }
    // threads
    if (this.threads.visible) { this.threadAlpha = this.threadTarget > this.threadAlpha ? Math.min(this.threadTarget, this.threadAlpha + (this.threadRate || 0.1) * dt) : Math.max(this.threadTarget, this.threadAlpha - (this.threadRate || 0.1) * dt); this.threadU.forEach((u, i) => { u.uA.value = this.threadAlpha * 4 * (1 + 2 * (u.boost || 0)); u.uT.value = t; if (u.boost) u.boost = Math.max(0, u.boost - dt * 1.2); }); if (this.threadAlpha <= 0.0001 && this.threadTarget === 0) this.threads.visible = false; }
    // shatter simulation
    if (this.mode === 'shattering') {
      const x = t - this.t0;
      for (const s of this.shards) { if (s.userData.rest) continue; const u = s.userData; if (x < 0.5) { s.position.addScaledVector(u.v, dt * 0.25 * (1 - x * 2)); } else { u.v.y -= 9.8 * dt; u.v.x *= 0.995; u.v.z *= 0.995; s.position.addScaledVector(u.v, dt * 0.35); if (s.position.y <= 0.04) { s.position.y = 0.04; u.rest = true; } } s.rotation.x += u.w.x * dt * (u.rest ? 0 : 1); s.rotation.y += u.w.y * dt * (u.rest ? 0 : 1); }
      const f = this.fall; if (f && x > f.delay && !f.done) { const c = this.core; f.vv = f.vv || f.v.clone(); f.vv.y -= 9.8 * dt; c.position.addScaledVector(f.vv, dt); c.rotation.x += dt * 3; c.rotation.z += dt * 2; if (c.position.y <= 0.25) { c.position.y = 0.25; f.bounces++; f.vv.y = Math.abs(f.vv.y) * 0.3; f.vv.x *= 0.5; f.vv.z *= 0.5; if (f.bounces > 2 || f.vv.y < 0.5) { f.done = true; c.position.lerp(f.target, 0.5); } } this.cracks.position.copy(c.position); this.cracks.rotation.copy(c.rotation); this.root.position.copy(c.position); }
      else if (!f || (f && !f.done && x <= f.delay)) { this.core.position.y = Math.max(0.25, this.core.position.y - 0 ); }
      const pf = this.pointFall; if (pf && !pf.done) { const p = this.points[5]; pf.v.y -= 9.8 * dt; p.position.addScaledVector(pf.v, dt); p.rotation.x += dt * 5; p.rotation.z += dt * 3; if (p.position.y <= 0.12) { p.position.y = 0.12; pf.bounces++; pf.v.y = Math.abs(pf.v.y) * 0.35; pf.v.x *= 0.5; pf.v.z *= 0.5; if (pf.bounces >= 3) { pf.done = true; p.position.copy(pf.target); } } }
      this.light.intensity = lerp(40, 3, clamp(x / 2));
    }
    // docking
    if (this.mode === 'docking') {
      const x = t - this.dockT0, S = this.dockSecs, cx = new THREE.Vector3(0, 1.9, 0);
      const phase = (start, tgt, k, ang0, slot) => { // rise (0..0.35), orbit (0.35..0.7), dock (0.7..1)
        if (k < 0.35) { const u = EASE.easeInOutSine(k / 0.35); const orb = new THREE.Vector3(cx.x + Math.cos(ang0) * 1.2, 2.2, cx.z + Math.sin(ang0) * 1.2); return start.clone().lerp(orb, u); }
        if (k < 0.7) { const u = (k - 0.35) / 0.35; const a = ang0 + u * Math.PI * 2; return new THREE.Vector3(cx.x + Math.cos(a) * 1.2, 2.2 + 0.2 * Math.sin(u * 6.28), cx.z + Math.sin(a) * 1.2); }
        const a = ang0 + Math.PI * 2; const orb = new THREE.Vector3(cx.x + Math.cos(a) * 1.2, 2.2, cx.z + Math.sin(a) * 1.2); return orb.lerp(tgt, EASE.easeInCubic((k - 0.7) / 0.3));
      };
      this.points.forEach((p, i) => { if (p.userData.docked) return; const k = clamp(x / S - p.userData.dockOrder * 0.0); const ang0 = i * Math.PI / 3; const tgt = p.userData.home.clone().applyEuler(this.ringG.rotation).add(cx); const kk = clamp((x - p.userData.dockOrder * 0.25) / (S - 1.5)); p.position.copy(phase(p.userData.start, tgt, kk, ang0)); p.rotation.set(0, 0, kk * 12); if (kk >= 1) { p.userData.docked = true; p.userData.flare = 0.25; this.ringG.attach(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, p.userData.a - Math.PI / 2); this.vfx.flare(tgt.clone().add(this.loose.getWorldPosition(new THREE.Vector3())), P.heartPointHot, 3, 0.3); this.light.intensity += 2; this.docked++; } else if (this.vfx && Math.random() < 0.5) this.vfx.glow.emit({ pos: p.getWorldPosition(new THREE.Vector3()), vel: [0, 0, 0], life: 0.5, size0: 0.14, size1: 0, c0: P.heartPointHot, c1: P.heartPoint }); });
      const c = this.core; if (!c.userData.docked) { const kk = clamp((x - 0.2) / (S - 0.2)); const k2 = kk; const tgt = cx; if (kk < 0.6) c.position.copy(c.userData.start).lerp(new THREE.Vector3(cx.x + 0.0, 2.1, cx.z + 1.0), EASE.easeInOutSine(kk / 0.6)); else c.position.lerp(tgt, 0.12); c.rotation.y += dt * 2; this.cracks.position.copy(c.position); if (this.points.every(p => p.userData.docked) && c.position.distanceTo(tgt) < 0.03) c.userData.docked = true; }
    }
    if (this.mode === 'whole' && this.igniteT != null) { this.igniteT += dt; }
  }
}
