# Accounts

> 78 nodes

## Key Concepts

- **Accounts plan: accounts, one storage location, setup wizard, live port** (28 connections) — `docs/goals/ACCOUNTS.md`
- **A1 — Accounts, sign-in and the setup wizard** (21 connections) — `docs/goals/A1.md`
- **M3 - Delete is delete** (17 connections) — `docs/goals/M3.md`
- **A3 — Models per person** (16 connections) — `docs/goals/A3.md`
- **M4 - Your folders, read where they are** (14 connections) — `docs/goals/M4.md`
- **A38 — Access and data safety** (13 connections) — `docs/goals/A38.md`
- **A4 — Sharing and the accounts admin** (13 connections) — `docs/goals/A4.md`
- **M5 - A model's pictures, as a set** (8 connections) — `docs/goals/M5.md`
- **lapidary-sites crate (identify, Sites::model, download, image, check)** (7 connections) — `docs/goals/F3.md`
- **M1 - What the owner saw first** (7 connections) — `docs/goals/M1.md`
- **auth::scope guard** (7 connections) — `docs/goals/A3.md`
- **MVP: hobbyist library, dashboard and search first (M1-M5)** (6 connections) — `docs/goals/BOARD.md`
- **M2 - A user menu, and a header for the MVP** (6 connections) — `docs/goals/M2.md`
- **part_share table and part.shared_with_everyone (migration 0066)** (5 connections) — `docs/goals/A4.md`
- **Inbox (LAPIDARY_INBOX_DIR, mounted rw at /inbox)** (5 connections) — `docs/goals/M4.md`
- **part_access read-only Reader access** (5 connections) — `docs/goals/A4.md`
- **0061_delete_is_final.sql** (4 connections) — `crates/lapidary-db/migrations/0061_delete_is_final.sql`
- **Blob reachability per viewer (derivative_is_reachable, image_is_reachable)** (4 connections) — `docs/goals/A3.md`
- **Per-person scoping of parts, pictures, files, blobs, events and jobs** (4 connections) — `docs/goals/A3.md`
- **ImportDialog (Browse / Upload / From a link)** (4 connections) — `docs/goals/ACCOUNTS.md`
- **ModelStore handle (read, put_new, list_dir, move_to_removed; no unlink)** (4 connections) — `docs/goals/ACCOUNTS.md`
- **import_link job (POST /api/libraries/{id}/imports/link)** (4 connections) — `docs/goals/F3.md`
- **PgParts::add_page_image (appends, skips known source_url)** (4 connections) — `docs/goals/M5.md`
- **require_user guard via route_layer** (3 connections) — `docs/goals/A1.md`
- **session table: BLAKE3 token hash, 30-day sliding** (3 connections) — `docs/goals/A1.md`
- *... and 53 more nodes in this community*

## Relationships

- [Phase 6](Phase_6.md) (17 shared connections)
- [Architecture](Architecture.md) (11 shared connections)
- [Feature List Doc](Feature_List_Doc.md) (6 shared connections)
- [Data](Data.md) (5 shared connections)
- [Design](Design.md) (4 shared connections)
- [File Roots And Downloads](File_Roots_And_Downloads.md) (4 shared connections)
- [Ingest Correctness Goals A33-A40](Ingest_Correctness_Goals_A33-A40.md) (4 shared connections)
- [A41](A41.md) (3 shared connections)
- [Api](Api.md) (3 shared connections)
- [Setup.Test](Setup.Test.md) (3 shared connections)
- [Likeness And Delete Goals](Likeness_And_Delete_Goals.md) (3 shared connections)
- [Access And Sharing Goals](Access_And_Sharing_Goals.md) (2 shared connections)

## Source Files

- `crates/lapidary-db/migrations/0061_delete_is_final.sql`
- `docs/goals/A1.md`
- `docs/goals/A20.md`
- `docs/goals/A3.md`
- `docs/goals/A38.md`
- `docs/goals/A4.md`
- `docs/goals/ACCOUNTS.md`
- `docs/goals/BOARD.md`
- `docs/goals/F1.md`
- `docs/goals/F3.md`
- `docs/goals/M1.md`
- `docs/goals/M2.md`
- `docs/goals/M3.md`
- `docs/goals/M4.md`
- `docs/goals/M5.md`

## Audit Trail

- EXTRACTED: 179 (93%)
- INFERRED: 14 (7%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*