// Layout do mundo: Porto dos Ventos (sul) e Floresta dos Marcos (norte, no alto da escadaria).
// Convenção: +x leste, -z norte (a floresta fica ao norte), y para cima. Baía ao sul (+z).
export const PLATEAU_PORT = 1.9;
export const PLATEAU_FOREST = 10.1;

export const WORLD = { minX: -240, maxX: 500, minZ: -480, maxZ: 120 };

/** Ruas calçadas (polilinhas centrais, largura) */
export const STREETS = [
  { pts: [[0, -5], [0, 30], [0, 63]], w: 9 },        // avenida principal (escadaria ao cais)
  { pts: [[-78, 26], [-30, 26], [30, 26], [78, 26]], w: 7 },
  { pts: [[-72, 53], [-30, 53], [30, 53], [72, 53]], w: 6 },  // calçadão do porto
  { pts: [[-52, 0], [-52, 26], [-52, 54]], w: 4 },
  { pts: [[52, 0], [52, 26], [52, 54]], w: 4 },
  { pts: [[-62, 14], [-30, 14], [-12, 14]], w: 3.4 },
  { pts: [[62, 14], [30, 14], [12, 14]], w: 3.4 },
];
export const PLAZA = { x: 0, z: 26, r: 15 };

export const PIERS = [
  { x: -46, z0: 60, z1: 92, w: 5, y: 0.75, name: 'west' },
  { x: 40, z0: 60, z1: 88, w: 5, y: 0.75, name: 'east' },
];

export const STAIRS = { x: 0, zBottom: -5, zTop: -31, rise: 0.315, halfWidth: 5.4, steps: 26 };

export const FOREST_GATE = { x: 0, z: -34 };

/** Trilhas da floresta (terra batida) */
export const FOREST_PATHS = [
  { pts: [[0, -31], [0, -45], [3, -60], [1, -72], [0, -80], [0, -100], [-3, -120], [0, -138], [0, -150], [0, -172], [3, -184], [8, -196], [20, -215], [30, -236]], w: 3.6, main: true },
  { pts: [[0, -80], [-13, -84], [-26, -88], [-38, -98], [-48, -108], [-50, -122], [-42, -131], [-30, -134], [-16, -136], [-3, -136]], w: 2.8 },
  { pts: [[0, -80], [16, -86], [34, -96], [50, -104], [60, -108]], w: 2.8 },
];

export const LAGOON = { x: 66, z: -114, r: 14 };
export const CLEARING = { x: 62, z: -108, r: 24 };
export const RAVINE = { z: -160, half: 8, depth: 15 };
export const BRIDGE = { x: 0, z0: -150, z1: -170, y: 10.2, w: 4.2 };

/** Pontos de interesse e NPCs. y é calculado a partir do terreno. */
export const NPC_POSITIONS = {
  aldren: { x: -58, z: 16.5, face: 0.0, name: 'Aldren', title: 'Arquivo do cais' },
  ines: { x: -53, z: 47, face: 0.4, name: 'Inês, a mercadora', title: 'Mercado das bandeiras' },
  tome: { x: 56, z: 30, face: 0.0, name: 'Tomé, o padeiro', title: 'Padaria do porto' },
  mira: { x: 60, z: 6, face: 0.0, name: 'Mira', title: 'Oficina de partilha' },
  rui: { x: -46.3, z: 11.7, face: -0.27, name: 'Rui, o pescador', title: 'Píer do sul' },
  luzia: { x: -42.9, z: 14, face: -0.9, name: 'Luzia, a vendedora', title: 'Banca do cais' },
  teo: { x: 0, z: 18, face: 0, name: 'Téo, o mensageiro', title: 'Praça da fonte', patrol: 12 },
  bia: { x: 44, z: 40, face: 0.2, name: 'Bia, a aprendiz', title: 'Banca da padaria' },
  rosa: { x: -41.5, z: 17.7, face: -1.53, name: 'Rosa, a moradora', title: 'Casas altas' },
  lia: { x: 4, z: -8, face: 0, name: 'Lia', title: 'Escadaria norte' },
  nara: { x: 7, z: -54, face: 0.3, name: 'Nara, guardiã das trilhas', title: 'Floresta dos Marcos' },
  // Aldeia dos Curandeiros (sem nome no material do Lucas: ficam sem nome; posições = mundoAberto.npcs / quests[].giver.pos)
  responsavel: { x: 35, z: -350, face: 0.1, name: 'Responsável da cozinha', full: 'A responsável pela cozinha comunitária', title: 'Cozinha comunitária' },
  trabalhador: { x: 16, z: -347, face: 0.3, name: 'Trabalhador do depósito', full: 'Um trabalhador do depósito das reservas', title: 'Depósito das reservas' },
  // Floresta dos Marcos, lado norte da ravina (a 7 m da bancada do E06 e a 10 m da Nara do E06; chão plano, fora da trilha)
  mensageiro: { x: 2, z: -145, face: -1.0, name: 'O mensageiro', full: 'O mensageiro', title: 'Trilha dos Marcos' },
  borin: { x: 296, z: -344, face: 0.3, name: 'Borin', full: 'Borin, aprendiz da forja', title: 'Forja das Centelhas' },
  aprendiz: { x: 286, z: -353, face: 0.5, name: 'Aprendiz da forja', full: 'Um aprendiz da forja', title: 'Canto do aprendiz' },
  ferreiros: { x: 318, z: -326, face: -0.4, name: 'Ferreiro da Passagem', full: 'Os ferreiros da Passagem', title: 'Mesa do plano' },
  ferreiro2: { x: 322, z: -325, face: 0.4, name: 'Ferreira da Passagem', full: 'Uma ferreira da Passagem', title: 'Mesa do plano' },
  cael: { x: 330, z: -152, face: Math.PI, name: 'Cael', full: 'Cael, observador das travessias', title: 'Posto' },
  patrulheiro: { x: 350, z: -168, face: 3.6, name: 'Patrulheiro', full: 'Um patrulheiro', title: 'Torres' },
  selena: { x: 320, z: 32, face: 0, name: 'Selena', full: 'Selena, a feiticeira', title: 'Alto' },
  rei: { x: 165, z: -154, face: Math.PI, name: 'O rei', full: 'O rei', title: 'Salão' },
  representantes: { x: 172, z: -126, face: 3.0, name: 'Representante', full: 'Representantes das regiões', title: 'Pátio' },
  repA: { x: 158, z: -128, face: 3.3, name: 'Delegado da Forja', full: 'Um representante da Forja', title: 'Pátio' },
  repB: { x: 181, z: -134, face: 2.7, name: 'Delegada da Aldeia', full: 'Uma representante da Aldeia', title: 'Pátio' },
  aldrenCastelo: { x: 144, z: -163, face: 3.7, name: 'Aldren', full: 'Aldren, guarda do Arquivo', title: 'Arquivo' },
  curandeira: { x: 64, z: -362, face: -0.3, name: 'Curandeira', full: 'Uma curandeira da casa das tinturas', title: 'Casa das tinturas' },
};

