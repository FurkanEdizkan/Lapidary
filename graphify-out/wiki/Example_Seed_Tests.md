# Example Seed Tests

> 10 nodes

## Key Concepts

- **seed_examples()** (12 connections) — `crates/lapidary-ingest/src/seed.rs`
- **tests/seed.rs** (8 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **PgPool** (6 connections)
- **examples()** (5 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **a_first_run_lands_the_bundled_parts_with_real_measurements()** (4 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **a_library_with_history_but_no_parts_is_not_seeded()** (4 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **a_second_start_seeds_nothing()** (4 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **deleting_every_seeded_part_does_not_bring_them_back()** (4 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **a_missing_examples_directory_is_not_a_failure()** (3 connections) — `crates/lapidary-ingest/tests/seed.rs`
- **PgPool** (2 connections)

## Relationships

- [](unnamed.md) (2 shared connections)
- [Scan](Scan.md) (1 shared connections)
- [Directory Scan](Directory_Scan.md) (1 shared connections)
- [Job Queue Tests](Job_Queue_Tests.md) (1 shared connections)
- [Architecture](Architecture.md) (1 shared connections)

## Source Files

- `crates/lapidary-ingest/src/seed.rs`
- `crates/lapidary-ingest/tests/seed.rs`

## Audit Trail

- EXTRACTED: 21 (72%)
- INFERRED: 8 (28%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*