# 🧠 Architettura — Perché il codice è organizzato così

> 📍 **Sei qui: passo 2 di 4.** Prima di questo dovresti aver avviato il progetto
> con `010-GUIDA.md` (passo 1). Dopo questo → `030-PIANO-SOLID.md` (far crescere
> il progetto e imparare SOLID). Panoramica: `../00-INIZIA-DA-QUI.md`.

Questo documento spiega **il PERCHÉ** dell'architettura: a cosa serve ogni livello,
perché esistono le *route*, i *controller*, i *service*, i *repository* e i *model*,
e cosa toccare (e per quale motivo) quando aggiungi una funzionalità.

> Cerchi i comandi per avviare il progetto? Sono nella `010-GUIDA.md`. Qui
> ragioniamo sull'organizzazione del codice. Prenditela con calma: questo è il
> documento che, una volta capito, ti fa sentire "a casa" nel progetto.

---

## 1. L'idea di fondo: ogni file fa UNA cosa sola

Potremmo scrivere tutta l'API in **un unico file**. Funzionerebbe… finché il
progetto è piccolo. Poi diventa uno "spaghetti": gestione HTTP, regole e query al
database tutte mischiate. Risultato: difficile da leggere, impossibile da testare,
e ogni modifica rischia di rompere qualcosa di scollegato.

La soluzione è dividere il lavoro in **livelli**, e dare a ciascuno **una sola
responsabilità**.

### L'analogia del ristorante 🍝

Immagina un ristorante. Tu (il cliente) non entri in cucina a cucinarti il piatto:
ci sono ruoli diversi, e ognuno fa il suo.

| Nel ristorante | Nel nostro codice | Compito |
|---|---|---|
| Il **menù** | **Route** | Dice cosa puoi ordinare e a chi si rivolge la richiesta |
| Il **cameriere** | **Controller** | Prende l'ordine, lo porta in cucina, ti serve il piatto |
| Lo **chef** | **Service** | Conosce le ricette e le regole ("questo piatto è finito") |
| Il **magazziniere** | **Repository** | È l'unico che entra in dispensa a prendere gli ingredienti |
| La **dispensa** | **Database** | Dove sono conservati i dati |
| La **ricetta scritta** | **Model** | Descrive un piatto: ingredienti (dati) + come si prepara (comportamenti) |

Il cameriere non cucina, lo chef non va in dispensa, il magazziniere non parla coi
clienti. **Ognuno fa il suo, e il ristorante funziona.** Se domani cambi fornitore
(database), lo sa solo il magazziniere: il cameriere e lo chef non se ne accorgono.

### Il flusso, in fila indiana

```
 Cliente (browser, curl, Postman)
        │  HTTP
        ▼
 ┌─────────────┐
 │   ROUTES    │  "Quale URL? Chi se ne occupa?"        → src/routes/
 └─────────────┘
        ▼
 ┌─────────────┐
 │ CONTROLLER  │  "Leggo la richiesta, preparo la       → src/controllers/
 │             │   risposta HTTP." (niente regole)
 └─────────────┘
        ▼
 ┌─────────────┐
 │  SERVICE    │  "Applico le REGOLE: esiste?           → src/services/
 │             │   è pieno? i dati sono validi?"
 └─────────────┘
        ▼
 ┌─────────────┐
 │ REPOSITORY  │  "Parlo io col database (Prisma).      → src/repositories/
 │             │   Nessun altro lo fa."
 └─────────────┘
        ▼
 ┌─────────────┐
 │  DATABASE   │  SQLite (via Prisma)
 └─────────────┘

   (Lungo tutto il percorso si usano i MODEL: classi che    → src/models/
    rappresentano Animale e Recinto con dati + comportamenti.)
```

La regola pratica: **ogni livello parla solo con quello immediatamente sotto.** Il
controller non tocca mai il database; il repository non sa nulla di HTTP.

---

## 2. Seguiamo una richiesta vera, passo per passo

