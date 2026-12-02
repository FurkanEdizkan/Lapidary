# Job Repository

> 33 nodes

## Key Concepts

- **lapidary-db/src/jobs.rs** (26 connections) — `crates/lapidary-db/src/jobs.rs`
- **LibraryId** (14 connections)
- **BatchId** (12 connections)
- **JobId** (8 connections)
- **.batch_status()** (7 connections) — `crates/lapidary-db/src/jobs.rs`
- **.enqueue()** (7 connections) — `crates/lapidary-db/src/jobs.rs`
- **.enqueue_derive_if_absent()** (7 connections) — `crates/lapidary-db/src/jobs.rs`
- **.failures()** (7 connections) — `crates/lapidary-db/src/jobs.rs`
- **.enqueue_if_absent()** (6 connections) — `crates/lapidary-db/src/jobs.rs`
- **.enqueue_into()** (6 connections) — `crates/lapidary-db/src/jobs.rs`
- **BatchStatus** (5 connections)
- **log_if_stale()** (5 connections) — `crates/lapidary-db/src/jobs.rs`
- **.complete()** (5 connections) — `crates/lapidary-db/src/jobs.rs`
- **.enqueue_scan()** (5 connections) — `crates/lapidary-db/src/jobs.rs`
- **.fail()** (5 connections) — `crates/lapidary-db/src/jobs.rs`
- **.retry()** (5 connections) — `crates/lapidary-db/src/jobs.rs`
- **.prune_finished()** (4 connections) — `crates/lapidary-db/src/jobs.rs`
- **.reschedule()** (4 connections) — `crates/lapidary-db/src/jobs.rs`
- **to_timestamp()** (4 connections) — `crates/lapidary-db/src/jobs.rs`
- **FAILED_SAMPLE** (3 connections) — `crates/lapidary-db/src/jobs.rs`
- **.forget_failures()** (3 connections) — `crates/lapidary-db/src/jobs.rs`
- **.library_has_history()** (3 connections) — `crates/lapidary-db/src/jobs.rs`
- **.listener()** (3 connections) — `crates/lapidary-db/src/jobs.rs`
- **.note_unchanged()** (3 connections) — `crates/lapidary-db/src/jobs.rs`
- **.record_seeded()** (3 connections) — `crates/lapidary-db/src/jobs.rs`
- *... and 8 more nodes in this community*

## Relationships

- [DB Errors And Blob Repos](DB_Errors_And_Blob_Repos.md) (19 shared connections)
- [Job Queue Tests](Job_Queue_Tests.md) (19 shared connections)
- [Job State Model](Job_State_Model.md) (4 shared connections)
- [Ingest Handler Tests](Ingest_Handler_Tests.md) (4 shared connections)
- [Architecture](Architecture.md) (2 shared connections)
- [DB Connect Error Handling](DB_Connect_Error_Handling.md) (2 shared connections)
- [Export API Tests](Export_API_Tests.md) (1 shared connections)
- [Jobs API Tests](Jobs_API_Tests.md) (1 shared connections)
- [ (3)](_3.md) (1 shared connections)
- [Repo (2)](Repo_2.md) (1 shared connections)
- [Dashboard And Saved Filters](Dashboard_And_Saved_Filters.md) (1 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/src/jobs.rs`

## Audit Trail

- EXTRACTED: 117 (99%)
- INFERRED: 1 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*