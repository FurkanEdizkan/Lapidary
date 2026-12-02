# Slugs

> 31 nodes

## Key Concepts

- **slug.rs** (26 connections) — `crates/lapidary-core/src/slug.rs`
- **slugify()** (18 connections) — `crates/lapidary-core/src/slug.rs`
- **CoreError** (14 connections) — `crates/lapidary-core/src/error.rs`
- **disambiguate()** (5 connections) — `crates/lapidary-core/src/slug.rs`
- **disambiguate_with()** (4 connections) — `crates/lapidary-core/src/slug.rs`
- **a_reserved_name_with_a_multibyte_tail_still_fits_after_disambiguation()** (3 connections) — `crates/lapidary-core/src/slug.rs`
- **disambiguate_appends_six_hex_of_the_hash()** (3 connections) — `crates/lapidary-core/src/slug.rs`
- **reject_escaping_path()** (3 connections) — `crates/lapidary-core/src/slug.rs`
- **BlobHash** (3 connections)
- **a_relative_path_that_escapes_is_refused()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **an_all_dots_name_past_the_cap_still_falls_back_to_unnamed()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **an_empty_result_still_names_something()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **long_names_are_capped_on_a_char_boundary()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **ordinary_names_pass_through()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **reserved_device_names_get_a_suffix()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **the_cap_bounds_bytes_as_well_as_characters()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **trailing_dots_and_spaces_are_trimmed()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **truncation_does_not_re_expose_a_trailing_space()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **turkish_characters_survive()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **windows_hostile_characters_become_dashes()** (2 connections) — `crates/lapidary-core/src/slug.rs`
- **BlobHashHex** (1 connections) — `crates/lapidary-core/src/error.rs`
- **BlobHashLength** (1 connections) — `crates/lapidary-core/src/error.rs`
- **IdParse** (1 connections) — `crates/lapidary-core/src/error.rs`
- **MalformedJobPayload** (1 connections) — `crates/lapidary-core/src/error.rs`
- **PathEscapes** (1 connections) — `crates/lapidary-core/src/error.rs`
- *... and 6 more nodes in this community*

## Relationships

- [Job State Model](Job_State_Model.md) (2 shared connections)
- [ (3)](_3.md) (2 shared connections)
- [Architecture](Architecture.md) (2 shared connections)
- [Folders](Folders.md) (2 shared connections)
- [Link Import Ingest](Link_Import_Ingest.md) (2 shared connections)
- [Sign-In Wall Tests](Sign-In_Wall_Tests.md) (1 shared connections)
- [Correctness And Revisions Plans](Correctness_And_Revisions_Plans.md) (1 shared connections)
- [Ingest Error Classification](Ingest_Error_Classification.md) (1 shared connections)
- [Ingest Worker Handler](Ingest_Worker_Handler.md) (1 shared connections)

## Source Files

- `crates/lapidary-core/src/error.rs`
- `crates/lapidary-core/src/slug.rs`

## Audit Trail

- EXTRACTED: 49 (78%)
- INFERRED: 14 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*