Niente chiarisce l'architettura come vedere **un dato che viaggia**. Seguiamo cosa
succede quando qualcuno chiede il dettaglio dell'animale numero 1:

```
GET http://localhost:3000/api/animals/1
```

1. **Route** (`src/routes/animalRoutes.js`)
   Express guarda metodo + URL: `GET /:id`. Sa che questa richiesta la gestisce
   `animalController.getById`. La passa lì.

2. **Controller** (`src/controllers/AnimalController.js`)
   Legge l'id dall'URL: `req.params.id` (è la stringa `"1"`, la converte in numero
   `1`). Poi chiama `animalService.getById(1)`. **Non sa** come si cerca un animale:
   lo chiede al service.
   ```js
   getById = async (req, res) => {
     const id = Number(req.params.id);
     const animal = await this.animalService.getById(id);
     res.status(200).json(animal); // traduce il risultato in risposta HTTP
   };
   ```

3. **Service** (`src/services/AnimalService.js`)
   Applica le regole. Qui la regola è: "se non esiste, è un errore 404".
   ```js
   async getById(id) {
     const animal = await this.animalRepository.findById(id);
     if (!animal) throw new NotFoundError(`Animale con id ${id} non trovato.`);
     return animal;
   }
   ```
   **Non sa** scrivere SQL: per leggere dal DB chiede al repository.

4. **Repository** (`src/repositories/AnimalRepository.js`)
   È l'unico che parla con Prisma (il database). Fa la query e restituisce un
   oggetto `Animal` (un Model), non una riga grezza.
   ```js
   async findById(id) {
     const row = await prisma.animal.findUnique({ where: { id }, include: { enclosure: true } });
     return Animal.fromPrisma(row);
   }
   ```

5. **Database** → Prisma esegue l'SQL su SQLite e restituisce la riga.

6. **Ritorno indietro**: repository → service → controller. Il controller fa
   `res.status(200).json(animal)`. Quando trasforma l'oggetto in JSON, scatta il
   metodo `toJSON()` del **Model**, che decide la "forma" pubblica (aggiunge anche
   il campo calcolato `isAdult`).

7. Il cliente riceve:
   ```json
   { "id": 1, "name": "Leo", "species": "Leone", "age": 5, "enclosureId": 1, "isAdult": true }
   ```

Hai visto? Ogni livello ha toccato **solo la sua parte**. Se domani cambia il modo
di leggere dal DB, cambi solo il punto 4. Se cambia la regola del 404, solo il
punto 3. È questo il vantaggio.

---

## 3. A cosa serve ogni livello (e cosa NON deve fare)

### 🛣️ Routes — `src/routes/`
**Cosa fa:** associa metodo HTTP + percorso a una funzione del controller.
`GET /api/animals/:id` → `animalController.getById`.

**Cosa NON fa:** nessuna logica, nessuna query. È solo una "mappa".

**Perché esiste:** dà all'API un **indirizzo pubblico stabile**. Guardando il file
delle route capisci in 10 secondi *cosa espone* l'API. E puoi cambiare un URL (es.
da `/api/animals` a `/api/v2/animals`) **senza toccare** il resto.

### 🎮 Controller — `src/controllers/`
**Cosa fa:** legge la richiesta (`req.params`, `req.body`), chiama il service,
traduce il risultato in risposta HTTP (status + JSON).

**Cosa NON fa:** non contiene regole di business e non parla col database.

**Perché esiste:** è il **traduttore tra il mondo HTTP e la logica**. È l'unico che
sa cosa sia un `201 Created` o un `req.body`. Così la logica (il service) resta
pulita e riutilizzabile anche fuori da un'API (es. da uno script).

### 🧩 Service — `src/services/`
**Cosa fa:** contiene le **regole**. Esempi reali: "l'animale esiste? altrimenti
404", "il recinto è pieno? allora 409", "i dati sono validi?".

**Cosa NON fa:** non sa nulla di HTTP (niente `req`/`res`) e non scrive SQL.

