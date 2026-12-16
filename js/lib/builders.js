// Construtores de geometria estilizada: casas, torres, barracas, barcos, lanternas, pedras etc.
// Tudo é montado em código; GeoBatch funde malhas por material (poucas draw calls) com cores nos vértices.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js?v=d39fd54fb3';
import { mulberry32, lerp, smoothstep } from './noise.js?v=d39fd54fb3';
import * as TX from './textures.js?v=d39fd54fb3';
import { worldMaterials, stylize } from './materials.js?v=d39fd54fb3';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

/** Matriz a partir de posição, rotação Euler (x,y,z) e escala */
export function M4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_v, _q, _s);
}

export function hdr(r, g, b) { return new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace); }

/** Caixa com UVs em unidades do mundo (tile = metros por repetição). vUnit: v vai de 0 a 1 em toda a altura. */
export function boxGeo(w, h, d, tile = 3, vUnit = false) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    let u, v;
    if (nx > 0.5) { u = z / tile; v = vUnit ? (y + h / 2) / h : y / tile; }
    else if (ny > 0.5) { u = x / tile; v = z / tile; }
    else { u = x / tile; v = vUnit ? (y + h / 2) / h : y / tile; }
    uv.setXY(i, u, v);
  }
  return g;
}

export function cylGeo(rt, rb, h, seg = 10, tile = 3, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((Math.max(rt, rb) * 6.28) / tile)), uv.getY(i) * h / tile);
  return g;
}

/** Triângulo de empena (gable) no plano XY, base em y=0, largura w, altura h, espessura t */
export function gableGeo(w, h, t = 0.3, tile = 3) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / tile, p.getY(i) / h);
  return g;
}

/** Telhado de duas águas, cumeeira ao longo de Z. span = largura entre beirais (X), len = comprimento (Z) */
export function roofSlabs(span, len, rise, overhang = 0.9, thick = 0.38) {
  const hs = span / 2 + overhang;
  const alpha = Math.atan2(rise * (hs / (span / 2)), hs);
  const L = Math.hypot(hs, rise * (hs / (span / 2))) + 0.15;
  const parts = [];
  for (const s of [-1, 1]) {
    const g = boxGeo(L, thick, len + overhang * 1.4, 2.4);
    // UV de telha: u ao longo da inclinação, v ao longo da cumeeira (mais comprido = repete)
    const uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { uv.setXY(i, p.getZ(i) / 2.6, p.getX(i) / 2.6); }
    g.rotateZ(s * -alpha);
    g.translate(s * hs / 2 * 0.98, rise * (hs / (span / 2)) / 2 - thick * 0.15, 0);
    parts.push(g);
  }
  return { geos: parts, alpha, ridgeY: rise * (hs / (span / 2)) };
}

export function latheGeo(points, seg = 20, tile = 3) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2);
  return g;
}

export class GeoBatch {
  constructor(mats = worldMaterials()) {
    this.mats = mats; this.buckets = new Map(); this.rnd = mulberry32(99);
  }
  /**
   * add(matKey, geometry, matrix, color, { jitter, ao:{y0,y1,amount}, tint })
   */
  add(key, geo, matrix = null, color = 0xffffff, opts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const n = g.attributes.position.count;
    const c = color.isColor ? color : new THREE.Color(color);
    const { jitter = 0, ao = null } = opts;
    const col = new Float32Array(n * 3), pos = g.attributes.position;
    let tri = 1;
    for (let i = 0; i < n; i++) {
      if (i % 3 === 0) tri = 1 + (this.rnd() - 0.5) * 2 * jitter;
      let k = tri;
      if (ao) k *= lerp(1 - ao.amount, 1, smoothstep(ao.y0, ao.y1, pos.getY(i)));
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    g.computeBoundingBox(); g.userData.cx = (g.boundingBox.min.x + g.boundingBox.max.x) / 2; g.userData.cz = (g.boundingBox.min.z + g.boundingBox.max.z) / 2;
    this.buckets.get(key).push(g);
  }
  /** cell > 0: divide cada material em blocos espaciais de `cell` m (culling por frustum/sombra por bloco em vez de uma malha gigante). */
  build({ shadows = true, name = 'batch', cell = 0 } = {}) {
    const grp = new THREE.Group(); grp.name = name;
    for (const [key, list] of this.buckets) {
      const parts = new Map();
      for (const g of list) { const k = cell > 0 ? Math.floor(g.userData.cx / cell) + ',' + Math.floor(g.userData.cz / cell) : '0'; (parts.get(k) || parts.set(k, []).get(k)).push(g); }
      for (const part of parts.values()) {
        const geo = mergeGeometries(part, false);
        if (!geo) continue;
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, this.mats[key]);
        mesh.name = name + ':' + key;
        const emissive = key.startsWith('glow');
        mesh.castShadow = shadows && !emissive;
        mesh.receiveShadow = !emissive;
        grp.add(mesh);
      }
      list.forEach(g => g.dispose());
    }
    this.buckets.clear();
    return grp;
  }
}

