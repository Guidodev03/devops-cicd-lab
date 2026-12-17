# 🐳 Docker spiegato (sul Dockerfile dello zoo)

> 📍 **Sei qui: modulo 5 di 8.** Nei moduli 030 e 040 ho già usato Docker, ma "a
> scatola chiusa": digitavo `docker compose up` e l'app partiva, senza che capissi
> davvero cosa stesse succedendo. In questo modulo apro quella scatola, con calma.
> Dopo questo → `060-IMMAGINE-SU-REGISTRY.md`. Panoramica: `../00-INIZIA-DA-QUI.md`.

> 🎯 **A cosa serve, e perché è proprio qui.** Finora ho **usato** Docker senza
> capirlo: nel 025 ho creato i file seguendo le istruzioni, nel 030/040 ho lanciato
> `docker compose up`. Funziona, ma è "magia". Questo modulo **apre la scatola** e me
> la spiega, così saprei **scrivere e correggere** quei file da solo, non solo
> copiarli. È messo **dopo** apposta: prima vedo la cosa funzionare, poi ne capisco il
> perché (per molti si impara meglio così). E si lega in pieno alla **CI/CD**: spiega
> *cosa fa davvero* il `docker compose up` che la pipeline del 040 automatizza, e
> introduce il concetto di **immagine** — quello che nei moduli **060/070** verrà
> pubblicato su un registry e deployato in automatico dalla pipeline. Insomma: è la
> cerniera tra la CI/CD "che builda in locale" e quella "con registry".

Prima un avviso, così affronto il modulo nello spirito giusto: qui ci sono parecchie
parole nuove (immagine, container, layer, Dockerfile…). **Non devo memorizzarle**: le
incontro una alla volta, ognuna spiegata con un esempio di tutti i giorni, e alla
fine costruisco e avvio davvero la mia prima immagine. Andiamo piano, un pezzo per
volta.

---

# Prima parte: capire (senza fretta)

## Perché Docker esiste

Parto da una scena che capita a tutti. Ho finito lo zoo-backend sul mio computer e
funziona benissimo. Lo passo a un compagno, oppure lo carico su un server, e… non
parte. Com'è possibile, se sul mio PC andava? Semplice: l'altra macchina non è
identica alla mia. Magari lì c'è una versione diversa di Node, manca una libreria che
a me c'era senza che lo sapessi, il sistema operativo è un altro, le impostazioni sono
diverse. È il classico, frustrante *"eppure sul mio computer funzionava"*.

Docker nasce proprio per chiudere questa storia. L'idea è semplice: invece di spedire
**solo il mio codice** sperando che l'altra macchina abbia tutto il contorno giusto,
impacchetto **il codice insieme a tutto ciò che gli serve per girare** — un piccolo
sistema operativo, Node, le librerie — in un unico blocco. Quel blocco poi gira
**uguale dappertutto**, perché si porta dietro il suo mondo.

> 🧠 Detto in modo semplice: Docker non mi manda la ricetta sperando che io abbia gli
> ingredienti — mi manda **la cucina intera, già pronta e funzionante**.

## Immagine e container: la ricetta e il piatto

Adesso le due parole che all'inizio confondo sempre. Le tengo separate con
un'immagine mentale che funziona benissimo: la cucina.

L'**immagine** (in inglese *image*) è la **ricetta scritta**, fotografata e congelata.
Dentro c'è tutto l'occorrente per preparare il piatto: il mini sistema operativo,
Node, le dipendenze, il mio codice. È **immutabile**, cioè non cambia: una volta
"scritta", resta sempre quella.

Il **container** è il **piatto cucinato** a partire da quella ricetta: è l'immagine
**mentre gira davvero**. E qui c'è la cosa bella: dalla **stessa** ricetta posso
cucinare **tanti** piatti identici, cioè dalla stessa immagine posso avviare tanti
container uguali, anche tutti insieme.

```
  1 IMMAGINE  (la ricetta, ferma sul disco)
      │  docker run
      ├──────────▶ container A   (in esecuzione)
      ├──────────▶ container B   (in esecuzione, identico ad A)
      └──────────▶ container C   ...
```

Se mi aiuta un parallelo con la programmazione: l'immagine è come una **classe**, il
container come un **oggetto** creato da quella classe. Una definizione ferma, tante
istanze vive.

> ❓ **"Quindi l'immagine è il programma e il container è il programma avviato?"** Sì,
> è proprio così. L'immagine sta ferma sul disco; il container è "acceso", gira, ha
> uno stato. E quando lo spengo sparisce — a meno che non abbia salvato i suoi dati in
> un posto a parte (il *volume*, ci arrivo più avanti).

