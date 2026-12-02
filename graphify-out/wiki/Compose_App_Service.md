# Compose App Service

> 10 nodes

## Key Concepts

- **app** (8 connections) — `deploy/compose.yaml`
- **build** (3 connections) — `deploy/compose.yaml`
- **depends_on** (2 connections) — `deploy/compose.yaml`
- **db** (2 connections) — `deploy/compose.yaml`
- **network_mode** (1 connections) — `deploy/compose.yaml`
- **restart** (1 connections) — `deploy/compose.yaml`
- **volumes** (1 connections) — `deploy/compose.yaml`
- **context** (1 connections) — `deploy/compose.yaml`
- **dockerfile** (1 connections) — `deploy/compose.yaml`
- **condition** (1 connections) — `deploy/compose.yaml`

## Relationships

- [Compose DB Service](Compose_DB_Service.md) (1 shared connections)
- [Compose Resource Limits](Compose_Resource_Limits.md) (1 shared connections)
- [Compose Environment](Compose_Environment.md) (1 shared connections)

## Source Files

- `deploy/compose.yaml`

## Audit Trail

- EXTRACTED: 12 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*