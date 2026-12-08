// Colisão 2D simples: caixas orientadas (casas, barracas) e círculos (árvores, pedras) em grade espacial.
export class Collision {
  constructor(cell = 10) { this.cell = cell; this.grid = new Map(); this.all = []; }
  _key(i, j) { return i * 73856093 ^ j * 19349663; }
  _insert(c, x0, z0, x1, z1) {
    const s = this.cell;
    for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) {
      const k = this._key(i, j);
      let a = this.grid.get(k); if (!a) { a = []; this.grid.set(k, a); }
      a.push(c);
    }
  }
  addOBB({ cx, cz, hw, hd, rot = 0, h = 10, base = -100 }) {
    const c = { t: 0, cx, cz, hw, hd, cos: Math.cos(rot), sin: Math.sin(rot), top: base + 9999 };
    c.top = 1e9; c.h = h; c.base = base;
    const r = Math.hypot(hw, hd);
    this._insert(c, cx - r, cz - r, cx + r, cz + r);
    this.all.push(c); return c;
  }
  addCircle({ x, z, r, top = 1e9 }) {
    const c = { t: 1, x, z, r, top };
    this._insert(c, x - r, z - r, x + r, z + r);
    this.all.push(c); return c;
  }
  /** true se (x,z) está dentro/perto de algum obstáculo */
  inside(x, z, pad = 0) {
    const s = this.cell, list = this.grid.get(this._key(Math.floor(x / s), Math.floor(z / s)));
    if (!list) return false;
    for (const c of list) {
      if (c.t === 1) { if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return true; }
      else { const dx = x - c.cx, dz = z - c.cz; const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos; if (Math.abs(lx) < c.hw + pad && Math.abs(lz) < c.hd + pad) return true; }
    }
    return false;
  }
  /** Empurra o ponto (pos.x,pos.z) para fora dos obstáculos. Retorna true se houve colisão. */
  resolve(pos, radius, feetY = 0) {
    const s = this.cell;
    const i0 = Math.floor((pos.x - radius) / s), i1 = Math.floor((pos.x + radius) / s);
    const j0 = Math.floor((pos.z - radius) / s), j1 = Math.floor((pos.z + radius) / s);
    let hit = false;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const list = this.grid.get(this._key(i, j)); if (!list) continue;
      for (const c of list) {
        if (c.disabled || feetY > c.top || feetY + 1.9 < c.base) continue;
        if (c.t === 1) {
          const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + radius;
          if (d < m) { const k = d > 1e-5 ? (m - d) / d : 0; if (d > 1e-5) { pos.x += dx * k; pos.z += dz * k; } else pos.x += m; hit = true; }
        } else {
          const dx = pos.x - c.cx, dz = pos.z - c.cz;
          const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;
          const qx = Math.max(-c.hw, Math.min(c.hw, lx)), qz = Math.max(-c.hd, Math.min(c.hd, lz));
          let ox = lx - qx, oz = lz - qz;
          let d2 = ox * ox + oz * oz;
          if (d2 < radius * radius) {
            let nx, nz;
            if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = ox / d * (radius - d); nz = oz / d * (radius - d); }
            else { // dentro da caixa: sai pela face mais próxima
              const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz);
              if (px < pz) { nx = Math.sign(lx || 1) * (px + radius); nz = 0; } else { nx = 0; nz = Math.sign(lz || 1) * (pz + radius); }
            }
            // volta ao mundo
            pos.x += nx * c.cos + nz * c.sin;
            pos.z += -nx * c.sin + nz * c.cos;
            hit = true;
          }
        }
      }
    }
    return hit;
  }
}
