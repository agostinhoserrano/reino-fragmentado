// Texturas procedurais pintadas à mão (canvas). Nenhum arquivo de imagem externo.
// Estilo "hand-painted": ruído + pinceladas, sombras de oclusão pintadas, tons quentes.
import * as THREE from 'three';
import { mulberry32, clamp } from './noise.js?v=aed5dbba19';

const cache = new Map();

export function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function toTexture(c, { srgb = true, repeat = true, aniso = 8, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function memo(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/** Desenha um traço com wrap nas bordas (textura tileável). */
function wrapped(ctx, W, H, x, y, margin, fn) {
  const xs = [0], ys = [0];
  if (x < margin) xs.push(W); if (x > W - margin) xs.push(-W);
  if (y < margin) ys.push(H); if (y > H - margin) ys.push(-H);
  for (const ox of xs) for (const oy of ys) { ctx.save(); ctx.translate(ox, oy); fn(); ctx.restore(); }
}

/** Pinceladas curtas e semitransparentes (marca do estilo pintado). */
export function brush(ctx, W, H, rnd, { count = 800, len = [6, 16], width = [2, 5], colors, alpha = [0.15, 0.4], angle = 0, jitter = Math.PI, curve = 0.3 } = {}) {
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rnd() * W, y = rnd() * H;
    const l = len[0] + rnd() * (len[1] - len[0]);
    const a = angle + (rnd() - 0.5) * jitter;
    const col = colors[(rnd() * colors.length) | 0];
    ctx.strokeStyle = col;
    ctx.globalAlpha = alpha[0] + rnd() * (alpha[1] - alpha[0]);
    ctx.lineWidth = width[0] + rnd() * (width[1] - width[0]);
    wrapped(ctx, W, H, x, y, l + 6, () => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      const cx = x + Math.cos(a) * l * 0.5 + Math.cos(a + 1.57) * l * curve * (rnd() - 0.5);
      const cy = y + Math.sin(a) * l * 0.5 + Math.sin(a + 1.57) * l * curve * (rnd() - 0.5);
      ctx.quadraticCurveTo(cx, cy, x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    });
  }
  ctx.globalAlpha = 1;
}

function blotches(ctx, W, H, rnd, count, rMin, rMax, colors, alpha) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * W, y = rnd() * H, r = rMin + rnd() * (rMax - rMin);
    wrapped(ctx, W, H, x, y, r, () => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = colors[(rnd() * colors.length) | 0];
      g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = alpha * (0.5 + rnd() * 0.5);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}

/** Terreno: textura neutra pintada (a cor vem dos vértices). */
export function groundTexture() {
  return memo('ground', () => {
    const W = 512, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(11);
    ctx.fillStyle = '#d4d6c2'; ctx.fillRect(0, 0, W, W);
    blotches(ctx, W, W, rnd, 90, 20, 70, ['#f5f3d4', '#b6bd9c', '#e3dcb4', '#a9ad8c'], 0.35);
    brush(ctx, W, W, rnd, { count: 2600, len: [8, 20], width: [1.5, 3.5], colors: ['#f4f2cf', '#8d9870', '#c8cc9d', '#6f7a58'], alpha: [0.12, 0.38], angle: -Math.PI / 2, jitter: 1.7 });
    brush(ctx, W, W, rnd, { count: 500, len: [4, 9], width: [1, 2], colors: ['#fff9d0', '#4c5a3b'], alpha: [0.2, 0.5], angle: -Math.PI / 2, jitter: 2.4 });
    return toTexture(c, { aniso: 16 });
  });
}

/** Reboco pintado: v=0 embaixo (sombra de oclusão ambiente pintada na base). */
export function plasterTexture() {
  return memo('plaster', () => {
    const W = 256, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(22);
    ctx.fillStyle = '#efe6d2'; ctx.fillRect(0, 0, W, W);
    blotches(ctx, W, W, rnd, 40, 15, 55, ['#fff7e3', '#d9ccb0', '#e8d9b8'], 0.45);
    brush(ctx, W, W, rnd, { count: 900, len: [14, 36], width: [3, 7], colors: ['#fffaf0', '#cdbf9f', '#ddd0b3'], alpha: [0.1, 0.3], angle: 0.1, jitter: 0.35 });
    // manchas de umidade e terra na base (AO pintada)
    const g = ctx.createLinearGradient(0, W, 0, W * 0.55);
    g.addColorStop(0, 'rgba(70,45,30,0.62)'); g.addColorStop(0.45, 'rgba(90,60,40,0.22)'); g.addColorStop(1, 'rgba(90,60,40,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    const g2 = ctx.createLinearGradient(0, 0, 0, W * 0.2);
    g2.addColorStop(0, 'rgba(60,40,40,0.28)'); g2.addColorStop(1, 'rgba(60,40,40,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, W);
    brush(ctx, W, W, rnd, { count: 140, len: [10, 40], width: [1, 2.5], colors: ['#7a5a40'], alpha: [0.05, 0.14], angle: Math.PI / 2, jitter: 0.2 });
    return toTexture(c);
  });
}

export function stoneTexture() {
  return memo('stone', () => {
    const W = 256, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(33);
    ctx.fillStyle = '#4b4137'; ctx.fillRect(0, 0, W, W);
    const rows = 6, rh = W / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 30;
      while (x < W) {
        const bw = 36 + rnd() * 40;
        const shade = 0.82 + rnd() * 0.3;
        const px = x + 2, py = r * rh + 2, w = bw - 4, h = rh - 4;
        const rad = 8;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(px, py, w, h, rad);
        ctx.fillStyle = rgba(212 * shade, 200 * shade, 182 * shade);
        ctx.fill();
        ctx.clip();
        const g = ctx.createLinearGradient(px, py, px, py + h);
        g.addColorStop(0, 'rgba(255,248,225,0.45)'); g.addColorStop(0.35, 'rgba(255,248,225,0)'); g.addColorStop(1, 'rgba(50,35,30,0.42)');
        ctx.fillStyle = g; ctx.fillRect(px, py, w, h);
        brush(ctx, W, W, rnd, { count: 12, len: [8, 20], width: [2, 4], colors: ['#fff3d5', '#8a7b66'], alpha: [0.15, 0.3], angle: 0.2, jitter: 1 });
        ctx.restore();
        x += bw;
      }
    }
    return toTexture(c);
  });
}

export function cobbleTexture() {
  return memo('cobble', () => {
    // paralelepípedos pequenos e variados (≈ 0,24 m por pedra a 3,4 m/ladrilho), argamassa escura, cantos escurecidos
    const W = 512, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(44);
    ctx.fillStyle = '#26211d'; ctx.fillRect(0, 0, W, W);
    const n = 14, s = W / n;
    const pal = [[168, 158, 144], [140, 132, 124], [186, 164, 138], [122, 116, 112], [156, 134, 114], [178, 172, 160]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cx = (i + 0.5 + (j % 2) * 0.5) * s + (rnd() - 0.5) * 4, cy = (j + 0.5) * s + (rnd() - 0.5) * 4;
      const rx = s * (0.46 + rnd() * 0.04), ry = s * (0.42 + rnd() * 0.05), rot = (rnd() - 0.5) * 0.35, sh = 0.78 + rnd() * 0.4, base = pal[Math.floor(rnd() * pal.length)];
      for (const ox of [-W, 0, W]) {
        const x = cx + ox;
        if (x < -s || x > W + s) continue;
        const g = ctx.createRadialGradient(x - rx * 0.25, cy - ry * 0.3, 1, x, cy, rx * 1.15);
        g.addColorStop(0, rgba(base[0] * sh * 1.12, base[1] * sh * 1.1, base[2] * sh * 1.08)); g.addColorStop(0.65, rgba(base[0] * sh, base[1] * sh, base[2] * sh)); g.addColorStop(1, rgba(base[0] * sh * 0.5, base[1] * sh * 0.5, base[2] * sh * 0.5));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
      }
    }
    brush(ctx, W, W, rnd, { count: 900, len: [2, 6], width: [1, 2], colors: ['#c9bba2', '#3a312a', '#7d6a55'], alpha: [0.06, 0.2] });
    return toTexture(c);
  });
}

export function planksTexture() {
  return memo('planks', () => {
    const W = 256, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(55);
    const n = 6, h = W / n;
    for (let i = 0; i < n; i++) {
      const sh = 0.8 + rnd() * 0.35;
      ctx.fillStyle = rgba(214 * sh, 168 * sh, 120 * sh);
      ctx.fillRect(0, i * h, W, h);
      ctx.save(); ctx.beginPath(); ctx.rect(0, i * h, W, h); ctx.clip();
      brush(ctx, W, W, rnd, { count: 70, len: [40, 120], width: [1, 3], colors: ['#6b4528', '#f3d6a6', '#8c6038'], alpha: [0.1, 0.35], angle: 0, jitter: 0.06, curve: 0.2 });
      ctx.restore();
      const g = ctx.createLinearGradient(0, i * h, 0, (i + 1) * h);
      g.addColorStop(0, 'rgba(255,230,190,0.3)'); g.addColorStop(0.12, 'rgba(255,230,190,0)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,15,5,0.65)');
      ctx.fillStyle = g; ctx.fillRect(0, i * h, W, h);
      // nós
      if (rnd() > 0.5) { ctx.fillStyle = 'rgba(70,40,20,0.5)'; ctx.beginPath(); ctx.ellipse(rnd() * W, i * h + h / 2, 5, 3, 0, 0, 7); ctx.fill(); }
      // juntas verticais
      ctx.fillStyle = 'rgba(30,15,5,0.7)'; ctx.fillRect(rnd() * W, i * h, 2, h);
    }
    return toTexture(c);
  });
}

export function timberTexture() {
  return memo('timber', () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(66);
    ctx.fillStyle = '#b08460'; ctx.fillRect(0, 0, W, W);
    brush(ctx, W, W, rnd, { count: 260, len: [30, 100], width: [1, 3], colors: ['#47301f', '#d9b48a', '#6c4a30', '#2f2014'], alpha: [0.15, 0.5], angle: Math.PI / 2, jitter: 0.08, curve: 0.2 });
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(255,230,190,0.28)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(25,12,4,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    return toTexture(c);
  });
}

export function roofTexture() {
  return memo('roof', () => {
    const W = 256, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(77);
    ctx.fillStyle = '#6a6a6a'; ctx.fillRect(0, 0, W, W);
    const rows = 8, cols = 8, rh = W / rows, cw = W / cols;
    // v=0 embaixo: linhas pintadas de cima para baixo -> telhas inferiores sobrepõem
    for (let r = 0; r < rows; r++) {
      for (let i = -1; i <= cols; i++) {
        const x = (i + (r % 2) * 0.5) * cw, y = r * rh;
        const sh = 0.86 + rnd() * 0.26;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + 1, y - rh * 0.4);
        ctx.lineTo(x + cw - 1, y - rh * 0.4);
        ctx.lineTo(x + cw - 1, y + rh * 0.55);
        ctx.quadraticCurveTo(x + cw / 2, y + rh * 1.2, x + 1, y + rh * 0.55);
        ctx.closePath();
        const g = ctx.createLinearGradient(x, y - rh * 0.4, x, y + rh * 1.0);
        g.addColorStop(0, rgba(205 * sh, 205 * sh, 205 * sh)); g.addColorStop(0.55, rgba(240 * sh, 240 * sh, 240 * sh)); g.addColorStop(1, rgba(150 * sh, 150 * sh, 150 * sh));
        ctx.fillStyle = g; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(30,20,20,0.55)'; ctx.stroke();
        ctx.clip();
        brush(ctx, W, W, rnd, { count: 4, len: [4, 10], width: [1.5, 3], colors: ['#fff', '#444'], alpha: [0.1, 0.25], angle: Math.PI / 2, jitter: 0.5 });
        ctx.restore();
      }
    }
    blotches(ctx, W, W, rnd, 16, 20, 50, ['#fff', '#333'], 0.12);
    return toTexture(c);
  });
}

export function barkTexture() {
  return memo('bark', () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(88);
    ctx.fillStyle = '#9b7552'; ctx.fillRect(0, 0, W, W);
    brush(ctx, W, W, rnd, { count: 340, len: [25, 90], width: [2, 6], colors: ['#4a3322', '#caa57b', '#6d4c33', '#2e1f14'], alpha: [0.2, 0.6], angle: Math.PI / 2, jitter: 0.12, curve: 0.6 });
    return toTexture(c);
  });
}

/** Folhagem pintada: manchas claras/escuras de folhas, sem alfa (cor vem dos vértices). */
export function leafTexture() {
  return memo('leaf', () => {
    const W = 256, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(99);
    ctx.fillStyle = '#c9cfa0'; ctx.fillRect(0, 0, W, W);
    blotches(ctx, W, W, rnd, 70, 12, 40, ['#f2f6c2', '#8d9a62', '#dfe6a6', '#7b8a54'], 0.55);
    for (let i = 0; i < 520; i++) {
      const x = rnd() * W, y = rnd() * H_(W), a = rnd() * 6.28, l = 7 + rnd() * 9, w = 3 + rnd() * 3;
      const light = rnd();
      wrapped(ctx, W, W, x, y, l, () => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = light > 0.5 ? rgba(255, 252, 205, 0.55) : rgba(70, 90, 50, 0.4);
        ctx.beginPath(); ctx.ellipse(0, 0, l, w, 0, 0, 7); ctx.fill();
        ctx.restore();
      });
    }
    return toTexture(c);
  });
}
const H_ = W => W;

