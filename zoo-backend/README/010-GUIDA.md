# # Zoo API - versione A #

# 🦁 Guida passo-passo — Zoo Backend in locale (senza Docker)

> 📍 **Sei qui: passo 1 di 4.** Nuovo/a al progetto? Parti da `../00-INIZIA-DA-QUI.md`.
> Dopo questa guida → `020-ARCHITETTURA.md` (capire l'architettura).

Questa guida ti porta da **zero** a un'API funzionante sul tuo computer, spiegando
**cosa fa ogni comando e perché**. Alla fine c'è la parte più importante per
lavorare in autonomia: **come ricreare/aggiornare Prisma quando aggiungi o
modifichi un modello**.

Stack: **Node.js + Express + SQLite + Prisma**, codice organizzato a **classi**.

---

## Cos'è questo progetto, in parole semplici

Costruiamo un **backend**: un programma che sta in ascolto e risponde a richieste.
In questo caso gestisce uno **zoo** con due "cose": gli **animali** e i **recinti**
(un recinto contiene molti animali).

Il backend espone una **API REST**: una serie di indirizzi (URL) che un programma
client (il browser, `curl`, Postman) può chiamare per leggere o modificare i dati.
Esempio: `GET http://localhost:3000/api/animals` restituisce la lista degli animali
in formato **JSON** (un testo strutturato).

Le operazioni tipiche si chiamano **CRUD**: Create (crea), Read (leggi), Update
(aggiorna), Delete (cancella). Le faremo sia sugli animali sia sui recinti.

---

## Glossario lampo

Leggi questi termini una volta: torneranno spesso.

- **Node.js** — il "motore" che esegue JavaScript fuori dal browser.
- **npm** — il gestore di pacchetti di Node: scarica le librerie e lancia gli
  "script" definiti in `package.json`.
- **Express** — la libreria che gestisce le richieste web (rotte, richiesta/risposta).
- **SQLite** — un database che vive in un singolo file: zero server da gestire.
- **Prisma** — l'**ORM**: una libreria che fa parlare il codice col database usando
  oggetti e metodi (`prisma.animal.findMany()`) invece di SQL scritto a mano.
- **ORM** — "Object-Relational Mapping": traduce tra oggetti del codice e tabelle del DB.
- **Migrazione** — un file che descrive come creare/modificare una tabella (il "Git"
  della struttura del database).
- **Seed** — script che riempie il database con dati di esempio.
- **Endpoint** — un singolo indirizzo dell'API (es. `GET /api/animals/1`).
- **JSON** — il formato di testo con cui l'API scambia i dati.
- **Middleware** — codice che intercetta la richiesta prima/dopo (es. per leggere
  il JSON del body o gestire gli errori).
- **ES Modules** — la sintassi moderna `import`/`export` (al posto di `require`).
- **Classe** — uno "stampo" che unisce dati e comportamenti: è il cuore di questa
  lezione (vedi `020-ARCHITETTURA.md` e `030-PIANO-SOLID.md`).

---

## Come è organizzato il codice (la bussola, in breve)

Non serve capirlo a fondo ora — è solo la mappa per non perderti mentre avvii il
progetto. Una richiesta attraversa il codice così, dall'esterno verso il database:

```
richiesta HTTP → route → controller → service → repository → database (SQLite)
                 (URL)   (HTTP)       (regole)   (query)
```

In una riga: ogni livello fa **una cosa sola** (la route dice *dove*, il controller
risponde in HTTP, il service decide *cosa è permesso*, il repository parla col DB).

> Il **perché** di questa struttura — e cosa toccare quando aggiungi una
> funzionalità — è spiegato per bene nel passo 2, `020-ARCHITETTURA.md`. Per ora
> tienila come bussola e prosegui con l'avvio.

---

## Parte 1 — Cosa ti serve installato (una volta sola)

### 1. Node.js (versione 20 o superiore)

Node è il "motore" che esegue JavaScript fuori dal browser. Express e Prisma
girano dentro Node.

Verifica se ce l'hai già:

```bash
node --version
npm --version
```

- Se vedi due numeri di versione (es. `v20.x` e `10.x`), sei a posto.
- Se ricevi "command not found", scarica Node 20 LTS da https://nodejs.org e reinstalla.

> `npm` è il **gestore di pacchetti** di Node: scarica le librerie (Express,
> Prisma...) e legge gli "script" definiti in `package.json`.

Non serve altro: SQLite **non** va installato a parte, è incluso in Prisma.

---

## Parte 2 — Preparare il progetto (5 comandi)

Apri il terminale **dentro la cartella `zoo-backend-local`**.

### Passo 1.1 — Crea il file di configurazione `.env`

```bash
cp .env.example .env
```

**Perché:** il file `.env` contiene le variabili d'ambiente (la posizione del
database, la porta). Lo teniamo separato dal codice così possiamo cambiarlo
senza toccare i file `.js`. Non finisce su Git perché può contenere segreti.

