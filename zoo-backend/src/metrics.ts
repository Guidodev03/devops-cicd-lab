import client from 'prom-client';

// Un "registro" che raccoglie tutte le metriche.
export const register = new client.Registry();

// Metriche di default di Node (CPU, memoria, event loop…): gratis.
client.collectDefaultMetrics({ register });

// Una metrica nostra: conta le richieste HTTP per metodo/rotta/status.
export const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Numero totale di richieste HTTP',
  labelNames: ['method', 'route', 'status', 'env'],
  registers: [register],
});