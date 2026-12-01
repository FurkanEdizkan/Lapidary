# Download And Blob Tests

> 67 nodes

## Key Concepts

- **tests/download.rs** (74 connections) — `crates/lapidary-api/tests/download.rs`
- **PgPool** (32 connections)
- **ascii_stl()** (25 connections) — `crates/lapidary-api/tests/download.rs`
- **download_uri()** (25 connections) — `crates/lapidary-api/tests/download.rs`
- **get()** (23 connections) — `crates/lapidary-api/tests/download.rs`
- **seed()** (23 connections) — `crates/lapidary-api/tests/download.rs`
- **seed_at_path()** (14 connections) — `crates/lapidary-api/tests/download.rs`
- **message()** (13 connections) — `crates/lapidary-api/tests/download.rs`
- **seed_in_folders()** (12 connections) — `crates/lapidary-api/tests/download.rs`
- **a_nonzero_recorded_level_at_a_folder_path_still_decodes()** (11 connections) — `crates/lapidary-api/tests/download.rs`
- **bytes_that_do_not_hash_to_their_digest_truncate_the_download()** (11 connections) — `crates/lapidary-api/tests/download.rs`
- **a_file_changed_in_its_folder_is_refused_with_the_sentence()** (10 connections) — `crates/lapidary-api/tests/download.rs`
- **a_format_downloads_as_the_original_in_it_or_as_an_export_and_never_a_mesh_as_b_rep()** (10 connections) — `crates/lapidary-api/tests/download.rs`
- **a_parts_file_link_follows_its_newest_revision()** (10 connections) — `crates/lapidary-api/tests/download.rs`
- **a_parts_file_link_serves_its_bytes_whole_and_by_range()** (10 connections) — `crates/lapidary-api/tests/download.rs`
- **a_source_blob_missing_from_disk_is_its_own_500()** (10 connections) — `crates/lapidary-api/tests/download.rs`
- **header()** (10 connections) — `crates/lapidary-api/tests/download.rs`
- **a_blob_with_no_recorded_compression_level_is_refused_by_name()** (9 connections) — `crates/lapidary-api/tests/download.rs`
- **a_part_whose_bytes_have_migrated_downloads_from_its_folder_path()** (9 connections) — `crates/lapidary-api/tests/download.rs`
- **a_path_addressed_source_file_missing_from_disk_says_where_to_look()** (9 connections) — `crates/lapidary-api/tests/download.rs`
- **app_over_folders()** (9 connections) — `crates/lapidary-api/tests/download.rs`
- **file_uri()** (9 connections) — `crates/lapidary-api/tests/download.rs`
- **last_read_us()** (9 connections) — `crates/lapidary-api/tests/download.rs`
- **a_compressed_source_comes_back_byte_identical()** (8 connections) — `crates/lapidary-api/tests/download.rs`
- **a_deleted_or_unknown_parts_file_link_is_a_404_that_says_what_to_do()** (8 connections) — `crates/lapidary-api/tests/download.rs`
- *... and 42 more nodes in this community*

## Relationships

- [Blob Route Tests](Blob_Route_Tests.md) (21 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (11 shared connections)
- [ (6)](_6.md) (3 shared connections)
- [](unnamed.md) (1 shared connections)
- [People Admin API](People_Admin_API.md) (1 shared connections)
- [ (4)](_4.md) (1 shared connections)
- [Repo](Repo.md) (1 shared connections)
- [Revision Repository](Revision_Repository.md) (1 shared connections)
- [Scan](Scan.md) (1 shared connections)
- [Architecture](Architecture.md) (1 shared connections)
- [Correctness And Revisions Plans](Correctness_And_Revisions_Plans.md) (1 shared connections)

## Source Files

- `crates/lapidary-api/tests/download.rs`

## Audit Trail

- EXTRACTED: 274 (85%)
- INFERRED: 50 (15%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*