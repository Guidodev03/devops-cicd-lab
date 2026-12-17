// ============================================================================
//  database.js  —  Una SOLA istanza di PrismaClient per tutta l'app
// ============================================================================
//  PrismaClient apre un pool di connessioni al database. Se ne creassimo uno
//  nuovo in ogni file esauriremmo le connessioni. Soluzione: il pattern
//  "singleton". Creiamo il client UNA volta qui e lo esportiamo; tutti gli
//  altri moduli importano QUESTA istanza condivisa.
// ============================================================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['warn', 'error'],
});

export default prisma;
