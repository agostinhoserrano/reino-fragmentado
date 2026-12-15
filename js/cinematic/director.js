// Timeline runner: shot clock, beats, events, transitions, voice plan, skip/next.
import * as THREE from 'three';
import { clamp, lerp, ease, v3 } from './util.js?v=aed5dbba19';
import { stateOf, lerpState } from './lighting.js?v=aed5dbba19';
import { evalCamera, applyCamera } from './camera.js?v=aed5dbba19';
import { SHADOW_EXTENT } from './sets/index.js?v=aed5dbba19';

const stateCache = new Map();
function cachedState(spec) { const k = typeof spec === 'string' ? spec : JSON.stringify(spec); let s = stateCache.get(k); if (!s) { s = stateOf(spec); stateCache.set(k, s); } return s; }

export class Director {
  constructor(env) {
    Object.assign(this, env); // renderer, scene, camera, rig, vfx, ui, music, voice, sets, cast, opts, lights, render(), post
    this.shot = null; this.running = false; this.advanceFlag = false; this.skipFlag = false; this.tShot = 0; this.D = 1; this.beat = null; this.fired = new Set(); this.curSets = []; this.simT = 0; this.last = { skipped: false, lastShot: '' };
    this.lightningTimes = []; this.lastCam = null; this.handoffMode = false; this.timeScale = 1;
  }
  seek(f) { this.noRender = true; const target = f * this.D; let n = 0; while (this.tShot < target && n++ < 4000) this.frame(1 / 30); this.noRender = false; this.frame(0.0001); }
  next() { this.advanceFlag = true; }
  skip() { this.skipFlag = true; this.advanceFlag = true; }

  async run(shots, startIndex = 0) {
    const ui = this.ui;
    for (let i = startIndex; i < shots.length; i++) {
      if (this.skipFlag) break;
      const shot = shots[i];
      this.lookahead = shots.slice(i + 1, i + 4);
      try { await this.runShot(shot, shots[i - 1], shots[i + 1]); } catch (e) { console.error('[cine] shot failed', shot.id, e); this.endShot(); }
      this.last.lastShot = shot.id;
      this.sets.release(this._keepSets(shot, this.lookahead));
    }
    return this.last;
  }
  _keepSets(shot, next) { const s = new Set(); const add = sh => { (sh.beats || []).forEach(b => { if (b.set) { s.add(b.set); (b.with || (b.set === 'torre' && sh.id !== 'H0' ? ['reino'] : [])).forEach(x => s.add(x)); } }); }; add(shot); next.slice(0, 2).forEach(add); return [...s]; }

  async prepareVoice(shot) {
    const v = shot.voice || {}; const items = [];
    const mk = (src, kind) => src && ({ id: src.id, text: src.text, speaker: src.speaker || 'Narrador', kind });
    const title = mk(v.title, 'title'), narr = mk(v.narr, 'narr'), dlg = mk(v.dlg, 'dlg');
    for (const it of [title, narr, dlg]) if (it) await this.voice.prepare(it);
    const listed = shot.minDuration; let end = 0;
    if (title) { title.start = 0.5; title.silent = true; items.push(title); end = title.start + title.dur; }
    if (v.dlg && v.dlg.when === 'start') { dlg.start = 0.8; items.push(dlg); end = dlg.start + dlg.dur; }
    if (narr) { narr.start = v.dlg && v.dlg.when === 'start' ? end + 0.6 : Math.max(0.6, (v.narr.at || 0) * listed); items.push(narr); end = narr.start + narr.dur; }
    if (dlg && v.dlg.when !== 'start') { dlg.start = end + 0.9; items.push(dlg); end = dlg.start + dlg.dur; }
    const D = Math.max(listed, end + (title ? 0.8 : 1.2));
    return { items, D };
  }

