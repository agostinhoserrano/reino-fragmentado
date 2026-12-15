// Forja das Centelhas (encontros E09 a E11): ilha de rocha escura com o vulcão e os picos nevados ao norte, o galpão de pedra com boca de
// fornalha acesa e duas chaminés, o Pátio das Bigornas, as bancadas (etiquetas, réguas, plano da passagem), estandartes pretos com martelos
// dourados cruzados e, ao sul, A Passagem em reparo (reaberta depois de E11). Pistas: barras-etiquetadas, regua-da-forja, desenho-da-passagem.
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr, buildHouse, addLanternPost, addBarrel, addCrate, addSack } from '../../lib/builders.js?v=aed5dbba19';
import { createSmoke, createGlowPoints, createSparkles } from '../../lib/fx.js?v=aed5dbba19';
import * as TX from '../../lib/textures.js?v=aed5dbba19';
import { mulberry32 } from '../../lib/noise.js?v=aed5dbba19';
import { ISLANDS, islandHeight, nearPath, onPad } from '../island-shape.js?v=aed5dbba19';
import { plaque, groundDecal, scribbleCanvas, createFlora } from './common.js?v=aed5dbba19';

export const FORJA_STATIONS = [
  { id: 'barras-etiquetadas', pos: [288, -350], reach: 4, zone: 'forja', label: 'Examinar as barras etiquetadas', sub: 'Bancada das etiquetas', kind: 'dialog', glyph: '▬', title: 'Barras etiquetadas',
    text: 'Sobre a bancada, barras de ferro de tamanhos variados, cada uma com uma etiqueta de madeira presa por um fio. Algumas foram separadas só pela etiqueta, sem que ninguém as tenha colocado lado a lado.' },
  { id: 'regua-da-forja', pos: [290, -330], reach: 4, zone: 'forja', label: 'Olhar as duas réguas', sub: 'Bancada das réguas', kind: 'dialog', glyph: '⟷', title: 'Réguas da forja',
    text: 'Duas réguas do mesmo comprimento descansam lado a lado: uma equipe marcou quartos, a outra marcou sextos. Cada equipe só enxerga os próprios traços.' },
  { id: 'desenho-da-passagem', pos: [314, -328], reach: 4, zone: 'forja', label: 'Ver o desenho da Passagem', sub: 'Mesa do plano da passagem', kind: 'dialog', glyph: '▥', title: 'Desenho da Passagem',
    text: 'O plano revisado está aberto sobre a mesa, preso por quatro pesos de ferro. Ao lado, uma ficha antiga de medidas, amarelada, que os ferreiros ainda consultam.' },
  { id: 'dois-trechos', pos: [320, -321], reach: 3.6, zone: 'forja', label: 'Conferir os dois trechos', sub: 'Mesa dos ferreiros', kind: 'dialog', glyph: '＋', title: 'Dois trechos de um metro',
    text: 'Dois trechos de barra repousam sobre um metro dividido em quartos. Falta registrar quanto, juntos, eles cobrem do metro.' },
  { id: 'regua-de-decimos', pos: [280, -356], reach: 3.6, zone: 'forja', label: 'Olhar a régua de décimos', sub: 'Canto do aprendiz', kind: 'dialog', glyph: '⌖', title: 'Régua de décimos',
    text: 'Uma régua comprida, dividida em dez partes iguais, com um cursor de latão que corre sobre ela. Uns anotam com vírgula, outros com fração.' },
];

