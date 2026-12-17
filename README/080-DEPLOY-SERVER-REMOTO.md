# ☁️ Deploy su un server remoto — variante **Render** (con Docker Hub)

> 📍 **Sei qui: modulo 8 di 8** (l'ultimo) — **variante Render**. Esiste una variante
> equivalente su un'altra piattaforma: `080b-DEPLOY-RAILWAY.md` (*Railway*). **Scegline
> una**, non serve farle entrambe. Prima: `070-CICD-CON-REGISTRY.md`.
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Finora c'è stato un "trucco" comodo ma poco realistico: **CI e produzione erano lo
stesso PC** (il tuo). È proprio questo che rendeva delicato tutto il discorso sul
docker socket e sulla sicurezza. In questo modulo facciamo il salto vero:
**mettiamo l'app su un server esterno**, separato dalla nostra macchina.

Il flusso reale, finalmente, è questo:

```
  build → push su un registry PUBBLICO (Docker Hub) → una piattaforma esterna fa il PULL e avvia l'app
```

Nessun server da amministrare a mano: usiamo una **piattaforma gestita** (*Render*) che
prende la nostra immagine da Docker Hub e la fa girare, dandoci un indirizzo pubblico
(`https://...`). È anche la risposta pulita al problema del socket: **il CI non tocca
la macchina di produzione** — pubblica l'immagine e la piattaforma la esegue.

> ❓ **Perché Docker Hub e non il registry di Gitea?** Il registry di Gitea vive su
> `localhost:3030`, cioè **solo sul tuo PC**: un server esterno non può raggiungerlo.
> Per farsi scaricare l'immagine da fuori serve un registry **pubblico**, e **Docker
> Hub** è gratuito per le immagini pubbliche. È lo stesso concetto del modulo 060, solo
> con un magazzino raggiungibile da Internet.

---

## Passo 1 — Account e repository su Docker Hub

**1.1** Vai su `https://hub.docker.com` e crea un account gratuito (serve solo una
email). Segnati il tuo **username** Docker Hub: lo userò nel nome dell'immagine.

**1.2** Non devi creare il repository a mano: al primo `docker push` viene creato in
automatico come **pubblico**. (Se vuoi, puoi crearlo prima da *Repositories → Create*.)

## Passo 2 — Pubblico l'immagine su Docker Hub

**2.1** Faccio il login a Docker Hub dal terminale:

```bash
docker login
```

*Cosa fa:* chiede **Username** e **Password** (o un *access token* creato in Docker Hub
→ *Account Settings → Security*). *Cosa mi aspetto:* `Login Succeeded`.

**2.2** Costruisco l'immagine col nome per Docker Hub. Il nome è
`<tuo-utente-dockerhub>/zoo-backend:1.0.0`. **Importante:** la costruisco per
l'architettura **`linux/amd64`**, perché è quella che usano i server (e Render). Se sei
su Mac con chip Apple (M1/M2/M3) senza `--platform` costruiresti `arm64` e il server
non riuscirebbe ad avviarla.

```bash
cd zoo-backend
```

```bash
docker build --platform linux/amd64 -t <tuo-utente>/zoo-backend:1.0.0 .
```

**2.3** La pubblico:

```bash
docker push <tuo-utente>/zoo-backend:1.0.0
```

*Cosa mi aspetto:* i layer che si caricano, poi il `sha256:`. Verifico su
`https://hub.docker.com`: nel mio profilo trovo il repository `zoo-backend` con il tag
`1.0.0`. 🎉 L'immagine è pubblica e raggiungibile da qualsiasi server.

## Passo 3 — Creo il servizio su Render (dall'immagine)

**3.1** Vai su `https://render.com` e registrati con **GitHub/Google** (il free tier
**non richiede la carta di credito**).

**3.2** In alto: **New → Web Service**. Scegli l'opzione **"Existing Image"** (immagine
esistente), non "dal repository Git".

**3.3** Nel campo dell'immagine incolla:

```
docker.io/<tuo-utente>/zoo-backend:1.0.0
```

**3.4** Scegli il piano **Free**, dai un nome al servizio e premi **Create / Deploy**.

> ℹ️ **La porta la gestisce Render.** Render assegna una porta e la comunica all'app
> tramite la variabile `PORT`. La nostra app la rispetta già (`process.env.PORT`),
> quindi non devi configurare niente. Non serve nemmeno pubblicare porte: ci pensa la
> piattaforma, che ti dà un URL `https://...`.

