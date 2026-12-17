# 🍵 Gitea su Docker — il tuo Git server

> 📍 **Sei qui: modulo 2 di 8.** Prima fai il modulo `010-GIT-BASI.md`.
> Dopo questo → `030-DEPLOY-MANUALE.md`. Panoramica: `../00-INIZIA-DA-QUI.md`.

Nel modulo 010 hai creato un repository **locale**: la cronologia vive solo sul tuo
computer, nella cartella `zoo-backend`. Adesso aggiungiamo un repository **remoto**.

## Perché ci serve un server Git (e cos'è Gitea)

Un repository **locale** ha tre limiti: se si rompe il PC perdi tutto; non puoi
condividerlo con altri; e non puoi deployarlo (un server deve poter "scaricare" il
codice da qualche parte). Serve quindi un posto **centrale** dove mettere il codice.

**Gitea** è esattamente questo: un server Git con interfaccia web (repo, issue,
pull request, CI/CD). È un "**GitHub di casa**", leggero e self-hosted. Lo facciamo
girare con Docker, così è identico su Windows, Mac e Linux.

> 🧭 **Tieni a mente questo schema**, lo useremo per tutto il modulo:
> ```
>   La tua cartella zoo-backend            Gitea (server, in Docker)
>   (repository LOCALE)                    (repository REMOTO, "origin")
>          │   git push  ───────────────────────▶   │   (mando su Gitea i miei commit)
>          │   ◀───────────────────────  git pull    │   (scarico i commit altrui)
> ```
> La tua cartella **non sparisce e non si sposta**: resta dov'è. Gitea ne tiene una
> **copia sincronizzata**. I due sono collegati da un nome: **`origin`**.

---

## Prerequisiti per OS (Docker)

Tutto gira in Docker, quindi la procedura è la **stessa** ovunque; cambia solo come
avere Docker pronto:

- **Windows:** Docker Desktop con **WSL2** attivo (Settings → Resources → WSL
  Integration → abilita la tua distro). Lavora nel terminale **Ubuntu/WSL** e tieni
  i file nella home Linux (`~/...`), non su `/mnt/c/...`.
- **Mac:** Docker Desktop avviato.
- **Linux:** Docker Engine attivo; se `docker` chiede sudo, aggiungi il tuo utente
  al gruppo `docker` (`sudo usermod -aG docker $USER`, poi riapri la sessione).

Verifica che Docker risponda:

```bash
docker --version
docker ps
```

---

## Passo 1 — Avvia Gitea

**Perché:** Gitea è un programma; per usarlo deve essere in esecuzione. Lo avviamo
come container Docker, partendo dal `docker-compose.yml` già pronto in questa lezione.

**1.1** Entra nella cartella che contiene il compose di Gitea:

```bash
cd devops-lezione/gitea
```

**1.2** Avvia **solo** il servizio Gitea (il runner lo accenderemo nel modulo 040):

```bash
docker compose up -d gitea
```

*Cosa fa:* scarica l'immagine di Gitea (la prima volta) e la avvia in background.
*Cosa ci aspettiamo:*

```bash
docker compose ps        # il servizio "gitea" risulta "running"
```

**1.3** Apri Gitea nel browser: **http://localhost:3030**

> Perché la porta **3030**? Perché la zoo API gira sulla **3000**: usando una porta
> diversa i due non si scontrano. *Cosa ci aspettiamo:* la pagina di Gitea si apre.
> 🪟 Windows: aprila nel browser di Windows normalmente, il forwarding WSL2 è automatico.

---

## Passo 2 — Configurazione iniziale e account

**Perché:** è un'installazione nuova, va inizializzata una volta sola; e ci serve un
utente per poter creare repository.

**2.1** Alla prima apertura compare la pagina di **installazione**: le impostazioni
di default vanno bene (database SQLite già impostato). Scorri in fondo e premi
**"Installa Gitea"**. *Cosa ci aspettiamo:* dopo qualche secondo arrivi alla
homepage di Gitea.

**2.2** **Registra il primo utente** (link "Registrati"). ⚠️ **Importante:** il
primo account creato diventa **amministratore** — ci servirà per la CI/CD nel
modulo 040. Scegli username e password, accedi.

---

## Passo 3 — Crea il repository `zoo-backend` su Gitea

