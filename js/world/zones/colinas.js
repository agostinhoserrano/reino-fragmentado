// Colinas das Travessias (encontros E12 a E16): colinas verdes e saturadas, caminho de terra em curvas, quatro torres de vigia de telhado
// vermelho com bandeiras azuis (ilha do mapa do Lucas), o Posto das patrulhas (rolos de corda, quadro de cartões, depósito de placas,
// cavalete da bandeira, oficina de Cael) e a Travessia sinalizada (ponte de cordas) ao sul, que só abre depois de E16.
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr, buildHouse, addLanternPost, addBarrel, addCrate, addSack } from '../../lib/builders.js?v=aed5dbba19';
import { createSparkles } from '../../lib/fx.js?v=aed5dbba19';
import * as TX from '../../lib/textures.js?v=aed5dbba19';
import { mulberry32 } from '../../lib/noise.js?v=aed5dbba19';
import { ISLANDS, islandHeight, nearPath, onPad } from '../island-shape.js?v=aed5dbba19';
import { plaque, groundDecal, scribbleCanvas, createFlora, fence } from './common.js?v=aed5dbba19';
import { pennant, watchtower, archway } from './props.js?v=aed5dbba19';

export const COLINAS_STATIONS = [
  { id: 'rolos-de-corda', pos: [320, -162], reach: 4, zone: 'colinas', label: 'Examinar os rolos de corda', sub: 'Posto das cordas', kind: 'dialog', glyph: '◎', title: 'Rolos de corda',
    text: 'Rolos de corda de tamanhos diferentes pendem de ganchos numerados. Cael anota o que resta em cada um, mas ninguém prometeu material antes de saber quanto há disponível.' },
  { id: 'quadro-de-cartoes', pos: [336, -158], reach: 4, zone: 'colinas', label: 'Ler o quadro de cartões', sub: 'Registros das patrulhas', kind: 'dialog', glyph: '▤', title: 'Quadro de cartões',
    text: 'Três cartões de cálculo estão pregados num quadro de cortiça. Cada um mostra os passos de uma patrulha; um deles tem a letra de Cael, com as margens riscadas.' },
  { id: 'duas-mesas', pos: [346, -140], reach: 4, zone: 'colinas', label: 'Ver as duas mesas de entrega', sub: 'Depósito de placas', kind: 'dialog', glyph: '▥', title: 'Duas mesas de entrega',
    text: 'Vinte e quatro placas de sinalização estão empilhadas ao lado de duas ordens escritas. Cada mesa tem uma etiqueta de entrega, e cada ordem fala de um inteiro diferente.' },
  { id: 'cavalete-da-bandeira', pos: [338, -150], reach: 3.8, zone: 'colinas', label: 'Olhar a bandeira no cavalete', sub: 'Cavalete do posto', kind: 'dialog', glyph: '⚑', title: 'Bandeira do posto',
    text: 'A bandeira do posto está esticada num cavalete, com a pintura interrompida no meio. No chão, dois desenhos apressados mostram como cada um imagina o resto.' },
  { id: 'barra-de-um-metro', pos: [314, -134], reach: 4, zone: 'colinas', label: 'Examinar a barra de um metro', sub: 'Oficina de Cael', kind: 'dialog', glyph: '⟷', title: 'Barra de um metro',
    text: 'Sobre a bancada, uma barra de um metro com uma corda estendida ao lado. O caderno de Cael está aberto, com contas refeitas e comentários nas margens.' },
  { id: 'painel-em-branco', pos: [366, -183], reach: 4, zone: 'colinas', label: 'Olhar o painel quadriculado', sub: 'Pé da torre de vigia', kind: 'dialog', glyph: '▦', title: 'Painel em branco',
    text: 'Um painel quadriculado, ainda em branco, ao pé de uma torre de vigia. O código das torres vem em porcentagens, mas o patrulheiro só sabe contar quadros.' },
  { id: 'travessia-sinalizada', pos: [330, -84], reach: 6, zone: 'colinas', label: 'Examinar a travessia', sub: 'Travessia sinalizada', kind: 'dialog', glyph: '≈', title: 'Travessia sinalizada',
    text: 'Duas pontes de cordas descem do posto para a Fortaleza do Eclipse. Faltam placas e cordas de sinalização; Cael só deixa alguém atravessar depois de conferir tudo.' },
];

