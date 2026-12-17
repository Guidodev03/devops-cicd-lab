# Flusso di Deploy

> Come funziona il deploy quando fai modifiche al codice.

## Panoramica

```
Tu fai modifiche (localmente)
        │
        ▼
git push su Gitea (branch main)
        │
        ▼
Gitea Runner attiva la pipeline (.gitea/workflows/deploy.yml)
        │
        ├── 1. builda l'immagine Docker (linux/amd64)
        ├── 2. la pusha su Docker Hub (guidodev03/zoo-backend-new)
        └── 3. Railway scarica la nuova immagine e fa redeploy
```

---

## Il ciclo completo

### 1. Lavori sul codice

Modifichi i file del progetto sul tuo computer.

### 2. Fai il push su Gitea

```bash
git add .
git commit -m "descrizione della modifica"
git push
```

### 3. Gitea esegue la pipeline automaticamente

Quando fai push su `main`, Gitea attiva il file `.gitea/workflows/deploy.yml` che fa tre cose in sequenza:

**Step A — Build immagine Docker**
Crea un'immagine Docker del progetto con due tag:
- `guidodev03/zoo-backend-new:latest`
- `guidodev03/zoo-backend-new:<sha-del-commit>`

**Step B — Push su Docker Hub**
Carica l'immagine su Docker Hub cosí Railway può prenderla.

**Step C — Redeploy su Railway**
Chiama Railway e gli dice: "c'è una nuova versione dell'immagine, ricaricala".

### 4. Railway aggiorna il servizio

Railway scarica l'immagine nuova da Docker Hub e riavvia il container con la nuova versione.

**Il servizio online è ora aggiornato.**

---

## Schema visivo

```
┌─────────────────────────────┐
│   TUO COMPUTER (codice)     │
│   modifiche → git push      │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│   GITEA (source control)    │
│   riceve il push su main    │
│   attiva la pipeline        │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│   GITEA RUNNER (CI)         │
│   1. build immagine Docker  │
│   2. push a Docker Hub      │
│   3. redeploy su Railway    │
└──────────────┬──────────────┘
               │
       ┌───────┴───────┐
       ▼               ▼
┌─────────────┐ ┌─────────────────┐
│ DOCKER HUB  │ │   RAILWAY       │
│ immagine    │ │   scarica       │
│ pubblicata  │ │   nuova img     │
│             │ │   riavvia       │
│             │ │   servizio      │
└─────────────┘ └─────────────────┘
```

---

## Cosa serve per farlo funzionare

| Cosa | Dove si configura |
|---|---|
| Pipeline CI/CD | `.gitea/workflows/deploy.yml` |
| Secrets (token Docker Hub, Railway) | Gitea → Settings → Actions Secrets |
| Codice dell'app | Questo progetto |
| Servizio online | Railway (collegato all'immagine Docker Hub) |

## Comandi utili

```bash
# Fare una modifica e mandarla online
git add .
git commit -m "fix: ..."
git push

# Solo rebuild locale (senza push)
docker compose build
docker compose up -d
```

---

## Riassunto per ricordare

> **Modifichi → push → Gitea builda l'immagine → Docker Hub la riceve → Railway la usa.**
