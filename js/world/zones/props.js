// Peças reutilizáveis das ilhas do leste (Colinas, Fortaleza do Eclipse, Castelo): torres, bandeiras, estandartes, cristais, arcos.
// Todas escrevem num GeoBatch (uma chamada por material) e devolvem o que o chamador precisa (colisores, topo).
import * as THREE from 'three';
import { boxGeo, cylGeo, M4, hdr } from '../../lib/builders.js?v=aed5dbba19';

const E = Math.PI / 2;
const pyramid = (r, h) => new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4);

/** Mastro com bandeira (pano retangular) e esfera dourada no topo. */
export function pennant(batch, x, y, z, { h = 7, color = '#2f6fc0', emblem = '#f0c14a', w = 1.7, hh = 1.0, ry = 0, pole = '#5a3a22' } = {}) {
  batch.add('timber', cylGeo(0.07, 0.1, h, 6, 1), M4(x, y + h / 2, z), pole);
  batch.add('metal', new THREE.SphereGeometry(0.15, 6, 5), M4(x, y + h + 0.1, z), '#f0c14a');
  batch.add('cloth', new THREE.PlaneGeometry(w, hh), M4(x + Math.cos(ry) * w / 2, y + h - hh / 2 - 0.2, z - Math.sin(ry) * w / 2, 0, ry, 0), color, { jitter: 0.02 });
  batch.add('cloth', new THREE.PlaneGeometry(w, hh), M4(x + Math.cos(ry) * w / 2, y + h - hh / 2 - 0.2, z - Math.sin(ry) * w / 2, 0, ry + Math.PI, 0), color, { jitter: 0.02 });
  batch.add('metal', boxGeo(w * 0.8, 0.07, 0.04, 1), M4(x + Math.cos(ry) * w / 2, y + h - hh / 2 - 0.2, z - Math.sin(ry) * w / 2, 0, ry, 0), emblem);
}

/** Estandarte vertical pendurado numa trave (como nas cenas 12 e 14 do Lucas): pano alto com estrela/bússola dourada. */
export function standard(batch, x, y, z, { ry = 0, h = 3.6, w = 1.5, color = '#3b2f78', emblem = '#f0c14a', pole = '#2a2024' } = {}) {
  batch.add('timber', boxGeo(w + 0.5, 0.12, 0.12, 1), M4(x, y + h + 0.3, z, 0, ry, 0), pole);
  batch.add('cloth', new THREE.PlaneGeometry(w, h), M4(x, y + h / 2 + 0.2, z + 0.02, 0, ry, 0), color, { jitter: 0.02 });
  batch.add('cloth', new THREE.PlaneGeometry(w, h), M4(x, y + h / 2 + 0.2, z - 0.02, 0, ry + Math.PI, 0), color, { jitter: 0.02 });
  const sx = Math.cos(ry) * 0.03, sz = -Math.sin(ry) * 0.03;
  batch.add('metal', boxGeo(0.14, h * 0.5, 0.04, 1), M4(x + sx, y + h * 0.62, z + sz + 0.03, 0, ry, 0), emblem);
  batch.add('metal', boxGeo(0.14, h * 0.5, 0.04, 1), M4(x + sx, y + h * 0.62, z + sz + 0.03, 0, ry, E), emblem);
  batch.add('metal', boxGeo(0.1, h * 0.36, 0.04, 1), M4(x + sx, y + h * 0.62, z + sz + 0.035, 0, ry, E / 2), emblem);
  batch.add('metal', boxGeo(0.1, h * 0.36, 0.04, 1), M4(x + sx, y + h * 0.62, z + sz + 0.035, 0, ry, -E / 2), emblem);
}