**Perché esiste:** è il **cervello** dell'app. Le regole vivono qui, in un solo
posto: se "un recinto pieno non accetta animali" un giorno cambia, lo modifichi
**una volta sola** e vale ovunque.

### 🗄️ Repository — `src/repositories/`
**Cosa fa:** è l'**unico** punto che parla con Prisma/database (`findMany`,
`create`, `delete`…).

**Cosa NON fa:** non contiene regole di business.

**Perché esiste:** isola il database dal resto. Se domani passi da SQLite a
PostgreSQL, o cambi ORM, **modifichi solo questa cartella**. Inoltre rende il
service **testabile**: in un test gli passi un repository "finto" (vedi sezione 5).

### 🦁 Model — `src/models/`
**Cosa fa:** le classi `Animal` ed `Enclosure` uniscono **dati + comportamenti**
(`validate()`, `isAdult()`, `isFull()`, `toJSON()`).

**Perché esiste:** una riga grezza del database è solo "dati morti". Una classe ci
mette accanto le **regole che riguardano quel dato** (è il cuore della
programmazione a oggetti) e decide come l'oggetto si mostra all'esterno (`toJSON`).
Esempio: `isAdult()` non è una colonna del DB, è un comportamento calcolato che
vive sul Model.

### 🔌 Gli altri file di supporto
- `src/app.js` → **composition root**: monta insieme tutti i pezzi (sezione 4).
- `src/server.js` → avvia il server sulla porta scelta.
- `src/middleware/` → `asyncHandler` (cattura gli errori delle funzioni async) e
  `errorHandler` (risposte di errore coerenti, in un solo posto).
- `src/errors/AppError.js` → errori che conoscono già il proprio status HTTP
  (404, 400, 409): così il service lancia `NotFoundError` e il resto "sa" che è 404.
- `src/config/database.js` → una sola istanza condivisa di PrismaClient (se ne
  creassimo una per file, esauriremmo le connessioni al DB).

---

## 4. Il punto che confonde di più: `app.js` e la Dependency Injection

In `src/app.js` si fa il **collegamento** di tutti i pezzi. Per ogni risorsa,
costruiamo la catena **dall'interno verso l'esterno**:

```js
// 1) Costruisco le dipendenze: repository → service → controller
const animalRepository = new AnimalRepository();
const animalService    = new AnimalService(animalRepository, enclosureRepository);
const animalController  = new AnimalController(animalService);

// 2) Creo il router passandogli il controller già pronto
const animalRouter = createAnimalRouter(animalController);

// 3) APPENDO il router all'app sotto un prefisso di URL
app.use('/api/animals', animalRouter);
```

### Cos'è la "Dependency Injection" (spiegata semplice)

Nota che il service **non si crea da solo** il repository: lo **riceve** nel
costruttore (`new AnimalService(animalRepository, ...)`). Questo si chiama
*Dependency Injection* (iniezione delle dipendenze).

Analogia: invece di costringere lo chef a coltivarsi le verdure, gliele
**consegni** già pronte. Vantaggi enormi:
- **Testabilità:** in un test puoi consegnare al service un repository **finto**
  (che non tocca il database) e verificare solo le regole.
- **Sostituibilità:** cambi l'ingrediente (l'implementazione) senza cambiare lo
  chef (la logica).

> Vedremo questo principio "in grande" nel `030-PIANO-SOLID.md`: è la **D** di SOLID.

### Altre due cose da sapere su `app.js`

**Perché il prefisso `/api/animals`?** Le route dentro `animalRoutes.js` sono
relative (`/`, `/:id`…). Montandole sotto `/api/animals`, l'URL finale diventa
`/api/animals/:id`. Cambiando solo il prefisso sposti l'intera risorsa.

**Attenzione all'ordine:** i middleware di errore (`notFoundHandler`,
`errorHandler`) vanno montati **per ultimi**, dopo tutte le route. Express esegue i
middleware nell'ordine in cui li scrivi: se mettessi il 404 prima delle route,
intercetterebbe tutto e nessuna route risponderebbe.

