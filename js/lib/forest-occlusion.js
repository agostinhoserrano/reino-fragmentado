// Oclusão pela floresta: objetos distantes (ilhas, pontes, zonas do leste) cujo caminho de visão a partir da câmera atravessa muita copa
// de árvore são escondidos (não desenhados). Só depende da POSIÇÃO da câmera (não do giro), então não pisca ao virar.
// Conservador: o raio vai ao ponto mais alto da caixa do objeto (o menos ocluído) e só conta copa/tronco realmente interceptados.
import * as THREE from 'three';
import { terrainHeight } from '../world/terrain.js?v=d39fd54fb3';

const CELL = 8, STEP = 1.5, NEED = 16, MAXD = 150, SAFE = 40, TSTEP = 4, TMARGIN = 0.25;

export class ForestOcclusion {
  /** trees: [x, z, escala, y do chão] de cada árvore da floresta. */
  constructor(trees) {
    this.grid = new Map(); this.targets = []; this.tick = 0; this.enabled = true;
    for (const t of trees) { const k = Math.floor(t[0] / CELL) + ',' + Math.floor(t[1] / CELL); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(t); }
  }
  /** apply(obj, mode): 'and' = obj.visible &&= !oculto (quem também controla a visibilidade, ex.: ZoneManager); 'set' = obj.visible = !oculto. */
  add(obj, mode = 'set') {
    obj.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(obj), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;   // alvos: centro e os 4 extremos dos eixos (as ilhas são redondas; os cantos da caixa ficam fora delas)
    this.targets.push({ obj, mode, box, blocked: false, corners: [[box.min.x, cz], [box.max.x, cz], [cx, box.min.z], [cx, box.max.z], [cx, cz]] });
  }
  /** O terreno (colinas, montanhas das ilhas) fica acima do raio câmera -> (tx, ty, tz) por mais de TMARGIN m (margem para a malha de terreno em LOD)? */
  _terrainBlocks(cx, cy, cz, tx, ty, tz) {
    const dx = tx - cx, dz = tz - cz, D = Math.hypot(dx, dz); if (D < 20) return false;
    const ux = dx / D, uz = dz / D, slope = (ty - cy) / D;
    for (let s = TSTEP; s < D - 2; s += TSTEP) if (terrainHeight(cx + ux * s, cz + uz * s) > cy + slope * s + TMARGIN) return true;
    return false;
  }
  /** Comprimento (m) de copa/tronco interceptado pelo raio câmera -> (tx, ty, tz); o terreno que tapa o raio conta como NEED (bloqueio total). */
  _score(cx, cy, cz, tx, ty, tz) {
    const dx = tx - cx, dz = tz - cz, D = Math.hypot(dx, dz); if (D < 1) return 0;
    if (this._terrainBlocks(cx, cy, cz, tx, ty, tz)) return NEED;
    const ux = dx / D, uz = dz / D, slope = (ty - cy) / D, L = Math.min(D, MAXD); let hits = 0;
    for (let s = STEP; s < L; s += STEP) {
      const x = cx + ux * s, z = cz + uz * s, h = cy + slope * s;
      const arr = this.grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const t = arr[i], d2 = (t[0] - x) * (t[0] - x) + (t[1] - z) * (t[1] - z), sc = t[2], r = 1.8 * sc;
        if (d2 > r * r) continue;
        const hg = h - t[3];
        if (hg > 2.2 * sc && hg < 7.6 * sc) { hits++; break; }
        if (hg >= 0 && hg <= 2.2 * sc && d2 < (0.45 * sc) * (0.45 * sc)) { hits++; break; }
      }
    }
    return hits * STEP;
  }
  /** Chamar a cada quadro (recalcula a cada `every` quadros; aplica sempre). */
  update(cam, groundY, every = 8) {
    const recalc = (this.tick++ % every) === 0;
    for (const t of this.targets) {
      if (recalc) {
        let blocked = this.enabled && cam.y - groundY < 4.5;
        if (blocked) {
          const b = t.box, ddx = Math.max(b.min.x - cam.x, 0, cam.x - b.max.x), ddz = Math.max(b.min.z - cam.z, 0, cam.z - b.max.z);
          if (Math.hypot(ddx, ddz) < SAFE) blocked = false;
        }
        if (blocked) for (const [x, z] of t.corners) { if (this._score(cam.x, cam.y, cam.z, x, t.box.max.y, z) < NEED) { blocked = false; break; } }
        t.blocked = blocked;
      }
      if (t.mode === 'and') { if (t.blocked) t.obj.visible = false; } else t.obj.visible = !t.blocked;
    }
  }
}
