# Migration Tests

> 30 nodes

## Key Concepts

- **migrations.rs** (36 connections) — `crates/lapidary-db/tests/migrations.rs`
- **PgPool** (26 connections)
- **seeded_revision()** (6 connections) — `crates/lapidary-db/tests/migrations.rs`
- **removed_parts_and_folders_are_deleted_and_the_column_goes()** (5 connections) — `crates/lapidary-db/tests/migrations.rs`
- **seeded_derivative()** (5 connections) — `crates/lapidary-db/tests/migrations.rs`
- **the_renders_leave_the_table_and_only_their_own_blobs_are_quarantined()** (5 connections) — `crates/lapidary-db/tests/migrations.rs`
- **blob_state()** (4 connections) — `crates/lapidary-db/tests/migrations.rs`
- **index_in_place_marks_every_old_file_as_the_stores_and_fails_the_retired_jobs()** (3 connections) — `crates/lapidary-db/tests/migrations.rs`
- **production_stops_and_takes_only_the_jobs_nothing_can_run()** (3 connections) — `crates/lapidary-db/tests/migrations.rs`
- **Uuid** (3 connections)
- **a_done_job_that_claims_it_rendered_something_is_accepted()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **a_job_claiming_an_unknown_outcome_is_still_refused()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **a_job_that_claims_done_without_an_outcome_is_refused()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **a_job_that_claims_failed_without_a_reason_is_refused()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **a_pending_job_that_carries_its_last_error_is_accepted()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **a_pending_job_that_claims_an_outcome_is_refused()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **a_pending_job_that_claims_it_rendered_something_is_refused()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **migration_0009_backfills_a_database_that_already_has_parts()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **migration_0011_de_duplicates_pending_migrations_and_0012_drops_its_index()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **pre_existing_tessellation_rungs_survive_the_auto_thumbnail_migration()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **sharing_leaves_no_table_behind_and_takes_no_core_one()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **the_backfill_rebuilds_the_tree_from_nested_source_paths()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **the_sort_figures_are_copied_from_each_parts_latest_revision()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **the_source_path_backfill_reconstructs_the_filename_a_flat_scan_used()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- **two_distinct_names_that_slug_alike_are_refused()** (2 connections) — `crates/lapidary-db/tests/migrations.rs`
- *... and 5 more nodes in this community*

## Relationships

- [Architecture](Architecture.md) (4 shared connections)
- [Job Queue Tests](Job_Queue_Tests.md) (2 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (2 shared connections)

## Source Files

- `crates/lapidary-db/tests/migrations.rs`

## Audit Trail

- EXTRACTED: 68 (96%)
- INFERRED: 3 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*