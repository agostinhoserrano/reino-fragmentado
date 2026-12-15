// Céu (Sky) de hora dourada, luzes, névoa, nuvens pintadas, montanhas distantes e raios de sol.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js?v=aed5dbba19';
import * as TX from './textures.js?v=aed5dbba19';
import { fbm, mulberry32, lerp } from './noise.js?v=aed5dbba19';
import { rimColorUniform } from './materials.js?v=aed5dbba19';

/** Humor do ar em cada ilha (presets de luz do mundo aberto: auroraDia, forja...). fog = cor da névoa, dens = densidade, hemi = luz do céu, sun = intensidade do sol. */
export const MOODS = {
  aldeia: { fog: '#d8e6c8', dens: 0.00115, hemi: '#cfe0ff', sun: 3.45, rim: '#ffe0a0' },
  forja: { fog: '#c28e78', dens: 0.0021, hemi: '#e0a890', sun: 3.0, rim: '#ff9a5a' },
  colinas: { fog: '#cfe4f4', dens: 0.0011, hemi: '#d4e6ff', sun: 3.6, rim: '#ffeaa0' },
  eclipse: { fog: '#3c3060', dens: 0.0025, hemi: '#7a68b8', sun: 1.5, rim: '#b484ff' },
  castelo: { fog: '#f6ecd6', dens: 0.0010, hemi: '#fff0d6', sun: 3.7, rim: '#ffd890' },
};
export const SUN_ELEVATION = 9;   // graus (hora dourada)
export const SUN_AZIMUTH = 322;   // graus; sol baixo sobre a baía (SO)

function makeSky(sunDir) {
  const sky = new Sky();
  sky.scale.setScalar(450000);
  const u = sky.material.uniforms;
  u.turbidity.value = 5.5;
  u.rayleigh.value = 2.6;
  u.mieCoefficient.value = 0.008;
  u.mieDirectionalG.value = 0.9;
  u.sunPosition.value.copy(sunDir);
  return sky;
}

/**
 * Cria toda a atmosfera.
 * Retorna { sky, sun, hemi, fill, sunDir, fog, env, setZone(f), update(dt, focusPos, camera), setShadowQuality(n), clouds }
 */