export const FOREST_POINTS = {
  markers: [{ x: -26, z: -88, label: '1/4' }, { x: -48, z: -108, label: '2/4' }, { x: -34, z: -133, label: '3/4' }],
  bench: { x: -5, z: -143 },
  lagoonSpot: { x: 50, z: -104 },
  post: { x: 14, z: -192 },
  gate: { x: 31, z: -238 },
};

/** Casas do porto: [x, z, w, d, floors, wall, roof, extra] (porta voltada para o sul/praça) */
export const HOUSES = [
  // fileira norte da praça
  { x: -30, z: 6, w: 9, d: 7, floors: 3, wall: '#f2dcae', roof: '#b9503a' },
  { x: -18, z: 6, w: 8, d: 6.5, floors: 2, wall: '#e9c9a0', roof: '#c8693d', },
  { x: 18, z: 6, w: 8, d: 6.5, floors: 2, wall: '#d9e4c8', roof: '#3f7f9c' },
  { x: 32, z: 7, w: 10, d: 7, floors: 3, wall: '#f4e1b8', roof: '#8d4aa0' },
  { x: -74, z: 6, w: 9, d: 7.5, floors: 2, wall: '#e8d2a6', roof: '#4a8a58' },
  { x: 76, z: 7, w: 9, d: 7, floors: 2, wall: '#f0d9b0', roof: '#b9503a' },
  // fileira central (entre praça e calçadão)
  { x: -30, z: 38, w: 8, d: 7, floors: 2, wall: '#f1e0b8', roof: '#c8693d' },
  { x: 24, z: 41, w: 8.5, d: 7, floors: 2, wall: '#e6cba0', roof: '#4a8a58' },
  { x: -70, z: 32, w: 8, d: 7, floors: 2, wall: '#f4e1b8', roof: '#3f7f9c' },
  { x: 74, z: 38, w: 8, d: 7, floors: 2, wall: '#d9e4c8', roof: '#b9503a' },
  { x: -16, z: 40, w: 7, d: 6, floors: 2, wall: '#e9c9a0', roof: '#8d4aa0' },
  { x: 66, z: 20, w: 7, d: 7, floors: 2, wall: '#f2dcae', roof: '#c8693d' },
  { x: -66, z: 18, w: 6.5, d: 6.5, floors: 2, wall: '#e8d2a6', roof: '#b9503a' },
  // frente marítima
  { x: -18, z: 60, w: 7, d: 6, floors: 2, wall: '#f4e1b8', roof: '#3f7f9c', noDoor: false },
  { x: 14, z: 60, w: 8, d: 6.5, floors: 2, wall: '#e9c9a0', roof: '#b9503a' },
  { x: 62, z: 60, w: 8, d: 6.5, floors: 2, wall: '#f2dcae', roof: '#4a8a58' },
  { x: -66, z: 62, w: 7.5, d: 6.5, floors: 1, wall: '#e6cba0', roof: '#c8693d' },
  // casas altas junto à escadaria
  { x: -14, z: -2, w: 7, d: 6, floors: 3, wall: '#f0d8a8', roof: '#8d4aa0', gableFront: true },
  { x: 14, z: -2, w: 7, d: 6, floors: 3, wall: '#e8d2a6', roof: '#c8693d', gableFront: true },
];

/** Edifícios das estações de encontro (com identificação) */
export const STOPS = [
  { index: 0, key: 'aldren', name: 'Arquivo do cais', house: { x: -58, z: 8, w: 10, d: 8, floors: 3, wall: '#d8cdb8', roof: '#3f7f9c', signText: 'Arquivo do Cais', gableFront: true }, spot: { x: -58, z: 20 } },
  { index: 1, key: 'ines', name: 'Mercado das bandeiras', stall: true, spot: { x: -53, z: 47 } },
  { index: 2, key: 'tome', name: 'Padaria do porto', house: { x: 56, z: 22, w: 10, d: 8, floors: 2, wall: '#f6e2b2', roof: '#c8693d', signText: 'Padaria', gableFront: false }, spot: { x: 55, z: 32 } },
  { index: 3, key: 'mira', name: 'Oficina de partilha', house: { x: 60, z: -6, w: 11, d: 8, floors: 2, wall: '#e6d8f0', roof: '#7a56c4', signText: 'Oficina', gableFront: true }, spot: { x: 60, z: 6 } },
];
