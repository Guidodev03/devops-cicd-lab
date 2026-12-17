# 🎓 Piano didattico passo-passo — Classi & SOLID nello Zoo

> 📍 **Sei qui: passo 3 di 4** (quello su cui lavorerai di più). Prerequisiti: aver
> avviato il progetto con `010-GUIDA.md` (passo 1) e aver capito l'architettura con
> `020-ARCHITETTURA.md` (passo 2). Dopo questo → `040-MIGRAZIONE-TYPESCRIPT.md` (passo 4).
> Panoramica: `../00-INIZIA-DA-QUI.md`.

In questo percorso fai crescere lo zoo **un pezzo alla volta**. A ogni step ti
dico **esattamente cosa fare, in quale file e perché**. Copi il codice, lo provi,
vedi il risultato e capisci a cosa serve quel principio. Niente teoria a vuoto.

---

## ⚙️ Prima di iniziare — leggi questo

1. **Tieni il server acceso** in un terminale con `npm run dev`. Grazie a
   `--watch`, ogni volta che salvi un file il server **si riavvia da solo**.
2. **Usa un secondo terminale** per i comandi `curl` (quello del server resta
   occupato a mostrare i log).
3. **Il "log" è la console del server:** quando un esercizio dice "guarda il log",
   intende il terminale dove gira `npm run dev`.
4. Se hai cambiato la porta nel `.env` (es. `PORT=3002`), usa **quella** negli
   esempi `curl` al posto di `3000`.
5. Lavora **uno step alla volta, in ordine.** Gli step 1 e 5 modificano lo stesso
   file, quindi il 5 si appoggia al lavoro fatto nell'1.

I 5 principi SOLID, come mappa del viaggio:

| Lettera | Principio | In parole povere | Step |
|---|---|---|---|
| **S** | Single Responsibility | Una classe = un solo compito | 1 |
| **O** | Open/Closed | Aggiungi senza modificare ciò che già funziona | 2 |
| **L** | Liskov Substitution | Un sottotipo sostituisce il padre senza sorprese | 3 |
| **I** | Interface Segregation | Tante capacità piccole, non una classe-monstre | 4 |
| **D** | Dependency Inversion | Dipendi da un'astrazione, non dal dettaglio | 5 |

> Nota: JavaScript non ha le *interface* di Java/C#. Useremo **classi base**,
> **mixin** e **iniezione di dipendenze** per lo stesso scopo. Te lo segnalo volta
> per volta.

---

# Step 1 — S (Single Responsibility)
## 🦓 Funzionalità: un registro (log) di chi entra nello zoo

**Obiettivo:** ogni volta che crei un animale, l'evento finisce in un registro.
Lo facciamo con una classe che si occupa **solo** di questo.

### 1.1 — Crea un nuovo file
Crea il file **`src/services/AuditLogger.js`** e incolla:

```js
// src/services/AuditLogger.js
// Questa classe ha UN SOLO compito: scrivere voci di registro (log).
// Non sa nulla di animali o database: sa solo "loggare".
export default class AuditLogger {
  log(azione, dettagli) {
    const voce = { quando: new Date().toISOString(), azione, ...dettagli };
    console.log('[AUDIT]', JSON.stringify(voce));
  }
}
```

### 1.2 — Modifica `src/services/AnimalService.js`
**(a)** Trova il costruttore (righe ~19-22) e aggiungi il terzo parametro
`auditLogger`:

```js
  constructor(animalRepository, enclosureRepository, auditLogger) {
    this.animalRepository = animalRepository;
    this.enclosureRepository = enclosureRepository;
    this.auditLogger = auditLogger; // 👈 nuova riga
  }
```

**(b)** Trova nel metodo `create(...)` la riga:

```js
    // 3) Salviamo tramite il repository.
    return this.animalRepository.create(animal);
```

e **sostituiscila** con:

```js
    // 3) Salviamo tramite il repository.
    const creato = await this.animalRepository.create(animal);
    // 4) Registriamo l'evento. Il service NON sa COME si logga: chiede e basta.
    this.auditLogger.log('ANIMALE_CREATO', { id: creato.id, nome: creato.name });
    return creato;
```

### 1.3 — Modifica `src/app.js` (qui si collega tutto)
**(a)** In cima, insieme agli altri import dei service, aggiungi:

```js
import AuditLogger from './services/AuditLogger.js';
```

**(b)** Trova la riga che costruisce il service degli animali:

```js
  const animalService = new AnimalService(animalRepository, enclosureRepository);
```

e **sostituiscila** con queste due:

```js
  const auditLogger = new AuditLogger();
  const animalService = new AnimalService(animalRepository, enclosureRepository, auditLogger);
```

