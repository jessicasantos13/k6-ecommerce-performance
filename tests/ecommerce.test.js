import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../src/config/env.js';
import { login } from '../src/services/auth.js';
import { listProducts } from '../src/services/catalog.js';
import { purchaseFlow } from '../src/flows/purchase.js';
import { browseFlow } from '../src/flows/browse.js';

export { options } from '../src/config/options.js';

// Setup: roda uma única vez antes da carga.
// Faz login do admin e busca ids de produtos reais para os cenários.
export function setup() {
  const adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) {
    throw new Error('Setup falhou: não foi possível autenticar o admin. Verifique BASE_URL e as credenciais.');
  }
  const products = listProducts({ page: 1, limit: 50 });
  const productIds = products.map((p) => p.id);
  if (!productIds.length) {
    throw new Error('Setup falhou: a API não retornou produtos.');
  }
  return { adminToken, productIds };
}

// Cenário do modelo fechado (VUs)
export function closedModelFlow(data) {
  purchaseFlow(data);
}

// Cenário do modelo aberto (throughput)
export function openModelFlow(data) {
  browseFlow(data);
}