## Le immagini sono fatte a strati

Ancora una cosa prima di mettere le mani sul codice, perché poi mi spiega tante scelte
del Dockerfile. Un'immagine **non è un blocco unico**: è una **pila di strati**, uno
sopra l'altro (in inglese *layer*). Ogni istruzione della "ricetta" aggiunge uno
strato nuovo sopra i precedenti.

Perché dovrebbe importarmi? Per un motivo molto pratico: Docker **tiene in memoria
ogni strato** e, se uno strato non è cambiato dall'ultima volta, lo **riusa** invece
di rifarlo da capo. Questo rende le ricostruzioni successive **molto** più veloci.

```
  ┌───────────────────────────┐  ← il mio codice        (cambia spesso)
  ├───────────────────────────┤  ← installa le dipendenze (cambia di rado)
  ├───────────────────────────┤  ← copia package.json
  └───────────────────────────┘  ← parti da Node 20      (non cambia quasi mai)
```

Tengo a mente la regola: **le cose che cambiano di rado vanno in basso, quelle che
cambiano spesso in alto**. Così Docker riusa gli strati pesanti (come l'installazione
delle dipendenze) e rifà solo l'ultimo, quello leggero. Lo vedremo accadere davvero
nel Dockerfile.

## Il viaggio dell'immagine: Build → Ship → Run

Tre parole inglesi che descrivono il ciclo completo, e mi orientano nei prossimi
moduli:

```
  Dockerfile ──(docker build)──▶ Immagine ──(push/pull)──▶ Immagine altrove ──(docker run)──▶ Container
   "la ricetta"                   "il pacchetto"            "spedita"                          "in esecuzione"
```

- **Build** (costruire): dalla ricetta ottengo l'immagine. ← *lo faccio in questo modulo*
- **Ship** (spedire): mando l'immagine in un magazzino. → *modulo 060*
- **Run** (eseguire): dall'immagine avvio un container. ← *lo faccio in questo modulo*

Bene, la teoria è finita. Ora apro la ricetta vera dello zoo.

---

# Seconda parte: il Dockerfile dello zoo, con calma

Il **Dockerfile** è il file di testo con le istruzioni per costruire l'immagine: la
ricetta scritta passo per passo. L'ho già **creato nel modulo `025-PREPARA-FILE-DOCKER.md`**;
qui lo apro e capisco **perché** è fatto così, una riga alla volta.

Una cosa la noto subito: c'è **una sola** istruzione `FROM`, cioè **una sola fase**. È la
scelta più semplice e coerente col nostro progetto: dato che eseguiamo i file `.ts`
direttamente con **`tsx`** (esattamente come in sviluppo), **non c'è niente da
compilare**, quindi non servono passaggi in più.

> 🔎 **Curiosità (facoltativa):** nei progetti che invece *compilano* il codice prima di
> eseguirlo si usa spesso una tecnica chiamata *multi-stage* (più fasi): una fase
> costruisce/compila con tutti gli attrezzi, una seconda tiene solo il risultato. Noi non
> compiliamo (usiamo `tsx`), quindi ci basta **una fase sola**: più lineare da capire.

> ✍️ **Come seguo questa parte:** tengo aperto accanto il `Dockerfile` creato nel 025 e,
> man mano che leggo, ritrovo nel file ogni riga spiegata qui sotto. Così la "scatola
> chiusa" che ho usato per deployare diventa chiara.

## Il Dockerfile, riga per riga

```dockerfile
FROM node:20-slim
```
Dice **da dove parto**: non dal nulla, ma da un'immagine ufficiale che contiene già Linux
con Node 20 dentro. `slim` = versione leggera. Il `20` fissa la versione, così la ricetta
dà sempre lo stesso risultato.

```dockerfile
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
```
`RUN` esegue un comando **mentre costruisco** l'immagine. Qui installo `openssl`, che
serve al motore di Prisma; l'ultima parte pulisce i file temporanei nello stesso comando,
così quello strato resta piccolo. Non devo impararlo a memoria: serve a preparare il
terreno a Prisma.

> 💡 Esiste una base ancora più piccola (`alpine`), ma con Prisma dà spesso problemi: per
> questo uso `node:20-slim`, leggera ma "che non fa storie".

```dockerfile
WORKDIR /app
```
Sceglie la **cartella di lavoro** dentro l'immagine: da qui in poi è come aver fatto
`cd /app`.

