# Job Resumption Tests

> 24 nodes

## Key Concepts

- **resumption.rs** (30 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **JobHandler** (13 connections) — `crates/lapidary-jobs/src/handler.rs`
- **a_worker_dying_mid_scan_loses_only_what_it_held()** (7 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **DiesHolding** (6 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **lapidary-jobs/src/handler.rs** (6 connections) — `crates/lapidary-jobs/src/handler.rs`
- **.handle()** (5 connections) — `crates/lapidary-jobs/src/handler.rs`
- **count()** (4 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **.handle()** (4 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **handler_over()** (4 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **PgPool** (4 connections)
- **ordering** (4 connections)
- **seeded()** (3 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **worker_config()** (3 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **Outcome** (2 connections)
- **AtomicUsize** (2 connections)
- **LibraryId** (2 connections)
- **Notify** (2 connections)
- **Outcome** (2 connections)
- **cancellationtoken** (2 connections)
- **Output** (1 connections)
- **FIXTURES** (1 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **REPORTED_BEFORE_DEATH** (1 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **SEEDED_LIBRARY** (1 connections) — `crates/lapidary-jobs/tests/resumption.rs`
- **future** (1 connections)

## Relationships

- [Ingest Handler Tests](Ingest_Handler_Tests.md) (5 shared connections)
- [Job Worker Policy](Job_Worker_Policy.md) (5 shared connections)
- [Job Worker Tests](Job_Worker_Tests.md) (5 shared connections)
- [Ingest Worker Handler](Ingest_Worker_Handler.md) (4 shared connections)
- [Link Import Ingest](Link_Import_Ingest.md) (4 shared connections)
- [Architecture](Architecture.md) (2 shared connections)
- [Job Queue Tests](Job_Queue_Tests.md) (2 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (2 shared connections)
- [Ingest Error Classification](Ingest_Error_Classification.md) (1 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (1 shared connections)
- [](unnamed.md) (1 shared connections)
- [Blob Access Touches](Blob_Access_Touches.md) (1 shared connections)

## Source Files

- `crates/lapidary-jobs/src/handler.rs`
- `crates/lapidary-jobs/tests/resumption.rs`

## Audit Trail

- EXTRACTED: 72 (97%)
- INFERRED: 2 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*