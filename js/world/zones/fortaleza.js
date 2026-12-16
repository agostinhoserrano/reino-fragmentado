// Fortaleza do Eclipse (encontro E17): rochedo cinza-violeta sob um sol eclipsado com coroa violeta, muralha escura com portal de brilho violeta,
// pátio com rosa dos ventos, estandartes roxos com a bússola dourada (cenas 12 e 14 do Lucas), o Alto com o núcleo violeta e as três folhas do plano de
// Selena, a fortaleza ao sul e, a oeste, a cabeceira da Ponte da Aurora selada por uma parede de luz violeta (some quando Selena entrega o núcleo).
import * as THREE from 'three';
import { GeoBatch, boxGeo, cylGeo, M4, hdr, buildHouse, addLanternPost } from '../../lib/builders.js?v=d39fd54fb3';
import { createSparkles } from '../../lib/fx.js?v=d39fd54fb3';
import * as TX from '../../lib/textures.js?v=d39fd54fb3';
import { mulberry32 } from '../../lib/noise.js?v=d39fd54fb3';
import { ISLANDS, islandHeight, nearPath, onPad } from '../island-shape.js?v=d39fd54fb3';
import { plaque, groundDecal, scribbleCanvas, createFlora } from './common.js?v=d39fd54fb3';
import { standard, roundTower, archway, violetWall, violetWallTime } from './props.js?v=d39fd54fb3';

export const ECLIPSE_STATIONS = [
  { id: 'tres-registros', pos: [320, 35], reach: 4.5, zone: 'eclipse', label: 'Examinar os três registros do plano', sub: 'Alto da Fortaleza', kind: 'dialog', glyph: '▥', title: 'Os três registros do plano',
    text: 'Três folhas estão suspensas pela luz violeta: o tempo de uma rota, a corda que resta e as placas de sinalização. Selena as guarda perto do núcleo e quer saber como as comunidades poderão conferir cada decisão.' },
  { id: 'portal-da-fortaleza', pos: [320, -14], reach: 6, zone: 'eclipse', label: 'Olhar o portal violeta', sub: 'Portão da Fortaleza', kind: 'dialog', glyph: '◈', title: 'Portal da Fortaleza',
    text: 'Um brilho violeta enche o portal, e a luz do sol eclipsado desenha uma coroa escura atrás das torres. O pátio e o Alto ficam do outro lado.' },
  { id: 'selo-da-ponte', pos: [263, -3], reach: 6, zone: 'eclipse', label: 'Examinar a parede de luz', sub: 'Cabeceira da ponte do Castelo', kind: 'dialog', glyph: '≋', title: 'Cabeceira da Ponte da Aurora',
    text: () => (window.__reino?.engine?.isDone('E17') ? 'A parede de luz violeta se desfez quando Selena entregou o núcleo. A ponte dourada segue para o Castelo da Aurora.' : 'Uma parede de luz violeta sela a cabeceira da ponte, com rosas dos ventos que giram devagar, como nos caminhos selados da cena 12. Ela só some quando Selena entregar o núcleo.') },
];

/** Sol eclipsado (disco negro com coroa violeta) e coluna de luz do núcleo: ficam na cena (não no grupo da zona), visíveis das Colinas. */
export function createEclipseSky(def = ISLANDS.eclipse) {
  const g = new THREE.Group(); g.name = 'eclipse-sky';
  const c = TX.makeCanvas(512, 512), x = c.getContext('2d'), R = 256;
  let gr = x.createRadialGradient(R, R, 70, R, R, R); gr.addColorStop(0, 'rgba(190,120,255,0.95)'); gr.addColorStop(0.18, 'rgba(150,80,255,0.55)'); gr.addColorStop(0.5, 'rgba(110,50,220,0.16)'); gr.addColorStop(1, 'rgba(90,40,200,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(230,190,255,0.9)'; x.lineWidth = 6; x.beginPath(); x.arc(R, R, 74, 0, 7); x.stroke();
  x.fillStyle = '#07040f'; x.beginPath(); x.arc(R, R, 72, 0, 7); x.fill();
  const tex = TX.toTexture(c, { repeat: false });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sun.scale.set(150, 150, 1); sun.position.set(def.c[0] + 4, 86, def.c[1] + 40); sun.renderOrder = 2; g.add(sun);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 5.2, 190, 16, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; varying vec2 vUv; void main(){ float a = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.55, vUv.y); float s = 0.7 + 0.3 * sin(vUv.y * 40.0 - uTime * 2.0 + vUv.x * 12.0); gl_FragColor = vec4(vec3(0.7, 0.35, 1.0) * s * a * 1.4, a * 0.5 * s); }',
  }));
  beam.position.set(def.c[0], 11 + 95, def.c[1]); beam.renderOrder = 3; g.add(beam);
  g.userData = { beam, sun, update(t) { beam.material.uniforms.uTime.value = t; } };
  return g;
}

