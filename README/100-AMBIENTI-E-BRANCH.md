# 🌱 Ambienti multipli e strategia dei branch (staging + produzione)

> 📍 **Modulo avanzato** (dopo il percorso 010 → 080). Prerequisito: aver fatto il
> **modulo 080** (immagine su Docker Hub + deploy su Render) **oppure 080b** (Railway),
> perché qui creiamo **due** deploy. Panoramica: `../00-INIZIA-DA-QUI.md`.

Finora c'era **un solo posto** dove va l'app: la "produzione". Ma provare le novità
direttamente in produzione è pericoloso: se qualcosa si rompe, lo vedono subito gli
utenti. In questo modulo creo **due ambienti** (staging e produzione) e faccio decidere
**ai branch di Git** cosa finisce dove. Prima capisco *perché*, poi lo costruisco passo
per passo (indicando **sempre quale file aprire**).

---

## Parte 1 — Cosa sono gli "ambienti" (e perché servono)

Un **ambiente** è una copia dell'app che gira per uno scopo diverso. I tre classici:

```
  SVILUPPO (dev)      →  sul mio PC, mentre programmo
  STAGING             →  una copia "come la produzione", per PROVARE prima di rilasciare
  PRODUZIONE (prod)   →  quella VERA, che usano gli utenti
```

- **Staging** è la **palestra**: è (quasi) identico a produzione, ma se lo rompo non
  succede niente di grave. Ci provo le novità; colleghi e clienti le vedono lì.
- **Produzione** è il **palcoscenico**: ci arriva **solo** ciò che ha già superato
  staging.

> 💡 **Perché conviene / che vantaggio ho:** individuo i problemi **prima** che li vedano
> gli utenti. Un bug scoperto in staging costa un minuto; lo stesso bug scoperto in
> produzione costa una figuraccia (e magari una notte in piedi a sistemare). È la rete di
> sicurezza dei rilasci.

Gli ambienti hanno lo **stesso codice/immagine** ma **impostazioni diverse** (variabili e
segreti): database diverso, URL diversi, chiavi diverse.

> 💡 **Vantaggio della "stessa immagine, variabili diverse":** costruisco l'immagine
> **una volta sola** e la stessa identica scatola gira in staging e in produzione,
> cambiando solo la configurazione. Così sono **sicuro** che ciò che ho provato in
> staging è *identico* a ciò che va in produzione. È anche il motivo per cui i segreti
> stanno **fuori** dall'immagine (moduli 050/070).

---

## Parte 2 — La strategia dei branch (chi comanda cosa)

Il collegamento tra Git e gli ambienti è una regola sola: **un branch → un ambiente**.
Uso lo schema più adatto a imparare (una "Git Flow light"):

```
  feature/*  ──PR──▶  develop  ──▶  main
   (ci lavoro)        (STAGING)     (PRODUZIONE)
```

Passo per passo, il modo di lavorare:
1. Creo un branch `feature/...` e ci lavoro (come nel modulo 010).
2. Apro una **Pull Request** verso `develop` e la faccio rivedere (modulo 020).
3. Quando la PR è approvata, la unisco in **`develop`** → la pipeline deploya in
   **staging** → provo lì.
4. Se in staging è tutto ok, unisco `develop` in **`main`** → la pipeline deploya in
   **produzione**.

> 💡 **Perché questa regola / vantaggio:** guardando **solo il branch** so *esattamente*
> cos'è in produzione (`main`) e cosa sto provando (`develop`). Niente ambiguità, niente
> "ma questa modifica è online o no?".
>
> ⚠️ **Regola d'oro:** su `main` **non si spinge mai a mano**. Ci si arriva solo con un
> merge da `develop` già testato. `main` = "ciò che è in produzione, adesso".

---

## Parte 3 — Creo i DUE ambienti (staging e produzione)