### Passo 1.2 — Installa le dipendenze

```bash
npm install
```

**Perché:** legge `package.json` e scarica nella cartella `node_modules/` tutte
le librerie elencate (Express, `@prisma/client`, la CLI `prisma`). Crea anche il
file `package-lock.json` che "fotografa" le versioni esatte: così sul pc di
un'altra persona verranno installate le **stesse** versioni.

> ⚠️ `node_modules/` può pesare centinaia di MB: NON va su Git (è già nel
> `.gitignore`). Si ricrea sempre con `npm install`.

### Passo 1.3 — Crea il database e le tabelle (prima migrazione)

```bash
npx prisma migrate dev --name init
```

**Cosa succede, in ordine:**

1. Prisma legge `prisma/schema.prisma` (la descrizione dei dati).
2. Genera un file SQL dentro `prisma/migrations/` (lo storico delle modifiche al DB).
3. Esegue quell'SQL → crea il file `prisma/dev.db` con le tabelle `Animal` ed `Enclosure`.
4. Rigenera automaticamente il **Prisma Client** (il codice con cui interroghi il DB).

**Perché si usano le "migrazioni":** una migrazione è un file che registra **una**
modifica alla struttura del database (creare una tabella, aggiungere una colonna…).
Sono il *"Git del database"*: come Git tiene lo storico del codice, le migrazioni
tengono lo storico della **struttura** dei dati, e si riapplicano sempre nello
stesso ordine.

Esempio concreto. Immagina questa sequenza nel tempo, un file per ogni passo dentro
`prisma/migrations/`:

1. `init` → crea le tabelle `Animal` ed `Enclosure`.
2. `aggiunto-peso` → aggiunge la colonna `weightKg` ad `Animal`.
3. `aggiunto-keeper` → crea la tabella `Keeper`.

Quando un'altra persona clona il progetto e lancia `prisma migrate`, Prisma
riapplica questi file **in quest'ordine** (1 → 2 → 3) e ottiene un database
identico al tuo, senza toccare nulla a mano. Se invece avessi modificato il
database "a mano", nessuno saprebbe replicare quei passaggi: ecco perché le
migrazioni sono importanti.

`--name init` è solo l'**etichetta leggibile** di questa prima migrazione: scrivi
ciò che descrive il cambiamento (es. la prossima volta `--name aggiunto-peso`).

> Dopo questo comando il database esiste con le tabelle, ma è **vuoto**: i dati
> di esempio li carichiamo noi nel passo successivo. (Ogni comando fa una cosa
> sola: questo crea le tabelle, il prossimo mette i dati.)

### Passo 1.4 — Popola con dati di esempio (seed)

```bash
npm run seed
```

**Perché:** riempie il database con recinti e animali di esempio, così puoi
subito provare le `GET` senza dover creare tutto a mano. Lo script è in
`prisma/seed.js`. Puoi rilanciarlo quando vuoi per ricaricare i dati: prima
svuota le tabelle e poi reinserisce, quindi il risultato è sempre lo stesso.

### Passo 1.5 — Avvia il server

```bash
npm run dev
```

**Perché:** `npm run dev` lancia `node --watch src/server.js`. Il flag `--watch`
riavvia il server da solo ogni volta che salvi un file: comodissimo mentre
sviluppi. (In "produzione" si userebbe `npm start`, senza auto-reload.)

Vedrai:

```
🦁 Zoo API in ascolto su http://localhost:3000
```

Lascia questo terminale aperto: è il server in esecuzione. Per fermarlo: `Ctrl + C`.

---

## Parte 3 — Provare che funziona

Apri un **secondo** terminale (il primo ha il server acceso) e prova:

```bash
# Il server è vivo?
curl http://localhost:3000/health

# Lista degli animali
curl http://localhost:3000/api/animals

# Lista dei recinti (con posti liberi calcolati)
curl http://localhost:3000/api/enclosures

# Crea un animale nel recinto 1
curl -X POST http://localhost:3000/api/animals \
  -H "Content-Type: application/json" \
  -d '{"name":"Simba","species":"Leone","age":4,"enclosureId":1}'
```

