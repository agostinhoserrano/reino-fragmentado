// Registro de pesquisa (registroPesquisa em js/data/encontros-lucas.js): cada resposta do aluno vira uma linha em localStorage,
// com exportação em CSV para o professor (menu de pausa). Campos = registroPesquisa.campos + resposta, correta, tentativa, tempoMs.
// Não grava pontos, ranking nem tempo de tela (registroPesquisa.naoRegistrarComoEvidencia): tempoMs é só o tempo até responder aquele item.
const KEY = 'reino3d-pesquisa-v1';
const BASE = ['codigoParticipante', 'turma', 'encontro', 'questao', 'instante', 'evento', 'fase', 'condicaoDeApoio', 'recursoUsado', 'tentativaInicial', 'revisao', 'justificativa', 'registrosConsultados'];
const EXTRA = ['guardiao', 'tipo', 'resposta', 'correta', 'tentativa', 'tempoMs', 'npcQuestionador'];

function read() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.rows)) return d; } catch { /* vazio */ } return { meta: { turma: '', codigo: '' }, rows: [] }; }
function write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage cheio ou indisponível */ } }

export const Research = {
  KEY,
  get columns() { const extra = (typeof registroPesquisa !== 'undefined' && registroPesquisa.campos) ? registroPesquisa.campos : BASE; return [...new Set([...extra, ...BASE, ...EXTRA])]; },
  meta() { return read().meta; },
  setMeta(m) { const d = read(); d.meta = { ...d.meta, ...m }; write(d); },
  /** Código anônimo do participante (gerado uma vez; o professor pode trocar no menu). */
  ensureCode() { const d = read(); if (!d.meta.codigo) { d.meta.codigo = 'G' + Math.random().toString(36).slice(2, 6).toUpperCase(); write(d); } return d.meta.codigo; },
  rows() { return read().rows; },
  count() { return read().rows.length; },
  /** row: { encontro, questao, evento, fase, resposta, correta, tentativa, tempoMs, condicaoDeApoio, recursoUsado, ... } */
  log(row) {
    this.ensureCode();   // antes do read(): senão o write() abaixo apagaria o código recém-criado
    const d = read();
    if (row.evento !== 'pedidoDeDica' && d.rows.some(r => r.encontro === row.encontro && r.questao === row.questao && r.evento === row.evento && r.resposta === row.resposta && r.tentativa === row.tentativa && r.fase === row.fase)) return d.rows.length;   // retomada do encontro nunca duplica linhas
    d.rows.push({ codigoParticipante: d.meta.codigo, turma: d.meta.turma || '', instante: new Date().toISOString(), ...row });
    write(d); return d.rows.length;
  },
  clear() { const d = read(); d.rows = []; write(d); },
  toCSV(sep = ';') {
    const cols = this.columns, esc = v => { if (v === undefined || v === null) return ''; const s = typeof v === 'object' ? JSON.stringify(v) : String(v); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const m = read().meta;   // um único código por aluno e a turma atual valem para todas as linhas (editáveis depois de jogar)
    return [cols.join(sep), ...read().rows.map(r => cols.map(c => esc(c === 'codigoParticipante' ? (m.codigo || r[c]) : c === 'turma' ? (m.turma || r[c]) : r[c])).join(sep))].join('\r\n');
  },
  download(filename) {
    const blob = new Blob(['﻿' + this.toCSV()], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = filename || 'registro-pesquisa-reino-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  },
};
