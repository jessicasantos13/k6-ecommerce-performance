import { check } from 'k6';
import { api, json, listOf } from '../lib/http.js';
import { searchDuration } from '../lib/metrics.js';

export function status() {
  const res = api('GET', '/status', { endpoint: 'status' });
  check(res, { 'status: 200': (r) => r.status === 200 });
}

export function listCategories() {
  const res = api('GET', '/categories', { endpoint: 'categories_list' });
  check(res, { 'categories: status 200': (r) => r.status === 200 });
  return listOf(json(res));
}

export function listProducts(query) {
  const res = api('GET', '/products', { endpoint: 'products_list', query });
  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: retorna lista': (r) => Array.isArray((json(r) || {}).items),
  });
  return listOf(json(res));
}

export function getProduct(id) {
  const res = api('GET', `/products/${id}`, { endpoint: 'product_detail', name: 'GET /products/:id' });
  check(res, { 'product detail: status 200': (r) => r.status === 200 });
}

export function getStock(id) {
  const res = api('GET', `/products/${id}/stock`, { endpoint: 'product_stock', name: 'GET /products/:id/stock' });
  check(res, { 'stock: status 200': (r) => r.status === 200 });
}

export function searchProducts(term) {
  const res = api('GET', '/search/products', {
    endpoint: 'search_products',
    query: { q: term.q, category: term.category, minPrice: term.minPrice, maxPrice: term.maxPrice, page: 1, limit: 10 },
  });
  searchDuration.add(res.timings.duration);
  check(res, { 'search: status 200': (r) => r.status === 200 });
}
