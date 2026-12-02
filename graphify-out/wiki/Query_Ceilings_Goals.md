# Query Ceilings Goals

> 7 nodes

## Key Concepts

- **JoinSet with a Semaphore of 4, per-key timeout after permit** (4 connections) — `docs/goals/G4.md`
- **Ceiling: INTERACTIVE 5 s/2 s, BACKGROUND 10 min/2 min** (4 connections) — `docs/goals/L4.md`
- **Pulls per sharer (concurrent, queued_behind per sharer)** (3 connections) — `docs/goals/L2.md`
- **A 2 s Rust timeout does not stop the statement** (2 connections) — `docs/goals/G4.md`
- **PER_KEY 2 s -> 3 s** (2 connections) — `docs/goals/L4.md`
- **ceiling_of(role) in bin/lapidary-server** (1 connections) — `docs/goals/L4.md`
- **Staging claim per path** (1 connections) — `docs/goals/L2.md`

## Relationships

- [Phase 6](Phase_6.md) (3 shared connections)
- [Dashboard Resolve Goals](Dashboard_Resolve_Goals.md) (1 shared connections)
- [Event Stream Goals](Event_Stream_Goals.md) (1 shared connections)

## Source Files

- `docs/goals/G4.md`
- `docs/goals/L2.md`
- `docs/goals/L4.md`

## Audit Trail

- EXTRACTED: 10 (91%)
- INFERRED: 1 (9%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*