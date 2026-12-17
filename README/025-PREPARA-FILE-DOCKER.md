# 🧰 Prepara i file Docker del progetto

> 📍 **Sei qui: modulo preparatorio, tra il 020 e il 030.** Prima fai
> `010-GIT-BASI.md` e `020-GITEA-SU-DOCKER.md`. Dopo questo → `030-DEPLOY-MANUALE.md`.
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Dal modulo 030 in poi metto l'app dentro Docker per deployarla. Ma il mio progetto
(quello convertito a **TypeScript**) **non ha ancora i file di Docker**: senza, comandi
come `docker compose up` non hanno nulla con cui lavorare. In questo breve modulo li
**creo** e li **pubblico su Gitea**, così dal 030 in avanti tutto funziona.

> 💡 **Qui li creo "a scatola chiusa":** li scrivo e li uso senza ancora capirli a
> fondo — va benissimo così. Il **perché** di ogni riga, con calma, è nel modulo
> **`050-DOCKER-SPIEGATO.md`**. Per ora mi basta averli nel progetto.

> 🟦 **Importante (TypeScript):** il mio progetto esegue i file `.ts` **direttamente**
> con lo strumento `tsx`, lo stesso che uso in sviluppo (con `npm run dev`). **Non
> compilo niente in una cartella `dist`**. Quindi anche dentro Docker faremo la stessa
> identica cosa: avviare l'app con `tsx`. Niente passaggi nuovi o strani da imparare.

I file da creare sono **quattro**, tutti nella **radice del progetto** (la stessa
cartella dove c'è il `package.json`). Li creo uno alla volta, con calma.

---

## File 1 — `Dockerfile`

È la "ricetta" che dice a Docker **come costruire l'immagine** della mia app (un
pacchetto che contiene l'app e tutto ciò che le serve per girare). Creo un file
chiamato esattamente `Dockerfile` (tutto attaccato, **senza** estensione) e ci scrivo
questo. Ho commentato **ogni riga**: leggi i commenti (le righe che iniziano con `#`),
spiegano cosa fa ciascun comando.

```dockerfile
# Da quale "base" partiamo: un'immagine ufficiale che contiene già Linux + Node.js 20.
# "slim" vuol dire versione leggera (senza programmi inutili). È il punto di partenza.
FROM node:20-slim

# "RUN" esegue un comando DURANTE la costruzione dell'immagine.
# Qui installiamo "openssl", un programma di sistema che serve a Prisma (lo strumento
# che parla col database). L'ultima riga cancella i file temporanei dell'installazione,
# così l'immagine non si gonfia inutilmente.
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# "WORKDIR" sceglie la cartella di lavoro DENTRO l'immagine: da qui in poi è come se
# avessi fatto "cd /app". Tutti i comandi successivi girano dentro /app.
WORKDIR /app

# Valore di DEFAULT di DATABASE_URL (dove Prisma trova il database SQLite).
# NON è un segreto (è solo un percorso a un file), quindi può stare nell'immagine:
# così l'app parte anche con un semplice "docker run", SENZA dover passare il file .env
# (che è escluso dall'immagine). Il docker-compose può comunque sovrascriverlo.
ENV DATABASE_URL="file:/app/prisma/dev.db"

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
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# "ENTRYPOINT" è lo script che parte SEMPRE all'avvio del container (lo creiamo sotto,
# è il File 2): prepara il database e poi avvia ciò che è scritto in "CMD".
ENTRYPOINT ["./docker-entrypoint.sh"]

# "CMD" è il comando che avvia l'app. Usiamo "tsx" per eseguire direttamente il file
# .ts del server — esattamente come in sviluppo, SENZA compilare in /dist.
CMD ["npx", "tsx", "src/server.ts"]
```

*In una riga:* costruisce l'app e la avvia con `tsx` (come in sviluppo), senza alcun
passaggio di compilazione. (Il perché dettagliato è nel modulo 050.)

---

## File 2 — `docker-entrypoint.sh`

È un piccolo script che parte **appena il container si accende**: prima sistema il
database, poi avvia l'app. Creo un file `docker-entrypoint.sh` con questo contenuto
(anche qui ogni riga è commentata):

```sh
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
```

*In una riga:* prima prepara il database, poi avvia il server.

> ⚠️ **Attenzione (soprattutto su Windows): i "fine riga".** Se salvo questo script con
> i fine riga di Windows (**CRLF**), la prima riga `#!/bin/sh` diventa `#!/bin/sh\r` e,
> dentro il container Linux, Docker risponderà **"not found"** quando prova ad avviarlo
> — anche se il file c'è! È un errore subdolo. Per evitarlo: in VS Code, in basso a
> destra, clicco su **CRLF** e scelgo **LF**, poi salvo. Per blindarlo una volta per
> tutte creo anche il file qui sotto (`.gitattributes`).

> 🛡️ **File extra consigliato: `.gitattributes`.** Creo nella radice un file
> `.gitattributes` con questa riga: forza Git a tenere SEMPRE i fine riga "LF" sugli
> script `.sh`, così l'entrypoint funziona ovunque, anche se lavoro su Windows.
>
> ```gitattributes
> *.sh text eol=lf
> ```

---

## File 3 — `.dockerignore`

Dice a Docker che cosa **NON** copiare dentro l'immagine: cose inutili (che si
rigenerano) o **segrete**. Creo un file chiamato `.dockerignore` (con il punto
davanti) con questo contenuto:

```gitignore
# Le dipendenze le reinstalla il Dockerfile dentro al container: non vanno copiate.
node_modules/

# Il database locale e i log dello sviluppo non c'entrano con l'immagine.
*.db
*.db-journal
*.log

# SEGRETI e cartelle di servizio: NON devono mai finire dentro l'immagine.
.env
.git/
.gitignore
.DS_Store
README.md
```

*In una riga:* immagini più piccole, costruzioni più veloci e — soprattutto — nessun
segreto (il file `.env`) finisce per sbaglio dentro l'immagine.

---

## File 4 — `docker-compose.yml`

Avviare un container a mano richiede tante opzioni da ricordare. Con **Compose** le
scrivo **una volta sola** in questo file, e poi avvio tutto con un comando solo:
`docker compose up`. Creo un file `docker-compose.yml` con questo contenuto (commentato
riga per riga):

```yaml
# "services" elenca i pezzi che compongono l'applicazione. Qui ne abbiamo uno: l'API.
services:
  api:
    # "build" dice a Compose di COSTRUIRE l'immagine usando il Dockerfile di questa
    # cartella (il "." significa "qui"). In pratica esegue il Dockerfile del File 1.
    build:
      context: .
      dockerfile: Dockerfile
    # Diamo un nome al container, così è facile da riconoscere.
    container_name: zoo-api

    # "ports" collega una porta del mio computer a una del container.
    # "3000:3000" = la porta 3000 del mio PC punta alla 3000 del container: così l'app
    # è raggiungibile su http://localhost:3000.
    ports:
      - "3000:3000"

    # "environment" sono le variabili che passiamo all'app.
    environment:
      # Dove sta il file del database SQLite, dentro il container.
      DATABASE_URL: "file:/app/prisma/dev.db"
      # La porta su cui l'app ascolta, e la modalità "produzione".
      PORT: 3000
      NODE_ENV: production

    # "volumes" è un "cassetto esterno" dove salviamo i dati del database.
    # Senza, ogni volta che ricreo il container i dati sparirebbero. Così invece
    # SOPRAVVIVONO ai riavvii.
    volumes:
      - zoo-data:/app/prisma

    # Se l'app va in crash, Docker la fa ripartire da sola (ma non se la fermo io).
    restart: unless-stopped

    # Controllo automatico di "salute": Docker chiama /health ogni tot e capisce se
    # l'app è viva. Se non risponde, la segna come "non in salute".
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 10s

    # Mettiamo l'app sulla rete condivisa "gitea-net" (la stessa di Gitea, runner e
    # job). Così durante la CI/CD il job raggiunge l'app per NOME: zoo-api:3000.
    networks:
      - gitea-net

# Qui "dichiariamo" il cassetto esterno (il volume) usato sopra.
volumes:
  zoo-data:

networks:
  # "external: true" = non la creo qui, mi aggancio alla rete "gitea-net" già creata
  # dal compose di Gitea. PREREQUISITO: Gitea dev'essere avviata (la rete deve
  # esistere), altrimenti Docker dice "network gitea-net not found".
  gitea-net:
    external: true
```

*In una riga:* costruisce l'app dal `Dockerfile`, la avvia sulla porta 3000 con i dati
al sicuro in un volume, e la **mette sulla rete `gitea-net`** così tutti i container si
parlano per nome. (La parte specifica di TypeScript sta solo nel `CMD` del Dockerfile.)

> 🌐 **Tutto su una rete sola.** Mettendo l'app su `gitea-net` (dove stanno già Gitea,
> il runner e i container dei job), durante la CI/CD il job può fare l'health-check
> chiamando `http://zoo-api:3000/health` **per nome**, senza trucchi. È il modello
> "tutto sulla stessa rete".

---

## Passo finale — Aggiungo i file a Git e li pubblico su Gitea

I quattro file ora esistono **sul mio computer**. Ma il deploy del modulo 030 li
scarica da Gitea con `git clone`: quindi devo **committarli e pusharli**. Un comando
alla volta:

```bash
git add Dockerfile docker-entrypoint.sh .dockerignore docker-compose.yml .gitattributes
```

*Cosa fa:* mette i file nella "sala d'attesa" di Git (lo staging). Includo anche
`.gitattributes` (la blindatura dei fine riga vista sopra).

```bash
git commit -m "Aggiungo i file Docker per il deploy"
```

*Cosa fa:* salva un punto nella cronologia con dentro i nuovi file.

```bash
git push
```

*Cosa fa:* invia tutto a Gitea.

✅ **Cosa mi aspetto:** ricaricando il repository su Gitea, ora vedo i quattro file.
Da questo momento il progetto è **deploy-ready**: il `git clone` del modulo 030 se li
porterà dietro.

> 🔎 **Verifica veloce (facoltativa):** prima di proseguire posso provare in locale che
> i file siano corretti:
>
> ```bash
> docker compose up -d --build
> ```
>
> e poi:
>
> ```bash
> curl http://localhost:3000/health
> ```
>
> Se risponde `ok`, è tutto a posto. Poi fermo con `docker compose down`.

---

➡️ Adesso che il progetto ha i suoi file Docker, posso deployarlo →
`030-DEPLOY-MANUALE.md`. Per capire **come sono fatti e perché** ogni riga è scritta
così, l'approfondimento completo è nel modulo `050-DOCKER-SPIEGATO.md`.
