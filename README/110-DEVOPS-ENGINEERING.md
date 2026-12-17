# 🧭 Cos'è il DevOps Engineering (il quadro d'insieme)

> 📍 **Modulo avanzato / capstone.** Puoi leggerlo alla **fine** del percorso (come
> riepilogo che dà senso a tutto) oppure all'**inizio** (come mappa). Non richiede
> comandi: è il modulo in cui *capisci la disciplina*, non un tool.
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Finora hai imparato tanti **strumenti** (Git, Gitea, Docker, CI/CD, registry, Render,
Prometheus…). Ma **DevOps non è un tool**: è un **modo di lavorare**. Questo modulo mette
insieme i pezzi e ti spiega la disciplina che c'è sotto — quella che fa la differenza tra
"so usare gli strumenti" e "capisco cosa sto facendo e perché".

---

## 1. Il problema che DevOps risolve: il "muro"

Immagina un'azienda con due squadre separate:

- gli **sviluppatori** (*Dev*): scrivono il codice, vogliono rilasciare **novità in
  fretta**;
- gli **operativi** (*Ops*): tengono i server in piedi, vogliono **stabilità** e temono i
  cambiamenti (ogni rilascio può rompere qualcosa).

Tra le due squadre c'è un **muro**: i Dev "buttano il codice oltre il muro" e gli Ops si
arrangiano a metterlo in produzione. Risultato classico: rilasci rari, lenti e pieni di
paura; e quando qualcosa si rompe, parte il gioco del *"colpa tua / colpa mia"*.

**DevOps abbatte quel muro.** L'idea, in una frase: **le stesse persone (o lo stesso
processo automatizzato) si occupano di *costruire* e di *far funzionare* il software**,
con strumenti condivisi e responsabilità comune. "Dev" + "Ops" = **DevOps**.

> 🧠 È lo stesso salto che hai fatto tu nel corso: prima "scrivi il codice", poi impari a
> **containerizzarlo, deployarlo, automatizzarlo e monitorarlo**. Quando una persona sa
> fare *tutto il giro*, il muro non esiste più.

---

## 2. La cultura prima dei tool: il modello CALMS

DevOps si riassume spesso con l'acronimo **CALMS**. Non impararlo a memoria: capiscilo,
perché è la bussola.

