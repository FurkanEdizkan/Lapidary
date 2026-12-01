# Job Queue Tests

> 45 nodes

## Key Concepts

- **PgJobs** (96 connections) — `crates/lapidary-db/src/jobs.rs`
- **lapidary-db/tests/jobs.rs** (55 connections) — `crates/lapidary-db/tests/jobs.rs`
- **PgPool** (36 connections)
- **seeded()** (32 connections) — `crates/lapidary-db/tests/jobs.rs`
- **part_written_by()** (7 connections) — `crates/lapidary-db/tests/jobs.rs`
- **insert_job()** (6 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_failed_migration_is_not_retried_from_the_failure_list()** (5 connections) — `crates/lapidary-db/tests/jobs.rs`
- **fail_all()** (5 connections) — `crates/lapidary-db/tests/jobs.rs`
- **failures_page_past_the_sample_in_enqueue_order()** (5 connections) — `crates/lapidary-db/tests/jobs.rs`
- **releasing_a_workers_leases_moves_every_kind_it_holds_migrate_storage_included()** (5 connections) — `crates/lapidary-db/tests/jobs.rs`
- **retrying_puts_failed_jobs_back_in_the_queue_and_reopens_the_batch()** (5 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_batch_id_from_another_library_does_not_resolve()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_batch_is_unfinished_while_any_job_is_pending()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_batch_with_no_jobs_has_no_status()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_derive_job_naming_another_librarys_revision_does_not_leak_its_name()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_failed_derive_job_reports_the_parts_name_not_a_missing_path()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_failed_upload_job_reports_its_source_path()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_job_locked_by_another_transaction_is_skipped_not_claimed_or_blocked()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_job_still_in_backoff_is_not_dequeued()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_job_whose_lease_expired_is_reclaimed_and_its_attempts_counted()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_mixed_batchs_total_is_the_sum_of_its_per_state_counts()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_stale_workers_fail_does_not_overwrite_a_result_another_worker_already_recorded()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **a_waiting_description_is_not_queued_twice_and_a_running_one_does_not_count()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **an_export_already_queued_hands_back_its_batch_and_queues_nothing()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- **batch_status_counts_only_its_own_batch()** (4 connections) — `crates/lapidary-db/tests/jobs.rs`
- *... and 20 more nodes in this community*

## Relationships

- [Job Repository](Job_Repository.md) (19 shared connections)
- [Jobs API Tests](Jobs_API_Tests.md) (7 shared connections)
- [Job Worker Tests](Job_Worker_Tests.md) (6 shared connections)
- [Event Hub](Event_Hub.md) (5 shared connections)
- [Derive And Export API](Derive_And_Export_API.md) (3 shared connections)
- [Dashboard And Saved Filters](Dashboard_And_Saved_Filters.md) (3 shared connections)
- [Directory Scan](Directory_Scan.md) (3 shared connections)
- [DB Errors And Blob Repos](DB_Errors_And_Blob_Repos.md) (3 shared connections)
- [Blob By Hash API](Blob_By_Hash_API.md) (2 shared connections)
- [Migration Tests](Migration_Tests.md) (2 shared connections)
- [Handler](Handler.md) (2 shared connections)
- [Import](Import.md) (2 shared connections)

## Source Files

- `crates/lapidary-db/src/jobs.rs`
- `crates/lapidary-db/tests/jobs.rs`

## Audit Trail

- EXTRACTED: 168 (74%)
- INFERRED: 59 (26%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*