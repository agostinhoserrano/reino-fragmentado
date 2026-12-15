// Conteúdo e dados de mundo (data-driven): falas, áreas descobríveis, colecionáveis, zonas e estradas.
// Para acrescentar uma região: adicione-a em ZONES (com `connects`), suas AREAS e COLLECTIBLES; o registro em
// js/world/zones/index.js decide quando construir/ocultar cada zona conforme a distância.

export { STOP_LINES } from './falas.js?v=aed5dbba19';

export const MARKER_TEXT = [
  ['1/4', 'Um dos quatro trechos iguais foi percorrido desde o início.'],
  ['2/4', 'O segundo marco indica a metade do percurso de referência.'],
  ['3/4', 'Falta apenas um dos quatro trechos iguais para completar o percurso de referência.'],
];

/** Zonas do mundo. `built` = construída agora; as demais são esboços com estrada de saída já traçada. */
export const ZONES = [
  { id: 'porto', name: 'Porto dos Ventos', center: [0, 30], radius: 125, built: true, spawn: { x: 0, z: 70, yaw: Math.PI } },
  { id: 'floresta', name: 'Floresta dos Marcos', center: [10, -130], radius: 140, built: true, spawn: { x: 0, z: -40, yaw: 0 } },
  // ilhas flutuantes (coordenadas do mapa do Lucas, js/data/mundo-aberto.js); `built` liga o motor de missões da região
  { id: 'aldeia', name: 'Aldeia dos Curandeiros', center: [36, -340], radius: 112, built: true, spawn: { x: 31, z: -280, yaw: 0 } },
  { id: 'forja', name: 'Forja das Centelhas', center: [300, -346], radius: 112, built: true, spawn: { x: 224, z: -346, yaw: -Math.PI / 2 } },
  { id: 'colinas', name: 'Colinas das Travessias', center: [330, -150], radius: 115, margin: 150, built: true, spawn: { x: 328, z: -226, yaw: Math.PI } },
  { id: 'eclipse', name: 'Fortaleza do Eclipse', center: [320, 30], radius: 100, margin: 230, built: true, spawn: { x: 326, z: -28, yaw: Math.PI } },
  { id: 'castelo', name: 'Castelo da Aurora', center: [165, -150], radius: 90, margin: 420, built: true, spawn: { x: 200, z: -97, yaw: 2.15 } },
];

/** Estradas entre zonas (polilinhas) — as não construídas terminam em placa "em breve" no portão. */
export const ROADS = [
  { from: 'porto', to: 'floresta', pts: [[0, -5], [0, -31]] },
  { from: 'floresta', to: 'aldeia', pts: [[30, -236], [31, -262], [31, -300]] },
  { from: 'aldeia', to: 'forja', pts: [[31, -300], [-60, -320], [-220, -330]] },
  { from: 'aldeia', to: 'colinas', pts: [[31, -300], [120, -330], [220, -350]] },
  { from: 'colinas', to: 'castelo', pts: [[220, -350], [120, -440], [0, -520]] },
  { from: 'castelo', to: 'fortaleza', pts: [[0, -520], [0, -620], [0, -720]] },
];

