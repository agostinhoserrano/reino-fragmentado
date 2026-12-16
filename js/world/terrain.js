// Terreno procedural contínuo: baía e porto ao sul, escadaria, planalto da floresta ao norte, ravina.
import * as THREE from 'three';
import { fbm, smoothstep, lerp, clamp, distToPolyline } from '../lib/noise.js?v=d39fd54fb3';
import { worldMaterials } from '../lib/materials.js?v=d39fd54fb3';
import * as L from './layout.js?v=d39fd54fb3';
import { skyGround } from './island-shape.js?v=d39fd54fb3';

export const state = { bridgeRepaired: false };

const shoreZ = x => 60 + 0.0034 * x * x + 26 * Math.exp(-(((x - 98) / 20) ** 2)) + 9 * Math.exp(-(((x + 120) / 24) ** 2)) + (fbm(x * 0.03, 3.3, 3, 7) - 0.5) * 7;

function portMask(x, z) {
  // 1 dentro da área plana do porto
  const ax = 1 - smoothstep(92, 118, Math.abs(x));
  const az = 1 - smoothstep(-4, -9, z);
  const sh = shoreZ(x);
  const ad = smoothstep(sh - 6, sh - 14, z) ; // longe do mar
  return ax * az * ad;
}

export function stairStepY(z) {
  const S = L.STAIRS;
  const n = clamp(Math.ceil((S.zBottom - z) / 1.0), 0, S.steps);
  return L.PLATEAU_PORT + n * S.rise;
}
function stairRampY(z) {
  const S = L.STAIRS;
  return L.PLATEAU_PORT + clamp((S.zBottom - z) / (S.zBottom - S.zTop), 0, 1) * (S.steps * S.rise);
}

/** Altura do terreno puro (sem escadas/píeres/ponte) */
export function terrainHeight(x, z) {
  const sh = shoreZ(x);
  const d = sh - z;               // >0 em terra
  // perfil da praia
  const beach = lerp(-6, 0.3, smoothstep(-30, 2.2, d));
  let h = lerp(beach, L.PLATEAU_PORT, smoothstep(3, 17, d));
  if (d < -30) h = -6 + (d + 30) * 0.02;
  const pm = portMask(x, z);
  // ondulação suave fora do porto
  const rough = (fbm(x * 0.045, z * 0.045, 4, 3) - 0.5) * 2;
  h += rough * 0.5 * (1 - pm) * smoothstep(2, 14, d);

  // falésia norte e planalto da floresta
  const cliff = smoothstep(-5, -19, z);
  h += (L.PLATEAU_FOREST - L.PLATEAU_PORT) * cliff;
  if (z < -19) {
    const mainDist = distToPolyline(x, z, L.FOREST_PATHS[0].pts);
    const flat = smoothstep(2.5, 9, mainDist);       // perto da trilha principal o chão é mais plano
    const hills = (fbm(x * 0.021 + 9, z * 0.021 - 4, 4, 5) - 0.5) * 9 + (fbm(x * 0.07, z * 0.07, 3, 12) - 0.5) * 2.2;
    h += hills * (0.25 + 0.75 * flat) * smoothstep(-19, -36, z);
    // clareira e lagoa
    const dc = Math.hypot(x - L.CLEARING.x, z - L.CLEARING.z);
    const cl = 1 - smoothstep(L.CLEARING.r * 0.5, L.CLEARING.r, dc);
    h = lerp(h, L.PLATEAU_FOREST - 0.3, cl * 0.85);
    const dl = Math.hypot(x - L.LAGOON.x, z - L.LAGOON.z);
    h -= 2.4 * (1 - smoothstep(L.LAGOON.r * 0.55, L.LAGOON.r * 1.18, dl));
    // ravina
    const dz = Math.abs(z - L.RAVINE.z);
    h -= L.RAVINE.depth * (1 - smoothstep(L.RAVINE.half - 2.2, L.RAVINE.half + 2.2, dz));
    // beira norte (Estrada Velha): chão firme e plano até a borda, onde começa a ponte de pedra
    h = lerp(h, L.PLATEAU_FOREST, smoothstep(-222, -240, z) * (1 - smoothstep(9, 22, Math.abs(x - 31))));
  }
  // paredes de montanha nas bordas
  // montanhas só em volta da baía (sul); a leste, a oeste e ao norte a ilha acaba em falésia sobre o mar de nuvens
  const bayWall = smoothstep(20, 46, z);
  h += 70 * smoothstep(104, 150, Math.abs(x)) * bayWall;
  const voidK = Math.max(smoothstep(112, 124, Math.abs(x)) * (1 - bayWall), smoothstep(-249, -256, z));
  h = lerp(h, -80, voidK);
  // vale cavado para a escadaria
  const S = L.STAIRS;
  if (z < S.zBottom + 1 && z > S.zTop - 0.5) {
    const cw = 1 - smoothstep(S.halfWidth, S.halfWidth + 1.6, Math.abs(x - S.x));
    const ramp = stairRampY(z) - 0.12;
    // fora do trecho da escadaria (topo) volta suavemente
    const upper = smoothstep(S.zTop - 2.5, S.zTop + 1.5, z);
    h = lerp(h, Math.min(h, ramp), cw * (z > S.zBottom ? 0 : 1));
  }
  return h;
}

