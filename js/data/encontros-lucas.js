// Os 20 encontros de O Reino Fragmentado, do Lucas Ribeiro dos Santos, no formato de dados do jogo 3D.
// ARQUIVO GERADO por um script que copia os textos dos arquivos do Lucas (material-lucas/). Não edite à mão.
// fonte: 'verbatim'        = enunciado copiado sem alteração do arquivo indicado em 'origem';
//        'verbatim-modelo' = modelo de ficha do Lucas com as lacunas preenchidas por uma opção que a própria ficha oferece;
//        'adaptado'        = enunciado redigido para o jogo a partir da missão descrita por ele (números e contexto são dele).
// Dicas (hint, followup e hint das alternativas), mecanica3d e exemplos são sempre adaptação para o jogo.
// Itens com diagnostico: true não recebem devolutiva. gabaritoCalculado: true = resposta calculada, não fornecida por ele.
// Encontros 19 e 20: sem questões (itens ainda não fechados por ele).
// Script clássico: define os globais encontrosLucas, insigniasLucas, coracaoLucas e registroPesquisa.
// Usa as regras de js/data/novas-atividades.js (mixedNumber, mixedForm, exactFraction). Teste: node tools/testar-novas-atividades.js

const encontrosLucas = [
 {
  "n": 1,
  "id": "E01",
  "titulo": "A convocação dos Guardiões",
  "focoLucas": "Prólogo e diagnóstico: distinguir partes iguais, identificar o inteiro, representar 1/2 e 1/4.",
  "registroLucas": "RECOLHER: Ficha diagnóstica individual antes de explicações e uma pergunta ao Arquivo dos Guardiões.",
  "mediacaoLucas": "Psicofísica/cultural: unidade, equipartição e referências prévias; fala inicial sem instrução.",
  "bncc": [
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA07, em caráter diagnóstico.",
  "narrativa": {
   "abertura": "Na sala de mapas do Castelo da Aurora, Aldren estende sobre a mesa um desenho de Numerária. Há regiões coloridas, trechos apagados e marcas feitas por viajantes que nem sempre concordam entre si. Lia reconhece a letra de sua mãe numa anotação antiga. Nara aponta uma trilha que já não pode ser usada; Borin localiza a estrada por onde sua comunidade enviava ferramentas; Cael observa uma travessia interrompida. Mira desenha ao lado do mapa o contorno do Coração: cinco pontas azuis dispersas, uma ponta preservada no castelo e o espaço vazio do núcleo levado por Selena.",
   "continuacao": "Aldren pede que todos observem o mapa antes de decidir para onde seguir. Uma linha pode mostrar distância, posição ou apenas uma rota lembrada de memória. Se o grupo tomar por certo o que ainda precisa ser conferido, enviará pessoas por caminhos inseguros. Os Guardiões começam registrando o que já sabem e uma pergunta que gostariam de responder. A primeira pista aponta para o porto, onde as provisões destinadas aos viajantes estão descritas de maneiras diferentes.",
   "desfecho": "O grupo parte com o mapa ainda incompleto. A pergunta registrada por cada Guardião fica no Arquivo da Jornada para ser retomada mais adiante.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "porto",
  "local": "Mesa de mapas de Aldren, no Arquivo do Cais. A narrativa situa a convocação na sala de mapas do Castelo da Aurora; a ficha diagnóstica traz \"Capítulo 1 · Porto dos Ventos\" e a Cena 14 mostra o convite no porto (divergência registrada em docs/MATERIAL_LUCAS.md)",
  "guardiao": "Aldren",
  "metodo": "Diagnóstico individual sem devolutiva",
  "jogoExistente": {
   "source": "port",
   "index": 0
  },
  "mecanica3d": "Mesa de mapas com o mapa de vazios. O jogador escolhe o Guardião que representará (seis cartas) e responde ao Registro de partida numa folha de pergaminho: pintar faixa, arrastar um marcador sobre o traço Porto-Abrigo, comparar dois sacos. Nenhuma resposta recebe certo ou errado; Aldren só agradece e guarda a folha no Arquivo da Jornada.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "Ficha diagnóstica individual",
   "janelaRA": null
  },
  "diagnostico": true,
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "As faixas A e B têm o mesmo tamanho. Em qual delas a parte pintada representa 1/4 da faixa inteira? Circule A ou B.",
    "hint": null,
    "followup": null,
    "choices": [
     {
      "text": "A",
      "correct": true
     },
     {
      "text": "B",
      "hint": null
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA07",
    "rows": [
     [
      "A",
      [
       1,
       1,
       1,
       1
      ],
      1
     ],
     [
      "B",
      [
       0.7,
       1.35,
       1.6,
       1.1
      ],
      1
     ]
    ],
    "gabaritoCalculado": true
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Por que a outra faixa não representa 1/4?",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA07"
   },
   {
    "interacao": "reta",
    "prompt": "O traço representa o caminho inteiro do Porto ao Abrigo. Divida-o em 4 partes iguais e marque o ponto que está a 3/4 do Porto.",
    "linha": {
     "de": 0,
     "ate": 1,
     "rotulos": [
      "Porto · 0",
      "1 · Abrigo"
     ],
     "alvo": "3/4",
     "tolerancia": 0.04,
     "jogadorDivide": true
    },
    "hint": null,
    "followup": null,
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA07",
    "gabaritoCalculado": true
   },
   {
    "interacao": "digitar",
    "prompt": "Qual parte do caminho falta do ponto marcado até o Abrigo?",
    "target": "1/4",
    "hint": null,
    "followup": null,
    "exemplos": {
     "aceita": [
      "1/4",
      "um quarto",
      "2/8"
     ],
     "rejeita": [
      "3/4",
      "4"
     ]
    },
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA07",
    "gabaritoCalculado": true
   },
   {
    "interacao": "escolha",
    "prompt": "Dois sacos do mesmo tamanho têm quantidades diferentes de grãos: Saco A: 2/3 cheio Saco B: 3/4 cheio Qual saco tem mais grãos? Circule A ou B.",
    "hint": null,
    "followup": null,
    "choices": [
     {
      "text": "B",
      "correct": true
     },
     {
      "text": "A",
      "hint": null
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA07",
    "gabaritoCalculado": true,
    "complemento": "Compare com um desenho, com frações equivalentes ou com cálculos."
   },
   {
    "interacao": "digitar",
    "prompt": "Os Guardiões usam 1/2 metro de corda em uma tarefa e 1/3 metro em outra tarefa. Quantos metros de corda usam ao todo?",
    "target": "5/6",
    "hint": null,
    "followup": null,
    "exemplos": {
     "aceita": [
      "5/6",
      "10/12",
      "1/2 + 1/3 = 3/6 + 2/6 = 5/6"
     ],
     "rejeita": [
      "2/5",
      "2/6",
      "1"
     ]
    },
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA10",
    "gabaritoCalculado": true
   },
   {
    "interacao": "escolha",
    "prompt": "Um registro antigo diz que o total é 2/5 metro.",
    "hint": null,
    "followup": null,
    "choices": [
     {
      "text": "INCORRETO",
      "correct": true
     },
     {
      "text": "CORRETO",
      "hint": null
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA10",
    "gabaritoCalculado": true
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Explique sua escolha:",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Há 20 pães no Porto dos Ventos. Lia reserva 25% deles para os viajantes que chegarão depois. Quantos pães ela reserva?",
    "target": "5",
    "hint": null,
    "followup": null,
    "exemplos": {
     "aceita": [
      "5",
      "5 pães"
     ],
     "rejeita": [
      "25",
      "4",
      "1/4"
     ]
    },
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA13",
    "gabaritoCalculado": true
   },
   {
    "interacao": "digitar",
    "prompt": "Que fração dos 20 pães corresponde à reserva?",
    "target": "1/4",
    "hint": null,
    "followup": null,
    "exemplos": {
     "aceita": [
      "1/4",
      "5/20",
      "25/100"
     ],
     "rejeita": [
      "5",
      "1/5",
      "20/5"
     ]
    },
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Diagnostica_Reino_Fragmentado.md",
    "fase": "diagnostico",
    "skill": "EF06MA13",
    "gabaritoCalculado": true
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Registre no Arquivo da Jornada uma pergunta que você gostaria de responder nesta viagem.",
    "fonte": "adaptado",
    "fase": "diagnostico",
    "skill": "EF06MA07"
   }
  ]
 },
 {
  "n": 2,
  "id": "E02",
  "titulo": "O inteiro de referência",
  "focoLucas": "Comparar metades de inteiros diferentes e rejeitar uma divisão em áreas desiguais.",
  "registroLucas": "CADERNO: Tira em dupla; desenho individual do inteiro e de sua metade com frase justificativa.",
  "mediacaoLucas": "Psicofísica/social/cultural: critério de igualdade e explicitação da unidade.",
  "bncc": [
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA07.",
  "narrativa": {
   "abertura": "Porto dos Ventos recebe pessoas vindas de caminhos interrompidos. No armazém, uma ajudante mostra a Lia duas anotações: 'metade reservada para os viajantes' e 'metade disponível para a próxima entrega'. Cael julga que as duas metades representam quantidades iguais. Mas os recipientes desenhados ao lado dos registros têm tamanhos diferentes. Uma terceira figura, dividida em duas regiões desiguais, traz a mesma palavra: metade.",
   "continuacao": "Lia pede que ninguém altere os estoques antes de esclarecer o que cada equipe chamou de inteiro. Os Guardiões comparam recipientes e tiras, procuram partes iguais e preparam uma explicação que os trabalhadores possam usar sem depender de quem escreveu as notas. A cozinha do porto logo solicitará essa clareza: acaba de chegar outro grupo de viajantes.",
   "desfecho": "Com a unidade identificada em cada registro, o armazém consegue separar as reservas. Na porta, uma fila espera por uma partilha justa dos pães.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "porto",
  "local": "Armazém do porto",
  "guardiao": "Lia",
  "metodo": "Tiras em dupla e desenho individual",
  "jogoExistente": {
   "source": "port",
   "index": 1
  },
  "mecanica3d": "No armazém há dois recipientes de tamanhos diferentes e uma tábua dividida em duas regiões desiguais, os três com a etiqueta \"metade\". O jogador despeja o conteúdo de meia medida de cada recipiente em jarras iguais (os níveis ficam diferentes) e sobrepõe as duas regiões da tábua para ver que não coincidem.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "No armazém, uma anotação diz \"metade reservada para os viajantes\" ao lado de um recipiente grande. Outra diz \"metade disponível para a próxima entrega\" ao lado de um recipiente pequeno. As duas metades representam quantidades iguais?",
    "hint": "A palavra metade diz em quantas partes iguais repartir. O que ela não diz?",
    "followup": "O que cada equipe chamou de inteiro quando escreveu a sua anotação?",
    "choices": [
     {
      "text": "Só se os dois recipientes tiverem o mesmo tamanho.",
      "correct": true
     },
     {
      "text": "Sim. Metade é sempre igual a metade.",
      "hint": "Despeje a metade de cada recipiente em jarras iguais. Os níveis ficam na mesma altura?"
     },
     {
      "text": "Não. A metade da próxima entrega é sempre maior.",
      "hint": "O que decide o tamanho de cada metade: a ordem da entrega ou o recipiente de onde ela saiu?"
     },
     {
      "text": "Não dá para saber o que é metade sem contar tudo.",
      "hint": "Para achar a metade de um recipiente, de que informação sobre ele você precisa?"
     }
    ],
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF06MA07"
   },
   {
    "interacao": "escolha",
    "prompt": "Uma terceira figura foi dividida em duas regiões de tamanhos diferentes e também traz a palavra metade. Esse registro vale?",
    "hint": "O que duas partes precisam ter para que cada uma seja chamada de metade?",
    "followup": "Como você conferiria, sem medir com régua, se as duas regiões são iguais?",
    "choices": [
     {
      "text": "Não. Para ser metade, as duas partes precisam ser iguais.",
      "correct": true
     },
     {
      "text": "Sim. A figura tem duas partes, então cada uma é metade.",
      "hint": "Sobreponha as duas regiões. Uma cobre a outra por inteiro?"
     },
     {
      "text": "Sim, desde que a parte maior fique com os viajantes.",
      "hint": "Se as partes são diferentes, as duas podem receber o mesmo nome?"
     },
     {
      "text": "Não. Só recipientes podem ser repartidos ao meio.",
      "hint": "Uma tira de pano ou uma tábua podem ser dobradas ao meio?"
     }
    ],
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07",
    "rows": [
     [
      "Figura do registro",
      [
       1.6,
       1
      ],
      1
     ]
    ]
   },
   {
    "interacao": "escolha",
    "prompt": "Na escrita 1/2, o que o número 2 informa?",
    "hint": "Qual dos dois números conta as partes tomadas e qual diz em quantas partes iguais o inteiro foi dividido?",
    "followup": "Explique a anotação do armazém para um trabalhador que não a escreveu.",
    "choices": [
     {
      "text": "Em quantas partes iguais o inteiro foi dividido.",
      "correct": true
     },
     {
      "text": "Quantas partes foram tomadas.",
      "hint": "Na metade, quantas partes você toma? E em quantas o inteiro foi repartido?"
     },
     {
      "text": "Quantos recipientes existem no armazém.",
      "hint": "A escrita 1/2 muda se o armazém receber mais recipientes?"
     },
     {
      "text": "Que a quantidade vale 2.",
      "hint": "A metade de um recipiente é mais ou é menos do que um recipiente inteiro?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA07"
   }
  ]
 },
 {
  "n": 3,
  "id": "E03",
  "titulo": "Pão para quem chega",
  "focoLucas": "Partilhar pães iguais sem sobras; representar 2 pães para 3 viajantes e resolver situação análoga.",
  "registroLucas": "CADERNO: Desenho e escrita individual da porção por viajante; registrar correção após confronto de estratégias.",
  "mediacaoLucas": "Psicofísica/social/cultural: coordenação entre partilha, quociente e fração de um pão.",
  "bncc": [
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA07.",
  "narrativa": {
   "abertura": "A cozinheira conta os pães disponíveis e os viajantes que chegaram ao porto. Cael propõe começar a distribuir e corrigir as porções depois. Lia pede que ele espere: se os primeiros receberem mais, os últimos talvez fiquem sem sua parte. Todos os pães têm o mesmo tamanho e podem ser cortados. O desafio é oferecer a cada pessoa a mesma quantidade, usando todos eles.",
   "continuacao": "Os Guardiões desenham possibilidades e comparam cortes diferentes. Alguns distribuem pedaços de um pão antes de tocar no seguinte; outros pensam na parte total que caberá a cada viajante. Precisam dizer quanto essa porção representa de um pão inteiro, pois é essa medida que a cozinha registrará. Enquanto acompanha a distribuição, uma viajante reconhece no mapa de Lia uma marca vista numa bolsa de mensageira perto da floresta. A notícia não revela o paradeiro de sua mãe, mas indica um caminho a investigar.",
   "desfecho": "A cozinha pede um registro que outras equipes consigam repetir. Antes da oficina, os Guardiões levam uma pequena partilha para representar em casa e conferir na abertura seguinte.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "porto",
  "local": "Cozinha do porto",
  "guardiao": "Lia e Cael",
  "metodo": "Partilha com desenho e confronto de estratégias",
  "jogoExistente": {
   "source": "port",
   "index": 2
  },
  "mecanica3d": "Mesa com pães redondos iguais e viajantes em fila. O jogador corta os pães com a faca (em meios, terços ou quartos) e arrasta os pedaços para os pratos. A mesa só aceita a partilha quando todos os pratos têm a mesma quantidade e não sobra pão.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "A cozinheira tem 2 pães de mesmo tamanho para 3 viajantes. Os pães podem ser cortados e todos devem receber a mesma quantidade, sem sobrar pão. Que fração de um pão inteiro cada viajante recebe?",
    "target": "2/3",
    "hint": "Se cada pão for cortado em 3 partes iguais, quantas dessas partes cada viajante recebe?",
    "followup": "Junte os pedaços de um viajante sobre um pão inteiro. Que parte do pão eles cobrem?",
    "exemplos": {
     "aceita": [
      "2/3",
      "dois terços",
      "4/6"
     ],
     "rejeita": [
      "3/2",
      "1/3",
      "2"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07",
    "bread": {
     "count": 2,
     "parts": 3
    },
    "nota": "Situação de preparação citada na sequência (2 pães entre 3 viajantes); o enunciado foi redigido a partir do modelo da ficha de Lia."
   },
   {
    "interacao": "escolha",
    "prompt": "Cada viajante recebeu 2/3 de pão. Isso é o mesmo que dizer que cada um recebeu 2/3 de todos os pães?",
    "hint": "A pergunta pede a porção em relação a quê?",
    "followup": "Qual é o inteiro que a cozinha vai registrar?",
    "choices": [
     {
      "text": "Não. A unidade da resposta é um pão inteiro, não os dois pães juntos.",
      "correct": true
     },
     {
      "text": "Sim. As duas frases dizem a mesma coisa.",
      "hint": "Quanto pão seriam 2/3 dos dois pães juntos? Sobraria pão para os outros viajantes?"
     },
     {
      "text": "Não. Cada um recebeu 2/3 de cada pão.",
      "hint": "Se um viajante levasse 2/3 de cada um dos dois pães, quanto restaria para os outros dois?"
     },
     {
      "text": "Depende de como os pães foram cortados.",
      "hint": "Cortes diferentes mudam a quantidade que cada viajante recebe ou só a forma dos pedaços?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA07"
   }
  ],
  "temaBreve": {
   "titulo": "Partilha de Lia",
   "questions": [
    {
     "interacao": "digitar",
     "prompt": "Lia tem dois pães de mesmo tamanho para quatro viajantes. Pode cortá-los e deve repartir tudo igualmente. Que fração de um pão inteiro cada viajante recebe?",
     "target": "1/2",
     "hint": "Quantos pedaços iguais você precisa para que quatro viajantes recebam a mesma quantidade?",
     "followup": "Um desenho que distribui meios e outro que distribui quartos de cada pão dão a mesma porção?",
     "exemplos": {
      "aceita": [
       "1/2",
       "2/4",
       "meio pão",
       "metade"
      ],
      "rejeita": [
       "2",
       "4/2",
       "1/4"
      ]
     },
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF06MA07",
     "bread": {
      "count": 2,
      "parts": 4
     }
    },
    {
     "interacao": "aberta",
     "aberta": true,
     "prompt": "Desenhe a partilha e escreva como conferiu que não houve sobra.",
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "justificar",
     "skill": "EF06MA07"
    }
   ]
  }
 },
 {
  "n": 4,
  "id": "E04",
  "titulo": "Oficina de Lia",
  "focoLucas": "Ficha oficial: criar uma partilha entre 2/3, 3/4 ou 3/5 pães/viajantes, resolver a ficha recebida, corrigir e retomar.",
  "registroLucas": "RECOLHER: Conjunto das fichas de autoria e resolução, solução de referência no caderno, devolutiva e retomada individual.",
  "mediacaoLucas": "Social/cultural/psicofísica: criação, negociação de significados, desenho e justificativa. Janela RA 1.",
  "bncc": [
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA07.",
  "narrativa": {
   "abertura": "Uma nova embarcação se aproxima e a equipe da cozinha precisa preparar instruções que outras pessoas consigam seguir. Lia mostra o espaço reservado nas fichas da oficina: quem cria a situação deverá indicar quantos pães iguais há e quantos viajantes os receberão; quem a recebe terá de mostrar a partilha sem deixar sobras. O pequeno registro trazido de casa ajuda o grupo a lembrar que desenhos diferentes podem mostrar a mesma quantidade para cada pessoa.",
   "continuacao": "Cada Guardião escreve e resolve sua proposta antes de trocar a ficha. Depois, lê a solução do colega e explica se ela atende ao enunciado. Se uma instrução não estiver clara, seu autor a revê; se duas representações forem diferentes, ambos conferem se as porções são iguais. Lia observa que um mapa também precisa ser legível por quem não o desenhou. A oficina termina quando a cozinha recebe registros que pode usar.",
   "desfecho": "Ao organizar as provisões, os trabalhadores encontram a primeira ponta azul do Coração. A passagem para a Floresta dos Marcos pode ser marcada no mapa. O grupo recebe a insígnia Laço da Partilha.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "porto",
  "local": "Oficina dos Guardiões, na cozinha do porto",
  "guardiao": "Lia",
  "metodo": "Oficina dos Guardiões: criar, resolver, conferir e retomar",
  "jogoExistente": {
   "source": "port",
   "index": 3
  },
  "mecanica3d": "O jogador preenche a ficha de Lia (escolhe uma das três partilhas e pode nomear os viajantes), resolve na mesa de pães e guarda a resolução de referência. Um Guardião resolve a ficha do jogador e entrega a própria; o jogador confere a resolução do colega com as três perguntas da ficha, escreve a devolutiva e depois retoma a ficha que recebeu.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "Fichas da Oficina de Lia (autoria, resolução, devolutiva e retomada)",
   "janelaRA": 1
  },
  "conquista": {
   "pontaAzul": 1,
   "insignia": "laco-da-partilha"
  },
  "oficina": {
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Oficina dos Guardioes 01 - C04 - Conferindo os registros de Lia.md",
   "missao": "Lia precisa organizar os alimentos dos viajantes. Prepare um desafio de partilha para um colega, usando este modelo:",
   "modelo": "“Lia tem ___ pães de mesmo tamanho para ___ viajantes. Os pães podem ser cortados. Todos devem receber a mesma quantidade, sem sobrar pão. Que fração de um pão inteiro cada viajante receberá? Mostre a partilha com um desenho.”",
   "opcoes": [
    {
     "paes": 2,
     "viajantes": 3,
     "resposta": "2/3"
    },
    {
     "paes": 3,
     "viajantes": 4,
     "resposta": "3/4"
    },
    {
     "paes": 3,
     "viajantes": 5,
     "resposta": "3/5"
    }
   ],
   "escolha": "Escolha: 2 pães para 3 viajantes; 3 pães para 4 viajantes; ou 3 pães para 5 viajantes.",
   "liberdade": "Você pode dar nomes aos viajantes e acrescentar um detalhe da viagem. Mantenha os dados e a pergunta matemática claros.",
   "criar": "Escreva o enunciado. No caderno, anote o código e prepare sua resolução de referência antes de trocar. Guarde essa resposta.",
   "resolver": "Desenhe os pães e indique os pedaços de cada viajante. Explique como você garantiu uma partilha igual.",
   "conferir": "Compare a resolução do colega com a sua. Explique o que está correto e o que precisa ser revisto. Estratégias diferentes podem funcionar.",
   "criterios": "Confira: todos receberam a mesma quantidade? Todo o pão foi distribuído? A fração usa um pão inteiro como unidade?",
   "retomar": "Leia a devolutiva e apresente sua versão final. Explique por que mudou ou manteve a resposta.",
   "respostasCalculadas": true
  },
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "Lia tem 2 pães de mesmo tamanho para 3 viajantes. Os pães podem ser cortados. Todos devem receber a mesma quantidade, sem sobrar pão. Que fração de um pão inteiro cada viajante receberá? Mostre a partilha com um desenho.",
    "target": "2/3",
    "hint": "Se cada pão for cortado em tantas partes quantos são os viajantes, quantas partes cada um recebe?",
    "followup": "Confira com as perguntas da ficha: todos receberam a mesma quantidade, todo o pão foi distribuído e a fração usa um pão inteiro como unidade?",
    "exemplos": {
     "aceita": [
      "2/3",
      "4/6",
      "dois terços"
     ],
     "rejeita": [
      "3/2",
      "1/3"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Oficina dos Guardioes 01 - C04 - Conferindo os registros de Lia.md",
    "fase": "operar",
    "skill": "EF06MA07",
    "bread": {
     "count": 2,
     "parts": 3
    }
   },
   {
    "interacao": "digitar",
    "prompt": "Lia tem 3 pães de mesmo tamanho para 4 viajantes. Os pães podem ser cortados. Todos devem receber a mesma quantidade, sem sobrar pão. Que fração de um pão inteiro cada viajante receberá? Mostre a partilha com um desenho.",
    "target": "3/4",
    "hint": "Se cada pão for cortado em tantas partes quantos são os viajantes, quantas partes cada um recebe?",
    "followup": "Confira com as perguntas da ficha: todos receberam a mesma quantidade, todo o pão foi distribuído e a fração usa um pão inteiro como unidade?",
    "exemplos": {
     "aceita": [
      "3/4",
      "6/8",
      "9/12"
     ],
     "rejeita": [
      "4/3",
      "1/4"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Oficina dos Guardioes 01 - C04 - Conferindo os registros de Lia.md",
    "fase": "operar",
    "skill": "EF06MA07",
    "bread": {
     "count": 3,
     "parts": 4
    }
   },
   {
    "interacao": "digitar",
    "prompt": "Lia tem 3 pães de mesmo tamanho para 5 viajantes. Os pães podem ser cortados. Todos devem receber a mesma quantidade, sem sobrar pão. Que fração de um pão inteiro cada viajante receberá? Mostre a partilha com um desenho.",
    "target": "3/5",
    "hint": "Se cada pão for cortado em tantas partes quantos são os viajantes, quantas partes cada um recebe?",
    "followup": "Confira com as perguntas da ficha: todos receberam a mesma quantidade, todo o pão foi distribuído e a fração usa um pão inteiro como unidade?",
    "exemplos": {
     "aceita": [
      "3/5",
      "6/10"
     ],
     "rejeita": [
      "5/3",
      "1/5"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Oficina dos Guardioes 01 - C04 - Conferindo os registros de Lia.md",
    "fase": "operar",
    "skill": "EF06MA07",
    "bread": {
     "count": 3,
     "parts": 5
    }
   }
  ]
 },
 {
  "n": 5,
  "id": "E05",
  "titulo": "Os marcos da trilha",
  "focoLucas": "Reconstruir em tira de 24 cm a trilha de 0 a 1, com 1/4, 2/4 e 3/4; discutir marcas e intervalos.",
  "registroLucas": "RECOLHER: One-Minute Paper e, se couber na mesma folha, transferência individual. A tira permanece no caderno ou no grupo.",
  "mediacaoLucas": "Psicofísica/cultural/social: localizar a partir da origem e transformar medida material em posição fracionária.",
  "bncc": [
   "EF06MA07",
   "EF06MA08"
  ],
  "bnccTexto": "EF06MA07 e componente de localização na reta de EF06MA08.",
  "narrativa": {
   "abertura": "Nara recebe os Guardiões na entrada da Floresta dos Marcos. As placas que orientavam a caminhada até o abrigo foram derrubadas. Viajantes procuram atalhos e acabam pisando em plantas usadas pelos curandeiros. Nara conhece o percurso, mas precisa deixar indicações que outras pessoas possam seguir sem sua presença.",
   "continuacao": "Ela mostra uma tira que representa toda a trilha, da entrada ao abrigo, e indica três referências: Pedra Clara, nascente e ponte de raízes. Uma equipe colocou quatro marcas no papel e disse ter formado quatro trechos iguais. Borin conta os espaços entre as marcas e interrompe a instalação das placas. Os Guardiões terão de decidir de onde medir, o que representa a trilha inteira e quantos intervalos devem aparecer. Nara quer que a explicação caiba no mapa entregue aos mensageiros.",
   "desfecho": "As placas são recolocadas após a conferência. Um mensageiro chega com outro mapa da mesma nascente, marcado de modo diferente.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "floresta",
  "local": "Trilha da entrada ao abrigo",
  "guardiao": "Nara",
  "metodo": "Reconstrução em grupo e One-Minute Paper",
  "jogoExistente": {
   "source": "forest",
   "part": "markers"
  },
  "mecanica3d": "A trilha da entrada (0) ao abrigo (1) é a reta. O jogador carrega as três placas caídas e as finca onde julga ficar a Pedra Clara, a nascente e a ponte de raízes; uma tira de 24 cm na mão de Nara espelha a trilha. Antes, Borin mostra o mapa errado de quatro marcas e o jogador conta os espaços entre elas. No fim, três cartões de registro rápido.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "One-Minute Paper (três campos)",
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "Uma equipe colocou quatro marcas na tira da trilha, contando a entrada e o abrigo, e disse ter formado quatro trechos iguais. Quantos trechos essas quatro marcas formam?",
    "target": "3",
    "hint": "Conte os espaços entre as marcas, não as marcas. Quantos são?",
    "followup": "Quantas marcas são necessárias para delimitar quatro trechos iguais?",
    "exemplos": {
     "aceita": [
      "3",
      "três trechos"
     ],
     "rejeita": [
      "4",
      "5"
     ]
    },
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF06MA07"
   },
   {
    "interacao": "reta",
    "prompt": "A entrada é 0 e o abrigo é 1. Onde ficam a Pedra Clara (1/4), a nascente (2/4) e a ponte de raízes (3/4)?",
    "linha": {
     "de": 0,
     "ate": 1,
     "rotulos": [
      "entrada · 0",
      "1 · abrigo"
     ],
     "alvos": [
      {
       "nome": "Pedra Clara",
       "valor": "1/4"
      },
      {
       "nome": "nascente",
       "valor": "2/4"
      },
      {
       "nome": "ponte de raízes",
       "valor": "3/4"
      }
     ],
     "tolerancia": 0.03,
     "modeloCm": 24
    },
    "hint": "De onde você começa a medir? O que representa a trilha inteira?",
    "followup": "Os quartos são as marcas ou os espaços entre elas?",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
    "fase": "operar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Na trilha de 0 a 1, como você localiza 3/4? Escreva ou desenhe.",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Cartoes_One_Minute_Paper_Capitulo5.md",
    "fase": "justificar",
    "skill": "EF06MA07",
    "instrumento": "One-Minute Paper 01"
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Escreva uma dúvida sobre as marcas ou as partes da trilha.",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Cartoes_One_Minute_Paper_Capitulo5.md",
    "fase": "justificar",
    "skill": "EF06MA07",
    "instrumento": "One-Minute Paper 02"
   },
   {
    "interacao": "reta",
    "prompt": "Marque 3/4 neste novo caminho de 12 cm entre 0 e 1.",
    "linha": {
     "de": 0,
     "ate": 1,
     "rotulos": [
      "0",
      "1"
     ],
     "alvo": "3/4",
     "tolerancia": 0.04,
     "modeloCm": 12
    },
    "hint": "O caminho mudou de tamanho. O que continua valendo para achar 3/4?",
    "followup": "Em quantas partes iguais você repartiu este caminho antes de marcar?",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Cartoes_One_Minute_Paper_Capitulo5.md",
    "fase": "transferir",
    "skill": "EF06MA07",
    "instrumento": "One-Minute Paper 03"
   }
  ]
 },
 {
  "n": 6,
  "id": "E06",
  "titulo": "Dois registros da mesma trilha",
  "focoLucas": "Instrução pelos Colegas: 2/4=4/8 e 3/4=6/8; comparar mapas da mesma trilha. Janela digital provisória: alterar partição e, se possível, comprimento da representação mantendo os pontos reais.",
  "registroLucas": "SELECIONAR: Na subamostra RA, fotografia do voto e da justificativa antes/depois; demais alunos conservam no caderno.",
  "mediacaoLucas": "Social/cultural/psicofísica; hipercultural condicional: o que foi antecipado, que feedback da simulação foi usado, o que se explica sem ela. Janela RA 2.",
  "bncc": [
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA07.",
  "narrativa": {
   "abertura": "No mapa de Nara, a nascente fica em 2/4 da trilha. No registro trazido pelo mensageiro, aparece em 4/8. Cael sugere mover a placa: números diferentes talvez indiquem lugares diferentes. Mira pede que ele espere. Ambos os mapas começam na mesma entrada e terminam no mesmo abrigo; falta verificar se as marcações levam ao mesmo ponto.",
   "continuacao": "Mira apresenta explicações concorrentes, algumas bastante convincentes à primeira vista. Cada Guardião escolhe uma, registra o motivo, conversa com um colega e pode rever sua escolha antes de as tiras serem alinhadas. Uma segunda comparação examina outro ponto da trilha; a última pergunta distingue o tamanho de dois desenhos da distância real que eles representam. Mudar de opinião exige dizer o que o novo argumento mostrou. Nara só autorizará a mudança da placa se a posição realmente for outra.",
   "desfecho": "A nascente continua no lugar certo. Perto dela, os moradores encontram a segunda ponta azul. Com a trilha orientada, a expedição pode alcançar a cozinha comunitária dos curandeiros, que enfrenta outro problema com seus estoques.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "floresta",
  "local": "Bancada dos mapas, perto da nascente",
  "guardiao": "Nara, com Mira e Cael",
  "metodo": "Instrução pelos Colegas (primeiro voto, conversa, novo voto)",
  "jogoExistente": {
   "source": "forest",
   "part": "bridge"
  },
  "mecanica3d": "Dois mapas da mesma trilha sobre a bancada: o de Nara em quartos e o do mensageiro em oitavos. Em cada teste o jogador vota (cartões A, B, C, D), ouve o argumento de um Guardião que escolheu outra alternativa, vota de novo e só então alinha as duas tiras pelas pontas 0 e 1 para ver os pontos coincidirem. No terceiro teste as tiras têm 24 cm e 12 cm e o jogador as estica sobre a trilha real.",
  "coleta": {
   "tipo": "SELECIONAR",
   "instrumento": "Voto e justificativa antes e depois (subamostra)",
   "janelaRA": 2
  },
  "conquista": {
   "pontaAzul": 2,
   "insignia": null
  },
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "Nara escreveu 2/4 na placa da nascente; o mensageiro escreveu 4/8. Seus desenhos representam a mesma trilha, da mesma entrada ao mesmo abrigo. Qual parecer enviar à equipe?",
    "hint": "Os dois mapas começam e terminam nos mesmos lugares?",
    "followup": "O que permaneceu igual nos dois registros e o que mudou?",
    "ordemFixa": true,
    "choices": [
     {
      "text": "As duas etiquetas marcam o mesmo lugar, pois indicam metade do mesmo percurso.",
      "correct": true
     },
     {
      "text": "A etiqueta 4/8 indica um lugar mais longe da entrada, pois há quatro partes percorridas, e não duas.",
      "hint": "Alinhe as duas tiras pela entrada e pelo abrigo. Onde termina a quarta parte de oito? E a segunda de quatro?"
     },
     {
      "text": "A etiqueta 2/4 indica um lugar mais longe da entrada, pois quartos são maiores que oitavos.",
      "hint": "Os quartos são maiores. Mas quantos deles foram percorridos em cada mapa?"
     },
     {
      "text": "Não se pode comparar as marcas, já que os mapas usam subdivisões diferentes.",
      "hint": "Os dois mapas mostram a mesma trilha. O que acontece se você puser um sobre o outro?"
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
    "fase": "prever",
    "skill": "EF06MA07",
    "doisVotos": true
   },
   {
    "interacao": "escolha",
    "prompt": "A ponte de raízes está marcada em 3/4 da trilha. O mapa do mensageiro reparte o mesmo percurso em oito intervalos iguais. Qual etiqueta pode substituir 3/4 sem mover a placa da ponte?",
    "hint": "Quantos oitavos cabem dentro de um quarto do mesmo percurso?",
    "followup": "Localize a ponte nas duas tiras antes de escrever a etiqueta.",
    "ordemFixa": true,
    "choices": [
     {
      "text": "3/8, porque a quantidade de partes percorridas não deve mudar.",
      "hint": "Com oito trechos, cada trecho ficou maior ou menor do que um quarto? Três deles chegam até a ponte?"
     },
     {
      "text": "4/8, porque todo ponto em quartos deve ser reescrito a partir do meio.",
      "hint": "Onde fica 4/8 na tira? É o mesmo ponto da ponte?"
     },
     {
      "text": "6/8, porque cada quarto corresponde a dois oitavos do mesmo percurso.",
      "correct": true
     },
     {
      "text": "8/3, porque os números 3 e 4 devem ser invertidos ao mudar de escala.",
      "hint": "Uma placa dentro da trilha pode marcar mais do que a trilha inteira?"
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
    "fase": "prever",
    "skill": "EF06MA07",
    "doisVotos": true
   },
   {
    "interacao": "escolha",
    "prompt": "Mira desenhou a trilha inteira em uma tira de 24 cm e marcou a nascente em 2/4. O mensageiro desenhou a mesma trilha inteira em uma tira de 12 cm e marcou a nascente em 4/8. Nos dois desenhos, entrada e abrigo representam os mesmos lugares reais. O que podemos concluir?",
    "hint": "O que cada tira representa por inteiro?",
    "followup": "Estique as duas tiras sobre a trilha real. As marcas caem no mesmo lugar?",
    "ordemFixa": true,
    "choices": [
     {
      "text": "As marcas representam o mesmo lugar real, embora estejam a distâncias diferentes medidas no papel.",
      "correct": true
     },
     {
      "text": "Representam lugares diferentes, pois 2/4 de 24 cm e 4/8 de 12 cm medem comprimentos diferentes no papel.",
      "hint": "A pergunta é sobre os centímetros no papel ou sobre o lugar na trilha real?"
     },
     {
      "text": "Representariam o mesmo lugar somente se as duas tiras tivessem 24 cm.",
      "hint": "Uma tira menor pode representar a mesma trilha inteira?"
     },
     {
      "text": "Não é possível decidir porque um desenho está repartido em quartos e o outro em oitavos.",
      "hint": "Nos dois desenhos, a entrada e o abrigo são os mesmos lugares. O que isso permite comparar?"
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
    "fase": "prever",
    "skill": "EF06MA07",
    "doisVotos": true
   }
  ],
  "temaBreve": {
   "titulo": "Dois mapas da trilha",
   "questions": [
    {
     "interacao": "escolha",
     "prompt": "Desenhe duas tiras de mesmo comprimento para a mesma trilha. Marque 2/3 em uma e 4/6 na outra. Esses registros indicam o mesmo lugar?",
     "hint": "Quantos sextos cabem em um terço da mesma tira?",
     "followup": "Alinhe as origens das duas tiras antes de comparar as marcas.",
     "choices": [
      {
       "text": "Sim",
       "correct": true
      },
      {
       "text": "Não",
       "hint": "Reparta cada terço em duas partes iguais. Onde fica a quarta dessas partes?"
      }
     ],
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF06MA07",
     "rows": [
      [
       "Tira em terços",
       [
        1,
        1,
        1
       ],
       2
      ],
      [
       "Tira em sextos",
       [
        1,
        1,
        1,
        1,
        1,
        1
       ],
       4
      ]
     ]
    },
    {
     "interacao": "aberta",
     "aberta": true,
     "prompt": "Complete: “O que permaneceu igual foi ...”",
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "justificar",
     "skill": "EF06MA07"
    }
   ]
  }
 },
 {
  "n": 7,
  "id": "E07",
  "titulo": "Qual reserva abrir primeiro",
  "focoLucas": "Pense–Discuta–Compartilhe: ordenar 1/2, 5/8 e 3/4 do mesmo saco; transferir para 3/8 e 1/2.",
  "registroLucas": "CADERNO: Hipótese individual, revisão identificada, justificativa da dupla e comparação individual final.",
  "mediacaoLucas": "Social/cultural: mudança de argumento após confronto e conservação do inteiro comum.",
  "bncc": [
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA07.",
  "narrativa": {
   "abertura": "Na cozinha comunitária há três sacos padrão, todos da mesma capacidade e com o mesmo grão. Suas etiquetas indicam 3/4, 5/8 e 1/2 de saco. A responsável pretende abrir primeiro o que contém menos, para conferir uma reserva que talvez precise ser reposta. Abrir os três sem necessidade dificultaria o armazenamento.",
   "continuacao": "Os Guardiões acabaram de conferir que escritas distintas podem apontar a mesma posição. Agora precisam ordenar quantidades diferentes relativas ao mesmo saco. Antes da conversa, cada um registra uma hipótese. Depois compara sua justificativa com a de um colega e prepara com ele uma explicação que outra equipe possa verificar. Nara insiste em deixar claro o que foi comparado: sacos iguais de mesmo produto.",
   "desfecho": "A cozinha recebe a ordem justificada e pode decidir qual reserva verificar. Ao fundo do depósito, aparece um carregamento cuja etiqueta ultrapassa um saco inteiro.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "aldeia",
  "local": "Cozinha comunitária dos curandeiros",
  "guardiao": "Nara",
  "metodo": "Pense, Discuta, Compartilhe",
  "jogoExistente": {
   "source": "forest",
   "part": "supplies"
  },
  "mecanica3d": "Três sacos padrão fechados, com as etiquetas 3/4, 5/8 e 1/2. O jogador registra a hipótese antes de tocar em qualquer coisa, depois usa tiras do mesmo tamanho na bancada para representar as três etiquetas e arrasta os sacos para a ordem de abertura. Só ao fim a responsável abre o primeiro saco.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "Qual saco a cozinha deve abrir primeiro e em que ordem ficam os outros?",
    "hint": "Os três sacos são iguais. Em que partes de mesmo tamanho você pode escrever as três etiquetas?",
    "followup": "Como você mostraria a ordem a outra equipe usando tiras do mesmo tamanho?",
    "choices": [
     {
      "text": "1/2, depois 5/8, depois 3/4",
      "correct": true
     },
     {
      "text": "3/4, depois 5/8, depois 1/2",
      "hint": "A responsável quer abrir primeiro o saco que contém menos. Qual etiqueta indica a menor parte do mesmo saco?"
     },
     {
      "text": "5/8, depois 1/2, depois 3/4",
      "hint": "Reparta três tiras iguais em oitavos. Quantos oitavos tem cada etiqueta?"
     },
     {
      "text": "1/2, depois 3/4, depois 5/8",
      "hint": "Escreva 3/4 em oitavos. Fica mais ou menos do que 5/8?"
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
    "fase": "prever",
    "skill": "EF06MA07",
    "ordenar": [
     "1/2",
     "5/8",
     "3/4"
    ],
    "rows": [
     [
      "Saco A",
      [
       1,
       1,
       1,
       1
      ],
      3
     ],
     [
      "Saco B",
      [
       1,
       1,
       1,
       1,
       1,
       1,
       1,
       1
      ],
      5
     ],
     [
      "Saco C",
      [
       1,
       1
      ],
      1
     ]
    ]
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Como convencer outra equipe sem observar os sacos por dentro?",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
    "fase": "justificar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "escolha",
    "prompt": "Outra cozinha tem dois sacos padrão do mesmo grão, com as etiquetas 2/3 e 3/4. Qual contém menos?",
    "hint": "Em quantas partes iguais você reparte o saco para ler terços e quartos ao mesmo tempo?",
    "followup": "Quanto falta para encher cada saco? Qual falta é maior?",
    "choices": [
     {
      "text": "2/3",
      "correct": true
     },
     {
      "text": "3/4",
      "hint": "Escreva as duas etiquetas em doze avos. Qual tem menos partes?"
     },
     {
      "text": "Os dois contêm a mesma quantidade",
      "hint": "Em cada saco falta uma parte para encher. Essas partes que faltam têm o mesmo tamanho?"
     }
    ],
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07",
    "rows": [
     [
      "2/3",
      [
       1,
       1,
       1
      ],
      2
     ],
     [
      "3/4",
      [
       1,
       1,
       1,
       1
      ],
      3
     ]
    ]
   },
   {
    "interacao": "escolha",
    "prompt": "Dois sacos padrão do mesmo grão trazem as etiquetas 3/8 e 1/2. Qual a cozinha abre primeiro, se quer começar pelo que contém menos?",
    "hint": "Como escrever 1/2 em oitavos?",
    "followup": "Explique a escolha sem abrir os sacos.",
    "choices": [
     {
      "text": "3/8",
      "correct": true
     },
     {
      "text": "1/2",
      "hint": "Quantos oitavos formam a metade do saco?"
     },
     {
      "text": "Tanto faz, as quantidades são iguais",
      "hint": "Escreva 1/2 em oitavos e compare com 3/8."
     }
    ],
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF06MA07"
   }
  ]
 },
 {
  "n": 8,
  "id": "E08",
  "titulo": "Uma entrega maior que um inteiro",
  "focoLucas": "Interpretar 7/4 de saco como 1 3/4 e localizar entre 1 e 2; transferir para 5/3.",
  "registroLucas": "CADERNO: Representação material/desenhada, reta e novo caso individual.",
  "mediacaoLucas": "Psicofísica/cultural: iteração da fração unitária e manutenção da unidade além de 1.",
  "bncc": [
   "EF06MA07",
   "EF06MA08"
  ],
  "bnccTexto": "EF06MA07; componente da reta de EF06MA08.",
  "narrativa": {
   "abertura": "O livro de entregas registra 7/4 de saco. Um trabalhador procura o sétimo saco no depósito; outro pensa que a anotação está errada porque nenhum saco pode ser dividido em mais de quatro quartos. A responsável mostra o carregamento: há um saco cheio e porções guardadas em outro. Todos continuam usando o mesmo saco padrão como referência.",
   "continuacao": "Os Guardiões precisam reconstruir o carregamento de modo que os dois trabalhadores o reconheçam: peças de um quarto, sacos inteiros e a posição entre um e dois sacos. Mira pergunta se trocar a escrita altera a quantidade entregue. A resposta ajudará a revisar outras etiquetas que representam medidas iguais com números diferentes.",
   "desfecho": "A conferência revela a terceira ponta azul entre as reservas destinadas às rotas da floresta. Os curandeiros a entregam aos Guardiões e pedem que a passagem para a Forja das Centelhas volte a receber suprimentos. Antes de viajar, o grupo leva para casa uma etiqueta semelhante para representar.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "aldeia",
  "local": "Depósito da cozinha comunitária",
  "guardiao": "Mira",
  "metodo": "Representação material, reta e novo caso individual",
  "jogoExistente": null,
  "mecanica3d": "Sobre a mesa do depósito há peças de 1/4 de saco. O jogador encaixa quatro peças para formar um saco cheio e continua com as três que sobram. No chão, uma reta de 0 a 2 pintada em quartos: o jogador caminha de peça em peça e finca a etiqueta 7/4. A etiqueta gira e mostra a outra escrita.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": {
   "pontaAzul": 3,
   "insignia": "caminhos-do-cuidado"
  },
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "O livro de entregas registra 7/4 de saco. Um trabalhador procura o sétimo saco no depósito. Outro diz que a anotação está errada, porque nenhum saco pode ser dividido em mais de quatro quartos. Quem tem razão?",
    "hint": "Quantas peças de um quarto enchem um saco padrão?",
    "followup": "Monte o carregamento com as peças de 1/4 e conte os sacos cheios.",
    "choices": [
     {
      "text": "Nenhum dos dois. São sete partes de um quarto do saco padrão: enchem um saco e ainda sobram partes.",
      "correct": true
     },
     {
      "text": "O primeiro. O 7 indica sete sacos.",
      "hint": "O 4 da etiqueta diz o tamanho de cada parte. Que tamanho é esse?"
     },
     {
      "text": "O segundo. Não existe fração maior que o inteiro.",
      "hint": "Depois de juntar quatro quartos, o que impede de continuar contando quartos em outro saco?"
     },
     {
      "text": "Os dois têm razão.",
      "hint": "As duas leituras dão a mesma quantidade de grão?"
     }
    ],
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Escreva 7/4 de saco como sacos inteiros mais uma parte de outro saco.",
    "rule": "mixedForm",
    "parameters": {
     "target": "7/4"
    },
    "hint": "Com sete peças de 1/4, quantos sacos ficam cheios? Quantas peças sobram?",
    "followup": "A unidade continua sendo o saco padrão. Que parte dele as peças que sobraram ocupam?",
    "exemplos": {
     "aceita": [
      "1 3/4",
      "1 e 3/4",
      "1 saco e 3/4",
      "7/4 = 1 3/4"
     ],
     "rejeita": [
      "7/4",
      "3/4",
      "1 1/4",
      "7"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07",
    "rows": [
     [
      "Saco 1",
      [
       1,
       1,
       1,
       1
      ],
      4
     ],
     [
      "Saco 2",
      [
       1,
       1,
       1,
       1
      ],
      3
     ]
    ]
   },
   {
    "interacao": "escolha",
    "prompt": "Na reta de 0 a 2 sacos, entre quais números fica 7/4?",
    "hint": "Onde ficam 4/4 e 8/4 nessa reta?",
    "followup": "A partir do 1, quantos quartos você anda até chegar a 7/4?",
    "choices": [
     {
      "text": "Entre 1 e 2",
      "correct": true
     },
     {
      "text": "Entre 0 e 1",
      "hint": "Onde fica 4/4 na reta? 7/4 vem antes ou depois?"
     },
     {
      "text": "Depois do 2",
      "hint": "Quantos quartos formam 2 sacos? 7/4 chega até lá?"
     },
     {
      "text": "Entre 6 e 7",
      "hint": "A reta conta sacos. Sete quartos são sete sacos?"
     }
    ],
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA08",
    "linha": {
     "de": 0,
     "ate": 2,
     "partes": 8,
     "alvo": "7/4",
     "tolerancia": 0.04
    }
   },
   {
    "interacao": "escolha",
    "prompt": "Mira pergunta: trocar a escrita 7/4 por 1 3/4 altera a quantidade entregue?",
    "hint": "Quantos quartos há em 1 saco e 3/4?",
    "followup": "Qual das duas escritas ajuda cada trabalhador a encontrar o carregamento?",
    "choices": [
     {
      "text": "Não. As duas escritas indicam a mesma quantidade do mesmo saco padrão.",
      "correct": true
     },
     {
      "text": "Sim. 7/4 é mais, porque 7 é maior que 1 e que 3.",
      "hint": "Monte as duas escritas com as peças de 1/4. Você usa quantidades diferentes de peças?"
     },
     {
      "text": "Sim. 1 3/4 é mais, porque tem um saco inteiro.",
      "hint": "De quantas peças de 1/4 é feito o saco inteiro de 1 3/4?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Chegaram cinco pacotes, cada um com 1/3 de saco padrão. Escreva essa quantidade como sacos inteiros mais uma parte de outro saco.",
    "rule": "mixedForm",
    "parameters": {
     "target": "5/3"
    },
    "hint": "Quantos pacotes de 1/3 enchem um saco?",
    "followup": "Depois de encher um saco, quantos pacotes sobram e que parte de um saco eles formam?",
    "exemplos": {
     "aceita": [
      "1 2/3",
      "1 e 2/3",
      "5/3 = 1 2/3"
     ],
     "rejeita": [
      "5/3",
      "2/3",
      "1 1/3",
      "5"
     ]
    },
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF06MA07"
   }
  ],
  "temaBreve": {
   "titulo": "Sacos da reserva",
   "questions": [
    {
     "interacao": "digitar",
     "prompt": "Um registro indica 6/4 de um saco padrão. Represente essa quantidade com quatro partes iguais por saco e escreva-a como um saco inteiro e uma parte de outro.",
     "rule": "mixedForm",
     "parameters": {
      "target": "6/4"
     },
     "hint": "Com seis partes de um quarto, quantos sacos ficam cheios e quantas partes sobram?",
     "followup": "A parte que sobrou pode ser escrita de outro jeito sem mudar a quantidade?",
     "exemplos": {
      "aceita": [
       "1 2/4",
       "1 1/2",
       "1 saco e 1/2"
      ],
      "rejeita": [
       "6/4",
       "2/4",
       "1 1/4"
      ]
     },
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF06MA07"
    },
    {
     "interacao": "digitar",
     "prompt": "Quantos quartos formam um saco inteiro?",
     "target": "4",
     "hint": "Em quantas partes iguais o saco foi repartido?",
     "followup": "E quantos quartos formam dois sacos?",
     "exemplos": {
      "aceita": [
       "4",
       "quatro"
      ],
      "rejeita": [
       "1/4",
       "6"
      ]
     },
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF06MA07"
    }
   ]
  }
 },
 {
  "n": 9,
  "id": "E09",
  "titulo": "As etiquetas da forja",
  "focoLucas": "Conferir 6/8 m=3/4 m e outras equivalências; janela digital provisória para sobrepor faixas de mesmo metro e modificar partições.",
  "registroLucas": "SELECIONAR: Se houver sobreposição digital, cópia da previsão e explicação da subamostra; demais etiquetas no caderno.",
  "mediacaoLucas": "Psicofísica/cultural/social; hipercultural condicional: correspondência entre faixa, comprimento e notação.",
  "bncc": [
   "EF06MA07",
   "EF06MA06"
  ],
  "bnccTexto": "EF06MA07; retomada de EF06MA06.",
  "narrativa": {
   "abertura": "Borin volta à Forja das Centelhas com uma lista de peças necessárias à manutenção das passagens. Encontra uma barra marcada 6/8 de metro, mas o registro de encomenda pede 3/4 de metro. Um aprendiz a separou como inadequada. Mira lembra a etiqueta conferida na cozinha e sugere comparar as duas medidas sobre o mesmo metro antes de descartar material.",
   "continuacao": "Outras peças trazem registros em décimos e doze avos. Borin quer saber quando uma escrita mais simples conserva o comprimento. Ele também adverte os colegas: duas peças com a mesma medida podem ter materiais e usos diferentes. Primeiro será conferida a medida; depois, os ferreiros verificarão o restante das especificações.",
   "desfecho": "A forja recupera as peças que haviam sido separadas apenas pela forma de escrever o comprimento. Falta, porém, uma maneira comum de ler as réguas das duas equipes.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "forja",
  "local": "Bancada das etiquetas",
  "guardiao": "Borin, com Mira",
  "metodo": "Duplas, conferência cruzada e saída individual",
  "jogoExistente": null,
  "mecanica3d": "Barras de metal com etiquetas (6/8 m, 4/10 m, 8/12 m, 9/12 m) e um gabarito de 1 metro na bancada. O jogador deita cada barra sobre o gabarito, troca a régua de partição (quartos, quintos, terços, oitavos, décimos, doze avos) e vê a ponta da barra cair sobre o mesmo risco. As barras de mesma medida vão para o mesmo gancho. Proposta do Lucas ainda não implementada: sobreposição digital de faixas do mesmo metro.",
  "coleta": {
   "tipo": "SELECIONAR",
   "instrumento": "Previsão e explicação da sobreposição (subamostra)",
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "Uma barra está marcada 6/8 de metro. O registro de encomenda pede 3/4 de metro. Um aprendiz a separou como inadequada. A barra tem o comprimento pedido?",
    "hint": "Quantos oitavos cabem em um quarto do mesmo metro?",
    "followup": "A medida confere. O que mais os ferreiros ainda precisam verificar na peça?",
    "choices": [
     {
      "text": "Sim. 6/8 m e 3/4 m são o mesmo comprimento.",
      "correct": true
     },
     {
      "text": "Não. 6/8 é maior, porque 6 e 8 são maiores que 3 e 4.",
      "hint": "Deite a barra sobre o metro em quartos. Em que risco a ponta cai?"
     },
     {
      "text": "Não. Oitavos e quartos não podem ser comparados.",
      "hint": "As duas medidas são tiradas do mesmo metro. O que acontece se você repartir cada quarto ao meio?"
     },
     {
      "text": "Só dá para saber derretendo a barra.",
      "hint": "Que instrumento da bancada permite comparar as duas escritas sobre o mesmo metro?"
     }
    ],
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF06MA07",
    "rows": [
     [
      "3/4 m",
      [
       1,
       1,
       1,
       1
      ],
      3
     ],
     [
      "6/8 m",
      [
       1,
       1,
       1,
       1,
       1,
       1,
       1,
       1
      ],
      6
     ]
    ]
   },
   {
    "interacao": "digitar",
    "prompt": "Outra etiqueta diz 4/10 de metro. Escreva essa medida na forma mais simples, sem mudar o comprimento.",
    "rule": "exactFraction",
    "parameters": {
     "target": "2/5"
    },
    "hint": "Por que número você pode dividir o 4 e o 10 ao mesmo tempo?",
    "followup": "Confira sobre o metro: a nova escrita cai no mesmo risco?",
    "exemplos": {
     "aceita": [
      "2/5",
      "4/10 = 2/5",
      "dois quintos"
     ],
     "rejeita": [
      "4/10",
      "1/5",
      "2/10"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Uma barra traz a etiqueta 8/12 de metro. Escreva essa medida na forma mais simples.",
    "rule": "exactFraction",
    "parameters": {
     "target": "2/3"
    },
    "hint": "Qual é o maior número que divide 8 e 12 ao mesmo tempo?",
    "followup": "Uma escrita como 4/6 conserva o comprimento? Ela ainda pode ser simplificada?",
    "exemplos": {
     "aceita": [
      "2/3",
      "8/12 = 4/6 = 2/3"
     ],
     "rejeita": [
      "4/6",
      "8/12",
      "3/2"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "escolha",
    "prompt": "Entre as etiquetas 6/8 m, 8/12 m e 9/12 m, quais duas indicam o mesmo comprimento?",
    "hint": "Qual é a forma mais simples de cada etiqueta?",
    "followup": "Duas peças com a mesma medida são necessariamente iguais em material e uso?",
    "choices": [
     {
      "text": "6/8 m e 9/12 m",
      "correct": true
     },
     {
      "text": "8/12 m e 9/12 m",
      "hint": "As duas usam doze avos. Oito e nove partes iguais dão o mesmo comprimento?"
     },
     {
      "text": "6/8 m e 8/12 m",
      "hint": "Simplifique as duas. Elas chegam à mesma fração?"
     },
     {
      "text": "Nenhuma delas",
      "hint": "Escreva cada etiqueta na forma mais simples e compare."
     }
    ],
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Simplifique a etiqueta 10/15 de metro.",
    "rule": "exactFraction",
    "parameters": {
     "target": "2/3"
    },
    "hint": "Que número divide 10 e 15 ao mesmo tempo?",
    "followup": "Como mostrar no metro que o comprimento não mudou?",
    "exemplos": {
     "aceita": [
      "2/3",
      "10/15 = 2/3"
     ],
     "rejeita": [
      "10/15",
      "1/3",
      "5/3"
     ]
    },
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF06MA07"
   },
   {
    "interacao": "escolha",
    "prompt": "Um aprendiz afirma: \"Simplificar diminui a quantidade, porque os números ficam menores.\" Ele tem razão?",
    "hint": "Quando há menos partes no mesmo metro, cada parte fica maior ou menor?",
    "followup": "Explique ao aprendiz com as tiras do mesmo metro.",
    "choices": [
     {
      "text": "Não. Mudam o número e o tamanho das partes; o comprimento é o mesmo.",
      "correct": true
     },
     {
      "text": "Sim. 2/3 é menos que 10/15.",
      "hint": "Deite as duas medidas sobre o mesmo metro. As pontas ficam em riscos diferentes?"
     },
     {
      "text": "Sim, mas só quando o denominador é ímpar.",
      "hint": "O que acontece com o tamanho de cada parte quando o metro é repartido em menos partes?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA07"
   }
  ]
 },
 {
  "n": 10,
  "id": "E10",
  "titulo": "Uma escala para trabalhar juntos",
  "focoLucas": "Construir denominador comum para quartos e sextos e comparar 12 com 24 subdivisões; janela digital provisória para variar partições de um mesmo metro na régua da forja.",
  "registroLucas": "RECOLHER: Ficha curta: escolha de escala, previsão, observação e explicação; tarefa individual 2/5 e 3/10. Versão sem tela se o recurso digital ainda não estiver disponível.",
  "mediacaoLucas": "Psicofísica/cultural/social; hipercultural condicional: escolha de escala, leitura dinâmica e explicação fora da tela. Janela RA 3.",
  "bncc": [
   "EF06MA07",
   "EF06MA06",
   "EF06MA10"
  ],
  "bnccTexto": "EF06MA07, retomada de EF06MA06 e preparação para EF06MA10.",
  "narrativa": {
   "abertura": "Uma equipe de Borin mede trechos em quartos de metro; outra, em sextos. Quando aproximam as réguas, alguns riscos coincidem e outros não. Os ferreiros propõem dividir todo metro em muitas partes, mas uma régua carregada de riscos pode trazer novas confusões. Aldren pergunta qual subdivisão comum bastaria para ler as duas anotações.",
   "continuacao": "Borin coloca as origens lado a lado. Os Guardiões testam escalas, comparam as que funcionam e escolhem a menor divisão comum útil. A nova régua não muda o tamanho do metro: ela permite registrar as duas medidas na mesma linguagem. Com esse acordo, a equipe poderá reunir os comprimentos de trechos consecutivos no plano da passagem.",
   "desfecho": "A escala comum fica pendurada na bancada da forja. Mira encontra, ao lado do desenho da ponte, uma soma antiga que precisa ser examinada.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "forja",
  "local": "Bancada das réguas",
  "guardiao": "Borin, com Aldren",
  "metodo": "Prever, testar, explicar (ficha individual)",
  "jogoExistente": null,
  "mecanica3d": "Régua da forja: um metro fixo sobre a bancada e uma alavanca que troca o número de partes iguais (2 a 24). As réguas de quartos e de sextos das duas equipes ficam acima, com as origens alinhadas. O jogador prevê, gira a alavanca, vê quais riscos coincidem e registra 3/4 e 1/6 na escala escolhida. O metro nunca muda de tamanho. Depois resolve o último item sem a régua.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "Ficha da escala da forja (previsão, observação, explicação, tarefa sem régua)",
   "janelaRA": 3
  },
  "conquista": null,
  "contexto": {
   "texto": "Borin precisa localizar 3/4 m e 1/6 m na mesma régua de 1 metro.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md"
  },
  "questions": [
   {
    "interacao": "voto",
    "prompt": "Em quantas partes iguais você dividiria 1 metro para marcar as duas medidas?",
    "opcoes": [
     "12 partes",
     "24 partes",
     "outra quantidade"
    ],
    "campoLivre": "outra quantidade",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "prever",
    "skill": "EF06MA07",
    "nota": "Previsão: 12 e 24 funcionam; registrar a escolha, sem certo ou errado."
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Por que escolheu essa escala? Pode escrever ou desenhar.",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "prever",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Em 12 partes: 3/4 = ?",
    "rule": "exactFraction",
    "parameters": {
     "target": "9/12"
    },
    "hint": "Quantos doze avos cabem em um quarto do metro?",
    "followup": "Confira na régua: o risco de 3/4 coincide com qual risco da escala de 12?",
    "exemplos": {
     "aceita": [
      "9/12",
      "3/4 = 9/12"
     ],
     "rejeita": [
      "3/12",
      "8/12",
      "3/4"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "observar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Em 12 partes: 1/6 = ?",
    "rule": "exactFraction",
    "parameters": {
     "target": "2/12"
    },
    "hint": "Quantos doze avos cabem em um sexto do metro?",
    "followup": "Confira na régua de sextos alinhada pela origem.",
    "exemplos": {
     "aceita": [
      "2/12",
      "1/6 = 2/12"
     ],
     "rejeita": [
      "1/12",
      "6/12",
      "1/6"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "observar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Em 24 partes: 3/4 = ?",
    "rule": "exactFraction",
    "parameters": {
     "target": "18/24"
    },
    "hint": "Quantas das 24 partes cabem em um quarto do metro?",
    "followup": "O risco mudou de lugar ou só de nome?",
    "exemplos": {
     "aceita": [
      "18/24"
     ],
     "rejeita": [
      "9/24",
      "3/24",
      "9/12"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "observar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Em 24 partes: 1/6 = ?",
    "rule": "exactFraction",
    "parameters": {
     "target": "4/24"
    },
    "hint": "Quantas das 24 partes cabem em um sexto do metro?",
    "followup": "Compare com o que você registrou na escala de 12.",
    "exemplos": {
     "aceita": [
      "4/24"
     ],
     "rejeita": [
      "2/24",
      "6/24",
      "2/12"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "observar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "O que mudou ao trocar a escala? O que permaneceu no mesmo lugar?",
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "justificar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "digitar",
    "prompt": "Qual é a menor quantidade de partes iguais do metro que permite ler quartos e sextos na mesma régua?",
    "target": "12",
    "hint": "Que escalas você testou em que os riscos de quartos e de sextos coincidiram?",
    "followup": "Por que uma régua com muitos riscos pode trazer novas confusões?",
    "exemplos": {
     "aceita": [
      "12",
      "12 partes"
     ],
     "rejeita": [
      "24",
      "10",
      "6"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA07"
   },
   {
    "interacao": "escolha",
    "prompt": "Em um mesmo metro, compare 2/5 m e 3/10 m. Qual medida é maior?",
    "hint": "Que escala serve para ler quintos e décimos ao mesmo tempo?",
    "followup": "Registre a escala escolhida e explique sem usar a régua.",
    "choices": [
     {
      "text": "2/5 m",
      "correct": true
     },
     {
      "text": "3/10 m",
      "hint": "Escreva 2/5 em décimos. Quantos décimos são?"
     },
     {
      "text": "As duas são iguais",
      "hint": "Dois quintos do metro ocupam quantos décimos?"
     }
    ],
    "fonte": "verbatim",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Escala_Forja_Capitulo10.md",
    "fase": "transferir",
    "skill": "EF06MA07",
    "semRecurso": true
   }
  ]
 },
 {
  "n": 11,
  "id": "E11",
  "titulo": "O plano da passagem",
  "focoLucas": "Estimar e calcular 3/4 m+1/6 m=11/12 m; examinar o erro 4/10.",
  "registroLucas": "CADERNO: Estimativa inicial, representação em escala, parecer sobre erro e saída individual 2/3+1/6.",
  "mediacaoLucas": "Cultural/social/psicofísica: coordenação de denominador comum, grandeza e estimativa.",
  "bncc": [
   "EF06MA10",
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA10 e EF06MA07.",
  "narrativa": {
   "abertura": "No desenho da passagem, dois trechos aparecem um depois do outro: 3/4 de metro e 1/6 de metro. Uma ficha antiga afirma que juntos medem 4/10 de metro. Cael observa que essa medida seria menor do que o primeiro trecho sozinho. Os ferreiros param o trabalho até que o registro seja conferido.",
   "continuacao": "Os Guardiões fazem uma estimativa, levam as duas medidas à escala comum e verificam o total. Se apresentarem um plano coerente, a equipe técnica poderá avaliar os materiais e reabrir a passagem; o cálculo do comprimento, por si só, não substitui essa inspeção. Borin reconhece que sua pressa já o levou a deixar de conferir peças antes de construir. Desta vez ele leva o desenho revisado aos demais ferreiros.",
   "desfecho": "Após a inspeção, a passagem é reaberta. Os ferreiros entregam a quarta ponta azul e a insígnia Elo da Reconstrução. Antes de subir às Colinas, o grupo registra em casa uma soma mais curta para retomar na próxima aula.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "forja",
  "local": "Mesa do plano da passagem",
  "guardiao": "Borin, com Cael e Mira",
  "metodo": "Estimativa, escala comum e parecer sobre o erro",
  "jogoExistente": null,
  "mecanica3d": "O desenho da passagem mostra dois trechos consecutivos, 3/4 m e 1/6 m. O jogador estima, deita os dois trechos ponta com ponta sobre a régua de 12 partes construída no encontro 10 e lê o total. A ficha antiga com 4/10 fica presa ao desenho: o jogador a compara com o primeiro trecho sozinho. O cálculo libera o plano; a reabertura depende da inspeção dos ferreiros.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": {
   "pontaAzul": 4,
   "insignia": "elo-da-reconstrucao"
  },
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "No plano, dois trechos aparecem um depois do outro: 3/4 de metro e 1/6 de metro. Antes de calcular: o total fica em que faixa?",
    "hint": "Quanto falta de 3/4 m para completar 1 metro? Compare essa falta com 1/6 m.",
    "followup": "Guarde a estimativa: ela vai servir para conferir o cálculo.",
    "choices": [
     {
      "text": "Mais que 3/4 m e menos que 1 m",
      "correct": true
     },
     {
      "text": "Menos que 3/4 m",
      "hint": "Juntar um trecho a outro pode dar um comprimento menor que o primeiro?"
     },
     {
      "text": "Mais que 1 m",
      "hint": "Quanto falta de 3/4 m até 1 m? O segundo trecho é maior do que isso?"
     },
     {
      "text": "Exatamente 1 m",
      "hint": "O que falta de 3/4 para completar o metro é 1/6?"
     }
    ],
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF06MA10"
   },
   {
    "interacao": "escolha",
    "prompt": "Uma ficha antiga afirma que os dois trechos juntos medem 4/10 de metro. O que há de errado?",
    "hint": "O total de dois trechos consecutivos pode ser menor do que um deles?",
    "followup": "Em que escala os dois trechos podem ser lidos com partes do mesmo tamanho?",
    "choices": [
     {
      "text": "Somaram numeradores e denominadores; 4/10 m é menos do que o primeiro trecho sozinho.",
      "correct": true
     },
     {
      "text": "Nada. 3 + 1 = 4 e 4 + 6 = 10.",
      "hint": "Compare 4/10 m com 3/4 m. O total pode ser menor que um dos trechos?"
     },
     {
      "text": "O certo seria 4/24, multiplicando os denominadores.",
      "hint": "4/24 de metro é mais ou menos do que 3/4 de metro?"
     },
     {
      "text": "Faltou apenas simplificar para 2/5.",
      "hint": "Simplificar muda o comprimento? 2/5 m continua menor que 3/4 m?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Quanto medem juntos os trechos de 3/4 m e 1/6 m?",
    "target": "11/12",
    "hint": "Como ficam 3/4 e 1/6 na escala de 12 partes?",
    "followup": "O resultado respeita a sua estimativa: mais que 3/4 e menos que 1?",
    "exemplos": {
     "aceita": [
      "11/12",
      "11/12 m",
      "9/12 + 2/12 = 11/12",
      "22/24"
     ],
     "rejeita": [
      "4/10",
      "4/24",
      "1",
      "10/12"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Complete o registro: 2/8 m + 4/8 m.",
    "target": "3/4",
    "hint": "As partes já têm o mesmo tamanho. O que você soma?",
    "followup": "O total pode ser escrito de forma mais simples?",
    "exemplos": {
     "aceita": [
      "6/8",
      "3/4",
      "2/8 + 4/8 = 6/8 = 3/4"
     ],
     "rejeita": [
      "6/16",
      "8/8",
      "2/4"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Complete o registro: 2/3 m + 1/2 m.",
    "rule": "mixedNumber",
    "parameters": {
     "target": "7/6"
    },
    "hint": "Que escala serve para terços e meios?",
    "followup": "O total passou de 1 metro. Quanto passou?",
    "exemplos": {
     "aceita": [
      "7/6",
      "1 1/6",
      "4/6 + 3/6 = 7/6"
     ],
     "rejeita": [
      "3/5",
      "3/6",
      "1"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Sem a régua: 2/3 m + 1/6 m.",
    "target": "5/6",
    "hint": "Como escrever 2/3 em sextos?",
    "followup": "Justifique por que os sextos podem ser somados.",
    "exemplos": {
     "aceita": [
      "5/6",
      "4/6 + 1/6 = 5/6",
      "10/12"
     ],
     "rejeita": [
      "3/9",
      "3/6",
      "1"
     ]
    },
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF06MA10"
   }
  ],
  "temaBreve": {
   "titulo": "Trechos para a passagem",
   "questions": [
    {
     "interacao": "digitar",
     "prompt": "Para registrar dois trechos consecutivos de uma passagem, Borin anota 1/2 m e 1/4 m. Que comprimento total foi planejado?",
     "target": "3/4",
     "hint": "Como escrever 1/2 em quartos?",
     "followup": "O total é mais ou menos do que 1 metro?",
     "exemplos": {
      "aceita": [
       "3/4",
       "3/4 m",
       "2/4 + 1/4 = 3/4"
      ],
      "rejeita": [
       "2/6",
       "1/3",
       "1"
      ]
     },
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF06MA10",
     "rows": [
      [
       "1 metro",
       [
        1,
        1,
        1,
        1
       ],
       3
      ]
     ]
    }
   ]
  }
 },
 {
  "n": 12,
  "id": "E12",
  "titulo": "A corda que ainda temos",
  "focoLucas": "Representar 1 1/2 m−2/3 m e conferir por adição; resolver 7/8−1/4 individualmente.",
  "registroLucas": "CADERNO: Previsão, tira ou esquema, cálculo e conferência individual.",
  "mediacaoLucas": "Psicofísica/cultural: retirada, conservação da unidade e operação inversa.",
  "bncc": [
   "EF06MA10",
   "EF06MA07"
  ],
  "bnccTexto": "EF06MA10 e EF06MA07.",
  "narrativa": {
   "abertura": "Nas Colinas, Cael mostra rolos de corda reservados para prender placas de sinalização. Uma patrulha anotou o comprimento original de um rolo e a medida já retirada. Outra equipe pediu o restante para marcar um desvio, mas Cael não quer prometer material sem saber quanto há disponível. As cordas curtas servem às placas e aos modelos do posto, não à sustentação de viajantes.",
   "continuacao": "A soma conferida na forja ajuda a pensar no problema ao contrário. Os Guardiões estimam a sobra, representam as retiradas em relação ao mesmo metro e verificam se as partes recompõem o rolo inicial. Cael, acostumado a decidir rapidamente à distância, espera a conferência antes de responder à patrulha.",
   "desfecho": "O pedido pode ser atendido com a medida efetivamente disponível. Quando os registros das patrulhas são reunidos, aparecem outras contas feitas às pressas.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "colinas",
  "local": "Posto das cordas",
  "guardiao": "Cael",
  "metodo": "Previsão, tira e conferência por adição",
  "jogoExistente": null,
  "mecanica3d": "Rolo de corda de 1 1/2 m estendido sobre uma bancada graduada em sextos. O jogador estima a sobra, corta 2/3 m e mede o restante. Depois emenda as duas partes para conferir se recompõem o rolo. As cordas são de placas e modelos do posto, não de sustentação.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "De um rolo de 1 1/2 m, a patrulha retira 2/3 m. Antes de calcular: a sobra é maior ou menor que 1 metro?",
    "hint": "A retirada, 2/3 m, é mais ou menos do que meio metro?",
    "followup": "Guarde a estimativa para conferir o cálculo.",
    "choices": [
     {
      "text": "Menor que 1 m",
      "correct": true
     },
     {
      "text": "Maior que 1 m",
      "hint": "O que se retira é mais ou menos do que meio metro?"
     },
     {
      "text": "Exatamente 1 m",
      "hint": "Para sobrar 1 m, quanto teria sido retirado? É o mesmo que 2/3 m?"
     }
    ],
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "De um rolo de 1 1/2 m, a patrulha retira 2/3 m. Quanto resta?",
    "target": "5/6",
    "hint": "Como escrever 1 1/2 e 2/3 em sextos do mesmo metro?",
    "followup": "Confira: a retirada mais a sobra recompõem o rolo?",
    "exemplos": {
     "aceita": [
      "5/6",
      "5/6 m",
      "9/6 - 4/6 = 5/6",
      "10/12"
     ],
     "rejeita": [
      "1/3",
      "1 1/6",
      "1/6"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Conferência: quanto dá 2/3 m + 5/6 m?",
    "rule": "mixedNumber",
    "parameters": {
     "target": "3/2"
    },
    "hint": "Como escrever 2/3 em sextos?",
    "followup": "O total é o comprimento do rolo inicial?",
    "exemplos": {
     "aceita": [
      "1 1/2",
      "9/6",
      "3/2",
      "1 3/6"
     ],
     "rejeita": [
      "7/9",
      "7/6",
      "1"
     ]
    },
    "fonte": "adaptado",
    "fase": "conferir",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Qual é a diferença entre um pedaço de 5/6 m e outro de 1/2 m?",
    "target": "1/3",
    "hint": "Como escrever 1/2 em sextos?",
    "followup": "A resposta pode ser escrita de forma mais simples?",
    "exemplos": {
     "aceita": [
      "1/3",
      "2/6",
      "5/6 - 3/6 = 2/6"
     ],
     "rejeita": [
      "4/4",
      "4/6",
      "1/2"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "De um pedaço de 7/8 m, retira-se 1/4 m. Quanto sobra?",
    "target": "5/8",
    "hint": "Como escrever 1/4 em oitavos?",
    "followup": "Confira somando a sobra com a retirada.",
    "exemplos": {
     "aceita": [
      "5/8",
      "5/8 m",
      "7/8 - 2/8 = 5/8"
     ],
     "rejeita": [
      "6/4",
      "6/8",
      "3/4"
     ]
    },
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF06MA10"
   }
  ]
 },
 {
  "n": 13,
  "id": "E13",
  "titulo": "Os registros das patrulhas",
  "focoLucas": "Analisar três cartões de procedimentos, incluindo um correto, e produzir pareceres.",
  "registroLucas": "CADERNO: Parecer individual inicial, parecer do grupo, revisão após troca e estratégia pessoal de conferência.",
  "mediacaoLucas": "Social/cultural: explicar o passo exato, distinguir erro de forma equivalente.",
  "bncc": [
   "EF06MA07",
   "EF06MA10"
  ],
  "bnccTexto": "EF06MA07 e EF06MA10.",
  "narrativa": {
   "abertura": "As patrulhas entregam três cartões com cálculos usados para distribuir materiais. Um deles é de Cael. Ele se dispõe a refazer tudo, mas Mira propõe primeiro localizar o ponto exato de cada decisão: talvez haja um erro na transformação das partes, talvez uma resposta esteja correta e apenas possa ser escrita de outra forma.",
   "continuacao": "Cada Guardião examina um cartão antes de conversar com o grupo. Depois as equipes trocam pareceres, mantendo visíveis os passos que estavam certos e explicando qualquer correção. Para Cael, aceitar a revisão feita por outra pessoa se torna parte do trabalho de proteger as travessias. Uma correção útil permite que a patrulha saiba como evitar o mesmo engano no próximo registro.",
   "desfecho": "Com as anotações revisadas, o posto pode preparar a expedição: será preciso separar placas e pedaços de corda, mas essas duas tarefas usam unidades diferentes.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "colinas",
  "local": "Mesa das patrulhas",
  "guardiao": "Cael, com Mira",
  "metodo": "Análise de erros e troca de pareceres",
  "jogoExistente": null,
  "mecanica3d": "Três cartões de cálculo pregados num quadro. O jogador toca no passo exato em que acha que está o erro (cada linha do cartão é clicável), escreve o parecer e carimba \"conferido\" ou \"rever\". O cartão C está correto: carimbar \"rever\" nele devolve a pergunta \"o que exatamente está errado?\".",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "Cartão A: 1/2 + 1/3 = 2/5. Qual é o seu parecer?",
    "hint": "O total do cartão é maior ou menor do que a primeira parcela?",
    "followup": "Como a patrulha evitaria o mesmo engano no próximo registro?",
    "choices": [
     {
      "text": "Incorreto. Somaram numeradores e denominadores; 2/5 é menos do que 1/2.",
      "correct": true
     },
     {
      "text": "Correto.",
      "hint": "O total de duas medidas pode ser menor do que uma delas? Compare 2/5 com 1/2."
     },
     {
      "text": "Incorreto. Faltou simplificar.",
      "hint": "2/5 pode ser simplificado? O problema está na forma ou no valor?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Corrija o cartão A: 1/2 + 1/3.",
    "target": "5/6",
    "hint": "Em que partes de mesmo tamanho você escreve meios e terços?",
    "followup": "O resultado é maior que 1/2 e menor que 1?",
    "exemplos": {
     "aceita": [
      "5/6",
      "3/6 + 2/6 = 5/6"
     ],
     "rejeita": [
      "2/5",
      "2/6",
      "1"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "escolha",
    "prompt": "Cartão B: 3/4 − 1/6 = 9/12 − 1/12 = 8/12. Em que passo está o erro?",
    "hint": "Quantos doze avos cabem em um quarto do metro? E em um sexto?",
    "followup": "Mantenha visíveis os passos que estavam certos ao escrever a correção.",
    "choices": [
     {
      "text": "Na transformação de 1/6: um sexto são 2/12, não 1/12.",
      "correct": true
     },
     {
      "text": "Na transformação de 3/4 em 9/12.",
      "hint": "Quantos doze avos cabem em um quarto? E em três quartos?"
     },
     {
      "text": "Na subtração 9/12 − 1/12.",
      "hint": "Essa subtração, do jeito que está escrita, foi feita corretamente?"
     },
     {
      "text": "Não há erro: 8/12 = 2/3.",
      "hint": "Confira cada transformação. Um sexto do metro ocupa quantos doze avos?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Corrija o cartão B: 3/4 − 1/6.",
    "target": "7/12",
    "hint": "Como ficam 3/4 e 1/6 em doze avos?",
    "followup": "Confira somando a sobra com 1/6.",
    "exemplos": {
     "aceita": [
      "7/12",
      "9/12 - 2/12 = 7/12"
     ],
     "rejeita": [
      "8/12",
      "2/3",
      "2/2"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "escolha",
    "prompt": "Cartão C: 2/8 + 4/8 = 6/8. Qual é o seu parecer?",
    "hint": "As parcelas já estão em partes do mesmo tamanho?",
    "followup": "Qual é a diferença entre um erro e uma forma equivalente?",
    "choices": [
     {
      "text": "Correto. 3/4 é outra forma de escrever o mesmo total, não uma correção obrigatória.",
      "correct": true
     },
     {
      "text": "Incorreto. O certo é 6/16.",
      "hint": "As partes já têm o mesmo tamanho. O tamanho delas muda quando você as junta?"
     },
     {
      "text": "Incorreto. A resposta tinha de ser 3/4.",
      "hint": "6/8 e 3/4 indicam comprimentos diferentes?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   }
  ]
 },
 {
  "n": 14,
  "id": "E14",
  "titulo": "Preparar a expedição",
  "focoLucas": "Resolver 3/4 de 24 placas e quatro trechos de 3/8 m; distinguir coleção e comprimento.",
  "registroLucas": "CADERNO: Arranjo de fichas e registro individual 2/3 de 18 placas com definição do inteiro.",
  "mediacaoLucas": "Psicofísica/cultural/social: unidade de referência e sentidos distintos de multiplicação.",
  "bncc": [
   "EF06MA09",
   "EF07MA11"
  ],
  "bnccTexto": "EF06MA09 para fração de quantidade com resultado natural; ampliação ligada à EF07MA11 para natural vezes fração.",
  "narrativa": {
   "abertura": "Mira lê duas ordens deixadas sobre a mesa. A primeira pede três quartos das 24 placas do estoque. A segunda pede quatro pedaços de corda, cada um medindo 3/8 de metro. Um patrulheiro começa a tratar as duas instruções como se fossem a mesma conta. Cael pergunta o que significa 'um inteiro' em cada caso.",
   "continuacao": "Os Guardiões organizam a coleção de placas e, em outra mesa, repetem uma medida de corda. Contar objetos de um conjunto e somar comprimentos não são ações idênticas. O grupo prepara duas etiquetas de entrega, cada uma com a unidade de sua resposta. Antes de instalar as placas, Nara chama a atenção para a bandeira do posto, cuja nova pintura também depende de saber qual região está sendo tomada como referência.",
   "desfecho": "As encomendas ficam separadas e identificadas. A bandeira ainda aguarda uma interpretação cuidadosa de suas instruções.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "colinas",
  "local": "Depósito do posto",
  "guardiao": "Mira e Cael",
  "metodo": "Duas missões e comparação de interpretações",
  "jogoExistente": null,
  "mecanica3d": "Duas mesas. Na primeira, 24 placas de sinalização: o jogador as distribui em quatro grupos iguais e envia três grupos. Na segunda, uma tira graduada em oitavos de metro: o jogador corta e enfileira quatro pedaços de 3/8 m e lê o total. Cada mesa recebe uma etiqueta de entrega com a unidade da resposta (placas ou metros).",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "A primeira ordem pede três quartos das 24 placas do estoque. Quantas placas são enviadas?",
    "target": "18",
    "hint": "Em quantos grupos iguais o denominador manda organizar as 24 placas?",
    "followup": "Quantas placas ficam no estoque?",
    "exemplos": {
     "aceita": [
      "18",
      "18 placas",
      "24 : 4 = 6, 3 x 6 = 18"
     ],
     "rejeita": [
      "6",
      "3/4",
      "8"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA09",
    "collection": {
     "count": 24,
     "label": "Placas do estoque"
    }
   },
   {
    "interacao": "digitar",
    "prompt": "Quantas placas restam no estoque?",
    "target": "6",
    "hint": "Quantos grupos de placas não foram enviados?",
    "followup": "As placas enviadas e as que restam recompõem as 24?",
    "exemplos": {
     "aceita": [
      "6",
      "6 placas"
     ],
     "rejeita": [
      "18",
      "1/4",
      "8"
     ]
    },
    "fonte": "adaptado",
    "fase": "conferir",
    "skill": "EF06MA09",
    "collection": {
     "count": 24,
     "label": "Placas do estoque"
    }
   },
   {
    "interacao": "digitar",
    "prompt": "A segunda ordem pede quatro pedaços de corda, cada um medindo 3/8 de metro. Quantos metros de corda são necessários ao todo?",
    "rule": "mixedNumber",
    "parameters": {
     "target": "3/2"
    },
    "hint": "Enfileire os quatro pedaços. Quantos oitavos de metro você tem ao todo?",
    "followup": "O total passou de 1 metro? Quanto?",
    "exemplos": {
     "aceita": [
      "12/8",
      "1 1/2",
      "1 4/8",
      "3/2",
      "1,5"
     ],
     "rejeita": [
      "3/32",
      "12/32",
      "7/8",
      "12"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF07MA11",
    "ampliacao": true
   },
   {
    "interacao": "escolha",
    "prompt": "Um patrulheiro tratou as duas ordens como se fossem a mesma conta. O que significa \"um inteiro\" em cada caso?",
    "hint": "Que unidade vai escrita em cada etiqueta de entrega?",
    "followup": "Contar objetos de um conjunto e somar comprimentos são a mesma ação?",
    "choices": [
     {
      "text": "Na primeira, o inteiro é a coleção de 24 placas; na segunda, é 1 metro de corda.",
      "correct": true
     },
     {
      "text": "Nas duas, o inteiro é 24.",
      "hint": "A corda é medida em placas ou em metros?"
     },
     {
      "text": "Nas duas, o inteiro é 1 metro.",
      "hint": "Três quartos de 24 placas é uma medida de comprimento?"
     },
     {
      "text": "Na primeira é 3/4 e na segunda é 3/8.",
      "hint": "As frações dizem que parte tomar. Parte de quê, em cada ordem?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA09"
   },
   {
    "interacao": "digitar",
    "prompt": "Outra patrulha pede 2/3 de 18 placas. Quantas placas são?",
    "target": "12",
    "hint": "Em quantos grupos iguais você organiza as 18 placas?",
    "followup": "Defina o inteiro antes de responder: 18 placas ou 1 placa?",
    "exemplos": {
     "aceita": [
      "12",
      "12 placas"
     ],
     "rejeita": [
      "6",
      "2/3",
      "9"
     ]
    },
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF06MA09",
    "collection": {
     "count": 18,
     "label": "Placas da patrulha"
    }
   }
  ]
 },
 {
  "n": 15,
  "id": "E15",
  "titulo": "A bandeira do posto",
  "focoLucas": "Encontrar metade de 2/3 de uma bandeira por malha; ampliar para 2/3 de 3/4.",
  "registroLucas": "CADERNO: Malha com duas camadas de cor e saída individual 1/3 de 3/5, com frase “metade de quê?”.",
  "mediacaoLucas": "Psicofísica/cultural: referência intermediária e interseção de regiões.",
  "bncc": [
   "EF06MA07",
   "EF07MA11"
  ],
  "bnccTexto": "EF06MA07 como retomada; ampliação articulada à EF07MA11.",
  "narrativa": {
   "abertura": "O posto quer assinalar em dourado metade da região azul da bandeira. Essa região azul ocupa dois terços da bandeira inteira. Um desenho apressado colore metade de toda a bandeira; outro pinta dois terços mais uma metade. Nara interrompe a pintura e pede que os Guardiões indiquem em cada passo qual é a parte observada.",
   "continuacao": "Num retângulo dividido em partes iguais, o grupo destaca primeiro a região azul e então procura sua metade. A área dourada deve ser descrita em relação à bandeira completa, pois será esse o desenho enviado aos outros postos. O procedimento também permite discutir quantidades de objetos, como as placas da patrulha, sem confundir a área pintada com uma coleção.",
   "desfecho": "A bandeira recebe uma proposta verificável. Cael convida os Guardiões à oficina de medidas; para aquecer a discussão, deixa uma pequena revisão da bandeira e das placas para casa.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "colinas",
  "local": "Cavalete da bandeira do posto",
  "guardiao": "Nara, com Cael",
  "metodo": "Malha em duplas e saída individual",
  "jogoExistente": null,
  "mecanica3d": "Bandeira esticada num cavalete com malha 3 × 2. O jogador pinta de azul 2/3 da bandeira (duas colunas) e depois passa o dourado sobre metade da região azul. As células com as duas camadas brilham: a resposta é a interseção, descrita em relação à bandeira inteira. Uma segunda bandeira tem malha 4 × 3.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": null,
  "questions": [
   {
    "interacao": "escolha",
    "prompt": "O posto quer assinalar em dourado metade da região azul. A região azul ocupa dois terços da bandeira. Um desenho apressado pintou de dourado metade de toda a bandeira. O que ele confundiu?",
    "hint": "Metade de quê?",
    "followup": "A resposta deve ser maior ou menor do que a parte azul?",
    "choices": [
     {
      "text": "A metade pedida é da região azul, não da bandeira inteira.",
      "correct": true
     },
     {
      "text": "Nada. Metade é metade.",
      "hint": "Metade de quê? Leia de novo qual região o posto quer dividir."
     },
     {
      "text": "Devia ter pintado dois terços mais uma metade.",
      "hint": "A parte dourada fica dentro da região azul. Ela pode ser maior do que a região azul?"
     }
    ],
    "fonte": "adaptado",
    "fase": "prever",
    "skill": "EF07MA11",
    "ampliacao": true
   },
   {
    "interacao": "digitar",
    "prompt": "Metade da região azul, que ocupa 2/3 da bandeira, será dourada. Que fração da bandeira inteira fica dourada?",
    "target": "1/3",
    "hint": "Na malha de 6 células, quantas são azuis? Quantas dessas ficam douradas?",
    "followup": "Descreva a área dourada em relação à bandeira completa.",
    "exemplos": {
     "aceita": [
      "1/3",
      "2/6",
      "um terço"
     ],
     "rejeita": [
      "1/2",
      "7/6",
      "2/3",
      "1/6"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF07MA11",
    "ampliacao": true,
    "malha": {
     "colunas": 3,
     "linhas": 2,
     "primeira": "2/3",
     "segunda": "1/2"
    }
   },
   {
    "interacao": "digitar",
    "prompt": "Na segunda bandeira, a região azul ocupa 3/4 e o posto quer dourar 2/3 dessa região. Que fração da bandeira inteira fica dourada?",
    "target": "1/2",
    "hint": "Na malha 4 × 3, quantas células são azuis? Quantas delas recebem o dourado?",
    "followup": "A resposta é a interseção das duas condições ou a união das cores?",
    "exemplos": {
     "aceita": [
      "1/2",
      "6/12",
      "metade"
     ],
     "rejeita": [
      "5/7",
      "17/12",
      "2/3"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF07MA11",
    "ampliacao": true,
    "malha": {
     "colunas": 4,
     "linhas": 3,
     "primeira": "3/4",
     "segunda": "2/3"
    }
   },
   {
    "interacao": "digitar",
    "prompt": "Sem a malha pronta: quanto é 1/3 de 3/5 de uma bandeira?",
    "target": "1/5",
    "hint": "Se a bandeira tem 5 faixas iguais e 3 são azuis, quanto é a terça parte dessas 3?",
    "followup": "Um terço de quê? Escreva a frase completa.",
    "exemplos": {
     "aceita": [
      "1/5",
      "3/15",
      "um quinto"
     ],
     "rejeita": [
      "4/8",
      "1/15",
      "3/5"
     ]
    },
    "fonte": "adaptado",
    "fase": "transferir",
    "skill": "EF07MA11",
    "ampliacao": true
   }
  ],
  "temaBreve": {
   "titulo": "A bandeira e as placas",
   "questions": [
    {
     "interacao": "digitar",
     "prompt": "Na bandeira do posto, metade da região azul, que corresponde a 2/3 da bandeira, será dourada. Que fração da bandeira inteira ficará dourada?",
     "target": "1/3",
     "hint": "Num retângulo dividido em seis partes iguais, quantas são azuis?",
     "followup": "Metade de quê?",
     "exemplos": {
      "aceita": [
       "1/3",
       "2/6"
      ],
      "rejeita": [
       "1/2",
       "2/3"
      ]
     },
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF07MA11",
     "ampliacao": true,
     "malha": {
      "colunas": 3,
      "linhas": 2,
      "primeira": "2/3",
      "segunda": "1/2"
     }
    },
    {
     "interacao": "digitar",
     "prompt": "Depois, a patrulha pretende marcar 3/4 de 16 placas: quantas placas serão marcadas?",
     "target": "12",
     "hint": "Em quantos grupos iguais você organiza as 16 placas?",
     "followup": "Qual é o inteiro desta pergunta?",
     "exemplos": {
      "aceita": [
       "12",
       "12 placas"
      ],
      "rejeita": [
       "4",
       "3/4"
      ]
     },
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "transferir",
     "skill": "EF06MA09",
     "collection": {
      "count": 16,
      "label": "Placas da patrulha"
     }
    },
    {
     "interacao": "aberta",
     "aberta": true,
     "prompt": "Explique por que as respostas usam inteiros de referência diferentes.",
     "fonte": "verbatim",
     "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Sequencia_20_Capitulos_atualizada.md",
     "fase": "justificar",
     "skill": "EF06MA09"
    }
   ]
  }
 },
 {
  "n": 16,
  "id": "E16",
  "titulo": "Oficina de Cael",
  "focoLucas": "Ficha oficial: uma corda de 1 metro, duas retiradas distintas escolhidas da lista aprovada, sobra não negativa; autoria, resolução pelo par, correção e retomada.",
  "registroLucas": "RECOLHER: Duas fichas da rodada por papéis, solução de referência, devolutiva e registro individual de conferência por recomposição.",
  "mediacaoLucas": "Social/cultural/psicofísica: equivalência, adição das retiradas e subtração. Janela RA 4.",
  "bncc": [
   "EF06MA10",
   "EF06MA07",
   "EF06MA06"
  ],
  "bnccTexto": "EF06MA10, EF06MA07 e retomada de EF06MA06.",
  "narrativa": {
   "abertura": "Cael mostra páginas de seu caderno com marcas, contas refeitas e comentários de companheiros. Os patrulheiros usam instruções escritas por pessoas que nem sempre estarão presentes para explicá-las. Se um registro disser apenas 'corte a corda', haverá dúvidas sobre quanto retirar e sobre o que restará. Por isso, a oficina seguirá a ficha 'As medidas de Cael', com um metro inicial e duas medidas de corda retiradas para prender placas diferentes.",
   "continuacao": "Cada Guardião escolhe medidas permitidas pela ficha e verifica, antes da troca, se as duas retiradas cabem no metro. Um colega resolve a situação; o autor examina a resposta e explica sua devolutiva. Quem recebeu a ficha pode manter ou rever a estratégia, desde que justifique. Cael ressalta que cada retirada é medida sobre o metro inicial: a segunda medida não é uma fração do pedaço que sobrou da primeira.",
   "desfecho": "Os registros permitem organizar a travessia sinalizada. A quinta ponta azul é recuperada e o grupo recebe a insígnia Marca da Travessia. Restam a ponta guardada pelo rei e o núcleo violeta que Selena levou à Fortaleza do Eclipse.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "colinas",
  "local": "Oficina de medidas de Cael",
  "guardiao": "Cael",
  "metodo": "Oficina dos Guardiões: criar, resolver, conferir e retomar",
  "jogoExistente": null,
  "mecanica3d": "Barra de 1 metro com uma corda estendida. O jogador escolhe duas medidas da lista de Cael (denominadores diferentes), o jogo recusa pares que não cabem no metro, e a ficha vai para um Guardião. O jogador recebe a ficha do colega, corta as duas retiradas a partir do metro inicial (a segunda não é fração da sobra), identifica na barra os pedaços usados e a sobra, e confere se tudo recompõe 1 metro.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "Fichas da Oficina de Cael (autoria, resolução, devolutiva e retomada)",
   "janelaRA": 4
  },
  "conquista": {
   "pontaAzul": 5,
   "insignia": "marca-da-travessia"
  },
  "oficina": {
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Oficina_Cael_Capitulo16.md",
   "missao": "Cael precisa conferir as medidas da corda para prender duas placas de uma trilha.",
   "modelo": "“Cael tem uma corda de 1 metro. Ele retira ___ de metro de corda para prender uma placa e ___ de metro de corda para prender outra. Que fração de metro de corda sobra? Mostre os cálculos e represente a corda.”",
   "lista": [
    "1/2",
    "1/3",
    "1/4",
    "2/5",
    "1/6",
    "3/8",
    "5/12"
   ],
   "regra": "Escolha denominadores diferentes. Use uma medida para cada pedaço de corda. Você pode dar nomes aos locais indicados nas placas.",
   "criar": "Escreva o enunciado. No caderno, anote o código e prepare sua resolução de referência antes de trocar. Guarde essa resposta.",
   "resolver": "Mostre as equivalências e os cálculos. Simplifique a resposta, se possível. Na barra de 1 metro, identifique os pedaços usados e a sobra.",
   "conferir": "Compare a resolução do colega com a sua. Explique o que está correto e o que precisa ser revisto. Estratégias diferentes podem funcionar.",
   "criterios": "Confira as equivalências, os cálculos e a simplificação. Os pedaços usados e a sobra completam 1 metro? O desenho confirma a resposta?",
   "retomar": "Leia a devolutiva e apresente sua versão final. Explique por que mudou ou manteve a resposta.",
   "observacao": "Cada fração indica um pedaço retirado do metro inicial, não uma fração do que restou.",
   "pares": [
    {
     "retiradas": [
      "1/2",
      "1/3"
     ],
     "sobra": "1/6"
    },
    {
     "retiradas": [
      "1/2",
      "1/4"
     ],
     "sobra": "1/4"
    },
    {
     "retiradas": [
      "1/2",
      "2/5"
     ],
     "sobra": "1/10"
    },
    {
     "retiradas": [
      "1/2",
      "1/6"
     ],
     "sobra": "1/3"
    },
    {
     "retiradas": [
      "1/2",
      "3/8"
     ],
     "sobra": "1/8"
    },
    {
     "retiradas": [
      "1/2",
      "5/12"
     ],
     "sobra": "1/12"
    },
    {
     "retiradas": [
      "1/3",
      "1/4"
     ],
     "sobra": "5/12"
    },
    {
     "retiradas": [
      "1/3",
      "2/5"
     ],
     "sobra": "4/15"
    },
    {
     "retiradas": [
      "1/3",
      "1/6"
     ],
     "sobra": "1/2"
    },
    {
     "retiradas": [
      "1/3",
      "3/8"
     ],
     "sobra": "7/24"
    },
    {
     "retiradas": [
      "1/3",
      "5/12"
     ],
     "sobra": "1/4"
    },
    {
     "retiradas": [
      "1/4",
      "2/5"
     ],
     "sobra": "7/20"
    },
    {
     "retiradas": [
      "1/4",
      "1/6"
     ],
     "sobra": "7/12"
    },
    {
     "retiradas": [
      "1/4",
      "3/8"
     ],
     "sobra": "3/8"
    },
    {
     "retiradas": [
      "1/4",
      "5/12"
     ],
     "sobra": "1/3"
    },
    {
     "retiradas": [
      "2/5",
      "1/6"
     ],
     "sobra": "13/30"
    },
    {
     "retiradas": [
      "2/5",
      "3/8"
     ],
     "sobra": "9/40"
    },
    {
     "retiradas": [
      "2/5",
      "5/12"
     ],
     "sobra": "11/60"
    },
    {
     "retiradas": [
      "1/6",
      "3/8"
     ],
     "sobra": "11/24"
    },
    {
     "retiradas": [
      "1/6",
      "5/12"
     ],
     "sobra": "5/12"
    },
    {
     "retiradas": [
      "3/8",
      "5/12"
     ],
     "sobra": "5/24"
    }
   ],
   "respostasCalculadas": true
  },
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "Cael tem uma corda de 1 metro. Ele retira 1/2 de metro de corda para prender uma placa e 1/3 de metro de corda para prender outra. Que fração de metro de corda sobra? Mostre os cálculos e represente a corda.",
    "target": "1/6",
    "hint": "Em que partes de mesmo tamanho você escreve as duas retiradas e o metro inteiro?",
    "followup": "Os pedaços usados e a sobra completam 1 metro?",
    "exemplos": {
     "aceita": [
      "1/6",
      "2/12",
      "1 - 3/6 - 2/6 = 1/6"
     ],
     "rejeita": [
      "5/6",
      "2/5",
      "3/5"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Oficina_Cael_Capitulo16.md",
    "fase": "operar",
    "skill": "EF06MA10",
    "rows": [
     [
      "Corda de 1 metro",
      [
       1
      ],
      0
     ]
    ]
   },
   {
    "interacao": "digitar",
    "prompt": "Cael tem uma corda de 1 metro. Ele retira 1/4 de metro de corda para prender uma placa e 2/5 de metro de corda para prender outra. Que fração de metro de corda sobra? Mostre os cálculos e represente a corda.",
    "target": "7/20",
    "hint": "Em que partes de mesmo tamanho você escreve as duas retiradas e o metro inteiro?",
    "followup": "Os pedaços usados e a sobra completam 1 metro?",
    "exemplos": {
     "aceita": [
      "7/20",
      "20/20 - 5/20 - 8/20 = 7/20"
     ],
     "rejeita": [
      "13/20",
      "3/9",
      "6/9"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Oficina_Cael_Capitulo16.md",
    "fase": "operar",
    "skill": "EF06MA10",
    "rows": [
     [
      "Corda de 1 metro",
      [
       1
      ],
      0
     ]
    ]
   },
   {
    "interacao": "digitar",
    "prompt": "Cael tem uma corda de 1 metro. Ele retira 3/8 de metro de corda para prender uma placa e 1/6 de metro de corda para prender outra. Que fração de metro de corda sobra? Mostre os cálculos e represente a corda.",
    "target": "11/24",
    "hint": "Em que partes de mesmo tamanho você escreve as duas retiradas e o metro inteiro?",
    "followup": "Os pedaços usados e a sobra completam 1 metro?",
    "exemplos": {
     "aceita": [
      "11/24",
      "22/48"
     ],
     "rejeita": [
      "13/24",
      "4/14",
      "10/14"
     ]
    },
    "fonte": "verbatim-modelo",
    "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/Ficha_Oficina_Cael_Capitulo16.md",
    "fase": "operar",
    "skill": "EF06MA10",
    "rows": [
     [
      "Corda de 1 metro",
      [
       1
      ],
      0
     ]
    ]
   }
  ]
 },
 {
  "n": 17,
  "id": "E17",
  "titulo": "Os registros da Fortaleza",
  "focoLucas": "Avaliar três fichas do plano de Selena (tempo, corda e placas); escrever parecer comunicável às comunidades.",
  "registroLucas": "CADERNO: Parecer coletivo com versões e justificativa individual de uma ficha.",
  "mediacaoLucas": "Social/cultural: validação por evidências, unidades e revisão de decisões.",
  "bncc": [
   "EF06MA07",
   "EF06MA10",
   "EF06MA09"
  ],
  "bnccTexto": "EF06MA07, EF06MA10 e EF06MA09 na ficha C.",
  "narrativa": {
   "abertura": "Selena aguarda os Guardiões diante do núcleo violeta. Do alto da fortaleza, mostra caminhos que continuaram sem reparo mesmo depois de vinte anos. Recorda pedidos ignorados pelo antigo conselho e pergunta o que impedirá que a restauração favoreça novamente apenas as regiões próximas ao castelo. Aldren reconhece que a injustiça existiu; Lia responde que o grupo veio ouvir também quem vive nas rotas que serão reabertas.",
   "continuacao": "Selena apresenta três registros do plano: tempo de uma rota, corda restante e quantidade de placas. Alguns precisam de correção; outros já estão certos. Exige que os Guardiões justifiquem cada parecer e digam como as comunidades poderão conferir as futuras decisões. Mira, que aprendeu muito com Selena, sustenta suas perguntas sem esconder essa história. Nenhum cálculo, sozinho, decide quem deve controlar o Coração.",
   "desfecho": "Ao ouvir o parecer fundamentado e a proposta de participação das regiões, Selena entrega o núcleo para que seja levado ao castelo. Ela aceita comparecer à reunião de reconstrução, embora ainda discorde de parte do plano. O acordo sobre o uso do Coração terá de ser construído ali.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "eclipse",
  "local": "Alto da Fortaleza do Eclipse, diante do núcleo violeta",
  "guardiao": "Selena, com Mira, Lia e Aldren",
  "metodo": "Parecer coletivo com justificativa individual",
  "jogoExistente": null,
  "mecanica3d": "Sem combate. Selena apresenta três registros do plano em folhas suspensas pela luz violeta: tempo de uma rota, corda restante e placas. O jogador examina cada um com os instrumentos da jornada (relógio de doze marcas, corda sobre a barra, placas em grupos) e escolhe \"confirmar\" ou \"corrigir\", sempre com a evidência. Depois escreve como as comunidades poderão conferir as decisões. Selena entrega o núcleo ao ouvir o parecer, não por ter sido vencida.",
  "coleta": {
   "tipo": "CADERNO",
   "instrumento": null,
   "janelaRA": null
  },
  "conquista": {
   "nucleoVioleta": true,
   "insignia": null
  },
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "Ficha A, tempo de uma rota: um trecho leva 3/4 de hora e o seguinte leva 1/6 de hora. Quanto tempo leva a rota?",
    "target": "11/12",
    "hint": "Em que partes da hora você lê quartos e sextos ao mesmo tempo?",
    "followup": "O plano reserva 1 hora. Sobra margem?",
    "exemplos": {
     "aceita": [
      "11/12",
      "11/12 h",
      "9/12 + 2/12 = 11/12"
     ],
     "rejeita": [
      "4/10",
      "1",
      "10/12"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "escolha",
    "prompt": "O plano de Selena reserva 1 hora para essa rota, sem contar paradas. Qual é o seu parecer?",
    "hint": "Quantos doze avos formam a hora inteira?",
    "followup": "Que evidência você mostraria às comunidades?",
    "choices": [
     {
      "text": "Confirmar: 11/12 h cabem em 1 hora, com margem de 1/12 h.",
      "correct": true
     },
     {
      "text": "Corrigir: o tempo passa de 1 hora.",
      "hint": "Onze doze avos de hora é mais ou menos do que doze doze avos?"
     },
     {
      "text": "Confirmar: a rota leva exatamente 1 hora.",
      "hint": "Quanto falta de 11/12 h para completar a hora?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Ficha B, corda restante: de 5/4 m foram retirados 2/3 m. Quanto resta?",
    "target": "7/12",
    "hint": "Como escrever 5/4 e 2/3 em doze avos?",
    "followup": "Confira somando a sobra com a retirada.",
    "exemplos": {
     "aceita": [
      "7/12",
      "7/12 m",
      "15/12 - 8/12 = 7/12"
     ],
     "rejeita": [
      "1/2",
      "3/1",
      "3/12"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "escolha",
    "prompt": "O registro de Selena previa 1/2 m de corda restante. Qual é o seu parecer?",
    "hint": "Quantos doze avos formam meio metro?",
    "followup": "O que está correto no registro e o que deve mudar?",
    "choices": [
     {
      "text": "Corrigir: restam 7/12 m, um pouco mais do que 1/2 m.",
      "correct": true
     },
     {
      "text": "Confirmar: 7/12 e 1/2 são a mesma medida.",
      "hint": "Quantos doze avos formam meio metro?"
     },
     {
      "text": "Corrigir: resta menos do que 1/2 m.",
      "hint": "7/12 é mais ou menos do que 6/12?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "escolha",
    "prompt": "Ficha C, placas: o registro diz que 2/3 de 24 placas são 16 placas. Qual é o seu parecer?",
    "hint": "Em quantos grupos iguais você organiza as 24 placas?",
    "followup": "Nem todo registro de Selena precisa de correção. Como você mostra que este está certo?",
    "choices": [
     {
      "text": "Confirmar: 24 em três grupos iguais dá 8 por grupo; dois grupos são 16.",
      "correct": true
     },
     {
      "text": "Corrigir: são 8 placas.",
      "hint": "Oito é um grupo. Quantos grupos a fração pede?"
     },
     {
      "text": "Corrigir: são 18 placas.",
      "hint": "Em quantos grupos iguais o denominador 3 organiza as 24 placas?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA09",
    "collection": {
     "count": 24,
     "label": "Placas do plano"
    }
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Como as comunidades poderão conferir as futuras decisões sobre o Coração? Escreva uma proposta.",
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA10"
   }
  ]
 },
 {
  "n": 18,
  "id": "E18",
  "titulo": "O pacto da reconstrução",
  "focoLucas": "Integrar fração de 24 placas, soma/subtração de cordas e metade de 3/4 de um painel; recompor o Coração.",
  "registroLucas": "SELECIONAR: Fotografia pontual da síntese individual dos participantes focais, se necessária; plano coletivo permanece na turma.",
  "mediacaoLucas": "Psicofísica/social/cultural; comparar uso espontâneo de ideias das etapas anteriores.",
  "bncc": [
   "EF06MA07",
   "EF06MA09",
   "EF06MA10",
   "EF06MA08",
   "EF07MA11"
  ],
  "bnccTexto": "EF06MA07, EF06MA09, EF06MA10; EF06MA08 apenas se a reta for retomada; multiplicação de frações como ampliação ligada à EF07MA11.",
  "narrativa": {
   "abertura": "Representantes das regiões chegam ao Castelo da Aurora com mapas marcados, pedidos antigos e propostas novas. O rei apresenta a sexta ponta azul, conservada desde a noite da fragmentação. Antes de juntar as peças ao núcleo, solicita um primeiro plano de manutenção que possa ser lido e questionado por todos: placas para os caminhos, corda para trechos distintos e um painel que identifique a área reservada a cada tarefa.",
   "continuacao": "Os Guardiões examinam as quantidades e anotam o inteiro de referência em cada registro. Equipes de outras regiões conferem o plano e indicam onde uma explicação ainda precisa ficar mais clara. Selena vê que uma objeção pode corrigir uma escolha sem impedir a reconstrução. O conselho aceita publicar os registros, ouvir as comunidades afetadas e rever prioridades quando os caminhos mudarem. A restauração não apagará vinte anos de perdas, mas permitirá que a próxima decisão seja compartilhada.",
   "desfecho": "As seis pontas azuis se unem ao núcleo violeta. No mapa, as rotas recuperadas voltam a se ligar ao Castelo da Aurora e umas às outras. Os Guardiões recebem a quinta insígnia, vinculada ao pacto coletivo. Cada estudante escolhe um registro da jornada que hoje conseguiria explicar de outro modo.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "castelo",
  "local": "Salão do Castelo da Aurora, com os representantes das regiões",
  "guardiao": "Todos os Guardiões, o rei e Selena",
  "metodo": "Tarefa integradora com conferência entre equipes",
  "jogoExistente": null,
  "mecanica3d": "Mesa do pacto com três fichas do primeiro plano de manutenção: placas, corda e painel. O jogador resolve cada uma com o instrumento correspondente e escreve em cada ficha o inteiro de referência e a unidade. Representantes de outras regiões apontam onde a explicação precisa ficar mais clara. Com as três fichas publicadas, o rei abre o cofre da sexta ponta e as seis pontas azuis se unem ao núcleo violeta.",
  "coleta": {
   "tipo": "SELECIONAR",
   "instrumento": "Síntese individual dos participantes focais, se necessária",
   "janelaRA": null
  },
  "conquista": {
   "pontaAzul": 6,
   "coracaoRecomposto": true,
   "insignia": "coracao-de-numeraria"
  },
  "questions": [
   {
    "interacao": "digitar",
    "prompt": "Ficha A: das 24 placas do plano, 3/4 serão enviadas aos caminhos. Quantas placas são enviadas?",
    "target": "18",
    "hint": "Em quantos grupos iguais você organiza as 24 placas?",
    "followup": "Qual é o inteiro desta ficha?",
    "exemplos": {
     "aceita": [
      "18",
      "18 placas"
     ],
     "rejeita": [
      "6",
      "3/4",
      "8"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA09",
    "collection": {
     "count": 24,
     "label": "Placas do plano"
    }
   },
   {
    "interacao": "digitar",
    "prompt": "Quantas placas o castelo mantém?",
    "target": "6",
    "hint": "Quantos grupos não foram enviados?",
    "followup": "Confira: enviadas e mantidas recompõem as 24?",
    "exemplos": {
     "aceita": [
      "6",
      "6 placas"
     ],
     "rejeita": [
      "18",
      "1/4"
     ]
    },
    "fonte": "adaptado",
    "fase": "conferir",
    "skill": "EF06MA09"
   },
   {
    "interacao": "digitar",
    "prompt": "Ficha B: de 2 m de corda, o plano separa um trecho de 3/4 m e outro de 2/3 m. Quanto de corda os dois trechos usam ao todo?",
    "rule": "mixedNumber",
    "parameters": {
     "target": "17/12"
    },
    "hint": "Como ficam 3/4 e 2/3 em doze avos?",
    "followup": "O total passa de 1 metro? Cabe nos 2 metros?",
    "exemplos": {
     "aceita": [
      "17/12",
      "1 5/12",
      "9/12 + 8/12 = 17/12"
     ],
     "rejeita": [
      "5/7",
      "5/12",
      "1 7/12"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Quanto sobra dos 2 m de corda?",
    "target": "7/12",
    "hint": "Quantos doze avos há em 2 metros?",
    "followup": "Os dois trechos e a sobra recompõem os 2 metros?",
    "exemplos": {
     "aceita": [
      "7/12",
      "7/12 m",
      "24/12 - 17/12 = 7/12"
     ],
     "rejeita": [
      "17/12",
      "5/12",
      "1 7/12"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF06MA10"
   },
   {
    "interacao": "digitar",
    "prompt": "Ficha C: uma região ocupa 3/4 de um painel. Metade dessa região será reservada a uma tarefa. Que fração do painel inteiro é reservada?",
    "target": "3/8",
    "hint": "Metade de quê? Reparta cada quarto do painel em duas partes iguais.",
    "followup": "A resposta deve ser maior ou menor do que 3/4?",
    "exemplos": {
     "aceita": [
      "3/8",
      "6/16"
     ],
     "rejeita": [
      "1/2",
      "5/4",
      "3/4",
      "1/4"
     ]
    },
    "fonte": "adaptado",
    "fase": "operar",
    "skill": "EF07MA11",
    "ampliacao": true,
    "malha": {
     "colunas": 4,
     "linhas": 2,
     "primeira": "3/4",
     "segunda": "1/2"
    }
   },
   {
    "interacao": "escolha",
    "prompt": "Qual é o inteiro de referência em cada ficha do plano?",
    "hint": "Que unidade acompanha cada resposta?",
    "followup": "Explique para um representante de outra região.",
    "choices": [
     {
      "text": "A: as 24 placas. B: o metro de corda. C: o painel inteiro.",
      "correct": true
     },
     {
      "text": "Nas três, o inteiro é 24.",
      "hint": "A corda e o painel são contados em placas?"
     },
     {
      "text": "A: uma placa. B: os 2 metros. C: a região de 3/4.",
      "hint": "Na ficha C, a resposta final é descrita em relação à região ou ao painel completo?"
     }
    ],
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA09"
   },
   {
    "interacao": "aberta",
    "aberta": true,
    "prompt": "Escolha um registro da jornada que hoje você conseguiria explicar de outro modo. Qual é e o que mudou?",
    "fonte": "adaptado",
    "fase": "justificar",
    "skill": "EF06MA07"
   }
  ]
 },
 {
  "n": 19,
  "id": "E19",
  "titulo": "Primeiro período",
  "focoLucas": "Situações novas de unidade, significados, equivalência, comparação, ordenação e eventual reta. Consulta aos registros.",
  "registroLucas": "RECOLHER: Caderno de respostas individual e nota de quais recursos foram consultados; itens e rubrica ainda serão redigidos.",
  "mediacaoLucas": "Transferência: estratégia escolhida em contexto novo, sem inferir driver apenas pelo acerto.",
  "bncc": [
   "EF06MA07",
   "EF06MA08"
  ],
  "bnccTexto": "EF06MA07; componente de EF06MA08 se incluído. Registro. Resolução individual e uso permitido dos materiais de consulta. O resultado não altera a restauração narrativa já concluída.",
  "narrativa": {
   "abertura": "O Arquivo da Jornada permanece disponível. Os Guardiões agora encontram registros novos, trazidos por viajantes de regiões que não participaram das primeiras missões. Cada um precisará decidir por conta própria qual é o inteiro, se duas escritas indicam a mesma medida e como comparar informações antes de sugerir um caminho. O mapa restaurado serve de contexto, mas nenhum fragmento nem insígnia depende desse resultado.",
   "continuacao": "As situações são resolvidas individualmente, com consulta ao caderno e às fichas devolvidas. Os dados concretos e os critérios serão definidos na avaliação final; esta abertura não antecipa respostas.",
   "desfecho": "A leitura dos registros continua no período seguinte.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "castelo",
  "local": "Arquivo da Jornada",
  "guardiao": "Cada Guardião, individualmente",
  "metodo": "Avaliação individual com consulta aos próprios registros",
  "jogoExistente": null,
  "pendente": true,
  "mecanica3d": "O Arquivo da Jornada fica aberto: o jogador consulta as próprias fichas e registros anteriores enquanto responde. O jogo só registra respostas, justificativas e quais registros foram consultados. Nenhuma ponta ou insígnia depende do resultado. Os itens ainda não foram fechados pelo Lucas: não há questões neste arquivo e nenhuma deve ser inventada.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "Caderno de respostas individual e nota dos recursos consultados (itens e rubrica a fechar)",
   "janelaRA": null
  },
  "conquista": null,
  "questions": []
 },
 {
  "n": 20,
  "id": "E20",
  "titulo": "Segundo período",
  "focoLucas": "Situações novas de fração de quantidade, adição e subtração; multiplicação só se efetivamente ensinada e explicitada como ampliação.",
  "registroLucas": "RECOLHER: Resolução individual com justificativas, registro de consulta e devolutiva posterior; questões e rubrica a fechar.",
  "mediacaoLucas": "Manutenção e flexibilidade: comparação com respostas dos encontros focais; RA posterior seletivo se viável.",
  "bncc": [
   "EF06MA09",
   "EF06MA10",
   "EF07MA11"
  ],
  "bnccTexto": "EF06MA09, EF06MA10 e, se pertinente, ampliação ligada à EF07MA11. Avaliação. Os capítulos 19 e 20 valem juntos 4,0 pontos; as produções da jornada compõem os 6,0 restantes, incluindo as oficinas dos capítulos 4 e 16. Nenhuma insígnia ou fragmento depende da nota individual.",
  "narrativa": {
   "abertura": "Outros pedidos chegam ao Arquivo: quantidades para uma entrega, materiais que precisam ser reunidos e medidas que deverão sobrar para uma próxima equipe. A história de Numerária já tem um pacto; agora cada Guardião aplica, em novas situações, os modos de representar e conferir que praticou ao longo da jornada.",
   "continuacao": "A resolução individual prossegue com consulta aos próprios registros. Após a correção, as justificativas e dúvidas voltarão à conversa da turma para que os erros também possam ser compreendidos. O trabalho de manter os caminhos ligados segue além da última página.",
   "desfecho": "Fim da sequência de vinte capítulos.",
   "fonte": "verbatim",
   "origem": "material-lucas/O Reino Fragmentado/98_Textos_para_Consulta_IA/O_Reino_Fragmentado_Narrativa_Completa.md"
  },
  "zona": "castelo",
  "local": "Arquivo da Jornada",
  "guardiao": "Cada Guardião, individualmente",
  "metodo": "Avaliação individual com consulta aos próprios registros",
  "jogoExistente": null,
  "pendente": true,
  "mecanica3d": "O Arquivo da Jornada fica aberto: o jogador consulta as próprias fichas e registros anteriores enquanto responde. O jogo só registra respostas, justificativas e quais registros foram consultados. Nenhuma ponta ou insígnia depende do resultado. Os itens ainda não foram fechados pelo Lucas: não há questões neste arquivo e nenhuma deve ser inventada.",
  "coleta": {
   "tipo": "RECOLHER",
   "instrumento": "Caderno de respostas individual e nota dos recursos consultados (itens e rubrica a fechar)",
   "janelaRA": null
  },
  "conquista": null,
  "questions": []
 }
];

const insigniasLucas = [
 {
  "id": "laco-da-partilha",
  "nome": "Laço da Partilha",
  "titulo": "Guardião da Partilha",
  "encontro": 4,
  "regiao": "Porto dos Ventos",
  "icone": "pão repartido em quatro, ramos de louro"
 },
 {
  "id": "caminhos-do-cuidado",
  "nome": "Caminhos do Cuidado",
  "titulo": "Guardião dos Caminhos",
  "encontro": 8,
  "regiao": "Floresta dos Marcos e comunidade dos curandeiros",
  "icone": "marco de pedra entre duas trilhas"
 },
 {
  "id": "elo-da-reconstrucao",
  "nome": "Elo da Reconstrução",
  "titulo": "Guardião das Pontes",
  "encontro": 11,
  "regiao": "Forja das Centelhas",
  "icone": "ponte de pedra com pedra angular dourada e martelo"
 },
 {
  "id": "marca-da-travessia",
  "nome": "Marca da Travessia",
  "titulo": "Guardião das Travessias",
  "encontro": 16,
  "regiao": "Colinas das Travessias",
  "icone": "corda entre dois postes e flecha"
 },
 {
  "id": "coracao-de-numeraria",
  "nome": "Coração de Numerária",
  "titulo": "Guardião de Numerária",
  "encontro": 18,
  "regiao": "Castelo da Aurora",
  "icone": "núcleo violeta e seis pontas azuis"
 }
];

const coracaoLucas = {
 "componentes": 7,
 "aviso": "Sete componentes narrativos (núcleo violeta e seis pontas azuis de borda dourada). Não são sétimos iguais: nunca usar o Coração como modelo de fração.",
 "arte": "material-lucas/O Reino Fragmentado/07_Mapa_Coracao_e_Identidade/Coracao de Numeraria_1_.png",
 "pecas": [
  {
   "peca": "ponta 1",
   "encontro": 4,
   "regiao": "Porto dos Ventos",
   "quests_js": 0
  },
  {
   "peca": "ponta 2",
   "encontro": 6,
   "regiao": "Floresta dos Marcos",
   "quests_js": 1
  },
  {
   "peca": "ponta 3",
   "encontro": 8,
   "regiao": "Comunidade dos curandeiros",
   "quests_js": 2
  },
  {
   "peca": "ponta 4",
   "encontro": 11,
   "regiao": "Forja das Centelhas",
   "quests_js": 3
  },
  {
   "peca": "ponta 5",
   "encontro": 16,
   "regiao": "Colinas das Travessias",
   "quests_js": 4
  },
  {
   "peca": "núcleo violeta",
   "encontro": 17,
   "regiao": "Fortaleza do Eclipse",
   "quests_js": 6
  },
  {
   "peca": "ponta 6 (guardada pelo rei) e recomposição",
   "encontro": 18,
   "regiao": "Castelo da Aurora",
   "quests_js": 5
  }
 ],
 "lema": "Quando unidos, sempre vamos além"
};

const registroPesquisa = {
 "campos": [
  "codigoParticipante",
  "turma",
  "encontro",
  "questao",
  "instante",
  "evento",
  "fase",
  "condicaoDeApoio",
  "recursoUsado",
  "tentativaInicial",
  "revisao",
  "justificativa",
  "registrosConsultados"
 ],
 "eventos": [
  "previsao",
  "acao",
  "observacao",
  "voto1",
  "voto2",
  "resposta",
  "pedidoDeDica",
  "revisao",
  "justificativa",
  "consultaAoArquivo"
 ],
 "condicoesDeApoio": [
  "individual-antes-da-discussao",
  "durante-a-interacao",
  "depois-do-feedback",
  "nova-tarefa-sem-recurso"
 ],
 "naoRegistrarComoEvidencia": [
  "pontos",
  "ranking",
  "tempo de tela"
 ],
 "naoMostrarAoEstudante": [
  "respostas de referência do entrevistador (Report Aloud)",
  "gabarito do diagnóstico",
  "itens da avaliação dos encontros 19 e 20"
 ],
 "janelasReportAloud": [
  {
   "janela": 1,
   "apos": 4
  },
  {
   "janela": 2,
   "apos": 6
  },
  {
   "janela": 3,
   "apos": 10
  },
  {
   "janela": 4,
   "apos": 16
  }
 ]
};

if (typeof module !== 'undefined') module.exports = { encontrosLucas, insigniasLucas, coracaoLucas, registroPesquisa };
