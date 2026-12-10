# Desafio de Performance com K6 – E-commerce Performance Lab API

Projeto de testes de performance com **K6** na API de eCommerce
(<https://github.com/tiagotaq/ecommerce_performance_lab_api>).

## Pré-requisitos

- Node.js 18+ (para subir a API)
- K6 **v0.49 ou superior** (web dashboard embutido) – <https://grafana.com/docs/k6/latest/set-up/install-k6/>

## 1. Subir a API

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start        # http://localhost:3000
```

## 2. Rodar o teste

Na raiz deste projeto:

```bash
k6 run tests/ecommerce.test.js
```

Com variáveis de ambiente:

```bash
k6 run -e BASE_URL=http://localhost:3000 -e PEAK_VUS=30 -e PEAK_RATE=15 tests/ecommerce.test.js
```

Rodar só um modelo de carga: `-e SCENARIO=closed` ou `-e SCENARIO=open` (padrão: `all`, um depois do outro).

### Gerar o web dashboard em HTML

macOS / Linux:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html k6 run tests/ecommerce.test.js
```

Windows (PowerShell):

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard.html"; k6 run tests\ecommerce.test.js
```

O arquivo é gravado em `reports/dashboard.html` ao final da execução.

## Estrutura

```
data/                    massa de dados externa (JSON)
src/config/              env.js, endpoints.js, options.js
src/lib/                 http.js, metrics.js, data.js, generators.js, think.js
src/services/            auth.js, catalog.js, cart.js, orders.js
src/flows/               purchase.js (modelo fechado), browse.js (modelo aberto)
tests/ecommerce.test.js  entrada do teste (setup + cenários)
docs/                    modelo de evidências do bônus
reports/                 dashboard HTML gerado
```

## 3. Onde cada conceito foi aplicado

| # | Conceito | Onde | Como |
|---|----------|------|------|
| 1 | **Rampup e Rampdown (stages)** | `src/config/options.js` → `buildStages()` | Três stages: sobe até o pico (`RAMP_UP_S`), sustenta (`HOLD_S`) e desce a 0 (`RAMP_DOWN_S`). Usado nos dois cenários. |
| 2 | **Think Time (sleep)** | `src/lib/think.js` (`thinkTime`) e uso em `src/flows/purchase.js` e `src/flows/browse.js` | Pausa aleatória entre as ações com `sleep()`. Valores configuráveis por `THINK_MIN`/`THINK_MAX`. |
| 3 | **Checks** | `src/services/*.js` | Cada request valida status e, quando aplicável, o corpo (ex.: login retorna token, listagem retorna `items`, pedido retorna `id`). |
| 4 | **Thresholds** | `src/config/options.js` → `buildThresholds()` | Média de `http_req_duration` < 400 ms e taxa de erro < 1% (SLO), globais e **por endpoint** (via tag `endpoint`), além de `checks` > 99% e das métricas customizadas. |
| 5 | **Geração dinâmica de dados** | `src/lib/generators.js` → `buildUser()` / `uniqueSuffix()` | E-mail único por cadastro usando `__VU` + `__ITER` + timestamp + número aleatório. Usado em `purchase.js` ao registrar usuário. |
| 6 | **Reaproveitamento de dados de outra request** | `src/services/auth.js` (`login`), `src/services/orders.js` (`createOrder`), `src/flows/purchase.js` | O token do login é usado em cart/orders/users; o `id` do produto vem da resposta de `GET /products`; o `id` do pedido criado é usado em `GET /orders/:id`. |
| 7 | **Variáveis de ambiente** | `src/config/env.js` | `BASE_URL`, credenciais do admin, `SCENARIO`, `PEAK_VUS`, `PEAK_RATE`, durações dos stages, think time e SLOs, todos via `__ENV` com valor padrão. |
| 8 | **Massa de dados externa com SharedArray (Data Driven)** | `src/lib/data.js`, `data/customers.json`, `data/search-terms.json` | `SharedArray` carrega os arquivos uma vez. Clientes (nome/senha/quantidade) alimentam o cadastro e o carrinho; termos de busca alimentam `GET /search/products`. |
| 9 | **Função `setup`** | `tests/ecommerce.test.js` → `setup()` | Executa uma vez: autentica o admin e busca ids de produtos reais. O retorno (`adminToken`, `productIds`) chega às funções dos cenários. |
| 10 | **Métricas customizadas** | `src/lib/metrics.js` | `login_duration`, `search_duration`, `checkout_duration` (Trend), `users_registered` e `orders_created` (Counter), `server_error_rate` (Rate, status >= 500). |
| 11 | **Modelo fechado (VUs)** | `src/config/options.js` → `closed_model` | Executor `ramping-vus`: carga definida pela quantidade de usuários virtuais. Executa a jornada completa de compra (`purchaseFlow`). |
| 12 | **Modelo aberto (throughput)** | `src/config/options.js` → `open_model` | Executor `ramping-arrival-rate`: carga definida em iterações por segundo, independente do tempo de resposta. Executa a navegação de catálogo (`browseFlow`). |
| 13 | **Modularização** | Toda a pasta `src/` | Config, libs, services (um por domínio da API) e flows separados; o teste em `tests/` só orquestra. |

## 4. Bônus: localizar endpoints fora do SLO

SLO: latência média até 400 ms e até 1% de erros da aplicação.

Todas as requests levam a tag `endpoint`, e existe um threshold de duração e de erro para cada endpoint.
Ao final da execução, os thresholds em vermelho (✗) no terminal apontam os endpoints fora do SLO.
No dashboard, filtre pela tag `endpoint` para ver o detalhe.
Use `docs/evidencias-bonus.md` como modelo para documentar prints, request e métricas.

## Observações

- Os corpos de `POST /auth/register` (`name`, `email`, `password`), `POST /cart/items` (`productId`, `quantity`) e `PATCH /cart/items/:productId` (`quantity`) seguem o padrão do README da API. Se o seu Swagger (`/api-docs`) mostrar campos diferentes, ajuste apenas `src/lib/generators.js` e `src/services/cart.js`.
- A API guarda dados em memória e recria os dados iniciais a cada start; reinicie a API entre execuções para resultados comparáveis.