```dockerfile
ENV DATABASE_URL="file:/app/prisma/dev.db"
```
Imposta un **valore di default** per `DATABASE_URL`, la variabile con cui Prisma trova
il database. È solo un **percorso a un file** (non un segreto), quindi va bene tenerlo
nell'immagine. Perché è importante: il file `.env` è **escluso** dall'immagine (lo dice
il `.dockerignore`), quindi senza questo default un `docker run` "secco" partirebbe
**senza** `DATABASE_URL` e Prisma darebbe errore. Con il default qui, l'app parte anche
con un semplice `docker run`. Il `docker-compose.yml` può comunque sovrascriverlo.

> 🔑 **E i veri segreti?** Un percorso di file SQLite si può tenere nell'immagine. Ma
> una password (es. il `DATABASE_URL` di un Postgres con credenziali, modulo 090) **no**:
> quella si passa al volo all'avvio con `-e CHIAVE=valore` o `--env-file`, oppure con i
> *secret* (come i `REG_USER`/`REG_PASS` del modulo 070), mai dentro l'immagine.

```dockerfile
COPY package*.json ./
RUN npm install
```
Copio **prima** solo i file delle dipendenze e le installo. Perché prima solo questi? Per
la **cache**: se domani cambio il codice ma non le librerie, Docker riusa l'installazione
già fatta invece di rifarla, e la build è molto più veloce. **Installo tutto** (anche
`tsx`): mi serve davvero, perché è con `tsx` che eseguo i `.ts`.

```dockerfile
COPY prisma ./prisma
RUN npx prisma generate
```
Copio lo schema del database e genero il **Prisma Client** (il codice che fa parlare l'app
col database). Lo faccio ora perché dipende solo dallo schema.

```dockerfile
COPY . .
```
Adesso copio **tutto il resto** del codice (i file `.ts`, la cartella `src`, ecc.). È
l'ultimo `COPY`, ed è giusto così: è la parte che cambia più spesso.

```dockerfile
RUN chmod +x docker-entrypoint.sh && chown -R node:node /app
USER node
```
**Sicurezza:** non eseguo l'app come "amministratore" (`root`). L'immagine `node` ha già
un utente normale chiamato `node`; gli do i permessi sulla cartella (servono perché SQLite
deve poter scrivere il file del database) e con `USER node` da qui in poi lavoro come quel
utente, senza poteri di troppo.

```dockerfile
EXPOSE 3000
```
Dichiara che l'app, dentro il container, ascolta sulla porta 3000. È un'indicazione: la
porta la "apro" davvero nel `docker-compose.yml`.

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
```
Insegna a Docker a **controllare da solo se l'app è viva**: ogni 30 secondi prova a
chiamare `/health`. Se per qualche tentativo non risponde, il container viene segnato
"malato" (*unhealthy*). Comodo per accorgersi quando qualcosa si inceppa.

```dockerfile
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npx", "tsx", "src/server.ts"]
```
Le ultime due, che insieme spesso confondono. `ENTRYPOINT` è lo script che parte
**sempre** all'avvio; `CMD` è il comando che quello script lancerà **alla fine**. Qui il
comando è `npx tsx src/server.ts`: avvio il server con **`tsx`**, che esegue il file
`.ts` **direttamente** — la stessa identica cosa che faccio in sviluppo, **senza**
compilare nulla in una cartella `dist`.

## Lo script che parte all'avvio

L'`ENTRYPOINT` qui sopra richiama il file `docker-entrypoint.sh` (anch'esso creato nel
modulo 025). Ecco cosa contiene:

```sh
#!/bin/sh
set -e

echo "🔧 Applico le migrazioni del database (prisma migrate deploy)..."
npx prisma migrate deploy

echo "🚀 Migrazioni applicate. Avvio l'applicazione..."
exec "$@"
```

Lo leggo a parole. `set -e` dice "se qualcosa fallisce, fermati subito" — non voglio
avviare il server su un database non pronto. Poi `prisma migrate deploy` **prepara le
tabelle del database** applicando le modifiche già previste. Infine `exec "$@"` lancia il
comando che avevo indicato come `CMD`, cioè avvia il server (`npx tsx src/server.ts`).

In una frase: **ogni volta che il container si accende, prima sistema il database e poi
avvia l'app.**

## Cosa lascio fuori: il `.dockerignore`

Proprio come `.gitignore` dice a Git cosa ignorare, il **`.dockerignore`** (creato nel
modulo 025) dice a Docker cosa **non** copiare dentro l'immagine. Contiene:

```gitignore
# Le dipendenze le reinstalla il Dockerfile dentro al container.
node_modules/