/** Altura efetiva onde o jogador pisa: terreno + escada + decks + ponte */
export function groundY(x, z) {
  let h = terrainHeight(x, z);
  const S = L.STAIRS;
  if (Math.abs(x - S.x) < S.halfWidth && z < S.zBottom + 0.01 && z > S.zTop - 1.5) h = Math.max(h, z < S.zTop ? L.PLATEAU_FOREST : stairStepY(z));
  for (const p of L.PIERS) if (Math.abs(x - p.x) < p.w / 2 && z > p.z0 - 0.2 && z < p.z1) h = Math.max(h, p.y);
  const B = L.BRIDGE;
  if (state.bridgeRepaired && Math.abs(x - B.x) < B.w / 2 && z < B.z0 + 1.0 && z > B.z1 - 1.0) h = Math.max(h, B.y);
  { const g = skyGround(x, z); if (g > h) h = g; }       // ilhas flutuantes e pontes
  return h;
}

export function slopeAt(x, z) {
  const e = 0.8;
  const dx = terrainHeight(x + e, z) - terrainHeight(x - e, z), dz = terrainHeight(x, z + e) - terrainHeight(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

export function pathWeight(x, z) {
  // trilhas de terra na floresta
  let w = 0;
  if (z < -26) {
    for (const p of L.FOREST_PATHS) {
      const d = distToPolyline(x, z, p.pts);
      w = Math.max(w, 1 - smoothstep(p.w * 0.5 - 0.2, p.w * 0.5 + 1.0, d));
    }
  }
  return w;
}

export function streetWeight(x, z) {
  if (z < -8 || z > 80) return 0;
  let w = 0;
  const dp = Math.hypot(x - L.PLAZA.x, z - L.PLAZA.z);
  w = Math.max(w, 1 - smoothstep(L.PLAZA.r - 0.5, L.PLAZA.r + 0.5, dp));
  for (const s of L.STREETS) {
    const d = distToPolyline(x, z, s.pts);
    w = Math.max(w, 1 - smoothstep(s.w * 0.5 - 0.3, s.w * 0.5 + 0.4, d));
  }
  return w;
}

const C = n => new THREE.Color(n);
const cGrassA = C('#8fbd42'), cGrassB = C('#b4d05a'), cGrassC = C('#6a9d36'), cFor1 = C('#4f8a35'), cFor2 = C('#6c9a3c'), cFor3 = C('#7a7a3a'), cMoss = C('#3f7a3a');
const cSand = C('#f0d89e'), cWet = C('#bba26c'), cSea1 = C('#2f8c92'), cSea2 = C('#1c5e78'), cDirt = C('#c79258'), cDirtEdge = C('#9a6f3f');
const cRock = C('#8d8274'), cRockD = C('#5b5262'), cStreet = C('#b79a72'), cPortGrass = C('#a3bc5a'), cMud = C('#7a5a3a');
const tmpc = new THREE.Color();

export function terrainColor(x, z, h, slope, out = tmpc) {
  const n1 = fbm(x * 0.06, z * 0.06, 3, 21), n2 = fbm(x * 0.17 + 5, z * 0.17, 2, 22), n3 = fbm(x * 0.5, z * 0.5, 2, 23);
  out.copy(cGrassA).lerp(cGrassB, smoothstep(0.35, 0.7, n1)).lerp(cGrassC, smoothstep(0.55, 0.85, n2) * 0.7);
  const forestF = smoothstep(-12, -34, z);
  if (forestF > 0) {
    tmpc2.copy(cFor1).lerp(cFor2, smoothstep(0.4, 0.75, n1)).lerp(cMoss, smoothstep(0.55, 0.9, n2) * 0.6).lerp(cFor3, smoothstep(0.7, 0.95, n3) * 0.35);
    out.lerp(tmpc2, forestF);
  }
  // porto: grama mais suave e seca
  const pm = (1 - forestF) * smoothstep(60, 40, z) * 0.5;
  out.lerp(cPortGrass, pm);
  // praias
  const sandF = 1 - smoothstep(0.55, 1.5, h);
  out.lerp(cSand, sandF * 0.95);
  out.lerp(cWet, (1 - smoothstep(-0.05, 0.4, h)) * 0.85);
  out.lerp(cSea1, 1 - smoothstep(-2.2, -0.2, h));
  out.lerp(cSea2, 1 - smoothstep(-5.5, -2.2, h));
  // trilhas e ruas
  const pw = pathWeight(x, z);
  if (pw > 0) { tmpc3.copy(cDirt).lerp(cDirtEdge, smoothstep(0.7, 0.2, pw) * 0.9).multiplyScalar(0.92 + n3 * 0.2); out.lerp(tmpc3, Math.min(1, pw * 1.1)); }
  const sw = streetWeight(x, z);
  if (sw > 0) out.lerp(cStreet, sw);
  // lagoa: lama
  const dl = Math.hypot(x - L.LAGOON.x, z - L.LAGOON.z);
  out.lerp(cMud, (1 - smoothstep(L.LAGOON.r * 0.9, L.LAGOON.r * 1.35, dl)) * 0.6);
  // rochas em declives
  const rk = smoothstep(0.55, 1.1, slope);
  out.lerp(cRock, rk).lerp(cRockD, smoothstep(1.2, 2.2, slope) * 0.7);
  // flancos das montanhas: musgo e bosque ralo sobre a rocha
  if (h > 5 && rk > 0) out.lerp(cFor1, smoothstep(0.3, 0.8, n2) * 0.45 * rk).multiplyScalar(0.9 + n3 * 0.25);
  // fundo da ravina
  if (z < -148 && z > -172 && h < 4) out.lerp(cRockD, 0.5);
  return out;
}
const tmpc2 = new THREE.Color(), tmpc3 = new THREE.Color();

/**
 * Terreno em blocos (chunks) com 3 níveis de detalhe e saias contra rachaduras.
 * Cada bloco é frustum-culled; o nível é escolhido pela distância ao centro do bloco.
 * LOD: 0 = célula `cell` (perto), 1 = 2x, 2 = 4x (longe). Retorna Group com userData.update(camPos).
 */
export function createTerrain({ cell = 1.6, chunkX = 60, chunkZ = 70, lodDist = [85, 190] } = {}) {
  const B = { minX: -270, maxX: 270, minZ: -340, maxZ: 150 };
  const mat = worldMaterials().ground;
  const group = new THREE.Group(); group.name = 'terrain';
  const SKIRT = 2.2;
  function build(x0, z0, w, d, c) {
    const nx = Math.max(1, Math.round(w / c)), nz = Math.max(1, Math.round(d / c)), cx = w / nx, cz = d / nz;
    const sx = nx + 3, sz = nz + 3;                 // grade com anel extra: [-1..nx+1] (anel -1 e nx+1 = saia; também serve de vizinhança p/ normais)
    const H = new Float32Array(sx * sz);
    for (let j = 0; j < sz; j++) for (let k = 0; k < sx; k++) H[j * sx + k] = terrainHeight(x0 + (k - 1) * cx, z0 + (j - 1) * cz);
    // vértices: (nx+1)x(nz+1) internos + saia (perímetro duplicado, rebaixado)
    const vx = nx + 1, vz = nz + 1, nv = vx * vz, per = 2 * (vx + vz) - 4, total = nv + per;
    const pos = new Float32Array(total * 3), col = new Float32Array(total * 3), uv = new Float32Array(total * 2), nor = new Float32Array(total * 3);
    const put = (vi, k, j, drop) => {
      const x = x0 + k * cx, z = z0 + j * cz, hh = H[(j + 1) * sx + (k + 1)];
      const hl = H[(j + 1) * sx + k], hr = H[(j + 1) * sx + k + 2], hu = H[j * sx + k + 1], hd = H[(j + 2) * sx + k + 1];
      const slope = Math.hypot(hr - hl, hd - hu) / (2 * c);
      terrainColor(x, z, hh, slope, tmpc);
      pos[vi * 3] = x; pos[vi * 3 + 1] = hh - drop; pos[vi * 3 + 2] = z;
      col[vi * 3] = tmpc.r; col[vi * 3 + 1] = tmpc.g; col[vi * 3 + 2] = tmpc.b;
      uv[vi * 2] = x / 7; uv[vi * 2 + 1] = z / 7;
      const nxv = hl - hr, nzv = hu - hd, ny = 2 * c, il = 1 / Math.hypot(nxv, ny, nzv);
      nor[vi * 3] = nxv * il; nor[vi * 3 + 1] = ny * il; nor[vi * 3 + 2] = nzv * il;
    };
    for (let j = 0; j < vz; j++) for (let k = 0; k < vx; k++) put(j * vx + k, k, j, 0);
    const skirtIdx = new Map(); let vi = nv;
    const border = [];
    for (let k = 0; k < vx; k++) border.push([k, 0]);
    for (let j = 1; j < vz; j++) border.push([vx - 1, j]);
    for (let k = vx - 2; k >= 0; k--) border.push([k, vz - 1]);
    for (let j = vz - 2; j >= 1; j--) border.push([0, j]);
    for (const [k, j] of border) { skirtIdx.set(j * vx + k, vi); put(vi, k, j, SKIRT); vi++; }
    const idx = [];
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) { const a = j * vx + k, b = a + 1, cc = a + vx, dd = cc + 1; idx.push(a, cc, b, b, cc, dd); }
    for (let n = 0; n < border.length; n++) {
      const [k1, j1] = border[n], [k2, j2] = border[(n + 1) % border.length];
      const a = j1 * vx + k1, b = j2 * vx + k2, as = skirtIdx.get(a), bs = skirtIdx.get(b);
      idx.push(a, as, b, b, as, bs);             // ambos os lados visíveis (material pode ser FrontSide: duplica invertido)
      idx.push(a, b, as, b, bs, as);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(total > 65000 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  const chunks = [];
  for (let x0 = B.minX; x0 < B.maxX - 1e-3; x0 += chunkX) for (let z0 = B.minZ; z0 < B.maxZ - 1e-3; z0 += chunkZ) {
    const w = Math.min(chunkX, B.maxX - x0), d = Math.min(chunkZ, B.maxZ - z0);
    let solid = false; for (let a = 0; a <= 6 && !solid; a++) for (let b = 0; b <= 6; b++) if (terrainHeight(x0 + w * a / 6, z0 + d * b / 6) > -40) { solid = true; break; }
    if (!solid) continue;                                  // bloco inteiro de vazio (sob o mar de nuvens): não existe
    const holder = new THREE.Group(); holder.name = 'terrain-chunk';
    const ch = { x: x0 + w / 2, z: z0 + d / 2, r: Math.hypot(w, d) / 2, lods: [], cur: -1, x0, z0, w, d };
    ch.make = lv => { if (!ch.lods[lv]) { const m = new THREE.Mesh(build(x0, z0, w, d, cell * (1 << lv)), mat); m.receiveShadow = true; m.castShadow = false; m.visible = false; m.name = 'terrain-lod' + lv; holder.add(m); ch.lods[lv] = m; } return ch.lods[lv]; };
    ch.make(2); ch.lods[2].visible = true; ch.cur = 2;     // base barata já pronta
    group.add(holder); chunks.push(ch);
  }
  group.userData.chunks = chunks;
  group.userData.update = cam => {
    for (const ch of chunks) {
      const dd = Math.hypot(cam.x - ch.x, cam.z - ch.z) - ch.r * 0.6;
      const lv = dd < lodDist[0] ? 0 : dd < lodDist[1] ? 1 : 2;
      if (lv !== ch.cur) { ch.make(lv); ch.lods[ch.cur].visible = false; ch.lods[lv].visible = true; ch.cur = lv; }
    }
  };
  group.userData.update({ x: 0, z: 72 });
  return group;
}
