// Encontros de perguntas (tutor): espelha o fluxo do jogo 2D original.
// Usa, sem alteração, reviewTutorAnswer/makeEncounterRound/encounters (tutor-rules.js e port-question-bank.js, carregados como scripts comuns).
import { harborSealDesigns, paintHarborSeal } from './emblems.js?v=aed5dbba19';
import { XP } from '../quests.js?v=aed5dbba19';
import { CORRECT_POOL, RETRY_POOL, RELEIA, GREETING, pick } from '../data/falas.js?v=aed5dbba19';

export function el(tag, content, className) {
  const item = document.createElement(tag);
  if (content) item.textContent = content;
  if (className) item.className = className;
  return item;
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}

function addGeometryBar(container, [label, parts, filled, width = 100]) {
  const bar = el('div', '', 'fraction-bar');
  bar.style.width = width + '%';
  bar.setAttribute('role', 'img');
  const equal = parts.every(part => part === parts[0]);
  const description = equal ? parts.length + (parts.length === 1 ? ' inteiro' : ' partes iguais') : 'partes com larguras proporcionais a ' + parts.join(' e ');
  bar.setAttribute('aria-label', label + '. ' + description + '. Partes em dourado: ' + filled + '.');
  parts.forEach((part, index) => {
    const segment = document.createElement('span');
    segment.style.flex = String(part);
    segment.classList.toggle('filled', index < filled);
    bar.append(segment);
  });
  container.append(el('p', label), bar);
}

export function showTutorFigure(question, container) {
  if (question.rows) {
    const figure = el('div', '', 'fraction-figure');
    question.rows.forEach(row => addGeometryBar(figure, row));
    container.append(figure);
  }
  if (question.bread) {
    const { count, parts = 1, filled = 0 } = question.bread;
    const figure = el('div', '', 'fraction-figure tutor-bread-model');
    for (let loaf = 0; loaf < count; loaf++) {
      const sub = document.createElement('div');
      const visible = Math.max(0, Math.min(parts, filled - loaf * parts));
      addGeometryBar(sub, fractionRow('Pão ' + (loaf + 1), parts, visible));
      figure.append(sub);
    }
    container.append(figure);
  }
  if (question.collection) {
    const { count, label } = question.collection;
    const figure = el('figure', '', 'fraction-collection');
    const cells = el('div', '', 'fraction-collection-grid');
    cells.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < count; index++) cells.append(el('span', ''));
    figure.append(el('figcaption', label + '. Cada quadrado representa um item.'), cells);
    container.append(figure);
  }
  if (question.areaRows) {
    const panel = el('div', '', 'fraction-panel');
    panel.setAttribute('role', 'img');
    const total = 4 * question.areaRows.length;
    const filled = question.areaRows.reduce((sum, value) => sum + value, 0);
    panel.setAttribute('aria-label', 'Malha de ' + total + ' quadrados, com ' + filled + ' dourados e ' + (total - filled) + ' azuis.');
    for (const filledInRow of question.areaRows) for (let column = 0; column < 4; column++) {
      const cell = document.createElement('span'); cell.classList.toggle('filled', column < filledInRow); panel.append(cell);
    }
    container.append(panel);
  }
}

function renderChoiceControls(form, choices) {
  const options = shuffled(choices);
  const group = document.createElement('fieldset');
  group.className = 'tutor-choices';
  group.append(el('legend', 'Escolha uma resposta'));
  options.forEach((option, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio'; input.name = 'tutor-choice'; input.value = String(index); input.required = true;
    const badge = el('span', 'ABCD'[index], 'choice-letter'); badge.setAttribute('aria-hidden', 'true');
    label.append(input, badge, el('span', option.text));
    group.append(label);
  });
  form.append(group);
  return () => {
    const index = new FormData(form).get('tutor-choice');
    const option = index === null ? null : options[Number(index)];
    return option ? { text: option.text, option } : null;
  };
}

function renderOpenControls(form, question, canSendStep) {
  const response = document.createElement('textarea');
  response.rows = 2; response.maxLength = 700; response.required = true; response.id = 'tutor-answer';
  response.enterKeyHint = 'send'; response.autocomplete = 'off';
  response.placeholder = canSendStep ? 'Digite uma etapa do cálculo ou diga qual saco tem mais grãos' : question.decimal ? 'Escreva o valor em decimal' : 'Escreva sua resposta ou como pensou';
  const label = el('label', 'Sua resposta'); label.htmlFor = response.id;
  form.append(label, response);
  return () => {
    const text = response.value.trim();
    if (text) return { text };
    response.value = ''; response.reportValidity();
    return null;
  };
}

