# 📈 Osservabilità — vedere, misurare e monitorare l'app

> 📍 **Modulo avanzato** (dopo il percorso 010 → 080). Prerequisito: aver **deployato**
> l'app almeno una volta (modulo 030 in locale, o 080 su un server remoto).
> Panoramica: `../00-INIZIA-DA-QUI.md`.

Hai messo l'app online. Ora la domanda vera: **come faccio a sapere che sta
funzionando bene?** Se rallenta, se dà errori, se un endpoint si rompe — come me ne
accorgo, prima che me lo dicano gli utenti? La risposta è l'**osservabilità**: rendere
l'app "trasparente", così dall'esterno posso capire cosa sta facendo.

Si regge su **tre pilastri**:

```
  LOG           →  cosa è successo   (eventi, uno per riga: "richiesta X, errore Y")
  METRICHE      →  quanto / quanti   (numeri nel tempo: richieste/sec, latenza, errori)
  MONITORAGGIO  →  avvisami!         (controlli automatici + alert quando qualcosa non va)
```

Li vediamo uno alla volta, dal più semplice.

---

## Parte 1 — I log: "cosa è successo"

### Vedere i log che ho già

I log sono il diario dell'app. Li guardo così:

```bash
docker compose logs -f
```

*Cosa vedo:* i messaggi dell'app in tempo reale (`-f` = "segui"). Su un server remoto
(modulo 080) invece uso il **visualizzatore log** della piattaforma (Render → scheda
*Logs*; Railway → *Deployments → View Logs*).

> 🔑 **Regola d'oro:** l'app deve scrivere i log su **stdout** (lo schermo), non su un
> file dentro il container. Così li cattura Docker e la piattaforma. La nostra app lo fa
> già (usa `console.log`).

### Renderli utili: log strutturati

Il problema dei `console.log` sparsi è che sono **testo libero**, difficile da filtrare.
In produzione si usano **log strutturati** (in **JSON**), con un **livello** (`info`,
`warn`, `error`) e un log automatico **per ogni richiesta HTTP**. Aggiungo **pino**, un
logger veloce e standard per Node.

**1.1** Installo pino e il suo middleware per Express:

```bash
npm install pino pino-http
```

**1.2** In `src/app.ts`, aggiungo il logger delle richieste (in alto, insieme agli altri
`app.use`):

```ts
import pinoHttp from 'pino-http';

// Logga automaticamente OGNI richiesta: metodo, url, status e durata, in JSON.
app.use(pinoHttp());
```

Da ora, a ogni chiamata vedo una riga JSON tipo:
`{"level":"info","req":{"method":"GET","url":"/api/animals"},"res":{"statusCode":200},"responseTime":12,...}`.

**1.3** Per i miei messaggi uso i **livelli** invece di `console.log`. Dentro un
handler ho `req.log`; altrove creo un logger:

```ts
import pino from 'pino';
export const logger = pino();

logger.info('Server avviato');
logger.warn('Recinto quasi pieno');
logger.error({ err }, 'Errore nel salvataggio'); // l'oggetto err viene loggato strutturato
```

