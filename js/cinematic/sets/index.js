// Set manager: lazy build, world origins, visibility, disposal when no longer needed.
import * as THREE from 'three';
import { disposeTree } from '../util.js?v=aed5dbba19';
import * as torre from './torre.js?v=aed5dbba19';
import * as reino from './reino.js?v=aed5dbba19';
import * as sala from './sala.js?v=aed5dbba19';
import * as palco from './palco.js?v=aed5dbba19';
import * as porto from './porto.js?v=aed5dbba19';

export const ORIGINS = { reino: [0, 0, 0], torre: [0, 40, 0], palco: [2000, 0, 0], sala: [4000, 0, 0], porto: [6000, 0, 0] };
const BUILDERS = { reino, torre, sala, palco, porto };
export const SHADOW_EXTENT = { reino: 55, torre: 9, palco: 16, sala: 11, porto: 40 };

export class SetManager {
  constructor(ctx) { this.ctx = ctx; this.sets = {}; this.scene = ctx.scene; }
  origin(name) { const s = this.sets[name]; if (s && s.origin) return s.origin.clone(); return new THREE.Vector3(...ORIGINS[name]); }
  get(name) {
    if (this.sets[name]) return this.sets[name];
    const t0 = performance.now();
    const api = BUILDERS[name].build({ ...this.ctx, sets: this, origin: this.origin(name) });
    api.root.position.set(...(api.origin ? api.origin.toArray() : ORIGINS[name])); if (name === 'torre') { /* parented to scene directly at world pos */ }
    api.name = name; api.root.visible = false; this.scene.add(api.root); this.sets[name] = api;
    if (performance.now() - t0 > 400) console.info('[cine] set', name, 'built in', Math.round(performance.now() - t0), 'ms');
    return api;
  }
  has(name) { return !!this.sets[name]; }
  show(names) { for (const n in this.sets) this.sets[n].root.visible = names.includes(n); for (const n of names) this.get(n).root.visible = true; }
  release(keep) {
    for (const n of Object.keys(this.sets)) if (!keep.includes(n)) { const s = this.sets[n]; try { s.dispose && s.dispose(); } catch (e) { console.warn(e); } this.scene.remove(s.root); disposeTree(s.root); delete this.sets[n]; }
  }
  update(dt, t, camPos, active) { for (const n of active) { const s = this.sets[n]; if (s) s.update(dt, t, camPos); } }
  dispose() { this.release([]); }
}
