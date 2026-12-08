// Emblemas do jogo original (selos e Coração em pixel art), copiados sem alteração de desenho.
export const harborSealDesigns = {
  aldren: {
    name: 'compass', shades: ['#122940', '#1f5278', '#3b80a1'],
    ink: { a: '#fff4bf', b: '#ffc45f', c: '#4aa9c9', d: '#a3ebee' },
    mark: [
      '......a......', '......a......', '.....aba.....', '.....aba.....',
      '....babcb....', '..ddbaacbdd..', '.aaabacdcbaa.', '..ccbcdcacc..',
      '....bdcab....', '.....dca.....', '.....dca.....', '......a......', '......a......'
    ]
  },
  ines: {
    name: 'flags', shades: ['#183336', '#256250', '#50a581'],
    ink: { a: '#ffe9a0', b: '#ffa64d', c: '#6cd3e8', d: '#baeef5', e: '#a66837' },
    mark: [
      '...........a.', '.a.........a.', '.a......dddd.',
      '.aaaaa..dddc.', '.aaaab...ddc.', '.aaab...dccc.',
      '.abbbb..cccca', '.bbbbb.....ea', '.a.........ea',
      '.ea.......ea.', '..ea.....ea..', '...ea...ea...', '....eaaae....'
    ]
  },
  tome: {
    name: 'bread', shades: ['#431e25', '#843f35', '#b3664c'],
    ink: { a: '#fff2bd', b: '#ffd07c', c: '#ca763a', d: '#6b3226', e: '#f4a14f' },
    mark: [
      '.............', '.......ddd...', '.....ddeeed..', '...ddeeebeec.',
      '..deeaeabbec.', '.deeaebabebc.', '.deabebabbec.', '.cabebeebbec.',
      '.cbeebbbbecd.', '.cbbbbbeecd..', '.dccceccd....', '..ddddd......', '.............'
    ]
  },
  mira: {
    name: 'workshop', shades: ['#2b224b', '#544184', '#8f68b2'],
    ink: { a: '#ffeab5', b: '#ceabf3', c: '#9065c7', d: '#473176', e: '#f4c979', f: '#b68865' },
    mark: [
      '.............', '..aaaa.aaaa..', '.aaeeaeababa.', '.aeeeaebbaba.',
      '.aaaaaeababa.', '.aeeeaebbaba.', '.aeeeaebaaaa.',
      '.aaaaaeaabca.', '.aaeeaeabcca.', '.aeeeaebccca.', '.ffaaaeeccaa.',
      '..fffadafff..', '.....aaa.....'
    ]
  }
};

export function paintHarborSeal(canvas, design) {
  const ctx = canvas.getContext('2d');
  const [shadow, field, highlight] = design.shades;
  const rings = [ '#211d24', '#8b522d', '#e2a853', '#ffe5a0', '#93653c', field ];
  for (let y = 1; y < 39; y++) {
    for (let x = 1; x < 39; x++) {
      const radius = Math.hypot(x - 19.5, y - 19.5);
      if (radius > 18.8) continue;
      const ring = rings[Math.min(5, Math.floor(18.8 - radius))];
      ctx.fillStyle = radius > 13.8 ? ring
        : y < 14 ? highlight : y > 25 ? shadow : field;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = '#ffe5a0';
  for (const [x, y] of [[19, 6],[19, 33],[6, 19],[33, 19]]) ctx.fillRect(x, y, 1, 1);
  design.mark.forEach((row, y) => [...row].forEach((color, x) => {
    if (!design.ink[color]) return;
    ctx.fillStyle = design.ink[color];
    ctx.fillRect(7 + 2 * x, 7 + 2 * y, 2, 2);
  }));
}


const HEART_IMG = new Image(); let heartReady = false; const heartWaiters = new Set();
HEART_IMG.onload = () => { heartReady = true; heartWaiters.forEach(f => f()); heartWaiters.clear(); };
HEART_IMG.src = 'assets/lucas/coracao/coracao.webp';
let heartDim = null;
/** Sectores angulares (graus) da arte coracao.webp (512x512, centro ~ 255,245): índices = HEART_PIECES (0 topo, horário, 5 ponta superior esquerda, 6 núcleo) */
const HEART_SECTORS = [[-115, -63.5], [-63.5, -2.5], [-2.5, 61], [61, 118.5], [118.5, 183.5], [183.5, 245]];
const HEART_C = [255, 245], HEART_CORE_R = 82;

/** Desenha o Coração de Numerária (arte do Lucas): peças recuperadas em cor, as outras apagadas. collected = array de 7 booleanos (pontas 1-6 e núcleo). */
export function drawHeart(canvas, collected) {
  if (!heartReady) { heartWaiters.add(() => drawHeart(canvas, collected)); return; }
  const flags = Array.isArray(collected) ? collected : [];
  const W = canvas.width, H = canvas.height, k = W / 512, ctx = canvas.getContext('2d');
  if (!heartDim) {
    heartDim = document.createElement('canvas'); heartDim.width = heartDim.height = 512;
    const d = heartDim.getContext('2d'); d.filter = 'grayscale(.85) brightness(.5)'; d.drawImage(HEART_IMG, 0, 0);
  }
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(heartDim, 0, 0, W, H);
  const lit = (path) => { ctx.save(); ctx.beginPath(); path(); ctx.clip(); ctx.drawImage(HEART_IMG, 0, 0, W, H); ctx.restore(); };
  const [cx, cy] = [HEART_C[0] * k, HEART_C[1] * k];
  HEART_SECTORS.forEach(([a0, a1], i) => {
    if (!flags[i]) return;
    lit(() => { ctx.moveTo(cx, cy); ctx.arc(cx, cy, 400 * k, a0 * Math.PI / 180, a1 * Math.PI / 180); ctx.closePath(); });
  });
  // núcleo: cobre o miolo (que os sectores também atravessam) com a versão certa
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, HEART_CORE_R * k, 0, Math.PI * 2); ctx.clip(); ctx.clearRect(0, 0, W, H);
  ctx.drawImage(flags[6] ? HEART_IMG : heartDim, 0, 0, W, H); ctx.restore();
}
