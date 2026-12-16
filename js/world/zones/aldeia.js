// Aldeia dos Curandeiros (encontros E07 e E08): casas de enxaimel com telhado de palha, uma torre de telhado cônico, a árvore grande,
// canteiros de flores lilases e ervas, riacho que vira cascata, a cozinha comunitária com os três sacos padrão, o depósito com a mesa
// de peças de 1/4 e a reta de 0 a 2 pintada no chão. Pistas: sacos-etiquetados (E07), livro-de-entregas (E08), caldeirao-verde.
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr, buildHouse, addLanternPost, addBarrel, addCrate, addSack } from '../../lib/builders.js?v=d39fd54fb3';
import { createSmoke, createGlowPoints, createSparkles } from '../../lib/fx.js?v=d39fd54fb3';
import * as TX from '../../lib/textures.js?v=d39fd54fb3';
import { mulberry32, lerp } from '../../lib/noise.js?v=d39fd54fb3';
import { ISLANDS, islandHeight, nearPath, onPad, qOf, streamWeight } from '../island-shape.js?v=d39fd54fb3';
import { plaque, groundDecal, scribbleCanvas, fence, createFlora } from './common.js?v=d39fd54fb3';

export const ALDEIA_STATIONS = [
  { id: 'tres-sacos-padrao', pos: [38, -352], reach: 4.2, label: 'Examinar os três sacos padrão', sub: 'Cozinha comunitária', kind: 'supplies', quest: 'E07' },
  { id: 'pecas-de-um-quarto', pos: [14, -345], reach: 4, label: 'Conferir as peças de 1/4', sub: 'Depósito das reservas', kind: 'dialog', glyph: '¼', title: 'Peças de um quarto',
    text: 'Sobre a mesa, peças iguais, cada uma é um quarto de um saco padrão. No chão, uma reta pintada vai do 0 ao 2. Quando um saco fica completo, a próxima peça precisa de outro saco.' },
  { id: 'livro-de-entregas', pos: [19, -342], reach: 3.6, label: 'Ler o livro de entregas', sub: 'Depósito das reservas', kind: 'dialog', glyph: '▤', title: 'Livro de entregas',
    text: 'O livro está aberto num cavalete. As anotações são feitas em sacos e em partes de saco, e há uma linha que dois trabalhadores discutem: uma entrega maior que um saco inteiro.' },
  { id: 'caldeirao-de-tintura', pos: [66, -364], reach: 4, label: 'Olhar o caldeirão', sub: 'Casa das tinturas', kind: 'dialog', glyph: '♨', title: 'Caldeirão de tintura',
    text: 'Um caldeirão ao ar livre solta vapor verde. Cada curandeira mistura o verde do seu jeito.' },
];

