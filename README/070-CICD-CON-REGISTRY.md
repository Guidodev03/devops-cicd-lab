# 🏗️ CI/CD con registry — build una volta, deploy via pull (+ rollback)

> 📍 **Sei qui: modulo 7 di 8.** Prima di questo conviene aver fatto
> `050-DOCKER-SPIEGATO.md` (le immagini) e `060-IMMAGINE-SU-REGISTRY.md` (il registry,
> il login, i tag). Dopo questo → `080-DEPLOY-SERVER-REMOTO.md`.
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Ci siamo quasi: questo è il pezzo che mette insieme tutto il percorso. Parto da dove
ero arrivato nel modulo 040. Lì avevo già una pipeline automatica, ma faceva ogni cosa
sulla **stessa macchina**: a ogni push ricostruiva l'immagine e la avviava lì. Funziona,
ma ha due punti deboli. Primo, ricostruisce ogni volta da capo: lento. Secondo, se un
giorno il server fosse un'altra macchina, dovrebbe ribuildare anche lui — e l'immagine
potrebbe venire leggermente diversa da quella che ho provato io. Adesso faccio il salto
verso il modo "vero", usando il registry del modulo 060.

## Che cosa cambia rispetto al modulo 040

Lo dico con uno schemino, perché è il concetto chiave del modulo:

```
  MODULO 040 (tutto in un colpo)        MODULO 070 (costruire e rilasciare, separati)
  --------------------------------      --------------------------------------------
  push → la pipeline:                   push → FASE 1: costruisce → tagga → PUBBLICA su REGISTRY
         costruisce + avvia sulla              FASE 2: SCARICA l'immagine → la avvia
         stessa macchina
  l'immagine non viene conservata       ogni versione resta nel registry  → posso tornare indietro
```

Separare il "costruire" dal "rilasciare" mi regala tre cose concrete:

- **Coerenza:** in produzione gira **esattamente** l'immagine che è stata costruita e
  pubblicata, non una ricostruita al volo che potrebbe differire.
- **Velocità:** il "server" non ribuilda nulla, **scarica** l'immagine già pronta.
- **Rollback:** siccome ogni versione resta nel magazzino con la sua etichetta, per
  tornare a una versione precedente mi basta riavviarla. Niente ricostruzioni.

```
   FASE 1 (costruisci e pubblica)               FASE 2 (rilascia)
   build → tag → push ───────────▶ REGISTRY ───▶ pull → run
   "succede UNA volta, nella pipeline"           "scarica ed esegue"
```

---

## Passo 1 — Metto al sicuro le credenziali (i secret)

La pipeline, per pubblicare sul registry, deve fare il login — proprio come l'ho fatto
io a mano nel modulo 060. Ma c'è una regola d'oro: **nome utente e password non si
scrivono mai nel file della pipeline**, perché quel file finisce su Git e sarebbe
visibile a chiunque. Si mettono invece nei **secret** del repository: dei valori
cifrati che la pipeline può leggere, ma che non compaiono mai nei log né nel codice.

In Gitea faccio così, con calma:
1. Apro il repository `zoo-backend` e clicco **Settings** (in alto a destra, dentro il
   repo).
2. Nel menu a sinistra vado su **Actions → Secrets**.
3. Premo **Add Secret** e creo il primo. Nel campo **Name** scrivo `REG_USER`, e nel
   **Value** metto il mio **username** Gitea.
4. Premo di nuovo **Add Secret** per il secondo: **Name** `REG_PASS`, e come **Value**
   la mia **password** Gitea (o, ancora meglio, il **token** `packages` creato nel
   modulo 060).

Dopo averli salvati, nell'elenco vedo i due nomi `REG_USER` e `REG_PASS`, ma **non** i
loro valori: Gitea li tiene nascosti apposta.

> 💡 È lo stesso ragionamento del file `.env`: i segreti stanno **fuori** dal codice.
> Nella pipeline li richiamerò con una scrittura speciale, `${{ secrets.REG_USER }}`, e
> Gitea li sostituisce al volo senza mai mostrarli.

## Passo 2 — Leggo la pipeline con calma, riga per riga

Il file già pronto è `devops-lezione/workflows/deploy-registry.yml`. Tra poco lo
copierò nel repo, ma prima lo leggo **tutto**, perché è qui che capisco davvero come
funziona. Lo affronto a blocchi, senza fretta.

```yaml
name: Build, Push & Deploy
```
È solo il **nome** della pipeline, quello che leggerò nella scheda *Actions* di Gitea.

```yaml
on:
  push:
    branches: [ main ]
```
Qui dico **quando** deve partire: a ogni **push sul branch `main`**. Se lavoro su un
altro branch non parte; scatterà quando quel lavoro arriverà su `main`.