# Il database locale e i log dello sviluppo non c'entrano con l'immagine.
*.db
*.db-journal
*.log

# Segreti e cartelle di servizio: non devono finire nell'immagine.
.env
.git/
.gitignore
.DS_Store
README.md
```

Il vantaggio è triplo: immagini più **piccole**, build più **veloci**, e soprattutto
**nessun segreto** (`.env`) dentro l'immagine.

## Cosa cambia rispetto a un progetto JavaScript?

Pochissimo, ed è utile saperlo. Se il progetto fosse in JavaScript, l'unica differenza
vera sarebbe il comando di avvio: avvierei con `node src/server.js` invece di
`npx tsx src/server.ts`. Tutto il resto del Dockerfile è identico. Nessuna compilazione,
nessuna cartella `dist`: con `tsx` eseguo direttamente il TypeScript, come in sviluppo.

---

## Perché il `docker-compose.yml` è fatto così

Tra i file creati nel modulo 025 c'è anche il **`docker-compose.yml`**. A cosa serve?
A mano ho costruito e avviato con `docker build` e `docker run`, ricordando tante
opzioni. Compose le scrive **una volta** in un file, e poi avvio tutto con un comando
solo, `docker compose up`. Vale la pena capire **perché** è fatto così, blocco per
blocco (ho il file aperto dal 025):

- **`build`** dice a Compose di **costruire l'immagine dal mio Dockerfile** (quindi con
  la compilazione TypeScript dentro). In alternativa, qui potrei mettere `image:` per
  usare un'immagine già pronta da un registry — è quello che farò nel modulo 070.
- **`ports: "3000:3000"`** rende l'app raggiungibile su `http://localhost:3000` (è
  l'equivalente del `-p 3000:3000` che uso a mano).
- **`environment`** passa le variabili: dove sta il database, la porta, l'ambiente.
- **`volumes: zoo-data:/app/prisma`** è la parte che salva la vita: tiene i dati del
  database in un "cassetto esterno" che **non sparisce** quando ricreo il container.
  Senza, ogni redeploy azzererebbe lo zoo.
- **`restart: unless-stopped`** fa ripartire l'app da sola se va giù o se riavvio il PC.
- **`healthcheck`** riusa il controllo di salute del Dockerfile.

> 🧩 Nota: il `docker-compose.yml` è **identico** che il progetto sia JavaScript o
> TypeScript — la parte specifica di TS (la compilazione) sta tutta nel Dockerfile.

Con questo file, avviare l'app è un comando solo:

```bash
docker compose up -d --build
```

`--build` costruisce l'immagine (la prima volta e a ogni modifica del codice); `-d` la
lascia in background. È **questo** il comando che uso nei moduli 030 e 040.

---

# Terza parte: costruisco e avvio, davvero

Basta leggere: adesso lo faccio io, e vedo l'immagine prendere vita. Ricordo la regola
d'oro di questi moduli — **un comando alla volta**, premo Invio, leggo cosa risponde,
e solo dopo passo al prossimo.

## Passo 1 — Costruisco l'immagine

Entro nel progetto:

```bash
cd zoo-backend
```

Ora costruisco l'immagine dalla ricetta:

```bash
docker build -t zoo-backend .
```

