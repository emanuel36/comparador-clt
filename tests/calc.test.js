const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { inss, irrf, calcular, comparar, parseBRL, brl, comSinal, pct } =
  require(path.join(__dirname, '..', 'assets', 'calc.js'));

// bruto, inss, irrf, líquido: conferidos à mão com as tabelas de 2026
const CASOS = [
  [0, 0, 0, 0],
  [1000, 75, 0, 925],
  [1621, 121.58, 0, 1499.42],
  [3000, 248.6, 0, 2751.4],
  [5000, 501.51, 0, 4498.49],
  [5000.01, 501.52, 0, 4498.49],
  [6000, 641.51, 385.1, 4973.39],
  [7350, 830.51, 884.13, 5635.36],
  [8000, 921.51, 1037.85, 6040.64],
  [8475.55, 988.09, 1150.32, 6337.14],
  [20000, 988.09, 4319.55, 14692.36],
];

test('calcular bate com a tabela de casos', () => {
  for (const [bruto, i, r, l] of CASOS) {
    const c = calcular(bruto);
    assert.equal(c.bruto, bruto, `bruto ${bruto}`);
    assert.equal(c.inss, i, `inss de ${bruto}`);
    assert.equal(c.irrf, r, `irrf de ${bruto}`);
    assert.equal(c.liquido, l, `líquido de ${bruto}`);
  }
});

test('inss para no teto', () => {
  assert.equal(inss(1000000), 988.09);
  assert.equal(irrf(20000, 988.09), 4319.55);
});

test('bruto negativo conta como zero', () => {
  assert.deepEqual(calcular(-100), { bruto: 0, inss: 0, irrf: 0, liquido: 0, efetiva: 0 });
});

test('alíquota efetiva', () => {
  assert.equal(Math.round(calcular(8000).efetiva * 10) / 10, 24.5);
  assert.equal(calcular(0).efetiva, 0);
});

test('comparar', () => {
  const c = comparar(8000, 11000);
  assert.equal(c.atual.liquido, 6040.64);
  assert.equal(c.oferta.liquido, 8167.36);
  assert.equal(c.difBruta, 3000);
  assert.ok(Math.abs(c.difLiquida - 2126.72) < 0.005);
  assert.ok(Math.abs(c.difLiquidaAno - c.difLiquida * 12) < 0.005);
  assert.ok(comparar(11000, 8000).difLiquida < 0);
  assert.equal(comparar(0, 5000).aumentoPct, null);
});

test('líquido não cai mais que 1 centavo quando o bruto sobe perto dos limites da lei', () => {
  // Com taxa marginal perto de 50%, o arredondamento ao centavo pode tirar R$ 0,01; mais é salto
  let anterior = calcular(4900).liquido;
  for (let c = 490001; c <= 750000; c++) {
    const l = calcular(c / 100).liquido;
    assert.ok(anterior - l <= 0.0100001, `líquido caiu em ${c / 100}: ${anterior} → ${l}`);
    anterior = l;
  }
});

test('parseBRL', () => {
  const casos = [
    ['8.000,00', 8000], ['R$ 8.000,50', 8000.5], ['8000.50', 8000.5], ['8.000', 8000],
    ['1.234.567,8', 1234567.8], ['', 0], ['abc', 0], ['8000', 8000], [' 12,5 ', 12.5],
    ['8,000.00', 8000], ['8.000.00', 8000], ['1,234,567', 1234567], ['$8,000.50', 8000.5],
  ];
  for (const [texto, esperado] of casos) assert.equal(parseBRL(texto), esperado, texto);
});

test('formatação', () => {
  // Espaço não separável depois de "R$", para o valor nunca quebrar no meio
  assert.ok(brl(1).startsWith('R$\u00a0'));
  assert.equal(brl(8000).replace('\u00a0', ' '), 'R$ 8.000,00');
  assert.equal(brl(0).replace('\u00a0', ' '), 'R$ 0,00');
  assert.equal(comSinal(-50).replace('\u00a0', ' '), '−R$ 50,00');
  assert.equal(comSinal(2126.72).replace('\u00a0', ' '), '+R$ 2.126,72');
  assert.equal(pct(35.234), '35,2%');
  assert.equal(pct(10), '10%');
  assert.equal(pct(-26), '−26%');
  assert.equal(comSinal(0).replace('\u00a0', ' '), 'R$ 0,00');
  assert.equal(comSinal(0.001).replace('\u00a0', ' '), 'R$ 0,00');
});
