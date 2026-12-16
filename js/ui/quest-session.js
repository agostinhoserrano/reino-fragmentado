// Sessão de questões de um encontro (dados de encontros-lucas.js): escolha, digitar, aberta, reta, voto, doisVotos e oficina.
// Dentro do diálogo do NPC; visual do tutor (classes tutor-*). Cada resposta vai para o registro de pesquisa (research.js).
import { el, showTutorFigure } from './encounter.js?v=d39fd54fb3';
import { evaluateAnswer, parseValue } from '../quest-engine.js?v=d39fd54fb3';
import { Research } from '../research.js?v=d39fd54fb3';
import { CORRECT_POOL, RELEIA, pick, ELENCO } from '../data/falas.js?v=d39fd54fb3';
import { xpForAttempt, XP } from '../quests.js?v=d39fd54fb3';

const NEUTRAL = ['Anotado! Vamos ao próximo.', 'Guardei o seu raciocínio. Seguimos!', 'Obrigado por mostrar como você pensa.', 'Legal ver o seu jeito de pensar! Vamos em frente.', 'Registrado no Arquivo. Próximo desafio!'];
const NEUTRAL_LAST = ['Anotado! Essa era a última pergunta.', 'Guardei o seu raciocínio. Acabaram as perguntas!', 'Obrigado por mostrar como você pensa. Chegamos ao fim.'];
/** Fala neutra com o gênero do NPC (ELENCO.gender): 'Obrigado'/'Obrigada'; sem gênero conhecido, frase sem flexão. Nunca diz certo nem errado. */
const neutralFor = (id, last) => { const g = ELENCO[id]?.gender; return (last ? NEUTRAL_LAST : NEUTRAL).map(t => /^Obrigado/.test(t) ? (g === 'F' ? t.replace('Obrigado', 'Obrigada') : g === 'M' ? t : t.replace(/^Obrigado por mostrar/, 'Valeu por mostrar')) : t); };
const NEUTRAL_NOTE = 'Aqui não tem certo ou errado: é para conhecer como você pensa.';
/** Frases de nova tentativa, por estágio. "Perto" só quando a resposta numérica está perto; "modelo" só com figura; nunca repete a mesma na mesma questão. */
const RETRY_FIRST = ['Ainda não.', 'Hum, vamos conferir isso.', 'Não foi dessa vez.', 'Ainda não é isso, mas dá para achar.'];
const RETRY_CLOSE = ['Está perto!', 'Quase! Falta pouco.', 'Você chegou perto, olhe mais uma vez.'];
const RETRY_LATER = ['Vamos tentar de outro jeito.', 'Calma, você consegue.', 'Mais uma vez, com um olhar novo.', 'Pense com mais calma desta vez.'];
const RETRY_MANY = ['Errar faz parte de aprender.', 'Respire e vá passo a passo.', 'Sem pressa: um passo de cada vez.'];
const RETRY_FIG = ['Observe o modelo com calma.', 'Olhe bem a figura.'];
/** Dicas genéricas e concretas, usadas só quando os dados da questão não têm mais nenhuma dica. */
const TIPS = ['Separe os números do enunciado: qual é o todo e qual é a parte?', 'Imagine uma figura: em quantas partes iguais o inteiro foi dividido, e quantas partes a pergunta quer?', 'Confira se a sua resposta diz exatamente o que a pergunta pede (uma fração, um número, uma letra).', 'Se quiser, use o botão "Ver a resposta e seguir" e depois reveja com calma por que ela funciona.'];
function nearTarget(q, ans) {
  if (!q.target || !ans?.text) return false;
  const t = parseValue(q.target), m = String(ans.text).replace(/(\d)\s*\/\s*(\d)/g, '$1/$2').match(/-?\d+(?:[.,]\d+)?(?:\/\d+)?/); const v = m ? parseValue(m[0]) : NaN;
  return t !== 0 && Number.isFinite(v) && Math.abs(v - t) / Math.abs(t) <= 0.35;
}
/** Escolhe uma frase do pool que ainda não foi usada nesta questão (zera o histórico quando acaba). */
function pickFresh(pool, used) { let c = pool.filter(t => !used.has(t)); if (!c.length) { pool.forEach(t => used.delete(t)); c = pool; } const t = pick(c); used.add(t); return t; }
function retryFor(q, ans, n, used) {
  const fig = Boolean(q.rows || q.areaRows || q.bread || q.collection || q.malha || q.linha);
  if (n <= 1) return pickFresh(nearTarget(q, ans) ? RETRY_CLOSE : RETRY_FIRST, used);
  if (n >= 4) return pickFresh(RETRY_MANY, used);
  return pickFresh(fig && n === 2 ? RETRY_FIG : nearTarget(q, ans) ? RETRY_CLOSE : RETRY_LATER, used);
}
/** Revelação: uma frase completa e limpa (nunca repete a pergunta). Decimais com vírgula. */
const comma = t => String(t).replace(/(\d)\.(\d)/g, '$1,$2');
function revealText(q) {
  const end = t => t.replace(/([^.!?])$/, '$1.');
  if (q.choices) { const t = q.choices.find(c => c.correct)?.text; return t ? 'A resposta certa é: ' + end(t) : ''; }
  if (q.linha) { const v = q.linha.alvos ? q.linha.alvos.map(a => a.nome + ' fica em ' + a.valor).join('; ') : 'o ponto certo é ' + q.linha.alvo; return 'Observe as marcas: ' + v + '.'; }
  if (q.target) return 'A resposta é ' + comma(q.target) + '.';
  const ex = q.exemplos?.aceita?.[0]; return ex ? 'Uma resposta que serve é: ' + end(ex) : '';
}
/** Texto digitado em pergunta numérica: precisa ter número, fração ou palavra de número/fração (aceita "dois terços", "meia"). */
const NUMERIC_WORD = /\b(?:zero|um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|meio|meia|metade|ter[cç]os?|quartos?|quintos?|sextos?|s[eé]timos?|oitavos?|nonos?|d[eé]cimos?|inteiro)\b/i;
const looksNumeric = t => /\d/.test(t) || NUMERIC_WORD.test(t);
/** Reta numérica: rótulo amigável do valor marcado, como fração ("1/2", "7/4"); decimal com vírgula só quando nenhuma fração serve. */
function markLabel(v, de, ate, parts) {
  const gcd = (a, b) => b ? gcd(b, a % b) : a, frac = (k, d) => { const g = gcd(Math.abs(k), d) || 1, n = k / g, m = d / g; return k === 0 ? '0' : m === 1 ? String(n) : n + '/' + m; };
  if (parts) { const up = parts / (ate - de); return frac(Math.round(v * up), up); }
  for (const d of [2, 3, 4, 5, 6, 8, 10, 12, 16]) { const k = Math.round(v * d); if (Math.abs(v * d - k) < 0.1) return frac(k, d); }
  return (Math.round(v * 100) / 100).toString().replace('.', ',');
}
const shuffled = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const gradeLabel = n => 'ABCDEFGH'[n] || String(n + 1);