export function clothTexture() {
  return memo('cloth', () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(111);
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(0, 0, W, W);
    brush(ctx, W, W, rnd, { count: 500, len: [8, 20], width: [1, 2], colors: ['#fff', '#aaa', '#d0d0d0'], alpha: [0.1, 0.35], angle: 0.5, jitter: 0.2 });
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#000';
    for (let i = 0; i < W; i += 4) { ctx.fillRect(i, 0, 1, W); ctx.fillRect(0, i, W, 1); }
    ctx.globalAlpha = 1;
    return toTexture(c);
  });
}

export function stripeTexture(a = '#d9482b', b = '#f6e7c1') {
  return memo('stripe' + a + b, () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(5);
    const n = 8, s = W / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? b : a; ctx.fillRect(i * s, 0, s, W); }
    // dobras
    for (let i = 0; i < n; i++) {
      const g = ctx.createLinearGradient(i * s, 0, (i + 1) * s, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = g; ctx.fillRect(i * s, 0, s, W);
    }
    brush(ctx, W, W, rnd, { count: 200, len: [10, 30], width: [1, 2], colors: ['#fff', '#000'], alpha: [0.04, 0.12], angle: Math.PI / 2, jitter: 0.3 });
    const g = ctx.createLinearGradient(0, 0, 0, W);
    g.addColorStop(0, 'rgba(0,0,0,0.0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    return toTexture(c);
  });
}

