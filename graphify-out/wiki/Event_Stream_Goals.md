# Event Stream Goals

> 7 nodes

## Key Concepts

- **events Hub (PgListener, 250 ms window, broadcast)** (4 connections) — `docs/goals/G1.md`
- **GET /api/events (events::router)** (3 connections) — `docs/goals/G1.md`
- **PgListener permanently holds one of the pool's 8 connections** (3 connections) — `docs/goals/G1.md`
- **useAppEvents (one reference-counted EventSource per tab)** (3 connections) — `docs/goals/G5.md`
- **ReviewOffer (finished-batch line, counts parts not groups)** (3 connections) — `docs/goals/G6.md`
- **0049 lapidary_changed() trigger (pg_notify lapidary_events)** (2 connections) — `docs/goals/G1.md`
- **try_recv over recv: reconnect becomes Resync** (2 connections) — `docs/goals/G1.md`

## Relationships

- [Phase 6](Phase_6.md) (3 shared connections)
- [Query Ceilings Goals](Query_Ceilings_Goals.md) (1 shared connections)
- [Likeness UI Goals](Likeness_UI_Goals.md) (1 shared connections)
- [G2](G2.md) (1 shared connections)

## Source Files

- `docs/goals/G1.md`
- `docs/goals/G5.md`
- `docs/goals/G6.md`

## Audit Trail

- EXTRACTED: 12 (92%)
- INFERRED: 1 (8%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*