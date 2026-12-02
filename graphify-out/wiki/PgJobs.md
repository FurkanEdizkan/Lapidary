# PgJobs

> God node · 96 connections · `crates/lapidary-db/src/jobs.rs`

**Community:** [Job Queue Tests](Job_Queue_Tests.md)

## Connections by Relation

### contains
- lapidary-db/src/jobs.rs `EXTRACTED`

### imports_from
- lapidary-db/src/lib.rs `EXTRACTED`
- tests/dashboard.rs `EXTRACTED`
- lapidary-db/tests/jobs.rs `EXTRACTED`
- lapidary-ingest/src/scan.rs `EXTRACTED`
- lapidary-api/src/jobs.rs `EXTRACTED`
- lapidary-api/src/derive.rs `EXTRACTED`
- migrations.rs `EXTRACTED`
- resumption.rs `EXTRACTED`
- lapidary-api/tests/jobs.rs `EXTRACTED`
- tests/worker.rs `EXTRACTED`
- import.rs `EXTRACTED`
- src/blob.rs `EXTRACTED`
- lapidary-ingest/src/derive.rs `EXTRACTED`
- src/worker.rs `EXTRACTED`
- src/seed.rs `EXTRACTED`

### method
- .enqueue_derive_if_absent() `EXTRACTED`
- .batch_status() `EXTRACTED`
- .failures() `EXTRACTED`
- .enqueue() `EXTRACTED`
- .enqueue_into() `EXTRACTED`
- .enqueue_if_absent() `EXTRACTED`
- .enqueue_scan() `EXTRACTED`
- .complete() `EXTRACTED`
- .fail() `EXTRACTED`
- .retry() `EXTRACTED`
- .prune_finished() `EXTRACTED`
- .reschedule() `EXTRACTED`
- .note_unchanged() `EXTRACTED`
- .forget_failures() `EXTRACTED`
- .dequeue() `EXTRACTED`
- .library_has_history() `EXTRACTED`
- .record_seeded() `EXTRACTED`
- .listener() `EXTRACTED`
- .enqueue_stale_derivatives() `EXTRACTED`
- .release_leases() `EXTRACTED`

### references
- accept() `INFERRED`
- queued() `INFERRED`
- .scan_directory() `INFERRED`
- seed_examples() `INFERRED`
- run() `EXTRACTED`
- build() `INFERRED`
- .import_bundle() `INFERRED`
- failed() `INFERRED`
- retry() `INFERRED`
- batch_status() `INFERRED`
- batch_events() `INFERRED`
- seeded_finished_batch() `INFERRED`
- scan() `INFERRED`
- a_worker_dying_mid_scan_loses_only_what_it_held() `INFERRED`
- drain() `INFERRED`
- rebuild() `INFERRED`
- a_batch_belonging_to_another_library_is_not_found() `INFERRED`
- a_batch_that_queued_nothing_has_no_status_resource() `INFERRED`
- a_running_batch_reports_its_counts() `INFERRED`
- the_failure_list_pages_and_retry_puts_one_file_or_all_back() `INFERRED`
- *…and 40 more `references` connection(s) not listed (lowest-degree first to go)*

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*