/** Faixa de farol (vermelho/branco) */
export function lighthouseTexture() {
  return memo('lighthouse', () => {
    const W = 256, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(8);
    const n = 6, h = W / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#f5ead0' : '#c8472f'; ctx.fillRect(0, i * h, W, h); }
    brush(ctx, W, W, rnd, { count: 900, len: [14, 36], width: [3, 6], colors: ['#fff6dc', '#7a2c1d', '#d9c6a0', '#e0674a'], alpha: [0.08, 0.25], angle: 0.1, jitter: 0.4 });
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(0.35, 'rgba(255,240,200,0.12)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,0,0,0.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    return toTexture(c);
  });
}

export function flagTexture(c1 = '#c0392b', c2 = '#f4c542', emblem = 'sun') {
  return memo('flag' + c1 + c2 + emblem, () => {
    const W = 256, H = 160, c = makeCanvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(3);
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c2;
    if (emblem === 'stripe') { ctx.fillRect(0, 50, W, 60); }
    else if (emblem === 'diag') { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.55, 0); ctx.lineTo(0, H); ctx.fill(); }
    else {
      ctx.translate(W / 2, H / 2);
      for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(10, -58); ctx.lineTo(-10, -58); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, 7); ctx.fill();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.strokeStyle = '#2b1a10'; ctx.lineWidth = 7; ctx.strokeRect(3, 3, W - 6, H - 6);
    brush(ctx, W, H, rnd, { count: 400, len: [10, 30], width: [2, 4], colors: ['#fff', '#000'], alpha: [0.05, 0.14], angle: 0.2, jitter: 0.5 });
    return toTexture(c, { repeat: false });
  });
}