**Non c'è niente di nuovo da imparare:** creare un servizio remoto lo sai già dal modulo
**080** (Render) o **080b** (Railway). Qui ripeto la **stessa procedura due volte** — una
per staging, una per produzione — cambiando solo **nome, tag dell'immagine, variabile
`APP_ENV` e Deploy Hook**. Uso due tag dell'immagine: `:staging` e `:prod`.

> 💡 **Perché due tag diversi:** così è **sempre chiaro** cosa gira dove. Se vedo il tag
> `:prod` sul servizio di produzione, sono tranquillo: nessuno per sbaglio ci ha messo
> una versione di prova.

> 🧩 **Quanti server remoti servono davvero? Due approcci — scegli in base alle risorse.**
> - **A) Due ambienti remoti (il più realistico).** Staging e produzione sono **due
>   servizi** sulla piattaforma. È quello descritto qui sotto. ⚠️ Free tier: su **Render**
>   i servizi Free "dormono" dopo 15 min, quindi due servizi convivono bene; su
>   **Railway** due servizi consumano il credito **più in fretta**.
> - **B) Staging in locale, produzione remota (più leggero).** Uso **un solo** server
>   remoto per la produzione (080) e come "staging" tengo il **deploy locale** del modulo
>   030 (`docker compose up` sul mio PC). Zero consumo extra. Ottimo per la classe: in tal
>   caso, qui sotto salta la creazione del servizio "staging".
>
> I passi seguono l'**approccio A** e usano **Render** come esempio; per **Railway** vedi
> il riquadro alla fine della parte.

### Passo 3.1 — Pubblico i due tag di partenza su Docker Hub

**Apri il terminale** nella cartella del progetto:

```bash
cd zoo-backend
```

Costruisco l'immagine con **entrambi** i tag in un colpo solo (sostituisci
`<tuo-utente>` col tuo username Docker Hub):

```bash
docker build --platform linux/amd64 -t <tuo-utente>/zoo-backend:staging -t <tuo-utente>/zoo-backend:prod .
```

*Perché `--platform linux/amd64`:* i server usano quell'architettura; su Mac Apple
Silicon senza questa opzione costruiresti `arm64` e il server non avvierebbe l'immagine.

Pubblico i due tag:

```bash
docker push <tuo-utente>/zoo-backend:staging
```

```bash
docker push <tuo-utente>/zoo-backend:prod
```

*Vantaggio:* ora sul registry ci sono due "scatole" etichettate, pronte per i due
ambienti.

### Passo 3.2 — Creo il servizio STAGING (nel browser, su Render)