*Cosa fa:* legge il `Dockerfile` qui nella cartella (è quello che indica il puntino
finale, che vuol dire "qui") e costruisce l'immagine, dandole il nome `zoo-backend`
(l'opzione `-t` serve a dare il nome).
*Cosa vedo:* Docker stampa i passi uno dopo l'altro. La prima volta scarica la base
Node e installa le dipendenze, quindi ci mette un po': è normale, sto preparando tutto
da zero. Alla fine compare una riga che conferma il nome dell'immagine.

Controllo che ci sia:

```bash
docker images
```

*Cosa vedo:* un elenco con dentro `zoo-backend`. Ce l'ho fatta: ho la mia prima
immagine.

> 🔁 **Un piccolo esperimento che fa capire gli strati.** Rilancio adesso lo stesso
> `docker build -t zoo-backend .` una seconda volta. Stavolta è quasi istantaneo e
> accanto ai passi leggo `CACHED`: Docker ha riusato gli strati di prima, perché nulla
> è cambiato. È esattamente il discorso della pila di strati, visto dal vivo.

## Passo 2 — Avvio un container

Adesso "accendo" l'immagine:

```bash
docker run -d --name zoo -p 3000:3000 zoo-backend
```

Mi fermo un attimo sulle opzioni, perché le ritroverò spesso:
- `-d` fa girare il container **in background**, così mi restituisce subito il prompt.
- `--name zoo` dà un nome al container, per richiamarlo facilmente.
- `-p 3000:3000` **collega la porta 3000 del mio computer alla porta 3000 del
  container**: è questo che mi permette di raggiungere l'app da `localhost`.
- `zoo-backend` è l'immagine da cui parto.

*Cosa vedo:* una lunga stringa di lettere e numeri (l'identificativo del container).
Vuol dire che è partito.

Controllo che stia girando:

```bash
docker ps
```

*Cosa vedo:* una riga con il container `zoo`. Dopo una decina di secondi il suo stato
diventa `healthy`, grazie al controllo di salute che ho visto nel Dockerfile.

E ora il momento soddisfacente: interrogo l'app.

```bash
curl http://localhost:3000/health
```

*Cosa vedo:* `{"status":"ok",...}`. **L'app sta girando dentro il container.** Se
qualcosa non tornasse, il primo posto dove guardare sono i log:

```bash
docker logs zoo
```

*Cosa vedo:* i messaggi dello script di avvio (🔧 migrazioni, 🚀 avvio) e del server.

> 🏭 **Attenzione: `docker run` a mano si usa per IMPARARE/PROVARE, non in produzione.**
> Avviare i container uno per uno a mano va bene qui, per capire cosa succede. In
> produzione **non** si gestiscono così: si usa un **orchestratore** che se ne occupa
> al posto tuo — **Docker Compose** per stack piccoli (come faccio nei moduli 030/040),
> oppure **Kubernetes**/Docker Swarm su larga scala. Sono loro a gestire riavvii,
> aggiornamenti senza interruzioni, più copie dell'app (scalabilità) e reti. Il
> `docker run` diretto resta utile per test veloci e per capire le basi.

## Passo 3 — Fermo e faccio pulizia

Quando ho finito, spengo il container:

```bash
docker stop zoo
```

E lo rimuovo (un container fermo resta lì finché non lo cancello):

```bash
docker rm zoo
```

> ⚠️ **Una cosa importante sui dati.** In questo `docker run` "secco" non ho collegato
> nessun volume, quindi il database che era dentro il container se ne va con lui. Il
> `docker-compose.yml` dello zoo invece usa un **volume** (`zoo-data:/app/prisma`),
> che è come un cassetto esterno dove i dati **restano** anche se il container viene
> ricreato. È la differenza tra un container "usa e getta" e uno che conserva i dati.

## I comandi che ho usato (per riferimento)

```bash
docker build -t <nome> .            # costruisci l'immagine dalla ricetta (qui)
docker images                       # quali immagini ho
docker run -d --name <c> -p 3000:3000 <nome>   # avvia un container in background
docker ps                           # container accesi (con -a anche quelli spenti)
docker logs <c>                     # i messaggi di un container
docker stop <c>                     # spegni un container
docker rm <c>                       # rimuovi un container spento
docker rmi <nome>                   # rimuovi un'immagine
```

> Quel `docker compose up -d --build` che usavo nei moduli 030/040 ora non è più
> magia: fa **build + run** al posto mio, occupandosi anche di porte, volumi e
> variabili leggendo il file compose. La differenza è che ora **so cosa succede
> sotto**.

---

## 🔗 Collegamento con le slide «CI/CD e Docker»

Questo modulo è la pratica della parte "Docker" del deck *Introduzione a CI/CD e Docker*:

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| Perché containerizzare ("sul mio PC funziona") | Prima parte: il problema che Docker risolve. |
| Immagini vs container (ricetta/piatto) | Prima parte: immagine immutabile, container in esecuzione. |
| Build → Ship → Run | Prima e terza parte: `docker build` e `docker run`; lo "ship" è il modulo 060. |
| Anatomia del Dockerfile (`FROM`, `WORKDIR`, `COPY`, `RUN`, `EXPOSE`, `CMD`) | Seconda parte, sul Dockerfile reale dello zoo. |
| Multi-stage e immagini "slim" | Seconda parte, fase 2: porto avanti solo l'essenziale. |
| Best practice (`.dockerignore`, utente non-root, healthcheck) | Seconda parte. |

➡️ Adesso so costruire ed eseguire un'immagine sul mio computer. Nel prossimo modulo la
**spedisco** in un magazzino (registry), così potrà essere scaricata già pronta su
qualsiasi macchina → `060-IMMAGINE-SU-REGISTRY.md`.