```yaml
env:
  IMAGE: localhost:3030/${{ github.repository }}
```
Definisco una variabile, `IMAGE`, da usare più volte senza riscriverla. `localhost:3030`
è il mio registry di Gitea (modulo 060). `${{ github.repository }}` è una scrittura
"magica" che la pipeline riempie da sola con `utente/repository` (per esempio
`mario/zoo-backend`). Così `IMAGE` diventa `localhost:3030/mario/zoo-backend` senza che
io scriva il nome a mano.

```yaml
jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
```
Comincia il primo **job** (un blocco di lavoro), che chiamo `build-and-push`.
`runs-on: ubuntu-latest` significa "eseguilo sul runner", cioè l'"operaio robot" che ho
acceso nel modulo 040. `steps` sono i passi in fila.

```yaml
      - name: Checkout del codice
        uses: actions/checkout@v4
```
`uses` richiama un mattoncino già pronto. Questo, `checkout`, **scarica il codice** del
repo dentro il runner: serve, perché senza il `Dockerfile` non posso costruire niente.

```yaml
      - name: Login al registry di Gitea
        run: echo "${{ secrets.REG_PASS }}" | docker login localhost:3030 -u "${{ secrets.REG_USER }}" --password-stdin
```
`run` esegue un comando. Qui faccio il login al registry usando i secret del Passo 1.
La parte `echo "...password..." | ... --password-stdin` è un modo di passare la password
"di nascosto", in modo che **non compaia** nei log della pipeline. È il modo corretto
di fare login in automatico; non devo impararlo a memoria, mi basta sapere *perché* è
scritto così.

```yaml
      - name: "Build immagine (due tag: la versione e 'latest')"
        run: docker build -t "$IMAGE:${{ github.sha }}" -t "$IMAGE:latest" .
```
Costruisco l'immagine e le attacco **due etichette in una volta** (due `-t` sulla stessa
immagine):
- `$IMAGE:${{ github.sha }}` → l'etichetta è il **codice del commit** (lo *SHA*), cioè
  un identificativo unico di *quel preciso* salvataggio. È la "fotografia esatta" del
  codice e mi servirà per il rollback: so sempre a quale versione tornare.
- `$IMAGE:latest` → l'etichetta "**l'ultima**", comoda quando voglio dire "dammi sempre
  la più recente".

```yaml
      - name: Push sul registry
        run: |
          docker push "$IMAGE:${{ github.sha }}"
          docker push "$IMAGE:latest"
```
Pubblico **entrambe** le etichette sul registry. Quel `|` serve solo a scrivere più
comandi su più righe dentro lo stesso passo.

```yaml
  deploy:
    runs-on: ubuntu-latest
    needs: build-and-push
    steps:
```
Inizia il secondo job, `deploy`. La riga che conta è **`needs: build-and-push`**:
significa che questo job parte **solo se** il primo è andato a buon fine. Se costruire o
pubblicare fallisce, il rilascio **non avviene** — così non mando mai online qualcosa di
rotto.

```yaml
      - name: Scarica l'immagine pubblicata
        run: docker pull "$IMAGE:latest"
```
Il "server" **scarica** l'immagine appena pubblicata. Non la ricostruisce: la prende già
pronta dal magazzino. È esattamente il "costruisci una volta, esegui ovunque" del modulo
060.

```yaml
      - name: (Ri)avvia il container dall'immagine scaricata
        run: |
          docker rm -f zoo-api || true
          docker run -d --name zoo-api -p 3000:3000 -v zoo-data:/app/prisma "$IMAGE:latest"
```
Due righe da leggere con attenzione:
- `docker rm -f zoo-api || true` rimuove il **vecchio** container, se c'è. Quel
  `|| true` finale vuol dire "se non c'è, va bene lo stesso, non fermarti" — serve la
  primissima volta, quando il container ancora non esiste.
- `docker run ...` avvia il container nuovo (le opzioni le conosco dal modulo 050). La
  parte importante è `-v zoo-data:/app/prisma`: è il **volume**, quel "cassetto esterno"
  dove il database **resta** anche quando sostituisco il container. Senza, ogni rilascio
  azzererebbe i dati.

```yaml
      - name: Fine
        run: echo "✅ Pubblicata e deployata $IMAGE:${{ github.sha }} (e :latest)"
```
Solo un messaggio finale nei log, per confermarmi cosa è stato rilasciato.

## Passo 3 — Accendo la pipeline

Ora che ho capito cosa fa, la metto in funzione. Nel progetto `zoo-backend` sostituisco
il contenuto di `.gitea/workflows/deploy.yml` con quello di
`devops-lezione/workflows/deploy-registry.yml`. Poi salvo, committo e pubblico, un
comando alla volta:

```bash
cd zoo-backend
```

```bash
git add .gitea/workflows/deploy.yml
```

```bash
git commit -m "CI/CD: build, push su registry e deploy via pull"
```

```bash
git push
```

## Passo 4 — Guardo la pipeline lavorare

