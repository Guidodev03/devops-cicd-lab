# DevOps CI/CD Lab

A hands-on path from the first Git commit to automated deployments: self-hosted Git server, Docker, container registry, CI/CD pipelines, staging and production environments, and monitoring.

These are the guides and configuration files from my DevOps coursework at ITS. The step-by-step guides are in Italian.

## What's inside

| Folder | Contents |
| --- | --- |
| [`gitea/`](gitea/) | Docker Compose stack with a Gitea server and an Actions runner |
| [`workflows/`](workflows/) | Seven CI/CD pipelines, from a basic deploy to staging and production |
| [`monitoring/`](monitoring/) | Prometheus, Grafana and MailHog for metrics and email alerts |
| [`README/`](README/) | Thirteen guides in Italian; start from [`00-INIZIA-DA-QUI.md`](00-INIZIA-DA-QUI.md) |

## Pipelines

Each workflow runs on Gitea Actions, which uses a syntax compatible with GitHub Actions.

| Workflow | What it does |
| --- | --- |
| [`deploy-base.yml`](workflows/deploy-base.yml) | Builds and restarts the app on every push to `main` |
| [`deploy-con-test.yml`](workflows/deploy-con-test.yml) | Deploys only if a health check passes first |
| [`deploy-registry.yml`](workflows/deploy-registry.yml) | Builds once, pushes to the Gitea registry, deploys by pulling the image |
| [`deploy-dockerhub-render.yml`](workflows/deploy-dockerhub-render.yml) | Publishes to Docker Hub and deploys to Render |
| [`deploy-dockerhub-railway.yml`](workflows/deploy-dockerhub-railway.yml) | Publishes to Docker Hub and deploys to Railway |
| [`deploy-staging-prod.yml`](workflows/deploy-staging-prod.yml) | Routes `develop` to staging and `main` to production on Render |
| [`deploy-staging-prod-railway.yml`](workflows/deploy-staging-prod-railway.yml) | Same branch routing on Railway |

The workflows are templates for a separate application repository, `zoo-backend` (a Node.js and TypeScript API), which is not included here. To use one, copy it to `.gitea/workflows/deploy.yml` in the application repository.

## Quick start

You need Docker with Docker Compose.

**Gitea**

```bash
cd gitea
cp .env.example .env
docker compose up -d gitea
```

Open http://localhost:3030 and complete the setup. Then create a runner token under **Site Administration → Actions → Runners**, paste it into `.env`, and start the runner:

```bash
docker compose up -d runner
```

**Monitoring**

```bash
cd monitoring
docker compose up -d
```

| Service | URL |
| --- | --- |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 |
| MailHog | http://localhost:8025 |

Prometheus reads metrics from an application exposing `/metrics` on port 3000.

## Guides

| Module | Topic |
| --- | --- |
| [010](README/010-GIT-BASI.md) | Git basics: commits, branches, merges and conflicts |
| [020](README/020-GITEA-SU-DOCKER.md) | Running a Git server with Gitea and Docker |
| [025](README/025-PREPARA-FILE-DOCKER.md) | Preparing the Docker files |
| [030](README/030-DEPLOY-MANUALE.md) | Manual deployment |
| [040](README/040-DEPLOY-CICD-GITEA-ACTIONS.md) | CI/CD with Gitea Actions |
| [050](README/050-DOCKER-SPIEGATO.md) | Docker images, containers and layers |
| [060](README/060-IMMAGINE-SU-REGISTRY.md) | Publishing images to a registry |
| [070](README/070-CICD-CON-REGISTRY.md) | CI/CD with a registry, and rollback |
| [080](README/080-DEPLOY-SERVER-REMOTO.md) | Remote deployment on Render |
| [080b](README/080b-DEPLOY-RAILWAY.md) | Remote deployment on Railway |
| [090](README/090-OSSERVABILITA.md) | Observability: logs, metrics and alerts |
| [100](README/100-AMBIENTI-E-BRANCH.md) | Multiple environments and branching strategy |
| [110](README/110-DEVOPS-ENGINEERING.md) | DevOps engineering: culture, roles and DORA metrics |

## Security note

This setup is for local learning. The runner mounts the host's Docker socket, which gives jobs broad control over the machine, so do not expose it publicly. Keep real credentials in `.env` files or repository secrets; `.env` files are ignored by Git.