export function buildAldeia({ collision, mats }) {
  const DEF = ISLANDS.aldeia, H = (x, z) => { const h = islandHeight(DEF, x, z); return h === -Infinity ? DEF.y0 : h; };
  const group = new THREE.Group(); group.name = 'aldeia';
  const rnd = mulberry32(4242), batch = new GeoBatch({ ...mats });
  const lanterns = [], chimneys = [], lights = [], extras = [];
  const house = o => {
    const y = H(o.x, o.z), r = buildHouse(batch, { y, wall: '#f1e3c0', roof: '#d4ae50', beam: '#5a3a22', stone: '#bdb095', shutters: '#4f8a5a', flowers: true, ...o });
    r.colliders.forEach(c => collision.addOBB(c)); if (r.chimney) chimneys.push(r.chimney); r.extras.forEach(e => group.add(e)); r.lights.forEach(l => lights.push(l)); return r;
  };
  const E = Math.PI / 2;

  // ---------- casas da aldeia ----------
  [{ x: 10, z: -290, w: 8.5, d: 7, floors: 2, rot: E, wall: '#f4e6c4', shutters: '#4f8a5a' }, { x: 7, z: -313, w: 9, d: 7.5, floors: 2, rot: E, wall: '#ecdab4', shutters: '#7a62b0' },
    { x: 58, z: -284, w: 8.5, d: 7, floors: 2, rot: -E, wall: '#efe0b8', shutters: '#5a9a6a' }, { x: 62, z: -300, w: 8, d: 6.5, floors: 1, rot: -E, wall: '#f4e6c4', shutters: '#7a62b0' },
    { x: 12, z: -272, w: 7, d: 6.5, floors: 1, rot: E, wall: '#ecdab4', shutters: '#4f8a5a' }, { x: -4, z: -296, w: 8, d: 7, floors: 2, rot: 1.2, wall: '#f1e3c0', shutters: '#5a9a6a' },
  ].forEach((o, i) => house({ ...o, seed: 50 + i }));
  // cozinha comunitária (grande, com chaminé), depósito e casa das tinturas
  house({ x: 35, z: -363, w: 12.5, d: 8.5, floors: 2, rot: 0, wall: '#f6ebcc', shutters: '#4f8a5a', seed: 7, signText: 'Cozinha comunitária' });
  house({ x: 13, z: -358, w: 10, d: 7, floors: 1, rot: 0, wall: '#e6d3a8', shutters: '#7a5a34', seed: 8, signText: 'Depósito' });
  house({ x: 64, z: -374, w: 9, d: 7, floors: 2, rot: 0, wall: '#eef0d0', shutters: '#6aa86a', seed: 9, signText: 'Tinturas' });

  // ---------- torre de telhado cônico ----------
  { const tx = 82, tz = -336, y = H(tx, tz);
    batch.add('stone', cylGeo(3.3, 3.9, 15, 14, 3), M4(tx, y + 6.5, tz), '#e2d4b4', { jitter: 0.05, ao: { y0: y - 1, y1: y + 6, amount: 0.22 } });
    batch.add('stone', cylGeo(4.1, 3.8, 0.7, 14, 3), M4(tx, y + 14.1, tz), '#d4c5a2');
    batch.add('roof', new THREE.ConeGeometry(4.6, 7.2, 14), M4(tx, y + 18, tz), '#b5683a', { jitter: 0.03 });
    batch.add('metal', new THREE.SphereGeometry(0.35, 8, 6), M4(tx, y + 21.8, tz), '#f0c14a');
    for (let k = 0; k < 4; k++) { const a = k * E + 0.4; batch.add('glow', boxGeo(0.5, 1.1, 0.12, 1), M4(tx + Math.sin(a) * 3.4, y + 10.5, tz + Math.cos(a) * 3.4, 0, a, 0), hdr(2.6, 1.8, 0.8)); }
    collision.addCircle({ x: tx, z: tz, r: 4.2 });
    batch.add('timber', boxGeo(1.7, 2.8, 0.3, 1), M4(tx, y + 1.4, tz + 3.7), '#7b4a2b'); }

  // ---------- poço da praça ----------
  { const wx = 38, wz = -318, y = H(wx, wz);
    batch.add('stone', cylGeo(1.5, 1.7, 1.1, 14, 2), M4(wx, y + 0.5, wz), '#c9bca0', { jitter: 0.06 });
    batch.add('glow', new THREE.CircleGeometry(1.15, 14).rotateX(-Math.PI / 2), M4(wx, y + 0.95, wz), hdr(0.3, 1.1, 1.5));
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.2, 2.8, 0.2, 1), M4(wx + s * 1.5, y + 1.8, wz), '#5a3a22');
    batch.add('timber', boxGeo(3.6, 0.2, 0.2, 1), M4(wx, y + 3.2, wz), '#5a3a22');
    for (const s of [-1, 1]) batch.add('roof', boxGeo(2.2, 0.15, 2.2, 1.5), M4(wx + s * 0.9, y + 3.5, wz, 0, 0, -s * 0.5), '#d4ae50');
    collision.addCircle({ x: wx, z: wz, r: 1.8 }); }

  // ---------- grande árvore sobre a aldeia ----------
  { const gx = -10, gz = -322, y = H(gx, gz);
    batch.add('bark', cylGeo(1.5, 2.6, 15, 12, 3), M4(gx, y + 6.5, gz), '#7a5a3a', { jitter: 0.05, ao: { y0: y - 1, y1: y + 7, amount: 0.25 } });
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + 0.3; batch.add('bark', cylGeo(0.5, 0.9, 6.5, 6, 2), M4(gx + Math.cos(a) * 2.2, y + 11 + (k % 2) * 1.2, gz + Math.sin(a) * 2.2, Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8), '#6f5233'); batch.add('bark', new THREE.ConeGeometry(1.0, 2.4, 6), M4(gx + Math.cos(a) * 2.9, y + 0.5, gz + Math.sin(a) * 2.9, 0, 0, Math.cos(a) * 0.6), '#7a5a3a'); }
    const greens = ['#5aa840', '#79c04a', '#4f9a3c', '#8acb56', '#6fb446'];
    for (let k = 0; k < 13; k++) { const a = rnd() * 6.28, r = 3 + rnd() * 10, s = 4.6 + rnd() * 4.2; batch.add('leafStatic', new THREE.IcosahedronGeometry(s, 2), M4(gx + Math.cos(a) * r, y + 15 + rnd() * 7 + (10 - r) * 0.15, gz + Math.sin(a) * r, 0, 0, 0, 1.15, 0.78, 1.15), greens[k % 5], { jitter: 0.1 }); }
    for (let k = 0; k < 5; k++) { const a = k * 1.3; batch.add('plain', new THREE.IcosahedronGeometry(0.28, 1), M4(gx + Math.cos(a) * 7, y + 12.5, gz + Math.sin(a) * 7), hdr(2.8, 2.0, 0.8)); }
    collision.addCircle({ x: gx, z: gz, r: 3.4 }); }

  // ---------- cerca e canteiros do campo de ervas ----------
  fence(batch, [[56, -334], [86, -334], [86, -306], [56, -306]], H);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const bx = 62 + c * 6, bz = -328 + r * 7, y = H(bx, bz);
    batch.add('planks', boxGeo(5, 0.5, 1.7, 1.5), M4(bx, y + 0.22, bz), '#a8774a', { jitter: 0.05 });
    batch.add('plain', boxGeo(4.6, 0.12, 1.4, 1), M4(bx, y + 0.5, bz), '#4a3020');
    for (let k = 0; k < 9; k++) batch.add('plain', new THREE.IcosahedronGeometry(0.2 + rnd() * 0.12, 0), M4(bx - 2 + k * 0.5, y + 0.7, bz + (rnd() - 0.5) * 0.9), (r + c + k) % 3 === 0 ? '#b690f0' : (k % 2 ? '#6db646' : '#8cd05a'), { jitter: 0.1 });
    collision.addOBB({ cx: bx, cz: bz, hw: 2.6, hd: 0.95, rot: 0, h: 0.8 });
  }

  // ---------- estação 1: cozinha comunitária (E07): três sacos padrão iguais com etiquetas de madeira ----------
  { const sx = 38, sz = -352, y = H(sx, sz);
    batch.add('planks', boxGeo(8, 0.18, 2.6, 1.5), M4(sx, y + 0.1, sz + 0.1), '#b98a58', { jitter: 0.05 });
    [-1, 0, 1].forEach((k, i) => {
      const x = sx + k * 2.4, g = new THREE.SphereGeometry(0.62, 12, 10); g.scale(1, 1.3, 0.92);
      batch.add('cloth', g, M4(x, y + 0.95, sz, 0, 0.2 * k, 0), ['#dcc690', '#e3d19c', '#d4bc84'][i], { jitter: 0.06 });
      batch.add('cloth', new THREE.ConeGeometry(0.22, 0.42, 7), M4(x, y + 1.82, sz, 0, 0, 0), '#cdb47a');
      batch.add('timber', new THREE.TorusGeometry(0.28, 0.04, 5, 10).rotateX(Math.PI / 2), M4(x, y + 1.72, sz), '#6a4a2a');
      batch.add('planks', boxGeo(0.5, 0.36, 0.06, 1), M4(x + 0.1, y + 1.3, sz + 0.62, 0, 0, 0.06), '#c49a62'); batch.add('timber', boxGeo(0.04, 0.3, 0.04, 1), M4(x + 0.1, y + 1.65, sz + 0.6), '#4a3020');
      batch.add('plain', boxGeo(0.28, 0.04, 0.02, 1), M4(x + 0.1, y + 1.31, sz + 0.66, 0, 0, 0.06), '#5a3a22'); });
    collision.addOBB({ cx: sx, cz: sz, hw: 4, hd: 0.9, rot: 0, h: 1.2 }); }
  // barris, caixas, sacos à porta da cozinha e fila de panelas
  addBarrel(batch, 27, H(27, -357), -357, 1, 0.3); addBarrel(batch, 28.4, H(28.4, -358), -358, 0.9); addCrate(batch, 43, H(43, -357), -356.5, 1, 0.3); addCrate(batch, 44.4, H(44.4, -357), -357, 0.9, 0.9); addSack(batch, 42, H(42, -358), -358, '#d8c394', 1);
  { const bx = 29, bz = -350, y = H(bx, bz);
    batch.add('planks', boxGeo(4.4, 0.14, 1.2, 1.5), M4(bx, y + 0.95, bz), '#c49a62'); for (const s of [-1, 1]) batch.add('timber', boxGeo(0.16, 0.95, 0.16, 1), M4(bx + s * 2, y + 0.47, bz), '#5a3a22');
    for (let i = 0; i < 4; i++) batch.add('metal', cylGeo(0.26, 0.2, 0.28, 10, 1), M4(bx - 1.5 + i, y + 1.18, bz), '#5a5a62'); collision.addOBB({ cx: bx, cz: bz, hw: 2.2, hd: 0.6, rot: 0, h: 1.1 }); }

  // ---------- estação 2: depósito (E08): mesa de peças de 1/4 + livro de entregas ----------
  { const mx = 14, mz = -345, y = H(mx, mz);
    batch.add('planks', boxGeo(3.4, 0.16, 1.5, 1.5), M4(mx, y + 1.0, mz), '#c49a62', { jitter: 0.04 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.18, 1.0, 0.18, 1), M4(mx + sx * 1.5, y + 0.5, mz + sz * 0.6), '#5a3a22');
    const cols = ['#e8b84a', '#6fb7c8', '#e8845a', '#8fc65a', '#c490e8', '#e8b84a', '#6fb7c8'];
    for (let i = 0; i < 7; i++) { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14, 1, false, 0, Math.PI / 2); batch.add('plain', g, M4(mx - 1.2 + (i % 4) * 0.8, y + 1.12, mz - 0.3 + Math.floor(i / 4) * 0.7, 0, i * 0.7, 0), cols[i], { jitter: 0.04 }); }
    batch.add('timber', new THREE.TorusGeometry(0.62, 0.05, 5, 16).rotateX(Math.PI / 2), M4(mx + 1.2, y + 1.1, mz + 0.35), '#6a4a2a');
    collision.addOBB({ cx: mx, cz: mz, hw: 1.8, hd: 0.85, rot: 0, h: 1.2 });
    const ex = 19, ez = -342, ey = H(ex, ez);
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.1, 2.0, 0.1, 1), M4(ex + s * 0.6, ey + 0.95, ez - 0.3, -0.25, 0, 0), '#5a3a22'); batch.add('timber', boxGeo(0.1, 2.0, 0.1, 1), M4(ex, ey + 0.95, ez + 0.55, 0.25, 0, 0), '#5a3a22');
    batch.add('planks', boxGeo(1.7, 0.1, 0.4, 1), M4(ex, ey + 1.1, ez + 0.05, -0.25, 0, 0), '#b98a58');
    collision.addCircle({ x: ex, z: ez, r: 0.9 }); }
  for (let i = 0; i < 5; i++) addSack(batch, 6 + (i % 3) * 1.1, H(6, -352), -351 - Math.floor(i / 3) * 1.0, ['#d8c394', '#e0cf9d', '#c9b27a'][i % 3], i); addBarrel(batch, 4.6, H(4.6, -349), -349, 1); addCrate(batch, 21, H(21, -353), -353, 1, 0.4);

  // ---------- estação: casa das tinturas, caldeirão verde ----------
  { const cx = 66, cz = -364, y = H(cx, cz);
    for (let i = 0; i < 4; i++) batch.add('bark', cylGeo(0.12, 0.12, 1.2, 5, 1), M4(cx, y + 0.18, cz, 0.25, i * 0.8, 0), '#4a3020');
    batch.add('glow', new THREE.ConeGeometry(0.4, 0.7, 6), M4(cx, y + 0.3, cz), hdr(3.6, 1.5, 0.4));
    batch.add('metal', new THREE.SphereGeometry(0.9, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).rotateX(Math.PI), M4(cx, y + 1.45, cz), '#2a2c30');
    batch.add('metal', new THREE.TorusGeometry(0.9, 0.08, 6, 16).rotateX(Math.PI / 2), M4(cx, y + 1.45, cz), '#3a3c42');
    batch.add('glow', new THREE.CircleGeometry(0.85, 16).rotateX(-Math.PI / 2), M4(cx, y + 1.42, cz), hdr(0.6, 2.4, 0.9));
    for (let i = 0; i < 3; i++) { const a = i * 2.1; batch.add('metal', cylGeo(0.06, 0.06, 1.5, 4, 1), M4(cx + Math.cos(a) * 0.95, y + 0.7, cz + Math.sin(a) * 0.95, 0, 0, Math.cos(a) * 0.25), '#2a2c30'); }
    collision.addCircle({ x: cx, z: cz, r: 1.2 });
    for (let i = 0; i < 3; i++) addCrate(batch, 72 + i * 1.1, H(72, -366), -366 + i * 0.4, 0.8, i);
    const sp = createSparkles({ count: 36, radius: 0.55, height: 4.2, color: new THREE.Color().setRGB(0.6, 2.4, 0.9), size: 0.55 }); sp.position.set(cx, y + 1.5, cz); extras.push(sp); }

  // ---------- caminho: lanternas, bandeiras, placas ----------
  const lampSpots = [[28, -264], [35, -278], [28, -296], [36, -308], [30, -328], [42, -332], [34, -344], [44, -347], [24, -349], [56, -355], [70, -349], [90, -351], [40, -358]];
  lampSpots.forEach(([x, z]) => lanterns.push(addLanternPost(batch, x, H(x, z), z, { h: 3.2 })));
  for (const [x, z] of [[32, -312], [44, -312], [32, -324], [44, -324]]) {
    const y = H(x, z); batch.add('timber', cylGeo(0.07, 0.1, 5.2, 6, 1), M4(x, y + 2.6, z), '#4a3020');
    const f = new THREE.PlaneGeometry(1.4, 0.8); batch.add('cloth', f, M4(x + 0.75, y + 4.6, z, 0, 0.1, 0), '#4fa86a'); batch.add('metal', new THREE.SphereGeometry(0.1, 6, 5), M4(x, y + 5.25, z), '#f0c14a'); }
  const plaq = (txt, x, z, w, h, ry = 0, dy = 2.2) => { const y = H(x, z); const p = plaque(txt, { w, h }); p.position.set(x, y + dy, z); p.rotation.y = ry; group.add(p); for (const s of [-1, 1]) batch.add('timber', cylGeo(0.07, 0.09, dy + 0.4, 6, 1), M4(x + s * (w / 2 - 0.15) * Math.cos(ry), y + (dy + 0.4) / 2 - 0.2, z - s * (w / 2 - 0.15) * Math.sin(ry)), '#4a3020'); };
  plaq('Estrada Velha', 26.5, -266, 2.4, 0.7); plaq('Cozinha\ncomunitária', 28, -354, 2.4, 1.1, 0, 2.5); plaq('Depósito\ndas reservas', 5, -355, 2.4, 1.1, 0.4, 2.5);
  plaq('Casa das\ntinturas', 57, -368, 2.2, 1.1, 0, 2.5); plaq('Campos de ervas', 55, -330, 2.6, 0.7, 0.6); plaq('Ponte das Brasas', 93, -345, 2.8, 0.7, 0.3);
  // cabeceira da Ponte das Brasas: arco de pedra
  { const bx = 94, bz = -350, y = H(bx, bz);
    for (const s of [-1, 1]) batch.add('stone', boxGeo(1.1, 4.4, 1.1, 2), M4(bx, y + 2.2, bz + s * 4.2), '#d8cdb0', { jitter: 0.05 });
    batch.add('stone', boxGeo(1.4, 0.9, 10, 2), M4(bx, y + 4.6, bz), '#dccfb0'); batch.add('metal', new THREE.SphereGeometry(0.45, 10, 8), M4(bx, y + 5.5, bz), '#f4c75a');
    for (const s of [-1, 1]) collision.addCircle({ x: bx, z: bz + s * 4.2, r: 0.8 }); }
  // estandartes verdes sobre a cozinha
  for (const s of [-1, 1]) { const x = 35 + s * 6.8, z = -358, y = H(x, z); batch.add('timber', cylGeo(0.08, 0.1, 7.5, 6, 1), M4(x, y + 3.7, z), '#4a3020'); batch.add('cloth', new THREE.PlaneGeometry(1.6, 3.4), M4(x + s * 0.9, y + 5.6, z, 0, Math.PI / 2 * 0, 0), '#5fb67a'); batch.add('metal', new THREE.SphereGeometry(0.14, 6, 5), M4(x, y + 7.6, z), '#f0c14a'); }

  // ---------- geometria fundida, decalques ----------
  group.add(batch.build({ name: 'aldeia-batch' }));
  { const c = TX.makeCanvas(1024, 96), ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(244,234,200,0.0)'; ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = 'rgba(244,236,206,0.92)'; ctx.fillRect(16, 38, 992, 20);
    ctx.fillStyle = '#4a3020'; ctx.strokeStyle = '#4a3020'; ctx.lineWidth = 5;
    for (let i = 0; i <= 8; i++) { const x = 16 + i * 124, big = i % 4 === 0; ctx.beginPath(); ctx.moveTo(x, big ? 14 : 24); ctx.lineTo(x, big ? 84 : 72); ctx.stroke(); }
    ctx.font = 'bold 34px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillText('0', 16, 100 - 14); ctx.fillText('1', 512, 100 - 14); ctx.fillText('2', 1008, 100 - 14);
    group.add(groundDecal(c, 16, 1.5, 14, H(14, -339.5), -339.5, 0)); }
  { const c = scribbleCanvas(256, 160, { rows: 8, title: 'Entregas', seed: 3 }), pg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), new THREE.MeshStandardMaterial({ map: TX.toTexture(c, { repeat: false }), roughness: 0.9, side: THREE.DoubleSide }));
    const y = H(19, -342); pg.position.set(19, y + 1.25, -341.8); pg.rotation.set(-0.25, 0, 0); group.add(pg); }

  // ---------- flora ----------
  const flora = createFlora({
    def: DEF, mats, collision, rnd: mulberry32(909),
    ok: (x, z, pad = 0) => !collision.inside(x, z, pad) && !onPad(DEF, x, z, 1.0) && !nearPath(DEF, x, z, pad > 2 ? 3.0 : 0.4) && streamWeight(DEF, x, z) < (pad > 2 ? 0.5 : 0.3) && !(x > 55 && x < 87 && z > -335 && z < -305),
    trees: { variants: ['puffy', 'broad', 'autumn'], step: 7.4, density: 0.26, scale: [0.9, 1.6], maxQ: 0.94 }, grassColors: ['#4a8a26', '#58982c', '#3e7a22', '#66a432'], beds: DEF.flowerBeds.map(b => [b[0], b[1], b[2] * 0.9]), grass: 1.9, ferns: 4.2, wildFlowers: 22,
  });
  group.add(flora.group);
  // luzes, fumaça das chaminés
  const smokeOrigins = chimneys.map(c => new THREE.Vector3(c.x, c.y, c.z));
  group.add(createSmoke(smokeOrigins));
  const glowPts = [...lanterns.map(l => new THREE.Vector3(l.x, l.y, l.z)), ...lights.filter(l => l.door).map(l => new THREE.Vector3(l.x, l.y, l.z))];
  group.add(createGlowPoints(glowPts));
  extras.forEach(e => group.add(e));
  void lerp; void qOf;
  return { group, def: DEF, lanterns, flora, stations: ALDEIA_STATIONS, update(t, dt, cam) { flora.update(cam); }, setDensity: (d, td) => flora.setDensity(d, td) };
}
