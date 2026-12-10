import { check } from 'k6';
import { api, json } from '../lib/http.js';
import { checkoutDuration, ordersCreated } from '../lib/metrics.js';

// Cria o pedido e devolve o id (reaproveitado para consultar o pedido)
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

export function getOrder(token, id) {
  const res = api('GET', `/orders/${id}`, { endpoint: 'order_detail', name: 'GET /orders/:id', token });
  check(res, { 'order detail: status 200': (r) => r.status === 200 });
}

export function listOrders(token) {
  const res = api('GET', '/orders', { endpoint: 'orders_list', token });
  check(res, { 'orders list: status 200': (r) => r.status === 200 });
}
