// Personagens estilizados de baixo polígono (cabeça grande, proporções "WoW"), animados por código.
import * as THREE from 'three';
import * as TX from './textures.js?v=d39fd54fb3';
import { stylize } from './materials.js?v=d39fd54fb3';
import { clamp, lerp } from './noise.js?v=d39fd54fb3';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js?v=d39fd54fb3';

const mats = new Map();
function mat(color, { map = null, rough = 0.85, metal = 0, rim = 0.55, side = THREE.FrontSide, emissive = null } = {}) {
  const key = [color, map?.uuid, rough, metal, rim, side, emissive].join('|');
  if (mats.has(key)) return mats.get(key);
  const m = stylize(new THREE.MeshStandardMaterial({ color, map, roughness: rough, metalness: metal, side, envMapIntensity: 0.5, emissive: emissive || 0x000000, emissiveIntensity: emissive ? 1 : 0 }), { rim });
  mats.set(key, m);
  return m;
}
/** Funde as malhas rígidas de cada grupo (mesmo material) numa só: menos draw calls por personagem. */
function mergeRigid(root, keep) {
  const groups = []; root.traverse(o => { if (o.isGroup && !o.userData.noMerge) groups.push(o); });
  for (const g of groups) {
    const by = new Map();
    for (const ch of g.children.slice()) {
      if (!ch.isMesh || keep.has(ch) || Array.isArray(ch.material)) continue;
      if (!ch.visible) { g.remove(ch); continue; }
      ch.updateMatrix();
      const geo = ch.geometry.clone(); geo.applyMatrix4(ch.matrix);
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
      const k = ch.material.uuid; if (!by.has(k)) by.set(k, { m: ch.material, geos: [], src: [] });
      by.get(k).geos.push(geo); by.get(k).src.push(ch);
    }
    for (const { m, geos, src } of by.values()) {
      if (geos.length < 2) { geos.forEach(x => x.dispose()); continue; }
      const anyIdx = geos.some(x => x.index), allIdx = geos.every(x => x.index);
      const arr = anyIdx && !allIdx ? geos.map(x => x.index ? x.toNonIndexed() : x) : geos;
      const merged = mergeGeometries(arr); if (!merged) continue;
      src.forEach(c => g.remove(c));
      const mm = new THREE.Mesh(merged, m); mm.castShadow = true; mm.receiveShadow = true; g.add(mm);
    }
  }
}
const mesh = (geo, material, { cast = true } = {}) => { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = true; return m; };

/**
 * cfg: { skin, eye, hairStyle:'short|long|bun|bald|braids|ponytail|none', hair, top, bottom, boots, cloak, apron, belt,
 *        hat:'none|cap|wide|chef|hood|scarf|fisher|crown|wizard', hatColor, beard:'none|short|long', beardColor, robe:bool,
 *        prop:'none|staff|scroll|satchel|rod|bow|crystal|lantern|bread|map|basket|hammer', propColor, scale, bulk, wrinkles, glasses, sleeve }
 */
