// Efeitos: partículas (poeira, vagalumes, fumaça, brilhos), gaivotas, água, raios de sol, luz do farol, fogos de nível.
import * as THREE from 'three';
import * as TX from './textures.js?v=aed5dbba19';
import { mulberry32, lerp } from './noise.js?v=aed5dbba19';
import { timeUniform } from './materials.js?v=aed5dbba19';

export const fxUniforms = {
  uTime: timeUniform,
  uPx: { value: 600 },      // altura_em_pixels / (2*tan(fov/2))
  uCam: { value: new THREE.Vector3() },
  uForest: { value: 0 },
};

const PV = `
uniform float uTime; uniform float uPx; uniform vec3 uCam; uniform float uForest;
attribute vec4 aData;
varying float vA; varying vec3 vC;
`;

function pointsMaterial({ vertex, color = '#fff', map, size = 1, additive = true, fragExtra = '', uniforms = {}, depthTest = true }) {
  return new THREE.ShaderMaterial({
    uniforms: { ...fxUniforms, uMap: { value: map }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, ...uniforms },
    vertexShader: PV + `uniform float uSize;\n void main(){ vec3 p; float s = 1.0; float a = 1.0;\n${vertex}\n vec4 mv = viewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uSize * s * uPx / max(0.1,-mv.z), 0.0, 220.0); vA = a; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor; varying float vA; varying vec3 vC;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); float al = t.a * vA; if(al < 0.01) discard; gl_FragColor = vec4(uColor * t.rgb * (1.0), al); ${fragExtra} }`,
    transparent: true, depthWrite: false, depthTest, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

/** Poeira / pólen dourado em volta da câmera */
export function createDustMotes(count = 420) {
  const rnd = mulberry32(12);
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { data.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const m = pointsMaterial({
    map: TX.sparkleTexture(), color: '#ffd9a0', size: 0.075,
    vertex: `
      vec3 box = vec3(40.0, 16.0, 40.0);
      vec3 b = aData.xyz * box;
      b.x += sin(uTime * 0.23 + aData.w * 30.0) * 1.8; b.y += uTime * (0.12 + aData.w * 0.15); b.z += cos(uTime * 0.19 + aData.w * 22.0) * 1.8;
      p = mod(b - uCam + box * 0.5, box) - box * 0.5 + uCam;
      p.y = uCam.y - 4.0 + mod(p.y - uCam.y + 4.0, 16.0) ;
      vec3 d = (p - uCam) / (box * 0.5);
      a = (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.2 + aData.w * 50.0))) * (1.0 - smoothstep(0.7, 1.0, max(abs(d.x), abs(d.z)))) ;
      s = 0.6 + aData.w * 1.2;`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false; pts.renderOrder = 5;
  return pts;
}

/** Vagalumes: pontos fixos no mundo (floresta) que pulsam e flutuam */
export function createFireflies(positions) {
  const n = positions.length, rnd = mulberry32(77);
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), data = new Float32Array(n * 4);
  positions.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); data.set([rnd(), rnd(), rnd(), rnd()], i * 4); });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const m = pointsMaterial({
    map: TX.glowTexture('rgba(255,255,220,1)', 'rgba(220,255,120,0.5)'), color: new THREE.Color().setRGB(1.8, 2.4, 0.7), size: 0.55,
    vertex: `
      vec3 o = position;
      o.x += sin(uTime * (0.4 + aData.x) + aData.w * 40.0) * 1.4; o.y += sin(uTime * (0.6 + aData.y) + aData.z * 20.0) * 0.7; o.z += cos(uTime * (0.35 + aData.z) + aData.x * 30.0) * 1.4;
      p = o;
      float flick = pow(0.5 + 0.5 * sin(uTime * (1.2 + aData.x * 2.0) + aData.w * 80.0), 3.0);
      float dist = length(p - uCam);
      a = flick * (1.0 - smoothstep(35.0, 60.0, dist)) * uForest;
      s = 0.7 + aData.y * 0.8;`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6;
  return pts;
}

/** Fumaça das chaminés: origens em mundo */
export function createSmoke(origins) {
  const per = 12, n = origins.length * per, rnd = mulberry32(31);
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), data = new Float32Array(n * 4);
  origins.forEach((o, k) => { for (let i = 0; i < per; i++) { const j = k * per + i; pos.set([o.x, o.y, o.z], j * 3); data.set([i / per, rnd(), rnd(), 0.8 + rnd() * 0.6], j * 4); } });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const m = pointsMaterial({
    map: TX.smokeTexture(), color: '#f1dcc4', size: 2.6, additive: false,
    vertex: `
      float t = fract(uTime * 0.09 * aData.w + aData.x);
      p = position + vec3(t * 5.5 + sin(t * 6.0 + aData.y * 6.0) * 0.5, t * 8.0, t * 1.5 + cos(t * 5.0 + aData.z * 6.0) * 0.4);
      a = sin(t * 3.14159) * 0.5; s = 0.5 + t * 2.4;`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4;
  return pts;
}

/** Brilho ascendente (marcadores de missão, selos, cristais). */
export function createSparkles({ count = 36, radius = 0.8, height = 2.6, color = new THREE.Color().setRGB(2.6, 1.9, 0.6), size = 0.34 } = {}) {
  const rnd = mulberry32(Math.floor(Math.random() * 99999));
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set([rnd(), rnd() * 6.28, rnd(), 0.6 + rnd() * 0.8], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const m = pointsMaterial({
    map: TX.sparkleTexture(), color, size,
    uniforms: { uRadius: { value: radius }, uHeight: { value: height } },
    vertex: `
      float t = fract(uTime * 0.35 * aData.w + aData.x);
      float r = uRadius * (0.35 + 0.65 * aData.z) * (1.0 - t * 0.4);
      p = vec3(0.0) + vec3(cos(aData.y + t * 2.0) * r, t * uHeight, sin(aData.y + t * 2.0) * r);
      p = (modelMatrix * vec4(p, 1.0)).xyz;
      a = sin(t * 3.14159); s = 0.6 + 0.8 * aData.z;`,
  });
  m.vertexShader = m.vertexShader.replace('uniform float uSize;', 'uniform float uSize; uniform float uRadius; uniform float uHeight;');
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 7;
  return pts;
}

/** Brilhos de luz estáticos (lanternas, janelas) como pontos grandes aditivos */
export function createGlowPoints(positions, { size = 2.4, color = new THREE.Color().setRGB(1.6, 1.0, 0.45), flicker = 0.12 } = {}) {
  const n = positions.length, rnd = mulberry32(5);
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), data = new Float32Array(n * 4);
  positions.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); data.set([rnd(), rnd(), rnd(), rnd()], i * 4); });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const m = pointsMaterial({
    map: TX.glowTexture('rgba(255,235,190,0.95)', 'rgba(255,170,70,0.28)'), color, size,
    vertex: `p = position; a = 0.75 + ${flicker.toFixed(3)} * sin(uTime * (3.0 + aData.x * 3.0) + aData.w * 60.0) + ${flicker.toFixed(3)} * sin(uTime * 7.3 + aData.y * 40.0); s = 1.0;`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6;
  return pts;
}

/** Jatos da fonte */
export function createFountainJets(center, { count = 90, height = 2.2, spread = 1 } = {}) {
  const g = new THREE.BufferGeometry(), rnd = mulberry32(8);
  const pos = new Float32Array(count * 3), data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set([rnd(), rnd() * 6.28, 0.6 + rnd() * 1.4, rnd()], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const m = pointsMaterial({
    map: TX.glowTexture('rgba(235,250,255,1)', 'rgba(170,220,255,0.4)'), color: new THREE.Color().setRGB(1.3, 1.5, 1.7), size: 0.2, additive: true,
    vertex: `
      float t = fract(uTime * 0.7 + aData.x);
      float v = ${height.toFixed(2)} * 2.2, g = 9.8;
      float h = v * t * 0.62 - 0.5 * g * t * t * 0.62 * 1.6;
      float r = aData.z * t * 1.25 * ${spread.toFixed(2)} * (0.4 + 0.6 * aData.w);
      p = vec3(${center.x.toFixed(3)} + cos(aData.y) * r, ${center.y.toFixed(3)} + max(h, 0.0), ${center.z.toFixed(3)} + sin(aData.y) * r);
      a = (1.0 - t * 0.5); s = 1.0;`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6;
  return pts;
}

/** Explosão de partículas controlada por CPU (subir de nível, selo) */
export class Burst {
  constructor(scene, count = 220) {
    this.n = count;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 3); this.vel = new Float32Array(count * 3); this.life = new Float32Array(count);
    this.col = new Float32Array(count * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.28, map: TX.sparkleTexture(), vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: true, opacity: 1 }));
    this.points.frustumCulled = false; this.points.visible = false; this.points.renderOrder = 8;
    scene.add(this.points); this.age = 99;
  }
  fire(origin, { speed = 4.5, up = 3, color = [3, 2.2, 0.8] } = {}) {
    for (let i = 0; i < this.n; i++) {
      const a = Math.random() * 6.28, e = Math.random() * 1.2 - 0.2, s = speed * (0.4 + Math.random() * 0.8);
      this.pos.set([origin.x, origin.y, origin.z], i * 3);
      this.vel.set([Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + up, Math.sin(a) * Math.cos(e) * s], i * 3);
      const k = 0.5 + Math.random() * 0.8;
      this.col.set([color[0] * k, color[1] * k, color[2] * k], i * 3);
    }
    this.age = 0; this.points.visible = true;
  }
  update(dt) {
    if (this.age > 3) { this.points.visible = false; return; }
    this.age += dt;
    for (let i = 0; i < this.n; i++) {
      this.vel[i * 3 + 1] -= 6.0 * dt;
      this.vel[i * 3] *= 0.985; this.vel[i * 3 + 2] *= 0.985;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.material.opacity = Math.max(0, 1 - this.age / 2.6);
  }
}

/** Gaivotas voando em círculos */
export function createSeagulls(count = 9, centers = [[0, 90], [-60, 60], [70, 70]]) {
  const grp = new THREE.Group(), rnd = mulberry32(21);
  const bodyM = new THREE.MeshStandardMaterial({ color: '#f6efe2', roughness: 0.8 });
  const wingM = new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: 0.8, side: THREE.DoubleSide });
  const tipM = new THREE.MeshStandardMaterial({ color: '#3a3a42', roughness: 0.8, side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.18, 1.1, 0, 0.1, 0.0, 0, -0.18, 1.1, 0, 0.1, 1.5, 0.0, -0.05, 0.0, 0, -0.18], 3));
  wingGeo.computeVertexNormals();
  const birds = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), bodyM); body.scale.set(0.8, 0.8, 2.0); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), bodyM); head.position.set(0, 0.04, 0.42); g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 4), new THREE.MeshStandardMaterial({ color: '#f3b23a' })); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.0, 0.54); g.add(beak);
    const wings = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(0, 0.05, 0);
      const w = new THREE.Mesh(wingGeo, wingM); w.scale.set(s, 1, 1); w.scale.multiplyScalar(1); pivot.add(w);
      g.add(pivot); wings.push([pivot, s]);
    }
    const c = centers[i % centers.length];
    const b = { g, wings, cx: c[0] + (rnd() - 0.5) * 20, cz: c[1] + (rnd() - 0.5) * 20, r: 20 + rnd() * 45, h: 22 + rnd() * 24, sp: (0.12 + rnd() * 0.12) * (rnd() > 0.5 ? 1 : -1), ph: rnd() * 6.28, flap: 5 + rnd() * 3 };
    birds.push(b); grp.add(g);
  }
  grp.userData.update = t => {
    for (const b of birds) {
      const a = b.ph + t * b.sp;
      const x = b.cx + Math.cos(a) * b.r, z = b.cz + Math.sin(a) * b.r;
      b.g.position.set(x, b.h + Math.sin(t * 0.5 + b.ph) * 3, z);
      const dir = Math.sign(b.sp);
      b.g.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir) + Math.PI / 2 * 0 + Math.PI / 2 * 0;
      b.g.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
      b.g.rotation.z = -0.35 * dir;
      const f = Math.sin(t * b.flap + b.ph) * (Math.sin(t * 0.3 + b.ph) > 0.2 ? 0.7 : 0.12);
      for (const [p, s] of b.wings) p.rotation.z = s * f;
    }
  };
  return grp;
}

