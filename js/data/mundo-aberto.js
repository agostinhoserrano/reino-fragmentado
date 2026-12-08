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
    mensageiro: { name: 'O mensageiro', zone: 'floresta', pos: [-2, -146], look: 'sem arte do Lucas: capa de viagem, bolsa de mensageiro com um mapa em oitavos', semNome: true },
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
    q('T06', 'floresta', 'tema', 'Tema breve: Dois mapas da trilha', 'mensageiro', [-2, -146], { pos: [14, -192], prop: 'duas-tiras' },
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
