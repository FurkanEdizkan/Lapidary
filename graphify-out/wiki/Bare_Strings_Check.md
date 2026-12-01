# Bare Strings Check

> 31 nodes

## Key Concepts

- **strings.rs** (31 connections) — `xtask/src/strings.rs`
- **check_source()** (12 connections) — `xtask/src/strings.rs`
- **check_literal()** (8 connections) — `xtask/src/strings.rs`
- **check_source_with_exemptions()** (8 connections) — `xtask/src/strings.rs`
- **Violation** (5 connections) — `xtask/src/strings.rs`
- **digest()** (5 connections) — `xtask/src/strings.rs`
- **walk()** (5 connections) — `xtask/src/strings.rs`
- **Exemption** (4 connections) — `xtask/src/strings.rs`
- **Scan** (4 connections) — `xtask/src/strings.rs`
- **an_exemption_that_matches_nothing_is_reported_as_unused()** (3 connections) — `xtask/src/strings.rs`
- **moving_a_literal_down_the_file_does_not_break_its_exemption()** (3 connections) — `xtask/src/strings.rs`
- **unused()** (3 connections) — `xtask/src/strings.rs`
- **Literal** (2 connections)
- **TokenStream** (2 connections)
- **a_byte_string_is_checked_the_same_way()** (2 connections) — `xtask/src/strings.rs`
- **a_comment_containing_a_space_run_is_never_flagged()** (2 connections) — `xtask/src/strings.rs`
- **a_correct_continuation_collapses_to_clean_prose_and_is_not_flagged()** (2 connections) — `xtask/src/strings.rs`
- **a_mangled_continuation_is_flagged()** (2 connections) — `xtask/src/strings.rs`
- **a_raw_string_is_checked_but_cannot_hide_a_mangled_continuation()** (2 connections) — `xtask/src/strings.rs`
- **a_single_space_between_words_is_fine()** (2 connections) — `xtask/src/strings.rs`
- **a_two_space_run_is_not_flagged()** (2 connections) — `xtask/src/strings.rs`
- **an_exempted_literal_is_skipped_but_others_still_flag()** (2 connections) — `xtask/src/strings.rs`
- **collapse_line_continuations()** (2 connections) — `xtask/src/strings.rs`
- **EXEMPT** (2 connections) — `xtask/src/strings.rs`
- **find_space_run()** (2 connections) — `xtask/src/strings.rs`
- *... and 6 more nodes in this community*

## Relationships

- [Xtask Entry Point](Xtask_Entry_Point.md) (2 shared connections)
- [Revisions And Detail API](Revisions_And_Detail_API.md) (1 shared connections)
- [Parallel Lane Tooling](Parallel_Lane_Tooling.md) (1 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (1 shared connections)

## Source Files

- `xtask/src/strings.rs`

## Audit Trail

- EXTRACTED: 65 (98%)
- INFERRED: 1 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*