**Perché:** è il "contenitore" remoto che riceverà il tuo codice. Per ora è vuoto:
lo riempiremo col push (Passo 4).

**3.1** In alto a destra: **+ → New Repository (Nuovo repository)**.
**3.2** Nome: `zoo-backend`. **Lascialo vuoto** (non spuntare "Initialize with
README"): ci mettiamo il nostro codice, non vogliamo file extra che darebbero
conflitti.
**3.3** Premi **Create Repository**.

*Cosa ci aspettiamo:* una pagina che dice "repository vuoto" e ti mostra l'URL, tipo
`http://localhost:3030/<tuo-utente>/zoo-backend.git`. Tienilo da parte: ci serve ora.

---

## Passo 4 — Collega la cartella locale a Gitea e fai il primo `push`

**Perché:** dobbiamo dire alla tua cartella locale "il tuo server di riferimento è
quel repo su Gitea", e poi spedirgli i commit.

> 🧭 **Che fine fa la tua cartella?** Nessuna: continui a lavorare lì come prima.
> Stiamo solo aggiungendole un collegamento verso Gitea. Dopo il push avrai lo
> **stesso** codice in due posti: la tua cartella (intatta) e Gitea.

**4.1** Torna nella cartella del **progetto** (quella del modulo 010, dove hai fatto
`git init` e i commit). Attenzione: NON è la cartella `gitea/` di prima.

```bash
cd ~/percorso/della/tua/zoo-backend
```

**4.2** Collega il repository remoto (sostituisci `<tuo-utente>` col tuo username):

```bash
git remote add origin http://localhost:3030/<tuo-utente>/zoo-backend.git
```

*Cosa fa:* registra un remote chiamato **`origin`** che punta a Gitea. `origin` è
solo un soprannome: invece di riscrivere l'URL ogni volta, dici "origin".
*Cosa ci aspettiamo:* nessun messaggio (è normale). Verifica con `git remote -v`.

**4.3** Assicurati che il branch principale si chiami `main`:

```bash
git branch -M main
```

**4.4** Spedisci codice e cronologia a Gitea:

```bash
git push -u origin main
```

*Cosa fa:* `push` = "spingi i miei commit sul remote". `-u origin main` lega il tuo
`main` locale al `main` di Gitea, così d'ora in poi basterà `git push`.
*Cosa ci aspettiamo:* Git chiede **username e password** di Gitea (la prima volta),
poi mostra un riepilogo dell'invio.

**4.5** Ricarica la pagina del repo nel browser.

*Cosa ci aspettiamo:* ora vedi **tutti i file e i commit** su Gitea. 🎉 Il codice è
ufficialmente in due posti sincronizzati.

---

## Passo 5 — Collaborare: Issue e Pull Request

**Perché:** è ciò che rende un server Git utile quando si lavora in gruppo:
tracciare il lavoro e far rivedere le modifiche prima di unirle.

**Issue (segnalazioni/compiti).** Nel repo → scheda **Issues → New Issue**: apri una
segnalazione legata allo zoo, es. *"Aggiungere l'endpoint `GET /api/animals/adults`
che restituisce solo gli animali adulti (età ≥ 2)"*. Serve a dire *cosa va fatto* e
a discuterne. *Cosa ci aspettiamo:* l'issue compare nell'elenco, con un numero (#1).

**Pull Request (proposta di modifica rivista da altri).** Il flusso tipico, sulla
stessa funzionalità dello zoo:

1. Crei un branch per la modifica e lo spingi su Gitea:
   ```bash
   git switch -c feature/animali-adulti
   # ...aggiungi l'endpoint degli animali adulti, git add, git commit...
   git push -u origin feature/animali-adulti
   ```
2. In Gitea compare un avviso con il pulsante per aprire una **Pull Request** da
   `feature/animali-adulti` verso `main`.
3. Un altro studente la **rivede** (scheda *Files changed*), commenta e, se è ok, fa
   **Merge**.
4. Il `main` su Gitea ora contiene la modifica. In locale ti allinei con `git pull`.

*Cosa ci aspettiamo:* nessuno spinge "a caso" su `main`; ogni modifica passa da una
revisione. È così che si lavora nei progetti veri.

---

## Passo 6 — Una Pull Request con conflitto (esempio pratico)

> 🔗 **Collegamento col modulo 010.** Merge e conflitti li hai imparati nel
> `010-GIT-BASI.md` (Passo 7-8), fatti **in locale**. Qui rivediamo lo stesso
> concetto ma "dal vivo" su Gitea: anche una **Pull Request può andare in
> conflitto**, ed è normale. Capita quando `main` è cambiato (qualcun altro ha
> fatto merge) *dopo* che hai creato il tuo branch, e le modifiche toccano le
> **stesse righe**. È utile saperlo gestire perché in team succede di continuo.

Creiamo il conflitto apposta, tutto sullo stesso progetto. Comandi **uno alla volta**.

**6.1** Parti da `main` aggiornato:

```bash
git switch main
git pull
```

**6.2** Crea un branch e modifica la **prima riga** del `README.md`:

```bash
git switch -c feature/descrizione
```
Apri `README.md`, metti come prima riga `# Zoo API – descrizione dello zoo`, salva, poi:
```bash
git commit -am "README: aggiungo descrizione"
git push -u origin feature/descrizione
```

**6.3** In Gitea apri la **Pull Request** `feature/descrizione → main` (per ora è
mergeabile, nessun conflitto).

**6.4** Ora simuliamo "un collega che intanto cambia `main`": torna su `main` e
modifica la **stessa prima riga** in modo diverso:

```bash
git switch main
```
Apri `README.md`, metti come prima riga `# Zoo API – titolo aggiornato su main`,
salva, poi:
```bash
git commit -am "README: titolo aggiornato su main"
git push
```

**6.5** Ricarica la pagina della Pull Request su Gitea.

*Cosa ci aspettiamo:* Gitea mostra **"This branch has conflicts that must be
resolved"** e il pulsante Merge è bloccato. Esattamente il conflitto del modulo
010, ma su una PR.

### Come risolverlo — due modi

**🅰️ Dall'interfaccia di Gitea (comodo per conflitti semplici)**
1. Nella PR clicca **"Resolve Conflicts"**.
2. Si apre un editor web col file e i marcatori `<<<<<<<`, `=======`, `>>>>>>>`
   (gli stessi del modulo 010).
3. Scegli/combina la riga giusta e **cancella i marcatori**, poi premi
   **"Commit Merge" / "Mark as resolved"**.
4. La PR diventa verde → premi **Merge**.

**🅱️ In locale (sempre valido, anche per conflitti complessi)**
```bash
git switch feature/descrizione   # mi metto sul branch della PR
git pull origin main             # porto dentro main: QUI scoppia il conflitto
```
Ora risolvi **come nel Passo 8 del modulo 010** (a mano, oppure con i pulsanti di
VS Code). Poi:
```bash
git add README.md
git commit -m "Risolvo il conflitto con main"
git push
```
Torna alla PR su Gitea: si è **aggiornata da sola** e ora è mergeabile → **Merge**.

> 💡 **Morale:** il conflitto è sempre lo stesso concetto (due modifiche sulla
> stessa riga). Cambia solo *chi orchestra il merge*: nel 010 lo facevi tu in
> locale, qui lo fa la Pull Request su Gitea — ma la risoluzione è identica.

---

## Passo 7 — Il runner lo accendiamo dopo

Nel `docker-compose.yml` c'è anche un servizio **runner** (l'esecutore della CI/CD):
lo lasciamo **spento** per ora, lo useremo nel modulo 040.

---

## 🔗 Collegamento con le slide «Architetture Cloud»

| Concetto nelle slide | Collegamento con questo modulo |
|---|---|
| **Modelli IaaS / PaaS / SaaS** (slide #6-7) | Gitea è un servizio che **ospiti tu** (self-hosted) dentro un container: è l'alternativa "in casa" a un SaaS come GitHub. Far girare un servizio in un container è un mattone tipico dell'infrastruttura cloud. |
| **CI/CD — Deployment continuo** (slide #10) | Un **repository centrale** (Gitea) è il punto da cui parte la pipeline: il deploy automatico (modulo 040) si aggancia ai `push` su questo server. |
| **Affidabilità / lavoro in team** | Issue e Pull Request danno un processo ordinato (proporre → rivedere → unire), come nei progetti cloud-native sviluppati da più persone. |

➡️ Il codice ora è anche su Gitea. Nel prossimo modulo lo prendiamo da lì e lo
mettiamo **in esecuzione** su un "server" → `030-DEPLOY-MANUALE.md`.