- **C — Culture (cultura):** Dev e Ops collaborano, obiettivi condivisi, niente caccia al
  colpevole. Quando qualcosa va storto si fa un *post-mortem senza colpe* ("cosa ha
  fallito nel processo?"), non si punisce la persona.
  *→ Vantaggio:* le persone **non nascondono** gli errori per paura, quindi i problemi
  vengono a galla e si risolvono presto (e non si ripetono).
- **A — Automation (automazione):** tutto ciò che si ripete si **automatizza** (build,
  test, deploy…). L'hai già fatto: la CI/CD dei moduli 040/070/080.
  *→ Vantaggio:* meno **errori umani**, rilasci **ripetibili e veloci**, e le persone
  impiegano il tempo su cose utili invece che su lavoro noioso e a rischio.
- **L — Lean (snello):** rilasci **piccoli e frequenti** invece di rari e giganteschi.
  *→ Vantaggio:* se un rilascio piccolo rompe qualcosa, capisci **subito cosa** è stato
  (hai cambiato poco) e torni indietro in un attimo. Meno rischio a ogni passo.
- **M — Measurement (misurazione):** *"non puoi migliorare ciò che non misuri"*. Log,
  metriche, monitoraggio (modulo 090) servono a questo.
  *→ Vantaggio:* decidi con i **numeri**, non a naso; e ti accorgi che qualcosa peggiora
  **prima** che se ne accorgano gli utenti.
- **S — Sharing (condivisione):** conoscenza, strumenti e responsabilità condivisi. Anche
  questa documentazione è "sharing".
  *→ Vantaggio:* niente **"collo di bottiglia"** (l'unica persona che sa come si fa): se
  qualcuno è in ferie, il team va avanti lo stesso.

> In una frase: **DevOps = cultura di collaborazione + automazione + rilasci piccoli e
> frequenti + misurare tutto.** Gli strumenti sono solo il *come*.

---

## 3. Il ciclo DevOps (e dove ricade ciò che hai fatto)

Il lavoro DevOps si disegna come un **anello continuo** (spesso a forma di ∞): non c'è
una "fine", si gira sempre. Ecco le fasi, e — cosa importante — **dove le hai già
toccate** nel corso:

```
   PLAN → CODE → BUILD → TEST → RELEASE → DEPLOY → OPERATE → MONITOR ↺ (si ricomincia)
```

| Fase | Cosa vuol dire | Nel corso l'hai vista in… |
|---|---|---|
| **Plan** | Decidere cosa fare (issue, task) | Issue su Gitea (020) |
| **Code** | Scrivere e versionare il codice | Git (010), Gitea + Pull Request (020) |
| **Build** | Trasformare il codice in un artefatto eseguibile | Docker image (025/050), build in CI (040/070) |
| **Test** | Verificare che funzioni | Health-check/test nella pipeline (040) |
| **Release** | Versionare il rilascio e **promuoverlo tra ambienti** | Tag e immagini versionate (060/070); staging → produzione guidato dai branch (100) |
| **Deploy** | Mettere in esecuzione | Manuale (030), automatico (040/070), remoto (080), su **più ambienti** staging/prod (100) |
| **Operate** | Tenere in piedi il servizio e gli ambienti | Compose, restart, gestione ambienti (030, 100) |
| **Monitor** | Osservare e farsi avvisare | Log, metriche, Grafana, alert (090) |

Guarda la tabella: **hai già percorso tutto l'anello.** Questo modulo serve a farti
vedere che quei moduli non erano pezzi scollegati — erano le tappe di **un unico ciclo**.

---

## 4. Il ruolo del DevOps engineer (cosa fa davvero)

Un DevOps engineer non "scrive l'app" al posto dei Dev, e non "clicca sui server" al
posto degli Ops. Costruisce e mantiene la **strada automatizzata** che porta il codice
dal computer di uno sviluppatore fino agli utenti, in modo **veloce, ripetibile e
sicuro**. In concreto:

- progetta e cura le **pipeline** CI/CD (la "catena di montaggio");
- **containerizza** le applicazioni e ne gestisce le immagini;
- prepara e governa gli **ambienti** (dev/staging/produzione);
- imposta **monitoraggio e alert** perché i problemi si vedano subito;
- automatizza l'**infrastruttura** (server, reti, database) — idealmente *come codice*;
- si preoccupa di **sicurezza** e **affidabilità** lungo tutta la strada.

La **mentalità** che tiene insieme tutto:

- **"Everything as code":** codice, configurazioni, infrastruttura, pipeline… tutto
  scritto in file versionati con Git.
  *→ Vantaggio:* tutto è **tracciabile** (chi ha cambiato cosa), **ripetibile** (ricreo
  l'ambiente identico in minuti) e **annullabile** (torno a ieri con un comando). Niente
  "l'ho fatto cliccando ma non ricordo come".
- **Automazione prima del lavoro manuale:** se lo fai due volte a mano, la terza
  automatizzalo.
  *→ Vantaggio:* velocità e **zero errori di distrazione**; il processo funziona uguale
  alle 9 di mattina e all'una di notte.
- **Feedback rapido:** scoprire i problemi in **secondi** (in pipeline), non in
  produzione davanti agli utenti.
  *→ Vantaggio:* un bug scoperto in pipeline costa un minuto; lo stesso bug in produzione
  costa clienti arrabbiati. Prima lo trovi, meno costa.
- **Misurare, non indovinare:** decisioni basate su metriche e log.
  *→ Vantaggio:* migliori davvero (sai *cosa* migliorare), invece di "sembra che vada
  meglio".

---

## 5. Come si misura se stai facendo bene DevOps: le metriche DORA

Esiste una risposta "scientifica" (dalla ricerca *DORA*) a *"quanto è in salute il nostro
DevOps?"*. Quattro numeri:

1. **Deployment Frequency** — ogni quanto rilasci. (I team migliori: anche più volte al
   giorno.)
2. **Lead Time for Changes** — quanto passa da "ho scritto la modifica" a "è in
   produzione". (Più corto è, meglio è.)
3. **Change Failure Rate** — quale percentuale di rilasci causa un problema.
4. **Mean Time to Recovery (MTTR)** — quanto ci metti a **ripristinare** dopo un guasto.
   (Qui entra il **rollback** del modulo 070: recupero in un attimo.)

> 🧠 Il messaggio controintuitivo della ricerca: chi rilascia **spesso e in piccolo**
> (Lean!) non solo va più veloce, ma è anche **più stabile** — perché i cambiamenti
> piccoli si controllano e si annullano facilmente. Velocità e stabilità **non** sono in
> contrasto: DevOps le ottiene entrambe.

---

## 6. La mappa delle prossime tappe (dove si va a "livello engineering")

Hai le fondamenta. Da qui, i temi che rendono un DevOps engineer "senior" — ognuno in una
riga, per sapere **cosa sono e perché esistono**:

- **Infrastructure as Code (Terraform/Ansible):** creare server, reti, database
  **scrivendo file** invece di cliccare in un pannello.
  *→ Vantaggio:* ricrei un'intera infrastruttura identica in minuti (nuovo cliente, nuovo
  ambiente, ripristino dopo un disastro), e la versioni con Git come il codice.
- **Orchestrazione (Kubernetes):** far girare tanti container su più macchine.
  *→ Vantaggio:* **self-healing** (se un container muore, ne riparte un altro da solo),
  **scaling** (più copie in automatico sotto carico) e **rolling update** (aggiorni senza
  spegnere il servizio). In pratica: il servizio "si tiene su da solo".
- **DevSecOps (sicurezza nella pipeline):** scansionare immagini e dipendenze
  (es. *Trivy*) e gestire i **segreti** in modo sicuro (es. *Vault*).
  *→ Vantaggio:* trovi le vulnerabilità **prima** di andare in produzione (sicurezza
  "spostata a sinistra"), invece di scoprirle quando ti bucano.
- **GitOps (ArgoCD/Flux):** la **verità** dello stato di produzione è un repository Git;
  uno strumento allinea in automatico il sistema a ciò che è scritto lì.
  *→ Vantaggio:* per cambiare la produzione fai una PR su Git (rivista e tracciata), non
  comandi a mano sul server; e se qualcuno modifica il server "di nascosto", lo strumento
  lo **riporta** allo stato dichiarato. "Git come unico telecomando".
- **SRE — Site Reliability Engineering (SLI/SLO/error budget):** trasformare
  l'affidabilità in **numeri con obiettivi** ("il 99,9% delle richieste deve andare a buon
  fine") e decidere quanto rischiare in base a un "budget di errori".
  *→ Vantaggio:* smetti di litigare su "quanto dobbiamo essere stabili?" — c'è un numero
  concordato; finché il budget di errori regge, puoi rilasciare novità serenamente. È
  l'evoluzione del monitoraggio (modulo 090).

---

## In una frase

> **DevOps è far collaborare chi costruisce e chi gestisce il software, automatizzando la
> strada dal codice agli utenti, rilasciando spesso e in piccolo, e misurando tutto per
> migliorare.** Gli strumenti che hai imparato sono il "come"; questo è il "perché".

Ora, quando dirai *"conosco il DevOps"*, saprai che non stai parlando di un programma da
installare, ma di un **modo di lavorare** — e ne hai già percorso l'intero ciclo con le
tue mani. 🚀