/** Placa de madeira com texto (malha avulsa) */
export function signMesh(text, { w = 2.4, h = 0.8, color = '#6b4423', ink = '#ffe9b0', font = 'bold 54px Cinzel, Georgia, serif' } = {}) {
  const c = TX.makeCanvas(512, Math.round(512 * h / w)), ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, c.width, c.height);
  const rnd = mulberry32(text.length);
  TX.brush(ctx, c.width, c.height, rnd, { count: 200, len: [40, 140], width: [1, 3], colors: ['#2a160a', '#a97b48'], alpha: [0.1, 0.4], angle: 0, jitter: 0.08 });
  ctx.strokeStyle = '#2b1709'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, c.width - 14, c.height - 14);
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 8; ctx.strokeStyle = '#2b1709'; ctx.strokeText(text, c.width / 2, c.height / 2 + 2);
  ctx.fillStyle = ink; ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = TX.toTexture(c, { repeat: false });
  const geo = new THREE.BoxGeometry(w, h, 0.14);
  const mats = [0, 1, 2, 3, 4, 5].map(i => i === 4 || i === 5 ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }) : new THREE.MeshStandardMaterial({ color: 0x3c2410, roughness: 0.9 }));
  const mesh = new THREE.Mesh(geo, mats);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Casa medieval estilizada (enxaimel pintado, telhado enorme).
 * o: { x,y,z, rot, w,d, floors, fh, wall, roof, beam, stone, gableFront, chimney, shutters, sign, flowers, seed }
 * Retorna { colliders:[{cx,cz,hw,hd,rot,h}], door:{x,z}, topY, extras:[Object3D], chimney:{x,y,z}, lights:[{x,y,z}] }
 */
