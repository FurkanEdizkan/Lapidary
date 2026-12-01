# Ingest Handler Tests

> 136 nodes

## Key Concepts

- **tests/handler.rs** (158 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **PgPool** (93 connections)
- **handler_over()** (67 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **job_for()** (53 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **stage()** (34 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **seeded()** (29 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **JobRow** (27 connections) — `crates/lapidary-db/src/jobs.rs`
- **whole_folder()** (16 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **all_files()** (14 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **import()** (14 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **scanned_paths()** (14 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **derive_job()** (13 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **scan_job()** (13 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_second_library_gets_its_own_part_for_bytes_another_library_holds()** (12 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **revision_rows()** (12 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **part_count()** (11 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_changed_file_becomes_revision_two_beside_the_first()** (10 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_scan_its_ingests_and_a_revision_write_nothing_under_the_folders()** (10 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **derivatives()** (10 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **job_for_library()** (10 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **only_revision()** (10 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_job_that_loses_a_new_path_to_other_bytes_is_decided_again()** (9 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_library_with_its_own_folder_reads_only_there()** (9 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_nested_file_is_recorded_where_it_is_and_nothing_is_written()** (9 connections) — `crates/lapidary-ingest/tests/handler.rs`
- **a_scan_queues_only_the_files_that_changed_and_counts_the_rest()** (9 connections) — `crates/lapidary-ingest/tests/handler.rs`
- *... and 111 more nodes in this community*

## Relationships

- [Architecture](Architecture.md) (8 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (8 shared connections)
- [Job Resumption Tests](Job_Resumption_Tests.md) (5 shared connections)
- [Job Repository](Job_Repository.md) (4 shared connections)
- [Ingest Worker Handler](Ingest_Worker_Handler.md) (4 shared connections)
- [Scan](Scan.md) (4 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (3 shared connections)
- [Job Worker Tests](Job_Worker_Tests.md) (3 shared connections)
- [Link Import Ingest](Link_Import_Ingest.md) (2 shared connections)
- [Job State Model](Job_State_Model.md) (2 shared connections)
- [Grid Query](Grid_Query.md) (2 shared connections)
- [DB Errors And Blob Repos](DB_Errors_And_Blob_Repos.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/src/jobs.rs`
- `crates/lapidary-ingest/tests/handler.rs`

## Audit Trail

- EXTRACTED: 543 (84%)
- INFERRED: 100 (16%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*