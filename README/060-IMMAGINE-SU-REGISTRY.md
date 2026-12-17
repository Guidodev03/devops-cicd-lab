# 📦 Pubblicare l'immagine su un registry (Gitea)

> 📍 **Sei qui: modulo 6 di 8.** Prima di questo conviene aver fatto
> `050-DOCKER-SPIEGATO.md`, perché lì ho imparato a costruire e avviare un'immagine.
> Dopo questo → `070-CICD-CON-REGISTRY.md`. Panoramica: `../00-INIZIA-DA-QUI.md`.

Nel modulo precedente è successa una cosa: ho costruito l'immagine **sul mio computer**
e l'ho avviata **sul mio computer**. Bello, ma mi resta una domanda naturale: se quella
stessa immagine deve girare anche su un server, o sul PC di un compagno, **come ci
arriva**? Potrei ricostruirla ovunque, ma sarebbe lento e rischioso (potrebbe persino
venire un po' diversa). C'è un modo migliore, ed è quello che usano i professionisti:
la costruisco **una volta sola**, la **deposito** in un posto centrale, e da lì
chiunque la **scarica già pronta**. Quel posto si chiama **registry**.

Anche questo modulo è pratico e tranquillo: un comando alla volta, leggendo l'output.

---

## Cos'è un registry, con parole semplici

Un **registry** è un **magazzino di immagini Docker**. Ci **carico** le immagini (in
gergo: `push`) e da lì le **scarico** quando mi servono (`pull`).

> 🧠 L'immagine mentale più comoda è quella di un **app store**: chi sviluppa
> "pubblica" l'app, e chiunque la "installa" scaricandola. Il registry pubblico più
> famoso è Docker Hub. Noi però useremo quello **già incluso dentro Gitea**, così
> restiamo "in casa nostra", senza bisogno di account su servizi esterni.

A cosa mi serve, in concreto:

- **Costruisco una volta, eseguo ovunque.** Preparo l'immagine, la pubblico, e ogni
  macchina la **scarica identica**. Nessuno deve ricostruirla.
- **Tengo le versioni.** Ogni immagine ha un'etichetta, il **tag** (per esempio
  `1.0.0`). Se una versione nuova dà problemi, torno a una vecchia. Questo "tornare
  indietro" si chiama *rollback* ed è il cuore del modulo 070.
- **Separo chi costruisce da chi esegue.** Diventano due momenti distinti — è proprio
  ciò che automatizzerò nel prossimo modulo.

```
  docker build → immagine locale → docker push → REGISTRY (Gitea) → docker pull → docker run (sul server)
   "la creo"                        "la spedisco"   "magazzino"        "la scarico"   "la avvio"
```

---

## Passo 1 — Mi assicuro che Gitea sia acceso

La buona notizia è che il registry **è già dentro Gitea**: l'ho avviato nel modulo
020, non devo installare nient'altro. Controllo solo che sia in esecuzione.

Entro nella cartella del compose di Gitea:

```bash
cd devops-lezione/gitea
```

E lo avvio (se è già su, me lo dirà):

```bash
docker compose up -d gitea
```

L'indirizzo del registry è lo stesso di Gitea: **`localhost:3030`**. Me lo segno,
perché lo userò in tutti i comandi.

> ℹ️ Di solito Docker pretende una connessione sicura (HTTPS) per parlare con un
> registry, ma fa un'eccezione per `localhost`, che considera fidato. Per questo in
> locale tutto funziona senza configurazioni extra. Su un server vero servirebbe un
> certificato — ma è un problema di domani.

## Passo 2 — Creo una "chiave" per accedere (il token)

Per pubblicare devo dimostrare a Gitea chi sono. Potrei usare il mio nome utente e la
mia password, ma la buona abitudine è creare un **token**: una specie di password usa
e getta, con permessi limitati, che posso revocare quando voglio senza cambiare quella
vera. Lo creo ora perché mi servirà identico anche nel modulo 070.

