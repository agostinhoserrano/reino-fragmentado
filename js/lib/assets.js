// Carregador de modelos GLB (CC0 Quaternius) com cache, clonagem de esqueletos e fallback para a versão procedural.
// Uso: const obj = await loadModel('assets/models/<pack>/<Arquivo>.glb'); // null se faltar o arquivo
//      const pivot = await instantiate(path, { height: 1.2, tint: '#ffd08a' }) ?? buildProceduralVersion();
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js?v=d39fd54fb3';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js?v=d39fd54fb3';

const loader = new GLTFLoader();
const cache = new Map();
export const MODEL_ROOT = 'assets/models/';
export const UAL1 = MODEL_ROOT + 'quaternius-universal-animation-library/UAL1_Standard.glb';
export const UAL2 = MODEL_ROOT + 'quaternius-universal-animation-library-2/UAL2_Standard.glb';
const BASE = MODEL_ROOT + 'quaternius-universal-base-characters/';
const OUT = MODEL_ROOT + 'quaternius-modular-outfits-fantasy/';

/** Carrega (com cache) um GLB. Retorna { scene, animations } ou null se falhar. */
export const dl = { loaded: new Map(), total: new Map(), onProgress: null };   // bytes baixados por arquivo (barra de carregamento em main.js)
export function loadModel(path) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(path, e => { dl.loaded.set(path, e.loaded); if (e.lengthComputable) dl.total.set(path, e.total); dl.onProgress?.(); }).then(g => g, () => null));
  return cache.get(path);
}
/** Existe o catálogo? (assets/models/catalog.json) */
export async function loadCatalog() { try { const r = await fetch(MODEL_ROOT + 'catalog.json?v=d39fd54fb3'); return r.ok ? await r.json() : []; } catch { return []; } }

/** Instancia um modelo estático (props, árvores, casas). opts: { height, scale, tint, castShadow, receiveShadow }. */
export async function instantiate(path, { height = 0, scale = 1, tint = null, castShadow = true, receiveShadow = true } = {}) {
  const g = await loadModel(path); if (!g) return null;
  const obj = SkeletonUtils.clone(g.scene);
  obj.traverse(o => {
    if (o.isMesh) {
      o.castShadow = castShadow; o.receiveShadow = receiveShadow;
      if (tint) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(tint)); }
      if (o.material?.map) o.material.map.anisotropy = 4;
    }
  });
  if (height) { const b = new THREE.Box3().setFromObject(obj); const h = b.max.y - b.min.y; if (h > 0) obj.scale.multiplyScalar(height / h); } else obj.scale.multiplyScalar(scale);
  return obj;
}

const CLIP_ALIAS = { idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', walk: 'Walk_Loop', walkFormal: 'Walk_Formal_Loop', run: 'Jog_Fwd_Loop', interact: 'Interact', torch: 'Idle_Torch_Loop', sit: 'Sitting_Idle_Loop', sitTalk: 'Sitting_Talking_Loop', spell: 'Spell_Simple_Idle_Loop', fold: 'Idle_FoldArms_Loop', lantern: 'Idle_Lantern_Loop', no: 'Idle_No_Loop', yes: 'Yes', carry: 'Walk_Carry_Loop' };

/**
 * Personagem GLB animado: corpo-base (com cabeça) + roupa modular recoberta no mesmo esqueleto + cabelo + clipes da UAL.
 * cfg: { sex:'Male'|'Female', outfit:'Peasant'|'Ranger', hair:'Hair_SimpleParted'|..., hairColor, skinTint, outfitTint, height }
 * Retorna { group, mixer, play(name), update(dt), head (osso), actions } ou null (use então buildCharacter procedural).
 */
export async function buildGLBCharacter(cfg = {}) {
  const sex = cfg.sex || 'Male';
  const baseG = await loadModel(BASE + 'Superhero_' + sex + '_FullBody.glb'); if (!baseG) return null;
  const ual = await loadModel(UAL1); const ual2 = await loadModel(UAL2);
  const root = SkeletonUtils.clone(baseG.scene);
  let skinned = null, skeleton = null;
  root.traverse(o => { if (o.isSkinnedMesh && !skinned) { skinned = o; skeleton = o.skeleton; } if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const parts = [];
  const attach = async (path, tint) => {
    const g = await loadModel(path); if (!g) return;
    const c = SkeletonUtils.clone(g.scene);
    c.traverse(o => { if (o.isSkinnedMesh) parts.push(o); });
    for (const m of parts.slice()) {
      if (m.userData._done) continue; m.userData._done = true;
      m.parent?.remove(m); m.bind(skeleton, m.bindMatrix); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      if (tint) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color(tint)); }
      skinned.parent.add(m);
    }
  };
  if (cfg.outfit) await attach(OUT + sex + '_' + cfg.outfit + '.glb', cfg.outfitTint);
  if (cfg.hair) await attach(BASE + 'hair/' + cfg.hair + '.glb', cfg.hairColor);
  if (cfg.skinTint) skinned.material = Object.assign(skinned.material.clone(), {}), skinned.material.color.multiply(new THREE.Color(cfg.skinTint));
  const group = new THREE.Group(); group.add(root);
  const b = new THREE.Box3().setFromObject(root); const h = b.max.y - b.min.y;
  if (cfg.height && h > 0) root.scale.multiplyScalar(cfg.height / h);
  const mixer = new THREE.AnimationMixer(root);
  const clips = new Map();
  for (const g of [ual, ual2]) g?.animations?.forEach(c => clips.set(c.name, c));
  const actions = {};
  let current = null;
  const play = (name, fade = 0.25) => {
    const clip = clips.get(CLIP_ALIAS[name] || name); if (!clip) return null;
    const a = actions[clip.name] ||= mixer.clipAction(clip);
    if (current === a) return a;
    a.reset().fadeIn(fade).play(); current?.fadeOut(fade); current = a; return a;
  };
  play('idle');
  let head = null; root.traverse(o => { if (o.isBone && /^head$/i.test(o.name)) head = o; });
  return { group, mixer, play, head, actions, clips, root, update: dt => mixer.update(dt) };
}
