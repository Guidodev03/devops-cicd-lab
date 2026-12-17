# 🌿 Git — versionare il codice, spiegato da zero

> 📍 **Sei qui: modulo 1 di 8.** Panoramica: `../00-INIZIA-DA-QUI.md`.
> Dopo questo → `020-GITEA-SU-DOCKER.md` (mettere il codice su un server Git).

Questo modulo non dà nulla per scontato. Lavoreremo **sempre sullo stesso
progetto**, `zoo-backend`: non si cambia mai progetto. La prima parte è teoria (3
concetti), poi c'è la parte pratica in **9 Passi**: ogni comando va dato **uno alla
volta**, premendo Invio e leggendo cosa risponde il terminale prima di passare al
successivo.

---

# Parte teorica (leggi prima di iniziare)

## Cos'è Git e perché ti serve

Immagina di salvare una tesi così: `tesi.doc`, `tesi_v2.doc`, `tesi_finale.doc`,
`tesi_finale_VERA.doc`… Un disastro: non sai cosa è cambiato e in due vi
sovrascrivete. **Git risolve questo:** tiene la **cronologia** del progetto. Ogni
salvataggio (un *commit*) registra cosa è cambiato, quando e chi. Pensa ai **punti
di salvataggio di un videogioco**: i commit sono quelli, per il codice.

## Glossario (tienilo a portata)

- **Repository (repo)** — la cartella di un progetto messa "sotto Git", con la cronologia.
- **Commit** — un punto di salvataggio: foto del progetto + messaggio.
- **Working directory** — la cartella così come la modifichi adesso.
- **Staging area** — la "sala d'attesa": scegli *cosa* entra nel prossimo commit.
- **Branch (ramo)** — una linea di lavoro parallela **dentro lo stesso progetto**.
- **`main`** — il branch principale, quello "ufficiale".
- **`HEAD`** — un segnalibro: "dove sei adesso".

## Le tre "zone" di Git (il concetto chiave)

```
   WORKING DIRECTORY        STAGING AREA              REPOSITORY (.git)
   (dove modifichi)         (la "sala d'attesa")      (la cronologia salvata)
        │                        │                          │
        │   git add <file>       │      git commit          │
        └───────────────────────▶└─────────────────────────▶│
```

Analogia del **pacco da spedire**: la working directory è la scrivania; `git add`
mette nel **pacco** ciò che vuoi spedire ora; `git commit` **chiude e spedisce** il
pacco, che diventa un punto fisso nella cronologia.

---

# Parte pratica (i 9 Passi)

> 🔎 **Come si legge questa parte.** Ogni riquadro grigio è **un comando solo**:
> scrivilo (o copialo) nel terminale, premi **Invio**, guarda cosa appare, poi vai
> al comando dopo. Non incollare più comandi insieme.
>
> 🔎 **Promemoria:** restiamo sempre nella cartella `zoo-backend`. Non cambieremo
> mai progetto. `git switch`, più avanti, cambia **branch**, non progetto.

---

## Passo 1 — Apri il terminale e controlla Git

Apri il terminale: **Windows** → app **Ubuntu (WSL)**; **Mac** → app **Terminale**;
**Linux** → il tuo terminale.

**1.1** Scrivi questo comando e premi Invio:

```bash
git --version
```

*Cosa fa:* controlla che Git sia installato.
*Cosa vedi:* un numero, es. `git version 2.40.1`. Se invece dice "command not
found", installa Git: Windows/Linux `sudo apt install git`; Mac `brew install git`
(o accetta il popup di macOS).

**1.2** Solo la primissima volta, imposta il tuo nome (la "firma" nei commit):

```bash
git config --global user.name "Mario Rossi"
```

**1.3** E la tua email:

```bash
git config --global user.email "mario@example.com"
```

*Cosa fa:* questi due comandi non stampano nulla. È normale: hanno solo salvato i
tuoi dati.

---

## Passo 2 — Entra nel progetto e crea il repository

**2.1** Entra nella cartella del progetto:

```bash
cd zoo-backend
```

*Cosa fa:* `cd` ("change directory") ti sposta dentro `zoo-backend`. Ora i comandi
che dai valgono per questo progetto.

**2.2** Inizializza Git:

```bash
git init
```

*Cosa fa:* crea una cartella nascosta `.git/` (il "cervello" di Git, non toccarla).
Ora `zoo-backend` è un **repository**.
*Cosa vedi:* un messaggio tipo *"Initialized empty Git repository..."*.

**2.3** Chiedi a Git lo stato:

```bash
git status
```

