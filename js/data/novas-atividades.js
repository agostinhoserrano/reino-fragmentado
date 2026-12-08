// COMPLEMENTOS SUGERIDOS para O Reino Fragmentado 3D (6º ano).
// O desenho do Lucas (20 encontros, js/data/encontros-lucas.js) é o cânone. Este arquivo guarda só as
// três atividades que cobrem lacunas reais da sequência dele em relação à BNCC do 6º ano:
// decimal (EF06MA08), porcentagem (EF06MA13) e razão/partilha desigual (EF06MA15).
// Todas são missões OPCIONAIS (complemento: true): nenhuma ponta azul, insígnia ou avanço depende delas,
// e só entram no jogo se o Lucas e o orientador concordarem. As onze atividades da versão anterior que
// repetiam encontros dele foram retiradas (ver docs/PEDAGOGIA_FRACOES.md, seção 0).
// Mesmo formato de portEncounterSources: { title, seal, reward, questions[] }, com { id, region, npc, bncc,
// subconstruct, mechanic } e campos de documentação. Script clássico: define os globais novasAtividades e
// novasRegras (as regras também servem a encontros-lucas.js). Teste: node tools/testar-novas-atividades.js

const novasRegras = (() => {
  // As regras recebem o texto já normalizado por normalizeTutorText (sem acentos, minúsculo,
  // "um quarto" -> "1/4"), com a mesma assinatura das regras do aluno: (texto, parametros).
  const negacao = /\b(?:nao(?: e| da| eh)?|incorret[oa]s?|errad[oa]s?)\b/;
  const numero = /(?<![\d/.,-])\d+(?:\s*\/\s*\d+|[.,]\d+)?(?![\d/])/g;
  const valor = token => {
    const t = token.replace(/\s/g, '').replace(',', '.');
    if (!t.includes('/')) return Number(t);
    const [a, b] = t.split('/').map(Number);
    return b ? a / b : NaN;
  };
  const conclusao = text => text.split(/=|\bportanto\b|\bentao\b|\blogo\b|\bresultado\b/).at(-1);
  const igual = (a, b) => Math.abs(a - b) < 1e-9;
  // "1 1/4", "1 e 1/4", "1 saco e 1/4" -> "5/4"
  const juntarMisto = text => text.replace(
    /(?<![\d/.,])(\d+)\s+(?:(?:inteiros?|sacos?|bolos?|trilhos?|metros?|cheios?|completos?)\s+)*(?:(?:e|mais|\+)\s+)*(\d+)\s*\/\s*(\d+)/g,
    (_, inteiro, n, d) => (Number(inteiro) * Number(d) + Number(n)) + '/' + d);

  return {
    // Aceita fração imprópria, número misto ou decimal de mesmo valor. parametros: { target: '5/4' }
    mixedNumber(text, { target }) {
      const fim = juntarMisto(conclusao(text));
      const valores = [...fim.matchAll(numero)].map(([t]) => valor(t));
      return !negacao.test(fim) && valores.length > 0 && valores.every(v => igual(v, valor(target)));
    },
    // Exige escrita em forma de fração (a/b), qualquer equivalente. parametros: { target: '6/10' }
    fractionForm(text, { target }) {
      const fim = conclusao(text);
      const tokens = [...fim.matchAll(numero)].map(([t]) => t);
      return !negacao.test(fim) && tokens.length > 0 && tokens.some(t => t.includes('/')) &&
        tokens.every(t => igual(valor(t), valor(target)));
    },
    // Exige número misto (inteiro seguido de fração): "1 3/4", "1 e 3/4", "1 saco e 3/4". parametros: { target: '7/4' }
    mixedForm(text, { target }) {
      const fim = conclusao(text);
      const juntado = juntarMisto(fim);
      if (juntado === fim) return false;
      const valores = [...juntado.matchAll(numero)].map(([t]) => valor(t));
      return !negacao.test(fim) && valores.length > 0 && valores.every(v => igual(v, valor(target)));
    },
    // Exige exatamente a fração pedida (por exemplo a forma irredutível, ou a escrita numa escala dada).
    // Outras frações na conclusão só passam se forem equivalentes. parametros: { target: '2/5' }
    exactFraction(text, { target }) {
      const fim = conclusao(text);
      const tokens = [...fim.matchAll(numero)].map(([t]) => t.replace(/\s/g, ''));
      return !negacao.test(fim) && tokens.includes(target) && tokens.every(t => igual(valor(t), valor(target)));
    },
    // Porcentagem: "25%", "25 por cento" ou "25". parametros: { value: 25 }
    percentValue(text, { value }) {
      const fim = conclusao(text).replace(/\s*(?:%|por cento)/g, '');
      const valores = [...fim.matchAll(numero)].map(([t]) => valor(t));
      return !negacao.test(fim) && valores.length > 0 && valores.every(v => igual(v, value));
    },
    // Elaboração de problema: um único inteiro, múltiplo de `divisor`, entre min e max.
    multipleOf(text, { divisor, min = 1, max = 1000 }) {
      const inteiros = [...text.matchAll(numero)].map(([t]) => t);
      if (inteiros.length !== 1 || /[\/.,]/.test(inteiros[0])) return false;
      const n = Number(inteiros[0]);
      return n >= min && n <= max && n % divisor === 0;
    }
  };
})();

