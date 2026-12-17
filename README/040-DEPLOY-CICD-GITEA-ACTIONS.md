# 🤖 CI/CD con Gitea Actions — il deploy che si fa da solo

> 📍 **Sei qui: modulo 4 di 8.** Prima fai i moduli 010 → 030. Dopo questo → `050-DOCKER-SPIEGATO.md`.
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Nel modulo 030 il deploy lo facevi **a mano**: ogni volta `git pull` + `docker
compose up`. Funziona, ma è noioso e ti puoi dimenticare un passaggio. Qui lo
rendiamo **automatico**.

## Cos'è la CI/CD, in parole semplici

**CI/CD** è una "**catena di montaggio per il software**": ogni volta che consegni
un pezzo nuovo di codice (un `push`), parte da sola una catena che lo **controlla**
e lo **mette in produzione**, senza che tu faccia i passaggi a mano.

- **CI** = *Continuous Integration*: a ogni modifica si **controlla** subito che il
  codice funzioni (i test).
- **CD** = *Continuous Deployment*: se i controlli passano, si **rilascia**
  (deploy) in automatico.

> 💡 È esattamente la slide "Deployment continuo (CI/CD)" del corso *Architetture
> Cloud*: rilascio *frequente, affidabile, ripetibile, automatizzato → riducendo
> gli errori umani*. Qui lo costruiamo davvero, in piccolo.

Usiamo **Gitea Actions**, la CI/CD già integrata in Gitea (compatibile con i
workflow di GitHub Actions). La costruiamo **a tappe**:
1. prima una catena che fa **solo deploy**;
2. poi ci aggiungiamo un **test** che fa da guardiano: se fallisce, niente deploy.

---

## Come funziona, con un'immagine

```
  tu fai un push  ──▶  Gitea se ne accorge  ──▶  il RUNNER esegue la catena:
                                                   1. scarica il codice
                                                   2. (controlla: i test)   [tappa 2]
                                                   3. docker compose up      ──▶  app aggiornata
```

Chi fa il lavoro è il **runner**: pensalo come un "**operaio robot**" che esegue la
catena al posto tuo. Gira come **container Docker** (è già nel
`docker-compose.yml` della cartella `gitea/`). Per poter costruire le immagini e
riavviare l'app, all'operaio servono "le chiavi del magazzino Docker" della
macchina: gliele diamo montando il **docker socket**.

> 🔌 **Cos'è il "docker socket" (`/var/run/docker.sock`).** È il **pannello di
> controllo** del motore Docker della macchina: il file attraverso cui si danno gli
> ordini a Docker (costruisci, avvia, ferma un container…). Quando scrivo `docker run`,
> il comando parla col motore proprio attraverso quel socket. Il runner è un container:
> per fargli **buildare le immagini** e **avviare l'app** (il deploy) devo lasciarlo
> parlare col Docker della macchina — e lo faccio **montandogli il socket**. È come
> dargli la **chiave universale del magazzino Docker**.