*Cosa mi aspetto:* Render **scarica l'immagine da Docker Hub**, avvia il container
(parte l'entrypoint, applica le migrazioni, avvia il server) e dopo un po' il servizio
risulta **Live**.

> 🌱 Qui creo **un** servizio (la produzione). Nel **modulo 100** ne creerò un **secondo**
> identico per lo **staging**, con la stessa identica procedura (cambiano solo nome, tag
> e variabili): così avrò due ambienti separati guidati dai branch.

## Passo 4 — Verifico che sia online (davvero, da Internet)

Render mi dà un indirizzo tipo `https://zoo-backend-xxxx.onrender.com`. Lo provo dal
browser o da terminale:

```bash
curl https://zoo-backend-xxxx.onrender.com/health
```

*Cosa mi aspetto:* `{"status":"ok",...}`. **L'app è online su un server esterno**,
raggiungibile da chiunque. Provo anche `/api/animals`.

> ⏳ **Prima chiamata lenta?** È normale sul piano Free: dopo 15 minuti senza traffico
> il servizio "si addormenta"; alla richiesta successiva si risveglia in ~1 minuto. In
> produzione vera si usa un piano che resta sempre acceso.

## Passo 5 — Aggiornamento automatico: il Deploy Hook

I servizi Render creati **da immagine** non si aggiornano da soli quando pubblico una
nuova versione su Docker Hub: vanno "svegliati". Render offre un **Deploy Hook**: un URL
segreto che, se chiamato, fa ripartire il deploy (Render riscarica l'immagine).

**5.1** Nel servizio su Render: **Settings → Deploy Hook** → copia l'URL (assomiglia a
`https://api.render.com/deploy/srv-xxxx?key=yyyy`).

**5.2** L'idea: dopo aver pubblicato la nuova immagine su Docker Hub, "chiamo" quell'URL
e Render riscarica e riavvia:

```bash
curl -X POST "https://api.render.com/deploy/srv-xxxx?key=yyyy"
```

Nel prossimo passo lo faccio fare **alla pipeline**, così tutto è automatico.

## Passo 6 — CI/CD completo: push su Docker Hub + deploy su Render

Metto insieme tutto: a ogni push, la pipeline costruisce l'immagine, la pubblica su
Docker Hub e poi chiama il Deploy Hook di Render.

**6.1** In Gitea, nel repo `zoo-backend`: **Settings → Actions → Secrets**. Aggiungo tre
secret:

- `DOCKERHUB_USER` = il mio username Docker Hub
- `DOCKERHUB_TOKEN` = un *access token* di Docker Hub (Account Settings → Security)
- `RENDER_DEPLOY_HOOK` = l'URL del Deploy Hook (Passo 5)

**6.2** Copio in `.gitea/workflows/deploy.yml` il contenuto di
`devops-lezione/workflows/deploy-dockerhub-render.yml`. In sintesi fa:

```yaml
steps:
  - uses: actions/checkout@v4
  - run: echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USER" --password-stdin
  - run: docker build --platform linux/amd64 -t "$DOCKERHUB_USER/zoo-backend:latest" .
  - run: docker push "$DOCKERHUB_USER/zoo-backend:latest"
  - run: curl -fsS -X POST "$RENDER_DEPLOY_HOOK"   # sveglia Render → riscarica e riavvia
```

**6.3** Committo e faccio push. In **Actions** vedo la pipeline: build → push su Docker
Hub → chiamata al deploy hook. Poco dopo, su Render, parte un nuovo deploy con l'immagine
aggiornata. **Da adesso: push → e l'app in produzione si aggiorna da sola.**

---

## ⚠️ Tre cose da sapere (importanti)

1. **I dati non sono persistenti (SQLite).** Il filesystem del piano Free è
   **effimero**: a ogni redeploy/riavvio il file `dev.db` riparte da zero. Per una demo
   va bene, ma per dati **veri** serve un database gestito (Render offre PostgreSQL
   gratuito). È esattamente il motivo del passaggio a PostgreSQL visto lato app: in
   produzione l'app punterebbe a un DB gestito tramite `DATABASE_URL` (che lì **è** un
   segreto, quindi si mette nelle *Environment* di Render, non nell'immagine).
2. **Architettura `amd64`.** Ricordati il `--platform linux/amd64` quando costruisci da
   Mac Apple Silicon, altrimenti Render non avvia l'immagine.
3. **Cold start.** Sul Free il servizio dorme dopo 15 minuti: la prima richiesta è
   lenta. Normale.

## 🔁 Alternative alla piattaforma

- **Railway** (`railway.com`): $5 di credito iniziale, **senza carta**, ma è un trial a
  tempo/credito (poi diventa a pagamento). Deploya anche lui da immagine.
- **Fly.io**: comodo tecnicamente, ma nel 2026 il free tier è di fatto finito — richiede
  **carta** e un trial breve. Lo cito per completezza.
- **VM cloud reale** (es. Oracle Always Free) + deploy via **SSH**: più "vero" e
  istruttivo (impari SSH, `docker compose` sul server), ma ogni studente deve creare un
  account cloud. Ottimo come approfondimento facoltativo.

---

## 🔗 Collegamento con le slide «Architetture Cloud»

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| **Modelli PaaS** (slide #6-7) | Render è una **PaaS**: gli do l'immagine, ci pensa lei a farla girare (niente server da gestire). |
| **CI/CD — Deployment continuo** (slide #10) | push → build → push su Docker Hub → deploy automatico su un server esterno. |
| **Registry / distribuzione dell'immagine** | Docker Hub come registry **pubblico**, raggiungibile da Internet. |
| **Sicurezza (Zero-Trust)** | Il CI **non** ha accesso alla macchina di produzione: pubblica l'immagine e la piattaforma la esegue. È la soluzione "pulita" al problema del docker socket del modulo 040. |

---

## 🎉 Hai chiuso il cerchio del DevOps

Dal codice sul tuo PC fino a un'app **online su un server esterno**, aggiornata da sola
a ogni push:

```
Git → Gitea → file Docker → deploy locale → CI/CD → Docker → registry → CI/CD+registry → DEPLOY REMOTO
```

Adesso CI e produzione sono **separati**, l'immagine viaggia su un registry pubblico e la
piattaforma la esegue. È il flusso reale che si usa nei progetti veri. 🚀
