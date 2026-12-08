// Culling por distância de props pequenos e estáticos (cada Mesh solto = 1 chamada de desenho, na cena e na sombra).
// Não mexe em malhas fundidas (GeoBatch), instanciadas, nem em objetos com userData.noCull. Só restaura o que ele mesmo ocultou.
import * as THREE from 'three';

export class DistanceCuller {
  /** roots: objetos a varrer; dist: distância (m) além da qual objetos com raio <= maxRadius somem; sombra some antes (shadowDist). */
  constructor(roots, { dist = 85, maxRadius = 4.5, shadowDist = 45 } = {}) {
    this.items = []; this.dist = dist; this.shadowDist = shadowDist; this.tick = 0;
    const v = new THREE.Vector3();
    for (const root of roots) {
      root.updateWorldMatrix(true, true);
      root.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.userData.noCull || /batch|terrain|far-trees|near-trees|water|sky/i.test(o.name || '')) return;
        let p = o; while (p) { if (p.userData?.noCull) return; p = p.parent; }
        const g = o.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere();
        const s = g.boundingSphere.clone(); const sc = o.matrixWorld.getMaxScaleOnAxis(); s.radius *= sc; s.center.applyMatrix4(o.matrixWorld);
        if (s.radius > maxRadius) return;
        this.items.push({ o, x: s.center.x, z: s.center.z, r: s.radius + 2.5, cast: o.castShadow, hid: false });
      });
    }
  }
  update(cam, every = 5) {
    if ((this.tick++ % every) !== 0) return;
    const D = this.dist, S = this.shadowDist;
    for (const it of this.items) {
      const d = Math.hypot(it.x - cam.x, it.z - cam.z) - it.r;
      if (d > D) { if (!it.hid && it.o.visible) { it.o.visible = false; it.hid = true; } }
      else if (it.hid) { it.o.visible = true; it.hid = false; }
      if (it.cast) it.o.castShadow = d < S;
    }
  }
}