/**
 * Baía: água estilizada SEM passe de reflexo (o addon Water renderizava a cena inteira de novo).
 * Reflexo falso: Fresnel entre cor profunda e gradiente de céu + brilho do sol por mapa normal animado.
 */
export function createBay(scene, sunDir, { size = 3600 } = {}) {
  const nm = TX.waterNormalTexture(256); nm.wrapS = nm.wrapT = THREE.RepeatWrapping;
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    time: { value: 0 }, nmap: { value: nm }, sunDir: { value: sunDir.clone().normalize() },
    deep: { value: new THREE.Color('#0f5f78') }, shallow: { value: new THREE.Color('#2f9aa0') },
    skyLow: { value: new THREE.Color('#f0c39a') }, skyHigh: { value: new THREE.Color('#6f93c9') }, sunCol: { value: new THREE.Color('#ffd7a0') },
  }]);
  const mat = new THREE.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform sampler2D nmap; uniform vec3 sunDir, deep, shallow, skyLow, skyHigh, sunCol; varying vec3 vW;
      #include <fog_pars_fragment>
      void main(){
        if (vW.z < -60.0) discard;   // ao norte é terra e mar de nuvens das ilhas (world/islands.js), não baía
        vec2 p = vW.xz * 0.045;
        vec3 n1 = texture2D(nmap, p + vec2(time * 0.012, time * 0.008)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(nmap, p * 2.3 - vec2(time * 0.017, -time * 0.011)).xyz * 2.0 - 1.0;
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.5, 2.6, (n1.z + n2.z) * 0.5));
        vec3 V = normalize(cameraPosition - vW);
        float fr = pow(1.0 - clamp(dot(V, N), 0.0, 1.0), 3.0);
        vec3 R = reflect(-V, N);
        vec3 sky = mix(skyLow, skyHigh, smoothstep(0.0, 0.55, R.y));
        float dist = length(cameraPosition - vW);
        vec3 body = mix(shallow, deep, smoothstep(30.0, 260.0, dist));
        float spec = pow(max(dot(R, sunDir), 0.0), 140.0) * 2.4 + pow(max(dot(R, sunDir), 0.0), 18.0) * 0.18;
        vec3 col = mix(body, sky, clamp(fr * 0.9 + 0.08, 0.0, 1.0)) + sunCol * spec;
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), mat);
  water.position.set(0, 0, 400); water.name = 'bay-water'; water.frustumCulled = false;
  water.userData.update = dt => { uniforms.time.value += dt; };
  return water;
}

