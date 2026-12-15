// Camada de ajustes de INTERFACE sobre os encontros do Lucas (js/data/encontros-lucas.js, arquivo gerado: não editar).
// Só muda instruções de papel que não funcionam na tela ("Circule", "Desenhe") e acrescenta a pergunta que faltava;
// a matemática, as respostas e as alternativas ficam intactas. Script clássico: roda no carregamento, depois de encontros-lucas.js.
// Também guarda `resumos` de abertura de cada encontro (texto curto mostrado antes da história completa do Lucas).
// Lista completa (original -> novo) em docs/MATERIAL_LUCAS.md, seção "Ajustes de interface (para o Lucas revisar)".
const ajustesInterface = (() => {
  const trocas = [
    ['Circule A ou B.', 'Escolha A ou B.'],
    ['Desenhe a partilha e escreva como conferiu que não houve sobra.', 'Descreva como você faria a partilha e escreva como conferiu que não houve sobra.'],
    ['Mostre a partilha com um desenho.', 'Descreva como você faria a partilha.'],
    ['Desenhe os pães e indique os pedaços de cada viajante.', 'Descreva como dividiria os pães e indique os pedaços de cada viajante.'],
    ['Ficha A', 'Problema 1'],
    ['Ficha B', 'Problema 2'],
    ['Ficha C', 'Problema 3'],
    ['Um registro antigo diz que o total é 2/5 metro.', 'Um registro antigo diz que o total é 2/5 metro. Esse registro está correto?'],
  ];
  // Resumos de abertura (<= ~40 palavras, linguagem de 11 anos): aparecem primeiro; o texto original do Lucas fica em "Ler a história completa".
  const resumos = {
    E01: "Aldren mostra o mapa de Numerária: tem trechos apagados e marcas que não combinam. Para decidir o caminho, cada Guardião responde a alguns desafios. Aqui não tem certo ou errado: é para conhecer como você pensa.",
    E02: "No Porto, dois papéis dizem “metade”, mas os recipientes têm tamanhos diferentes. Lia pede que ninguém mexa no estoque até descobrir qual é o inteiro de cada metade. Vamos comparar e explicar.",
    E03: "Chegaram viajantes e a cozinheira tem pães iguais para dividir. Todos precisam receber a mesma quantidade, sem sobrar nada. Vamos descobrir que fração de um pão cada pessoa recebe.",
    E04: "Outro barco chega! Lia quer fichas com instruções que qualquer pessoa entenda. Você cria um problema de pães para viajantes, resolve o de um colega e confere se as partes ficaram iguais.",
    E05: "As placas da trilha na Floresta dos Marcos caíram. Nara quer deixar o caminho marcado para quem vier depois. Vamos descobrir onde ficam a Pedra Clara, a nascente e a ponte de raízes.",
    E06: "O mapa de Nara diz que a nascente está em 2/4 da trilha, e o mensageiro anotou 4/8. Será que é o mesmo lugar? Antes de mover a placa, vamos conferir.",
    E07: "A cozinha tem três sacos iguais, marcados 3/4, 5/8 e 1/2. A responsável quer abrir primeiro o que tem menos grãos. Vamos ordenar as frações e explicar por quê.",
    E08: "O livro de entregas diz 7/4 de saco, e um trabalhador acha isso impossível. Mas há um saco cheio e mais um pedaço em outro. Vamos descobrir como 7/4 cabe nessa entrega.",
    E09: "Borin achou uma barra de 6/8 de metro, mas o pedido era de 3/4 de metro. O aprendiz já separou a barra como errada. Vamos comparar no mesmo metro antes de jogar fora.",
    E10: "Duas equipes medem com réguas diferentes: uma em quartos, outra em sextos. Os riscos nem sempre coincidem. Vamos achar uma régua com divisões que sirvam para as duas.",
    E11: "Dois trechos da passagem medem 3/4 e 1/6 de metro. Uma ficha antiga diz que juntos dão 4/10. Cael desconfia: isso é menor que o primeiro trecho! Vamos conferir a soma.",
    E12: "Nas Colinas, Cael guarda rolos de corda. Uma parte já foi retirada e outra equipe pede o resto. Antes de prometer, vamos descobrir quanta corda ainda sobra.",
    E13: "As patrulhas trouxeram três cartões de contas. Em vez de refazer tudo, vamos procurar o ponto exato de cada engano e ver o que já estava certo. Corrigir ajuda a não repetir o erro.",
    E14: "Duas ordens na mesa: três quartos de 24 placas e quatro pedaços de corda de 3/8 de metro. Parecem a mesma conta, mas não são. Vamos descobrir qual é o inteiro em cada uma.",
    E15: "O posto quer pintar de dourado metade da parte azul da bandeira, que já é 2/3 do total. Dois desenhos apressados erraram. Vamos pintar certo e dizer em relação a quê.",
    E16: "Cael mostra seu caderno: instruções escritas precisam ser claras. Na oficina, você cria um problema com duas retiradas de corda de um metro, e um colega resolve. Depois vocês conferem juntos.",
    E17: "Selena pergunta se a reconstrução vai ajudar só as regiões perto do castelo. Ela mostra três registros do plano: alguns têm erros. Vamos examinar cada um e explicar o que está certo.",
    E18: "As regiões chegam ao Castelo e o rei quer um plano de manutenção que todos possam ler e questionar: placas, corda e a área de cada tarefa. Vamos conferir os números juntos.",
    E19: "O Arquivo da Jornada tem registros novos de regiões distantes. Desta vez você resolve sozinho, com o caderno: qual é o inteiro? Duas escritas mostram a mesma medida?",
    E20: "Chegam novos pedidos ao Arquivo: entregas, materiais e sobras de medida. Agora você usa, em situações novas, o que aprendeu a representar e conferir durante a jornada.",
  };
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
  return { trocas, aplicadas, resumos };
})();
