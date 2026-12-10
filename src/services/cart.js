import { check } from 'k6';
import { api } from '../lib/http.js';

export function addItem(token, productId, quantity) {
  const res = api('POST', '/cart/items', { endpoint: 'cart_add', token, body: { productId, quantity } });
  check(res, { 'cart add: status 2xx': (r) => r.status >= 200 && r.status < 300 });
}

export function getCart(token) {
  const res = api('GET', '/cart', { endpoint: 'cart_get', token });
  check(res, { 'cart get: status 200': (r) => r.status === 200 });
}

export function updateItem(token, productId, quantity) {
  const res = api('PATCH', `/cart/items/${productId}`, {
    endpoint: 'cart_update', name: 'PATCH /cart/items/:productId', token, body: { quantity },
  });
  check(res, { 'cart update: status 200': (r) => r.status === 200 });
}