In alternativa puoi vedere/modificare i dati con una comoda interfaccia grafica:

```bash
npm run studio
```

Apre **Prisma Studio** nel browser (http://localhost:5555).

#### Come funziona `npm run studio` (e da dove arriva)

Non abbiamo installato nessun pacchetto chiamato "studio". Funziona così:

- `npm run studio` esegue lo script definito nel `package.json`:
  ```json
  "studio": "prisma studio"
  ```
  cioè è solo una scorciatoia per lanciare il comando `prisma studio`.
- **Prisma Studio non è una dipendenza a parte: è un comando incluso nella CLI di
  Prisma.** La CLI è il pacchetto `prisma`, che abbiamo installato tra le
  `devDependencies` (lo vedi nel `package.json`, insieme a `tsx`, `typescript`…).
  Lo stesso pacchetto fornisce anche `prisma migrate`, `prisma generate`, ecc.:
  stesso strumento, comandi diversi.
- Quando lanci il comando, la CLI **avvia un piccolo server web locale** e apre la
  GUI nel browser (di solito su `http://localhost:5555`). Per sapere quale database
  mostrare legge la variabile `DATABASE_URL` dal file `.env` (lo stesso DB che usa
  l'app). Quando chiudi il terminale o premi `Ctrl + C`, quel server si spegne.

> Da non confondere: **`prisma`** (CLI, in devDependencies) dà i comandi come
> `studio`; **`@prisma/client`** (in dependencies) è invece il codice che usi
> *dentro l'app* per fare le query.

---

## Parte 4 — ⭐ Aggiungere o modificare un MODELLO (il flusso da imparare)

Questa è la parte che userai di continuo. La regola d'oro:

> **Non si toccano mai le tabelle a mano. Si modifica `schema.prisma` e si crea
> una migrazione.** Così lo schema, il database e il codice restano allineati.

Il ciclo è sempre lo stesso, **3 mosse**:

```
1) Modifico  prisma/schema.prisma
2) npx prisma migrate dev --name <nome-modifica>     (aggiorna il DB + rigenera il Client)
3) Uso i nuovi campi/modelli nel codice
```

### Perché le migrazioni sono fondamentali (questo è il cuore della lezione)

Una **migrazione** è un file che registra **una** modifica alla struttura del
database (creare una tabella, aggiungere/togliere una colonna, una relazione…).
Ogni file vive in `prisma/migrations/`, ha un nome con data e descrizione, e
contiene l'SQL che Prisma esegue. È un concetto centrale nella programmazione
moderna, non un dettaglio di Prisma: lo ritrovi in Laravel, Django, Rails, ecc.

Capire *perché* esistono ti chiarisce tutto il resto:

1. **Riproducibilità.** Il database non è codice: non lo metti su Git "com'è". Le
   migrazioni invece **sì**. Chiunque clona il progetto e lancia `prisma migrate`
   ottiene **esattamente** la stessa struttura, sul proprio PC, in test e in
   produzione. Niente più "sul mio computer funziona".
2. **Lavoro in gruppo.** Se due persone modificano i dati, le loro migrazioni si
   accumulano in ordine cronologico. Ognuno, facendo `migrate`, applica quelle che
   gli mancano, **nello stesso ordine** — e tutti restano allineati.
3. **Storico (il "Git del database").** Apri `prisma/migrations/` e leggi la
   *storia* della struttura dati: cosa è cambiato, quando, in che sequenza. Come i
   commit per il codice.
4. **Deploy automatici.** In produzione non si tocca il DB a mano: la pipeline
   esegue `prisma migrate deploy`, che applica le migrazioni mancanti senza
   crearne di nuove. (In sviluppo usi `migrate dev`, che invece le crea.)

**Lo scenario "senza migrazioni" (da evitare):** apri il database e aggiungi una
colonna a mano. Funziona… solo sul tuo PC. Il collega che clona il progetto non
ha quella colonna, in produzione manca, e il codice va in errore. Le migrazioni
eliminano proprio questo caos.

**Due regole d'oro:**

- ❌ **Non modificare mai il database a mano.** Cambia `schema.prisma` e crea una
  migrazione. (Vale anche per chi usa una GUI come Prisma Studio: lì modifichi i
  *dati*, non la *struttura*.)
- ❌ **Non modificare una migrazione già applicata/condivisa.** È storia ormai
  scritta: se serve un cambiamento, crea una **nuova** migrazione. Modificarne una
  vecchia manda fuori sincrono i database di chi l'ha già applicata.

> 💡 `migrate dev` vs `migrate deploy`: **dev** (sviluppo) crea la migrazione dalle
> modifiche allo schema e la applica; **deploy** (produzione) si limita ad
> applicare le migrazioni già esistenti. Stesso storico, due momenti diversi.

Ora vediamo le 3 mosse in pratica, con tre esempi reali.

### Esempio A — Aggiungere un campo a un modello esistente

Diciamo che vogliamo aggiungere il **peso** agli animali.

**1.** Apri `prisma/schema.prisma` e aggiungi una riga al model `Animal`:

```prisma
model Animal {
  id          Int      @id @default(autoincrement())
  name        String
  species     String
  age         Int
  weightKg    Float?   // 👈 NUOVO campo (opzionale: il "?" evita problemi sui dati esistenti)
  // ...resto invariato...
}
```

> 💡 Se aggiungi un campo **obbligatorio** (senza `?`) a una tabella che ha già
> dei dati, Prisma ti chiederà un valore di default, altrimenti le righe vecchie
> resterebbero "incomplete". Per questo nei primi esperimenti conviene il `?`.

**2.** Crea la migrazione:

```bash
npx prisma migrate dev --name aggiunto-peso-animale
```

Prisma genera l'SQL (`ALTER TABLE ...`), lo applica al DB e **rigenera il Client**
da solo. Ora `weightKg` esiste davvero.

**3.** Ora il campo esiste nel database, ma il **codice** non lo conosce ancora:
dobbiamo insegnarglielo, livello per livello. Seguiamo il percorso di un dato
(model → repository → service). Fai le modifiche **una alla volta** e salva.

**3a) Il model — fai "entrare" il peso nell'oggetto Animal.**
In `src/models/Animal.js`, trova il costruttore:

```js
  constructor({ id = null, name, species, age, enclosureId = null }) {
    this.id = id;
    this.name = name;
    this.species = species;
    this.age = age;
    this.enclosureId = enclosureId;
  }
```

e **sostituiscilo** con (aggiungiamo `weightKg`):

```js
  constructor({ id = null, name, species, age, weightKg = null, enclosureId = null }) {
    this.id = id;
    this.name = name;
    this.species = species;
    this.age = age;
    this.weightKg = weightKg; // 👈 nuovo
    this.enclosureId = enclosureId;
  }
```

**3b) Il model — valida il peso (solo se presente).**
Sempre in `Animal.js`, dentro `validate()`, trova questa riga:

