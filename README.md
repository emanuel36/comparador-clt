# Comparador CLT

Compara o salário líquido de duas vagas CLT, publicado em
[emanuel36.github.io/comparador-clt](https://emanuel36.github.io/comparador-clt/). Você informa o
salário bruto atual e o da oferta, e a página mostra quanto muda no seu bolso. Tudo roda no
navegador: não há servidor nem conta.

## O que faz

| Parte | O que mostra |
|---|---|
| **Diferença líquida** | Quanto a mais (ou a menos) você recebe por mês e em 12 meses. |
| **Diferença bruta e aumento** | A diferença no bruto e o aumento líquido em porcentagem. |
| **Composição do salário** | Uma barra por vaga, dividida em líquido, INSS e IRRF. |
| **Detalhes** | INSS, IRRF, alíquota efetiva e líquido de cada vaga. |

## Organização

```
comparador-clt/
├── index.html      a página do comparador
├── assets/         cálculo dos descontos e tema claro e escuro
├── manifest.json   instalação como app no celular
└── sw.js           funcionamento offline
```

## Como usar

- **Acesso:** abra o endereço no navegador, no computador ou no celular. No celular dá para
  instalar como app pelo menu do navegador.
- **Resultados:** mudam enquanto você digita; não há botão de calcular.
- **Link pronto:** dá para abrir a página já preenchida acrescentando ao endereço os dois salários,
  no formato ?atual=8000&oferta=11000.
- **Dados:** nada é enviado para o site. Os salários e o tema escolhido ficam guardados só neste
  navegador.

## Tabelas usadas

INSS e IRRF vigentes desde janeiro de 2026: a tabela do INSS da Portaria Interministerial
MPS/MF nº 13/2026 e a tabela do IRRF com a redução da Lei 15.270/2025 (isenção até R$ 5.000 e
redução gradual até R$ 7.350). Quando é mais vantajoso, o cálculo usa o desconto simplificado. Não
entram dependentes, benefícios, 13º, férias nem FGTS.