---

## 5. ⭐ Voglio aggiungere un endpoint: cosa tocco e PERCHÉ

### Caso 1 — Un nuovo endpoint su una risorsa che esiste già
Esempio: `GET /api/animals/adults` (solo gli animali adulti).

| Tocchi | Perché |
|---|---|
| `routes/animalRoutes.js` | Per **dichiarare il nuovo URL** e collegarlo a un metodo del controller. |
| `controllers/AnimalController.js` | Per il metodo che riceve la richiesta e risponde. |
| `services/AnimalService.js` | Per la **regola** ("adulto = età ≥ 2") — qui, non nel controller. |
| `repositories/AnimalRepository.js` | Solo se serve una **query nuova** (es. filtrare per età). |

Si parte dall'URL (route) e si scende: ogni livello aggiunge la sua parte. Se la
regola si può esprimere con dati già disponibili, il repository non lo tocchi.

### Caso 2 — Una risorsa completamente nuova
Esempio: i **guardiani** (`Keeper`). Qui crei l'intera "colonna":

1. **`prisma/schema.prisma`** → definisci il `model Keeper`.
2. **migrazione** → `npx prisma migrate dev --name aggiunto-keeper`.
3. **`models/Keeper.js`** → la classe di dominio (dati + validazione).
4. **`repositories/KeeperRepository.js`** → le query.
5. **`services/KeeperService.js`** → le regole.
6. **`controllers/KeeperController.js`** → la traduzione HTTP.
7. **`routes/keeperRoutes.js`** → gli URL `/api/keepers`.
8. **`app.js`** → **registri** le rotte e colleghi le dipendenze.

Sembrano tanti file, ma ognuno è piccolo e fa una cosa sola: è proprio questo che
ti permette di lavorare senza rompere il resto.

> 💡 **Perché la route da sola non basta?** Aggiungere il file in `routes/` non fa
> nulla finché non lo **registri** in `app.js` con `app.use(...)`. La route è la
> "mappa", ma è `app.js` che la collega all'applicazione.

---

## 6. FAQ — le domande che vengono sempre

**"Perché non metto la query direttamente nel controller? Sarebbe più corto."**
All'inizio sì. Ma appena due endpoint hanno bisogno della stessa query (o regola),
ti ritrovi a copiarla. Coi livelli la scrivi una volta e la riusi; e quando c'è un
bug, sai subito dove guardare.

**"Perché la regola sta nel service e non nel controller?"**
Perché il controller può cambiare (es. da REST a GraphQL) senza riscrivere le
regole. Le regole sono il valore dell'app: vivono al sicuro nel service.

**"Ho aggiunto la route ma l'endpoint dà 404. Perché?"**
Quasi sempre hai dimenticato di registrarla in `app.js`, oppure l'hai messa **dopo**
il `notFoundHandler`.

**"Devo per forza creare tutti e 5 i file per ogni cosa?"**
No: per un endpoint su una risorsa esistente ne tocchi 1–3 (Caso 1). I 5 livelli
completi servono solo quando introduci una **risorsa nuova**.

**"Tutti questi livelli per un progetto così piccolo non sono troppi?"**
Per lo zoo, in effetti, "basterebbe meno". Ma stiamo imparando lo **schema** che
useremo su progetti veri, dove questa struttura ti salva. Imparalo qui, dove è
semplice vederlo tutto insieme.

---

## 7. In una frase

> Le route dicono **dove**, i controller **come rispondere in HTTP**, i service
> **cosa è permesso**, i repository **come si parla col database**, i model **cosa
> sono i dati e come si comportano**. Separarli costa qualche file in più oggi, ma
> ti fa risparmiare ore quando il progetto cresce.

Pronto a far crescere il progetto e imparare i principi SOLID? → `030-PIANO-SOLID.md`.