### 1.4 — Prova che funziona
Salva. Il server si riavvia da solo. Nel **secondo terminale**:

```bash
curl -X POST http://localhost:3000/api/animals \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","species":"Leone","age":3}'
```

Ora guarda il **terminale del server**: deve comparire una riga tipo:

```
[AUDIT] {"quando":"2026-...","azione":"ANIMALE_CREATO","id":7,"nome":"Test"}
```

### 1.5 — Perché l'abbiamo fatto così (il principio)

La **S** di SOLID dice: *una classe dovrebbe avere un solo motivo per cambiare.*
Tradotto: una classe deve occuparsi di **una cosa sola**. Capiamo perché conta,
con un esempio concreto.

**La via "veloce" (ma sbagliata).** Avremmo potuto scrivere il log direttamente
dentro il service:

```js
// dentro AnimalService.create()  ❌
const creato = await this.animalRepository.create(animal);
console.log('[AUDIT]', JSON.stringify({ id: creato.id, nome: creato.name }));
return creato;
```

Funziona, ma ora il file `AnimalService` si occupa di **due cose diverse**:

1. le **regole sugli animali** (validazione, recinto pieno, 404...);
2. **come e dove si scrive il log** (formato, prefisso, destinazione).

**Cosa vuol dire "due motivi per cambiare".** Pensa a due richieste tipiche che
arrivano in momenti diversi e da persone diverse:

- *"Cambiamo la regola: un cucciolo non può stare da solo in un recinto."* →
  è una modifica alle **regole**.
- *"I log non devono più andare in console ma su un file, in formato diverso."* →
  è una modifica al **logging**.

Se entrambe le cose vivono nello stesso file, **ogni** richiesta ti fa riaprire
`AnimalService`. Più motivi per toccare lo stesso file = più rischio di rompere,
per sbaglio, qualcosa che non c'entra (magari tocchi il log e rompi una regola).

**La via giusta.** Mettendo il logging in `AuditLogger`, ognuno ha il suo compito:

- cambia una **regola** → tocchi solo `AnimalService`;
- cambia il **logging** → tocchi solo `AuditLogger`.

I due cambiamenti non si incrociano mai. In più ottieni due vantaggi concreti:

- **Riuso:** lo stesso `AuditLogger` lo puoi usare anche in `EnclosureService` o
  altrove, senza copiare codice.
- **Testabilità:** puoi testare le regole del service passandogli un logger
  finto, senza sporcare la console.

