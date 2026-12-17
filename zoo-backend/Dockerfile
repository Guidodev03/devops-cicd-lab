# Da quale "base" partiamo: un'immagine ufficiale che contiene già Linux + Node.js 20.
# "slim" vuol dire versione leggera (senza programmi inutili). È il punto di partenza.
FROM node:20-slim

# "RUN" esegue un comando DURANTE la costruzione dell'immagine.
# Qui installiamo "openssl", un programma di sistema che serve a Prisma (lo strumento
# che parla col database). L'ultima riga cancella i file temporanei dell'installazione,
# così l'immagine non si gonfia inutilmente.
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*# 

#"WORKDIR" sceglie la cartella di lavoro DENTRO l'immagine: da qui in poi è come se
# avessi fatto "cd /app". Tutti i comandi successivi girano dentro /app.
WORKDIR /app

# "COPY" copia file dal mio computer DENTRO l'immagine.
# Copiamo PRIMA solo i file delle dipendenze (package.json). Perché prima solo questi?
# Perché se domani cambio il codice ma non le librerie, Docker riusa l'installazione
# già fatta invece di rifarla: le ricostruzioni diventano molto più veloci.
COPY package*.json ./

# Installiamo le dipendenze del progetto. Installiamo TUTTO (anche "tsx"), perché
# l'app la eseguiamo proprio con tsx, senza compilarla: tsx ci serve quindi davvero.
RUN npm install

# Copiamo lo schema del database e generiamo il "Prisma Client" (il codice che permette
# all'app di parlare col database). Lo facciamo qui perché dipende solo dallo schema.
COPY prisma ./prisma
RUN npx prisma generate

# Ora copiamo TUTTO il resto del nostro codice (i file .ts, le cartelle src, ecc.).
COPY . .


# SICUREZZA: non facciamo girare l'app come "amministratore" (root).
# - "chmod +x" rende ESEGUIBILE lo script di avvio (senza, il container non parte).
# - "chown" dà i permessi della cartella all'utente "node" (già presente nell'immagine,
#   senza privilegi speciali); serve anche perché SQLite deve poter scrivere il database.
# - "USER node" dice: da qui in poi lavora come quell'utente normale.
RUN chmod +x docker-entrypoint.sh && chown -R node:node /app
USER node

# "EXPOSE" dichiara che l'app, dentro il container, ascolta sulla porta 3000.
# È soprattutto un'indicazione: la porta la "apriamo" davvero nel docker-compose.yml.
EXPOSE 3000


# "HEALTHCHECK": Docker controlla da solo, ogni 30 secondi, che l'app risponda su /health.
# Se per più tentativi di fila non risponde, segna il container come "non in salute".
HEALTHCHECK --interval=50s --timeout=3s --start-period=20s --retries=5 \
  CMD node -e "var p=process.env.PORT||3000;fetch('http://localhost:'+p+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

  # "ENTRYPOINT" è lo script che parte SEMPRE all'avvio del container (lo creiamo sotto,
# è il File 2): prepara il database e poi avvia ciò che è scritto in "CMD".
ENTRYPOINT ["./docker-entrypoint.sh"]

# "CMD" è il comando che avvia l'app. Usiamo "tsx" per eseguire direttamente il file
# .ts del server — esattamente come in sviluppo, SENZA compilare in /dist.
CMD ["npx", "tsx", "src/server.ts"]