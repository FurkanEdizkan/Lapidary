# Library Schema

> 20 nodes

## Key Concepts

- **library** (15 connections) — `crates/lapidary-db/migrations/0002_parts.sql`
- **0065_models_per_person.sql** (4 connections) — `crates/lapidary-db/migrations/0065_models_per_person.sql`
- **0027_custom_fields.sql** (3 connections) — `crates/lapidary-db/migrations/0027_custom_fields.sql`
- **library_source** (3 connections) — `crates/lapidary-db/migrations/0064_library_sources.sql`
- **library_name_unique** (2 connections) — `crates/lapidary-db/migrations/0017_library_name_unique.sql`
- **library_slug_unique** (2 connections) — `crates/lapidary-db/migrations/0018_library_slug.sql`
- **saved_filter** (2 connections) — `crates/lapidary-db/migrations/0023_saved_filters.sql`
- **custom_field** (2 connections) — `crates/lapidary-db/migrations/0027_custom_fields.sql`
- **part_custom_gin** (2 connections) — `crates/lapidary-db/migrations/0027_custom_fields.sql`
- **material_density** (2 connections) — `crates/lapidary-db/migrations/0034_material_density.sql`
- **0064_library_sources.sql** (2 connections) — `crates/lapidary-db/migrations/0064_library_sources.sql`
- **library_source_image** (2 connections) — `crates/lapidary-db/migrations/0064_library_sources.sql`
- **library_name_unique** (2 connections) — `crates/lapidary-db/migrations/0065_models_per_person.sql`
- **library_owner_id_idx** (2 connections) — `crates/lapidary-db/migrations/0065_models_per_person.sql`
- **library_slug_unique** (2 connections) — `crates/lapidary-db/migrations/0065_models_per_person.sql`
- **part_owner_id_idx** (2 connections) — `crates/lapidary-db/migrations/0065_models_per_person.sql`
- **0017_library_name_unique.sql** (1 connections) — `crates/lapidary-db/migrations/0017_library_name_unique.sql`
- **0018_library_slug.sql** (1 connections) — `crates/lapidary-db/migrations/0018_library_slug.sql`
- **0023_saved_filters.sql** (1 connections) — `crates/lapidary-db/migrations/0023_saved_filters.sql`
- **0034_material_density.sql** (1 connections) — `crates/lapidary-db/migrations/0034_material_density.sql`

## Relationships

- [Part Search Indexes](Part_Search_Indexes.md) (3 shared connections)
- [Core Parts Schema](Core_Parts_Schema.md) (1 shared connections)
- [Architecture](Architecture.md) (1 shared connections)
- [Migration 0009 Folders](Migration_0009_Folders.md) (1 shared connections)
- [Folders Migration](Folders_Migration.md) (1 shared connections)
- [Peer Sharing Schema](Peer_Sharing_Schema.md) (1 shared connections)
- [OCCT And Materials Plans](OCCT_And_Materials_Plans.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0002_parts.sql`
- `crates/lapidary-db/migrations/0017_library_name_unique.sql`
- `crates/lapidary-db/migrations/0018_library_slug.sql`
- `crates/lapidary-db/migrations/0023_saved_filters.sql`
- `crates/lapidary-db/migrations/0027_custom_fields.sql`
- `crates/lapidary-db/migrations/0034_material_density.sql`
- `crates/lapidary-db/migrations/0064_library_sources.sql`
- `crates/lapidary-db/migrations/0065_models_per_person.sql`

## Audit Trail

- EXTRACTED: 31 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*