export function buildHouse(batch, o) {
  const rnd = mulberry32(o.seed ?? Math.floor((o.x * 13 + o.z * 7) * 1000));
  const {
    x = 0, y = 0, z = 0, rot = 0, w = 8, d = 7, floors = 2, fh = 3.1,
    wall = '#f1dfba', roof = '#b9503a', beam = '#4b3021', stone = '#bfae93', shutters = '#3d6f91',
    gableFront = false, chimney = true, flowers = true, sign = null, jetty = 0.42, signText = null,
  } = o;
  const W = M4(x, y, z, 0, rot, 0);
  const put = (key, geo, px, py, pz, rx, ry, rz, color, opts) => batch.add(key, geo, W.clone().multiply(M4(px, py, pz, rx, ry, rz)), color, opts);
  const base = 0.75;
  const totalH = base + floors * fh;
  const colliders = [{ cx: x, cz: z, hw: w / 2 + 0.2, hd: d / 2 + 0.2, rot, h: totalH + 3 }];
  const extras = [];
  const lights = [];

  // fundação de pedra grossa (desce para esconder o terreno irregular)
  put('stone', boxGeo(w + 0.5, base + 2.2, d + 0.5, 2.6), 0, (base - 2.2) / 2, 0, 0, 0, 0, stone, { jitter: 0.06, ao: { y0: y - 2, y1: y + 0.8, amount: 0.25 } });
  // cantos de pedra (cunhais) salientes
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put('stone', boxGeo(0.7, base + 0.4, 0.7, 2), sx * (w / 2 + 0.12), (base - 0.2) / 2 - 0.0, sz * (d / 2 + 0.12), 0, 0, 0, stone, { jitter: 0.1 });

  for (let f = 0; f < floors; f++) {
    const upper = f > 0;
    const j = upper ? jetty : 0;
    const fw = w + (upper ? 0.3 : 0), fd = d + j + (upper ? 0.2 : 0);
    const cz = j / 2 + (upper ? 0.1 : 0) * 0;
    const y0 = base + f * fh, yc = y0 + fh / 2;
    // parede (reboco com gradiente de oclusão pintado na base de cada andar)
    const tone = new THREE.Color(wall).offsetHSL((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.03);
    put('wall', boxGeo(fw, fh, fd, 3.2, true), 0, yc, cz, 0, 0, 0, tone, { jitter: 0.015 });
    // vigas horizontais (grossas)
    for (const yy of [y0 + 0.14, y0 + fh - 0.14]) {
      put('timber', boxGeo(fw + 0.18, 0.34, fd + 0.18, 2), 0, yy, cz, 0, 0, 0, beam, { jitter: 0.05 });
    }
    // pilares de canto
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      put('timber', boxGeo(0.4, fh, 0.4, 2), sx * (fw / 2), yc, cz + sz * (fd / 2), 0, 0, 0, beam, { jitter: 0.05 });
    }
    // montantes e braços diagonais na frente e atrás
    const posts = Math.max(1, Math.round(fw / 3.4) - 1);
    for (const side of [1, -1]) {
      const zz = cz + side * (fd / 2 + 0.03);
      for (let i = 1; i <= posts; i++) {
        const px = -fw / 2 + fw * i / (posts + 1);
        put('timber', boxGeo(0.26, fh - 0.3, 0.2, 2), px, yc, zz, 0, 0, 0, beam, { jitter: 0.05 });
      }
      if (rnd() > 0.35) {
        const ang = Math.atan2(fh - 0.4, fw / (posts + 1) * 0.9);
        const sgn = rnd() > 0.5 ? 1 : -1;
        put('timber', boxGeo(Math.hypot(fh - 0.4, fw / (posts + 1) * 0.9), 0.22, 0.18, 2), -fw / 2 + fw / (posts + 1) * 0.5, yc, zz, 0, 0, sgn * ang, beam, { jitter: 0.05 });
      }
    }
    // laterais: um montante
    for (const side of [1, -1]) put('timber', boxGeo(0.2, fh - 0.3, 0.26, 2), side * (fw / 2 + 0.03), yc, cz, 0, 0, 0, beam, { jitter: 0.05 });
    // consolas sob o andar superior (jetty)
    if (upper && f === 1) {
      for (let i = 0; i <= 3; i++) {
        const px = -fw / 2 + 0.6 + (fw - 1.2) * i / 3;
        put('timber', boxGeo(0.28, 0.28, j + 0.4, 2), px, y0 - 0.14, d / 2 + j / 2 - 0.1, 0.55, 0, 0, beam, { jitter: 0.05 });
      }
    }
    // janelas
    const frontZ = cz + fd / 2;
    const nWin = Math.max(2, Math.floor(fw / 3.1));
    for (let i = 0; i < nWin; i++) {
      const px = -fw / 2 + fw * (i + 0.5) / nWin;
      if (f === 0 && Math.abs(px) < 1.5 && !o.noDoor) continue;
      addWindow(px, y0 + fh * 0.55, frontZ, 0);
    }
    const backZ = cz - fd / 2;
    for (let i = 0; i < Math.max(1, nWin - 1); i++) {
      const px = -fw / 2 + fw * (i + 0.5) / Math.max(1, nWin - 1);
      addWindow(px, y0 + fh * 0.55, backZ, Math.PI, false);
    }
    addWindow(0, y0 + fh * 0.55, cz + 0, Math.PI / 2, false, fw / 2);
    addWindow(0, y0 + fh * 0.55, cz + 0, -Math.PI / 2, false, fw / 2);
  }

  function addWindow(px, py, pz, ry, glow = true, side = null) {
    // lado: posições relativas a rotação ry
    let lx = px, lz = pz;
    if (side !== null) { lx = ry > 0 ? side : -side; lz = pz; }
    const yawNormal = ry;
    const base = W.clone().multiply(M4(lx, py, lz, 0, yawNormal, 0));
    const addl = (key, geo, ax, ay, az, color, opts, rz = 0) => batch.add(key, geo, base.clone().multiply(M4(ax, ay, az, 0, 0, rz)), color, opts);
    addl('timber', boxGeo(1.25, 1.55, 0.2, 2), 0, 0, 0.08, beam, { jitter: 0.05 });
    const lit = rnd() > 0.12;
    addl(lit ? 'glow' : 'plain', new THREE.PlaneGeometry(0.88, 1.2), 0, 0, 0.19, lit ? hdr(2.6 + rnd() * 0.5, 1.75 + rnd() * 0.3, 0.75) : new THREE.Color('#5b86a8'));
    addl('timber', boxGeo(0.07, 1.2, 0.07, 2), 0, 0, 0.21, beam);
    addl('timber', boxGeo(0.88, 0.07, 0.07, 2), 0, 0.05, 0.21, beam);
    // peitoril + persianas
    addl('stone', boxGeo(1.55, 0.18, 0.4, 2), 0, -0.82, 0.18, stone);
    const sc = new THREE.Color(shutters).offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.06);
    for (const s of [-1, 1]) addl('planks', boxGeo(0.46, 1.5, 0.08, 1.5), s * 0.86, 0, 0.12, sc, { jitter: 0.04 }, s * 0.08);
    if (flowers && rnd() > 0.5) {
      addl('timber', boxGeo(1.3, 0.28, 0.34, 2), 0, -0.98, 0.3, '#6b3f22');
      const fc = ['#ff6f91', '#ffd24a', '#ff8a4a', '#fff3c2', '#b17dff'][(rnd() * 5) | 0];
      for (let i = 0; i < 6; i++) addl('plain', new THREE.IcosahedronGeometry(0.13, 0), -0.5 + i * 0.2, -0.78, 0.32, i % 2 ? fc : '#4f8f3b', { jitter: 0.1 });
    }
    if (side === null && ry === 0) lights.push({ x: W.elements[12] + lx, y: W.elements[13] + py, z: W.elements[14] + lz });
  }

  // porta com arco, degrau e batente grosso
  if (!o.noDoor) {
    const fd1 = d + (floors > 1 ? 0 : 0);
    const dz = d / 2 + 0.04;
    put('timber', boxGeo(2.3, 0.4, 0.45, 2), 0, base + 2.45, dz, 0, 0, 0, beam);
    for (const s of [-1, 1]) put('timber', boxGeo(0.4, 2.45, 0.42, 2), s * 1.05, base + 1.22, dz, 0, 0, 0, beam);
    put('planks', boxGeo(1.7, 2.3, 0.14, 1.5), 0, base + 1.17, dz - 0.04, 0, 0, 0, '#7b4a2b', { jitter: 0.05 });
    // arco da porta
    const arch = new THREE.CylinderGeometry(0.85, 0.85, 0.16, 14, 1, false, 0, Math.PI);
    arch.rotateX(Math.PI / 2); arch.rotateZ(0);
    put('planks', arch, 0, base + 2.3, dz - 0.04, 0, 0, 0, '#7b4a2b');
    put('metal', boxGeo(0.25, 0.1, 0.1, 1), 0.55, base + 1.2, dz + 0.08, 0, 0, 0, '#2a2a2a');
    put('stone', boxGeo(2.8, 0.32, 1.1, 2), 0, base - 0.5, dz + 0.5, 0, 0, 0, stone, { jitter: 0.06 });
    put('stone', boxGeo(2.2, 0.32, 0.8, 2), 0, base - 0.75, dz + 1.0, 0, 0, 0, stone, { jitter: 0.06 });
    lights.push({ x: W.elements[12] + Math.sin(rot) * (d / 2 + 0.6), y: W.elements[13] + base + 2.8, z: W.elements[14] + Math.cos(rot) * (d / 2 + 0.6), door: true });
  }
  const doorLocal = new THREE.Vector3(0, 0, d / 2 + 2.2).applyMatrix4(W);

  // telhado grande e acolhedor
  const topY = base + floors * fh;
  const span = gableFront ? w : d + (floors > 1 ? jetty + 0.3 : 0);
  const ridgeLen = gableFront ? d + (floors > 1 ? jetty : 0) : w;
  const rise = (span / 2) * (1.02 + rnd() * 0.15) + 0.3;
  const rc = new THREE.Color(roof).offsetHSL((rnd() - 0.5) * 0.015, 0, (rnd() - 0.5) * 0.04);
  const roofParts = roofSlabs(span, ridgeLen, rise, 0.95, 0.4);
  // eixo da cumeeira: slabs ficam ao longo de Z (cumeeira em Z); se não gableFront, giramos 90°
  const rry = gableFront ? 0 : Math.PI / 2;
  const roofCz = gableFront ? (floors > 1 ? jetty / 2 : 0) : (floors > 1 ? jetty / 2 : 0);
  const roofCx = 0;
  const rm = (gx, gy, gz) => W.clone().multiply(M4(roofCx, topY + 0.1, roofCz, 0, rry, 0));
  for (const g of roofParts.geos) batch.add('roof', g, rm(), rc, { jitter: 0.03, ao: { y0: y + topY, y1: y + topY + 2.4, amount: 0.22 } });
  // cumeeira
  batch.add('timber', boxGeo(0.5, 0.42, ridgeLen + 1.5, 2), W.clone().multiply(M4(roofCx, topY + 0.1 + roofParts.ridgeY + 0.02, roofCz, 0, rry, 0)), beam);
  // empenas (reboco) nas duas extremidades
  const frontZ = d / 2 + (floors > 1 ? jetty + 0.1 : 0), backZ = -d / 2 - (floors > 1 ? 0.1 : 0);
  for (const s of [-1, 1]) {
    const gg = gableGeo(span + 0.2, roofParts.ridgeY + 0.05, 0.3, 3.2);
    const gz = s > 0 ? frontZ - 0.1 : backZ + 0.1;
    const m = gableFront
      ? W.clone().multiply(M4(0, topY, gz, 0, s > 0 ? 0 : Math.PI, 0))
      : W.clone().multiply(M4(s * (w / 2 - 0.05), topY, roofCz, 0, s * Math.PI / 2, 0));
    batch.add('wall', gg, m, new THREE.Color(wall).multiplyScalar(0.97));
    const bz = s > 0 ? frontZ + 0.05 : backZ - 0.05;
    const bm = gableFront
      ? W.clone().multiply(M4(0, topY + 0.18, bz, 0, s > 0 ? 0 : Math.PI, 0))
      : W.clone().multiply(M4(s * (w / 2 + 0.05), topY + 0.18, roofCz, 0, s * Math.PI / 2, 0));
    batch.add('timber', boxGeo(span + 0.5, 0.34, 0.34, 2), bm, beam);
    const az = s > 0 ? frontZ + 0.12 : backZ - 0.12;
    const am = gableFront
      ? W.clone().multiply(M4(0, topY + 1.2, az, 0, s > 0 ? 0 : Math.PI, 0))
      : W.clone().multiply(M4(s * (w / 2 + 0.2), topY + 1.2, roofCz, 0, s * Math.PI / 2, 0));
    if (roofParts.ridgeY > 2.4) {
      batch.add('timber', boxGeo(1.0, 1.2, 0.18, 2), am, beam);
      batch.add('glow', new THREE.PlaneGeometry(0.66, 0.9), am.clone().multiply(M4(0, 0, 0.1)), hdr(2.5, 1.65, 0.7));
    }
  }
  // chaminé
  let chim = null;
  if (chimney) {
    const cx = (rnd() > 0.5 ? 1 : -1) * w * 0.28, cz2 = roofCz + (gableFront ? 0 : 0);
    const chH = roofParts.ridgeY + 1.3;
    batch.add('stone', boxGeo(1.05, chH, 1.05, 2), W.clone().multiply(M4(cx, topY + chH / 2 - 0.3, roofCz, 0, 0, 0)), stone, { jitter: 0.08 });
    batch.add('stone', boxGeo(1.3, 0.28, 1.3, 2), W.clone().multiply(M4(cx, topY + chH - 0.2, roofCz, 0, 0, 0)), '#8d8070');
    const p = new THREE.Vector3(cx, topY + chH + 0.1, roofCz).applyMatrix4(W);
    chim = { x: p.x, y: p.y, z: p.z };
  }
  if (signText) {
    const s = signMesh(signText, { w: 2.5, h: 0.75 });
    const sp = new THREE.Vector3(1.4 + w / 2 * 0.0, y + base + 3.3, 0).applyMatrix4(M4(x, 0, z, 0, rot, 0));
    // placa pendurada ao lado da porta
    const local = new THREE.Vector3(w / 2 - 1.6, base + 3.55, d / 2 + 0.9).applyMatrix4(W);
    s.position.copy(local); s.rotation.y = rot;
    extras.push(s);
    // suporte
    batch.add('metal', boxGeo(0.12, 0.12, 1.1, 1), W.clone().multiply(M4(w / 2 - 1.6, base + 3.95, d / 2 + 0.5, 0, 0, 0)), '#2d2a28');
    batch.add('metal', boxGeo(0.06, 0.5, 0.06, 1), W.clone().multiply(M4(w / 2 - 2.6, base + 3.7, d / 2 + 0.9, 0, 0, 0)), '#2d2a28');
  }
  return { colliders, door: { x: doorLocal.x, z: doorLocal.z }, topY: y + topY, extras, chimney: chim, lights, rise: roofParts.ridgeY };
}

