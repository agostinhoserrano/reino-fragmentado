// Castelo da Aurora (encontros E18 a E20): ilha branca e dourada no centro do reino, cascatas nas quatro faces, torres cor de creme com
// telhados azul-petróleo e dourados, estandartes azuis com a estrela, o cristal azul gigante no pátio frontal (mapa do Lucas), o Salão do pacto
// (rei, mesa do pacto e cofre azul), a Torre do Coração e o Arquivo da Jornada. Depois de E18 o Coração é recomposto: ele acende no alto da
// torre e raios de luz azul ligam o Castelo a cada região (mundoAberto.reconexoes).
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr, buildHouse, addLanternPost } from '../../lib/builders.js?v=d39fd54fb3';
import { createSparkles } from '../../lib/fx.js?v=d39fd54fb3';
import * as TX from '../../lib/textures.js?v=d39fd54fb3';
import { mulberry32 } from '../../lib/noise.js?v=d39fd54fb3';
import { ISLANDS, islandHeight, nearPath, onPad } from '../island-shape.js?v=d39fd54fb3';
import { plaque, groundDecal, scribbleCanvas, createFlora } from './common.js?v=d39fd54fb3';
import { standard, roundTower, archway, pennant } from './props.js?v=d39fd54fb3';

export const CASTELO_STATIONS = [
  { id: 'mesa-do-pacto', pos: [165, -156.6], reach: 4.6, zone: 'castelo', label: 'Examinar a mesa do pacto', sub: 'Salão do pacto', kind: 'dialog', glyph: '▥', title: 'Mesa do pacto',
    text: 'Sobre a mesa estão três fichas do primeiro plano de manutenção: placas, corda e painel. Ao fundo, um cofre forrado de azul guarda a sexta ponta. O rei quer um plano que todos possam ler e questionar.' },
  { id: 'cristal-do-patio', pos: [165, -113], reach: 6, zone: 'castelo', label: 'Olhar o cristal azul', sub: 'Pátio dos representantes', kind: 'dialog', glyph: '◆', title: 'O grande cristal azul',
    text: 'Um cristal azul gigante ergue-se no pátio frontal, como no mapa do reino. Os representantes das regiões passam por ele com mapas marcados, cada um com as cores da sua terra.' },
  { id: 'arquivo-da-jornada', pos: [146, -164], reach: 4.5, zone: 'castelo', label: 'Olhar o Arquivo da Jornada', sub: 'Arquivo da Jornada', kind: 'dialog', glyph: '▤', title: 'Arquivo da Jornada',
    text: 'A porta do Arquivo está aberta, com as fichas e os registros de cada Guardião nas prateleiras. Aldren guarda o Arquivo; novos pedidos chegarão em breve.' },
  { id: 'torre-do-coracao', pos: [165, -172], reach: 6, zone: 'castelo', label: 'Olhar a Torre do Coração', sub: 'Torre do Coração', kind: 'dialog', glyph: '♥', title: 'Torre do Coração',
    text: () => (window.__reino?.state?.s?.coracaoRecomposto ? 'O Coração de Numerária brilha inteiro no alto da torre. Raios de luz azul ligam o Castelo a cada região do reino.' : 'No alto da torre há um berço dourado com seis encaixes e um centro vazio, esperando as seis pontas azuis e o núcleo violeta.') },
];

