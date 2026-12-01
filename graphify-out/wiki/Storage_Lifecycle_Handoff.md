# Storage Lifecycle Handoff

> 11 nodes

## Key Concepts

- **Phase 1 Slice 7 Handoff (storage lifecycle)** (15 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Purge recomputes ref_count from reachability** (6 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Hourly reaper (30-day quarantine)** (4 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Remove: DELETE /api/parts/{id} sets deleted_at** (3 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Slice 7 mutations M7-1..M7-5** (2 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **LibraryStorage.removed_bytes** (2 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Restore: POST /api/parts/{id}/restore** (2 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Phantom blob bytes fix (PurgeReport/ReapReport, 12,976 B)** (2 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **Quarantine is a timestamp, not a quarantine/ tree** (2 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **ref_count made non-load-bearing (display figure and hint)** (2 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- **Foreign keys are the safety property; NOT EXISTS buys availability** (2 connections) — `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`

## Relationships

- [Overlay Diff And Bundles](Overlay_Diff_And_Bundles.md) (2 shared connections)
- [Correctness And Revisions Plans](Correctness_And_Revisions_Plans.md) (2 shared connections)
- [Slice 4-5 Handoffs](Slice_4-5_Handoffs.md) (2 shared connections)
- [Blob Route Tests](Blob_Route_Tests.md) (1 shared connections)
- [Data](Data.md) (1 shared connections)
- [Architecture](Architecture.md) (1 shared connections)
- [Phase 6](Phase_6.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-09-06-phase-1-slice-7-HANDOFF.md`
- `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`

## Audit Trail

- EXTRACTED: 23 (88%)
- INFERRED: 3 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*