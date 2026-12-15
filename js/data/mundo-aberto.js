// Mapa do mundo aberto e missões de O Reino Fragmentado 3D.
// CÂNONE: o desenho do Lucas (material-lucas/). Mapa: 07_Mapa_Coracao_e_Identidade/Mapa.png — sete ilhas
// flutuantes ligadas por pontes douradas, o Castelo da Aurora no centro, e a rota
// Porto dos Ventos -> Floresta dos Marcos -> Aldeia dos Curandeiros -> Forja das Centelhas ->
// Colinas das Travessias -> Fortaleza do Eclipse -> Castelo da Aurora (cada região liga-se à seguinte).
// Missões principais = os 20 encontros dele (js/data/encontros-lucas.js). Temas breves = as tarefas de casa dele.
// Complementos = js/data/novas-atividades.js (opcionais, nunca bloqueiam nada).
// Projeto: docs/MUNDO_ABERTO.md. Resumo do material: docs/MATERIAL_LUCAS.md.
// Convenção de js/world/layout.js: +x leste, -z norte, y calculado pelo terreno. Unidade: metro. Posições são [x, z].
// Porto e Floresta usam as coordenadas que já existem em layout.js.
// Script clássico: define o global `mundoAberto`. Teste: node tools/testar-novas-atividades.js