/** Nuvem estilizada pintada (gradiente quente por baixo) */
export function cloudTexture() {
  return memo('cloud', () => {
    const W = 512, H = 256, c = makeCanvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(14);
    // cúmulos pintados: muitos blobs pequenos, topo claro, base chata arroxeada
    for (let i = 0; i < 70; i++) {
      const u = rnd(), x = W * (0.1 + u * 0.8), edge = 1 - Math.abs(u - 0.5) * 2;
      const r = 14 + rnd() * 34 * (0.35 + edge * 0.65), y = H * 0.62 - r * (0.4 + rnd() * 0.9) * (0.4 + edge);
      const g = ctx.createRadialGradient(x - r * 0.15, y - r * 0.3, r * 0.05, x, y, r);
      g.addColorStop(0, 'rgba(255,250,240,0.98)'); g.addColorStop(0.6, 'rgba(255,232,205,0.9)'); g.addColorStop(1, 'rgba(250,200,185,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-atop';
    const lg = ctx.createLinearGradient(0, H * 0.4, 0, H * 0.66);
    lg.addColorStop(0, 'rgba(170,150,190,0)'); lg.addColorStop(1, 'rgba(150,120,170,0.55)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    // base chata: apaga abaixo da linha
    ctx.globalCompositeOperation = 'destination-out';
    const cut = ctx.createLinearGradient(0, H * 0.64, 0, H * 0.72); cut.addColorStop(0, 'rgba(0,0,0,0)'); cut.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = cut; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    return toTexture(c, { repeat: false });
  });
}

export function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') {
  return memo('glow' + inner + mid, () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
    g.addColorStop(0, inner); g.addColorStop(0.25, mid); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    return toTexture(c, { repeat: false });
  });
}

export function sparkleTexture() {
  return memo('sparkle', () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,240,190,0.7)'); g.addColorStop(0.4, 'rgba(255,200,120,0.12)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    ctx.translate(W / 2, W / 2);
    for (const r of [0, Math.PI / 2]) {
      ctx.save(); ctx.rotate(r);
      const l = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
      l.addColorStop(0, 'rgba(255,240,200,0)'); l.addColorStop(0.5, 'rgba(255,255,255,0.95)'); l.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = l; ctx.fillRect(-W / 2, -2, W, 4); ctx.restore();
    }
    return toTexture(c, { repeat: false });
  });
}

