import { pick, searchTerms } from '../lib/data.js';
import { thinkTime } from '../lib/think.js';
import * as catalog from '../services/catalog.js';
import * as orders from '../services/orders.js';

// Navegação de catálogo (usada no modelo ABERTO). Usa o token gerado no setup.
export function browseFlow(data) {
  catalog.status();
  catalog.listCategories();
  thinkTime(0.1, 0.3);

  const products = catalog.listProducts({ page: Math.ceil(Math.random() * 5), limit: 10 });
  thinkTime(0.1, 0.3);

  catalog.searchProducts(pick(searchTerms));
  thinkTime(0.1, 0.3);

  const productId = products.length ? pick(products).id : pick(data.productIds);
  catalog.getProduct(productId);
  catalog.getStock(productId);
  thinkTime(0.1, 0.3);

  orders.listOrders(data.adminToken);
}
