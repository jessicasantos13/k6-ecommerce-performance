import {
  PEAK_VUS, PEAK_RATE, RAMP_UP_S, HOLD_S, RAMP_DOWN_S,
  SCENARIO, SLO_AVG_MS, SLO_ERROR_RATE,
} from './env.js';
import { ENDPOINTS } from './endpoints.js';

// Rampup, carga constante e Rampdown
function buildStages(peak) {
  return [
    { duration: `${RAMP_UP_S}s`, target: peak },   // rampup
    { duration: `${HOLD_S}s`, target: peak },      // carga sustentada
    { duration: `${RAMP_DOWN_S}s`, target: 0 },    // rampdown
  ];
}

const closedTotalSeconds = RAMP_UP_S + HOLD_S + RAMP_DOWN_S + 15;

const allScenarios = {
  // MODELO FECHADO: carga definida por quantidade de usuários virtuais
  closed_model: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: buildStages(PEAK_VUS),
    gracefulRampDown: '10s',
    exec: 'closedModelFlow',
  },
  // MODELO ABERTO: carga definida por throughput (iterações por segundo)
  open_model: {
    executor: 'ramping-arrival-rate',
    startRate: 1,
    timeUnit: '1s',
    preAllocatedVUs: 20,
    maxVUs: 100,
    stages: buildStages(PEAK_RATE),
    exec: 'openModelFlow',
    startTime: SCENARIO === 'all' ? `${closedTotalSeconds}s` : '0s',
  },
};

function selectScenarios() {
  if (SCENARIO === 'closed') return { closed_model: allScenarios.closed_model };
  if (SCENARIO === 'open') return { open_model: allScenarios.open_model };
  return allScenarios;
}

// Thresholds: SLO global + SLO por endpoint (para localizar quem viola)
function buildThresholds() {
  const thresholds = {
    http_req_duration: [`avg<${SLO_AVG_MS}`],
    http_req_failed: [`rate<${SLO_ERROR_RATE}`],
    server_error_rate: [`rate<${SLO_ERROR_RATE}`],
    checks: ['rate>0.99'],
    login_duration: [`avg<${SLO_AVG_MS}`],
    search_duration: [`avg<${SLO_AVG_MS}`],
    checkout_duration: [`avg<${SLO_AVG_MS}`],
  };
  ENDPOINTS.forEach((endpoint) => {
    thresholds[`http_req_duration{endpoint:${endpoint}}`] = [`avg<${SLO_AVG_MS}`];
    thresholds[`http_req_failed{endpoint:${endpoint}}`] = [`rate<${SLO_ERROR_RATE}`];
  });
  return thresholds;
}

export const options = {
  scenarios: selectScenarios(),
  thresholds: buildThresholds(),
};