*Cosa vedi:* *"No commits yet"* e una lista di file in **rosso** sotto *Untracked
files* (= file che Git vede ma non sta ancora seguendo).

> 💡 `git status` è il comando che userai di più: "dove sono e cosa sta
> succedendo". Nel dubbio, lancialo.

---

## Passo 3 — Configura il `.gitignore`

Il progetto zoo ha già un file `.gitignore` con dentro:

```gitignore
node_modules/
.env
*.db
```

*Perché:* `node_modules/` si ricrea con `npm install`; `.env` contiene **segreti**;
i `*.db` sono dati locali. Regola: **versiona il codice, non ciò che si rigenera o
è segreto.** Non devi dare comandi qui: ti basta sapere che questi file Git li
ignora.

---

## Passo 4 — Il primo commit

**4.1** Metti tutti i file nel "pacco" (staging):

```bash
git add .
```

*Cosa fa:* il `.` significa "tutto in questa cartella" (rispettando `.gitignore`).
Non stampa nulla: è normale.

**4.2** Controlla che siano pronti:

```bash
git status
```

*Cosa vedi:* ora i file sono in **verde** sotto *Changes to be committed*.

**4.3** Salva il commit:

```bash
git commit -m "Primo commit: zoo backend iniziale"
```

*Cosa fa:* `-m` è il **messaggio** del commit (descrive cosa hai fatto).
*Cosa vedi:* un riepilogo con quanti file sono stati salvati.

**4.4** Guarda la cronologia:

```bash
git log --oneline
```

*Cosa vedi:* una riga con un codice (es. `a1b2c3d`, l'**hash** = id del commit) e
il tuo messaggio. **Hai il primo punto di salvataggio.**

---

## Passo 5 — Il ciclo di lavoro (modifico → add → commit)

Questo ciclo lo ripeterai sempre. Lo proviamo modificando un file qualsiasi del
progetto: usiamo `README.md` perché è comodo.

**5.1** Apri `README.md` con un editor (VS Code, oppure nel terminale `nano
README.md`), aggiungi una riga qualsiasi e **salva**. (Con nano: scrivi, poi
`Ctrl+O` Invio per salvare e `Ctrl+X` per uscire.)

**5.2** Guarda cosa è cambiato:

```bash
git status
```

*Cosa vedi:* `README.md` in **rosso**, come *modified* (modificato).

**5.3** Mettilo in staging:

```bash
git add README.md
```

**5.4** Salva il commit:

```bash
git commit -m "Aggiorno il README"
```

**5.5** Verifica nello storico:

```bash
git log --oneline
```

*Cosa vedi:* ora i commit sono **due**.

> ⚡ **Scorciatoia (facoltativa):** per i file **già committati** almeno una volta,
> puoi fare add+commit con un solo comando: `git commit -am "messaggio"`. Per i
> file *nuovi* serve sempre `git add` prima.

---

## Passo 6 — Branch: lavorare senza rompere `main`

Nei team non si sviluppa direttamente su `main`: per ogni nuova funzionalità si
crea un **branch**, ci si lavora, e quando funziona lo si unisce a `main` (che così
resta sempre stabile).

> ⚠️ **Chiarimento importante:** `git switch` qui sotto **non cambia progetto** —
> siamo sempre in `zoo-backend`. Cambia **branch**: come passare da una "linea
> temporale" all'altra dello *stesso* progetto. Quando cambi branch, i file nella
> cartella si aggiornano per mostrarti quella versione.

**6.1** Crea un nuovo branch e spostati su di esso:

```bash
git switch -c feature/saluto
```

*Cosa fa:* `-c` ("create") crea il branch `feature/saluto` e ti ci porta dentro.
*Cosa vedi:* *"Switched to a new branch 'feature/saluto'"*. Ora `main` è intatto.

**6.2** Fai una modifica su un file del progetto: apri `src/server.js`, aggiungi una
riga di commento (es. `// ciao dal branch`) e **salva**.

**6.3** Mettila in staging:

```bash
git add src/server.js
```

**6.4** Salva il commit (sul branch):

```bash
git commit -m "Aggiungo un commento di saluto"
```

Ora dimostriamo che il branch è una **linea separata**. Faremo tre comandi, **uno
alla volta**:

**6.5** Elenca i branch e guarda su quale sei:

```bash
git branch
```

*Cosa vedi:* l'elenco dei branch; un **asterisco `*`** indica quello attuale (ora
`feature/saluto`).

**6.6** Torna al branch principale `main`:

```bash
git switch main
```

*Cosa fa:* ti riporta su `main`. *Cosa vedi:* *"Switched to branch 'main'"*. Apri
`src/server.js`: **il commento NON c'è** — perché vive solo sull'altro branch.

