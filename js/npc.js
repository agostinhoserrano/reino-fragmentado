// NPCs: personagens estilizados com placa de nome, marcador de missão "!"/"?", olhar para o jogador e retratos.
import * as THREE from 'three';
import { buildCharacter, CHARACTER_PRESETS } from './lib/characters.js?v=d39fd54fb3';
import { buildNpcGLB, npcGLBReady, hasNpcLook, registerLook } from './lib/npc-glb.js?v=d39fd54fb3';
import * as L from './world/layout.js?v=d39fd54fb3';
import * as TX from './lib/textures.js?v=d39fd54fb3';
import { createSparkles } from './lib/fx.js?v=d39fd54fb3';
import { groundY } from './world/terrain.js?v=d39fd54fb3';
import { clamp, lerp } from './lib/noise.js?v=d39fd54fb3';
import { RESIDENT_LINES } from './data/falas.js?v=d39fd54fb3';

export const NPC_DEFS = [
  { id: 'aldren', preset: 'aldren', role: 'stop', stop: 0 },
  { id: 'ines', preset: 'ines', role: 'stop', stop: 1 },
  { id: 'tome', preset: 'tome', role: 'stop', stop: 2 },
  { id: 'mira', preset: 'mira', role: 'stop', stop: 3 },
  { id: 'rui', preset: 'rui', role: 'resident', line: RESIDENT_LINES.rui },
  { id: 'luzia', preset: 'luzia', role: 'resident', line: RESIDENT_LINES.luzia },
  { id: 'teo', preset: 'teo', role: 'resident', line: RESIDENT_LINES.teo, patrol: true },
  { id: 'bia', preset: 'bia', role: 'resident', line: RESIDENT_LINES.bia },
  { id: 'rosa', preset: 'rosa', role: 'resident', line: RESIDENT_LINES.rosa },
  { id: 'lia', preset: 'lia', role: 'gate' },
  { id: 'nara', preset: 'nara', role: 'nara' },
  { id: 'responsavel', preset: 'responsavel', role: 'quest' },
  { id: 'trabalhador', preset: 'trabalhador', role: 'quest' },
  { id: 'mensageiro', preset: 'mensageiro', role: 'quest' },
  { id: 'borin', preset: 'borin', role: 'quest' },
  { id: 'aprendiz', preset: 'aprendiz', role: 'quest' },
  { id: 'ferreiros', preset: 'ferreiros', role: 'quest' },
  { id: 'cael', preset: 'cael', role: 'quest' },
  { id: 'patrulheiro', preset: 'patrulheiro', role: 'quest' },
  { id: 'selena', preset: 'selena', role: 'quest' },
  { id: 'rei', preset: 'rei', role: 'quest' },
  { id: 'aldrenCastelo', preset: 'aldrenCastelo', role: 'resident' },
  { id: 'representantes', preset: 'representantes', role: 'resident', line: 'Viemos de cada região com mapas marcados. Cada região explica o plano do seu jeito, e o Castelo escuta todas.' },
  { id: 'repA', preset: 'repA', role: 'resident', line: 'Na Forja chamamos de metro o que cabe na régua. Se o plano disser só "uma parte", eu pergunto: uma parte de quê?' },
  { id: 'repB', preset: 'repB', role: 'resident', line: 'Na Aldeia cada saco tem um lugar. Quero ler o plano sem precisar que alguém o traduza para mim.' },
  { id: 'ferreiro2', preset: 'ferreiro2', role: 'resident', line: 'Aqui medimos em sextos; os da outra bancada medem em quartos. Cada traço está certo para quem o fez, mas a barra é uma só.' },
  { id: 'curandeira', preset: 'curandeira', role: 'resident', line: 'Cada curandeira mistura o verde do seu jeito. Quando duas receitas parecem iguais, eu confiro a medida, não só o nome.' },
];

/** NPCs questionadores definidos por dados (mundoAberto.quests[].askers): registra aparência, posição e definição.
 *  O corpo 3D só é criado quando o encontro está aberto (main.js syncAskers). Os `existing` já são NPCs do jogo. */
