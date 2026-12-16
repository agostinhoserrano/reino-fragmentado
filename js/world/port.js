// Porto dos Ventos: casas, praça com fonte, mercado, cais, barcos, farol, bandeiras, escadaria e portão da floresta.
import * as THREE from 'three';
import { GeoBatch, buildHouse, boxGeo, cylGeo, latheGeo, M4, hdr, addLanternPost, addBarrel, addCrate, addSack, addBasketOf, buildStall, buildBoat, signMesh } from '../lib/builders.js?v=d39fd54fb3';
import { worldMaterials, stylize } from '../lib/materials.js?v=d39fd54fb3';
import * as TX from '../lib/textures.js?v=d39fd54fb3';
import { mulberry32, smoothstep } from '../lib/noise.js?v=d39fd54fb3';
import * as L from './layout.js?v=d39fd54fb3';
import { terrainHeight, groundY, stairStepY } from './terrain.js?v=d39fd54fb3';
import { createFountainJets, createLighthouseBeam } from '../lib/fx.js?v=d39fd54fb3';

function ribbonGeometry(pts, width, heightFn, tile = 3.5) {
  // faixa de calçamento seguindo a polilinha (amostrada a cada ~2 m)
  const samples = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 2));
    for (let k = 0; k < n; k++) samples.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  samples.push(pts[pts.length - 1]);
  const pos = [], uv = [], idx = [];
  let acc = 0;
  samples.forEach(([x, z], i) => {
    const prev = samples[Math.max(0, i - 1)], next = samples[Math.min(samples.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = -dz, nz = dx;
    if (i > 0) acc += Math.hypot(x - samples[i - 1][0], z - samples[i - 1][1]);
    for (const s of [-1, 1]) { const px = x + nx * s * width / 2, pz = z + nz * s * width / 2; pos.push(px, heightFn(px, pz) + 0.05, pz); uv.push(s > 0 ? width / tile : 0, acc / tile); }
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

function addCobbleDecals(group) {
  const base = worldMaterials().cobble.clone();
  base.vertexColors = false; base.color = new THREE.Color('#f4ead6'); base.roughness = 1; base.envMapIntensity = 0.2; base.bumpMap = base.map; base.bumpScale = 2.2;
  base.polygonOffset = true; base.polygonOffsetFactor = -2; base.polygonOffsetUnits = -2;
  const flatH = () => L.PLATEAU_PORT;
  for (const s of L.STREETS) {
    const m = new THREE.Mesh(ribbonGeometry(s.pts, s.w, (x, z) => terrainHeight(x, z), 3.4), base);
    m.receiveShadow = true; m.name = 'street'; group.add(m);
  }
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(L.PLAZA.r, 48).rotateX(-Math.PI / 2), base);
  const uv = plaza.geometry.attributes.uv; const p = plaza.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 3.4, -p.getZ(i) / 3.4);
  plaza.position.set(L.PLAZA.x, L.PLATEAU_PORT + 0.06, L.PLAZA.z); plaza.receiveShadow = true; group.add(plaza);
  // anel decorativo de pedra clara no centro da praça
  const ringM = new THREE.MeshStandardMaterial({ map: TX.stoneTexture(), color: '#efe2c4', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(7.2, 8.2, 48).rotateX(-Math.PI / 2), ringM);
  ring.position.set(L.PLAZA.x, L.PLATEAU_PORT + 0.08, L.PLAZA.z); ring.receiveShadow = true; group.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(14.2, 15.1, 48).rotateX(-Math.PI / 2), ringM);
  ring2.position.copy(ring.position); ring2.receiveShadow = true; group.add(ring2);
}

function flagMesh(x, y, z, w, h, c1, c2, emblem, ry = 0) {
  const geo = new THREE.PlaneGeometry(w, h, 12, 3); geo.translate(w / 2, 0, 0);
  const m = stylize(new THREE.MeshStandardMaterial({ map: TX.flagTexture(c1, c2, emblem), side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.4 }), { rim: 0.5, wind: 'flag', windAmp: 0.34 });
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = true;
  return mesh;
}

function buntingMesh(p0, p1, y, colors, sag = 0.9) {
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const n = Math.max(3, Math.floor(len / 0.75));
  const pos = [], col = [];
  const rope = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = u * len, yy = -sag * (1 - (2 * u - 1) ** 2);
    const c = new THREE.Color(colors[i % colors.length]);
    pos.push(x - 0.2, yy, 0, x + 0.2, yy, 0, x, yy - 0.62, 0);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  // corda
  const ropeSteps = 20;
  const rp = [], rc = [];
  for (let i = 0; i < ropeSteps; i++) {
    const u0 = i / ropeSteps, u1 = (i + 1) / ropeSteps;
    const y0 = -sag * (1 - (2 * u0 - 1) ** 2), y1 = -sag * (1 - (2 * u1 - 1) ** 2);
    rp.push(u0 * len, y0, 0.01, u1 * len, y1, 0.01, u1 * len, y1 - 0.04, 0.01, u0 * len, y0, 0.01, u1 * len, y1 - 0.04, 0.01, u0 * len, y0 - 0.04, 0.01);
    for (let k = 0; k < 6; k++) rc.push(0.2, 0.14, 0.1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...rp], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...col, ...rc], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length + rp.length) / 3 * 2), 2));
  g.computeVertexNormals();
  const m = stylize(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }), { rim: 0.5, wind: 'flag', windAmp: 0.05 });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(p0[0], y, p0[1]); mesh.rotation.y = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  mesh.castShadow = true;
  return mesh;
}

