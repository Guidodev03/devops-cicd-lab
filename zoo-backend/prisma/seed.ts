// ============================================================================
//  seed.js  —  Popola il database con dati di esempio
// ============================================================================
//  "Seed" = seme. Serve a partire con un database gia' pieno di dati realistici
//  cosi' puoi subito provare le GET senza dover prima creare tutto a mano.
//  Lo si lancia con: npm run seed
//
//  E' idempotente "soft": prima pulisce le tabelle e poi reinserisce, cosi'
//  rilanciandolo non si accumulano duplicati.
// ============================================================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Inizio seeding...');

  // Pulizia: prima gli animali (lato "molti"), poi i recinti (lato "uno").
  await prisma.animal.deleteMany();
  await prisma.enclosure.deleteMany();

  // "nested write": creando il recinto creiamo anche i suoi animali, e Prisma
  // collega in automatico le foreign key.
  const savana = await prisma.enclosure.create({
    data: {
      name: 'Savana',
      habitat: 'savana',
      capacity: 10,
      animals: {
        create: [
          { name: 'Leo', species: 'Leone', age: 5 },
          { name: 'Zara', species: 'Zebra', age: 3 },
          { name: 'Gigi', species: 'Giraffa', age: 7 },
        ],
      },
    },
  });

  const foresta = await prisma.enclosure.create({
    data: {
      name: 'Foresta Tropicale',
      habitat: 'foresta',
      capacity: 6,
      animals: {
        create: [
          { name: 'Kong', species: 'Gorilla', age: 12 },
          { name: 'Rio', species: 'Pappagallo', age: 2 },
        ],
      },
    },
  });

  // Un recinto vuoto (caso "zero animali").
  const acquario = await prisma.enclosure.create({
    data: { name: 'Acquario', habitat: 'acquatico', capacity: 20 },
  });

  // Un animale SENZA recinto (relazione opzionale).
  await prisma.animal.create({
    data: { name: 'Pingu', species: 'Pinguino', age: 1 },
  });

  console.log('✅ Seeding completato:');
  console.log(`   Recinti creati: ${savana.name}, ${foresta.name}, ${acquario.name}`);
  console.log('   Animali creati: 6 (di cui 1 senza recinto)');
}

main()
  .catch((e) => {
    console.error('❌ Errore durante il seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
