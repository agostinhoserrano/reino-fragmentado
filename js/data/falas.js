// Falas centralizadas dos NPCs (voz pré-gravada). Cada fala tem um npcId; a chave do áudio é sha1(texto.trim()).slice(0,10).
// O nome do jogador NUNCA entra no texto falado: a fala usa "viajante" e a legenda mostra o nome (ver GREETING e speechPlan).
// tools/listar_falas_npc.mjs lê este módulo + os bancos de perguntas e gera tools/falas_npc.json e tools/elenco_npc.json.

/** Elenco para a escolha de vozes. */
export const ELENCO = {
  aldren:  { name: 'Aldren', role: 'Arquivista do cais, ex-companheiro de viagens de Selena', gender: 'M', age: 'idoso (65+)', pitch: 'grave, rouco e calmo', pace: 'pausado, sábio', notes: 'barba grisalha, cajado com cristal' },
  ines:    { name: 'Inês, a mercadora', role: 'Mercadora do mercado das bandeiras', gender: 'F', age: 'adulta (35-45)', pitch: 'médio, expressivo', pace: 'rápido e animado', notes: 'vendedora esperta e simpática' },
  tome:    { name: 'Tomé, o padeiro', role: 'Padeiro do porto', gender: 'M', age: 'adulto (40-55)', pitch: 'médio-grave, caloroso', pace: 'tranquilo, bonachão', notes: 'robusto, bom humor' },
  mira:    { name: 'Mira', role: 'Estudiosa dos cristais, oficina de partilha', gender: 'F', age: 'jovem adulta (25-30)', pitch: 'médio-agudo, claro', pace: 'curioso, entusiasmado', notes: 'cientista alegre' },
  rui:     { name: 'Rui, o pescador', role: 'Pescador do píer do sul', gender: 'M', age: 'idoso (60-70)', pitch: 'grave, áspero de maresia', pace: 'lento', notes: 'homem do mar, mais velho' },
  luzia:   { name: 'Luzia, a vendedora', role: 'Vendedora de laranjas na banca do cais', gender: 'F', age: 'meia-idade (45-55)', pitch: 'médio, forte', pace: 'animado, pregão de feira', notes: 'voz de quem chama freguês' },
  teo:     { name: 'Téo, o mensageiro', role: 'Mensageiro que circula pela praça', gender: 'M', age: 'jovem (18-22)', pitch: 'médio-agudo, enérgico', pace: 'rápido', notes: 'rapaz esperto' },
  bia:     { name: 'Bia, a aprendiz', role: 'Aprendiz na banca da padaria', gender: 'F', age: 'adolescente (13-15)', pitch: 'agudo, jovem', pace: 'animado, um pouco tímido', notes: 'menina curiosa' },
  rosa:    { name: 'Rosa, a moradora', role: 'Moradora das casas altas', gender: 'F', age: 'idosa (70+)', pitch: 'médio-agudo trêmulo, doce', pace: 'devagar, afetuoso', notes: 'avó observadora' },
  lia:     { name: 'Lia, guardiã do porto', role: 'Cartógrafa e guardiã da escadaria norte', gender: 'F', age: 'jovem adulta (24-30)', pitch: 'médio, firme e gentil', pace: 'claro, decidido', notes: 'protagonista aliada, busca o rastro da mãe' },
  nara:    { name: 'Nara, guardiã das trilhas', role: 'Guardiã da Floresta dos Marcos', gender: 'F', age: 'adulta (30-40)', pitch: 'grave para mulher, voz baixa e calma', pace: 'lento, sussurrante', notes: 'mulher da floresta, fala baixo' },
  aldeao1: { name: 'Morador do porto', role: 'Aldeão ambulante', gender: 'M', age: 'adulto (30-40)', pitch: 'médio', pace: 'natural', notes: 'figurante masculino' },
  aldeao2: { name: 'Moradora do porto', role: 'Aldeã ambulante', gender: 'F', age: 'adulta (30-40)', pitch: 'médio', pace: 'natural', notes: 'figurante feminina' },
  aldeao3: { name: 'Moradora jovem do porto', role: 'Aldeã ambulante', gender: 'F', age: 'jovem (20-25)', pitch: 'médio-agudo', pace: 'leve', notes: 'figurante jovem' },
  iris:    { name: 'Dona Íris', role: 'Anciã da Aldeia dos Curandeiros', gender: 'F', age: 'idosa (70+)', pitch: 'médio-grave suave', pace: 'lento, acolhedor', notes: 'curandeira, herbalista' },
  beto:    { name: 'Beto', role: 'Aprendiz da Forja das Centelhas', gender: 'M', age: 'jovem (17-20)', pitch: 'médio, animado', pace: 'rápido, entusiasmado', notes: 'ajudante de Borin' },
  jurema:  { name: 'Mestra Jurema', role: 'Mestra das máquinas da Forja', gender: 'F', age: 'adulta madura (50-60)', pitch: 'médio-grave, autoritária', pace: 'firme, didático', notes: 'engenheira severa e gentil' },
  tina:    { name: 'Tina', role: 'Mensageira das Colinas das Travessias', gender: 'F', age: 'criança/pré-adolescente (10-12)', pitch: 'agudo', pace: 'rápido, vivaz', notes: 'menina atlética' },
};

