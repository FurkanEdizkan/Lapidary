# Correctness And Revisions Plans

> 30 nodes

## Key Concepts

- **Goal 6: Performance and Debt** (31 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Goal: Correctness and Debt Before More Features** (20 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **Spec: Revisions, Geometric Diff, Check-out Locks and the Linux Agent** (14 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **Check-out locks (part_lock, one active per part)** (4 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **Correctness goal measurements (drop path, folder fan-out, link open, quantization)** (3 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **New-path race fix: create-new beside put_at via hard_link** (3 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **touch_blob per-read UPDATE (violates DATA §1.4)** (3 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **Linux agent: checkout, checkin, agent** (3 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **Newest-on-top disk layout (revisions/<label>/<name>)** (3 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **Revision outcome table (ingested, skipped, unkept, revised)** (3 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **Polling watcher (500 ms poll, 2 s settle, BLAKE3)** (3 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **PgRevisions::record_revision ordering (row lock before files)** (3 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **Batched access tracking (fix/access-tracking)** (2 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **Watch slice 1 mutation-checked tests fail** (2 connections) — `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- **Agent lock check moved into a tested function** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Bundle planning in one query** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Disambiguate past quarantine ({slug}_{12 hex})** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **First manifest written through PgRevisions::write_manifest** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Folder tree grouped once, collapsed and lazy** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Grid idle warm-up loads viewer code only** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Watch follows a symlinked file** (2 connections) — `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- **Slice 1's debts (first-revision origin, watcher tests)** (2 connections) — `docs/superpowers/plans/2026-09-15-phase-4-slice-2-goal.md`
- **Gap: two jobs racing different bytes onto one new path** (2 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **One-way switch to controlled (POST /api/libraries/{id}/controlled)** (2 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- **unkept is a notice, not a failure** (2 connections) — `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`
- *... and 5 more nodes in this community*

## Relationships

- [Overlay Diff And Bundles](Overlay_Diff_And_Bundles.md) (6 shared connections)
- [Architecture](Architecture.md) (5 shared connections)
- [Phase 6](Phase_6.md) (3 shared connections)
- [Local Product Spec](Local_Product_Spec.md) (2 shared connections)
- [Storage Lifecycle Handoff](Storage_Lifecycle_Handoff.md) (2 shared connections)
- [Repo](Repo.md) (2 shared connections)
- [Data](Data.md) (2 shared connections)
- [Viewer Studio Lighting](Viewer_Studio_Lighting.md) (2 shared connections)
- [OCCT And Materials Plans](OCCT_And_Materials_Plans.md) (2 shared connections)
- [Blob Route Tests](Blob_Route_Tests.md) (1 shared connections)
- [Download And Blob Tests](Download_And_Blob_Tests.md) (1 shared connections)
- [Lib](Lib.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`
- `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`
- `docs/superpowers/plans/2026-09-15-phase-4-slice-2-goal.md`
- `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md`

## Audit Trail

- EXTRACTED: 72 (86%)
- INFERRED: 12 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*