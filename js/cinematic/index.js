// O Reino Fragmentado: prologue cinematic. window.playPrologue(renderer, {audioCtx, worldScene, handoff, ...})
import * as THREE from 'three';
import { disposeAll, clearMatCache } from './util.js?v=d39fd54fb3';
import { clearTexCache } from './textures.js?v=d39fd54fb3';
import { LightRig, makeLightPool } from './lighting.js?v=d39fd54fb3';
import { VFX } from './vfx.js?v=d39fd54fb3';
import { UI } from './ui.js?v=d39fd54fb3';
import { Music } from './audio/music.js?v=d39fd54fb3';
import { Voice } from './narration.js?v=d39fd54fb3';
import { SetManager } from './sets/index.js?v=d39fd54fb3';
import { loadActorLib } from './actors3d.js?v=d39fd54fb3';
import { loadProps } from './props3d.js?v=d39fd54fb3';
import { Cast } from './actors.js?v=d39fd54fb3';
import { Director } from './director.js?v=d39fd54fb3';
import { Pintura } from './pintura.js?v=d39fd54fb3';
import { PROLOGUE_SHOTS, FINALE_SHOTS } from './shots.js?v=d39fd54fb3';

async function loadPost(renderer, scene, camera) {
  try {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js?v=d39fd54fb3'), import('three/addons/postprocessing/RenderPass.js?v=d39fd54fb3'),
      import('three/addons/postprocessing/UnrealBloomPass.js?v=d39fd54fb3'), import('three/addons/postprocessing/OutputPass.js?v=d39fd54fb3')]);
    const size = renderer.getSize(new THREE.Vector2());
    const composer = new EffectComposer(renderer); composer.setPixelRatio(renderer.getPixelRatio());
    const rp = new RenderPass(scene, camera); composer.addPass(rp);
    const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.4, 0.6, 0.85); composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return { composer, rp, bloom, setBloom(s, r, t) { bloom.strength = s; bloom.radius = r; bloom.threshold = t; }, render(dt) { composer.render(dt); }, setSize(w, h) { composer.setSize(w, h); bloom.setSize(w / 2, h / 2); },
      dispose() { composer.passes.forEach(p => p.dispose && p.dispose()); composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); } };
  } catch (e) { console.warn('[cine] post-processing unavailable, using sprite halos only', e); return null; }
}