```js
    if (!Number.isInteger(this.age) || this.age < 0) {
      errors.push("Il campo 'age' deve essere un intero >= 0.");
    }
```

e **subito sotto** aggiungi:

```js
    // weightKg è opzionale: lo controlliamo solo se è stato fornito.
    if (this.weightKg != null && (typeof this.weightKg !== 'number' || this.weightKg <= 0)) {
      errors.push("Il campo 'weightKg', se presente, deve essere un numero > 0.");
    }
```

**3c) Il model — mostra il peso nelle risposte.**
Sempre in `Animal.js`, in `toJSON()`, trova:

```js
      age: this.age,
      enclosureId: this.enclosureId,
```

e **sostituisci** con:

```js
      age: this.age,
      weightKg: this.weightKg, // 👈 nuovo
      enclosureId: this.enclosureId,
```

**3d) Il model — leggi il peso dal database.**
Sempre in `Animal.js`, nel metodo statico `fromPrisma`, trova:

```js
      age: record.age,
      enclosureId: record.enclosureId,
```

e **sostituisci** con:

```js
      age: record.age,
      weightKg: record.weightKg, // 👈 nuovo
      enclosureId: record.enclosureId,
```

> Perché tutti questi 4 punti nel model? Perché il model è il "passaporto" del
> dato: il costruttore lo fa entrare, `validate()` lo controlla, `toJSON()` lo
> mostra, `fromPrisma()` lo rilegge dal DB. Se ne salti uno, il peso "sparisce"
> in quel punto del percorso.

**3e) Il repository — salva il peso nel database (CREATE).**
In `src/repositories/AnimalRepository.js`, nel metodo `create`, trova:

```js
      data: {
        name: data.name,
        species: data.species,
        age: data.age,
        enclosureId: data.enclosureId ?? null,
      },
```