In Gitea seguo questo percorso, con calma:
1. Clicco sul mio **avatar** in alto a destra → **Settings** (Impostazioni).
2. Nel menu a sinistra scelgo **Applications** (Applicazioni).
3. Trovo la sezione **"Generate New Token"**: gli do un nome che mi ricordi a cosa
   serve (per esempio `docker-registry`) e, nei permessi, scelgo **`packages`** con
   accesso in **lettura e scrittura** (è esattamente ciò che serve per caricare e
   scaricare immagini).
4. Premo **Generate Token** e **copio subito** la stringa che compare.

> ⚠️ Quella stringa la vedo **una volta sola**: se la perdo, non è un dramma, ne genero
> un'altra. La tratto come una password e non la incollo da nessuna parte di pubblico.

*(Se voglio andare veloce e saltare il token, posso usare direttamente nome utente e
password di Gitea nei comandi che seguono. Il token è solo la versione più ordinata e
sicura.)*

## Passo 3 — Entro nel registry (login)

Adesso "faccio l'accesso" al registry:

```bash
docker login localhost:3030
```

*Cosa fa:* mi chiede lo **Username** (il mio utente Gitea) e la **Password** (qui
incollo il **token** del passo precedente, oppure la mia password Gitea).
*Cosa vedo:* il messaggio `Login Succeeded`. Sono dentro.

> 🛟 Due cose che spiazzano la prima volta. Primo: mentre incollo il token/password, il
> terminale **non mostra niente** — nessun pallino, nessuna lettera. È normale, è per
> sicurezza: incollo e premo Invio lo stesso. Secondo: se leggo `login failed`,
> controllo che Gitea sia acceso, che lo username sia scritto giusto e che il token
> abbia il permesso `packages`.

## Passo 4 — Do all'immagine il suo nome completo

C'è un dettaglio importante: per finire nel registry giusto, l'immagine non può
chiamarsi soltanto `zoo-backend`. Le serve un nome **completo**, che racconta quattro
cose: dove va, di chi è, come si chiama e che versione è.

```
localhost:3030 / <tuo-utente> / zoo-backend : 1.0.0
└──registry───┘  └─proprietario┘ └──nome───┘  └tag┘
   "dove"            "di chi"      "cosa"      "versione"
```

Costruisco l'immagine già con questo nome completo (al posto di `<tuo-utente>` metto il
mio username Gitea):

```bash
cd zoo-backend
```

```bash
docker build -t localhost:3030/<tuo-utente>/zoo-backend:1.0.0 .
```

*Cosa vedo:* gli stessi passi di build del modulo 050 (e probabilmente molti `CACHED`,
visto che ho già costruito prima: gli strati vengono riusati).

Quella parte dopo i due punti, `1.0.0`, è il **tag**, cioè la **versione**. Se la
ometto, Docker mette automaticamente `latest` ("l'ultima"). Mettere un numero esplicito
è una buona abitudine: so sempre con precisione cosa sto pubblicando.

> Se l'immagine l'avevo già costruita nel modulo 050 come semplice `zoo-backend`, non
> devo ribuildarla: posso solo darle il nome nuovo con `docker tag zoo-backend
> localhost:3030/<tuo-utente>/zoo-backend:1.0.0`. È come attaccare una seconda
> etichetta alla stessa scatola.

## Passo 5 — Pubblico l'immagine (push)

Ci siamo, la spedisco nel magazzino:

```bash
docker push localhost:3030/<tuo-utente>/zoo-backend:1.0.0
```

*Cosa fa:* carica l'immagine su Gitea, **uno strato alla volta** (ecco di nuovo i
layer del modulo 050).
*Cosa vedo:* una riga per ogni strato che viene caricato e, alla fine, un codice lungo
che inizia con `sha256:` — è la "firma" univoca dell'immagine pubblicata.

Ora la guardo con i miei occhi: apro `http://localhost:3030`, vado sul mio profilo e
clicco la scheda **Packages** (Pacchetti). Lì trovo **`zoo-backend`** con il tag
`1.0.0`. 🎉 L'immagine è ufficialmente nel magazzino.

## Passo 6 — La scarico e la avvio, per dimostrare che funziona

Questo è il senso di tutto: da qualunque macchina che può raggiungere il registry (qui
è lo stesso PC, ma immagino sia un server lontano) posso prendere l'immagine **già
pronta**, senza ricostruirla.

