# 🚆 Deploy su un server remoto — variante **Railway** (con Docker Hub)

> 📍 **Sei qui: modulo 8 di 8** (l'ultimo) — **variante Railway**. È un'**alternativa**
> al modulo `080-DEPLOY-SERVER-REMOTO.md` (che usa *Render*): scegli **una** delle due
> piattaforme, non serve farle entrambe. Prima: `070-CICD-CON-REGISTRY.md`.
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Come il modulo 080, l'obiettivo è portare l'app su un **server esterno**, separato dal
tuo PC. Cambia solo la piattaforma: qui usiamo **Railway**. Il flusso è identico:

```
  build → push su Docker Hub (registry pubblico) → Railway scarica l'immagine e la avvia
```

> ⚖️ **Render o Railway?** Sono equivalenti per lo scopo della lezione.
> - **Render** (modulo 080): free tier con 750 ore/mese, il servizio **dorme** dopo 15
>   min di inattività (prima richiesta lenta). Redeploy con un semplice **URL** (deploy hook).
> - **Railway** (questo modulo): **$5 di credito** iniziale senza carta, il servizio
>   **non dorme** ma **consuma credito** finché è acceso (quindi il credito prima o poi
>   finisce). Redeploy con la **Railway CLI** + un token.
>
> Per un uso prolungato in classe, Render "dura" di più; Railway è comodo per una demo
> veloce e sempre reattiva.

---

## Passo 1 — Pubblico l'immagine su Docker Hub

Identico al modulo 080 (lo riassumo; per i dettagli e le note vedi lì). Serve un account
gratuito su `https://hub.docker.com`.

**1.1** Login:

```bash
docker login
```

**1.2** Costruisco per **`linux/amd64`** (necessario: i server usano quell'architettura;
su Mac Apple Silicon senza `--platform` costruiresti `arm64`):

```bash
cd zoo-backend
```

```bash
docker build --platform linux/amd64 -t <tuo-utente>/zoo-backend:1.0.0 .
```

**1.3** Pubblico:

```bash
docker push <tuo-utente>/zoo-backend:1.0.0
```

*Cosa mi aspetto:* su Docker Hub compare il repository `zoo-backend` con il tag `1.0.0`.

## Passo 2 — Creo il servizio su Railway (dall'immagine)

**2.1** Vai su `https://railway.com` e registrati con **GitHub** (il piano di prova dà
**$5 di credito senza carta**).

**2.2** **New Project → Deploy from Docker Image** (Railway sa scaricare immagini da
Docker Hub, GHCR, ecc.).

**2.3** Nel campo dell'immagine incolla:

```
docker.io/<tuo-utente>/zoo-backend:1.0.0
```

**2.4** Railway crea il servizio e **scarica l'immagine**. Parte l'entrypoint (migrazioni
+ server) come sempre.

> 🌱 Qui creo **un** servizio (la produzione). Nel **modulo 100** ne creerò un **secondo**
> identico per lo **staging**, nello stesso progetto (cambiano solo nome, tag e
> variabili): due ambienti separati guidati dai branch.

> ℹ️ **La porta.** Railway assegna una porta e la comunica all'app con la variabile
> `PORT`. La nostra app la rispetta già (`process.env.PORT`), quindi non devi
> configurare nulla.

## Passo 3 — Genero l'indirizzo pubblico e verifico

A differenza di Render, su Railway l'URL pubblico va **attivato**:

**3.1** Nel servizio: **Settings → Networking → Generate Domain**. Railway crea un
indirizzo tipo `https://zoo-backend-production-xxxx.up.railway.app`.

**3.2** Verifico:

```bash
curl https://zoo-backend-production-xxxx.up.railway.app/health
```

*Cosa mi aspetto:* `{"status":"ok",...}`. **L'app è online**, raggiungibile da Internet.

## Passo 4 — Aggiornamento automatico da CI (Railway CLI)

Railway non ha un "deploy hook" via URL come Render: il ri-deploy si fa con la sua
**CLI**, usando un **token** del progetto. L'idea: dopo aver pubblicato la nuova
immagine su Docker Hub, la pipeline chiede a Railway di **ri-deployare** (Railway
riscarica l'immagine).

**4.1** Creo un token: su Railway, nelle impostazioni del **progetto → Tokens**, genero
un **Project Token** e lo copio.

**4.2** In Gitea, nel repo `zoo-backend`: **Settings → Actions → Secrets**. Aggiungo:

- `DOCKERHUB_USER` = username Docker Hub
- `DOCKERHUB_TOKEN` = access token Docker Hub
- `RAILWAY_TOKEN` = il Project Token di Railway
- `RAILWAY_SERVICE` = il nome del servizio su Railway (es. `zoo-backend`)

**4.3** Copio in `.gitea/workflows/deploy.yml` il contenuto di
`devops-lezione/workflows/deploy-dockerhub-railway.yml`. In sintesi fa:

```yaml
steps:
  - uses: actions/checkout@v4
  - run: echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USER" --password-stdin
  - run: docker build --platform linux/amd64 -t "$DOCKERHUB_USER/zoo-backend:latest" .
  - run: docker push "$DOCKERHUB_USER/zoo-backend:latest"
  - run: npm i -g @railway/cli && railway redeploy --service "$RAILWAY_SERVICE" --yes
```

`railway redeploy` usa il `RAILWAY_TOKEN` (variabile d'ambiente) per sapere su quale
progetto lavorare, senza login interattivo.

**4.4** Committo e faccio push: in **Actions** vedo build → push su Docker Hub →
`railway redeploy`. Railway riscarica l'immagine aggiornata e riavvia il servizio.
**Da adesso: push → l'app online si aggiorna da sola.**

---

## ⚠️ Cose da sapere

1. **Il credito si consuma.** Il servizio resta acceso e "mangia" i $5 di prova finché è
   attivo: prima o poi finiscono e va aggiunto un piano. Per una demo va benissimo; per
   tenerlo acceso a lungo, valuta Render (modulo 080).
2. **Dati non persistenti (SQLite).** Come su Render, il filesystem è effimero: a ogni
   redeploy il `dev.db` riparte da zero. Per dati veri, Railway offre **volumi** e
   **PostgreSQL gestito** (aggancio al passaggio a Postgres visto lato app): lì
   `DATABASE_URL` diventa un **segreto**, da mettere nelle *Variables* di Railway, non
   nell'immagine.
3. **Architettura `amd64`.** Ricordati il `--platform linux/amd64` quando costruisci da
   Mac Apple Silicon.

---

## 🔗 Collegamento con le slide «Architetture Cloud»

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| **Modelli PaaS** (slide #6-7) | Railway è una **PaaS**: gli do l'immagine, ci pensa lei a eseguirla. |
| **CI/CD — Deployment continuo** (slide #10) | push → build → push su Docker Hub → `railway redeploy`. |
| **Registry / distribuzione dell'immagine** | Docker Hub come registry pubblico raggiungibile da Internet. |
| **Sicurezza (Zero-Trust)** | Il CI non tocca la macchina di produzione: pubblica l'immagine e la piattaforma la esegue. |

---

## 🎉 Hai chiuso il cerchio del DevOps

Come per la variante Render, sei arrivato ad avere l'app **online su un server esterno**,
aggiornata da sola a ogni push, con CI e produzione **separati**. Che tu abbia scelto
Render o Railway, il concetto è identico: *build → push su un registry pubblico → la
piattaforma scarica ed esegue*. 🚀