export function beamTexture() {
  return memo('beam', () => {
    const c = makeCanvas(64, 256), ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(0.5, 'rgba(255,236,185,1)'); g.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const v = ctx.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.15, 'rgba(0,0,0,1)'); v.addColorStop(0.7, 'rgba(0,0,0,0.7)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, 64, 256);
    return toTexture(c, { repeat: false });
  });
}

export function smokeTexture() {
  return memo('smoke', () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d'), rnd = mulberry32(2);
    for (let i = 0; i < 14; i++) {
      const x = W / 2 + (rnd() - 0.5) * 40, y = W / 2 + (rnd() - 0.5) * 40, r = 18 + rnd() * 20;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    }
    return toTexture(c, { repeat: false });
  });
}

/** Mapa normal tileável para a água (gerado a partir de um campo de altura periódico). */
export function waterNormalTexture(size = 256) {
  return memo('waternormal' + size, () => {
    const c = makeCanvas(size), ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
    const rnd = mulberry32(2024);
    const waves = [];
    for (let i = 0; i < 14; i++) {
      const kx = Math.round((rnd() * 2 - 1) * 8), ky = Math.round((rnd() * 2 - 1) * 8);
      if (!kx && !ky) { i--; continue; }
      waves.push([kx, ky, rnd() * 6.28, 1 / (1 + Math.hypot(kx, ky) * 0.6)]);
    }
    const hgt = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let h = 0;
      for (const [kx, ky, ph, a] of waves) h += Math.sin((kx * x + ky * y) / size * 6.2832 + ph) * a;
      hgt[y * size + x] = h;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const l = hgt[y * size + (x - 1 + size) % size], r = hgt[y * size + (x + 1) % size];
      const u = hgt[((y - 1 + size) % size) * size + x], d = hgt[((y + 1) % size) * size + x];
      let nx = (l - r) * 0.9, ny = (u - d) * 0.9, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return toTexture(c, { srgb: false });
  });
}

