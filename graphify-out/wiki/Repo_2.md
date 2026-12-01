# Repo (2)

> 23 nodes

## Key Concepts

- **PgBlobs** (40 connections) — `crates/lapidary-db/src/repo.rs`
- **duration** (21 connections)
- **BlobHash** (20 connections)
- **src/reap.rs** (13 connections) — `crates/lapidary-ingest/src/reap.rs`
- **bytes_column()** (7 connections) — `crates/lapidary-db/src/repo.rs`
- **ReapReport** (6 connections) — `crates/lapidary-db/src/repo.rs`
- **sweep()** (6 connections) — `crates/lapidary-ingest/src/reap.rs`
- **.library_holds()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **.library_holds_each()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **.reap()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **.storage_totals()** (5 connections) — `crates/lapidary-db/src/repo.rs`
- **.blob()** (4 connections) — `crates/lapidary-db/src/repo.rs`
- **.existing()** (4 connections) — `crates/lapidary-db/src/repo.rs`
- **.exists()** (4 connections) — `crates/lapidary-db/src/repo.rs`
- **.release()** (4 connections) — `crates/lapidary-db/src/repo.rs`
- **PgPool** (4 connections)
- **run()** (4 connections) — `crates/lapidary-ingest/src/reap.rs`
- **StorageTotals** (3 connections) — `crates/lapidary-db/src/repo.rs`
- **.record_unreferenced()** (3 connections) — `crates/lapidary-db/src/repo.rs`
- **PgPool** (3 connections)
- **CancellationToken** (2 connections)
- **EVERY** (1 connections) — `crates/lapidary-ingest/src/reap.rs`
- **QUARANTINE** (1 connections) — `crates/lapidary-ingest/src/reap.rs`

## Relationships

- [DB Errors And Blob Repos](DB_Errors_And_Blob_Repos.md) (18 shared connections)
- [Repo](Repo.md) (16 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (8 shared connections)
- [Revision Repository](Revision_Repository.md) (6 shared connections)
- [DB Connect Error Handling](DB_Connect_Error_Handling.md) (4 shared connections)
- [Chunked Upload API](Chunked_Upload_API.md) (3 shared connections)
- [Import](Import.md) (3 shared connections)
- [Blob By Hash API](Blob_By_Hash_API.md) (2 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (2 shared connections)
- [ (2)](_2.md) (2 shared connections)
- [Isolation Tests](Isolation_Tests.md) (2 shared connections)
- [Handler](Handler.md) (2 shared connections)

## Source Files

- `crates/lapidary-db/src/repo.rs`
- `crates/lapidary-ingest/src/reap.rs`

## Audit Trail

- EXTRACTED: 115 (87%)
- INFERRED: 17 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*