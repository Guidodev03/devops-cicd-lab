# 🔵 Passo 4 — Da JavaScript a TypeScript

> 📍 **Sei qui: passo 4 di 4** (l'ultimo del percorso). Prerequisiti: `010-GUIDA.md`,
> `020-ARCHITETTURA.md` e `030-PIANO-SOLID.md`. Questo è il passaggio da fare **prima**
> di confrontarsi con un framework tipizzato come Laravel: portiamo il progetto a
> TypeScript senza cambiarne l'architettura, aggiungiamo solo i **tipi**. Così
> classi e SOLID si esprimono con i costrutti veri del linguaggio. Panoramica:
> `../00-INIZIA-DA-QUI.md`.

## Perché farlo (e cosa NON cambia)

TypeScript è JavaScript **con i tipi**: dichiariamo che `age` è un numero, che
`findById` restituisce un `Animal` o `null`, e così via. In cambio otteniamo:

- **errori scoperti subito**, mentre scriviamo, invece che a runtime;
- **autocompletamento** preciso nell'editor (anche sulle query di Prisma);
- **contratti veri**: le `interface` di TypeScript sostituiscono i "trucchi" che
  abbiamo usato in JS per la I e la D di SOLID (classi-base che lanciano errori).

Cosa **non** cambia: i livelli (model → repository → service → controller), la
logica, lo schema Prisma e il database. Convertiamo i file, non l'architettura.

---

## Parte 1 — Le parole che useremo

- **tipo** = l'"etichetta" che dice di che natura è un dato: `string`, `number`,
  `boolean`, `Animal`, `number | null` (numero **oppure** null), `string[]`
  (array di stringhe), `void` (non restituisce nulla).
- **annotazione di tipo** = scrivere il tipo dopo i due punti: `age: number`.
- **interface** = un contratto: descrive *quali metodi/proprietà* deve avere una
  cosa, senza dire come sono fatti dentro.
- **type-check / compilazione** = il controllo che TypeScript fa sui tipi. Se non
  torna, te lo dice prima di eseguire.

---

## Parte 2 — Setup (una volta sola)

### 1.1 — Installa gli strumenti TypeScript
Sono tutte dipendenze di **sviluppo** (servono a noi che programmiamo, non al
codice in esecuzione):

```bash
npm install -D typescript tsx @types/node @types/express
```

- `typescript` → il compilatore/type-checker (`tsc`).
- `tsx` → esegue file `.ts` **direttamente**, senza un passo di build: comodo in
  sviluppo (e con `--watch` ricarica da solo).
- `@types/node`, `@types/express` → i tipi per Node ed Express (queste librerie
  sono scritte in JS, i "types" li aggiungono a parte).

### 1.2 — Crea il file `tsconfig.json`
È la configurazione di TypeScript. Crea **`tsconfig.json`** nella cartella del
progetto e incolla:

Il `tsconfig.json` accetta i commenti `//` (è un JSON "rilassato"), quindi li
mettiamo direttamente nel file:

```jsonc
{
  "compilerOptions": {
    // Versione di JavaScript "moderna" verso cui tradurre: ES2022 va benissimo con Node 20.
    "target": "ES2022",
    // Diciamo a TS che usiamo i moduli ESM di Node: gli stessi import/export di adesso.
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    // LA modalità severa: è il motivo per cui usiamo TS. Tienila accesa.
    "strict": true,
    // Rende fluida l'importazione di librerie scritte "alla vecchia maniera".
    "esModuleInterop": true,
    // Non type-checkare l'interno delle librerie esterne: build più veloci.
    "skipLibCheck": true,
    // Evita bug subdoli tra maiuscole/minuscole nei nomi file (Windows vs Mac/Linux).
    "forceConsistentCasingInFileNames": true,
    // Permette di importare file .json come fossero moduli.
    "resolveJsonModule": true,
    // TS NON genera file .js: a eseguire ci pensa tsx. Noi usiamo tsc solo per controllare.
    "noEmit": true
  },
  // Quali cartelle deve controllare TypeScript.
  "include": ["src", "prisma"]
}
```

Cosa significano le opzioni chiave:

- `"module"/"moduleResolution": "NodeNext"` → diciamo a TS che usiamo i moduli ESM
  di Node (gli stessi `import/export` di adesso).
- `"strict": true` → la modalità severa: è proprio quella che ci fa scoprire gli
  errori. Teniamola accesa, è il motivo per cui usiamo TS.
- `"noEmit": true` → TS **non** genera file `.js`: a eseguire ci pensa `tsx`. Noi
  usiamo `tsc` solo per *controllare* i tipi. (Niente cartella `dist/` da gestire:
  più semplice per imparare.)

### 1.3 — Aggiorna gli script in `package.json`
Sostituisci la sezione `"scripts"` con questa (cambiano le estensioni in `.ts` e
usiamo `tsx`):

```json
  "scripts": {
    "//start": "Avvia il server in produzione: tsx esegue direttamente il .ts, senza build.",
    "start": "tsx src/server.ts",
    "//dev": "Sviluppo: 'tsx watch' riavvia da solo a ogni salvataggio (come faceva node --watch).",
    "dev": "tsx watch src/server.ts",
    "//typecheck": "Controlla TUTTI i tipi senza eseguire e senza generare file ('--noEmit'). Da lanciare spesso: punta a zero errori.",
    "typecheck": "tsc --noEmit",
    "//migrate": "Invariato: crea/applica una migrazione quando cambi schema.prisma.",
    "migrate": "prisma migrate dev",
    "//generate": "Invariato: rigenera il Prisma Client (e con esso i suoi tipi TypeScript).",
    "generate": "prisma generate",
    "//studio": "Invariato: apre la GUI del database nel browser.",
    "studio": "prisma studio",
    "//seed": "Popola il DB con dati di esempio. Ora il file è .ts, quindi lo eseguiamo con tsx.",
    "seed": "tsx prisma/seed.ts",
    "//reset": "Invariato: azzera il DB e riapplica le migrazioni (poi lancia 'npm run seed').",
    "reset": "prisma migrate reset"
  },
```

> Le righe che iniziano con `//` sono "commenti": npm le ignora perché non
> corrispondono a comandi reali. È lo stesso trucco già usato nel `package.json`
> originale. In sintesi: cosa cambia rispetto alla versione JavaScript? Solo i tre
> script che eseguono il codice dell'app — `start`, `dev` e `seed` — che ora puntano a
> file `.ts` e usano **`tsx`** invece di `node`; in più arriva il nuovo
> **`typecheck`**. I comandi `prisma ...` restano identici.

Nuovo script importante: **`npm run typecheck`** controlla tutti i tipi senza
eseguire. Lanciarlo spesso è una buona abitudine.

### 1.4 — Una regola che sorprende: gli import restano con `.js`
In Node + ESM gli `import` devono indicare l'estensione del file. La cosa
controintuitiva: **anche se il file ora è `.ts`, nell'import si continua a scrivere
`.js`**. Esempio:

```ts
import Animal from '../models/Animal.js'; // il file è Animal.TS, ma qui resta .js
```

Sembra strano, ma è il comportamento corretto (TypeScript risolve da solo `.js`
verso il `.ts`). **Buona notizia:** gli import hanno già il `.js`, quindi non
dobbiamo cambiarli. Ci limiteremo a rinominare i file.

---

## Parte 3 — Rinominare i file da `.js` a `.ts`

Da terminale, nella cartella del progetto:

```bash
# rinomina tutti i .js dentro src/ in .ts
find src -name '*.js' -exec sh -c 'mv "$0" "${0%.js}.ts"' {} \;
# rinomina anche il seed
mv prisma/seed.js prisma/seed.ts
```

Da ora gli errori rossi nell'editor sono **normali**: TypeScript ci sta dicendo
dove mancano i tipi. Li sistemiamo nella Parte 4.

---

## Parte 4 — Aggiungere i tipi, file per file

Il lavoro è sempre lo stesso: **annotare** parametri, proprietà e valori di
ritorno. Vediamo i file più rappresentativi per intero; gli altri seguono lo
stesso schema (li elenco nella checklist alla fine).

> ℹ️ **Gli esempi qui sotto includono già il campo `weightKg`** aggiunto
> nell'esercizio della `010-GUIDA.md` e i file creati negli step SOLID
> (`AuditLogger`, `Diet`, `Notifier`). Se nel tuo progetto qualche pezzo manca
> perché non hai fatto quell'esercizio, salta semplicemente le righe relative.

### 3.1 — `src/errors/AppError.ts`
In `strict`, le proprietà di una classe vanno **dichiarate**. Ecco la versione
tipizzata:

```ts
export class AppError extends Error {
  // In modalità strict le proprietà vanno DICHIARATE (con il loro tipo) prima di
  // usarle: è la differenza più visibile rispetto a JavaScript. Da qui in poi TS
  // sa che statusCode è un numero e ce lo verifica ovunque.
  statusCode: number;
  isOperational: boolean;

  // I parametri sono tipizzati: message è una stringa, statusCode un numero
  // (con valore di default 500 se non passato).
  constructor(message: string, statusCode = 500) {
    super(message);                     // inizializza la classe Error col messaggio
    this.name = this.constructor.name;  // es. "NotFoundError" invece di "Error"
    this.statusCode = statusCode;
    this.isOperational = true;          // errore "previsto", non un bug del codice
    Error.captureStackTrace(this, this.constructor);
  }
}

// Le sottoclassi non cambiano rispetto a JS: ereditano statusCode/isOperational
// e fissano solo il proprio codice HTTP. (Ecco di nuovo l'ereditarietà al lavoro.)
export class NotFoundError extends AppError {
  constructor(message = 'Risorsa non trovata') { super(message, 404); }
}
export class ValidationError extends AppError {
  constructor(message = 'Dati non validi') { super(message, 400); }
}
export class ConflictError extends AppError {
  constructor(message = 'Conflitto con lo stato attuale della risorsa') { super(message, 409); }
}
```

### 3.2 — `src/models/Animal.ts`
Definiamo un **tipo per i dati in ingresso** e annotiamo proprietà e metodi. Nota
il regalo di Prisma: importiamo il tipo della riga del DB (`PrismaAnimal`) già
pronto, invece di descriverlo a mano.

```ts
// 'import type' importa SOLO il tipo (sparisce a runtime): qui prendiamo da
// Prisma il tipo della riga del DB, così non dobbiamo descriverlo a mano.
import type { Animal as PrismaAnimal } from '@prisma/client';

// Un'INTERFACCIA descrive la "forma" dei dati in ingresso (body HTTP o riga DB).
// Il "?" rende un campo opzionale; "number | null" significa "numero oppure null".
export interface AnimalInput {
  id?: number | null;
  name: string;
  species: string;
  age: number;
  weightKg?: number | null;   // campo aggiunto nell'esercizio della GUIDA (opzionale)
  enclosureId?: number | null;
}

export default class Animal {
  // In strict ogni proprietà va DICHIARATA con il suo tipo. Nota: qui i campi NON
  // sono opzionali (niente "?"): dopo il costruttore un Animal ha sempre questi valori.
  id: number | null;
  name: string;
  species: string;
  age: number;
  weightKg: number | null;
  enclosureId: number | null;

  // Annotiamo il parametro con l'interfaccia: TS controlla che gli passino i campi giusti.
  constructor({ id = null, name, species, age, weightKg = null, enclosureId = null }: AnimalInput) {
    this.id = id;
    this.name = name;
    this.species = species;
    this.age = age;
    this.weightKg = weightKg;
    this.enclosureId = enclosureId;
  }

  // ": string[]" dichiara che il metodo restituisce un array di stringhe (gli errori).
  validate(): string[] {
    const errors: string[] = [];
    if (!this.name || typeof this.name !== 'string') {
      errors.push("Il campo 'name' e' obbligatorio e deve essere una stringa.");
    }
    if (!this.species || typeof this.species !== 'string') {
      errors.push("Il campo 'species' e' obbligatorio e deve essere una stringa.");
    }
    if (!Number.isInteger(this.age) || this.age < 0) {
      errors.push("Il campo 'age' deve essere un intero >= 0.");
    }
    // weightKg è opzionale: lo controlliamo solo se è stato fornito.
    if (this.weightKg != null && (typeof this.weightKg !== 'number' || this.weightKg <= 0)) {
      errors.push("Il campo 'weightKg', se presente, deve essere un numero > 0.");
    }
    return errors;
  }

  // ": boolean" = restituisce vero/falso.
  isAdult(): boolean {
    return this.age >= 2;
  }

  // toJSON decide la "forma pubblica" dell'animale (la chiama res.json automaticamente).
  // Non annotiamo il tipo di ritorno: lo lasciamo dedurre a TS dall'oggetto restituito.
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      species: this.species,
      age: this.age,
      weightKg: this.weightKg,
      enclosureId: this.enclosureId,
      isAdult: this.isAdult(),
    };
  }

  // Metodo STATICO (si chiama su Animal, non su un'istanza): trasforma una riga
  // del DB nell'oggetto di dominio. Riceve un PrismaAnimal o null, e
  // restituisce un Animal o null (è quello che dice "Animal | null").
  static fromPrisma(record: PrismaAnimal | null): Animal | null {
    if (!record) return null;
    return new Animal({
      id: record.id,
      name: record.name,
      species: record.species,
      age: record.age,
      weightKg: record.weightKg,   // Prisma sa già che è "number | null": zero lavoro per noi
      enclosureId: record.enclosureId,
    });
  }
}
```

> Nota: dopo aver aggiunto `weightKg` allo `schema.prisma` e lanciato la
> migrazione, il tipo `PrismaAnimal` **contiene già** `weightKg: number | null`.
> Per questo `record.weightKg` qui sopra è tipizzato senza che dobbiamo fare nulla:
> è uno dei regali di Prisma + TypeScript.

### 3.3 — `src/repositories/AnimalRepository.ts`
Annotiamo i **valori di ritorno** (`Promise<Animal[]>`, `Promise<Animal | null>`).
Qui si vede il vantaggio: l'editor saprà sempre cosa restituisce ogni metodo.

```ts
import prisma from '../config/database.js';
import Animal from '../models/Animal.js';

export default class AnimalRepository {
  // "Promise<Animal[]>" = una promessa che, risolta, dà un array di Animal.
  // Annotare i ritorni è il regalo più grande: l'editor sa SEMPRE cosa torna ogni metodo.
  async findAll(): Promise<Animal[]> {
    const rows = await prisma.animal.findMany({
      include: { enclosure: true },
      orderBy: { id: 'asc' },
    });
    // fromPrisma può restituire null SOLO se la riga è null: qui le righe esistono,
    // quindi con "!" (non-null assertion) diciamo a TS "fidati, qui è un Animal".
    return rows.map((row) => Animal.fromPrisma(row)!);
  }

  // "Animal | null": findById può non trovare nulla. Il tipo costringe chi lo usa
  // (il service) a gestire il caso "non trovato" — niente più null dimenticati.
  async findById(id: number): Promise<Animal | null> {
    const row = await prisma.animal.findUnique({
      where: { id },
      include: { enclosure: true },
    });
    return Animal.fromPrisma(row);
  }

  async create(data: Animal): Promise<Animal> {
    const row = await prisma.animal.create({
      data: {
        name: data.name,
        species: data.species,
        age: data.age,
        weightKg: data.weightKg ?? null, // salva il peso (null se non fornito)
        enclosureId: data.enclosureId ?? null,
      },
      include: { enclosure: true },
    });
    return Animal.fromPrisma(row)!;
  }

  // "Partial<Animal>" = un oggetto con ALCUNI campi di Animal (tutti opzionali):
  // negli update non siamo obbligati a passarli tutti. È un "tipo di utilità" di TS.
  async update(id: number, data: Partial<Animal>): Promise<Animal> {
    const row = await prisma.animal.update({ where: { id }, data, include: { enclosure: true } });
    return Animal.fromPrisma(row)!;
  }

  // "Promise<void>": non restituisce nulla, fa solo l'effetto (cancella).
  async delete(id: number): Promise<void> {
    await prisma.animal.delete({ where: { id } });
  }
}
```

### 3.4 — `src/controllers/AnimalController.ts`
Usiamo i tipi `Request` e `Response` di Express. E approfittiamo di una comodità
di TypeScript: scrivere `private` nel costruttore **crea da solo** la proprietà
(meno codice ripetuto).

```ts
// 'Request' e 'Response' sono i tipi di Express: ci danno autocompletamento su
// req.params, req.body, res.status()... e ci avvisano se sbagliamo a usarli.
import type { Request, Response } from 'express';
import type AnimalService from '../services/AnimalService.js';

export default class AnimalController {
  // Scorciatoia di TypeScript: scrivere "private animalService: AnimalService" nel
  // costruttore CREA da solo la proprietà e la assegna. In JS dovevamo scrivere
  // a mano "this.animalService = animalService": qui è automatico.
  constructor(private animalService: AnimalService) {}

  // ": Promise<void>" = è una funzione async che non restituisce un valore
  // (risponde tramite res, non con un return).
  getAll = async (req: Request, res: Response): Promise<void> => {
    const animals = await this.animalService.getAll();
    res.status(200).json(animals);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id); // req.params è sempre stringa: convertiamo a numero
    const animal = await this.animalService.getById(id);
    res.status(200).json(animal);
  };

  // Endpoint aggiunto nello Step 2 (razione di cibo per specie).
  getRazione = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const razione = await this.animalService.getRazione(id);
    res.status(200).json(razione);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    // Nota: req.body è di tipo "any" (Express non sa cosa arriva). La validazione
    // vera la fa il model dentro il service: è lì che ci fidiamo dei dati.
    const created = await this.animalService.create(req.body);
    res.status(201).json(created); // 201 = Created
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const updated = await this.animalService.update(id, req.body);
    res.status(200).json(updated);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.animalService.delete(id);
    res.status(204).send(); // 204 = No Content
  };
}
```

### 3.5 — middleware, routes, app, server (le modifiche chiave)

`src/middleware/asyncHandler.ts`:

```ts
// 'RequestHandler' è il tipo di un handler Express (req, res, next). Usandolo come
// tipo del parametro E del ritorno, diciamo: "ricevo un handler, restituisco un handler".
import type { RequestHandler } from 'express';

export default function asyncHandler(fn: RequestHandler): RequestHandler {
  // Avvolgiamo l'handler: se la Promise va in errore, lo passiamo a next()
  // così finisce nell'errorHandler centralizzato. (Identico a prima, ma ora tipizzato.)
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
```

`src/middleware/errorHandler.ts` — l'errore in un catch/middleware ha tipo
sconosciuto, quindi lo tipiamo `any` (è uno dei pochi punti dove va bene):

```ts
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError.js';

// La rotta non esiste: rispondiamo 404. Tipi su req/res, ritorno void.
export function notFoundHandler(req: Request, res: Response): void { /* ...uguale... */ }

// 'err: any' è una scelta consapevole: in un middleware di errore non sappiamo
// in anticipo che tipo di errore arriva (un AppError dell'app, un errore Prisma,
// un bug...). 'any' qui ci lascia leggere err.code/err.message senza litigare col
// compilatore. È uno dei POCHI punti dove 'any' è accettabile.
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): void {
  // ...corpo identico a prima (instanceof AppError, codici Prisma P2025/P2002, 500)...
}
```

`src/routes/animalRoutes.ts`:

```ts
import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
// 'import type' perché ci serve solo come ANNOTAZIONE del parametro (sparisce a runtime).
import type AnimalController from '../controllers/AnimalController.js';

// Riceve il controller già pronto (dependency injection) e restituisce un Router.
export default function createAnimalRouter(animalController: AnimalController): Router {
  const router = Router();
  router.get('/', asyncHandler(animalController.getAll));
  router.get('/:id/razione', asyncHandler(animalController.getRazione)); // Step 2
  // ...resto uguale (getById, create, update, delete)...
  return router;
}
```

`src/server.ts` — la porta arriva da una variabile d'ambiente (sempre stringa o
undefined), quindi la convertiamo in numero e la annotiamo come tale:

```ts
// "const PORT: number" dichiara esplicitamente che PORT è un numero.
// Number(...) converte la stringa; "|| 3000" è il default se la variabile manca.
const PORT: number = Number(process.env.PORT) || 3000;
```

In `src/app.ts` non serve quasi nulla: gli `import` hanno già il `.js`, le classi
sono già tipizzate. Eventuali errori rossi qui di solito spariscono appena hai
tipizzato i file che importa.

### 3.6 — I file "gemelli" (stessa ricetta)
Applica lo stesso schema a: `models/Enclosure.ts` (come `Animal`),
`repositories/EnclosureRepository.ts`, `services/EnclosureService.ts` (annota
parametri e ritorni), `controllers/EnclosureController.ts`,
`routes/enclosureRoutes.ts`, `config/database.ts` (di solito non serve nulla) e
`prisma/seed.ts`. Anche i due laboratori `src/lab/liskov.ts` e
`src/lab/capacita.ts` diventano `.ts`: li eseguirai con `tsx src/lab/liskov.ts`.

### 3.7 — I file aggiunti negli step SOLID
Se hai seguito il `030-PIANO-SOLID.md`, hai creato anche questi file: ecco
come si tipizzano.

`src/services/AuditLogger.ts` (Step 1):

```ts
export default class AuditLogger {
  // 'Record<string, unknown>' = "un oggetto con chiavi stringa e valori qualsiasi".
  log(azione: string, dettagli: Record<string, unknown>): void {
    const voce = { quando: new Date().toISOString(), azione, ...dettagli };
    console.log('[AUDIT]', JSON.stringify(voce));
  }
}
```