export function sealCanvas(index, size = 40) {
  const c = document.createElement('canvas'); c.width = c.height = 40;
  paintHarborSeal(c, harborSealDesigns[encounters[index].portrait]);
  return c;
}

/**
 * Inicia o encontro `index` dentro de `host` (elemento). Retorna { stop() }.
 * ctx: { state, audio, speaker, onFinished(), onClose(), nick }
 */
export function startEncounter(ctx, index, host, greeting) {
  const { state, audio, speaker } = ctx;
  const nick = () => state.name;
  const enc = encounters[index];
  const session = { index, speaker, questions: makeEncounterRound(index), questionIndex: 0, closed: false, waiting: false, intro: greeting ? [GREETING, greeting] : null };
  const say = parts => ctx.voice?.say(ctx.npcId, parts);
  const count = el('h3', '', 'tutor-count'); count.tabIndex = -1;
  const skill = el('span', '', 'tutor-skill');
  const status = el('div', '', 'tutor-status'); status.append(count, skill);
  const currentQuestion = el('section', '', 'tutor-current'); currentQuestion.hidden = true;
  const log = el('div', '', 'tutor-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Conversa com ' + speaker);
  const panel = el('div', '', 'tutor-panel');
  host.replaceChildren(status, currentQuestion, log, panel);
  session.log = log; session.panel = panel;

  function bubble(author, content, kind) {
    const b = el('div', '', 'tutor-bubble ' + kind);
    b.append(el('strong', author), el('p', content));
    log.append(b); log.scrollTop = log.scrollHeight; return b;
  }
  async function waitForTutor() {
    session.waiting = true;
    const typing = el('div', '', 'tutor-bubble from-tutor tutor-typing');
    typing.setAttribute('role', 'status');
    typing.append(el('span', speaker + ' está digitando', 'tutor-visually-hidden'));
    const dots = el('span', '', 'tutor-dots'); dots.setAttribute('aria-hidden', 'true');
    for (let d = 0; d < 3; d++) dots.append(document.createElement('i'));
    typing.append(dots); log.append(typing); log.scrollTop = log.scrollHeight;
    await new Promise(r => setTimeout(r, 520));
    typing.remove(); session.waiting = false;
    return !session.closed && log.isConnected;
  }

  async function showQuestion() {
    const { questions, questionIndex } = session;
    const question = questions[questionIndex];
    count.textContent = 'Desafio ' + (questionIndex + 1) + ' de ' + questions.length;
    skill.textContent = question.skill; skill.title = portSkills[question.skill];
    currentQuestion.hidden = true; panel.replaceChildren();
    if (!await waitForTutor()) return;

    currentQuestion.replaceChildren(el('h4', 'Pergunta atual'), el('p', question.prompt));
    if (question.rows || question.areaRows || question.bread || question.collection) {
      const details = document.createElement('details'); details.className = 'tutor-current-figure'; details.open = true;
      details.append(el('summary', 'Modelo da questão')); showTutorFigure(question, details); currentQuestion.append(details);
    }
    currentQuestion.hidden = false;
    { const intro = session.intro || []; session.intro = null; say([...intro, question.prompt]); }
    const bagProgress = question.rule === 'largerBag' ? {} : null;
    const form = document.createElement('form'); form.className = 'tutor-composer';
    const getAnswer = question.choices ? renderChoiceControls(form, question.choices) : renderOpenControls(form, question, Boolean(bagProgress));
    const submit = el('button', 'Enviar', 'btn'); submit.type = 'submit';
    const hint = el('button', 'Pedir dica', 'btn dark'); hint.type = 'button';
    const actions = el('div', '', 'tutor-actions');
    if (!question.choices) actions.append(el('small', 'Enter para enviar · Shift+Enter para nova linha', 'tutor-keyhint'));
    actions.append(hint, submit); form.append(actions);
    form.addEventListener('keydown', event => {
      if (event.key === 'Escape') return;
      event.stopPropagation();
      if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229 || !event.target.matches('textarea, input[type="radio"]')) return;
      event.preventDefault();
      if (!event.repeat && !submit.disabled) form.requestSubmit(submit);
    });
    form.addEventListener('keyup', e => e.stopPropagation());
    panel.replaceChildren(form);
    form.querySelector('textarea, input')?.focus({ preventScroll: true });

    const shownHints = new Set();
    function nextHint(option) {
      const stages = bagProgress && bagComparisonGuide[bagComparisonStep(bagProgress)];
      const candidates = [option?.hint, ...(stages || [question.hint, question.followup])];
      return candidates.find(text => text && !shownHints.has(text));
    }
    function updateHintButton() {
      const available = Boolean(nextHint());
      hint.disabled = !available;
      hint.textContent = available ? 'Pedir dica' : 'Sem mais dicas';
    }
    async function reply(text, kind = 'from-tutor', parts = [text]) {
      if (session.waiting) return false;
      submit.disabled = true; hint.disabled = true;
      if (!await waitForTutor()) return false;
      bubble(speaker, text, kind); say(parts);
      submit.disabled = false; updateHintButton();
      return true;
    }
    hint.addEventListener('click', async () => {
      const text = nextHint();
      if (!text || session.waiting) return;
      audio?.paper(); shownHints.add(text);
      if (await reply(text)) (hint.disabled ? form.querySelector('textarea, input') : hint)?.focus({ preventScroll: true });
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (session.waiting) return;
      const answer = getAnswer();
      if (!answer) return;
      form.reset();
      bubble(nick(), answer.text, 'from-traveler');
      const correct = answer.option ? answer.option.correct === true : reviewTutorAnswer(question, answer.text);
      const partial = !correct && bagProgress && recognizeBagComparisonStep(bagProgress, answer.text);
      const guide = correct ? null : nextHint(answer.option);
      if (!correct) {
        audio?.wrong();
        const retry = pick(RETRY_POOL), tip = guide || RELEIA;
        if (guide) shownHints.add(guide);
        if (await reply(retry + ' ' + tip, 'from-tutor', [retry, tip])) form.querySelector('textarea, input')?.focus({ preventScroll: true });
        return;
      }
      audio?.correct();
      const key = 'e' + index + '-' + question.id;
      if (!state.s.answered[key]) { state.s.answered[key] = true; state.addXP(XP.correct, 'dialog'); }
      const ok = pick(CORRECT_POOL);
      if (!await reply(question.feedback ? ok + ' ' + question.feedback : ok, 'from-tutor is-correct', question.feedback ? [ok, question.feedback] : [ok])) return;
      const last = session.questionIndex === session.questions.length - 1;
      const next = el('button', last ? 'Concluir encontro →' : 'Próxima pergunta →', 'btn');
      next.addEventListener('click', () => {
        audio?.click();
        if (last) finish(); else { session.questionIndex++; showQuestion(); }
      });
      panel.replaceChildren(next); next.focus({ preventScroll: true });
    });
  }

  function finish() {
    const { seal, reward, portrait } = enc;
    const first = state.grantSeal(index);
    host.replaceChildren();
    const award = el('div', '', 'seal-award');
    const scene = el('div', '', 'seal-reveal'); scene.setAttribute('aria-hidden', 'true');
    const medal = document.createElement('canvas'); medal.width = medal.height = 40; paintHarborSeal(medal, harborSealDesigns[portrait]); scene.append(medal);
    const heading = el('h3', seal, 'seal-name');
    const message = el('p', reward);
    const done = el('button', 'Voltar ao porto →', 'btn');
    done.addEventListener('click', () => { audio?.click(); ctx.onClose?.(); });
    award.append(el('p', 'Selo conquistado', 'eyebrow'), scene, heading, message);
    if (state.sealCount() === 4 && !state.s.heart) award.append(el('p', 'Você já reuniu os quatro selos. Encontre Lia na escadaria norte do porto para fazer a troca.'));
    award.append(done);
    host.append(award);
    audio?.fanfare(); say([reward]);
    ctx.onFinished?.(index, first);
    done.focus();
  }

  if (greeting) bubble(speaker, 'Olá, ' + nick() + '! ' + greeting, 'from-tutor');
  showQuestion();
  return { stop() { session.closed = true; } };
}