export function buildCastelo({ collision, mats }) {
  const DEF = ISLANDS.castelo, H = (x, z) => { const h = islandHeight(DEF, x, z); return h === -Infinity ? DEF.y0 : h; };
  const group = new THREE.Group(); group.name = 'castelo';
  const rnd = mulberry32(5353), batch = new GeoBatch({ ...mats });
  const lanterns = [], lights = [], extras = [];
  const E = Math.PI / 2;
  const CREAM = '#efe4c8', CREAM2 = '#e0d2ae', GOLD = '#f0c14a', TEAL = '#2f8f8a', BLUE = '#2a4a9a';
  const tower = (x, z, h, r, roofCol = TEAL, roofH = 8) => roundTower(batch, collision, { x, y: H(x, z), z, h, r, wall: '#f7f0dc', band: GOLD, mat: 'wall', bandMat: 'metal', roof: roofCol, roofH, glowCol: hdr(3.0, 2.3, 1.0), finial: GOLD });
  const banner = (x, z, ry = 0, h = 4) => standard(batch, x, H(x, z), z, { ry, h, w: 1.6, color: BLUE, emblem: GOLD, pole: '#8a6a3a' });

  // ---------- chegada da Ponte da Aurora: arco branco e dourado ----------
  { const ang = Math.atan2(-17, -11), y = H(196, -99);
    archway(batch, collision, { x: 196, y, z: -99, ry: ang, w: 7.4, h: 5.4, stone: CREAM, cap: GOLD, gold: true });
    const p = plaque('Castelo da\nAurora', { w: 2.8, h: 1.2, color: '#2a4a9a', ink: '#ffe9a8' }); p.position.set(196, y + 6.7, -99); p.rotation.y = ang + Math.PI; group.add(p); const p2 = p.clone(); p2.rotation.y = ang; group.add(p2);
    banner(204, -103, ang, 4.5); banner(190, -91, ang, 4.5); }

  // ---------- pátio dos representantes: cristal azul gigante e o chão com a rosa dos ventos ----------
  { const cx = 165, cz = -114, y = H(cx, cz);
    const cv = TX.makeCanvas(512, 512), c = cv.getContext('2d'), R = 256; c.fillStyle = 'rgba(247,240,220,0.9)'; c.beginPath(); c.arc(R, R, 240, 0, 7); c.fill(); c.strokeStyle = '#d4a63a'; c.lineWidth = 8; c.beginPath(); c.arc(R, R, 230, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(R, R, 160, 0, 7); c.stroke();
    c.fillStyle = '#d4a63a'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? 150 : 222; c.beginPath(); c.moveTo(R + Math.cos(a + 0.1) * 26, R + Math.sin(a + 0.1) * 26); c.lineTo(R + Math.cos(a) * L, R + Math.sin(a) * L); c.lineTo(R + Math.cos(a - 0.1) * 26, R + Math.sin(a - 0.1) * 26); c.closePath(); c.fill(); }
    group.add(groundDecal(cv, 34, 34, cx, y, cz, 0.3));
    batch.add('stone', cylGeo(4.2, 4.8, 0.9, 16, 3), M4(cx, y + 0.35, cz), '#f4ecd4', { jitter: 0.03 }); batch.add('metal', new THREE.TorusGeometry(4.3, 0.18, 6, 24).rotateX(E), M4(cx, y + 0.86, cz), GOLD);
    batch.add('glow', new THREE.OctahedronGeometry(2.2, 0), M4(cx, y + 5.0, cz, 0, 0.4, 0, 1, 2.3, 1), hdr(0.35, 1.25, 3.4));
    for (const [dx, dz, s, ry] of [[-2.6, 1.0, 0.45, 0.2], [2.4, 1.6, 0.5, 0.9], [1.0, -2.6, 0.38, 1.5], [-1.4, -2.2, 0.32, 0.5]]) batch.add('glow', new THREE.OctahedronGeometry(1.4, 0), M4(cx + dx, y + 1.4, cz + dz, 0.1, ry, 0.15, s, s * 2, s), hdr(0.4, 1.4, 3.6));
    collision.addCircle({ x: cx, z: cz, r: 4.6 }); lights.push({ x: cx, y: y + 5, z: cz, color: '#5aa0ff', intensity: 8, distance: 30 });
    const sp = createSparkles({ count: 40, radius: 4, height: 9, color: new THREE.Color().setRGB(0.6, 1.4, 3.0), size: 0.4 }); sp.position.set(cx, y + 0.5, cz); extras.push(sp); }

  // ---------- Salão do pacto: três paredes, colunata aberta ao sul, telhado dourado; mesa do pacto e cofre azul ----------
  { const hx = 165, hz = -152, y = H(hx, hz), W = 24, D = 17, h = 10.5, z0 = hz - D / 2, z1 = hz + D / 2;
    batch.add('stone', boxGeo(W + 2, 0.7, D + 2, 3), M4(hx, y + 0.1, hz), '#f6efd8');
    batch.add('wall', boxGeo(W, h + 1.4, 1.3, 3), M4(hx, y + h / 2 - 0.4, z0), '#f7f0dc', { jitter: 0.03, ao: { y0: y - 1, y1: y + 3, amount: 0.2 } }); collision.addOBB({ cx: hx, cz: z0, hw: W / 2 + 0.2, hd: 0.9, rot: 0, h: h + 3 });
    for (const s of [-1, 1]) { batch.add('wall', boxGeo(1.3, h + 1.4, D, 3), M4(hx + s * W / 2, y + h / 2 - 0.4, hz), '#f7f0dc', { jitter: 0.03 }); collision.addOBB({ cx: hx + s * W / 2, cz: hz, hw: 0.9, hd: D / 2 + 0.2, rot: 0, h: h + 3 }); }
    for (let k = 0; k < 4; k++) batch.add('glow', boxGeo(1.0, 3.6, 0.12, 1), M4(hx - 8.4 + k * 5.6, y + 6, z0 + 0.7), hdr(2.6, 2.4, 1.6));   // vitrais acesos na parede do fundo
    for (let k = 0; k < 5; k++) { const x = hx - W / 2 + 1.6 + k * ((W - 3.2) / 4); batch.add('wall', cylGeo(0.6, 0.72, h, 12, 3), M4(x, y + h / 2 + 0.1, z1), '#f6eed8', { jitter: 0.03 }); batch.add('metal', cylGeo(0.8, 0.8, 0.3, 12, 1), M4(x, y + h + 0.1, z1), GOLD); collision.addCircle({ x, z: z1, r: 0.85 }); }
    batch.add('stone', boxGeo(W + 1.4, 0.9, 1.6, 2), M4(hx, y + h + 0.8, z1), GOLD);
    for (const s of [-1, 1]) { batch.add('roof', boxGeo(W + 3, 0.45, D / 2 + 2.0, 3), M4(hx, y + h + 2.6, hz + s * (D / 4 + 0.3), s * -0.5, 0, 0), s > 0 ? '#e3b43c' : '#2f8f8a', { jitter: 0.03 }); }
    batch.add('metal', boxGeo(W + 3, 0.34, 0.34, 1), M4(hx, y + h + 4.6, hz), GOLD);
    // mesa do pacto: tampo longo, três fichas e o cofre azul
    const ty = y + 0.45, tz0 = hz - 5.2;
    batch.add('planks', boxGeo(7.2, 0.2, 1.8, 2), M4(hx, ty + 1.05, tz0 + 0.6), '#9a7440', { jitter: 0.03 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.add('timber', boxGeo(0.22, 1.05, 0.22, 1), M4(hx + sx * 3.3, ty + 0.52, tz0 + 0.6 + sz * 0.7), '#5a3a22');
    batch.add('cloth', boxGeo(7.4, 0.04, 1.2, 1), M4(hx, ty + 1.17, tz0 + 0.6), '#2a4a9a');
    [['#f2e8cc', -2.3], ['#e8dcb8', -0.4], ['#f4ecd2', 1.5]].forEach(([c0, dx]) => batch.add('planks', boxGeo(1.3, 0.04, 0.95, 1), M4(hx + dx, ty + 1.2, tz0 + 0.9, 0, dx * 0.05, 0), c0));
    batch.add('plain', boxGeo(1.5, 0.9, 1.0, 1), M4(hx + 2.8, ty + 1.7, tz0 - 0.1), '#2a4a9a'); batch.add('metal', boxGeo(1.56, 0.12, 1.06, 1), M4(hx + 2.8, ty + 2.2, tz0 - 0.1), GOLD); batch.add('metal', boxGeo(0.2, 0.3, 0.1, 1), M4(hx + 2.8, ty + 1.8, tz0 + 0.45), GOLD);
    batch.add('glow', new THREE.OctahedronGeometry(0.2, 0), M4(hx + 2.8, ty + 2.5, tz0 - 0.1, 0, 0.4, 0, 1, 1.6, 1), hdr(0.4, 1.4, 3.4));
    collision.addOBB({ cx: hx, cz: tz0 + 0.6, hw: 3.8, hd: 1.0, rot: 0, h: 1.4 });
    // ---- interior do salão: tapete, colunata interna, trono alto, estandartes, feixes de luz e o pedestal do Coração ----
    const fy = y + 0.47;
    batch.add('cloth', boxGeo(4.2, 0.05, D - 1.5, 1), M4(hx, fy, hz + 0.3), '#27489a'); for (const sx of [-1, 1]) batch.add('metal', boxGeo(0.22, 0.06, D - 1.5, 1), M4(hx + sx * 2.05, fy + 0.01, hz + 0.3), GOLD);
    for (let k = 0; k < 4; k++) batch.add('metal', boxGeo(1.2, 0.06, 1.2, 1), M4(hx, fy + 0.02, z0 + 5.5 + k * 3.2, 0, 0.785, 0), GOLD);
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {   // colunas internas de mármore com base e capitel dourados
      const cx2 = hx + sx * 7.2, cz2 = z0 + 3.2 + k * 3.7;
      batch.add('wall', cylGeo(0.62, 0.78, h - 0.8, 12, 3), M4(cx2, y + (h - 0.8) / 2 + 0.5, cz2), '#fbf5e4', { jitter: 0.02 });
      batch.add('metal', cylGeo(0.95, 0.95, 0.32, 12, 1), M4(cx2, y + 0.65, cz2), GOLD); batch.add('metal', cylGeo(0.95, 0.74, 0.5, 12, 1), M4(cx2, y + h - 0.2, cz2), GOLD);
      batch.add('stone', boxGeo(2.1, 0.4, 2.1, 1), M4(cx2, y + h + 0.2, cz2), '#e8d8a8');
      collision.addCircle({ x: cx2, z: cz2, r: 0.95 });
    }
    // trono alto de ouro e azul sobre degraus, atrás da mesa
    const th = z0 + 2.4;
    batch.add('stone', boxGeo(6.4, 0.3, 3.4, 1), M4(hx, y + 0.62, th - 0.2), '#efe4c0'); batch.add('stone', boxGeo(4.6, 0.3, 2.4, 1), M4(hx, y + 0.9, th - 0.4), '#e6d6a4');
    batch.add('metal', boxGeo(2.0, 0.5, 1.4, 1), M4(hx, y + 1.35, th - 0.4), GOLD); batch.add('cloth', boxGeo(1.6, 0.22, 1.1, 1), M4(hx, y + 1.7, th - 0.3), '#27489a');
    batch.add('metal', boxGeo(2.2, 3.6, 0.3, 1), M4(hx, y + 3.3, th - 1.05), GOLD); batch.add('cloth', boxGeo(1.7, 3.0, 0.1, 1), M4(hx, y + 3.2, th - 0.88), '#27489a');
    for (const sx of [-1, 1]) { batch.add('metal', boxGeo(0.28, 1.0, 1.2, 1), M4(hx + sx * 1.05, y + 2.0, th - 0.4), GOLD); batch.add('metal', new THREE.SphereGeometry(0.2, 8, 6), M4(hx + sx * 1.05, y + 2.65, th - 0.9), '#f4c75a'); batch.add('metal', new THREE.ConeGeometry(0.2, 0.9, 5), M4(hx + sx * 1.0, y + 5.55, th - 1.05), '#f4c75a'); }
    batch.add('metal', new THREE.ConeGeometry(0.28, 1.2, 5), M4(hx, y + 5.8, th - 1.05), '#f4c75a'); batch.add('glow', new THREE.OctahedronGeometry(0.22, 0), M4(hx, y + 4.4, th - 0.85, 0, 0.4, 0, 1, 1.4, 1), hdr(0.6, 1.5, 3.4));
    collision.addOBB({ cx: hx, cz: th - 0.5, hw: 1.3, hd: 0.9, rot: 0, h: 2 });
    // estandartes: fundo (entre os vitrais) e paredes laterais, azul com a estrela dourada
    for (const dx of [-11, -5.6, 5.6, 11]) standard(batch, hx + dx, y + 1.0, z0 + 0.8, { ry: 0, h: 6.2, w: 1.9, color: BLUE, emblem: GOLD, pole: '#8a6a3a' });
    for (const sx of [-1, 1]) for (const dz of [-3.5, 3.0]) standard(batch, hx + sx * (W / 2 - 0.9), y + 1.2, hz + dz, { ry: -sx * E, h: 5.8, w: 1.8, color: BLUE, emblem: GOLD, pole: '#8a6a3a' });
    // pedestal do Coração: coluna baixa com aro dourado e cristal azul flutuando (brilho forte)
    { const px = hx - 9.2, pz = hz + 3.8;
      batch.add('stone', cylGeo(0.7, 0.9, 1.3, 12, 2), M4(px, y + 1.1, pz), '#f6efd8'); batch.add('metal', cylGeo(0.95, 0.95, 0.18, 12, 1), M4(px, y + 1.8, pz), GOLD); batch.add('metal', new THREE.TorusGeometry(0.62, 0.07, 6, 18).rotateX(E), M4(px, y + 2.0, pz), GOLD);
      batch.add('glow', new THREE.OctahedronGeometry(0.5, 0), M4(px, y + 2.9, pz, 0, 0.5, 0, 0.85, 1.5, 0.85), hdr(0.45, 1.5, 3.8)); batch.add('glow', new THREE.OctahedronGeometry(0.2, 0), M4(px + 0.8, y + 2.5, pz + 0.2, 0.2, 0.9, 0.3, 1, 2, 1), hdr(0.5, 1.7, 4));
      collision.addCircle({ x: px, z: pz, r: 1.0 }); lights.push({ x: px, y: y + 3, z: pz, color: '#5aa0ff', intensity: 5, distance: 14 });
      const sp = createSparkles({ count: 18, radius: 1.2, height: 3, color: new THREE.Color().setRGB(0.6, 1.4, 3.0), size: 0.28 }); sp.position.set(px, y + 1.8, pz); extras.push(sp); }
    // feixes de luz quente entrando pelos vitrais (planos aditivos cruzados, inclinados)
    { const shaftMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.6), transparent: true, opacity: 0.085, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      for (let k = 0; k < 4; k++) for (const rot of [0, E]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 10.5), shaftMat); m.position.set(hx - 8.4 + k * 5.6 + (k < 2 ? 0.8 : -0.8), y + 5.0, z0 + 3.6); m.rotation.set(-0.5, rot, 0, 'YXZ'); m.userData.noCull = true; m.renderOrder = 5; extras.push(m); } }
    lights.push({ x: hx, y: y + 5, z: hz, color: '#ffd890', intensity: 7, distance: 26 }); lights.push({ x: hx, y: y + 4, z: z0 + 3, color: '#ffc870', intensity: 5, distance: 14 });
    for (const [x, z] of [[hx - 7, z1 + 2], [hx + 7, z1 + 2], [hx - 14.5, hz + 4], [hx + 14.5, hz + 4]]) banner(x, z, 0, 5); }

  // ---------- Torre do Coração: fuste branco, cúpula dourada e o berço do Coração ----------
  { const tx = 165, tz = -182, y = H(tx, tz), h = 40, r = 4.8;
    batch.add('wall', cylGeo(r, r * 1.3, h, 16, 4), M4(tx, y + h / 2 - 0.6, tz), '#f9f3e0', { jitter: 0.03, ao: { y0: y - 1, y1: y + 6, amount: 0.2 } });
    for (const yy of [0.25, 0.5, 0.75]) batch.add('stone', cylGeo(r * 1.18, r * 1.18, 0.6, 16, 2), M4(tx, y + h * yy, tz), '#d8b44a');
    batch.add('stone', cylGeo(r * 1.5, r * 1.2, 1.0, 16, 2), M4(tx, y + h - 0.2, tz), '#e6c262');
    batch.add('roof', new THREE.SphereGeometry(r * 1.3, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M4(tx, y + h + 0.3, tz), '#e3b43c', { jitter: 0.03 });
    batch.add('metal', cylGeo(0.1, 0.14, 3.2, 6, 1), M4(tx, y + h + r * 1.3 + 1.2, tz), GOLD);
    batch.add('metal', new THREE.TorusGeometry(2.1, 0.14, 6, 24).rotateX(E), M4(tx, y + h + 6, tz - 3.4), GOLD);   // berço (aro dourado) do Coração, voltado ao sul
    for (let k = 0; k < 4; k++) { const a = k * E + 0.4; batch.add('glow', boxGeo(0.7, 2.2, 0.14, 1), M4(tx + Math.sin(a) * (r + 0.02), y + h * 0.55, tz + Math.cos(a) * (r + 0.02), 0, a, 0), hdr(3, 2.4, 1.1)); }
    collision.addCircle({ x: tx, z: tz, r: r * 1.35 }); }

  // ---------- Arquivo da Jornada: casa creme de porta aberta e telhado azul ----------
  { const ax = 138, az = -168, r = buildHouse(batch, { x: ax, y: H(ax, az), z: az, w: 9, d: 7, floors: 2, rot: E * 0.45, wall: '#f4ead0', roof: '#2f8f8a', beam: '#8a6a3a', stone: '#e0d2ae', shutters: '#2a4a9a', flowers: true, chimney: false, seed: 531, signText: 'Arquivo' });
    r.colliders.forEach(c => collision.addOBB(c)); r.extras.forEach(e => group.add(e)); r.lights.forEach(l => lights.push(l));
    batch.add('glow', boxGeo(1.6, 2.4, 0.12, 1), M4(146.4, H(146.4, -165) + 1.4, -165.2, 0, E * 0.45, 0), hdr(3.0, 2.2, 1.0)); }

  // ---------- torres, muralha baixa do fundo, estandartes e jardins ----------
  [[124, -118, 20, 3.4, TEAL], [206, -118, 20, 3.4, '#e3b43c'], [124, -190, 22, 3.6, '#e3b43c'], [206, -190, 22, 3.6, TEAL], [143, -140, 15, 2.6, '#e3b43c'], [187, -140, 15, 2.6, TEAL], [165, -204, 18, 3.4, TEAL]]
    .forEach(([x, z, h, r, c]) => { if (islandHeight(DEF, x, z) !== -Infinity) tower(x, z, h, r, c, 8.5); });
  { const wz = -210, y = H(165, wz); for (const [x0, x1] of [[128, 160], [170, 202]]) { const L = x1 - x0, cx = (x0 + x1) / 2; if (islandHeight(DEF, cx, wz) === -Infinity) continue;
      batch.add('wall', boxGeo(L, 6.6, 1.6, 3), M4(cx, H(cx, wz) + 2.4, wz), '#f7f0dc', { jitter: 0.03 }); batch.add('stone', boxGeo(L, 0.5, 2.1, 3), M4(cx, H(cx, wz) + 5.8, wz), GOLD); collision.addOBB({ cx, cz: wz, hw: L / 2, hd: 1.0, rot: 0, h: 8 }); } void y; }
  [[176, -108], [154, -108], [182, -126], [148, -126], [192, -140], [138, -142], [176, -138], [154, -138]].forEach(([x, z], i) => banner(x, z, i % 2 ? 0.2 : -0.2, 4.2));
  [[198, -98], [186, -108], [172, -120], [158, -122], [165, -140], [165, -165], [152, -158], [178, -166], [150, -112], [180, -112]].forEach(([x, z]) => lanterns.push(addLanternPost(batch, x, H(x, z), z, { h: 3.2, color: '#ffd890' })));
  { const p = plaque('Salão do pacto', { w: 2.8, h: 0.8, color: '#2a4a9a', ink: '#ffe9a8' }); p.position.set(165, H(165, -141) + 5.0, -141.4); group.add(p);
    const q = plaque('Pátio dos\nrepresentantes', { w: 2.6, h: 1.1, color: '#2a4a9a', ink: '#ffe9a8' }); q.position.set(188, H(188, -118) + 2.4, -118); q.rotation.y = -0.6; group.add(q); batch.add('timber', boxGeo(0.14, 2.6, 0.14, 1), M4(188, H(188, -118) + 1.1, -118.2), '#8a6a3a');
    const r = plaque('Arquivo da\nJornada', { w: 2.4, h: 1.1, color: '#2a4a9a', ink: '#ffe9a8' }); r.position.set(150, H(150, -160) + 2.4, -160); r.rotation.y = 0.4; group.add(r); batch.add('timber', boxGeo(0.14, 2.6, 0.14, 1), M4(150, H(150, -160) + 1.1, -160.2), '#8a6a3a'); }

  // ---------- Coração recomposto: coração azul e dourado no alto da torre + raios para cada região (visíveis de longe) ----------
  const sky = new THREE.Group(); sky.name = 'castelo-coracao'; sky.visible = false;
  { const hy = H(165, -182) + 40 + 6, s = new THREE.Shape(); s.moveTo(0, 0.35); s.bezierCurveTo(0, 0.85, -0.95, 0.95, -0.95, 0.3); s.bezierCurveTo(-0.95, -0.3, -0.2, -0.62, 0, -1.05); s.bezierCurveTo(0.2, -0.62, 0.95, -0.3, 0.95, 0.3); s.bezierCurveTo(0.95, 0.95, 0, 0.85, 0, 0.35);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.25).scale(2.3, 2.3, 2.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.5, 3.4), toneMapped: false }));
    heart.position.set(165, hy, -185.4); sky.add(heart);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0).scale(0.8, 1.4, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.8, 3.6), toneMapped: false })); core.position.set(165, hy + 0.2, -184.8); sky.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTexture('rgba(150,200,255,0.95)', 'rgba(90,150,255,0.35)'), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.scale.set(38, 38, 1); halo.position.set(165, hy, -185.5); sky.add(halo);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 0.9), toneMapped: false })); g.position.set(165 + Math.cos(a) * 2.6, hy + Math.sin(a) * 2.6 * 0.9 + 0.1, -185.1); sky.add(g); }
    // raios: fitas curvas do Castelo até cada região (duas fitas cruzadas por raio)
    const targets = [[0, 26, 4], [10, -130, 12], [36, -340, 10], [300, -346, 14], [330, -150, 12], [320, 30, 11]], pos = [], uv = [], idx = [], N = 28;
    const from = new THREE.Vector3(165, hy - 1, -185);
    targets.forEach(([tx2, tz2, ty2], ti) => { const to = new THREE.Vector3(tx2, ty2 + 14, tz2), dist = from.distanceTo(to);
      for (const plane of [0, 1]) { const b0 = pos.length / 3;
        for (let i = 0; i <= N; i++) { const t = i / N, p = from.clone().lerp(to, t); p.y += Math.sin(Math.PI * t) * dist * 0.1; const wv = 0.7 * (1 - Math.abs(t - 0.5) * 0.5);
          if (plane) { pos.push(p.x - wv, p.y, p.z, p.x + wv, p.y, p.z); } else { pos.push(p.x, p.y - wv, p.z, p.x, p.y + wv, p.z); }
          uv.push(0, t * dist / 30, 1, t * dist / 30); if (i < N) { const a = b0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } } void ti; });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeBoundingSphere();
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uTime; varying vec2 vUv; void main(){ float e = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x); float f = 0.55 + 0.45 * sin(vUv.y * 6.0 - uTime * 2.4); gl_FragColor = vec4(vec3(0.45, 0.8, 1.6) * e * f, e * 0.55 * f); }' });
    const beams = new THREE.Mesh(bg, bm); beams.renderOrder = 4; beams.frustumCulled = false; sky.add(beams);
    sky.userData = { heart, core, update(t) { bm.uniforms.uTime.value = t; heart.rotation.y = Math.sin(t * 0.6) * 0.35; heart.position.y = hy + Math.sin(t * 1.3) * 0.25; core.rotation.y = t; halo.material.opacity = 0.75 + Math.sin(t * 2) * 0.15; } };
    // sinal visível no berço antes da recomposição: aro vazio já está no batch; o coração só surge em setCoracao(true)
  }

  // ---------- flora: jardins claros, flores brancas e árvores de copa leve ----------
  const flora = createFlora({
    def: DEF, mats, collision, rnd: mulberry32(5454),
    ok: (x, z, pad = 0) => !collision.inside(x, z, pad) && !onPad(DEF, x, z, 1.05) && !nearPath(DEF, x, z, pad > 2 ? 3.4 : 0.5) && !(Math.abs(x - 165) < 14 && z > -214 && z < -140),
    trees: { variants: ['puffy', 'broad', 'pine'], step: 9, density: 0.2, scale: [0.9, 1.5], maxQ: 0.9, pine: 0.15 }, hue: 0.03, grass: 2.2, grassDensity: 0.55, ferns: 0, wildFlowers: 30,
    beds: DEF.flowerBeds, flowerColors: ['#ffffff', '#fff3c2', '#ffd84a', '#b6d4ff'],
    grassColors: ['#58a838', '#4a9a30', '#66b440', '#3e8a2c'],
  });
  group.add(flora.group);
  extras.forEach(e => group.add(e));
  group.add(batch.build({ name: 'castelo-batch' }));

  let restored = false;
  return {
    group, def: DEF, lanterns, flora, stations: CASTELO_STATIONS, lights, sky,
    update(t, dt, cam) { flora.update(cam); },
    setDensity: (d, td) => flora.setDensity(d, td),
    /** Coração recomposto (E18): acende no alto da torre e liga o Castelo às regiões. */
    setCoracao(v) { restored = v; sky.visible = v; },
    get coracao() { return restored; },
  };
}