e **sostituisci** con:

```js
      data: {
        name: data.name,
        species: data.species,
        age: data.age,
        weightKg: data.weightKg ?? null, // 👈 nuovo
        enclosureId: data.enclosureId ?? null,
      },
```

**3f) Il service — fa passare il peso anche negli UPDATE.**
In `src/services/AnimalService.js`, nel metodo `update`, trova:

```js
    return this.animalRepository.update(id, {
      name: merged.name,
      species: merged.species,
      age: merged.age,
      enclosureId: merged.enclosureId,
    });
```

e **sostituisci** con:

```js
    return this.animalRepository.update(id, {
      name: merged.name,
      species: merged.species,
      age: merged.age,
      weightKg: merged.weightKg, // 👈 nuovo
      enclosureId: merged.enclosureId,
    });
```

**3g) Prova che funziona.**
Salva tutto (il server si riavvia da solo) e nel secondo terminale:

```bash
# Creo un animale CON il peso
curl -X POST http://localhost:3000/api/animals \
  -H "Content-Type: application/json" \
  -d '{"name":"Pesopiuma","species":"Leone","age":4,"weightKg":190.5}'
```

Nella risposta JSON deve comparire `"weightKg":190.5`. Prova anche un valore
sbagliato per vedere la validazione del punto 3b:

```bash
curl -i -X POST http://localhost:3000/api/animals \
  -H "Content-Type: application/json" \
  -d '{"name":"X","species":"Leone","age":4,"weightKg":-3}'
```

Deve rispondere **400** con il messaggio che `weightKg` deve essere un numero > 0.

> 🔁 **Hai ripercorso tutto il flusso:** schema → migrazione → model → repository →
> service. È esattamente lo stesso giro che farai per qualunque campo nuovo.

### Esempio B — Aggiungere un modello nuovo (es. `Keeper`, il guardiano)

**1.** In `prisma/schema.prisma` aggiungi un nuovo blocco `model`:

```prisma
model Keeper {
  id        Int      @id @default(autoincrement())
  name      String
  shift     String   // es. "mattina", "notte"
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**2.** Migrazione:

```bash
npx prisma migrate dev --name aggiunto-keeper
```

**3.** Crea i file che seguono lo stesso schema degli altri (copiando come modello
quelli di `Animal`): `models/Keeper.js`, `repositories/KeeperRepository.js`,
`services/KeeperService.js`, `controllers/KeeperController.js`,
`routes/keeperRoutes.js`, e infine **collega la rotta** in `src/app.js`:

```js
import createKeeperRouter from './routes/keeperRoutes.js';
// ...dentro createApp()...
const keeperRepository = new KeeperRepository();
const keeperService = new KeeperService(keeperRepository);
const keeperController = new KeeperController(keeperService);
app.use('/api/keepers', createKeeperRouter(keeperController));
```

### Esempio C — Aggiungere una RELAZIONE (un guardiano cura molti animali)

**1.** In `schema.prisma` collega i due modelli (relazione 1-N):

```prisma
model Keeper {
  id      Int      @id @default(autoincrement())
  name    String
  animals Animal[]            // 👈 un guardiano cura molti animali
}

