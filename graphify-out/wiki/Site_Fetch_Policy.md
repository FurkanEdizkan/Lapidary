# Site Fetch Policy

> 40 nodes

## Key Concepts

- **fetch.rs** (45 connections) — `crates/lapidary-sites/src/fetch.rs`
- **fetch()** (11 connections) — `crates/lapidary-sites/src/fetch.rs`
- **serve()** (10 connections) — `crates/lapidary-sites/src/fetch.rs`
- **Policy** (8 connections) — `crates/lapidary-sites/src/fetch.rs`
- **allowed()** (8 connections) — `crates/lapidary-sites/src/fetch.rs`
- **follow()** (8 connections) — `crates/lapidary-sites/src/fetch.rs`
- **one_hop()** (8 connections) — `crates/lapidary-sites/src/fetch.rs`
- **Ask** (5 connections) — `crates/lapidary-sites/src/fetch.rs`
- **a_header_is_dropped_on_a_redirect_to_another_host()** (5 connections) — `crates/lapidary-sites/src/fetch.rs`
- **public()** (5 connections) — `crates/lapidary-sites/src/fetch.rs`
- **.allowing_loopback()** (4 connections) — `crates/lapidary-sites/src/fetch.rs`
- **read_capped()** (4 connections) — `crates/lapidary-sites/src/fetch.rs`
- **v4_allowed()** (4 connections) — `crates/lapidary-sites/src/fetch.rs`
- **v6_allowed()** (4 connections) — `crates/lapidary-sites/src/fetch.rs`
- **Ipv4Addr** (4 connections)
- **a_body_larger_than_the_cap_is_stopped_while_it_arrives()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **a_page_rather_than_an_image_says_so()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **a_redirect_into_private_space_is_refused_and_a_relative_one_is_resolved()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **a_redirect_into_the_metadata_endpoint_is_refused()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **a_redirect_loop_stops_at_the_limit()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **a_status_that_is_not_success_is_reported_with_its_status()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **an_image_at_a_reachable_address_comes_back()** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **Exempt** (3 connections) — `crates/lapidary-sites/src/fetch.rs`
- **IpAddr** (3 connections)
- **ordinary_public_addresses_are_allowed()** (2 connections) — `crates/lapidary-sites/src/fetch.rs`
- *... and 15 more nodes in this community*

## Relationships

- [Redirect-Safe Fetch](Redirect-Safe_Fetch.md) (15 shared connections)
- [Site Answers](Site_Answers.md) (4 shared connections)
- [Phase 6](Phase_6.md) (2 shared connections)
- [Repo (2)](Repo_2.md) (1 shared connections)
- [Server Port And Events Wire](Server_Port_And_Events_Wire.md) (1 shared connections)
- [Events](Events.md) (1 shared connections)
- [Live Port Listeners](Live_Port_Listeners.md) (1 shared connections)
- [Part Images Storage](Part_Images_Storage.md) (1 shared connections)
- [Model Site Tests](Model_Site_Tests.md) (1 shared connections)

## Source Files

- `crates/lapidary-sites/src/fetch.rs`

## Audit Trail

- EXTRACTED: 95 (90%)
- INFERRED: 10 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*