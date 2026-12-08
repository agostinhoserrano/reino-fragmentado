// Diálogo de missão dirigido pelos dados: fala de abertura (mundoAberto.discover.bark + narrativa do Lucas), questões, oficina,
// desfecho e recompensas (peça do Coração, insígnia, XP, desbloqueios). Cola o QuestEngine à interface de diálogo do jogo.
import { el } from './ui/encounter.js';
import { runQuestions, runWorkshop } from './ui/quest-session.js';
import { HEART_PIECES } from './quests.js';

export function createQuestDialogs({ state, audio, ui, voice, engine, npcDialog, speak, close, refresh, burst, afterQuest }) {
  const toastNew = q => { state.once('met', 0); ui.toast('<b>Nova missão:</b> ' + q.title); audio.questAccept?.(); };

  /** Páginas de abertura: fala do NPC (bark) e a narrativa do Lucas (abertura + continuação), em trechos legíveis. */
  function openingPages(q, ec) {
    const pages = [];
    if (q.discover?.bark) pages.push(q.discover.bark);
    if (ec.narrativa) pages.push(ec.narrativa.abertura, ec.narrativa.continuacao);
    return pages.filter(Boolean);
  }

  function rewardsPanel(host, q, ec, out, onContinue) {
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
    const done = el('button', 'Continuar →', 'btn'); done.onclick = () => { audio.click(); onContinue(); };
    award.append(done); host.append(award); done.focus();
  }

  function finishQuest(dlg, npcId, q, ec) {
    const out = engine.complete(q); if (!out) return close();
    audio.fanfare?.(); burst?.(); refresh();
    rewardsPanel(dlg.body, q, ec, out, () => { close(); afterQuest?.(q, out); if (out.coracaoRecomposto) state.restoreHeart(); });
    if (ec.narrativa?.desfecho) voice?.say(npcId, [ec.narrativa.desfecho]);
  }

  function startQuestions(dlg, npcId, q, ec, speaker) {
    dlg.setTitle(ec.titulo);
    const common = { state, audio, voice, npcId, speaker, questId: q.id, encId: ec.enc.id + (ec.tema ? '-tema' : ''), host: dlg.body };
    const startAt = state.s.progress?.[q.id] || 0;
    common.onProgress = i => { (state.s.progress ||= {})[q.id] = i; state.save(); };
    const afterQs = () => {
      if (ec.oficina) runWorkshop({ ...common, of: ec.oficina, onDone: () => finishQuest(dlg, npcId, q, ec) });
      else finishQuest(dlg, npcId, q, ec);
    };
    if (startAt >= ec.questions.length) return afterQs();   // só faltava a oficina
    runQuestions({ ...common, items: ec.questions, diagnostic: ec.diagnostico, startAt, onDone: afterQs });
  }

  /** Abre a conversa de uma missão com o NPC `npcId`. */
  function open(npcId, q) {
    const ec = engine.encounterOf(q), st = engine.status(q), meta = engine.d.mundo.npcs[npcId];
    const dlg = npcDialog(npcId, { title: q.title });
    const speaker = dlg.speakerName || undefined;
    const name = ((document.getElementById('dlg-name')?.textContent || '').split(',')[0] || npcId).replace(/ d[aeo]s? .*$/, '');   // nome curto na bolha
    if (st === 'available') {
      const pages = openingPages(q, ec); const jogo = engine.jogo(q);
      let i = 0;
      const showPage = () => {
        const last = i === pages.length - 1, text = pages[i], acts = [];
        if (!last) acts.push({ label: 'Continuar', fn: () => { i++; showPage(); } });
        else if (jogo) acts.push({ label: 'Vou investigar', cls: 'gold', fn: () => { engine.open(q); toastNew(q); close(); } });
        else acts.push({ label: 'Começar o encontro', cls: 'gold', fn: () => { engine.open(q); toastNew(q); startQuestions(dlg, npcId, q, ec, name); } });
        acts.push({ label: 'Depois', fn: close, cls: 'dark' });
        speak(dlg, npcId, text, [text], acts);
      };
      showPage();
    } else if (st === 'open') {
      const obj = engine.objectives().find(o => o.id === q.id)?.objectives.find(o => !o.done && !o.locked);
      const t = (q.discover?.bark ? q.discover.bark + ' ' : '') + (obj ? 'Falta: ' + obj.text.toLowerCase() + '.' : '');
      speak(dlg, npcId, t, [t], [{ label: 'Entendido', fn: close }]);
    } else { // ready
      const resume = Boolean(state.s.progress?.[q.id]);
      const t = resume ? 'Vamos continuar de onde paramos.' : 'Você já viu o que precisava. Vamos conferir o que aprendeu?';
      speak(dlg, npcId, t, [t], [{ label: resume ? 'Continuar' : 'Começar o encontro', cls: 'gold', fn: () => startQuestions(dlg, npcId, q, ec, name) }, { label: 'Depois', fn: close, cls: 'dark' }]);
    }
    return dlg;
  }
  return { open };
}
