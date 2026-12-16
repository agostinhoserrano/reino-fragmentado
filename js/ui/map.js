// Mapa pintado (pré-renderizado de cima), minimapa girante e bússola.
import { groundY as terrainHeight, pathWeight, streetWeight } from '../world/terrain.js?v=d39fd54fb3';
import { islandAt, qOf, islandColor, ISLANDS } from '../world/island-shape.js?v=d39fd54fb3';
import { ZONES } from '../data/content.js?v=d39fd54fb3';
import { BRIDGES } from '../world/bridges.js?v=d39fd54fb3';
import * as L from '../world/layout.js?v=d39fd54fb3';

export const MAP = { x0: -140, z0: -432, x1: 440, z1: 112, s: 2 };
const W = (MAP.x1 - MAP.x0) * MAP.s, H = (MAP.z1 - MAP.z0) * MAP.s;
const toMap = (x, z) => [(x - MAP.x0) * MAP.s, (z - MAP.z0) * MAP.s];

export class MapView {
  constructor() { this.base = document.createElement('canvas'); this.base.width = W; this.base.height = H; this.ready = false; }

  async bake({ houses = [], trees = [], npcs = [] } = {}) {
    const ctx = this.base.getContext('2d');
    const img = ctx.createImageData(W, H);
    const hg = new Float32Array(W * H);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) hg[j * W + i] = terrainHeight(MAP.x0 + i / MAP.s, MAP.z0 + j / MAP.s);
      if (j % 90 === 0) await new Promise(r => setTimeout(r, 0));
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = MAP.x0 + i / MAP.s, z = MAP.z0 + j / MAP.s, h = hg[j * W + i];
      const hl = hg[j * W + Math.max(0, i - 1)], hr = hg[j * W + Math.min(W - 1, i + 1)], hu = hg[Math.max(0, j - 1) * W + i], hd = hg[Math.min(H - 1, j + 1) * W + i];
      const shade = Math.max(0.55, Math.min(1.25, 1 + ((hl - hr) * 0.9 + (hu - hd) * 0.6) * 0.12));
      const slope = Math.hypot(hr - hl, hd - hu) / (2 / MAP.s);
      let r, g, b;
      const isl = z < -240 || x > 100 ? islandAt(x, z) : null;
      if ((h < -18 || x > 130) && !isl) { const n = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.sin(z * 0.09 + x * 0.03); r = 214 + n * 30; g = 226 + n * 20; b = 244 + n * 10; }
      else if (isl) { const c = islandColor(isl, x, z, h, qOf(isl, x, z), slope); r = c.r * 255; g = c.g * 255; b = c.b * 255; }
      else if (h < -0.05) { const d = Math.min(1, -h / 4); r = 90 - d * 40; g = 175 - d * 70; b = 190 - d * 40; }
      else if (h < 0.8 && z > 40) { r = 236; g = 214; b = 150; }
      else {
        const forest = z < -22;
        r = forest ? 92 : 150; g = forest ? 150 : 185; b = forest ? 70 : 90;
        if (slope > 0.55) { const k = Math.min(1, (slope - 0.55) * 1.5); r += (154 - r) * k; g += (130 - g) * k; b += (110 - b) * k; }
        if (z < -148 && z > -172 && h < 7) { r = 70; g = 62; b = 70; }
      }
      const pw = z < -26 ? pathWeight(x, z) : 0; if (pw > 0.3) { r = 200; g = 150; b = 94; }
      const sw = z > -8 ? streetWeight(x, z) : 0; if (sw > 0.3) { r = 214; g = 190; b = 150; }
      const dl = Math.hypot(x - L.LAGOON.x, z - L.LAGOON.z); if (dl < L.LAGOON.r * 0.95) { r = 70; g = 170; b = 180; }
      const k = (j * W + i) * 4;
      img.data[k] = Math.min(255, r * shade); img.data[k + 1] = Math.min(255, g * shade); img.data[k + 2] = Math.min(255, b * shade); img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // desenho por cima
    ctx.lineJoin = 'round';
    for (const hh of houses) for (const c of hh.colliders) {
      const [mx, my] = toMap(c.cx, c.cz);
      ctx.save(); ctx.translate(mx, my); ctx.rotate(-c.rot);
      ctx.fillStyle = hh.roof || '#b9503a'; ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 2;
      ctx.fillRect(-c.hw * MAP.s, -c.hd * MAP.s, c.hw * 2 * MAP.s, c.hd * 2 * MAP.s); ctx.strokeRect(-c.hw * MAP.s, -c.hd * MAP.s, c.hw * 2 * MAP.s, c.hd * 2 * MAP.s);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(30,80,40,.75)';
    trees.forEach(([x, z], i) => { if (i % 2) return; const [mx, my] = toMap(x, z); ctx.beginPath(); ctx.arc(mx, my, 3.4, 0, 7); ctx.fill(); });
    // fonte, píeres, escadaria, ponte
    ctx.fillStyle = '#7ec8d8'; ctx.strokeStyle = '#3a2208'; ctx.beginPath(); { const [mx, my] = toMap(L.PLAZA.x, L.PLAZA.z); ctx.arc(mx, my, 5 * MAP.s, 0, 7); } ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b98a58'; for (const p of L.PIERS) { const [mx, my] = toMap(p.x - p.w / 2, p.z0); ctx.fillRect(mx, my, p.w * MAP.s, (p.z1 - p.z0) * MAP.s); ctx.strokeRect(mx, my, p.w * MAP.s, (p.z1 - p.z0) * MAP.s); }
    ctx.strokeStyle = '#f0e0b0'; ctx.lineWidth = 1.5; for (let n = 0; n < 26; n++) { const [mx, my] = toMap(-L.STAIRS.halfWidth, L.STAIRS.zBottom - n); ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + L.STAIRS.halfWidth * 2 * MAP.s, my); ctx.stroke(); }
    // pontes e sombra de borda das ilhas
    const forjaOk = ZONES.some(z => z.id === 'forja' && z.built);
    for (const br of BRIDGES) {
      if (br.id === 'ponte-brasas' && !forjaOk) continue;
      ctx.strokeStyle = br.style === 'gold' ? '#e8b84a' : br.style === 'rope' ? '#a9814a' : '#b8aa90'; ctx.lineWidth = br.w * MAP.s * 0.8; ctx.lineCap = 'butt';
      ctx.beginPath(); br.pts.forEach((p, i) => { const [mx, my] = toMap(p[0], p[1]); i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my); }); ctx.stroke();
      ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    // planta do Castelo da Aurora (salão do pacto, torres, muralha baixa e pátio): o minimapa não fica um bloco verde vazio
    if (ZONES.some(z => z.id === 'castelo' && z.built)) {
      ctx.lineJoin = 'round';
      const rect = (cx, cz, w, d, fill, line = '#3a2208') => { const [a, b] = toMap(cx - w / 2, cz - d / 2); ctx.fillStyle = fill; ctx.fillRect(a, b, w * MAP.s, d * MAP.s); ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.strokeRect(a, b, w * MAP.s, d * MAP.s); };
      const disc = (x, z, r, fill) => { const [a, b] = toMap(x, z); ctx.fillStyle = fill; ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(a, b, r * MAP.s, 0, 7); ctx.fill(); ctx.stroke(); };
      const path = (pts, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * MAP.s; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { const [a, b] = toMap(p[0], p[1]); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.stroke(); };
      path([[207, -92], [190, -103], [176, -113], [165, -124], [165, -150], [165, -178]], 5, '#f1e2ba');
      disc(165, -114, 17, 'rgba(247,240,220,.85)'); disc(165, -114, 4.6, '#7ec8d8');
      for (const [x0, x1] of [[128, 160], [170, 202]]) rect((x0 + x1) / 2, -210, x1 - x0, 1.8, '#f7f0dc');
      rect(165, -152, 24, 17, 'rgba(240,226,190,.95)');                       // salão do pacto: paredes norte/leste/oeste, colunata ao sul
      ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 7; { const [a, b] = toMap(153, -152 - 8.5), [c, d] = toMap(177, -152 + 8.5); ctx.strokeRect(a, b, c - a, d - b); }
      ctx.fillStyle = '#f0c14a'; for (let k = 0; k < 5; k++) { const [a, b] = toMap(153 + 1.6 + k * 5.2, -143.5); ctx.beginPath(); ctx.arc(a, b, 4, 0, 7); ctx.fill(); }
      rect(165, -152, 7.6, 2, '#2a4a9a');                                       // mesa do pacto
      for (const [x, z, r, c] of [[124, -118, 3.4, '#2f8f8a'], [206, -118, 3.4, '#e3b43c'], [124, -190, 3.6, '#e3b43c'], [206, -190, 3.6, '#2f8f8a'], [143, -140, 2.6, '#e3b43c'], [187, -140, 2.6, '#2f8f8a'], [165, -204, 3.4, '#2f8f8a']]) disc(x, z, r, c);
    }
    void ISLANDS;
    this.ready = true;
  }