> 🔐 **Perché è potente (e rischioso).** Chi può usare il docker socket ha di fatto i
> **poteri di root sull'intera macchina** (potrebbe avviare un container che monta tutto
> il disco, o che gira come amministratore). Quindi un job malevolo, o una dipendenza
> compromessa, potrebbe prendere il controllo del computer. Per questo: **in
> classe/locale va benissimo; su un server pubblico no.** (È un buon esempio della slide
> *Zero-Trust* del corso Cloud.)
>
> **Come si fa in produzione** (senza dare il socket dell'host):
> - **Build senza demone Docker:** builder "daemonless" come *Kaniko*, *BuildKit
>   rootless* o *Buildah* costruiscono l'immagine nel CI **senza** socket e la pubblicano
>   sul registry.
> - **Deploy tramite l'orchestratore, non con `docker` locale:** il pattern mainstream è
>   *build → push su registry → l'orchestratore fa il pull e aggiorna*. Il CI dice a
>   **Kubernetes** (con `kubectl` o GitOps come *ArgoCD/Flux*) o alla piattaforma
>   gestita di usare la nuova immagine: ha solo le credenziali del registry e del
>   cluster, **mai** il socket dell'host. È la direzione del **modulo 070**.
> - **Runner isolati/effimeri:** se il socket proprio serve, il runner gira su una
>   macchina **dedicata** al CI (raggio d'azione limitato), spesso distrutta dopo ogni
>   job, o in **Docker rootless** (il socket non dà root).
>
> In una frase: *qui diamo la chiave del Docker al runner per semplicità didattica; in
> produzione si costruisce l'immagine in modo isolato, la si pubblica su un registry, e
> a eseguirla ci pensa l'orchestratore — così il CI non ha mai le chiavi della macchina.*

> ❓ **Ma dove finisce l'app, di preciso?** Sulla **stessa macchina** dove gira il
> runner (qui, il tuo PC). Il runner è sì un container, ma grazie al docker socket usa
> il **Docker dell'host**: così quando esegue `docker compose up`, il container
> `zoo-api` viene creato **sull'host**, non "dentro" il runner. Quindi l'app resta
> raggiungibile su `http://localhost:3000`, **esattamente dove la trovavi nel modulo
> 030**. L'unica cosa che cambia è *chi* dà il comando: prima lo lanciavi **tu a mano**
> nella cartella `~/deploy`, ora lo lancia **il runner**, che scarica da solo (`git
> checkout`) il codice appena pushato. Da qui in poi il deploy manuale del 030 non
> serve più: ci pensa la catena. (Nota: il runner fa il checkout del codice in una sua
> cartella temporanea, ma il container gira comunque sull'host — è il docker socket a
> fare da "ponte".)

---

## Passo 1 — Accendi l'"operaio robot" (il runner)

Actions è già abilitato nel nostro Gitea. Manca solo collegare il runner.

**1.1** In Gitea, da **amministratore** (il primo account che hai creato):
**Site Administration → Actions → Runners → "Create new Runner"**. Copia il
**token** che compare.

**1.2** Nella cartella `gitea/`, crea il file `.env` dal modello e incolla il token:

```bash
cd devops-lezione/gitea
cp .env.example .env
# apri .env e incolla:  RUNNER_TOKEN=...il token che hai copiato...
```

**1.3** Avvia il runner:

```bash
docker compose up -d runner
```

✅ **Cosa ci aspettiamo:** torna in **Site Administration → Actions → Runners**: il
runner `runner-classe` compare come **online** (idle = pronto, in attesa di lavoro).

> Il runner usa un'immagine (`catthehacker/ubuntu:act-latest`) che contiene già
> git, node e il client docker: è già impostata in `gitea/config/runner-config.yaml`,
> non devi fare nulla.

> 🛟 **Vedi un "connection refused"? Due casi, entrambi gestiti.**
> 1. **Appena avvii il runner**, nei log può comparire una riga rossa tipo
>    `fail to invoke Declare ... connection refused`, **subito seguita** da
>    `declare successfully`. È normale: il runner è partito un attimo prima che Gitea
>    fosse pronta, è ripartito da solo e si è registrato. **Se l'ultima riga è
>    `declare successfully`, il runner è online: tutto ok.** (Il nostro
>    `docker-compose.yml` fa già aspettare il runner finché Gitea è "healthy", così
>    l'errore non compare più.)
> 2. **Durante un job**, in `actions/checkout`, errore tipo
>    `http://gitea:3000 ... connection refused`. Vuol dire che il container del job non
>    è sulla **stessa rete** di Gitea, quindi non riesce a risolvere il nome `gitea`.
>    Nella nostra config è già risolto: i job girano sulla rete **`gitea-net`** (vedi
>    `gitea/config/runner-config.yaml` → `network: "gitea-net"`, e il blocco `networks`
>    nel `docker-compose.yml`). Se l'avevi modificato, ripristina e ricrea il runner:
>    `docker compose up -d --force-recreate runner`.

---

## Passo 2 — Prima catena: solo deploy

I "programmi" della catena si chiamano **workflow** e vivono in una cartella
speciale **dentro il repo**: `.gitea/workflows/`.

**2.1** Nel progetto `zoo-backend`, crea il file `.gitea/workflows/deploy.yml`
copiando il contenuto di `devops-lezione/workflows/deploy-base.yml`. In sostanza dice:

```yaml
name: Deploy Zoo API
on:
  push:
    branches: [ main ]      # quando: a ogni push su main
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4        # 1. scarica il codice
      - run: docker compose up -d --build # 2. costruisci e avvia l'app
```

*Cosa fa, in parole:* "ogni volta che qualcuno fa push su `main`, scarica il codice
e (ri)avvia l'app".

> 🧩 Quel `docker compose up -d --build` usa il **`docker-compose.yml`** del progetto
> (lo stesso del modulo 030). L'hai creato e pushato nel **modulo
> `025-PREPARA-FILE-DOCKER.md`**: dev'essere su Gitea, altrimenti il workflow non ha il
> file con cui avviare l'app.

**2.2** Salva, committa e fai push:

```bash
cd zoo-backend
git add .gitea/workflows/deploy.yml
git commit -m "CI/CD: deploy automatico al push"
git push
```

✅ **Cosa ci aspettiamo:** apri il repo su Gitea → scheda **Actions**: vedi partire
un'esecuzione "Deploy Zoo API". Cliccaci dentro e guarda i passi scorrere
(checkout → build → up). Al termine l'app è (ri)deployata:

```bash
curl http://localhost:3000/health
```

> 🎉 Da adesso **ogni push su `main` rideploya da solo**. Prova: cambia qualcosa,
> push, e guarda la catena partire senza che tu tocchi il server.

---

## Passo 3 — Aggiungi il guardiano: il test (CI vera)

Il deploy automatico è comodo, ma rischia di mettere online codice rotto. Aggiungiamo
un **controllo**: la catena prima verifica che l'app risponda, e **solo se passa**
fa il deploy.

**3.1** Sostituisci il contenuto di `.gitea/workflows/deploy.yml` con quello di
`devops-lezione/workflows/deploy-con-test.yml`. Ora ci sono **due fasi in fila**:

```yaml
jobs:
  test:                 # 1) avvia l'app e interroga /health
    ...
  deploy:
    needs: test         # 2) parte SOLO se il job "test" è verde
    ...
```

Il job `test` avvia l'app e poi fa un **health-check** su `/health`: se non risponde
entro qualche secondo, il test **fallisce** e il deploy **non parte**.

> 🌐 **L'health-check funziona "via rete" perché tutto sta sulla stessa rete.** Il job
> chiama `http://zoo-api:3000/health`, cioè l'app **per nome**. Questo è possibile
> perché l'app (`zoo-api`), Gitea, il runner e i container dei job sono **tutti sulla
> rete `gitea-net`**: i container sulla stessa rete Docker si raggiungono per nome. È
> il motivo per cui nel `docker-compose.yml` dell'app abbiamo attaccato il servizio a
> `gitea-net` (vedi modulo 025). Se invece l'app fosse su una rete separata, dal job
> `zoo-api:3000` non si risolverebbe → "could not resolve host" / connection refused.

**3.2** Committa e fai push:

```bash
git add .gitea/workflows/deploy.yml
git commit -m "CI/CD: aggiungo il test (health-check) prima del deploy"
git push
```

✅ **Cosa ci aspettiamo:** in **Actions** ora vedi due fasi in sequenza: `test` e
poi `deploy`.

**3.3** Prova la rete di sicurezza: **rompi l'app di proposito** (es. scrivi un
errore in `src/server.js`), fai push.

*Cosa ci aspettiamo:* il job `test` diventa **rosso** e il `deploy` **non viene
eseguito**. L'app rotta non va mai online. **Questo è il valore della CI/CD:** il
test è una rete che ti salva.

> 💡 **Più avanti nel corso:** quando il progetto avrà dei veri test automatici
> (es. con Vitest/Jest), l'health-check diventerà `npm test`. La catena resta
> identica: *test → se verde → deploy*.

---

## 🔗 Collegamento con le slide "Architetture Cloud"

Quello che hai fatto qui è la **pratica** di diversi concetti delle slide del corso
*Architetture Cloud*. Questa mappa collega ciò che hai costruito con la teoria:

| Concetto nelle slide | Dove lo tocchi in questa lezione |
|---|---|
| **CI/CD — Deployment continuo** (slide #10) | È tutto questo modulo 040: push → test → deploy automatico. |
| **Zero-downtime**: rolling / blue-green / canary (slide #3) | Il nostro è un deploy "semplice"; quelle sono le strategie *avanzate* per aggiornare senza interruzioni. Punto di partenza per approfondire. |
| **Alta osservabilità / Monitoring e log** (slide #7-8) | Il nostro `/health` (health-check) e `docker compose logs` sono la versione base di logging e monitoraggio. |
| **Scalabilità / autoscaling, Resilienza** (slide #1-2) | Spiegano *perché* containerizzare e automatizzare: un'app in container è più facile da replicare e far ripartire. |
| **Sicurezza Zero-Trust** (slide #9) | La nota sul "dare le chiavi del Docker al runner" introduce il ragionamento su permessi e superficie d'attacco. |

> In una frase: nelle slide vedi *cosa* caratterizza un'architettura cloud; qui ne
> realizzi un pezzo concreto — il **deployment continuo** — con i tuoi strumenti.

---

➡️ Hai un deploy automatico al push, con un test che fa da guardiano. Finora però
costruivi ed eseguivi sulla stessa macchina. Nei prossimi moduli apriamo la
"scatola Docker" e portiamo il flusso a livello professionale: capire le immagini
(`050`), pubblicarle su un **registry** (`060`) e far sì che la pipeline **builda
una volta e deploya scaricando l'immagine**, con rollback (`070`).

Prossimo passo → `050-DOCKER-SPIEGATO.md`.