export function registerAskers(mundo) {
  for (const q of mundo?.quests || []) for (const a of q.askers || []) {
    if (a.existing || NPC_DEFS.some(d => d.id === a.npc)) continue;
    registerLook(a.npc, a.visual, Boolean(a.female));
    L.NPC_POSITIONS[a.npc] = { x: a.pos[0], z: a.pos[1], face: a.face || 0, name: a.nome, full: a.nome + (a.titulo ? ', ' + a.titulo.toLowerCase() : ''), title: a.titulo || '' };
    NPC_DEFS.push({ id: a.npc, preset: a.npc, role: 'asker', lazy: true, line: a.fala || 'Obrigado pela ajuda. Que o vento lhe seja favorável.', quest: q.id });
  }
}

/** Placa de nome: texto com largura máxima (quebra em até 2 linhas / reduz a fonte) e clamp na tela (onBeforeRender). */
const PLATE_MAXW = 440;
function wrapLines(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return [text];
  const w = text.split(' '); let best = null;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best.m) best = { m, l: [a, b] }; }
  return best ? best.l : [text];
}
function plateTexture(name, sub) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  let fs = 46, lines;
  const setF = () => { ctx.font = `bold ${fs}px Cinzel, Georgia, serif`; };
  setF(); lines = wrapLines(ctx, name, PLATE_MAXW);
  while (fs > 26 && Math.max(...lines.map(l => ctx.measureText(l).width)) > PLATE_MAXW) { fs -= 3; setF(); lines = wrapLines(ctx, name, PLATE_MAXW); }
  const lh = Math.round(fs * 1.12), pad = 18;
  let sfs = 30; ctx.font = `italic ${sfs}px Georgia, serif`;
  while (sub && sfs > 18 && ctx.measureText(sub).width > PLATE_MAXW) { sfs -= 2; ctx.font = `italic ${sfs}px Georgia, serif`; }
  const subW = sub ? ctx.measureText(sub).width : 0;
  setF(); const w = Math.ceil(Math.max(subW, ...lines.map(l => ctx.measureText(l).width))) + pad * 2;
  c.width = Math.max(w, 8); c.height = lines.length * lh + 24 + (sub ? 44 : 0);
  ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = '#2a1708';
  setF(); ctx.lineWidth = 9;
  lines.forEach((l, i) => { const y = 12 + lh * (i + 0.5) + 2; ctx.strokeText(l, c.width / 2, y); ctx.fillStyle = '#ffe9b0'; ctx.fillText(l, c.width / 2, y); });
  if (sub) { ctx.font = `italic ${sfs}px Georgia, serif`; ctx.lineWidth = 7; const y = 12 + lines.length * lh + 22; ctx.strokeText(sub, c.width / 2, y); ctx.fillStyle = '#bcd7ff'; ctx.fillText(sub, c.width / 2, y); }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter;
  return { texture, aspect: c.width / c.height, lines: lines.length };
}
const _pv = new THREE.Vector3(), _pr = new THREE.Vector3(), _pu = new THREE.Vector3();
function makeNameplate(name, sub) {
  const t = plateTexture(name, sub);
  const mat = new THREE.SpriteMaterial({ map: t.texture, transparent: true, depthWrite: false, depthTest: true, fog: false });
  const s = new THREE.Sprite(mat);
  const hh = 0.28 * t.lines + (sub ? 0.18 : 0.06);
  s.scale.set(hh * t.aspect, hh, 1); s.userData.base = [s.scale.x, s.scale.y]; s.userData.y0 = null;
  s.renderOrder = 20;
  // clamp na tela: desloca o sprite no plano da câmera para a placa ficar inteira dentro da janela e fora do minimapa
  s.onBeforeRender = (renderer, scene, camera) => {
    const g = s.parent; if (!g || s.userData.y0 == null) return;
    s.position.set(0, s.userData.y0, 0); s.updateMatrixWorld(true);
    const W = window.innerWidth, H = window.innerHeight; if (!W || !H) return;
    const wp = _pv.setFromMatrixPosition(s.matrixWorld).clone(), cv = wp.clone().applyMatrix4(camera.matrixWorldInverse);
    if (cv.z > -0.3) return;
    const wpp = (2 * -cv.z * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / H;   // unidades de mundo por pixel nessa profundidade
    const hw = s.scale.x / wpp / 2, hh2 = s.scale.y / wpp / 2;
    const q = wp.clone().project(camera), px = (q.x * 0.5 + 0.5) * W, py = (-q.y * 0.5 + 0.5) * H;
    let nx = Math.min(Math.max(px, 8 + hw), W - 8 - hw), ny = Math.min(Math.max(py, 62 + hh2), H - 8 - hh2);
    // minimapa (canto superior direito): se a placa o cobrir, afasta para a esquerda; sem espaço, desce para baixo dele
    const mm = document.querySelector('#mm .ring')?.getBoundingClientRect();
    if (mm && mm.width && nx + hw > mm.left - 4 && nx - hw < mm.right + 4 && ny - hh2 < mm.bottom + 4 && ny + hh2 > mm.top - 4) {
      const zr = document.querySelector('#mm .zone')?.getBoundingClientRect();
      nx = Math.min(nx, mm.left - 6 - hw);
      if (nx < 8 + hw) { nx = Math.min(Math.max(px, 8 + hw), W - 8 - hw); ny = Math.max(zr ? zr.bottom : mm.bottom, mm.bottom) + 6 + hh2; }
    }
    const dx = (nx - px) * wpp, dy = -(ny - py) * wpp;
    if (Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5) return;
    _pr.setFromMatrixColumn(camera.matrixWorld, 0); _pu.setFromMatrixColumn(camera.matrixWorld, 1);
    wp.addScaledVector(_pr, dx).addScaledVector(_pu, dy); g.worldToLocal(wp); s.position.copy(wp); s.updateMatrixWorld(true);
  };
  return s;
}

export class NPCManager {
  constructor(scene) {
    this.scene = scene; this.list = []; this.byId = {};
    this.group = new THREE.Group(); scene.add(this.group);
  }
  add(def, pos, face, meta) {
    const ch = npcGLBReady() ? buildNpcGLB(def.preset) : buildCharacter(CHARACTER_PRESETS[def.preset]);
    const g = new THREE.Group(); g.add(ch.group);
    const y = groundY(pos.x, pos.z);
    g.position.set(pos.x, y, pos.z); g.rotation.y = face;
    // sombra de contato
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TX.glowTexture('rgba(20,10,30,0.55)', 'rgba(20,10,30,0.3)'), transparent: true, depthWrite: false, opacity: 0.8 }));
    blob.position.y = 0.04; g.add(blob);
    const h = ch.group.userData.height;
    const plate = makeNameplate(meta.name, meta.title);
    plate.position.y = h + 0.55; plate.userData.y0 = h + 0.55; g.add(plate);
    const symbols = {
      '!': new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.questSymbol('!'), transparent: true, depthWrite: false, fog: false })),
      '?': new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.questSymbol('?', '#bfe6ff'), transparent: true, depthWrite: false, fog: false })),
      '!s': new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.questSymbol('!', '#d4dae6'), transparent: true, depthWrite: false, fog: false })),   // missão secundária: "!" prateado e menor
    };
    symbols['!s'].userData.k = 0.7;
    for (const s of Object.values(symbols)) { s.scale.setScalar(1.15); s.position.y = h + 1.3; s.visible = false; s.renderOrder = 21; g.add(s); }
    const spark = createSparkles({ count: 22, radius: 0.5, height: 1.8 }); spark.position.y = h + 0.5; spark.visible = false; g.add(spark);
    this.group.add(g);
    const npc = { def, id: def.id, group: g, ch, meta, plate, symbols, spark, home: new THREE.Vector3(pos.x, y, pos.z), face, height: h, marker: null, talking: false, walking: 0, yawTarget: face, patrolT: Math.random() * 6 };
    this.list.push(npc); this.byId[def.id] = npc;
    return npc;
  }
  remove(id) {
    const n = this.byId[id]; if (!n) return;
    this.group.remove(n.group); this.list.splice(this.list.indexOf(n), 1); delete this.byId[id];
  }
  setMarker(id, m) {
    const n = this.byId[id]; if (!n || n.marker === m) return; n.marker = m;
    n.symbols['!'].visible = m === '!'; n.symbols['?'].visible = m === '?'; n.symbols['!s'].visible = m === '!s'; n.spark.visible = Boolean(m);
    n.spark.material.uniforms.uColor.value.setRGB(...(m === '?' ? [1.0, 2.0, 2.8] : m === '!s' ? [1.6, 1.7, 2.0] : [2.6, 1.9, 0.6]));
  }
  update(t, dt, camPos, playerPos) {
    for (const n of this.list) {
      const gp = n.group.position;
      const d = Math.hypot(camPos.x - gp.x, camPos.z - gp.z);
      n.group.visible = d < 50 || n.talking;
      const wantShadow = d < 22;
      if (n.shadowOn !== wantShadow) { n.shadowOn = wantShadow; n.group.traverse(o => { if (o.isMesh && o.userData.cs !== false) o.castShadow = wantShadow; }); }
      if (!n.group.visible) continue;
      // patrulha do Téo ao redor da fonte
      let walking = 0;
      if (n.def.route) { walking = n.talking ? 0 : n.walking; if (n.talking) n.yawTarget = Math.atan2(camPos.x - gp.x, camPos.z - gp.z); }
      else if (n.def.patrol && !n.talking) {
        n.patrolT += dt * 0.35;
        const a = n.patrolT;
        const px = n.home.x + Math.sin(a) * 11, pz = n.home.z + 8 + Math.sin(a * 2) * 1.5 - 8 + Math.cos(a) * 0;
        const nx = n.home.x + Math.sin(a + 0.05) * 11, nz = n.home.z + Math.sin((a + 0.05) * 2) * 1.5;
        const x = n.home.x + Math.sin(a) * 11, z = n.home.z + Math.sin(a * 2) * 1.5;
        n.yawTarget = Math.atan2(nx - x, nz - z);
        gp.x = x; gp.z = z; gp.y = groundY(x, z); walking = 0.55;
      }
      // olhar para o jogador
      let look = null;
      if (d < 9) {
        look = new THREE.Vector3(camPos.x, camPos.y - 0.05, camPos.z);
        const toYaw = Math.atan2(camPos.x - gp.x, camPos.z - gp.z);
        if (!n.def.patrol && !n.def.route && d < 6.5) n.yawTarget = toYaw; else if (!n.def.patrol && !n.def.route) n.yawTarget = n.face;
      } else if (!n.def.patrol && !n.def.route) n.yawTarget = n.face;
      let dy = n.yawTarget - n.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      n.group.rotation.y += dy * clamp(dt * 3.2, 0, 1);
      n.ch.setLOD?.(d);
      n.ch.update(t, dt, { walking, look, gesture: n.talking ? 1 : 0, speech: n.speech || null });
      // placa e símbolo visíveis conforme distância
      const showPlate = d < 30 && !n.talking;
      n.plate.visible = showPlate; n.plate.material.opacity = clamp((30 - d) / 8, 0, 1);
      { const k = clamp(d / 3, 0.2, 1), b = n.plate.userData.base; if (b) n.plate.scale.set(b[0] * k, b[1] * k, 1); }   // de perto a placa não cresce na tela (tamanho aparente fixo abaixo de 3 m)
      for (const s of Object.values(n.symbols)) if (s.visible && !n.talking) { s.position.y = n.height + 1.3 + Math.sin(t * 2.2) * 0.1; s.material.opacity = 1; s.scale.setScalar((1.15 + Math.sin(t * 3) * 0.06 + clamp(d / 60, 0, 1) * 0.9) * (s.userData.k || 1)); }
      n.spark.visible = Boolean(n.marker) && d < 70 && !n.talking; if (n.talking) for (const s of Object.values(n.symbols)) s.material.opacity = 0;
    }
  }
}

