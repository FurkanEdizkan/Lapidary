# Folders Migration

> 6 nodes

## Key Concepts

- **share** (6 connections) — `crates/lapidary-db/migrations/0038_shares.sql`
- **share_member** (4 connections) — `crates/lapidary-db/migrations/0042_share_members.sql`
- **0038_shares.sql** (2 connections) — `crates/lapidary-db/migrations/0038_shares.sql`
- **share_one_live_per_folder** (2 connections) — `crates/lapidary-db/migrations/0038_shares.sql`
- **0042_share_members.sql** (2 connections) — `crates/lapidary-db/migrations/0042_share_members.sql`
- **share_member_live** (2 connections) — `crates/lapidary-db/migrations/0042_share_members.sql`

## Relationships

- [Peer Sharing Schema](Peer_Sharing_Schema.md) (2 shared connections)
- [Library Schema](Library_Schema.md) (1 shared connections)
- [Migration 0009 Folders](Migration_0009_Folders.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0038_shares.sql`
- `crates/lapidary-db/migrations/0042_share_members.sql`

## Audit Trail

- EXTRACTED: 11 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*