const numberWords = {
  zero: '0', um: '1', uma: '1', dois: '2', duas: '2', tres: '3',
  quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9',
  dez: '10', doze: '12', quinze: '15', vinte: '20'
};
const fractionWords = {
  meio: 2, meia: 2, metade: 2, terco: 3, quarto: 4, quinto: 5,
  sexto: 6, setimo: 7, oitavo: 8, nono: 9, decimo: 10
};
const fractionWordPattern = new RegExp(
  '\\b(\\d+\\s+)?(' + Object.keys(fractionWords).join('|') + ')s?\\b', 'g'
);
const wrongConclusion = /\b(?:nao(?: e| da| eh)?|incorret[oa]s?|errad[oa]s?)\b/;
const numericToken = /(?<![\d/.-])-?\d+(?:\s*\/\s*-?\d+|(?:[.,]\d+)?%?)?(?![\d/])/g;

function normalizeTutorText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\b(?:em cada|por pessoa|por viajante|para cada)\b/g, ' para cada ')
    .replace(/\bcada (?:um|uma)\b/g, ' ').replace(/\bde (?:um|uma)\b/g, ' de ')   // "cada um recebe 2/3 de um pão": artigo, não o número 1
    .replace(/\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|doze|quinze|vinte|zero)\b/g, item => numberWords[item])
    .replace(fractionWordPattern, (_, top, bottom) => (top?.trim() || '1') + '/' + fractionWords[bottom]);
}

function readTutorValue(token) {
  const compact = token.replace(/\s/g, '').replace(',', '.');
  if (compact.includes('/')) {
    const [top, bottom] = compact.split('/').map(Number);
    return bottom ? top / bottom : NaN;
  }
  return compact.endsWith('%') ? Number(compact.slice(0, -1)) / 100 : Number(compact);
}

function tutorHasValue(text, target) {
  const values = [...text.matchAll(numericToken)].map(([token]) => readTutorValue(token));
  return values.some(value => Math.abs(value - target) < 1e-9);
}

// "3 trechos, não 4", "são 3 e não 4": a parte negada ("não 4") é descartada; "não" sozinho continua invalidando.
const negatedNumber = /[,;]?\s*(?:e\s+)?nao\s+(?:e\s+|sao\s+|eh\s+)?-?\d+(?:\s*\/\s*\d+|[.,]\d+)?%?(?:\s+[a-z]+)?/g;
function numericConclusion(text, target) {
  const conclusion = text.split(/=|\bportanto\b|\bentao\b|\blogo\b|\bresultado\b/).at(-1).replace(negatedNumber, ' ');
  const values = [...conclusion.matchAll(numericToken)].map(([token]) => readTutorValue(token));
  return !wrongConclusion.test(conclusion) && values.length > 0 &&
    values.every(value => Math.abs(value - target) < 1e-9);
}

function hasUnits(text, number, units) {
  return new RegExp('\\b' + number + '\\s+(?:' + units + ')\\b').test(text);
}

const tutorRules = {
  stripeA(text) {
    return !wrongConclusion.test(text) && !/\bfaixa b\b/.test(text) &&
      /^(?:(?:e|escolho|resposta|letra|faixa|opcao)\s+)*a[.!\s]*$|\bfaixa a\b|\ba primeira\b/.test(text);
  },
  largerBag(text) {
    const secondBag = /^(?:o )?(?:segundo(?: saco)?(?:,\s*(?:de|com) 3\s*\/\s*4)?|saco (?:de |com )?(?:3\s*\/\s*4|9\s*\/\s*12))[.!\s]*$/;
    const amount = /^(?:o de |e )?(?:3\s*\/\s*4|9\s*\/\s*12)[.!\s]*$/;
    const comparison = /\b(?:3\s*\/\s*4|9\s*\/\s*12)\s*>\s*(?:2\s*\/\s*3|8\s*\/\s*12)\b|\b(?:8\s*\/\s*12|2\s*\/\s*3)\s*<\s*(?:9\s*\/\s*12|3\s*\/\s*4)\b/;
    const explicit = /\b(?:segundo(?: saco)?|3\s*\/\s*4|9\s*\/\s*12)\s+(?:e (?:o )?maior|tem mais(?: graos)?)\b|\b(?:maior|tem mais(?: graos)?|mais graos)\s+e\s+(?:o (?:de |saco (?:de |com )?)?)?(?:3\s*\/\s*4|9\s*\/\s*12|segundo)\b/;
    const contradiction = /\b(?:2\s*\/\s*3|8\s*\/\s*12)(?:\s*>|\s+(?:e (?:o )?maior|tem mais)\b)|\bprimeiro (?:saco )?(?:e (?:o )?maior|tem mais)\b/;
    return !wrongConclusion.test(text) && !contradiction.test(text) &&
      [secondBag, amount, comparison, explicit].some(pattern => pattern.test(text));
  },
  longerRibbon(text) {
    const rejected = /\b(?:8|4) (?:palmos? )?(?:e (?:a |o )?maior|e mais comprid[oa])\b/.test(text);
    const ambiguous = /\b(?:8|12)\b[^\n]*\bou\b[^\n]*\b(?:8|12)\b/.test(text);
    const namesRibbon = /(?:^|\bfaixa (?:de |com )?|\b(?:a|fita|metade) (?:de |com ))12(?!\s*\/)\b/.test(text);
    const comparesLengths = /\b6 (?:palmos?|e maior|e mais comprid[oa])\b|\b6\s*(?:>|e maior que)\s*4\b/.test(text);
    return !wrongConclusion.test(text) && !rejected && !ambiguous && !/\biguais\b/.test(text) &&
      (namesRibbon || comparesLengths || numericConclusion(text, 6));
  },
  unequalRibbon(text) {
    if (/\bnao (?:sei|lembro|entendi)\b/.test(text)) return false;
    return /^\s*nao(?:[.,!]\s*|$)/.test(text) || /\b(?:nao (?:e|eh) (?:1\/2|a? metade)|desiguais|3\s*(?:\+|x|×)\s*(?:3|2)\s*=\s*6)\b/.test(text);
  },
  sameArea(text) {
    return !wrongConclusion.test(text) &&
      (/\b(?:(?:mesm[ao]s?|iguais?) (?:area|tamanho|quantidade)|areas? (?:sao |de tamanho )?iguais|ocupam (?:a )?mesma|cada (?:1|regiao|cor).*(?:1\/2|6\s*\/\s*12)|(?:ambas|cada|duas|2|as duas).*(?:1\/2|6\s*\/\s*12)|tamanhos? iguais)\b/.test(text) ||
       numericConclusion(text, .5));
  }
};

