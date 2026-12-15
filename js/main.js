// O Reino Fragmentado 3D — orquestração: renderer, mundo, laço principal, estados e entrada.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js?v=aed5dbba19';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js?v=aed5dbba19';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js?v=aed5dbba19';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js?v=aed5dbba19';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js?v=aed5dbba19';
import { GameState } from './quests.js?v=aed5dbba19';
import { QuestEngine } from './quest-engine.js?v=aed5dbba19';
import { Research } from './research.js?v=aed5dbba19';
import { GameAudio } from './audio.js?v=aed5dbba19';
import { Player, CLOAK_COLORS } from './player.js?v=aed5dbba19';
import { preloadNpcGLB } from './lib/npc-glb.js?v=aed5dbba19';
import { dl } from './lib/assets.js?v=aed5dbba19';
import { GUARDIANS, guardianById, cartaUrl, retratoUrl } from './guardians.js?v=aed5dbba19';
import { Collision } from './world/collision.js?v=aed5dbba19';
import * as L from './world/layout.js?v=aed5dbba19';
import * as T from './world/terrain.js?v=aed5dbba19';
import { buildPort } from './world/port.js?v=aed5dbba19';
import { buildForest } from './world/forest.js?v=aed5dbba19';
import { createIsland, createCloudSea } from './world/islands.js?v=aed5dbba19';
import { ForestOcclusion } from './lib/forest-occlusion.js?v=aed5dbba19';
import { createBridges } from './world/bridges.js?v=aed5dbba19';
import { buildAldeia } from './world/zones/aldeia.js?v=aed5dbba19';
import { buildForja } from './world/zones/forja.js?v=aed5dbba19';
import { buildLeste } from './world/zones/leste.js?v=aed5dbba19';
import { ISLANDS, islandAt } from './world/island-shape.js?v=aed5dbba19';
import { worldMaterials } from './lib/materials.js?v=aed5dbba19';
import { createAtmosphere, MOODS } from './lib/atmosphere.js?v=aed5dbba19';
import { timeUniform } from './lib/materials.js?v=aed5dbba19';
import { fxUniforms, createDustMotes, createSmoke, createGlowPoints, createSeagulls, createBay, createShoreFoam, LanternLightPool, Burst } from './lib/fx.js?v=aed5dbba19';
import { NPCManager, NPC_DEFS, renderBust, registerAskers } from './npc.js?v=aed5dbba19';
import { CHARACTER_PRESETS } from './lib/characters.js?v=aed5dbba19';
import { UI } from './ui.js?v=aed5dbba19';
import { MapView, drawCompass } from './ui/map.js?v=aed5dbba19';
import { createInteractions, FogOfWar } from './interact.js?v=aed5dbba19';
import { Voice } from './voice.js?v=aed5dbba19';
import { ZoneManager } from './world/zones/index.js?v=aed5dbba19';
import { ZONES } from './data/content.js?v=aed5dbba19';
import { smoothstep, clamp, lerp } from './lib/noise.js?v=aed5dbba19';
import { DistanceCuller, BigMeshCuller } from './lib/cull.js?v=aed5dbba19';
import { initTouch, enterFullscreen, keepAudioAlive, isTouch } from './touch.js?v=aed5dbba19';
import { createGuide } from './guide.js?v=aed5dbba19';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const state = new GameState(), audio = new GameAudio(), ui = new UI(state, audio);
const clock = { t: 0 };
const touchMode = isTouch();   // celular/tablet sem mouse (classe body.touch, ver index.html)
let touch = null;
let mode = 'loading';           // loading | title | prologue | creation | play
let suspended = false;           // cinemática assume o renderer
// pré-carrega cartas e retratos dos Guardiões já na tela de abertura (a escolha não mostra cartas pretas)
window.__preload = GUARDIANS.flatMap(g => [cartaUrl(g.id), retratoUrl(g.id)]).map(u => { const i = new Image(); i.decoding = 'async'; i.src = u; i.decode?.().catch(() => {}); return i; });
let renderer, camera, scene, composer, bloom, handsPass, gradePass, atm, player, collision, port, forest, bay, npcs, interact, fog, mapView, zones, cloudSea, bridges, aldeia, forja, leste, islandMix = 0, forestRaw = 0;
const islandBodies = {};
let occl, portCull, guide, engine, culler, terrainMesh, voice, shotW = 0, shotNpc = null, dust, gulls, lanternPool, burst, forestF = 0, titleT = 0;
const Q = {
  high: { pr: 1.5, shadow: 2, bloom: 1, veg: 1, tree: 1, samples: 2 },
  med: { pr: 1, shadow: 1, bloom: 1, veg: 0.6, tree: 0.75, samples: 0 },
  low: { pr: 1, shadow: 0, bloom: 0, veg: 0.4, tree: 0.6, samples: 0 },
};
const QNAME = { high: 'Alta', med: 'Média', low: 'Baixa' };
// Qualidade: ?q= na URL > escolha manual salva (menu) > automática (heurística + medição de fps nos primeiros segundos de jogo).
let quality = Q[params.get('q')] ? params.get('q') : Q[localStorage.getItem('reino3d-q')] ? localStorage.getItem('reino3d-q') : touchMode ? 'low' : 'high';
const autoQ = { on: !Q[params.get('q')] && !Q[localStorage.getItem('reino3d-q')], t: 0, ms: 0, n: 0, fps: 0 };
function guessQuality(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  const cores = navigator.hardwareConcurrency ?? 8, mem = navigator.deviceMemory ?? 8;
  if (/SwiftShader|llvmpipe|software|Mali|Adreno|PowerVR/i.test(gpu) || cores <= 2 || mem <= 2) return 'low';
  return /Intel/i.test(gpu) || mem <= 4 ? 'med' : 'high';
}
/** Primeiros ~10 s de jogo (sem filme/título): fps médio < 28 baixa um degrau; repete por degrau até estabilizar ou chegar em Baixa. */
function autoFps(ms) {
  if (ms > 500) return;                      // aba oculta/pausa: ignora
  if ((autoQ.t += ms) < 2000) return;        // aquecimento (compilação de shaders)
  autoQ.ms += ms; autoQ.n++;
  if (autoQ.ms < 8000) return;
  autoQ.fps = autoQ.n * 1000 / autoQ.ms; autoQ.ms = autoQ.n = 0;
  if (autoQ.fps < 28 && quality !== 'low') {
    applyQuality(quality === 'high' ? 'med' : 'low'); autoQ.t = 0;
    ui.toast('Gráficos ajustados para <b>' + QNAME[quality] + '</b> para o jogo ficar mais fluido. Dá para mudar em Menu → Qualidade gráfica.', 6000);
  } else autoQ.on = false;
}
if (typeof mundoAberto !== 'undefined') registerAskers(mundoAberto);   // NPCs questionadores (uma questão por NPC): aparência e posição vêm dos dados
const SPAWN = { x: -4, z: 62, yaw: -0.11 };
/** Novo jogo: o jogador aparece a poucos metros de Aldren, olhando para ele (a convocação abre sozinha logo depois). */
const ALDREN_START = { x: -55.6, z: 23.2, yaw: 0.34 };   // de frente para a vila (norte); o sol baixo fica às costas, sem ofuscar
const tick = () => new Promise(r => setTimeout(r, 0));
const progress = (f, text) => { $('load-fill').style.width = (f * 100) + '%'; if (text) $('load-text').textContent = text; return tick(); };