const mundoAberto = (() => {
  const WORLD = { minX: -240, maxX: 500, minZ: -480, maxZ: 120 };

  // ── Zonas (ilhas) ──────────────────────────────────────────────────────
  // Cada zona é uma ilha flutuante: borda de rocha, cascatas caindo no céu, mar de nuvens entre as ilhas.
  // access: missões que precisam estar concluídas para a ilha abrir (lista vazia = aberta desde o início).
  const zones = [
    { id: 'porto', name: 'Porto dos Ventos', preset: 'portoGolden', center: [0, 26], mapaLucas: 'sudoeste',
      bounds: { minX: -90, maxX: 90, minZ: -10, maxZ: 100 }, access: [],
      limits: 'Baía ao sul; borda da ilha a leste e a oeste (céu e nuvens além das falésias); paredão da floresta ao norte (só a escadaria sobe).',
      subareas: [
        { id: 'praca-fonte', name: 'Praça da Fonte', pos: [0, 26], r: 15 },
        { id: 'arquivo', name: 'Arquivo do Cais (mesa de mapas de Aldren)', pos: [-58, 12], r: 10 },
        { id: 'armazem', name: 'Armazém do porto (mercado de Inês)', pos: [-53, 47], r: 9 },
        { id: 'pier-sul', name: 'Píer do Sul', pos: [-46, 78], r: 14 },
        { id: 'cozinha', name: 'Cozinha do porto (padaria de Tomé)', pos: [56, 26], r: 10 },
        { id: 'oficina', name: 'Oficina dos Guardiões', pos: [60, 0], r: 10 },
        { id: 'casas-altas', name: 'Casas Altas', pos: [-24, 4], r: 12 },
        { id: 'escadaria', name: 'Escadaria Norte', pos: [0, -8], r: 8 }
      ],
      landmarks: ['Farol com a bandeira azul da estrela dourada (como no mapa do Lucas)', 'Fonte da praça', 'Veleiros no cais', 'Ilhas flutuantes e o Castelo da Aurora ao longe, a nordeste'] },
    { id: 'floresta', name: 'Floresta dos Marcos', preset: 'florestaDia', center: [0, -135], mapaLucas: 'oeste',
      bounds: { minX: -80, maxX: 100, minZ: -242, maxZ: -31 }, access: ['E04'],
      limits: 'Árvores gigantes fechadas a leste e a oeste, ravina no meio (z = -160), portão ao norte.',
      subareas: [
        { id: 'entrada', name: 'Entrada da floresta (0 da trilha)', pos: [4, -50], r: 14 },
        { id: 'trilha-marcos', name: 'Trilha dos marcos: Pedra Clara, nascente, ponte de raízes', pos: [-40, -110], r: 30 },
        { id: 'clareira-lagoa', name: 'Lagoa da Clareira', pos: [62, -108], r: 24 },
        { id: 'bancada-mapas', name: 'Bancada dos mapas, junto à ponte', pos: [0, -160], r: 14 },
        { id: 'abrigo', name: 'Abrigo (1 da trilha)', pos: [14, -192], r: 10 },
        { id: 'portao', name: 'Portão dos Curandeiros', pos: [31, -238], r: 8 }
      ],
      landmarks: ['Árvores-mãe de copa larga, como na ilha do mapa', 'Três marcos de pedra: Pedra Clara, nascente, ponte de raízes', 'Riacho e ponte de madeira'] },
    { id: 'aldeia', name: 'Aldeia dos Curandeiros', preset: 'auroraDia', center: [35, -355], mapaLucas: 'noroeste',
      bounds: { minX: -40, maxX: 112, minZ: -422, maxZ: -243 }, access: ['E06'],
      limits: 'Borda da ilha a oeste e ao norte; a leste, o vão de céu que a Ponte das Brasas atravessa; floresta ao sul.',
      subareas: [
        { id: 'estrada-velha', name: 'Estrada Velha', pos: [31, -276], r: 32 },
        { id: 'cozinha-comunitaria', name: 'Cozinha comunitária', pos: [35, -350], r: 14 },
        { id: 'deposito', name: 'Depósito das reservas', pos: [14, -345], r: 12 },
        { id: 'casa-tinturas', name: 'Casa das tinturas', pos: [64, -362], r: 12 },
        { id: 'campos-ervas', name: 'Campos de ervas', pos: [70, -320], r: 22 },
        { id: 'cabeceira-ponte', name: 'Cabeceira da Ponte das Brasas', pos: [104, -350], r: 8 }
      ],
      landmarks: ['Casas de enxaimel com telhado de palha e uma torre de telhado cônico (ilha do mapa)', 'Árvore grande sobre a aldeia', 'Canteiros de flores lilases e ervas'] },
    { id: 'forja', name: 'Forja das Centelhas', preset: 'forja', center: [300, -340], mapaLucas: 'nordeste',
      bounds: { minX: 210, maxX: 390, minZ: -420, maxZ: -260 }, access: ['E08'],
      limits: 'Montanha nevada e vulcão ao norte; rocha escura a leste; a oeste, o vão da Ponte das Brasas; ao sul, a Passagem para as Colinas.',
      subareas: [
        { id: 'chegada-ponte', name: 'Chegada da Ponte das Brasas', pos: [216, -346], r: 8 },
        { id: 'patio-bigornas', name: 'Pátio das Bigornas', pos: [300, -340], r: 16 },
        { id: 'bancada-etiquetas', name: 'Bancada das etiquetas', pos: [288, -350], r: 8 },
        { id: 'bancada-reguas', name: 'Bancada das réguas', pos: [290, -330], r: 8 },
        { id: 'mesa-plano', name: 'Mesa do plano da passagem', pos: [314, -328], r: 8 },
        { id: 'passagem', name: 'A Passagem (em reparo)', pos: [322, -290], r: 12 }
      ],
      landmarks: ['Vulcão com lava e picos nevados atrás da forja', 'Galpão de pedra escura com boca de fornalha acesa e duas chaminés', 'Estandartes pretos com martelos dourados cruzados'] },
    { id: 'colinas', name: 'Colinas das Travessias', preset: 'colinasVento', center: [330, -150], mapaLucas: 'leste',
      bounds: { minX: 240, maxX: 430, minZ: -240, maxZ: -60 }, access: ['E11'],
      limits: 'Borda da ilha a leste; ao norte, a Passagem que vem da Forja; ao sul, a travessia para a Fortaleza; a oeste, o vão de céu com o Castelo ao fundo.',
      subareas: [
        { id: 'chegada-norte', name: 'Chegada da Passagem', pos: [328, -234], r: 8 },
        { id: 'posto', name: 'Posto das patrulhas', pos: [330, -150], r: 16 },
        { id: 'posto-cordas', name: 'Posto das cordas', pos: [320, -162], r: 6 },
        { id: 'deposito-placas', name: 'Depósito de placas', pos: [346, -140], r: 8 },
        { id: 'cavalete-bandeira', name: 'Cavalete da bandeira do posto', pos: [338, -150], r: 6 },
        { id: 'oficina-cael', name: 'Oficina de medidas de Cael', pos: [314, -134], r: 10 },
        { id: 'torres', name: 'Torres de vigia', pos: [372, -190], r: 20 },
        { id: 'travessia', name: 'Travessia sinalizada', pos: [330, -90], r: 20 }
      ],
      landmarks: ['Quatro torres de vigia de telhado vermelho com bandeiras azuis (ilha do mapa)', 'Caminho de terra em curvas sobre colinas verdes', 'O sol negro do Eclipse visível ao sul'] },
    { id: 'eclipse', name: 'Fortaleza do Eclipse', preset: 'eclipse', center: [320, 30], mapaLucas: 'sudeste',
      bounds: { minX: 250, maxX: 400, minZ: -40, maxZ: 110 }, access: ['E16'],
      limits: 'Rochedo cinza cercado de céu escuro; entrada pela travessia que vem das Colinas; saída pela ponte dourada para o Castelo, a noroeste.',
      subareas: [
        { id: 'chegada', name: 'Chegada da travessia', pos: [326, -34], r: 8 },
        { id: 'patio', name: 'Pátio da Fortaleza', pos: [320, 8], r: 14 },
        { id: 'alto', name: 'Alto da Fortaleza (núcleo violeta)', pos: [320, 30], r: 14 },
        { id: 'saida-castelo', name: 'Cabeceira da ponte do Castelo', pos: [256, -4], r: 8 }
      ],
      landmarks: ['Sol eclipsado com coroa violeta atrás das torres', 'Torres cinza de telhado violeta e estandartes roxos', 'Portal com brilho violeta'] },
    { id: 'castelo', name: 'Castelo da Aurora', preset: 'auroraAmanhecer', center: [165, -150], mapaLucas: 'centro',
      bounds: { minX: 115, maxX: 225, minZ: -230, maxZ: -70 }, access: ['E17'],
      limits: 'Ilha central cercada de céu por todos os lados, com cascatas nas quatro faces; única ponte: a que vem da Fortaleza do Eclipse.',
      subareas: [
        { id: 'chegada-ponte', name: 'Chegada da ponte', pos: [216, -78], r: 8 },
        { id: 'patio-representantes', name: 'Pátio dos representantes', pos: [165, -118], r: 18 },
        { id: 'salao-pacto', name: 'Salão do pacto', pos: [165, -150], r: 14 },
        { id: 'torre-coracao', name: 'Torre do Coração', pos: [165, -178], r: 10 },
        { id: 'arquivo-jornada', name: 'Arquivo da Jornada', pos: [146, -168], r: 8 }
      ],
      landmarks: ['Torres cor de creme com telhados dourados e azuis e bandeiras azuis (visíveis de todo o reino)', 'Cristal azul gigante no pátio frontal, como no mapa', 'Cascatas caindo das quatro faces da ilha'] }
  ];

  // ── Pontes e estradas ──────────────────────────────────────────────────
  // Uma por ligação do mapa do Lucas. Ponte dourada em arco, com pináculos dourados nas cabeceiras.
  // opensWith: basta UMA das missões listadas. milestones: frações do comprimento onde há um marco sem inscrição.
  const roads = [
    { id: 'escadaria', name: 'Escadaria Norte', from: 'porto', to: 'floresta', w: 10.8,
      pts: [[0, -5], [0, -31]], opensWith: ['E04'], barrier: 'Lia guarda a passagem até a Oficina terminar e a primeira ponta azul aparecer.' },
    { id: 'estrada-velha', name: 'Estrada Velha', from: 'floresta', to: 'aldeia', w: 4,
      pts: [[31, -238], [31, -246], [31, -306], [35, -336]], opensWith: ['E06'],
      barrier: 'Portão dos Curandeiros fechado até a trilha estar orientada.', milestones: ['1/4', '2/4', '3/4'] },
    { id: 'ponte-brasas', name: 'Ponte das Brasas', from: 'aldeia', to: 'forja', w: 4,
      pts: [[100, -350], [112, -350], [210, -346], [280, -342]], opensWith: ['E08'],
      barrier: 'Vão central da ponte caído (x de 150 a 170). Os curandeiros pedem que a passagem volte a receber suprimentos.', milestones: ['1/3', '2/3'] },
    { id: 'passagem', name: 'A Passagem', from: 'forja', to: 'colinas', w: 3.5,
      pts: [[314, -328], [322, -290], [324, -262], [328, -238], [330, -170]], opensWith: ['E11'],
      barrier: 'Passagem em reparo: os ferreiros só a reabrem depois da inspeção do plano revisado.', milestones: ['1/6', '3/4'] },
    { id: 'travessia', name: 'Travessia sinalizada', from: 'colinas', to: 'eclipse', w: 3,
      pts: [[330, -130], [330, -90], [330, -62], [326, -38], [320, 8]], opensWith: ['E16'],
      barrier: 'Travessia sem placas nem cordas de sinalização; Cael não deixa ninguém passar.', milestones: ['1/2', '5/6'] },
    { id: 'ponte-aurora', name: 'Ponte da Aurora', from: 'eclipse', to: 'castelo', w: 4,
      pts: [[300, 20], [256, -4], [224, -74], [190, -100], [165, -118]], opensWith: ['E17'],
      barrier: 'Parede de luz violeta na cabeceira (como os caminhos selados da Cena 12). Some quando Selena entrega o núcleo.' }
  ];
  // Depois do encontro 18, "as rotas recuperadas voltam a se ligar ao Castelo da Aurora e umas às outras":
  // raios de luz azul do Castelo a cada ilha (visual) e viagem rápida entre as regiões.
  const reconexoes = { depoisDe: 'E18', de: 'castelo', para: ['porto', 'floresta', 'aldeia', 'forja', 'colinas', 'eclipse'], efeito: 'viagem rápida' };

  // ── Personagens ────────────────────────────────────────────────────────
  // Aparência dos Guardiões, de Aldren, Selena e do rei: docs/MATERIAL_LUCAS.md, seção 4 (segue as artes do Lucas).
  // Personagens sem nome no material ficam sem nome ("a responsável", "um patrulheiro"): não inventar nomes.
  const npcsExistentes = ['aldren', 'ines', 'tome', 'mira', 'rui', 'luzia', 'teo', 'bia', 'rosa', 'lia', 'nara']; // layout.js NPC_POSITIONS
  const npcs = {
    responsavel: { name: 'A responsável pela cozinha comunitária', zone: 'aldeia', pos: [35, -350], look: 'sem arte do Lucas: figurino de curandeira (creme e verde-musgo), avental, molho de chaves do depósito', semNome: true },
    trabalhador: { name: 'Um trabalhador do depósito', zone: 'aldeia', pos: [16, -347], look: 'sem arte do Lucas: roupa de trabalho, livro de entregas na mão', semNome: true },
    curandeira: { name: 'Uma curandeira', zone: 'aldeia', pos: [64, -362], look: 'sem arte do Lucas: túnica creme, maço de ervas', semNome: true },
    mensageiro: { name: 'O mensageiro', zone: 'floresta', pos: [2, -145], look: 'sem arte do Lucas: capa de viagem, bolsa de mensageiro com um mapa em oitavos', semNome: true },
    borin: { name: 'Borin, aprendiz da forja', zone: 'forja', pos: [296, -344], look: 'arte do Lucas' },
    aprendiz: { name: 'Um aprendiz da forja', zone: 'forja', pos: [286, -352], look: 'sem arte do Lucas: anão jovem, avental de couro', semNome: true },
    ferreiros: { name: 'Os ferreiros', zone: 'forja', pos: [318, -326], look: 'sem arte do Lucas: dois anões de avental, um com régua de quartos e outro com régua de sextos', semNome: true },
    cael: { name: 'Cael, observador das travessias', zone: 'colinas', pos: [330, -152], look: 'arte do Lucas' },
    patrulheiro: { name: 'Um patrulheiro', zone: 'colinas', pos: [350, -168], look: 'sem arte do Lucas: capa ocre como a de Cael, sem arco', semNome: true },
    selena: { name: 'Selena', zone: 'eclipse', pos: [320, 32], look: 'arte do Lucas (vinte anos depois: mechas grisalhas, manto índigo)' },
    rei: { name: 'O rei', zone: 'castelo', pos: [165, -154], look: 'Cena 10 do Lucas; sem nome próprio', semNome: true },
    representantes: { name: 'Representantes das regiões', zone: 'castelo', pos: [165, -120], look: 'um por região, com as cores da região', semNome: true },
    aldrenCastelo: { name: 'Aldren', zone: 'castelo', pos: [148, -166], look: 'o mesmo Aldren; guarda o Arquivo da Jornada depois do encontro 18' }
  };
  // Os Guardiões viajam juntos. `presentes` diz quem aparece ao lado da estação em cada encontro (da narrativa do Lucas).
  const presentes = {
    E01: ['aldren', 'lia', 'nara', 'borin', 'cael', 'mira'], E02: ['lia', 'cael'], E03: ['lia', 'cael'], E04: ['lia'],
    E05: ['nara', 'borin'], E06: ['nara', 'mira', 'cael', 'mensageiro'], E07: ['nara', 'responsavel'], E08: ['mira', 'responsavel', 'trabalhador'],
    E09: ['borin', 'mira', 'aprendiz'], E10: ['borin', 'aldren', 'ferreiros'], E11: ['borin', 'cael', 'mira', 'ferreiros'],
    E12: ['cael'], E13: ['cael', 'mira'], E14: ['mira', 'cael', 'nara', 'patrulheiro'], E15: ['nara', 'cael'], E16: ['cael'],
    E17: ['selena', 'aldren', 'lia', 'mira'], E18: ['rei', 'selena', 'representantes', 'aldren', 'lia', 'nara', 'borin', 'cael', 'mira'],
    E19: ['aldrenCastelo'], E20: ['aldrenCastelo']
  };
  const npcMoves = [
    { npc: 'lia', after: 'E03', pos: [57, 8] },
    { npc: 'nara', after: 'E06', pos: [33, -346] }
  ];

  // ── Pistas de ambiente ─────────────────────────────────────────────────
  const cues = {
    'mapa-de-vazios': ['Objeto', 'Mapa grande sobre a mesa do Arquivo, com regiões coloridas e trechos apagados; o estojo de seis encaixes da Cena 14 ao lado'],
    'teo-recado': ['Gente', 'Téo para ao lado do jogador recém-chegado e diz que Aldren está reunindo os Guardiões'],
    'recipientes-desiguais': ['Objeto', 'Dois recipientes de tamanhos diferentes com a mesma etiqueta "metade" na porta do armazém'],
    'fila-de-viajantes': ['Gente', 'Fila de viajantes com trouxas diante da cozinha; mais gente chega do cais'],
    'cheiro-de-pao': ['Partículas', 'Vapor claro saindo do forno, visível da praça'],
    'fichas-na-janela': ['Objeto', 'Fichas de pergaminho presas com pregadores na janela da oficina'],
    'brilho-azul-provisoes': ['Luz', 'Brilho azul pulsando entre os caixotes de provisões quando a oficina termina'],
    'placas-caidas': ['Objeto', 'Placa caída na entrada da floresta, presa ao tronco por uma corda, seta virada para o chão'],
    'plantas-pisadas': ['Rastro', 'Atalhos de terra pisada cortando canteiros de ervas ao lado da trilha'],
    'dois-mapas': ['Objeto', 'Dois mapas da mesma trilha abertos lado a lado na bancada, um em quartos e outro em oitavos'],
    'mensageiro-chega': ['Gente', 'O mensageiro chega pela trilha acenando com um mapa enrolado'],
    'sacos-etiquetados': ['Objeto', 'Três sacos padrão fechados, com etiquetas de madeira, na porta da cozinha comunitária'],
    'livro-de-entregas': ['Objeto', 'Livro de entregas aberto num cavalete; dois trabalhadores discutem diante dele'],
    'barra-separada': ['Objeto', 'Barra de metal com etiqueta, largada sozinha num caixote marcado "inadequadas"'],
    'reguas-desencontradas': ['Objeto', 'Duas réguas penduradas lado a lado, uma em quartos e outra em sextos, com riscos que não coincidem'],
    'ficha-antiga': ['Objeto', 'Ficha amarelada presa ao desenho da passagem com um alfinete; martelos parados ao redor'],
    'rolos-de-corda': ['Objeto', 'Rolos de corda de tamanhos diferentes pendurados em ganchos numerados'],
    'cartoes-no-quadro': ['Objeto', 'Três cartões de cálculo pregados num quadro de cortiça, um com a letra de Cael'],
    'pilha-de-placas': ['Objeto', '24 placas de sinalização empilhadas ao lado de duas ordens escritas'],
    'bandeira-pela-metade': ['Objeto', 'Bandeira no cavalete com a pintura interrompida; dois desenhos apressados no chão'],
    'caderno-de-cael': ['Objeto', 'Caderno aberto com contas refeitas e comentários nas margens, sobre a barra de 1 metro'],
    'luz-violeta': ['Luz', 'Coluna de luz violeta no alto da Fortaleza, visível das Colinas'],
    'representantes-chegam': ['Gente', 'Representantes das regiões atravessam o pátio com mapas marcados'],
    'arquivo-aberto': ['Objeto', 'Porta do Arquivo da Jornada aberta, com as fichas do próprio jogador nas prateleiras'],
    'bilhete-de-casa': ['Objeto', 'Bilhete dobrado com o selo dos Guardiões, deixado por quem deu a missão anterior'],
    'caldeirao-verde': ['Partículas', 'Vapor verde saindo de um caldeirão ao ar livre'],
    'cursor-de-latao': ['Objeto', 'Régua com cursor de latão brilhando sobre uma bancada lateral'],
    'painel-em-branco': ['Objeto', 'Painel quadriculado em branco ao pé de uma torre de vigia']
  };

  // ── Missões ────────────────────────────────────────────────────────────
  // kind: main        = encontro do Lucas (trajetória obrigatória, na ordem dele);
  //       tema        = "tema breve" dele (tarefa de casa), opcional;
  //       complemento = complemento sugerido (opcional; nunca dá ponta nem insígnia).
  // encounter: { source: 'lucas', id }           = encontrosLucas (questions);  com tema: true = temaBreve.questions
  //            { source: 'novas', id }           = novasAtividades (complementos)
  //   jogo: atividade do jogo 2D do Lucas que já existe no 3D e é jogada antes das questões do encontro:
  //         { source: 'port', index } = portEncounterSources[index]; { source: 'forest', part } = etapa de forest.js.
  // requires: pré-requisitos rígidos. recommends: suaves. rewards.heartPiece: 'ponta 1'..'ponta 6' ou 'núcleo'.
  const q = (id, zone, kind, title, giver, giverPos, station, encounter, requires, recommends, cueIds, bark, rewards, mechanic) =>
    ({ id, zone, kind, title, giver: { npc: giver, pos: giverPos }, station, encounter, requires, recommends,
       discover: { radius: 25, cues: cueIds, bark }, rewards,
       steps: [{ type: 'talk', text: 'abertura' }, { type: 'manipulate', mechanic }, { type: 'encounter' }, { type: 'talk', text: 'desfecho' }] });
  const L = (id, jogo) => ({ source: 'lucas', id, ...(jogo ? { jogo } : {}) });
  const M3D = 'ver mecanica3d do encontro em encontros-lucas.js';

  const quests = [
    // Porto dos Ventos (encontros 1 a 4)
    q('E01', 'porto', 'main', 'A convocação dos Guardiões', 'aldren', [-58, 16.5], { pos: [-58, 20], prop: 'mesa-de-mapas' },
      L('E01', { source: 'port', index: 0 }), [], [], ['mapa-de-vazios', 'teo-recado'], 'Antes de decidir para onde seguir, observe o mapa comigo.', { xp: 50 }, M3D),
    q('E02', 'porto', 'main', 'Porto dos Ventos e o inteiro de referência', 'ines', [-53, 47], { pos: [-53, 47], prop: 'recipientes-do-armazem' },
      L('E02', { source: 'port', index: 1 }), ['E01'], [], ['recipientes-desiguais'], 'Duas anotações dizem metade. Ninguém mexe nos estoques antes de esclarecer o inteiro.', { xp: 100 }, M3D),
    q('E03', 'porto', 'main', 'Pão para quem chega', 'tome', [56, 30], { pos: [55, 32], prop: 'mesa-de-paes' },
      L('E03', { source: 'port', index: 2 }), ['E02'], [], ['fila-de-viajantes', 'cheiro-de-pao'], 'Todos os pães têm o mesmo tamanho. Cada pessoa precisa receber a mesma quantidade.', { xp: 100 }, M3D),
    q('E04', 'porto', 'main', 'Oficina de Lia e as partilhas de Porto dos Ventos', 'lia', [57, 8], { pos: [60, 6], prop: 'fichas-da-oficina' },
      L('E04', { source: 'port', index: 3 }), ['E03'], [], ['fichas-na-janela', 'brilho-azul-provisoes'], 'Um mapa também precisa ser legível por quem não o desenhou. Uma ficha também.',
      { xp: 150, heartPiece: 'ponta 1', insignia: 'laco-da-partilha', unlocks: ['road:escadaria', 'zone:floresta'] }, M3D),
    q('T03', 'porto', 'tema', 'Tema breve: Partilha de Lia', 'bia', [44, 40], { pos: [44, 40], prop: 'dois-paes' },
      { source: 'lucas', id: 'E03', tema: true }, ['E03'], [], ['bilhete-de-casa'], 'Lia deixou uma pequena partilha para você representar.', { xp: 40 }, 'dois pães e quatro pratos numa banca'),
    // Floresta dos Marcos (encontros 5 e 6)
    q('E05', 'floresta', 'main', 'Os marcos da trilha', 'nara', [7, -54], { pos: [-26, -88], prop: 'tira-da-trilha' },
      L('E05', { source: 'forest', part: 'markers' }), ['E04'], [], ['placas-caidas', 'plantas-pisadas'], 'Eu conheço esta trilha. Quem chega precisa encontrar o caminho sem depender de mim.', { xp: 100 }, M3D),
    q('E06', 'floresta', 'main', 'Dois registros da mesma trilha', 'nara', [-10, -149], { pos: [-5, -143], prop: 'bancada-dos-mapas' },
      L('E06', { source: 'forest', part: 'bridge' }), ['E05'], [], ['dois-mapas', 'mensageiro-chega'], 'Só autorizo mudar a placa se a posição realmente for outra.',
      { xp: 150, heartPiece: 'ponta 2', unlocks: ['road:estrada-velha', 'zone:aldeia'] }, M3D),
    q('T06', 'floresta', 'tema', 'Tema breve: Dois mapas da trilha', 'mensageiro', [2, -145], { pos: [14, -192], prop: 'duas-tiras' },
      { source: 'lucas', id: 'E06', tema: true }, ['E06'], [], ['bilhete-de-casa'], 'Leve estas duas tiras até o abrigo e confira os registros.', { xp: 40 }, 'duas tiras de mesmo comprimento sobre a mesa do abrigo'),
    // Comunidade dos curandeiros (encontros 7 e 8)
    q('E07', 'aldeia', 'main', 'Qual reserva abrir primeiro', 'responsavel', [35, -350], { pos: [38, -352], prop: 'tres-sacos-padrao' },
      L('E07', { source: 'forest', part: 'supplies' }), ['E06'], [], ['sacos-etiquetados'], 'Quero abrir primeiro o que contém menos. Abrir os três atrapalha o armazenamento.', { xp: 100 }, M3D),
    q('E08', 'aldeia', 'main', 'Uma entrega maior que um inteiro', 'responsavel', [16, -343], { pos: [14, -345], prop: 'pecas-de-um-quarto' },
      L('E08'), ['E07'], [], ['livro-de-entregas'], 'O livro diz 7/4 de saco. Um procura o sétimo saco, o outro diz que está errado.',
      { xp: 150, heartPiece: 'ponta 3', insignia: 'caminhos-do-cuidado', unlocks: ['road:ponte-brasas', 'zone:forja'] }, M3D),
    q('T08', 'aldeia', 'tema', 'Tema breve: Sacos da reserva', 'trabalhador', [16, -347], { pos: [10, -350], prop: 'etiqueta-6-4' },
      { source: 'lucas', id: 'E08', tema: true }, ['E08'], [], ['bilhete-de-casa'], 'Antes de viajar, represente esta etiqueta para mim.', { xp: 40 }, 'peças de um quarto numa prateleira do depósito'),
    q('comp-tinturas', 'aldeia', 'complemento', 'Complemento sugerido: As tinturas dos curandeiros', 'curandeira', [64, -362], { pos: [66, -364], prop: 'caldeirao-de-tintura' },
      { source: 'novas', id: 'aldeia-tinturas' }, ['E08'], [], ['caldeirao-verde'], 'Cada um mistura o verde de um jeito. Me ajuda a acertar a receita?', { xp: 60, seal: 'Selo da Tintura' }, 'despejar conchas de azul e amarelo no caldeirão e comparar a cor com a amostra'),
    // Forja das Centelhas (encontros 9 a 11)
    q('E09', 'forja', 'main', 'As etiquetas da forja', 'borin', [296, -344], { pos: [288, -350], prop: 'barras-etiquetadas' },
      L('E09'), ['E08'], [], ['barra-separada'], 'Separaram esta barra só pela etiqueta. Antes de descartar, vamos conferir no mesmo metro.', { xp: 100 }, M3D),
    q('E10', 'forja', 'main', 'Uma escala para trabalhar juntos', 'borin', [292, -334], { pos: [290, -330], prop: 'regua-da-forja' },
      L('E10'), ['E09'], [], ['reguas-desencontradas'], 'Uma equipe mede em quartos, a outra em sextos. Que divisão comum bastaria?', { xp: 120 }, M3D),
    q('E11', 'forja', 'main', 'O plano da passagem', 'borin', [312, -330], { pos: [314, -328], prop: 'desenho-da-passagem' },
      L('E11'), ['E10'], [], ['ficha-antiga'], 'Os ferreiros pararam. Essa ficha antiga não fecha com o desenho.',
      { xp: 150, heartPiece: 'ponta 4', insignia: 'elo-da-reconstrucao', unlocks: ['road:passagem', 'zone:colinas'] }, M3D),
    q('T11', 'forja', 'tema', 'Tema breve: Trechos para a passagem', 'ferreiros', [318, -326], { pos: [320, -322], prop: 'dois-trechos' },
      { source: 'lucas', id: 'E11', tema: true }, ['E11'], [], ['bilhete-de-casa'], 'Borin deixou uma soma mais curta para registrar.', { xp: 40 }, 'dois trechos sobre um metro em quartos'),
    q('comp-decimos', 'forja', 'complemento', 'Complemento sugerido: A régua de décimos', 'aprendiz', [286, -352], { pos: [280, -356], prop: 'regua-de-decimos' },
      { source: 'novas', id: 'forja-escala' }, ['E10'], [], ['cursor-de-latao'], 'Uns anotam com vírgula, outros com fração. É a mesma barra?', { xp: 60, seal: 'Selo dos Décimos' }, 'alinhar os zeros e levar o cursor de latão até a marca pedida'),
    // Colinas das Travessias (encontros 12 a 16)
    q('E12', 'colinas', 'main', 'A corda que ainda temos', 'cael', [322, -160], { pos: [320, -162], prop: 'rolo-de-corda' },
      L('E12'), ['E11'], [], ['rolos-de-corda'], 'Não prometo material sem saber quanto há disponível.', { xp: 100 }, M3D),
    q('E13', 'colinas', 'main', 'Os registros das patrulhas', 'cael', [334, -156], { pos: [336, -158], prop: 'quadro-de-cartoes' },
      L('E13'), ['E12'], [], ['cartoes-no-quadro'], 'Um desses cartões é meu. Eu refaria tudo, mas a Mira quer achar o ponto exato.', { xp: 100 }, M3D),
    q('E14', 'colinas', 'main', 'Preparar a expedição', 'mira', [344, -142], { pos: [346, -140], prop: 'duas-mesas-de-entrega' },
      L('E14'), ['E13'], [], ['pilha-de-placas'], 'Duas ordens sobre a mesa. O que significa um inteiro em cada uma?', { xp: 100 }, M3D),
    q('E15', 'colinas', 'main', 'A bandeira do posto', 'nara', [340, -152], { pos: [338, -150], prop: 'bandeira-no-cavalete' },
      L('E15'), ['E14'], [], ['bandeira-pela-metade'], 'Parem a pintura. Em cada passo, digam qual é a parte observada.', { xp: 100 }, M3D),
    q('E16', 'colinas', 'main', 'Oficina de Cael e a travessia conferida', 'cael', [316, -136], { pos: [314, -134], prop: 'barra-de-um-metro' },
      L('E16'), ['E15'], [], ['caderno-de-cael'], 'Se o registro disser só "corte a corda", ninguém sabe quanto retirar nem o que resta.',
      { xp: 150, heartPiece: 'ponta 5', insignia: 'marca-da-travessia', unlocks: ['road:travessia', 'zone:eclipse'] }, M3D),
    q('T15', 'colinas', 'tema', 'Tema breve: A bandeira e as placas', 'patrulheiro', [350, -168], { pos: [352, -170], prop: 'bandeirola-e-placas' },
      { source: 'lucas', id: 'E15', tema: true }, ['E15'], [], ['bilhete-de-casa'], 'Cael deixou uma revisão para aquecer a oficina.', { xp: 40 }, 'retângulo de seis partes e 16 placas pequenas'),
    q('comp-painel', 'colinas', 'complemento', 'Complemento sugerido: O painel de sinais', 'patrulheiro', [368, -186], { pos: [372, -190], prop: 'painel-quadriculado' },
      { source: 'novas', id: 'colinas-painel' }, ['E15'], [], ['painel-em-branco'], 'O código das torres vem em porcentagens. Eu só sei contar quadros.', { xp: 60, seal: 'Selo do Painel' }, 'pintar quadros do painel e olhar pela lente da torre'),
    // Fortaleza do Eclipse (encontro 17) e Castelo da Aurora (encontros 18 a 20)
    q('E17', 'eclipse', 'main', 'Os registros da Fortaleza do Eclipse', 'selena', [320, 32], { pos: [320, 34], prop: 'tres-registros-do-plano' },
      L('E17'), ['E16'], [], ['luz-violeta'], 'O que impedirá que a restauração favoreça de novo só as regiões próximas ao castelo?',
      { xp: 200, heartPiece: 'núcleo', unlocks: ['road:ponte-aurora', 'zone:castelo'] }, M3D),
    q('E18', 'castelo', 'main', 'O pacto da reconstrução', 'rei', [165, -154], { pos: [165, -150], prop: 'mesa-do-pacto' },
      L('E18'), ['E17'], [], ['representantes-chegam'], 'Antes de juntar as peças, quero um plano que todos possam ler e questionar.',
      { xp: 300, heartPiece: 'ponta 6', insignia: 'coracao-de-numeraria', coracaoRecomposto: true, ending: 'pacto' }, M3D),
    q('E19', 'castelo', 'main', 'Primeiro período da avaliação individual', 'aldrenCastelo', [148, -166], { pos: [146, -168], prop: 'arquivo-da-jornada' },
      L('E19'), ['E18'], [], ['arquivo-aberto'], 'O Arquivo da Jornada continua aberto. Chegaram registros novos.', { xp: 0 }, M3D),
    q('E20', 'castelo', 'main', 'Segundo período da avaliação individual', 'aldrenCastelo', [148, -166], { pos: [146, -168], prop: 'arquivo-da-jornada' },
      L('E20'), ['E19'], [], ['arquivo-aberto'], 'Outros pedidos chegaram ao Arquivo.', { xp: 0 }, M3D)
  ];

  // ── Questionadores: UMA QUESTÃO POR NPC ────────────────────────────────
  // O giver dá a narrativa e (se giverAsks !== false) a 1ª questão; cada questão seguinte do encontro é feita por OUTRO NPC, na ordem do Lucas.
  // askers[i] faz a questão de índice i+1 (ou i, se giverAsks === false). Nenhum NPC faz mais de uma questão no jogo (testar-distribuicao.js confere).
  // `existing: true` = morador que já existe no jogo (posição/aparência de layout.js e characters.js); os demais são criados por js/npc.js (registerAskers)
  // só enquanto o encontro está aberto. Dados GERADOS por tools/gerar-askers.js (posições sobre chão válido, longe de bancadas e caminhos); revise à vontade:
  // troque `pos`, `nome`, `titulo` ou `visual` (campos do preset em lib/characters.js) e recarregue. Cada giver que já fez uma 1ª questão antes usa giverAsks: false.
  // <ASKERS>
  const ASKERS = {
    "E01": { askers: [
      {"npc":"pt-dora","nome":"Dora","titulo":"Remendeira de redes","pos":[-50.3,11.9],"face":0.36,"female":true,"visual":{"skin":"#cf9266","hair":"#b8742a","top":"#c25a8a","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1,"scale":0.89,"prop":"scroll","hairStyle":"ponytail","apron":"#f2e6c8"},"fala":"O vento hoje vem do mar, e o porto acorda cedo."},
      {"npc":"pt-caetano","nome":"Caetano","titulo":"Carpinteiro naval","pos":[-53.8,14.2],"face":0.99,"visual":{"skin":"#cf9266","hair":"#4a2c1a","top":"#c4452d","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":0.92,"scale":0.88,"prop":"none","hat":"cap","hatColor":"#7a4a2a","hairStyle":"short","beard":"short","beardColor":"#4a2c1a"},"fala":"Obrigado por ajudar a todos por aqui. Que o vento lhe seja favorável."},
      {"npc":"pt-zeca","nome":"Zeca","titulo":"Grumete","pos":[-53.7,18.3],"face":1.62,"visual":{"skin":"#b87c58","hair":"#c9a15a","top":"#a8742f","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.15,"scale":0.86,"prop":"basket","hat":"cap","hatColor":"#c8402f","hairStyle":"none"},"fala":"Quem chega ao porto sempre encontra uma mão amiga."},
      {"npc":"pt-olivia","nome":"Olívia","titulo":"Bordadeira","pos":[-53.1,22],"face":2.24,"female":true,"visual":{"skin":"#e6b48c","hair":"#6a4a2a","top":"#d9733a","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":0.96,"scale":0.84,"prop":"scroll","hat":"scarf","hatColor":"#d9b04a","hairStyle":"ponytail","apron":"#f2e6c8"},"fala":"O vento hoje vem do mar, e o porto acorda cedo."},
      {"npc":"pt-nando","nome":"Nando","titulo":"Calafate","pos":[-49.7,24.3],"face":2.87,"visual":{"skin":"#9a6a48","hair":"#9a4a24","top":"#a8742f","bottom":"#2f4468","boots":"#3a2a1e","bulk":0.94,"scale":0.92,"prop":"rod","hat":"scarf","hatColor":"#d9b04a","hairStyle":"short"},"fala":"Obrigado por ajudar a todos por aqui. Que o vento lhe seja favorável."},
      {"npc":"pt-anabela","nome":"Anabela","titulo":"Boticária","pos":[-45.7,24.1],"face":-2.78,"female":true,"visual":{"skin":"#8a5a3c","hair":"#e8e6e0","top":"#d9733a","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":0.99,"scale":0.85,"prop":"bread","hairStyle":"braids","robe":true,"trim":"#e0b552"},"fala":"Quem chega ao porto sempre encontra uma mão amiga."},
      {"npc":"pt-joaquim","nome":"Joaquim","titulo":"Faroleiro","pos":[-42.6,21.6],"face":-2.15,"visual":{"skin":"#f0c19a","hair":"#6a4a2a","top":"#e6d9b0","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1,"scale":0.86,"prop":"bread","hairStyle":"short"},"fala":"O vento hoje vem do mar, e o porto acorda cedo."},
      {"npc":"rosa","existing":true},
      {"npc":"luzia","existing":true},
      {"npc":"rui","existing":true}
    ] },
    "E02": { askers: [
      {"npc":"pt-lourdes","nome":"Lourdes","titulo":"Lavadeira","pos":[-58.7,39.5],"face":0.65,"female":true,"visual":{"skin":"#c48b66","hair":"#c9c6bc","top":"#c4452d","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1.12,"scale":0.85,"prop":"rod","hat":"scarf","hatColor":"#d9b04a","hairStyle":"braids"},"fala":"Obrigado por ajudar a todos por aqui. Que o vento lhe seja favorável."},
      {"npc":"pt-tiago","nome":"Tiago","titulo":"Remador","pos":[-61.9,50.1],"face":1.91,"visual":{"skin":"#9a6a48","hair":"#1f1410","top":"#e6d9b0","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.01,"scale":0.89,"prop":"satchel","hairStyle":"short","beard":"long","beardColor":"#1f1410"},"fala":"Quem chega ao porto sempre encontra uma mão amiga."}
    ] },
    "E03": { askers: [
      {"npc":"pt-cecilia","nome":"Cecília","titulo":"Leiteira","pos":[47,31.4],"face":1.73,"female":true,"visual":{"skin":"#9a6a48","hair":"#b8742a","top":"#c4452d","bottom":"#4a3426","boots":"#3a2a1e","bulk":1.02,"scale":0.87,"prop":"satchel","hairStyle":"long","apron":"#f2e6c8"},"fala":"O vento hoje vem do mar, e o porto acorda cedo."}
    ] },
    "E04": { askers: [
      {"npc":"pt-benicio","nome":"Benício","titulo":"Vendedor de peixe","pos":[47.9,8],"face":1.57,"visual":{"skin":"#c48b66","hair":"#b8742a","top":"#3f6f8f","bottom":"#3a3226","boots":"#3a2a1e","bulk":0.93,"scale":0.95,"prop":"none","hairStyle":"short","beard":"short","beardColor":"#b8742a"},"fala":"Obrigado por ajudar a todos por aqui. Que o vento lhe seja favorável."},
      {"npc":"pt-violeta","nome":"Violeta","titulo":"Cantora do cais","pos":[52.2,15.8],"face":2.59,"female":true,"visual":{"skin":"#9a6a48","hair":"#3b2a5a","top":"#e6d9b0","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":0.94,"scale":0.84,"prop":"rod","hat":"cap","hatColor":"#c8402f","hairStyle":"long","apron":"#f2e6c8"},"fala":"Quem chega ao porto sempre encontra uma mão amiga."}
    ] },
    "T03": { askers: [
      {"npc":"pt-amaro","nome":"Amaro","titulo":"Ferrador","pos":[34.8,40],"face":1.57,"visual":{"skin":"#9a6a48","hair":"#9a4a24","top":"#9a4a5a","bottom":"#2f4468","boots":"#3a2a1e","bulk":1.01,"scale":0.87,"prop":"basket","hat":"cap","hatColor":"#7a4a2a","hairStyle":"none","beard":"short","beardColor":"#9a4a24"},"fala":"O vento hoje vem do mar, e o porto acorda cedo."}
    ] },
    "E05": { askers: [
      {"npc":"fl-jandira","nome":"Jandira","titulo":"Lenhadora","pos":[14.7,-49.3],"face":-2.12,"female":true,"visual":{"skin":"#d9a47a","hair":"#1f1410","top":"#5d6b33","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.11,"scale":0.89,"prop":"basket","hat":"hood","hatColor":"#3f6a2a","hairStyle":"long","apron":"#f2e6c8"},"fala":"A trilha está mais clara desde que alguém passou por aqui."},
      {"npc":"fl-caua","nome":"Cauã","titulo":"Rastreador","pos":[4.3,-44.8],"face":2.86,"visual":{"skin":"#cf9266","hair":"#b8742a","top":"#6f8f58","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":1.12,"scale":0.88,"prop":"basket","hat":"cap","hatColor":"#8a6a3a","hairStyle":"short","beard":"short","beardColor":"#b8742a"},"fala":"Na mata, quem anota o caminho nunca se perde."},
      {"npc":"fl-iara","nome":"Iara","titulo":"Coletora de ervas","pos":[-2,-51.3],"face":1.86,"female":true,"visual":{"skin":"#8a5a3c","hair":"#3b2a5a","top":"#3f5a3a","bottom":"#3a3226","boots":"#3a2a1e","bulk":1.05,"scale":0.88,"prop":"basket","hairStyle":"braids","apron":"#f2e6c8"},"fala":"Boa jornada, viajante."},
      {"npc":"fl-tobias","nome":"Tobias","titulo":"Carvoeiro","pos":[7.3,-63.1],"face":-0.03,"visual":{"skin":"#8a5a3c","hair":"#2e1d12","top":"#7a5a34","bottom":"#3a3226","boots":"#3a2a1e","bulk":1.09,"scale":0.91,"prop":"bow","hairStyle":"short","beard":"long","beardColor":"#2e1d12","wrinkles":true},"fala":"A trilha está mais clara desde que alguém passou por aqui."}
    ] },
    "E06": { giverAsks: false, askers: [
      {"npc":"fl-maira","nome":"Maíra","titulo":"Mateira","pos":[-17.4,-145.8],"face":1.98,"female":true,"visual":{"skin":"#b87c58","hair":"#c9a15a","top":"#8a6a3a","bottom":"#3a3226","boots":"#3a2a1e","bulk":1.03,"scale":0.87,"prop":"satchel","hat":"cap","hatColor":"#8a6a3a","hairStyle":"long"},"fala":"Na mata, quem anota o caminho nunca se perde."},
      {"npc":"fl-gaspar","nome":"Gaspar","titulo":"Guarda da mata","pos":[-11.4,-140.1],"face":2.99,"visual":{"skin":"#8a5a3c","hair":"#1f1410","top":"#4e7a3a","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.12,"scale":0.94,"prop":"basket","hairStyle":"short","beard":"short","beardColor":"#1f1410","wrinkles":true},"fala":"Boa jornada, viajante."},
      {"npc":"fl-ritinha","nome":"Ritinha","titulo":"Aprendiz de trilheira","pos":[3.5,-141.5],"face":-2.08,"female":true,"visual":{"skin":"#f0c19a","hair":"#2e1d12","top":"#8a6a3a","bottom":"#3a3226","boots":"#3a2a1e","bulk":1.13,"scale":0.9,"prop":"basket","hat":"cap","hatColor":"#8a6a3a","hairStyle":"braids"},"fala":"A trilha está mais clara desde que alguém passou por aqui."}
    ] },
    "T06": { askers: [
      {"npc":"fl-urbano","nome":"Urbano","titulo":"Resineiro","pos":[11.2,-144.8],"face":-1.59,"visual":{"skin":"#cf9266","hair":"#b8742a","top":"#8a6a3a","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1,"scale":0.87,"prop":"none","hairStyle":"short","beard":"long","beardColor":"#b8742a"},"fala":"Na mata, quem anota o caminho nunca se perde."}
    ] },
    "E07": { askers: [
      {"npc":"al-iris","nome":"Íris","titulo":"Anciã herbalista","pos":[38.5,-356.8],"face":-0.48,"female":true,"visual":{"skin":"#d9a47a","hair":"#c9a15a","top":"#b49868","bottom":"#4a3426","boots":"#3a2a1e","bulk":1.05,"scale":0.86,"prop":"none","hat":"scarf","hatColor":"#d9c88a","hairStyle":"braids"},"fala":"Aqui na aldeia ninguém passa fome nem pressa."},
      {"npc":"al-osvaldo","nome":"Osvaldo","titulo":"Moleiro","pos":[48,-360.7],"face":-1.19,"visual":{"skin":"#8a5a3c","hair":"#6a4a2a","top":"#8bbf6a","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.04,"scale":0.87,"prop":"none","hairStyle":"short"},"fala":"As ervas deste ano vieram fortes."},
      {"npc":"curandeira","existing":true}
    ] },
    "E08": { giverAsks: false, askers: [
      {"npc":"al-lucia","nome":"Lúcia","titulo":"Cozinheira","pos":[16.2,-352],"face":-0.02,"female":true,"visual":{"skin":"#b87c58","hair":"#2e1d12","top":"#6f8f58","bottom":"#2f4468","boots":"#3a2a1e","bulk":0.97,"scale":0.87,"prop":"bread","hat":"scarf","hatColor":"#d9c88a","hairStyle":"ponytail","apron":"#f2e6c8"},"fala":"Que o dia lhe seja leve, viajante."},
      {"npc":"al-teodoro","nome":"Teodoro","titulo":"Carroceiro","pos":[25.2,-350.5],"face":-0.89,"visual":{"skin":"#9a6a48","hair":"#4a2c1a","top":"#c4a070","bottom":"#4a3426","boots":"#3a2a1e","bulk":0.92,"scale":0.87,"prop":"satchel","hairStyle":"none"},"fala":"Aqui na aldeia ninguém passa fome nem pressa."},
      {"npc":"al-mariana","nome":"Mariana","titulo":"Parteira","pos":[19.1,-334],"face":-2.81,"female":true,"visual":{"skin":"#f0c19a","hair":"#3b2a5a","top":"#b49868","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1.14,"scale":0.87,"prop":"satchel","hat":"cap","hatColor":"#8a6a3a","hairStyle":"ponytail","apron":"#f2e6c8"},"fala":"As ervas deste ano vieram fortes."},
      {"npc":"al-cosme","nome":"Cosme","titulo":"Apicultor","pos":[7.2,-339.9],"face":1.91,"visual":{"skin":"#9a6a48","hair":"#c9a15a","top":"#efe6c8","bottom":"#5a4a32","boots":"#3a2a1e","bulk":1,"scale":0.91,"prop":"satchel","hairStyle":"short"},"fala":"Que o dia lhe seja leve, viajante."},
      {"npc":"al-anarosa","nome":"Ana Rosa","titulo":"Tecelã","pos":[5.6,-350.4],"face":0.95,"female":true,"visual":{"skin":"#9a6a48","hair":"#4a2c1a","top":"#c4a070","bottom":"#5a4a32","boots":"#3a2a1e","bulk":0.92,"scale":0.91,"prop":"bread","hat":"scarf","hatColor":"#8bbf6a","hairStyle":"bun","apron":"#f2e6c8","robe":true,"trim":"#e0b552"},"fala":"Aqui na aldeia ninguém passa fome nem pressa."}
    ] },
    "T08": { askers: [
      {"npc":"al-benedita","nome":"Benedita","titulo":"Tintureira","pos":[21.7,-360.6],"face":-0.4,"female":true,"visual":{"skin":"#cf9266","hair":"#9a4a24","top":"#8bbf6a","bottom":"#4a3426","boots":"#3a2a1e","bulk":1.02,"scale":0.87,"prop":"bread","hat":"scarf","hatColor":"#d9c88a","hairStyle":"braids"},"fala":"As ervas deste ano vieram fortes."}
    ] },
    "E09": { askers: [
      {"npc":"fj-beto","nome":"Beto","titulo":"Aprendiz de fornalha","pos":[297.4,-352.8],"face":-0.16,"visual":{"skin":"#e0ad84","hair":"#6a4a2a","top":"#8a5a3a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.26,"scale":0.79,"prop":"none","hat":"cap","hatColor":"#4a3018","hairStyle":"short","wrinkles":true,"apron":"#3a2a22","beard":"long","beardColor":"#6a4a2a"},"fala":"A forja nunca esfria, mas a conversa é sempre bem-vinda."},
      {"npc":"fj-jurema","nome":"Jurema","titulo":"Mestra das máquinas","pos":[305.3,-345.3],"face":-1.43,"female":true,"visual":{"skin":"#f0c19a","hair":"#2e1d12","top":"#4a4a56","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.21,"scale":0.79,"prop":"hammer","hairStyle":"bun","apron":"#3a2a22"},"fala":"Aqui cada peça tem o seu lugar na bancada."},
      {"npc":"fj-gorin","nome":"Gorin","titulo":"Fundidor","pos":[299.1,-335.1],"face":-2.81,"visual":{"skin":"#8a5a3c","hair":"#9a4a24","top":"#8a5a3a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.27,"scale":0.75,"prop":"hammer","hat":"cap","hatColor":"#4a3018","hairStyle":"short","beard":"short","beardColor":"#9a4a24","wrinkles":true,"apron":"#3a2a22"},"fala":"Cuidado com as fagulhas, viajante."},
      {"npc":"fj-thora","nome":"Thora","titulo":"Ferreira","pos":[286.8,-344],"face":1.57,"female":true,"visual":{"skin":"#b87c58","hair":"#e8e6e0","top":"#8a5a3a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.26,"scale":0.8,"prop":"scroll","hairStyle":"bun","apron":"#3a2a22"},"fala":"A forja nunca esfria, mas a conversa é sempre bem-vinda."},
      {"npc":"aprendiz","existing":true}
    ] },
    "E10": { giverAsks: false, askers: [
      {"npc":"fj-brum","nome":"Brum","titulo":"Carvoeiro da forja","pos":[296.7,-326.3],"face":-2.59,"visual":{"skin":"#d9a47a","hair":"#1f1410","top":"#8a3b22","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.23,"scale":0.75,"prop":"hammer","hat":"cap","hatColor":"#4a3018","hairStyle":"short","beard":"long","beardColor":"#1f1410","apron":"#3a2a22"},"fala":"Aqui cada peça tem o seu lugar na bancada."},
      {"npc":"fj-dagmar","nome":"Dagmar","titulo":"Afiadora","pos":[305.6,-328.2],"face":-1.97,"female":true,"visual":{"skin":"#c48b66","hair":"#4a2c1a","top":"#8a3b22","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.23,"scale":0.78,"prop":"hammer","hat":"cap","hatColor":"#4a3018","hairStyle":"braids","robe":true,"trim":"#e0b552","apron":"#3a2a22"},"fala":"Cuidado com as fagulhas, viajante."},
      {"npc":"fj-kolgrim","nome":"Kolgrim","titulo":"Mestre de bigorna","pos":[302.6,-318.8],"face":-2.53,"visual":{"skin":"#f0c19a","hair":"#6a4a2a","top":"#74382a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.27,"scale":0.79,"prop":"none","hat":"cap","hatColor":"#4a3018","hairStyle":"short","beard":"long","beardColor":"#6a4a2a","apron":"#3a2a22"},"fala":"A forja nunca esfria, mas a conversa é sempre bem-vinda."},
      {"npc":"fj-edda","nome":"Edda","titulo":"Gravadora de etiquetas","pos":[293.3,-317.5],"face":-3.06,"female":true,"visual":{"skin":"#9a6a48","hair":"#c9a15a","top":"#5a4a5a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.39,"scale":0.82,"prop":"hammer","hairStyle":"bun","apron":"#3a2a22"},"fala":"Aqui cada peça tem o seu lugar na bancada."},
      {"npc":"fj-hogar","nome":"Hogar","titulo":"Soprador de foles","pos":[284.2,-316],"face":2.73,"visual":{"skin":"#9a6a48","hair":"#9a4a24","top":"#8a5a3a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.21,"scale":0.79,"prop":"scroll","hat":"cap","hatColor":"#4a3018","hairStyle":"short","beard":"short","beardColor":"#9a4a24","apron":"#3a2a22"},"fala":"Cuidado com as fagulhas, viajante."},
      {"npc":"fj-runa","nome":"Runa","titulo":"Ajustadora de réguas","pos":[287.3,-325.2],"face":2.65,"female":true,"visual":{"skin":"#f0c19a","hair":"#e8e6e0","top":"#74382a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.28,"scale":0.79,"prop":"scroll","hat":"cap","hatColor":"#4a3018","hairStyle":"braids","apron":"#3a2a22"},"fala":"A forja nunca esfria, mas a conversa é sempre bem-vinda."},
      {"npc":"fj-valdo","nome":"Valdo","titulo":"Armeiro","pos":[283,-332.7],"face":1.71,"visual":{"skin":"#e6b48c","hair":"#3b2a5a","top":"#8a3b22","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.22,"scale":0.76,"prop":"hammer","hat":"cap","hatColor":"#4a3018","hairStyle":"short","apron":"#3a2a22","beard":"long","beardColor":"#3b2a5a"},"fala":"Aqui cada peça tem o seu lugar na bancada."},
      {"npc":"fj-magda","nome":"Magda","titulo":"Temperadora","pos":[278.4,-325.1],"face":2.15,"female":true,"visual":{"skin":"#e6b48c","hair":"#1f1410","top":"#5a4a5a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.2,"scale":0.75,"prop":"scroll","hairStyle":"braids","apron":"#3a2a22"},"fala":"Cuidado com as fagulhas, viajante."},
      {"npc":"fj-orvin","nome":"Orvin","titulo":"Fiscal de medidas","pos":[275.3,-337.2],"face":1.38,"visual":{"skin":"#e6b48c","hair":"#c9c6bc","top":"#5a4a5a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.39,"scale":0.76,"prop":"none","hairStyle":"short","apron":"#3a2a22","beard":"short","beardColor":"#c9c6bc"},"fala":"A forja nunca esfria, mas a conversa é sempre bem-vinda."}
    ] },
    "E11": { giverAsks: false, askers: [
      {"npc":"fj-berta","nome":"Berta","titulo":"Serralheira","pos":[319.6,-334.5],"face":-1.04,"female":true,"visual":{"skin":"#b87c58","hair":"#4a2c1a","top":"#4a4a56","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.31,"scale":0.8,"prop":"scroll","hat":"cap","hatColor":"#4a3018","hairStyle":"braids","robe":true,"trim":"#e0b552","apron":"#3a2a22"},"fala":"Aqui cada peça tem o seu lugar na bancada."},
      {"npc":"fj-tunga","nome":"Tunga","titulo":"Mineiro","pos":[312.1,-339],"face":-0.01,"visual":{"skin":"#e6b48c","hair":"#c9a15a","top":"#8a3b22","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.3,"scale":0.77,"prop":"none","hairStyle":"none","apron":"#3a2a22","beard":"short","beardColor":"#c9a15a"},"fala":"Cuidado com as fagulhas, viajante."},
      {"npc":"fj-fenrik","nome":"Fenrik","titulo":"Ferreiro de ferraduras","pos":[319.5,-343.8],"face":-0.5,"visual":{"skin":"#b87c58","hair":"#9a4a24","top":"#74382a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.24,"scale":0.81,"prop":"none","hairStyle":"short","apron":"#3a2a22","beard":"long","beardColor":"#9a4a24"},"fala":"A forja nunca esfria, mas a conversa é sempre bem-vinda."},
      {"npc":"fj-ilda","nome":"Ilda","titulo":"Cuteleira","pos":[328.5,-336.1],"face":-1.22,"female":true,"visual":{"skin":"#c48b66","hair":"#2e1d12","top":"#8a3b22","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.26,"scale":0.77,"prop":"hammer","hat":"cap","hatColor":"#4a3018","hairStyle":"bun","apron":"#3a2a22"},"fala":"Aqui cada peça tem o seu lugar na bancada."},
      {"npc":"ferreiro2","existing":true},
      {"npc":"fj-garrick","nome":"Garrick","titulo":"Guarda do pátio","pos":[310.6,-313.3],"face":3.06,"visual":{"skin":"#cf9266","hair":"#6a4a2a","top":"#6a4a4a","bottom":"#3a3238","boots":"#3a2a1e","bulk":1.3,"scale":0.77,"prop":"hammer","hairStyle":"none","beard":"short","beardColor":"#6a4a2a","apron":"#3a2a22"},"fala":"Cuidado com as fagulhas, viajante."}
    ] },
    "E12": { askers: [
      {"npc":"co-tina","nome":"Tina","titulo":"Mensageira das colinas","pos":[313,-160],"face":1.57,"female":true,"visual":{"skin":"#8a5a3c","hair":"#1f1410","top":"#3f5a3a","bottom":"#3d4a66","boots":"#3a2a1e","bulk":1.13,"scale":0.88,"prop":"none","hat":"cap","hatColor":"#7a4a2a","hairStyle":"long","cloak":"#b08a3a"},"fala":"Do alto das colinas se vê o reino inteiro."},
      {"npc":"co-rodrigo","nome":"Rodrigo","titulo":"Patrulheiro","pos":[320.3,-169.3],"face":0.18,"visual":{"skin":"#8a5a3c","hair":"#e8e6e0","top":"#55704a","bottom":"#3a3226","boots":"#3a2a1e","bulk":0.92,"scale":0.91,"prop":"bow","hairStyle":"short"},"fala":"O vento nas colinas leva o recado longe."},
      {"npc":"co-ayla","nome":"Ayla","titulo":"Vigia da torre","pos":[335.5,-163],"face":-1.35,"female":true,"visual":{"skin":"#e0ad84","hair":"#2e1d12","top":"#55704a","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.03,"scale":0.88,"prop":"bow","hat":"cap","hatColor":"#7a4a2a","hairStyle":"braids","apron":"#f2e6c8","cloak":"#8a6a3a"},"fala":"Boa travessia, viajante."},
      {"npc":"co-matias","nome":"Matias","titulo":"Cordoeiro","pos":[321.9,-150.9],"face":3.13,"visual":{"skin":"#9a6a48","hair":"#c9a15a","top":"#4a6a8a","bottom":"#3d4a66","boots":"#3a2a1e","bulk":1,"scale":0.92,"prop":"none","hairStyle":"short","beard":"short","beardColor":"#c9a15a"},"fala":"Do alto das colinas se vê o reino inteiro."}
    ] },
    "E13": { giverAsks: false, askers: [
      {"npc":"co-yara","nome":"Yara","titulo":"Patrulheira","pos":[326.7,-160.6],"face":1.01,"female":true,"visual":{"skin":"#cf9266","hair":"#c9c6bc","top":"#b08a3a","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":0.96,"scale":0.87,"prop":"none","hairStyle":"long","cloak":"#5d6b33"},"fala":"O vento nas colinas leva o recado longe."},
      {"npc":"co-heitor","nome":"Heitor","titulo":"Pastor de cabras","pos":[343,-157.7],"face":-1.38,"visual":{"skin":"#cf9266","hair":"#c9a15a","top":"#55704a","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":1.1,"scale":0.92,"prop":"map","hairStyle":"short","beard":"short","beardColor":"#c9a15a","cloak":"#b08a3a"},"fala":"Boa travessia, viajante."},
      {"npc":"co-lorena","nome":"Lorena","titulo":"Vigia da torre","pos":[342.7,-168.2],"face":-0.62,"female":true,"visual":{"skin":"#e0ad84","hair":"#3b2a5a","top":"#3f5a3a","bottom":"#3a3226","boots":"#3a2a1e","bulk":0.93,"scale":0.86,"prop":"satchel","hat":"cap","hatColor":"#7a4a2a","hairStyle":"ponytail","cloak":"#5d6b33"},"fala":"Do alto das colinas se vê o reino inteiro."},
      {"npc":"co-davi","nome":"Davi","titulo":"Entregador de placas","pos":[342.9,-146.9],"face":-2.37,"visual":{"skin":"#d9a47a","hair":"#c9a15a","top":"#7a4a3a","bottom":"#4b3a2a","boots":"#3a2a1e","bulk":1.05,"scale":0.87,"prop":"map","hairStyle":"none"},"fala":"O vento nas colinas leva o recado longe."},
      {"npc":"co-elisa","nome":"Elisa","titulo":"Pintora de bandeiras","pos":[335.2,-142.5],"face":-3.05,"female":true,"visual":{"skin":"#b87c58","hair":"#3b2a5a","top":"#55704a","bottom":"#3a3226","boots":"#3a2a1e","bulk":1.07,"scale":0.9,"prop":"none","hat":"cap","hatColor":"#7a4a2a","hairStyle":"long","apron":"#f2e6c8"},"fala":"Boa travessia, viajante."}
    ] },
    "E14": { askers: [
      {"npc":"co-samuel","nome":"Samuel","titulo":"Vigia da torre","pos":[352.9,-143.6],"face":-1.39,"visual":{"skin":"#f0c19a","hair":"#e8e6e0","top":"#3f5a3a","bottom":"#3a3226","boots":"#3a2a1e","bulk":0.94,"scale":0.92,"prop":"none","hat":"cap","hatColor":"#7a4a2a","hairStyle":"short"},"fala":"Do alto das colinas se vê o reino inteiro."},
      {"npc":"co-noemi","nome":"Noemi","titulo":"Agricultora","pos":[350.1,-152.6],"face":-0.52,"female":true,"visual":{"skin":"#b87c58","hair":"#b8742a","top":"#7a4a3a","bottom":"#3a3226","boots":"#3a2a1e","bulk":0.94,"scale":0.91,"prop":"none","hairStyle":"ponytail","robe":true,"trim":"#e0b552","cloak":"#8a6a3a"},"fala":"O vento nas colinas leva o recado longe."},
      {"npc":"co-bento","nome":"Bento","titulo":"Carregador","pos":[347.1,-132.9],"face":-2.81,"visual":{"skin":"#f0c19a","hair":"#4a2c1a","top":"#4a6a8a","bottom":"#3d4a66","boots":"#3a2a1e","bulk":0.95,"scale":0.87,"prop":"bow","hat":"hood","hatColor":"#b08a3a","hairStyle":"short","cloak":"#5d6b33"},"fala":"Boa travessia, viajante."},
      {"npc":"co-cassia","nome":"Cássia","titulo":"Cartógrafa das colinas","pos":[338.3,-131.5],"face":2.64,"female":true,"visual":{"skin":"#cf9266","hair":"#4a2c1a","top":"#55704a","bottom":"#3a3226","boots":"#3a2a1e","bulk":1,"scale":0.87,"prop":"satchel","hairStyle":"bun","apron":"#f2e6c8","robe":true,"trim":"#e0b552","cloak":"#5d6b33"},"fala":"Do alto das colinas se vê o reino inteiro."}
    ] },
    "E15": { giverAsks: false, askers: [
      {"npc":"co-icaro","nome":"Ícaro","titulo":"Batedor","pos":[346.5,-157.5],"face":-0.87,"visual":{"skin":"#b87c58","hair":"#2e1d12","top":"#b08a3a","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1.15,"scale":0.86,"prop":"satchel","hat":"hood","hatColor":"#b08a3a","hairStyle":"short","beard":"short","beardColor":"#2e1d12"},"fala":"O vento nas colinas leva o recado longe."},
      {"npc":"co-flora","nome":"Flora","titulo":"Pastora","pos":[354.5,-152.5],"face":-2.13,"female":true,"visual":{"skin":"#8a5a3c","hair":"#9a4a24","top":"#55704a","bottom":"#4a3426","boots":"#3a2a1e","bulk":1.04,"scale":0.84,"prop":"map","hairStyle":"bun","cloak":"#5d6b33"},"fala":"Boa travessia, viajante."},
      {"npc":"co-leandro","nome":"Leandro","titulo":"Carpinteiro de placas","pos":[351.8,-160.9],"face":0.31,"visual":{"skin":"#9a6a48","hair":"#2e1d12","top":"#d9c48a","bottom":"#3a3226","boots":"#3a2a1e","bulk":0.97,"scale":0.88,"prop":"map","hairStyle":"none","cloak":"#8a6a3a"},"fala":"Do alto das colinas se vê o reino inteiro."},
      {"npc":"co-dandara","nome":"Dandara","titulo":"Patrulheira","pos":[358.2,-166.4],"face":-0.86,"female":true,"visual":{"skin":"#cf9266","hair":"#e8e6e0","top":"#2f4a38","bottom":"#2f4468","boots":"#3a2a1e","bulk":0.93,"scale":0.91,"prop":"scroll","hairStyle":"braids","apron":"#f2e6c8","robe":true,"trim":"#e0b552"},"fala":"O vento nas colinas leva o recado longe."}
    ] },
    "E16": { giverAsks: false, askers: [
      {"npc":"co-otavio","nome":"Otávio","titulo":"Vigia da torre","pos":[314.4,-144.7],"face":0.18,"visual":{"skin":"#d9a47a","hair":"#6a4a2a","top":"#d9c48a","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1.09,"scale":0.96,"prop":"none","hairStyle":"short","cloak":"#5d6b33"},"fala":"Boa travessia, viajante."},
      {"npc":"co-rute","nome":"Rute","titulo":"Tecelã de cordas","pos":[306.8,-136.1],"face":1.56,"female":true,"visual":{"skin":"#e0ad84","hair":"#c9c6bc","top":"#d9c48a","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":1.1,"scale":0.84,"prop":"scroll","hairStyle":"braids","cloak":"#5d6b33"},"fala":"Do alto das colinas se vê o reino inteiro."},
      {"npc":"co-caio","nome":"Caio","titulo":"Ajudante do posto","pos":[311.5,-128.3],"face":2.61,"visual":{"skin":"#b87c58","hair":"#1f1410","top":"#d9c48a","bottom":"#4a3426","boots":"#3a2a1e","bulk":1.09,"scale":0.93,"prop":"bow","hat":"cap","hatColor":"#7a4a2a","hairStyle":"short"},"fala":"O vento nas colinas leva o recado longe."}
    ] },
    "T15": { askers: [
      {"npc":"co-sonia","nome":"Sônia","titulo":"Cozinheira do posto","pos":[350.2,-177],"face":0.03,"female":true,"visual":{"skin":"#cf9266","hair":"#b8742a","top":"#2f4a38","bottom":"#4a3426","boots":"#3a2a1e","bulk":1,"scale":0.89,"prop":"bow","hairStyle":"ponytail","cloak":"#8a6a3a"},"fala":"Boa travessia, viajante."},
      {"npc":"co-vitor","nome":"Vítor","titulo":"Batedor","pos":[358.9,-170.9],"face":-1.26,"visual":{"skin":"#cf9266","hair":"#6a4a2a","top":"#3f5a3a","bottom":"#2f4468","boots":"#3a2a1e","bulk":0.99,"scale":0.86,"prop":"bow","hat":"hood","hatColor":"#b08a3a","hairStyle":"short","cloak":"#8a6a3a"},"fala":"Do alto das colinas se vê o reino inteiro."}
    ] },
    "E17": { askers: [
      {"npc":"ec-orlando","nome":"Orlando","titulo":"Guarda da Fortaleza","pos":[311.1,30.6],"face":1.41,"visual":{"skin":"#d9a47a","hair":"#9a4a24","top":"#3a3258","bottom":"#4a3426","boots":"#3a2a1e","bulk":1.14,"scale":0.94,"prop":"crystal","hairStyle":"short","beard":"short","beardColor":"#9a4a24","wrinkles":true,"cloak":"#1c1938","robe":true,"trim":"#c9cdd8"},"fala":"A luz violeta ainda tremula no alto da Fortaleza."},
      {"npc":"ec-isis","nome":"Ísis","titulo":"Escriba das luzes","pos":[317,23.1],"face":0.33,"female":true,"visual":{"skin":"#8a5a3c","hair":"#3b2a5a","top":"#55507a","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":1.12,"scale":0.86,"prop":"crystal","hat":"hood","hatColor":"#3a3258","hairStyle":"long","apron":"#f2e6c8","cloak":"#4a2a8a","robe":true,"trim":"#c9cdd8"},"fala":"Por aqui o silêncio pesa, mas ajudar alivia."},
      {"npc":"ec-mateus","nome":"Mateus","titulo":"Vigia do núcleo","pos":[325.8,24.4],"face":-0.65,"visual":{"skin":"#9a6a48","hair":"#9a4a24","top":"#6a6490","bottom":"#4a3a2a","boots":"#3a2a1e","bulk":1.07,"scale":0.92,"prop":"crystal","hairStyle":"short","cloak":"#1c1938","robe":true,"trim":"#c9cdd8"},"fala":"Siga com cuidado, viajante."},
      {"npc":"ec-beatriz","nome":"Beatriz","titulo":"Arquivista","pos":[330.3,32.1],"face":-1.58,"female":true,"visual":{"skin":"#b87c58","hair":"#3b2a5a","top":"#3a3258","bottom":"#2f4468","boots":"#3a2a1e","bulk":0.99,"scale":0.87,"prop":"staff","hat":"hood","hatColor":"#3a3258","hairStyle":"ponytail","cloak":"#3a3258","robe":true,"trim":"#c9cdd8"},"fala":"A luz violeta ainda tremula no alto da Fortaleza."},
      {"npc":"ec-cirilo","nome":"Cirilo","titulo":"Aprendiz de feiticeiro","pos":[323.3,47.1],"face":-2.93,"visual":{"skin":"#e6b48c","hair":"#2e1d12","top":"#3a3258","bottom":"#5a4a32","boots":"#3a2a1e","bulk":1.02,"scale":0.95,"prop":"scroll","hairStyle":"short","cloak":"#1c1938","robe":true,"trim":"#c9cdd8"},"fala":"Por aqui o silêncio pesa, mas ajudar alivia."}
    ] },
    "E18": { askers: [
      {"npc":"ca-claudio","nome":"Cláudio","titulo":"Escrivão do rei","pos":[161,-147.6],"face":2.58,"visual":{"skin":"#f0c19a","hair":"#1f1410","top":"#1c2650","bottom":"#5a4a2a","boots":"#3a2a1e","bulk":1.02,"scale":0.95,"prop":"map","hairStyle":"short","beard":"short","beardColor":"#1f1410"},"fala":"O Castelo escuta cada região, uma de cada vez."},
      {"npc":"ca-helena","nome":"Helena","titulo":"Cartógrafa real","pos":[168.8,-141.2],"face":-2.26,"female":true,"visual":{"skin":"#9a6a48","hair":"#4a2c1a","top":"#a8272f","bottom":"#2f4468","boots":"#3a2a1e","bulk":1.01,"scale":0.9,"prop":"scroll","hairStyle":"braids","apron":"#f2e6c8","robe":true,"trim":"#e0b552"},"fala":"Que a Aurora ilumine o seu caminho."},
      {"npc":"ca-augusto","nome":"Augusto","titulo":"Arauto","pos":[175.4,-134.7],"face":-2.35,"visual":{"skin":"#e0ad84","hair":"#e8e6e0","top":"#7a56c4","bottom":"#3a3226","boots":"#3a2a1e","bulk":1.11,"scale":0.92,"prop":"scroll","hairStyle":"none","beard":"long","beardColor":"#e8e6e0"},"fala":"Foi uma honra ajudar, viajante."},
      {"npc":"repB","existing":true},
      {"npc":"representantes","existing":true},
      {"npc":"repA","existing":true}
    ] }
  };
  // </ASKERS>
  for (const q of quests) { const a = ASKERS[q.id]; if (!a) continue; q.askers = a.askers; if (a.giverAsks === false) q.giverAsks = false; }

  // ── Descobertas opcionais (complemento sugerido; nada aqui é pré-requisito) ──
  const collectibles = {
    // Mapa da mãe de Lia (gancho do Lucas: Lia guarda um mapa com anotações da mãe, mensageira).
    // Em cada ilha, um mapa rasgado em partes iguais; o diário mostra a fração reunida. O texto da carta é do Lucas, se ele quiser escrevê-lo.
    mapFragments: [
      { zone: 'porto', parts: 4, display: 'fracao', pos: [[-70, 60], [72, 50], [-24, 0], [40, 90]] },
      { zone: 'floresta', parts: 8, display: 'fracao',
        pos: [[-13, -84], [-50, -122], [-16, -136], [34, -96], [70, -120], [3, -184], [20, -215], [-60, -70]] },
      { zone: 'aldeia', parts: 4, display: 'fracao', pos: [[-20, -380], [90, -310], [35, -412], [70, -322]] },
      { zone: 'forja', parts: 12, display: 'fracao',
        pos: [[222, -280], [250, -300], [270, -272], [300, -300], [340, -280], [370, -330], [345, -370], [310, -400], [260, -390], [230, -370], [250, -340], [372, -400]] },
      { zone: 'colinas', parts: 6, display: 'fracao', pos: [[260, -220], [400, -200], [410, -120], [280, -80], [370, -90], [290, -160]] }
    ],
    mapReward: { xp: 60, lore: 'trecho do mapa da mãe de Lia (texto a escrever pelo Lucas)' },
    // Marcos sem inscrição nas pontes e estradas (roads[].milestones). O jogador inscreve a fração do caminho.
    milestoneReward: { xp: 20 }
  };

  return { WORLD, zones, roads, reconexoes, npcs, npcsExistentes, presentes, npcMoves, cues, quests, collectibles };
})();

if (typeof module !== 'undefined') module.exports = { mundoAberto };
