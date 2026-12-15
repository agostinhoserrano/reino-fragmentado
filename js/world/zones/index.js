// Gerenciador de zonas: cada zona tem um grupo de cena e um centro/raio; zonas distantes são ocultadas (streaming por distância).
// Para acrescentar uma região: crie js/world/zones/<nome>.js exportando build(ctx) -> { group, update?, quests? },
// registre o grupo com `zones.register(id, group)` e descreva a zona em js/data/content.js (ZONES/AREAS/ROADS).
import { islandAt } from '../island-shape.js?v=aed5dbba19';

export class ZoneManager {
  constructor(defs) { this.defs = defs; this.byId = {}; for (const d of defs) this.byId[d.id] = { ...d, group: null }; this.margin = 15; }
  register(id, group) { if (this.byId[id]) this.byId[id].group = group; }
  /** Oculta zonas fora do alcance (render e custo de atualização). */
  update(cam) {
    for (const z of Object.values(this.byId)) {
      if (!z.group) continue;
      const d = Math.hypot(cam.x - z.center[0], cam.z - z.center[1]);
      z.group.visible = d < z.radius + (z.margin ?? this.margin);   // z.margin: ilhas do leste são avistadas de longe (torres, fortaleza)
    }
  }
  /** Nome da zona onde está (zona construída mais próxima dentro do raio). */
  nameAt(x, z) {
    let best = null, bd = 1e9;
    for (const d of this.defs) { if (!d.built) continue; const dist = Math.hypot(x - d.center[0], z - d.center[1]) / d.radius; if (dist < bd) { bd = dist; best = d; } }
    const ilha = islandAt(x, z); if (ilha) return ilha.name;
    return z < -34 ? this.byId.floresta.name : this.byId.porto.name;
  }
}