Apro il repo su Gitea e vado nella scheda **Actions**. Vedo partire l'esecuzione "Build,
Push & Deploy" con le **due fasi in sequenza**: prima `build-and-push`, poi `deploy`. Se
ci clicco dentro, guardo scorrere i singoli passi e i loro messaggi — è soddisfacente
vedere la catena muoversi da sola.

Faccio tre verifiche tranquille. La prima: vado nel mio profilo → **Packages** e
controllo che ci sia `zoo-backend` con **due tag** (il codice del commit e `latest`). La
seconda, che il container giri:

```bash
docker ps
```

*Cosa vedo:* un container chiamato `zoo-api`. La terza, che l'app risponda:

```bash
curl http://localhost:3000/health
```

*Cosa vedo:* `{"status":"ok",...}`.

> 🎉 Da adesso, **ogni volta che faccio push su `main`**, la pipeline costruisce
> l'immagine, la pubblica con la sua versione e la rideploya scaricandola. E la
> costruzione avviene **una volta sola**, dentro la pipeline.

## Passo 5 — Tornare indietro: il rollback

Immagino lo scenario che prima o poi capita a tutti: ho appena rilasciato e mi accorgo
che c'è un bug serio. Non voglio aspettare di correggere, ricostruire e ripubblicare:
voglio **tornare subito** alla versione di prima, quella che funzionava. Con il registry
posso, perché ogni versione è lì, etichettata con il suo codice commit.

Per prima cosa trovo il codice (SHA) della versione "buona": lo cerco in Gitea →
**Packages**, oppure nella scheda **Actions**, dove ogni esecuzione mostra il proprio
commit. Poi scarico quella versione:

```bash
docker pull localhost:3030/<tuo-utente>/zoo-backend:<SHA-buono>
```

Sostituisco il container con quella vecchia immagine:

```bash
docker rm -f zoo-api
```

```bash
docker run -d --name zoo-api -p 3000:3000 -v zoo-data:/app/prisma localhost:3030/<tuo-utente>/zoo-backend:<SHA-buono>
```

E verifico che sia tornato tutto a posto:

```bash
curl http://localhost:3000/health
```

> È questo il regalo più bello del registry: il rollback è **immediato e sicuro**,
> perché sto riusando un'immagine **già costruita e già provata** — non ricostruisco
> niente, quindi non rischio sorprese.

> 🏭 **Nota:** qui faccio il rollback con `docker run` a mano perché è veloce da capire.
> In produzione, però, i container non si avviano/sostituiscono così uno per uno: se ne
> occupa un **orchestratore** (Docker Compose per stack piccoli, Kubernetes/Swarm su
> larga scala), a cui basta indicare il tag dell'immagine da usare. Il `docker run`
> diretto resta comodo per capire e per interventi rapidi.

## Se qualcosa non va (i casi più comuni)

- **Il login fallisce:** i secret `REG_USER`/`REG_PASS` sono sbagliati o mancanti. Li
  ricontrollo in *Settings → Actions → Secrets*. Se uso un token, deve avere il permesso
  `packages`.
- **La pipeline non parte proprio:** o il runner non è acceso (modulo 040, Passo 1), o
  ho fatto push su un branch diverso da `main`.
- **La pubblicazione dell'immagine fallisce:** controllo che il nome sia
  `localhost:3030/<mio-utente>/...`, con l'utente giusto.
- **Il deploy parte ma `curl` non risponde:** guardo i log del container con
  `docker logs zoo-api`. Spesso è una migrazione del database o una variabile mancante.

---

## 🔗 Collegamento con le slide

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| Pipeline CI/CD completa (commit → build → push → deploy) | Le due fasi del workflow (build-and-push, deploy). |
| Upload dell'immagine + tag nella pipeline | La fase 1 pubblica `:<commit>` e `:latest` sul registry. |
| Gestione dei segreti (credenziali fuori dal codice) | Passo 1: i secret `REG_USER`/`REG_PASS`. |
| Affidabilità/ripetibilità del rilascio (slide #10, 1° deck) | Build una volta + deploy via pull = **stesso artefatto** ovunque. |
| Zero-downtime / rollback (slide #3, 1° deck) | Il rollback per tag (Passo 5) è la base; blue-green/canary sono l'evoluzione. |

---

## Quasi alla fine: manca il salto sul server esterno

Fin qui, però, c'è ancora il "trucco": tutto gira sul **mio PC** (CI e produzione sulla
stessa macchina). L'ultimo passo, nel modulo **080**, porta l'app su un **server
esterno** vero: build → push su un registry **pubblico** (Docker Hub) → una piattaforma
la scarica e la esegue online.

Dal codice sul mio computer fino a un'immagine versionata pubblicata e rilasciata da
sola a ogni push, con rollback: un flusso DevOps solido, e ora ne capisco ogni pezzo.

➡️ Ultimo passo → `080-DEPLOY-SERVER-REMOTO.md` (deploy su un server esterno). 🚀
