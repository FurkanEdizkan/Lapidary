# Accounts And Sharing Schema

> 9 nodes

## Key Concepts

- **0063_accounts.sql** (5 connections) — `crates/lapidary-db/migrations/0063_accounts.sql`
- **part_share** (4 connections) — `crates/lapidary-db/migrations/0066_sharing.sql`
- **app_user** (3 connections) — `crates/lapidary-db/migrations/0063_accounts.sql`
- **session** (3 connections) — `crates/lapidary-db/migrations/0063_accounts.sql`
- **0066_sharing.sql** (3 connections) — `crates/lapidary-db/migrations/0066_sharing.sql`
- **session_user_id_idx** (2 connections) — `crates/lapidary-db/migrations/0063_accounts.sql`
- **part_share_user_id_idx** (2 connections) — `crates/lapidary-db/migrations/0066_sharing.sql`
- **part_shared_with_everyone_idx** (2 connections) — `crates/lapidary-db/migrations/0066_sharing.sql`
- **instance_setting** (1 connections) — `crates/lapidary-db/migrations/0063_accounts.sql`

## Relationships

- [Part Search Indexes](Part_Search_Indexes.md) (2 shared connections)
- [Accounts](Accounts.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0063_accounts.sql`
- `crates/lapidary-db/migrations/0066_sharing.sql`

## Audit Trail

- EXTRACTED: 14 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*