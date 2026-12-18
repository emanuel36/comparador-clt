# Comparador CLT Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Página estática que compara dois salários CLT e destaca a diferença líquida, com INSS e
IRRF de 2026.

**Architecture:** O cálculo e a formatação ficam em `assets/calc.js`, um módulo sem DOM que roda no
navegador (global `Calc`) e no Node (`module.exports`), testado com `node --test`. O `index.html`
contém a tela (Glass inline), lê os campos, chama `Calc` e desenha o gráfico em SVG. Há também PWA
(`manifest.json`, `sw.js`) e deploy no GitHub Pages, como no repositório `financiamento`.

**Tech Stack:** HTML, CSS e JavaScript puros, Node ≥ 20 só para os testes (`node --test`) e GitHub
Pages.

**Spec:** `docs/superpowers/specs/2026-12-18-comparador-clt-design.md`

**Referência:** `/home/epereir/Documents/financiamento` (`assets/theme.js`, `sw.js`,
`manifest.json`, `.github/workflows/pages.yml`, `README.md`) e o estilo
`~/.dotfiles/claude/design/glass.css` + `GUIDE.md`.

## Global Constraints

- **Tabelas:** valores de 2026 exatamente como estão no spec (INSS, IRRF, simplificado R$ 607,20 e
  redutor R$ 978,62 − 0,133145 × bruto).
- **Dependências:** nenhuma em runtime (sem Chart.js e sem CDN de JS). Sem `package.json` de build.
- **Texto:** pt-BR, sentence case (regras do GUIDE.md).
- **Código:** linhas de no máximo 100 caracteres.
- **Endereço:** o site é servido em `/comparador-clt/`.
- **Commits:** Conventional Commits em pt-BR, como no `financiamento`, terminando com
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Sem push.

## Review Focus

1. **Campo vazio ou zero:** o salário vale 0, o resultado mostra R$ 0,00 e "—" no aumento %, e não
   aparece NaN em lugar nenhum (teste em Task 1; verificação em Task 2).
2. **Texto inválido ou colado:** "abc", "R$ 8.000,00", "8000.50" e "8.000" viram 0, 8000, 8000,5
   e 8000 (teste em Task 1).
3. **Oferta menor que o salário atual:** as diferenças aparecem com "−" e o gráfico continua
   proporcional (teste em Task 1; verificação em Task 2).
4. **Salário acima do teto ou muito alto (R$ 1.000.000):** o INSS para em R$ 988,09 e a tela não
   quebra o layout (teste em Task 1; verificação em Task 2).
5. **Limites da lei (5.000,00, 5.000,01 e 7.350,00):** a conta é contínua, sem salto (teste em
   Task 1).

---

### Task 1: Cálculo e formatação

**Files:**
- Create: `assets/calc.js`
- Test: `tests/calc.test.js`

**Interfaces:**
- Produces (global `Calc` no navegador e `require('../assets/calc.js')` no Node):
  - `TABELAS`: `{ vigencia: '2026-01', inss: [[teto, aliquota], ...], irrf: [[ateBase,
    aliquota, deduzir], ...], simplificado: 607.20, redutor: { isencao: 5000, limite: 7350,
    a: 978.62, b: 0.133145 } }`
  - `inss(bruto: number) -> number` (em reais, arredondado ao centavo)
  - `irrf(bruto: number, inss: number) -> number` (em reais, arredondado ao centavo)
  - `calcular(bruto: number) -> { bruto, inss, irrf, liquido, efetiva }` (`efetiva` em %,
    0 quando o bruto é 0)
  - `comparar(atual: number, oferta: number) -> { atual, oferta, difBruta, difLiquida,
    difLiquidaAno, aumentoPct }` (`atual` e `oferta` são o retorno de `calcular`;
    `aumentoPct` é `null` quando o líquido atual é 0)
  - `parseBRL(texto: string) -> number`
  - `brl(valor: number) -> string` ("R$ 8.000,00")
  - `comSinal(valor: number) -> string` ("+R$ 2.126,73" ou "−R$ 50,00", com o sinal U+2212)
  - `pct(valor: number) -> string` ("35,2%", 1 casa no máximo)

- [ ] **Step 1: Escrever os testes**

`tests/calc.test.js` com `node:test` e `node:assert/strict`, num `test` por grupo:

```js
const path = require('node:path');
const { inss, irrf, calcular, comparar, parseBRL, brl, comSinal, pct } =
  require(path.join(__dirname, '..', 'assets', 'calc.js'));
```

Casos de `calcular(bruto)`, conferidos à mão (bruto → inss, irrf, liquido):

| bruto | inss | irrf | liquido |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 1000 | 75 | 0 | 925 |
| 1621 | 121.58 | 0 | 1499.42 |
| 3000 | 248.60 | 0 | 2751.40 |
| 5000 | 501.51 | 0 | 4498.49 |
| 5000.01 | 501.52 | 0 | 4498.49 |
| 6000 | 641.51 | 385.10 | 4973.39 |
| 7350 | 830.51 | 884.13 | 5635.36 |
| 8000 | 921.51 | 1037.85 | 6040.64 |
| 8475.55 | 988.09 | 1150.32 | 6337.14 |
| 20000 | 988.09 | 4319.55 | 14692.36 |
| 1000000 | 988.09 | — | — |

