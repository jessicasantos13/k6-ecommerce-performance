import { THINK_MIN, THINK_MAX } from '../config/env.js';
import { thinkTime } from '../lib/think.js';
import { pick, searchTerms } from '../lib/data.js';
import { buildUser } from '../lib/generators.js';
import * as auth from '../services/auth.js';
import * as catalog from '../services/catalog.js';
import * as cart from '../services/cart.js';
import * as orders from '../services/orders.js';

// Jornada completa de compra (usada no modelo FECHADO).
export function purchaseFlow(data) {
  catalog.status();

  // Dados dinâmicos: e-mail único a cada iteração
  const user = buildUser();
  if (!auth.register(user.body)) return;
  thinkTime(THINK_MIN, THINK_MAX);

  // Token gerado no login e reaproveitado nas requests seguintes
  const token = auth.login(user.body.email, user.body.password);
  if (!token) return;
  auth.me(token);
  thinkTime(THINK_MIN, THINK_MAX);

  catalog.listCategories();
  const products = catalog.listProducts({ page: Math.ceil(Math.random() * 5), limit: 10 });
  thinkTime(THINK_MIN, THINK_MAX);

  // Massa de dados (shared array): termo de busca da vez
  catalog.searchProducts(pick(searchTerms));
  thinkTime(THINK_MIN, THINK_MAX);

  // id do produto vindo da resposta da listagem (reaproveitamento); fallback: ids do setup
  const productId = products.length ? pick(products).id : pick(data.productIds);
  catalog.getProduct(productId);
  catalog.getStock(productId);
  thinkTime(THINK_MIN, THINK_MAX);

  const quantity = user.profile.quantity;
  cart.addItem(token, productId, quantity);
  cart.getCart(token);
  cart.updateItem(token, productId, quantity);
  thinkTime(THINK_MIN, THINK_MAX);

  const orderId = orders.createOrder(token);
  if (orderId) orders.getOrder(token, orderId);
  orders.listOrders(token);
  auth.usersMe(token);
  thinkTime(THINK_MIN, THINK_MAX);
}
