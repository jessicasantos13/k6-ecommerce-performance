// Variáveis de ambiente (-e CHAVE=valor no comando do k6) com valores padrão.
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';

// Qual cenário rodar: all (padrão), closed ou open
export const SCENARIO = __ENV.SCENARIO || 'all';

// Modelo fechado: usuários virtuais no pico
export const PEAK_VUS = Number(__ENV.PEAK_VUS || 20);
// Modelo aberto: iterações por segundo no pico
export const PEAK_RATE = Number(__ENV.PEAK_RATE || 10);

// Duração (segundos) de cada fase do stages
export const RAMP_UP_S = Number(__ENV.RAMP_UP_S || 20);
export const HOLD_S = Number(__ENV.HOLD_S || 40);
export const RAMP_DOWN_S = Number(__ENV.RAMP_DOWN_S || 20);

// Think time (segundos)
export const THINK_MIN = Number(__ENV.THINK_MIN || 1);
export const THINK_MAX = Number(__ENV.THINK_MAX || 3);

// SLO da API
export const SLO_AVG_MS = Number(__ENV.SLO_AVG_MS || 400);
export const SLO_ERROR_RATE = Number(__ENV.SLO_ERROR_RATE || 0.01);
