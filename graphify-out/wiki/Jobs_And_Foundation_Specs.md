# Jobs And Foundation Specs

> 25 nodes

## Key Concepts

- **lapidary-api (L3)** (12 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **lapidary-db (L1)** (6 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **JobHandler trait** (6 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **job table** (6 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **derive Job Kind** (6 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **The Worker Loop** (5 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **Probe / Chunk / Commit Upload Routes** (5 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6a-corpus-design.md`
- **bin/lapidary-server** (4 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **BatchStatus** (4 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **FOR UPDATE SKIP LOCKED Lease Dequeue** (4 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **SSE Batch Events Stream** (4 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6b-design.md`
- **LAPIDARY_ROLE Route Split** (4 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **LISTEN/NOTIFY as an Optimization Over a Polling Floor** (3 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **JobPayload — the Column Is the Discriminator** (3 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **Every Trigger Route Is on Role::Api** (3 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **web / api / worker / db Compose Topology** (2 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **lapidary-jobs (L2)** (2 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **sqlx::migrate! Embedded Migrator** (2 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **batch_id Is a Grouping Column, Not a Row** (2 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **Library-Scoped Batch Status Route** (2 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **The Staging File's Length Is the Session State** (2 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6a-corpus-design.md`
- **Graceful Shutdown Releases Leases** (1 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **Lease Reclamation Folded Into the Dequeue** (1 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **Lease Heartbeats Deferred** (1 connections) — `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- **The Payload Names a Revision, Not a Part** (1 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`

## Relationships

- [Foundation Layering Spec](Foundation_Layering_Spec.md) (5 shared connections)
- [LOD And 3MF Specs](LOD_And_3MF_Specs.md) (5 shared connections)
- [Browser Slice Specs](Browser_Slice_Specs.md) (4 shared connections)
- [Storage Lifecycle Specs](Storage_Lifecycle_Specs.md) (3 shared connections)
- [Architecture](Architecture.md) (2 shared connections)
- [Hash-First Identity](Hash-First_Identity.md) (2 shared connections)
- [2026 09 02 Phase 1 Slice 1 Ingest Design](2026_09_02_Phase_1_Slice_1_Ingest_Design.md) (1 shared connections)
- [Folder Schema Spec](Folder_Schema_Spec.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- `docs/superpowers/specs/2026-09-03-phase-1-slice-2-jobs-design.md`
- `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- `docs/superpowers/specs/2026-09-06-phase-1-slice-6a-corpus-design.md`
- `docs/superpowers/specs/2026-09-06-phase-1-slice-6b-design.md`

## Audit Trail

- EXTRACTED: 55 (96%)
- INFERRED: 2 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*