  /** Minimapa circular girando com o jogador */
  drawMini(canvas, px, pz, yaw, waypoints, markers, bridgeOk) {
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(yaw);
    const sc = 1.55 / MAP.s * (w / 380) * 1.0;
    ctx.scale(sc * 1.5, sc * 1.5);
    const [mx, my] = toMap(px, pz);
    ctx.drawImage(this.base, -mx, -my);
    const draw = (x, z, fn) => { const [ax, ay] = toMap(x, z); ctx.save(); ctx.translate(ax - mx, ay - my); ctx.rotate(-yaw); ctx.scale(1 / (sc * 1.5), 1 / (sc * 1.5)); fn(); ctx.restore(); };
    if (bridgeOk) draw(L.BRIDGE.x, (L.BRIDGE.z0 + L.BRIDGE.z1) / 2, () => { ctx.fillStyle = '#b98a58'; ctx.fillRect(-4, -26, 8, 52); });
    for (const m of markers) draw(m.x, m.z, () => { ctx.font = 'bold 26px Cinzel,serif'; ctx.textAlign = 'center'; ctx.fillStyle = m.m === '?' ? '#9fd8ff' : '#ffd24a'; ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 5; ctx.strokeText(m.m, 0, 8); ctx.fillText(m.m, 0, 8); });
    ctx.restore();
    // alvos fora do raio: seta na borda
    ctx.save(); ctx.translate(w / 2, h / 2);
    for (const wp of waypoints) {
      const dx = wp.x - px, dz = wp.z - pz;
      const ang = Math.atan2(dx, -dz) + yaw * 1;   // rotação relativa
      const sx = Math.sin(Math.atan2(dx, -dz) + yaw * 0), sz = 0;
      // posição em tela: rotaciona (dx,dz) por yaw
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const rx = dx * c - dz * s, rz = dx * s + dz * c;
      const scale = sc * 1.5 * 1, pxs = rx * MAP.s * scale, pys = rz * MAP.s * scale;
      const d = Math.hypot(pxs, pys), maxR = w / 2 - 20;
      const k = d > maxR ? maxR / d : 1;
      ctx.save(); ctx.translate(pxs * k, pys * k);
      ctx.fillStyle = wp.guide ? '#fff0b0' : '#ffd24a'; ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 3;
      if (wp.guide) { ctx.shadowColor = '#ffb030'; ctx.shadowBlur = 14; ctx.scale(1.4, 1.4); }
      ctx.rotate(Math.PI / 4); ctx.fillRect(-8, -8, 16, 16); ctx.strokeRect(-8, -8, 16, 16); ctx.restore();
    }
    // jogador (seta)
    ctx.fillStyle = '#fff4c8'; ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(10, 11); ctx.lineTo(0, 5); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  drawFull(canvas, px, pz, yaw, waypoints, markers, bridgeOk, fog = null) {
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#c8a86a'; ctx.fillRect(0, 0, w, h);
    const k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = (h - H * k) / 2;
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
    ctx.drawImage(this.base, 0, 0);
    const [mx, my] = toMap(px, pz);
    if (fog) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(fog.paint(), 0, 0, W, H); }
    ctx.font = 'bold 24px Cinzel,serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    // rótulos: coletados, ordenados por tamanho (títulos primeiro) e posicionados sem sobreposição; a estrela do destino reserva o seu espaço
    const guide = waypoints.find(w => w.guide), placed = [], pend = [];
    const hit = (b, o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1];
    if (guide) { const [gx, gy] = toMap(guide.x, guide.z), gl = guide.label || 'Seu destino'; ctx.font = 'bold 37px Cinzel,serif'; const gw = ctx.measureText(gl).width / 2 + 10; placed.push([gx - 44, gy - 44, gx + 44, gy + 44], [gx - gw, gy - 100, gx + gw, gy - 50]); }
    const label = (t, x, z, col = '#fff2c0', size = 22) => {
      const near = guide && Math.hypot(guide.x - x, guide.z - z) < 110;   // região ainda não visitada: só o destino atual mostra o nome
      if (fog && !fog.has(x, z) && !(near && size >= 28)) return;
      pend.push({ t, x, z, col, size });
    };
    label('Porto dos Ventos', 0, 66, '#fff2c0', 30); label('Floresta dos Marcos', 0, -60, '#e6ffc0', 30);
    label('Lagoa', L.LAGOON.x, L.LAGOON.z - 2, '#d8f6ff', 18); label('Ravina', 28, L.RAVINE.z + 3, '#e8d8e8', 18); label('Farol', 101, 82, '#fff2c0', 18);
    label('Arquivo', -58, 0, '#fff', 15); label('Padaria', 56, 14, '#fff', 15); label('Oficina', 60, -14, '#fff', 15); label('Mercado', -53, 36, '#fff', 15); label('Fonte', 0, 26, '#fff', 15);
    label('Marcos', -38, -112, '#d0f0ff', 16); label('Posto', 14, -200, '#fff', 15); label('Portão dos Curandeiros', 31, -246, '#bfffd0', 17);
    label('Estrada Velha', 31, -258, '#fff', 14); label('Aldeia dos Curandeiros', 36, -392, '#e6d0ff', 28); label('Cozinha', 35, -358, '#fff', 14); label('Tinturas', 64, -372, '#fff', 14); label('Depósito', 14, -355, '#fff', 14);
    if (ZONES.some(z => z.id === 'forja' && z.built)) {
      label('Ponte das Brasas', 160, -358, '#ffe08a', 14); label('Forja das Centelhas', 300, -410, '#ffd0a0', 28); label('Pátio das Bigornas', 300, -332, '#fff', 14);
      label('Bancada das réguas', 280, -324, '#fff', 13); label('Bancada das etiquetas', 285, -362, '#fff', 13); label('Mesa do plano', 318, -318, '#fff', 13); label('A Passagem', 322, -283, '#ffe08a', 15);
    }
    if (ZONES.some(z => z.id === 'colinas' && z.built)) {
      label('Colinas das Travessias', 330, -206, '#d8ffb0', 28); label('Posto das patrulhas', 330, -141, '#fff', 13); label('Torres de vigia', 372, -200, '#fff', 13); label('Oficina de Cael', 314, -126, '#fff', 12); label('Travessia', 330, -70, '#ffe08a', 14);
      label('Fortaleza do Eclipse', 320, 90, '#d8c0ff', 28); label('Pátio', 320, 14, '#fff', 13); label('Alto da Fortaleza', 320, 52, '#fff', 12); label('Ponte da Aurora', 244, -30, '#ffe08a', 13);
      label('Castelo da Aurora', 165, -225, '#fff2c0', 28); label('Pátio dos representantes', 165, -106, '#fff', 12); label('Salão do pacto', 165, -141, '#fff', 13); label('Arquivo', 138, -158, '#fff', 12);
    }
    pend.map((p, i) => [p, i]).sort((a, b) => b[0].size - a[0].size || a[1] - b[1]).forEach(([p]) => {
      const [ax, ay] = toMap(p.x, p.z); ctx.font = `bold ${p.size}px Cinzel,serif`; const hw = ctx.measureText(p.t).width / 2 + 4, hh = p.size * 0.6;
      for (const dy of [0, -p.size * 1.15, p.size * 1.15, -p.size * 2.3, p.size * 2.3]) {
        const box = [ax - hw, ay + dy - hh, ax + hw, ay + dy + hh * 0.5];
        if (placed.some(o => hit(box, o))) continue;
        placed.push(box); ctx.lineWidth = 6; ctx.strokeStyle = '#2a1708'; ctx.strokeText(p.t, ax, ay + dy); ctx.fillStyle = p.col; ctx.fillText(p.t, ax, ay + dy); return;
      }
    });
    for (const m of markers) { const [ax, ay] = toMap(m.x, m.z); ctx.lineWidth = 6; ctx.strokeStyle = '#2a1708'; ctx.font = 'bold 34px Cinzel,serif'; ctx.strokeText(m.m, ax, ay + 10); ctx.fillStyle = m.m === '?' ? '#9fd8ff' : '#ffd24a'; ctx.fillText(m.m, ax, ay + 10); }
    for (const wp of waypoints) {
      const [ax, ay] = toMap(wp.x, wp.z);
      if (wp.guide) { drawGuideStar(ctx, ax, ay, wp.label || 'Seu destino'); continue; }
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 3; ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18); ctx.restore();
    }
    if (bridgeOk) { const [ax, ay] = toMap(L.BRIDGE.x, (L.BRIDGE.z0 + L.BRIDGE.z1) / 2); ctx.fillStyle = '#b98a58'; ctx.fillRect(ax - 4, ay - 20, 8, 40); }
    ctx.save(); ctx.translate(mx, my); ctx.rotate(-yaw);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(11, 12); ctx.lineTo(0, 6); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.restore();
    // moldura/rosa-dos-ventos
    ctx.fillStyle = '#2a1708'; ctx.font = 'bold 28px Cinzel,serif'; ctx.textAlign = 'center'; ctx.fillText('N', w - 40, 40); ctx.beginPath(); ctx.moveTo(w - 40, 52); ctx.lineTo(w - 48, 84); ctx.lineTo(w - 40, 76); ctx.lineTo(w - 32, 84); ctx.closePath(); ctx.fill();
  }
}

