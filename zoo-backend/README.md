# Zoo Backend

REST API for managing a zoo: animals, enclosures, keepers and adoptions. It is the application deployed by the pipelines in this repository.

**Stack:** Node.js 20, TypeScript, Express, Prisma, SQLite, Pino and Prometheus metrics.

## Run with Docker

```bash
docker compose up -d --build
docker compose exec api npm run seed   # optional: sample data; replaces existing data
curl http://localhost:3000/health
```

## Run locally

```bash
cp .env.example .env   # before installing: Prisma looks for it during setup
npm install
npx prisma migrate deploy
npm run seed   # optional: sample data; replaces existing data
npm run dev
```

## Endpoints

| Path | Description |
| --- | --- |
| `/api/animals` | CRUD for animals |
| `/api/animals/:id/razione` | Food ration for an animal |
| `/api/enclosures` | CRUD for enclosures |
| `/api/keeper` | CRUD for keepers |
| `/api/adoptions` | List, read and create adoptions |
| `/health` | Health check, including the current environment |
| `/metrics` | Prometheus metrics |

## Structure

Requests flow through `routes` → `controllers` → `services` → `repositories`. Dependencies are wired together in [`src/app.ts`](src/app.ts).

The [Italian guides](00-INIZIA-DA-QUI.md) cover setup, architecture, SOLID principles and the migration to TypeScript.