`src/diets/Diet.ts` (Step 2): definiamo anche un tipo per la razione restituita.

```ts
import type Animal from '../models/Animal.js';

export interface Razione { tipo: string; kg: number; }

export class Diet {
  razioneGiornaliera(animal: Animal): Razione {
    throw new Error('Implementami in una sottoclasse');
  }
}
export class Carnivoro extends Diet {
  razioneGiornaliera(animal: Animal): Razione { return { tipo: 'carne', kg: animal.age * 2 }; }
}
export class Erbivoro extends Diet {
  razioneGiornaliera(animal: Animal): Razione { return { tipo: 'fieno', kg: 5 }; }
}
export class Onnivoro extends Diet {
  razioneGiornaliera(animal: Animal): Razione { return { tipo: 'misto', kg: 3 }; }
}

// 'Record<string, Diet>' = mappa da nome-specie a una Dieta.
const PER_SPECIE: Record<string, Diet> = {
  Leone: new Carnivoro(),
  Zebra: new Erbivoro(),
  Giraffa: new Erbivoro(),
  Gorilla: new Onnivoro(),
  Pappagallo: new Onnivoro(),
  Pinguino: new Carnivoro(),
};

export function dietaPerSpecie(species: string): Diet {
  return PER_SPECIE[species] ?? new Erbivoro();
}
```

