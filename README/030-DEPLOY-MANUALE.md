# 🚀 Deploy manuale — mettere l'app "in produzione" a mano

> 📍 **Sei qui: modulo 3 di 8.** Prima fai `010-GIT-BASI.md` e `020-GITEA-SU-DOCKER.md`.
> Dopo questo → `040-DEPLOY-CICD-GITEA-ACTIONS.md`. Panoramica: `../00-INIZIA-DA-QUI.md`.

**Deployare** significa: prendere il codice dal repository e farlo **girare** su un
server, così che sia raggiungibile dagli utenti. Finora il codice esisteva, ma non
era "in esecuzione" da nessuna parte di stabile: lo mettiamo in moto ora.

---

## Prima di tutto: le TRE copie del codice (leggi, è la parte che confonde)

A questo punto del corso lo stesso codice vive in **tre posti diversi**, ognuno con
un **ruolo diverso**. Capire questo schema rende tutto il resto facile:

```
  1) La TUA CARTELLA DI LAVORO            2) GITEA (server Git, in Docker)
     ~/.../zoo-backend                       il repository "origin"
     → dove SCRIVI il codice                 → l'archivio CENTRALE
            │   git push                            │
            └──────────────────────────────────────▶│
                                                     │  git clone / git pull
                                                     ▼
                                          3) LA CARTELLA DEL "SERVER"
                                             ~/deploy/zoo-backend
                                             → dove l'app VIENE ESEGUITA
```

- **1) Cartella di lavoro** (quella del modulo 010): è la tua *scrivania*. Qui
  modifichi i file e fai i commit. **Non la tocchiamo e non la spostiamo: resta
  dov'è e continui a lavorare lì.**
- **2) Gitea**: è l'*archivio centrale*. Riceve i tuoi push e li conserva.
- **3) Cartella del server**: è il *luogo dove l'app gira* davvero. La creiamo ora,
  scaricando il codice da Gitea.

> ❓ **"Ma allora la mia cartella di prima che fine fa?"** Nessuna: rimane intatta,
> è e resta il posto dove sviluppi. La cartella del "server" è una **copia
> separata** che serve solo a *eseguire* l'app. Le teniamo distinte perché hanno
> due lavori diversi: una per **scrivere**, una per **far girare**.

> ❓ **"Perché due cartelle sullo stesso PC, non è inutile?"** Nel mondo reale lo
> sviluppo è sul tuo computer e il server è un'altra macchina, lontana. Qui, per
> imparare, simuliamo il server sulla stessa macchina — ma teniamo i due ruoli
> separati, esattamente come succederebbe davvero.

> ⚠️ **Prerequisito: i file Docker.** Per deployare con `docker compose up` il
> progetto deve contenere `Dockerfile`, `docker-compose.yml`, `docker-entrypoint.sh`
> e `.dockerignore`. Li ho **creati e pushati su Gitea nel modulo
> `025-PREPARA-FILE-DOCKER.md`** (quello appena prima di questo): quindi il `git clone`
> qui sotto se li porta dietro. Se ho saltato il 025, lo faccio ora. (Il **perché** di
> ogni file è approfondito nel modulo 050.) Con i file presenti, deployare sarà
> letteralmente "scarica il codice e fai `docker compose up`".

---

## Passo 1 — Crea la cartella del "server" e scarica il codice (clone)

**Perché:** il server deve avere una **propria** copia del codice, presa
dall'archivio centrale (Gitea). Non riusiamo la cartella di sviluppo: vogliamo
tenere separati i due ruoli.

**1.1** Crea una cartella dedicata al deploy e spostati dentro:

```bash
mkdir -p ~/deploy
cd ~/deploy
```

*Cosa ci aspettiamo:* ora sei in `~/deploy`, una cartella nuova e vuota (è il nostro
"server").

**1.2** Scarica il progetto da Gitea (sostituisci `<tuo-utente>`):

```bash
git clone http://localhost:3030/<tuo-utente>/zoo-backend.git
```

*Cosa fa:* `git clone` crea **qui** una nuova cartella `zoo-backend` con dentro il
codice **e** tutta la cronologia, già collegata a Gitea (`origin`).
*Cosa ci aspettiamo:* compare la cartella `~/deploy/zoo-backend`. Attenzione: è una
copia **distinta** da quella di sviluppo, anche se ha lo stesso nome.

**1.3** Entra nella copia appena scaricata:

```bash
cd zoo-backend
```

---

## Passo 2 — Avvia l'app con Docker Compose

**Perché:** avere il codice non basta, l'app deve **essere in esecuzione**. Lo fa
Docker, costruendo l'immagine dal `Dockerfile` e avviando i container.

**2.1** Costruisci e avvia:

```bash
docker compose up -d --build
```