/** Figura extra de questão: malha de áreas do encontro 15 (colunas x linhas, fração destacada). */
function showMalha(q, container) {
  const { colunas, linhas, primeira } = q.malha; const total = colunas * linhas, filled = Math.round(parseValue(primeira) * total);
  const panel = el('div', '', 'fraction-panel'); panel.style.gridTemplateColumns = `repeat(${colunas}, 38px)`;
  panel.setAttribute('role', 'img'); panel.setAttribute('aria-label', `Malha de ${total} quadrados, com ${filled} dourados.`);
  for (let i = 0; i < total; i++) { const c = document.createElement('span'); c.classList.toggle('filled', i < filled); panel.append(c); }
  container.append(el('p', `Bandeira em ${total} partes iguais; a região azul ocupa ${primeira}.`), panel);
}
export function showQuestionFigure(q, container) { showTutorFigure(q, container); if (q.malha) showMalha(q, container); }

// ---------- controles por modo ----------
function choiceControls(form, q, fixed) {
  // Respostas que já são letras (ex.: "A", "B") não podem ganhar outro rótulo de letra nem embaralhar.
  const letterAnswers = q.choices.some(o => /^\s*[A-H]\s*$/i.test(o.text));
  const options = letterAnswers ? [...q.choices].sort((x, y) => x.text.localeCompare(y.text)) : fixed ? [...q.choices] : shuffled(q.choices);
  const group = document.createElement('fieldset'); group.className = 'tutor-choices'; group.append(el('legend', 'Escolha uma resposta'));
  options.forEach((o, i) => {
    const label = document.createElement('label'), input = document.createElement('input');
    input.type = 'radio'; input.name = 'qs-choice'; input.value = String(i); input.required = true;
    const b = el('span', letterAnswers ? '' : gradeLabel(i), 'choice-letter'); b.setAttribute('aria-hidden', 'true'); if (letterAnswers) b.hidden = true;
    label.append(input, b, el('span', o.text)); group.append(label);
  });
  form.append(group);
  return () => { const i = new FormData(form).get('qs-choice'); const o = i === null ? null : options[+i]; return o ? { text: o.text, option: o } : null; };
}
function textControls(form, q, placeholder) {
  const ta = document.createElement('textarea'); ta.rows = 2; ta.maxLength = 700; ta.required = true; ta.id = 'qs-answer'; ta.autocomplete = 'off'; ta.placeholder = placeholder;
  const lab = el('label', 'Sua resposta'); lab.htmlFor = ta.id; form.append(lab, ta);
  return () => { const t = ta.value.trim(); if (t) return { text: t }; ta.reportValidity(); return null; };
}
function voteControls(form, q) {
  const group = document.createElement('fieldset'); group.className = 'tutor-choices'; group.append(el('legend', 'Registre a sua escolha'));
  const free = document.createElement('input'); free.type = 'text'; free.placeholder = 'Escreva a sua quantidade'; free.className = 'qs-free'; free.hidden = true; free.maxLength = 60;
  q.opcoes.forEach((o, i) => {
    const label = document.createElement('label'), input = document.createElement('input');
    input.type = 'radio'; input.name = 'qs-vote'; input.value = o; input.required = true;
    input.addEventListener('change', () => { free.hidden = !(q.campoLivre && o === q.campoLivre); if (!free.hidden) free.focus(); });
    const b = el('span', gradeLabel(i), 'choice-letter'); label.append(input, b, el('span', o)); group.append(label);
  });
  form.append(group, free);
  return () => {
    const v = new FormData(form).get('qs-vote'); if (!v) return null;
    if (q.campoLivre && v === q.campoLivre) { const t = free.value.trim(); if (!t) { free.hidden = false; free.focus(); return null; } return { vote: t, text: t }; }
    return { vote: v, text: v };
  };
}
/** Reta numérica: divisão opcional (jogadorDivide) e marcação por clique/arraste; um ou vários alvos em ordem. */
function lineControls(form, q) {
  const ln = q.linha, names = ln.alvos ? ln.alvos.map(a => a.nome + ' (' + a.valor + ')') : [ln.alvo], n = names.length, de = ln.de ?? 0, ate = ln.ate ?? 1;
  const wrap = el('div', '', 'reta'); let parts = ln.jogadorDivide ? 0 : 0; const marks = [];
  const info = el('p', '', 'reta-info');
  const track = el('div', '', 'reta-track'); track.tabIndex = 0;
  const ticks = el('div', '', 'reta-ticks'); track.append(ticks);
  const labs = el('div', '', 'reta-labels'); labs.append(el('span', ln.rotulos?.[0] ?? String(de)), el('span', ln.rotulos?.[1] ?? String(ate)));
  const drawTicks = () => { ticks.replaceChildren(); for (let i = 0; i <= parts; i++) { const t = el('i'); t.style.left = (100 * i / parts) + '%'; ticks.append(t); } };
  const redraw = () => {
    track.querySelectorAll('.reta-mark').forEach(m => m.remove());
    marks.forEach((v, i) => { const m = el('b', n > 1 ? String(i + 1) : '▾', 'reta-mark'); m.style.left = (100 * (v - de) / (ate - de)) + '%'; track.append(m); });
    info.textContent = marks.length < n ? 'Marque: ' + names[marks.length] + (n > 1 ? '  (' + (marks.length + 1) + ' de ' + n + ')' : '') : 'Tudo marcado. Pode enviar ou desfazer.';
  };
  if (ln.jogadorDivide) {
    const row = el('div', '', 'reta-div'); const minus = el('button', '−', 'btn dark'), plus = el('button', '+', 'btn dark'), out = el('strong', 'Divida o traço: 0 partes');
    minus.type = plus.type = 'button';
    const set = k => { parts = Math.max(0, Math.min(16, k)); out.textContent = parts ? 'Traço dividido em ' + parts + ' partes iguais' : 'Divida o traço: 0 partes'; drawTicks(); };
    minus.onclick = () => set(parts - 1); plus.onclick = () => set(parts + 1); row.append(minus, out, plus); wrap.append(row);
  }
  const place = ev => {
    if (marks.length >= n) return;
    const r = track.getBoundingClientRect(); let f = (ev.clientX - r.left) / r.width; f = Math.max(0, Math.min(1, f));
    marks.push(de + f * (ate - de)); redraw();
  };
  track.addEventListener('pointerdown', place);
  const undo = el('button', 'Desfazer a última marca', 'btn dark'); undo.type = 'button'; undo.onclick = () => { marks.pop(); redraw(); };
  wrap.append(info, track, labs, undo); form.append(wrap); redraw();
  return () => { if (marks.length < n) { info.classList.add('warn'); return null; } const pts = parts || ln.partes || 0; return { values: [...marks], text: marks.map(v => v.toFixed(3)).join(' | '), display: marks.map(v => markLabel(v, de, ate, pts)).join(' | ') }; };
}

