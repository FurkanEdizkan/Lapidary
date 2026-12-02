# Schema Tests

> 9 nodes

## Key Concepts

- **schema.rs** (8 connections) — `crates/lapidary-db/tests/schema.rs`
- **PgPool** (7 connections)
- **a_blob_cannot_be_orphaned_by_deleting_it_out_from_under_a_file()** (2 connections) — `crates/lapidary-db/tests/schema.rs`
- **a_default_library_is_seeded()** (2 connections) — `crates/lapidary-db/tests/schema.rs`
- **each_search_predicate_can_be_served_by_its_index()** (2 connections) — `crates/lapidary-db/tests/schema.rs`
- **every_expected_table_exists()** (2 connections) — `crates/lapidary-db/tests/schema.rs`
- **no_table_holds_a_type_pg_upgrade_refuses()** (2 connections) — `crates/lapidary-db/tests/schema.rs`
- **search_has_the_three_indexes_it_needs_and_the_right_operator_class()** (2 connections) — `crates/lapidary-db/tests/schema.rs`
- **the_search_column_is_stored_not_virtual()** (2 connections) — `crates/lapidary-db/tests/schema.rs`

## Relationships

- [Architecture](Architecture.md) (1 shared connections)

## Source Files

- `crates/lapidary-db/tests/schema.rs`

## Audit Trail

- EXTRACTED: 15 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*