> 🔑 **Come riconoscere una violazione della S:** prova a descrivere cosa fa una
> classe in una frase. Se sei costretto a usare la parola **"e"** ("gestisce le
> regole **e** scrive i log"), probabilmente sta facendo troppe cose.

### 1.6 — Esercizio
Fai sì che il log esca con il prefisso `[ZOO]` invece di `[AUDIT]`, **modificando
solo `AuditLogger.js`**. Verifica che non hai toccato il service: questa è la
prova che le responsabilità sono separate bene.

---

# Step 2 — O (Open/Closed)
## 🍖 Funzionalità: calcolare la razione di cibo di un animale

**Obiettivo:** un endpoint `GET /api/animals/:id/razione` che dice quanto e cosa
mangia un animale. Ogni specie mangia in modo diverso — e vogliamo poter
aggiungere specie nuove **senza riscrivere** quello che già funziona.

### 2.1 — Crea un nuovo file
Crea **`src/diets/Diet.js`** e incolla:

```js
// src/diets/Diet.js
// Una classe base + una sottoclasse per ogni tipo di dieta (POLIMORFISMO).

export class Diet {
  // Metodo "contratto": ogni sottoclasse lo riscrive a modo suo.
  razioneGiornaliera(animal) {
    throw new Error('Implementami in una sottoclasse');
  }
}

export class Carnivoro extends Diet {
  razioneGiornaliera(animal) { return { tipo: 'carne', kg: animal.age * 2 }; }
}
export class Erbivoro extends Diet {
  razioneGiornaliera(animal) { return { tipo: 'fieno', kg: 5 }; }
}
export class Onnivoro extends Diet {
  razioneGiornaliera(animal) { return { tipo: 'misto', kg: 3 }; }
}

// Mappa: a ogni specie la sua dieta. Aggiungere una specie = aggiungere una riga.
const PER_SPECIE = {
  Leone: new Carnivoro(),
  Zebra: new Erbivoro(),
  Giraffa: new Erbivoro(),
  Gorilla: new Onnivoro(),
  Pappagallo: new Onnivoro(),
  Pinguino: new Carnivoro(),
};

export function dietaPerSpecie(species) {
  return PER_SPECIE[species] ?? new Erbivoro(); // default sensato
}
```

### 2.2 — Modifica `src/services/AnimalService.js`
**(a)** In cima, sotto gli altri `import`, aggiungi:

```js
import { dietaPerSpecie } from '../diets/Diet.js';
```

**(b)** Aggiungi questo metodo dentro la classe (es. subito dopo `getById`):

```js
  // Calcola la razione di un animale in base alla sua specie.
  async getRazione(id) {
    const animal = await this.getById(id); // riusa il controllo 404 già scritto
    const dieta = dietaPerSpecie(animal.species);
    return {
      animale: animal.name,
      specie: animal.species,
      razione: dieta.razioneGiornaliera(animal),
    };
  }
```

### 2.3 — Modifica `src/controllers/AnimalController.js`
Aggiungi questo metodo dentro la classe (es. dopo `getById`):

```js
  // GET /api/animals/:id/razione
  getRazione = async (req, res) => {
    const id = Number(req.params.id);
    const razione = await this.animalService.getRazione(id);
    res.status(200).json(razione);
  };
```

### 2.4 — Modifica `src/routes/animalRoutes.js`
Trova la riga `router.get('/:id', ...)` e **subito sotto** aggiungi:

```js
  router.get('/:id/razione', asyncHandler(animalController.getRazione));
```

### 2.5 — Prova che funziona
```bash
curl http://localhost:3000/api/animals/1/razione
```

Atteso (Leo è un Leone di 5 anni → carnivoro, 5×2 kg):

```json
{"animale":"Leo","specie":"Leone","razione":{"tipo":"carne","kg":10}}
```

### 2.6 — Perché l'abbiamo fatto così (il principio)
La versione "ingenua" sarebbe un grande `if (specie === 'Leone') ... else if ...`.
Il problema: ogni nuova specie ti costringe a **riaprire e modificare** quella
funzione, rischiando di rompere i casi esistenti. Con una **classe per dieta** e
una mappa, aggiungere una specie significa **aggiungere** codice, non modificarlo.
Il codice è *aperto all'estensione, chiuso alla modifica*: è la **O**.

### 2.7 — Esercizio
Aggiungi una dieta `Pescivoro` e assegnala al Pinguino, **senza modificare** le
classi `Carnivoro`, `Erbivoro`, `Onnivoro`.

> *Pescivoro* (o piscivoro) = animale che **si nutre di pesce**, come il pinguino.
> È lo stesso schema delle altre diete: carne → Carnivoro, vegetali → Erbivoro,
> tutto → Onnivoro, **pesce → Pescivoro**.

Concretamente: in `src/diets/Diet.js` crea una nuova classe
`export class Pescivoro extends Diet { razioneGiornaliera(animal) { return { tipo: 'pesce', kg: 4 }; } }`
e nella mappa `PER_SPECIE` cambia la riga del pinguino in `Pinguino: new Pescivoro()`.
Poi riprova la `curl` su un pinguino (trovane l'id con `GET /api/animals`).

---

# Step 3 — L (Liskov Substitution)
## 🦅 Laboratorio: i sottotipi non devono fare sorprese

Questo step è un **laboratorio**: scrivi un piccolo file e lo esegui per vedere il
principio in azione su un esempio concreto. Non tocca l'API. Procediamo con calma.

### Prima le parole che useremo (leggi qui)

- **classe** = uno stampo da cui creo oggetti. `Animale` è uno stampo.
- **`extends`** = "è un tipo di". `Leone extends Animale` significa *"un leone è un
  tipo di animale"*: il leone eredita ciò che sa fare l'animale e può personalizzarlo.
- **metodo** = un'azione che l'oggetto sa fare. Qui useremo `verso()`, che
  restituisce il verso dell'animale.
- **"contratto"** = la promessa di un metodo. Il contratto di `verso()` è:
  *"chiamami e ti restituisco il mio verso, come testo"*. Niente di più, niente di
  meno: in particolare, non deve mai bloccare il programma.

**Il principio di Liskov, in una frase quotidiana:** se una ricetta dice "usa
*latte*", deve funzionare con latte intero, scremato o di soia — sono tutti "tipi
di latte" e mantengono la promessa di comportarsi da latte. Se gliene dai uno che
**esplode** appena lo scaldi, quello non era davvero un buon sostituto. Allo stesso
modo, ovunque il codice usa un `Animale`, deve poter usare un suo sottotipo (Leone,
Lupo, Pappagallo...) **senza brutte sorprese**.

> **Scenario pratico dell'esempio:** ogni mattina i guardiani fanno *l'appello* e
> ogni animale, chiamato per nome, risponde con il proprio verso. L'appello scorre
> tutta la lista degli animali: vediamo cosa succede se uno di loro, invece di
> rispondere, manda in crash la procedura.

### 3.1 — Crea il file del laboratorio
Crea **`src/lab/liskov.js`** e incolla questo. **Leggi i commenti**: spiegano riga
per riga.

```js
// src/lab/liskov.js — si esegue con:  node src/lab/liskov.js

// ---------------------------------------------------------------
// 1) Lo "stampo" base. Il contratto di verso() è: restituire il verso
//    dell'animale come testo (e non deve mai bloccare il programma).
// ---------------------------------------------------------------
class Animale {
  constructor(nome) { this.nome = nome; }
  verso() { return '...'; }
}

// Sottotipi ONESTI: ognuno è "un tipo di Animale" e rispetta il contratto,
// restituendo il proprio verso.
class Leone extends Animale {
  verso() { return 'Ruggito!'; }
}
class Lupo extends Animale {
  verso() { return 'Ululato!'; }
}
class Pappagallo extends Animale {
  verso() { return 'Ciao ciao!'; }
}

// ---------------------------------------------------------------
// 2) Il "consumatore": l'appello mattutino. Scorre la lista e chiama ogni
//    animale, SENZA sapere di che tipo sia: si fida del contratto verso().
// ---------------------------------------------------------------
function appelloMattutino(animali) {
  for (const animale of animali) {
    console.log(`${animale.nome}: ${animale.verso()}`);
  }
}

// 3) Con sottotipi onesti l'appello funziona per tutti. Questa è la
//    sostituibilità di Liskov: dove serve un Animale, va bene ogni suo sottotipo.
console.log('--- Appello (sottotipi corretti) ---');
appelloMattutino([
  new Leone('Leo'),
  new Lupo('Lupin'),
  new Pappagallo('Rio'),
]);

// ---------------------------------------------------------------
// 4) Il sottotipo "bugiardo": invece di restituire un verso, ESPLODE.
//    Non rispetta il contratto del padre.
// ---------------------------------------------------------------
class PesceMuto extends Animale {
  verso() { throw new Error('I pesci non emettono versi!'); } // 💥
}

console.log('--- Appello con un sottotipo che tradisce il contratto ---');
// try/catch SOLO per non far terminare bruscamente il programma e mostrare l'errore.
try {
  appelloMattutino([
    new Leone('Leo'),
    new PesceMuto('Nemo'),   // 💥 qui l'appello si blocca...
    new Pappagallo('Rio'),   // ...e Rio non verrà mai chiamato!
  ]);
} catch (e) {
  console.log('💥 Appello interrotto:', e.message);
}
```

### 3.2 — Eseguilo e guarda cosa succede
In un terminale (non serve il server per questo laboratorio):

```bash
node src/lab/liskov.js
```

Vedrai stampato esattamente questo:

```
--- Appello (sottotipi corretti) ---
Leo: Ruggito!
Lupin: Ululato!
Rio: Ciao ciao!
--- Appello con un sottotipo che tradisce il contratto ---
Leo: Ruggito!
💥 Appello interrotto: I pesci non emettono versi!
```

**Cosa è appena successo:** lo stesso `appelloMattutino` ha funzionato con leone,
lupo e pappagallo (rispettavano il contratto), ma con `PesceMuto` si è **bloccato a
metà**: dopo Leo, nota che Rio **non viene nemmeno chiamato**. Un solo sottotipo
"bugiardo" ha mandato all'aria l'intera procedura, che pure non era cambiata.

### 3.3 — La morale (il principio)
`PesceMuto` **non è sostituibile** a un `Animale`: chi si fida del contratto si fa
male. Questo viola Liskov. Il segnale d'allarme nel codice vero: se per usare un
sottotipo sei costretto a "proteggerti" con `if (x instanceof ...)` o con dei
try/catch sparsi, probabilmente quel sottotipo sta tradendo le aspettative del
padre.

**Regola pratica:** usa l'ereditarietà (`extends`) solo se il figlio può
**davvero** mantenere tutte le promesse del padre. Se non può, quella non è la
gerarchia giusta.

### 3.4 — Esercizio
Aggiungi una nuova classe `Serpente extends Animale` il cui `verso()` restituisce
`'Sssss'`, poi inseriscila nella lista del **primo** appello (quello corretto).
Deve comparire nell'appello **senza** che tu debba modificare `appelloMattutino`:
se ci riesci, hai rispettato Liskov.

---

# Step 4 — I (Interface Segregation)
## 🐧 Laboratorio: capacità piccole, non una classe che fa tutto

Anche questo è un **laboratorio**: un piccolo file da eseguire con `node`, senza
toccare l'API. Il concetto è semplice, ma useremo una tecnica (i *mixin*) che ha
una sintassi un po' insolita: la spieghiamo con calma prima di scrivere il codice.

### Il problema, con un esempio

Allo zoo alcuni animali sanno **nuotare**, altri **volare**, alcuni entrambi, molti
nessuno dei due. Come diamo a ciascuno solo le capacità che gli spettano?

**La strada sbagliata:** mettere `nuota()` e `vola()` dentro la classe base
`Animale`. Risultato: anche il **leone** si ritrova un metodo `vola()`, che non ha
senso e dovrebbe "non fare niente" o lanciare un errore. La classe base diventa un
contenitore gonfio di cose che non valgono per tutti.

**L'ostacolo tecnico:** in JavaScript una classe può ereditare da **un solo**
genitore. Quindi non posso scrivere `class Anatra extends Animale, Nuotatore,
Volatore`. Mi serve un altro modo per "sommare" più capacità.

### Cos'è un mixin (la sintassi strana spiegata)

Un **mixin** è una **funzione che prende una classe e ne restituisce una nuova,
uguale ma con una capacità in più**. Leggiamo questa riga pezzo per pezzo:

```js
const Nuotatore = (Base) => class extends Base {
  nuota() { return `${this.nome} nuota`; }
};
```

- `(Base) => ...` è una funzione: riceve una classe e la chiamo `Base`.
- `class extends Base { ... }` è una **nuova classe** che parte da `Base` e le
  aggiunge il metodo `nuota()`.
- Quindi `Nuotatore(Animale)` significa: *"prendi `Animale` e restituiscimi una
  versione che sa anche nuotare"*.

Il bello è che si possono **impilare**: `Volatore(Nuotatore(Animale))` legge
dall'interno verso l'esterno = "Animale → che sa nuotare → e anche volare". Così
sommo le capacità che voglio, una sopra l'altra.

### 4.1 — Crea il file
Crea **`src/lab/capacita.js`** e incolla (i commenti spiegano riga per riga):

```js
// src/lab/capacita.js — si esegue con:  node src/lab/capacita.js

// Lo "stampo" base: un animale ha solo un nome, nessuna abilità speciale.
class Animale {
  constructor(nome) { this.nome = nome; }
}

// Due CAPACITÀ separate (mixin). Ognuna aggiunge UN metodo a una classe data.
// Le daremo solo agli animali che le possiedono davvero.
const Nuotatore = (Base) => class extends Base {
  nuota() { return `${this.nome} nuota`; }
};
const Volatore = (Base) => class extends Base {
  vola() { return `${this.nome} vola`; }
};

// Ora "componiamo" ogni animale con le capacità giuste:
class Pinguino  extends Nuotatore(Animale) {}            // solo nuotare
class Pappagallo extends Volatore(Animale) {}            // solo volare
class Anatra    extends Volatore(Nuotatore(Animale)) {}  // nuotare E volare
class Leone     extends Animale {}                       // nessuna delle due

// Proviamo: ognuno sa fare solo ciò che gli abbiamo dato.
console.log(new Pinguino('Pingu').nuota());   // Pingu nuota
console.log(new Pappagallo('Rio').vola());     // Rio vola
const anatra = new Anatra('Duck');
console.log(anatra.nuota(), '+', anatra.vola()); // Duck nuota + Duck vola

// Il leone NON ha il metodo vola(): chiederne il "tipo" dà 'undefined',
// cioè "questo metodo qui non esiste". Ed è giusto così.
console.log('Il leone ha vola()?', typeof new Leone('Leo').vola);
```

### 4.2 — Eseguilo e guarda cosa succede
```bash
node src/lab/capacita.js
```

Vedrai stampato esattamente questo:

```
Pingu nuota
Rio vola
Duck nuota + Duck vola
Il leone ha vola()? undefined
```

**Cosa notiamo qui:** ogni animale espone **solo** i metodi che gli servono.
L'anatra ne ha due, il leone nessuno dei due. Non esistono metodi "finti" che
lanciano errori o non fanno nulla.

### 4.3 — La morale (il principio)
La **I** (Interface Segregation) dice: *non costringere una classe a portarsi
dietro metodi che non usa.* Meglio **tante capacità piccole e mirate**
(`Nuotatore`, `Volatore`) date a chi le possiede, che un'unica classe-monstre
`Animale` piena di metodi validi solo per alcuni.

In linguaggi come Java o C# queste capacità sarebbero delle *interfacce* (tipo
`ISwimmer`, `IFlyer`); in JavaScript, che non le ha, otteniamo lo stesso risultato
con i mixin.

### 4.4 — Esercizio
Aggiungi una terza capacità `Scalatore` con il metodo `arrampica()` (sul modello di
`Nuotatore` e `Volatore`) e crea una classe `Gorilla` che la usa. Poi verifica con
un `console.log` che il `Leone` continui a **non** avere nessuna di queste tre
capacità (`typeof ... === 'undefined'`).

---

# Step 5 — D (Dependency Inversion)
## 📨 Funzionalità: avvisa quando un recinto si riempie

**Obiettivo:** quando, aggiungendo un animale, il suo recinto diventa pieno,
vogliamo mandare una **notifica**. Oggi sulla console, domani magari via email —
e il service non deve cambiare per questo.

### 5.1 — Crea un nuovo file

#### Le parole che useremo
- **astrazione (o "contratto")** = una classe che dice *cosa* si può fare, ma non
  *come*. Qui dice solo: "un notificatore ha un metodo `invia(messaggio)`".
- **implementazione concreta** = una classe che eredita dall'astrazione e dice
  *come* si fa davvero (stampa in console, manda una email, ecc.).
- L'idea: il service parlerà con il **contratto**, non con una classe specifica.
  Così potremo scambiare l'implementazione senza toccare il service.

#### Cosa scrivere
Crea il file **`src/notifiers/Notifier.js`** e incolla (i commenti spiegano riga
per riga):

```js
// src/notifiers/Notifier.js

// 1) L'ASTRAZIONE (il "contratto").
//    È una classe base che NON fa il lavoro vero: serve solo a fissare la regola
//    "chi notifica deve avere un metodo invia(messaggio)".
//    Se qualcuno crea un notificatore e si dimentica di scrivere invia(),
//    erediterà questo metodo che lancia un errore: un promemoria che dice
//    "devi implementarmi". (In Java/C# questa sarebbe una interface.)
export class Notifier {
  invia(messaggio) {
    throw new Error('Metodo invia() non implementato in questa sottoclasse');
  }
}

// 2) UN'IMPLEMENTAZIONE CONCRETA.
//    "extends Notifier" = "è un tipo di Notifier", quindi rispetta il contratto.
//    Qui il "come" è semplice: scrive il messaggio nella console del server.
export class ConsoleNotifier extends Notifier {
  invia(messaggio) {
    console.log('[NOTIFICA]', messaggio);
  }
}
```

#### Perché un file così "vuoto" è utile
`Notifier` non fa nulla di concreto, eppure è il pezzo più importante: è la
**presa elettrica standard**. Finché ogni notificatore ha lo stesso `invia(...)`,
posso cambiare l'apparecchio collegato (console, email, Slack...) senza rifare
l'impianto. Domani, per mandare davvero le email, basterà aggiungere in questo
stesso file una nuova classe con lo stesso metodo, **senza toccare nient'altro**:

```js
// ESEMPIO (non serve scriverlo ora): un'altra implementazione dello stesso contratto.
export class EmailNotifier extends Notifier {
  invia(messaggio) {
    // qui andrebbe il codice vero per spedire un'email...
    console.log('📧 email inviata con il testo:', messaggio);
  }
}
```

Al punto 5.3 sceglieremo, in `app.js`, quale di queste collegare. Questo è il
cuore della **D**: il service dipende dal contratto `Notifier`, non da una classe
specifica.

### 5.2 — Modifica `src/services/AnimalService.js`
**(a)** Aggiungi il quarto parametro al costruttore (che dopo lo Step 1 ha già
`auditLogger`):

```js
  constructor(animalRepository, enclosureRepository, auditLogger, notifier) {
    this.animalRepository = animalRepository;
    this.enclosureRepository = enclosureRepository;
    this.auditLogger = auditLogger;
    this.notifier = notifier; // 👈 nuova riga
  }
```

**(b)** Nel metodo `create(...)`, dopo la riga del log che hai aggiunto nello
Step 1, e **prima** di `return creato;`, inserisci:

```js
    // Se l'animale è in un recinto, controlliamo se ora è pieno e avvisiamo.
    if (creato.enclosureId != null) {
      const recinto = await this.enclosureRepository.findById(creato.enclosureId);
      if (recinto && recinto.isFull()) {
        this.notifier.invia(`Il recinto "${recinto.name}" è ora pieno!`);
      }
    }
```

### 5.3 — Modifica `src/app.js`
**(a)** Aggiungi l'import:

```js
import { ConsoleNotifier } from './notifiers/Notifier.js';
```

**(b)** Trova la riga (modificata nello Step 1):

```js
  const animalService = new AnimalService(animalRepository, enclosureRepository, auditLogger);
```

e **sostituiscila** con:

```js
  const notifier = new ConsoleNotifier();
  const animalService = new AnimalService(animalRepository, enclosureRepository, auditLogger, notifier);
```

### 5.4 — Prova che funziona
Creiamo un recinto piccolissimo (capienza 1) e poi mettiamoci dentro un animale:

```bash
# 1) crea un recinto con capienza 1 (annota l'id che ti restituisce)
curl -X POST http://localhost:3000/api/enclosures \
  -H "Content-Type: application/json" \
  -d '{"name":"Gabbia singola","habitat":"voliera","capacity":1}'

# 2) metti un animale in quel recinto (sostituisci 99 con l'id ricevuto sopra)
curl -X POST http://localhost:3000/api/animals \
  -H "Content-Type: application/json" \
  -d '{"name":"Solo","species":"Pappagallo","age":2,"enclosureId":99}'
```

Nel terminale del server vedrai comparire:

```
[NOTIFICA] Il recinto "Gabbia singola" è ora pieno!
```

### 5.5 — Perché l'abbiamo fatto così (il principio)
Il service (logica importante) **non dipende** da come si manda la notifica
(dettaglio tecnico): dipende solo dal contratto `Notifier`. Per cambiare canale
(console → email) crei una nuova classe con lo stesso `invia()` e la colleghi in
`app.js`, senza toccare il service. È lo **stesso** motivo per cui il service
riceve i *repository* nel costruttore. Questa è la **D**.

### 5.6 — Esercizio
Crea una classe `FakeNotifier extends Notifier` che invece di stampare salva i
messaggi in un array `this.inviati`. In `app.js` collega quella al posto di
`ConsoleNotifier` e verifica (con un `console.log`) che, riempiendo un recinto, il
messaggio sia finito nell'array. Questo è esattamente ciò che faresti in un test.

---

# Step 6 — 🏆 Progetto finale: fai da solo/a (il "capstone")

**Cosa vuol dire "capstone"?** È un termine inglese: la *capstone* è la pietra che
si mette in cima a un arco o a un muro, l'ultima, quella che tiene insieme tutte le
altre. In ambito didattico un "capstone project" è il **progetto finale** che
raccoglie e mette alla prova tutto ciò che hai imparato nel percorso. Niente
istruzioni passo-passo questa volta: ti do l'obiettivo, lo realizzi **da solo/a**
applicando ciò che hai visto negli step 1–5. È la prova che le competenze sono
diventate tue.

**Cosa costruisci:** un sistema di **adozioni a distanza**. Una persona (lo
"sponsor") adotta un animale dello zoo; può scegliere un tipo di adozione (Base o
Premium) e, al momento dell'adozione, riceve un messaggio di ringraziamento.

Per non lasciarti nel vuoto, qui sotto trovi una **traccia guidata**: requisiti,
schema da incollare, file da creare ed endpoint da esporre. Il **codice dei metodi**
lo scrivi tu, riusando ciò che hai già fatto negli step 1–5.

### 6.1 — I requisiti (cosa deve fare)
- Posso **creare** un'adozione indicando: nome dello sponsor, id dell'animale, tipo
  (`base` o `premium`).
- Posso **vedere la lista** delle adozioni e il **dettaglio** di una.
- **Regole:** l'animale deve esistere (altrimenti 404); il tipo deve essere `base`
  o `premium` (altrimenti 400).
- Quando l'adozione va a buon fine, lo sponsor riceve un **messaggio** diverso a
  seconda del tipo (qui via `Notifier`, come nello Step 5).

### 6.2 — Il dato (model + migrazione)
Aggiungi a `prisma/schema.prisma`:

```prisma
model Adoption {
  id          Int      @id @default(autoincrement())
  sponsorName String
  type        String   // "base" oppure "premium"
  animalId    Int
  animal      Animal   @relation(fields: [animalId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
}
```

**Ora aggiungi la "relazione inversa" nel model `Animal`.** Una relazione in
Prisma va dichiarata su **entrambi** i lati: nel model `Adoption` hai detto "ogni
adozione appartiene a un animale" (`animal Animal`); ora devi dire il contrario nel
model `Animal`: "un animale può avere molte adozioni". Senza questa riga, alla
migrazione Prisma ti darà un errore di validazione ("manca il lato opposto della
relazione").

Apri `model Animal` (sempre in `prisma/schema.prisma`) e aggiungi **una sola riga**.
Da così:

```prisma
model Animal {
  id          Int     @id @default(autoincrement())
  name        String
  species     String
  age         Int
  enclosureId Int?
  enclosure   Enclosure? @relation(fields: [enclosureId], references: [id], onDelete: SetNull)
  // ...altri campi...
}
```

a così (👈 la riga nuova):

```prisma
model Animal {
  id          Int     @id @default(autoincrement())
  name        String
  species     String
  age         Int
  enclosureId Int?
  enclosure   Enclosure? @relation(fields: [enclosureId], references: [id], onDelete: SetNull)
  adoptions   Adoption[]   // 👈 un animale può avere molte adozioni
  // ...altri campi...
}
```

> Nota: `adoptions Adoption[]` **non crea una colonna** nella tabella `animals`. È
> un "campo virtuale" che serve solo a Prisma per fare le join (es. caricare le
> adozioni di un animale con `include: { adoptions: true }`). La colonna vera
> (`animalId`) sta nella tabella `adoptions`, sul lato "molti".

Infine crea la migrazione:

```bash
npx prisma migrate dev --name adozioni
```

### 6.3 — I file da creare (la "colonna" completa)
Segui lo stesso schema delle altre risorse:

| File | Cosa ci metti dentro |
|---|---|
| `models/Adoption.js` | Classe di dominio: costruttore, `validate()` (tipo base/premium), `toJSON()`. |
| `repositories/AdoptionRepository.js` | Query Prisma: `findAll`, `findById`, `create`. |
| `services/AdoptionService.js` | Le regole: animale esiste? tipo valido? poi notifica. |
| `controllers/AdoptionController.js` | `getAll`, `getById`, `create` (legge `req.body`, risponde). |
| `routes/adoptionRoutes.js` | `GET /`, `GET /:id`, `POST /`. |
| `app.js` | Costruisci le dipendenze e **registra** `app.use('/api/adoptions', ...)`. |

### 6.4 — Gli endpoint da esporre

| Metodo | URL | Cosa fa |
|---|---|---|
| GET | `/api/adoptions` | Lista adozioni |
| GET | `/api/adoptions/:id` | Dettaglio di un'adozione |
| POST | `/api/adoptions` | Crea un'adozione (body: `sponsorName`, `animalId`, `type`) |

### 6.5 — Dove applicare i principi (con i rimandi agli step)
- **S (Step 1):** regole solo nel service, HTTP solo nel controller, query solo nel
  repository. Niente logica fuori posto.
- **O (Step 2):** per il messaggio diverso tra `base` e `premium`, **non** usare un
  `if`. Crea due classi (es. `AdozioneBase`, `AdozionePremium`) con un metodo
  `messaggioPerSponsor()`, esattamente come hai fatto con le `Diet`. Aggiungere un
  tipo nuovo (es. `vip`) dovrà voler dire "aggiungo una classe", non "modifico le
  altre".
- **D (Step 5):** il messaggio allo sponsor passa dal `Notifier` iniettato nel
  service, non da un `console.log` scritto a mano.

### 6.6 — Come capisci di aver finito (checklist + test)
Prova questi comandi: se rispondono come indicato, ci sei.

```bash
# Crea un'adozione Premium per l'animale 1
curl -X POST http://localhost:3000/api/adoptions \
  -H "Content-Type: application/json" \
  -d '{"sponsorName":"Mario","animalId":1,"type":"premium"}'
# Atteso: 201 Created + nel log un messaggio di ringraziamento "premium"

# Tipo non valido → deve dare 400
curl -i -X POST http://localhost:3000/api/adoptions \
  -H "Content-Type: application/json" \
  -d '{"sponsorName":"Mario","animalId":1,"type":"oro"}'

# Animale inesistente → deve dare 404
curl -i -X POST http://localhost:3000/api/adoptions \
  -H "Content-Type: application/json" \
  -d '{"sponsorName":"Mario","animalId":9999,"type":"base"}'

# Lista adozioni
curl http://localhost:3000/api/adoptions
```

- [ ] Le tre regole funzionano (201, 400, 404).
- [ ] Aggiungere un tipo `vip` non richiede di modificare `AdozioneBase`/`Premium`.
- [ ] Nessuna regola è finita nel controller; nessuna query fuori dal repository.

**Ultimo passo (il più importante):** scrivi qualche riga che spieghi *quale
principio hai applicato e dove*. Riuscire a spiegarlo è il segno che l'hai capito
davvero — molto più del semplice "funziona".

---

## 🧭 Metodo per ogni step (ripetilo sempre)

1. **Prova prima a immaginare la versione "sbagliata"** (l'if gigante, il log
   sparso): serve a sentire il problema.
2. **Applica il principio** seguendo i passi.
3. **Dimostra il vantaggio** aggiungendo qualcosa di nuovo *senza rompere* ciò che
   già funziona (sono gli esercizi 1.6, 2.7, ...).

> In una frase: **le classi ti danno mattoncini con dati e comportamenti; SOLID ti
> dice come incastrarli perché il muro non crolli quando aggiungi un piano.**

Buon lavoro! 🦁