const novasAtividades = (() => {
  const tira = (label, parts, filled = 0) => [label, Array(parts).fill(1), filled];
  const escolha = (prompt, certa, erradas, hint, followup, extra = {}) => ({
    ...extra, prompt, hint, followup,
    choices: [{ text: certa, correct: true }, ...erradas.map(([text, hint]) => ({ text, hint }))]
  });
  const numerica = (prompt, target, hint, followup, extra = {}) => ({ ...extra, prompt, target: String(target), hint, followup });
  const comRegra = (prompt, rule, parameters, hint, followup, extra = {}) => ({ ...extra, prompt, rule, parameters, hint, followup });

  return [
    {
      id: 'aldeia-tinturas', region: 'Aldeia dos Curandeiros', npc: 'Uma curandeira da comunidade (sem nome no material do Lucas)',
      complemento: true, lacuna: 'Razão e partilha em partes desiguais (EF06MA15) não fazem parte da sequência dele; fica fora do recorte da pesquisa e só entra se ele quiser.',
      depoisDe: 'E08',
      title: 'As tinturas dos curandeiros', seal: 'Selo da Tintura',
      reward: 'O verde-folha sai sempre do mesmo tom. As rotas da floresta voltam a ser marcadas com uma cor só.',
      bncc: ['EF06MA15', 'EF06MA07'], ponte: ['EF07MA08', 'EF07MA09'],
      subconstruct: 'Razão (parte-parte e parte-todo); partilha em partes desiguais',
      representacao: 'Mistura de líquidos em conchas (discreto que vira contínuo); cor como retorno visual',
      mechanic: 'O jogador despeja conchas de tintura azul e amarela num caldeirão. A cor do líquido é calculada pela razão entre as conchas e comparada com a amostra pintada na parede. Dobrar a receita mantém a cor; acrescentar a mesma quantidade aos dois não mantém.',
      gancho: 'As marcas das rotas da floresta precisam do mesmo verde em todas as aldeias. Cada curandeiro misturava de um jeito.',
      misconcepcao: 'Confundir a razão entre as partes (2 para 3) com a fração do todo (2/5); raciocínio aditivo em situação proporcional (somar 1 concha a cada cor); decidir pela quantidade absoluta de azul.',
      conexao: 'Usa a equivalência dos encontros 6 e 9 do Lucas em contexto de mistura. É a ponte para razão e proporção do 7º ano e para a porcentagem das Colinas.',
      questions: [
        numerica('A receita do verde-folha leva 2 conchas de azul para 3 conchas de amarelo. Que fração da mistura é azul?', '2/5',
          'Quantas conchas formam a mistura inteira?',
          'Compare as conchas de azul com todas as conchas do caldeirão, e não só com as de amarelo.',
          { skill: 'EF06MA15', collection: { count: 5, label: 'Conchas no caldeirão' }, exemplos: { aceita: ['2/5', 'dois quintos', '0,4', '40%'], rejeita: ['2/3', '3/5', '2'] } }),
        escolha('Para fazer o dobro de tintura com a mesma cor, quantas conchas de cada você despeja?', '4 de azul e 6 de amarelo', [
          ['3 de azul e 4 de amarelo', 'Você acrescentou a mesma quantidade às duas cores. Compare a fração de azul antes e depois: continua igual?'],
          ['4 de azul e 3 de amarelo', 'O azul dobrou. O que precisa acontecer com o amarelo para a cor não mudar?'],
          ['2 de azul e 6 de amarelo', 'O amarelo dobrou. O que precisa acontecer com o azul para a cor não mudar?']
        ], 'Imagine dois caldeirões iguais, lado a lado, com a receita original. O que há neles ao todo?',
        'Calcule a fração de azul na sua mistura e compare com a da receita.',
        { skill: 'EF06MA15' }),
        escolha('Caldeirão A: 1 concha de azul para 2 de amarelo. Caldeirão B: 2 de azul para 5 de amarelo. Qual mistura é mais azulada?', 'A do caldeirão A', [
          ['A do caldeirão B, porque leva mais conchas de azul', 'B tem mais azul, mas também mais amarelo. Que fração de cada mistura é azul?'],
          ['As duas têm a mesma cor', 'Se você dobrar a receita de A, quantas conchas de amarelo ela leva? É o mesmo que B?'],
          ['Não dá para saber sem misturar', 'Que fração do caldeirão inteiro é azul em cada caso? Dá para comparar essas frações?']
        ], 'Dobre a receita do caldeirão A. Com o mesmo azul de B, qual dos dois leva mais amarelo?',
        'Escreva a fração de azul de cada caldeirão e compare.',
        { skill: 'EF06MA07' }),
        numerica('Uma tintura feita na razão de 2 conchas de azul para 3 de amarelo encheu um pote com 15 conchas. Quantas conchas eram de azul?', '6',
          'Quantas receitas de 5 conchas cabem no pote de 15?',
          'Cada receita leva 2 conchas de azul. Quantas receitas você contou?',
          { skill: 'EF06MA15', collection: { count: 15, label: 'Conchas no pote' }, exemplos: { aceita: ['6', '6 conchas', '3 x 2 = 6'], rejeita: ['2', '9', '10', '2/5'] } }),
        numerica('Dois curandeiros repartem 24 frascos de modo que um receba o dobro do outro. Quantos frascos recebe quem fica com a parte menor?', '8',
          'Se a parte menor é um grupo, quantos grupos iguais a ela formam a parte maior? E o total?',
          'Confira: a parte menor mais o dobro dela dá 24?',
          { skill: 'EF06MA15', collection: { count: 24, label: 'Frascos para repartir' }, exemplos: { aceita: ['8', '8 frascos'], rejeita: ['12', '16', '6'] } })
      ]
    },
    {
      id: 'forja-escala', region: 'Forja das Centelhas', npc: 'Borin, aprendiz da forja',
      complemento: true, lacuna: 'A sequência dele usa EF06MA08 só pela localização na reta, sem conversão decimal; o diagnóstico e o Livro de bordo do jogo 2D pedem decimais que nenhum encontro ensina.',
      depoisDe: 'E10',
      title: 'A régua de décimos', seal: 'Selo dos Décimos',
      reward: 'As duas réguas passam a contar a mesma história. Os ferreiros aceitam medidas escritas dos dois jeitos.',
      bncc: ['EF06MA08'], prerequisito: ['EF05MA05'],
      subconstruct: 'Medida; passagem entre representação fracionária e decimal',
      representacao: 'Régua (reta numérica) em décimos e centésimos sobre uma barra de 1 metro',
      mechanic: 'Sobre a bancada há uma barra de 1 metro e duas réguas deslizantes: uma em décimos e outra que, com a lente de Borin, abre cada décimo em 10 centésimos. O jogador alinha os zeros e leva o cursor de latão até a marca pedida.',
      gancho: 'Na história do aluno, "registros diferentes descreviam barras de mesmo comprimento". Uns ferreiros anotavam em frações, outros em decimais.',
      misconcepcao: 'Ler o decimal como número natural depois da vírgula ("0,35 é maior que 0,5 porque 35 é maior que 5"); achar que fração e decimal são números de tipos diferentes; escrever 1/4 como 0,4 ou 1,4.',
      conexao: 'Estende os itens de fração para decimal do Livro de bordo, do aluno, com o caminho de volta (decimal para fração) e a comparação de decimais. Parte da régua de partes iguais do encontro 10 do Lucas (o metro não muda, muda a partição). Prepara a porcentagem das Colinas.',
      questions: [
        numerica('Borin marcou 3/10 da barra. Escreva essa medida em forma decimal.', '0,3',
          'A régua de décimos reparte o metro em quantas partes? Em qual marca o cursor para?',
          'Leia a marca em voz alta: quantos décimos? Como se escreve isso com vírgula?',
          { skill: 'EF06MA08', decimal: true, rows: [tira('Barra de 1 metro em décimos', 10, 3)], exemplos: { aceita: ['0,3', '0.3', '0,30'], rejeita: ['3/10', '3,10', '0,03', '3'] } }),
        numerica('Um registro antigo diz 1/4 da barra. Na régua de centésimos, que número decimal marca esse ponto?', '0,25',
          'Quantos centésimos tem a barra inteira? Como repartir essa quantidade em 4 partes iguais?',
          'Leve o cursor até 1/4 da barra e conte os centésimos desde o zero.',
          { skill: 'EF06MA08', decimal: true, rows: [tira('Barra de 1 metro em quartos', 4, 1)], exemplos: { aceita: ['0,25', '0.25'], rejeita: ['0,4', '1,4', '0,14', '25'] } }),
        comRegra('Outro registro diz 0,6 da barra. Escreva essa mesma medida como fração.', 'fractionForm', { target: '6/10' },
          'Em que marca da régua de décimos o cursor para? Quantos décimos são?',
          'Diga o número em voz alta, em décimos, e escreva o que você ouviu como fração.',
          { skill: 'EF06MA08', rows: [tira('Barra de 1 metro em décimos', 10, 6)], exemplos: { aceita: ['6/10', '3/5', '60/100', 'seis décimos'], rejeita: ['0,6', '6', '1/6', '6/100'] } }),
        escolha('Há duas barras na bancada: uma mede 0,5 metro e a outra 0,35 metro. Qual é a mais comprida?', 'A de 0,5 metro', [
          ['A de 0,35 metro, porque 35 é maior que 5', 'Quantos centésimos há em 0,5? Escreva os dois números com duas casas depois da vírgula.'],
          ['A de 0,35 metro, porque tem mais algarismos', 'Ter mais algarismos depois da vírgula deixa a medida maior? Compare 0,5 e 0,50 na régua.'],
          ['As duas têm o mesmo comprimento', 'Leve o cursor a cada uma das marcas. Ele para no mesmo ponto?']
        ], 'Em que marca de décimos fica cada barra? Qual delas passa da metade do metro?',
        'Escreva as duas medidas em centésimos e compare.',
        { skill: 'EF06MA08' }),
        numerica('Para reabrir a passagem, os ferreiros pedem uma barra de 3/4 de metro. Que marca decimal Borin procura na régua?', '0,75',
          'Você já sabe que marca corresponde a 1/4. Quantos quartos a barra pedida tem?',
          'Ande três vezes o passo de 1/4 a partir do zero e leia a marca.',
          { skill: 'EF06MA08', decimal: true, rows: [tira('Barra de 1 metro em quartos', 4, 3)], exemplos: { aceita: ['0,75', '0.75', '0,750'], rejeita: ['3/4', '0,34', '3,4', '75'] } })
      ]
    },
    {
      id: 'colinas-painel', region: 'Colinas das Travessias', npc: 'Cael, observador das travessias',
      complemento: true, lacuna: 'O item 05 do diagnóstico dele pede 25% de 20 pães, mas nenhum dos 20 encontros trabalha porcentagem (EF06MA13).',
      depoisDe: 'E15',
      title: 'O painel de sinais', seal: 'Selo do Painel',
      reward: 'O painel sobe na torre com as cores na medida combinada. As outras torres respondem ao sinal.',
      bncc: ['EF06MA13', 'EF06MA08'], prerequisito: ['EF05MA06'],
      subconstruct: 'Parte-todo com denominador 100 (porcentagem); ligação fração, decimal e porcentagem',
      representacao: 'Área (painel quadriculado de 20 quadros; malha de 100 na lente da torre)',
      mechanic: 'O painel de sinais está preso num cavalete, dividido em 20 quadros iguais (não é a bandeira do posto do encontro 15). O jogador pinta os quadros com o pincel. Pela lente da torre, cada quadro aparece dividido em 5, formando uma malha de 100 quadradinhos.',
      gancho: 'O código das torres pede cores em porcentagens. Cael recebeu o painel em quadros e só sabe contar quadros.',
      misconcepcao: 'Tratar a porcentagem como quantidade absoluta ("50% são 50 quadros"); não ligar 25%, 1/4 e 0,25; escrever 10% como 0,10 sem saber que vale 0,1.',
      conexao: 'Retoma o item de 25% do diagnóstico do Lucas e a malha da bandeira do encontro 15. Fecha o trio fração, decimal e porcentagem aberto na régua de décimos.',
      questions: [
        numerica('O painel tem 20 quadros iguais. O código pede 50% em dourado. Quantos quadros você pinta de dourado?', '10',
          'Se todos os quadros são 100%, que parte do painel é 50%?',
          'Confira se a parte pintada e a parte sem pintar têm o mesmo número de quadros.',
          { skill: 'EF06MA13', collection: { count: 20, label: 'Quadros do painel' }, exemplos: { aceita: ['10', '10 quadros'], rejeita: ['50', '5', '1/2'] } }),
        numerica('O código pede 75% do painel de 20 quadros com alguma cor. Quantos quadros ficam coloridos?', '15',
          'Quantos quadros são 25% do painel? Quantas vezes 25% cabe em 75%?',
          'Confira se os quadros sem cor são a quarta parte do painel.',
          { skill: 'EF06MA13', collection: { count: 20, label: 'Quadros do painel' }, exemplos: { aceita: ['15', '15 quadros', '5 x 3 = 15'], rejeita: ['75', '5', '3/4'] } }),
        escolha('Que fração do painel corresponde a 75%?', '3/4', [
          ['7/5', 'Essa fração é maior ou menor que o painel inteiro? E 75%?'],
          ['1/75', 'Uma parte entre 75 partes iguais seria um pedaço grande ou pequeno do painel?'],
          ['75/10', 'Porcentagem compara com quantas partes iguais do inteiro?']
        ], 'Olhe pela lente: de 100 quadradinhos, quantos estão coloridos? Dá para agrupar em partes maiores e iguais?',
        'Agrupe os 100 quadradinhos de 25 em 25. Quantos grupos estão coloridos?',
        { skill: 'EF06MA13' }),
        numerica('10% do painel será azul. Escreva 10% como número decimal.', '0,1',
          '10% são 10 de cada 100 quadradinhos. Que parte do inteiro é isso na régua de décimos de Borin?',
          'Dez centésimos formam quantos décimos?',
          { skill: 'EF06MA08', decimal: true, exemplos: { aceita: ['0,1', '0,10', '0.1'], rejeita: ['10', '1,0', '0,01', '1/10'] } }),
        comRegra('5 dos 20 quadros ficaram brancos. Que porcentagem do painel é branca?', 'percentValue', { value: 25 },
          'Que fração do painel são 5 quadros em 20?',
          'Pela lente, cada quadro vale 5 quadradinhos de 100. Quantos quadradinhos brancos você conta?',
          { skill: 'EF06MA13', collection: { count: 20, label: 'Quadros do painel' }, exemplos: { aceita: ['25%', '25 por cento', '25'], rejeita: ['5%', '5', '20%', '4'] } })
      ]
    }
  ];
})();

// Integração: as regras novas entram no mesmo dicionário usado por reviewTutorAnswer.
if (typeof tutorRules !== 'undefined') Object.assign(tutorRules, novasRegras);
if (typeof module !== 'undefined') module.exports = { novasAtividades, novasRegras };