Também:
- **Alíquota efetiva:** `calcular(8000).efetiva` arredondada a 1 casa dá `24.5`, e
  `calcular(0).efetiva === 0`.
- **Comparação:** `comparar(8000, 11000)`: `difBruta === 3000`, `difLiquida` ≈ `2126.72`
  (±0,01), `difLiquidaAno` ≈ `difLiquida * 12`.
- **Oferta menor:** `comparar(11000, 8000).difLiquida < 0`.
- **Líquido atual zero:** `comparar(0, 5000).aumentoPct === null`.
- **Continuidade:** para todo bruto de 4900 a 7500, em passos de 0,50, o líquido nunca cai ao
  subir o bruto.
- **`parseBRL`:** `'8.000,00'`→8000, `'R$ 8.000,50'`→8000.5, `'8000.50'`→8000.5, `'8.000'`→8000,
  `'1.234.567,8'`→1234567.8, `''`→0, `'abc'`→0.
- **`brl`, `comSinal` e `pct`:** `brl(8000)` === `'R$ 8.000,00'` (normalize o NBSP de
  `toLocaleString` para espaço comum antes de comparar, ou gere a string sem NBSP);
  `comSinal(-50)` === `'−R$ 50,00'`; `comSinal(2126.72)` === `'+R$ 2.126,72'`;
  `pct(35.234)` === `'35,2%'`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test tests/`
Expected: FAIL (`Cannot find module`).

- [ ] **Step 3: Implementar `assets/calc.js`**

Formato UMD mínimo: uma IIFE que monta `api` e faz `module.exports = api` quando `module`
existe, ou `globalThis.Calc = api` caso contrário. Pontos que os testes não determinam sozinhos:
- **INSS em centavos inteiros e alíquotas em milésimos (75, 90, 120, 140):** some
  `(min(c, teto) − piso) × milésimo` por faixa e arredonde uma vez no fim
  (`Math.round(total / 1000) / 100`). Isso evita o erro de ponto flutuante em 121,575.
- **IRRF:** base = bruto − max(inss, 607,20). Use a faixa em que `base <= ateBase`, calcule
  `max(0, base × aliquota − deduzir)` e aplique o redutor sobre o **bruto**: zera até 5.000;
  entre 5.000,01 e 7.350, desconta `max(0, 978,62 − 0,133145 × bruto)`, sem ficar negativo.
  Arredonde ao centavo.
- **`parseBRL`:** tire tudo que não for dígito, `,` ou `.`. Se houver vírgula, os pontos são
  milhar e a vírgula é decimal. Sem vírgula, um ponto seguido de exatamente 3 dígitos (em todos os
  grupos) é milhar; os outros casos são decimal. Resultado inválido → 0.
- **Valores negativos:** `calcular` trata bruto negativo como 0.

- [ ] **Step 4: Rodar e ver passar**

Run: `node --test tests/`
Expected: todos os testes passando, 0 falhas.

- [ ] **Step 5: Commit**

```bash
git add assets/calc.js tests/calc.test.js
git commit -m "feat: calcula INSS e IRRF de 2026"
```

---

### Task 2: Tela

**Files:**
- Create: `index.html`, `assets/theme.js`

**Interfaces:**
- Consumes: global `Calc` (Task 1): `calcular`, `comparar`, `parseBRL`, `brl`, `comSinal`,
  `pct`, `TABELAS`.

- [ ] **Step 1: Copiar o tema**

Copie `financiamento/assets/theme.js` sem mudanças. Ele usa a chave `ferramentas.tema`, que é
compartilhada de propósito, procura o botão `#tema` e emite `temachange`.

- [ ] **Step 2: Escrever `index.html`**

- **`<head>`:**
  - meta tags de PWA como em `financiamento/index.html:1-13`, com o título "Comparador CLT";
  - `<script src="assets/theme.js">` e `<script src="assets/calc.js">`;
  - `glass.css` inteiro colado no `<style>`, seguido das regras da página.
- **Layout:**
  - coluna central com `max-width: 560px` e as margens seguras (`env(safe-area-inset-*)`);
  - no topo, à direita, `<button class="btn glass small" id="tema">`;
  - estrutura (classes e textos) igual à variante "Composição do salário" da prévia;
  - título grande "Salário";
  - lista `.list.grouped.form` com `#atual` ("Salário atual") e `#oferta` ("Salário oferta"),
    ambos `inputmode="decimal"`;
  - KPI grande "Diferença líquida", com o valor, "/mês" e a linha "… em 12 meses";
  - dois KPIs: "Diferença bruta" e "Aumento líquido";
  - cabeçalho "Composição do salário" e um cartão com o SVG e a legenda (Líquido `--cat1`, INSS
    `--cat2`, IRRF `--cat5`);
  - cabeçalho "Detalhes" e os cartões "Atual" e "Oferta", cada um com INSS, IRRF, alíquota
    efetiva e líquido;
  - rodapé: "INSS e IRRF vigentes desde janeiro de 2026 (Portaria MPS/MF 13/2026 e Lei
    15.270/2025). Os valores ficam só neste navegador."