  async runShot(shot, prev, nextShot) {
    const { ui, music, voice, rig, vfx } = this;
    const fast = this.opts.fast;
    const { items, D: Dv } = await this.prepareVoice(shot);
    if (this.pint) { for (const b of shot.beats) if (b.paint) await this.pint.load(b.paint); for (const nx of (this.lookahead || []).slice(0, 2)) for (const b of (nx.beats || [])) if (b.paint) this.pint.load(b.paint).catch(() => { }); }
    let D = fast ? Math.min(shot.minDuration, 4) : Dv; this.D = D; this.shot = shot; this.tShot = 0; this.fired = new Set(); this.beat = null; this.advanceFlag = false; this.simT = 0; this.firedBeats = new Set();
    this.timeScale = 1; this.lightningTimes = (shot.lightning || []).map(f => f); this.lightningDone = new Set();
    // pre-build sets used by this shot (lazy, behind the black)
    const need = [...new Set((shot.beats || []).flatMap(b => [b.set, ...(b.with || (b.set === 'torre' && shot.id !== 'H0' ? ['reino'] : []))]))].filter(Boolean);
    need.forEach(n => this.sets.get(n));
    ui.clearShot(); this.timeScale = 1;
    // voice plan
    if (fast) voice.setPlan([]); else voice.setPlan(items.filter(i => true)); this._planSilent = new Set(items.filter(i => i.silent));
    if (shot.kind === 'card') ui.card(shot.cardText, D, shot.cardTint);
    if (shot.kind === 'title') ui.title(shot.title1, shot.title2);
    // preload next shot voices
    if (nextShot && nextShot.voice && !fast) { const ids = [nextShot.voice.title, nextShot.voice.narr, nextShot.voice.dlg].filter(Boolean).map(x => x.id); voice.preload(ids); }
    // initial apply of first beat so the frame is correct before fade-in
    this.t0Audio = this.music.now + 0.08;
    const S = { t0: this.t0Audio, D, at: f => this.t0Audio + f * D, flavour: shot.music && shot.music.flavour, sting: shot.music && shot.music.sting, stingAt: shot.music && shot.music.stingAt };
    if (shot.music && shot.music.cue && !fast) music.startCue(shot.music.cue, S);
    if (shot.music && shot.music.hits && !fast) for (const h of shot.music.hits) { const tt = S.at(h.at); if (h.name === 'taiko') music.taiko(tt, h.vel || 1, h.pitch || 1); else if (h.name === 'toll') music.toll(tt, h.note || 'D3'); else if (h.name === 'bell') music.bell(music.bus || music.mix, h.f || 293.66, tt, 4, 0.25); }
    this.running = true; this.frame(0); // set up first frame
    const tin = shot.transitionIn;
    if (tin === 'cut') ui.fadeInstant(0); else await ui.fade(0, shot.fadeIn ?? 0.25);
    this.tShot = 0;
    await new Promise(res => { this.finish = res; });
    // transition out
    const tout = shot.transitionOut || { type: 'fade', seconds: 0.2 };
    if (tout.type !== 'cut' && !this.skipFlag) { const sec = this.advanceFlag && !this.naturalEnd ? 0.2 : (tout.seconds || 0.2); if (this.opts.keepFadeFinal && shot.kind === 'handoff') { } else await ui.fade(1, sec); }
    else if (tout.type === 'cut') ui.fadeInstant(0);
    this.endShot();
  }
  endShot() {
    this.running = false; this.voice.stop(); this.ui.clearShot(); this.vfx.reset(); this.lights.releaseAll(); this.cast.hideAll();
    for (const n in this.sets.sets) { const s = this.sets.sets[n]; s.endShot && s.endShot(); }
    this.beat = null; this.timeScale = 1; this.rig.flashT = -1; this.ui.mode(false); if (this.pint) this.pint.hide(); this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  }

