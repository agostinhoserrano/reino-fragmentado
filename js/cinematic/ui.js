// DOM layer: letterbox, subtitles, chapter cards, title, lower-thirds, Heart counter, flash, fade.
import { P } from './palette.js?v=aed5dbba19';

const SERIF = "'Cormorant Garamond','Trajan Pro','Cinzel',Georgia,'Times New Roman',serif";
const CSS = `
.cn-root{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:${SERIF};overflow:hidden;user-select:none}
.cn-bar{position:absolute;left:0;right:0;height:12%;background:#050309;transition:height 1.2s cubic-bezier(.4,0,.2,1)}
.cn-bar.t{top:0}.cn-bar.b{bottom:0}
.cn-sub{position:absolute;left:0;right:0;bottom:0;height:12%;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 10%;box-sizing:border-box;transition:opacity .25s}
.cn-sub span{display:block;color:${P.parchment};font-size:clamp(15px,3.0vh,34px);line-height:1.18;font-weight:600;letter-spacing:.01em;text-shadow:-2px 0 ${P.parchmentInk},2px 0 ${P.parchmentInk},0 -2px ${P.parchmentInk},0 2px ${P.parchmentInk},-1.4px -1.4px ${P.parchmentInk},1.4px 1.4px ${P.parchmentInk},-1.4px 1.4px ${P.parchmentInk},1.4px -1.4px ${P.parchmentInk},0 3px 8px rgba(0,0,0,.6)}
.cn-sub b{color:${P.gold};font-variant:small-caps;letter-spacing:.12em;margin-right:.6em;font-weight:700}
.cn-flash{position:absolute;inset:0;background:#fff;opacity:0}
.cn-fade{position:absolute;inset:0;background:#000;opacity:1}
.cn-card{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0}
.cn-gold{background:linear-gradient(180deg,#fff0b0 0%,${P.gold} 45%,${P.goldDark} 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1px 0 ${P.goldDark}) drop-shadow(0 0 14px rgba(226,178,60,.35))}
.cn-card h1{margin:.3em 0 0;font-weight:600;font-size:clamp(26px,5.2vh,60px);letter-spacing:.14em;text-transform:none;text-align:center;font-variant:small-caps}
.cn-rule{height:2px;width:0;background:linear-gradient(90deg,transparent,${P.gold},transparent);margin-top:1.6vh}
.cn-emblem{width:clamp(34px,6vh,66px);height:auto}
.cn-title{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.cn-title::before{content:'';position:absolute;left:0;right:0;top:30%;height:36%;background:radial-gradient(ellipse at center,rgba(8,5,16,.72),rgba(8,5,16,.35) 55%,transparent 75%);pointer-events:none}
.cn-title .l1{font-size:clamp(34px,7.4vh,86px);font-weight:700;white-space:nowrap;letter-spacing:.6em;opacity:0;text-indent:.6em;position:relative}
.cn-title .l2{font-size:clamp(16px,3.2vh,38px);color:${P.parchment};letter-spacing:.3em;margin-top:2.2vh;opacity:0;text-shadow:0 2px 6px rgba(0,0,0,.7);font-style:italic}
.cn-crack{position:absolute;pointer-events:none;opacity:0}
.cn-lt{position:absolute;left:7%;bottom:15.5%;opacity:0;transition:opacity .5s,transform .5s;transform:translateY(8px);border-left:3px solid ${P.gold};padding:.2em 0 .2em .8em;background:linear-gradient(90deg,rgba(5,3,9,.55),transparent)}
.cn-lt.on{opacity:1;transform:none}
.cn-lt .n{color:${P.gold};font-size:clamp(18px,3.4vh,38px);font-weight:700;letter-spacing:.06em}
.cn-lt .r{color:${P.parchment};font-size:clamp(13px,2.3vh,26px);font-style:italic}
.cn-counter{position:absolute;right:3.2%;top:15%;width:clamp(48px,8vh,86px);opacity:0;transition:opacity .8s;text-align:center;color:${P.parchment};font-size:clamp(12px,2.2vh,24px);font-weight:700;text-shadow:0 2px 6px #000}
.cn-counter.on{opacity:1}
.cn-hint{position:absolute;left:2%;bottom:.6%;color:rgba(234,217,176,.55);font-size:clamp(10px,1.7vh,16px);font-family:system-ui,sans-serif;transition:opacity 1s;letter-spacing:.04em}
.cn-paint{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;background:radial-gradient(ellipse at center,rgba(20,12,8,.55),rgba(5,3,9,.95))}
.cn-paint .fr{position:relative;height:74%;aspect-ratio:var(--ar,1.5);padding:10px;box-sizing:content-box;background:linear-gradient(135deg,#f6d77a,#b18f50 45%,#f2c75a 70%,#7a5a22);border-radius:3px;box-shadow:0 14px 50px rgba(0,0,0,.8),inset 0 0 0 2px #7a5a22;transform:rotate(-1.5deg)}
.cn-paint .fr .in{position:absolute;inset:10px;overflow:hidden;background:#f8ebd2;box-shadow:inset 0 0 40px rgba(60,30,10,.55)}
.cn-paint .fr img{width:100%;height:100%;object-fit:cover;display:block}
.cn-paint .fr .vg{position:absolute;inset:0;box-shadow:inset 0 0 70px rgba(30,15,5,.65);pointer-events:none}
.cn-root.pt .cn-bar{height:3.5%}
.cn-root.pt .cn-sub{height:15%;background:linear-gradient(0deg,rgba(5,3,9,.78),rgba(5,3,9,.45) 55%,transparent)}
.cn-root.pt .cn-lt{bottom:17%}
.cn-load{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#1a1030 0%,#07040d 75%);transition:opacity .6s ease;z-index:3}
.cn-load.out{opacity:0}
.cn-load .t{font-size:clamp(24px,5vh,56px);font-weight:600;letter-spacing:.2em;font-variant:small-caps;margin-top:.5em;text-align:center}
.cn-load .bar{width:min(46vw,360px);height:3px;margin-top:3.2vh;background:rgba(226,178,60,.18);border-radius:2px;overflow:hidden}
.cn-load .bar i{display:block;height:100%;width:6%;background:linear-gradient(90deg,${P.goldDark},${P.gold},#fff0b0);transition:width .5s ease-out}
.cn-load .s{margin-top:1.6vh;color:rgba(234,217,176,.6);font-size:clamp(12px,2vh,20px);font-style:italic;letter-spacing:.08em}
.cn-skip{display:block;position:absolute;right:14px;top:12px;min-width:84px;min-height:34px;padding:0 14px;border-radius:17px;border:1px solid rgba(226,178,60,.5);background:rgba(10,6,16,.4);color:rgba(243,227,184,.75);font:600 14px/1 ${SERIF};letter-spacing:.06em;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;z-index:5;opacity:.75;transition:opacity .2s,border-color .2s}
.cn-skip:hover,.cn-skip:focus-visible{opacity:1;border-color:rgba(226,178,60,.95);color:#fff0b0}
body.touch .cn-skip{min-width:96px;min-height:46px;padding:0 18px;border-radius:23px;border:2px solid rgba(226,178,60,.85);background:rgba(10,6,16,.62);color:#f3e3b8;font-size:17px;font-weight:700;opacity:1}
body.touch .cn-root .cn-sub{height:21%;padding:0 6%;background:linear-gradient(0deg,rgba(5,3,9,.82),rgba(5,3,9,.5) 60%,transparent)}
body.touch .cn-root .cn-sub span{font-size:clamp(16px,4.6vh,28px);line-height:1.2}
body.touch .cn-root .cn-hint{font-size:13px;left:2%;bottom:1%;color:rgba(234,217,176,.8)}
body.touch .cn-root .cn-lt{bottom:23%}
body.touch .cn-root .cn-counter{top:15%;right:3%}
.cn-hud{position:absolute;left:8px;top:8px;color:#9f9;font:12px monospace;background:rgba(0,0,0,.5);padding:4px 6px;white-space:pre}
`;
const SVG_HEART = (id, n = 0) => {
  let pts = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; const on = i < n; pts += `<polygon class="p${i}" points="${50 + Math.cos(a - .2) * 30},${50 + Math.sin(a - .2) * 30} ${50 + Math.cos(a) * 49},${50 + Math.sin(a) * 49} ${50 + Math.cos(a + .2) * 30},${50 + Math.sin(a + .2) * 30}" fill="${on ? P.heartPoint : 'rgba(63,169,255,0.12)'}" stroke="${on ? P.heartPointHot : 'rgba(200,240,255,0.25)'}" stroke-width="1.4"/>`; }
  let hex = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; hex += `${50 + Math.cos(a) * 24},${50 + Math.sin(a) * 24} `; }
  return `<svg viewBox="0 0 100 100" class="cn-emblem" id="${id}">${pts}<polygon class="core" points="${hex}" fill="${n >= 6 ? P.heartCoreHot : (n < 0 ? 'rgba(160,77,255,.1)' : P.heartCore)}" stroke="${P.heartCoreHot}" stroke-width="2"/></svg>`;
};