export function buildCharacter(cfg = {}) {
  const c = {
    skin: '#e8b88d', eye: '#3b2a1d', hairStyle: 'short', hair: '#5a3a22', top: '#6b8f5a', bottom: '#5b4636', boots: '#3a2a20', cloak: null,
    apron: null, belt: '#3b2a1b', hat: 'none', hatColor: '#7a4f2e', beard: 'none', beardColor: '#5a3a22', robe: false, prop: 'none', propColor: '#8a6a3a',
    scale: 0.92, bulk: 1, wrinkles: false, glasses: false, sleeve: null, ...cfg,
  };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const clothMap = TX.clothTexture();
  const skinM = mat(c.skin, { rim: 0.5 });
  const topM = mat(c.top, { map: clothMap });
  const bottomM = mat(c.bottom, { map: clothMap });
  const bootM = mat(c.boots, { rim: 0.3 });
  const bw = c.bulk;

  // pernas
  const hipY = 0.8;
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.12 * bw, hipY, 0);
    const thigh = mesh(new THREE.CylinderGeometry(0.115 * bw, 0.095 * bw, 0.72, 8), bottomM); thigh.position.y = -0.34;
    const boot = mesh(new THREE.BoxGeometry(0.17 * bw, 0.16, 0.3), bootM); boot.position.set(0, -0.72, 0.05);
    const cuff = mesh(new THREE.CylinderGeometry(0.115 * bw, 0.11 * bw, 0.2, 8), bootM); cuff.position.y = -0.6;
    leg.add(thigh, boot, cuff); body.add(leg); legs.push(leg);
    if (c.robe) thigh.visible = false;
  }
  if (c.robe) {
    const skirt = mesh(new THREE.CylinderGeometry(0.27 * bw, 0.46 * bw, 0.9, 14, 1, true), mat(c.robeColor || c.top, { map: clothMap, side: THREE.DoubleSide }));
    skirt.position.y = 0.52; body.add(skirt);
    const hem = mesh(new THREE.TorusGeometry(0.46 * bw, 0.025, 5, 20).rotateX(Math.PI / 2), mat(c.trim || '#e0b552', { rim: 0.2 })); hem.position.y = 0.08; body.add(hem);
  }
  // tronco
  const torso = new THREE.Group(); torso.position.y = hipY; body.add(torso);
  const chest = mesh(new THREE.CylinderGeometry(0.255 * bw, 0.215 * bw, 0.66, 12), topM); chest.scale.set(1.12, 1, 0.82); chest.position.y = 0.33; torso.add(chest);
  const belt = mesh(new THREE.CylinderGeometry(0.225 * bw, 0.225 * bw, 0.09, 12), mat(c.belt, { rim: 0.2 })); belt.scale.set(1.12, 1, 0.82); belt.position.y = 0.04; torso.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.07, 0.07, 0.03), mat('#e2b04a', { metal: 0.7, rough: 0.3, rim: 0.1 })); buckle.position.set(0, 0.04, 0.2 * bw); torso.add(buckle);
  if (c.apron) {
    const ap = mesh(new THREE.BoxGeometry(0.36 * bw, 0.56, 0.04), mat(c.apron, { map: clothMap })); ap.position.set(0, 0.0, 0.205 * bw); ap.rotation.x = -0.02; torso.add(ap);
    const bib = mesh(new THREE.BoxGeometry(0.24 * bw, 0.3, 0.04), mat(c.apron, { map: clothMap })); bib.position.set(0, 0.46, 0.2 * bw); torso.add(bib);
  }
  let cloak = null;
  if (c.cloak) {
    cloak = new THREE.Group(); cloak.position.set(0, 0.64, -0.12); torso.add(cloak);
    const cm = mat(c.cloak, { map: clothMap, side: THREE.DoubleSide, rim: 0.65 });
    const back = mesh(new THREE.CylinderGeometry(0.27 * bw, 0.46 * bw, 1.18, 14, 1, true, Math.PI * 0.42, Math.PI * 1.16), cm);
    back.position.set(0, -0.52, 0.0); back.rotation.y = 0;
    cloak.add(back);
    const col = mesh(new THREE.TorusGeometry(0.2 * bw, 0.06, 6, 14, Math.PI * 1.25).rotateX(Math.PI / 2), cm); col.position.set(0, 0.0, 0.12); col.rotation.y = Math.PI * 0.88;
    cloak.add(col);
  }
  if (c.prop === 'satchel') {
    const bag = mesh(new THREE.BoxGeometry(0.3, 0.26, 0.12), mat('#9a6b3a', { rim: 0.3 })); bag.position.set(-0.3 * bw, 0.1, 0.0); bag.rotation.z = 0.1; torso.add(bag);
    const strap = mesh(new THREE.BoxGeometry(0.05, 0.9, 0.04), mat('#5a3a22', { rim: 0.2 })); strap.position.set(0, 0.34, 0.19 * bw); strap.rotation.z = -0.62; torso.add(strap);
  }
  // ombros e braços
  const arms = [];
  const sleeveM = mat(c.sleeve || c.top, { map: clothMap });
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.33 * bw, 0.58, 0);
    const shoulder = mesh(new THREE.SphereGeometry(0.115 * bw, 8, 6), sleeveM); arm.add(shoulder);
    const upper = mesh(new THREE.CylinderGeometry(0.085 * bw, 0.075 * bw, 0.62, 8), sleeveM); upper.position.y = -0.3; arm.add(upper);
    const hand = mesh(new THREE.SphereGeometry(0.075, 8, 6), skinM); hand.position.y = -0.66; arm.add(hand);
    torso.add(arm); arms.push(arm);
  }
  // pescoço e cabeça
  const neck = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 8), skinM); neck.position.y = 0.72; torso.add(neck);
  const headGroup = new THREE.Group(); headGroup.position.y = 0.97; torso.add(headGroup);
  const faceTex = TX.faceTexture({ skin: c.skin, eye: c.eye, wrinkles: c.wrinkles, glasses: c.glasses });
  const headM = stylize(new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.75, envMapIntensity: 0.4 }), { rim: 0.4 });
  const head = mesh(new THREE.SphereGeometry(0.27, 24, 18), headM); head.scale.set(1, 1.05, 1.0); headGroup.add(head);
  const nose = mesh(new THREE.SphereGeometry(0.035, 6, 5), skinM); nose.position.set(0, -0.03, 0.265); nose.scale.set(1, 1.1, 1.1); headGroup.add(nose);
  for (const s of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(0.05, 6, 5), skinM); ear.position.set(s * 0.265, 0, 0); ear.scale.set(0.5, 1, 0.8); headGroup.add(ear); }
  // ---- boca e pálpebras articuláveis (voz + piscar) ----
  const basic = col => new THREE.MeshBasicMaterial({ color: col });
  const mouthG = new THREE.Group(); mouthG.position.set(0, -0.133, 0.2455); mouthG.rotation.x = 0.49; mouthG.visible = false; headGroup.add(mouthG);
  const ell = (col, sx, sy, x, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), basic(col)); m.scale.set(sx, sy, 1); m.position.set(x, y, z); mouthG.add(m); return m; };
  ell('#a8473c', 1.16, 1.22, 0, 0, 0);            // lábios
  ell('#33100f', 1, 1, 0, 0, 0.0008);             // interior
  ell('#fff4de', 0.74, 0.24, 0, 0.36, 0.0016);    // dentes de cima
  ell('#d4705f', 0.56, 0.36, 0, -0.28, 0.0016);   // língua
  const lids = [];
  for (const s of [-1, 1]) {
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.047, 16), skinM); lid.position.set(s * 0.088, 0.018, 0.2585); lid.rotation.y = s * 0.33; lid.scale.set(1, 0.9, 1); lid.visible = false; headGroup.add(lid); lids.push(lid);
  }

  const hairM = mat(c.hair, { rim: 0.6 });
  const addHair = () => {
    const hs = c.hairStyle;
    if (hs === 'bald' || hs === 'none') return;
    const cap = mesh(new THREE.SphereGeometry(0.285, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM); cap.position.set(0, 0.015, -0.01); cap.rotation.x = -0.08; headGroup.add(cap);
    const rear = mesh(new THREE.SphereGeometry(0.283, 20, 14, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI * 0.75), hairM); rear.position.set(0, 0.0, -0.01); headGroup.add(rear);
    const fringe = mesh(new THREE.SphereGeometry(0.285, 16, 8, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.3, Math.PI * 0.13), hairM); fringe.position.set(0, 0.02, 0.0); headGroup.add(fringe);
    if (hs === 'long' || hs === 'braids') {
      const back = mesh(new THREE.CylinderGeometry(0.25, 0.17, 0.62, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9), hairM.clone()); back.material.side = THREE.DoubleSide;
      back.position.set(0, -0.3, -0.07); headGroup.add(back);
      if (hs === 'braids') for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const b = mesh(new THREE.SphereGeometry(0.055 - i * 0.004, 6, 5), hairM); b.position.set(s * 0.21, -0.2 - i * 0.1, 0.12); headGroup.add(b); } }
    }
    if (hs === 'bun') { const bun = mesh(new THREE.SphereGeometry(0.1, 10, 8), hairM); bun.position.set(0, 0.27, -0.12); headGroup.add(bun); }
    if (hs === 'ponytail') { const t = mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.4, 7), hairM); t.position.set(0, -0.05, -0.31); t.rotation.x = -0.4; headGroup.add(t); }
  };
  addHair();

  const hatM = mat(c.hatColor, { map: clothMap, rim: 0.5 });
  if (c.hat === 'cap') {
    const cap = mesh(new THREE.SphereGeometry(0.295, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), hatM); cap.position.y = 0.025; headGroup.add(cap);
    const brim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14, 1, false, -Math.PI / 2, Math.PI), hatM); brim.position.set(0, 0.08, 0.2); brim.scale.set(1.2, 1, 1.2); headGroup.add(brim);
  } else if (c.hat === 'wide' || c.hat === 'fisher') {
    const brim = mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 20), hatM); brim.position.y = 0.12; headGroup.add(brim);
    const crown = mesh(new THREE.CylinderGeometry(0.2, 0.27, c.hat === 'fisher' ? 0.2 : 0.3, 14), hatM); crown.position.y = 0.26; headGroup.add(crown);
    const band = mesh(new THREE.CylinderGeometry(0.272, 0.272, 0.05, 14), mat('#e2b04a', { rim: 0.2 })); band.position.y = 0.17; headGroup.add(band);
    if (c.hat === 'wide') { const f = mesh(new THREE.ConeGeometry(0.04, 0.3, 4), mat('#e8e0c8')); f.position.set(0.22, 0.34, 0); f.rotation.z = -0.9; headGroup.add(f); }
  } else if (c.hat === 'chef') {
    const base = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 14), mat('#f6f1e4', { map: clothMap })); base.position.y = 0.2; headGroup.add(base);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; const p = mesh(new THREE.SphereGeometry(0.15, 8, 6), mat('#f9f5ea', { map: clothMap })); p.position.set(Math.cos(a) * 0.12, 0.42 + (i % 2) * 0.03, Math.sin(a) * 0.12); headGroup.add(p); }
    const top = mesh(new THREE.SphereGeometry(0.2, 10, 8), mat('#fffaf0', { map: clothMap })); top.position.y = 0.48; headGroup.add(top);
  } else if (c.hat === 'hood') {
    const hood = mesh(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.72), mat(c.hatColor, { map: clothMap, side: THREE.DoubleSide, rim: 0.6 })); hood.position.set(0, 0.0, -0.04); hood.scale.set(1, 1.0, 1.05); headGroup.add(hood);
    const peak = mesh(new THREE.ConeGeometry(0.2, 0.3, 8), mat(c.hatColor, { map: clothMap })); peak.position.set(0, 0.15, -0.28); peak.rotation.x = -1.8; headGroup.add(peak);
  } else if (c.hat === 'scarf') {
    const sc = mesh(new THREE.SphereGeometry(0.29, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hatM); sc.position.y = 0.02; headGroup.add(sc);
    const knot = mesh(new THREE.SphereGeometry(0.08, 6, 5), hatM); knot.position.set(0, 0.1, -0.29); headGroup.add(knot);
    const tail = mesh(new THREE.BoxGeometry(0.1, 0.25, 0.03), hatM); tail.position.set(0.04, -0.03, -0.31); tail.rotation.z = 0.3; headGroup.add(tail);
  } else if (c.hat === 'crown') {
    const cr = mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.17, 8), mat('#e2b04a', { metal: 0.8, rough: 0.25, rim: 0.2 })); cr.position.y = 0.3; headGroup.add(cr);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const t = mesh(new THREE.ConeGeometry(0.04, 0.12, 4), mat('#e2b04a', { metal: 0.8, rough: 0.25, rim: 0.2 })); t.position.set(Math.cos(a) * 0.19, 0.43, Math.sin(a) * 0.19); headGroup.add(t); }
  } else if (c.hat === 'wizard') {
    const brim = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 18), hatM); brim.position.y = 0.14; headGroup.add(brim);
    const cone = mesh(new THREE.ConeGeometry(0.24, 0.62, 12), hatM); cone.position.set(0, 0.46, 0); cone.rotation.z = 0.12; headGroup.add(cone);
  }
  if (c.beard !== 'none') {
    const bm = mat(c.beardColor, { rim: 0.55 });
    const b = mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.4), bm); b.scale.set(1.05, c.beard === 'long' ? 2.4 : 1.3, 1.0); b.position.set(0, -0.08, 0.075); headGroup.add(b);
    const mus = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 6), bm); mus.rotation.z = Math.PI / 2; mus.position.set(0, -0.1, 0.255); headGroup.add(mus);
  }

  // adereços
  const handR = arms[1], handL = arms[0];
  let propObj = null, crystalGlow = null;
  const mkProp = () => {
    const g = new THREE.Group();
    switch (c.prop) {
      case 'staff': {
        const s = mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.9, 6), mat('#6b4a2e')); s.position.y = 0.15; g.add(s);
        const orb = mesh(new THREE.IcosahedronGeometry(0.1, 1), mat('#9fe3ff', { emissive: '#4fb7ff', rim: 0 })); orb.position.y = 1.12; g.add(orb);
        crystalGlow = orb; break;
      }
      case 'rod': { const s = mesh(new THREE.CylinderGeometry(0.012, 0.025, 2.4, 5), mat('#8a6a3a')); s.position.set(0, 0.5, 0.5); s.rotation.x = 0.9; g.add(s); break; }
      case 'scroll': { const s = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 10), mat('#efe0b8', { map: TX.clothTexture() })); s.rotation.z = Math.PI / 2; s.position.set(0, 0.0, 0.06); g.add(s); break; }
      case 'map': { const s = mesh(new THREE.BoxGeometry(0.4, 0.02, 0.32), mat('#e9d6a9')); s.position.set(0, 0, 0.12); s.rotation.x = -0.4; g.add(s); break; }
      case 'bow': { const s = mesh(new THREE.TorusGeometry(0.5, 0.025, 5, 16, Math.PI), mat('#6b4a2e')); s.rotation.set(0, 0, Math.PI / 2); s.position.set(0.0, 0.05, 0); g.add(s); break; }
      case 'crystal': { const s = mesh(new THREE.OctahedronGeometry(0.1, 0), mat('#b69cff', { emissive: '#8a5cff', rim: 0 })); s.scale.set(0.7, 1.4, 0.7); s.position.set(0, 0.17, 0.05); g.add(s); crystalGlow = s; break; }
      case 'lantern': { const l = mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), mat('#ffcc66', { emissive: '#ff9a2a', rim: 0 })); l.position.y = -0.1; g.add(l); break; }
      case 'bread': { const b = mesh(new THREE.SphereGeometry(0.12, 8, 6), mat('#d89a50')); b.scale.set(1.6, 0.8, 0.9); b.position.set(0, 0.05, 0.08); g.add(b); break; }
      case 'basket': { const b = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.18, 9, 1, true), mat('#9a6b3a', { side: THREE.DoubleSide })); b.position.set(0, -0.05, 0.14); g.add(b); for (let i = 0; i < 4; i++) { const o = mesh(new THREE.IcosahedronGeometry(0.07, 1), mat('#ff9422')); o.position.set((i % 2 - 0.5) * 0.12, 0.05, 0.14 + (i < 2 ? -0.05 : 0.07)); g.add(o); } break; }
      case 'hammer': { const s = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 5), mat('#6b4a2e')); s.position.y = 0.05; const h = mesh(new THREE.BoxGeometry(0.22, 0.12, 0.12), mat('#8a8a8a', { metal: 0.7, rough: 0.4 })); h.position.y = 0.3; g.add(s, h); break; }
    }
    return g;
  };
  if (['staff', 'rod', 'bow', 'hammer', 'lantern'].includes(c.prop)) { propObj = mkProp(); propObj.position.set(0, -0.66, 0.02); handR.add(propObj); }
  else if (['scroll', 'map', 'crystal', 'bread', 'basket'].includes(c.prop)) { propObj = mkProp(); propObj.position.set(0, -0.66, 0.1); handL.add(propObj); }

  mouthG.userData.noMerge = true;
  mergeRigid(root, new Set([...lids, crystalGlow].filter(Boolean)));
  root.scale.setScalar(c.scale);
  root.userData.height = 2.0 * c.scale;

  // estado de animação
  const st = { walk: 0, phase: Math.random() * 6, talk: 0, yawHead: 0, pitchHead: 0, wave: 0, rest: 0, mouth: 0, amp: 0, blink: 0, blinkIn: 1 + Math.random() * 3, nod: 0, nodV: 0, tilt: 0 };
  const lookTmp = new THREE.Vector3();
  function update(time, dt, { walking = 0, look = null, gesture = 0, speech = null } = {}) {
    st.walk = lerp(st.walk, walking, clamp(dt * 8, 0, 1));
    st.phase += dt * (3.5 + walking * 6.5) * (walking > 0.05 ? 1 : 0.0) * 1.0;
    const sw = Math.sin(st.phase) * st.walk;
    legs[0].rotation.x = sw * 0.75; legs[1].rotation.x = -sw * 0.75;
    arms[0].rotation.x = -sw * 0.6 + (c.prop === 'crystal' || c.prop === 'scroll' || c.prop === 'map' ? -0.5 : 0);
    arms[1].rotation.x = sw * 0.6;
    arms[0].rotation.z = -0.05; arms[1].rotation.z = 0.05;
    if (c.prop === 'rod') { arms[1].rotation.x = -0.9; arms[0].rotation.x = -0.5; }
    if (c.prop === 'staff' || c.prop === 'bow') arms[1].rotation.x = -0.08;
    if (c.prop === 'basket' || c.prop === 'bread') arms[0].rotation.x = -0.9;
    // respiração e balanço
    const breathe = Math.sin(time * 1.7 + st.phase * 0.0 + root.id) * 0.012;
    torso.scale.set(1 + breathe * 0.5, 1 + breathe, 1 + breathe * 0.5);
    torso.rotation.z = Math.sin(time * 0.9 + root.id) * 0.012 + sw * 0.04;
    torso.position.y = hipY + Math.abs(Math.cos(st.phase)) * 0.035 * st.walk;
    // gesto de conversa
    const spAmp = speech ? speech.amp : 0;
    st.amp = lerp(st.amp, spAmp, clamp(dt * 7, 0, 1));
    if (gesture > 0) {
      st.talk = lerp(st.talk, 1, clamp(dt * 6, 0, 1));
      const g = 0.35 + st.amp * 1.4;
      arms[1].rotation.x = -0.75 - g * 0.35 + Math.sin(time * 3.1) * 0.2 * g; arms[1].rotation.z = 0.3 + Math.sin(time * 2.3) * 0.14 * g + st.amp * 0.2;
      if (c.prop === 'staff' || c.prop === 'bow' || c.prop === 'rod') arms[0].rotation.x = -0.6 + Math.sin(time * 2.7) * 0.2 * g;
      else if (!['crystal', 'scroll', 'map', 'basket', 'bread'].includes(c.prop)) { arms[0].rotation.x = -0.2 - g * 0.35 + Math.sin(time * 2.1 + 1.3) * 0.16 * g; arms[0].rotation.z = -0.22 - st.amp * 0.2; }
    } else st.talk = lerp(st.talk, 0, clamp(dt * 6, 0, 1));
    // boca: abertura pela amplitude, largura pelo centroide espectral
    const open = speech ? clamp(speech.amp * 1.7, 0, 1) : 0;
    st.mouth = lerp(st.mouth, open, clamp(dt * 22, 0, 1));
    mouthG.visible = st.mouth > 0.07;
    if (mouthG.visible) { const sh = speech ? speech.shape : 0.5; mouthG.scale.set(0.05 + 0.032 * sh + st.mouth * 0.008, 0.012 + 0.086 * st.mouth, 1); }
    // piscar
    st.blinkIn -= dt;
    if (st.blinkIn <= 0) { st.blink = 0.13; st.blinkIn = 2.2 + Math.random() * 3.6; if (Math.random() < 0.2) st.blinkIn = 0.28; }
    if (st.blink > 0) st.blink -= dt;
    const closed = st.blink > 0 || (speech && speech.squint);
    lids[0].visible = lids[1].visible = Boolean(closed);
    // aceno de cabeça nos picos de ênfase
    if (speech && speech.emph) st.nodV = 2.2;
    st.nodV += (-st.nod * 70 - st.nodV * 9) * dt; st.nod += st.nodV * dt;
    st.tilt = lerp(st.tilt, speech && speech.question ? 1 : 0, clamp(dt * 4, 0, 1));
    if (c.prop === 'crystal' && crystalGlow) crystalGlow.rotation.y = time * 1.2;
    if (c.prop === 'staff' && crystalGlow) crystalGlow.scale.setScalar(1 + Math.sin(time * 3) * 0.1);
    if (cloak) cloak.rotation.x = 0.05 + st.walk * 0.25 + Math.sin(time * 1.5 + root.id) * 0.02;
    // cabeça olhando para o alvo (em espaço do mundo)
    let ty = 0, tp = 0;
    if (look) {
      headGroup.parent.updateWorldMatrix(true, false);
      lookTmp.copy(look); torso.worldToLocal(lookTmp);
      lookTmp.sub(headGroup.position);
      ty = clamp(Math.atan2(lookTmp.x, lookTmp.z), -1.1, 1.1);
      tp = clamp(-Math.atan2(lookTmp.y, Math.hypot(lookTmp.x, lookTmp.z)), -0.5, 0.5);
    }
    st.yawHead = lerp(st.yawHead, ty, clamp(dt * 5, 0, 1)); st.pitchHead = lerp(st.pitchHead, tp, clamp(dt * 5, 0, 1));
    headGroup.rotation.set(st.pitchHead + Math.sin(time * 1.3 + root.id) * 0.015 + st.nod * 0.22 - st.tilt * 0.07, st.yawHead, st.tilt * 0.06);
  }
  return { group: root, head: headGroup, torso, legs, arms, update, config: c, crystal: crystalGlow };
}

