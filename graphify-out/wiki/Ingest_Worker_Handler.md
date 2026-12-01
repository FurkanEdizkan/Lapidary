# Ingest Worker Handler

> 34 nodes

## Key Concepts

- **WorkerHandler** (36 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.index_body()** (25 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.index()** (14 connections) — `crates/lapidary-ingest/src/handler.rs`
- **LibraryId** (13 connections)
- **.ingest_pack()** (13 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.handle()** (12 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.ingest_one()** (11 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.ingest_upload()** (11 connections) — `crates/lapidary-ingest/src/handler.rs`
- **Outcome** (10 connections)
- **.unpack_upload()** (9 connections) — `crates/lapidary-ingest/src/handler.rs`
- **stopped()** (8 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.unchanged()** (8 connections) — `crates/lapidary-ingest/src/handler.rs`
- **FileAt** (7 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.adopt_picture()** (7 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.as_added()** (7 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.folder_for()** (7 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.ingest_inbox()** (7 connections) — `crates/lapidary-ingest/src/handler.rs`
- **refuse_escaping()** (6 connections) — `crates/lapidary-ingest/src/handler.rs`
- **Body** (5 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.record_contents()** (5 connections) — `crates/lapidary-ingest/src/handler.rs`
- **.refresh_seen()** (5 connections) — `crates/lapidary-ingest/src/handler.rs`
- **BlobHash** (4 connections)
- **FileRoot** (4 connections)
- **RevisionOrigin** (4 connections)
- **a_reader_that_panics_fails_the_job_rather_than_retrying_it()** (2 connections) — `crates/lapidary-ingest/src/handler.rs`
- *... and 9 more nodes in this community*

## Relationships

- [Link Import Ingest](Link_Import_Ingest.md) (24 shared connections)
- [Ingest Error Classification](Ingest_Error_Classification.md) (20 shared connections)
- [Import](Import.md) (5 shared connections)
- [Handler](Handler.md) (5 shared connections)
- [Job Resumption Tests](Job_Resumption_Tests.md) (4 shared connections)
- [Ingest Handler Tests](Ingest_Handler_Tests.md) (4 shared connections)
- [Part Repository Tests](Part_Repository_Tests.md) (4 shared connections)
- [Revision Repository](Revision_Repository.md) (4 shared connections)
- [Archive Unpacking](Archive_Unpacking.md) (3 shared connections)
- [Scan](Scan.md) (2 shared connections)
- [Directory Scan](Directory_Scan.md) (2 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (2 shared connections)

## Source Files

- `crates/lapidary-ingest/src/handler.rs`

## Audit Trail

- EXTRACTED: 152 (90%)
- INFERRED: 17 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*