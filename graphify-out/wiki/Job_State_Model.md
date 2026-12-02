# Job State Model

> 56 nodes

## Key Concepts

- **job.rs** (41 connections) — `crates/lapidary-core/src/job.rs`
- **JobPayload** (40 connections) — `crates/lapidary-core/src/job.rs`
- **ScanAccepted** (7 connections) — `crates/lapidary-core/src/job.rs`
- **.from_row()** (7 connections) — `crates/lapidary-core/src/job.rs`
- **BatchStatus** (6 connections) — `crates/lapidary-core/src/job.rs`
- **JobState** (5 connections) — `crates/lapidary-core/src/job.rs`
- **.to_json()** (4 connections) — `crates/lapidary-core/src/job.rs`
- **BlobHash** (4 connections)
- **sample_status()** (4 connections) — `crates/lapidary-core/src/job.rs`
- **DerivePayload** (3 connections) — `crates/lapidary-core/src/job.rs`
- **JobFailure** (3 connections) — `crates/lapidary-core/src/job.rs`
- **BatchId** (3 connections)
- **DerivativeKind** (3 connections)
- **RevisionId** (3 connections)
- **ImportBundlePayload** (2 connections) — `crates/lapidary-core/src/job.rs`
- **ImportPartPayload** (2 connections) — `crates/lapidary-core/src/job.rs`
- **a_batch_status_round_trips()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **a_derive_payload_carries_a_revision_and_one_kind()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **a_malformed_payload_does_not_assert_who_wrote_the_row()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **an_existing_ingest_row_still_deserialises()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **an_import_link_payload_round_trips_and_names_its_url_as_its_path()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **an_ingest_inbox_payload_lists_its_part_by_source_path_and_round_trips()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **an_unknown_kind_names_itself()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **batch_status_serialises_camel_case_keys_so_the_generated_type_matches()** (2 connections) — `crates/lapidary-core/src/job.rs`
- **LibraryId** (2 connections)
- *... and 31 more nodes in this community*

## Relationships

- [Derive And Export API](Derive_And_Export_API.md) (4 shared connections)
- [Job Repository](Job_Repository.md) (4 shared connections)
- [Server Port And Events Wire](Server_Port_And_Events_Wire.md) (3 shared connections)
- [Architecture](Architecture.md) (3 shared connections)
- [Chunked Upload API](Chunked_Upload_API.md) (2 shared connections)
- [ (3)](_3.md) (2 shared connections)
- [Directory Scan](Directory_Scan.md) (2 shared connections)
- [Ingest Handler Tests](Ingest_Handler_Tests.md) (2 shared connections)
- [Slugs](Slugs.md) (2 shared connections)
- [Site Import Settings](Site_Import_Settings.md) (1 shared connections)
- [Dashboard And Saved Filters](Dashboard_And_Saved_Filters.md) (1 shared connections)
- [Job Queue Tests](Job_Queue_Tests.md) (1 shared connections)

## Source Files

- `crates/lapidary-core/src/job.rs`

## Audit Trail

- EXTRACTED: 111 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*