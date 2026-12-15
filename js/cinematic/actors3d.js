// Quaternius rigged characters (shared 65-joint skeleton) + Universal Animation Library clips.
// Loaded once; every cast member is a clone: base body + outfit + hair/beard (all re-bound to one skeleton) + procedural hats/capes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js?v=aed5dbba19';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js?v=aed5dbba19';
import { Cast, CAST, figuranteCfg } from './actors.js?v=aed5dbba19';
import { clamp, lerp, mat, track } from './util.js?v=aed5dbba19';
import { spriteOf } from './vfx.js?v=aed5dbba19';

const BASE = new URL('../../assets/models/', import.meta.url).href;
const FEMALE = new Set(['selena', 'lia', 'nara', 'mira', 'luzia', 'bia', 'rosa', 'curandeiro']);
const RANGER = new Set(['nara', 'cael', 'guardacolina', 'viajante', 'guarda']);
const CLIPS = { idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', walk: 'Walk_Loop', kneel: 'Fixing_Kneeling', write: 'PickUp_Table', offer: 'Interact', hold: 'Idle_Torch_Loop', point: 'Interact', reach: 'Interact', cast: 'Spell_Simple_Idle_Loop', recoil: 'Hit_Chest', hammer: 'TreeChopping_Loop', lantern: 'Idle_Lantern_Loop', lookUp: 'Idle_FoldArms_Loop', wave: 'Idle_Rail_Call', weigh: 'Idle_FoldArms_Loop', sit: 'Sitting_Idle_Loop', bow: 'Yes', carry: 'Walk_Carry_Loop', shrug: 'Idle_No_Loop', spyglass: 'Idle_Rail_Loop', tilt: 'Idle_Loop' };
const lib = { ready: false, gltf: {}, clips: {} };
const loader = new GLTFLoader();
const load = p => new Promise((res, rej) => loader.load(BASE + p, g => res(g), undefined, rej));

export async function loadActorLib() {
  const files = { baseF: 'quaternius-universal-base-characters/Superhero_Female_FullBody.glb', baseM: 'quaternius-universal-base-characters/Superhero_Male_FullBody.glb', oFP: 'quaternius-modular-outfits-fantasy/Female_Peasant.glb', oMP: 'quaternius-modular-outfits-fantasy/Male_Peasant.glb', oFR: 'quaternius-modular-outfits-fantasy/Female_Ranger.glb', oMR: 'quaternius-modular-outfits-fantasy/Male_Ranger.glb',
    hLong: 'quaternius-universal-base-characters/hair/Hair_Long.glb', hPart: 'quaternius-universal-base-characters/hair/Hair_SimpleParted.glb', hBuns: 'quaternius-universal-base-characters/hair/Hair_Buns.glb', hBuzz: 'quaternius-universal-base-characters/hair/Hair_Buzzed.glb', hBeard: 'quaternius-universal-base-characters/hair/Hair_Beard.glb', brow: 'quaternius-universal-base-characters/hair/Eyebrows_Regular.glb',
    ual1: 'quaternius-universal-animation-library/UAL1_Standard.glb', ual2: 'quaternius-universal-animation-library-2/UAL2_Standard.glb' };
  await Promise.all(Object.entries(files).map(async ([k, p]) => { lib.gltf[k] = await load(p); }));
  for (const k of ['ual1', 'ual2']) for (const c of lib.gltf[k].animations) lib.clips[c.name] = c;
  lib.ready = true; Cast.factory = (cfg, key) => new GLBCharacter(cfg, key);
}

const white = new THREE.Color('#ffffff');
function cloneMat(m, tint, o = {}) { const n = m.clone(); if (tint) { n.color = new THREE.Color(tint); if (o.flat) { n.map = null; } } if (o.rough != null) n.roughness = o.rough; return n; }


// Body zoning: the base body mesh is recoloured per vertex (via bone weights) to the outfit colours, so where the thin outfit
// meshes leave gaps (shoulders, elbows, hips, ankles) the body shows tunic/trousers/boot colour instead of skin patches.
function zoneBodyGeometry(sm) {
  const g = sm.geometry; if (g.getAttribute('zoneA')) return; const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'); const n = si.count; const names = sm.skeleton.bones.map(b => b.name);
  const zone = nm => /^(head|neck|hand|thumb|index|middle|ring|pinky|lowerarm)/i.test(nm) ? 0 : /^(foot|ball)/i.test(nm) ? 4 : /(thigh|calf)/i.test(nm) ? 3 : /(upperarm|clavicle)/i.test(nm) ? 2 : /^pelvis/i.test(nm) ? 3 : 1;
  const A = new Float32Array(n * 4), B = new Float32Array(n);
  for (let v = 0; v < n; v++) { for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (!w) continue; const z = zone(names[si.getComponent(v, k)] || ''); if (z === 4) B[v] += w; else A[v * 4 + z] += w; } }
  g.setAttribute('zoneA', new THREE.BufferAttribute(A, 4)); g.setAttribute('zoneB', new THREE.BufferAttribute(B, 1));
}
function zoneBodyMaterial(m, upper, sleeve, lower, boots) {
  const u = { uUp: { value: new THREE.Color(upper) }, uSl: { value: new THREE.Color(sleeve) }, uLo: { value: new THREE.Color(lower) }, uBo: { value: new THREE.Color(boots) } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute vec4 zoneA; attribute float zoneB; varying vec4 vZA; varying float vZB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vZA = zoneA; vZB = zoneB;');
    sh.fragmentShader = 'uniform vec3 uUp, uSl, uLo, uBo; varying vec4 vZA; varying float vZB;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float zs = clamp(vZA.x, 0.0, 1.0); diffuseColor.rgb = diffuseColor.rgb * zs + (vZA.y * uUp + vZA.z * uSl + vZA.w * uLo + vZB * uBo);'); };
  m.customProgramCacheKey = () => 'zoneBody'; m.needsUpdate = true;
}