Per rendere la prova convincente, prima **cancello la copia locale** dell'immagine, in
modo da essere costretto a riscaricarla davvero:

```bash
docker rmi localhost:3030/<tuo-utente>/zoo-backend:1.0.0
```

Adesso la scarico dal registry:

```bash
docker pull localhost:3030/<tuo-utente>/zoo-backend:1.0.0
```

*Cosa vedo:* gli strati che vengono scaricati, poi `Status: Downloaded`.

La avvio:

```bash
docker run -d --name zoo -p 3000:3000 localhost:3030/<tuo-utente>/zoo-backend:1.0.0
```

E verifico:

```bash
curl http://localhost:3000/health
```

*Cosa vedo:* `{"status":"ok",...}`. Sto eseguendo **esattamente** l'immagine che avevo
pubblicato — stesso codice, stesse librerie, identica. Questo è il famoso "costruisco
una volta, eseguo ovunque", finalmente toccato con mano.

> 🏭 **Nota:** questo `docker run` a mano serve solo a **dimostrare** che l'immagine
> scaricata funziona. In produzione i container non si avviano così, uno per uno: se ne
> occupa un **orchestratore** (Docker Compose per stack piccoli, Kubernetes/Swarm su
> larga scala). Nel modulo 070 infatti sarà la **pipeline** a scaricare e avviare
> l'immagine al posto tuo.

Finita la prova, faccio pulizia come nel modulo 050:

```bash
docker stop zoo && docker rm zoo
```

## Passo 7 — Le versioni: a cosa servono davvero i tag

Quando un domani rilascio una versione nuova, costruisco e pubblico con un **tag
diverso**, senza cancellare la vecchia. Per esempio, dopo qualche modifica:

```bash
docker build -t localhost:3030/<tuo-utente>/zoo-backend:1.1.0 .
```

```bash
docker push localhost:3030/<tuo-utente>/zoo-backend:1.1.0
```

A questo punto nel magazzino (Gitea → Packages) ci sono **tutte e due**: `1.0.0` e
`1.1.0`. Il vantaggio si capisce subito: se la `1.1.0` avesse un problema, mi basta
riscaricare e riavviare la `1.0.0` per tornare a una versione che funzionava. Questo è
il **rollback**, che nel prossimo modulo renderò automatico.

> 📌 Sui numeri c'è una convenzione (si chiama *SemVer*): `major.minor.patch`. Alzo
> l'ultimo numero per una piccola correzione, quello di mezzo per una funzione nuova
> che non rompe nulla, il primo per un cambiamento grosso che cambia le carte in
> tavola. Non è obbligatorio, ma è il modo in cui quasi tutti numerano le versioni.

## I comandi di questo modulo

```bash
docker login localhost:3030                                   # entra nel registry
docker build -t localhost:3030/<utente>/zoo-backend:1.0.0 .   # costruisci col nome completo
docker tag <vecchio-nome> localhost:3030/<utente>/zoo-backend:1.0.0  # oppure rinomina
docker push localhost:3030/<utente>/zoo-backend:1.0.0         # pubblica (spedisci)
docker pull localhost:3030/<utente>/zoo-backend:1.0.0         # scarica
docker logout localhost:3030                                  # esci dal registry
```

---

## 🔗 Collegamento con le slide «CI/CD e Docker»

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| "Ship": pubblicare l'immagine | `docker push` su un registry (qui Gitea). |
| Container registry / magazzino di immagini | Spiegazione iniziale: l'app store per immagini. |
| Upload dell'immagine su un registry | Passo 5 (le slide usano Docker Hub; noi il registry di Gitea, stesso concetto). |
| Tag / versione dell'immagine | Passi 4 e 7: `:1.0.0`, `:1.1.0`, `latest` e SemVer. |
| Sicurezza / gestione credenziali | Passo 2: il token con permessi limitati al posto della password. |

➡️ Adesso so pubblicare, scaricare e versionare le immagini **a mano**. Nel prossimo
modulo faccio fare tutto questo **alla pipeline**, in automatico a ogni push: così
separo davvero il costruire dall'eseguire, e ottengo il rollback →
`070-CICD-CON-REGISTRY.md`.