/** Lagoa da clareira: material PBR com mapa normal animado e reflexo do ambiente */
export function createLagoonWater(cx, cz, y, r) {
  const n = TX.waterNormalTexture(256).clone(); n.needsUpdate = true; n.repeat.set(5, 5);
  const m = new THREE.MeshPhysicalMaterial({ color: '#2f9aa0', roughness: 0.06, metalness: 0.0, normalMap: n, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.88, envMapIntensity: 1.8, clearcoat: 0.6, clearcoatRoughness: 0.1, ior: 1.33 });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r * 1.9, 48).rotateX(-Math.PI / 2), m);
  mesh.position.set(cx, y, cz); mesh.receiveShadow = true;
  mesh.userData.update = t => { n.offset.set(t * 0.012, t * 0.008); };
  return mesh;
}

/** Espuma na linha d'água: faixa branca ondulante ao longo da costa */
export function createShoreFoam(terrainHeight, { x0 = -150, x1 = 150, step = 3 } = {}) {
  const pts = [];
  for (let x = x0; x <= x1; x += step) {
    let z = 40, found = null;
    for (let zz = 20; zz < 160; zz += 0.5) { if (terrainHeight(x, zz) < 0.0) { found = zz; break; } }
    if (found !== null) pts.push([x, found]);
  }
  const pos = [], uv = [], idx = [];
  pts.forEach(([x, z], i) => {
    pos.push(x, 0.06, z - 1.5, x, 0.06, z + 3.2);
    uv.push(i * 0.4, 0, i * 0.4, 1);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const c = TX.makeCanvas(256, 64), ctx = c.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0.1)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 64);
  const rnd = mulberry32(1);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 220; i++) { ctx.fillStyle = `rgba(0,0,0,${0.3 + rnd() * 0.6})`; ctx.beginPath(); ctx.arc(rnd() * 256, 20 + rnd() * 44, 2 + rnd() * 6, 0, 7); ctx.fill(); }
  const tex = TX.toTexture(c);
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.7, color: '#fff3df', fog: true });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2;
  mesh.userData.update = t => { m.opacity = 0.45 + Math.sin(t * 0.9) * 0.2; mesh.position.z = Math.sin(t * 0.9) * 0.9; tex.offset.x = t * 0.01; };
  return mesh;
}