/** Destino atual no mapa grande: estrela dourada com anel pulsante e rótulo (js/guide.js marca o waypoint com guide: true). */
function drawGuideStar(ctx, ax, ay, text) {
  const t = performance.now() / 1000, pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
  ctx.save(); ctx.translate(ax, ay); ctx.scale(1.7, 1.7);
  ctx.strokeStyle = 'rgba(255,214,110,' + (0.85 - pulse * 0.55) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 22 + pulse * 16, 0, 7); ctx.stroke();
  ctx.shadowColor = '#ffb030'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 20, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.font = 'bold 22px Cinzel,serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#2a1708'; ctx.strokeText(text, 0, -36); ctx.fillStyle = '#fff2c0'; ctx.fillText(text, 0, -36);
  ctx.restore();
}

const DIRS = [['N', 0], ['NE', 45], ['L', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];
export function drawCompass(canvas, yaw, px, pz, waypoints) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const heading = ((-yaw * 180 / Math.PI) % 360 + 360) % 360;
  const ppd = w / 150;   // pixels por grau (150° de campo)
  const rel = deg => { let d = ((deg - heading + 540) % 360) - 180; return d; };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let deg = 0; deg < 360; deg += 5) {
    const d = rel(deg); if (Math.abs(d) > 78) continue;
    const x = w / 2 + d * ppd, major = deg % 45 === 0;
    ctx.strokeStyle = major ? '#ffe9a8' : 'rgba(255,233,168,.55)'; ctx.lineWidth = major ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(x, h * (major ? 0.7 : 0.8)); ctx.lineTo(x, h * 0.95); ctx.stroke();
  }
  for (const [n, deg] of DIRS) {
    const d = rel(deg); if (Math.abs(d) > 78) continue;
    const x = w / 2 + d * ppd, card = n.length === 1;
    ctx.font = (card ? 'bold 34px ' : 'bold 24px ') + 'Cinzel,serif';
    ctx.fillStyle = n === 'N' ? '#ff9a6a' : '#ffe9a8'; ctx.strokeStyle = '#1c0f08'; ctx.lineWidth = 5;
    ctx.strokeText(n, x, h * 0.4); ctx.fillText(n, x, h * 0.4);
  }
  for (const wp of waypoints) {
    const bearing = (Math.atan2(wp.x - px, -(wp.z - pz)) * 180 / Math.PI + 360) % 360;
    let d = rel(bearing); const clamped = Math.max(-74, Math.min(74, d));
    const x = w / 2 + clamped * ppd, dist = wp.dist ?? Math.hypot(wp.x - px, wp.z - pz);
    ctx.save(); ctx.translate(x, h * 0.45); ctx.fillStyle = wp.guide ? '#fff0b0' : '#ffd24a'; ctx.strokeStyle = '#3a2208'; ctx.lineWidth = 3;
    if (wp.guide) { ctx.shadowColor = '#ffb030'; ctx.shadowBlur = 16; ctx.scale(1.3, 1.3); }
    ctx.globalAlpha = Math.abs(d) > 74 ? 0.6 : 1;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(12, 0); ctx.lineTo(0, 16); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (Math.abs(d) < 60 || wp.guide) { ctx.font = 'bold 20px EB Garamond,serif'; ctx.fillStyle = '#fff4c8'; ctx.strokeStyle = '#1c0f08'; ctx.lineWidth = 4; const t = Math.round(dist) + ' m'; ctx.strokeText(t, x, h * 0.86); ctx.fillText(t, x, h * 0.86); }
  }
}
