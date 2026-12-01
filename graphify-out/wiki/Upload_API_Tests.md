# Upload API Tests

> 38 nodes

## Key Concepts

- **tests/upload.rs** (32 connections) — `crates/lapidary-api/tests/upload.rs`
- **server()** (20 connections) — `crates/lapidary-api/tests/upload.rs`
- **PgPool** (18 connections)
- **.commit()** (13 connections) — `crates/lapidary-api/tests/upload.rs`
- **Server** (11 connections) — `crates/lapidary-api/tests/upload.rs`
- **.chunk()** (10 connections) — `crates/lapidary-api/tests/upload.rs`
- **.send()** (9 connections) — `crates/lapidary-api/tests/upload.rs`
- **.upload()** (9 connections) — `crates/lapidary-api/tests/upload.rs`
- **.post()** (7 connections) — `crates/lapidary-api/tests/upload.rs`
- **.probe()** (7 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_drop_with_no_mesh_in_it_is_refused_before_a_byte_is_transferred()** (6 connections) — `crates/lapidary-api/tests/upload.rs`
- **committing_writes_the_file_into_the_inbox_and_queues_its_index()** (6 connections) — `crates/lapidary-api/tests/upload.rs`
- **StatusCode** (6 connections)
- **a_drop_with_one_b_rep_file_among_meshes_still_takes_the_meshes()** (5 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_path_that_escapes_is_refused_before_anything_is_written()** (5 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_probe_holds_a_path_only_with_the_bytes_its_part_has()** (5 connections) — `crates/lapidary-api/tests/upload.rs`
- **an_archive_beside_a_b_rep_file_is_something_to_take()** (5 connections) — `crates/lapidary-api/tests/upload.rs`
- **committing_bytes_that_do_not_match_their_claim_stores_nothing()** (5 connections) — `crates/lapidary-api/tests/upload.rs`
- **committing_many_files_places_each_and_queues_every_file()** (5 connections) — `crates/lapidary-api/tests/upload.rs`
- **Value** (5 connections)
- **a_chunk_at_the_wrong_offset_is_refused_and_says_where_to_resume()** (4 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_chunk_past_the_limit_is_refused_in_words_rather_than_by_the_framework()** (4 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_hash_that_is_not_a_hash_never_reaches_the_filesystem()** (4 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_probe_of_an_empty_library_needs_every_file_and_its_bytes()** (4 connections) — `crates/lapidary-api/tests/upload.rs`
- **a_realistic_chunk_is_not_refused_as_too_large()** (4 connections) — `crates/lapidary-api/tests/upload.rs`
- *... and 13 more nodes in this community*

## Relationships

- [People Admin API](People_Admin_API.md) (2 shared connections)
- [ (6)](_6.md) (2 shared connections)
- [Blob Route Tests](Blob_Route_Tests.md) (2 shared connections)
- [ (4)](_4.md) (1 shared connections)
- [Job State Model](Job_State_Model.md) (1 shared connections)

## Source Files

- `crates/lapidary-api/tests/upload.rs`

## Audit Trail

- EXTRACTED: 124 (98%)
- INFERRED: 2 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*