/** Raios de luz (god rays) como faixas aditivas alinhadas à direção do sol */
export function createLightShafts(spots, sunDir, { len = 46, width = 7 } = {}) {
  // UMA malha para todos os feixes (antes: um Mesh por feixe = ~30 chamadas de desenho). A orientação e o brilho são calculados no vertex shader.
  const rnd = mulberry32(55), n = spots.length, tex = TX.beamTexture();
  const pos = new Float32Array(n * 12), cor = new Float32Array(n * 8), siz = new Float32Array(n * 8), par = new Float32Array(n * 12), idx = [];
  const cs = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
  spots.forEach((sp, i) => {
    const w = width * (0.5 + rnd() * 0.9), l = len * (0.7 + rnd() * 0.6), base = 0.06 + rnd() * 0.09, ph = rnd() * 6.28, spd = 0.15 + rnd() * 0.3;
    for (let k = 0; k < 4; k++) {
      const v = i * 4 + k;
      pos[v * 3] = sp.x; pos[v * 3 + 1] = sp.y; pos[v * 3 + 2] = sp.z; cor[v * 2] = cs[k][0]; cor[v * 2 + 1] = cs[k][1];
      siz[v * 2] = w; siz[v * 2 + 1] = l; par[v * 3] = base; par[v * 3 + 1] = ph; par[v * 3 + 2] = spd;
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(cor, 2));
  g.setAttribute('aSize', new THREE.BufferAttribute(siz, 2)); g.setAttribute('aPar', new THREE.BufferAttribute(par, 3)); g.setIndex(idx);
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: tex }, uColor: { value: new THREE.Color().setRGB(1.35, 0.95, 0.5) }, uSun: { value: sunDir }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uForest: { value: 0 } }]);
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true,
    vertexShader: `attribute vec2 aCorner; attribute vec2 aSize; attribute vec3 aPar; uniform vec3 uSun; uniform vec3 uCam; uniform float uT; uniform float uForest;
      varying vec2 vUv; varying float vA;
      #include <fog_pars_vertex>
      void main(){
        vec3 toCam = uCam - position; float d = length(toCam);
        vec3 x = normalize(cross(uSun, toCam));
        vec3 wp = position + x * aCorner.x * aSize.x + uSun * aCorner.y * aSize.y;
        vA = aPar.x * (0.65 + 0.35 * sin(uT * aPar.z + aPar.y)) * min(1.0, d / 12.0) * (1.0 - clamp((d - 90.0) / 60.0, 0.0, 1.0)) * (0.35 + uForest * 0.65);
        vUv = vec2(aCorner.x + 0.5, aCorner.y);
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor; varying vec2 vUv; varying float vA;
      #include <fog_pars_fragment>
      void main(){
        vec4 t = texture2D(uMap, vUv);
        gl_FragColor = vec4(t.rgb * uColor, t.a * vA);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'light-shafts';
  mesh.userData.update = (t, cam, forestF) => { uniforms.uT.value = t; uniforms.uCam.value.copy(cam.position); uniforms.uForest.value = forestF; };
  return mesh;
}

/** Feixe do farol */
export function createLighthouseBeam(position) {
  const grp = new THREE.Group(); grp.position.copy(position);
  const c = TX.makeCanvas(8, 128), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.5, 'rgba(255,225,160,0.45)'); g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 8, 128);
  const tex = TX.toTexture(c, { repeat: false, mip: false });
  for (const s of [0, Math.PI]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 7, 120, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 60), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color().setRGB(1.6, 1.3, 0.8), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const pivot = new THREE.Group(); pivot.rotation.y = s; pivot.add(cone); grp.add(pivot);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTexture('rgba(255,245,210,1)', 'rgba(255,200,100,0.4)'), color: new THREE.Color().setRGB(2.2, 1.7, 0.9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  halo.scale.setScalar(16); grp.add(halo);
  grp.userData.update = t => { grp.rotation.y = t * 0.55; halo.material.opacity = 0.75 + Math.sin(t * 2) * 0.1; };
  return grp;
}

/** Pool de PointLights que acompanham as lanternas mais próximas */
export class LanternLightPool {
  constructor(scene, n = 4) {
    this.lights = [];
    for (let i = 0; i < n; i++) { const l = new THREE.PointLight('#ffb25a', 0, 16, 1.6); l.castShadow = false; scene.add(l); this.lights.push(l); }
    this.sources = [];
  }
  setSources(arr) { this.sources = arr; }
  update(cam, t) {
    const near = this.sources.map(s => [s, (s.x - cam.x) ** 2 + (s.y - cam.y) ** 2 + (s.z - cam.z) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, this.lights.length);
    this.lights.forEach((l, i) => {
      const e = near[i];
      if (!e || e[1] > 30 * 30) { l.intensity = lerp(l.intensity, 0, 0.1); return; }
      l.position.set(e[0].x, e[0].y, e[0].z);
      l.intensity = lerp(l.intensity, 22 + Math.sin(t * 7 + i) * 2 + Math.sin(t * 13 + i * 3) * 1.2, 0.1);
    });
  }
}
