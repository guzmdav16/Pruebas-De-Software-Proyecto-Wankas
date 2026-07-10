import http from 'k6/http';
import { check, sleep, trend } from 'k6';
import { Counter } from 'k6/metrics';

/**
 * CP-4.1: Tiempo de Respuesta de Checkout Bajo Concurrencia Moderada
 * Herramienta: k6 (PDF: k6 / Artillery)
 *
 * Objetivo:
 *   - 20 usuarios virtuales concurrentes
 *   - Duracion: 60 segundos
 *   - P95 tiempo de respuesta < 1.5 segundos
 *   - Tasa de errores HTTP = 0%
 *
 * Nota: El checkout completo requiere autenticacion. Este script
 * prueba endpoints publicos del E-commerce como metrica representativa.
 * Documentar esta limitacion en el informe.
 */

export const options = {
  stages: [
    { duration: '10s', target: 5 },   // ramp-up: 0 -> 5 VUs
    { duration: '10s', target: 20 },  // ramp-up: 5 -> 20 VUs
    { duration: '40s', target: 20 },  // carga estable: 20 VUs
    { duration: '10s', target: 0 },   // ramp-down: 20 -> 0 VUs
  ],
  thresholds: {
    http_req_duration: ['p(95)<1500'],        // P95 < 1.5s
    http_req_failed: ['rate<0.01'],           // < 1% errores
    'http_req_duration{endpoint:catalogo}': ['p(95)<1500'],
    'http_req_duration{endpoint:productos}': ['p(95)<1500'],
  },
};

const errorCounter = new Counter('http_errors');

const BASE_URL = __ENV.TEST_BASE_URL || 'http://localhost:9000';

export default function () {
  // Endpoint 1: Pagina principal / catalogo
  const resHome = http.get(`${BASE_URL}/`, {
    tags: { endpoint: 'catalogo' },
  });
  check(resHome, {
    'Catalogo status 200': (r) => r.status === 200,
    'Catalogo tiempo < 1.5s': (r) => r.timings.duration < 1500,
  }) || errorCounter.add(1);

  sleep(1);

  // Endpoint 2: Pagina de productos
  const resProducts = http.get(`${BASE_URL}/products`, {
    tags: { endpoint: 'productos' },
  });
  check(resProducts, {
    'Productos status 200': (r) => r.status === 200,
    'Productos tiempo < 1.5s': (r) => r.timings.duration < 1500,
  }) || errorCounter.add(1);

  sleep(2);

  // Endpoint 3: API de sesion (lectura)
  const resSession = http.get(`${BASE_URL}/api/auth/session`, {
    tags: { endpoint: 'sesion' },
  });
  check(resSession, {
    'Sesion status 200': (r) => r.status === 200,
    'Sesion tiempo < 1s': (r) => r.timings.duration < 1000,
  }) || errorCounter.add(1);

  sleep(1);
}

export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    target: BASE_URL,
    vu_max: data.metrics.vus_max?.values?.max || 0,
    total_requests: data.metrics.http_reqs?.values?.count || 0,
    total_errors: errorCounter.value || 0,
    http_req_duration_p95: data.metrics.http_req_duration?.values?.['p(95)'] || 0,
    http_req_duration_avg: data.metrics.http_req_duration?.values?.avg || 0,
    http_req_failed_rate: data.metrics.http_req_failed?.values?.rate || 0,
    thresholds: {
      'p95 < 1500ms': data.metrics.http_req_duration?.values?.['p(95)'] < 1500 ? 'PASS' : 'FAIL',
      'error_rate < 1%': (data.metrics.http_req_failed?.values?.rate || 0) < 0.01 ? 'PASS' : 'FAIL',
    },
  };

  return {
    'tests/reports/k6-summary.json': JSON.stringify(summary, null, 2),
    'stdout': JSON.stringify(summary, null, 2),
  };
}
