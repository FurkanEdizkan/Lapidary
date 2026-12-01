# Part Lifecycle Tests

> 22 nodes

## Key Concepts

- **tests/lifecycle.rs** (31 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **PgPool** (13 connections)
- **call()** (11 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **call_with()** (8 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **deleting_a_part_takes_it_off_every_read_path_and_leaves_no_row()** (8 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **seed()** (8 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **deleting_one_of_two_parts_over_the_same_blob_leaves_the_other_whole()** (7 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **deleting_a_part_moves_its_model_file_into_removed()** (6 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **deleting_a_part_never_touches_its_model_file()** (6 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **library()** (6 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **seed_sharing()** (6 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **state()** (6 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **grid_names()** (5 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **state_at()** (5 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **a_second_delete_is_a_404_and_restore_and_purge_are_gone()** (4 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **blob_state()** (4 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **source_bytes()** (4 connections) — `crates/lapidary-api/tests/lifecycle.rs`
- **PartId** (3 connections)
- **StatusCode** (3 connections)
- **LibraryId** (2 connections)
- **Value** (2 connections)
- **SEEDED_LIBRARY** (1 connections) — `crates/lapidary-api/tests/lifecycle.rs`

## Relationships

- [Part Repository Tests](Part_Repository_Tests.md) (7 shared connections)
- [ (6)](_6.md) (4 shared connections)
- [People Admin API](People_Admin_API.md) (4 shared connections)
- [ (4)](_4.md) (1 shared connections)
- [Sign-In Wall Tests](Sign-In_Wall_Tests.md) (1 shared connections)
- [Sharing Tests](Sharing_Tests.md) (1 shared connections)
- [Repo](Repo.md) (1 shared connections)
- [Revision Repository](Revision_Repository.md) (1 shared connections)
- [Blob Route Tests](Blob_Route_Tests.md) (1 shared connections)

## Source Files

- `crates/lapidary-api/tests/lifecycle.rs`

## Audit Trail

- EXTRACTED: 74 (87%)
- INFERRED: 11 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*