// Camada de ajustes de INTERFACE sobre os encontros do Lucas (js/data/encontros-lucas.js, arquivo gerado: não editar).
// Só muda instruções de papel que não funcionam na tela ("Circule", "Desenhe") e acrescenta a pergunta que faltava;
// a matemática, as respostas e as alternativas ficam intactas. Script clássico: roda no carregamento, depois de encontros-lucas.js.
// Lista completa (original -> novo) em docs/MATERIAL_LUCAS.md, seção "Ajustes de interface (para o Lucas revisar)".
const ajustesInterface = (() => {
  const trocas = [
    ['Circule A ou B.', 'Escolha A ou B.'],
    ['Desenhe a partilha e escreva como conferiu que não houve sobra.', 'Descreva como você faria a partilha e escreva como conferiu que não houve sobra.'],
    ['Mostre a partilha com um desenho.', 'Descreva como você faria a partilha.'],
    ['Desenhe os pães e indique os pedaços de cada viajante.', 'Descreva como dividiria os pães e indique os pedaços de cada viajante.'],
    ['Um registro antigo diz que o total é 2/5 metro.', 'Um registro antigo diz que o total é 2/5 metro. Esse registro está correto?'],
  ];
  const aplicadas = [];
  const troca = (obj, campo, onde) => {
    if (typeof obj[campo] !== 'string') return;
    for (const [de, para] of trocas) if (obj[campo].includes(de) && !obj[campo].includes(para)) { const antes = obj[campo]; obj[campo] = obj[campo].replace(de, para); aplicadas.push({ onde, campo, de: antes, para: obj[campo] }); }
  };
  for (const enc of encontrosLucas) {
    const qs = [...(enc.questions || []), ...((enc.temaBreve && enc.temaBreve.questions) || [])];
    qs.forEach((q, i) => troca(q, 'prompt', enc.id + ' q' + (i + 1)));
    if (enc.oficina) for (const c of ['modelo', 'resolver', 'missao']) troca(enc.oficina, c, enc.id + ' oficina');
    // E06: a ordem das alternativas não importa para a matemática; só a reta numérica exige ordem. Embaralhar evita acertar pela posição.
    if (enc.id === 'E06') for (const q of enc.questions) if (q.ordemFixa) { delete q.ordemFixa; aplicadas.push({ onde: 'E06', campo: 'ordemFixa', de: 'true', para: 'removida (alternativas embaralhadas)' }); }
  }
  return { trocas, aplicadas };
})();