`src/services/AnimalService.ts` (con tutte le aggiunte degli step: `auditLogger`,
`notifier`, `getRazione`, e `weightKg` che scorre negli update). Nota i tipi
iniettati nel costruttore: dipendiamo dall'**interfaccia** `Notifier`, non da una
classe concreta (è la D di SOLID — vedi Parte 6).

```ts
import Animal, { type AnimalInput } from '../models/Animal.js';
import type AnimalRepository from '../repositories/AnimalRepository.js';
import type EnclosureRepository from '../repositories/EnclosureRepository.js';
import type AuditLogger from './AuditLogger.js';
import type { Notifier } from '../notifiers/Notifier.js';
import { dietaPerSpecie } from '../diets/Diet.js';
import { NotFoundError, ValidationError, ConflictError } from '../errors/AppError.js';

export default class AnimalService {
  constructor(
    private animalRepository: AnimalRepository,
    private enclosureRepository: EnclosureRepository,
    private auditLogger: AuditLogger,
    private notifier: Notifier,
  ) {}

  async getAll(): Promise<Animal[]> {
    return this.animalRepository.findAll();
  }

  async getById(id: number): Promise<Animal> {
    const animal = await this.animalRepository.findById(id);
    if (!animal) throw new NotFoundError(`Animale con id ${id} non trovato.`);
    return animal;
  }

  async getRazione(id: number) {
    const animal = await this.getById(id);
    const dieta = dietaPerSpecie(animal.species);
    return { animale: animal.name, specie: animal.species, razione: dieta.razioneGiornaliera(animal) };
  }

  async create(payload: AnimalInput): Promise<Animal> {
    const animal = new Animal(payload);
    const errors = animal.validate();
    if (errors.length > 0) throw new ValidationError(errors.join(' '));
    if (animal.enclosureId != null) await this.#assertEnclosureHasRoom(animal.enclosureId);

    const creato = await this.animalRepository.create(animal);
    this.auditLogger.log('ANIMALE_CREATO', { id: creato.id, nome: creato.name });

    if (creato.enclosureId != null) {
      const recinto = await this.enclosureRepository.findById(creato.enclosureId);
      if (recinto && recinto.isFull()) {
        this.notifier.invia(`Il recinto "${recinto.name}" è ora pieno!`);
      }
    }
    return creato;
  }

  async update(id: number, payload: AnimalInput): Promise<Animal> {
    const existing = await this.animalRepository.findById(id);
    if (!existing) throw new NotFoundError(`Animale con id ${id} non trovato.`);

    const merged = new Animal({ ...existing, ...payload, id });
    const errors = merged.validate();
    if (errors.length > 0) throw new ValidationError(errors.join(' '));

    if (payload.enclosureId != null && payload.enclosureId !== existing.enclosureId) {
      await this.#assertEnclosureHasRoom(payload.enclosureId);
    }

    return this.animalRepository.update(id, {
      name: merged.name,
      species: merged.species,
      age: merged.age,
      weightKg: merged.weightKg, // 👈 il peso passa anche negli update
      enclosureId: merged.enclosureId,
    });
  }

  async delete(id: number): Promise<void> {
    const existing = await this.animalRepository.findById(id);
    if (!existing) throw new NotFoundError(`Animale con id ${id} non trovato.`);
    await this.animalRepository.delete(id);
  }

  async #assertEnclosureHasRoom(enclosureId: number): Promise<void> {
    const enclosure = await this.enclosureRepository.findById(enclosureId);
    if (!enclosure) throw new ValidationError(`Il recinto con id ${enclosureId} non esiste.`);
    if (enclosure.isFull()) {
      throw new ConflictError(`Il recinto "${enclosure.name}" e' pieno (capienza ${enclosure.capacity}).`);
    }
  }
}
```

> Il file `src/notifiers/Notifier.ts` lo trasformiamo in **interfaccia** vera nella
> Parte 6 qui sotto: è il momento in cui la D di SOLID smette di essere un "trucco"
> e diventa un costrutto del linguaggio.

---

## Parte 5 — Controlla i tipi ed esegui

```bash
npm run typecheck   # controlla TUTTI i tipi senza eseguire: punta a "zero errori"
npm run dev         # avvia il server con tsx (ricarica a ogni salvataggio)
```

Poi le solite prove:

```bash
curl http://localhost:3000/api/animals
```

Tutto deve funzionare **identico** a prima: abbiamo cambiato la "pelle" (i tipi),
non il comportamento.

---

## Parte 6 — 🎁 Il regalo di TypeScript per SOLID: i contratti diventano veri

Ricordi che nel piano SOLID, per la **I** e la **D**, abbiamo usato dei "trucchi"
(classi-base che lanciano `throw new Error('implementami')`)? In TypeScript quel
contratto si scrive sul serio, con `interface`.

**Esempio (Dependency Inversion):** se hai fatto lo Step 5, il `Notifier` può
diventare un'interfaccia vera:

```ts
// src/notifiers/Notifier.ts
export interface Notifier {
  invia(messaggio: string): void;   // IL CONTRATTO, senza implementazione
}

