# Static Web Serving

> 27 nodes

## Key Concepts

- **web.rs** (36 connections) — `bin/lapidary-server/src/web.rs`
- **app()** (7 connections) — `bin/lapidary-server/src/web.rs`
- **dist()** (7 connections) — `bin/lapidary-server/src/web.rs`
- **get_path()** (7 connections) — `bin/lapidary-server/src/web.rs`
- **textual()** (5 connections) — `bin/lapidary-server/src/web.rs`
- **with_web()** (5 connections) — `bin/lapidary-server/src/web.rs`
- **a_hashed_asset_is_kept_for_a_year_and_a_top_level_file_is_not()** (4 connections) — `bin/lapidary-server/src/web.rs`
- **a_missing_asset_is_a_404_not_the_front_page()** (4 connections) — `bin/lapidary-server/src/web.rs`
- **Router** (4 connections)
- **the_api_keeps_its_routes_and_its_404s()** (4 connections) — `bin/lapidary-server/src/web.rs`
- **the_front_page_and_any_app_route_are_the_app()** (4 connections) — `bin/lapidary-server/src/web.rs`
- **json_is_gzipped_and_a_model_file_is_not()** (3 connections) — `bin/lapidary-server/src/web.rs`
- **HeaderValue** (3 connections)
- **StatusCode** (3 connections)
- **IMMUTABLE** (2 connections) — `bin/lapidary-server/src/web.rs`
- **REVALIDATE** (2 connections) — `bin/lapidary-server/src/web.rs`
- **HeaderMap** (2 connections)
- **Extensions** (2 connections)
- **Version** (2 connections)
- **TempDir** (1 connections)
- **compressionlayer** (1 connections)
- **predicate** (1 connections)
- **response** (1 connections)
- **servedir** (1 connections)
- **servefile** (1 connections)
- *... and 2 more nodes in this community*

## Relationships

- [ (6)](_6.md) (3 shared connections)
- [Live Port Listeners](Live_Port_Listeners.md) (2 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (1 shared connections)
- [Model Site Tests](Model_Site_Tests.md) (1 shared connections)
- [Server Port And Events Wire](Server_Port_And_Events_Wire.md) (1 shared connections)
- [](unnamed.md) (1 shared connections)
- [Events](Events.md) (1 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (1 shared connections)
- [Phase 6](Phase_6.md) (1 shared connections)

## Source Files

- `bin/lapidary-server/src/web.rs`

## Audit Trail

- EXTRACTED: 63 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*