/** Rosto pintado para a esfera da cabeça (frente do rosto em u=0.25). */
export function faceTexture({ skin = '#e9b98f', eye = '#3b2a1d', blush = true, brow = '#4a3322', mouth = '#a5513d', wrinkles = false, glasses = false } = {}) {
  return memo('face' + [skin, eye, blush, brow, mouth, wrinkles, glasses].join(), () => {
    const W = 512, H = 256, c = makeCanvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(7);
    ctx.fillStyle = skin; ctx.fillRect(0, 0, W, H);
    const sk = new THREE.Color(skin);
    const shade = sk.clone().multiplyScalar(0.78).getStyle();
    // sombreamento suave (queixo/orelhas)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,240,220,0.14)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,30,20,0.28)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    brush(ctx, W, H, rnd, { count: 250, len: [10, 25], width: [3, 6], colors: ['#fff2dc', shade], alpha: [0.04, 0.1] });
    const fx = 128, fy = 132;
    if (blush) for (const s of [-1, 1]) {
      const rg = ctx.createRadialGradient(fx + s * 34, fy + 20, 0, fx + s * 34, fy + 20, 20);
      rg.addColorStop(0, 'rgba(235,110,95,0.45)'); rg.addColorStop(1, 'rgba(235,110,95,0)');
      ctx.fillStyle = rg; ctx.fillRect(fx + s * 34 - 24, fy, 48, 50);
    }
    // nariz
    ctx.strokeStyle = 'rgba(120,60,40,0.45)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx - 2, fy + 2); ctx.quadraticCurveTo(fx - 7, fy + 22, fx + 2, fy + 24); ctx.stroke();
    // olhos grandes e brilhantes
    for (const s of [-1, 1]) {
      const ex = fx + s * 27, ey = fy - 6;
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(ex, ey, 13, 12, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(40,20,10,0.55)'; ctx.lineWidth = 2; ctx.stroke();
      const ig = ctx.createRadialGradient(ex, ey - 2, 1, ex, ey, 9);
      ig.addColorStop(0, eye); ig.addColorStop(1, '#16100c');
      ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(ex, ey + 1, 8.5, 9.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0705'; ctx.beginPath(); ctx.arc(ex, ey + 1, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 3, ey - 3, 2.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 3, ey + 4, 1.3, 0, 7); ctx.fill();
      // sobrancelha
      ctx.strokeStyle = brow; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(ex - s * 14, ey - 18 + (s > 0 ? 1 : 0)); ctx.quadraticCurveTo(ex, ey - 26, ex + s * 14, ey - 18); ctx.stroke();
      // pálpebra
      ctx.strokeStyle = 'rgba(50,25,15,0.7)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ex, ey, 13.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    // boca
    ctx.strokeStyle = mouth; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(fx - 12, fy + 40); ctx.quadraticCurveTo(fx, fy + 49, fx + 12, fy + 40); ctx.stroke();
    if (wrinkles) {
      ctx.strokeStyle = 'rgba(110,60,40,0.35)'; ctx.lineWidth = 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx + s * 40, fy + 6); ctx.quadraticCurveTo(fx + s * 46, fy + 26, fx + s * 36, fy + 40); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(fx - 18, fy - 34); ctx.lineTo(fx + 18, fy - 34); ctx.stroke();
    }
    if (glasses) {
      ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + s * 27, fy - 6, 17, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(fx - 10, fy - 8); ctx.lineTo(fx + 10, fy - 8); ctx.stroke();
    }
    return toTexture(c, { repeat: false, aniso: 4 });
  });
}

/** Textura de runas para marcos de pedra */
export function runeTexture(label = '1/4') {
  return memo('rune' + label, () => {
    const W = 256, H = 256, c = makeCanvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(label.length * 13 + label.charCodeAt(0));
    ctx.fillStyle = '#9a9488'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, rnd, 30, 15, 50, ['#cfc8b8', '#6f6a5f', '#7f9a62'], 0.5);
    brush(ctx, W, H, rnd, { count: 500, len: [10, 30], width: [2, 5], colors: ['#d8d1c0', '#5c574d'], alpha: [0.1, 0.3] });
    ctx.fillStyle = 'rgba(30,25,20,0.35)'; ctx.font = 'bold 120px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, W / 2 + 3, H / 2 + 5);
    ctx.fillStyle = '#ffe9a8'; ctx.shadowColor = '#ffcc55'; ctx.shadowBlur = 16;
    ctx.fillText(label, W / 2, H / 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffd77a'; ctx.lineWidth = 5; ctx.strokeRect(24, 24, W - 48, H - 48);
    return toTexture(c, { repeat: false });
  });
}

/** Sprite de texto (placa de nome). Retorna { canvas, texture, aspect } */
export function textSprite(text, { font = 'bold 44px Cinzel, Georgia, serif', color = '#ffe9b0', stroke = '#2a1708', pad = 18, sub = null, subColor = '#bcd7ff' } = {}) {
  const probe = makeCanvas(8, 8).getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + pad * 2;
  const h = (sub ? 108 : 70);
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = stroke;
  ctx.strokeText(text, w / 2, 38); ctx.fillStyle = color; ctx.fillText(text, w / 2, 38);
  if (sub) {
    ctx.font = 'italic 30px Georgia, serif'; ctx.lineWidth = 7;
    ctx.strokeText(sub, w / 2, 82); ctx.fillStyle = subColor; ctx.fillText(sub, w / 2, 82);
  }
  const texture = toTexture(c, { repeat: false, mip: false, aniso: 4 });
  return { canvas: c, texture, aspect: w / h, width: w, height: h };
}

/** Símbolo de missão: "!" ou "?" dourado */
export function questSymbol(symbol = '!', color = '#ffd24a') {
  return memo('qs' + symbol + color, () => {
    const W = 128, c = makeCanvas(W), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,230,140,0.55)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    ctx.font = 'bold 104px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#4a2a06'; ctx.strokeText(symbol, 64, 70);
    const gr = ctx.createLinearGradient(0, 20, 0, 110);
    gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.5, color); gr.addColorStop(1, '#c97d0c');
    ctx.fillStyle = gr; ctx.fillText(symbol, 64, 70);
    return toTexture(c, { repeat: false, mip: false });
  });
}

