# File Roots And Downloads

> 14 nodes

## Key Concepts

- **file.root (library|inbox|store), on_disk, mtime_ns (0062)** (6 connections) — `docs/goals/M4.md`
- **GET /api/parts/{id}/file** (4 connections) — `docs/goals/F2.md`
- **serve_original (shared download path)** (4 connections) — `docs/goals/F2.md`
- **GET /api/storage/browse and POST /api/library/sources** (3 connections) — `docs/goals/ACCOUNTS.md`
- **LibraryReader (read-only handle)** (3 connections) — `docs/goals/M4.md`
- **Zip-slip guard via lapidary_core::path_escapes** (3 connections) — `docs/goals/P1.md`
- **Copy link with manual-copy fallback** (3 connections) — `docs/goals/F2.md`
- **library_source table (file|folder, page_url)** (2 connections) — `docs/goals/ACCOUNTS.md`
- **Download pre-flight on size and mtime (409)** (2 connections) — `docs/goals/M4.md`
- **lapidary_core::path_escapes root check** (2 connections) — `docs/goals/M4.md`
- **Revisions without copies (on_disk=false, 410 Gone)** (2 connections) — `docs/goals/M4.md`
- **Range and If-Range handling (206/416)** (1 connections) — `docs/goals/F2.md`
- **nextKey counts instead of crypto.randomUUID()** (1 connections) — `docs/goals/G5.md`
- **Owner roots mounted :ro as backstop** (1 connections) — `docs/goals/M4.md`

## Relationships

- [Accounts](Accounts.md) (4 shared connections)
- [Phase 6](Phase_6.md) (2 shared connections)
- [Likeness UI Goals](Likeness_UI_Goals.md) (1 shared connections)

## Source Files

- `docs/goals/ACCOUNTS.md`
- `docs/goals/F2.md`
- `docs/goals/G5.md`
- `docs/goals/M4.md`
- `docs/goals/P1.md`

## Audit Trail

- EXTRACTED: 16 (73%)
- INFERRED: 6 (27%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*