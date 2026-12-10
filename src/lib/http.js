import http from 'k6/http';
import { BASE_URL } from '../config/env.js';
import { serverErrorRate } from './metrics.js';

function toQuery(query) {
  if (!query) return '';
  const parts = Object.keys(query)
    .filter((k) => query[k] !== undefined && query[k] !== null && query[k] !== '')
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

// Wrapper único para todas as chamadas: monta URL, headers, token e tags.
export function api(method, path, { endpoint, name, token, body, query } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = http.request(
    method,
    `${BASE_URL}${path}${toQuery(query)}`,
    body ? JSON.stringify(body) : null,
    { headers, tags: { endpoint, name: name || `${method} ${path}` } },
  );

  serverErrorRate.add(res.status >= 500, { endpoint });
  return res;
}

export function json(res) {
  try {
    return res.json();
  } catch (e) {
    return null;
  }
}

export function listOf(body) {
  if (!body) return [];
  if (Array.isArray(body)) return body;
  return body.items || [];
}