/** Pergaminho para CSS (retorna data URL) */
export function parchmentDataURL(w = 512, h = 512) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d'), rnd = mulberry32(31);
  ctx.fillStyle = '#e9d6a9'; ctx.fillRect(0, 0, w, h);
  blotches(ctx, w, h, rnd, 60, 40, 140, ['#f6e8c2', '#cfae72', '#dcc28a', '#b88f55'], 0.35);
  brush(ctx, w, h, rnd, { count: 1400, len: [6, 22], width: [1, 3], colors: ['#fff3d0', '#a78248', '#c5a468'], alpha: [0.05, 0.18] });
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(110,70,20,0)'); vg.addColorStop(1, 'rgba(100,55,15,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.88);
}

export function woodDataURL(w = 256, h = 256) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d'), rnd = mulberry32(37);
  ctx.fillStyle = '#4a2f1c'; ctx.fillRect(0, 0, w, h);
  brush(ctx, w, h, rnd, { count: 700, len: [30, 120], width: [1, 3], colors: ['#2a1608', '#6e4829', '#3b2312', '#855a33'], alpha: [0.2, 0.55], angle: 0, jitter: 0.08, curve: 0.3 });
  return c.toDataURL('image/jpeg', 0.85);
}

export function clearTextureCache() { cache.clear(); }
