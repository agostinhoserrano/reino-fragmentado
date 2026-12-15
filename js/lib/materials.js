// Materiais estilizados (tinta à mão + luz de contorno "rim" + vento por shader).
import * as THREE from 'three';
import * as TX from './textures.js?v=aed5dbba19';

export const timeUniform = { value: 0 };
export const rimColorUniform = { value: new THREE.Color('#ffb27a') };
export const windUniform = { value: 1 };

/**
 * Adiciona ao material: luz de contorno (cor do céu) e, opcionalmente, balanço de vento.
 * opts: { rim, rimPower, wind: 'foliage'|'grass'|'flag'|null, windAmp, windHeight }
 */
export function stylize(mat, { rim = 0.35, rimPower = 2.6, wind = null, windAmp = 0.12, windHeight = 0.25 } = {}) {
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uRimColor = rimColorUniform;
    shader.uniforms.uRim = { value: rim };
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uWindAmp = { value: windAmp };
    shader.uniforms.uWindH = { value: windHeight };
    shader.uniforms.uWind = windUniform;
    let vs = shader.vertexShader;
    vs = 'uniform float uTime; uniform float uWindAmp; uniform float uWindH; uniform float uWind;\n' + vs;
    if (wind === 'baked') {
      vs = 'attribute vec2 aWd;\n' + vs;
      vs = vs.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          float ph = aWd.y;
          float sw = pow(max(aWd.x, 0.0) * uWindH, 1.4);
          float gust = 0.6 + 0.4 * sin(uTime * 0.37 + ph * 0.2);
          float a = uWindAmp * uWind * gust;
          transformed.x += (sin(uTime * 1.3 + ph) + 0.4 * sin(uTime * 3.1 + ph * 2.0 + aWd.x)) * sw * a; transformed.z += cos(uTime * 1.1 + ph * 1.4) * sw * a * 0.7;
        }`);
    } else if (wind === 'foliage' || wind === 'grass') {
      vs = vs.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #else
            vec3 ip = vec3(0.0);
          #endif
          float ph = ip.x * 0.11 + ip.z * 0.13;
          float sw = pow(max(transformed.y, 0.0) * uWindH, 1.4);
          float gust = 0.6 + 0.4 * sin(uTime * 0.37 + ip.x * 0.02);
          float a = uWindAmp * uWind * gust;
          ${wind === 'grass'
            ? 'transformed.x += sin(uTime * 2.1 + ph * 1.7) * sw * a * 1.6; transformed.z += cos(uTime * 1.7 + ph * 1.3) * sw * a;'
            : 'transformed.x += (sin(uTime * 1.3 + ph) + 0.4 * sin(uTime * 3.1 + ph * 2.0 + position.y)) * sw * a; transformed.z += cos(uTime * 1.1 + ph * 1.4) * sw * a * 0.7;'}
        }`);
    } else if (wind === 'flag') {
      vs = vs.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          float k = clamp(position.x, 0.0, 6.0);
          float fw = uWindAmp * (0.3 + 0.7 * k);
          transformed.z += sin(position.x * 3.2 - uTime * 4.2 + position.y * 1.3) * fw;
          transformed.y += sin(position.x * 2.1 - uTime * 3.3) * fw * 0.25;
        }`);
    }
    shader.vertexShader = vs;
    if (rim > 0 && shader.fragmentShader.includes('#include <opaque_fragment>')) {
      shader.fragmentShader = 'uniform vec3 uRimColor; uniform float uRim; uniform float uRimPower;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        {
          vec3 vV = normalize(vViewPosition);
          float rimF = pow(1.0 - clamp(dot(normalize(normal), vV), 0.0, 1.0), uRimPower);
          outgoingLight += uRimColor * rimF * uRim;
        }
        #include <opaque_fragment>`);
    }
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + 'sty' + rim + rimPower + wind + windAmp + windHeight;
  return mat;
}

function std(map, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88, metalness: 0, envMapIntensity: 0.45, ...opts });
  return m;
}

let shared = null;
/** Conjunto compartilhado de materiais do mundo. */
export function worldMaterials() {
  if (shared) return shared;
  const m = {};
  m.ground = stylize(std(TX.groundTexture(), { roughness: 1 }), { rim: 0.0 });
  m.wall = stylize(std(TX.plasterTexture()), { rim: 0.35 });
  m.stone = stylize(std(TX.stoneTexture()), { rim: 0.32 });
  m.cobble = stylize(std(TX.cobbleTexture()), { rim: 0.12 });
  m.timber = stylize(std(TX.timberTexture()), { rim: 0.3 });
  m.planks = stylize(std(TX.planksTexture()), { rim: 0.28 });
  m.roof = stylize(std(TX.roofTexture(), { roughness: 0.78 }), { rim: 0.55, rimPower: 2.2 });
  m.bark = stylize(std(TX.barkTexture()), { rim: 0.3 });
  m.leaf = stylize(std(TX.leafTexture(), { roughness: 0.8 }), { rim: 0.6, rimPower: 2.0, wind: 'foliage', windAmp: 0.35, windHeight: 0.12 });
  m.leafBaked = stylize(std(TX.leafTexture(), { roughness: 0.8 }), { rim: 0.6, rimPower: 2.0, wind: 'baked', windAmp: 0.35, windHeight: 0.12 });
  m.leafStatic = stylize(std(TX.leafTexture(), { roughness: 0.8 }), { rim: 0.6, rimPower: 2.0 });
  m.cloth = stylize(std(TX.clothTexture(), { side: THREE.DoubleSide }), { rim: 0.35 });
  m.plain = stylize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.45 }), { rim: 0.35 });
  m.metal = stylize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.65, envMapIntensity: 1.0 }), { rim: 0.2 });
  m.grass = stylize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.3 }), { rim: 0.5, rimPower: 1.6, wind: 'grass', windAmp: 0.35, windHeight: 0.7 });
  m.fern = stylize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3 }), { rim: 0.5, wind: 'foliage', windAmp: 0.3, windHeight: 0.6 });
  // vidro/luz: emissivo HDR (vira bloom)
  m.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
  m.glowSide = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  shared = m;
  return m;
}

export function disposeSharedMaterials() { shared = null; }
