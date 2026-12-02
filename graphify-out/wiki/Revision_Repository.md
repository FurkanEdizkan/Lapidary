# Revision Repository

> 53 nodes

## Key Concepts

- **StoredBlobRow** (46 connections) — `crates/lapidary-db/src/repo.rs`
- **PgRevisions** (38 connections) — `crates/lapidary-db/src/revisions.rs`
- **lapidary-db/tests/revisions.rs** (32 connections) — `crates/lapidary-db/tests/revisions.rs`
- **lapidary-db/src/revisions.rs** (26 connections) — `crates/lapidary-db/src/revisions.rs`
- **RevisionRequest** (16 connections) — `crates/lapidary-db/src/revisions.rs`
- **seed()** (12 connections) — `crates/lapidary-db/tests/revisions.rs`
- **a_revision_moves_its_part_in_the_grids_order()** (11 connections) — `crates/lapidary-db/tests/revisions.rs`
- **request()** (11 connections) — `crates/lapidary-db/tests/revisions.rs`
- **CurrentRevision** (10 connections) — `crates/lapidary-db/src/revisions.rs`
- **RevisionRow** (10 connections) — `crates/lapidary-db/src/revisions.rs`
- **a_revision_goes_on_top_and_the_file_it_replaced_is_no_longer_on_disk()** (9 connections) — `crates/lapidary-db/tests/revisions.rs`
- **library()** (9 connections) — `crates/lapidary-db/tests/revisions.rs`
- **detail_hash()** (8 connections) — `crates/lapidary-db/src/repo.rs`
- **.history_on()** (8 connections) — `crates/lapidary-db/src/revisions.rs`
- **a_parent_that_is_no_longer_current_is_a_conflict()** (8 connections) — `crates/lapidary-db/tests/revisions.rs`
- **a_part_deleted_while_its_change_was_measured_is_not_revised()** (8 connections) — `crates/lapidary-db/tests/revisions.rs`
- **a_revision_at_another_place_leaves_the_earlier_file_on_disk()** (8 connections) — `crates/lapidary-db/tests/revisions.rs`
- **blob_row()** (8 connections) — `crates/lapidary-db/tests/revisions.rs`
- **measurements()** (8 connections) — `crates/lapidary-db/tests/revisions.rs`
- **RevisionId** (7 connections)
- **current_revision()** (6 connections) — `crates/lapidary-db/src/revisions.rs`
- **PgPool** (6 connections)
- **.current_by_path()** (5 connections) — `crates/lapidary-db/src/revisions.rs`
- **.history()** (5 connections) — `crates/lapidary-db/src/revisions.rs`
- **.record_revision()** (5 connections) — `crates/lapidary-db/src/revisions.rs`
- *... and 28 more nodes in this community*

## Relationships

- [Repo](Repo.md) (15 shared connections)
- [DB Errors And Blob Repos](DB_Errors_And_Blob_Repos.md) (11 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (9 shared connections)
- [Revisions](Revisions.md) (7 shared connections)
- [Repo (2)](Repo_2.md) (6 shared connections)
- [Bundle](Bundle.md) (5 shared connections)
- [Folders And Moves](Folders_And_Moves.md) (5 shared connections)
- [DB Connect Error Handling](DB_Connect_Error_Handling.md) (5 shared connections)
- [Ingest Error Classification](Ingest_Error_Classification.md) (4 shared connections)
- [Revisions And Detail API](Revisions_And_Detail_API.md) (4 shared connections)
- [Ingest Worker Handler](Ingest_Worker_Handler.md) (4 shared connections)
- [Blob Reaper Tests](Blob_Reaper_Tests.md) (3 shared connections)

## Source Files

- `crates/lapidary-db/src/repo.rs`
- `crates/lapidary-db/src/revisions.rs`
- `crates/lapidary-db/tests/revisions.rs`

## Audit Trail

- EXTRACTED: 221 (89%)
- INFERRED: 27 (11%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*