export function buildColinas({ collision, mats }) {
  const DEF = ISLANDS.colinas, H = (x, z) => { const h = islandHeight(DEF, x, z); return h === -Infinity ? DEF.y0 : h; };
  const group = new THREE.Group(); group.name = 'colinas';
  const rnd = mulberry32(3131), batch = new GeoBatch({ ...mats });
  const lanterns = [], chimneys = [], lights = [], extras = [];
  const E = Math.PI / 2;
  const house = o => {
    const y = H(o.x, o.z), r = buildHouse(batch, { y, wall: '#efe0c0', roof: '#b8382a', beam: '#5a3a24', stone: '#b4a88c', shutters: '#2f6fc0', flowers: true, ...o });
    r.colliders.forEach(c => collision.addOBB(c)); if (r.chimney) chimneys.push(r.chimney); r.extras.forEach(e => group.add(e)); r.lights.forEach(l => lights.push(l)); return r;
  };
  const post = (x, z, h = 1.6, c = '#5a3a22') => batch.add('timber', boxGeo(0.2, h, 0.2, 1), M4(x, H(x, z) + h / 2, z), c, { jitter: 0.05 });
  const card = (x, y, z, ry, w, h, seed, title) => { const cv = scribbleCanvas(160, 200, { rows: 6, title, seed, bg: '#f2e8cc', ink: '#4a3a2a' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: TX.toTexture(cv, { repeat: false }), roughness: 0.9, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); return m; };

  // ---------- chegada da Passagem: arco de pedra clara, placa e lanternas ----------
  { const ax = 328, az = -229, y = H(ax, az);
    archway(batch, collision, { x: ax, y, z: az, w: 7, h: 4.6, stone: '#cfc3a6', gold: true });
    const p = plaque('Colinas das\nTravessias', { w: 2.8, h: 1.2, color: '#3d5f8a', ink: '#ffe9a8' }); p.position.set(ax, y + 5.9, az); p.rotation.y = Math.PI; group.add(p); const p2 = p.clone(); p2.rotation.y = 0; group.add(p2);
    for (const s of [-1, 1]) { pennant(batch, ax + s * 5.4, H(ax + s * 5.4, az - 1), az - 1, { h: 6, color: '#2f6fc0' }); lanterns.push(addLanternPost(batch, ax + s * 3.8, H(ax + s * 3.8, az + 3), az + 3, { h: 3.0 })); } }

  // ---------- Posto das patrulhas: galpão-sede, mastro com bandeira grande, fogueira ----------
  house({ x: 300, z: -154, w: 9.5, d: 7, floors: 2, rot: E * 0.85, seed: 301, signText: 'Posto' });
  house({ x: 362, z: -146, w: 8, d: 6.5, floors: 1, rot: -E * 0.8, seed: 302, wall: '#e8d4a8', roof: '#c8693d' });
  house({ x: 296, z: -118, w: 7.5, d: 6.5, floors: 1, rot: E * 0.4, seed: 303, wall: '#f0e2c0' });
  { const mx = 330, mz = -143, y = H(mx, mz);
    pennant(batch, mx, y, mz, { h: 11, color: '#2f6fc0', w: 3.2, hh: 1.9, emblem: '#f0c14a' });
    batch.add('stone', cylGeo(0.8, 1.1, 0.7, 8, 2), M4(mx, y + 0.3, mz), '#a89c82', { jitter: 0.06 }); collision.addCircle({ x: mx, z: mz, r: 0.9 }); }
  { const fx = 322, fz = -148, y = H(fx, fz);                      // fogueira do posto
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; batch.add('stone', new THREE.DodecahedronGeometry(0.28, 0), M4(fx + Math.cos(a) * 0.9, y + 0.14, fz + Math.sin(a) * 0.9), '#8a8070', { jitter: 0.1 }); }
    batch.add('glow', new THREE.ConeGeometry(0.42, 0.9, 6), M4(fx, y + 0.5, fz), hdr(4.5, 1.8, 0.4)); lights.push({ x: fx, y: y + 1.0, z: fz, color: '#ff9a4a', intensity: 5, distance: 16 });
    for (const [bx, bz, r] of [[-1.6, 0.4, 0.3], [1.5, -0.6, -0.3], [0.2, 1.7, 0.9]]) batch.add('bark', cylGeo(0.22, 0.24, 1.3, 6, 1), M4(fx + bx, y + 0.3, fz + bz, 0, 0, E), '#7a5a3a'); collision.addCircle({ x: fx, z: fz, r: 1.0 });
    const sp = createSparkles({ count: 14, radius: 0.35, height: 2.4, color: new THREE.Color().setRGB(3.0, 1.2, 0.3), size: 0.3 }); sp.position.set(fx, y + 0.8, fz); extras.push(sp); }

  // ---------- estação E12: Posto das cordas (rolos pendurados em ganchos numerados) ----------
  { const rx = 320, rz = -162, y = H(rx, rz);
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.22, 3.0, 0.22, 1), M4(rx + s * 2.3, y + 1.5, rz), '#6a4a2a', { jitter: 0.05 });
    batch.add('timber', boxGeo(5.0, 0.2, 0.28, 1), M4(rx, y + 2.9, rz), '#6a4a2a'); batch.add('timber', boxGeo(5.0, 0.16, 0.2, 1), M4(rx, y + 0.3, rz), '#6a4a2a');
    const sizes = [0.55, 0.38, 0.62, 0.3, 0.46], lens = [0.42, 0.3, 0.5, 0.26, 0.38];
    sizes.forEach((r, i) => { const x = rx - 1.9 + i * 0.95, hy = y + 2.55 - r;
      batch.add('metal', boxGeo(0.06, 0.34, 0.06, 1), M4(x, y + 2.7, rz + 0.1), '#4a4a52'); batch.add('metal', new THREE.TorusGeometry(0.12, 0.025, 5, 8), M4(x, y + 2.55, rz + 0.12), '#4a4a52');
      batch.add('plain', cylGeo(r, r, lens[i], 14, 2), M4(x, hy - 0.1, rz + 0.3, E, 0, 0), ['#d2b070', '#c4a060', '#dcbc7c', '#b99556', '#cba868'][i], { jitter: 0.06 });
      for (let k = -1; k <= 1; k++) batch.add('plain', new THREE.TorusGeometry(r * 1.01, 0.028, 5, 16), M4(x, hy - 0.1 + 0, rz + 0.3 + k * lens[i] * 0.3, 0, 0, 0), '#8a6a3a');   // voltas de corda
      batch.add('plain', cylGeo(r * 0.2, r * 0.2, lens[i] + 0.06, 6, 1), M4(x, hy - 0.1, rz + 0.3, E, 0, 0), '#5a3a22');
      batch.add('planks', boxGeo(0.34, 0.24, 0.04, 1), M4(x, y + 1.0, rz + 0.12), '#e8d9a4'); batch.add('plain', boxGeo(0.2, 0.04, 0.02, 1), M4(x, y + 1.02, rz + 0.15), '#3a2a18'); batch.add('plain', boxGeo(0.02, 1.3 - r, 0.02, 1), M4(x, y + 1.65 - r * 0.2, rz + 0.14), '#a8854a'); });
    batch.add('planks', boxGeo(3.4, 0.14, 1.1, 1.5), M4(rx, y + 0.55, rz + 1.1), '#8a6a42'); for (const s of [-1, 1]) batch.add('timber', boxGeo(0.14, 0.55, 0.14, 1), M4(rx + s * 1.5, y + 0.27, rz + 1.1), '#5a3a22');
    batch.add('plain', boxGeo(2.4, 0.06, 0.2, 1), M4(rx, y + 0.65, rz + 1.2), '#e8d9a4'); for (let i = 0; i <= 6; i++) batch.add('plain', boxGeo(0.03, 0.04, 0.16, 1), M4(rx - 1.2 + i * 0.4, y + 0.68, rz + 1.2), '#8a3a2a');
    collision.addOBB({ cx: rx, cz: rz, hw: 2.6, hd: 0.5, rot: 0, h: 3 }); collision.addOBB({ cx: rx, cz: rz + 1.1, hw: 1.8, hd: 0.6, rot: 0, h: 0.7 }); }

  // ---------- estação E13: quadro de cartões (três cartões, um com a letra de Cael) ----------
  { const bx = 336, bz = -158, y = H(bx, bz);
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.2, 2.8, 0.2, 1), M4(bx + s * 2.0, y + 1.4, bz), '#6a4a2a', { jitter: 0.05 });
    batch.add('plain', boxGeo(4.2, 1.8, 0.1, 1), M4(bx, y + 1.9, bz), '#b98a58', { jitter: 0.05 }); batch.add('timber', boxGeo(4.5, 0.14, 0.18, 1), M4(bx, y + 2.85, bz), '#5a3a22'); batch.add('timber', boxGeo(4.5, 0.14, 0.18, 1), M4(bx, y + 0.95, bz), '#5a3a22');
    [['A', -1.3], ['B', 0, ], ['C', 1.3]].forEach(([t, dx], i) => { card(bx + dx, y + 1.95, bz + 0.08, 0, 1.0, 1.35, 20 + i, t); batch.add('metal', new THREE.SphereGeometry(0.06, 5, 4), M4(bx + dx, y + 2.6, bz + 0.12), '#c0392b'); });
    batch.add('plain', boxGeo(0.5, 0.05, 0.04, 1), M4(bx + 1.3, y + 1.45, bz + 0.12), '#4a7ab8');   // marca azul na letra de Cael
    collision.addOBB({ cx: bx, cz: bz, hw: 2.3, hd: 0.4, rot: 0, h: 3 }); }

  // ---------- estação E14: depósito de placas (24 placas) e duas mesas de entrega ----------
  { const dx = 346, dz = -140, y = H(dx, dz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.24, 3.2, 0.24, 1), M4(dx + sx * 4.2, y + 1.6, dz - 0.6 + sz * 2.6), '#6a4a2a', { jitter: 0.05 });
    for (const s of [-1, 1]) batch.add('roof', boxGeo(10.4, 0.2, 3.6, 2), M4(dx, y + 3.55 + 0.25, dz - 0.6 + s * 1.5, s * 0.34, 0, 0), '#9a3a2a', { jitter: 0.05 });
    // 24 placas empilhadas (4 colunas x 6 camadas)
    for (let c = 0; c < 4; c++) for (let r = 0; r < 6; r++) batch.add('planks', boxGeo(0.9, 0.12, 0.6, 1), M4(dx - 3.6 + c * 1.1, y + 0.1 + r * 0.14, dz - 2.0, 0, (r % 2) * 0.12, 0), ['#d8c27a', '#c9b06a', '#e0cc88', '#bfa862'][(c + r) % 4], { jitter: 0.04 });
    batch.add('planks', boxGeo(0.7, 0.42, 0.06, 1), M4(dx - 3.6, y + 1.3, dz - 2.0), '#2f6fc0');
    // as duas mesas de entrega, cada uma com a sua etiqueta
    [[-1.0, '#e8d9a4'], [3.0, '#cfe0f0']].forEach(([ox, tag], i) => { const mx = dx + ox, mz = dz + 0.8;
      batch.add('planks', boxGeo(2.6, 0.14, 1.2, 1.5), M4(mx, y + 0.95, mz), '#8a6a42', { jitter: 0.04 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.14, 0.95, 0.14, 1), M4(mx + sx * 1.1, y + 0.47, mz + sz * 0.45), '#5a3a22');
      batch.add('planks', boxGeo(0.7, 0.04, 0.5, 1), M4(mx - 0.5, y + 1.04, mz), tag); batch.add('plain', boxGeo(0.5, 0.02, 0.04, 1), M4(mx - 0.5, y + 1.07, mz - 0.1), '#3a2a18'); batch.add('plain', boxGeo(0.5, 0.02, 0.04, 1), M4(mx - 0.5, y + 1.07, mz + 0.05), '#3a2a18');
      if (i === 1) for (let k = 0; k < 4; k++) batch.add('plain', boxGeo(0.5, 0.06, 0.12, 1), M4(mx + 0.4, y + 1.06 + 0.0, mz - 0.3 + k * 0.17), '#d8c27a');   // pedaços de tira
      collision.addOBB({ cx: mx, cz: mz, hw: 1.4, hd: 0.7, rot: 0, h: 1.0 }); });
    collision.addOBB({ cx: dx - 1.5, cz: dz - 2.0, hw: 2.6, hd: 0.5, rot: 0, h: 1.2 }); }

  // ---------- estação E15: cavalete da bandeira (malha 3 x 2, pintura interrompida) ----------
  { const cx = 338, cz = -150, y = H(cx, cz);
    for (const s of [-1, 1]) { batch.add('timber', cylGeo(0.08, 0.1, 2.8, 6, 1), M4(cx + s * 1.5, y + 1.4, cz + 0.5, -0.2, 0, s * 0.12), '#7a5a3a'); batch.add('timber', cylGeo(0.08, 0.1, 2.8, 6, 1), M4(cx + s * 1.5, y + 1.4, cz - 0.55, 0.2, 0, s * 0.12), '#7a5a3a'); }
    batch.add('timber', boxGeo(3.4, 0.12, 0.12, 1), M4(cx, y + 1.0, cz), '#6a4a2a'); batch.add('timber', boxGeo(3.4, 0.12, 0.12, 1), M4(cx, y + 2.4, cz), '#6a4a2a');
    const fc = TX.makeCanvas(480, 320), f = fc.getContext('2d'); f.fillStyle = '#f2e8cc'; f.fillRect(0, 0, 480, 320);
    f.fillStyle = '#2f6fc0'; f.fillRect(0, 0, 160, 320); f.fillStyle = '#3a7bd0'; f.fillRect(160, 0, 160, 160);
    f.strokeStyle = '#3a2a18'; f.lineWidth = 6; for (let i = 0; i <= 3; i++) { f.beginPath(); f.moveTo(i * 160, 0); f.lineTo(i * 160, 320); f.stroke(); } for (let j = 0; j <= 2; j++) { f.beginPath(); f.moveTo(0, j * 160); f.lineTo(480, j * 160); f.stroke(); }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.8), new THREE.MeshStandardMaterial({ map: TX.toTexture(fc, { repeat: false }), roughness: 0.9, side: THREE.DoubleSide })); flag.position.set(cx, y + 1.75, cz); group.add(flag);
    for (const [px, pz, w, rr] of [[-1.2, 1.5, 1.6, 0.2], [1.3, 1.9, 1.4, -0.3]]) { const sc = scribbleCanvas(200, 150, { rows: 0, title: '', seed: 5 }); const cv = TX.makeCanvas(256, 192), c2 = cv.getContext('2d'); c2.fillStyle = 'rgba(240,226,190,0.95)'; c2.fillRect(0, 0, 256, 192); c2.strokeStyle = '#3a2a18'; c2.lineWidth = 5; c2.strokeRect(20, 20, 216, 152); c2.beginPath(); c2.moveTo(20 + 72, 20); c2.lineTo(92, 172); c2.moveTo(164, 20); c2.lineTo(164, 172); c2.moveTo(20, 96); c2.lineTo(236, 96); c2.stroke(); c2.fillStyle = '#2f6fc0'; c2.fillRect(24, 24, px < 0 ? 66 : 140, px < 0 ? 144 : 70); void sc;
      group.add(groundDecal(cv, w, w * 0.75, cx + px, H(cx + px, cz + pz), cz + pz, rr)); }
    batch.add('plain', boxGeo(0.5, 0.3, 0.4, 1), M4(cx + 2.4, y + 0.15, cz + 0.2), '#2f6fc0'); batch.add('plain', boxGeo(0.5, 0.3, 0.4, 1), M4(cx + 2.4, y + 0.45, cz + 0.2, 0, 0.2, 0), '#f0c14a');   // potes de tinta azul e dourada
    collision.addOBB({ cx, cz, hw: 1.9, hd: 0.8, rot: 0, h: 2.8 }); collision.addCircle({ x: cx + 2.4, z: cz + 0.2, r: 0.4 }); }

  // ---------- estação E16: oficina de Cael (barra de um metro, corda, caderno, alvo de tiro) ----------
  { const ox = 314, oz = -134, y = H(ox, oz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.24, 3.0, 0.24, 1), M4(ox + sx * 3.2, y + 1.5, oz + sz * 2.4), '#6a4a2a', { jitter: 0.05 });
    for (const s of [-1, 1]) batch.add('roof', boxGeo(7.4, 0.18, 3.0, 2), M4(ox, y + 3.35 + 0.25, oz + s * 1.35, s * 0.3, 0, 0), '#b8382a', { jitter: 0.05 });
    batch.add('planks', boxGeo(4.2, 0.18, 1.3, 1.5), M4(ox, y + 1.0, oz), '#8a6a42', { jitter: 0.04 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.16, 1.0, 0.16, 1), M4(ox + sx * 1.9, y + 0.5, oz + sz * 0.5), '#5a3a22');
    batch.add('plain', boxGeo(3.2, 0.1, 0.34, 1), M4(ox - 0.2, y + 1.15, oz + 0.2), '#e8d9a4'); for (let i = 0; i <= 8; i++) batch.add('plain', boxGeo(0.035, 0.04, i % 2 ? 0.2 : 0.3, 1), M4(ox - 1.8 + i * 0.4, y + 1.2, oz + 0.2), '#8a3a2a');   // barra de 1 metro
    batch.add('plain', boxGeo(2.4, 0.05, 0.05, 1), M4(ox - 0.4, y + 1.12, oz - 0.2), '#a8854a'); batch.add('plain', new THREE.TorusGeometry(0.2, 0.03, 5, 12), M4(ox + 1.1, y + 1.13, oz - 0.25, E, 0, 0), '#a8854a');
    batch.add('planks', boxGeo(0.8, 0.05, 0.56, 1), M4(ox + 1.5, y + 1.12, oz + 0.15, 0, 0.25, 0), '#d8c8a0');   // caderno aberto
    batch.add('wall', boxGeo(0.02, 0.01, 0.4, 1), M4(ox + 1.5, y + 1.16, oz + 0.15, 0, 0.25, 0), '#3a2a18');
    // arco/aljava pendurados e alvo de palha
    batch.add('timber', boxGeo(0.1, 1.2, 0.1, 1), M4(ox - 3.15, y + 1.6, oz - 0.6), '#5a3a22'); batch.add('plain', cylGeo(0.07, 0.06, 0.6, 8, 1), M4(ox - 3.15, y + 1.9, oz - 0.6), '#6a4a2a');
    { const tx = 300, tz = -126; batch.add('plain', cylGeo(0.9, 0.9, 0.24, 14, 1), M4(tx, H(tx, tz) + 1.5, tz, E, 0.4, 0), '#e0c474', { jitter: 0.05 }); batch.add('plain', cylGeo(0.6, 0.6, 0.26, 14, 1), M4(tx, H(tx, tz) + 1.5, tz, E, 0.4, 0), '#c0392b'); batch.add('plain', cylGeo(0.28, 0.28, 0.28, 12, 1), M4(tx, H(tx, tz) + 1.5, tz, E, 0.4, 0), '#f0e0a0');
      for (const s of [-1, 1]) batch.add('timber', cylGeo(0.06, 0.08, 1.6, 5, 1), M4(tx + s * 0.55, H(tx, tz) + 0.7, tz + 0.0, 0, 0, s * 0.18), '#6a4a2a'); collision.addCircle({ x: tx, z: tz, r: 1.0 }); }
    collision.addOBB({ cx: ox, cz: oz, hw: 2.3, hd: 0.8, rot: 0, h: 1.2 }); }

  // ---------- quatro torres de vigia (telhado vermelho, bandeiras azuis) e o painel quadriculado ----------
  [[354, -208, 11], [390, -202, 12], [392, -172, 10.5], [346, -178, 11.5]].forEach(([x, z, h]) => watchtower(batch, collision, { x, y: H(x, z), z, h }));
  { const px = 366, pz = -183, y = H(px, pz);
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.18, 2.4, 0.18, 1), M4(px + s * 1.4, y + 1.2, pz), '#5a3a22');
    const cv = TX.makeCanvas(320, 240), c2 = cv.getContext('2d'); c2.fillStyle = '#f4ecd2'; c2.fillRect(0, 0, 320, 240); c2.strokeStyle = '#6a5a3a'; c2.lineWidth = 3;
    for (let i = 0; i <= 10; i++) { c2.beginPath(); c2.moveTo(i * 32, 0); c2.lineTo(i * 32, 240); c2.stroke(); } for (let j = 0; j <= 10; j++) { c2.beginPath(); c2.moveTo(0, j * 24); c2.lineTo(320, j * 24); c2.stroke(); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.95), new THREE.MeshStandardMaterial({ map: TX.toTexture(cv, { repeat: false }), roughness: 0.9, side: THREE.DoubleSide })); m.position.set(px, y + 1.8, pz + 0.05); group.add(m);
    batch.add('timber', boxGeo(2.9, 0.12, 0.14, 1), M4(px, y + 2.85, pz), '#5a3a22'); collision.addOBB({ cx: px, cz: pz, hw: 1.6, hd: 0.3, rot: 0, h: 2.8 }); }
  // fardos de feno, barris e caixas junto às torres e ao posto
  for (const [x, z] of [[372, -166], [376, -168], [298, -138], [352, -128]]) { const y = H(x, z); batch.add('plain', cylGeo(0.7, 0.7, 1.0, 10, 1), M4(x, y + 0.5, z, E, rnd() * 3, 0), '#d8c060', { jitter: 0.06 }); collision.addCircle({ x, z, r: 0.9 }); }
  addBarrel(batch, 324, H(324, -170), -170, 1, 0.3); addCrate(batch, 326, H(326, -170), -170.2, 1, 0.2); addSack(batch, 342, H(342, -132), -132, '#c8b48a', 2); addBarrel(batch, 352, H(352, -135), -135, 0.9);

  // ---------- travessia sinalizada: pórtico de madeira, placas, cordas e estacas com bandeirolas ----------
  { const tx = 330, tz = -80, y = H(tx, tz);
    for (const s of [-1, 1]) { batch.add('timber', boxGeo(0.4, 5.0, 0.4, 1), M4(tx + s * 3.2, y + 2.5, tz), '#6a4a2a', { jitter: 0.05 }); collision.addCircle({ x: tx + s * 3.2, z: tz, r: 0.5 }); }
    batch.add('timber', boxGeo(7.4, 0.5, 0.45, 1), M4(tx, y + 5.0, tz), '#5a3a22');
    const p = plaque('Travessia\nsinalizada', { w: 3.0, h: 1.2, color: '#6b4423', ink: '#ffe9b0' }); p.position.set(tx, y + 3.6, tz - 0.3); group.add(p); const p2 = p.clone(); p2.position.z = tz + 0.3; p2.rotation.y = Math.PI; group.add(p2);
    for (const s of [-1, 1]) pennant(batch, tx + s * 3.2, y + 5.2, tz, { h: 2.6, color: '#2f6fc0', w: 1.4, hh: 0.8, ry: s > 0 ? 0 : Math.PI }); }
  for (let k = 0; k < 5; k++) { const z = -126 + k * 10, x = 331 + Math.sin(k * 1.7) * 6, y = H(x + 3.2, z); post(x + 2.6, z, 1.5); batch.add('cloth', boxGeo(0.04, 0.32, 0.55, 1), M4(x + 2.6, y + 1.35, z + 0.3), k % 2 ? '#f0c14a' : '#2f6fc0'); }

  // ---------- cerca baixa ao longo do caminho, lanternas e pedras ----------
  fence(batch, [[304, -182], [314, -190], [316, -200]], H); fence(batch, [[345, -118], [352, -112], [360, -116]], H);
  [[330, -228], [326, -200], [334, -178], [332, -112], [331, -98], [310, -146], [352, -158], [366, -178]].forEach(([x, z]) => { if (islandHeight(DEF, x, z) !== -Infinity) lanterns.push(addLanternPost(batch, x, H(x, z), z, { h: 3.0 })); });
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 70, x = 330 + Math.cos(a) * r * 1.1, z = -150 + Math.sin(a) * r * 1.0; if (onPad(DEF, x, z, 1.3) || nearPath(DEF, x, z, 2) || collision.inside(x, z, 2) || islandHeight(DEF, x, z) === -Infinity) continue;
    const y = H(x, z), s = 0.6 + rnd() * 1.3; batch.add('stone', new THREE.DodecahedronGeometry(s, 0), M4(x, y + s * 0.35, z, rnd(), rnd() * 6, 0, 1.2, 0.75, 1), ['#a89c84', '#9a8e76', '#b8ac94'][i % 3], { jitter: 0.1 }); collision.addCircle({ x, z, r: s * 0.9 }); }

  // ---------- flora: colinas de grama alta, árvores esparsas, flores amarelas ----------
  const flora = createFlora({
    def: DEF, mats, collision, rnd: mulberry32(3232),
    ok: (x, z, pad = 0) => !collision.inside(x, z, pad) && !onPad(DEF, x, z, 1.05) && !nearPath(DEF, x, z, pad > 2 ? 3.2 : 0.4),
    trees: { variants: ['puffy', 'broad', 'pine'], step: 8, density: 0.2, scale: [0.9, 1.6], maxQ: 0.94, pine: 0.2 }, hue: 0.02, grass: 1.9, grassDensity: 0.62, ferns: 0, wildFlowers: 70,
    beds: [[292, -196, 14], [392, -118, 12], [276, -122, 10], [372, -232, 9]], flowerColors: ['#ffd23a', '#fff3c2', '#ff8fb0', '#8ab4ff'],
    grassColors: ['#4f9a2a', '#3f8a24', '#5aa832', '#357a20'],
  });
  group.add(flora.group);
  extras.forEach(e => group.add(e));
  group.add(batch.build({ name: 'colinas-batch' }));

  return {
    group, def: DEF, lanterns, flora, stations: COLINAS_STATIONS, lights,
    update(t, dt, cam) { flora.update(cam); },
    setDensity: (d, td) => flora.setDensity(d, td),
  };
}
