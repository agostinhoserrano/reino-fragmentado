// Diálogo de missão dirigido pelos dados: fala de abertura (mundoAberto.discover.bark + narrativa do Lucas), questões, oficina,
// desfecho e recompensas (peça do Coração, insígnia, XP, desbloqueios). Cola o QuestEngine à interface de diálogo do jogo.
import { el } from './ui/encounter.js?v=aed5dbba19';
import { runQuestions, runWorkshop } from './ui/quest-session.js?v=aed5dbba19';
import { HEART_PIECES } from './quests.js?v=aed5dbba19';
import * as L from './world/layout.js?v=aed5dbba19';

export function createQuestDialogs({ state, audio, ui, voice, engine, npcDialog, speak, close, refresh, burst, afterQuest, guide }) {
  /** Frase do NPC apontando o caminho do próximo passo (só texto, nada de áudio novo). */
  const nextHint = () => { try { return guide?.phraseNext() || ''; } catch { return ''; } };
  const toastNew = q => { state.once('met', 0); ui.toast('<b>Nova missão:</b> ' + q.title); audio.questAccept?.(); };

  /** Fala com botões visíveis desde o início; clique no texto/diálogo, Espaço ou Enter completam a digitação na hora. Dica "clique para pular" só nas 2 primeiras vezes. */
  function installTypeSay(dlg) {
    const LS = 'reino.dicaPular', seen = () => { try { return +localStorage.getItem(LS) || 0; } catch { return 9; } };
    dlg.say = (t, acts = [], opts = {}) => {
      if (t && /[\p{L}\p{N}]$/u.test(t.trim()) && t.trim().length > 12) t = t.trim() + '.';
      clearInterval(dlg.timer); dlg._off?.(); dlg.actions.replaceChildren(); dlg.text.textContent = '';
      for (const a of acts) dlg.button(a.label, a.fn, a.cls || '');
      if (!t) { dlg.actions.querySelector('button')?.focus({ preventScroll: true }); return; }
      const speed = 30, step = opts.dur ? Math.max(1, (t.length * speed) / (opts.dur * 1000)) : 2;
      let i = 0, hint = null, off = null;
      const done = () => { clearInterval(dlg.timer); dlg.text.textContent = t; hint?.remove(); off?.(); dlg._off = null; dlg.skip = null; dlg.actions.querySelector('button')?.focus({ preventScroll: true }); };
      const onKey = e => { if ((e.code === 'Space' || e.code === 'Enter') && !dlg.closed) { e.preventDefault(); e.stopPropagation(); done(); } };
      const onClick = e => { if (!e.target.closest?.('button')) done(); };
      window.addEventListener('keydown', onKey, true); dlg.body.addEventListener('click', onClick);
      off = () => { window.removeEventListener('keydown', onKey, true); dlg.body.removeEventListener('click', onClick); }; dlg._off = off;
      if (seen() < 2) { try { localStorage.setItem(LS, seen() + 1); } catch {} hint = el('small', 'clique para pular', 'dlg-skiphint'); hint.style.cssText = 'display:block;opacity:.55;font-size:.75em;margin-top:.3em'; dlg.text.after(hint); }
      dlg.skip = done;
      dlg.timer = setInterval(() => { i += step; dlg.text.textContent = t.slice(0, Math.floor(i)); if (i >= t.length) done(); }, speed);
    };
    return dlg;
  }

  /** Páginas de abertura: fala do NPC (bark) e a narrativa do Lucas (abertura + continuação), em trechos legíveis. */
  function openingPages(q, ec) {
    const pages = [];
    if (q.discover?.bark) pages.push(q.discover.bark);
    if (ec.narrativa) pages.push(ec.narrativa.abertura, ec.narrativa.continuacao);
    return pages.filter(Boolean);
  }

  function rewardsPanel(host, q, ec, out, onContinue, hint = '') {
    host.replaceChildren();
    const award = el('div', '', 'seal-award quest-award');
    award.append(el('p', ec.tema ? 'Tema breve concluído' : 'Encontro concluído', 'eyebrow'), el('h3', ec.titulo, 'seal-name'));
    if (out.insignia) {
      const box = el('div', '', 'insignia-reveal'); const img = new Image(); img.alt = out.insignia.nome || out.insignia.id; img.src = 'assets/lucas/insignias/' + out.insignia.id + '.webp';
      box.append(img, el('strong', out.insignia.nome || out.insignia.id), el('small', out.insignia.titulo || '')); award.append(box);
    }
    const lines = [];
    if (out.piece) lines.push('Peça do Coração de Numerária recuperada: ' + HEART_PIECES[out.piece.index][0] + '.');
    if (out.xp) lines.push('+' + out.xp + ' XP');
    for (const u of out.unlocks) {
      const [kind, id] = u.split(':'), M = engine.d.mundo;
      const road = kind === 'road' && M.roads.find(r => r.id === id), zone = kind === 'zone' && M.zones.find(z => z.id === id);
      if (road) lines.push(road.name + ' aberta.'); else if (zone) lines.push(zone.name + ' liberada no mapa.');
    }
    if (lines.length) award.append(el('p', lines.join('  ·  '), 'quest-reward-lines'));
    if (ec.narrativa?.desfecho) award.append(el('p', ec.narrativa.desfecho, 'quest-desfecho'));
    if (hint) award.append(el('p', hint, 'quest-guide'));
    const done = el('button', 'Continuar →', 'btn'); done.onclick = () => { audio.click(); onContinue(); };
    award.append(done); host.append(award); done.focus();
  }

  function finishQuest(dlg, npcId, q, ec) {
    const out = engine.complete(q); if (!out) return close();
    audio.fanfare?.(); burst?.(); refresh();
    rewardsPanel(dlg.body, q, ec, out, () => { close(); afterQuest?.(q, out); if (out.coracaoRecomposto) state.restoreHeart(); }, nextHint());
    if (ec.narrativa?.desfecho) voice?.say(npcId, [ec.narrativa.desfecho]);
  }

  /** Nome curto de um NPC (primeira parte antes da vírgula). */
  const shortName = id => (L.NPC_POSITIONS[id]?.name || engine.d.mundo.npcs[id]?.name || id).split(',')[0];
  /** Como o questionador se refere ao giver na frase de enquadramento. */
  const GIVER_REF = { mensageiro: 'o mensageiro', responsavel: 'a responsável da cozinha', trabalhador: 'o trabalhador do depósito', patrulheiro: 'o patrulheiro', rei: 'o rei', aprendiz: 'o aprendiz', ferreiros: 'os ferreiros' };
  const giverRef = id => GIVER_REF[id] || shortName(id);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  /** Frase curta de enquadramento (só texto, sem conteúdo matemático novo). */
  function framing(q, idx) {
    const g = giverRef(q.giver.npc);
    const T = [`${cap(g)} me contou que você está ajudando. Pode me ajudar com isto?`, `Soube por ${g} que você anda ajudando por aqui. Me dá uma mão com esta pergunta?`, `${cap(g)} disse que posso contar com você. Olhe só o que eu queria saber.`, `Você é o viajante de quem ${g} falou? Então me ajude com esta dúvida.`];
    return T[idx % T.length];
  }

  function startQuestions(dlg, npcId, q, ec, speaker) {
    dlg.setTitle(ec.titulo);
    const common = { state, audio, voice, npcId, speaker, questId: q.id, encId: ec.enc.id + (ec.tema ? '-tema' : ''), host: dlg.body };
    const startAt = engine.progress(q), n = ec.questions.length;
    common.onProgress = i => { (state.s.progress ||= {})[q.id] = i; state.save(); state.emit('progress', q.id); };
    const afterQs = () => {
      if (ec.oficina) runWorkshop({ ...common, npcId: q.giver.npc, of: ec.oficina, onDone: () => finishQuest(dlg, npcId, q, ec) });
      else finishQuest(dlg, npcId, q, ec);
    };
    const turnDone = () => {   // uma questão por NPC: o painel "Entendido" (em quest-session) já mostrou quem vem a seguir; aqui só fecha
      const np = engine.progress(q);
      if (np >= n && !(ec.oficina && npcId !== q.giver.npc)) return afterQs();
      refresh(); close();
    };
    /** Texto de "quem vem a seguir" mostrado no painel de feedback da última questão desta vez (null = o encontro segue para oficina/fechamento). */
    const turnEnd = () => {
      const np = engine.progress(q);
      if (np >= n && !(ec.oficina && npcId !== q.giver.npc)) return null;
      const next = np >= n ? q.giver.npc : engine.turnNpc(q), nm = shortName(next);
      return { eyebrow: 'Obrigado pela ajuda!', title: np >= n ? 'Volte a ' + nm : 'Agora fale com ' + nm + (np < n ? ' (' + (np + 1) + '/' + n + ')' : ''),
        text: (np >= n ? 'Só falta a oficina com ' + nm + '.' : 'Procure o marcador ! sobre a cabeça de ' + nm + ' ou siga o rastreador.') + ' ' + nextHint() };
    };
    if (startAt >= n) return afterQs();   // só faltava a oficina (ou o fechamento)
    runQuestions({ ...common, items: ec.questions, diagnostic: ec.diagnostico, startAt, endAt: startAt + 1, turnEnd, onDone: turnDone });
  }

  /** Giver sem a vez (as questões estão com outros NPCs): aponta quem é o próximo. */
  function redirect(dlg, npcId, q, first) {
    const tn = engine.turnNpc(q), nm = shortName(tn), n = engine.encounterOf(q).questions.length, closing = engine.progress(q) >= n;
    const t = closing ? 'Falta só o fechamento: volte a ' + nm + '.' : (first ? 'Para esta parte, as perguntas ficam com o pessoal daqui. Comece por ' : 'Você já está ajudando: fale com ') + nm + ' (' + engine.turnLabel(q) + '). Procure o marcador ! sobre a cabeça.';
    const tt = t + ' ' + nextHint();
    speak(dlg, npcId, tt, [tt], [{ label: 'Ir até ' + nm, cls: 'gold', fn: () => goTo(nm) }]);
  }
  /** Fecha o diálogo e liga a luz-guia (API pública do guia; o evento 'reino:guia-ligar' fica para quem quiser ouvir). */
  function goTo(nm) {
    close();
    try { guide?.refresh?.(); if (guide && guide.mode !== 'on') guide.setMode?.('on'); } catch {}
    try { window.dispatchEvent(new CustomEvent('reino:guia-ligar', { detail: { nome: nm } })); } catch {}
  }

  /** Abre a conversa de uma missão com o NPC `npcId` (giver ou questionador da vez). */
  function open(npcId, q) {
    const ec = engine.encounterOf(q), st = engine.status(q), meta = engine.d.mundo.npcs[npcId];
    const dlg = installTypeSay(npcDialog(npcId, { title: q.title }));
    const speaker = dlg.speakerName || undefined;
    const name = ((document.getElementById('dlg-name')?.textContent || '').split(',')[0] || npcId).replace(/ d[aeo]s? .*$/, '');   // nome curto na bolha
    if (npcId !== q.giver.npc) {   // questionador da vez: frase de enquadramento e a questão dele
      const idx = engine.askerNpcs(q).indexOf(npcId), t = framing(q, idx);
      speak(dlg, npcId, t, [t], [{ label: 'Ajudar', cls: 'gold', fn: () => startQuestions(dlg, npcId, q, ec, name) }, { label: 'Depois', fn: close, cls: 'dark' }]);
      return dlg;
    }
    if (st === 'available') {
      const pages = openingPages(q, ec); const jogo = engine.jogo(q);
      const resumo = typeof ajustesInterface !== 'undefined' ? ajustesInterface.resumos?.[ec.enc.id] : '';   // resumo curto (ajustes-interface.js); o texto do Lucas fica em "Ler a história completa"
      let i = 0;
      const begin = jogo
        ? { label: 'Vou investigar', cls: 'gold', fn: () => { engine.open(q); toastNew(q); const h = nextHint(); if (h) speak(dlg, npcId, h, [h], [{ label: 'Entendido', fn: close }]); else close(); } }
        : { label: resumo ? 'Começar' : 'Começar o encontro', cls: 'gold', fn: () => { engine.open(q); toastNew(q); if (engine.turnNpc(q) === npcId) startQuestions(dlg, npcId, q, ec, name); else redirect(dlg, npcId, q, true); } };
      const showPage = () => {
        const last = i === pages.length - 1, text = pages[i], acts = [];
        if (!last) acts.push({ label: 'Continuar', fn: () => { i++; showPage(); } }); else acts.push(begin);
        acts.push({ label: 'Depois', fn: close, cls: 'dark' });
        speak(dlg, npcId, text, [text], acts);
      };
      if (resumo && pages.length > 1) {   // resumo (<= ~40 palavras) + Começar; a história completa continua a um clique
        speak(dlg, npcId, resumo, [resumo], [begin, { label: 'Ler a história completa', cls: 'link', fn: () => { i = 0; showPage(); } }, { label: 'Depois', fn: close, cls: 'dark' }]);
      } else showPage();
    } else if (st === 'open') {
      const obj = engine.objectives().find(o => o.id === q.id)?.objectives.find(o => !o.done && !o.locked);
      const t = (q.discover?.bark ? q.discover.bark + ' ' : '') + (obj ? 'Falta: ' + obj.text.toLowerCase() + '.' : '') + ' ' + nextHint();
      speak(dlg, npcId, t, [t], [{ label: 'Entendido', fn: close }]);
    } else if (engine.turnNpc(q) !== npcId) { // ready, mas a vez é de outro NPC
      redirect(dlg, npcId, q, false);
    } else { // ready e a vez é do giver (primeira questão, ou só falta a oficina)
      const resume = engine.progress(q) > 0;
      const t = resume ? 'Vamos continuar de onde paramos.' : 'Você já viu o que precisava. Vamos conferir o que aprendeu?';
      speak(dlg, npcId, t, [t], [{ label: resume ? 'Continuar' : 'Começar o encontro', cls: 'gold', fn: () => startQuestions(dlg, npcId, q, ec, name) }, { label: 'Depois', fn: close, cls: 'dark' }]);
    }
    return dlg;
  }
  return { open };
}