- **Comportamento:**
  - **Recálculo:** no evento `input` de qualquer campo, `render()` lê `Calc.parseBRL` dos dois
    campos, chama `Calc.comparar`, preenche os textos e redesenha o gráfico.
  - **Formatação:** no `blur`, o campo é reescrito no formato `8.000,00` (sem "R$").
  - **Valores guardados:** `localStorage` com a chave `comparador-clt.salarios`, no formato
    `{atual, oferta}`. Na primeira visita, os campos ficam vazios com placeholder "0,00" e a tela
    mostra zeros, sem NaN.
  - **Gráfico:** barras horizontais empilhadas (líquido, INSS, IRRF) proporcionais ao maior
    bruto. Embaixo de cada barra vai "líquido R$ X · bruto R$ Y". Com os dois brutos em 0, o
    gráfico mostra só os rótulos.
  - **`aumentoPct` nulo:** aparece "—".
  - **Parâmetros de URL:** `?atual=` e `?oferta=` preenchem os campos e têm prioridade sobre o
    `localStorage`.
  - **Service worker:** registra o `sw.js` quando `'serviceWorker' in navigator`.

- [ ] **Step 3: Verificar no navegador headless**

Sirva a pasta com `python3 -m http.server 8790` em segundo plano. Depois capture:

```bash
google-chrome --headless=new --hide-scrollbars --window-size=430,1400 \
  --screenshot="$SCRATCH/cmp-mobile.png" 'http://localhost:8790/?atual=8000&oferta=11000'
google-chrome --headless=new --hide-scrollbars --window-size=1280,1400 \
  --screenshot="$SCRATCH/cmp-desktop.png" 'http://localhost:8790/?atual=8000&oferta=11000'
```

Para testar com valores, use os parâmetros `?atual=8000&oferta=11000` (decisão minha: um link
que já abre preenchido, sobrepondo o `localStorage`; incluir no Step 2).

Expected:
- com 8.000 e 11.000: diferença líquida "+R$ 2.126,72", "Atual" com líquido "R$ 6.040,64" e
  "Oferta" com líquido "R$ 8.167,36";
- com os campos vazios: só zeros e "—";
- com 11.000 e 8.000: valores com "−";
- com 1.000.000: o layout não estoura no celular;
- no console, nenhum erro.

- [ ] **Step 4: Commit**

```bash
git add index.html assets/theme.js
git commit -m "feat: adiciona a tela do comparador"
```

---

### Task 3: PWA, deploy e README

**Files:**
- Create: `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`,
  `.github/workflows/pages.yml`, `README.md`

- [ ] **Step 1: Escrever os arquivos de PWA e deploy**

- **`manifest.json`:** como o do `financiamento`, com `name` "Comparador CLT", `short_name`
  "Comparador", `description` "Compare o salário líquido de duas vagas CLT", `start_url` e
  `scope` `/comparador-clt/`, `background_color` e `theme_color` `#000000`.
- **`sw.js`:** como o do `financiamento` (network-first), com `CACHE_NAME =
  'comparador-clt-v1'`. Os assets são `/comparador-clt/`, `index.html`, `manifest.json`, os
  ícones, `assets/theme.js` e `assets/calc.js`. Não há CDN.
- **Ícones:** quadrado escuro (`#000`) com um símbolo simples em `--cat1` (`#6155f5`), por
  exemplo "R$" ou duas barras. Gere com Python/PIL ou ImageMagick, nos tamanhos 192 e 512.
- **`pages.yml`:** cópia exata do `financiamento`.

- [ ] **Step 2: Escrever o `README.md`**

Mesmo formato do `README.md` do `financiamento`:
- **O que é:** o que a página faz, com o link `emanuel36.github.io/comparador-clt`.
- **O que faz:** uma tabela com o que cada parte mostra.
- **Organização:** a árvore de arquivos.
- **Como usar:** acesso, instalação no celular, cálculo ao vivo e dados que ficam só no
  navegador.
- **Tabelas usadas:** uma linha dizendo que valem desde janeiro de 2026 e de onde vêm.

Não pode ter código nem caminho local.

- [ ] **Step 3: Verificar**

Run: `node --test tests/ && python3 -c "import json;json.load(open('manifest.json'))" && file icon-*.png`
Expected: os testes passam, o JSON é válido e os PNGs têm 192x192 e 512x512.

Com o servidor da Task 2 em `/comparador-clt/` (sirva a pasta pai e abra
`http://localhost:8790/comparador-clt/`), o console não mostra erro de registro do service worker.

- [ ] **Step 4: Commit**

```bash
git add manifest.json sw.js icon-192.png icon-512.png .github README.md
git commit -m "chore: adiciona PWA, deploy e README"
```
