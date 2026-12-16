import * as THREE from 'three';
import { clamp, lerp, ease, noise1, catmull, v3 } from './util.js?v=d39fd54fb3';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4();
const isPt = a => Array.isArray(a) && typeof a[0] === 'number';

function sample(spec, k, mode) {
  // spec: single point | [A,B] | [A,B,C...] keys.  returns Vector3
  if (isPt(spec)) return v3(spec);
  if (spec.length === 2 || mode === 'lerp') return v3(spec[0]).lerp(v3(spec[1]), k);
  return catmull(spec.map(v3), k);
}
function scalar(spec, k) { if (spec == null) return null; if (typeof spec === 'number') return spec; return lerp(spec[0], spec[spec.length - 1], k); }

// evaluate camera spec at beat fraction k (0..1), beat time tb (seconds), beat duration T
export function evalCamera(spec, kLinear, tb, T, origin, driftT) {
  const e = spec.ease || 'linear';
  const k = ease(e, kLinear);
  const o = spec.space === 'world' ? new THREE.Vector3() : origin;
  let pos, look;
  if (spec.type === 'orbit') {
    const c = v3(spec.center || [0, 1.5, 0]);
    const r = scalar(spec.radius, k), h = scalar(spec.height, k);
    let ang;
    if (spec.angularSpeed) { const w0 = spec.angularSpeed[0], w1 = spec.angularSpeed[1]; const kk = kLinear; ang = (spec.angle0 || 0) * Math.PI / 180 + (w0 * T * kk + (w1 - w0) * T * kk * kk / 2); }
    else ang = THREE.MathUtils.degToRad(scalar(spec.angle, k));
    pos = new THREE.Vector3(c.x + Math.sin(ang) * r, h, c.z + Math.cos(ang) * r);
    look = sample(spec.look || spec.center || [0, 1.5, 0], k);
  } else {
    pos = sample(spec.pos, k, spec.type === 'lerp' ? 'lerp' : undefined);
    look = sample(spec.look, k, spec.type === 'lerp' ? 'lerp' : undefined);
  }
  pos.add(o); look.add(o);
  const fov = scalar(spec.fov, k) ?? 40;
  let roll = scalar(spec.roll, k) || 0;
  // handheld drift (+-0.02 m, +-0.15 deg at ~0.3 Hz)
  const dr = spec.drift === 0 ? 0 : 1;
  if (dr) {
    pos.x += noise1(driftT * 0.3 + 11) * 0.02; pos.y += noise1(driftT * 0.3 + 23) * 0.02; pos.z += noise1(driftT * 0.3 + 37) * 0.02;
    look.x += noise1(driftT * 0.3 + 51) * 0.01 * pos.distanceTo(look); look.y += noise1(driftT * 0.3 + 63) * 0.01 * pos.distanceTo(look) * 0.6;
    roll += noise1(driftT * 0.3 + 71) * 0.15;
  }
  if (spec.shake) {
    const s = spec.shake; let amp;
    if (Array.isArray(s.amp)) amp = lerp(s.amp[0], s.amp[1], kLinear); else amp = s.amp * (s.decay ? clamp(1 - tb / s.decay) : 1);
    pos.x += noise1(tb * 23) * amp; pos.y += noise1(tb * 29 + 5) * amp; pos.z += noise1(tb * 31 + 9) * amp * 0.5;
    roll += noise1(tb * 17 + 2) * amp * 3;
  }
  return { pos, look, fov, roll };
}
export function applyCamera(camera, st) {
  camera.position.copy(st.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(st.look);
  if (st.roll) camera.rotateZ(THREE.MathUtils.degToRad(st.roll));
  if (Math.abs(camera.fov - st.fov) > 1e-4) { camera.fov = st.fov; camera.updateProjectionMatrix(); }
}