/** Poste com lanterna brilhante. Retorna posição da luz. */
export function addLanternPost(batch, x, y, z, { h = 3.1, color = '#4a3020' } = {}) {
  batch.add('timber', cylGeo(0.09, 0.14, h, 8), M4(x, y + h / 2, z), color);
  batch.add('metal', boxGeo(0.7, 0.07, 0.07, 1), M4(x + 0.28, y + h - 0.12, z), '#26231f');
  const lx = x + 0.55, ly = y + h - 0.45;
  batch.add('metal', boxGeo(0.34, 0.06, 0.34, 1), M4(lx, ly - 0.27, z), '#26231f');
  batch.add('metal', boxGeo(0.34, 0.06, 0.34, 1), M4(lx, ly + 0.27, z), '#26231f');
  batch.add('glow', new THREE.IcosahedronGeometry(0.22, 1), M4(lx, ly, z, 0, 0, 0, 1, 1.25, 1), hdr(3.6, 2.3, 0.9));
  batch.add('metal', new THREE.ConeGeometry(0.28, 0.2, 4), M4(lx, ly + 0.4, z, 0, Math.PI / 4), '#26231f');
  return { x: lx, y: y + h - 0.45, z };
}

export function addBarrel(batch, x, y, z, s = 1, rot = 0) {
  const g = new THREE.CylinderGeometry(0.46, 0.4, 0.95, 10);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i); const k = 1 + 0.18 * (1 - Math.abs(yy) / 0.48 * 0.0 - (yy / 0.48) ** 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  batch.add('planks', g, M4(x, y + 0.48 * s, z, 0, rot, 0, s), '#a97a4e', { jitter: 0.06 });
  for (const yy of [-0.3, 0.3]) batch.add('metal', new THREE.TorusGeometry(0.5, 0.035, 5, 12).rotateX(Math.PI / 2), M4(x, y + (0.48 + yy) * s, z, 0, rot, 0, s), '#2c2a28');
}
export function addCrate(batch, x, y, z, s = 1, rot = 0, color = '#b3844f') {
  batch.add('planks', boxGeo(0.9 * s, 0.8 * s, 0.9 * s, 1), M4(x, y + 0.4 * s, z, 0, rot, 0), color, { jitter: 0.05 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.12 * s, 0.84 * s, 0.12 * s, 1), M4(x, y + 0.4 * s, z, 0, rot, 0).multiply(M4(sx * 0.42 * s, 0, sz * 0.42 * s)), '#5a3a22');
}
export function addSack(batch, x, y, z, color = '#d8c394', rot = 0) {
  const g = new THREE.SphereGeometry(0.42, 7, 6); g.scale(1, 1.15, 0.85);
  batch.add('cloth', g, M4(x, y + 0.4, z, 0, rot, 0), color, { jitter: 0.07 });
  batch.add('cloth', new THREE.ConeGeometry(0.16, 0.25, 5), M4(x, y + 0.88, z, 0, rot, 0), color);
}
export function addBasketOf(batch, x, y, z, fruitColor = '#ff9a2a', rot = 0) {
  batch.add('planks', new THREE.CylinderGeometry(0.55, 0.4, 0.45, 9, 1, true), M4(x, y + 0.23, z, 0, rot, 0), '#9a6b3a', { jitter: 0.05 });
  const rnd = mulberry32(Math.floor(x * 31 + z * 17));
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.28, r = rnd() * 0.32;
    batch.add('plain', new THREE.IcosahedronGeometry(0.17, 1), M4(x + Math.cos(a) * r, y + 0.5 + rnd() * 0.12, z + Math.sin(a) * r), new THREE.Color(fruitColor).offsetHSL((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.08), { jitter: 0.05 });
  }
}

