# Data

> 99 nodes

## Key Concepts

- **Data architecture (DATA.md)** (117 connections) — `docs/DATA.md`
- **A2 — One storage location: browse, add, remove to _removed/** (16 connections) — `docs/goals/A2.md`
- **Things that look like bugs but are decisions** (10 connections) — `docs/README.md`
- **Remove Is Remove; A File Is Moved, Never Deleted** (10 connections) — `CLAUDE.md`
- **Your folders are read where they are (M4)** (10 connections) — `docs/DATA.md`
- **part_image table (ordered gallery by position)** (9 connections) — `docs/DATA.md`
- **Core schema sketch** (9 connections) — `docs/DATA.md`
- **No LOD ladder: picture at ingest, original on a View press** (9 connections) — `docs/DATA.md`
- **Versioning: file history, no locks, states or approvals (S4)** (8 connections) — `docs/DATA.md`
- **Bundles: hand-rolled STORE ZIP with manifest.json** (6 connections) — `docs/DATA.md`
- **Phase 3 — Viewer And Measurement** (6 connections) — `docs/ROADMAP.md`
- **Deletion is one step (PgParts::delete, no restore)** (6 connections) — `docs/DATA.md`
- **Batched access tracking (lapidary_db::Touches)** (5 connections) — `docs/DATA.md`
- **Archive security: zip-bomb caps and path traversal** (5 connections) — `docs/DATA.md`
- **Content-addressed blobs/ store (BLAKE3, two-level hex sharding)** (5 connections) — `docs/DATA.md`
- **Client-side BLAKE3 and upload probe** (5 connections) — `docs/DATA.md`
- **Custom fields: text, number, choice under one GIN index** (5 connections) — `docs/DATA.md`
- **Inbox (LAPIDARY_INBOX_DIR): uploads, imports, bundles, examples** (5 connections) — `docs/DATA.md`
- **Migration 0055: kind NOT IN (export_stl, export_3mf)** (5 connections) — `docs/DATA.md`
- **The pivot (2026-10-03, R1-R5)** (5 connections) — `docs/DATA.md`
- **Hybrid search: tsvector plus pg_trgm trigram** (5 connections) — `docs/DATA.md`
- **Eviction beats compression, derivatives only (Free cache space)** (5 connections) — `docs/DATA.md`
- **Facet counting threshold (exact under 10k rows)** (5 connections) — `docs/DATA.md`
- **Nothing prefetches or warms on hover** (5 connections) — `docs/DATA.md`
- **part_image.blake3 foreign key uncounted (latent sweep rollback)** (5 connections) — `docs/DATA.md`
- *... and 74 more nodes in this community*

## Relationships

- [Architecture](Architecture.md) (38 shared connections)
- [Feature List Doc](Feature_List_Doc.md) (22 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (19 shared connections)
- [Roadmap](Roadmap.md) (15 shared connections)
- [Design](Design.md) (13 shared connections)
- [Phase 6](Phase_6.md) (11 shared connections)
- [Product And Working Rules](Product_And_Working_Rules.md) (9 shared connections)
- [Accounts](Accounts.md) (5 shared connections)
- [Architecture (2)](Architecture_2.md) (3 shared connections)
- [Correctness And Revisions Plans](Correctness_And_Revisions_Plans.md) (2 shared connections)
- [Slice 4-5 Handoffs](Slice_4-5_Handoffs.md) (2 shared connections)
- [Overlay Diff And Bundles](Overlay_Diff_And_Bundles.md) (1 shared connections)

## Source Files

- `CLAUDE.md`
- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/DATA.md`
- `docs/FEATURES.md`
- `docs/README.md`
- `docs/ROADMAP.md`
- `docs/goals/A15.md`
- `docs/goals/A2.md`
- `docs/goals/P2.md`
- `docs/goals/R1.md`
- `docs/goals/R4.md`
- `docs/goals/S4.md`
- `docs/prototype-notes.md`
- `docs/superpowers/plans/2026-09-04-phase-1-slice-3-HANDOFF.md`

## Audit Trail

- EXTRACTED: 255 (79%)
- INFERRED: 64 (20%)
- AMBIGUOUS: 2 (1%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*