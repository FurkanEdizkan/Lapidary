# Ingest Correctness Goals A33-A40

> 53 nodes

## Key Concepts

- **A39 — Ingest and count correctness** (12 connections) — `docs/goals/A39.md`
- **A32 — Ingest within its memory, four at a time** (11 connections) — `docs/goals/A32.md`
- **A40 — Grid and quick look, made whole** (11 connections) — `docs/goals/A40.md`
- **A33 — A rescan queues only what changed** (9 connections) — `docs/goals/A33.md`
- **A34 — Counts that do not slow down with the library** (9 connections) — `docs/goals/A34.md`
- **A35 — Grid pages land equally fast at card 10,000** (9 connections) — `docs/goals/A35.md`
- **A36 — Small fixes from the scale run** (9 connections) — `docs/goals/A36.md`
- **A30 — A grid that holds twenty thousand parts** (7 connections) — `docs/goals/A30.md`
- **A31 — A rescan reads only what changed** (7 connections) — `docs/goals/A31.md`
- **A37 — Follow-ups from A33–A36** (7 connections) — `docs/goals/A37.md`
- **20k-part check stack (owner's corpus plus hard-linked copies)** (6 connections) — `docs/goals/A30.md`
- **Stat-based skip (size and mtime match the current revision)** (5 connections) — `docs/goals/A31.md`
- **Walk compares before it queues (stat_at, shared unchanged predicate)** (5 connections) — `docs/goals/A33.md`
- **Process-wide parse budget (PARSE_BUDGET 1536 MiB; 3MF x6, OBJ x3, STL x2)** (4 connections) — `docs/goals/A32.md`
- **job.unchanged count (migration 0070) in batch_status totals** (4 connections) — `docs/goals/A33.md`
- **Older refusal pruned when a newer batch tries the same path** (4 connections) — `docs/goals/A33.md`
- **Scale report fix plan** (4 connections) — `docs/goals/A33.md`
- **Focused card always drawn; focus returns to a far card** (4 connections) — `docs/goals/A35.md`
- **Pictures by address, never data: URLs** (4 connections) — `docs/goals/A30.md`
- **Windowed grid (only rows on screen in the DOM)** (4 connections) — `docs/goals/A30.md`
- **GET /api/parts/{id}/images/{imageId}** (3 connections) — `docs/goals/A30.md`
- **Mesh read and hash in spawn_blocking** (3 connections) — `docs/goals/A31.md`
- **Worker concurrency four by default (LAPIDARY_WORKER_CONCURRENCY)** (3 connections) — `docs/goals/A32.md`
- **Doc comment corrections (scan.rs, BatchStatus::scanned, wall.rs)** (3 connections) — `docs/goals/A37.md`
- **Approved bug-sweep plan** (3 connections) — `docs/goals/A38.md`
- *... and 28 more nodes in this community*

## Relationships

- [Phase 6](Phase_6.md) (10 shared connections)
- [Accounts](Accounts.md) (4 shared connections)
- [A41](A41.md) (4 shared connections)
- [Access And Sharing Goals](Access_And_Sharing_Goals.md) (4 shared connections)
- [Architecture](Architecture.md) (2 shared connections)
- [Feature List Doc](Feature_List_Doc.md) (1 shared connections)

## Source Files

- `docs/goals/A30.md`
- `docs/goals/A31.md`
- `docs/goals/A32.md`
- `docs/goals/A33.md`
- `docs/goals/A34.md`
- `docs/goals/A35.md`
- `docs/goals/A36.md`
- `docs/goals/A37.md`
- `docs/goals/A38.md`
- `docs/goals/A39.md`
- `docs/goals/A40.md`

## Audit Trail

- EXTRACTED: 97 (84%)
- INFERRED: 18 (16%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*