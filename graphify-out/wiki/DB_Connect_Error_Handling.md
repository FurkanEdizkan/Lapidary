# DB Connect Error Handling

> 94 nodes

## Key Concepts

- **lapidary-db/src/lib.rs** (129 connections) — `crates/lapidary-db/src/lib.rs`
- **classify_connect_error()** (14 connections) — `crates/lapidary-db/src/lib.rs`
- **redact_credentials()** (13 connections) — `crates/lapidary-db/src/lib.rs`
- **ceilings.rs** (13 connections) — `crates/lapidary-db/tests/ceilings.rs`
- **WithCode** (11 connections) — `crates/lapidary-db/src/lib.rs`
- **FakeDbError** (10 connections) — `crates/lapidary-db/src/lib.rs`
- **StdError** (8 connections)
- **Ceiling** (7 connections) — `crates/lapidary-db/src/lib.rs`
- **lapidary-db/src/dashboard.rs** (7 connections) — `crates/lapidary-db/src/dashboard.rs`
- **lapidary-db/src/events.rs** (7 connections) — `crates/lapidary-db/src/events.rs`
- **pool_with()** (7 connections) — `crates/lapidary-db/tests/ceilings.rs`
- **PgPool** (7 connections)
- **PgDashboard** (6 connections) — `crates/lapidary-db/src/dashboard.rs`
- **cancelled()** (6 connections) — `crates/lapidary-db/src/lib.rs`
- **connect()** (6 connections) — `crates/lapidary-db/src/lib.rs`
- **database_error()** (6 connections) — `crates/lapidary-db/src/lib.rs`
- **lock_the_queue()** (6 connections) — `crates/lapidary-db/tests/ceilings.rs`
- **.queue()** (5 connections) — `crates/lapidary-db/src/dashboard.rs`
- **listen_for_changes()** (5 connections) — `crates/lapidary-db/src/events.rs`
- **a_lock_wait_and_a_slow_statement_are_two_different_ceilings()** (4 connections) — `crates/lapidary-db/tests/ceilings.rs`
- **a_read_the_server_cancelled_gives_its_connection_straight_back()** (4 connections) — `crates/lapidary-db/tests/ceilings.rs`
- **instant** (4 connections)
- **QueueCounts** (3 connections) — `crates/lapidary-db/src/dashboard.rs`
- **a_cancelled_statement_tells_the_caller_what_to_do_rather_than_its_sqlstate()** (3 connections) — `crates/lapidary-db/src/lib.rs`
- **an_unrecognised_sqlstate_falls_back_to_unreachable()** (3 connections) — `crates/lapidary-db/src/lib.rs`
- *... and 69 more nodes in this community*

## Relationships

- [DB Errors And Blob Repos](DB_Errors_And_Blob_Repos.md) (22 shared connections)
- [Repo](Repo.md) (16 shared connections)
- [Phase 6](Phase_6.md) (7 shared connections)
- [Custom Fields](Custom_Fields.md) (6 shared connections)
- [Revision Repository](Revision_Repository.md) (5 shared connections)
- [Architecture](Architecture.md) (5 shared connections)
- [Repo (2)](Repo_2.md) (4 shared connections)
- [Dashboard And Saved Filters](Dashboard_And_Saved_Filters.md) (4 shared connections)
- [Library Sources Repository](Library_Sources_Repository.md) (4 shared connections)
- [Sign-In Wall API](Sign-In_Wall_API.md) (3 shared connections)
- [Grid Query](Grid_Query.md) (3 shared connections)
- [Dashboard Widget Resolve](Dashboard_Widget_Resolve.md) (2 shared connections)

## Source Files

- `crates/lapidary-db/src/dashboard.rs`
- `crates/lapidary-db/src/events.rs`
- `crates/lapidary-db/src/lib.rs`
- `crates/lapidary-db/tests/ceilings.rs`

## Audit Trail

- EXTRACTED: 262 (98%)
- INFERRED: 5 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*