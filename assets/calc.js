// Conta do salário líquido CLT: INSS e IRRF mensais, sem DOM. Roda no navegador (global Calc)
// e no Node (require), para os testes. Para atualizar o ano, troque só TABELAS.
(() => {
  const TABELAS = {
    vigencia: '2026-01',
    // INSS do empregado (Portaria Interministerial MPS/MF nº 13/2026): [fim da faixa, alíquota]
    inss: [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]],
    // IRRF mensal: [base até, alíquota, parcela a deduzir]
    irrf: [
      [2428.80, 0, 0],
      [2826.65, 0.075, 182.16],
      [3751.05, 0.15, 394.16],
      [4664.68, 0.225, 675.49],
      [Infinity, 0.275, 908.73],
    ],
    simplificado: 607.20,
    // Redutor da Lei 15.270/2025, sobre o rendimento bruto
    redutor: { isencao: 5000, limite: 7350, a: 978.62, b: 0.133145 },
  };

  const centavos = (v) => Math.round(v * 100) / 100;

  /**
   * Desconto de INSS do empregado, progressivo por faixa.
   *
   * Conta em centavos inteiros e alíquotas em milésimos, arredondando uma vez no fim, para
   * que casos como 1.621 × 7,5% = 121,575 virem 121,58 sem erro de ponto flutuante.
   *
   * @param {number} bruto Salário bruto mensal, em reais.
   * @returns {number} Desconto em reais, ao centavo.
   */
  function inss(bruto) {
    const c = Math.round(Math.max(0, bruto) * 100);
    let total = 0;
    let piso = 0;
    for (const [fim, aliquota] of TABELAS.inss) {
      const teto = Math.round(fim * 100);
      if (c > piso) total += (Math.min(c, teto) - piso) * Math.round(aliquota * 1000);
      piso = teto;
    }
    return Math.round(total / 1000) / 100;
  }

  /**
   * IRRF mensal com o desconto mais vantajoso e o redutor de 2026.
   *
   * @param {number} bruto Salário bruto mensal, em reais.
   * @param {number} descontoInss INSS já calculado para esse bruto.
   * @returns {number} Imposto em reais, ao centavo.
   */
  function irrf(bruto, descontoInss) {
    const { simplificado, redutor } = TABELAS;
    const base = bruto - Math.max(descontoInss, simplificado);
    const [, aliquota, deduzir] = TABELAS.irrf.find(([ate]) => base <= ate);
    let imposto = Math.max(0, base * aliquota - deduzir);
    if (bruto <= redutor.isencao) imposto = 0;
    else if (bruto <= redutor.limite) {
      imposto = Math.max(0, imposto - Math.max(0, redutor.a - redutor.b * bruto));
    }
    return centavos(imposto);
  }

  function calcular(valor) {
    const bruto = Math.max(0, Number(valor) || 0);
    const i = inss(bruto);
    const r = irrf(bruto, i);
    const liquido = centavos(bruto - i - r);
    return { bruto, inss: i, irrf: r, liquido, efetiva: bruto ? ((i + r) / bruto) * 100 : 0 };
  }

  function comparar(brutoAtual, brutoOferta) {
    const atual = calcular(brutoAtual);
    const oferta = calcular(brutoOferta);
    const difLiquida = centavos(oferta.liquido - atual.liquido);
    return {
      atual,
      oferta,
      difBruta: centavos(oferta.bruto - atual.bruto),
      difLiquida,
      difLiquidaAno: centavos(difLiquida * 12),
      aumentoPct: atual.liquido ? (difLiquida / atual.liquido) * 100 : null,
    };
  }

  /**
   * Lê um valor em reais digitado ou colado: "8.000,00", "R$ 8.000", "8000.50".
   *
   * @param {string} texto O que está no campo.
   * @returns {number} O valor, ou 0 se não houver número.
   */
  function parseBRL(texto) {
    let s = String(texto ?? '').replace(/[^\d.,]/g, '');
    const milhar = (sep) => new RegExp(`^\\d{1,3}(\\${sep}\\d{3})+$`).test(s);
    if (s.includes(',') && s.includes('.')) {
      // Os dois separadores: o último é o decimal ("8.000,50" ou "8,000.50")
      const dec = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
      s = s.split(dec === ',' ? '.' : ',').join('').replace(dec, '.');
    } else if (s.includes(',')) {
      s = milhar(',') && s.split(',').length > 2 ? s.replace(/,/g, '') : s.replace(',', '.');
    } else if (milhar('.')) {
      s = s.replace(/\./g, '');
    } else if (s.split('.').length > 2) {
      // "8.000.00": o último ponto é o decimal
      const i = s.lastIndexOf('.');
      s = `${s.slice(0, i).replace(/\./g, '')}.${s.slice(i + 1)}`;
    }
    const v = parseFloat(s);
    return Number.isFinite(v) ? v : 0;
  }

  const moeda = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  // Espaço não separável depois de "R$": o valor nunca quebra no meio
  const brl = (v) => `R$\u00a0${moeda.format(Math.abs(v) < 0.005 ? 0 : v)}`;
  // Sinal de menos tipográfico (U+2212); zero sai sem sinal
  const sinal = (v) => (Math.abs(v) < 0.005 ? '' : v < 0 ? '−' : '+');
  const comSinal = (v) => sinal(v) + brl(Math.abs(v));
  const pct = (v) => {
    const s = Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    return `${v < 0 && s !== '0' ? '−' : ''}${s}%`;
  };

  const api = { TABELAS, inss, irrf, calcular, comparar, parseBRL, brl, comSinal, pct };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.Calc = api;
})();
