// Floresta dos Marcos: árvores instanciadas, trilhas, marcos de pedra, ponte, lagoa, posto e Portão dos Curandeiros.
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr, addLanternPost, addBarrel, addCrate, addSack, buildStoneMarker, roofSlabs, signMesh } from '../lib/builders.js?v=d39fd54fb3';
import { worldMaterials, stylize } from '../lib/materials.js?v=d39fd54fb3';
import { InstanceSet, TreeLOD, makeUltraTreeGeometry, makeTreeGeometries, makeGrassGeometry, makeFernGeometry, makeFlowerGeometry, makeRockSet } from '../lib/vegetation.js?v=d39fd54fb3';
import { createFireflies, createLightShafts, createLagoonWater, createSparkles } from '../lib/fx.js?v=d39fd54fb3';
import * as TX from '../lib/textures.js?v=d39fd54fb3';
import { mulberry32, fbm, smoothstep, distToPolyline, lerp } from '../lib/noise.js?v=d39fd54fb3';
import * as L from './layout.js?v=d39fd54fb3';
import { terrainHeight, groundY, pathWeight, streetWeight, slopeAt } from './terrain.js?v=d39fd54fb3';

export function buildForest({ collision, sunDir, atmosphere }) {
  const mats = worldMaterials();
  const group = new THREE.Group(); group.name = 'forest';
  const rnd = mulberry32(777);
  const sets = [];
  const animated = [];
  const keyPoints = [
    ...L.FOREST_POINTS.markers, L.FOREST_POINTS.bench, L.FOREST_POINTS.post, L.FOREST_POINTS.gate, L.FOREST_POINTS.lagoonSpot,
    { x: L.NPC_POSITIONS.nara.x, z: L.NPC_POSITIONS.nara.z }, { x: 0, z: -150 }, { x: 0, z: -170 },
  ];
  const nearKey = (x, z, r) => keyPoints.some(p => Math.hypot(p.x - x, p.z - z) < r);

  // ---------- árvores ----------
  const variants = ['puffy', 'broad', 'autumn', 'pine'];
  const treeSets = {};
  for (const v of variants) {
    const g = makeTreeGeometries(v), gl = makeTreeGeometries(v, { low: true });
    const trunk = new InstanceSet(g.trunk, mats.bark, { chunk: 32, name: 'trunk-' + v, maxDist: 36, shadowDist: 18 });
    const canopy = new InstanceSet(g.canopy, mats.leaf, { chunk: 32, name: 'canopy-' + v, maxDist: 36, shadowDist: 18 });
    treeSets[v] = { trunk, canopy, lowTrunk: gl.trunk, lowCanopy: gl.canopy, ultra: makeUltraTreeGeometry(v) };
  }
  const addTree = (x, z, v, sc, ry) => {
    const y = terrainHeight(x, z);
    const col = new THREE.Color().setHSL(0.0, 0, 1);
    const tint = new THREE.Color().setHSL(0.02 + (rnd() - 0.5) * 0.08, 0.1 * rnd(), 0.92 + rnd() * 0.12);
    treeSets[v].trunk.add(x, y - 0.25, z, { ry, sx: sc * (0.9 + rnd() * 0.2), sy: sc, sz: sc, color: new THREE.Color(1, 1, 1), tilt: 0.04 });
    treeSets[v].canopy.add(x, y - 0.25, z, { ry, sx: sc * (0.92 + rnd() * 0.2), sy: sc, sz: sc, color: tint, tilt: 0.04 });
    collision.addCircle({ x, z, r: 0.42 * sc + 0.1 });
    occTrees.push([x, z, sc, y]);
  };
  const occTrees = [];
  const treePositions = [];
  const step = 5.2;
  for (let gz = -250; gz < -24; gz += step) for (let gx = -150; gx < 150; gx += step) {
    const x = gx + (rnd() - 0.5) * step * 0.95, z = gz + (rnd() - 0.5) * step * 0.95;
    const h = terrainHeight(x, z);
    if (h < 6) continue;
    if (z > -36 && Math.abs(x) < 16) continue;
    if (z < -205 && Math.abs(x - 31) < 13) continue;   // corredor aberto até a Estrada Velha (sem copas sobre a câmera)
    if (Math.abs(z - L.RAVINE.z) < L.RAVINE.half + 3.5) continue;
    if (pathWeight(x, z) > 0.02) continue;
    if (distToPolyline(x, z, L.FOREST_PATHS[0].pts) < 3.6) continue;
    if (distToPolyline(x, z, L.FOREST_PATHS[1].pts) < 2.8 || distToPolyline(x, z, L.FOREST_PATHS[2].pts) < 2.8) continue;
    if (Math.hypot(x - L.LAGOON.x, z - L.LAGOON.z) < L.LAGOON.r + 3) continue;
    if (Math.hypot(x - L.CLEARING.x, z - L.CLEARING.z) < L.CLEARING.r * 0.78 && rnd() > 0.1) continue;
    if (nearKey(x, z, 6)) continue;
    if (slopeAt(x, z) > 1.1) continue;
    const edge = smoothstep(55, 100, Math.abs(x)) + smoothstep(-225, -250, z);
    const dens = fbm(x * 0.028 + 3, z * 0.028, 3, 9) + edge * 0.5;
    if (dens < 0.36 && rnd() > 0.2) continue;
    const r = rnd();
    let v = 'puffy';
    if (x < -75 || z < -185 || fbm(x * 0.02, z * 0.02, 2, 31) > 0.62) v = r < 0.75 ? 'pine' : 'puffy';
    else if (r < 0.1) v = 'autumn'; else if (r < 0.38) v = 'broad';
    const sc = (0.9 + rnd() * 0.9) * (v === 'pine' ? 1.15 : 1) * (1 + edge * 0.4);
    addTree(x, z, v, sc, rnd() * 6.28);
    treePositions.push([x, z]);
  }
  // árvores de moldura no porto (planalto, falésia, bordas)
  const portTrees = [[-92, 8], [-98, 26], [-90, 44], [92, 4], [100, 22], [96, 40], [-22, -9], [22, -9], [-9, -12], [-82, -2], [84, -2], [-100, 60], [-38, 5], [38, 5], [-70, 20], [70, 18], [-86, 62], [90, 70]];
  portTrees.forEach(([x, z]) => addTree(x + (rnd() - 0.5) * 3, z + (rnd() - 0.5) * 3, rnd() > 0.3 ? 'puffy' : 'broad', 0.8 + rnd() * 0.5, rnd() * 6.28));
  // cume e laterais do vale da escadaria
  for (let i = 0; i < 16; i++) { const z = -8 - i * 1.7; for (const s of [-1, 1]) { const x = s * (8.5 + rnd() * 5); const y = terrainHeight(x, z); if (rnd() > 0.45) addTree(x, z, rnd() > 0.4 ? 'puffy' : 'pine', 0.9 + rnd() * 0.6, rnd() * 6.28); } }

  // ---------- grama, samambaias, flores, pedras ----------
  const grass = new InstanceSet(makeGrassGeometry(7), mats.grass, { chunk: 64, castShadow: false, name: 'grass', maxDist: 38 });
  const ferns = new InstanceSet(makeFernGeometry(), mats.fern, { chunk: 64, castShadow: false, name: 'ferns', maxDist: 46 });
  const flowers = new InstanceSet(makeFlowerGeometry(), mats.plain, { chunk: 80, castShadow: false, name: 'flowers', maxDist: 36 });
  sets.push(grass, ferns, flowers);
  const gcol = ['#ffffff', '#f4ffd0', '#e6ffa0', '#d0f0a0'];
  const addGrass = (x, z, k = 1) => { const y = terrainHeight(x, z); grass.add(x, y - 0.03, z, { ry: rnd() * 6.28, sx: (0.8 + rnd() * 0.9) * k, sy: (0.7 + rnd() * 1.1) * k, sz: (0.8 + rnd() * 0.9) * k, color: new THREE.Color(gcol[(rnd() * 4) | 0]).multiplyScalar(0.85 + rnd() * 0.25) }); };
  // floresta
  for (let z = -30; z > -255; z -= 1.9) for (let x = -130; x < 130; x += 1.9) {
    const px = x + (rnd() - 0.5) * 1.8, pz = z + (rnd() - 0.5) * 1.8;
    const h = terrainHeight(px, pz);
    if (h < 6 || pathWeight(px, pz) > 0.5) continue;
    if (Math.abs(pz - L.RAVINE.z) < L.RAVINE.half + 1.5) continue;
    if (Math.hypot(px - L.LAGOON.x, pz - L.LAGOON.z) < L.LAGOON.r * 0.9) continue;
    if (slopeAt(px, pz) > 1.2) continue;
    const dens = 0.35 + fbm(px * 0.08, pz * 0.08, 2, 14) * 0.65;
    if (rnd() > dens * 0.85) continue;
    addGrass(px, pz);
  }
  // porto: grama nos cantos (fora de ruas e casas)
  for (let z = -10; z < 66; z += 2.0) for (let x = -112; x < 112; x += 2.0) {
    const px = x + (rnd() - 0.5) * 1.8, pz = z + (rnd() - 0.5) * 1.8;
    const h = terrainHeight(px, pz);
    if (h < 0.9 || streetWeight(px, pz) > 0.02 || collision.inside(px, pz, 0.8)) continue;
    const edgeBoost = smoothstep(70, 100, Math.abs(px)) + smoothstep(-2, -12, pz);
    if (rnd() > 0.1 + edgeBoost * 0.6 + (fbm(px * 0.1, pz * 0.1, 2, 6) > 0.55 ? 0.15 : 0)) continue;
    addGrass(px, pz, 0.95);
  }
  // samambaias
  for (let z = -34; z > -252; z -= 3.8) for (let x = -130; x < 130; x += 3.8) {
    const px = x + (rnd() - 0.5) * 3.5, pz = z + (rnd() - 0.5) * 3.5;
    const h = terrainHeight(px, pz);
    if (h < 6 || pathWeight(px, pz) > 0.3 || Math.abs(pz - L.RAVINE.z) < L.RAVINE.half + 1) continue;
    if (fbm(px * 0.06 + 4, pz * 0.06, 2, 41) < 0.5 || rnd() > 0.55) continue;
    ferns.add(px, h - 0.05, pz, { ry: rnd() * 6.28, sx: 0.9 + rnd() * 0.9, sy: 0.9 + rnd() * 0.7, sz: 0.9 + rnd() * 0.9, color: new THREE.Color().setHSL(0.27 + rnd() * 0.07, 0.4, 0.78 + rnd() * 0.2) });
  }
  // flores: manchas
  const fcols = ['#ff8fb0', '#ffd84a', '#fff3c2', '#b17dff', '#ff8a4a'];
  for (let k = 0; k < 120; k++) {
    const cx = (rnd() - 0.5) * 220, cz = -40 - rnd() * 200;
    const nearPath = distToPolyline(cx, cz, L.FOREST_PATHS[0].pts) < 14 || Math.hypot(cx - L.CLEARING.x, cz - L.CLEARING.z) < 28;
    if (!nearPath && rnd() > 0.2) continue;
    if (Math.abs(cz - L.RAVINE.z) < L.RAVINE.half + 2) continue;
    const col = new THREE.Color(fcols[(rnd() * fcols.length) | 0]);
    for (let i = 0; i < 12; i++) {
      const x = cx + (rnd() - 0.5) * 6, z = cz + (rnd() - 0.5) * 6, h = terrainHeight(x, z);
      if (h < 6 || pathWeight(x, z) > 0.3 || Math.hypot(x - L.LAGOON.x, z - L.LAGOON.z) < L.LAGOON.r) continue;
      flowers.add(x, h - 0.02, z, { ry: rnd() * 6.28, sx: 0.9 + rnd() * 0.7, sy: 0.9 + rnd() * 0.7, sz: 1, color: col });
    }
  }
  // flores no porto
  for (let k = 0; k < 50; k++) {
    const x = (rnd() - 0.5) * 200, z = -4 + rnd() * 60, h = terrainHeight(x, z);
    if (streetWeight(x, z) > 0.02 || collision.inside(x, z, 0.8) || h < 1) continue;
    const col = new THREE.Color(fcols[(rnd() * fcols.length) | 0]);
    for (let i = 0; i < 7; i++) flowers.add(x + (rnd() - 0.5) * 3, h - 0.02, z + (rnd() - 0.5) * 3, { ry: rnd() * 6.28, sx: 1, sy: 1, sz: 1, color: col });
  }
  // pedras (3 geometrias)
  const rockGeos = makeRockSet();
  const rockSets = rockGeos.map((g, i) => { const s = new InstanceSet(g, mats.stone, { chunk: 150, name: 'rocks' + i, maxDist: 60, shadowDist: 14 }); sets.push(s); return s; });
  const addRock = (x, z, sc) => {
    const y = terrainHeight(x, z), k = (rnd() * 3) | 0;
    rockSets[k].add(x, y + sc * 0.05, z, { ry: rnd() * 6.28, sx: sc * (1.2 + rnd() * 0.4), sy: sc * (0.8 + rnd() * 0.4), sz: sc * (1 + rnd() * 0.3), color: new THREE.Color().setHSL(0.09 + rnd() * 0.04, 0.12, 0.8 + rnd() * 0.2) });
    if (sc > 0.7) collision.addCircle({ x, z, r: sc * 0.9, top: y + sc * 0.7 });
  };
  for (let k = 0; k < 150; k++) {
    const x = (rnd() - 0.5) * 240, z = -30 - rnd() * 220;
    if (terrainHeight(x, z) < 6 || pathWeight(x, z) > 0.2 || nearKey(x, z, 5) || Math.abs(z - L.RAVINE.z) < L.RAVINE.half + 1) continue;
    const s = 0.4 + rnd() * rnd() * 2.4; addRock(x, z, s);
    if (rnd() > 0.5) { addRock(x + 1.4 * s, z + 0.8, s * 0.55); addRock(x - 0.8 * s, z + 1.2 * s, s * 0.35); }
  }
  // pedras na beira da ravina, da lagoa, falésia e praia
  for (let k = 0; k < 40; k++) { const side = rnd() > 0.5 ? 1 : -1; const z = L.RAVINE.z + side * (L.RAVINE.half + 2.5 + rnd() * 1.5), x = (rnd() - 0.5) * 100; if (Math.abs(x) < 4) continue; addRock(x, z, 0.7 + rnd() * 1.4); }
  for (let k = 0; k < 24; k++) { const a = rnd() * 6.28; addRock(L.LAGOON.x + Math.cos(a) * (L.LAGOON.r + 0.5 + rnd() * 3), L.LAGOON.z + Math.sin(a) * (L.LAGOON.r + 0.5 + rnd() * 3), 0.5 + rnd() * 1.0); }
  for (let k = 0; k < 30; k++) { const x = -110 + rnd() * 220, z = 52 + rnd() * 40; const h = terrainHeight(x, z); if (h < -0.4 || h > 1.0 || collision.inside(x, z, 2)) continue; addRock(x, z, 0.4 + rnd() * 0.9); }
  for (let k = 0; k < 24; k++) { const s = rnd() > 0.5 ? 1 : -1; addRock(s * (7.5 + rnd() * 2), -6 - rnd() * 24, 0.8 + rnd() * 1.4); }

  // ---------- trilhas: seixos e pedras de borda ----------
  const batch = new GeoBatch({ ...mats });
  for (const p of L.FOREST_PATHS) for (let i = 1; i < p.pts.length; i++) {
    const [ax, az] = p.pts[i - 1], [bx, bz] = p.pts[i];
    const len = Math.hypot(bx - ax, bz - az), n = Math.floor(len / 1.2);
    for (let k = 0; k < n; k++) {
      const t = rnd(), x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const nx = -(bz - az) / len, nz = (bx - ax) / len, o = (p.w * 0.5 + 0.1 + rnd() * 0.5) * (rnd() > 0.5 ? 1 : -1);
      const px = x + nx * o, pz = z + nz * o, y = terrainHeight(px, pz);
      if (y < 6) continue;
      batch.add('stone', new THREE.IcosahedronGeometry(0.16 + rnd() * 0.22, 0), M4(px, y + 0.04, pz, rnd() * 3, rnd() * 3, 0, 1.2, 0.7, 1), '#b9ab94', { jitter: 0.12 });
    }
  }

  // ---------- Acampamento da Nara (entrada) ----------
  const nara = L.NPC_POSITIONS.nara;
  const cy = terrainHeight(nara.x + 4, nara.z + 1);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; batch.add('bark', cylGeo(0.3, 0.3, 1.2, 8, 1), M4(nara.x + 4 + Math.cos(a) * 1.9, cy + 0.25, nara.z + 1 + Math.sin(a) * 1.9, 0, -a, Math.PI / 2), '#8a6242'); }
  batch.add('stone', new THREE.TorusGeometry(0.9, 0.28, 5, 9).rotateX(Math.PI / 2), M4(nara.x + 4, cy + 0.15, nara.z + 1), '#7a7062', { jitter: 0.1 });
  for (let i = 0; i < 4; i++) batch.add('bark', cylGeo(0.07, 0.07, 1.1, 5, 1), M4(nara.x + 4 + (i - 1.5) * 0.15, cy + 0.4, nara.z + 1 + (i % 2) * 0.1, 0.8, i, 0), '#4a3020');
  batch.add('glow', new THREE.ConeGeometry(0.4, 0.9, 6), M4(nara.x + 4, cy + 0.5, nara.z + 1), hdr(3.8, 1.6, 0.4));
  const campFire = { x: nara.x + 4, y: cy + 0.9, z: nara.z + 1 };
  // tenda
  const tent = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.8, 4, 1, true), stylize(new THREE.MeshStandardMaterial({ map: TX.clothTexture(), color: '#6f9a4a', roughness: 0.9, side: THREE.DoubleSide }), { rim: 0.5 }));
  tent.rotation.y = Math.PI / 4; tent.scale.set(1, 1, 1.3); tent.position.set(nara.x - 4, cy + 1.4, nara.z - 1); tent.castShadow = true; group.add(tent);
  collision.addCircle({ x: nara.x - 4, z: nara.z - 1, r: 2.4 });

  // ---------- Marcos de pedra ----------
  const markers = [];
  L.FOREST_POINTS.markers.forEach((m, i) => {
    const g = buildStoneMarker(m.label); const y = terrainHeight(m.x, m.z);
    g.position.set(m.x, y, m.z); g.rotation.y = Math.atan2(-m.x * 0.2 + 3, 6) + i * 0.4;
    group.add(g); markers.push(g);
    collision.addCircle({ x: m.x, z: m.z, r: 1.0 });
    const sp = createSparkles({ count: 24, radius: 1.2, height: 3.4, color: new THREE.Color().setRGB(0.7, 2.0, 2.6), size: 0.28 });
    sp.position.set(m.x, y, m.z); group.add(sp); g.userData.sparkle = sp;
  });

  // ---------- Lagoa da clareira ----------
  const lagoon = createLagoonWater(L.LAGOON.x, L.LAGOON.z, 9.15, L.LAGOON.r);
  group.add(lagoon); animated.push(t => lagoon.userData.update(t));
  for (let i = 0; i < 28; i++) { const a = rnd() * 6.28, r = rnd() * L.LAGOON.r * 0.8; batch.add('plain', new THREE.CylinderGeometry(0.55, 0.55, 0.03, 10), M4(L.LAGOON.x + Math.cos(a) * r, 9.2, L.LAGOON.z + Math.sin(a) * r), '#5fae4a', { jitter: 0.12 }); if (rnd() > 0.7) batch.add('plain', new THREE.SphereGeometry(0.15, 6, 4), M4(L.LAGOON.x + Math.cos(a) * r, 9.3, L.LAGOON.z + Math.sin(a) * r), '#ffa8c8'); }
  // docas e junco
  batch.add('planks', boxGeo(1.8, 0.18, 6, 1.5), M4(L.LAGOON.x - L.LAGOON.r + 2.5, 9.55, L.LAGOON.z + 1, 0, 0.5, 0), '#b98a58', { jitter: 0.05 });
  const lagoonSpot = { x: L.FOREST_POINTS.lagoonSpot.x, z: L.FOREST_POINTS.lagoonSpot.z };
  for (const p of [[0, -0.4], [0, 0.6]]) for (const s of [-1, 1]) batch.add('timber', cylGeo(0.12, 0.14, 1.8, 6), M4(L.LAGOON.x - L.LAGOON.r + 2.5 + p[0] + s * 0.9, 9.0, L.LAGOON.z + 1 + p[1] * 5), '#4a3020');

  // ---------- Bancada da ponte ----------
  const bench = L.FOREST_POINTS.bench, by = terrainHeight(bench.x, bench.z);
  batch.add('planks', boxGeo(3.4, 0.2, 1.4, 1.5), M4(bench.x, by + 1.05, bench.z, 0, 0.2, 0), '#c49a62', { jitter: 0.04 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.2, 1.1, 0.2, 1), M4(bench.x + Math.cos(0.2) * sx * 1.5 + Math.sin(0.2) * sz * 0.55, by + 0.5, bench.z - Math.sin(0.2) * sx * 1.5 + Math.cos(0.2) * sz * 0.55), '#4a3020');
  for (let i = 0; i < 4; i++) batch.add('planks', boxGeo(1.6, 0.14, 0.4, 1), M4(bench.x - 3 + (i % 2) * 0.2, by + 0.1 + i * 0.16, bench.z + 1.8, 0, 0.3 * i, 0), '#b98550', { jitter: 0.05 });
  batch.add('metal', boxGeo(0.35, 0.1, 0.1, 1), M4(bench.x + 0.7, by + 1.2, bench.z), '#6a6a72'); batch.add('metal', boxGeo(0.14, 0.14, 0.14, 1), M4(bench.x + 0.45, by + 1.2, bench.z), '#6a6a72');
  batch.add('cloth', new THREE.TorusGeometry(0.28, 0.07, 6, 12).rotateX(Math.PI / 2), M4(bench.x - 0.9, by + 1.2, bench.z + 0.1), '#c9b27a');
  collision.addOBB({ cx: bench.x, cz: bench.z, hw: 1.8, hd: 0.8, rot: 0.2, h: 1.3 });
  const benchSign = signMesh('Bancada da ponte', { w: 2.8, h: 0.7, font: 'bold 44px Cinzel, Georgia, serif' }); benchSign.position.set(bench.x, by + 2.6, bench.z + 0.2); group.add(benchSign);
  batch.add('timber', cylGeo(0.1, 0.12, 2.6, 6), M4(bench.x - 1.2, by + 1.3, bench.z + 0.2), '#4a3020'); batch.add('timber', cylGeo(0.1, 0.12, 2.6, 6), M4(bench.x + 1.2, by + 1.3, bench.z + 0.2), '#4a3020');
  const lanterns = [];
  lanterns.push(addLanternPost(batch, bench.x + 2.4, by, bench.z - 1, { h: 3.2 }));
  lanterns.push(addLanternPost(batch, L.FOREST_GATE.x - 3, L.PLATEAU_FOREST, L.FOREST_GATE.z - 5, { h: 3.2 }));
  lanterns.push(addLanternPost(batch, L.FOREST_GATE.x + 3, L.PLATEAU_FOREST, L.FOREST_GATE.z - 5, { h: 3.2 }));
  lanterns.push(addLanternPost(batch, nara.x - 1.5, terrainHeight(nara.x - 1.5, nara.z + 3), nara.z + 3, { h: 3.2 }));

  // ---------- Ponte e ravina ----------
  const B = L.BRIDGE;
  const bridgeBroken = new THREE.Group(), bridgeOk = new THREE.Group();
  const bb = new GeoBatch({ ...mats }), bo = new GeoBatch({ ...mats });
  // encontros de pedra nas duas margens
  for (const z of [B.z0 + 0.5, B.z1 - 0.5]) {
    bb.add('stone', boxGeo(B.w + 2.4, 4.0, 2.2, 2.4), M4(B.x, B.y - 1.6, z, 0, 0, 0), '#bba98c', { jitter: 0.05 });
    for (const s of [-1, 1]) { bb.add('stone', boxGeo(0.7, 1.6, 2.4, 2), M4(B.x + s * (B.w / 2 + 0.6), B.y + 0.6, z), '#c9b99a', { jitter: 0.05 }); bb.add('stone', new THREE.SphereGeometry(0.5, 8, 6), M4(B.x + s * (B.w / 2 + 0.6), B.y + 1.5, z), '#d6c7a6'); }
  }
  // ponte quebrada: tábuas pendendo e cordas
  for (let i = 0; i < 5; i++) { const z = B.z0 - 1.2 - i * 1.15; bb.add('planks', boxGeo(B.w - 0.4, 0.24, 1.0, 1.5), M4(B.x, B.y - 0.15 - i * 0.2, z, i * 0.12, 0, (rnd() - 0.5) * 0.1), '#b98550', { jitter: 0.06 }); }
  for (let i = 0; i < 4; i++) { const z = B.z1 + 1.1 + i * 1.15; bb.add('planks', boxGeo(B.w - 0.4, 0.24, 1.0, 1.5), M4(B.x, B.y - 0.15 - i * 0.2, z, -i * 0.12, 0, (rnd() - 0.5) * 0.1), '#b98550', { jitter: 0.06 }); }
  for (const s of [-1, 1]) {
    bb.add('plain', cylGeo(0.05, 0.05, 6.5, 5, 1), M4(B.x + s * (B.w / 2 - 0.1), B.y - 4.5, B.z0 - 5.5, 0.12, 0, 0), '#a8854a');
    bb.add('plain', cylGeo(0.05, 0.05, 6.0, 5, 1), M4(B.x + s * (B.w / 2 - 0.1), B.y - 4, B.z1 + 5.3, -0.1, 0, 0), '#a8854a');
  }
  // ponte restaurada
  const n = 26, len = B.z0 - B.z1;
  const planks = [];
  for (let i = 0; i < n; i++) { const z = B.z0 - (i + 0.5) * len / n; planks.push({ z }); bo.add('planks', boxGeo(B.w, 0.3, len / n - 0.05, 1.5), M4(B.x, B.y - 0.15, z), i % 2 ? '#c49a62' : '#b98a58', { jitter: 0.05 }); }
  for (const s of [-1, 1]) {
    bo.add('timber', boxGeo(0.4, 0.4, len, 2), M4(B.x + s * (B.w / 2 + 0.1), B.y + 0.9, (B.z0 + B.z1) / 2), '#5a3a22');
    for (let i = 0; i <= 8; i++) bo.add('timber', boxGeo(0.34, 1.5, 0.34, 1.5), M4(B.x + s * (B.w / 2 + 0.1), B.y + 0.45, B.z0 - i * len / 8), '#4a3020');
    bo.add('timber', boxGeo(0.28, 0.28, len, 2), M4(B.x + s * (B.w / 2 + 0.1), B.y + 0.35, (B.z0 + B.z1) / 2), '#5a3a22');
  }
  for (const z of [B.z0 - 1, B.z1 + 1]) for (const s of [-1, 1]) bo.add('glow', new THREE.IcosahedronGeometry(0.22, 1), M4(B.x + s * (B.w / 2 + 0.1), B.y + 1.8, z), hdr(3.6, 2.3, 0.9));
  // runas luminosas sob a ponte
  bo.add('glow', boxGeo(B.w - 0.6, 0.06, len - 1, 4), M4(B.x, B.y - 0.34, (B.z0 + B.z1) / 2), hdr(0.4, 1.3, 1.7));
  bridgeBroken.add(bb.build({ name: 'bridge-broken' })); bridgeOk.add(bo.build({ name: 'bridge-ok' }));
  bridgeOk.visible = false;
  group.add(bridgeBroken, bridgeOk);
  const bridgeCollider = { disabled: true };
  // neblina da ravina
  const mistTex = TX.smokeTexture();
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color: '#dff3e4', transparent: true, opacity: 0.35, depthWrite: false })); s.scale.set(32, 16, 1); s.position.set((i - 4) * 14, L.PLATEAU_FOREST - 8, L.RAVINE.z + (rnd() - 0.5) * 6); group.add(s); animated.push(t => { s.position.x += Math.sin(t * 0.1 + i) * 0.003; s.material.opacity = 0.28 + Math.sin(t * 0.3 + i) * 0.06; }); }
  let bridgeAnim = null;
  const bridge = {
    broken: bridgeBroken, ok: bridgeOk,
    repair(animate = true) {
      bridgeBroken.visible = false; bridgeOk.visible = true;
      if (animate) bridgeAnim = { t: 0 };
      else bridgeOk.position.y = 0;
    },
    reset() { bridgeBroken.visible = true; bridgeOk.visible = false; },
  };

  // ---------- Posto de provisões ----------
  const post = L.FOREST_POINTS.post, py = terrainHeight(post.x, post.z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.4, 3.6, 0.4, 2), M4(post.x + sx * 3.2, py + 1.8, post.z + sz * 2.2, 0, 0, sx * 0.03), '#5a3a22');
  const rs = roofSlabs(6.4, 6.0, 2.6, 0.9, 0.32);
  for (const g of rs.geos) batch.add('roof', g, M4(post.x, py + 3.6, post.z, 0, Math.PI / 2, 0), '#2f7f86', { jitter: 0.03 });
  batch.add('planks', boxGeo(6.0, 0.25, 0.3, 1.5), M4(post.x, py + 1.0, post.z + 2.4), '#c49a62'); batch.add('planks', boxGeo(6.2, 1.0, 0.3, 1.5), M4(post.x, py + 0.5, post.z + 2.3), '#a8774a');
  batch.add('planks', boxGeo(6.0, 2.4, 0.2, 1.5), M4(post.x, py + 1.2, post.z - 2.3), '#8a5d37');
  for (const yy of [1.2, 2.2]) batch.add('planks', boxGeo(5.6, 0.12, 0.7, 1.5), M4(post.x, py + yy, post.z - 2.0), '#c49a62');
  const sackCols = ['#d8c394', '#e0cf9d', '#c9b27a'];
  for (let i = 0; i < 5; i++) addSack(batch, post.x - 2.3 + i * 1.15, py + 1.1, post.z - 2.0, sackCols[i % 3], i);
  for (let i = 0; i < 3; i++) addSack(batch, post.x - 2 + i * 1.2, py, post.z + 0.4 + (i % 2) * 0.4, sackCols[(i + 1) % 3], i * 2);
  addBarrel(batch, post.x + 3.9, py, post.z - 0.8); addCrate(batch, post.x + 3.6, py, post.z + 1.2, 1, 0.3); addBarrel(batch, post.x - 4, py, post.z + 1.5, 0.9);
  lanterns.push(addLanternPost(batch, post.x + 4.4, py, post.z + 3, { h: 3.4 }));
  collision.addOBB({ cx: post.x, cz: post.z - 2.0, hw: 3.3, hd: 0.5, rot: 0, h: 3 });
  collision.addOBB({ cx: post.x, cz: post.z + 2.4, hw: 3.2, hd: 0.4, rot: 0, h: 1.1 });
  const postSign = signMesh('Posto de provisões', { w: 3.2, h: 0.8, font: 'bold 44px Cinzel, Georgia, serif' }); postSign.position.set(post.x, py + 3.1, post.z + 2.7); group.add(postSign);

  // ---------- Portão dos Curandeiros ----------
  const G = L.FOREST_POINTS.gate, gy = terrainHeight(G.x, G.z);
  const gateGroup = new THREE.Group(); gateGroup.position.set(G.x, gy, G.z);
  const gb = new GeoBatch({ ...mats });
  for (const s of [-1, 1]) {
    gb.add('stone', cylGeo(1.9, 2.3, 11, 12, 3), M4(s * 6.2, 5.5, 0), '#c4c0b6', { jitter: 0.05, ao: { y0: gy, y1: gy + 4, amount: 0.3 } });
    gb.add('stone', cylGeo(2.7, 2.7, 0.6, 12), M4(s * 6.2, 11.2, 0), '#d8d4c8');
    gb.add('roof', new THREE.ConeGeometry(2.9, 4.6, 12), M4(s * 6.2, 13.7, 0), '#3b8f6a');
    gb.add('metal', new THREE.SphereGeometry(0.4, 8, 6), M4(s * 6.2, 16.2, 0), '#e2b04a');
    collision.addCircle({ x: G.x + s * 6.2, z: G.z, r: 2.5 });
  }
  gb.add('stone', boxGeo(10.4, 2.6, 2.6, 2.4), M4(0, 9.6, 0), '#c4c0b6', { jitter: 0.04 });
  gb.add('stone', boxGeo(11.4, 0.6, 3.1, 2.4), M4(0, 11.0, 0), '#d8d4c8');
  gb.add('glow', new THREE.CircleGeometry(0.9, 20), M4(0, 9.6, 1.35), hdr(0.6, 2.8, 1.4));
  gb.add('glow', boxGeo(0.28, 1.5, 0.12, 1), M4(0, 9.6, 1.36), hdr(0.4, 3.2, 1.2)); gb.add('glow', boxGeo(1.5, 0.28, 0.12, 1), M4(0, 9.6, 1.36), hdr(0.4, 3.2, 1.2));
  gateGroup.add(gb.build({ name: 'healer-gate' }));
  // portas de madeira (abrem quando as provisões estão em ordem)
  const doorM = stylize(new THREE.MeshStandardMaterial({ map: TX.planksTexture(), color: '#a8774a', roughness: 0.85 }), { rim: 0.3 });
  const doors = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 4.6, 0, 0.2);
    const d = new THREE.Mesh(boxGeo(4.6, 8.4, 0.5, 2), doorM); d.position.set(-s * 2.3, 4.2, 0); d.castShadow = true; pivot.add(d);
    for (let k = 0; k < 3; k++) { const band = new THREE.Mesh(boxGeo(4.6, 0.3, 0.6, 1), new THREE.MeshStandardMaterial({ color: '#2c2a28', metalness: 0.6, roughness: 0.5 })); band.position.set(-s * 2.3, 1.5 + k * 2.8, 0); pivot.add(band); }
    gateGroup.add(pivot); doors.push([pivot, s]);
  }
  const passage = new THREE.Mesh(new THREE.PlaneGeometry(9, 8.4), new THREE.MeshBasicMaterial({ map: TX.glowTexture('rgba(255,255,230,1)', 'rgba(150,255,190,0.7)'), color: new THREE.Color().setRGB(1.6, 2.0, 1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  passage.position.set(0, 4.2, -0.5); gateGroup.add(passage);
  group.add(gateGroup);
  collision.addOBB({ cx: G.x, cz: G.z - 0.1, hw: 4.7, hd: 0.7, rot: 0, h: 12 });
  lanterns.push({ x: G.x - 3.2, y: gy + 3.6, z: G.z + 3 }, { x: G.x + 3.2, y: gy + 3.6, z: G.z + 3 });
  const gateState = { open: 0, target: 0 };
  const gateFlagL = addLanternPost(new GeoBatch({ ...mats }), 0, 0, 0); // não usado, mantém API simples
  const bigBatch = batch.build({ name: 'forest-batch' });
  group.add(bigBatch);

  // ---------- Efeitos ----------
  const fireflyPos = [];
  for (let i = 0; i < 360; i++) {
    let x, z;
    if (i < 120) { const a = rnd() * 6.28, r = rnd() * L.LAGOON.r * 1.6; x = L.LAGOON.x + Math.cos(a) * r; z = L.LAGOON.z + Math.sin(a) * r; }
    else { x = (rnd() - 0.5) * 220; z = -36 - rnd() * 210; }
    const y = terrainHeight(x, z); if (y < 6) continue;
    fireflyPos.push(new THREE.Vector3(x, Math.max(y, 9.15) + 0.7 + rnd() * 2.6, z));
  }
  const fireflies = createFireflies(fireflyPos); group.add(fireflies);
  const shaftSpots = [];
  for (let i = 0; i < 26; i++) {
    const p = L.FOREST_PATHS[i % 3 === 0 ? 1 : 0].pts; const q = p[Math.floor(rnd() * p.length)];
    const x = q[0] + (rnd() - 0.5) * 22, z = q[1] + (rnd() - 0.5) * 18;
    if (z > -40) continue; shaftSpots.push(new THREE.Vector3(x, terrainHeight(x, z) - 1, z));
  }
  for (let i = 0; i < 6; i++) { const x = L.CLEARING.x + (rnd() - 0.5) * 30, z = L.CLEARING.z + (rnd() - 0.5) * 30; shaftSpots.push(new THREE.Vector3(x, terrainHeight(x, z) - 1, z)); }
  const shafts = createLightShafts(shaftSpots, sunDir, { len: 55, width: 7 }); group.add(shafts);
  const campSp = createSparkles({ count: 14, radius: 0.5, height: 3, color: new THREE.Color().setRGB(3, 1.4, 0.4), size: 0.2 }); campSp.position.set(campFire.x, campFire.y - 0.4, campFire.z); group.add(campSp);

  sets.forEach((st, i) => { st.build(i + 11); group.add(st.group); });
  // árvores: dados (InstanceSet, mesma semente p/ tronco e copa) -> malhas fundidas perto (NearTrees) e longe (FarTrees); os InstancedMesh não vão à cena
  Object.values(treeSets).forEach(t => { t.trunk.build(5); t.canopy.build(5); });
  const treeLod = new TreeLOD(Object.values(treeSets), mats.bark, mats.leafBaked, { nearDist: 40, nearKeep: 48, ultraDist: 105, maxDist: 195, shadowDist: 18, group: 2 }); group.add(treeLod.group);
  const allSets = sets;
  return {
    group, occTrees, markers, lanterns: lanterns.map(l => ({ x: l.x, y: l.y, z: l.z })), campFire, sets: allSets, bridge, doors, gate: gateState, passage, bridgeCollider,
    update(t, dt, cam, forestF) {
      animated.forEach(f => f(t));
      shafts.userData.update(t, cam, forestF);
      for (const s of allSets) s.update(cam.position);
      treeLod.update(cam.position);
      if (bridgeAnim) {
        bridgeAnim.t += dt;
        const k = Math.min(1, bridgeAnim.t / 2.2), e = 1 - Math.pow(1 - k, 3);
        bridgeOk.position.y = (1 - e) * -1.8; bridgeOk.scale.setScalar(1);
        bridgeOk.children.forEach(c => c.material && (c.material.opacity = 1));
        if (k >= 1) { bridgeAnim = null; bridgeOk.position.y = 0; }
      }
      gateState.open += (gateState.target - gateState.open) * Math.min(1, dt * 1.2);
      doors.forEach(([p, s]) => { p.rotation.y = -s * gateState.open * 1.7; });
      passage.material.opacity = gateState.open * 0.8;
      markers.forEach((m, i) => { const g = m.userData.glow; if (g) g.material.opacity = (m.userData.done ? 0.85 : 0.18) + Math.sin(t * 2 + i) * 0.08; });
    },
    setDensity(d, treeD = d) {
      grass.setDensity(d); ferns.setDensity(d); flowers.setDensity(d);
      treeLod.setDensity(treeD);
    },
  };
}
