# Peer Sharing Schema

> 15 nodes

## Key Concepts

- **peer_share** (6 connections) — `crates/lapidary-db/migrations/0039_mirror.sql`
- **pull** (6 connections) — `crates/lapidary-db/migrations/0040_pull.sql`
- **peer** (5 connections) — `crates/lapidary-db/migrations/0037_sharing.sql`
- **0037_sharing.sql** (3 connections) — `crates/lapidary-db/migrations/0037_sharing.sql`
- **0040_pull.sql** (3 connections) — `crates/lapidary-db/migrations/0040_pull.sql`
- **share_grant** (3 connections) — `crates/lapidary-db/migrations/0041_consent.sql`
- **0039_mirror.sql** (2 connections) — `crates/lapidary-db/migrations/0039_mirror.sql`
- **peer_share_part** (2 connections) — `crates/lapidary-db/migrations/0039_mirror.sql`
- **part_provenance** (2 connections) — `crates/lapidary-db/migrations/0040_pull.sql`
- **pull_unfinished** (2 connections) — `crates/lapidary-db/migrations/0040_pull.sql`
- **0041_consent.sql** (2 connections) — `crates/lapidary-db/migrations/0041_consent.sql`
- **pull_unfinished** (2 connections) — `crates/lapidary-db/migrations/0041_consent.sql`
- **0044_relayed_catalogue.sql** (2 connections) — `crates/lapidary-db/migrations/0044_relayed_catalogue.sql`
- **peer_share_relayed** (2 connections) — `crates/lapidary-db/migrations/0044_relayed_catalogue.sql`
- **peer_identity** (1 connections) — `crates/lapidary-db/migrations/0037_sharing.sql`

## Relationships

- [Folders Migration](Folders_Migration.md) (2 shared connections)
- [Deploy Check](Deploy_Check.md) (1 shared connections)
- [Peer Introductions Schema](Peer_Introductions_Schema.md) (1 shared connections)
- [Part Search Indexes](Part_Search_Indexes.md) (1 shared connections)
- [Library Schema](Library_Schema.md) (1 shared connections)
- [Phase 6](Phase_6.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0037_sharing.sql`
- `crates/lapidary-db/migrations/0039_mirror.sql`
- `crates/lapidary-db/migrations/0040_pull.sql`
- `crates/lapidary-db/migrations/0041_consent.sql`
- `crates/lapidary-db/migrations/0044_relayed_catalogue.sql`

## Audit Trail

- EXTRACTED: 25 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*