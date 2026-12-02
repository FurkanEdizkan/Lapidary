# Job Worker Policy

> 30 nodes

## Key Concepts

- **src/worker.rs** (18 connections) — `crates/lapidary-jobs/src/worker.rs`
- **policy.rs** (13 connections) — `crates/lapidary-jobs/src/policy.rs`
- **next_state()** (13 connections) — `crates/lapidary-jobs/src/policy.rs`
- **lapidary-jobs/src/lib.rs** (11 connections) — `crates/lapidary-jobs/src/lib.rs`
- **run()** (11 connections) — `crates/lapidary-jobs/src/worker.rs`
- **Next** (9 connections) — `crates/lapidary-jobs/src/policy.rs`
- **WorkerConfig** (8 connections) — `crates/lapidary-jobs/src/worker.rs`
- **error** (6 connections)
- **JobsError** (5 connections) — `crates/lapidary-jobs/src/lib.rs`
- **wait_for_work()** (4 connections) — `crates/lapidary-jobs/src/worker.rs`
- **Outcome** (3 connections)
- **CancellationToken** (3 connections)
- **lapidary-cad/src/error.rs** (2 connections) — `crates/lapidary-cad/src/error.rs`
- **a_permanent_failure_is_terminal_on_the_first_attempt()** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **a_success_carries_its_outcome_through()** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **a_transient_failure_backoff_clamps_to_the_last_table_entry()** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **a_transient_failure_on_the_last_attempt_is_terminal()** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **a_transient_failure_retries_with_a_growing_backoff()** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **BACKOFF** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **Complete** (2 connections) — `crates/lapidary-jobs/src/policy.rs`
- **default_worker_id()** (2 connections) — `crates/lapidary-jobs/src/worker.rs`
- **PgListener** (2 connections)
- **.default()** (2 connections) — `crates/lapidary-jobs/src/worker.rs`
- **LeaseExpired** (1 connections) — `crates/lapidary-jobs/src/lib.rs`
- **QueueUnavailable** (1 connections) — `crates/lapidary-jobs/src/lib.rs`
- *... and 5 more nodes in this community*

## Relationships

- [Job Resumption Tests](Job_Resumption_Tests.md) (5 shared connections)
- [Architecture](Architecture.md) (4 shared connections)
- [Job Worker Tests](Job_Worker_Tests.md) (3 shared connections)
- [Link Import Ingest](Link_Import_Ingest.md) (3 shared connections)
- [Repo (2)](Repo_2.md) (2 shared connections)
- [Job Queue Tests](Job_Queue_Tests.md) (2 shared connections)
- [Isolation Tests](Isolation_Tests.md) (1 shared connections)
- [STL Reader](STL_Reader.md) (1 shared connections)
- [Blob Access Touches](Blob_Access_Touches.md) (1 shared connections)
- [Ingest Error Classification](Ingest_Error_Classification.md) (1 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (1 shared connections)
- [DB Connect Error Handling](DB_Connect_Error_Handling.md) (1 shared connections)

## Source Files

- `crates/lapidary-cad/src/error.rs`
- `crates/lapidary-jobs/src/lib.rs`
- `crates/lapidary-jobs/src/policy.rs`
- `crates/lapidary-jobs/src/worker.rs`

## Audit Trail

- EXTRACTED: 76 (95%)
- INFERRED: 4 (5%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*