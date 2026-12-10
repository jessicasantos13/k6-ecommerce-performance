# Evidências do bônus: endpoints fora do SLO

**API testada:** E-commerce Performance Lab API (`http://localhost:3000`)
**Ferramenta:** k6 v2.4.0, script `tests/ecommerce.test.js`
**Data da execução:** 10/12/2026
**Relatório da execução:** `reports/dashboard.html` (web dashboard) e `reports/resumo-terminal.txt` (resumo do terminal)

## 1. SLO usado como referência

| Métrica | Limite |
|---|---|
| Duração média das requests (`http_req_duration`) | até 400 ms |
| Taxa de erros da aplicação | até 1% |

O teste mede cada endpoint separadamente por meio da tag `endpoint` e tem um threshold de duração (`avg<400`) e um de erros (`rate<0.01`) para cada um. Os erros contados são de servidor (status 5xx): o teste não envia requisições inválidas de propósito, e a métrica `server_error_rate` (5xx) foi igual à `http_req_failed` (3,91%, 219 de 5.589 requests), ou seja, todas as falhas vieram da aplicação.

## 2. Resultado geral da execução

- 5.589 requests, 684 iterações completas, duração total de 2m55s (modelo fechado até 20 VUs e modelo aberto até 10 iterações/s).
- Duração média global: 135,92 ms (dentro do SLO), mas a média esconde endpoints lentos.
- Taxa de erro global: **3,91%** (limite: 1%).
- Checks: 95,46% de sucesso (limite definido no teste: 99%).
- O k6 terminou com os thresholds violados: `checks`, `http_req_failed`, `server_error_rate`, `search_duration`, `http_req_duration{endpoint:products_list}`, `http_req_duration{endpoint:search_products}`, `http_req_failed{endpoint:orders_create}` e `http_req_failed{endpoint:orders_list}`.

## 3. Endpoints encontrados fora do SLO

| # | Endpoint | Problema | Valor medido | SLO |
|---|---|---|---|---|
| 1 | `GET /search/products` | Latência alta | média **606,53 ms** (p90 e p95 = 2 s, máx. 2 s) | 400 ms |
| 2 | `GET /products` | Latência alta | média **422,74 ms** (p90 801,57 ms, máx. 2,5 s) | 400 ms |
| 3 | `POST /orders` | Taxa de erro alta | **82,22%** (74 de 90 requests) | 1% |
| 4 | `GET /orders` | Taxa de erro alta | **21,10%** (145 de 687 requests) | 1% |

Os demais 12 endpoints medidos ficaram dentro do SLO (médias entre 0,6 ms e 52 ms e 0% de erro).

---

## 4. Evidências por endpoint

### 4.1 `GET /search/products`: latência acima do SLO

**Request realizada** (exemplo, os termos vêm de `data/search-terms.json`):

```
GET http://localhost:3000/search/products?q=notebook&category=Computers&minPrice=1&maxPrice=5000&page=1&limit=10
```

**Métricas** (`http_req_duration{endpoint:search_products}`):

```
avg=606.53ms  min=50.07ms  med=53.98ms  max=2s  p(90)=2s  p(95)=2s
```

A mediana é de apenas 53,98 ms, mas o p90 chega a 2 s: parte das requisições demora cerca de 2 s, o que puxa a média para 606 ms, acima do limite de 400 ms. A custom metric `search_duration` mostrou o mesmo valor e também violou o threshold.

**Código do teste** (`src/services/catalog.js`):

```js
export function searchProducts(term) {
  const res = api('GET', '/search/products', {
    endpoint: 'search_products',
    query: { q: term.q, category: term.category, minPrice: term.minPrice, maxPrice: term.maxPrice, page: 1, limit: 10 },
  });
  searchDuration.add(res.timings.duration);
  check(res, { 'search: status 200': (r) => r.status === 200 });
}
```

**Prints:** `docs/prints/01-search-threshold.png` (terminal com `✗ 'avg<400' avg=606.53ms` em `{endpoint:search_products}`) e `docs/prints/02-search-dashboard.png` (dashboard).

### 4.2 `GET /products`: latência acima do SLO

**Request realizada** (página sorteada de 1 a 5):

```
GET http://localhost:3000/products?page=3&limit=10
```

**Métricas** (`http_req_duration{endpoint:products_list}`):

```
avg=422.74ms  min=49.98ms  med=201.51ms  max=2.5s  p(90)=801.57ms  p(95)=801.81ms
```

A média de 422,74 ms está acima do limite de 400 ms, enquanto o endpoint de detalhe (`GET /products/:id`) respondeu em 0,99 ms de média.

**Código do teste** (`src/services/catalog.js`):

