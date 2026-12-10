import { check } from 'k6';
import { api, json } from '../lib/http.js';
import { loginDuration, usersRegistered } from '../lib/metrics.js';

export function register(body) {
  const res = api('POST', '/auth/register', { endpoint: 'register', body });
  const ok = check(res, { 'register: status 2xx': (r) => r.status >= 200 && r.status < 300 });
  if (ok) usersRegistered.add(1);
  return ok;
}

// Retorna o token JWT (reaproveitado nas próximas requests)
export function login(email, password) {
  const res = api('POST', '/auth/login', { endpoint: 'login', body: { email, password } });
  loginDuration.add(res.timings.duration);
  const body = json(res);
  const token = body && body.token;
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: retorna token': () => !!token,
  });
  return token;
}

export function me(token) {
  const res = api('GET', '/auth/me', { endpoint: 'auth_me', token });
  check(res, { 'auth/me: status 200': (r) => r.status === 200 });
}

export function usersMe(token) {
  const res = api('GET', '/users/me', { endpoint: 'users_me', token });
  check(res, { 'users/me: status 200': (r) => r.status === 200 });
}