/** Barraca de mercado com toldo listrado. Retorna { colliders, extras } (toldo é malha avulsa com textura própria) */
export function buildStall(batch, { x, y, z, rot = 0, w = 4.2, d = 2.4, c1 = '#d9482b', c2 = '#f6e7c1', goods = 'oranges' }) {
  const W = M4(x, y, z, 0, rot, 0);
  const put = (key, geo, px, py, pz, color, opts, rx = 0, ry = 0, rz = 0) => batch.add(key, geo, W.clone().multiply(M4(px, py, pz, rx, ry, rz)), color, opts);
  for (const sx of [-1, 1]) {
    put('timber', boxGeo(0.2, 3.1, 0.2, 2), sx * (w / 2 - 0.1), 1.55, d / 2 - 0.1, '#5a3a22');
    put('timber', boxGeo(0.2, 3.5, 0.2, 2), sx * (w / 2 - 0.1), 1.75, -d / 2 + 0.1, '#5a3a22');
  }
  put('planks', boxGeo(w, 0.15, 1.0, 1.5), 0, 1.0, d / 2 - 0.55, '#c08f5a', { jitter: 0.05 });
  put('planks', boxGeo(w - 0.3, 0.9, 0.8, 1.5), 0, 0.5, d / 2 - 0.55, '#a8774a', { jitter: 0.05 });
  put('planks', boxGeo(w - 0.1, 2.0, 0.1, 1.5), 0, 1.0, -d / 2 + 0.1, '#8a5d37', { jitter: 0.05 });
  put('planks', boxGeo(w - 0.4, 0.1, 0.5, 1.5), 0, 1.3, -d / 2 + 0.35, '#c08f5a');
  put('planks', boxGeo(w - 0.4, 0.1, 0.5, 1.5), 0, 1.9, -d / 2 + 0.35, '#c08f5a');
  // mercadorias
  const rnd = mulberry32(Math.floor(x * 7 + z * 3));
  const fruit = { oranges: '#ff9422', apples: '#d9402a', fish: '#9fc0cf', bread: '#d89a50', cloth: '#7b5cc4' }[goods] || '#ff9422';
  for (let i = 0; i < 4; i++) {
    const px = -w / 2 + 0.7 + i * (w - 1.4) / 3;
    put('planks', new THREE.CylinderGeometry(0.5, 0.38, 0.4, 9, 1, true), px, 1.28, d / 2 - 0.55, '#9a6b3a');
    for (let k = 0; k < 7; k++) {
      const a = rnd() * 6.28, r = rnd() * 0.3;
      if (goods === 'cloth') put('cloth', new THREE.BoxGeometry(0.5, 0.2, 0.4), px + Math.cos(a) * r, 1.4 + k * 0.05, d / 2 - 0.55 + Math.sin(a) * r, ['#d9482b', '#2d7fb8', '#f2c14e', '#7b5cc4'][(i + k) % 4], { jitter: 0.08 });
      else put('plain', new THREE.IcosahedronGeometry(goods === 'fish' ? 0.14 : 0.17, 1), px + Math.cos(a) * r, 1.5 + rnd() * 0.08, d / 2 - 0.55 + Math.sin(a) * r, new THREE.Color(fruit).offsetHSL((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.1), { jitter: 0.05 });
    }
  }
  addBarrel(batch, x + Math.cos(rot) * (w / 2 + 0.7), y, z - Math.sin(rot) * (w / 2 + 0.7), 0.9);
  // toldo (malha avulsa, textura listrada)
  const geo = new THREE.PlaneGeometry(w + 1.2, d + 1.6, 12, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i); const py = p.getY(i); p.setZ(i, Math.sin(px * 3.0) * 0.06); }
  const mat = stylize(new THREE.MeshStandardMaterial({ map: TX.stripeTexture(c1, c2), roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.4 }), { rim: 0.5 });
  mat.map.repeat.set(w / 3.2, 1);
  const awn = new THREE.Mesh(geo, mat);
  awn.rotation.set(-Math.PI / 2 + 0.34, 0, 0);
  awn.position.set(0, 3.45, 0.2);
  awn.castShadow = true; awn.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(awn);
  // franjas pendentes
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.2, 0.35), new THREE.MeshStandardMaterial({ map: TX.stripeTexture(c1, c2), roughness: 0.9, side: THREE.DoubleSide }));
  fr.material.map = fr.material.map.clone(); fr.material.map.repeat.set(w / 1.6, 1); fr.material.map.needsUpdate = true;
  fr.position.set(0, 2.9, d / 2 + 0.55); fr.rotation.x = 0.0; fr.castShadow = true;
  grp.add(fr);
  grp.position.set(x, y, z); grp.rotation.y = rot;
  return { colliders: [{ cx: x, cz: z, hw: w / 2 + 0.1, hd: d / 2 + 0.1, rot, h: 3.5 }], extras: [grp] };
}