const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: timeUniform, uSat: { value: 1.16 }, uVig: { value: 0.42 }, uContrast: { value: 1.17 }, uCool: { value: 0.07 }, uWarm: { value: 0.05 }, uForest: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat; uniform float uVig; uniform float uWarm; uniform float uForest; uniform float uContrast; uniform float uCool; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, uSat);
      // split-toning: sombras frias/violeta, luzes quentes
      c.rgb += (vec3(0.02, 0.0, 0.06) * (1.0 - smoothstep(0.0, 0.5, l)) + vec3(0.07, 0.035, -0.02) * smoothstep(0.35, 1.2, l)) * 0.55;
      c.rgb = mix(c.rgb, c.rgb * vec3(0.93, 1.04, 0.95), uForest * 0.5);
      // contraste em S suave ao redor do cinza médio + sombras mais frias e profundas
      c.rgb = (c.rgb - 0.42) * uContrast + 0.42;
      float sh = 1.0 - smoothstep(0.0, 0.4, l);
      c.rgb = mix(c.rgb, c.rgb * vec3(0.78, 0.86, 1.1), sh * 0.55 + uCool);
      c.rgb = max(c.rgb, 0.0);
      vec2 d = vUv - 0.5; float v = smoothstep(0.85, 0.2, length(d * vec2(1.0, 0.92)));
      c.rgb *= mix(1.0 - uVig, 1.0, v);
      gl_FragColor = c;
    }`,
};

function applyQuality(q, manual = false) {
  quality = q; if (manual) { localStorage.setItem('reino3d-q', q); autoQ.on = false; }
  const c = Q[q]; if (!renderer) return;
  const pr = Math.min(window.devicePixelRatio || 1, c.pr);
  renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
  atm.setShadows(c.shadow); renderer.shadowMap.enabled = c.shadow > 0;
  bloom.enabled = c.bloom > 0;
  forest.setDensity(c.veg, c.tree); aldeia?.setDensity(c.veg, c.tree); forja?.setDensity(c.veg, c.tree); leste?.setDensity(c.veg, c.tree);
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) { if (rt.samples !== c.samples) { rt.samples = c.samples; rt.dispose(); } }
  onResize(); ui.setQualityButtons(q);
}
function onResize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  bloom.setSize(w, h);
  fxUniforms.uPx.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}

async function build() {
  const canvas = $('gl');
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('shot') }); }
  catch (e) { console.warn('WebGL indisponível', e); throw Object.assign(new Error('sem WebGL'), { noGL: true }); }
  if (autoQ.on) quality = touchMode ? 'low' : guessQuality(renderer.getContext());   // toque: começa leve (memória/GPU de celular)
  dl.onProgress = () => {   // bytes dos .glb: barra anda entre 72% e 90% enquanto baixa
    if (mode !== 'loading') return; let l = 0, t = 0; for (const [k, v] of dl.loaded) { l += v; t += Math.max(v, dl.total.get(k) || 0); } if (!t) return;
    const f = Math.max(parseFloat($('load-fill').style.width) / 100, 0.72 + 0.18 * l / t); $('load-fill').style.width = (f * 100) + '%';
    $('load-text').textContent = 'Baixando modelos 3D… ' + (l / 1048576).toFixed(0) + ' de ' + (t / 1048576).toFixed(0) + ' MB';
  };
  if (params.has('perf')) { renderer.info.autoReset = false; perfEl = document.createElement('div'); perfEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;font:12px monospace;color:#9f9;background:#000a;padding:3px 7px;border-radius:4px;pointer-events:none'; document.body.appendChild(perfEl); window.__perf = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, text: perfEl.textContent }); }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.name = 'world';
  camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 3200);
  collision = new Collision(10);
  await progress(0.05, 'Pintando o céu…');
  atm = createAtmosphere(renderer, scene, { shadowSize: 2048, shadowExtent: 60 });
  atm.sky.scale.setScalar(1800);
  await progress(0.12, 'Modelando o terreno…');
  terrainMesh = T.createTerrain({ cell: 1.6, chunkX: 135, chunkZ: 122.5, lodDist: [28, 100] }); scene.add(terrainMesh);
  await progress(0.3, 'Construindo o Porto dos Ventos…');
  port = buildPort({ collision, scene }); scene.add(port.group);
  await progress(0.52, 'Plantando a Floresta dos Marcos…');
  forest = buildForest({ collision, sunDir: atm.sunDir, atmosphere: atm }); scene.add(forest.group);
  await progress(0.66, 'Erguendo as ilhas flutuantes…');
  cloudSea = createCloudSea(scene);
  const built = new Set(ZONES.filter(z => z.built).map(z => z.id));
  const bridgeAngles = { aldeia: [0, Math.PI / 2], forja: [Math.PI, Math.PI / 2], colinas: [-Math.PI / 2, Math.PI / 2], eclipse: [-Math.PI / 2, -2.43], castelo: [0.87] };
  for (const id of Object.keys(ISLANDS)) if (built.has(id)) { const isl = createIsland(ISLANDS[id], bridgeAngles[id] || []); scene.add(isl.group); islandBodies[id] = isl; }
  aldeia = buildAldeia({ collision, mats: worldMaterials() }); scene.add(aldeia.group);
  if (built.has('forja')) { forja = buildForja({ collision, mats: worldMaterials() }); scene.add(forja.group); }
  if (built.has('colinas') && built.has('eclipse') && built.has('castelo')) leste = buildLeste({ collision, mats: worldMaterials(), scene });
  bridges = createBridges({ only: ['estrada-velha', ...(built.has('forja') ? ['ponte-brasas', 'passagem'] : []), ...(leste ? ['travessia', 'ponte-aurora'] : [])], isOpen: roadOpen });
  scene.add(bridges.group);
  await progress(0.72, 'Acendendo as lanternas…');
  bay = createBay(scene, atm.sunDir); bay.position.set(0, -0.0, 400); scene.add(bay);
  scene.add(createShoreFoam(T.terrainHeight, { x0: -118, x1: 118 }));
  gulls = createSeagulls(9); scene.add(gulls);
  dust = createDustMotes(); scene.add(dust);
  const lampPts = [...port.lanterns, ...forest.lanterns, ...aldeia.lanterns, ...(forja?.lanterns || []), ...(leste?.lanterns || [])];
  scene.add(createGlowPoints(lampPts));
  scene.add(createSmoke(port.chimneys.map(c => c.position ? c.position : c)));
  lanternPool = new LanternLightPool(scene, 2); lanternPool.setSources(lampPts);
  burst = new Burst(scene);
  zones = new ZoneManager(ZONES); zones.register('porto', port.group); zones.register('floresta', forest.group); zones.register('aldeia', aldeia.group); if (forja) zones.register('forja', forja.group); if (leste) for (const id of ['colinas', 'eclipse', 'castelo']) zones.register(id, leste[id].group);

  player = new Player(camera, collision, audio); player.canopy = forest.occTrees;
  await progress(0.82, 'Chamando os moradores…');
  await preloadNpcGLB().catch(e => console.warn('NPC GLB indisponível, usando bonecos procedurais', e));
  npcs = new NPCManager(scene);
  for (const d of NPC_DEFS) { if (d.lazy) continue; const p = L.NPC_POSITIONS[d.id]; npcs.add(d, p, p.face || 0, { name: p.name, title: p.title }); if (!d.patrol) collision.addCircle({ x: p.x, z: p.z, r: 0.5 }); }
  engine = new QuestEngine(state, { zoneBuilt: id => Boolean(ZONES.find(z => z.id === id)?.built), hasNpc: id => Boolean(npcs.byId[id]) }); state.engine = engine;
  ui.hintFn = () => {   // dica do rastreador quando não há missão em andamento: a próxima missão disponível e a zona atual
    const q = engine.objectives().find(o => !o.done && o.status === 'available');
    const here = zones?.nameAt(player.pos.x, player.pos.z) || '';
    return q ? { h: 'EXPLORE', t: here + ': ' + q.title + '. Converse com ' + q.giver + '.' } : { h: 'EXPLORE', t: 'Explore ' + here + '.' };
  };
  fog = new FogOfWar(state.s.fog);
  mapView = new MapView();
  voice = new Voice(audio, npcs); voice.loadManifest();

  // composição de passes
  const w = innerWidth, h = innerHeight;
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q[quality].samples });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  handsPass = new RenderPass(player.handsScene, camera); handsPass.clear = false; handsPass.clearDepth = true; composer.addPass(handsPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.26, 0.6, 1.05); composer.addPass(bloom);
  gradePass = new ShaderPass(GRADE); composer.addPass(gradePass);
  composer.addPass(new OutputPass());
  handsPass.enabled = false;
  applyQuality(quality);
  window.addEventListener('resize', onResize);

  await progress(0.92, 'Desenhando o mapa…');
  const houses = port.houses.map(h => ({ colliders: h.colliders, roof: h.roof }));
  await mapView.bake({ houses });
  ctxInit();
  if (touchMode) { touch = initTouch({ player, onInteract: doInteract, ui }); $('sens').previousElementSibling.textContent = 'Sensibilidade do toque'; }
  applyWorldState();
  culler = new DistanceCuller([port.group, forest.group, aldeia.group, ...(forja ? [forja.group] : []), ...(leste?.groups || []), ...scene.children.filter(c => c.name === 'collectibles')]);
  portCull = new BigMeshCuller([port.group, forest.group, aldeia.group, ...(forja ? [forja.group] : []), ...(leste?.groups || []), bridges.group]);
  occl = new ForestOcclusion(forest.occTrees);   // ilhas/pontes/zonas distantes atrás da mata densa não são desenhadas
  for (const id in islandBodies) occl.add(islandBodies[id].group, 'set');
  for (const h of bridges.group.children) occl.add(h, 'set');
  for (const g of [aldeia.group, forja?.group, ...(leste?.groups || [])]) if (g) occl.add(g, 'and');
  await progress(1, 'Pronto');
}

function ctxInit() {
  const ctx = { voice, state, audio, ui, npcs, forest, port, scene, camera, player, renderer, fog, engine, collision, stations: [...aldeia.stations, ...(forja?.stations || []), ...(leste?.stations || [])], burst: pos => burst?.fire?.(pos) };
  guide = createGuide({ scene, camera, player, state, engine, ui, npcs, zonesName: (x, z) => zones.nameAt(x, z), busy: () => suspended || mode !== 'play' || Boolean(document.querySelector('.cn-root')), getInteract: () => interact });
  ctx.guide = guide;
  interact = createInteractions(ctx);
  ctx.interact = interact;
  engine.on('open', syncAskers); engine.on('done', syncAskers); state.on('progress', syncAskers); window.__syncAskers = syncAskers;
  state.on('heart', () => { unlockGate(true); interact.refresh(); });
  state.on('seal', () => { interact.refresh(); });
  state.on('marker', i => { forest.markers[i].userData.done = true; interact.refresh(); });
  state.on('bridge', () => { T.state.bridgeRepaired = true; forest.bridge.repair(true); audio.bridge(); ui.toast('<b>A ponte foi reparada!</b> Segunda ponta azul recuperada.', 6000); interact.refresh(); });
  state.on('marked', () => interact.refresh());
  state.on('supplies', () => interact.refresh());
  state.on('gate', () => { forest.gate.target = 1; audio.gate(); setTimeout(() => ui.endcard('Você concluiu a travessia da Floresta dos Marcos. A Aldeia dos Curandeiros aguarda adiante: a estrada continua para o norte.'), 1800); interact.refresh(); });
  state.on('unlock', u => {
    const [kind, id] = String(u).split(':'); leste?.onUnlock(u);
    if (kind === 'road' && id === 'passagem' && forja) { forja.setPassagem(true); if (!bridges.list.passagem) { audio.bridge?.(); ui.toast('<b>A Passagem foi reaberta.</b> O caminho segue para as Colinas das Travessias.', 6500); } }
    if (kind === 'road' && bridges.list[id]) { bridges.set(id, true, true); audio.bridge?.(); ui.toast('<b>' + (engine.d.mundo.roads.find(r => r.id === id)?.name || 'A ponte') + ' foi aberta.</b> O caminho segue adiante.', 6500); }
  });
  state.on('coracaoRecomposto', () => { leste?.castelo.setCoracao(true); playEnding(false); });
  state.on('levelup', () => burst?.fire?.(player.pos.clone().setY(player.pos.y + 2)));
  ui.onMicro = act => { if (act === 'journal') toggle('journal'); else if (act === 'map') toggle('map'); else toggle('pause'); };
  ui.onMapOpen = () => drawMap();
  ui.onResumeRequest = () => requestLock();
  ui.onModalChange = m => { if (m) { releaseLock(); player.keys.clear(); } };
}
/** Só existe no mundo o questionador DA VEZ (um por encontro aberto): poupa chamadas de desenho, triângulos e memória, e o "!" fica
 *  sempre sobre quem deve ser procurado. Quem acabou de perguntar some quando o diálogo fecha; ao concluir o encontro, o último também.
 *  Criação escalonada (1 a cada poucos quadros). */
const askerQueue = [], askerCircles = {};
function syncAskers() {
  if (!npcs || !engine) return;
  let changed = false; const want = new Set();
  for (const q of engine.quests) {
    if (!q.askers?.length || !(engine.isOpen(q) && !engine.isDone(q.id) && engine.playable(q))) continue;
    const t = engine.turnNpc(q); if (q.askers.some(a => a.npc === t && !a.existing)) want.add(t);
  }
  for (const q of engine.quests) for (const a of q.askers || []) {
    if (a.existing) continue;
    const has = Boolean(npcs.byId[a.npc]), queued = askerQueue.includes(a), w = want.has(a.npc);
    if (w && !has && !queued) { askerQueue.push(a); changed = true; }
    else if (!w) {
      if (queued) askerQueue.splice(askerQueue.indexOf(a), 1);
      if (has) askerLinger.add(a.npc);   // acabou o papel: NÃO some na frente do jogador; reapAskers tira quando ele se afasta ou olha para outro lado
    }
    if (w) askerLinger.delete(a.npc);
  }
  if (!askerQueue.length && changed) interact?.refresh();
}
/** Remove os questionadores que já cumpriram o papel (askerLinger) quando o jogador não está falando com eles e (a) se afastou, ou
 *  (b) não os tem à frente (fora do campo de visão), ou (c) há acúmulo (mais de 3 esperando: sai o mais distante que não esteja em foco). */
const askerLinger = new Set();
function removeAsker(id) { npcs.remove(id); askerLinger.delete(id); if (askerCircles[id]) { askerCircles[id].r = 0; delete askerCircles[id]; } }
function reapAskers() {
  if (!askerLinger.size || !npcs || !player) return;
  const px = player.pos.x, pz = player.pos.z, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let any = false; const info = [];
  for (const id of [...askerLinger]) {
    const n = npcs.byId[id]; if (!n) { askerLinger.delete(id); continue; }
    if (ui.modal === 'dialog' && ui.dialogNpc === id) continue;
    const dx = n.group.position.x - px, dz = n.group.position.z - pz, d = Math.hypot(dx, dz) || 1e-3, cos = (dx * fx + dz * fz) / d;
    const watching = d < 25 && cos > 0.35;   // a ~70 graus do eixo da câmera: ainda visível
    if (d > 25 || (!watching && d > 3)) { removeAsker(id); any = true; } else info.push([id, d]);
  }
  if (info.length > 3) { info.sort((a, b) => b[1] - a[1]); for (const [id] of info.slice(0, info.length - 3)) { removeAsker(id); any = true; } }
  if (any) interact?.refresh();
}
function spawnAskers(all = false) {
  while (askerQueue.length) {
    const a = askerQueue.shift(), d = NPC_DEFS.find(x => x.id === a.npc), p = L.NPC_POSITIONS[a.npc];
    if (!d || npcs.byId[a.npc]) continue;
    npcs.add(d, p, p.face || 0, { name: p.name, title: p.title }); askerCircles[a.npc] = collision.addCircle({ x: p.x, z: p.z, r: 0.5 });
    if (!all) break;
  }
  if (!askerQueue.length) interact?.refresh();
}
let gateAnim = 0;
function unlockGate(animate) { port.gateBlock.disabled = true; gateAnim = animate ? 0.0001 : 1; if (!animate) port.barrier.uniforms.uOpen.value = 1; else audio.gate(); }
/** Ponte aberta = o encontro que a abre (mundoAberto.roads[].opensWith, basta um) está concluído. */
function roadOpen(id) { const r = engine?.d.mundo.roads.find(x => x.id === id); return Boolean(r && r.opensWith.some(q => engine.isDone(q))); }
function applyWorldState() {
  const s = state.s;
  forja?.setPassagem(roadOpen('passagem')); leste?.applyState(engine, state);
  for (const id of Object.keys(bridges.list)) bridges.set(id, roadOpen(id) || bridges.list[id].def.gap === null, false);
  if (s.heart) unlockGate(false);
  s.forest.markers.forEach((m, i) => { forest.markers[i].userData.done = m; });
  interact.placeNpcs?.(); syncAskers();
  if (s.forest.bridge) { T.state.bridgeRepaired = true; forest.bridge.repair(false); }
  if (s.forest.gate) forest.gate.target = 1;
  interact.refresh();
}

// ---------- pointer lock & entrada ----------
let locked = false, intentional = false;
function requestLock() { if (touchMode || mode !== 'play' || ui.isModal()) return; const c = $('gl'); try { const p = c.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* sem lock */ } }
function releaseLock() { intentional = true; if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => { intentional = false; }, 100); }
document.addEventListener('pointerlockchange', () => {
  const was = locked; locked = document.pointerLockElement === $('gl');
  $('resume-hint').hidden = !(mode === 'play' && !locked && !ui.isModal() && was);
  if (was && !locked && !intentional && mode === 'play' && !ui.isModal()) ui.openModal('pause');
});
document.addEventListener('mousemove', e => { if (locked && mode === 'play' && !ui.isModal()) player.addMouse(e.movementX, e.movementY); });
$('gl').addEventListener('click', () => { if (mode === 'play' && !ui.isModal() && !locked) requestLock(); });
$('resume-hint').addEventListener('click', () => requestLock());

const CODE = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ShiftLeft: 'shift', ShiftRight: 'shift', Space: ' ', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright', ArrowUp: 'arrowup', ArrowDown: 'arrowdown' };
function toggle(name) {
  if (mode !== 'play') return;
  if (ui.modal === name) { ui.closeModal(); return; }
  if (ui.modal === 'dialog' || ui.modal === 'endcard') return;
  ui.openModal(name);
}
window.addEventListener('keydown', e => {
  if (e.code !== 'Escape' && e.target.matches?.('input, textarea')) { return; }
  if (e.code === 'Escape') {
    if (ui.modal === 'dialog') ui.closeDialog(); else if (ui.modal === 'endcard') { /* usa botão */ } else if (ui.modal) ui.closeModal(); else if (mode === 'play') ui.openModal('pause');
    return;
  }
  if (mode !== 'play') return;
  if (e.code === 'KeyJ') { toggle('journal'); e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggle('map'); e.preventDefault(); return; }
  if (e.code === 'KeyH') { toggle('howto'); e.preventDefault(); return; }
  if (ui.isModal()) return;
  if (e.code === 'KeyG' && !e.repeat) { guide?.toggleTrail(); return; }
  if (e.code === 'KeyE') { doInteract(); return; }
  const k = CODE[e.code]; if (k) { player.keys.add(k); e.preventDefault(); }
});
window.addEventListener('keyup', e => { const k = CODE[e.code]; if (k) player.keys.delete(k); });
window.addEventListener('blur', () => player.keys.clear());
function doInteract() {
  const it = interact.current(); if (!it) return;
  player.reachNow(); audio.click(); it.act();
}
keepAudioAlive(audio);

// ---------- estados ----------
async function startAudio() { await audio.init(); audio.setVolume('music', +$('vol-music').value / 100); audio.setVolume('amb', +$('vol-amb').value / 100); audio.setVolume('sfx', +$('vol-sfx').value / 100); }
function showOnly(id) { for (const n of ['title', 'prologue', 'creation']) $(n).hidden = n !== id; }

function snapshotRenderer() {
  return { tm: renderer.toneMapping, exp: renderer.toneMappingExposure, cs: renderer.outputColorSpace, ac: renderer.autoClear, sm: renderer.shadowMap.enabled, smt: renderer.shadowMap.type, pr: renderer.getPixelRatio(), clearA: renderer.getClearAlpha(), clearC: renderer.getClearColor(new THREE.Color()) };
}
function restoreRenderer(s) {
  renderer.setRenderTarget(null); renderer.toneMapping = s.tm; renderer.toneMappingExposure = s.exp; renderer.outputColorSpace = s.cs; renderer.autoClear = s.ac;
  renderer.shadowMap.enabled = s.sm; renderer.shadowMap.type = s.smt; renderer.setClearColor(s.clearC, s.clearA); renderer.setPixelRatio(s.pr);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); onResize();
}
async function runPrologue() {
  showOnly(null); ui.hud(false);
  const snap = snapshotRenderer();
  const handoff = { position: new THREE.Vector3(SPAWN.x, T.groundY(SPAWN.x, SPAWN.z), SPAWN.z), yaw: SPAWN.yaw, pitch: 0 };
  suspended = true;
  try {
    if (typeof window.playPrologue === 'function') {
      // Esc durante a cinemática = pular (rede de segurança caso ela trave); avisa a cinemática por evento
      // O Esc só PEDE o fim (a cinemática guarda o pedido mesmo se ainda estiver carregando); esperamos o filme terminar de verdade
      // (overlay removido, renderer restaurado). Rede de segurança: 12 s depois do pedido seguimos assim mesmo.
      let off, escAt = 0; const skip = new Promise(res => { off = e => { if (e.code === 'Escape') { window.dispatchEvent(new Event('reino:skip-prologue')); if (!escAt) { escAt = 1; setTimeout(res, 12000); } } }; window.addEventListener('keydown', off); });
      await Promise.race([window.playPrologue(renderer, { audioCtx: audio.ctx, worldScene: scene, handoff }), skip]);
      window.removeEventListener('keydown', off); document.querySelectorAll('.cn-root').forEach(n => n.remove());
    }
    else { suspended = false; await ui.fallbackPrologue(); }
  } catch (err) { console.error('Prólogo falhou:', err); suspended = false; await ui.fallbackPrologue(); }
  suspended = false; restoreRenderer(snap); state.s.seenPrologue = true; state.save();
}
const CREDITS = '<section><h3>Ideia, personagens, mapa, encontros e o Coração de Numerária</h3><p><b>Lucas Ribeiro dos Santos</b> (PPGECiMa/UCS)</p><p class="sm">Recurso educacional para o 6º ano</p></section>'
  + '<section><h3>Orientação</h3><p><b>Prof. Agostinho Serrano de Andrade Neto</b></p></section>'
  + '<section><h3>O Reino Fragmentado</h3><p>A Jornada de Numerária</p></section>'
  + '<section><h3>Modelos 3D</h3><p>Quaternius (CC0)</p></section><section><h3>Vozes</h3><p>geradas com OmniVoice</p></section><section><h3>Tecnologia</h3><p>feito com Three.js</p></section>';
async function runFinale() {
  if (typeof window.playFinale !== 'function') return;
  ui.hud(false); handsPass.enabled = false; releaseLock();
  const snap = snapshotRenderer(); suspended = true;
  try {
    let off, escAt = 0; const skip = new Promise(res => { off = e => { if (e.code === 'Escape') { window.dispatchEvent(new Event('reino:skip-finale')); if (!escAt) { escAt = 1; setTimeout(res, 12000); } } }; window.addEventListener('keydown', off); });
    await Promise.race([window.playFinale(renderer, { audioCtx: audio.ctx, worldScene: scene }), skip]);
    window.removeEventListener('keydown', off); document.querySelectorAll('.cn-root').forEach(n => n.remove());
  } catch (err) { console.error('Final falhou:', err); }
  suspended = false; restoreRenderer(snap);
}
let finaleBusy = false;
async function playEnding(replay = false) {
  if (finaleBusy) return; finaleBusy = true;
  const prev = mode; mode = 'prologue';
  try { await runFinale(); await ui.creditsRoll(CREDITS); } finally { mode = prev === 'play' ? 'play' : prev; finaleBusy = false; }
  state.s.seenFinale = true; state.save(); $('btn-finale').hidden = false;
  ui.hud(true); handsPass.enabled = true;
  ui.endcard(replay ? 'Fim do filme. Você pode seguir explorando o reino.' : 'O Coração de Numerária está inteiro de novo, e cada região foi ouvida. O reino é seu para percorrer: reveja encontros, volte às ilhas e leia o Passaporte dos Guardiões.', { title: replay ? 'Final' : 'O Coração está recomposto' });
}
async function newGame() {
  enterFullscreen(); const audioKick = startAudio();   // dentro do gesto (iOS): tela cheia, paisagem e AudioContext
  if (state.hasSave() && !confirm('Começar um novo jogo apaga o progresso salvo neste navegador. Deseja mesmo apagar e recomeçar?')) return;
  await audioKick; audio.click();
  if (state.hasSave()) { state.reset(); syncAskers(); }
  mode = 'prologue'; await runPrologue();
  gotoCreation();
}
function gotoCreation() {
  mode = 'creation'; showOnly('creation'); $('nick').value = '';
  let chosen = null; const desc = g => g.name + ' (' + g.role + '): ' + g.trait, hintTxt = touchMode ? 'Toque em uma carta para ler sobre o Guardião e escolhê-lo.' : 'Passe o mouse sobre uma carta para ler sobre o Guardião; clique para escolher.'; const box = $('guardian-cards'), start = $('btn-start'); box.replaceChildren(); start.disabled = true;
  const pick = g => { chosen = g; box.querySelectorAll('.gcard').forEach(b => { const on = b.dataset.id === g.id; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); }); start.disabled = false; audio.click(); $('guardian-trait').textContent = desc(g); };
  for (const g of GUARDIANS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gcard'; b.dataset.id = g.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.innerHTML = '<img alt="Carta de ' + g.name + '" src="' + cartaUrl(g.id) + '"><span class="cap"><strong>' + g.name + '</strong><em>' + g.role + '</em></span>';
    b.onclick = () => pick(g); b.onmouseenter = b.onfocus = () => { $('guardian-trait').textContent = desc(g); }; box.append(b);
  }
  box.onmouseleave = () => { $('guardian-trait').textContent = chosen ? desc(chosen) : hintTxt; };
  $('guardian-trait').textContent = hintTxt;
  start.onclick = () => {
    if (!chosen) return;
    const nick = ($('nick').value.trim() || chosen.name).slice(0, 18);
    state.s.name = nick; state.s.guardian = chosen.id; state.s.cloak = chosen.cloak; state.s.cloakId = chosen.id; state.s.created = true; state.save();
    startPlay({ fresh: true, intro: true });
  };
}
function startPlay({ fresh = false, intro = false } = {}) {
  mode = 'play'; showOnly(null); ui.hud(true); $('btn-finale').hidden = !state.s.seenFinale;
  const s = state.s;
  player.setAppearance({ cloak: s.cloak });
  const pos = !fresh && s.pos ? s.pos : intro ? ALDREN_START : SPAWN;
  player.setPose(new THREE.Vector3(pos.x, 0, pos.z), pos.yaw ?? SPAWN.yaw, 0);
  player.checkpoint.set(pos.x, 0, pos.z);
  player.enabled = true; handsPass.enabled = true;
  if (s.guardian) ui.setPlayerPortrait(retratoUrl(s.guardian));
  else ui.setPlayerPortrait(renderBust(renderer, { skin: '#e8b88d', hairStyle: 'short', hair: '#4a3020', top: '#e9d9b0', cloak: s.cloak }, 96, 96, '#d9a15a'));
  ui.updateHUD(); interact.refresh(); audio.questAccept?.();
  if (intro) {
    setTimeout(() => ui.banner('Porto dos Ventos', 'Aldren chama você.', 3200), 400);
    setTimeout(() => {   // a primeira missão abre sozinha ~1 s depois que o controle é liberado (dá para fechar com "Depois"); vale também no toque
      const q = engine.byId.E01;
      if (mode !== 'play' || ui.isModal() || !q || engine.status(q) !== 'available' || suspended || document.querySelector('.cn-root')) return;
      state.once('met', 0); interact.talkNpc('aldren');
    }, 1000);
  }
  else if (fresh) setTimeout(() => ui.banner('Porto dos Ventos', 'Explore. Alguém precisa de ajuda.', 5200), 600);
  else ui.banner('Bem-vindo de volta, ' + s.name, 'Continue sua jornada', 3600);
  requestLock();
}
function gotoTitle() {
  mode = 'title'; showOnly('title'); ui.hud(false); handsPass.enabled = false; player.enabled = false; releaseLock();
  $('btn-continue').hidden = !state.hasSave(); $('btn-finale').hidden = !state.s.seenFinale;
}
$('btn-new').onclick = e => { e.stopPropagation(); newGame(); };
$('btn-continue').onclick = async e => { e.stopPropagation(); enterFullscreen(); await startAudio(); audio.click(); state.load(); fog = Object.assign(fog, new FogOfWar(state.s.fog)); applyWorldState(); startPlay(); };
$('title').addEventListener('click', async () => { await startAudio(); });
$('btn-resume').onclick = () => ui.closeModal();
$('btn-howto').onclick = () => ui.openModal('howto');
$('btn-finale').onclick = async () => { ui.closeModal(true); await startAudio(); await playEnding(true); };
$('btn-prologue').onclick = async () => { ui.closeModal(true); const prev = mode; mode = 'prologue'; await startAudio(); await runPrologue(); mode = 'play'; ui.hud(true); requestLock(); };
$('btn-title').onclick = () => { ui.closeModal(true); ui.setModal(null); state.save(); gotoTitle(); };
{ // painel do professor: turma, código anônimo e exportação do registro de pesquisa
  const sync = () => { const m = Research.meta(); $('r-turma').value = m.turma || ''; $('r-codigo').value = Research.ensureCode(); const n = Research.count(); $('r-count').textContent = n + (n === 1 ? ' resposta registrada' : ' respostas registradas'); };
  $('r-turma').oninput = () => Research.setMeta({ turma: $('r-turma').value.trim() });
  $('r-codigo').oninput = () => { const v = $('r-codigo').value.trim(); if (v) Research.setMeta({ codigo: v }); };
  $('btn-csv').onclick = () => { if (!Research.count()) { $('r-count').textContent = 'Nada para exportar ainda'; return; } Research.download(); };
  $('btn-csv-clear').onclick = () => { if (Research.count() && confirm('Apagar o registro de pesquisa deste navegador? Exporte o CSV antes.')) { Research.clear(); sync(); } };
  new MutationObserver(() => { if (!$('pause').hidden) sync(); }).observe($('pause'), { attributes: true, attributeFilter: ['hidden'] });
}
{ // "Apagar progresso" sempre pede confirmação dentro do menu
  const ask = $('reset-ask'), first = $('btn-reset'), closeAsk = () => { ask.hidden = true; first.hidden = false; };
  first.onclick = () => { first.hidden = true; ask.hidden = false; $('btn-reset-no').focus(); };
  $('btn-reset-no').onclick = closeAsk; $('btn-reset-yes').onclick = () => { state.reset(); location.reload(); };
  new MutationObserver(() => { if ($('pause').hidden) closeAsk(); }).observe($('pause'), { attributes: true, attributeFilter: ['hidden'] });
}
{ // Texto maior (+20%): diálogos, questões, rastreador e avisos; salvo no navegador
  const apply = on => { document.body.classList.toggle('bigtext', on); document.querySelectorAll('#textsize [data-ts]').forEach(b => b.classList.toggle('on', (b.dataset.ts === '1') === on)); };
  let on = false; try { on = localStorage.getItem('reino3d-textomaior') === '1'; } catch {} apply(on);
  document.querySelectorAll('#textsize [data-ts]').forEach(b => b.onclick = () => { const v = b.dataset.ts === '1'; apply(v); try { localStorage.setItem('reino3d-textomaior', v ? '1' : '0'); } catch {} });
}
document.querySelectorAll('#quality [data-q]').forEach(b => b.onclick = () => applyQuality(b.dataset.q, true));
for (const [id, kind] of [['vol-music', 'music'], ['vol-amb', 'amb'], ['vol-sfx', 'sfx']]) $(id).oninput = e => audio.setVolume(kind, +e.target.value / 100);
$('sens').oninput = e => { player.lookSens = 0.0012 + (+e.target.value / 100) * 0.0022; };

// ---------- mapa ----------
function drawMap() {
  const cv = $('map-canvas'), wps = interact.visibleWaypoints(), marks = interact.npcMarks();
  mapView.drawFull(cv, player.pos.x, player.pos.z, player.yaw, wps, marks, state.s.forest.bridge, fog);
}

// ---------- câmera de diálogo (enquadra o NPC como nas conversas de missão do WoW) ----------
const _up = new THREE.Vector3(0, 1, 0), _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _head = new THREE.Vector3(), _dir = new THREE.Vector3(), _right = new THREE.Vector3(), _cp = new THREE.Vector3(), _tg = new THREE.Vector3(), _fw = new THREE.Vector3();
function dialogShot(dt) {
  const dn = ui.modal === 'dialog' && ui.dialogNpc ? npcs.byId[ui.dialogNpc] : null;
  if (dn) shotNpc = dn;
  shotW = clamp(shotW + (dn ? dt * 1.6 : -dt * 2.2), 0, 1);
  handsPass.enabled = mode === 'play' && shotW < 0.12;
  if (shotW <= 0.001 || !shotNpc) return;
  const gp = shotNpc.group.position;
  _head.set(gp.x, gp.y + shotNpc.height * 0.9, gp.z);
  _dir.set(player.pos.x - gp.x, 0, player.pos.z - gp.z); if (_dir.lengthSq() < 1e-4) _dir.set(0, 0, 1); _dir.normalize();
  _fw.copy(_dir).negate(); _right.crossVectors(_fw, _up).normalize();
  const wide = window.innerWidth >= 900 && window.innerWidth / window.innerHeight > 1.5;
  _cp.copy(_head).addScaledVector(_dir, wide ? 2.5 : 1.9).addScaledVector(_right, wide ? -0.2 : 0); _cp.y += 0.04;
  _tg.copy(_head).addScaledVector(_right, wide ? 1.55 : 0); _tg.y -= wide ? 0.0 : 0.7;   // telas quase quadradas: o painel ocupa a metade de baixo, então o rosto fica no terço de cima
  _m4.lookAt(_cp, _tg, _up); _q4.setFromRotationMatrix(_m4);
  const e = shotW * shotW * (3 - 2 * shotW);
  camera.position.lerp(_cp, e); camera.quaternion.slerp(_q4, e); camera.updateMatrixWorld(true);
}

// ---------- laço ----------
const flyPath = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-70, 15, 140), new THREE.Vector3(-20, 11, 112), new THREE.Vector3(30, 9, 92), new THREE.Vector3(70, 14, 66), new THREE.Vector3(40, 20, 22),
  new THREE.Vector3(-10, 24, 0), new THREE.Vector3(-60, 18, 22), new THREE.Vector3(-90, 14, 70),
], true, 'catmullrom', 0.4);
const tmpV = new THREE.Vector3(), tmpL = new THREE.Vector3();
let last = performance.now(), hudAcc = 0, zoneName = '', saveAcc = 0;

let frameNo = 0, perfEl = null, pF = 0, pT = 0;
function perfTick(now) {
  pF++; if (now - pT < 500) return;
  const i = renderer.info;
  perfEl.textContent = `${Math.round(pF * 1000 / (now - pT))} fps | calls ${i.render.calls} | tris ${(i.render.triangles / 1000).toFixed(0)}k | geo ${i.memory.geometries} | tex ${i.memory.textures}`;
  pF = 0; pT = now;
}
/** Humor do ar: ilha atual (névoa, luz) e fator de floresta (some nas ilhas). */
function worldMood(fp, dt) {
  const isl = islandAt(fp.x, fp.z);
  atm.setMood(isl && MOODS[isl.id] ? isl.id : null);
  islandMix += ((isl ? 1 : 0) - islandMix) * Math.min(1, dt * 2.2);
  forestRaw = smoothstep(-24, -46, fp.z); forestF = forestRaw * (1 - islandMix);
  return isl;
}
function frame(now) {
  requestAnimationFrame(frame);
  if (suspended || !renderer) { guide?.hide(); last = now; return; }
  const raw = now - last, dt = Math.max(0, Math.min(0.05, raw / 1000)); last = now; clock.t += dt; const t = clock.t;
  timeUniform.value = t;
  const play = mode === 'play';
  if (play) { state.s.playTime += dt; if (autoQ.on) autoFps(raw); }

  if (play) {
    player.update(dt, ui.isModal());
    dialogShot(dt);
  } else {
    titleT += dt * 0.011;
    flyPath.getPointAt(titleT % 1, tmpV); camera.position.copy(tmpV);
    flyPath.getPointAt((titleT + 0.035) % 1, tmpL); tmpL.y = lerp(tmpV.y, 9, 0.7) - 1; camera.lookAt(tmpL.x * 0.6 + 8, 9, tmpL.z * 0.6 - 10 + 30);
  }
  const fp = play ? player.pos : camera.position;
  worldMood(fp, dt);
  atm.setZone(forestF); atm.update(dt, fp, camera);
  cloudSea.userData.update(camera.position, atm.fog);
  fxUniforms.uCam.value.copy(camera.position); fxUniforms.uForest.value = forestF; gradePass.uniforms.uForest.value = forestF;
  zones.update(camera.position); terrainMesh.userData.update(camera.position); culler?.update(camera.position); if (play && occl) occl.update(camera.position, T.terrainHeight(camera.position.x, camera.position.z)); else occl?.update(camera.position, -1e3, 1); portCull?.update(camera, play && camera.position.z < -32);
  port.update(t); port.barrier.uniforms.uTime.value = t;
  if (gateAnim > 0 && gateAnim < 1) { gateAnim = Math.min(1, gateAnim + dt * 0.6); port.barrier.uniforms.uOpen.value = gateAnim; }
  forest.update(t, dt, camera, forestRaw);
  bridges.update(dt); if (aldeia.group.visible) aldeia.update(t, dt, camera); if (forja?.group.visible) forja.update(t, dt, camera); leste?.update(t, dt, camera);
  bay.userData.update(dt); gulls.userData.update(t);
  if (window.__cam) { camera.position.set(...window.__cam.p); camera.lookAt(...window.__cam.t); camera.updateMatrixWorld(true); }
  if (askerQueue.length && frameNo % 3 === 0) spawnAskers();
  if (frameNo % 20 === 0) { syncAskers(); reapAskers(); }   // quem acabou de perguntar só sai quando o jogador se afasta ou olha para outro lado
  npcs.update(t, dt, camera.position, player.pos); voice?.update(dt); window.__glb?.forEach(c => c.update(dt));
  lanternPool.update(camera.position, t);
  burst?.update?.(dt);
  if (play) {
    interact.animate(t, dt); interact.discover(dt, t);
    const it = ui.isModal() ? null : interact.current();
    if (it) ui.prompt(it.label(), it.sub?.() || ''); else ui.prompt(null);
    touch?.update(!ui.isModal(), it);
    guide?.update(dt, { play: true });
    hudAcc += dt;
    if (hudAcc > 0.08) {
      hudAcc = 0;
      const wps = interact.visibleWaypoints();
      drawCompass($('compass'), player.yaw, player.pos.x, player.pos.z, wps);
      mapView.drawMini($('minimap'), player.pos.x, player.pos.z, player.yaw, wps, interact.npcMarks(), state.s.forest.bridge);
      const zn = zones.nameAt(player.pos.x, player.pos.z); if (zn !== zoneName) { zoneName = zn; ui.zoneLabel(zn); interact?.refresh?.(); }
      const isl = islandAt(player.pos.x, player.pos.z);
      if (isl && !state.s.areas['zona-' + isl.id]) { state.s.areas['zona-' + isl.id] = true; state.addXP(40, 'area'); audio.marker(); ui.banner(isl.name, 'Região descoberta  ·  +40 XP', 5200); state.save(); }
    }
    // som
    const dFount = Math.hypot(player.pos.x - L.PLAZA.x, player.pos.z - L.PLAZA.z);
    audio.setZone(1 - forestRaw, forestRaw, clamp(1 - dFount / 22, 0, 1), clamp(1 - Math.hypot(player.pos.x - L.LAGOON.x, player.pos.z - L.LAGOON.z) / 30, 0, 1));
    audio.tick();
    if (ui.modal === 'map' && Math.floor(t * 4) !== Math.floor((t - dt) * 4)) drawMap();
  } else { audio.tick?.(); touch?.update(false); guide?.update(dt, { play: false }); }
  // sombras: atualiza a cada N quadros (alta: 2, média: 3)
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = (frameNo++ % (quality === 'high' ? 2 : 3)) === 0;
  if (perfEl) renderer.info.reset();
  composer.render(dt);
  if (perfEl) perfTick(now);
}

// ---------- debug / testes ----------
window.__reino = {
  get state() { return state; }, get player() { return player; }, get ui() { return ui; }, get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; },
  get occl() { return occl; }, get quality() { return quality; }, get autoQ() { return autoQ; },
  get interact() { return interact; }, get guide() { return guide; }, get collision() { return collision; }, syncAskers: () => { syncAskers(); spawnAskers(true); }, get engine() { return engine; }, research: Research, get mode() { return mode; }, get npcs() { return npcs; }, get forest() { return forest; }, get port() { return port; }, get aldeia() { return aldeia; }, get forja() { return forja; }, get leste() { return leste; }, get bridges() { return bridges; }, get atm() { return atm; }, get zones() { return zones; }, ISLANDS, get collision() { return collision; }, get culler() { return culler; }, T, L,
  /** Mede UM quadro, por passe (sombra, mundo, reflexo aninhado, mãos, pós-processamento). Não depende de fps. */
  measure() {
    const R = renderer, rec = [], origR = R.render.bind(R), sm = R.shadowMap, origS = sm.render.bind(sm); let depth = 0;
    const prevReset = R.info.autoReset; R.info.autoReset = false; R.info.reset();
    R.render = function (sc, cam) { const c0 = R.info.render.calls, t0 = R.info.render.triangles; depth++; origR(sc, cam); depth--; rec.push({ pass: (sc.name || sc.type) + (R.getRenderTarget() ? '@rt' : '') + (depth ? ' (aninhado)' : ''), calls: R.info.render.calls - c0, tris: R.info.render.triangles - t0 }); };
    sm.render = function (l, sc, cam) { const c0 = R.info.render.calls, t0 = R.info.render.triangles; origS(l, sc, cam); rec.push({ pass: 'sombra', calls: R.info.render.calls - c0, tris: R.info.render.triangles - t0 }); };
    sm.needsUpdate = true; sm.autoUpdate = false;
    // sincroniza a cena com a pose atual (o laço pode estar lento demais para ter atualizado)
    player.update(0.016, true); worldMood(player.pos, 0.5); atm.setZone(forestF); atm.update(0.016, player.pos, camera); cloudSea.userData.update(camera.position, atm.fog);
    zones.update(camera.position); terrainMesh.userData.update(camera.position); culler?.update(camera.position, 1); occl?.update(camera.position, T.terrainHeight(camera.position.x, camera.position.z), 1); portCull?.update(camera, camera.position.z < -32); forest.update(clock.t, 0.016, camera, forestRaw); if (aldeia.group.visible) aldeia.update(clock.t, 0.016, camera); if (forja?.group.visible) forja.update(clock.t, 0.016, camera); leste?.update(clock.t, 0.016, camera); camera.updateMatrixWorld(true);
    composer.render(0.016);
    R.render = origR; sm.render = origS; R.info.autoReset = prevReset;
    const tot = rec.filter(r => !r.pass.includes('aninhado') || true).reduce((a, r) => ({ calls: a.calls + (r.pass.endsWith('(aninhado)') ? 0 : r.calls), tris: a.tris + (r.pass.endsWith('(aninhado)') ? 0 : r.tris) }), { calls: 0, tris: 0 });
    const shadow = rec.find(r => r.pass === 'sombra') || { calls: 0, tris: 0 };
    return { passes: rec, total: { calls: R.info.render.calls, tris: R.info.render.triangles }, shadow };
  },
  finale: () => state.restoreHeart() || playEnding(true),
  start(nick = 'Teste', guardian = 'lia') { const g = guardianById(guardian) || GUARDIANS[0]; state.s.name = nick; state.s.created = true; state.s.guardian = g.id; state.s.cloak = g.cloak; startPlay({ fresh: true }); },
  teleport(x, z, yaw = 0, pitch = 0) { player.setPose(new THREE.Vector3(x, 0, z), yaw, pitch); player.checkpoint.set(x, 0, z); },
  press(code, ms = 100) { const k = CODE[code] || code; player.keys.add(k); setTimeout(() => player.keys.delete(k), ms); },
  look(yaw, pitch = 0) { player.yaw = yaw; player.pitch = pitch; },
  interactNow: () => doInteract(), setQuality: applyQuality,
  /** Vitrine de NPCs (depuração/prints): coloca o preset à frente do jogador. */
  showNpc(preset, dist = 2.6, side = 0, name = preset) { const id = '_show_' + preset; if (npcs.byId[id]) return npcs.byId[id]; const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), x = player.pos.x + fx * dist - fz * side, z = player.pos.z + fz * dist + fx * side; return npcs.add({ id, preset, role: 'resident' }, { x, z }, player.yaw + Math.PI, { name, title: '' }); },
  async glbTest(name = 'Peasant') {
    const A = await import('./lib/assets.js?v=aed5dbba19');
    const c = await A.buildGLBCharacter({ sex: 'Male', outfit: name, hair: 'Hair_SimpleParted', height: 1.8 });
    if (!c) return 'falhou'; c.group.position.set(player.pos.x - Math.sin(player.yaw) * 2.5, player.pos.y, player.pos.z - Math.cos(player.yaw) * 2.5); c.group.rotation.y = player.yaw; scene.add(c.group);
    (window.__glb ||= []).push(c); c.play('talk'); return 'ok';
  },
};

(async function main() {
  try {
    let gl2 = null; try { gl2 = document.createElement('canvas').getContext('webgl2'); } catch {}
    if (!gl2) throw Object.assign(new Error('sem WebGL2'), { noGL: true });
    await build();
    $('loading').hidden = true;
    gotoTitle(); last = performance.now(); requestAnimationFrame(frame);
    window.__reino.ready = true;
    if (params.has('autostart')) { const g = guardianById(params.get('guardian')) || GUARDIANS[0]; state.s.name = 'Teste'; state.s.created = true; state.s.guardian = g.id; state.s.cloak = g.cloak; startPlay({ fresh: true }); }
  } catch (err) {
    console.error('Falha ao iniciar:', err);
    if (err.noGL) { $('loading').classList.add('err'); $('load-text').textContent = 'Este navegador não consegue mostrar o jogo 3D (falta o WebGL2, ou a placa de vídeo está desativada). Tente o Chrome ou o Edge atualizado, num computador. Se já estiver usando, ative a "aceleração por hardware" nas configurações do navegador.'; return; }
    $('load-text').textContent = 'Erro: ' + err.message;
  }
})();
