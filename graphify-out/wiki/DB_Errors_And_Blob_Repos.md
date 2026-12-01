# DB Errors And Blob Repos

> 90 nodes

## Key Concepts

- **DbError** (271 connections) — `crates/lapidary-db/src/lib.rs`
- **PgAccounts** (38 connections) — `crates/lapidary-db/src/accounts.rs`
- **LibraryId** (28 connections)
- **UserRow** (17 connections) — `crates/lapidary-db/src/accounts.rs`
- **FolderId** (13 connections)
- **UserId** (10 connections)
- **.facets()** (10 connections) — `crates/lapidary-db/src/repo.rs`
- **UserId** (10 connections)
- **accounts.rs** (9 connections) — `crates/lapidary-db/src/accounts.rs`
- **FacetValue** (7 connections) — `crates/lapidary-db/src/repo.rs`
- **Access** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **user()** (6 connections) — `crates/lapidary-db/src/accounts.rs`
- **.choice_facet()** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **.create_library_for()** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **.format_facet()** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **.material_facet()** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **.tag_facet()** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **MoveSource** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **facet_values()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **.name_taken_in_folder()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **.part_access()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **GridFacets** (4 connections) — `crates/lapidary-db/src/repo.rs`
- **LibraryRow** (4 connections) — `crates/lapidary-db/src/repo.rs`
- **.create_first_admin()** (4 connections) — `crates/lapidary-db/src/accounts.rs`
- **.credentials()** (4 connections) — `crates/lapidary-db/src/accounts.rs`
- *... and 65 more nodes in this community*

## Relationships

- [Repo](Repo.md) (67 shared connections)
- [DB Connect Error Handling](DB_Connect_Error_Handling.md) (22 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (22 shared connections)
- [Job Repository](Job_Repository.md) (19 shared connections)
- [Repo (2)](Repo_2.md) (18 shared connections)
- [Folders And Moves](Folders_And_Moves.md) (14 shared connections)
- [Custom Fields](Custom_Fields.md) (12 shared connections)
- [Auth And Sessions](Auth_And_Sessions.md) (11 shared connections)
- [Revision Repository](Revision_Repository.md) (11 shared connections)
- [People Admin API](People_Admin_API.md) (10 shared connections)
- [Grid Query](Grid_Query.md) (10 shared connections)
- [Sign-In Wall API](Sign-In_Wall_API.md) (9 shared connections)

## Source Files

- `crates/lapidary-db/src/accounts.rs`
- `crates/lapidary-db/src/jobs.rs`
- `crates/lapidary-db/src/lib.rs`
- `crates/lapidary-db/src/repo.rs`
- `crates/lapidary-db/src/site_keys.rs`

## Audit Trail

- EXTRACTED: 454 (98%)
- INFERRED: 11 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*