// Seeded canvas painters (art bible §1.5): hand-painted look, no per-pixel noise.
import * as THREE from 'three';
import { P } from './palette.js?v=aed5dbba19';
import { canvasTex, track } from './util.js?v=aed5dbba19';

const hexToRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const shade = (h, k) => { const [r, g, b] = hexToRgb(h); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; };
const rgba = (h, a) => { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; };
function wrapDraw(S, fn) { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); }

function blotches(ctx, S, r, base, n = 8, amp = 0.14) {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, rad = S * (0.25 + r() * 0.2);
    const k = 1 + (r() - 0.5) * 0.16;
    wrapDraw(S, (dx, dy) => { const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); const col = hexToRgb(base).map(c => Math.min(255, Math.round(c * k))).join(',');
      g.addColorStop(0, `rgba(${col},${amp + r() * 0.04})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); });
  }
}
function stroke(ctx, x, y, len, wid, ang, color, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, len / 2, wid / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function glaze(ctx, S, h = S) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(P.lightTint, 0.10)); g.addColorStop(1, rgba(P.shadowTint, 0.14));
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, h);
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export function paintStone(ctx, S, r, lit = P.quayLit, shadow = P.quayShadow, mossy = true) {
  ctx.fillStyle = shadow; ctx.fillRect(0, 0, S, S);
  const rows = 5, rh = S / rows;
  for (let row = 0; row < rows; row++) {
    let x = -(r() * 60) - (row % 2 ? 40 : 0);
    while (x < S) {
      const bw = (70 + r() * 40) * (S / 256); const k = 1 + (r() - 0.5) * 0.14;
      const bx = x + 2.5, by = row * rh + 2.5, w = bw - 5, h = rh - 5;
      wrapDraw(S, (dx, dy) => {
        if (bx + dx > S || bx + dx + w < 0 || by + dy > S || by + dy + h < 0) return;
        ctx.fillStyle = shade(lit, k); roundRect(ctx, bx + dx, by + dy, w, h, 8); ctx.fill();
        for (let i = 0; i < 4; i++) stroke(ctx, bx + dx + w * (0.15 + r() * 0.3), by + dy + h * (0.2 + r() * 0.3), 14 + r() * 18, 3, -0.5 + r() * 0.3, '#ffffff', 0.12);
        for (let i = 0; i < 2; i++) stroke(ctx, bx + dx + w * (0.6 + r() * 0.3), by + dy + h * (0.7 + r() * 0.2), 14 + r() * 12, 3, -0.3, P.shadowTint, 0.25);
        ctx.lineCap = 'round'; ctx.lineWidth = 2.2; ctx.strokeStyle = rgba(P.lightTint, 0.4); ctx.beginPath(); ctx.moveTo(bx + dx + 6, by + dy + 2); ctx.lineTo(bx + dx + w - 6, by + dy + 2); ctx.stroke();
        ctx.lineWidth = 3; ctx.strokeStyle = rgba(P.shadowTint, 0.45); ctx.beginPath(); ctx.moveTo(bx + dx + 6, by + dy + h - 1); ctx.lineTo(bx + dx + w - 2, by + dy + h - 1); ctx.lineTo(bx + dx + w - 2, by + dy + 8); ctx.stroke();
      });
      if (r() < 0.17) { ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.beginPath(); const cx = bx + w * 0.3, cy = by + 4; ctx.moveTo(cx, cy); ctx.lineTo(cx + 8, cy + h * 0.35); ctx.lineTo(cx - 4, cy + h * 0.6); ctx.lineTo(cx + 6, cy + h * 0.9); ctx.stroke(); }
      if (mossy && row >= rows - 2 && r() < 0.5) stroke(ctx, bx + r() * w, by + h + 1, 16, 6, 0, P.moss, 0.5);
      x += bw;
    }
  }
  glaze(ctx, S);
}
export function paintWood(ctx, S, r, base = P.timber, dark = P.timberDark) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, S, S); blotches(ctx, S, r, base, 6, 0.12);
  const pw = S / 4;
  for (let i = 0; i < 4; i++) {
    const x0 = i * pw; ctx.fillStyle = shade(base, 0.94 + r() * 0.12); ctx.fillRect(x0 + 1.5, 0, pw - 3, S);
    for (let g = 0; g < 12; g++) { const gx = x0 + 6 + r() * (pw - 12), y0 = r() * S * 0.5, len = 60 + r() * 140; ctx.strokeStyle = g % 2 ? dark : '#8a5a34'; ctx.globalAlpha = 0.28; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, y0); ctx.quadraticCurveTo(gx + (r() - 0.5) * 8, y0 + len / 2, gx, y0 + len); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (r() < 0.5) { const kx = x0 + pw / 2, ky = r() * S; for (let k = 0; k < 3; k++) { ctx.strokeStyle = dark; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(kx, ky, 10 - k * 3, 6 - k * 1.8, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; }
    ctx.fillStyle = P.ink; ctx.fillRect(x0 - 1.5, 0, 3, S);
    for (const ny of [S * 0.1, S * 0.9]) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(x0 + pw / 2, ny, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = rgba(P.lightTint, 0.5); ctx.fillRect(x0 + pw / 2 - 1, ny - 1.5, 1, 1); }
  }
  glaze(ctx, S);
}
export function paintRoof(ctx, S, r, base = P.roofTeal, shadow = P.roofTealShadow, hi = '#5fb0b0') {
  ctx.fillStyle = shadow; ctx.fillRect(0, 0, S, S);
  const rows = 7, th = S / rows, tw = S / 7;
  for (let row = rows - 1; row >= 0; row--) for (let i = -1; i < 8; i++) {
    const x = i * tw + (row % 2 ? tw / 2 : 0), y = row * th;
    const k = 0.9 + r() * 0.2; const c = r() < 0.125 ? hi : (r() < 0.09 ? shadow : base);
    wrapDraw(S, (dx, dy) => { ctx.fillStyle = shade(c, k); ctx.beginPath(); ctx.moveTo(x + dx, y + dy - 8); ctx.lineTo(x + tw + dx, y + dy - 8); ctx.lineTo(x + tw + dx, y + th * 0.6 + dy); ctx.arc(x + tw / 2 + dx, y + th * 0.6 + dy, tw / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(P.lightTint, 0.35); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x + tw / 2 + dx, y + th * 0.6 + dy, tw / 2 - 2, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.fillStyle = rgba(P.shadowTint, 0.28); ctx.fillRect(x + dx, y + dy - 8, tw, 6); });
    if (r() < 0.05) stroke(ctx, x + tw / 2, y + th * 0.4, 14, 7, 0, P.moss, 0.5);
  }
  glaze(ctx, S);
}
export function paintGrass(ctx, S, r, lit = P.grassLit, shadow = P.grassShadow, accents = ['#ff8fb0', '#ffd84a'], path = false) {
  ctx.fillStyle = shadow; ctx.fillRect(0, 0, S, S); blotches(ctx, S, r, lit, 10, 0.2);
  const layers = [[420, shadow, 0.5], [330, '#5e9a38', 0.45], [150, lit, 0.55]];
  for (const [n, c, a] of layers) for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S; wrapDraw(S, (dx, dy) => { if (x + dx < -20 || x + dx > S + 20 || y + dy < -20 || y + dy > S + 20) return; stroke(ctx, x + dx, y + dy, 10 + r() * 12, 2.4, -Math.PI / 2 + (r() - 0.5) * 0.9, shade(c, 0.9 + r() * 0.25), a); }); }
  for (let i = 0; i < 12; i++) { const x = r() * S, y = r() * S; for (let b = 0; b < 5; b++) stroke(ctx, x + b * 3, y - b, 14, 2.5, -Math.PI / 2 + (b - 2) * 0.2, '#b8d85a', 0.6); }
  for (let i = 0; i < 20; i++) { ctx.fillStyle = accents[i % accents.length]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(r() * S, r() * S, 2.6, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  if (path) {
    const g = ctx.createLinearGradient(0, S * 0.25, 0, S * 0.75); g.addColorStop(0, rgba(P.pathShadow, 0)); g.addColorStop(0.5, rgba(P.pathLit, 0.95)); g.addColorStop(1, rgba(P.pathShadow, 0)); ctx.fillStyle = g; ctx.fillRect(0, S * 0.2, S, S * 0.6);
    for (let i = 0; i < 40; i++) { const x = r() * S, y = S * (0.3 + r() * 0.4); ctx.fillStyle = shade('#b8a078', 0.8 + r() * 0.3); ctx.beginPath(); ctx.ellipse(x, y, 4 + r() * 5, 3 + r() * 3, 0, 0, 7); ctx.fill(); ctx.fillStyle = rgba(P.lightTint, 0.5); ctx.fillRect(x - 2, y - 2, 2, 1.5); }
  }
  glaze(ctx, S);
}
export function paintPlaster(ctx, S, r, lit = P.plasterLit, sh = P.plasterShadow) {
  ctx.fillStyle = lit; ctx.fillRect(0, 0, S, S); blotches(ctx, S, r, lit, 8, 0.14);
  for (let i = 0; i < 60; i++) stroke(ctx, r() * S, r() * S, 40, 8, (r() - 0.5) * 0.1, i % 2 ? '#ffffff' : sh, 0.12);
  const g = ctx.createLinearGradient(0, S * 0.8, 0, S); g.addColorStop(0, rgba(sh, 0)); g.addColorStop(1, rgba(sh, 0.55)); ctx.fillStyle = g; ctx.fillRect(0, S * 0.8, S, S * 0.2);
  for (let i = 0; i < 3; i++) { const x = r() * S * 0.8, y = r() * S * 0.7; ctx.fillStyle = P.quayLit; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 5; k++) ctx.lineTo(x + 10 + r() * 28, y + (k % 2) * 10 + r() * 22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(P.ink, 0.5); ctx.lineWidth = 2; ctx.stroke(); }
  glaze(ctx, S);
}
export function paintCloth(ctx, S, r, base = '#c9344a', trim = true) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 5; i++) { const x = (i + 0.5) * S / 5, g = ctx.createLinearGradient(x - 15, 0, x + 15, 0); g.addColorStop(0, rgba('#000000', 0.2)); g.addColorStop(0.5, rgba('#ffffff', 0.12)); g.addColorStop(1, rgba('#000000', 0.2)); ctx.fillStyle = g; ctx.fillRect(x - 15, 0, 30, S); }
  ctx.strokeStyle = rgba('#000000', 0.06); ctx.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y + 8); ctx.stroke(); }
  if (trim) { ctx.fillStyle = P.gold; ctx.fillRect(0, S - 22, S, 10); ctx.fillStyle = P.goldDark; ctx.fillRect(0, S - 24, S, 2); for (let x = 6; x < S; x += 12) { ctx.fillStyle = P.goldDark; ctx.beginPath(); ctx.moveTo(x, S - 6); ctx.lineTo(x + 4, S - 2); ctx.lineTo(x, S + 2); ctx.lineTo(x - 4, S - 2); ctx.fill(); } }
  glaze(ctx, S);
}
export function paintHeartEmblem(ctx, cx, cy, R, withPoints = true) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = P.heartCore; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); } ctx.closePath(); ctx.fill();
  ctx.strokeStyle = P.heartCoreHot; ctx.lineWidth = R * 0.08; ctx.stroke();
  if (withPoints) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; ctx.fillStyle = P.heartPoint; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.22) * R * 0.62, Math.sin(a - 0.22) * R * 0.62); ctx.lineTo(Math.cos(a) * R * 1.15, Math.sin(a) * R * 1.15); ctx.lineTo(Math.cos(a + 0.22) * R * 0.62, Math.sin(a + 0.22) * R * 0.62); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
export function paintBanner(ctx, S, r, base = P.banner) {
  paintCloth(ctx, S, r, base, true); paintHeartEmblem(ctx, S / 2, S * 0.42, S * 0.2);
}
// Maps: variant 'reino' | 'gaps' | 'handwriting' | 'violet' | 'fractions'
export const REGION_MAP = { castelo: [0.5, 0.5], porto: [0.15, 0.82], floresta: [0.1, 0.45], aldeia: [0.27, 0.12], colinas: [0.85, 0.28], forja: [0.86, 0.82], eclipse: [0.58, 0.04] };
export function paintMap(ctx, S, r, variant = 'reino', ink = P.parchmentInk) {
  ctx.fillStyle = P.parchment; ctx.fillRect(0, 0, S, S); blotches(ctx, S, r, '#c8ab72', 6, 0.1);
  for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) { const g = ctx.createRadialGradient(x, y, 0, x, y, S * 0.55); g.addColorStop(0, 'rgba(90,61,43,0.55)'); g.addColorStop(1, 'rgba(90,61,43,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); }
  for (let i = 0; i < 30; i++) stroke(ctx, r() * S, r() * S, 10 + r() * 30, 8 + r() * 14, r() * 3, '#7a5230', 0.07);
  const px = n => REGION_MAP[n][0] * S, py = n => REGION_MAP[n][1] * S;
  const violet = variant === 'violet';
  const drawRoad = (a, b, c, d, wob = 0) => { ctx.setLineDash([6, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = violet ? P.heartCore : ink; ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + wob, (b + d) / 2 - wob, c, d); ctx.stroke(); ctx.setLineDash([]); };
  ctx.lineCap = 'round';
  // canyon ring
  ctx.strokeStyle = rgba(ink, 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.13, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.17, 0, 7); ctx.stroke();
  const regs = ['porto', 'floresta', 'aldeia', 'colinas', 'forja'];
  regs.forEach((n, i) => { if (variant === 'violet') { ctx.shadowColor = P.heartCore; ctx.shadowBlur = 14; } drawRoad(px(n), py(n), S / 2, S / 2, (i - 2) * 14); ctx.shadowBlur = 0; });
  if (!violet) drawRoad(px('eclipse'), py('eclipse'), S / 2, S / 2, 0);
  ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = 3;
  const icon = {
    porto: (x, y) => { ctx.beginPath(); ctx.arc(x, y - 8, 4, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 12); ctx.moveTo(x - 10, y + 4); ctx.quadraticCurveTo(x, y + 20, x + 10, y + 4); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.stroke(); },
    floresta: (x, y) => { for (const o of [-8, 8]) { ctx.beginPath(); ctx.moveTo(x + o, y - 14); ctx.lineTo(x + o + 9, y + 6); ctx.lineTo(x + o - 9, y + 6); ctx.closePath(); ctx.fill(); } },
    aldeia: (x, y) => { ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 9, y, 18, 8); },
    colinas: (x, y) => { ctx.beginPath(); ctx.moveTo(x - 16, y + 8); ctx.quadraticCurveTo(x - 6, y - 14, x + 4, y + 8); ctx.quadraticCurveTo(x + 10, y - 6, x + 18, y + 8); ctx.stroke(); },
    forja: (x, y) => { ctx.fillRect(x - 12, y - 2, 24, 6); ctx.fillRect(x - 5, y + 4, 10, 8); ctx.fillRect(x - 16, y - 6, 12, 5); },
    eclipse: (x, y) => { ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 4, y - 2, 9, 0, 7); ctx.fill(); },
    castelo: (x, y) => { ctx.fillRect(x - 12, y - 4, 24, 14); for (const o of [-12, -2, 8]) ctx.fillRect(x + o, y - 10, 5, 7); ctx.fillStyle = P.heartCore; ctx.beginPath(); ctx.arc(x, y - 16, 5, 0, 7); ctx.fill(); ctx.fillStyle = ink; },
  };
  for (const n of Object.keys(REGION_MAP)) if (!(variant === 'violet' && n === 'eclipse')) icon[n](px(n), py(n));
  if (variant === 'gaps') {
    for (const [x, y, rad] of [[0.3, 0.3, 0.1], [0.7, 0.62, 0.11], [0.22, 0.62, 0.08], [0.72, 0.18, 0.08], [0.45, 0.82, 0.09]]) {
      ctx.fillStyle = '#e8d7ab'; ctx.beginPath(); for (let a = 0; a < 14; a++) { const ang = a / 14 * Math.PI * 2, rr = S * rad * (0.7 + r() * 0.5); ctx.lineTo(x * S + Math.cos(ang) * rr, y * S + Math.sin(ang) * rr); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(ink, 0.3); ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  if (variant === 'handwriting') {
    ctx.strokeStyle = '#3a2140'; ctx.lineWidth = 2;
    for (let l = 0; l < 4; l++) { ctx.beginPath(); for (let x = S * 0.1; x < S * 0.78 - l * 30; x += 3) { const y = S * (0.2 + l * 0.07) + Math.sin(x * 0.22) * 4 + Math.sin(x * 0.07 + l) * 3; x === S * 0.1 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.font = 'italic 44px Georgia'; ctx.fillStyle = '#3a2140'; ctx.fillText('M.', S * 0.78, S * 0.9);
  }
  if (variant === 'fractions') { ctx.font = 'bold 26px Georgia'; ctx.fillStyle = ink; ctx.fillText('1/2', S * 0.18, S * 0.35); ctx.fillText('2/4', S * 0.62, S * 0.35); ctx.lineWidth = 3; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(S * 0.1, S * 0.5); ctx.lineTo(S * 0.45, S * 0.5); ctx.moveTo(S * 0.55, S * 0.5); ctx.lineTo(S * 0.9, S * 0.5); for (let i = 0; i <= 2; i++) { ctx.moveTo(S * (0.1 + i * 0.175), S * 0.47); ctx.lineTo(S * (0.1 + i * 0.175), S * 0.53); } for (let i = 0; i <= 4; i++) { ctx.moveTo(S * (0.55 + i * 0.0875), S * 0.47); ctx.lineTo(S * (0.55 + i * 0.0875), S * 0.53); } ctx.stroke(); }
}
export function paintCompass(ctx, S) {
  ctx.fillStyle = P.marble; ctx.fillRect(0, 0, S, S); const c = S / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#ece6f4'); g.addColorStop(1, '#a89fc0'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, c - 2, 0, 7); ctx.fill();
  ctx.strokeStyle = P.goldDark; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c, c, c * 0.93, 0, 7); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c, c, c * 0.62, 0, 7); ctx.stroke();
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; ctx.fillStyle = i === 5 ? P.heartPoint : P.gold; ctx.beginPath(); ctx.moveTo(c + Math.cos(a - 0.14) * c * 0.16, c + Math.sin(a - 0.14) * c * 0.16); ctx.lineTo(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92); ctx.lineTo(c + Math.cos(a + 0.14) * c * 0.16, c + Math.sin(a + 0.14) * c * 0.16); ctx.fill(); }
  ctx.strokeStyle = P.goldDark; ctx.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * c * 0.62, c + Math.sin(a) * c * 0.62); ctx.lineTo(c + Math.cos(a) * c * 0.7, c + Math.sin(a) * c * 0.7); ctx.stroke(); }
}
// panoramic backdrop of hills + castle silhouette (512x128)
export function paintBackdrop(ctx, W, H, r, tints) {
  const [sky0, sky1, far, mid, near] = tints;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky0); g.addColorStop(0.7, sky1); g.addColorStop(1, sky1); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const layer = (base, amp, seed, col, f1) => { const rr = (n => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed); const ph = [rr() * 6, rr() * 6, rr() * 6]; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 4) { const a = x / W * Math.PI * 2; ctx.lineTo(x, base - amp * (0.5 + 0.3 * Math.sin(a * f1 + ph[0]) + 0.2 * Math.sin(a * f1 * 2.3 + ph[1]) + 0.1 * Math.sin(a * f1 * 5 + ph[2]))); } ctx.lineTo(W, H); ctx.fill(); };
  layer(H * 0.62, 28, 11, far, 3); layer(H * 0.78, 24, 23, mid, 4); layer(H * 0.95, 18, 37, near, 5);
  // castle silhouette at north (u = 0)
  ctx.fillStyle = far; const cx = 0; for (const dx of [-W, 0]) { const x = cx + dx; ctx.fillRect(x - 14, H * 0.42, 28, H * 0.25); for (const o of [-18, 18]) { ctx.fillRect(x + o - 4, H * 0.36, 8, H * 0.3); ctx.beginPath(); ctx.moveTo(x + o - 6, H * 0.36); ctx.lineTo(x + o, H * 0.28); ctx.lineTo(x + o + 6, H * 0.36); ctx.fill(); } ctx.beginPath(); ctx.moveTo(x - 6, H * 0.42); ctx.lineTo(x, H * 0.22); ctx.lineTo(x + 6, H * 0.42); ctx.fill(); }
}
export function paintLandscapeVista(ctx, W, H, r, golden = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, golden ? '#9ec5ee' : '#7fb3ee'); g.addColorStop(0.6, golden ? '#ffe0b0' : '#d6ecff'); g.addColorStop(1, '#c8e0b0'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) stroke(ctx, r() * W, H * (0.1 + r() * 0.3), 90 + r() * 120, 22, 0, '#ffffff', 0.5);
  ctx.fillStyle = '#9fbf8a'; ctx.beginPath(); ctx.moveTo(0, H * 0.75); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, H * 0.7 - Math.sin(x * 0.012) * 18 - Math.sin(x * 0.04) * 6); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = '#efe6d2'; const cx = W * 0.5; ctx.fillRect(cx - 40, H * 0.4, 80, H * 0.3); for (const o of [-48, 48]) { ctx.fillRect(cx + o - 10, H * 0.32, 20, H * 0.38); ctx.fillStyle = '#2f55a4'; ctx.beginPath(); ctx.moveTo(cx + o - 14, H * 0.32); ctx.lineTo(cx + o, H * 0.2); ctx.lineTo(cx + o + 14, H * 0.32); ctx.fill(); ctx.fillStyle = '#efe6d2'; }
  ctx.fillStyle = '#2f55a4'; ctx.beginPath(); ctx.moveTo(cx - 14, H * 0.4); ctx.lineTo(cx, H * 0.1); ctx.lineTo(cx + 14, H * 0.4); ctx.fill();
}

// ---------------- cached texture accessors ----------------
const cache = {};
function cached(key, f) { return cache[key] || (cache[key] = f()); }
export const TEX = {
  stone: (k = 'quay') => cached('stone' + k, () => canvasTex(256, (c, S, r) => k === 'castle' ? paintStone(c, S, r, P.stoneLit, P.stoneCool, false) : k === 'ecl' ? paintStone(c, S, r, P.eclStone, P.eclStoneDark, false) : paintStone(c, S, r), 11)),
  castleWall: () => cached('castleWall', () => canvasTex(512, (c, S, r) => paintStone(c, S, r, P.stoneLit, P.stoneWarm, false), 12)),
  wood: (k = 'timber') => cached('wood' + k, () => canvasTex(256, (c, S, r) => k === 'light' ? paintWood(c, S, r, '#8a6242', '#5a3d2b') : paintWood(c, S, r), 13)),
  roof: (k = 'teal') => cached('roof' + k, () => canvasTex(256, (c, S, r) => k === 'terra' ? paintRoof(c, S, r, P.roofTerra, '#7a2f1f', P.roofTerraHi) : k === 'blue' ? paintRoof(c, S, r, P.roofBlue, '#1d3a78', P.roofBlueHi) : k === 'thatch' ? paintRoof(c, S, r, '#b89a52', '#6a5530', '#d8be72') : k === 'dark' ? paintRoof(c, S, r, P.eclRoof, '#120c20', '#4a3a70') : paintRoof(c, S, r), 14)),
  grass: (k = 'porto') => cached('grass' + k, () => canvasTex(512, (c, S, r) => k === 'forest' ? paintGrass(c, S, r, P.canopyLit, '#2a6a3a', ['#ff8fb0', '#ffd84a']) : k === 'path' ? paintGrass(c, S, r, P.grassLit, P.grassShadow, ['#ff8fb0', '#ffd84a'], true) : k === 'dark' ? paintGrass(c, S, r, '#4a4a5a', '#2a2540', ['#8a5fff', '#c58cff']) : paintGrass(c, S, r), 15)),
  plaster: () => cached('plaster', () => canvasTex(256, (c, S, r) => paintPlaster(c, S, r), 16)),
  plasterStone: () => cached('plasterS', () => canvasTex(256, (c, S, r) => paintPlaster(c, S, r, '#efe6d2', '#b9a98f'), 17)),
  cloth: color => cached('cloth' + color, () => canvasTex(256, (c, S, r) => paintCloth(c, S, r, color, true), 18)),
  banner: () => cached('banner', () => canvasTex(256, (c, S, r) => paintBanner(c, S, r), 19)),
  map: (v = 'reino') => cached('map' + v, () => canvasTex(512, (c, S, r) => paintMap(c, S, r, v), 20 + v.length, { clamp: true })),
  compass: () => cached('compass', () => canvasTex(512, (c, S) => paintCompass(c, S), 21, { clamp: true })),
  backdrop: k => cached('bd' + k, () => { const tints = { day: ['#7fb3ee', '#d6ecff', '#a9c8b0', '#8fb070', '#6f9a50'], golden: ['#6f95d0', '#ffd9a0', '#c8a8a0', '#a0a860', '#7a9a45'], forest: ['#9fd6e8', '#cfeedd', '#4a8a6a', '#3e8f3f', '#2a6a3a'], hills: ['#4f8fe0', '#d6ecff', '#8fb0b0', '#8fae5a', '#6f9a3a'], eclipse: ['#1b1030', '#6a2f6a', '#2a1f45', '#1f1a30', '#150f24'], storm: ['#0b1020', '#1c2a48', '#141c30', '#101828', '#0c1220'] }[k] || [];
    return canvasTex(512, (c, W, r, H) => paintBackdrop(c, W, H, r, tints), 30 + k.length, { w: 1024, h: 256 }); }),
  vista: (g = false) => cached('vista' + g, () => canvasTex(512, (c, W, r, H) => paintLandscapeVista(c, W, H, r, g), 40, { w: 512, h: 256, clamp: true })),
};

// ---------------- sprite textures ----------------
function sprite(kind) {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  if (kind === 'glow') { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  else if (kind === 'dot') { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  else if (kind === 'star') { x.translate(32, 32); const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 5 : 30; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); }
  else if (kind === 'cloud') { for (let i = 0; i < 9; i++) { const px = 14 + Math.random() * 36, py = 22 + Math.random() * 20, r = 10 + Math.random() * 12; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); } }
  else if (kind === 'flame') { const g = x.createRadialGradient(32, 40, 2, 32, 36, 26); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.35, 'rgba(255,200,90,0.95)'); g.addColorStop(1, 'rgba(255,100,20,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(32, 2); x.bezierCurveTo(52, 26, 50, 50, 32, 58); x.bezierCurveTo(14, 50, 12, 26, 32, 2); x.fill(); }
  else if (kind === 'ring') { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.stroke(); const g = x.createRadialGradient(32, 32, 20, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else if (kind === 'ray') { const g = x.createLinearGradient(0, 0, S, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); const g2 = x.createLinearGradient(0, 0, 0, S); g2.addColorStop(0, 'rgba(0,0,0,0.0)'); g2.addColorStop(0.15, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.9)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, S, S); }
  else if (kind === 'streak') { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(28, 0, 8, S); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return track(t);
}
export const SPR = (k) => cached('spr' + k, () => sprite(k));

// faces (transparent overlay planes); mouthOpen toggles
export function faceTexture(opts = {}) {
  const key = 'face' + JSON.stringify(opts);
  return cached(key, () => {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    const eye = opts.eye || '#2a2140';
    for (const sx of [-1, 1]) {
      const ex = S / 2 + sx * 24, ey = S * 0.46;
      x.fillStyle = '#fff8ee'; x.beginPath(); x.ellipse(ex, ey, 11, 12, 0, 0, 7); x.fill();
      x.fillStyle = opts.iris || '#3a2a30'; x.beginPath(); x.arc(ex, ey + 1, 7.5, 0, 7); x.fill();
      x.fillStyle = eye; x.beginPath(); x.arc(ex, ey + 1, 4, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - 2.5, ey - 2, 2.2, 0, 7); x.fill();
      x.strokeStyle = opts.brow || '#2a2140'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(ex - sx * 13, ey - 17 + (opts.stern ? -sx * 0 : 0)); x.lineTo(ex + sx * 12, ey - 20 - (opts.stern ? 4 : 0)); x.stroke();
    }
    x.fillStyle = 'rgba(190,100,80,0.16)'; x.beginPath(); x.ellipse(S / 2 - 38, S * 0.62, 11, 6, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(S / 2 + 38, S * 0.62, 11, 6, 0, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return track(t);
  });
}
export function mouthTexture(open) {
  return cached('mouth' + open, () => {
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    if (open) { x.fillStyle = '#5a1f2a'; x.beginPath(); x.ellipse(32, 30, 11, 9, 0, 0, 7); x.fill(); x.fillStyle = '#e05a60'; x.beginPath(); x.ellipse(32, 36, 7, 4, 0, 0, 7); x.fill(); }
    else { x.strokeStyle = '#5a2a2a'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 30); x.quadraticCurveTo(32, 38, 44, 30); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return track(t);
  });
}
export function clearTexCache() { for (const k in cache) delete cache[k]; }