/** Saudação genérica (sem o nome do jogador): a legenda mostra "Olá, <nome>!" */
export const GREETING = 'Olá, viajante!';
export const greetingFor = nick => 'Olá, ' + nick + '!';

/** ~15 falas curtas de reação do tutor (todos os NPCs de encontro as gravam). */
export const CORRECT_POOL = ['Muito bem!', 'Isso mesmo!', 'Exatamente!', 'Perfeito, é isso.', 'Você acertou!', 'Ótimo raciocínio!', 'Isso confere!', 'Boa! Era essa mesmo.', 'Excelente!'];
export const RETRY_POOL = ['Quase lá, olhe de novo.', 'Hum, vamos conferir isso.', 'Ainda não, mas você está perto.', 'Tente de outro jeito.', 'Releia a pergunta com calma.', 'Quase! Observe o modelo.'];
export const RELEIA = 'Releia a pergunta em destaque e envie sua conclusão.';
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/** Falas dos moradores (npcId -> texto). Texto exato do jogo original. */
export const RESIDENT_LINES = {
  rui: 'Eu pesco aqui desde antes da ruptura. Olhe para o farol. Se você subir pela praça central, encontrará o caminho das casas altas.',
  luzia: 'Laranjas em cestos pequenos e grandes! Se eu disser que vendi meio cesto, pergunte de qual cesto estou falando.',
  teo: 'Hoje levo notícias entre a oficina e o arquivo. Na praça, dá para contornar a fonte e escolher por qual rua seguir.',
  bia: 'Tomé está preparando pão dentro da padaria. A porção de cada pessoa depende de quantos pães e viajantes temos.',
  rosa: 'Da minha janela dá para ver quem chega de barco. Depois da ruptura, o primeiro mensageiro trouxe uma carta molhada e cheia de boas notícias.',
};

