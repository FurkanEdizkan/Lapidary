# Libraries API Tests

> 17 nodes

## Key Concepts

- **libraries.rs** (18 connections) — `crates/lapidary-api/tests/libraries.rs`
- **send()** (14 connections) — `crates/lapidary-api/tests/libraries.rs`
- **create()** (9 connections) — `crates/lapidary-api/tests/libraries.rs`
- **PgPool** (9 connections)
- **a_created_library_joins_the_seeded_one_rather_than_replacing_it()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **a_library_needs_a_name()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **a_name_another_library_already_has_is_refused()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **an_old_client_sending_a_mode_still_makes_a_library()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **Body** (4 connections)
- **Request** (4 connections)
- **state()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **the_count_belongs_to_the_library_that_holds_the_parts()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **two_library_names_that_slug_alike_cannot_both_exist()** (4 connections) — `crates/lapidary-api/tests/libraries.rs`
- **list()** (3 connections) — `crates/lapidary-api/tests/libraries.rs`
- **StatusCode** (2 connections)
- **the_backfilled_slug_matches_the_directory_the_seeded_library_already_uses()** (2 connections) — `crates/lapidary-api/tests/libraries.rs`
- **Value** (1 connections)

## Relationships

- [ (6)](_6.md) (2 shared connections)
- [People Admin API](People_Admin_API.md) (2 shared connections)
- [ (4)](_4.md) (1 shared connections)
- [Blob Route Tests](Blob_Route_Tests.md) (1 shared connections)

## Source Files

- `crates/lapidary-api/tests/libraries.rs`

## Audit Trail

- EXTRACTED: 49 (98%)
- INFERRED: 1 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*