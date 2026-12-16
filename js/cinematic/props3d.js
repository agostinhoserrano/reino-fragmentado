// Quaternius static props (nature, props megakit, village) preloaded once; clones are synchronous.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js?v=d39fd54fb3';
import { rng } from './util.js?v=d39fd54fb3';

const BASE = new URL('../../assets/models/', import.meta.url).href;
const PACK = { n: 'quaternius-stylized-nature-megakit/', p: 'quaternius-fantasy-props-megakit/', v: 'quaternius-medieval-village-megakit/' };
const NAMES = { n: ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'Pine_1', 'Pine_2', 'Pine_3', 'TwistedTree_1', 'DeadTree_1', 'Bush_Common', 'Bush_Common_Flowers', 'Fern_1', 'Flower_3_Group', 'Flower_4_Group', 'Grass_Common_Tall', 'Grass_Wispy_Tall', 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Pebble_Round_1', 'Pebble_Square_2', 'Mushroom_Common', 'Clover_1', 'Plant_1_Big'],
  p: ['Barrel', 'Crate_Wooden', 'Stall_Empty', 'Stall_Cart_Empty', 'Anvil', 'Workbench', 'Bucket_Wooden_1', 'Chest_Wood', 'Bookcase_2', 'Chandelier', 'CandleStick_Triple', 'CandleStick_Stand', 'Banner_1', 'Banner_2', 'Table_Large', 'Chair_1', 'Stool', 'Bench', 'BookGroup_Medium_1', 'BookGroup_Small_2', 'Book_Stack_1', 'Scroll_1', 'Scroll_2', 'Chalice', 'Potion_1', 'Cauldron', 'Torch_Metal', 'Lantern_Wall', 'FarmCrate_Apple', 'FarmCrate_Carrot', 'Pot_1', 'Shelf_Arch', 'Cabinet', 'WeaponStand', 'Peg_Rack', 'Bag', 'Coin_Pile', 'Vase_2', 'Rope_1', 'Whetstone'],
  v: ['Prop_Wagon', 'Prop_WoodenFence_Single', 'Prop_Crate', 'Wall_Plaster_Door_Round', 'Floor_WoodDark', 'Floor_Brick', 'Floor_UnevenBrick'] };
const store = {}; const loader = new GLTFLoader();
export async function loadProps() {
  const jobs = []; for (const k in NAMES) for (const n of NAMES[k]) jobs.push(new Promise(res => loader.load(BASE + PACK[k] + n + '.glb', g => { store[n] = g.scene; res(); }, undefined, () => res())));
  await Promise.all(jobs);
}
export function prop(name, o = {}) {
  const src = store[name]; if (!src) return null; const g = src.clone(true); g.traverse(m => { if (m.isMesh) { m.castShadow = o.cast !== false; m.receiveShadow = true; } });
  const w = new THREE.Group(); w.add(g); if (o.s) w.scale.setScalar(o.s); if (o.p) w.position.set(...o.p); if (o.ry != null) w.rotation.y = o.ry; return w;
}
// scatter props on an annulus/rect. cfg: {names, n, r0, r1, sMin, sMax, avoid(x,z), seed}
export function scatter(parent, cfg) {
  const r = rng(cfg.seed || 1); let placed = 0, tries = 0; const out = [];
  while (placed < cfg.n && tries++ < cfg.n * 12) {
    const a = r() * Math.PI * 2, d = cfg.r0 + Math.sqrt(r()) * (cfg.r1 - cfg.r0); const x = (cfg.cx || 0) + Math.sin(a) * d, z = (cfg.cz || 0) + Math.cos(a) * d;
    if (cfg.avoid && cfg.avoid(x, z)) continue; const nm = cfg.names[(r() * cfg.names.length) | 0]; const s = (cfg.sMin || 1) + r() * ((cfg.sMax || 1) - (cfg.sMin || 1));
    const p = prop(nm, { s, ry: r() * 6.283, cast: cfg.cast }); if (!p) continue; p.position.set(x, cfg.y || 0, z); parent.add(p); out.push(p); placed++;
  }
  return out;
}