// -------------- Retratos --------------
const portraitCache = new Map();
const rtBySize = new Map();
let bustScene = null;
function bustSetup(w, h) {
  if (!bustScene) {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#cfe0ff', '#d9a066', 1.6));
    const key = new THREE.DirectionalLight('#ffd7a8', 3.2); key.position.set(-2, 2, 3); scene.add(key);
    const rim = new THREE.DirectionalLight('#9fc4ff', 1.6); rim.position.set(3, 1, -2); scene.add(rim);
    bustScene = { scene, cam: new THREE.PerspectiveCamera(24, 1, 0.1, 20) };
  }
  const k = w + 'x' + h;
  if (!rtBySize.has(k)) rtBySize.set(k, new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, samples: 4 }));
  return { ...bustScene, rt: rtBySize.get(k) };
}
/** Renderiza um busto/corpo de personagem para um canvas 2D (fundo radial + render com tone mapping ACES-ish). */
export function renderBust(renderer, cfg, w = 192, h = w, tint = '#c9a15a', full = false, glbKey = null) {
  const { scene, cam, rt } = bustSetup(w, h);
  const ch = glbKey ? buildNpcGLB(glbKey) : buildCharacter({ ...cfg, scale: 1 });
  scene.add(ch.group);
  if (glbKey) { ch.setLOD?.(0); ch.update(0.2, 0.2, {}); } else ch.update(0, 0.016, { walking: 0, look: new THREE.Vector3(0.0, 1.6, 6) });
  ch.group.updateMatrixWorld(true);
  const headPos = new THREE.Vector3();
  if (glbKey) { let hb = null; ch.group.traverse(o => { if (o.isBone && o.name === 'Head') hb = o; }); hb.getWorldPosition(headPos); headPos.y += 0.04; } else ch.head.getWorldPosition(headPos);
  cam.aspect = w / h; cam.updateProjectionMatrix();
  if (full) { cam.fov = 30; cam.updateProjectionMatrix(); cam.position.set(headPos.x + 0.7, headPos.y - 0.35, headPos.z + 4.3); cam.lookAt(headPos.x, headPos.y - 0.55, headPos.z); }
  else if (glbKey) { cam.fov = 24; cam.updateProjectionMatrix(); cam.position.set(headPos.x + 0.1, headPos.y + 0.07, headPos.z + 0.9); cam.lookAt(headPos.x, headPos.y - 0.03, headPos.z); }
  else { cam.fov = 24; cam.updateProjectionMatrix(); cam.position.set(headPos.x + 0.25, headPos.y + 0.12, headPos.z + 2.2); cam.lookAt(headPos.x, headPos.y - 0.12, headPos.z); }
  const prevTarget = renderer.getRenderTarget(), prevAlpha = renderer.getClearAlpha(), prevTM = renderer.toneMapping, prevShadow = renderer.shadowMap.enabled;
  const prevClear = new THREE.Color(); renderer.getClearColor(prevClear);
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
  renderer.setRenderTarget(prevTarget); renderer.setClearColor(prevClear, prevAlpha); renderer.toneMapping = prevTM; renderer.shadowMap.enabled = prevShadow;
  scene.remove(ch.group);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.4, 6, w / 2, h / 2, Math.max(w, h) * 0.75);
  bg.addColorStop(0, tint); bg.addColorStop(1, '#2b1c2e'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const img = ctx.createImageData(w, h);
  const enc = v => { const l = v / 255, m = l * 1.1, t = (m * (2.51 * m + 0.03)) / (m * (2.43 * m + 0.59) + 0.14); return Math.round(255 * Math.pow(clamp(t, 0, 1), 1 / 2.2)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const si = ((h - 1 - y) * w + x) * 4, di = (y * w + x) * 4;
    img.data[di] = enc(px[si]); img.data[di + 1] = enc(px[si + 1]); img.data[di + 2] = enc(px[si + 2]); img.data[di + 3] = px[si + 3];
  }
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d').putImageData(img, 0, 0);
  ctx.drawImage(tmp, 0, 0);
  return c;
}
export function renderPortrait(renderer, presetKey, size = 192, tint = '#c9a15a') {
  if (portraitCache.has(presetKey)) return portraitCache.get(presetKey);
  const glb = npcGLBReady() ? presetKey : null;   // retrato a partir da cabeça do modelo GLB (o mesmo que anda pelo mundo)
  const url = renderBust(renderer, CHARACTER_PRESETS[presetKey], size, size, tint, false, glb).toDataURL('image/png');
  portraitCache.set(presetKey, url);
  return url;
}
