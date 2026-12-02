# Download (2)

> 16 nodes

## Key Concepts

- **DownloadSource** (9 connections) — `crates/lapidary-db/src/repo.rs`
- **Channel** (7 connections) — `crates/lapidary-api/src/download.rs`
- **stream_bundle()** (7 connections) — `crates/lapidary-api/src/download.rs`
- **BundleEntry** (4 connections) — `crates/lapidary-api/src/download.rs`
- **Hashed** (4 connections) — `crates/lapidary-api/src/download.rs`
- **Body** (4 connections)
- **stream_range()** (4 connections) — `crates/lapidary-api/src/download.rs`
- **Write** (4 connections)
- **PlannedBundle** (3 connections) — `crates/lapidary-api/src/download.rs`
- **Read** (3 connections)
- **.read()** (2 connections) — `crates/lapidary-api/src/download.rs`
- **Bytes** (2 connections)
- **.flush()** (1 connections) — `crates/lapidary-api/src/download.rs`
- **.write()** (1 connections) — `crates/lapidary-api/src/download.rs`
- **Hasher** (1 connections)
- **Sender** (1 connections)

## Relationships

- [Download](Download.md) (16 shared connections)
- [Repo](Repo.md) (4 shared connections)
- [Repo (2)](Repo_2.md) (1 shared connections)
- [DB Connect Error Handling](DB_Connect_Error_Handling.md) (1 shared connections)
- [Lib](Lib.md) (1 shared connections)
- [Job Repository](Job_Repository.md) (1 shared connections)
- [Live Port Listeners](Live_Port_Listeners.md) (1 shared connections)
- [Archive Unpacking](Archive_Unpacking.md) (1 shared connections)
- [Bundle Archive Writer](Bundle_Archive_Writer.md) (1 shared connections)

## Source Files

- `crates/lapidary-api/src/download.rs`
- `crates/lapidary-db/src/repo.rs`

## Audit Trail

- EXTRACTED: 41 (98%)
- INFERRED: 1 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*