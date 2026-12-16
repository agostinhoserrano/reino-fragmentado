// Desafios da Floresta dos Marcos (bancada da ponte e posto de provisões), com a mesma lógica do jogo 2D original.
import { el } from './encounter.js?v=d39fd54fb3';

function forestStrip(label, parts, fixed, onSlot) {
  const block = el('div', '', 'forest-strip');
  block.append(el('strong', label));
  const track = el('div', '', 'forest-track');
  for (let i = 0; i <= parts; i++) {
    const selected = fixed.get(i);
    const slot = el(onSlot && i > 0 && i < parts ? 'button' : 'span', selected || (i === 0 ? '0' : i === parts ? '1' : '•'), 'forest-slot');
    slot.style.left = (5 + 90 * i / parts) + '%';
    if (selected) slot.classList.add('placed');
    if (slot.tagName === 'BUTTON') {
      slot.type = 'button';
      slot.setAttribute('aria-label', 'Marca ' + i + ' de ' + parts + (selected ? ', ' + selected : ''));
      slot.onclick = () => onSlot(i);
    }
    track.append(slot);
  }
  block.append(track);
  return block;
}

/** Bancada da ponte: devolve o texto introdutório e monta o desafio dentro de `area`. */
export function bridgeGame(ctx, area, setText, reopen) {
  const { state, audio } = ctx;
  const f = state.s.forest;
  if (!f.markers.every(Boolean)) { setText('Ainda faltam registros. Siga o ramal oeste e examine os três marcos de pedra.'); return 'Ponte partida'; }
  if (f.bridge) { setText('A travessia está aberta. Siga pela trilha até o posto de provisões.'); return 'Ponte restaurada'; }
  const parts = f.marked ? 8 : 4;
  const needed = parts === 4 ? [1, 2, 3] : [4, 6];
  const marks = new Map();
  let active = needed[0];
  setText(parts === 4
    ? 'Monte o registro do percurso de 0 a 1. Selecione uma placa e encaixe-a na posição correspondente.'
    : 'O segundo registro mede a mesma trilha. Encaixe as duas placas em oitavos e compare as posições.');
  const notice = el('p', '', 'forest-feedback'); notice.setAttribute('role', 'status');
  const board = el('div', '', 'forest-board');
  area.replaceChildren(board, notice);
  function draw() {
    const values = el('div', '', 'forest-actions');
    for (const n of needed) {
      const button = el('button', n + '/' + parts, 'btn');
      button.disabled = marks.has(n);
      button.setAttribute('aria-pressed', String(n === active));
      if (n === active && !button.disabled) button.style.boxShadow = 'inset 0 0 0 3px #7a4a18, 0 0 14px #ffd35a';
      button.onclick = () => { audio?.click(); active = n; notice.textContent = 'Escolha onde encaixar ' + n + '/' + parts + '.'; draw(); };
      values.append(button);
    }
    const controls = forestStrip(parts === 4 ? 'Registro em quartos' : 'Registro em oitavos', parts, marks, slot => {
      if (slot !== active) { audio?.wrong(); notice.textContent = 'Conte ' + active + (active === 1 ? ' trecho' : ' trechos') + ' a partir de 0, um por vez, até chegar ao marco.'; return; }
      audio?.correct();
      marks.set(slot, active + '/' + parts);
      active = needed.find(n => !marks.has(n));
      if (active !== undefined) { notice.textContent = 'Placa encaixada. Escolha a próxima posição.'; draw(); return; }
      draw();
      if (parts === 4) {
        state.setMarked();
        notice.textContent = 'Registro em quartos pronto.';
        const next = el('button', 'Abrir o registro em oitavos →', 'btn'); next.onclick = () => reopen(); area.append(next); next.focus();
      } else {
        notice.textContent = '2/4 e 4/8 coincidem. 3/4 e 6/8 também. A ponte foi reparada. Conte a Nara o que você conferiu para receber a segunda ponta azul.';
        state.setBridge();
        ctx.onBridgeRepaired?.();
        const next = el('button', 'Atravessar a floresta →', 'btn'); next.onclick = () => ctx.onClose?.(); area.append(next); next.focus();
      }
    });
    board.replaceChildren(values);
    if (parts === 8) board.append(forestStrip('O mesmo percurso em quartos', 4, new Map([[2, '2/4'], [3, '3/4']])));
    board.append(controls);
  }
  draw();
  return 'Bancada da ponte';
}

export function suppliesGame(ctx, area, setText) {
  const { state, audio } = ctx;
  const f = state.s.forest, cp = ctx.copy || {}, title = cp.title || 'Posto de provisões';
  if (!f.bridge) { setText(cp.closed || 'O posto está fechado: a ponte ainda precisa ser reparada.'); return title; }
  if (f.supplies) { setText(cp.done || 'As reservas estão na ordem. Siga até o portão para concluir a missão.'); return title; }
  const sacks = [{ label: '5/8', amount: 5 }, { label: '3/4', amount: 6 }, { label: '1/2', amount: 4 }];
  const sorted = [];
  setText(cp.intro || 'Os sacos têm a mesma capacidade. Escolha primeiro a menor reserva e depois organize as demais em ordem crescente.');
  const choices = el('div', '', 'forest-sacks');
  const queue = el('ol', '', 'forest-queue'); queue.setAttribute('aria-label', 'Ordem das reservas');
  const notice = el('p', '', 'forest-feedback'); notice.setAttribute('role', 'status');
  const reset = el('button', 'Recomeçar a ordem', 'btn dark');
  const check = el('button', 'Conferir a ordem', 'btn');
  const row = el('div', '', 'forest-actions'); row.append(reset, check);
  area.replaceChildren(choices, queue, notice, row);
  function draw() {
    choices.replaceChildren(...sacks.map(sack => {
      const button = el('button', sack.label, 'btn forest-sack');
      const units = el('span', '', 'forest-units'); units.setAttribute('aria-hidden', 'true');
      units.append(...Array.from({ length: 8 }, (_, i) => el('i', '', i < sack.amount ? 'filled' : '')));
      button.append(units);
      button.setAttribute('aria-label', 'Reserva ' + sack.label + ', ' + sack.amount + ' de 8 partes preenchidas');
      button.disabled = sorted.includes(sack);
      button.onclick = () => { audio?.click(); sorted.push(sack); notice.textContent = ''; draw(); };
      return button;
    }));
    queue.replaceChildren(...sorted.map(sack => el('li', sack.label)));
    check.disabled = sorted.length !== sacks.length;
    reset.disabled = !sorted.length;
  }
  reset.onclick = () => { sorted.length = 0; notice.textContent = ''; draw(); };
  check.onclick = () => {
    if (!sorted.every((sack, i) => i === 0 || sorted[i - 1].amount < sack.amount)) {
      audio?.wrong();
      notice.textContent = 'Compare as partes preenchidas na mesma divisão em oito. Recomece pela reserva com menos partes.';
      return;
    }
    audio?.correct();
    state.setSupplies();
    notice.textContent = cp.ready || 'As reservas estão prontas. O portão da aldeia já pode ser aberto.';
    choices.querySelectorAll('button').forEach(button => { button.disabled = true; });
    reset.hidden = true;
    check.textContent = cp.back || 'Voltar à trilha';
    check.onclick = () => ctx.onClose?.();
  };
  draw();
  return title;
}