/** Falas de NPCs de missão quando não há missão a oferecer agora (frases do próprio material do Lucas ou neutras). */
export const IDLE_LINES = {
  responsavel: 'A cozinha comunitária alimenta quem vive aqui e quem passa. Eu só abro uma reserva depois de saber quanto ela guarda.',
  borin: 'A forja nunca esfria. Antes de martelar, confiro tudo no mesmo metro: barras que parecem diferentes às vezes são a mesma medida.',
  aprendiz: 'Estou aprendendo a ler as etiquetas das barras. Mestre Borin diz que o nome na etiqueta não é a medida: a medida é o que cabe na régua.',
  ferreiros: 'A Passagem só reabre depois da inspeção do plano. Cada trecho precisa caber no desenho, sem sobra nem falta.',
  mensageiro: 'Levo mapas de um lado a outro da trilha. Quando dois registros parecem diferentes, eu confiro se marcam o mesmo lugar antes de reescrever qualquer placa.',
  trabalhador: 'No depósito, cada saco tem um lugar e cada anotação precisa ser entendida por quem vier depois de mim.',
  aldren: 'O Arquivo do Cais continua aberto. A pergunta que cada Guardião registra fica guardada para ser retomada mais adiante.',
  ines: 'O mercado segue aberto. Antes de dizer "metade", eu sempre pergunto: metade de quê?',
  tome: 'O forno não para. Quando todos recebem a mesma quantidade, ninguém reclama do tamanho da fatia.',
  mira: 'Os Guardiões viajam juntos. Cada um enxerga o mapa de um jeito, e é por isso que conferimos tudo.',
  lia: 'Um mapa também precisa ser legível por quem não o desenhou. Uma ficha também.',
  cael: 'Se o registro disser só "corte a corda", ninguém sabe quanto retirar nem o que resta. Eu anoto tudo, e aceito que me corrijam.',
  patrulheiro: 'O código das torres vem em porcentagens. Eu só sei contar quadros, mas cada quadro conta.',
  selena: 'Continuo discordando de parte do plano, mas o núcleo já não está comigo. Quero ver as comunidades conferindo cada decisão.',
  rei: 'Um plano precisa ser legível por todos, até por quem discorda dele. Só assim o Coração se mantém inteiro.',
  aldrenCastelo: 'O Arquivo da Jornada continua aberto. Chegaram registros novos, guardados para quem quiser consultá-los.',
  nara: 'Eu conheço esta trilha. Quem chega precisa encontrar o caminho sem depender de mim.',
};

/** Falas de chamada/entrega das missões (texto do jogo original, em primeira pessoa quando era narração). */
export const QUEST_LINES = {
  lia: {
    before: 'A Floresta dos Marcos fica logo adiante. Antes de seguir, reúna os quatro selos do porto e traga-os para mim.',
    ready: 'Os quatro selos estão aqui! Entregue-os e leve a primeira ponta azul do Coração de Numerária.',
    done: 'A passagem está aberta. Suba a escadaria para encontrar a trilha de Nara.',
    complete: 'Guardei os quatro selos e aqui está a primeira ponta azul. A escadaria para a Floresta dos Marcos está aberta.',
  },
  nara: { offer: 'O caminho oeste guarda três marcos. Registre cada um deles e leve os registros à bancada da ponte.' },
  aldeao: [
    'Bom dia! O vento anda mudando desde a ruptura.',
    'Se procura trabalho, converse com o pessoal das bancas e com o Arquivo.',
    'Dizem que há baús escondidos por aí, mas quem acha também precisa dividir direitinho.',
    'A escadaria norte fica trancada. A guardiã Lia sabe o motivo.',
    'Já reparou? Cada rua tem um jeito de repartir o dia.',
  ],
};

/** Linhas de contexto de cada estação (jogo original) */
export const STOP_LINES = [
  'Os registros de partida guardam o que sabíamos antes de atravessar as pontes. Como você pensaria sobre essas frações hoje?',
  'Duas bandeiras foram cortadas ao meio, mas os pedaços têm tamanhos diferentes. Pode conferir o que cada registro tomou como inteiro?',
  'Os viajantes voltaram. Temos pão para repartir, desde que cada um receba a mesma quantidade e nada sobre.',
  'Acompanhe os modelos da minha bancada. Vamos identificar as frações e conferir se os kits da próxima viagem vão sair com porções iguais.',
];
export const STOP_NPC = ['aldren', 'ines', 'tome', 'mira'];

/**
 * Plano de fala: dado o texto exibido e o texto falado, devolve os trechos de áudio.
 * Ex.: speechPlan(['Olá, viajante!', STOP_LINES[0]]) -> voz fala os dois clipes; a legenda usa greetingFor(nome).
 */
export const speechPlan = (...parts) => parts.flat().filter(Boolean);
