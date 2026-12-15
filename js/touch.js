// Controles de toque (celular/tablet): joystick flutuante na metade esquerda, arrastar na direita para olhar,
// botões Falar/Usar, Correr e Pular. Só existe quando <body class="touch"> (definido em index.html:
// pointer: coarse sem pointer fino; ?touch=1 força, ?touch=0 desliga). No computador nada disto é ligado.
const $ = id => document.getElementById(id);
export const isTouch = () => document.body.classList.contains('touch');

/** Tela cheia + trava em paisagem; precisa de gesto do usuário. Falhas são silenciosas (iPhone não tem). */
export async function enterFullscreen() {
  if (!isTouch()) return;
  try {
    const d = document.documentElement;
    if (!document.fullscreenElement && d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' });
  } catch { /* sem tela cheia */ }
  try { await screen.orientation?.lock?.('landscape'); } catch { /* iOS e navegadores sem suporte */ }
}

/** Retoma o AudioContext em qualquer gesto (iOS suspende/“interrompe” ao trocar de app ou depois de ligar o aparelho). */
export function keepAudioAlive(audio) {
  const kick = () => { const c = audio.ctx; if (c && c.state !== 'running') c.resume?.().catch?.(() => {}); };
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, kick, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
}

export function initTouch({ player, onInteract, ui }) {
  const root = $('touch'), stick = $('stick'), knob = $('knob'), zm = $('tz-move'), zl = $('tz-look'), eBtn = $('touch-e');
  let movePid = null, lookPid = null, ox = 0, oy = 0, lx = 0, ly = 0, runOn = false, visible = false;
  const R = () => Math.max(46, Math.min(72, innerHeight * 0.16));
  const home = () => { stick.style.left = '112px'; stick.style.top = (innerHeight - 112) + 'px'; knob.style.transform = ''; };
  const setStick = (dx, dy) => {
    const r = R(), len = Math.hypot(dx, dy), k = Math.min(1, len / r);
    if (len < r * 0.14) { player.touch.mx = player.touch.mz = 0; knob.style.transform = ''; return; }
    player.touch.mx = dx / len * k; player.touch.mz = dy / len * k;
    knob.style.transform = `translate(${dx / len * Math.min(len, r)}px,${dy / len * Math.min(len, r)}px)`;
  };
  const releaseAll = () => {
    movePid = lookPid = null; player.touch.mx = player.touch.mz = 0; stick.classList.remove('on'); home();
  };
  zm.addEventListener('pointerdown', e => {
    if (movePid !== null) return; e.preventDefault(); movePid = e.pointerId; ox = e.clientX; oy = e.clientY;
    stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; knob.style.transform = ''; stick.classList.add('on');
    try { zm.setPointerCapture(e.pointerId); } catch { /* */ }
  });
  zm.addEventListener('pointermove', e => { if (e.pointerId === movePid) { e.preventDefault(); setStick(e.clientX - ox, e.clientY - oy); } });
  const endMove = e => { if (e.pointerId !== movePid) return; movePid = null; player.touch.mx = player.touch.mz = 0; stick.classList.remove('on'); home(); };
  zm.addEventListener('pointerup', endMove); zm.addEventListener('pointercancel', endMove); zm.addEventListener('lostpointercapture', endMove);

  zl.addEventListener('pointerdown', e => {
    if (lookPid !== null) return; e.preventDefault(); lookPid = e.pointerId; lx = e.clientX; ly = e.clientY;
    try { zl.setPointerCapture(e.pointerId); } catch { /* */ }
  });
  zl.addEventListener('pointermove', e => {
    if (e.pointerId !== lookPid) return; e.preventDefault();
    player.addMouse((e.clientX - lx) * 1.7, (e.clientY - ly) * 1.7); lx = e.clientX; ly = e.clientY;
  });
  const endLook = e => { if (e.pointerId === lookPid) lookPid = null; };
  zl.addEventListener('pointerup', endLook); zl.addEventListener('pointercancel', endLook); zl.addEventListener('lostpointercapture', endLook);

  eBtn.addEventListener('click', onInteract); $('prompt').addEventListener('click', onInteract);
  $('touch-jump').addEventListener('click', () => { player.keys.add(' '); setTimeout(() => player.keys.delete(' '), 160); });
  const run = $('touch-run');
  run.addEventListener('click', () => { runOn = !runOn; run.setAttribute('aria-pressed', runOn); });
  window.addEventListener('resize', () => { if (movePid === null) home(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  for (const el of [root, $('tbtns')]) el.addEventListener('contextmenu', e => e.preventDefault());
  home();

  // "Pular" lido como "pular a conversa": legenda "Saltar" com seta para cima; dica de controle sobe para o alto (não cobre o prompt de conversa)
  const jump = $('touch-jump'); jump.innerHTML = '<span class="ic" aria-hidden="true">&#9650;</span><span>Saltar</span>'; jump.setAttribute('aria-label', 'Saltar'); jump.title = 'Saltar';
  const css = document.createElement('style'); css.id = 'touch-extra-css';
  css.textContent = '#touch-jump{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1;padding:0}#touch-jump .ic{font-size:15px;line-height:1}'
    + 'body.touch #tip{bottom:auto;top:46px;max-width:min(380px,44vw);font-size:13px;padding:4px 14px;transform:translate(-50%,-8px)}body.touch #tip.on{transform:translate(-50%,0)}';
  document.head.appendChild(css);
  // textos que falam em mouse/teclado
  const click = $('title-click'); if (click) click.textContent = 'Toque em um botão para começar';
  return {
    /** Chamado a cada quadro. show = jogando e sem painel aberto; it = interação em alcance (ou null). */
    update(show, it) {
      if (show !== visible) { visible = show; root.hidden = !show; if (!show) releaseAll(); }
      if (!show) return;
      if (runOn) player.keys.add('shift'); else player.keys.delete('shift');
      eBtn.classList.toggle('hot', Boolean(it));
      const t = !it ? 'Falar' : it.kind === 'npc' ? 'Falar' : 'Usar';
      if (eBtn.textContent !== t) eBtn.textContent = t;
    },
  };
}