**6.7** Torna di nuovo sul branch della funzionalità:

```bash
git switch feature/saluto
```

*Cosa fa:* ti riporta su `feature/saluto`. Apri di nuovo `src/server.js`: **il
commento è ricomparso.**

> Hai visto? È **sempre lo stesso progetto, la stessa cartella**: a cambiare è solo
> *quale versione* (quale branch) stai guardando. `git switch <nome>` è il comando
> per spostarti tra i branch.

---

## Passo 7 — Merge: unire il branch in `main`

Quando la funzionalità è pronta, la porti dentro `main`. Tre comandi, uno alla volta.

**7.1** Spostati sul branch che deve **ricevere** le modifiche:

```bash
git switch main
```

**7.2** Unisci il branch della funzionalità:

```bash
git merge feature/saluto
```

*Cosa fa:* porta dentro `main` i commit di `feature/saluto`.
*Cosa vedi:* un messaggio di merge riuscito. Ora il commento c'è anche su `main`.

**7.3** Controlla lo storico:

```bash
git log --oneline
```

> Se i due branch avessero toccato la **stessa riga**, qui comparirebbe un
> *conflitto*: è esattamente quello che proviamo apposta nel Passo 8.

---

## Passo 8 — Un conflitto (creato apposta) e come si risolve

Un **conflitto** non è un errore: è Git che dice "due modifiche cambiano la stessa
riga, non so quale tenere — decidi tu". Lo creiamo nel modo più semplice: una
modifica su un **branch nuovo**, una modifica diversa **sulla stessa riga** su
`main`, poi `merge`. Segui i comandi **uno alla volta**.

**8.1** Assicurati di essere su `main`:

```bash
git switch main
```

**8.2** Crea un branch nuovo e spostati su di esso:

```bash
git switch -c feature/titolo
```

*Cosa vedi:* *"Switched to a new branch 'feature/titolo'"*.

**8.3** Apri `README.md` e cambia la **prima riga** in:

```
# Zoo API - versione B
```

Salva il file.

**8.4** Salva questa modifica con un commit (sul branch):

```bash
git commit -am "README versione B"
```

**8.5** Torna sul branch principale `main`:

```bash
git switch main
```

*Nota:* qui `README.md` è ancora come prima — la "versione B" vive solo sull'altro
branch.

**8.6** Apri `README.md` e cambia la **stessa prima riga**, ma in modo diverso:

```
# Zoo API - versione A
```

Salva il file.

**8.7** Committa questa modifica su `main`:

```bash
git commit -am "README versione A"
```

Ora le due linee di lavoro sono "litigiose": `main` dice *versione A*,
`feature/titolo` dice *versione B*, **sulla stessa riga**.

**8.8** Prova a unire il branch dentro `main`:

```bash
git merge feature/titolo
```

*Cosa vedi:* Git si ferma e scrive **CONFLICT** (in `README.md`). È voluto: non può
scegliere lui.

**8.9** Apri `README.md`: troverai dei **marcatori** messi da Git:

```
<<<<<<< HEAD
# Zoo API - versione A
=======
# Zoo API - versione B
>>>>>>> feature/titolo
```

Si leggono così:
- da `<<<<<<< HEAD` a `=======` → la versione **attuale** (di `main`).
- da `=======` a `>>>>>>> feature/titolo` → la versione **in arrivo** (del branch).

**8.10** Ora **risolvi il conflitto**: significa decidere quale versione della riga
tenere e lasciare il file **senza** i marcatori di Git. Hai due modi — scegline uno.

---

### 🅰️ Modo 1 — A mano (con qualsiasi editor)

Quello che vedi adesso nel file (PRIMA):

```
<<<<<<< HEAD
# Zoo API - versione A
=======
# Zoo API - versione B
>>>>>>> feature/titolo
```

Devi trasformarlo in questo (DOPO): tieni **solo** la riga che vuoi e **cancella le
tre righe** `<<<<<<< HEAD`, `=======`, `>>>>>>> feature/titolo`. Esempio, se vuoi
tenere la versione A:

```
# Zoo API - versione A
```

In pratica, riga per riga:
1. cancella la riga `<<<<<<< HEAD`;
2. cancella la riga `# Zoo API - versione B` (quella che NON vuoi);
3. cancella la riga `=======`;
4. cancella la riga `>>>>>>> feature/titolo`.

Resta solo `# Zoo API - versione A`. **Salva il file.** (Importante: non deve più
esserci nessun `<`, `=` o `>` di troppo nel file.)

