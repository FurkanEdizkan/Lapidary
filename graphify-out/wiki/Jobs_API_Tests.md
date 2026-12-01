# Jobs API Tests

> 23 nodes

## Key Concepts

- **lapidary-api/tests/jobs.rs** (29 connections) — `crates/lapidary-api/tests/jobs.rs`
- **get_status()** (14 connections) — `crates/lapidary-api/tests/jobs.rs`
- **PgPool** (14 connections)
- **seeded()** (9 connections) — `crates/lapidary-api/tests/jobs.rs`
- **events()** (8 connections) — `crates/lapidary-api/tests/jobs.rs`
- **seeded_finished_batch()** (7 connections) — `crates/lapidary-api/tests/jobs.rs`
- **send()** (7 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_batch_belonging_to_another_library_is_not_found()** (5 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_batch_that_queued_nothing_has_no_status_resource()** (5 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_running_batch_reports_its_counts()** (5 connections) — `crates/lapidary-api/tests/jobs.rs`
- **blob_root()** (5 connections) — `crates/lapidary-api/tests/jobs.rs`
- **the_failure_list_pages_and_retry_puts_one_file_or_all_back()** (5 connections) — `crates/lapidary-api/tests/jobs.rs`
- **the_worker_role_does_not_serve_batch_status()** (5 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_batch_id_that_was_never_issued_is_not_found()** (4 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_batch_in_another_library_streams_nothing()** (4 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_finished_batch_streams_its_status_once_and_then_ends()** (4 connections) — `crates/lapidary-api/tests/jobs.rs`
- **the_worker_role_serves_no_event_stream()** (4 connections) — `crates/lapidary-api/tests/jobs.rs`
- **a_batch_that_does_not_exist_ends_the_stream_rather_than_hanging()** (3 connections) — `crates/lapidary-api/tests/jobs.rs`
- **BatchId** (3 connections)
- **LibraryId** (3 connections)
- **StatusCode** (3 connections)
- **Value** (3 connections)
- **SEEDED_LIBRARY** (1 connections) — `crates/lapidary-api/tests/jobs.rs`

## Relationships

- [Job Queue Tests](Job_Queue_Tests.md) (7 shared connections)
- [ (6)](_6.md) (4 shared connections)
- [Blob Route Tests](Blob_Route_Tests.md) (4 shared connections)
- [ (4)](_4.md) (2 shared connections)
- [People Admin API](People_Admin_API.md) (1 shared connections)
- [Job Repository](Job_Repository.md) (1 shared connections)
- [Architecture](Architecture.md) (1 shared connections)

## Source Files

- `crates/lapidary-api/tests/jobs.rs`

## Audit Trail

- EXTRACTED: 75 (88%)
- INFERRED: 10 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*