Nel sito di Render (nessun file da toccare qui, è tutto nell'interfaccia web):
1. **New → Web Service → Existing Image**.
2. Immagine: `docker.io/<tuo-utente>/zoo-backend:staging`.
3. Piano **Free**, nome **`zoo-staging`**.
4. Nella sezione **Environment** del servizio aggiungo una variabile:
   `APP_ENV` = `staging`.
5. Genero l'URL (es. `https://zoo-staging.onrender.com`).
6. Vado in **Settings → Deploy Hook** e **copio l'URL** (mi servirà per la pipeline).

*Perché la variabile `APP_ENV`:* serve a far **riconoscere** l'ambiente all'app (lo uso
nel passo 3.4). *Perché il Deploy Hook:* è l'"interruttore" che la pipeline premerà per
dire a Render "riscarica l'immagine e riparti".

### Passo 3.3 — Creo il servizio PRODUZIONE

Ripeto identico il passo 3.2, ma:
- immagine `docker.io/<tuo-utente>/zoo-backend:prod`,
- nome **`zoo-prod`**,
- variabile `APP_ENV` = `production`,
- copio il **suo** Deploy Hook (è **diverso** da quello di staging!).

Ora ho **due app online separate**: due URL, due Deploy Hook, due `APP_ENV`.

> 💡 **In un progetto vero** qui cambieresti anche il `DATABASE_URL` (un database per
> staging, uno per produzione), le chiavi API, ecc. — sempre come **variabili
> d'ambiente**, mai dentro l'immagine.

### Passo 3.4 (consigliato) — Faccio "vedere" l'ambiente in `/health`

Per **provare i due ambienti in modo diverso** conviene distinguerli a colpo d'occhio.
Faccio in modo che la risposta di `/health` dica *in quale ambiente sono*.

👉 **Apri il file `src/app.ts`** (nel tuo progetto `zoo-backend`). Cerca il blocco che
definisce la rotta `/health` (assomiglia a `app.get('/health', ...)`) e **sostituiscilo**
con questo:

```ts
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    env: process.env.APP_ENV ?? 'local',   // 👈 staging / production / local
    timestamp: new Date().toISOString(),
  });
});
```

Poi **ricostruisco e ripubblico** i due tag (come nel passo 3.1). Da ora, chiamando i due
URL, vedrò `"env":"staging"` su uno e `"env":"production"` sull'altro.

> 💡 **Vantaggio:** so **sempre** su quale ambiente sto lavorando. Sembra un dettaglio, ma
> evita l'errore classico "credevo di essere in staging e invece stavo toccando la
> produzione".

### 🚆 Se hai scelto Railway (modulo 080b)

Stessa logica, nomi diversi. In **un unico progetto** Railway creo **due servizi**:
1. **Deploy from Docker Image** → immagine `:staging`, nome servizio `zoo-staging`,
   variabile `APP_ENV=staging`, poi **Generate Domain**.
2. Di nuovo **Deploy from Docker Image** → immagine `:prod`, nome `zoo-prod`,
   `APP_ENV=production`, **Generate Domain**.

Per la pipeline, invece dei Deploy Hook, uso la **Railway CLI** con un solo
`RAILWAY_TOKEN`: sceglie `--service zoo-staging` o `--service zoo-prod` in base al branch
(workflow pronto `deploy-staging-prod-railway.yml`).

---

## Parte 4 — Il branch decide l'ambiente (nella pipeline)

Ora collego tutto: a ogni push, la pipeline costruisce l'immagine col **tag giusto** e
"sveglia" il **Deploy Hook giusto**, **in base al branch**.

### Passo 4.1 — Creo il branch `develop`

Nel terminale, dalla cartella del progetto:

```bash
git switch -c develop
```

*Cosa fa:* crea il branch `develop` e ci si sposta. *Perché:* è il branch che
rappresenterà lo **staging**.

```bash
git push -u origin develop
```

*Cosa fa:* lo pubblica su Gitea (così anche il server Git lo conosce).

### Passo 4.2 — Metto i "secret" (le credenziali) su Gitea

Nel browser, nel repo `zoo-backend` su Gitea: **Settings → Actions → Secrets → Add
Secret**. Aggiungo:

- `DOCKERHUB_USER` = il mio username Docker Hub
- `DOCKERHUB_TOKEN` = un access token di Docker Hub
- `RENDER_HOOK_STAGING` = il Deploy Hook del servizio **staging** (passo 3.2)
- `RENDER_HOOK_PROD` = il Deploy Hook del servizio **produzione** (passo 3.3)

*Perché nei secret e non nel file:* le credenziali e gli hook **non** devono finire nel
codice (che è su Git, visibile). Nei secret sono cifrati e non compaiono nei log.

> 🚆 **Su Railway** i due hook non servono: metti un solo secret `RAILWAY_TOKEN` (più
> `DOCKERHUB_*`) e usa il workflow `deploy-staging-prod-railway.yml`.

### Passo 4.3 — Creo il file del workflow nel progetto

👉 Nel tuo progetto `zoo-backend`, **crea (o sostituisci) il file
`.gitea/workflows/deploy.yml`** con il contenuto di
`devops-lezione/workflows/deploy-staging-prod.yml` (o la variante `...-railway.yml` se usi
Railway). Il cuore del file è questo: guarda **quale branch** ha fatto scattare la
pipeline e sceglie tag + hook di conseguenza:

```yaml
on:
  push:
    branches: [ develop, main ]   # ascolto DUE branch

# ...poi, in un unico passo:
#   se il branch è "main"  → TAG=prod,    HOOK=RENDER_HOOK_PROD    (PRODUZIONE)
#   altrimenti (develop)   → TAG=staging, HOOK=RENDER_HOOK_STAGING (STAGING)
#   → build immagine :$TAG → push su Docker Hub → curl del $HOOK giusto
```

*Perché "un branch → tag + hook":* è tutta qui la magia degli ambienti multipli. Lo
stesso identico file gestisce **entrambi** gli ambienti, decidendo in automatico in base
a dove ho spinto il codice. *Vantaggio:* zero copia-incolla di pipeline separate, zero
rischio di deployare in produzione quando volevo lo staging.

### Passo 4.4 — Provo lo staging

Salvo il file del workflow, poi (essendo sul branch `develop`):

```bash
git add .gitea/workflows/deploy.yml
```

```bash
git commit -m "CI/CD: deploy su staging e produzione per branch"
```

```bash
git push
```

*Cosa mi aspetto:* su Gitea, scheda **Actions**, parte la pipeline; costruisce l'immagine
`:staging`, la pubblica e chiama il Deploy Hook di staging. Dopo un po' l'URL di staging
mostra la novità. **La provo lì, in tutta tranquillità.**

### Passo 4.5 — Promuovo in produzione

Quando in staging è tutto ok, "promuovo" unendo `develop` in `main`:

```bash
git switch main
```

```bash
git merge develop
```

```bash
git push
```

*Cosa fa:* il push su `main` fa ripartire la **stessa** pipeline, ma stavolta con
`:prod` e l'hook di produzione → deploy in **produzione**. 🎉

> ✅ **Verifica finale:** apri i due URL e chiama `/health`. Vedi `"env":"staging"` su uno
> e `"env":"production"` sull'altro: **due ambienti, gestiti dallo stesso codice ma
> instradati dal branch.**

---

## Parte 5 — Le anteprime sulle Pull Request (preview)

Il livello più comodo per i team: ogni **Pull Request** ottiene un ambiente
**temporaneo** (una "preview") con un URL usa-e-getta; i colleghi provano la novità
**prima** del merge, e quando la PR si chiude l'ambiente sparisce. Piattaforme come Render
e Railway lo offrono in automatico collegando il repo.

> 💡 **Vantaggio:** la review non è più solo "leggo il codice", ma "clicco l'app della
> PR". Per la nostra lezione è un extra, ma il concetto conta: **ogni proposta di modifica
> può avere il suo ambiente**, isolato dalla produzione.

---

## Il flusso completo, in una riga

```
  feature/x ──PR──▶ develop ──(pipeline :staging)──▶ STAGING ──provo──▶ main ──(pipeline :prod)──▶ PRODUZIONE
   (lavoro)         (merge)                          (URL staging)      (merge)                     (URL prod)
```

---

## 🔗 Collegamento con le slide «Architetture Cloud»

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| **CI/CD — Deployment continuo** (slide #10) | Deploy automatico, ma "instradato" verso l'ambiente giusto dal branch. |
| **Zero-downtime / rilasci sicuri** (slide #3) | Staging + PR preview servono a **provare prima** di toccare la produzione. |
| **Affidabilità / ripetibilità** (slide #10) | Stessa immagine in tutti gli ambienti, cambiano solo le variabili. |

---

## Cosa hai imparato (e che vantaggi porta)

Due **ambienti reali** collegati ai **branch**: si lavora su `feature/*`, si prova in
**staging** (`develop`), si rilascia in **produzione** (`main`) — mai spingendo a mano su
`main`. La **stessa immagine** gira ovunque; cambiano solo le **variabili** (e il tag che
la pipeline sceglie in base al branch). Il vantaggio, in una frase: **rilasci spesso ma
con serenità**, perché ogni novità viene provata in un posto sicuro prima di arrivare
agli utenti.