/** Áreas nomeadas: ao entrar pela primeira vez, "Área descoberta" + XP. */
export const AREAS = [
  { id: 'cais-oeste', name: 'Cais dos Pescadores', zone: 'porto', x: -46, z: 76, r: 20, xp: 15 },
  { id: 'cais-leste', name: 'Cais das Barcas', zone: 'porto', x: 40, z: 74, r: 18, xp: 15 },
  { id: 'praca', name: 'Praça da Fonte', zone: 'porto', x: 0, z: 26, r: 17, xp: 15 },
  { id: 'mercado', name: 'Mercado das Bandeiras', zone: 'porto', x: -53, z: 46, r: 13, xp: 15 },
  { id: 'padaria', name: 'Padaria do Porto', zone: 'porto', x: 55, z: 28, r: 13, xp: 15 },
  { id: 'oficina', name: 'Oficina de Partilha', zone: 'porto', x: 60, z: 4, r: 13, xp: 15 },
  { id: 'arquivo', name: 'Arquivo do Cais', zone: 'porto', x: -58, z: 14, r: 14, xp: 15 },
  { id: 'farol', name: 'Farol dos Ventos', zone: 'porto', x: 100, z: 96, r: 18, xp: 25 },
  { id: 'escadaria', name: 'Escadaria Norte', zone: 'porto', x: 0, z: -17, r: 14, xp: 20 },
  { id: 'entrada', name: 'Entrada da Floresta', zone: 'floresta', x: 0, z: -46, r: 16, xp: 20 },
  { id: 'acampamento', name: 'Acampamento de Nara', zone: 'floresta', x: 7, z: -56, r: 12, xp: 15 },
  { id: 'trilha-marcos', name: 'Trilha dos Marcos', zone: 'floresta', x: -36, z: -108, r: 34, xp: 25 },
  { id: 'clareira', name: 'Clareira da Lagoa', zone: 'floresta', x: 62, z: -108, r: 26, xp: 25 },
  { id: 'bancada', name: 'Bancada da Ponte', zone: 'floresta', x: -5, z: -143, r: 12, xp: 20 },
  { id: 'ravina', name: 'A Ravina', zone: 'floresta', x: 0, z: -160, r: 14, xp: 25 },
  { id: 'posto', name: 'Posto de Provisões', zone: 'floresta', x: 14, z: -192, r: 14, xp: 20 },
  { id: 'portao', name: 'Portão dos Curandeiros', zone: 'floresta', x: 31, z: -238, r: 14, xp: 30 },
];

/** Áreas das ilhas construídas: geradas das subáreas de mundo-aberto.js (docs/MUNDO_ABERTO.md §2.1). */
const MA = typeof mundoAberto !== 'undefined' ? mundoAberto : null;
if (MA) for (const z of ZONES) if (z.built && !['porto', 'floresta'].includes(z.id)) {
  const zd = MA.zones.find(q => q.id === z.id); if (!zd) continue;
  for (const s of zd.subareas) AREAS.push({ id: z.id + '-' + s.id, name: s.name.replace(/\s*\(.*\)$/, ''), zone: z.id, x: s.pos[0], z: s.pos[1], r: Math.max(8, s.r), xp: 15 });
}

/** Tesouros e mirantes escondidos para quem explora. kind: 'chest' | 'shell' | 'view' */
export const COLLECTIBLES = [
  { id: 'c-farol', kind: 'chest', x: 93, z: 88, label: 'Baú do faroleiro', text: 'Um baú pequeno ao pé do farol, com fitas de sinalização e uma moeda de cobre marcada com 1/2.', xp: 40 },
  { id: 'c-concha1', kind: 'shell', x: -88, z: 62, label: 'Concha dourada', text: 'Uma concha dourada, dividida em oito gomos iguais.', xp: 20 },
  { id: 'c-concha2', kind: 'shell', x: 85, z: 70, label: 'Concha dourada', text: 'Uma concha dourada, com três dos quatro gomos pintados de azul.', xp: 20 },
  { id: 'c-arquivo', kind: 'chest', x: -76, z: -4, label: 'Caixa esquecida', text: 'Atrás do Arquivo, uma caixa de mapas velhos. Num deles, a mesma trilha aparece medida em quartos e em oitavos.', xp: 40 },
  { id: 'v-escadaria', kind: 'view', x: 12, z: -29, label: 'Mirante da escadaria', text: 'De cima da escadaria o porto inteiro se abre como um mapa vivo.', xp: 25 },
  { id: 'c-lagoa', kind: 'chest', x: 76, z: -124, label: 'Baú da lagoa', text: 'Escondido entre samambaias, um baú com seis fitas: três azuis e três douradas. Metade é azul.', xp: 40 },
  { id: 'v-ravina', kind: 'view', x: 10, z: -154, label: 'Mirante da ravina', text: 'Daqui se vê o outro lado da ravina e, ao longe, a fumaça dos curandeiros.', xp: 25 },
  { id: 'c-trilha', kind: 'chest', x: -60, z: -96, label: 'Cesto do caçador', text: 'Um cesto com pão repartido em quartos iguais. Ninguém aqui costuma passar fome.', xp: 40 },
];