export class GLBCharacter {
  constructor(cfg, key) {
    this.cfg = cfg; this.key = key; this.root = new THREE.Group(); this.props = {}; this.opacityK = 1; this.talking = false; this.path = null; this.cur = null; this.pose = 'idle'; this.yawT = 0;
    const base0 = key.split(':')[0]; const fig = key.startsWith('fig:'); const female = FEMALE.has(base0) || (fig && cfg.hair && cfg.hair.style === 'bob');
    const sex = female ? 'F' : 'M'; const ranger = RANGER.has(base0);
    const body = SkeletonUtils.clone(lib.gltf['base' + sex].scene); this.body = body; this.root.add(body);
    const bones = {}; let baseSM = null; body.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh && o.name.startsWith('Superhero')) baseSM = o; });
    this.bones = bones; const skinParent = baseSM ? baseSM.parent : body;
    const rebind = (scene, tintFn) => { const parts = []; scene.traverse(o => { if (o.isSkinnedMesh) parts.push(o); }); for (const m of parts) { const sk = new THREE.Skeleton(m.skeleton.bones.map(b => bones[b.name] || b), m.skeleton.boneInverses); m.parent && m.parent.remove(m); m.bind(sk, m.bindMatrix); skinParent.add(m); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; if (tintFn) tintFn(m); } return parts; };
    // skin
    body.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.material = o.material.clone(); if (o.name.startsWith('Superhero') && cfg.skin) o.material.color = new THREE.Color(cfg.skin).lerp(white, 0.45); if (o.name === 'Eyebrows' && cfg.hair) o.material.color = new THREE.Color(cfg.hair.color || '#3a2a1a'); } });
    // outfit
    const outTint = (cfg.robe && cfg.robe.color) || cfg.tunic || '#7a4e2b';
    const og = SkeletonUtils.clone(lib.gltf['o' + sex + (ranger ? 'R' : 'P')].scene);
    rebind(og, m => { const nm = m.name.toLowerCase(); let c = outTint; if (nm.includes('legs')) c = cfg.pants || (cfg.robe ? cfg.robe.color : '#5a4a3a'); else if (nm.includes('feet')) c = cfg.boots || '#4a3020'; else if (nm.includes('arms')) c = cfg.sleeve || outTint; m.material = cloneMat(m.material, c, { flat: true, rough: 0.85 }); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -3; m.material.polygonOffsetUnits = -3; m.renderOrder = 1; });
    if (baseSM && !cfg.noZone) { const body0 = (cfg.robe && cfg.robe.color) || cfg.tunic || '#7a4e2b'; zoneBodyGeometry(baseSM); zoneBodyMaterial(baseSM.material, body0, cfg.sleeve || body0, cfg.pants || (cfg.robe ? cfg.robe.color : '#5a4a3a'), cfg.boots || '#4a3020'); }
    // hair / beard
    const hs = cfg.hair && cfg.hair.style; const hairKey = !cfg.hair ? null : hs === 'long' || hs === 'bob' ? 'hLong' : hs === 'bun' ? 'hBuns' : female ? 'hLong' : 'hBuzz';
    if (hairKey && !(cfg.hat && ['hood', 'cone', 'crown', 'straw', 'mitre', 'cylinder', 'flat'].includes(cfg.hat.type) && hairKey === 'hLong' && false)) { const hg = SkeletonUtils.clone(lib.gltf[hairKey].scene); rebind(hg, m => { m.material = cloneMat(m.material, cfg.hair.color, { rough: 0.7 }); }); }
    if (cfg.beard && cfg.beard.len > 0.05) { const bg = SkeletonUtils.clone(lib.gltf.hBeard.scene); rebind(bg, m => { m.material = cloneMat(m.material, cfg.beard.color, { rough: 0.8 }); m.scale.setScalar(1 + (cfg.beard.len - 0.1) * 1.2); }); }
    // procedural accessories in character space, then parented to bones (world transform preserved)
    this.root.updateMatrixWorld(true);
    const head = bones.Head, hp = new THREE.Vector3(); head.getWorldPosition(hp); const top = hp.y + 0.1;
    const attach = (obj, bone, x, y, z) => { obj.position.set(x, y, z); this.root.add(obj); this.root.updateMatrixWorld(true); bone.attach(obj); return obj; };
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.7, metalness: o.m ?? 0, side: THREE.DoubleSide, emissive: o.e || '#000', emissiveIntensity: o.ei || 0 });
    const hat = cfg.hat;
    if (hat) {
      const g = new THREE.Group(); const hc = hat.color || '#7a4e2b';
      if (hat.type === 'cone') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.55, 12), M(hc)); c.position.y = 0.3; const br = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 20), M(hc)); g.add(c, br); c.rotation.z = 0.12; }
      else if (hat.type === 'crown') { const m = M('#e0a526', { m: 0.7, r: 0.3, e: '#c08a10', ei: 0.3 }); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.08, 16, 1, true), m); g.add(r); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const t = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 4), m); t.position.set(Math.sin(a) * 0.11, 0.07, Math.cos(a) * 0.11); g.add(t); } }
      else if (hat.type === 'straw') { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.015, 20), M(hc)); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 14), M(hc)); c.position.y = 0.06; g.add(br, c); }
      else if (hat.type === 'cap' || hat.type === 'baker' || hat.type === 'toque') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, 6.283, 0, 1.5), M(hc)); c.scale.set(1, hat.type === 'cap' ? 0.8 : 1.2, 1.05); g.add(c); }
      else if (hat.type === 'cylinder' || hat.type === 'flat' || hat.type === 'mitre') { const c = new THREE.Mesh(hat.type === 'mitre' ? new THREE.ConeGeometry(0.14, 0.34, 4) : new THREE.CylinderGeometry(0.13, 0.13, hat.type === 'flat' ? 0.06 : 0.26, 14), M(hc)); c.position.y = hat.type === 'flat' ? 0.03 : 0.15; g.add(c); }
      else if (hat.type === 'hood') { const c = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, 6.283, 0, 2.1), M(hc)); c.position.set(0, -0.02, -0.03); g.add(c); }
      attach(g, head, 0, hat.type === 'hood' ? top - 0.1 : top - 0.02, 0.0);
    }
    const cape = cfg.cape || (cfg.cloak && cfg.cloak !== cfg.tunic ? { color: cfg.cloak, len: 0.6, w: 1.2 } : null);
    if (cape) { const L = cape.len > 0.7 ? 1.2 : 0.95; const w = (cape.w || 1.2) * 0.42; const cg = new THREE.PlaneGeometry(w, L, 1, 4); cg.translate(0, -L / 2, 0); const cm = new THREE.Mesh(cg, M(cape.color, { r: 0.9 })); const sp = new THREE.Vector3(); bones.spine_03.getWorldPosition(sp); attach(cm, bones.spine_03, 0, sp.y + 0.2, -0.12); this.capeMesh = cm; }
    if (cfg.robe && cfg.robe.long) { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 0.95, 14, 1, true), M(cfg.robe.color, { r: 0.85 })); const pv = new THREE.Vector3(); bones.pelvis.getWorldPosition(pv); attach(sk, bones.pelvis, 0, pv.y - 0.38, 0); if (cfg.robe.trim) { const tr = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.015, 6, 20), M(cfg.robe.trim, { m: 0.6, r: 0.3 })); tr.rotation.x = Math.PI / 2; tr.position.y = -0.47; sk.add(tr); } }
    // glow for staff
    if (cfg.props && cfg.props.some(p => p[0] === 'staff')) { const st = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.75, 6), M('#6b4226')); sh.position.y = 0.0; const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), M('#c58cff', { e: '#a04dff', ei: 1.5 })); gem.position.y = 0.9; st.add(sh, gem); const gl = spriteOf('glow', '#a04dff', 0.5, 0.5); gl.position.y = 0.9; st.add(gl); this.props.staff = st; this.staffGl = gl; const hr = new THREE.Vector3(); bones.hand_r.getWorldPosition(hr); st.position.set(hr.x - 0.02, hr.y - 0.0, hr.z + 0.0); this.root.add(st); this.root.updateMatrixWorld(true); bones.hand_r.attach(st); st.rotation.set(0, 0, 0); st.position.set(0, 0, 0); this.staffRest = true; }
    const s = (cfg.H || 1.75) / 1.8 * (cfg.wide ? 1 : 1); this.root.scale.setScalar(s); this.baseScale = s;
    this.mixer = new THREE.AnimationMixer(body); this.acts = {}; this.setPose('idle');
  }
  _act(name) { const cl = lib.clips[name] || lib.clips.Idle_Loop; return this.acts[cl.name] || (this.acts[cl.name] = this.mixer.clipAction(cl)); }
  _play(clipName, speed = 1) { const a = this._act(clipName); if (this.cur === a) { a.timeScale = speed; return; } a.reset().setEffectiveWeight(1).setEffectiveTimeScale(speed).play(); if (this.cur) this.cur.crossFadeTo(a, 0.3, false); this.cur = a; a.time = (this.key.length * 0.37) % (a.getClip().duration); }
  setPose(name, speed = 1) { this.pose = name; this.poseSpeed = speed; this._play(this._clipFor(), speed); }
  _clipFor() { if (this.path) return this.pose === 'carry' ? 'Walk_Carry_Loop' : 'Walk_Loop'; if (this.talking && (this.pose === 'idle' || this.pose === 'talk')) return 'Idle_Talking_Loop'; return CLIPS[this.pose] || 'Idle_Loop'; }
  face(x, z) { const dx = x - this.root.position.x, dz = z - this.root.position.z; if (Math.hypot(dx, dz) > 1e-4) this.root.rotation.y = Math.atan2(dx, dz); }
  walk(path, speed = 1.2, after = 'idle', faceAfter) { this.path = path.map(p => [p[0], p[1] ?? 0, p[2]]); this.pathI = 0; this.pathSpeed = speed; this.after = after; this.faceAfter = faceAfter; this._play(this._clipFor(), Math.max(0.7, speed / 1.3)); }
  setOpacity(k) { this.opacityK = k; this.root.traverse(o => { if (o.isMesh && o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { m.transparent = k < 1; m.opacity = k; m.depthWrite = k >= 0.98; } } }); }
  update(dt, t) {
    if (this.path) {
      const p = this.path[this.pathI]; const r = this.root.position; const dx = p[0] - r.x, dz = p[2] - r.z, d = Math.hypot(dx, dz);
      const step = this.pathSpeed * dt;
      if (d <= step) { r.x = p[0]; r.z = p[2]; this.pathI++; if (this.pathI >= this.path.length) { this.path = null; this.pose = this.after || 'idle'; if (this.faceAfter) this.face(this.faceAfter[0], this.faceAfter[2] ?? this.faceAfter[1]); this._play(this._clipFor(), 1); } }
      else { r.x += dx / d * step; r.z += dz / d * step; const ty = Math.atan2(dx, dz); let dy = ty - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * Math.min(1, dt * 8); }
    } else { const want = this._clipFor(); if (this.cur && this.cur.getClip().name !== want) this._play(want, this.poseSpeed || 1); }
    this.mixer.update(dt);
    if (this.capeMesh) { this.capeMesh.rotation.x = 0.05 + Math.sin(t * 1.7) * 0.04 + (this.path ? 0.25 : 0) + (this.capeLift || 0); }
    if (this.staffGl) this.staffGl.material.opacity = 0.4 + (this.staffGlow || 0) + 0.1 * Math.sin(t * 3);
  }
}
