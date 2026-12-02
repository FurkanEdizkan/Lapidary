# Compose DB Service

> 9 nodes

## Key Concepts

- **db** (7 connections) — `deploy/compose.yaml`
- **environment** (4 connections) — `deploy/compose.yaml`
- **services** (3 connections) — `deploy/compose.yaml`
- **image** (1 connections) — `deploy/compose.yaml`
- **ports** (1 connections) — `deploy/compose.yaml`
- **volumes** (1 connections) — `deploy/compose.yaml`
- **POSTGRES_DB** (1 connections) — `deploy/compose.yaml`
- **POSTGRES_PASSWORD** (1 connections) — `deploy/compose.yaml`
- **POSTGRES_USER** (1 connections) — `deploy/compose.yaml`

## Relationships

- [Architecture](Architecture.md) (1 shared connections)
- [Compose App Service](Compose_App_Service.md) (1 shared connections)
- [Compose Healthcheck](Compose_Healthcheck.md) (1 shared connections)
- [Compose Resource Limits](Compose_Resource_Limits.md) (1 shared connections)

## Source Files

- `deploy/compose.yaml`

## Audit Trail

- EXTRACTED: 12 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*