model Animal {
  // ...campi esistenti...
  keeperId Int?               // 👈 foreign key (opzionale)
  keeper   Keeper? @relation(fields: [keeperId], references: [id], onDelete: SetNull)
}
```

**2.** Migrazione:

```bash
npx prisma migrate dev --name relazione-keeper-animali
```

**3.** Nel repository puoi ora fare `include: { keeper: true }` per portarti dietro
il guardiano insieme all'animale.

---

## Parte 5 — Comandi Prisma di riferimento (cosa serve, quando)

| Comando | Quando usarlo | Cosa fa |
|---|---|---|
| `npx prisma migrate dev --name X` | **Ogni volta che cambi `schema.prisma`** | Crea+applica la migrazione e rigenera il Client. È il comando che userai di più. |
| `npx prisma generate` | Dopo aver clonato il progetto, o se il Client sembra "vecchio" | Rigenera SOLO il Prisma Client, senza toccare il DB. |
| `npx prisma migrate reset` | Quando vuoi ripartire da zero (DB sporco/confuso) | **Cancella** il DB e riapplica TUTTE le migrazioni. ⚠️ perdi i dati. Poi rilancia `npm run seed` per ripopolare. |
| `npx prisma studio` | Per ispezionare/modificare i dati a mano | Apre la GUI nel browser. |
| `npx prisma migrate status` | Per controllare se il DB è allineato alle migrazioni | Mostra quali migrazioni mancano. |

> **Regola pratica:** se dopo una modifica il codice dà errore tipo "Unknown field"
> o "Property does not exist", quasi sempre hai dimenticato il passo 2 (la
> migrazione) o un `npx prisma generate`.

---

## Parte 6 — Risoluzione problemi comuni

**"Cannot find module '@prisma/client'" o "did you mean to run prisma generate?"**
→ Esegui `npm install` e poi `npx prisma generate`.

**"Environment variable not found: DATABASE_URL"**
→ Manca il file `.env`. Esegui `cp .env.example .env`.

**La porta 3000 è occupata ("EADDRINUSE")**
→ Cambia `PORT` nel file `.env` (es. `PORT=3001`) e riavvia.

**Ho fatto pasticci col database e voglio ripartire pulito**
→ `npm run reset` (cancella tutto e riapplica le migrazioni), poi `npm run seed`
per ricaricare i dati di esempio.

**Le modifiche allo schema non si vedono nel codice**
→ Hai saltato la migrazione: `npx prisma migrate dev --name <descrizione>`.

---

## Parte 7 — Come è organizzato il codice (ripasso)

Una richiesta attraversa questi livelli (ognuno è una classe):

```
HTTP → Routes → Controller → Service → Repository → Database (SQLite via Prisma)
                  (HTTP)      (regole)   (query)
```

- `src/models/` → classi di dominio: **dati + comportamenti** (`validate()`, `isAdult()`...).
- `src/repositories/` → unico punto che parla con Prisma/DB.
- `src/services/` → regole di business e validazioni.
- `src/controllers/` → leggono la richiesta e rispondono in JSON.
- `src/routes/` → collegano gli URL ai controller.
- `src/app.js` → "composition root": monta tutti i pezzi insieme.
- `src/server.js` → avvia il server sulla porta scelta.

Ogni file è commentato: apritelo e leggi i commenti, sono parte della lezione.

---

## Riassunto: i comandi minimi per partire

```bash
cp .env.example .env                       # 1. config
npm install                                # 2. dipendenze
npx prisma migrate dev --name init         # 3. crea DB + tabelle (DB vuoto)
npm run seed                               # 4. dati di esempio
npm run dev                                # 5. avvia il server
```

Ogni comando fa **una cosa sola**: prima capisci bene i singoli passaggi, poi
vedrai come automatizzarli (esercizio qui sotto).

---

## 🎓 Esercizio avanzato — Automatic seeding di Prisma

Finora il seed lo lanci sempre a mano (`npm run seed`). Prisma però può eseguirlo
**da solo** ogni volta che (ri)crea il database. Proviamo ad attivarlo.

**Obiettivo:** far sì che `npx prisma migrate dev` e `npm run reset` popolino il
database automaticamente, senza dover lanciare `npm run seed` come passo separato.

**Cosa fare:**

1. Apri `package.json` e aggiungi questo blocco al primo livello (es. subito
   prima di `"dependencies"`):

   ```json
   "prisma": {
     "seed": "node prisma/seed.js"
   },
   ```

2. Riparti da zero per vedere l'effetto:

   ```bash
   npm run reset
   ```

   Questa volta, dopo aver riapplicato le migrazioni, vedrai comparire
   `Running seed command...` e i dati verranno inseriti **automaticamente**.

**Domande per ragionarci su:**

- `migrate dev` lancia il seed a *ogni* esecuzione o solo in certi casi?
  (Suggerimento: prova a rilanciare `migrate dev` senza cambiare nulla.)
- In quali momenti ha senso ripopolare il DB in automatico? E quando invece
  potrebbe darti fastidio (es. cancellandoti dati su cui stavi lavorando)?

**La risposta:** Prisma esegue il seed automatico **solo quando il database viene
creato o azzerato** — cioè alla prima migrazione e dopo `migrate reset` — non a
ogni `migrate dev`. È comodo per ripartire sempre da uno stato pulito e popolato,
ma proprio per questo va usato con consapevolezza: dopo un `reset` i tuoi dati di
prova spariscono e vengono sostituiti da quelli del seed.

> Per tornare al comportamento manuale, basta rimuovere di nuovo il blocco
> `"prisma": { "seed": ... }` dal `package.json`.

Buon lavoro! 🦁