  // ---------------- per-frame ----------------
  frame(dt) {
    if (!this.shot) return;
    const shot = this.shot; const ts = this.timeScale;
    const sdt = dt * ts; this.simT += sdt;
    if (this.running) this.tShot += dt;
    const f = clamp(this.tShot / this.D, 0, 1);
    // voice + subtitles
    if (this.running && !this.opts.fast) { this.voice.update(this.tShot); }
    // pick beat
    const beats = shot.beats; let beat = beats[beats.length - 1]; for (const b of beats) if (f >= b.from && f < b.to) { beat = b; break; }
    if (beat !== this.beat) { this.enterBeat(beat, f); }
    const bk = clamp((f - beat.from) / Math.max(1e-6, beat.to - beat.from));
    const bt = Math.max(0, this.tShot - beat.from * this.D); const bT = (beat.to - beat.from) * this.D;
    // lighting
    const L = beat.light; let st;
    if (L && L.from) { const k = ease(L.ease || 'linear', clamp((f - (L.lerp ? L.lerp[0] : beat.from)) / ((L.lerp ? L.lerp[1] : beat.to) - (L.lerp ? L.lerp[0] : beat.from)))); st = lerpState(cachedState(L.from), cachedState(L.to), k); }
    else if (L && L.shotFrom) { st = lerpState(cachedState(L.shotFrom), cachedState(L.shotTo), clamp(f)); }
    else st = cachedState(L || 'auroraDia');
    if (beat.exposure) { st = { ...st, exposure: lerp(beat.exposure[0], beat.exposure[1], ease(beat.exposureEase || 'linear', bk)) }; }
    if (beat.lightMod) { st = { ...st }; beat.lightMod(st, f, bk); }
    this.rig.apply(st); this.renderer.toneMappingExposure = beat.paint ? 1 : st.exposure; this.post && (beat.paint ? this.post.setBloom(beat.paint.bloom ?? 0.22, 0.5, beat.paint.bloomT ?? 0.82) : this.post.setBloom(st.bloomS, st.bloomR, st.bloomT));
    // camera
    const setOrigin = beat.set ? this.sets.origin(beat.set) : new THREE.Vector3();
    let cs;
    if (beat.paint) { const fi = clamp(this.tShot / 0.5) * clamp((this.D - this.tShot) / 0.4 + 0.0001, 0, 1); const aspect = this.camera.aspect; this.pint.camera(this.camera, bk, aspect); this.pint.setFade(1); this.pint.update(sdt, bk); cs = { pos: this.camera.position.clone(), look: new THREE.Vector3() }; }
    else { cs = evalCamera(beat.camera, bk, bt, bT, setOrigin, this.simT);
    applyCamera(this.camera, cs); }
    this.lastCam = cs;
    if (beat.handoff) this._handoffBlend(beat, f);
    // events
    const evs = shot.events || [];
    for (let i = 0; i < evs.length; i++) { const e = evs[i]; if (!this.fired.has(i) && f >= e.at) { this.fired.add(i); try { this.fire(e, beat); } catch (err) { console.warn('[cine] event', e.do, err); } } }
    (beat.events || []).forEach((e, i) => { const key = beat.from + ':' + i; if (!this.fired.has(key) && f >= (e.at)) { this.fired.add(key); try { this.fire(e, beat); } catch (err) { console.warn('[cine] event', e.do, err); } } });
    // lightning flashes
    (shot.lightning || []).forEach((lf, i) => { if (!this.lightningDone.has(i) && f >= lf) { this.lightningDone.add(i); this.rig.flash(beat.lightScale || 1); const o = this.camera.position; this.vfx.bolt([o.x + (Math.random() - 0.5) * 60, o.y + 70, o.z - 40 - Math.random() * 40], [o.x + (Math.random() - 0.5) * 60, o.y - 10, o.z - 50 - Math.random() * 40]); this.music.thunder(this.music.now + 0.5 + Math.random(), beat.lightScale || 1); } });
    // sets / actors / fx update
    const active = this.curSets; this.sets.update(sdt, this.simT, this.camera.position, active);
    this.cast.update(sdt, this.simT, this.camera, this.voice.cur && this.voice.cur.speaker);
    const vp = this.vfx; vp.viewH = this.viewH; vp.update(dt, this.camera, sdt);
    this.rig.update(dt, this.camera.position);
    if (beat.heartGlow && this.sets.has('torre')) { const h = this.sets.get('torre').heart; h.setGlow(lerp(beat.heartGlow.light[0], beat.heartGlow.light[1], ease(beat.heartGlow.ease || 'linear', bk)), lerp(beat.heartGlow.emissive[0], beat.heartGlow.emissive[1], ease(beat.heartGlow.ease || 'linear', bk))); }
    // rim light on close-ups
    this.updateRim(beat, cs);
    // end condition
    if (this.running) {
      const voiceBusy = this.voice.busy && this.tShot < this.D + 6;
      if (this.advanceFlag) { this.advanceFlag = false; this.naturalEnd = false; this.finish && this.finish(); this.finish = null; }
      else if (this.tShot >= this.D && !voiceBusy) { this.naturalEnd = true; this.finish && this.finish(); this.finish = null; }
    }
    if (this.opts.hud) this.ui.hud(`${shot.id}  beat ${beats.indexOf(beat)}  f=${f.toFixed(2)}  t=${this.tShot.toFixed(1)}/${this.D.toFixed(1)}\ncalls ${this.renderer.info.render.calls}  tris ${this.renderer.info.render.triangles}\nfps ${(1 / Math.max(dt, 1e-4)).toFixed(0)}`);
    this.render();
  }
  _handoffBlend(beat, f) { // last part of F1: blend the camera onto the gameplay spawn pose exactly
    const h = this.opts.handoff; const k = ease('easeInOutCubic', clamp((f - beat.handoff.from) / (1 - beat.handoff.from))); const cam = this.camera;
    const tp = new THREE.Vector3(...h.position), tq = new THREE.Quaternion(...h.quaternion);
    cam.position.lerp(tp, k); cam.quaternion.slerp(tq, k); const fv = lerp(cam.fov, h.fov || 70, k); if (Math.abs(cam.fov - fv) > 1e-4) { cam.fov = fv; cam.updateProjectionMatrix(); }
    if (f >= 0.9999) { cam.position.copy(tp); cam.quaternion.copy(tq); cam.fov = h.fov || 70; cam.updateProjectionMatrix(); }
  }
  updateRim(beat, cs) {
    const rim = this.rig.rim; const d = cs.pos.distanceTo(cs.look);
    if ((beat.rim ?? (d < 4.2 && (beat.actors && beat.actors.length))) && beat.rim !== false) { rim.intensity = 1.2; rim.position.copy(cs.look).add(new THREE.Vector3().subVectors(cs.look, cs.pos).setY(0).normalize().multiplyScalar(8)).add(new THREE.Vector3(0, 6, 0)); rim.target.position.copy(cs.look); rim.target.updateMatrixWorld(); }
    else rim.intensity = 0;
  }
  enterBeat(beat, f) {
    this.beat = beat; const shot = this.shot; const sets = this.sets;
    if (beat.paint && !beat.camera) beat.camera = { type: 'static', pos: [0, 0, 1], look: [0, 0, 0], fov: 40 };
    if (beat.cameraFn) beat.camera = beat.cameraFn(this._ctx(beat));
    const withs = beat.with || (beat.set === 'torre' && shot.id !== 'H0' ? ['reino'] : []);
    this.curSets = [beat.set, ...withs].filter(Boolean); sets.show(this.curSets);
    const main = beat.set ? sets.get(beat.set) : null;
    // set state
    if (beat.set && beat.state != null) main.setState && main.setState(beat.state, beat);
    if (beat.setState) for (const [n, st] of Object.entries(beat.setState)) { sets.get(n).setState && sets.get(n).setState(st, beat); }
    if (beat.kit && main.setKit) main.setKit(beat.kit, beat.kitState, beat);
    if (beat.dressing && main.setDressing) main.setDressing(beat.dressing, beat);
    if (main && main.beginBeat) main.beginBeat(beat);
    // shadows
    const o = beat.set ? sets.origin(beat.set) : new THREE.Vector3(); this.rig.focus(beat.set === 'reino' ? new THREE.Vector3(0, 12, 0) : o, beat.shadow ?? (beat.set ? SHADOW_EXTENT[beat.set] : 5));
    this.rig.sky.visible = beat.sky !== false && !beat.paint; if (this.rig.stars && beat.paint) this.rig.stars.visible = false;
    this.ui.mode(!!beat.paint); this.renderer.toneMapping = beat.paint ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    if (this.pint) { if (beat.paint) { if (!(this.pint.cur && this.pint.key(this.pint.cur) === this.pint.key(beat.paint) && !beat.paint.fresh)) this.pint.show(beat.paint); else this.pint.cur = beat.paint; } else this.pint.hide(); }
    // timescale
    this.timeScale = beat.timeScale || 1;
    // actors
    this.cast.hideAll();
    for (const a of (beat.actors || [])) { const set = sets.get(a.set || beat.set); this.cast.place(a, (set.actorParent && !a.ship) ? set.actorParent : set.root, set.root.position); }
    // vfx for beat (rain etc.)
    if (beat.rain != null) { if (beat.rain) this.vfx.rainOn(beat.rain.count || 3000, this.camera, beat.rain); else this.vfx.rainOff(); }
    else if (shot.rain && !this.vfx.rain) this.vfx.rainOn(shot.rain.count || 3000, this.camera, shot.rain);
    if (beat.setup) beat.setup(this._ctx(beat));
    const cs = beat.camera; this.vfx.viewH = this.viewH;
    if (beat.handoffCam) { }
    this.onBeat && this.onBeat(beat);
  }
  _ctx(beat) { return { dir: this, vfx: this.vfx, sets: this.sets, cast: this.cast, rig: this.rig, music: this.music, ui: this.ui, camera: this.camera, set: beat.set ? this.sets.get(beat.set) : null, origin: beat.set ? this.sets.origin(beat.set) : new THREE.Vector3(), lights: this.lights, opts: this.opts }; }
  // ---------------- events ----------------
  fire(e, beat) {
    const [mod, act] = e.do.split('.'); const a = e.args || {};
    const setName = e.set || beat.set; const set = setName && this.sets.has(setName) ? this.sets.get(setName) : null; const org = setName ? this.sets.origin(setName) : new THREE.Vector3();
    switch (mod) {
      case 'ui': if (act === 'flash') this.ui.flash(a.color, a.ms, a.peak); else if (act === 'counter') this.ui.counter(a.n, a.show !== false); else if (act === 'counterHide') this.ui.counterHide(); else if (act === 'counterFlicker') this.ui.counterFlicker(); else if (act === 'lowerThird') this.ui.lowerThird(a.name, a.role, a.seconds); else if (act === 'bars') this.ui.bars(a.retract, a.seconds); else if (act === 'subClear') this.ui.subClear(); else if (act === 'cover') this.ui.fadeInstant(1); else if (act === 'painting') this.ui.painting(a.name, a.seconds); break;
      case 'sfx': { const m = this.music; const t = m.now + (a.delay || 0); if (act === 'thunder') m.thunder(t, a.scale); else if (act === 'blast') m.blast(t); else if (act === 'thud') m.thud(t, a.f, a.vel); else if (act === 'hammer') m.hammer(t, a.vel); else if (act === 'whoosh') m.whoosh(t, a.dur, a.vel); else if (act === 'page') m.page(t); else if (act === 'glassTick') m.glassTick(t, a.vel); else if (act === 'heartbeat') m.heartbeat(t, a.vel); else if (act === 'taiko') m.taiko(t, a.vel, a.pitch); else if (act === 'sting') m.sting(m.bus || m.mix, a.n, t); else if (act === 'toll') m.toll(t, a.note); else if (act === 'bed') m.bed(a.kind, t, a.dur, a.level); break; }
      case 'light': if (act === 'flash') this.rig.flash(a.scale || 1); break;
      case 'timeScale': this.timeScale = a.k; break;
      case 'actor': this.cast.act(act, a); break;
      case 'vfx': this.vfxEvent(act, a, org, beat); break;
      case 'heart': case 'torre': { const t = this.sets.get('torre'); const fn = t.actions[mod === 'heart' ? 'heart.' + act : 'torre.' + act]; fn && fn(a); break; }
      default: if (set && set.actions && set.actions[act ? mod + '.' + act : mod]) set.actions[mod + '.' + act](a, this._ctx(beat)); else if (this.sets.has(mod) && this.sets.get(mod).actions) { const s = this.sets.get(mod); const fn = s.actions[mod + '.' + act]; fn && fn(a, this._ctx(beat)); }
    }
  }
  vfxEvent(act, a, org, beat) {
    const vfx = this.vfx; const P = x => (a.world ? v3(x) : v3(x).add(org));
    if (act === 'sparkle') vfx.sparkleBurst(P(a.pos), a.n || 80, a.c0, a.c1, a.beam !== false);
    else if (act === 'shockwave') vfx.shockwave(P(a.pos || [0, 1.9, 0]), a.color, a.r || 40, a.secs || 1.2);
    else if (act === 'flare') vfx.flare(P(a.pos), a.color, a.size, a.secs);
    else if (act === 'puff') vfx.puff(P(a.pos), a.n, a.color, a.size);
    else if (act === 'sparks') vfx.sparks(P(a.pos), a.n, a.dir, a.cone);
    else if (act === 'drips') vfx.drips(P(a.pos), a.n);
    else if (act === 'ring') vfx.ring(P(a.pos), a.color, a.r, a.secs, a.flat);
    else if (act === 'rays') { const o = P(a.pos); const r = vfx.godRays(o, a.dir || [0.3, -1, 0.2], a.count || 5, a.color || '#f4f0a8', { length: a.length || 12, w0: a.w0, w1: a.w1, alpha: a.alpha, spread: a.spread, seed: a.seed }); r.k = a.k ?? 1; }
    else if (act === 'motes') vfx.moteField(P(a.pos), a.radius || 3, a.n || 30, a.color || '#ffe9b8', a.size || 0.04, a.speed || 0.3);
    else if (act === 'flame') vfx.flame(P(a.pos), a.scale || 1, a.halo !== false);
    else if (act === 'fog') vfx.fogWisps(a.n || 12, v3(a.pos || [0, 0, 0]).add(org).toArray(), a.area || 30, a.color, a.alpha, a.size);
    else if (act === 'gulls') vfx.gullFlock(P(a.pos), a.n || 6, a.radius || 15, 0);
    else if (act === 'rain') { if (a.on === false) vfx.rainOff(); else vfx.rainOn(a.count || 3000, this.camera, a); }
    else if (act === 'bolt') { const o2 = this.camera.position; vfx.bolt(a.from ? P(a.from) : [o2.x + 10, o2.y + 70, o2.z - 50], a.to ? P(a.to) : [o2.x + 5, o2.y - 10, o2.z - 60]); }
    else if (act === 'swirl') vfx.swirl(a.y ?? 1.9, this.sets.get('torre').root);
    else if (act === 'cometFan') { const cols = ['#3fa9ff', '#3fa9ff', '#3fa9ff', '#3fa9ff', '#3fa9ff', '#a04dff']; for (let i = 0; i < 6; i++) vfx.comet([(i - 2.5) * 1.5, 6, -40], [(i - 2.5) * 36, 20 + (i % 2) * 18 - 8, -160], 14, i * 0.15, { apex: 10, width: 0.45, size: 2.2, c0: cols[i], c1: i === 5 ? '#4b2a7a' : '#2f55a4', head: i === 5 ? '#e9c8ff' : '#c8f0ff' }); }
    else if (act === 'comets') { // from the heart outward to region anchors (world coords)
      const reino = this.sets.get('reino'); const from = v3(a.from || [0, 41.9, 0]); const targets = a.targets || [];
      targets.forEach((name, i) => { const to = reino.anchors[name] ? reino.anchors[name].clone() : v3(name); vfx.comet(from, to, a.landAt ? Math.max(1.5, a.landAt[i] * this.D - this.tShot) : (a.flight || (2.6 + i * 0.2)), a.landAt ? 0 : i * (a.stagger ?? 0.25), { apex: 60, onImpact: () => { reino.actions && reino.actions['reino.impact'] && reino.actions['reino.impact']({ region: name }); } }); });
    }
  }
  _beatRefs() { }
}
