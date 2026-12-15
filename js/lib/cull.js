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
        // Points (faíscas dos coletáveis, 5 vértices) contam como os Meshes do mesmo coletável: somem junto, além de `dist`
        if (!(o.isMesh || (o.isPoints && root.name === 'collectibles')) || o.isInstancedMesh || o.userData.noCull || /batch|terrain|far-trees|near-trees|water|sky/i.test(o.name || '')) return;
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

/**
 * Malhas estáticas fundidas (lotes das zonas, pontes): têm esfera envolvente enorme, então o frustum culling do three raramente as descarta e
 * elas entram na passada de sombra mesmo estando longe. Aqui:
 *  - sombra só se a CAIXA justa da malha está a menos de `shadowDist` m (em planta) da câmera (o mapa de sombra cobre ~60 m ao redor do jogador);
 *  - o lote do porto só é desenhado se a caixa justa cruza o frustum da câmera (a esfera dele engloba a câmera na floresta);
 *  - `forest` (jogador dentro da floresta, z < -32): o lote do porto não projeta sombra (nada dele sombreia o que se vê ali).
 */
export class BigMeshCuller {
  constructor(roots, { shadowDist = 85 } = {}) {
    this.items = []; this.shadowDist = shadowDist; this.fr = new THREE.Frustum(); this.m = new THREE.Matrix4();
    for (const root of roots) { root.updateWorldMatrix(true, true); root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && /batch|bridge-/.test(o.name || '') && !o.userData.noCull) { o.geometry.computeBoundingBox(); this.items.push({ o, box: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), cast: o.castShadow, port: /port-batch/.test(o.name) }); } }); }
  }
  update(camera, forest) {
    const c = camera.position;
    { camera.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    for (const it of this.items) {
      const b = it.box, d = Math.hypot(Math.max(b.min.x - c.x, 0, c.x - b.max.x), Math.max(b.min.z - c.z, 0, c.z - b.max.z));
      const inForestPort = forest && it.port;
      it.o.castShadow = it.cast && d < this.shadowDist && !inForestPort;
      if (it.port) it.o.visible = this.fr.intersectsBox(b);
    }
  }
}