*Cosa fa:* `--build` costruisce l'immagine (serve la prima volta); `-d` la lascia in
background. All'avvio l'app applica le migrazioni del database, poi parte il server.
*Cosa ci aspettiamo:* dopo qualche secondo i container sono su.

**2.2** Verifica che il servizio sia attivo:

```bash
docker compose ps
```

*Cosa ci aspettiamo:* il servizio `api` risulta `running`/`healthy`.

**2.3** Interroga l'app (è il momento "wow"):

```bash
curl http://localhost:3000/health
```

*Cosa ci aspettiamo:* una risposta JSON tipo `{"status":"ok",...}`. **L'app è
online.** Prova anche `curl http://localhost:3000/api/animals`.

> (Facoltativo) Per popolare i dati di esempio:
> `docker compose exec api npm run seed`

> 🛟 **Se Docker dice che l'entrypoint "non si trova" (`not found`).** Due cause tipiche:
> 1. **Il file non è arrivato su Gitea.** Il deploy clona da Gitea: se nel modulo 025
>    non ho committato/pushato `docker-entrypoint.sh`, nel clone non c'è. Controllo sul
>    repo in Gitea; se manca, dalla cartella di sviluppo faccio `git add
>    docker-entrypoint.sh`, `git commit -m "aggiungo entrypoint"`, `git push`, poi qui
>    sul server `git pull` e rifaccio `docker compose up -d --build`.
> 2. **Fine riga sbagliati (CRLF, tipico su Windows).** Il file c'è, ma la prima riga
>    `#!/bin/sh` è "sporcata" da un carattere invisibile (`\r`) e Linux risponde "not
>    found". Fix: in VS Code, in basso a destra, passo da **CRLF** a **LF**, salvo,
>    `git commit` + `git push` (e `git pull` sul server). Per non ricaderci ho il file
>    `.gitattributes` con `*.sh text eol=lf` (vedi modulo 025).

L'app è **deployata**: gira come servizio e, grazie a `restart: unless-stopped` nel
compose, riparte da sola anche se riavvii il computer.

---

## Passo 3 — Aggiornare il deploy quando cambi il codice

**Perché capire questo:** il deploy è una *fotografia* del codice nel momento del
clone. Se poi modifichi il codice (nella cartella di **sviluppo**), il server **non
lo sa**: va aggiornato. Ecco il giro completo, che mostra bene i ruoli delle tre copie:

```
# 1) sul PC di SVILUPPO — nella tua cartella di lavoro
git add .
git commit -m "una modifica"
git push                       # mando la modifica a Gitea

# 2) sul "SERVER" — nella cartella ~/deploy/zoo-backend
cd ~/deploy/zoo-backend
git pull                       # scarico da Gitea la modifica
docker compose up -d --build   # ricostruisco e riavvio con il codice nuovo
```

In parole: **modifico** (cartella 1) → **push** verso Gitea (cartella 2) → sul
server **pull + rebuild** (cartella 3). Le tre copie restano allineate passando
sempre da Gitea.

Comandi utili sul server:

```bash
docker compose logs -f         # guarda i log in tempo reale (q/Ctrl+C per uscire)
docker compose down            # ferma l'app (i dati restano nel volume)
```

---

## Cosa abbiamo capito (e cosa miglioriamo dopo)

Questo deploy **funziona**, ma è **manuale**: a ogni modifica devi ricordarti di
andare sul server, fare `git pull` e `docker compose up`. Facile da dimenticare e
soggetto a errori umani.

Nel prossimo modulo automatizziamo tutto con la **CI/CD**: sarà Gitea, a ogni
`push`, a fare il `pull` e il deploy al posto tuo → `040-DEPLOY-CICD-GITEA-ACTIONS.md`.

---

## 🔗 Collegamento con le slide «Architetture Cloud»

| Concetto nelle slide | Collegamento con questo modulo |
|---|---|
| **Potenza di calcolo: container** (slide #8) | L'app gira in **container** Docker: i container sono una delle forme di "potenza di calcolo" del cloud (insieme a VM e funzioni). |
| **Fault-tolerance / Resilienza** (slide #2) | `restart: unless-stopped` fa **ripartire l'app da sola** se va giù o riavvii il PC: è una forma base di resilienza. |
| **Zero-downtime**: rolling / blue-green / canary (slide #3) | Il nostro è un deploy "semplice" (durante l'aggiornamento l'app si ferma un attimo). Quelle strategie servono ad aggiornare **senza interruzioni**: sono l'evoluzione di ciò che fai qui. |
| **CI/CD — Deployment continuo** (slide #10) | Qui il deploy è **manuale**; nel modulo 040 lo automatizziamo, realizzando davvero il "deployment continuo" della slide. |