export class ConsoleNotifier implements Notifier {  // "implements" = "rispetto il contratto"
  invia(messaggio: string): void {
    console.log('[NOTIFICA]', messaggio);
  }
}
```

Differenza enorme rispetto a JS: se una classe dichiara `implements Notifier` ma si
dimentica il metodo `invia`, **TypeScript ti dà errore in fase di scrittura**, non
a runtime. Il "promemoria" non è più un errore lanciato a mano: è il compilatore.

Stessa idea per disaccoppiare il service dal database (sempre DIP): puoi definire
un'interfaccia per il repository e far dipendere il service da **quella**, non
dalla classe Prisma concreta:

```ts
export interface IAnimalRepository {
  findAll(): Promise<Animal[]>;
  findById(id: number): Promise<Animal | null>;
  create(data: Animal): Promise<Animal>;
  // ...
}
```

Così nei test puoi passare un `FakeAnimalRepository implements IAnimalRepository`
senza database, e il service non vede la differenza. Questa è la **D** di SOLID,
finalmente espressa con un costrutto del linguaggio.

---

## Parte 7 — Errori tipici (e come risolverli)

- **"Property 'x' has no initializer..."** → in `strict` devi **dichiarare** la
  proprietà nella classe (vedi `AppError`/`Animal`) e assegnarla nel costruttore.
- **"Parameter 'req' implicitly has an 'any' type"** → mancano i tipi: annota
  (`req: Request`) o controlla di aver installato `@types/express`.
- **"Cannot find module '../x' or its type declarations"** → quasi sempre hai
  scritto l'import **senza** `.js`. Ricorda: l'import resta con `.js`.
- **"Object is possibly 'null'"** → TS ti avvisa che un valore può essere null:
  gestiscilo con un controllo (`if (!x) ...`) o, quando sei certo, con `x!`.
- **Errori su `err.code` nell'errorHandler** → tipizza `err` come `any` (è uno dei
  rari punti accettabili) oppure usa il tipo `Prisma.PrismaClientKnownRequestError`.

---

## Riepilogo dei comandi

```bash
npm install -D typescript tsx @types/node @types/express   # 1. strumenti
# crea tsconfig.json e aggiorna gli script (Parte 2)
find src -name '*.js' -exec sh -c 'mv "$0" "${0%.js}.ts"' {} \;  # 2. rinomina
mv prisma/seed.js prisma/seed.ts
# 3. aggiungi i tipi file per file (Parte 4)
npm run typecheck    # 4. controlla i tipi
npm run dev          # 5. esegui
```

> In una frase: **TypeScript non cambia cosa fa il programma, cambia cosa il
> computer riesce a verificare per te prima di eseguirlo.**

---

## ⏭️ Prossimo passo: ricostruisci lo stesso zoo in Laravel (PHP)

Hai completato tutto il percorso Node/TypeScript: avvio, architettura, SOLID e tipi.
Il passo successivo è **rifare lo stesso zoo in un altro stack**, per vedere gli
stessi principi (classi, SOLID, dependency injection) realizzati con scelte diverse
— ad esempio l'ORM *Active Record* di Eloquent al posto del pattern Repository.

👉 **Apri il progetto `zoo-backend-laravel`** (la cartella accanto a questa) e parti
dal suo file **`00-INIZIA-DA-QUI.md`**: ti guida con Docker/Sail nella ricostruzione
in PHP e nel confronto riga-per-riga con la versione TypeScript.

> ⚠️ Non è una conversione automatica del codice: Laravel è un altro linguaggio e
> framework, quindi è un **progetto nuovo**. Quello che porti con te non è la
> sintassi, ma i **concetti** — ed è esattamente il punto del confronto.

Buon lavoro! 🦁