function playFilm(renderer, opts = {}, SHOTS = PROLOGUE_SHOTS) {
  return new Promise(resolve => {
    let done = false; const state = { skipped: false, lastShot: '' };
    const saved = { tm: renderer.toneMapping, ex: renderer.toneMappingExposure, sm: renderer.shadowMap.enabled, smt: renderer.shadowMap.type, pr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()), clearA: renderer.getClearAlpha(), clearC: renderer.getClearColor(new THREE.Color()).clone(), ac: renderer.autoClear, cs: renderer.outputColorSpace, anim: null };
    let pint, ui, music, voice, director, sets, vfx, post, scene, camera, rig, cast, lights, onKey, onClick, onResize, lastNext = 0, onSkipEvt;
    const handoff = Object.assign({ position: [0, 1.65, 0], quaternion: [0, 0, 0, 1], fov: 70 }, opts.handoff || {});
    const finish = (skipped) => {
      if (done) return; done = true; state.skipped = !!skipped;
      try { renderer.setAnimationLoop(null); } catch (e) { /* */ }
      try { window.removeEventListener('keydown', onKey, true); window.removeEventListener('pointerdown', onClick, true); window.removeEventListener('resize', onResize); window.removeEventListener('reino:skip-prologue', onSkipEvt); window.removeEventListener('reino:skip-finale', onSkipEvt); window.removeEventListener('reino:skip-prologue', earlySkip); window.removeEventListener('reino:skip-finale', earlySkip); } catch (e) { /* */ }
      try { voice && voice.dispose(); music && music.dispose(); sets && sets.dispose(); vfx && vfx.dispose(); post && post.dispose(); pint && pint.dispose(); ui && ui.dispose(); disposeAll(); clearMatCache(); clearTexCache(); rig && rig.dispose(); } catch (e) { console.warn('[cine] cleanup', e); }
      try { renderer.toneMapping = saved.tm; renderer.toneMappingExposure = saved.ex; renderer.shadowMap.enabled = saved.sm; renderer.shadowMap.type = saved.smt; renderer.setPixelRatio(saved.pr); renderer.setSize(saved.size.x, saved.size.y, false); renderer.setClearColor(saved.clearC, saved.clearA); renderer.autoClear = saved.ac; renderer.outputColorSpace = saved.cs; } catch (e) { /* */ }
      const cam = { position: handoff.position, quaternion: handoff.quaternion, fov: handoff.fov };
      resolve({ skipped: state.skipped, lastShot: state.lastShot, camera: cam });
    };
    // Esc / skip pedido enquanto o filme ainda carrega: guarda e aplica assim que o diretor existir (antes, o pedido se perdia ou o filme aparecia depois)
    let skipEarly = false; const earlySkip = () => { if (director) hardSkipRef(); else skipEarly = true; }; let hardSkipRef = () => {};
    window.addEventListener('reino:skip-prologue', earlySkip); window.addEventListener('reino:skip-finale', earlySkip);
    (async () => {
      try {
        const fast = !!opts.fast || /[?&]cineFast=1/.test(location.search);
        renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.autoClear = true; renderer.setClearColor('#000000', 1);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, document.body.classList.contains('touch') ? 1 : 1.5));
        const parent = renderer.domElement.parentElement || document.body;
        scene = new THREE.Scene(); const sz = renderer.getSize(new THREE.Vector2());
        camera = new THREE.PerspectiveCamera(40, sz.x / sz.y, 0.05, 3000); scene.add(camera);
        rig = new LightRig(scene); lights = makeLightPool(scene, 4);
        ui = new UI(parent); ui.onSkip(() => window.dispatchEvent(new Event('reino:skip-prologue'))); const touch = document.body.classList.contains('touch'); ui.hint(touch ? 'Toque na tela: próximo plano · Pular ▸ no canto' : 'Espaço / clique: próximo plano · Esc: pular', 7000);
        const audioCtx = opts.audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') { try { await audioCtx.resume(); } catch (e) { /* */ } }
        const mute = opts.mute || {}; music = new Music(audioCtx, mute); voice = new Voice(audioCtx, music, ui, { mute: mute.voice, speechRate: opts.speechRate, fast }); ui.progress(0.2); await voice.init(); ui.progress(0.4);
        vfx = new VFX(scene, {}); cast = new Cast();
        try { await Promise.all([loadActorLib(), loadProps()]); } catch (e) { console.warn('[cine] rigged actors unavailable, using primitive rig', e); }
        ui.progress(0.7); post = await loadPost(renderer, scene, camera); ui.progress(0.85);
        opts.handoff = handoff; sets = new SetManager({ scene, vfx, lights, rig, camera, opts, cast, renderer });
        const debug = opts.debug || null;
        pint = new Pintura(scene, renderer); ui.progress(0.95);
        director = new Director({ pint, renderer, scene, camera, rig, vfx, ui, music, voice, sets, cast, lights, post, opts: { ...opts, fast, hud: opts.hud || /[?&]cineHud=1/.test(location.search) }, viewH: sz.y * renderer.getPixelRatio(),
          render: () => { if (director.noRender) return; if (post) post.render(1 / 60); else renderer.render(scene, camera); } });
        director.render = () => { if (director.noRender) return; if (post) post.render(1 / 60); else renderer.render(scene, camera); };
        if (post) post.setSize(sz.x, sz.y);
        onResize = () => { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, true); camera.aspect = w / h; camera.updateProjectionMatrix(); post && post.setSize(w, h); director.viewH = h * renderer.getPixelRatio(); };
        window.addEventListener('resize', onResize);
        const hardSkip = () => { try { ui.hideNow(); director.noRender = true; director.skip(); } catch (e) { /* */ } };
        hardSkipRef = hardSkip; window.removeEventListener('reino:skip-prologue', earlySkip); window.removeEventListener('reino:skip-finale', earlySkip);
        onSkipEvt = () => hardSkip(); window.addEventListener('reino:skip-prologue', onSkipEvt); window.addEventListener('reino:skip-finale', onSkipEvt);
        onKey = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); hardSkip(); } else if (e.code === 'Space') { e.preventDefault(); e.stopPropagation(); const n = performance.now(); if (n - lastNext > 250) { lastNext = n; director.next(); } } };
        onClick = (e) => { if (e.target && e.target.closest && e.target.closest('[data-cine-ignore]')) return; const n = performance.now(); if (n - lastNext > 250) { lastNext = n; director.next(); } };
        window.addEventListener('keydown', onKey, true); window.addEventListener('pointerdown', onClick, true);
        // frame loop with adaptive pixel ratio
        let last = performance.now(), acc = 0, nAcc = 0, lowered = false;
        const loop = () => {
          const now = performance.now(); let dt = (now - last) / 1000; last = now;
          if (debug && debug.fixedStep) dt = debug.fixedStep; dt = Math.min(dt, 0.05);
          acc += dt; nAcc++; if (acc > 2) { const avg = acc / nAcc; if (avg > 0.022 && !lowered && renderer.getPixelRatio() > 1) { lowered = true; renderer.setPixelRatio(1); post && post.setSize(window.innerWidth, window.innerHeight); director.viewH = window.innerHeight; } acc = 0; nAcc = 0; }
          try { director.frame(dt); } catch (e) { console.error('[cine] frame error', e); }
        };
        renderer.setAnimationLoop(loop);
        if (debug) window.__cine = { director, ui, sets, vfx, cast, camera, scene, renderer, rig, music, voice, shots: SHOTS };
        if (skipEarly) hardSkip();
        let start = 0; const sa = opts.startAt; if (sa != null) { start = typeof sa === 'number' ? sa : Math.max(0, SHOTS.findIndex(s => s.id === sa)); }
        const res = await director.run(opts.only ? SHOTS.slice(0, start + 1) : SHOTS, start);
        state.lastShot = res.lastShot; const skipped = director.skipFlag;
        if (skipped) { await ui.fade(1, 0.4); finish(true); return; }
        // hand-off: camera already at handoff; resolve on final frame
        finish(false);
      } catch (e) { console.error('[cine] fatal', e); try { state.skipped = true; } catch (_) { /* */ } finish(true); }
    })();
  });
}
export function playPrologue(renderer, opts = {}) { return playFilm(renderer, opts, PROLOGUE_SHOTS); }
// Finale: chapters IV and V, played when the player restores the Heart. Same contract as playPrologue.
export function playFinale(renderer, opts = {}) { return playFilm(renderer, opts, FINALE_SHOTS); }
window.playPrologue = playPrologue; window.playFinale = playFinale;
export default playPrologue;
