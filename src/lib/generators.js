import { customers, pick } from './data.js';

// Sufixo único por VU + iteração + timestamp + aleatório.
export function uniqueSuffix() {
  return `${__VU}-${__ITER}-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

// Gera um usuário novo (e-mail nunca se repete) a partir de uma linha da massa de dados.
export function buildUser() {
  const base = pick(customers);
  return {
    profile: base,
    body: {
      name: base.name,
      email: `${base.emailPrefix}.${uniqueSuffix()}@perf.local`,
      password: base.password,
    },
  };
}
