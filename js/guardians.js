// Os seis Guardiões jogáveis (cartas do Lucas em assets/lucas/cartas). Texto: docs/MATERIAL_LUCAS.md §4.
export const GUARDIANS = [
  { id: 'lia', name: 'Lia', role: 'A cartógrafa', trait: 'Observadora e cuidadosa; organiza informações.', cloak: '#2f4468' },
  { id: 'nara', name: 'Nara', role: 'A guardiã das trilhas', trait: 'Paciente; desconfia de quem vem de fora.', cloak: '#5d6b33' },
  { id: 'borin', name: 'Borin', role: 'O aprendiz da forja', trait: 'Persistente e apressado; mede e confere menos do que devia.', cloak: '#8a3b22' },
  { id: 'cael', name: 'Cael', role: 'O arqueiro das colinas', trait: 'Corajoso e ágil; aprende a aceitar a revisão dos outros.', cloak: '#b08a3a' },
  { id: 'mira', name: 'Mira', role: 'A aprendiz dos cristais', trait: 'Curiosa; tem medo de discordar.', cloak: '#6a2f5a' },
  { id: 'aldren', name: 'Aldren', role: 'O mago dos caminhos', trait: 'Paciente e bem-humorado; preso ao passado.', cloak: '#4a5a78' },
];
export const guardianById = id => GUARDIANS.find(g => g.id === id) || null;
export const cartaUrl = id => 'assets/lucas/cartas/' + id + '.webp';
export const retratoUrl = id => 'assets/lucas/retratos/' + id + '.webp';
