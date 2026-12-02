# Part Search Indexes

> 16 nodes

## Key Concepts

- **part** (26 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **0035_part_sort_figures.sql** (4 connections) — `crates/lapidary-db/migrations/0035_part_sort_figures.sql`
- **0016_search_indexes.sql** (3 connections) — `crates/lapidary-db/migrations/0016_search_indexes.sql`
- **0022_part_tags.sql** (3 connections) — `crates/lapidary-db/migrations/0022_part_tags.sql`
- **part_library_id_desc** (2 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **part_name_trgm** (2 connections) — `crates/lapidary-db/migrations/0016_search_indexes.sql`
- **part_number_trgm** (2 connections) — `crates/lapidary-db/migrations/0016_search_indexes.sql`
- **part_search_gin** (2 connections) — `crates/lapidary-db/migrations/0016_search_indexes.sql`
- **part_source_path_trgm** (2 connections) — `crates/lapidary-db/migrations/0020_source_path_trgm.sql`
- **part_tags** (2 connections) — `crates/lapidary-db/migrations/0022_part_tags.sql`
- **part_longest_side_order_idx** (2 connections) — `crates/lapidary-db/migrations/0035_part_sort_figures.sql`
- **part_surface_area_order_idx** (2 connections) — `crates/lapidary-db/migrations/0035_part_sort_figures.sql`
- **part_triangles_order_idx** (2 connections) — `crates/lapidary-db/migrations/0035_part_sort_figures.sql`
- **part_volume_order_idx** (2 connections) — `crates/lapidary-db/migrations/0035_part_sort_figures.sql`
- **0020_source_path_trgm.sql** (1 connections) — `crates/lapidary-db/migrations/0020_source_path_trgm.sql`
- **lapidary_words()** (1 connections) — `crates/lapidary-db/migrations/0022_part_tags.sql`

## Relationships

- [Core Parts Schema](Core_Parts_Schema.md) (4 shared connections)
- [Library Schema](Library_Schema.md) (3 shared connections)
- [Accounts And Sharing Schema](Accounts_And_Sharing_Schema.md) (2 shared connections)
- [Images And Sources Migration](Images_And_Sources_Migration.md) (2 shared connections)
- [Phase 6](Phase_6.md) (2 shared connections)
- [OCCT And Materials Plans](OCCT_And_Materials_Plans.md) (1 shared connections)
- [Migration 0009 Folders](Migration_0009_Folders.md) (1 shared connections)
- [Migration 0025 Part Lock](Migration_0025_Part_Lock.md) (1 shared connections)
- [Peer Sharing Schema](Peer_Sharing_Schema.md) (1 shared connections)
- [Jobs And Change Events Schema](Jobs_And_Change_Events_Schema.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0002_parts.sql`
- `crates/lapidary-db/migrations/0016_search_indexes.sql`
- `crates/lapidary-db/migrations/0020_source_path_trgm.sql`
- `crates/lapidary-db/migrations/0022_part_tags.sql`
- `crates/lapidary-db/migrations/0035_part_sort_figures.sql`

## Audit Trail

- EXTRACTED: 38 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*