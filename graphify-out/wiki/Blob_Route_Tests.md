# Blob Route Tests

> 44 nodes

## Key Concepts

- **router()** (86 connections) — `crates/lapidary-api/tests/common/mod.rs`
- **tests/blob.rs** (40 connections) — `crates/lapidary-api/tests/blob.rs`
- **tests/health.rs** (19 connections) — `crates/lapidary-api/tests/health.rs`
- **seed_reachable_export()** (16 connections) — `crates/lapidary-api/tests/blob.rs`
- **PgPool** (14 connections)
- **get()** (13 connections) — `crates/lapidary-api/tests/blob.rs`
- **an_earlier_revisions_export_is_still_served_once_a_newer_one_is_current()** (9 connections) — `crates/lapidary-api/tests/blob.rs`
- **last_read_us()** (8 connections) — `crates/lapidary-api/tests/blob.rs`
- **blob_root()** (8 connections) — `crates/lapidary-api/tests/health.rs`
- **a_blob_that_is_not_served_is_not_recorded_as_read()** (7 connections) — `crates/lapidary-api/tests/blob.rs`
- **file_export()** (7 connections) — `crates/lapidary-api/tests/blob.rs`
- **serving_a_blob_records_when_it_was_last_read()** (7 connections) — `crates/lapidary-api/tests/blob.rs`
- **PgPool** (7 connections)
- **a_missing_rung_is_not_promised_a_rebuild_and_queues_nothing()** (6 connections) — `crates/lapidary-api/tests/blob.rs`
- **a_referenced_blob_is_served_with_immutable_caching_and_an_etag()** (6 connections) — `crates/lapidary-api/tests/blob.rs`
- **reading_a_blob_again_the_same_day_does_not_write_it_again()** (6 connections) — `crates/lapidary-api/tests/blob.rs`
- **source_hash()** (6 connections) — `crates/lapidary-api/tests/blob.rs`
- **a_head_request_warms_last_accessed_at_the_way_a_get_does()** (5 connections) — `crates/lapidary-api/tests/blob.rs`
- **a_missing_export_is_queued_for_rebuilding_and_says_so()** (5 connections) — `crates/lapidary-api/tests/blob.rs`
- **the_worker_role_does_not_serve_blobs()** (5 connections) — `crates/lapidary-api/tests/blob.rs`
- **a_blob_on_disk_that_no_derivative_references_is_not_found()** (4 connections) — `crates/lapidary-api/tests/blob.rs`
- **an_unknown_hash_is_not_found_with_the_same_body()** (4 connections) — `crates/lapidary-api/tests/blob.rs`
- **library()** (4 connections) — `crates/lapidary-api/tests/blob.rs`
- **measurements()** (4 connections) — `crates/lapidary-api/tests/blob.rs`
- **BlobHash** (4 connections)
- *... and 19 more nodes in this community*

## Relationships

- [Download And Blob Tests](Download_And_Blob_Tests.md) (21 shared connections)
- [ (6)](_6.md) (11 shared connections)
- [Parts API Tests](Parts_API_Tests.md) (7 shared connections)
- [ (4)](_4.md) (6 shared connections)
- [Architecture](Architecture.md) (5 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (4 shared connections)
- [Jobs API Tests](Jobs_API_Tests.md) (4 shared connections)
- [People Admin API](People_Admin_API.md) (3 shared connections)
- [Isolation Tests](Isolation_Tests.md) (3 shared connections)
- [Folders And Moves](Folders_And_Moves.md) (3 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (3 shared connections)
- [Detail API Tests](Detail_API_Tests.md) (2 shared connections)

## Source Files

- `crates/lapidary-api/tests/blob.rs`
- `crates/lapidary-api/tests/common/mod.rs`
- `crates/lapidary-api/tests/health.rs`

## Audit Trail

- EXTRACTED: 132 (60%)
- INFERRED: 88 (40%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*