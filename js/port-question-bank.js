const portEncounterSources = [
  {
    title: 'O livro de bordo',
    seal: 'Selo da Cartógrafa',
    reward: 'Aldren marca o abrigo no mapa. Os mensageiros já sabem onde parar se o vento mudar.',
    questions: [
      {
        prompt: 'No livro de bordo, qual faixa mostra exatamente 1/4 em dourado?',
        rule: 'stripeA',
        rows: [['Faixa A', [1,1,1,1], 1], ['Faixa B', [2,1,1,1], 1]],
        hint: 'O que precisa ser igual entre os trechos para você poder chamá-los de quartos?',
        followup: 'Compare os limites dos trechos nas duas faixas. Qual delas mantém a mesma largura em cada divisão?'
      },
      {
        prompt: 'Você já percorreu 3/4 do trajeto até o abrigo. Que parte do caminho inteiro falta?',
        rows: [['Caminho até o abrigo', [1,1,1,1], 3]],
        target: '1/4', hint: 'Quantos trechos iguais formam o caminho inteiro? Quais ainda não foram percorridos?',
        followup: 'Confira se o trecho percorrido e o trecho que falta juntos completam um inteiro.'
      },
      {
        prompt: 'Dois sacos do mesmo tamanho estão cheios até 2/3 e 3/4. Qual deles tem mais grãos?',
        rule: 'largerBag',
        rows: [['Saco com 2/3', [1,1,1], 2], ['Saco com 3/4', [1,1,1,1], 3]],
        hint: 'Como dividir os dois sacos em partes iguais que funcionem tanto para terços quanto para quartos?',
        followup: 'Liste os primeiros múltiplos de 3 e de 4. Qual é o menor número que aparece nas duas listas?'
      },
      {
        prompt: 'Para amarrar uma carga, Aldren usou 1/2 metro de corda e depois mais 1/3 metro. Quanto usou ao todo?',
        rows: [fractionRow('Primeiro pedaço de corda', 2, 1), fractionRow('Segundo pedaço de corda', 3, 1)],
        target: '5/6', hint: 'Qual tamanho de pedaço poderia servir para medir tanto a metade quanto o terço de um metro?',
        followup: 'Antes de somar os pedaços, confira se todos têm a mesma medida e se o total fica entre meio metro e um metro.'
      },
      {
        prompt: 'Você separou 25% dos 20 pães para os viajantes que chegariam depois. Quantos pães você guardou?',
        collection: { count: 20, label: 'Pães disponíveis' },
        target: '5', rejectUnit: /\b5\s+(?:viajantes|pessoas)\b/, hint: 'Se todos os pães correspondem a 100%, em quantos grupos iguais você poderia dividi-los para separar 25%?',
        followup: 'Verifique se a quantidade que você encontrou, repetida quatro vezes, completa os vinte pães.'
      }
    ]
  },
  {
    title: 'Bandeiras para o cais',
    seal: 'Selo das Bandeiras',
    reward: 'A mercadora pendura a bandeira mais longa na torre. Os barcos já conseguem avistar o cais.',
    questions: [
      {
        prompt: 'Duas faixas medem 8 e 12 palmos. A mercadora cortou ambas ao meio. Uma dessas metades é mais comprida?',
        rule: 'longerRibbon',
        rows: [['Faixa de 8 palmos', [1,1], 1, 200 / 3], ['Faixa de 12 palmos', [1,1], 1]],
        hint: 'Quanto mede metade de cada faixa? Por que comparar apenas a palavra metade não basta?',
        followup: 'Coloque as duas metades lado a lado e considere o comprimento de cada inteiro.'
      },
      {
        prompt: 'Uma fita de 8 palmos foi cortada em um trecho de 3 e outro de 5. O trecho dourado de 3 é metade da fita?',
        rule: 'unequalRibbon',
        rows: [['Fita de 8 palmos', [3,5], 1]],
        hint: 'Se você duplicar o trecho de 3 palmos, ele completa a fita? O que isso indica?',
        followup: 'Compare as medidas dos dois trechos. O que teria de acontecer para ambos serem metades?'
      },
      {
        prompt: 'Duas regiões da mesma bandeira têm formas diferentes. Em uma malha de 12 quadrados, cada região ocupa 6. O que podemos concluir?',
        rule: 'sameArea',
        areaRows: [3,3,0],
        hint: 'Como o número de quadrados ajuda a comparar as duas regiões mesmo que seus formatos sejam diferentes?',
        followup: 'Compare a contagem de cada cor com o total de quadrados da bandeira.'
      },
      {
        prompt: 'Uma faixa maior foi feita com duas fitas iguais, costuradas ponta a ponta. Se a faixa maior é o inteiro, que fração dela é uma fita?',
        rows: [fractionRow('Faixa feita de duas fitas', 2, 1)],
        target: '1/2', hint: 'Que objeto o enunciado chama de inteiro? Em quantas peças iguais ele pode ser separado?',
        followup: 'Confira se a fração que escreveu, repetida uma vez para cada fita, reconstrói toda a faixa.'
      }
    ]
  },
  {
    title: 'A fornada dos viajantes',
    seal: 'Selo da Fornada',
    reward: 'Os viajantes recebem suas porções e levam ao abrigo a notícia de que a rota voltou a funcionar.'
  },
  {
    title: 'A oficina da partilha',
    seal: 'Selo da Oficina',
    reward: 'Mira anota no caderno como você conferiu as partilhas. A oficina já pode usar esses registros nas próximas viagens.'

  }
];