function condicao(q, { diagnostic, attempt, hints, second }) {
  if (diagnostic) return 'individual-antes-da-discussao';
  if (q.semRecurso) return 'nova-tarefa-sem-recurso';
  if (second || attempt > 1 || hints) return 'depois-do-feedback';
  if (q.fase === 'prever') return 'individual-antes-da-discussao';
  return 'durante-a-interacao';
}
function eventoDe(q, { second, firstVote }) {
  if (q.doisVotos) return second ? 'voto2' : 'voto1';
  if (q.interacao === 'voto') return 'voto1';
  if (q.fase === 'justificar' || q.interacao === 'aberta') return 'justificativa';
  if (q.fase === 'observar') return 'observacao';
  if (q.fase === 'prever') return 'previsao';
  return 'resposta';
}

/**
 * Roda as questões em `host`. opts: { state, audio, voice, npcId, speaker, questId, encId, items, diagnostic, guardian, onDone(summary), onClose }.
 * Retorna { stop() }.
 */
export function runQuestions(opts) {
  const { state, audio, speaker, items, diagnostic = false, host } = opts;
  const nick = () => state.name;
  const say = parts => opts.voice?.say(opts.npcId, parts);
  const session = { i: opts.startAt || 0, closed: false, waiting: false };
  const endAt = opts.endAt ?? items.length;   // uma questão por NPC: a sessão termina em endAt (exclusivo)
  const asker = opts.npcId;   // startAt: retomada no item onde o aluno parou
  const count = el('h3', '', 'tutor-count'); count.tabIndex = -1; const skill = el('span', '', 'tutor-skill');
  const status = el('div', '', 'tutor-status'); status.append(count, skill);
  const bar = el('div', '', 'tutor-progress'), barFill = el('i'); bar.append(barFill); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(items.length));
  const note = diagnostic ? el('p', NEUTRAL_NOTE, 'tutor-note') : null;
  const current = el('section', '', 'tutor-current'); current.hidden = true;
  const log = el('div', '', 'tutor-log'); log.setAttribute('role', 'log');
  const panel = el('div', '', 'tutor-panel');
  host.replaceChildren(status, bar, ...(note ? [note] : []), current, log, panel);
  const summary = { acertos: 0, total: items.length, semFeedback: 0 };
  // altura baixa (celular deitado): o corpo inteiro rola num só contêiner; a classe .mais acende a sombra "há mais" acima das ações
  const dlgEl = host.closest?.('#dialog');
  if (dlgEl) { const upd = () => dlgEl.classList.toggle('mais', host.scrollHeight - host.scrollTop - host.clientHeight > 6); host.addEventListener('scroll', upd, { passive: true }); if (window.ResizeObserver) new ResizeObserver(upd).observe(host); new MutationObserver(upd).observe(host, { childList: true, subtree: true, characterData: true }); upd(); }

  const bubble = (author, text, kind) => { const b = el('div', '', 'tutor-bubble ' + kind); b.append(el('strong', author), el('p', text)); log.append(b); const toEnd = () => { log.scrollTop = log.scrollHeight; if (kind.includes('from-tutor') && b.offsetHeight > log.clientHeight) log.scrollTop += b.getBoundingClientRect().top - log.getBoundingClientRect().top - 2; }; toEnd(); requestAnimationFrame(() => { toEnd(); if (matchMedia('(max-height:450px)').matches && b.isConnected) b.scrollIntoView({ block: 'center' }); }); return b; };
  async function wait() {
    session.waiting = true;
    const t = el('div', '', 'tutor-bubble from-tutor tutor-typing'); const dots = el('span', '', 'tutor-dots'); for (let d = 0; d < 3; d++) dots.append(document.createElement('i')); t.append(dots); log.append(t);
    await new Promise(r => setTimeout(r, 380)); t.remove(); session.waiting = false; return !session.closed && log.isConnected;
  }

  async function showQuestion(second = false) {
    const q = items[session.i], qid = opts.questId + '-q' + (session.i + 1);
    const num = v => el('span', String(v), 'tutor-num'); count.replaceChildren('Desafio ', num(session.i + 1), ' de ', num(items.length)); skill.textContent = '';
    bar.setAttribute('aria-valuenow', String(session.i + 1)); bar.setAttribute('aria-label', 'Desafio ' + (session.i + 1) + ' de ' + items.length); barFill.style.width = Math.round(100 * (session.i + 1) / items.length) + '%';   // código BNCC fica só na visão do professor (CSV);
    current.hidden = true; panel.replaceChildren(); if (!second) log.replaceChildren();   // o histórico não empurra mais o formulário para baixo da dobra
    if (!await wait()) return;
    const prompt = second ? (q.followup || 'Converse com um colega e vote de novo.') : q.prompt;
    current.replaceChildren(el('h4', second ? 'Depois da conversa: vote de novo' : 'Pergunta atual'), el('p', second ? q.prompt : q.prompt));
    if (q.rows || q.areaRows || q.bread || q.collection || q.malha) { const d = document.createElement('details'); d.className = 'tutor-current-figure'; d.open = true; d.append(el('summary', 'Modelo da questão')); showQuestionFigure(q, d); current.append(d); }
    current.classList.toggle('long', String(q.prompt).length > 260); current.hidden = false; say([second ? prompt : q.prompt]);
    const mode = q.interacao === 'voto' ? 'voto' : q.interacao === 'reta' ? 'reta' : (q.interacao === 'aberta' || q.aberta) ? 'aberta' : q.choices ? 'escolha' : 'digitar';
    const noFeedback = diagnostic || mode === 'voto' || mode === 'aberta';
    const form = document.createElement('form'); form.className = 'tutor-composer';
    const getAnswer = mode === 'escolha' ? choiceControls(form, q, Boolean(q.ordemFixa))
      : mode === 'voto' ? voteControls(form, q) : mode === 'reta' ? lineControls(form, q)
      : textControls(form, q, mode === 'aberta' ? 'Escreva (ou descreva o seu desenho)' : q.decimal ? 'Escreva o valor em decimal' : 'Escreva sua resposta ou como pensou');
    const submit = el('button', 'Enviar', 'btn'); submit.type = 'submit';
    const hint = el('button', 'Pedir dica', 'btn dark'); hint.type = 'button';
    const actions = el('div', '', 'tutor-actions');
    if (mode === 'aberta' || mode === 'digitar') actions.append(el('small', 'Enter para enviar · Shift+Enter para nova linha', 'tutor-keyhint'));
    if (!noFeedback && (q.hint || q.followup || q.choices?.some(c => c.hint))) actions.append(hint);
    const fields = el('div', '', 'tutor-fields'); fields.append(...form.childNodes);   // controles rolam por dentro; as ações ficam sempre visíveis embaixo
    const warn = el('p', '', 'tutor-warn'); warn.hidden = true; warn.setAttribute('role', 'alert');
    form.addEventListener('input', () => { warn.hidden = true; });
    actions.append(submit); form.append(fields, warn, actions);
    form.addEventListener('keydown', e => {
      if (e.key === 'Escape') return; e.stopPropagation();
      if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || !e.target.matches('textarea, input[type="radio"]')) return;
      e.preventDefault(); if (!e.repeat && !submit.disabled) form.requestSubmit(submit);
    });
    form.addEventListener('keyup', e => e.stopPropagation());
    panel.replaceChildren(form); form.querySelector('textarea, input')?.focus({ preventScroll: true });

    const t0 = performance.now(); let attempts = 0, wrong = 0, hintsUsed = 0, tipN = 0, skipBtn = null; const shown = new Set(), usedRetry = new Set();
    const nextHint = option => [option?.hint, q.hint, q.followup].find(t => t && !shown.has(t));
    const updateHint = () => { hint.disabled = !nextHint(); hint.textContent = nextHint() ? 'Pedir dica' : 'Sem mais dicas'; };
    async function reply(text, kind = 'from-tutor', parts = [text]) {
      if (session.waiting) return false; submit.disabled = true; hint.disabled = true;
      if (!await wait()) return false; bubble(speaker, text, kind); say(parts); submit.disabled = false; updateHint(); return true;
    }
    const record = (ans, res, extra = {}) => Research.log({
      npcQuestionador: asker, encontro: opts.encId, questao: qid, evento: eventoDe(q, { second }), fase: q.fase, condicaoDeApoio: condicao(q, { diagnostic, attempt: attempts, hints: hintsUsed, second }),
      recursoUsado: hintsUsed ? 'dica x' + hintsUsed : '', tentativaInicial: attempts === 1, revisao: attempts > 1 || second, justificativa: mode === 'aberta' ? ans.text : '',
      guardiao: state.s.guardian || '', tipo: mode, resposta: ans.text ?? ans.vote ?? '', correta: res.correct === null ? '' : res.correct, tentativa: attempts, tempoMs: Math.round(performance.now() - t0), ...extra,
    });
    const advance = async () => {
      opts.onProgress?.(session.i + 1);   // item concluído: a retomada começa no próximo e nada é refeito nem regravado
      const last = session.i === endAt - 1;
      const te = last && opts.turnEnd?.();   // fim da vez deste NPC: o mesmo painel já diz quem vem a seguir (funde "Continuar" + "Entendido")
      const next = el('button', te ? 'Entendido' : last ? (opts.lastLabel || 'Concluir as questões →') : 'Próxima pergunta →', 'btn');
      next.onclick = () => { audio?.click(); if (last) finish(); else { session.i++; showQuestion(); } };
      if (te) { const box = el('div', '', 'quest-award tutor-turnend'); box.append(el('p', te.eyebrow, 'eyebrow'), el('h3', te.title, 'seal-name'), el('p', te.text, 'quest-desfecho'), next); panel.replaceChildren(box); }
      else panel.replaceChildren(next);
      next.focus({ preventScroll: true });
    };
    hint.addEventListener('click', async () => {
      const t = nextHint(); if (!t || session.waiting) return;
      audio?.paper(); shown.add(t); hintsUsed++;
      Research.log({ npcQuestionador: asker, encontro: opts.encId, questao: qid, evento: 'pedidoDeDica', fase: q.fase, condicaoDeApoio: 'durante-a-interacao', recursoUsado: 'dica ' + hintsUsed, guardiao: state.s.guardian || '', tipo: mode, tentativa: attempts });
      if (await reply(t)) (hint.disabled ? form.querySelector('textarea, input') : hint)?.focus({ preventScroll: true });
    });
    form.addEventListener('submit', async ev => {
      ev.preventDefault(); if (session.waiting) return;
      const ans = getAnswer(); if (!ans) return;
      if (mode === 'digitar' && q.target && !looksNumeric(ans.text) && !(diagnostic && /n[aã]o sei/i.test(ans.text))) {   // texto sem número: pede de novo, sem contar tentativa
        warn.textContent = q.target.includes('/') ? 'Escreva uma fração, como 3/4.' : 'Escreva um número, como 12 (ou uma fração, como 3/4).'; warn.hidden = false; form.querySelector('textarea, input')?.focus({ preventScroll: true }); return;
      }
      const res = evaluateAnswer(q, ans, { diagnostic: diagnostic || (q.doisVotos && !second) });   // voto 1 de doisVotos: só registra
      if (!res.valid) return;
      attempts++; form.reset();
      bubble(nick(), ans.display ?? ans.text ?? String(ans.vote ?? ''), 'from-traveler');
      record(ans, res);
      // ---- itens sem certo ou errado (voto, aberta, diagnóstico) ----
      if (res.correct === null) {
        summary.semFeedback++; audio?.click();
        if (q.doisVotos && !second && mode === 'escolha') { // voto 1 registrado: discussão e voto 2
          if (await reply('Voto registrado. ' + (q.followup || 'Converse com um colega: o que os dois registros têm em comum?'))) { const go = el('button', 'Votar de novo →', 'btn'); go.onclick = () => { audio?.click(); showQuestion(true); }; panel.replaceChildren(go); go.focus(); }
          return;
        }
        let xpTxt = '';
        if (diagnostic) { const key = 'q-' + qid; if (!state.s.answered[key]) { state.s.answered[key] = true; state.addXP(XP.correct3, 'dialog'); xpTxt = ' +' + XP.correct3 + ' XP'; } }   // diagnóstica: XP por resposta válida, uma vez por questão
        const last = session.i === items.length - 1, line = pick(neutralFor(opts.npcId, last));
        if (await reply(line + xpTxt, 'from-tutor', [line])) advance();
        return;
      }
      if (res.correct === false) {
        wrong++; audio?.wrong();
        const opt = ans.option, guide = nextHint(opt); if (guide) shown.add(guide);
        const tipTxt = guide || (wrong === 1 ? RELEIA : TIPS[Math.min(tipN++, TIPS.length - 1)]);
        const retry = retryFor(q, ans, wrong, usedRetry);
        if (await reply(retry + ' ' + tipTxt + (wrong === 3 ? ' Se preferir, veja a resposta e siga em frente.' : ''), 'from-tutor', [retry, tipTxt])) {
          if (wrong >= 3 && !skipBtn) { // ninguém fica preso por errar (MUNDO_ABERTO §1.5): no máximo UM botão, criado na 3ª tentativa errada
            skipBtn = el('button', 'Ver a resposta e seguir', 'btn dark'); skipBtn.type = 'button';
            skipBtn.onclick = async () => {
              const rev = revealText(q);
              Research.log({ npcQuestionador: asker, encontro: opts.encId, questao: qid, evento: 'revisao', fase: q.fase, condicaoDeApoio: 'depois-do-feedback', guardiao: state.s.guardian || '', tipo: mode, resposta: 'seguiu-com-a-resposta', correta: false, tentativa: attempts, tempoMs: Math.round(performance.now() - t0) });
              skipBtn.remove(); skipBtn = null; submit.disabled = true;
              if (await reply((rev ? rev + ' ' : '') + 'Vamos em frente; depois você revê com calma.')) advance();
            };
            actions.prepend(skipBtn); actions.querySelector('.tutor-keyhint')?.setAttribute('hidden', '');   // uma linha só: ações sempre à vista
            requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
          }
          form.querySelector('textarea, input')?.focus({ preventScroll: true });
        }
        return;
      }
      audio?.correct(); summary.acertos++;
      const key = 'q-' + qid; if (!state.s.answered[key]) { state.s.answered[key] = true; state.addXP(xpForAttempt(attempts), 'dialog'); }   // 20 / 15 / 10 conforme a tentativa; "Ver a resposta e seguir" não passa por aqui (0 XP)
      const ok = pick(CORRECT_POOL);
      if (await reply(q.feedback ? ok + ' ' + q.feedback : ok, 'from-tutor is-correct')) advance();
    });
  }
  async function finish() { host.replaceChildren(); opts.onDone?.(summary); }
  showQuestion();
  return { stop() { session.closed = true; } };
}