/** Paletas dos personagens do jogo (nomes do original) */
export const CHARACTER_PRESETS = {
  rui: { skin: '#d79c72', hairStyle: 'short', hair: '#c9c6bc', top: '#3f6f8f', bottom: '#5a4a3a', boots: '#2e241c', hat: 'fisher', hatColor: '#c7a86b', beard: 'short', beardColor: '#cfcabb', prop: 'rod', bulk: 1.12, wrinkles: true, apron: null, scale: 0.94 },
  luzia: { skin: '#e6b48c', hairStyle: 'bun', hair: '#4a2c1a', top: '#d9733a', bottom: '#6a3b2a', hat: 'scarf', hatColor: '#c93d4a', apron: '#f2e6c8', prop: 'basket', bulk: 1.0, scale: 0.9, robe: false },
  teo: { skin: '#cf9266', hairStyle: 'short', hair: '#2e1d12', top: '#3f8f6a', bottom: '#4b3a2a', hat: 'cap', hatColor: '#c8402f', prop: 'satchel', bulk: 0.9, scale: 0.88 },
  bia: { skin: '#f0c19a', hairStyle: 'braids', hair: '#9a4a24', top: '#c25a8a', bottom: '#5d4a6a', apron: '#f4ecd8', prop: 'bread', bulk: 0.95, scale: 0.86 },
  rosa: { skin: '#e0ad84', hairStyle: 'bun', hair: '#c9c6c0', top: '#7b5aa8', bottom: '#4a3a5a', hat: 'scarf', hatColor: '#d9b04a', prop: 'none', bulk: 1.15, wrinkles: true, scale: 0.88, cloak: '#8a6bb8' },
  lia: { skin: '#d9a47a', hairStyle: 'ponytail', hair: '#2b1a14', top: '#2f6f7a', bottom: '#4a3a2a', cloak: '#c9822e', prop: 'map', sleeve: '#2f6f7a', bulk: 0.92, scale: 0.9, glasses: false },
  aldren: { skin: '#d9a47a', hairStyle: 'short', hair: '#b9b4a8', top: '#566b3a', bottom: '#4a3a28', cloak: '#6b4a2b', hat: 'none', beard: 'short', beardColor: '#bcb7ab', prop: 'staff', bulk: 1.05, scale: 0.97, wrinkles: true },
  ines: { skin: '#cf9266', hairStyle: 'long', hair: '#1f1410', top: '#c4452d', bottom: '#2f4f7a', hat: 'wide', hatColor: '#e0b552', apron: '#f2e6c8', prop: 'scroll', bulk: 1.05, scale: 0.92 },
  tome: { skin: '#e6b48c', hairStyle: 'none', hair: '#4a2c1a', top: '#f2ead6', bottom: '#6a5a4a', hat: 'chef', apron: '#f6f1e4', beard: 'short', beardColor: '#6a4a2a', prop: 'bread', bulk: 1.32, scale: 0.94 },
  mira: { skin: '#e8b88d', hairStyle: 'long', hair: '#3b2a5a', top: '#7a56c4', bottom: '#4a3a7a', cloak: '#5a3a9a', robe: true, trim: '#e0b552', prop: 'crystal', bulk: 0.95, scale: 0.9, hat: 'none' },
  nara: { skin: '#c98a62', hairStyle: 'braids', hair: '#1f1a14', top: '#4e7a3a', bottom: '#5a4a2a', cloak: '#3f6a2a', hat: 'hood', hatColor: '#3f6a2a', prop: 'bow', bulk: 0.95, scale: 0.92 },
  rei: { skin: '#e0ad84', hairStyle: 'short', hair: '#d8d4c8', top: '#a8272f', bottom: '#4a2a2a', cloak: '#7a1f2a', hat: 'crown', beard: 'long', beardColor: '#d8d4c8', prop: 'none', bulk: 1.25, scale: 0.95, wrinkles: true },
  selena: { skin: '#e8b88d', hairStyle: 'long', hair: '#1c1230', top: '#6a3fb0', bottom: '#3a2a6a', cloak: '#4a2a8a', robe: true, trim: '#e0b552', prop: 'staff', bulk: 0.92, scale: 0.92 },
  aldrenViajante: { skin: '#d9a47a', hairStyle: 'short', hair: '#6a4a2a', top: '#566b3a', bottom: '#4a3a28', cloak: '#6b4a2b', prop: 'satchel', beard: 'short', bulk: 1.0, scale: 0.95 },
  // Aldeia dos Curandeiros (sem arte do Lucas: figurinos criados a partir da descrição dos dados)
  borin: { skin: '#e3b08c', hairStyle: 'braids', hair: '#a8441a', top: '#74382a', bottom: '#4a3426', boots: '#2e2018', apron: '#6a4a2a', beard: 'long', beardColor: '#a8441a', prop: 'hammer', bulk: 1.38, scale: 0.78 },
  aprendiz: { skin: '#e8b890', hairStyle: 'short', hair: '#7a3a1a', top: '#8a5a3a', bottom: '#4a3a2a', boots: '#2e2018', apron: '#5a3a22', prop: 'hammer', bulk: 1.22, scale: 0.74 },
  ferreiros: { skin: '#d9a47a', hairStyle: 'none', hair: '#2a2024', top: '#5a4a5a', bottom: '#3a3238', boots: '#241c1c', apron: '#3a2a22', beard: 'long', beardColor: '#4a3a30', prop: 'scroll', bulk: 1.34, scale: 0.8 },
  ferreiro2: { skin: '#c99874', hairStyle: 'braids', hair: '#5a2a1a', top: '#6a4a4a', bottom: '#3a3238', boots: '#241c1c', apron: '#3a2a22', beard: 'short', beardColor: '#5a2a1a', prop: 'hammer', bulk: 1.3, scale: 0.78 },
  responsavel: { skin: '#cf9266', hairStyle: 'bun', hair: '#4a2c1a', top: '#6f8f58', bottom: '#5a4a32', apron: '#efe4c0', hat: 'scarf', hatColor: '#d9c88a', prop: 'basket', bulk: 1.12, scale: 0.9 },
  trabalhador: { skin: '#d9a47a', hairStyle: 'short', hair: '#3a2a1a', top: '#b49868', bottom: '#4a3a28', hat: 'cap', hatColor: '#8a6a3a', prop: 'scroll', bulk: 1.05, scale: 0.93 },
  // Floresta (sem arte do Lucas): roupa de viajante, capa de viagem e bolsa de mensageiro com um mapa em oitavos
  mensageiro: { skin: '#d4a07a', hairStyle: 'short', hair: '#4a2c1a', top: '#7a6a44', bottom: '#4a3a28', boots: '#3a2a1e', cloak: '#5d6b33', hat: 'cap', hatColor: '#6a5a34', prop: 'satchel', bulk: 0.98, scale: 0.92 },
  curandeira: { skin: '#e0ad84', hairStyle: 'long', hair: '#8a4a24', top: '#efe6c8', bottom: '#6f8f58', robe: true, trim: '#6f8f58', hat: 'scarf', hatColor: '#8bbf6a', prop: 'basket', bulk: 0.98, scale: 0.88 },
  // Colinas, Fortaleza e Castelo (artes do Lucas para Cael, Selena e o rei; os demais seguem a descrição dos dados)
  cael: { skin: '#d9a47a', hairStyle: 'short', hair: '#2a1a12', top: '#2f4a38', bottom: '#4a3a28', boots: '#3a2a1e', cloak: '#b08a3a', hat: 'hood', hatColor: '#b08a3a', prop: 'bow', bulk: 0.95, scale: 0.92 },
  patrulheiro: { skin: '#d4a07a', hairStyle: 'short', hair: '#3a2a1e', top: '#3f5a3a', bottom: '#4a3a28', boots: '#3a2a1e', cloak: '#b08a3a', prop: 'none', bulk: 1.0, scale: 0.92 },
  aldrenCastelo: { skin: '#d9a47a', hairStyle: 'short', hair: '#b9b4a8', top: '#4a5a78', bottom: '#3d4a66', cloak: '#4a5a78', hat: 'wizard', hatColor: '#44547a', beard: 'long', beardColor: '#f2f0ea', prop: 'staff', bulk: 1.05, scale: 0.97, wrinkles: true },
  representantes: { skin: '#cf9266', hairStyle: 'bun', hair: '#2a1a10', top: '#2c6f73', bottom: '#5a4a2a', cloak: '#c9822e', robe: true, trim: '#e0b552', prop: 'scroll', bulk: 1.0, scale: 0.9 },
  repA: { skin: '#e3b08c', hairStyle: 'none', hair: '#a8441a', top: '#8a3b22', bottom: '#4a3426', apron: '#6a4a2a', beard: 'short', beardColor: '#a8441a', prop: 'scroll', bulk: 1.3, scale: 0.78 },
  repB: { skin: '#e0ad84', hairStyle: 'long', hair: '#6a4a2a', top: '#6f8f58', bottom: '#5a4a32', robe: true, trim: '#efe4c0', prop: 'basket', bulk: 0.96, scale: 0.9 },
  aldeao1: { skin: '#e0a57c', hairStyle: 'short', hair: '#4a3020', top: '#a8742f', bottom: '#4a3a2a', hat: 'cap', hatColor: '#7a4a2a', bulk: 1.0, scale: 0.9 },
  aldeao2: { skin: '#cf9266', hairStyle: 'ponytail', hair: '#2a1a10', top: '#4f7aa8', bottom: '#4a3a2a', apron: '#d8c9a8', bulk: 0.95, scale: 0.87 },
  aldeao3: { skin: '#f0c19a', hairStyle: 'braids', hair: '#b8742a', top: '#9a4a5a', bottom: '#5a4a3a', hat: 'scarf', hatColor: '#e0b552', bulk: 1.1, scale: 0.86 },
};