```js
export function listProducts(query) {
  const res = api('GET', '/products', { endpoint: 'products_list', query });
  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: retorna lista': (r) => Array.isArray((json(r) || {}).items),
  });
  return listOf(json(res));
}
```

**Prints:** `docs/prints/03-products-threshold.png` (terminal com `✗ 'avg<400' avg=422.74ms` em `{endpoint:products_list}`).

### 4.3 `POST /orders`: taxa de erro acima do SLO

**Request realizada** (usuário recém-cadastrado, com item já no carrinho, token reaproveitado do login):

```
POST http://localhost:3000/orders
Authorization: Bearer <token do login>
```

**Métricas** (`http_req_failed{endpoint:orders_create}`):

```
82.22%  (74 out of 90)
```

Os checks do teste confirmam: `order create: status 2xx` passou em só 16 das 90 chamadas, e `order create: retorna id` também (16 ✓ / 74 ✗). Foram criados apenas 16 pedidos (`orders_created = 16`). As falhas são respostas 5xx, ou seja, erro da aplicação, já que o teste só chama este endpoint depois de adicionar o item ao carrinho com sucesso (`cart add` passou 100%).

**Código do teste** (`src/services/orders.js`):

```js
export function createOrder(token) {
  const res = api('POST', '/orders', { endpoint: 'orders_create', token });
  checkoutDuration.add(res.timings.duration);
  const body = json(res) || {};
  const id = body.id || (body.order && body.order.id);
  const ok = check(res, {
    'order create: status 2xx': (r) => r.status >= 200 && r.status < 300,
    'order create: retorna id': () => !!id,
  });
  if (ok) ordersCreated.add(1);
  return id;
}
```

**Prints:** `docs/prints/04-orders-create-erro.png` (terminal com `✗ 'rate<0.01' rate=82.22%` em `{endpoint:orders_create}` e os checks `✗ order create`).

### 4.4 `GET /orders`: taxa de erro acima do SLO

**Request realizada** (com token; no modelo fechado usa o token do usuário criado, no modelo aberto o token do admin obtido no `setup`):

```
GET http://localhost:3000/orders
Authorization: Bearer <token>
```

**Métricas** (`http_req_failed{endpoint:orders_list}`):

```
21.10%  (145 out of 687)
```

Check `orders list: status 200`: 542 ✓ / 145 ✗ (78% de sucesso). O endpoint falha de forma intermitente: responde 2xx na maior parte das vezes, mas 21% das chamadas retornam 5xx. Dentro dos 219 erros 5xx totais, 74 vieram de `POST /orders` e 145 de `GET /orders` (74 + 145 = 219).

**Código do teste** (`src/services/orders.js`):

```js
export function listOrders(token) {
  const res = api('GET', '/orders', { endpoint: 'orders_list', token });
  check(res, { 'orders list: status 200': (r) => r.status === 200 });
}
```

**Prints:** `docs/prints/05-orders-list-erro.png` (terminal com `✗ 'rate<0.01' rate=21.10%` em `{endpoint:orders_list}`).

---

## 5. Como o problema foi localizado

Os thresholds por endpoint são montados em `src/config/options.js`:

```js
ENDPOINTS.forEach((endpoint) => {
  thresholds[`http_req_duration{endpoint:${endpoint}}`] = [`avg<${SLO_AVG_MS}`];
  thresholds[`http_req_failed{endpoint:${endpoint}}`] = [`rate<${SLO_ERROR_RATE}`];
});
```

Cada request leva a tag `endpoint` (função `api()` em `src/lib/http.js`). Ao final da execução, o k6 marca com ✗ os endpoints que violam o SLO, e a métrica global `http_req_failed` (3,91%) mostrou que havia erros acima do limite antes mesmo de abrir o detalhe por endpoint.

## 6. Como reproduzir

1. Subir a API: `npm install && npm start` (em `ecommerce_performance_lab_api`).
2. Na raiz deste projeto:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html k6 run tests/ecommerce.test.js
```

Os valores variam um pouco entre execuções, mas os mesmos endpoints ficaram fora do SLO nas duas execuções realizadas (na primeira: busca com média de cerca de 640 ms e taxa de erro global de cerca de 3,6%).

## 7. Prints em `docs/prints/`

1. `01-search-threshold.png`: threshold de `search_products` no terminal.
2. `02-search-dashboard.png`: dashboard (aba de métricas HTTP).
3. `03-products-threshold.png`: threshold de `products_list`.
4. `04-orders-create-erro.png`: `orders_create` com 82,22% e os checks de pedido.
5. `05-orders-list-erro.png`: `orders_list` com 21,10%.
6. `06-resumo-geral.png`: linha final do k6 com a lista de thresholds violados.
