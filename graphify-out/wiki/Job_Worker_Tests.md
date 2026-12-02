# Job Worker Tests

> 18 nodes

## Key Concepts

- **tests/worker.rs** (27 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **drain()** (7 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **PgPool** (7 connections)
- **seeded()** (6 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **a_job_past_its_attempt_cap_is_abandoned_without_running_the_handler()** (5 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **polling_discovers_work_enqueued_while_the_worker_sleeps()** (5 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **shutting_down_hands_back_what_the_worker_still_holds()** (5 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **BlockingHandler** (4 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **CountingHandler** (4 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **.handle()** (4 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **.handle()** (4 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **shutdown_waits_for_a_job_in_flight_and_keeps_its_real_outcome()** (4 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **wait_until_drained()** (4 connections) — `crates/lapidary-jobs/tests/worker.rs`
- **Outcome** (3 connections)
- **AtomicUsize** (2 connections)
- **LibraryId** (2 connections)
- **Notify** (2 connections)
- **SEEDED_LIBRARY** (1 connections) — `crates/lapidary-jobs/tests/worker.rs`

## Relationships

- [Job Queue Tests](Job_Queue_Tests.md) (6 shared connections)
- [Job Resumption Tests](Job_Resumption_Tests.md) (5 shared connections)
- [Ingest Handler Tests](Ingest_Handler_Tests.md) (3 shared connections)
- [Link Import Ingest](Link_Import_Ingest.md) (3 shared connections)
- [Job Worker Policy](Job_Worker_Policy.md) (3 shared connections)
- [Dashboard And Saved Filters](Dashboard_And_Saved_Filters.md) (1 shared connections)
- [Blob Access Touches](Blob_Access_Touches.md) (1 shared connections)
- [Repo (2)](Repo_2.md) (1 shared connections)
- [Architecture](Architecture.md) (1 shared connections)

## Source Files

- `crates/lapidary-jobs/tests/worker.rs`

## Audit Trail

- EXTRACTED: 55 (92%)
- INFERRED: 5 (8%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*