/** Barco a remo/vela de casco pintado */
export function buildBoat({ color = '#b5532f', trim = '#f1d9a0', length = 5.4, sail = null, flag = null, seed = 1 } = {}) {
  const grp = new THREE.Group();
  const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(x);
    z *= 0.46 * (1 - 0.82 * Math.pow(ax, 2.4));
    y = y * 0.5 + 0.35 * Math.pow(ax, 2.2);
    x *= length / 2;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 2);
  const hullMat = stylize(new THREE.MeshStandardMaterial({ color, map: TX.planksTexture(), roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.5 }), { rim: 0.4 });
  const hull = new THREE.Mesh(g, hullMat); hull.castShadow = true; hull.receiveShadow = true; hull.position.y = 0.45;
  grp.add(hull);
  // borda de remate
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 5, 24, Math.PI).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: trim, roughness: 0.7 }));
  rim.scale.set(length / 2, 0.46, 1); rim.rotation.y = 0; rim.position.y = 0.45 + 0.35 * 0 + 0.0;
  // banco e remos
  const plank = new THREE.MeshStandardMaterial({ map: TX.planksTexture(), color: '#caa070', roughness: 0.85 });
  for (const bx of [-length * 0.2, length * 0.12]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 1.2), plank); b.position.set(bx, 0.55, 0); b.castShadow = true; grp.add(b); }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(length * 0.7, 0.06, 0.7), plank); floor.position.y = 0.2; grp.add(floor);
  if (sail) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.4, 7), new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 0.9 }));
    mast.position.set(length * 0.05, 2.5, 0); mast.castShadow = true; grp.add(mast);
    const sg = new THREE.PlaneGeometry(2.6, 3.4, 8, 8); const sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((sp.getX(i) + 1.3) * 1.5) * 0.35 * (1 - (sp.getY(i) + 1.7) / 3.4 * 0.0));
    sg.computeVertexNormals();
    const sm = stylize(new THREE.MeshStandardMaterial({ color: sail, map: TX.clothTexture(), roughness: 0.9, side: THREE.DoubleSide }), { rim: 0.5 });
    const s = new THREE.Mesh(sg, sm); s.position.set(length * 0.05 + 1.35, 2.6, 0); s.castShadow = true; grp.add(s);
    if (flag) {
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5, 6, 1), stylize(new THREE.MeshStandardMaterial({ map: TX.flagTexture(flag[0], flag[1], flag[2] || 'diag'), side: THREE.DoubleSide, roughness: 0.9 }), { rim: 0.2, wind: 'flag', windAmp: 0.12 }));
      fl.geometry.translate(0.45, 0, 0); fl.position.set(length * 0.05, 4.55, 0); grp.add(fl);
    }
  }
  grp.userData.phase = seed * 1.7;
  return grp;
}

