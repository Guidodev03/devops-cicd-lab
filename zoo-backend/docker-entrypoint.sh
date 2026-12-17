#!/bin/sh
# "set -e" significa: se un comando fallisce, fermati subito (non avviare l'app su un
# database non pronto). È una rete di sicurezza.
set -e

# Stampa un messaggio (lo vedrò nei log del container) e poi applica le "migrazioni":
# cioè crea/aggiorna le tabelle del database secondo lo schema di Prisma.
echo "🔧 Applico le migrazioni del database (prisma migrate deploy)..."
npx prisma migrate deploy

# Database pronto: ora avvio l'app vera e propria.
echo "🚀 Migrazioni applicate. Avvio l'applicazione..."
# 'exec "$@"' esegue il comando passato dal Dockerfile (il "CMD": npx tsx src/server.ts).
# In pratica: "adesso lancia l'app".
exec "$@"