const portSkills = {
  EF06MA07: 'Frações, partilha e equivalência',
  EF06MA08: 'Frações e números decimais',
  EF06MA09: 'Fração de uma quantidade',
  EF06MA10: 'Adição e subtração de frações',
  EF06MA13: 'Porcentagens e proporcionalidade'
};

function choiceItem(prompt, answer, wrong, hint, followup, visual = {}) {
  return { ...visual, prompt, hint, followup, choices: [
    { text: String(answer), correct: true },
    ...wrong.map(([text, hint]) => ({ text: String(text), hint }))
  ] };
}

function numericItem(prompt, target, hint, followup, options = {}) {
  return { ...options, prompt, target: String(target), hint, followup };
}

function variants(values, create) {
  return values.map(create);
}

function fractionText(top, bottom) { return top + '/' + bottom; }

function fractionRow(label, parts, filled = 0) {
  return [label, Array(parts).fill(1), filled];
}

const flagAreas = {
  12: [3, 3, 0],
  16: [3, 3, 2, 0],
  20: [3, 3, 3, 1, 0],
  24: [4, 3, 3, 2, 0, 0]
};

const archive = portEncounterSources[0].questions;
const ribbons = portEncounterSources[1].questions;

const portQuestionGroups = [
  [
    ['EF06MA07', [archive[0], archive[2], ...variants([[2,3,4],[3,4,2],[2,5,3],[3,8,2]], ([n,d,k]) =>
      choiceItem('Aldren encontrou ' + fractionText(n,d) + ' da rota marcada. Qual registro representa o mesmo trecho?',
        fractionText(n*k,d*k), [
          [fractionText(n*k,d), 'Se aumentar as partes percorridas e conservar o inteiro, a posição no mapa fica igual?'],
          [fractionText(n,d*k), 'Com pedaços menores, manter a mesma quantidade de pedaços conserva a medida?'],
          [fractionText(n+k,d+k), 'Você consegue conferir os dois registros sobre a mesma tira?']
        ], 'Como você dividiria cada parte em pedaços menores sem mudar o trecho total?',
        'Represente os dois registros sobre tiras iguais e compare os pontos de chegada.',
        { rows: [fractionRow('Trecho marcado da rota', d, n)] }))]],
    ['EF06MA08', variants([[1,4,'0,25'],[3,5,'0,6'],[7,10,'0,7'],[3,8,'0,375']], ([n,d,value]) =>
      numericItem('No caderno de bordo, a parte da rota percorrida é ' + fractionText(n,d) + '. Escreva a mesma quantidade em forma decimal.', value,
        'Se o inteiro mede uma unidade, como você repartiria essa unidade para interpretar a fração?',
        'Tente dividir o numerador pelo denominador. Onde ficaria o decimal entre zero e um?',
        { decimal: true, rows: [fractionRow('Trecho percorrido de uma unidade', d, n)] }))],
    ['EF06MA09', variants([[21,2,7],[30,3,5],[28,3,7],[24,3,8]], ([total,n,d]) =>
      choiceItem('O depósito tem ' + total + ' lanternas. O arquivo reservou ' + fractionText(n,d) + ' delas para o farol. Quantas lanternas foram reservadas?',
        total*n/d, [
          [total/d, 'Esse número conta quantos grupos dos que o registro pediu?'],
          [total-total*n/d, 'Você contou as lanternas que foram reservadas ou as que ficaram no depósito?'],
          [total, 'Seu cálculo representa a reserva ou o estoque inteiro?']
        ], 'Em quantos grupos iguais o denominador manda organizar as lanternas?',
        'Depois de achar o tamanho de um grupo, quantos grupos o numerador pede?',
        { collection: { count: total, label: 'Lanternas no depósito' } }))],
    ['EF06MA10', [archive[1], archive[3], ...variants([[1,4,1,3,1],[2,3,1,6,-1],[2,5,1,10,1]], ([a,b,c,d,sign]) =>
      numericItem(sign===1
        ? 'Aldren usou ' + fractionText(a,b) + ' de metro de corda e depois ' + fractionText(c,d) + ' de metro. Quanto usou ao todo?'
        : 'Aldren tinha ' + fractionText(a,b) + ' de metro de corda e cortou ' + fractionText(c,d) + ' de metro. Quanto restou?',
        fractionText(a*d+sign*c*b,b*d),
        'Como você pode representar as duas medidas em pedaços do mesmo tamanho?',
        'Marque as duas quantidades na mesma escala antes de reunir ou retirar os pedaços.',
        { rows: [
          fractionRow(sign===1 ? 'Primeira medida' : 'Corda disponível', b, a),
          fractionRow(sign===1 ? 'Medida acrescentada' : 'Corda cortada', d, c)
        ] }))]],
    ['EF06MA13', [archive[4], ...variants([[36,25,'quatro'],[18,50,'dois'],[70,10,'dez']], ([total,n,groups]) =>
      numericItem('No cais havia ' + total + ' cestos. ' + n + '% seguiram no primeiro barco. Quantos cestos foram nesse barco?', total*n/100,
        'Imagine dividir os 100% em ' + groups + ' grupos iguais. O que cada grupo representa?',
        'Confira se repetir a sua parte recompõe o total de cestos.',
        { collection: { count: total, label: 'Cestos no cais' } }))]]
  ],
  [
    ['EF06MA07', variants([[8,12],[10,16],[12,18],[14,20]], ([short,long]) =>
      choiceItem('Inês cortou duas faixas, de ' + short + ' e ' + long + ' palmos, ao meio. Qual frase descreve as duas metades?',
        'A metade da faixa de ' + long + ' palmos é mais comprida.', [
          ['As duas metades medem o mesmo.', 'Se os inteiros têm comprimentos diferentes, será que metade de cada um tem sempre a mesma medida?'],
          ['A metade da faixa de ' + short + ' palmos é mais comprida.', 'Experimente dobrar cada faixa no meio. Qual delas ocupa mais espaço dobrada?'],
          ['É preciso conhecer a cor das duas faixas.', 'Que informação do problema mede o comprimento sem depender da cor?']
        ], ribbons[0].hint, ribbons[0].followup, { rows: [['Faixa de '+short+' palmos',[1,1],1,100*short/long],['Faixa de '+long+' palmos',[1,1],1]] }))],
    ['EF06MA07', [ribbons[1], ...variants([[10,4],[12,5],[14,6]], ([size,part]) =>
      numericItem('Uma fita de ' + size + ' palmos foi cortada em pedaços de ' + part + ' e ' + (size-part) + ' palmos. Que fração da fita inteira mede o pedaço de ' + part + ' palmos?',
        fractionText(part,size), 'Qual é o comprimento inteiro? Escreva o pedaço em relação a ele, usando o mesmo palmo.',
        'A fita poderia ser dividida em segmentos de um palmo. Quantos seriam selecionados e quantos existiriam ao todo?',
        { rows: [['Fita inteira',[part,size-part],1]] }))]],
    ['EF06MA07', variants([12,16,20,24], total =>
      choiceItem('Em uma bandeira de ' + total + ' quadradinhos iguais, a área azul e a dourada têm formatos diferentes. Cada cor cobre ' + total/2 + ' quadradinhos. O que podemos afirmar?',
        'Cada cor ocupa metade da bandeira.', [
          ['A cor com contorno mais comprido ocupa mais.', 'O contorno mede o mesmo que a quantidade de quadradinhos cobertos?'],
          ['As áreas têm tamanhos diferentes porque as formas são diferentes.', 'Conte as unidades de área de cada cor. A forma altera essa contagem?'],
          ['Cada cor ocupa a bandeira inteira.', 'Compare os quadradinhos de uma única cor com o total da bandeira.']
        ], ribbons[2].hint, ribbons[2].followup, { areaRows: flagAreas[total] }))],
    ['EF06MA07', [ribbons[3], ...variants([[3,1],[4,1],[5,2]], ([pieces,taken]) =>
      numericItem('Inês costurou ' + pieces + ' fitas iguais ponta a ponta. Tomando a faixa toda como inteiro, que fração corresponde a ' + taken + (taken===1?' fita?':' fitas?'),
        fractionText(taken,pieces), 'Quais partes iguais compõem o inteiro neste registro?',
        'Conte o total das peças da faixa e depois as que o enunciado pede.',
        { rows: [fractionRow('Faixa completa', pieces, taken)] }))]]
  ],
  [
    ['EF06MA07', variants([[2,3],[3,7],[4,5],[5,6]], ([loaves,people]) =>
      choiceItem('Tomé tem ' + loaves + ' pães iguais para ' + people + ' viajantes. Qual plano reparte todos os pães igualmente e sem sobras?',
        'Cortar cada pão em ' + people + ' partes iguais e dar a cada viajante um pedaço de cada pão.', [
          ['Cortar cada pão em ' + people + ' partes iguais e dar um único pedaço a cada viajante.', 'Os cortes funcionam. Depois de distribuir só um pedaço a cada pessoa, quantos pães ainda faltam repartir?'],
          ['Dar um pão inteiro ao primeiro viajante e dividir os outros entre as demais pessoas.', 'Quem ficou com um pão inteiro recebe a mesma quantidade que quem divide os pães restantes?'],
          ['Cortar cada pão em ' + (people+1) + ' partes iguais e dar a cada viajante um pedaço de cada pão.', 'Se há mais pedaços do que viajantes em cada pão, o que acontece depois que cada um pega o seu?']
        ], 'Faça de conta que você vai repartir apenas um pão. Quantas partes iguais precisa cortar para que todos peguem um pedaço?',
        'Repita o mesmo corte em cada pão. Confira se todos recebem a mesma quantidade e se algum pedaço sobra.', {
          bread: { count: loaves },
          feedback: 'Cada viajante recebe ' + fractionText(1,people) + ' de cada pão. Juntando os ' + loaves +
            ' pedaços, a porção é ' + fractionText(loaves,people) + ' de um pão, ou ' +
            fractionText(loaves,loaves*people) + ' da fornada inteira.'
        }))],
    ['EF06MA07', variants([[2,3],[3,5],[5,8],[3,4]], ([n,d]) =>
      choiceItem('Um pão inteiro foi dividido em ' + d + ' pedaços iguais. O viajante recebeu ' + n + '. Como registrar a porção em relação a um pão?',
        fractionText(n,d), [
          [fractionText(d,n), 'Qual número deve indicar em quantas partes o pão inteiro foi dividido?'],
          [fractionText(d-n,d), 'Você está contando os pedaços que o viajante recebeu ou os que ficaram?'],
          [fractionText(n,d+n), 'O inteiro já inclui os pedaços da porção. Precisa somá-los novamente?']
        ], 'Em quantas partes iguais o pão inteiro foi cortado?',
        'Compare o número de partes recebidas com o total de partes do pão.',
        { rows: [['Um pão inteiro',Array(d).fill(1),n]] }))],
    ['EF06MA07', variants([[3,4],[5,6],[4,7],[6,8]], ([loaves,people]) =>
      choiceItem('Há ' + loaves + ' pães para ' + people + ' viajantes. Cada pão é cortado em ' + people + ' pedaços iguais. Quantos pedaços cada pessoa recebe se usarmos todos os pães?',
        loaves + ' pedaços', [
          ['1 pedaço', 'Um pedaço vem do primeiro pão. Quantos pães ainda vão ser distribuídos?'],
          [(loaves*people) + ' pedaços', 'Esse número indica o total de pedaços ou a porção de uma pessoa?'],
          [(loaves-1) + ' pedaços', 'Conte uma rodada de distribuição por pão. Você incluiu todas as rodadas?']
        ], 'Se você distribuir um pão inteiro já cortado, quantos pedaços cada viajante recebe nessa rodada?',
        'Repita a distribuição com os outros pães e conte os pedaços que cada pessoa juntou.',
        { bread: { count: loaves, parts: people } }))],
    ['EF06MA10', variants([[1,4,1,2],[1,3,1,6],[1,8,1,2],[2,5,1,10]], ([a,b,c,d]) => {
      const answer = fractionText(a*d+b*c,b*d);
      return choiceItem('Um viajante recebeu ' + fractionText(a,b) + ' de pão e depois mais ' + fractionText(c,d) + ' de pão. Que fração de um pão ele recebeu ao todo?',
        answer, [
          [fractionText(a+c,b+d), 'Quartos, terços e outras partes têm o mesmo tamanho? O que acontece se você somar só os números?'],
          [fractionText(a,b), 'Onde ficou a segunda porção no seu registro do total?'],
          [fractionText(c,d), 'Como juntar a primeira porção com a que chegou depois?']
        ], 'Como você transformaria as duas porções em partes do mesmo tamanho?',
        'Use o mesmo pão de referência e só depois junte os pedaços equivalentes.',
        { rows: [fractionRow('Primeira porção', b, a), fractionRow('Segunda porção', d, c)] });
    })]
  ],
  [
    ['EF06MA07', variants([[3,1],[4,3],[5,2],[6,5]], ([parts, colored]) =>
      choiceItem('Mira coloriu de dourado alguns pedaços da placa. Qual fração da placa está dourada?',
        fractionText(colored, parts), [
          [fractionText(parts - colored, parts), 'Essa fração conta os pedaços dourados ou os azuis?'],
          [fractionText(parts, colored), 'Qual número deve indicar todas as partes iguais da placa?'],
          [fractionText(colored, parts + 1), 'Confira quantos pedaços cabem na placa inteira.']
        ], 'Conte todos os pedaços iguais da placa e depois conte só os dourados.',
        'Qual contagem indica o total? Qual indica a parte destacada?',
        { rows: [fractionRow('Placa da oficina', parts, colored)] }))],
    ['EF06MA07', variants([[3,5],[2,7],[4,9],[5,8]], ([n,d]) =>
      choiceItem('Cada pão da fornada foi cortado em ' + d + ' pedaços iguais. Uma pessoa recebeu ' + n + ' pedaços. Qual fração de um pão ela recebeu?',
        fractionText(n,d), [
          [fractionText(n,2*d), 'Se você contar os pedaços de dois pães, qual passa a ser o inteiro?'],
          [fractionText(d,n), 'Qual número deve contar os pedaços que cabem em um pão?'],
          [fractionText(d-n,d), 'Sua resposta descreve o que foi recebido ou o que ficou no pão?']
        ], 'Use um pão como inteiro. Quantos pedaços iguais o formam?',
        'Conte quantos desses pedaços a pessoa recebeu.',
        { rows: [fractionRow('Partes recebidas de um pão', d, n)] }))],
    ['EF06MA07', variants([[4,2],[6,3],[8,4],[10,5]], ([parts, colored]) =>
      numericItem('Duas placas têm o mesmo tamanho. Que fração da placa A está dourada? Use as divisões da placa B para conferir.',
        '1/2', 'As marcas da placa B dividem o inteiro em quantas partes iguais?',
        'Se você alinhar as duas placas, quantas partes da placa B a região dourada da placa A cobre?',
        { rows: [fractionRow('Placa A', parts, colored), fractionRow('Placa B', 2)] }))],
    ['EF06MA07', variants([[2,3],[3,4],[3,5],[4,6]], ([plates, people]) =>
      choiceItem('Na oficina há ' + plates + ' placas do mesmo tamanho para ' + people +
        ' kits. Cada placa tem marcas que a dividem em ' + people + ' peças iguais. Qual plano usa todas as peças e deixa os kits iguais?',
        plates + ' peças em cada kit', [
          [(plates - 1) + ' peças em cada kit', 'Confira se todas as peças saem da bancada.'],
          [(plates + 1) + ' peças em cada kit', 'Depois de encher todos os kits, haveria peças suficientes?'],
          [plates + ' peças em cada kit, com uma peça extra no primeiro', 'O primeiro kit teria a mesma quantidade de peças que os outros?']
        ], 'Separe uma peça de cada placa para o primeiro kit. Dá para repetir o mesmo para todos?',
        'Conte todas as peças. Distribua uma por vez entre os kits até usar todas.',
        { rows: Array.from({length: plates}, (_, index) => fractionRow('Placa ' + (index + 1), people)) }))]
  ]
];

const encounters = portEncounterSources.map(({title,seal,reward}, encounter) => ({
  title, seal, reward,
  portrait: ['aldren','ines','tome','mira'][encounter],
  groups: portQuestionGroups[encounter].map(([skill, questions], objective) =>
    questions.map((question, variant) => ({
      ...question, skill, id: (encounter === 3 ? 'oficina-v2-' : '') + (objective + 1) + '-' + (variant + 1)
    }))
  )
}));

function makeEncounterRound(index) {
  return encounters[index].groups.map(group => group[Math.floor(Math.random() * group.length)]);
}
