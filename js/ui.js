// Interface: HUD, caixa de diálogo, diário, mapa, pausa, criação de personagem e prólogo de reserva.
import { el } from './ui/encounter.js?v=d39fd54fb3';
import { drawHeart } from './ui/emblems.js?v=d39fd54fb3';
import { guardianById } from './guardians.js?v=d39fd54fb3';
import { HEART_PIECES } from './quests.js?v=d39fd54fb3';
import { AREAS, COLLECTIBLES } from './data/content.js?v=d39fd54fb3';
import * as TX from './lib/textures.js?v=d39fd54fb3';

const $ = id => document.getElementById(id);

export class UI {
  constructor(state, audio) {
    this.state = state; this.audio = audio; this.modal = null; this.dialogApi = null; this.tab = 'quests';
    this.onModalChange = () => {}; this.lastTracker = '';
    // moldura e pergaminho vindos de texturas procedurais
    const parch = TX.parchmentDataURL(512, 512);
    document.documentElement.style.setProperty('--parch', `url(${parch})`);
    this._wire();
    state.on('xp', (n, where) => { this.updateHUD(); this.floatXP(n); this.audio?.xp(); });
    state.on('levelup', lv => this.levelUp(lv));
  }

  _wire() {
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => this.closeModal()));
    $('dlg-close').addEventListener('click', () => this.closeDialog());
    $('j-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { this.tab = b.dataset.tab; this.renderJournal(); this.audio?.paper(); } });
    document.querySelectorAll('#micro [data-act]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.onMicro?.(b.dataset.act); }));
    $('end-ok').addEventListener('click', () => { $('endcard').hidden = true; this.setModal(null); this.onResumeRequest?.(); });
  }

  // ---------- estado modal ----------
  setModal(name) { this.modal = name; this.onModalChange(name); }
  isModal() { return Boolean(this.modal); }
  openModal(name) {
    this.closeModal(true);
    $(name).hidden = false; this.setModal(name); this.audio?.paper();
    if (name === 'journal') this.renderJournal();
    if (name === 'map') this.onMapOpen?.();
  }
  closeModal(silent = false) {
    for (const n of ['journal', 'map', 'pause', 'howto']) $(n).hidden = true;
    if (this.modal === 'dialog') return this.closeDialog(silent);
    if (this.modal && !silent) { this.setModal(null); this.onResumeRequest?.(); }
  }

  // ---------- HUD ----------
  hud(show) { $('hud').hidden = !show; }
  updateHUD() {
    const s = this.state.s, need = this.state.xpNeeded();
    $('pf-name').textContent = s.name; $('pf-level').textContent = s.level; $('xplvl').textContent = 'NÍVEL ' + s.level;
    $('xp-fill').style.width = (100 * s.xp / need) + '%'; $('xp-text').textContent = s.xp + ' / ' + need;
  }
  setPlayerPortrait(canvasOrUrl) {
    const c = $('pf-portrait'), ctx = c.getContext('2d');
    const draw = img => { ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height); };
    if (typeof canvasOrUrl === 'string') { const i = new Image(); i.onload = () => draw(i); i.src = canvasOrUrl; } else draw(canvasOrUrl);
  }
  /** Faixas e avisos (nível, área descoberta, nova missão, luz-guia...) entram numa fila única: um por vez, e só com o diálogo/painel de questão fechado. */
  toast(html, ms = 4200) {
    let t = null;
    this._enq(() => {
      t = el('div', '', 'toast'); t.innerHTML = html; t.style.animation = 'none'; $('toasts').append(t);
      t.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, fill: 'forwards' });
    }, () => { const x = t; t = null; if (x) x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => x.remove(); }, ms, true);
  }
  _blocked() { const d = $('dialog'); return Boolean(d && !d.hidden); }
  _enq(show, hide, ms = 2500, again = false, prio = false) {
    const q = (this._bq ||= []), it = { show, hide, ms, again, prio };
    if (prio) { let i = 0; while (i < q.length && q[i].prio) i++; q.splice(i, 0, it); }   // área descoberta e nível passam à frente dos avisos
    else q.push(it);
    this._pump();
  }
  _pump() {
    clearTimeout(this._pt);
    if (this._cur || !this._bq?.length) return;
    if (this._blocked()) { this._pt = setTimeout(() => this._pump(), 300); return; }   // diálogo aberto: espera fechar
    const it = this._cur = this._bq.shift(); it.show();
    const ms = !it.prio && this._bq.length >= 2 ? Math.min(it.ms, 2000) : it.ms;   // fila longa: avisos mais curtos
    it.t = setTimeout(() => this._endCur(false), ms);
  }
  _endCur(requeue) {
    const it = this._cur; if (!it) return; clearTimeout(it.t); it.hide?.(); this._cur = null;
    if (requeue && it.again) this._bq.unshift(it);
    this._pt = setTimeout(() => this._pump(), 450);
  }
  banner(title, sub = '', ms = 2500) {
    const b = $('banner');
    this._enq(() => { $('banner-title').textContent = title; $('banner-sub').textContent = sub; b.classList.add('show'); }, () => b.classList.remove('show'), Math.min(ms, 2600), true, true);
  }
  floatXP(n) {
    const f = el('div', '+' + n + ' XP', 'f'); f.style.left = (46 + Math.random() * 8) + '%'; $('floaters').append(f);
    f.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-90px)', opacity: 0 }], { duration: 1800, easing: 'ease-out' }).onfinish = () => f.remove();
  }
  levelUp(lv) {
    $('lvl-n').textContent = lv; const g = $('glow'), b = $('lvlbanner');
    this._enq(() => { g.classList.remove('go'); b.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); b.classList.add('go'); }, null, 2600, false, true);
    this.audio?.levelUp(); this.onLevelUp?.(lv); this.updateHUD();
  }
  prompt(text, sub = '') {
    const p = $('prompt'); if (!text) { p.hidden = true; $('cross').classList.remove('act'); return; }
    p.hidden = false; $('prompt-text').textContent = text; $('prompt-sub').textContent = sub; $('cross').classList.add('act');
  }
  zoneLabel(name) { $('zone-label').textContent = name; }
  tracker(quests) {
    const html = (this.state.s.talked.met ? quests : []).filter(q => !q.done).map(q => {
      const pend = q.objectives.filter(o => !o.done).slice(0, 4);
      const shown = q.objectives.filter(o => o.done).slice(-1).concat(pend);
      return `<div class="q"><h4>MISSÃO</h4><div class="qt">${q.title}</div>${shown.map(o => `<div class="o ${o.done ? 'done' : ''} ${o.locked ? 'locked' : ''}">${o.text}</div>`).join('')}</div>`;
    }).join('') || (() => { const h = this.hintFn?.(); return `<div class="q"><h4>${h?.h || 'EXPLORE'}</h4><div class="o">${h?.t || 'Caminhe pelo porto. Alguém precisa de ajuda.'}</div></div>`; })();
    if (html !== this.lastTracker) { $('tracker-q').innerHTML = html; this.lastTracker = html; }
  }

  // ---------- diálogo ----------
  /** Abre o diálogo. opts: { name, sub, speaker, title, portrait (dataURL|canvas), onClose } */
  dialog(opts) {
    this.closeDialog(true);
    this._endCur(true);   // o que estava na tela some e volta depois do diálogo
    const d = $('dialog'); d.hidden = false;
    $('dlg-name').textContent = opts.name || ''; $('dlg-sub').textContent = opts.sub || '';
    $('dlg-speaker').textContent = opts.speaker || ''; $('dlg-title').textContent = opts.title || '';
    const pc = $('dlg-portrait'), ctx = pc.getContext('2d'); ctx.clearRect(0, 0, pc.width, pc.height);
    ctx.fillStyle = '#2b1c2e'; ctx.fillRect(0, 0, pc.width, pc.height);
    if (opts.portrait) { const p = opts.portrait; if (typeof p === 'string') { const i = new Image(); i.onload = () => ctx.drawImage(i, 0, 0, pc.width, pc.height); i.src = p; } else ctx.drawImage(p, 0, 0, pc.width, pc.height); }
    const body = $('dlg-body'); const text = el('div'); text.id = 'dlg-text'; const actions = el('div'); actions.id = 'dlg-actions';
    body.replaceChildren(text, actions);
    const api = {
      body, text, actions, onClose: opts.onClose, closed: false,
      say: (t, acts = [], opts = {}) => this._say(api, t, acts, opts),
      setTitle: t => { $('dlg-title').textContent = t; },
      button: (label, fn, cls = '') => { const b = el('button', label, 'btn ' + cls); b.onclick = () => { this.audio?.click(); fn(); }; actions.append(b); return b; },
      host: body,
    };
    this.dialogApi = api; this.setModal('dialog'); this.audio?.paper(); this.audio?.duck(true);
    return api;
  }
  _say(api, t, acts, opts = {}) {
    if (t && /[\p{L}\p{N}]$/u.test(t.trim()) && t.trim().length > 12) t = t.trim() + '.'; // pontuação final ausente nos dados
    const speed = 30, step = opts.dur ? Math.max(1, (t.length * speed) / (opts.dur * 1000)) : 2;
    clearInterval(api.timer); api.actions.replaceChildren(); api.text.textContent = '';
    let i = 0; const done = () => { clearInterval(api.timer); api.text.textContent = t; for (const a of acts) api.button(a.label, a.fn, a.cls || ''); api.actions.querySelector('button')?.focus({ preventScroll: true }); };
    if (!t) return done();
    api.skip = done; api.text.onclick = done;
    api.timer = setInterval(() => { i += step; api.text.textContent = t.slice(0, Math.floor(i)); if (i >= t.length) done(); }, speed);
  }
  setDialogNpc(id) { this.dialogNpc = id; $('dialog').classList.toggle('npc', Boolean(id)); }
  closeDialog(silent = false) {
    const api = this.dialogApi; if (!api) return;
    this.dialogNpc = null; $('dialog').classList.remove('npc', 'mais'); this._pump();
    clearInterval(api.timer); api.closed = true; this.dialogApi = null; $('dialog').hidden = true; this.audio?.duck(false);
    api.onClose?.(); if (!silent) { this.setModal(null); this.onResumeRequest?.(); }
  }

  // ---------- diário ----------
  renderJournal() {
    document.querySelectorAll('#j-tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
    const c = $('j-content'), s = this.state.s; c.replaceChildren();
    if (this.tab === 'quests') {
      const qs = this.state.quests();
      if (!s.talked.met) c.append(el('p', 'Seu diário ainda está em branco. Caminhe pelo porto, converse com os moradores e observe os sinais: onde há uma luz acesa ou alguém acenando, costuma haver uma história.'));
      for (const q of qs) {
        if (!s.talked.met && q.id === 'porto') continue;
        const card = el('div', '', 'q-card'); card.append(el('h3', q.title + (q.done ? ' · concluída' : '')), el('div', 'Com ' + q.giver, 'g'), el('p', q.desc));
        const ul = el('ul'); for (const o of q.objectives) ul.append(el('li', o.text, o.done ? 'done' : '')); card.append(ul); c.append(card);
      }
      const found = Object.keys(s.found).length, areas = Object.keys(s.areas).length;
      c.append(el('p', 'Áreas descobertas: ' + areas + ' de ' + AREAS.length + '  ·  Tesouros e mirantes: ' + found + ' de ' + COLLECTIBLES.length));
    } else if (this.tab === 'card') {
      const ul = el('ul', '', 'seal-list'); const ins = typeof insigniasLucas !== 'undefined' ? insigniasLucas : [];
      for (const n of ins) {
        const got = Boolean(s.insignias?.[n.id]);
        const li = el('li', '', got ? 'earned' : ''); const im = document.createElement('img'); im.src = 'assets/lucas/insignias/' + n.id + '.webp'; im.alt = got ? n.nome : 'Insígnia ainda não conquistada'; im.width = im.height = 84;
        const d = el('div'); d.append(el('strong', got ? n.nome : '???'), el('small', got ? n.titulo : n.regiao + ' · encontro ' + n.encontro), el('small', got ? 'Conquistada' : 'Ainda não conquistada'));
        li.append(im, d); ul.append(li);
      }
      const got = ins.filter(n => s.insignias?.[n.id]).length;
      c.append(el('p', 'Insígnias de ' + s.name + ' · ' + got + ' de ' + ins.length + ' · nível ' + s.level), ul);
    } else if (this.tab === 'map') {
      // mapa do Lucas; as regiões já visitadas ficam no minimapa/mapa de exploração (tecla M)
      const im = document.createElement('img'); im.className = 'j-map'; im.src = 'assets/lucas/mapa/mapa.webp'; im.alt = 'Mapa de Numerária, arte do Lucas';
      c.append(el('p', 'Numerária, como Aldren a desenhou. ' + (document.body.classList.contains('touch') ? 'Toque em Mapa' : 'Pressione M') + ' para o mapa de exploração, com a sua posição.', 'j-note'), im);
    } else if (this.tab === 'passport') {
      const im = document.createElement('img'); im.className = 'j-passport'; im.src = 'assets/lucas/ui/passaporte.webp'; im.alt = 'Passaporte dos Guardiões';
      const ins = typeof insigniasLucas !== 'undefined' ? insigniasLucas : [], got = ins.filter(n => s.insignias?.[n.id]);
      const wrap = el('div', '', 'j-pp'); wrap.append(im);
      const SLOT = [[31.6, 37.2], [50, 37.2], [68.3, 37.2], [40.3, 74.5], [59.3, 74.5]]; // centros dos 5 círculos da arte (%)
      ins.forEach((n, i) => { if (!s.insignias?.[n.id] || !SLOT[i]) return; const b = document.createElement('img'); b.src = 'assets/lucas/insignias/' + n.id + '.webp'; b.alt = n.nome; b.className = 'stamp'; b.style.left = SLOT[i][0] + '%'; b.style.top = SLOT[i][1] + '%'; wrap.append(b); });
      const nm = el('span', s.name, 'pp-name'); wrap.append(nm);
      c.append(el('p', 'Passaporte de ' + s.name + (s.guardian ? ' · ' + (guardianById(s.guardian)?.name || '') : '') + ' · ' + got.length + ' de ' + ins.length + ' insígnias', 'j-note'), wrap);
    } else {
      const g = el('div', '', 'heart-grid'); const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      drawHeart(cv, HEART_PIECES.map((_, i) => this.state.hasPiece(i))); g.append(cv);
      const ul = el('ul', '', 'pieces');
      HEART_PIECES.forEach(([t, w], i) => { const rec = this.state.hasPiece(i); const li = el('li', '', rec ? 'recovered' : ''); li.append(el('strong', rec ? t : t + ' (?)'), el('span', rec ? w : 'Ainda não encontrada')); ul.append(li); });
      g.append(ul); c.append(g);
    }
  }

  // ---------- pausa ----------
  setQualityButtons(q) { document.querySelectorAll('#quality [data-q]').forEach(b => b.classList.toggle('on', b.dataset.q === q)); }

  /** Créditos em rolo lento sobre o fim do filme, com o HUD/rastreador escondidos; qualquer clique, Esc ou Espaço pula. */
  creditsRoll(html, ms = 52000) {
    return new Promise(res => {
      this.hud(false);
      const r = document.createElement('div'); r.id = 'credits-roll';
      r.innerHTML = '<div class="cr-in" id="credits-text">' + html + '</div><div class="cr-skip">' + (document.body.classList.contains('touch') ? 'Toque para pular' : 'Esc ou clique para pular') + '</div>';
      document.body.append(r);
      const inner = r.firstChild, anim = inner.animate([{ transform: 'translateY(100vh)' }, { transform: 'translateY(-100%)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
      let done = false;
      const end = () => { if (done) return; done = true; window.removeEventListener('keydown', key, true); r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).onfinish = () => { r.remove(); res(); }; };
      const key = e => { if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') { e.stopPropagation(); end(); } };
      window.addEventListener('keydown', key, true); r.addEventListener('click', end); anim.onfinish = end;
    });
  }
  endcard(text, { title = 'Travessia concluída', credits = '' } = {}) {
    $('end-title').textContent = title; $('end-text').textContent = text;
    const c = $('end-credits'); c.hidden = !credits; c.innerHTML = credits;
    $('endcard').hidden = false; this.setModal('endcard');
  }

  // ---------- prólogo de reserva (se não houver cinemática 3D) ----------
  async fallbackPrologue() {
    const chapters = typeof storyChapters !== 'undefined' ? storyChapters : null;
    if (!chapters) return;
    const pages = []; chapters.forEach(([title, list]) => list.forEach(p => pages.push({ title, p })));
    if (!pages.length) return;
    const sec = $('prologue'); sec.hidden = false; let i = 0;
    await new Promise(resolve => {
      const show = () => {
        const { title, p } = pages[i];
        $('pro-chapter').textContent = title; $('pro-title').textContent = p[0] || ''; $('pro-text').textContent = p[1] || ''; $('pro-quote').textContent = p[4] ? p[4].join(' · ') : '';
        $('pro-count').textContent = (i + 1) + ' / ' + pages.length; $('pro-next').textContent = i === pages.length - 1 ? 'Começar →' : 'Continuar →';
      };
      $('pro-next').onclick = () => { this.audio?.paper(); if (++i >= pages.length) { sec.hidden = true; resolve(); } else show(); };
      $('pro-skip').onclick = () => { sec.hidden = true; resolve(); };
      show();
    });
  }
}
