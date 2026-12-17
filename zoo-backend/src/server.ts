// ============================================================================
//  server.js  —  L'AVVIO vero e proprio del server HTTP
// ============================================================================
//  Unica responsabilita': creare l'app e metterla in ascolto su una porta.
//  Separato da app.js cosi' i test importano la logica senza aprire una porta.
// ============================================================================

import createApp from './app.js';
import prisma from './config/database.js';

const PORT: number = Number(process.env.PORT) || 8080;

const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`🦁 Zoo API in ascolto su http://localhost:${PORT}`);
  console.log(`   Healthcheck: http://localhost:${PORT}/health`);
});

// --- GRACEFUL SHUTDOWN ---
// Quando il processo viene fermato chiudiamo ordinatamente: prima il server
// HTTP, poi la connessione al database.
async function shutdown(signal: string) {
  console.log(`\n${signal} ricevuto: arresto in corso...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log('Connessioni chiuse. Arrivederci! 👋');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