export function buildPort({ collision, scene }) {
  const mats = worldMaterials();
  const group = new THREE.Group(); group.name = 'port';
  const batch = new GeoBatch({ ...mats, lighthouse: stylize(new THREE.MeshStandardMaterial({ map: TX.lighthouseTexture(), vertexColors: true, roughness: 0.8 }), { rim: 0.5 }) });
  const lanterns = [], doorLights = [], chimneys = [], colliders = [], animated = [], houseList = [], extras = [];
  const rnd = mulberry32(2025);

  addCobbleDecals(group);

  // --- Casas ---
  const placeHouse = (def, i) => {
    const y = terrainHeight(def.x, def.z);
    let rot = def.rot ?? (def.z > 58 ? Math.PI : 0);
    rot += (rnd() - 0.5) * 0.06;
    const h = buildHouse(batch, { ...def, y, rot, seed: i * 17 + 3, shutters: ['#3d6f91', '#2f7a5a', '#a8443a', '#6b4f9a', '#c18a2d'][i % 5], chimney: def.chimney ?? (i % 3 !== 1) });
    h.colliders.forEach(c => { collision.addOBB(c); colliders.push(c); });
    h.extras.forEach(e => group.add(e));
    if (h.chimney && (i % 2 === 0 || def.signText === 'Padaria')) chimneys.push(h.chimney);
    h.lights.filter(l => l.door).forEach(l => doorLights.push(l));
    houseList.push({ def, h });
  };
  L.HOUSES.forEach(placeHouse);
  L.STOPS.filter(s => s.house).forEach((s, i) => placeHouse({ ...s.house, chimney: true }, 50 + i));

  // --- Praça: fonte ---
  const cx = L.PLAZA.x, cz = L.PLAZA.z, py = L.PLATEAU_PORT;
  const stone = '#cdbb9d', stoneD = '#a4927a';
  batch.add('stone', latheGeo([[0.01, 0], [6.1, 0], [6.1, 0.3], [5.7, 0.42], [4.2, 0.42]], 36), M4(cx, py, cz), stone, { jitter: 0.05 });
  batch.add('stone', latheGeo([[4.6, 0.2], [4.9, 0.2], [4.9, 1.25], [4.6, 1.3], [4.25, 1.2], [4.25, 0.55], [4.6, 0.55]], 40), M4(cx, py, cz), stone, { jitter: 0.04 });
  batch.add('stone', latheGeo([[4.6, 1.25], [4.95, 1.28], [4.95, 1.4], [4.2, 1.4]], 40), M4(cx, py, cz), '#e3d4b4');
  // fonte em três camadas: coluna, bacia larga, haste, bacia pequena e coroa dourada
  batch.add('stone', latheGeo([[0.01, 0.42], [0.95, 0.42], [0.95, 0.56], [0.55, 0.8], [0.42, 1.5], [0.62, 1.64]], 24), M4(cx, py, cz), stone, { jitter: 0.03 });
  batch.add('stone', latheGeo([[0.62, 1.64], [1.3, 1.7], [2.5, 1.98], [2.78, 2.28], [2.62, 2.28], [2.4, 2.1], [0.01, 2.0]], 36), M4(cx, py, cz), '#d8c7a6', { jitter: 0.03 });
  batch.add('stone', latheGeo([[0.01, 2.0], [0.3, 2.0], [0.3, 2.78], [0.5, 2.9]], 16), M4(cx, py, cz), stoneD, { jitter: 0.03 });
  batch.add('stone', latheGeo([[0.5, 2.9], [0.95, 2.94], [1.5, 3.16], [1.62, 3.36], [1.47, 3.36], [1.28, 3.2], [0.01, 3.1]], 28), M4(cx, py, cz), '#e0d0ae', { jitter: 0.03 });
  batch.add('stone', latheGeo([[0.01, 3.1], [0.16, 3.1], [0.14, 3.7], [0.01, 3.95]], 10), M4(cx, py, cz), stoneD);
  batch.add('metal', new THREE.IcosahedronGeometry(0.2, 1), M4(cx, py + 4.0, cz), '#e2b04a');
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; batch.add('stone', boxGeo(1.4, 0.35, 0.5, 2), M4(cx + Math.cos(a) * 7.3, py + 0.25, cz + Math.sin(a) * 7.3, 0, -a + Math.PI / 2, 0), stoneD, { jitter: 0.06 }); }
  collision.addCircle({ x: cx, z: cz, r: 5.1, top: 3 });
  // água da fonte
  const wm = new THREE.MeshPhysicalMaterial({ color: '#4bb4c4', roughness: 0.05, transparent: true, opacity: 0.85, envMapIntensity: 1.5, normalMap: TX.waterNormalTexture(256).clone(), normalScale: new THREE.Vector2(0.4, 0.4) });
  wm.normalMap.repeat.set(2, 2); wm.normalMap.needsUpdate = true;
  const water = new THREE.Mesh(new THREE.CircleGeometry(4.3, 32).rotateX(-Math.PI / 2), wm); water.position.set(cx, py + 1.05, cz); group.add(water);
  animated.push(t => { wm.normalMap.offset.set(t * 0.03, t * 0.02); });
  for (const [rr, yy] of [[2.45, 2.14], [1.32, 3.24]]) { const w2 = new THREE.Mesh(new THREE.CircleGeometry(rr, 28).rotateX(-Math.PI / 2), wm); w2.position.set(cx, py + yy, cz); group.add(w2); }
  const jets = createFountainJets(new THREE.Vector3(cx, py + 3.9, cz), { height: 2.1, count: 70 }); group.add(jets);
  const spill = createFountainJets(new THREE.Vector3(cx, py + 3.3, cz), { height: 0.4, count: 60, spread: 1.7 }); group.add(spill);
  const spill2 = createFountainJets(new THREE.Vector3(cx, py + 2.15, cz), { height: 0.5, count: 80, spread: 2.5 }); group.add(spill2);

  // postes em volta da praça e ao longo das ruas
  const addLamp = (x, z, y = null) => { const yy = y ?? groundY(x, z); lanterns.push(addLanternPost(batch, x, yy, z)); };
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; addLamp(cx + Math.cos(a) * 12.5, cz + Math.sin(a) * 12.5); }
  for (let z = 4; z <= 60; z += 12) { if (Math.abs(z - 26) < 16) continue; addLamp(-5.8, z); addLamp(5.8, z); }
  for (const x of [-60, -40, -22, 22, 40, 62]) addLamp(x, 28.5);
  for (const x of [-60, -30, 0, 30, 60]) addLamp(x, 55.4);
  for (const p of L.PIERS) for (let z = p.z0 + 4; z < p.z1; z += 9) { lanterns.push(addLanternPost(batch, p.x - p.w / 2 + 0.3, p.y, z, { h: 2.6 })); }

  // bancos
  for (const [x, z, r] of [[-12, 32, 0], [12, 32, 0], [-12, 20, Math.PI], [12, 20, Math.PI], [-26, 55, 0], [26, 55, 0]]) {
    const y = groundY(x, z);
    batch.add('planks', boxGeo(2.2, 0.12, 0.6, 1.5), M4(x, y + 0.55, z, 0, r, 0), '#b98550', { jitter: 0.04 });
    batch.add('planks', boxGeo(2.2, 0.5, 0.1, 1.5), M4(x - Math.sin(r) * 0.25, y + 0.9, z - Math.cos(r) * 0.25, 0, r, 0), '#b98550');
    for (const s of [-1, 1]) batch.add('stone', boxGeo(0.14, 0.55, 0.55, 1.5), M4(x + Math.cos(r) * s * 0.95, y + 0.28, z - Math.sin(r) * s * 0.95), stoneD);
    collision.addOBB({ cx: x, cz: z, hw: 1.2, hd: 0.4, rot: r, h: 1 });
  }

  // --- Mercado das bandeiras (Inês) ---
  const stalls = [
    { x: -62, z: 45, rot: 0.15, c1: '#d9482b', c2: '#f6e7c1', goods: 'cloth' },
    { x: -46, z: 44, rot: -0.1, c1: '#2d7fb8', c2: '#f6e7c1', goods: 'cloth' },
    { x: -54, z: 36, rot: Math.PI, c1: '#e1a82e', c2: '#fff3d0', goods: 'cloth' },
    { x: -34, z: 57, rot: Math.PI, c1: '#d9482b', c2: '#f6e7c1', goods: 'oranges' },    // Luzia
    { x: -18, z: 57.5, rot: Math.PI, c1: '#2f8a6a', c2: '#f6e7c1', goods: 'fish' },
    { x: 44, z: 43, rot: 0, c1: '#c8693d', c2: '#fff3d0', goods: 'bread' },         // Bia
    { x: 26, z: 57, rot: Math.PI, c1: '#8d4aa0', c2: '#f6e7c1', goods: 'apples' },
  ];
  stalls.forEach(s => {
    const y = terrainHeight(s.x, s.z);
    const r = buildStall(batch, { ...s, y });
    r.colliders.forEach(c => collision.addOBB(c)); r.extras.forEach(e => group.add(e));
    lanterns.push({ x: s.x, y: y + 3.0, z: s.z + (s.rot === 0 ? 1.0 : -1.0) });
  });
  // mastros e bandeiras do mercado
  const flagDefs = [
    [-66, 38, '#c0392b', '#f4c542', 'sun'], [-40, 38, '#1f6fa5', '#f4e3b0', 'stripe'], [-54, 52, '#2d8a5f', '#f4c542', 'diag'],
    [-44, 52, '#8d4aa0', '#f4e3b0', 'sun'], [-62, 52, '#e1a82e', '#b0302a', 'stripe'],
  ];
  const flags = [];
  flagDefs.forEach(([x, z, c1, c2, e], i) => {
    const y = terrainHeight(x, z);
    batch.add('timber', cylGeo(0.09, 0.14, 8.5, 7), M4(x, y + 4.25, z), '#4a3020');
    batch.add('metal', new THREE.IcosahedronGeometry(0.2, 1), M4(x, y + 8.6, z), '#e2b04a');
    group.add(flagMesh(x, y + 7.6, z, 3.0, 1.75, c1, c2, e, 0.3 * (i % 2 ? 1 : -1)));
    collision.addCircle({ x, z, r: 0.2 });
  });
  // pendões do porto em cima dos telhados
  houseList.forEach(({ def, h }, i) => {
    if (i % 4 === 0) {
      const top = h.topY + h.rise + 0.1;
      batch.add('timber', cylGeo(0.05, 0.07, 3.2, 6), M4(def.x, top + 1.5, def.z), '#4a3020');
      group.add(flagMesh(def.x + 0.02, top + 2.5, def.z, 1.8, 1.0, ['#c0392b', '#1f6fa5', '#2d8a5f', '#8d4aa0'][i % 4], '#f4c542', i % 2 ? 'stripe' : 'diag', 0.4));
    }
  });
  // bandeirolas cruzando as ruas
  const buntC = ['#e5503a', '#f4c542', '#3aa0c8', '#f7efd8', '#6bbf59', '#c46bd6'];
  const bunting = [[[-18, 26], [18, 26], 8.8], [[-40, 26.0], [-22, 26], 8.2], [[22, 26], [40, 26], 8.2], [[-30, 53], [0, 53], 6.2], [[0, 53], [30, 53], 6.2], [[-70, 40], [-40, 40], 8], [[-12, 52], [12, 52], 8]];
  bunting.forEach(([a, b, y], i) => { group.add(buntingMesh(a, b, y + L.PLATEAU_PORT - 1.0, buntC.slice(i % 3).concat(buntC.slice(0, i % 3)), 1.1)); });
  // mastros de ancoragem das bandeirolas
  for (const [x, z] of [[-18, 26], [18, 26], [-40, 26], [40, 26], [22, 26], [-22, 26], [-30, 53], [30, 53], [0, 53], [-70, 40], [-40, 40], [-12, 52], [12, 52]]) {
    const y = terrainHeight(x, z);
    batch.add('timber', cylGeo(0.1, 0.14, 9, 7), M4(x, y + 4.5, z), '#4a3020'); collision.addCircle({ x, z, r: 0.22 });
  }

  // --- Cais (píeres) ---
  const boatSlots = [];
  for (const p of L.PIERS) {
    const len = p.z1 - p.z0, zc = (p.z0 + p.z1) / 2;
    batch.add('planks', boxGeo(p.w, 0.3, len, 1.6), M4(p.x, p.y - 0.15, zc), '#c39a66', { jitter: 0.04 });
    for (let z = p.z0 + 1; z < p.z1; z += 2.6) for (const s of [-1, 1]) {
      batch.add('timber', cylGeo(0.22, 0.26, 5.6, 8), M4(p.x + s * (p.w / 2 - 0.2), p.y - 2.3, z), '#4a3020');
    }
    for (let z = p.z0 + 3; z < p.z1; z += 5.2) batch.add('timber', boxGeo(p.w + 0.6, 0.22, 0.4, 1), M4(p.x, p.y - 0.4, z), '#5a3a22');
    // bitolas/cabeços de amarração
    for (let z = p.z0 + 5; z < p.z1; z += 7) for (const s of [-1, 1]) {
      batch.add('metal', cylGeo(0.14, 0.2, 0.55, 8), M4(p.x + s * (p.w / 2 - 0.15), p.y + 0.27, z), '#2c2a28');
      batch.add('metal', new THREE.SphereGeometry(0.2, 7, 5), M4(p.x + s * (p.w / 2 - 0.15), p.y + 0.58, z), '#2c2a28');
    }
    addBarrel(batch, p.x + 1.4, p.y, p.z0 + 6, 1); addBarrel(batch, p.x + 1.9, p.y, p.z0 + 6.7, 0.9); addCrate(batch, p.x - 1.4, p.y, p.z0 + 10, 1, 0.3);
    addCrate(batch, p.x - 1.5, p.y + 0.8, p.z0 + 10.2, 0.8, 0.9, '#a97a4e'); addSack(batch, p.x + 1.5, p.y, p.z1 - 5);
    // ponta do píer: cabine com lampião grande
    batch.add('timber', boxGeo(p.w + 0.4, 0.2, 1.4, 1.6), M4(p.x, p.y + 0.02, p.z1 - 0.7), '#a67848');
    boatSlots.push(p);
  }
  // colisões nas bordas do píer (grades invisíveis tratadas por queda); nenhuma extra
  // barcos atracados e fundeados
  const boats = [];
  const boatDefs = [
    { x: -48.8, z: 76, ry: Math.PI / 2, color: '#b5532f', sail: null, len: 5.6 },
    { x: -43.2, z: 84, ry: Math.PI / 2 + 0.05, color: '#2f6f8f', sail: '#f3e5c0', len: 6.4, flag: ['#c0392b', '#f4c542', 'diag'] },
    { x: 37.2, z: 72, ry: Math.PI / 2, color: '#e1a82e', sail: null, len: 5.2 },
    { x: 42.9, z: 80, ry: Math.PI / 2 - 0.05, color: '#3f8f5f', sail: '#f2d9a0', len: 6.0, flag: ['#1f6fa5', '#f4e3b0', 'stripe'] },
    { x: -8, z: 110, ry: 0.6, color: '#8d4aa0', sail: '#f7efd8', len: 8.4, flag: ['#c0392b', '#f4c542', 'sun'] },
    { x: 24, z: 126, ry: -0.5, color: '#b5532f', sail: '#f3e5c0', len: 9.4, flag: ['#2d8a5f', '#f4c542', 'diag'] },
    { x: -70, z: 120, ry: 1.2, color: '#c8693d', sail: '#f3e5c0', len: 7.2 },
  ];
  boatDefs.forEach((d, i) => {
    const b = buildBoat({ color: d.color, sail: d.sail, flag: d.flag, length: d.len, seed: i + 1 });
    b.position.set(d.x, 0, d.z); b.rotation.y = d.ry; b.userData.base = { x: d.x, z: d.z, ry: d.ry };
    group.add(b); boats.push(b);
    if (d.z < 100) collision.addOBB({ cx: d.x, cz: d.z, hw: d.len / 2 * 0.95, hd: 0.6, rot: d.ry, h: 6 });   // barcos atracados: casco, mastro e vela sólidos (a câmera não entra neles)
  });
  animated.push(t => boats.forEach((b, i) => {
    b.position.y = -0.12 + Math.sin(t * 0.9 + i * 1.7) * 0.11;
    b.rotation.z = Math.sin(t * 0.8 + i) * 0.045; b.rotation.x = Math.sin(t * 0.65 + i * 2.1) * 0.03;
    b.rotation.y = b.userData.base.ry + Math.sin(t * 0.2 + i) * 0.03;
  }));

  // --- Farol ---
  const LH = { x: 101, z: 98 };
  const lhY = terrainHeight(LH.x, LH.z);
  // rochedo-base
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, r = 4.6 + rnd() * 1.6, rr = 1.8 + rnd() * 1.2;
    batch.add('stone', new THREE.IcosahedronGeometry(rr, 1), M4(LH.x + Math.cos(a) * r, lhY + 0.2, LH.z + Math.sin(a) * r, rnd() * 3, rnd() * 3, 0, 1.2, 0.8, 1), '#a4927a', { jitter: 0.1 });
    collision.addCircle({ x: LH.x + Math.cos(a) * r, z: LH.z + Math.sin(a) * r, r: rr * 1.1 });   // rochedos da base do farol sólidos (a câmera não entra neles)
  }
  batch.add('stone', cylGeo(5.1, 6.2, 2.4, 12, 3), M4(LH.x, lhY + 0.9, LH.z), '#bfae93', { jitter: 0.06 });
  const lhH = 24;
  batch.add('lighthouse', new THREE.CylinderGeometry(2.4, 3.5, lhH, 18, 1), M4(LH.x, lhY + 2.1 + lhH / 2, LH.z), '#ffffff', { jitter: 0.0 });
  const topY = lhY + 2.1 + lhH;
  batch.add('timber', cylGeo(3.6, 3.6, 0.35, 18), M4(LH.x, topY + 0.1, LH.z), '#4a3020');
  batch.add('metal', new THREE.CylinderGeometry(3.4, 3.4, 0.14, 18, 1, true), M4(LH.x, topY + 1.0, LH.z), '#26231f');
  batch.add('glow', new THREE.CylinderGeometry(1.5, 1.5, 2.6, 14), M4(LH.x, topY + 1.7, LH.z), hdr(3.2, 2.6, 1.4));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; batch.add('metal', boxGeo(0.14, 2.7, 0.14, 1), M4(LH.x + Math.cos(a) * 1.56, topY + 1.7, LH.z + Math.sin(a) * 1.56), '#26231f'); }
  batch.add('roof', new THREE.ConeGeometry(2.4, 2.2, 14), M4(LH.x, topY + 4.2, LH.z), '#b9503a');
  batch.add('metal', new THREE.SphereGeometry(0.28, 8, 6), M4(LH.x, topY + 5.5, LH.z), '#e2b04a');
  batch.add('timber', boxGeo(1.5, 2.6, 0.3, 2), M4(LH.x, lhY + 3.5, LH.z + 3.35, 0, 0, 0), '#6b4a2e');
  collision.addCircle({ x: LH.x, z: LH.z, r: 4.2 });
  const beam = createLighthouseBeam(new THREE.Vector3(LH.x, topY + 1.7, LH.z)); group.add(beam);
  animated.push(t => beam.userData.update(t));
  lanterns.push({ x: LH.x, y: topY + 1.7, z: LH.z, big: true });

  // --- Escadaria norte ---
  const S = L.STAIRS;
  for (let n = 1; n <= S.steps; n++) {
    const z = S.zBottom - (n - 0.5), yTop = L.PLATEAU_PORT + n * S.rise;
    batch.add('stone', boxGeo(S.halfWidth * 2, yTop + 3 - 0, 1.02, 2.4), M4(S.x, yTop - (yTop + 3) / 2, z), n % 2 ? '#d9c8a6' : '#cdbb98', { jitter: 0.04, ao: { y0: yTop - 0.4, y1: yTop, amount: 0.0 } });
    batch.add('stone', boxGeo(S.halfWidth * 2, 0.07, 0.14, 1), M4(S.x, yTop - 0.02, z + 0.5), '#f1e3c1');
  }
  for (const s of [-1, 1]) {
    for (let n = 0; n < S.steps; n++) {
      const z = S.zBottom - (n + 0.5), y = L.PLATEAU_PORT + (n + 1) * S.rise;
      batch.add('stone', boxGeo(0.9, 1.2 + 3, 1.02, 2.4), M4(S.x + s * (S.halfWidth + 0.45), y + 0.6 - (3) / 2 - 0.2, z), '#b8a688', { jitter: 0.06 });
    }
    collision.addOBB({ cx: S.x + s * (S.halfWidth + 0.45), cz: (S.zBottom + S.zTop) / 2, hw: 0.5, hd: (S.zBottom - S.zTop) / 2, rot: 0, h: 20 });
  }
  for (let n = 3; n < S.steps; n += 6) for (const s of [-1, 1]) {
    const z = S.zBottom - n, y = L.PLATEAU_PORT + (n + 1) * S.rise + 1.2;
    const post = addLanternPost(batch, S.x + s * (S.halfWidth + 0.4), y, z, { h: 2.4 });
    lanterns.push(post);
  }
  // pórtico no topo
  const gz = L.FOREST_GATE.z, gy = L.PLATEAU_FOREST;
  for (const s of [-1, 1]) {
    batch.add('stone', cylGeo(1.0, 1.25, 7.5, 12, 3), M4(s * 5.6, gy + 3.75, gz), '#d3c19f', { jitter: 0.04, ao: { y0: gy, y1: gy + 3, amount: 0.3 } });
    batch.add('stone', cylGeo(1.4, 1.4, 0.5, 12), M4(s * 5.6, gy + 7.6, gz), '#e3d4b4');
    batch.add('metal', new THREE.SphereGeometry(0.55, 10, 8), M4(s * 5.6, gy + 8.3, gz), '#e2b04a');
    collision.addCircle({ x: s * 5.6, z: gz, r: 1.3 });
  }
  batch.add('stone', boxGeo(13.4, 1.0, 1.6, 2.4), M4(0, gy + 7.2, gz), '#d3c19f', { jitter: 0.03 });
  batch.add('stone', boxGeo(14.4, 0.4, 2.0, 2.4), M4(0, gy + 7.9, gz), '#e3d4b4');
  batch.add('glow', new THREE.CircleGeometry(0.7, 20), M4(0, gy + 7.2, gz + 0.85), hdr(3.0, 2.2, 0.8));
  collision.addOBB({ cx: 0, cz: gz, hw: 7, hd: 0.9, rot: 0, h: 20, base: gy + 4 }).top = 1e9;
  // barreira mágica (some quando o Coração é obtido)
  const barrierMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uOpen; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vUv * vec2(6.0, 4.0);
        float w = n(p + vec2(uTime*0.4, -uTime*0.7)) * 0.6 + n(p*2.0 + vec2(-uTime*0.5, uTime*0.3)) * 0.4;
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(1.0, 0.7, vUv.y);
        float a = (0.25 + 0.55 * w) * edge * (1.0 - uOpen);
        vec3 c = mix(vec3(0.5,0.25,1.4), vec3(1.7,1.2,0.4), w);
        gl_FragColor = vec4(c * a * 1.4, a);
        if (a < 0.01) discard;
      }`,
  });
  const barrier = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 6.4), barrierMat); barrier.position.set(0, gy + 3.3, gz + 0.4); barrier.renderOrder = 4;
  group.add(barrier);
  const gateBlock = collision.addOBB({ cx: 0, cz: gz - 0.2, hw: 5.0, hd: 0.7, rot: 0, h: 20 });
  // bandeiras do pórtico
  group.add(flagMesh(-5.6, gy + 6.4, gz + 1.3, 2.2, 3.2, '#c0392b', '#f4c542', 'sun', Math.PI / 2 * 0.0));
  group.add(flagMesh(5.6, gy + 6.4, gz + 1.3, 2.2, 3.2, '#c0392b', '#f4c542', 'sun', 0));
  lanterns.push({ x: -3.2, y: gy + 4, z: gz + 1.4 }, { x: 3.2, y: gy + 4, z: gz + 1.4 });
  batch.add('glow', new THREE.IcosahedronGeometry(0.28, 1), M4(-3.2, gy + 4, gz + 1.4), hdr(3.6, 2.3, 0.9));
  batch.add('glow', new THREE.IcosahedronGeometry(0.28, 1), M4(3.2, gy + 4, gz + 1.4), hdr(3.6, 2.3, 0.9));
  // placa do porto
  const sign = signMesh('Porto dos Ventos', { w: 4.2, h: 1.0 }); sign.position.set(0, groundY(0, 60) + 3.4, 62.5); group.add(sign);
  batch.add('timber', cylGeo(0.12, 0.12, 3.6, 6), M4(-2, groundY(0, 62) + 1.8, 62.4), '#4a3020'); batch.add('timber', cylGeo(0.12, 0.12, 3.6, 6), M4(2, groundY(0, 62) + 1.8, 62.4), '#4a3020');

  // --- Detalhes: barris, caixas, sacos, redes nas ruas ---
  for (let i = 0; i < 40; i++) {
    const hd = houseList[Math.floor(rnd() * houseList.length)].def;
    const ox = (rnd() > 0.5 ? 1 : -1) * (hd.w / 2 + 0.9), oz = (rnd() - 0.2) * hd.d * 0.6 + hd.d / 2 * 0.4;
    const x = hd.x + ox, z = hd.z + oz, y = terrainHeight(x, z);
    const k = rnd();
    if (k < 0.34) addBarrel(batch, x, y, z, 0.9 + rnd() * 0.2); else if (k < 0.67) addCrate(batch, x, y, z, 0.9 + rnd() * 0.3, rnd() * 3); else addSack(batch, x, y, z, ['#d8c394', '#c9b27a'][i % 2], rnd() * 3);
    collision.addCircle({ x, z, r: 0.5, top: y + 1.2 });
  }
  // vasos de flores na praça
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3, x = cx + Math.cos(a) * 14, z = cz + Math.sin(a) * 14;
    const y = L.PLATEAU_PORT;
    batch.add('stone', cylGeo(0.5, 0.35, 0.7, 8, 2), M4(x, y + 0.35, z), '#c58c5a', { jitter: 0.05 });
    const fc = ['#ff6f91', '#ffd24a', '#ff8a4a', '#fff3c2', '#b17dff'][i % 5];
    for (let k = 0; k < 8; k++) { const q = rnd() * 6.28, rr = rnd() * 0.35; batch.add('plain', new THREE.IcosahedronGeometry(0.14, 0), M4(x + Math.cos(q) * rr, y + 0.78 + rnd() * 0.15, z + Math.sin(q) * rr), k % 3 ? fc : '#4f8f3b', { jitter: 0.1 }); }
    collision.addCircle({ x, z, r: 0.5, top: y + 1 });
  }
  // redes de pesca e caixotes junto ao cais oeste
  for (let i = 0; i < 6; i++) addCrate(batch, -58 + i * 0.5, terrainHeight(-58, 66), 66 + (i % 2) * 0.7, 0.8, rnd() * 2);

  // --- Torre-relógio / casa do Arquivo tem torre redonda ---
  const ar = L.STOPS[0].house; const ay = terrainHeight(ar.x + 7.5, ar.z - 1);
  batch.add('stone', cylGeo(2.5, 2.8, 12, 14, 3), M4(ar.x + 7.5, ay + 5, ar.z - 1), '#cfbfa2', { jitter: 0.05, ao: { y0: ay - 1, y1: ay + 4, amount: 0.25 } });
  batch.add('roof', new THREE.ConeGeometry(3.4, 5.5, 14), M4(ar.x + 7.5, ay + 14.5, ar.z - 1), '#3f7f9c');
  batch.add('glow', new THREE.PlaneGeometry(0.8, 1.3), M4(ar.x + 7.5, ay + 8.5, ar.z - 1 + 2.62), hdr(2.6, 1.8, 0.8));
  collision.addCircle({ x: ar.x + 7.5, z: ar.z - 1, r: 2.9 });

  // --- Oficina de Mira: placas e cristais ---
  const mi = L.STOPS[3].house;
  const my = terrainHeight(mi.x, mi.z + 6);
  for (let i = 0; i < 3; i++) batch.add('planks', boxGeo(1.6, 1.6, 0.1, 1.6), M4(mi.x - 4 + i * 2.2, my + 0.95, mi.z + 6.2, -0.2, 0.2 * (i - 1), 0), ['#8e69c9', '#e8c36a', '#b69cff'][i], { jitter: 0.05 });
  // tendas/tapetes e arcos
  const build = batch.build({ name: 'port-batch' });
  group.add(build);

  // luzes de portas: brilhos
  const lanternPositions = lanterns.map(l => ({ x: l.x, y: l.y, z: l.z }));
  doorLights.forEach(l => lanternPositions.push({ x: l.x, y: l.y, z: l.z }));

  return {
    group, lanterns: lanternPositions, chimneys, animated, barrier: barrierMat, gateBlock, boats, houses: houseList.map(h => ({ ...h.def, colliders: h.h.colliders })), LH,
    update(t) { animated.forEach(fn => fn(t)); },
  };
}