---

### 🅱️ Modo 2 — Con VS Code (consigliato se lo usi)

VS Code riconosce il conflitto e te lo mostra **a colori**, con dei pulsanti
cliccabili **sopra** la riga `<<<<<<< HEAD`:

- **Accept Current Change** → tiene la versione **attuale** (quella di `main` =
  *versione A*).
- **Accept Incoming Change** → tiene la versione **in arrivo** (del branch =
  *versione B*).
- **Accept Both Changes** → le tiene **entrambe** (una sotto l'altra).
- **Compare Changes** → te le mostra affiancate per decidere.

Passi:
1. Apri `README.md` in VS Code (lo trovi anche evidenziato nel pannello *Source
   Control*, sezione *Merge Changes*).
2. Clicca **Accept Current Change** (per tenere la *versione A*).
3. VS Code rimuove da solo i marcatori e lascia la riga giusta.
4. **Salva** con `Ctrl+S` (Mac: `Cmd+S`).

> 💡 In VS Code i pulsanti fanno esattamente ciò che faresti a mano nel Modo 1:
> scelgono una versione e cancellano i marcatori per te.

---

**8.11** Dì a Git che hai risolto quel file:

```bash
git add README.md
```

**8.12** Chiudi il conflitto con un commit:

```bash
git commit -m "Risolvo il conflitto sul titolo"
```

Fatto: il merge è completato. **Lezione:** quando due modifiche toccano la stessa
riga, decidi tu — Git non indovina, te lo chiede.

---

## Passo 9 — Tag: dare un nome alle versioni

**9.1** Metti un'etichetta di versione al punto attuale:

```bash
git tag v1.0.0
```

**9.2** Elenca i tag:

```bash
git tag
```

*Cosa vedi:* `v1.0.0`. I tag servono nei deploy ("metti online la **v1.0.0**").
Convenzione dei numeri: *major.minor.patch* (es. `v1.2.3`).

---

# Extra

## "Ho sbagliato qualcosa?" — reti di sicurezza

- **Ho messo un file in staging per sbaglio** (lo tolgo dal "pacco", senza perdere
  le modifiche):

  ```bash
  git restore --staged <file>
  ```

- **Voglio buttare le modifiche non ancora committate di un file** (⚠️ le perdi):

  ```bash
  git restore <file>
  ```

> Finché hai fatto **commit**, è quasi impossibile perdere il lavoro: c'è sempre un
> punto a cui tornare. Per questo si committa spesso.

## Riepilogo dei comandi

```bash
git --version                          # Git è installato?
git config --global user.name "..."    # la tua firma nei commit
git init                               # crea il repository
git status                             # cosa è cambiato / dove sono
git add <file>                         # metti un file in staging
git add .                              # metti tutto in staging
git commit -m "messaggio"              # salva un commit
git commit -am "messaggio"             # add + commit (file già tracciati)
git log --oneline                      # cronologia compatta
git switch -c <branch>                 # crea un branch e ci si sposta
git switch <branch>                    # cambia branch (NON progetto)
git branch                             # elenca i branch (* = dove sei)
git merge <branch>                     # unisci un branch nel corrente
git tag v1.0.0                         # etichetta una versione
git restore --staged <file>            # togli dallo staging
git restore <file>                     # annulla modifiche non committate
```

---

## 🔗 Collegamento con le slide «Architetture Cloud»

Git sembra lontano dal cloud, ma è la **base** su cui poggiano tanti concetti delle
slide del corso *Architetture Cloud*. Questa mappa collega ciò che hai imparato con
la teoria:

| Concetto nelle slide | Collegamento con questo modulo |
|---|---|
| **CI/CD — Deployment continuo** (slide #10) | Il versionamento (commit, branch, push) è il **prerequisito**: senza una cronologia tracciata non esiste un deploy automatico, *ripetibile e affidabile*. È il primo mattone della catena che costruiamo nel modulo 040. |
| **Affidabilità / ripetibilità** (slide #10) | `.gitignore` e i commit rendono il progetto **riproducibile** su qualsiasi macchina: chiunque clona il repo ottiene lo stesso codice. |
| **Alta osservabilità** (slide #7) | La cronologia di Git (chi ha cambiato cosa e quando) è una forma di **tracciabilità** delle modifiche — lo stesso spirito di logging e tracing nel cloud. |

➡️ Ora hai un repository **locale** con cronologia, branch, conflitti e tag — tutto
nello stesso progetto. Nel prossimo modulo lo colleghiamo a un server **remoto**
(Gitea) → `020-GITEA-SU-DOCKER.md`.
