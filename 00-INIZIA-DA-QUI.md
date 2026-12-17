# 👋 Inizia da qui — Lezione DevOps: Git, Docker, Deploy e CI/CD

In questa lezione chiudi il cerchio: hai **costruito** l'app (zoo backend), ora
impari a **versionarla** (Git), **ospitarla** su un server Git (Gitea), capire
**Docker**, **deployarla** e arrivare alla **CI/CD** con un **container registry** —
fino al deploy automatico a ogni push, con rollback.

L'app di riferimento è **`zoo-backend`** (la versione Node con Docker), già pronta
per il deploy (ha Dockerfile e docker-compose). I documenti sono nella cartella
**`README/`** e vanno letti **in quest'ordine**.

---

## 📚 L'ordine di lettura (8 moduli + 1 preparatorio)

### 1️⃣ `README/010-GIT-BASI.md` — *Versionare il codice con Git*
Da zero: repository, commit, `.gitignore`, branch, **merge**, risoluzione di un
**conflitto** (anche da VS Code) e tag. Locale vs remoto.

### 2️⃣ `README/020-GITEA-SU-DOCKER.md` — *Il tuo Git server su Docker*
Avvii **Gitea**, crei il repo `zoo-backend`, fai `push`, e collabori con **issue** e
**pull request** (incluso un conflitto su PR).

### ➕ `README/025-PREPARA-FILE-DOCKER.md` — *Prepara i file Docker (preparatorio)*
Modulo breve tra il 020 e il 030: crei i quattro file Docker del progetto TypeScript
(`Dockerfile`, `docker-entrypoint.sh`, `.dockerignore`, `docker-compose.yml`) e li
pushi su Gitea, così dal 030 in poi il deploy funziona. L'app gira con `tsx` (come in
sviluppo, **senza** compilare in `dist`). Il *perché* di ogni file è approfondito nel
modulo 050.

### 3️⃣ `README/030-DEPLOY-MANUALE.md` — *Mettere l'app online (a mano)*
Sul "server" (la stessa macchina) scarichi il codice da Gitea e avvii l'app con
`docker compose`. Le **tre copie** del codice (lavoro / Gitea / server).

### 4️⃣ `README/040-DEPLOY-CICD-GITEA-ACTIONS.md` — *Automatizzare: CI/CD*
Con **Gitea Actions** il deploy parte da solo a ogni push: prima solo deploy, poi
**con un test** che fa da guardiano.

### 5️⃣ `README/050-DOCKER-SPIEGATO.md` — *Aprire la "scatola" Docker*
Immagini vs container, **build → ship → run**, il Dockerfile dello zoo riga per
riga, `.dockerignore` e best practice.

### 6️⃣ `README/060-IMMAGINE-SU-REGISTRY.md` — *Pubblicare l'immagine*
Cos'è un **container registry**; usi quello **integrato in Gitea**: login, **tag**
(versione), `push` e `pull` dell'immagine.

### 7️⃣ `README/070-CICD-CON-REGISTRY.md` — *CI/CD professionale + rollback*
La pipeline **builda una volta, pubblica sul registry** e il deploy **scarica**
l'immagine. Separazione build/deploy e **rollback** per versione.

### 8️⃣ `README/080-DEPLOY-SERVER-REMOTO.md` — *Deploy su un server esterno*
Il salto finale: l'app **online su un server vero**. Pubblichi l'immagine su **Docker
Hub** (registry pubblico) e una piattaforma gestita la scarica e la esegue. Qui CI e
produzione sono finalmente **separati**. Due varianti equivalenti, **scegline una**:
- `080-DEPLOY-SERVER-REMOTO.md` → piattaforma **Render** (free tier, il servizio dorme dopo 15 min).
- `080b-DEPLOY-RAILWAY.md` → piattaforma **Railway** ($5 di credito, sempre reattivo ma il credito si consuma).

---

## 🗺️ In una riga

```
010 Git → 020 Gitea → 025 File Docker → 030 Deploy manuale → 040 CI/CD → 050 Docker → 060 Registry → 070 CI/CD+registry → 080 Server remoto
(versionare)(server)  (prepari i file)  (online a mano)      (automatico)(capisci)   (pubblichi)    (build una volta, rollback)   (online sul serio)
```

---

## 🚀 Moduli avanzati (opzionali, dopo il percorso base)

Questi non sono nella numerazione "di 8": sono approfondimenti da fare **dopo** aver
completato il percorso, nell'ordine che preferisci.

### 📈 `README/090-OSSERVABILITA.md` — *Vedere, misurare, monitorare*
I tre pilastri: **log** strutturati (pino), **metriche** su `/metrics` (prom-client) e
un cruscotto **Prometheus + Grafana** (stack pronto in `monitoring/`), più uptime e
alert. "Come so che in produzione va tutto bene?"

### 🌱 `README/100-AMBIENTI-E-BRANCH.md` — *Ambienti multipli e strategia dei branch*
Crei **due server remoti** (staging e produzione) e li colleghi ai branch di Git
(`feature/*` → `develop`=staging → `main`=produzione): il branch decide tag e
destinazione, stessa immagine, variabili diverse. Include il workflow che instrada i due
ambienti e l'opzione per "vedere" l'ambiente in `/health`. Anteprime sulle PR.

### 🧭 `README/110-DEVOPS-ENGINEERING.md` — *Cos'è il DevOps Engineering (capstone)*
Il quadro d'insieme (niente comandi): cos'è DevOps davvero (il "muro" Dev/Ops), la
cultura **CALMS**, il **ciclo DevOps** con la mappa di tutti i moduli che hai fatto, il
**ruolo** del DevOps engineer, le metriche **DORA** e la mappa delle tappe avanzate
(IaC, Kubernetes, DevSecOps, GitOps, SRE). Leggibile a fine percorso (riepilogo) o
all'inizio (mappa).

---

## Cosa ti serve

- **Docker Desktop** avviato (su Windows con **WSL2**: vedi note nel modulo 020).
- **Git** installato (lo verifichiamo nel modulo 010).
- L'app **`zoo-backend`** (cartella `zoo-backend/` di questo repository).

> File pronti all'uso in questa cartella: `gitea/docker-compose.yml` (Gitea +
> runner) e `workflows/` (i workflow CI/CD da copiare nel repo: `deploy-base.yml`,
> `deploy-con-test.yml`, `deploy-registry.yml`, `deploy-dockerhub-render.yml`,
> `deploy-dockerhub-railway.yml`, `deploy-staging-prod.yml`,
> `deploy-staging-prod-railway.yml`). Per il modulo 080 serve
> anche un account gratuito su **Docker Hub** e su **Render** *oppure* **Railway** (a
> seconda della variante scelta).

Buon lavoro! 🚀
