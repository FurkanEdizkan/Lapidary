# Blob Reaper Tests

> 24 nodes

## Key Concepts

- **tests/reap.rs** (33 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **PgPool** (13 connections)
- **seed_part()** (13 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **hash_of()** (10 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **retire()** (10 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **a_blob_past_its_cutoff_loses_its_row_and_its_bytes()** (8 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **bytes_exist()** (8 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **quarantined()** (8 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **a_deleted_parts_file_in_the_owners_folders_is_beyond_every_sweep()** (7 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **one_wrongly_quarantined_blob_does_not_stop_the_sweep()** (7 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **a_blob_inside_its_thirty_days_is_not_touched()** (6 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **a_blob_something_points_at_again_is_un_quarantined_rather_than_removed()** (6 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **a_deleted_parts_model_file_survives_every_sweep_and_only_its_export_leaves()** (6 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **re_ingesting_quarantined_bytes_clears_the_flag_without_waiting_for_a_sweep()** (6 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **a_live_parts_bytes_survive_a_counter_that_says_nothing_points_at_them()** (5 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **library()** (5 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **stage_bytes()** (5 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **stage_bytes_at()** (5 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **the_sweep_ignores_ref_count_entirely()** (5 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **PartId** (3 connections)
- **listing()** (2 connections) — `crates/lapidary-ingest/tests/reap.rs`
- **BlobHash** (2 connections)
- **LibraryId** (2 connections)
- **SEEDED_LIBRARY** (1 connections) — `crates/lapidary-ingest/tests/reap.rs`

## Relationships

- [Part Repository Tests](Part_Repository_Tests.md) (6 shared connections)
- [Revision Repository](Revision_Repository.md) (3 shared connections)
- [Architecture](Architecture.md) (2 shared connections)
- [Sharing Tests](Sharing_Tests.md) (1 shared connections)
- [Repo](Repo.md) (1 shared connections)
- [Lib](Lib.md) (1 shared connections)
- [](unnamed.md) (1 shared connections)
- [Repo (2)](Repo_2.md) (1 shared connections)

## Source Files

- `crates/lapidary-ingest/tests/reap.rs`

## Audit Trail

- EXTRACTED: 79 (82%)
- INFERRED: 17 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*