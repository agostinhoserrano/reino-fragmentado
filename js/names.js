// Nome de NPC para frases e rastreador: o mesmo da placa sobre a cabeça (NPC_POSITIONS[id].name, parte antes da vírgula).
// Moradores sem nome próprio ganham artigo ("a responsável da cozinha"); o rei vira "o Rei".
import * as L from './world/layout.js?v=aed5dbba19';
const DESCR = /^(Responsável|Aprendiz|Representante|Curandeira|Patrulheiro|Trabalhador|Ferreiro|Ferreira|Delegado|Delegada)/;
export function refName(id, mundo) {
  const raw = (L.NPC_POSITIONS[id]?.name || mundo?.npcs?.[id]?.name || id).split(',')[0].trim();
  if (/^O rei$/i.test(raw)) return 'o Rei';
  if (DESCR.test(raw)) return (/^(Curandeira|Ferreira|Delegada|Responsável)/.test(raw) ? 'a ' : 'o ') + raw.charAt(0).toLowerCase() + raw.slice(1);
  return raw;
}
/** "Volte a Lia" / "Volte à responsável" / "Volte ao Rei". */
export const volteA = n => /^a /.test(n) ? 'à ' + n.slice(2) : /^o /.test(n) ? 'ao ' + n.slice(2) : 'a ' + n;
export const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