const bagComparisonGuide = {
  common: [
    'Isso, 12 é um denominador comum. Em 2/3, por quanto você multiplica o 3 para chegar a 12? O que acontece com o 2?',
    'Pense em 2/3 como dois grupos de 1/3. Se 1/3 equivale a 4/12, quanto valem os dois grupos juntos?'
  ],
  first: [
    'Você já reescreveu 2/3 em doze avos. Agora faça o mesmo com 3/4. Por quanto você multiplica o 4 para chegar a 12?',
    'Use no numerador de 3/4 o mesmo fator que você usou no denominador. Quantos doze avos ficam ocupados?'
  ],
  second: [
    'Você já reescreveu 3/4 em doze avos. Agora faça o mesmo com 2/3. Por quanto você multiplica o 3 para chegar a 12?',
    'Use no numerador de 2/3 o mesmo fator que você usou no denominador. Quantos doze avos ficam ocupados?'
  ],
  compare: [
    'As duas frações estão na mesma escala. Compare os numeradores e escreva qual dos dois sacos tem mais grãos.',
    'Cada doze avos tem o mesmo tamanho nos dois sacos. Qual registro conta mais dessas partes ocupadas?'
  ]
};

function bagComparisonStep(progress) {
  if (progress.first && progress.second) return 'compare';
  if (progress.first) return 'first';
  if (progress.second) return 'second';
  return progress.common ? 'common' : '';
}

function recognizeBagComparisonStep(progress, response) {
  const text = normalizeTutorText(response).trim();
  if (wrongConclusion.test(text)) return false;
  const previous = bagComparisonStep(progress);
  progress.first ||= /\b8\s*\/\s*12\b|\b8\s+12 avos\b/.test(text);
  progress.second ||= /\b9\s*\/\s*12\b|\b9\s+12 avos\b/.test(text);
  progress.common ||= progress.first || progress.second ||
    /\b(?:mmc|denominador|divisao)\b[^.?!]*\b12\b|^12(?: partes| avos)?[.!\s]*$/.test(text);
  return previous !== bagComparisonStep(progress);
}

const fractionWordRoots = Object.keys(fractionWords).join('|');
const plainText = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function reviewTutorAnswer(question, response) {
  // "Quantos quartos formam um saco?": "4 quartos" é contagem (4), não a fração 4/4.
  const counting = typeof question.prompt === 'string' && new RegExp('\\bquant[oa]s\\s+(?:' + fractionWordRoots + ')s\\b').test(plainText(question.prompt));
  const counted = counting ? plainText(response).replace(new RegExp('\\b(\\d+|' + Object.keys(numberWords).join('|') + ')\\s+(?:' + fractionWordRoots + ')s\\b', 'g'), '$1') : response;
  const answer = normalizeTutorText(counted);
  if (question.target) {
    if (question.decimal && !/^\s*\d+[.,]\d+\s*[.!]?\s*$/.test(answer)) return false;
    return (!question.rejectUnit || !question.rejectUnit.test(answer)) &&
      numericConclusion(answer, readTutorValue(question.target));
  }
  return Boolean(tutorRules[question.rule]?.(answer, question.parameters));
}
