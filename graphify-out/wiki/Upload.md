# Upload

> 6 nodes

## Key Concepts

- **ChunkRefusal** (7 connections) — `crates/lapidary-api/src/upload.rs`
- **append_chunk()** (4 connections) — `crates/lapidary-api/src/upload.rs`
- **Io** (2 connections) — `crates/lapidary-api/src/upload.rs`
- **IntoResponse** (2 connections)
- **TooLarge** (1 connections) — `crates/lapidary-api/src/upload.rs`
- **WrongOffset** (1 connections) — `crates/lapidary-api/src/upload.rs`

## Relationships

- [Chunked Upload API](Chunked_Upload_API.md) (5 shared connections)

## Source Files

- `crates/lapidary-api/src/upload.rs`

## Audit Trail

- EXTRACTED: 11 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*