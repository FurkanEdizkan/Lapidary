# Core Parts Schema

> 14 nodes

## Key Concepts

- **0002_parts.sql** (20 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **revision** (8 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **blob** (5 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **file** (5 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **derivative** (4 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **0047_part_shape.sql** (4 connections) — `crates/lapidary-db/migrations/0047_part_shape.sql`
- **part_shape** (4 connections) — `crates/lapidary-db/migrations/0047_part_shape.sql`
- **derivative_revision_kind** (2 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **file_blake3** (2 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **file_revision_id** (2 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **revision_part_id** (2 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **blob_quarantined_at_idx** (2 connections) — `crates/lapidary-db/migrations/0008_quarantine.sql`
- **part_shape_size** (2 connections) — `crates/lapidary-db/migrations/0047_part_shape.sql`
- **0008_quarantine.sql** (1 connections) — `crates/lapidary-db/migrations/0008_quarantine.sql`

## Relationships

- [Architecture](Architecture.md) (5 shared connections)
- [Part Search Indexes](Part_Search_Indexes.md) (4 shared connections)
- [Phase 6](Phase_6.md) (4 shared connections)
- [Library Schema](Library_Schema.md) (1 shared connections)
- [OCCT And Materials Plans](OCCT_And_Materials_Plans.md) (1 shared connections)
- [Deploy Check](Deploy_Check.md) (1 shared connections)
- [Images And Sources Migration](Images_And_Sources_Migration.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0002_parts.sql`
- `crates/lapidary-db/migrations/0008_quarantine.sql`
- `crates/lapidary-db/migrations/0047_part_shape.sql`

## Audit Trail

- EXTRACTED: 40 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*