/** Braço em primeira pessoa: manga (cor da capa) + antebraço + mão com dedos */
export function buildFPArm({ sleeve = '#b8472f', skin = '#e8b88d', side = 1 } = {}) {
  const g = new THREE.Group();
  const clothMap = TX.clothTexture();
  const sleeveM = stylize(new THREE.MeshStandardMaterial({ color: sleeve, map: clothMap, roughness: 0.85, envMapIntensity: 0.5, side: THREE.DoubleSide }), { rim: 0.6 });
  const skinM = stylize(new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7, envMapIntensity: 0.4 }), { rim: 0.5 });
  const trimM = new THREE.MeshStandardMaterial({ color: '#e0b552', roughness: 0.35, metalness: 0.7 });
  // Peças estáticas fundidas por material (manga, punho, pele): 7 chamadas de desenho por braço em vez de 15.
  const place = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const e = new THREE.Euler(rx, ry, rz), q = new THREE.Quaternion().setFromEuler(e);
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz)));
    return geo.index ? geo.toNonIndexed() : geo;
  };
  const strip = geo => { for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n); return geo; };
  const R = Math.PI / 2;
  const sleeveGeo = mergeGeometries([
    strip(place(new THREE.CylinderGeometry(0.07, 0.1, 0.52, 14), 0, 0, 0.1, R)),
    strip(place(new THREE.CylinderGeometry(0.095, 0.068, 0.12, 14, 1, true), 0, 0, -0.17, R)),
  ]);
  g.add(new THREE.Mesh(sleeveGeo, sleeveM));
  g.add(new THREE.Mesh(strip(new THREE.TorusGeometry(0.088, 0.011, 6, 18).translate(0, 0, -0.225)), trimM));
  const skinParts = [
    strip(place(new THREE.CylinderGeometry(0.043, 0.05, 0.1, 10), 0, 0, -0.235, R)),
    strip(place(new THREE.SphereGeometry(0.062, 12, 8), 0, 0, -0.3, 0, 0, 0, 1.0, 0.5, 1.15)),
    strip(place(new THREE.CapsuleGeometry(0.0185, 0.06, 3, 6), 0.075 * side * -1, -0.008, -0.29, R, 0, 0.7 * side)),
  ];
  const palm = new THREE.Mesh(mergeGeometries(skinParts), skinM); g.add(palm);
  const fingers = [], lens = [0.062, 0.07, 0.065, 0.052];
  for (let i = 0; i < 4; i++) {
    const L1 = lens[i];
    const s1 = strip(place(new THREE.CapsuleGeometry(0.0145, L1, 3, 6), 0, 0, -L1 / 2, R));
    // 2ª falange já curvada (0.35 rad) em torno da articulação em z = -L1
    const s2 = new THREE.CapsuleGeometry(0.0125, L1 * 0.8, 3, 6); s2.rotateX(R); s2.translate(0, 0, -L1 * 0.4);
    s2.rotateX(0.35); s2.translate(0, 0, -L1); strip(s2);
    const f = new THREE.Mesh(mergeGeometries([s1, s2.index ? s2.toNonIndexed() : s2]), skinM);
    f.position.set(-0.045 + i * 0.03, 0.0, -0.345); g.add(f); fingers.push(f);
  }
  g.userData = { fingers, palm };
  return g;
}