*Perché JSON e livelli:* gli strumenti (la piattaforma, o sistemi come Loki/ELK)
sanno **filtrare** e **cercare** nei log JSON ("mostrami solo gli `error` dell'ultima
ora"). Con il testo libero non si può.

---

## Parte 2 — Le metriche: "quanto / quanti"

Le **metriche** sono **numeri campionati nel tempo**: quante richieste al secondo,
quanto durano, quanti errori, quanta memoria usa l'app. Servono a vedere **tendenze**
("la latenza sta salendo da un'ora") che nei log non si notano.

Tre tipi base:
- **Counter** — un contatore che **solo sale** (es. numero totale di richieste).
- **Gauge** — un valore che **sale e scende** (es. memoria usata, richieste in corso).
- **Histogram** — una **distribuzione** (es. quante richieste sono durate <100ms, <500ms…).

L'app le "pubblica" su un endpoint **`/metrics`** in un formato standard
(**Prometheus**). Uso la libreria **prom-client**.

**2.1** Installo:

```bash
npm install prom-client
```

**2.2** Creo `src/metrics.ts`:

```ts
import client from 'prom-client';

// Un "registro" che raccoglie tutte le metriche.
export const register = new client.Registry();

// Metriche di default di Node (CPU, memoria, event loop…): gratis.
client.collectDefaultMetrics({ register });

// Una metrica nostra: conta le richieste HTTP per metodo/rotta/status.
export const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Numero totale di richieste HTTP',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});
```

**2.3** In `src/app.ts`: un piccolo middleware che conta le richieste, e l'endpoint
`/metrics`:

```ts
import { register, httpRequests } from './metrics.js';

// Conta ogni richiesta quando finisce.
app.use((req, res, next) => {
  res.on('finish', () => {
    httpRequests.inc({ method: req.method, route: req.path, status: res.statusCode });
  });
  next();
});

// Endpoint che espone le metriche (lo leggerà Prometheus).
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
```

**2.4** Provo:

```bash
curl http://localhost:3000/metrics
```

*Cosa vedo:* un testo con tante righe tipo `http_requests_total{method="GET",...} 5` e
le metriche di sistema. Non è bello da leggere a mano — ci pensa Grafana (sotto).

> ⚠️ In produzione `/metrics` di solito **non** va esposto pubblicamente (contiene
> dettagli interni): si protegge o si tiene su una rete privata. Per imparare, in
> locale, va bene così.

---

## Parte 3 (opzionale) — Il cruscotto: Prometheus + Grafana

L'endpoint `/metrics` che ho appena creato "sputa" numeri, ma sono grezzi e cambiano di
continuo: guardarli a mano non serve a nulla. Mi servono due strumenti che, **insieme**,
formano lo stack di monitoraggio open-source più usato al mondo: **Prometheus** e
**Grafana**. Prima capisco *cosa sono e perché li usiamo*, poi li avvio.

### Cos'è Prometheus (e perché lo usiamo)

**Prometheus** è un **database specializzato per le metriche** (tecnicamente un
*time-series database*: memorizza numeri, ognuno con il suo **orario**). Ma la cosa più
importante è **come** raccoglie i dati:

- **Va lui a prenderli**, a intervalli regolari (ogni 15 secondi nel nostro caso): apre
  il tuo `/metrics`, legge i numeri e li salva con l'ora. Questo si chiama **scrape**
  ("raschiare via" i dati). È il modello **pull** ("tiro io i dati").
- L'app **non deve sapere** che Prometheus esiste: si limita a esporre `/metrics`. È
  Prometheus a farsi il giro dei suoi "bersagli" (*target*) e leggere.

> 🧠 **Perché il modello "pull" (e non l'app che spinge i dati)?** Perché è più robusto e
> semplice: se aggiungo una seconda app, mi basta dire a Prometheus "leggi anche
> quell'altro `/metrics`", senza toccare le app. E se un'app è giù, Prometheus se ne
> accorge subito (lo scrape fallisce) → è già un segnale utile.

**Perché scegliamo Prometheus:** è lo **standard di fatto** per le metriche (open-source,
nato in casa cloud-native), parla con quasi tutto, ed è fatto apposta per questo. Ha
anche un suo linguaggio per interrogare i numeri, **PromQL** (es. `rate(...)` = "a che
ritmo cresce questo contatore"). Ha una sua paginetta web, ma spartana: per i grafici
belli si usa Grafana.

### Cos'è Grafana (e perché insieme a Prometheus)

**Grafana** è lo strumento che **disegna** i dati: prende i numeri da una **fonte dati**
(*data source*) — nel nostro caso Prometheus — e li trasforma in **grafici, pannelli e
cruscotti** (*dashboard*) leggibili a colpo d'occhio. In più sa fare **alert**: se un
numero supera una soglia, ti **avvisa** (via email, Slack…).

> 🧩 **Divisione dei compiti (la chiave da capire):**
> - l'**app** *produce* le metriche (`/metrics`);
> - **Prometheus** le *raccoglie e conserva* (con l'orario);
> - **Grafana** le *mostra e ti avvisa*.
>
> Tre pezzi, tre lavori diversi. Nessuno fa il lavoro dell'altro: per questo si usano
> **insieme**. È lo stack "PLG/Prometheus+Grafana" che trovi in tantissime aziende.

```
   la tua app            Prometheus                 Grafana
   /metrics   ──scrape──▶ conserva i numeri ──query──▶ grafici + alert ──email──▶ te
   (produce)             (raccoglie)                 (mostra/avvisa)
```

### Ora lo avvio

In questa cartella c'è uno stack pronto (tre servizi: Prometheus, Grafana, MailHog):
`devops-lezione/monitoring/`. MailHog è il "finto server email" per gli alert, lo uso
nella Parte 4.

**3.1** Avvio lo stack (l'app deve essere già in esecuzione su `localhost:3000`, con
l'endpoint `/metrics` della Parte 2):

```bash
cd devops-lezione/monitoring
```

```bash
docker compose up -d
```

**3.2** Apro **Prometheus** su `http://localhost:9090`. Per controllare che stia
leggendo la mia app: menu **Status → Targets**. Il target `zoo-api` deve essere **UP**
(verde) — vuol dire che lo scrape del mio `/metrics` funziona. (Se è DOWN, vedi la nota
in fondo.)

> 💡 Curiosità: su Prometheus, in *Graph*, posso già scrivere una query PromQL (es.
> `http_requests_total`) e vedere il numero. Ma è scomodo: passo a Grafana.

**3.3** Apro **Grafana** su `http://localhost:3001` (primo accesso: utente `admin`,
password `admin`; me la fa cambiare).

**3.4** Collego Grafana a Prometheus (la "fonte dati"): menu **Connections → Data
sources → Add data source → Prometheus**. Nel campo URL scrivo:

```
http://prometheus:9090
```

> ❓ **Perché `prometheus` e non `localhost`?** Perché Grafana e Prometheus sono due
> container nella **stessa rete** Docker (stesso compose): lì si raggiungono per
> **nome del servizio** (`prometheus`), non con `localhost` (che dentro il container di
> Grafana sarebbe Grafana stesso). È lo stesso concetto di rete visto nel modulo 040.

Premo **Save & test**: deve dire "Data source is working".

**3.5** Creo il primo grafico: **Dashboards → New → New dashboard → Add visualization**,
scelgo Prometheus come fonte e scrivo questa query:

```
rate(http_requests_total[1m])
```

*Cosa significa:* "a che **ritmo** (al secondo) stanno arrivando le richieste, calcolato
sull'ultimo minuto". Mentre uso l'app (`curl` sugli endpoint), il grafico **sale**. 🎉
Questo è il cuore del monitoraggio: vedere l'app "respirare" nel tempo, non un singolo
numero istantaneo.

> 🛟 **Il target è DOWN su Linux?** È un problema di rete verso l'host: Prometheus deve
> raggiungere l'app sulla porta 3000 della tua macchina. Nel file
> `monitoring/docker-compose.yml` è già previsto `host.docker.internal` con
> `extra_hosts` apposta per Linux (vedi i commenti). Assicurati che l'app sia davvero in
> ascolto su `localhost:3000`.

---

## Parte 4 — Monitoraggio esterno e alert: "avvisami se cade"

Vedere i grafici è utile, ma non posso stare a guardarli tutto il giorno. Il passo
finale è farmi **avvisare** quando qualcosa non va.

- **Uptime monitor esterno (il più semplice).** Un servizio gratuito come
  **UptimeRobot** chiama il tuo `/health` (l'URL pubblico del modulo 080) ogni 5 minuti;
  se non risponde, ti manda una **email/notifica**. Zero codice: crei un monitor,
  incolli l'URL, scegli l'avviso. È il modo più veloce per sapere se l'app è **giù**.
- **Alert sulle metriche (più fine).** Grafana può far scattare avvisi su **condizioni**
  ("latenza > 1s per 5 minuti", "errori > 5%", "nessuna richiesta da 10 minuti"): così ti
  accorgi dei problemi **prima** che l'app cada del tutto. E può **avvisarti via email**.

> 🧠 La differenza: l'uptime monitor ti dice *"è viva o morta?"*; gli alert sulle
> metriche ti dicono *"sta iniziando a stare male"*. In produzione servono entrambi.

### Alert via email, provati in locale con MailHog

Per mandare email serve un **server SMTP**. In locale non ne vogliamo uno vero (non
vogliamo spammare caselle reali mentre proviamo), così usiamo **MailHog**: un finto SMTP
che **cattura** le email e le mostra in una pagina web. È già nello stack (Parte 3) e
Grafana è già configurato per usarlo.

**4.1** Apro la "casella" di MailHog, dove finiranno le email:

```
http://localhost:8025
```

*Cosa vedo:* una web UI simile a una posta in arrivo, per ora vuota.

**4.2** In Grafana (`http://localhost:3001`) → **Alerting → Contact points**. C'è un
punto di contatto **email** predefinito: lo modifico mettendo un indirizzo qualsiasi
(es. `me@zoo.local`) e premo **Test** (invia una notifica di prova).

**4.3** Torno su MailHog (`http://localhost:8025`): **l'email di test è arrivata**. 🎉
Grafana sa inviare email, e io le vedo senza mandarle a nessuno di reale.

**4.4** Il passo concettuale finale: in **Alerting → Alert rules** creo una **regola**
su una metrica (per esempio "il numero di richieste è fermo da 10 minuti" o "l'app è
down") e la collego a quel contact point. Quando la condizione diventa vera, Grafana
**manda l'email** → la trovo in MailHog.

> 🏭 **In produzione** al posto di MailHog c'è un **vero** server SMTP (Gmail, SendGrid,
> Mailgun…): la stessa email che qui vedi in MailHog, lì arriva davvero nella tua casella
> o su Slack. Cambia solo la configurazione SMTP di Grafana — il resto è identico.

---

## 🔗 Collegamento con le slide «Architetture Cloud»

| Concetto nelle slide | Dove lo tocco qui |
|---|---|
| **Alta osservabilità / Monitoring e log** (slide #7-8) | È tutto questo modulo: log strutturati, metriche `/metrics`, Prometheus+Grafana. |
| **Resilienza / fault-tolerance** (slide #2) | Gli alert (Parte 4) ti fanno intervenire prima che un guasto diventi un disservizio. |
| **Affidabilità del rilascio** (slide #10) | Dopo un deploy, le metriche ti dicono subito se la nuova versione peggiora latenza/errori. |

---

## Cosa hai imparato

I tre pilastri dell'osservabilità: **log** (cosa è successo), **metriche** (numeri nel
tempo), **monitoraggio/alert** (avvisami). Ora l'app non è più una "scatola nera":
puoi vederla, misurarla e farti avvertire quando serve. È ciò che distingue "l'ho
messa online" da "la sto gestendo in produzione".