export function buildFortaleza({ collision, mats }) {
  const DEF = ISLANDS.eclipse, H = (x, z) => { const h = islandHeight(DEF, x, z); return h === -Infinity ? DEF.y0 : h; };
  const group = new THREE.Group(); group.name = 'eclipse';
  const rnd = mulberry32(4141), batch = new GeoBatch({ ...mats });
  const lanterns = [], chimneys = [], lights = [], extras = [];
  const E = Math.PI / 2;
  const WALL = '#6e6a82', WALL2 = '#58546c', TRIM = '#8a85a0', ROOF = '#5a34a0', VGLOW = hdr(2.4, 0.9, 3.4);
  const tower = o => roundTower(batch, collision, { wall: WALL, band: TRIM, roof: ROOF, glowCol: VGLOW, finial: '#c8b0ff', ...o, y: H(o.x, o.z) });
  const house = o => { const r = buildHouse(batch, { y: H(o.x, o.z), wall: '#76728a', roof: '#4e2e90', beam: '#2a2438', stone: '#4e4860', shutters: '#8a5ad8', flowers: false, chimney: false, ...o }); r.colliders.forEach(c => collision.addOBB(c)); r.extras.forEach(e => group.add(e)); r.lights.forEach(l => lights.push(l)); return r; };
  const wall = (x0, x1, z, th = 2.4, h = 7.4) => { const cx = (x0 + x1) / 2, L = x1 - x0, y = H(cx, z);
    batch.add('stone', boxGeo(L, h + 2.4, th, 3), M4(cx, y + h / 2 - 1.2, z), WALL, { jitter: 0.05, ao: { y0: y - 1, y1: y + 3, amount: 0.25 } });
    batch.add('stone', boxGeo(L, 0.5, th + 0.5, 3), M4(cx, y + h, z), TRIM);
    for (let k = 0; k < Math.floor(L / 2.4); k++) batch.add('stone', boxGeo(1.2, 0.9, th * 0.7, 1), M4(x0 + 1.2 + k * 2.4, y + h + 0.7, z + th * 0.15), WALL2);
    collision.addOBB({ cx, cz: z, hw: L / 2, hd: th / 2 + 0.2, rot: 0, h: h + 2 }); };

  // ---------- muralha, portal de brilho violeta e torres ----------
  wall(256, 311, -12); wall(329, 384, -12);
  archway(batch, collision, { x: 320, y: H(320, -12), z: -12, w: 16, h: 8, thick: 2.2, stone: WALL, cap: TRIM, gold: false });
  batch.add('stone', boxGeo(18.6, 3.2, 2.8, 2), M4(320, H(320, -12) + 9.6, -12), WALL2);
  const portal = violetWall(15, 7.6); portal.position.set(320, H(320, -12) + 4.1, -12); group.add(portal);
  tower({ x: 311, z: -12, h: 17, r: 3.4 }); tower({ x: 329, z: -12, h: 17, r: 3.4 }); tower({ x: 256, z: -12, h: 14, r: 3 }); tower({ x: 384, z: -12, h: 14, r: 3 });
  for (const s of [-1, 1]) batch.add('glow', boxGeo(0.6, 1.4, 0.14, 1), M4(320 + s * 6, H(320, -12) + 5.2, -10.6), hdr(3.2, 1.4, 0.5));

  // ---------- pátio: rosa dos ventos no chão, casas escuras, estandartes e braseiras ----------
  { const cv = TX.makeCanvas(512, 512), c = cv.getContext('2d'), R = 256; c.clearRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(52,40,84,0.82)'; c.beginPath(); c.arc(R, R, 238, 0, 7); c.fill(); c.strokeStyle = '#d8b050'; c.lineWidth = 7; c.beginPath(); c.arc(R, R, 230, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(R, R, 170, 0, 7); c.stroke();
    c.fillStyle = '#d8b050'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, big = k % 2 === 0, L = big ? 224 : 150; c.beginPath(); c.moveTo(R + Math.cos(a + 0.12) * 28, R + Math.sin(a + 0.12) * 28); c.lineTo(R + Math.cos(a) * L, R + Math.sin(a) * L); c.lineTo(R + Math.cos(a - 0.12) * 28, R + Math.sin(a - 0.12) * 28); c.closePath(); c.fill(); }
    c.fillStyle = '#9a6aff'; c.beginPath(); c.arc(R, R, 24, 0, 7); c.fill();
    group.add(groundDecal(cv, 24, 24, 320, H(320, 8), 8, 0.2)); }
  house({ x: 288, z: 20, w: 11, d: 8, floors: 2, rot: E * 0.9, seed: 411 }); house({ x: 352, z: 20, w: 11, d: 8, floors: 2, rot: -E * 0.9, seed: 412 }); house({ x: 276, z: 6, w: 8, d: 6.5, floors: 1, rot: E, seed: 413 });
  for (const [x, z, r] of [[314, -30, 0], [326, -30, 0], [314, -4, 0], [326, -4, 0], [304, 18, 0], [336, 18, 0], [304, 36, 0], [336, 36, 0], [344, -22, 0], [296, -22, 0]]) standard(batch, x, H(x, z), z, { ry: r, h: 3.8, color: ['#3b2f78', '#4a2a8a'][((x + z) | 0) & 1] });
  [[308, -26], [332, -26], [310, 0], [330, 0], [310, 26], [330, 26], [300, -3], [270, -2]].forEach(([x, z]) => lanterns.push(addLanternPost(batch, x, H(x, z), z, { h: 3.2 })));
  for (const [bx, bz] of [[312, -18], [328, -18]]) { const y = H(bx, bz); batch.add('metal', cylGeo(0.6, 0.4, 0.5, 8, 1), M4(bx, y + 0.9, bz), '#2c2c34'); batch.add('glow', new THREE.ConeGeometry(0.5, 0.7, 7), M4(bx, y + 1.4, bz), hdr(4.0, 2.2, 0.7)); collision.addCircle({ x: bx, z: bz, r: 0.9 }); lanterns.push({ x: bx, y: y + 1.8, z: bz }); }

  // ---------- Alto: palanque redondo, o núcleo violeta e as três folhas suspensas ----------
  { const ax = 320, az = 36, y = H(ax, az);
    batch.add('stone', cylGeo(9, 9.3, 0.3, 20, 4), M4(ax, y + 0.05, az), '#5e5a74', { jitter: 0.04 }); batch.add('stone', cylGeo(7.2, 7.4, 0.12, 20, 3), M4(ax, y + 0.2, az), '#74708a');
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.39; batch.add('stone', boxGeo(0.7, 3.2, 0.7, 2), M4(ax + Math.cos(a) * 8.6, y + 2.2, az + Math.sin(a) * 8.6), TRIM); batch.add('glow', new THREE.OctahedronGeometry(0.3, 0), M4(ax + Math.cos(a) * 8.6, y + 4.1, az + Math.sin(a) * 8.6), VGLOW); collision.addCircle({ x: ax + Math.cos(a) * 8.6, z: az + Math.sin(a) * 8.6, r: 0.6 }); }
    batch.add('stone', cylGeo(1.1, 1.4, 1.1, 10, 2), M4(ax, y + 1.5, az + 3), '#8a85a0'); collision.addCircle({ x: ax, z: az + 3, r: 1.4 }); }
  const core = new THREE.Group(); core.name = 'nucleo-violeta'; { const cy = H(320, 36) + 4.4;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0).scale(0.8, 1.7, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.6, 3.4), toneMapped: false })); crystal.position.set(320, cy, 39); core.add(crystal);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 3.4), toneMapped: false })); ring.position.copy(crystal.position); ring.rotation.x = E * 0.8; core.add(ring);
    const sheets = [0, 1, 2].map(i => { const a = i * 2.094 + 1.0, cv = scribbleCanvas(180, 240, { rows: 8, title: ['Rota', 'Corda', 'Placas'][i], seed: 40 + i, bg: '#e6dcf4', ink: '#3a2a5a' });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ map: TX.toTexture(cv, { repeat: false }), side: THREE.DoubleSide, color: new THREE.Color(1.15, 1.05, 1.4) })); m.position.set(320 + Math.cos(a) * 4.2, cy - 0.4, 39 + Math.sin(a) * 4.2); m.userData.a = a; m.rotation.y = -a + E; core.add(m); return m; });
    const sp = createSparkles({ count: 36, radius: 3.6, height: 5, color: new THREE.Color().setRGB(1.6, 0.6, 3.0), size: 0.4 }); sp.position.set(320, cy - 2, 39); core.add(sp);
    core.userData.update = t => { crystal.rotation.y = t * 0.8; crystal.position.y = cy + Math.sin(t * 1.4) * 0.18; ring.rotation.z = t * 0.6; sheets.forEach((m, i) => { const a = m.userData.a + t * 0.12; m.position.set(320 + Math.cos(a) * 4.2, cy - 0.4 + Math.sin(t * 1.2 + i * 2) * 0.16, 39 + Math.sin(a) * 4.2); m.rotation.y = -a + E; }); }; }
  core.userData.noCull = true; group.add(core);
  lights.push({ x: 320, y: H(320, 36) + 5, z: 39, color: '#a060ff', intensity: 9, distance: 30 });

  // ---------- fortaleza ao sul: salão principal, torre central e quatro torres ----------
  { const fx = 320, fz = 62, y = H(fx, fz), W = 34, D = 16, h = 15;
    batch.add('stone', boxGeo(W, h + 2.6, D, 3), M4(fx, y + h / 2 - 1.3, fz), WALL, { jitter: 0.05, ao: { y0: y - 1, y1: y + 4, amount: 0.3 } });
    batch.add('stone', boxGeo(W + 1, 0.6, D + 1, 3), M4(fx, y + h, fz), TRIM);
    for (const s of [-1, 1]) batch.add('roof', boxGeo(W + 2, 0.4, D / 2 + 1.6, 3), M4(fx, y + h + 2.2, fz + s * (D / 4 + 0.1), s * -0.5, 0, 0), '#4e2e90', { jitter: 0.04 });
    batch.add('stone', boxGeo(6.4, 7.6, 0.8, 2), M4(fx, y + 3.6, fz - D / 2 - 0.3), '#4e4860'); batch.add('glow', boxGeo(4.6, 6.2, 0.2, 1), M4(fx, y + 3.2, fz - D / 2 - 0.8), hdr(1.1, 0.45, 2.0));
    for (let k = -2; k <= 2; k++) if (k) batch.add('glow', boxGeo(0.9, 2.2, 0.14, 1), M4(fx + k * 6, y + 8.5, fz - D / 2 - 0.05), VGLOW);
    collision.addOBB({ cx: fx, cz: fz, hw: W / 2 + 0.4, hd: D / 2 + 0.4, rot: 0, h: h + 3 });
    tower({ x: 320, z: 66, h: 30, r: 5.4, roofH: 13 });
    for (const [tx, tz] of [[301, 53], [339, 53], [301, 71], [339, 71]]) tower({ x: tx, z: tz, h: 21, r: 3.2, roofH: 9 }); }
  // blocos de rocha escura pelas bordas
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 38 + rnd() * 30, x = 320 + Math.cos(a) * r * 1.1, z = 30 + Math.sin(a) * r * 0.9; if (onPad(DEF, x, z, 1.2) || nearPath(DEF, x, z, 2) || collision.inside(x, z, 3) || islandHeight(DEF, x, z) === -Infinity || z < -8 && Math.abs(z + 12) < 5) continue;
    const y = H(x, z), s = 0.9 + rnd() * 1.8; batch.add('stone', new THREE.DodecahedronGeometry(s, 0), M4(x, y + s * 0.4, z, rnd(), rnd() * 6, 0, 1.2, 0.85, 1), ['#4a4458', '#3c364a', '#544e64'][i % 3], { jitter: 0.1 }); collision.addCircle({ x, z, r: s * 0.95 }); }

  // ---------- cabeceira da Ponte da Aurora: portão de pedra e a parede de luz violeta ----------
  const seal = []; let sealWall = null;
  { const bx = 262, bz = -4, y = H(bx, bz), ang = Math.atan2(-10, -16);
    archway(batch, collision, { x: 258, y: H(258, -10), z: -10, ry: ang, w: 7.6, h: 6, thick: 1.3, stone: WALL, cap: TRIM });
    batch.add('stone', boxGeo(4, 0.5, 4, 2), M4(bx, y - 0.2, bz), WALL2);
    standard(batch, 266, H(266, 2), 2, { ry: E * 0.6, h: 3.6 }); standard(batch, 262, H(262, -12), -12, { ry: E * 0.6, h: 3.6 });
    sealWall = violetWall(8.4, 7.2); sealWall.position.set(257.5, H(258, -10) + 3.6, -11); sealWall.rotation.y = ang; group.add(sealWall);
    seal.push(collision.addOBB({ cx: 257.5, cz: -11, hw: 5.2, hd: 0.7, rot: ang, h: 9 }));
    lights.push({ x: 257.5, y: y + 3, z: -11, color: '#a060ff', intensity: 6, distance: 18 });
    const p = plaque('Ponte da\nAurora', { w: 2.4, h: 1.0, color: '#2f2a48', ink: '#f6d890' }); p.position.set(268, H(268, 4) + 2.4, 4); p.rotation.y = E * 0.4; group.add(p); }
  const plq = (txt, x, z, ry = 0) => { const p = plaque(txt, { w: 2.6, h: 0.9, color: '#2f2a48', ink: '#f6d890' }); p.position.set(x, H(x, z) + 2.2, z); p.rotation.y = ry; group.add(p); batch.add('timber', boxGeo(0.14, 2.6, 0.14, 1), M4(x, H(x, z) + 1.1, z - 0.1), '#2a2024'); };
  plq('Fortaleza do Eclipse', 334, -34); plq('Alto da Fortaleza', 334, 28); plq('Pátio da Fortaleza', 308, 2);

  // ---------- flora: pinheiros escuros esparsos e grama arroxeada ----------
  const flora = createFlora({
    def: DEF, mats, collision, rnd: mulberry32(4242),
    ok: (x, z, pad = 0) => !collision.inside(x, z, pad) && !onPad(DEF, x, z, 1.05) && !nearPath(DEF, x, z, pad > 2 ? 3.0 : 0.4) && !(z > 44 && z < 80 && x > 290 && x < 352),
    trees: { variants: ['pine', 'autumn'], step: 11, density: 0.12, scale: [0.8, 1.3], maxQ: 0.92, pine: 0.8 }, hue: 0.7, grass: 3.0, grassDensity: 0.3, ferns: 0, wildFlowers: 14, flowerColors: ['#b476ff', '#8a5ad8', '#e0c8ff', '#fff3c2'],
    grassColors: ['#7a6aa8', '#8a78b8', '#6a5a98', '#9a88c8'],
  });
  group.add(flora.group);
  group.add(createSparkles({ count: 50, radius: 40, height: 18, color: new THREE.Color().setRGB(1.5, 0.7, 2.6), size: 0.35 }).translateX(320).translateY(H(320, 10)).translateZ(10));
  extras.forEach(e => group.add(e));
  group.add(batch.build({ name: 'eclipse-batch' }));

  let ponteOpen = false;
  return {
    group, def: DEF, lanterns, flora, stations: ECLIPSE_STATIONS, lights, core,
    update(t, dt, cam) { flora.update(cam); core.userData.update?.(t); violetWallTime(t); },
    setDensity: (d, td) => flora.setDensity(d, td),
    /** Parede de luz violeta da cabeceira (selada até Selena entregar o núcleo em E17); o núcleo e a coluna de luz somem com a entrega. */
    setNucleo(delivered) { ponteOpen = delivered; if (sealWall) sealWall.visible = !delivered; core.visible = !delivered; for (const b of seal) if (b) b.disabled = delivered; },
    get ponteOpen() { return ponteOpen; },
  };
}