/**
 * Oficina (encontros 4 e 16): criar o problema, resolver, conferir e retomar. Registra cada etapa. opts como runQuestions + of (enc.oficina).
 */
export function runWorkshop(opts) {
  const { state, audio, host, of } = opts; const speaker = opts.speaker;
  const steps = [];
  let choice = null; const filled = () => {
    const c = choice; if (!c) return of.modelo.replace(/[“”]/g, '');
    const vals = c.values; let i = 0; return of.modelo.replace(/[“”]/g, '').replace(/___/g, () => vals[i++] ?? '___');
  };
  const options = of.opcoes ? of.opcoes.map(o => ({ label: o.paes + ' pães para ' + o.viajantes + ' viajantes', values: [o.paes, o.viajantes], resposta: o.resposta }))
    : (of.pares || []).slice(0, 12).map(p => ({ label: p.retiradas[0] + ' e ' + p.retiradas[1] + ' de metro', values: p.retiradas, resposta: p.sobra }));
  const head = el('h3', 'Oficina dos Guardiões', 'tutor-count'); const mission = el('p', of.missao, 'ws-mission');
  const body = el('div', '', 'ws-body'); host.replaceChildren(head, mission, body);
  const t0 = performance.now(); let tStep = t0;
  const logStep = (etapa, text, correta) => { Research.log({ npcQuestionador: opts.npcId, encontro: opts.encId, questao: opts.questId + '-oficina-' + etapa, evento: etapa === 'criar' ? 'acao' : etapa === 'conferir' ? 'revisao' : 'resposta', fase: etapa, condicaoDeApoio: 'durante-a-interacao', guardiao: state.s.guardian || '', tipo: 'oficina', resposta: text, correta: correta ?? '', tentativa: 1, tempoMs: Math.round(performance.now() - tStep) }); tStep = performance.now(); };
  let carry = [];   // blocos mostrados no topo das etapas seguintes (o enunciado criado; o aviso de conferência)
  const stepUI = (title, instr, build) => new Promise(resolve => {
    body.replaceChildren(el('h4', title, 'ws-title'), ...carry.map(f => f()), el('p', instr));
    const form = document.createElement('form'); form.className = 'tutor-composer'; const get = build(form);
    const ok = el('button', 'Continuar', 'btn'); ok.type = 'submit'; const act = el('div', '', 'tutor-actions'); act.append(ok); form.append(act);
    form.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); }); form.addEventListener('keyup', e => e.stopPropagation());
    form.onsubmit = e => { e.preventDefault(); const v = get(); if (v !== null && v !== undefined) { audio?.click(); resolve(v); } };
    body.append(form); form.querySelector('textarea, input')?.focus({ preventScroll: true });
  });
  (async () => {
    // 1. criar
    const picked = await stepUI('1. Criar o desafio', of.escolha || 'Escolha os dados do desafio (' + (of.lista ? 'denominadores diferentes' : 'uma das opções') + ').', form => {
      const g = document.createElement('fieldset'); g.className = 'tutor-choices'; options.forEach((o, i) => { const l = document.createElement('label'), r = document.createElement('input'); r.type = 'radio'; r.name = 'ws-opt'; r.value = i; r.required = true; l.append(r, el('span', o.label)); g.append(l); }); form.append(g);
      const ta = document.createElement('textarea'); ta.rows = 3; ta.maxLength = 700; ta.id = 'ws-stmt'; ta.placeholder = 'O enunciado aparece aqui; você pode dar nomes e acrescentar um detalhe.';
      g.addEventListener('change', () => { choice = options[+new FormData(form).get('ws-opt')]; ta.value = filled(); });
      const lab = el('label', 'Seu enunciado'); lab.htmlFor = 'ws-stmt'; form.append(lab, ta);
      return () => { const o = new FormData(form).get('ws-opt'); if (o === null) return null; const t = ta.value.trim(); if (t.length < 20) { ta.reportValidity?.(); ta.focus(); return null; } return { option: options[+o], text: t }; };
    });
    logStep('criar', picked.text); choice = picked.option;
    const stmt = () => el('p', 'Seu desafio: ' + picked.text, 'ws-statement'); carry = [stmt];
    // 2. resolver (resposta calculada com o verificador do aluno)
    const sol = await stepUI('2. Resolver', of.resolver, form => {
      const lab = el('label', 'Que fração é a resposta? Explique como conferiu.'); const ta = document.createElement('textarea'); ta.rows = 3; ta.maxLength = 700; ta.id = 'ws-sol'; lab.htmlFor = 'ws-sol'; form.append(lab, ta);
      return () => { const t = ta.value.trim(); return t.length >= 2 ? { text: t } : null; };
    });
    const ok = typeof reviewTutorAnswer !== 'undefined' && choice.resposta ? reviewTutorAnswer({ target: choice.resposta }, sol.text) : null;
    logStep('resolver', sol.text, ok); if (ok === false) carry = [stmt, () => el('p', 'Confira com calma: a resposta de referência do problema não aparece no seu texto. Você pode retomar na etapa final.', 'tutor-keyhint ws-warn')];
    // 3. conferir
    const chk = await stepUI('3. Conferir com um colega', of.conferir + ' ' + (of.criterios || ''), form => {
      const ta = document.createElement('textarea'); ta.rows = 3; ta.maxLength = 700; ta.id = 'ws-chk'; ta.placeholder = 'O que está correto? O que precisa ser revisto?'; form.append(ta);
      return () => { const t = ta.value.trim(); return t.length >= 2 ? { text: t } : null; };
    });
    logStep('conferir', chk.text);
    // 4. retomar
    const fin = await stepUI('4. Versão final', of.retomar || 'Apresente sua versão final.', form => {
      const ta = document.createElement('textarea'); ta.rows = 3; ta.maxLength = 700; ta.id = 'ws-fin'; ta.placeholder = 'Por que você mudou ou manteve a resposta?'; form.append(ta);
      return () => { const t = ta.value.trim(); return t.length >= 2 ? { text: t } : null; };
    });
    logStep('retomar', fin.text);
    host.replaceChildren(); opts.onDone?.({ oficina: true });
  })();
  return { stop() {} };
}
function bubbleNote(host, text) { const p = el('p', text, 'tutor-keyhint'); host.append(p); }