/** Torre de vigia de madeira e pedra: base de pedra, plataforma, quatro prumos, telhado piramidal vermelho e bandeira azul. */
export function watchtower(batch, collision, { x, y, z, h = 10, w = 3.6, roof = '#a82418', flag = '#2f6fc0', stone = '#b4a88c' }) {
  batch.add('stone', boxGeo(w + 0.5, h * 0.55, w + 0.5, 2.4), M4(x, y + h * 0.275 - 0.4, z), stone, { jitter: 0.06, ao: { y0: y - 1, y1: y + 3, amount: 0.25 } });
  batch.add('stone', boxGeo(w + 1.1, 0.4, w + 1.1, 2.4), M4(x, y + h * 0.55 - 0.2, z), '#9c9078');
  batch.add('planks', boxGeo(w + 1.5, 0.3, w + 1.5, 2), M4(x, y + h * 0.6, z), '#8a6a42', { jitter: 0.04 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    batch.add('timber', boxGeo(0.28, h * 0.4, 0.28, 1), M4(x + sx * (w / 2 + 0.35), y + h * 0.8, z + sz * (w / 2 + 0.35)), '#6a4a2a');
    batch.add('timber', boxGeo(0.12, 0.12, w + 0.9, 1), M4(x + sx * (w / 2 + 0.35), y + h * 0.7, z), '#6a4a2a');
    batch.add('timber', boxGeo(w + 0.9, 0.12, 0.12, 1), M4(x, y + h * 0.7, z + sz * (w / 2 + 0.35)), '#6a4a2a');
  }
  batch.add('roof', pyramid(w * 1.45, h * 0.28), M4(x, y + h * 1.0 + 0.5, z), roof, { jitter: 0.04 });
  batch.add('metal', new THREE.SphereGeometry(0.22, 8, 6), M4(x, y + h * 1.0 + 0.5 + h * 0.14 + 0.2, z), '#f0c14a');
  batch.add('timber', boxGeo(1.4, 2.4, 0.18, 1), M4(x, y + 1.2, z + w / 2 + 0.3), '#6a4a2a');
  batch.add('glow', boxGeo(0.6, 0.7, 0.1, 1), M4(x + w / 2 + 0.3, y + h * 0.35, z), hdr(2.8, 1.8, 0.7));
  pennant(batch, x + w / 2 + 0.35, y + h * 1.0 + 0.9, z + w / 2 + 0.35, { h: 3.4, color: flag, w: 2.0, hh: 1.2, ry: 0.4 });
  collision?.addCircle({ x, z, r: w * 0.8 + 0.5 });
}

/** Torre redonda de castelo/fortaleza: fuste de pedra, anel superior, telhado cônico, esfera dourada, janelas acesas. */
export function roundTower(batch, collision, { x, y, z, h = 14, r = 2.6, wall = '#e8dcc0', band = '#d4c49c', roof = '#2f8f8a', roofH = 7, glowCol = hdr(3.0, 2.2, 0.9), win = true, finial = '#f4c75a', collide = true, mat = 'stone', bandMat = 'stone' }) {
  batch.add(mat, cylGeo(r, r * 1.12, h, 14, 3), M4(x, y + h / 2 - 0.6, z), wall, { jitter: 0.04, ao: { y0: y - 1, y1: y + 5, amount: 0.22 } });
  batch.add(bandMat, cylGeo(r * 1.28, r * 1.14, 0.7, 14, 2), M4(x, y + h - 0.9, z), band);
  batch.add(bandMat, cylGeo(r * 1.16, r * 1.16, 0.5, 14, 2), M4(x, y + h * 0.45, z), band);
  batch.add('roof', new THREE.ConeGeometry(r * 1.45, roofH, 14), M4(x, y + h - 0.6 + roofH / 2, z), roof, { jitter: 0.03 });
  batch.add('metal', cylGeo(0.05, 0.07, 1.4, 5, 1), M4(x, y + h - 0.6 + roofH + 0.6, z), '#e8b84a');
  batch.add('metal', new THREE.SphereGeometry(0.28, 8, 6), M4(x, y + h - 0.6 + roofH + 0.1, z), finial);
  if (win) for (let k = 0; k < 4; k++) { const a = k * E + 0.5; batch.add('glow', boxGeo(0.5, 1.2, 0.12, 1), M4(x + Math.sin(a) * (r + 0.02), y + h * 0.72, z + Math.cos(a) * (r + 0.02), 0, a, 0), glowCol); }
  if (collide) collision?.addCircle({ x, z, r: r * 1.15 + 0.3 });
}

/** Arco de pedra (dois pilares e verga) voltado para ry; devolve colisores dos pilares já registrados. */
export function archway(batch, collision, { x, y, z, ry = 0, w = 6, h = 5, thick = 1.2, stone = '#d8ccae', cap = '#c8ba98', gold = false }) {
  const c = Math.cos(ry), s = -Math.sin(ry);
  for (const sd of [-1, 1]) {
    const px = x + c * sd * w / 2, pz = z + s * sd * w / 2;
    batch.add('stone', boxGeo(thick, h, thick, 2), M4(px, y + h / 2, pz, 0, ry, 0), stone, { jitter: 0.05 });
    batch.add('stone', boxGeo(thick + 0.4, 0.4, thick + 0.4, 2), M4(px, y + h + 0.1, pz, 0, ry, 0), cap);
    if (gold) batch.add('metal', new THREE.SphereGeometry(0.3, 8, 6), M4(px, y + h + 0.6, pz), '#f4c75a');
    collision?.addCircle({ x: px, z: pz, r: thick * 0.75 });
  }
  batch.add('stone', boxGeo(w + thick, 0.9, thick + 0.2, 2), M4(x, y + h + 0.45, z, 0, ry, 0), cap);
}

/** Pano de luz violeta (parede selada, como na Cena 12): malha em shader aditivo com rosa dos ventos e faixas que sobem. */
let _wallMat = null;
export function violetWall(w = 10, h = 7) {
  if (!_wallMat) {
    _wallMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        float ring(vec2 p, float r, float w){ return smoothstep(w, 0.0, abs(length(p) - r)); }
        void main(){ vec2 p = (vUv - 0.5) * vec2(1.4, 1.0);
          float g = ring(p, 0.34, 0.012) + ring(p, 0.22, 0.01) + ring(p, 0.08, 0.008);
          float a = atan(p.y, p.x); g += smoothstep(0.012, 0.0, abs(sin(a * 4.0)) * length(p)) * step(length(p), 0.36) * 0.9;
          float bands = 0.5 + 0.5 * sin(vUv.y * 28.0 - uTime * 1.6 + vUv.x * 3.0);
          float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
          float v = (0.28 + 0.2 * bands + g) * edge; gl_FragColor = vec4(vec3(0.62, 0.3, 1.0) * v * 1.5, v * 0.7); }`,
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), _wallMat); m.renderOrder = 6; m.name = 'violet-wall'; m.userData.noCull = true; return m;
}
export function violetWallTime(t) { if (_wallMat) _wallMat.uniforms.uTime.value = t; }
