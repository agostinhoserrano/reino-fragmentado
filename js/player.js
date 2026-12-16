// Jogador em primeira pessoa: mouse look, WASD, corrida, pulo, colisão, balanço de câmera e mãos/antebraços.
import * as THREE from 'three';
import { groundY, streetWeight, slopeAt } from './world/terrain.js?v=d39fd54fb3';
import * as L from './world/layout.js?v=d39fd54fb3';
import { buildFPArm } from './lib/characters.js?v=d39fd54fb3';
import { clamp, lerp } from './lib/noise.js?v=d39fd54fb3';

export const CLOAK_COLORS = [
  { id: 'carmim', name: 'Carmim', color: '#b8372f' }, { id: 'azul', name: 'Azul-mar', color: '#2d6fb0' }, { id: 'verde', name: 'Verde-musgo', color: '#3f8a4a' },
  { id: 'violeta', name: 'Violeta', color: '#7a4fb0' }, { id: 'ouro', name: 'Âmbar', color: '#d08a2a' }, { id: 'turquesa', name: 'Turquesa', color: '#2f9aa0' },
];

export class Player {
  constructor(camera, collision, audio) {
    this.camera = camera; this.collision = collision; this.audio = audio;
    this.pos = new THREE.Vector3(0, 0, 70);   // pés
    this.vy = 0; this.onGround = true; this.yaw = Math.PI; this.pitch = 0;
    this.keys = new Set(); this.mouse = { dx: 0, dy: 0 };
    this.touch = { mx: 0, mz: 0, lx: 0, ly: 0 };
    this.vel = new THREE.Vector2(); this.bob = 0; this.eyeY = 1.7; this.speed = 0; this.running = false;
    this.enabled = false; this.lastStepPhase = 0; this.surface = 'grass'; this.checkpoint = new THREE.Vector3(0, 0, 70);
    this.radius = 0.5; this.lookSens = 0.0022; this.invertY = false;   // raio > 6x o near plane da câmera (0.08): colado numa parede/casco a câmera não a atravessa
    this.canopy = null; this._canopyGrid = null; this._duck = 0; this._wet = 0;   // canopy: árvores [x, z, escala, y] (main.js passa forest.occTrees)
    this.handsScene = new THREE.Scene(); this.handsRoot = new THREE.Group(); this.handsScene.add(this.handsRoot);
    this.handsRoot.matrixAutoUpdate = false;
    this.handsScene.add(new THREE.HemisphereLight('#bcd0ff', '#d9a066', 1.5));
    const dl = new THREE.DirectionalLight('#ffd0a0', 3.0); dl.position.set(-0.5, 0.8, 0.6); this.handsScene.add(dl);
    this.lanternLight = new THREE.PointLight('#ffa850', 1.4, 3, 2); this.handsScene.add(this.lanternLight);
    this.reach = 0; this.sway = new THREE.Vector2(); this.landKick = 0; this.shake = 0;
    this._buildHands('#b8372f', '#e8b88d');
    this.onStep = null;
  }
  _buildHands(cloak, skin) {
    while (this.handsRoot.children.length) this.handsRoot.remove(this.handsRoot.children[0]);
    this.cloak = cloak; this.skin = skin;
    this.armR = buildFPArm({ sleeve: cloak, skin, side: 1 }); this.armL = buildFPArm({ sleeve: cloak, skin, side: -1 });
    this.armL.scale.x = -1;
    this.rig = new THREE.Group(); this.handsRoot.add(this.rig);
    this.pivotR = new THREE.Group(); this.pivotL = new THREE.Group();
    this.pivotR.add(this.armR); this.pivotL.add(this.armL);
    this.rig.add(this.pivotR, this.pivotL);
    // lanterna na mão esquerda
    const lant = new THREE.Group();
    const frame = new THREE.MeshStandardMaterial({ color: '#2b2622', metalness: 0.7, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.2, 2.0, 0.7) }));
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.07, 4), frame); top.position.y = 0.1; top.rotation.y = Math.PI / 4;
    const bot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.02, 0.115), frame); bot.position.y = -0.075;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 4, 10, Math.PI), frame); handle.position.y = 0.13;
    lant.add(body, top, bot, handle); lant.position.set(0.0, -0.17, -0.3);
    this.lantern = lant; this.pivotL.add(lant);
    // bastão/ pena na mão direita: apenas mão
    this.pivotR.position.set(0.3, -0.34, -0.28); this.pivotR.rotation.set(0.1, -0.12, 0.0);
    this.pivotL.position.set(-0.3, -0.34, -0.28); this.pivotL.rotation.set(0.12, 0.12, 0.0);
  }
  setAppearance({ cloak, skin }) { this._buildHands(cloak || this.cloak, skin || this.skin); }
  setPose(pos, yaw, pitch = 0) { this.pos.copy(pos); this.yaw = yaw; this.pitch = pitch; this.vy = 0; this.onGround = true; this.eyeY = 1.7; this.pos.y = groundY(pos.x, pos.z); }

  addMouse(dx, dy) { this.mouse.dx += dx; this.mouse.dy += dy; }

  surfaceAt(x, z, y) {
    for (const p of L.PIERS) if (Math.abs(x - p.x) < p.w / 2 && z > p.z0 && z < p.z1) return 'wood';
    if (Math.abs(x - L.BRIDGE.x) < 3 && z < L.BRIDGE.z0 && z > L.BRIDGE.z1 && y > 9.5) return 'wood';
    if (Math.abs(x) < 6 && z < -4 && z > -32) return 'stone';
    if (y < 0.05) return 'water';
    if (y < 0.9 && z > 40) return 'sand';
    if (z > -8 && streetWeight(x, z) > 0.3) return 'stone';
    return 'grass';
  }

  canStand(nx, nz, feet, airborne) {
    const g = groundY(nx, nz);
    if (!airborne) {                                       // descida íngreme (borda de ravina, penhasco): bloqueia olhando 0.7 m à frente
      const dx = nx - this.pos.x, dz = nz - this.pos.z, run = Math.hypot(dx, dz);
      if (run > 1e-5) {
        const ax = nx + dx / run * 0.7, az = nz + dz / run * 0.7, g2 = groundY(ax, az);
        if ((feet - g2) / (0.7 + run) > 1.4 && feet - g2 > 0.9) return false;
      }
    }
    if (g < -0.55) return false;                          // mar fundo
    if (!airborne) {
      if (g > feet + 0.62) return false;                  // degrau/ladeira alta demais
      if (g < feet - 1.7) return false;                   // precipício
    } else if (g > feet + 0.3) return false;
    return true;
  }

  update(dt, uiBlocked = false) {
    // olhar
    const lookDx = this.mouse.dx + this.touch.lx * dt * 600, lookDy = this.mouse.dy + this.touch.ly * dt * 600; this.mouse.dx = this.mouse.dy = 0;
    if (this.enabled && !uiBlocked) {
      this.yaw -= lookDx * this.lookSens;
      this.pitch -= lookDy * this.lookSens * (this.invertY ? -1 : 1);
      const k = 1.9 * dt;
      if (this.keys.has('arrowleft')) this.yaw += k; if (this.keys.has('arrowright')) this.yaw -= k;
      if (this.keys.has('arrowup')) this.pitch += k * 0.7; if (this.keys.has('arrowdown')) this.pitch -= k * 0.7;
      this.pitch = clamp(this.pitch, -1.45, 1.45);
    }
    this.sway.x = lerp(this.sway.x, clamp(-lookDx * 0.0007, -0.04, 0.04), clamp(dt * 8, 0, 1));
    this.sway.y = lerp(this.sway.y, clamp(lookDy * 0.0007, -0.04, 0.04), clamp(dt * 8, 0, 1));

    // movimento desejado
    let fx = 0, fz = 0;
    if (this.enabled && !uiBlocked) {
      if (this.keys.has('w')) fz -= 1; if (this.keys.has('s')) fz += 1; if (this.keys.has('a')) fx -= 1; if (this.keys.has('d')) fx += 1;
      fx += this.touch.mx; fz += this.touch.mz;
    }
    const mag = Math.hypot(fx, fz); if (mag > 1) { fx /= mag; fz /= mag; }
    this.running = (this.keys.has('shift')) && mag > 0.1;
    const maxSpeed = (this.running ? 7.6 : 4.3) * (this.surface === 'water' ? 0.6 : 1);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = fx * cos + fz * sin, wz = -fx * sin + fz * cos;
    const accel = this.onGround ? 14 : 4;
    this.vel.x = lerp(this.vel.x, wx * maxSpeed, clamp(accel * dt, 0, 1)); this.vel.y = lerp(this.vel.y, wz * maxSpeed, clamp(accel * dt, 0, 1));

    // integrar com deslizamento
    const feet = this.pos.y, air = !this.onGround;
    let nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.y * dt;
    if (this.canStand(nx, nz, feet, air)) { this.pos.x = nx; this.pos.z = nz; }
    else if (this.canStand(nx, this.pos.z, feet, air)) { this.pos.x = nx; this.vel.y *= 0.3; }
    else if (this.canStand(this.pos.x, nz, feet, air)) { this.pos.z = nz; this.vel.x *= 0.3; }
    else { this.vel.x *= 0.2; this.vel.y *= 0.2; }
    if (this.collision.resolve(this.pos, this.radius, this.pos.y)) { /* empurrado para fora */ }
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z)) { this.pos.copy(this.checkpoint); this.pos.y = groundY(this.pos.x, this.pos.z); this.vel.set(0, 0); this.vy = 0; }   // rede de segurança: nunca deixa a câmera virar NaN (tela preta)
    // limites do mundo
    this.pos.x = clamp(this.pos.x, L.WORLD.minX + 10, L.WORLD.maxX - 10); this.pos.z = clamp(this.pos.z, L.WORLD.minZ + 40, L.WORLD.maxZ - 20);

    // vertical
    const g = groundY(this.pos.x, this.pos.z);
    if (this.enabled && !uiBlocked && this.keys.has(' ') && this.onGround) { this.vy = 6.7; this.onGround = false; this.audio?.jump(); this.keys.delete(' '); }
    if (this.onGround) {
      if (g < this.pos.y - 0.35) { this.onGround = false; this.vy = 0; }
      else this.pos.y = lerp(this.pos.y, g, clamp(dt * 22, 0, 1));
      if (Math.abs(this.pos.y - g) < 0.02) this.pos.y = g;
    }
    if (!this.onGround) {
      this.vy -= 18 * dt; this.pos.y += this.vy * dt;
      if (this.pos.y <= g && this.vy <= 0) { this.pos.y = g; if (this.vy < -3) { this.landKick = clamp(-this.vy / 12, 0, 0.6); this.audio?.land(this.surface); } this.vy = 0; this.onGround = true; }
      if (this.pos.y < -4 || (this.pos.y < g - 14)) { this.pos.copy(this.checkpoint); this.pos.y = groundY(this.pos.x, this.pos.z); this.vy = 0; this.onGround = true; this.shake = 1; }
    }
    if (this.onGround && this.pos.y > 0.6 && !(this.pos.z < L.RAVINE.z + L.RAVINE.half + 3 && this.pos.z > L.RAVINE.z - L.RAVINE.half - 3 && this.pos.y < 9) && slopeAt(this.pos.x, this.pos.z) < 0.35) {
      this._cpT = (this._cpT || 0) + dt; if (this._cpT > 1.2) { this._cpT = 0; this.checkpoint.set(this.pos.x, this.pos.y, this.pos.z); }
    }
    if (this.onGround && this.pos.y < this.checkpoint.y - 5 && this.pos.y > -2 && Math.abs(this.pos.z - L.RAVINE.z) < L.RAVINE.half + 3) { this.pos.copy(this.checkpoint); this.vy = 0; this.shake = 0.6; this.onRescue?.(); }
    this.surface = this.surfaceAt(this.pos.x, this.pos.z, this.pos.y);
    if (this.onGround && this.surface !== 'water' && this.pos.y > 0.5 && groundY(this.pos.x, this.pos.z) === this.pos.y) {
      if ((this.pos.x * this.pos.x + this.pos.z * this.pos.z) > 0) { /* checkpoint seguro ocasional */ }
    }
    this.speed = Math.hypot(this.vel.x, this.vel.y);
    // balanço
    const moving = this.speed > 0.6 && this.onGround;
    if (moving) this.bob += dt * this.speed * (this.running ? 1.05 : 1.2);
    const bobAmp = moving ? (this.running ? 0.075 : 0.05) : 0;
    const stepPhase = Math.floor(this.bob / Math.PI);
    if (moving && stepPhase !== this.lastStepPhase) { this.lastStepPhase = stepPhase; this.audio?.footstep(this.surface, this.running); }
    this.landKick = lerp(this.landKick, 0, clamp(dt * 7, 0, 1)); this.shake = lerp(this.shake, 0, clamp(dt * 3, 0, 1));
    const targetEye = 1.7 + Math.abs(Math.sin(this.bob)) * bobAmp - this.landKick;
    this.eyeY = lerp(this.eyeY, targetEye, clamp(dt * 18, 0, 1));
    const roll = Math.sin(this.bob) * (moving ? 0.006 : 0) + (this.running ? -fx * 0.02 : -fx * 0.008);

    // preso na água funda (teleporte/queda em local sem saída): leva para a terra seca mais próxima
    if (this.onGround && groundY(this.pos.x, this.pos.z) < -0.7) {
      this._wet += dt;
      if (this._wet > 0.8) { this._wet = 0; this._toDryLand(); }
    } else this._wet = 0;
    // copa baixa (encosta acima da árvore): a câmera abaixa sob os galhos em vez de atravessar as folhas (tela amarela/verde)
    const duckTarget = this._canopyDuck(this.pos.y + this.eyeY);
    this._duck = lerp(this._duck, duckTarget, clamp(dt * 14, 0, 1));
    this.camera.position.set(this.pos.x, this.pos.y + this.eyeY - this._duck, this.pos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch + Math.sin(this.bob * 2) * (moving ? 0.0035 : 0), this.yaw, roll + (Math.random() - 0.5) * 0.02 * this.shake);
    this.camera.updateMatrixWorld(true);
    this._animateHands(dt, moving);
  }

  reachNow() { this.reach = 1; }

  /** Quanto abaixar o olho (m) para ficar sob a copa das árvores próximas. Copa: base ~2.3*escala acima do chão, raio ~2.4*escala. */
  _canopyDuck(eyeAbs) {
    const trees = this.canopy; if (!trees || !trees.length) return 0;
    if (!this._canopyGrid || this._canopyGrid.src !== trees) {
      const m = new Map(); for (const t of trees) { const k = Math.floor(t[0] / 8) * 100003 + Math.floor(t[1] / 8); (m.get(k) || m.set(k, []).get(k)).push(t); }
      this._canopyGrid = { src: trees, m };
    }
    const px = this.pos.x, pz = this.pos.z, cx = Math.floor(px / 8), cz = Math.floor(pz / 8); let allowed = 1e9;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const l = this._canopyGrid.m.get(i * 100003 + j); if (!l) continue;
      for (const t of l) {
        const sc = t[2], rho = Math.hypot(px - t[0], pz - t[1]), full = 2.0 * sc, edge = 2.9 * sc; if (rho >= edge) continue;
        const under = t[3] - 0.25 + 2.3 * sc - 0.3;                       // folga p/ near plane + inclinação do olhar
        const w = rho <= full ? 1 : 1 - (rho - full) / (edge - full);      // entra/sai suave nas bordas da copa
        allowed = Math.min(allowed, lerp(1e9, under, w * w * (3 - 2 * w)));
      }
    }
    if (allowed >= 1e8) return 0;
    return clamp(eyeAbs - Math.max(allowed, this.pos.y + 0.95), 0, 0.8);
  }

  /** Procura o ponto seco (chão >= 0.2 m, livre de obstáculos) mais próximo em anéis crescentes; se não achar, volta ao checkpoint. */
  _toDryLand() {
    for (let r = 1; r <= 16; r += 1) for (let k = 0; k < 20; k++) {
      const a = k / 20 * Math.PI * 2, x = this.pos.x + Math.sin(a) * r, z = this.pos.z + Math.cos(a) * r;
      if (groundY(x, z) >= 0.2 && !this.collision.inside(x, z, this.radius)) { this.pos.set(x, groundY(x, z), z); this.vy = 0; this.vel.set(0, 0); this.onGround = true; return; }
    }
    this.pos.copy(this.checkpoint); this.pos.y = groundY(this.pos.x, this.pos.z);
  }

  _animateHands(dt, moving) {
    const t = performance.now() / 1000;
    this.reach = Math.max(0, this.reach - dt * 2.2);
    const reachK = Math.sin(this.reach * Math.PI);
    const bobX = Math.cos(this.bob) * (moving ? (this.running ? 0.035 : 0.02) : 0), bobY = Math.abs(Math.sin(this.bob)) * (moving ? (this.running ? 0.04 : 0.022) : 0);
    const idle = Math.sin(t * 1.4) * 0.004;
    const runPitch = this.running && moving ? 0.18 : 0;
    // em repouso as mãos descansam baixas e caídas (fora da vista); ao andar/interagir sobem
    this._handUp = lerp(this._handUp ?? 0, (moving || this.reach > 0) ? 1 : 0, clamp(dt * (moving || this.reach > 0 ? 7 : 2.5), 0, 1));
    const rest = 1 - this._handUp;
    this.pivotR.position.set(0.3 + this.sway.x * 0.6 + bobX, -0.34 - rest * 0.26 + bobY + idle - this.sway.y * 0.5 + reachK * 0.05, -0.28 - reachK * 0.2);
    this.pivotR.rotation.set(0.1 - rest * 0.75 - runPitch + reachK * 0.3, -0.12 + this.sway.x * 1.4, Math.sin(this.bob) * (moving ? 0.05 : 0) - reachK * 0.2);
    this.pivotL.position.set(-0.3 + this.sway.x * 0.6 - bobX, -0.34 - rest * 0.26 + bobY + idle + Math.sin(t * 1.1) * 0.003 - this.sway.y * 0.5, -0.28);
    this.pivotL.rotation.set(0.12 - rest * 0.75 - runPitch, 0.12 + this.sway.x * 1.4, -Math.sin(this.bob) * (moving ? 0.05 : 0));
    this.lantern.rotation.z = Math.sin(this.bob) * 0.1 + Math.sin(t * 1.7) * 0.02 + this.sway.x * 2;
    this.lantern.rotation.x = Math.sin(t * 1.3) * 0.02;
    // dedos levemente curvados e respirando
    for (const [arm, k] of [[this.armR, 1], [this.armL, -1]]) arm.userData.fingers.forEach((f, i) => { f.rotation.x = 0.25 + Math.sin(t * 1.3 + i) * 0.03 + (k > 0 ? reachK * -0.5 : 0.35); });
    this.camera.updateMatrixWorld();
    this.handsRoot.matrix.copy(this.camera.matrixWorld);
    this.handsRoot.matrixWorldNeedsUpdate = true;
    this.lanternLight.position.set(-0.3, -0.5, -0.6).applyMatrix4(this.camera.matrixWorld);
    this.lanternLight.intensity = 1.3 + Math.sin(t * 9) * 0.1 + Math.sin(t * 17) * 0.05;
  }
}