export function buildForja({ collision, mats }) {
  const DEF = ISLANDS.forja, H = (x, z) => { const h = islandHeight(DEF, x, z); return h === -Infinity ? DEF.y0 : h; };
  const group = new THREE.Group(); group.name = 'forja';
  const rnd = mulberry32(7771), batch = new GeoBatch({ ...mats });
  const lanterns = [], chimneys = [], lights = [], extras = [], embers = [];
  const E = Math.PI / 2;
  const house = o => {
    const y = H(o.x, o.z), r = buildHouse(batch, { y, wall: '#6d6672', roof: '#3b3541', beam: '#2a2024', stone: '#4e4856', shutters: '#8a3a2a', flowers: false, ...o });
    r.colliders.forEach(c => collision.addOBB(c)); if (r.chimney) chimneys.push(r.chimney); r.extras.forEach(e => group.add(e)); r.lights.forEach(l => lights.push(l)); return r;
  };
  const DARK = '#4c4652', DARK2 = '#3a3542', IRON = '#2c2c34', GOLD = '#f0c14a';

  // ---------- galpão da forja: pedra escura, boca de fornalha acesa e duas chaminés ----------
  { const fx = 300, fz = -372, y = H(fx, fz), W = 21, D = 10, h = 7.4;
    batch.add('stone', boxGeo(W, h, D, 3), M4(fx, y + h / 2, fz), DARK, { jitter: 0.06, ao: { y0: y - 1, y1: y + 3, amount: 0.3 } });
    batch.add('stone', boxGeo(W + 0.8, 0.5, D + 0.8, 3), M4(fx, y + 0.1, fz), '#5a5462');
    for (const s of [-1, 1]) batch.add('roof', boxGeo(W + 1.6, 0.35, D / 2 + 1.4, 3), M4(fx, y + h + 1.6, fz + s * (D / 4 + 0.1), s * -0.42, 0, 0), '#2e2a36', { jitter: 0.04 });
    batch.add('timber', boxGeo(W + 1.8, 0.4, 0.4, 2), M4(fx, y + h + 3.0, fz), '#2a2024');
    batch.add('stone', boxGeo(W, 2.4, 0.6, 3), M4(fx, y + h + 1.2, fz + D / 2 - 0.1), DARK);   // empena
    // boca da fornalha (sul): moldura de pedra, brasa e luz
    batch.add('stone', boxGeo(5.6, 4.2, 0.9, 2), M4(fx + 4, y + 2.1, fz + D / 2 + 0.2), '#3a3542', { jitter: 0.05 });
    batch.add('glow', boxGeo(3.6, 2.6, 0.2, 1), M4(fx + 4, y + 1.7, fz + D / 2 + 0.7), hdr(5.0, 1.7, 0.35));
    batch.add('glow', boxGeo(2.4, 0.3, 0.5, 1), M4(fx + 4, y + 0.55, fz + D / 2 + 1.0), hdr(6.5, 3.0, 0.6));
    batch.add('metal', boxGeo(3.9, 0.22, 0.3, 1), M4(fx + 4, y + 3.2, fz + D / 2 + 0.75), IRON);
    for (const s of [-1, 0, 1]) batch.add('metal', boxGeo(0.12, 2.6, 0.12, 1), M4(fx + 4 + s * 1.2, y + 1.7, fz + D / 2 + 0.85), IRON);
    // porta e janelas
    batch.add('timber', boxGeo(2.2, 3.3, 0.3, 1), M4(fx - 5, y + 1.65, fz + D / 2 + 0.05), '#2a2024');
    batch.add('glow', boxGeo(1.0, 1.0, 0.14, 1), M4(fx - 1, y + 4.6, fz + D / 2 + 0.05), hdr(2.8, 1.2, 0.4)); batch.add('glow', boxGeo(1.0, 1.0, 0.14, 1), M4(fx - 8, y + 4.6, fz + D / 2 + 0.05), hdr(2.8, 1.2, 0.4));
    // duas chaminés
    for (const s of [-1, 1]) { const cx = fx + s * 6.5, cz = fz - 1.5; batch.add('stone', cylGeo(0.95, 1.25, 7.5, 10, 3), M4(cx, y + h + 3.4, cz), '#3a3542', { jitter: 0.04 }); batch.add('stone', cylGeo(1.25, 1.0, 0.5, 10, 1), M4(cx, y + h + 7.3, cz), '#4e4856'); chimneys.push(new THREE.Vector3(cx, y + h + 7.8, cz)); }
    // estandartes pretos ladeando a boca
    lights.push({ x: fx + 4, y: y + 1.8, z: fz + D / 2 + 2.2, color: '#ff7a2a', intensity: 7, distance: 22 });
    collision.addOBB({ cx: fx, cz: fz, hw: W / 2 + 0.3, hd: D / 2 + 0.3, rot: 0, h: 8 });
    // forjas ao ar livre: duas braseiras de ferro junto à parede
    for (const s of [-1, 1]) { const bx = fx + s * 9.5, bz = fz + D / 2 + 3.2, by = H(bx, bz); batch.add('metal', cylGeo(0.7, 0.45, 0.6, 8, 1), M4(bx, by + 1.0, bz), IRON); batch.add('glow', new THREE.ConeGeometry(0.55, 0.5, 7), M4(bx, by + 1.4, bz), hdr(5, 1.8, 0.4)); for (const a of [0, 2.1, 4.2]) batch.add('metal', cylGeo(0.05, 0.05, 1.0, 4, 1), M4(bx + Math.cos(a) * 0.5, by + 0.5, bz + Math.sin(a) * 0.5), IRON); collision.addCircle({ x: bx, z: bz, r: 0.9 }); lanterns.push({ x: bx, y: by + 1.7, z: bz }); embers.push([bx, by + 1.5, bz]); } }

  // ---------- Pátio das Bigornas ----------
  const anvil = (x, z, rot = 0, big = 1) => {
    const y = H(x, z);
    batch.add('bark', cylGeo(0.5 * big, 0.62 * big, 0.9, 8, 1), M4(x, y + 0.45, z), '#4a3322', { jitter: 0.06 });
    batch.add('metal', boxGeo(0.44 * big, 0.2, 1.1 * big, 1), M4(x, y + 1.0, z, 0, rot, 0), '#3a3a44');
    batch.add('metal', boxGeo(0.36 * big, 0.32, 0.5 * big, 1), M4(x, y + 1.2, z, 0, rot, 0), '#34343c');
    batch.add('metal', boxGeo(0.62 * big, 0.14, 1.3 * big, 1), M4(x, y + 1.36, z, 0, rot, 0), '#42424c');
    batch.add('metal', new THREE.ConeGeometry(0.17 * big, 0.55 * big, 6).rotateX(-E), M4(x + Math.sin(rot) * 0.9 * big, y + 1.36, z + Math.cos(rot) * 0.9 * big, 0, rot, 0), '#42424c');
    collision.addCircle({ x, z, r: 0.85 * big });
  };
  anvil(297, -341, 0.3); anvil(304.5, -343, -0.4); anvil(301, -335.5, 1.2, 1.1);
  { const qx = 308.5, qz = -337, y = H(qx, qz);   // tanque de têmpera com brasa e água
    batch.add('stone', boxGeo(2.4, 0.8, 1.2, 2), M4(qx, y + 0.4, qz, 0, 0.4, 0), '#4e4856', { jitter: 0.05 }); batch.add('glow', boxGeo(2.0, 0.05, 0.8, 1), M4(qx, y + 0.78, qz, 0, 0.4, 0), hdr(0.5, 0.8, 1.2));
    collision.addOBB({ cx: qx, cz: qz, hw: 1.3, hd: 0.7, rot: 0.4, h: 0.9 }); }
  { const rx = 292, rz = -343, y = H(rx, rz);   // suporte de martelos e tenazes
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.12, 1.8, 0.12, 1), M4(rx + s * 0.9, y + 0.9, rz), '#2a2024');
    batch.add('timber', boxGeo(2.0, 0.1, 0.1, 1), M4(rx, y + 1.5, rz), '#2a2024');
    for (let i = 0; i < 4; i++) { batch.add('metal', boxGeo(0.07, 0.8, 0.07, 1), M4(rx - 0.6 + i * 0.4, y + 1.05, rz + 0.06, 0, 0, 0.05 * (i - 1.5)), '#5a5a64'); batch.add('metal', boxGeo(0.34, 0.2, 0.2, 1), M4(rx - 0.6 + i * 0.4, y + 0.6, rz + 0.06), IRON); }
    collision.addOBB({ cx: rx, cz: rz, hw: 1.1, hd: 0.3, rot: 0, h: 1.8 }); }
  addBarrel(batch, 310, H(310, -344), -344, 1, 0.4); addBarrel(batch, 311.2, H(311.2, -345), -345, 0.9); addCrate(batch, 288, H(288, -366), -364.5, 1.1, 0.2); addCrate(batch, 289.4, H(289.4, -366), -365, 0.9, 0.6); addSack(batch, 311, H(311, -349), -349, '#6a5a48', 2);
  { const cx = 313, cz = -341, y = H(cx, cz); for (let i = 0; i < 6; i++) batch.add('stone', new THREE.IcosahedronGeometry(0.35 + rnd() * 0.2, 0), M4(cx + (rnd() - 0.5) * 1.6, y + 0.2, cz + (rnd() - 0.5) * 1.6), '#2a2a30', { jitter: 0.1 }); }   // pilha de carvão

  // ---------- bancada das etiquetas (E09): barras de ferro com etiqueta ----------
  { const bx = 288, bz = -350, y = H(bx, bz);
    batch.add('planks', boxGeo(3.6, 0.16, 1.5, 1.5), M4(bx, y + 1.0, bz), '#7a5a3c', { jitter: 0.05 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.18, 1.0, 0.18, 1), M4(bx + sx * 1.6, y + 0.5, bz + sz * 0.6), '#2a2024');
    const lens = [2.6, 1.9, 2.3, 1.5, 2.0], tags = ['#e8c470', '#d8d0b0', '#e8c470', '#d8d0b0', '#e8c470'];
    lens.forEach((L, i) => { const z = bz - 0.55 + i * 0.28; batch.add('metal', boxGeo(L, 0.1, 0.16, 1), M4(bx - 1.6 + L / 2 + (i % 2) * 0.1, y + 1.14, z), i === 2 ? '#8a8a96' : '#5a5a66');
      batch.add('planks', boxGeo(0.26, 0.04, 0.2, 1), M4(bx - 1.6 + L + 0.05, y + 1.2, z), tags[i]); batch.add('plain', boxGeo(0.14, 0.02, 0.04, 1), M4(bx - 1.6 + L + 0.05, y + 1.23, z), '#3a2a18'); });
    collision.addOBB({ cx: bx, cz: bz, hw: 1.9, hd: 0.85, rot: 0, h: 1.2 }); }

  // ---------- bancada das réguas (E10): duas réguas, quartos e sextos ----------
  { const bx = 290, bz = -330, y = H(bx, bz);
    batch.add('planks', boxGeo(5.2, 0.16, 1.7, 1.5), M4(bx, y + 1.0, bz), '#7a5a3c', { jitter: 0.05 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.18, 1.0, 0.18, 1), M4(bx + sx * 2.4, y + 0.5, bz + sz * 0.65), '#2a2024');
    [[-0.38, 4], ['', 6]].forEach(([dz, n], k) => { const z = bz + (k ? 0.38 : -0.38), L = 4.2;
      batch.add('planks', boxGeo(L, 0.06, 0.34, 1), M4(bx, y + 1.12, z), k ? '#d8c690' : '#e8d9a4');
      for (let i = 0; i <= n; i++) batch.add('plain', boxGeo(0.045, 0.04, i % (n / (k ? 3 : 2)) === 0 ? 0.3 : 0.18, 1), M4(bx - L / 2 + (i / n) * L, y + 1.17, z), k ? '#3a6a8a' : '#8a3a2a'); });
    collision.addOBB({ cx: bx, cz: bz, hw: 2.7, hd: 0.95, rot: 0, h: 1.2 });
    const d = scribbleCanvas(256, 96, { rows: 0, title: '¼        ⅙', seed: 9 }); void d;
    { const c = TX.makeCanvas(1024, 160), ctx = c.getContext('2d');   // régua pintada no chão: 0 a 1, com marcas de quartos (acima) e sextos (abaixo)
      ctx.fillStyle = 'rgba(232,214,160,0.9)'; ctx.fillRect(20, 62, 984, 36); ctx.strokeStyle = '#2a2024'; ctx.fillStyle = '#2a2024'; ctx.lineWidth = 6;
      for (let i = 0; i <= 4; i++) { const x = 20 + i * 246; ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 80); ctx.stroke(); }
      for (let i = 0; i <= 6; i++) { const x = 20 + i * 164; ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, 142); ctx.stroke(); }
      ctx.font = 'bold 34px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillText('0', 20, 18); ctx.fillText('1', 1004, 18);
      group.add(groundDecal(c, 9, 1.4, bx, H(bx, bz + 3.4), bz + 3.4, 0)); } }

  // ---------- mesa do plano da passagem (E11) e mesa dos dois trechos (T11) ----------
  { const bx = 314, bz = -328, y = H(bx, bz);
    batch.add('planks', boxGeo(3.4, 0.16, 1.9, 1.5), M4(bx, y + 1.0, bz), '#6a4c32', { jitter: 0.05 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.18, 1.0, 0.18, 1), M4(bx + sx * 1.5, y + 0.5, bz + sz * 0.75), '#2a2024');
    for (const [px, pz] of [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]]) batch.add('metal', cylGeo(0.12, 0.14, 0.14, 6, 1), M4(bx + px, y + 1.15, bz + pz), '#5a5a66');
    batch.add('planks', boxGeo(0.7, 0.03, 0.5, 1), M4(bx + 1.0, y + 1.1, bz - 0.2, 0, 0.3, 0), '#d8c27a');   // ficha antiga
    collision.addOBB({ cx: bx, cz: bz, hw: 1.8, hd: 1.05, rot: 0, h: 1.2 });
    const c = scribbleCanvas(320, 190, { rows: 10, title: 'Passagem', seed: 11, bg: '#e8dcb8', ink: '#4a3a2a' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.36), new THREE.MeshStandardMaterial({ map: TX.toTexture(c, { repeat: false }), roughness: 0.9, side: THREE.DoubleSide }));
    m.rotation.set(-Math.PI / 2 + 0.06, 0, 0); m.position.set(bx - 0.2, y + 1.1, bz); group.add(m); }
  { const bx = 320, bz = -321, y = H(bx, bz);
    batch.add('planks', boxGeo(2.6, 0.14, 1.2, 1.5), M4(bx, y + 0.95, bz), '#6a4c32'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.16, 0.95, 0.16, 1), M4(bx + sx * 1.1, y + 0.47, bz + sz * 0.45), '#2a2024');
    batch.add('planks', boxGeo(2.2, 0.05, 0.22, 1), M4(bx, y + 1.05, bz + 0.3), '#e8d9a4');
    for (let i = 0; i <= 4; i++) batch.add('plain', boxGeo(0.04, 0.04, 0.2, 1), M4(bx - 1.1 + i * 0.55, y + 1.09, bz + 0.3), '#8a3a2a');
    batch.add('metal', boxGeo(0.9, 0.09, 0.14, 1), M4(bx - 0.65, y + 1.12, bz - 0.15), '#5a5a66'); batch.add('metal', boxGeo(1.2, 0.09, 0.14, 1), M4(bx + 0.5, y + 1.12, bz - 0.35), '#8a8a96');
    collision.addOBB({ cx: bx, cz: bz, hw: 1.4, hd: 0.7, rot: 0, h: 1.1 }); }

  // ---------- canto do aprendiz (comp. décimos): régua de dez partes e cursor de latão ----------
  { const bx = 280, bz = -356, y = H(bx, bz);
    for (const s of [-1, 1]) batch.add('timber', boxGeo(0.14, 1.5, 0.14, 1), M4(bx + s * 1.5, y + 0.75, bz), '#2a2024');
    batch.add('planks', boxGeo(3.6, 0.3, 0.12, 1), M4(bx, y + 1.35, bz), '#e8d9a4');
    for (let i = 0; i <= 10; i++) batch.add('plain', boxGeo(0.04, i % 5 === 0 ? 0.26 : 0.16, 0.14, 1), M4(bx - 1.7 + i * 0.34, y + 1.35, bz), '#3a2a18');
    batch.add('metal', boxGeo(0.14, 0.4, 0.2, 1), M4(bx - 0.4, y + 1.35, bz + 0.02), '#e8b648');
    batch.add('planks', boxGeo(3.2, 0.1, 1.0, 1), M4(bx, y + 0.5, bz + 0.1), '#7a5a3c');
    collision.addOBB({ cx: bx, cz: bz, hw: 1.8, hd: 0.6, rot: 0, h: 1.5 }); }

  // ---------- casas escuras dos ferreiros ----------
  [{ x: 268, z: -374, w: 8, d: 6.5, floors: 1, rot: E }, { x: 342, z: -351, w: 8.5, d: 7, floors: 2, rot: -E }, { x: 270, z: -318, w: 8, d: 6.5, floors: 1, rot: E * 0.7 }]
    .forEach((o, i) => house({ ...o, seed: 90 + i }));

  // ---------- vulcão, picos nevados, rios de lava ----------
  { const vx = 340, vz = -388, y = H(vx, vz), vh = 36;
    const cone = new THREE.ConeGeometry(17, vh, 16, 6, true); batch.add('stone', cone, M4(vx, y + vh / 2 - 1, vz), '#4a4048', { jitter: 0.16, ao: { y0: y - 1, y1: y + 10, amount: 0.25 } });
    batch.add('stone', new THREE.ConeGeometry(9, 12, 12, 2), M4(vx - 11, y + 4.2, vz + 5), '#554a52', { jitter: 0.14 });
    batch.add('glow', new THREE.CircleGeometry(4.2, 14).rotateX(-E), M4(vx, y + vh - 1.2, vz), hdr(6.0, 2.0, 0.35));
    batch.add('stone', new THREE.TorusGeometry(4.6, 1.1, 6, 14).rotateX(E), M4(vx, y + vh - 1.4, vz), '#3a3038', { jitter: 0.12 });
    for (let k = 0; k < 5; k++) { const a = 0.4 + k * 1.25, len = 15 + (k % 2) * 4; batch.add('glow', boxGeo(0.9 + (k % 3) * 0.3, len, 0.32, 1), M4(vx + Math.cos(a) * 9.5, y + vh - len / 2 - 3, vz + Math.sin(a) * 9.5, Math.sin(a) * 0.5, -a + E, -Math.cos(a) * 0.5), hdr(5.0, 1.5, 0.3), { jitter: 0.1 }); }
    for (const [dx, dz, s, h] of [[-26, 14, 1, 20], [-34, 2, 0.8, 16], [-20, -8, 0.7, 14]]) { const px = vx + dx, pz = vz + dz, py = H(px, pz);
      batch.add('stone', new THREE.ConeGeometry(8 * s, h, 9, 3), M4(px, py + h / 2 - 1, pz), '#5a525e', { jitter: 0.14 });
      batch.add('plain', new THREE.ConeGeometry(3.2 * s, h * 0.34, 9, 2), M4(px, py + h * 0.84 - 1, pz), '#f4f8ff', { jitter: 0.08 }); }
    collision.addCircle({ x: vx, z: vz, r: 11 }); collision.addCircle({ x: vx - 11, z: vz + 5, r: 6 });
    for (const [dx, dz, s, h] of [[-26, 14, 1, 20], [-34, 2, 0.8, 16], [-20, -8, 0.7, 14]]) collision.addCircle({ x: vx + dx, z: vz + dz, r: 5.5 * s });
    chimneys.push(new THREE.Vector3(vx, y + vh + 0.5, vz), new THREE.Vector3(vx + 1.5, y + vh + 0.5, vz - 1));
    const sp = createSparkles({ count: 60, radius: 3.5, height: 12, color: new THREE.Color().setRGB(3.0, 1.1, 0.25), size: 0.5 }); sp.position.set(vx, y + vh, vz); extras.push(sp); }
  // rochas escuras soltas e blocos de minério brilhante ao longo do pátio
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 50, x = 300 + Math.cos(a) * r * 1.2, z = -346 + Math.sin(a) * r * 0.8; if (onPad(DEF, x, z, 1.4) || nearPath(DEF, x, z, 2) || collision.inside(x, z, 2) || Math.hypot(x - 340, z + 388) < 22 || islandHeight(DEF, x, z) === -Infinity) continue;
    const y = H(x, z), s = 0.7 + rnd() * 1.5; batch.add('stone', new THREE.DodecahedronGeometry(s, 0), M4(x, y + s * 0.4, z, rnd(), rnd() * 6, 0, 1.2, 0.8, 1), ['#4a4452', '#5a5260', '#3e3844'][i % 3], { jitter: 0.1 }); collision.addCircle({ x, z, r: s * 0.9 });
    if (i % 4 === 0) batch.add('glow', new THREE.OctahedronGeometry(0.22, 0), M4(x + s * 0.5, y + s * 0.9, z), hdr(2.6, 1.2, 0.4)); }

  // ---------- caminho: lanternas, estandartes pretos com martelos cruzados, placas ----------
  [[222, -341], [236, -351], [252, -340], [268, -348], [284, -344], [297, -330], [310, -332], [320, -310], [322, -296], [296, -358], [276, -362]]
    .forEach(([x, z]) => { if (islandHeight(DEF, x, z) !== -Infinity || x < 226) lanterns.push(addLanternPost(batch, x, H(x, z), z, { h: 3.2 })); });
  const banner = (x, z, ry = 0) => { const y = H(x, z);
    batch.add('timber', cylGeo(0.08, 0.1, 7.2, 6, 1), M4(x, y + 3.6, z), '#2a2024'); batch.add('metal', new THREE.SphereGeometry(0.14, 6, 5), M4(x, y + 7.3, z), GOLD);
    batch.add('timber', boxGeo(0.1, 0.1, 1.8, 1), M4(x, y + 6.6, z + 0.8, 0, ry, 0), '#2a2024');
    batch.add('cloth', new THREE.PlaneGeometry(1.6, 3.6), M4(x, y + 4.6, z + 0.82, 0, ry, 0), '#17141c');
    for (const s of [-1, 1]) { batch.add('metal', boxGeo(0.12, 1.5, 0.05, 1), M4(x, y + 5.0, z + 0.86, 0, ry, s * 0.7), GOLD); batch.add('metal', boxGeo(0.46, 0.3, 0.1, 1), M4(x - s * 0.5, y + 5.7, z + 0.88, 0, ry, 0), GOLD); } };
  [[290, -336], [312, -336], [286, -360], [316, -360], [226, -349], [226, -343]].forEach(([x, z]) => banner(x, z));
  const plaq = (txt, x, z, w, h, ry = 0, dy = 2.2) => { const y = H(x, z); const p = plaque(txt, { w, h, color: '#3a3038', ink: '#f6d890' }); p.position.set(x, y + dy, z); p.rotation.y = ry; group.add(p);
    for (const s of [-1, 1]) batch.add('timber', cylGeo(0.07, 0.09, dy + 0.4, 6, 1), M4(x + s * (w / 2 - 0.15) * Math.cos(ry), y + (dy + 0.4) / 2 - 0.2, z - s * (w / 2 - 0.15) * Math.sin(ry)), '#2a2024'); };
  plaq('Forja das Centelhas', 232, -345, 3.2, 0.8, 0.2); plaq('Pátio das\nBigornas', 292, -346, 2.4, 1.1, 0.3, 2.5); plaq('Bancada das\nréguas', 283, -328, 2.4, 1.1, 0.2, 2.5);
  plaq('Mesa do plano', 307, -322, 2.6, 0.7, -0.2); plaq('A Passagem', 316, -300, 2.4, 0.7, 0);
  // chegada da Ponte das Brasas: arco de pedra escura com esfera dourada
  { const bx = 228, bz = -346, y = H(bx, bz);
    for (const s of [-1, 1]) batch.add('stone', boxGeo(1.1, 4.4, 1.1, 2), M4(bx, y + 2.2, bz + s * 4.2), '#4e4856', { jitter: 0.05 });
    batch.add('stone', boxGeo(1.4, 0.9, 10, 2), M4(bx, y + 4.6, bz), '#3a3542'); batch.add('metal', new THREE.SphereGeometry(0.45, 10, 8), M4(bx, y + 5.5, bz), '#f4c75a');
    for (const s of [-1, 1]) collision.addCircle({ x: bx, z: bz + s * 4.2, r: 0.8 }); }

  // ---------- A Passagem (sul): em reparo até E11 ----------
  const gBroken = new GeoBatch({ ...mats }), gDone = new GeoBatch({ ...mats });
  { const px = 322, pz0 = -289, y0 = H(px, pz0), len = 12;
    // boca da passagem: pórtico de pedra com a ficha do projeto
    for (const s of [-1, 1]) batch.add('stone', boxGeo(1.2, 5.0, 1.2, 2), M4(px + s * 2.6, y0 + 2.5, pz0 - 0.4), '#4e4856', { jitter: 0.05 });
    batch.add('stone', boxGeo(6.4, 0.9, 1.3, 2), M4(px, y0 + 5.2, pz0 - 0.4), '#3a3542');
    // fechada: tábuas pendendo, andaime e corda
    for (let i = 0; i < 4; i++) gBroken.add('planks', boxGeo(3.6, 0.22, 1.1, 1.5), M4(px, y0 - 0.15 - i * 0.55, pz0 + 1.0 + i * 1.15, 0.1 + i * 0.22, 0, (i % 2 ? 0.05 : -0.04)), '#6a4c32', { jitter: 0.08 });
    for (const s of [-1, 1]) { gBroken.add('timber', cylGeo(0.12, 0.14, 4.6, 6, 1), M4(px + s * 2.2, y0 + 1.6, pz0 + 1.2), '#7a5a3c'); gBroken.add('plain', cylGeo(0.04, 0.04, 6, 4, 1), M4(px + s * 2.0, y0 - 1.2, pz0 + 4.2, 0.12, 0, 0), '#a8854a'); }
    gBroken.add('timber', boxGeo(4.6, 0.12, 0.12, 1), M4(px, y0 + 3.4, pz0 + 1.2), '#7a5a3c'); gBroken.add('timber', boxGeo(4.6, 0.12, 0.12, 1), M4(px, y0 + 1.1, pz0 + 1.2), '#7a5a3c');
    gBroken.add('cloth', boxGeo(4.4, 1.0, 0.04, 1), M4(px, y0 + 2.2, pz0 + 1.18), '#a8392a');
    // reaberta: tabuleiro de ferro e madeira até a borda, guarda-corpos dourados
    for (let i = 0; i < Math.ceil(len / 1.25); i++) { const z = pz0 + 0.6 + i * 1.25, y = H(px, Math.min(z, -279)) + 0.0;
      gDone.add('planks', boxGeo(3.6, 0.3, 1.3, 1.6), M4(px, y - 0.15, z), i % 2 ? '#6a4c32' : '#5e4430', { jitter: 0.04 });
      for (const s of [-1, 1]) { gDone.add('metal', boxGeo(0.14, 0.14, 1.35, 1), M4(px + s * 1.7, y + 0.95, z), '#e8b84a'); if (i % 3 === 0) gDone.add('metal', boxGeo(0.18, 1.0, 0.18, 1), M4(px + s * 1.7, y + 0.5, z), '#e8b84a'); } }
    gDone.add('glow', new THREE.SphereGeometry(0.22, 8, 6), M4(px + 1.7, H(px, -279) + 1.25, pz0 + len + 0.2), hdr(3.6, 2.5, 0.9)); gDone.add('glow', new THREE.SphereGeometry(0.22, 8, 6), M4(px - 1.7, H(px, -279) + 1.25, pz0 + len + 0.2), hdr(3.6, 2.5, 0.9));
    const sign = plaque('Colinas das\nTravessias', { w: 2.6, h: 1.1, color: '#3a3038', ink: '#f6d890' }); const sy = H(px, -280);
    sign.position.set(px, sy + 2.6, pz0 + len - 0.2); sign.rotation.y = Math.PI; sign.userData.passagem = 'done'; group.add(sign); sign.visible = false;
    var passSign = sign;
    var barrier = [-1.6, 0, 1.6].map(dx => collision.addCircle({ x: px + dx, z: pz0 + 0.3, r: 1.1 })); }
  const brokenG = gBroken.build({ name: 'forja-passagem-reparo' }), doneG = gDone.build({ name: 'forja-passagem-pronta' }); doneG.visible = false; group.add(brokenG, doneG);

  // ---------- flora esparsa (pinheiros e árvores outonais), grama seca ----------
  const flora = createFlora({
    def: DEF, mats, collision, rnd: mulberry32(1313),
    ok: (x, z, pad = 0) => !collision.inside(x, z, pad) && !onPad(DEF, x, z, 1.0) && !nearPath(DEF, x, z, pad > 2 ? 3.0 : 0.4) && Math.hypot(x - 340, z + 388) > 24 && !(x > 280 && x < 320 && z > -380 && z < -362),
    trees: { variants: ['autumn', 'pine'], step: 9, density: 0.16, scale: [0.8, 1.4], maxQ: 0.93, pine: 0.6 }, hue: 0.0, grass: 2.6, grassDensity: 0.32, ferns: 0, wildFlowers: 0,
    grassColors: ['#7a8a44', '#8a944c', '#6a7a3c', '#9a9a58'],
  });
  group.add(flora.group);
  // luzes, fumaça
  group.add(createSmoke(chimneys.map(c => c.position ? c.position : new THREE.Vector3(c.x, c.y, c.z))));
  const glowPts = [...lanterns.map(l => new THREE.Vector3(l.x, l.y, l.z)), new THREE.Vector3(304, H(304, -365) + 1.8, -364), ...lights.filter(l => l.door).map(l => new THREE.Vector3(l.x, l.y, l.z))];
  group.add(createGlowPoints(glowPts));
  for (const [x, y, z] of embers) { const sp = createSparkles({ count: 14, radius: 0.35, height: 2.4, color: new THREE.Color().setRGB(3.0, 1.2, 0.3), size: 0.3 }); sp.position.set(x, y, z); extras.push(sp); }
  group.add(batch.build({ name: 'forja-batch' }));
  extras.forEach(e => group.add(e));

  let open = false;
  return {
    group, def: DEF, lanterns, flora, stations: FORJA_STATIONS,
    update(t, dt, cam) { flora.update(cam); },
    setDensity: (d, td) => flora.setDensity(d, td),
    /** A Passagem: em reparo (tábuas pendendo, corda) até o encontro E11; depois fica pronta, com a placa das Colinas. */
    setPassagem(v) { open = v; brokenG.visible = !v; doneG.visible = v; passSign.visible = v; for (const b of barrier) if (b) b.r = v ? 0 : 1.1; },
    get passagemOpen() { return open; },
  };
}