/** Marco de pedra com runas brilhantes (fração gravada) */
export function buildStoneMarker(label = '1/4') {
  const grp = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), new THREE.MeshStandardMaterial({ map: TX.stoneTexture(), color: '#b8ae9a', roughness: 0.95, flatShading: true }));
  rock.scale.set(1.0, 0.35, 1.0); rock.position.y = 0.2; rock.castShadow = true; rock.receiveShadow = true; grp.add(rock);
  const slab = new THREE.Mesh(boxGeo(1.5, 2.6, 0.6, 2), stylize(new THREE.MeshStandardMaterial({ map: TX.runeTexture(label), roughness: 0.9, envMapIntensity: 0.4, emissive: new THREE.Color('#ffb13a'), emissiveMap: TX.runeTexture(label), emissiveIntensity: 0.12 }), { rim: 0.4 }));
  // boxGeo UV é em mundo; precisamos de UV 0..1 na face frontal
  const uv = slab.geometry.attributes.uv, p = slab.geometry.attributes.position, n = slab.geometry.attributes.normal;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) / 1.5) + 0.5, (p.getY(i) / 2.6) + 0.5);
  slab.position.y = 1.5; slab.castShadow = true; slab.receiveShadow = true;
  // pontas arredondadas: topo achatado em cunha
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.7, 4), new THREE.MeshStandardMaterial({ map: TX.stoneTexture(), color: '#b8ae9a', roughness: 0.95, flatShading: true }));
  cap.rotation.y = Math.PI / 4; cap.scale.set(1, 1, 0.45); cap.position.y = 3.15; cap.castShadow = true;
  grp.add(slab, cap);
  const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTexture('rgba(255,215,120,1)', 'rgba(255,170,60,0.4)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.0 }));
  light.scale.setScalar(3.2); light.position.y = 1.7; light.position.z = 0.5;
  grp.add(light);
  grp.userData.glow = light;
  grp.userData.slab = slab;
  return grp;
}

/** Cristal brilhante estilizado (Coração / selos / mira) */
export function buildCrystal({ color = '#4aa9ff', core = '#b6e6ff', size = 1, points = 6, violetCore = false } = {}) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92, flatShading: true });
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 * size, 0), mat);
  body.scale.set(0.7, 1.5, 0.7); grp.add(body);
  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 * size, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(core).multiplyScalar(2.2) }));
  inner.scale.set(0.7, 1.5, 0.7); grp.add(inner);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTexture('rgba(190,230,255,1)', 'rgba(80,160,255,0.4)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }));
  halo.scale.setScalar(4 * size); grp.add(halo);
  grp.userData = { body, inner, halo };
  return grp;
}

/** Rocha achatada, facetada, pintada */
export function rockGeometry(seed = 1, detail = 1) {
  const rnd = mulberry32(seed);
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + (Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 2) * 0.5 + 0.5) * 0.4 + rnd() * 0.04;
    p.setXYZ(i, x * k * 1.15, Math.max(y, -0.35) * k * 0.78, z * k);
  }
  g.computeVertexNormals();
  return g;
}
