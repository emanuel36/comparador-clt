# Comparador CLT: design

## Intenção

Ajudar a decidir sobre uma mudança de emprego CLT. A pessoa informa o salário bruto atual e o da
oferta. A página calcula o líquido de cada um, com os descontos de INSS e IRRF da tabela vigente,
e mostra a diferença bruta e a diferença líquida, com destaque para a líquida.

## Objetivos

- Calcular o líquido de dois salários CLT com INSS e IRRF de 2026.
- Destacar a diferença líquida mensal (e o total em 12 meses). Mostrar também a diferença bruta e
  o aumento líquido em %.
- Mostrar os detalhes de cada emprego: INSS, IRRF, alíquota efetiva e líquido.
- Mostrar a composição de cada salário num gráfico de barras: líquido, INSS e IRRF.
- Seguir o formato dos outros repositórios pessoais (`financiamento`): página estática, visual
  Glass/iOS 26, PWA, deploy no GitHub Pages.

## Fora do escopo

- Benefícios (VR/VA, plano de saúde), 13º, férias, FGTS, PLR.
- Contratação PJ.
- Dependentes e outras deduções do IRRF (pensão, previdência privada).

## Anti-objetivos

- Um valor errado de imposto. A conta é o que a página entrega: ela precisa bater com as tabelas
  oficiais e ter testes.
- Mandar dados para um servidor. Tudo roda no navegador.

## Regras de cálculo (vigentes desde janeiro de 2026)

**INSS (empregado):** progressivo por faixa, cada alíquota sobre a parte do salário dentro dela.
Fonte: Portaria Interministerial MPS/MF nº 13/2026.

| Até | Alíquota |
|---|---|
| R$ 1.621,00 | 7,5% |
| R$ 2.902,84 | 9% |
| R$ 4.354,27 | 12% |
| R$ 8.475,55 (teto) | 14% |

Nada é descontado acima do teto, então o desconto máximo é R$ 988,09.

**IRRF mensal:**

1. Base = bruto − maior valor entre (INSS) e (desconto simplificado de R$ 607,20).
2. Imposto pela tabela progressiva: base × alíquota − parcela a deduzir.

| Base até | Alíquota | Deduzir |
|---|---|---|
| R$ 2.428,80 | isento | 0 |
| R$ 2.826,65 | 7,5% | R$ 182,16 |
| R$ 3.751,05 | 15% | R$ 394,16 |
| R$ 4.664,68 | 22,5% | R$ 675,49 |
| acima | 27,5% | R$ 908,73 |

3. Redutor da Lei 15.270/2025, sobre o **rendimento bruto**:
   - bruto ≤ R$ 5.000,00: o imposto vai a zero;
   - de R$ 5.000,01 a R$ 7.350,00: redução de R$ 978,62 − 0,133145 × bruto, limitada ao imposto;
   - acima de R$ 7.350,00: sem redução.

Líquido = bruto − INSS − IRRF.

As tabelas ficam num único objeto com a data de vigência, para trocar quando saírem as de 2027.

## Abordagens consideradas

- **Página estática com JS puro (escolhida):** igual ao `financiamento`, sem build e sem
  dependências, publicada no Pages.
- **Framework com build (React/Vite):** é demais para uma tela só e foge do padrão dos outros
  repositórios.
- **Planilha:** não tem o visual pedido e não é tão prática no celular.

## Decisões tomadas

- **Repositório:** `comparador-clt`, público em `github.com/emanuel36`.
- **Tela:** escolhida na rodada 2 da prévia:
  - título grande "Salário";
  - lista com "Salário atual" e "Salário oferta";
  - cartão com a diferença líquida em destaque (por mês, mais o total em 12 meses);
  - dois cartões: diferença bruta e aumento líquido (%);
  - gráfico "Composição do salário", com uma barra horizontal empilhada por emprego (líquido,
    INSS, IRRF);
  - cartões "Atual" e "Oferta" lado a lado com INSS, IRRF, alíquota efetiva e líquido;
  - rodapé com a fonte das tabelas.
- **Resultados ao vivo:** recalculam enquanto a pessoa digita; não há botão de calcular.

## Decisões minhas (revisar)

- **Organização dos arquivos:** a conta fica em `assets/calc.js`, separada da tela, e é testada
  com `node --test` em casos conferidos à mão.
- **Tema:** igual ao `financiamento`. Escuro por padrão, com um botão para mudar para o claro, e a
  escolha fica guardada (`assets/theme.js`, mesma chave).
- **Salários guardados:** os dois últimos salários informados ficam no `localStorage` deste
  navegador.
- **Campo de valor:** formata em R$ (pt-BR) ao sair do campo.
- **Computador:** o conteúdo fica numa coluna central de no máximo 560px.
- **Gráfico:** desenhado em SVG à mão, sem Chart.js.

## Fica para quem implementar

- Os ícones do PWA e o texto do README (para usuários, sem código, como o do `financiamento`).
- Criar o repositório remoto e fazer o push dependem de autorização explícita.