export class UI {
  constructor(parent) {
    this.style = document.createElement('style'); this.style.textContent = CSS; document.head.appendChild(this.style);
    const r = this.root = document.createElement('div'); r.className = 'cn-root';
    r.innerHTML = `<div class="cn-bar t"></div><div class="cn-bar b"></div><div class="cn-sub"></div><div class="cn-card"></div><div class="cn-title"></div><div class="cn-lt"></div><div class="cn-counter"></div><div class="cn-flash"></div><div class="cn-fade"></div><div class="cn-load">${SVG_HEART('cn-le', 6)}<div class="t cn-gold">O Reino Fragmentado</div><div class="bar"><i></i></div><div class="s">Preparando o filme…</div></div><div class="cn-hint"></div><button type="button" class="cn-skip" data-cine-ignore>Pular ▸</button>`;
    (parent || document.body).appendChild(r);
    const q = s => r.querySelector(s);
    this.barT = q('.cn-bar.t'); this.barB = q('.cn-bar.b'); this.subEl = q('.cn-sub'); this.cardEl = q('.cn-card'); this.titleEl = q('.cn-title'); this.ltEl = q('.cn-lt'); this.counterEl = q('.cn-counter'); this.flashEl = q('.cn-flash'); this.fadeEl = q('.cn-fade'); this.hintEl = q('.cn-hint'); this.skipEl = q('.cn-skip'); this.loadEl = q('.cn-load'); this.barI = q('.cn-load .bar i');
    this.fadeEl.style.opacity = 1; this.counterN = 0; this.timers = new Set(); this.anims = new Set();
  }
  progress(f) { if (this.barI) this.barI.style.width = Math.round(Math.max(0.06, Math.min(1, f)) * 100) + '%'; }
  loaded() { const e = this.loadEl; if (!e) return; this.loadEl = null; this.progress(1); e.classList.add('out'); setTimeout(() => e.remove(), 700); }
  onSkip(fn) { this.skipEl.addEventListener('click', e => { e.stopPropagation(); fn(); }); }
  later(fn, ms) { const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms); this.timers.add(t); return t; }
  anim(el, kf, opts) { const a = el.animate(kf, { fill: 'forwards', ...opts }); this.anims.add(a); return a; }
  fade(to, seconds = 0.4) { if (to === 0) this.loaded(); return new Promise(res => { this.fadeEl.style.transition = `opacity ${seconds}s linear`; void this.fadeEl.offsetWidth; this.fadeEl.style.opacity = to; this.later(res, seconds * 1000); }); }
  fadeInstant(v) { if (v === 0) this.loaded(); this.fadeEl.style.transition = 'none'; this.fadeEl.style.opacity = v; }
  flash(color = '#ffffff', ms = 250, peak = 1) { const e = this.flashEl; e.style.background = color; this.anim(e, [{ opacity: peak }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); }
  bars(retract, seconds = 1.5) { this.barT.style.transition = this.barB.style.transition = `height ${seconds}s cubic-bezier(.4,0,.2,1)`; this.barT.style.height = this.barB.style.height = retract ? '0%' : '12%'; this.subEl.style.opacity = retract ? 0 : 1; }
  sub(text, speaker) { this.subEl.innerHTML = `<span>${speaker ? `<b>${speaker}</b>` : ''}${text.replace(/</g, '&lt;')}</span>`; }
  subClear() { this.subEl.innerHTML = ''; }
  hint(text, ms = 6000) { this.hintEl.style.opacity = 1; this.hintEl.textContent = text; this.later(() => { this.hintEl.style.opacity = 0; }, ms); }
  card(text, D, tint) {
    const el = this.cardEl; el.innerHTML = `${SVG_HEART('cn-ce', 6)}<h1 class="cn-gold" style="${tint ? `filter:none;background:linear-gradient(180deg,#fff,${tint} 50%,#8f93b3);-webkit-background-clip:text;background-clip:text` : ''}">${text}</h1><div class="cn-rule"></div>`;
    const ms = D * 1000; const inT = 300, outT = Math.max(inT + 1500, ms - 600);
    this.anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: (outT - inT) / (ms - inT) }, { opacity: 0 }], { duration: ms - inT, delay: inT, easing: 'ease-in-out' });
    this.anim(el.querySelector('.cn-rule'), [{ width: '0%' }, { width: '38%' }], { duration: 1400, delay: inT + 500, easing: 'ease-out' });
    this.anim(el.querySelector('h1'), [{ letterSpacing: '0.3em', transform: 'translateY(6px)' }, { letterSpacing: '0.14em', transform: 'none' }], { duration: 2400, delay: inT, easing: 'ease-out' });
  }
  title(line1, line2) {
    const el = this.titleEl; el.innerHTML = `<div class="l1 cn-gold">${line1}</div><div class="l2">${line2}</div><svg class="cn-crack" width="60" height="140" viewBox="0 0 60 140"><path d="M30 0 L22 30 L36 52 L20 84 L34 108 L28 140" stroke="#ffffff" stroke-width="2" fill="none" filter="drop-shadow(0 0 4px #c8f0ff)"/></svg>`;
    const l1 = el.querySelector('.l1'), l2 = el.querySelector('.l2'), cr = el.querySelector('.cn-crack');
    this.anim(l1, [{ opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.18em' }], { duration: 3000, easing: 'cubic-bezier(.2,.7,.2,1)' });
    this.anim(l2, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 1200, delay: 1500, easing: 'ease-out' });
    this.anim(el, [{ opacity: 1 }, { opacity: 1, offset: .83 }, { opacity: 0 }], { duration: 6000 });
    this.later(() => { const r = l1.getBoundingClientRect(), p = this.root.getBoundingClientRect(); const gx = r.left - p.left + r.width * 0.78; cr.style.left = gx + 'px'; cr.style.top = (r.top - p.top - 22) + 'px'; this.anim(cr, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0.8 }], { duration: 900 }); this.flash('#c8f0ff', 140, 0.35); }, 3000);
  }
  painting(name, seconds = 4) {
    const el = document.createElement('div'); el.className = 'cn-paint'; const src = new URL('../../assets/lucas/cenas/' + name + '.webp', import.meta.url).href;
    el.innerHTML = `<div class="fr"><div class="in"><img src="${src}" alt=""><div class="vg"></div></div></div>`; this.root.insertBefore(el, this.flashEl); const img = el.querySelector('img'); const fr = el.querySelector('.fr');
    img.onload = () => { fr.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(3)); };
    const ms = seconds * 1000; this.anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out' });
    this.anim(img, [{ transform: 'scale(1.0) translate(0,0)' }, { transform: 'scale(1.06) translate(-1%,-0.8%)' }], { duration: ms, easing: 'linear' });
    this.anim(fr, [{ transform: 'rotate(-1.5deg) scale(0.985)' }, { transform: 'rotate(-1.5deg) scale(1.0)' }], { duration: ms, easing: 'ease-out' });
    this.later(() => el.remove(), ms + 100); this.paints = this.paints || new Set(); this.paints.add(el);
  }
  lowerThird(name, role, seconds = 2.6) { const e = this.ltEl; e.innerHTML = `<div class="n">${name}</div><div class="r">${role}</div>`; e.classList.add('on'); this.later(() => e.classList.remove('on'), seconds * 1000); }
  counter(n, show = true) {
    this.counterN = n; const c = this.counterEl; c.innerHTML = SVG_HEART('cn-cnt', n) + `<div>${Math.max(0, n)}/6</div>`; if (show) c.classList.add('on');
    if (n > 0) { const poly = c.querySelectorAll('polygon')[n - 1]; if (poly) this.anim(poly, [{ filter: 'brightness(3)' }, { filter: 'brightness(1)' }], { duration: 900 }); }
  }
  counterHide() { this.counterEl.classList.remove('on'); }
  counterFlicker() { const core = this.counterEl.querySelector('.core'); if (core) this.anim(core, [{ fill: 'rgba(160,77,255,.1)' }, { fill: '#c58cff' }, { fill: 'rgba(160,77,255,.1)' }], { duration: 700 }); }
  clearShot() { if (this.paints) { for (const p of this.paints) p.remove(); this.paints.clear(); } this.subClear(); this.cardEl.innerHTML = ''; this.titleEl.innerHTML = ''; this.ltEl.classList.remove('on'); for (const a of this.anims) { try { if (a.effect && a.effect.target && (a.effect.target === this.flashEl || a.effect.target === this.counterEl)) continue; a.cancel(); } catch (e) { /* */ } } this.anims.clear(); }
  mode(paint) { this.root.classList.toggle('pt', !!paint); if (this._pm !== !!paint) { this._pm = !!paint; this.barT.style.transition = this.barB.style.transition = 'height .25s'; } }
  hud(text) { if (!this._hud) { this._hud = document.createElement('div'); this._hud.className = 'cn-hud'; this.root.appendChild(this._hud); } this._hud.textContent = text; }
  hideNow() { this.root.style.display = 'none'; this.root.style.pointerEvents = 'none'; }
  dispose() { for (const t of this.timers) clearTimeout(t); this.timers.clear(); for (const a of this.anims) { try { a.cancel(); } catch (e) { /* */ } } this.root.remove(); this.style.remove(); }
}
