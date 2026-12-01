# Storage Lifecycle Specs

> 19 nodes

## Key Concepts

- **blob table** (9 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **The 30-Day Reaper Sweep** (6 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **quarantined_file table** (6 connections) — `docs/superpowers/specs/2026-09-07-purge-removes-the-model-directory-design.md`
- **Blob CAS (BLAKE3, two-level hex sharding, ref_count)** (5 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **Path-Addressed, Browsable Store** (5 connections) — `docs/superpowers/specs/2026-09-06-folder-tree-and-moves-design.md`
- **Purge Recomputes ref_count, Never Decrements** (5 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **DELETE /api/parts/{id} — Soft Delete** (4 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **Source Dedup Is Gone, and ref_count Loses an Implication** (4 connections) — `docs/superpowers/specs/2026-09-06-folder-tree-and-moves-design.md`
- **Quarantine Is a Timestamp, Not a quarantine/ Tree** (4 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **metadata.json — A Self-Describing Store** (3 connections) — `docs/superpowers/specs/2026-09-06-folder-tree-and-moves-design.md`
- **Orphan Blob Reap Ordering** (3 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **The api Inserts the blob Row at ref_count 0** (3 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6a-corpus-design.md`
- **ref_count Is Non-Load-Bearing for Destructive Decisions** (3 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **Unlink Before Commit, and Only the File Is Fatal** (3 connections) — `docs/superpowers/specs/2026-09-07-purge-removes-the-model-directory-design.md`
- **The Clock Belongs to the Bytes** (2 connections) — `docs/superpowers/specs/2026-09-07-purge-removes-the-model-directory-design.md`
- **POST /api/parts/{id}/restore** (1 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **Migration 0014 — quarantined_file** (1 connections) — `docs/superpowers/specs/2026-09-07-purge-removes-the-model-directory-design.md`
- **remove_dir_if_empty — Non-Fatal** (1 connections) — `docs/superpowers/specs/2026-09-07-purge-removes-the-model-directory-design.md`
- **Rename First, Commit Second** (1 connections) — `docs/superpowers/specs/2026-09-06-folder-tree-and-moves-design.md`

## Relationships

- [Folder Schema Spec](Folder_Schema_Spec.md) (4 shared connections)
- [Foundation Layering Spec](Foundation_Layering_Spec.md) (3 shared connections)
- [Jobs And Foundation Specs](Jobs_And_Foundation_Specs.md) (3 shared connections)
- [Hash-First Identity](Hash-First_Identity.md) (3 shared connections)
- [2026 09 02 Phase 1 Slice 1 Ingest Design](2026_09_02_Phase_1_Slice_1_Ingest_Design.md) (2 shared connections)
- [Browser Slice Specs](Browser_Slice_Specs.md) (2 shared connections)
- [Architecture](Architecture.md) (2 shared connections)

## Source Files

- `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- `docs/superpowers/specs/2026-09-06-folder-tree-and-moves-design.md`
- `docs/superpowers/specs/2026-09-06-phase-1-slice-6a-corpus-design.md`
- `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- `docs/superpowers/specs/2026-09-07-purge-removes-the-model-directory-design.md`

## Audit Trail

- EXTRACTED: 41 (93%)
- INFERRED: 3 (7%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*