export function createAtmosphere(renderer, scene, { shadowSize = 2048, shadowExtent = 60 } = {}) {
  const phi = THREE.MathUtils.degToRad(90 - SUN_ELEVATION);
  const theta = THREE.MathUtils.degToRad(SUN_AZIMUTH);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);

  const sky = makeSky(sunDir);
  scene.add(sky);

  // Ambiente por IBL a partir de um céu separado
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(makeSky(sunDir));
  const envRT = pmrem.fromScene(envScene, 0.02);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();

  const fog = new THREE.FogExp2(new THREE.Color('#c8a384'), 0.0016);
  scene.fog = fog;
  scene.background = null;

  // Luzes
  const hemi = new THREE.HemisphereLight(new THREE.Color('#7fa2e8'), new THREE.Color('#b98556'), 0.8);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(new THREE.Color('#ffb877'), 3.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = sun.shadow.camera;
  sc.left = -shadowExtent; sc.right = shadowExtent; sc.top = shadowExtent; sc.bottom = -shadowExtent;
  sc.near = 1; sc.far = 320;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.045;
  sun.shadow.radius = 3.5;
  scene.add(sun, sun.target);

  // Luz de preenchimento fria do lado oposto (cor do céu), sem sombra
  const fill = new THREE.DirectionalLight(new THREE.Color('#6f8cf0'), 0.4);
  fill.position.set(-sunDir.x, 0.5, -sunDir.z).multiplyScalar(100);
  scene.add(fill);

  // Sprite do sol / halo
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTexture('rgba(255,244,220,1)', 'rgba(255,190,110,0.45)'), color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.9 }));
  halo.scale.setScalar(560); halo.material.opacity = 0.55;
  halo.position.copy(sunDir).multiplyScalar(2400);
  halo.renderOrder = -1;
  scene.add(halo);

  // Nuvens pintadas: UMA malha (46 quadros billboard no shader) em vez de 46 Sprites = 46 chamadas de desenho.
  const rnd = mulberry32(5);
  const cloudMap = TX.cloudTexture();
  const NC = 46, cpos = new Float32Array(NC * 4 * 3), ccor = new Float32Array(NC * 4 * 2), cdat = new Float32Array(NC * 4 * 4), csz = new Float32Array(NC * 4 * 2), ccol = new Float32Array(NC * 4 * 3), cidx = [];
  const list = [];
  for (let i = 0; i < NC; i++) {
    const a = rnd() * Math.PI * 2, r = 900 + rnd() * 1500, h = 170 + rnd() * 240;
    const op = 0.7 + rnd() * 0.25, col = new THREE.Color().setHSL(0.07 + rnd() * 0.04, 0.35, 0.8 + rnd() * 0.16), w = 480 + rnd() * 700, speed = 1.2 + rnd() * 1.5;
    list.push({ a, r, h, op, col, w, speed });
  }
  list.sort((p, q) => q.r - p.r);   // longe primeiro (mistura correta sem ordenar por quadro)
  list.forEach((c, i) => {
    const cs = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    for (let k = 0; k < 4; k++) {
      const v = i * 4 + k;
      ccor[v * 2] = cs[k][0]; ccor[v * 2 + 1] = cs[k][1];
      cdat[v * 4] = c.r; cdat[v * 4 + 1] = c.a; cdat[v * 4 + 2] = c.h; cdat[v * 4 + 3] = c.speed;
      csz[v * 2] = c.w; csz[v * 2 + 1] = c.op;
      ccol[v * 3] = c.col.r; ccol[v * 3 + 1] = c.col.g; ccol[v * 3 + 2] = c.col.b;
    }
    cidx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.BufferAttribute(cpos, 3)); cg.setAttribute('aCorner', new THREE.BufferAttribute(ccor, 2));
  cg.setAttribute('aCloud', new THREE.BufferAttribute(cdat, 4)); cg.setAttribute('aSize', new THREE.BufferAttribute(csz, 2)); cg.setAttribute('aCol', new THREE.BufferAttribute(ccol, 3));
  cg.setIndex(cidx);
  const cloudU = { uMap: { value: cloudMap }, uA: { value: 0 }, uOff: { value: new THREE.Vector3() } };
  const clouds = new THREE.Mesh(cg, new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec2 aCorner; attribute vec4 aCloud; attribute vec2 aSize; attribute vec3 aCol; uniform float uA; uniform vec3 uOff;
      varying vec2 vUv; varying vec3 vCol; varying float vOp;
      void main(){
        float a = aCloud.y + uA * aCloud.w;
        vec3 c = vec3(cos(a) * aCloud.x + uOff.x, aCloud.z, sin(a) * aCloud.x + uOff.z);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = c + right * aCorner.x * aSize.x + up * aCorner.y * aSize.x * 0.42;
        vUv = aCorner + 0.5; vCol = aCol; vOp = aSize.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vCol; varying float vOp;
      void main(){ vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(t.rgb * vCol, t.a * vOp); }`,
  }));
  clouds.frustumCulled = false; clouds.name = 'clouds'; clouds.renderOrder = -1;
  scene.add(clouds);

  // Montanhas distantes (azul-arroxeado, névoa)
  scene.add(buildMountains());

  const zone = { f: 0 };
  const colPort = new THREE.Color('#c79a78'), colForest = new THREE.Color('#b9cfa0');
  const tmp = new THREE.Color();
  const hemiPort = new THREE.Color('#a8c2ff'), hemiForest = new THREE.Color('#c0e0c0');

  function setZone(f) { zone.f = f; }
  const mood = { k: 0, target: null, cur: null, fog: new THREE.Color(), hemi: new THREE.Color(), rim: new THREE.Color() };
  /** Ilha atual (chave de MOODS) ou null: o ar muda de cor/densidade suavemente. */
  function setMood(key) { mood.target = key ? MOODS[key] : null; if (mood.target) mood.cur = mood.target; }

  let shadowQuality = 2;
  const texel = (shadowExtent * 2) / shadowSize;

  function update(dt, focus, camera) {
    const f = zone.f;
    fog.density = lerp(0.0016, 0.0062, f);
    tmp.copy(colPort).lerp(colForest, f); fog.color.copy(tmp);
    hemi.color.copy(hemiPort).lerp(hemiForest, f);
    hemi.intensity = lerp(0.8, 0.95, f);
    sun.intensity = lerp(3.3, 3.0, f);
    rimColorUniform.value.set('#ffb27a').lerp(new THREE.Color('#b8d27a'), f * 0.6);
    mood.k += ((mood.target ? 1 : 0) - mood.k) * Math.min(1, dt * 1.2);
    if (mood.cur && mood.k > 0.002) {
      const m = mood.cur, k = mood.k;
      fog.color.lerp(mood.fog.set(m.fog), k); fog.density = lerp(fog.density, m.dens, k);
      hemi.color.lerp(mood.hemi.set(m.hemi), k); sun.intensity = lerp(sun.intensity, m.sun, k);
      rimColorUniform.value.lerp(mood.rim.set(m.rim), k * 0.7);
    }
    cloudU.uA.value += dt * 0.0006;
    if (camera) { cloudU.uOff.value.set(camera.position.x * 0.9, 0, camera.position.z * 0.9); halo.position.copy(camera.position).addScaledVector(sunDir, 2400); }
    if (focus) {
      // segue o jogador com snap ao texel para evitar tremulação
      const tx = Math.round(focus.x / texel) * texel, tz = Math.round(focus.z / texel) * texel, ty = Math.round(focus.y);
      sun.target.position.set(tx, ty, tz);
      sun.position.set(tx + sunDir.x * 140, ty + sunDir.y * 140, tz + sunDir.z * 140);
      sun.target.updateMatrixWorld();
    }
  }

  function setShadows(level) {
    shadowQuality = level;
    sun.castShadow = level > 0;
    const size = level >= 2 ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose(); sun.shadow.map = null;
    }
  }

  return { sky, sun, hemi, fill, sunDir, fog, halo, clouds, setZone, setMood, update, setShadows, get shadowQuality() { return shadowQuality; } };
}

/** Anel de montanhas pintadas ao longe */
export function buildMountains() {
  const angSeg = 220, rings = 7;
  const pos = [], col = [], idx = [];
  const cNear = new THREE.Color('#6d5a7c'), cFar = new THREE.Color('#b78aa0'), cSnow = new THREE.Color('#ffe2c6');
  for (let r = 0; r <= rings; r++) {
    const s = r / rings;
    for (let a = 0; a <= angSeg; a++) {
      const th = (a / angSeg) * Math.PI * 2;
      const baseR = 620 + (1 - s) * 160;
      const peak = (60 + fbm(Math.cos(th) * 2.2 + 5, Math.sin(th) * 2.2 + 5, 4, 8) * 210) * (0.55 + 0.45 * fbm(th * 3, 2, 3, 3));
      let h = peak * Math.pow(1 - s, 1.25) * (0.7 + 0.5 * fbm(th * 9 + r, r * 0.7, 3, 4));
      if (r === rings) h = -30;
      const rr = baseR + s * 160;
      pos.push(Math.cos(th) * rr, h - 8, Math.sin(th) * rr);
      const t = h / 220;
      const c = cNear.clone().lerp(cFar, 1 - t * 1.2 > 0 ? Math.min(1, 1 - t) : 0);
      if (t > 0.62) c.lerp(cSnow, (t - 0.62) * 3);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let r = 0; r < rings; r++) for (let a = 0; a < angSeg; a++) {
    const i = r * (angSeg + 1) + a, j = i + angSeg + 1;
    idx.push(i, j, i + 1, i + 1, j, j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}
