# Port Move Handlers

> 10 nodes

## Key Concepts

- **move_to()** (10 connections) — `bin/lapidary-server/src/ports.rs`
- **refused()** (5 connections) — `bin/lapidary-server/src/ports.rs`
- **status()** (5 connections) — `bin/lapidary-server/src/ports.rs`
- **Json** (4 connections)
- **Response** (4 connections)
- **State** (3 connections)
- **Extension** (2 connections)
- **JsonRejection** (2 connections)
- **StatusCode** (2 connections)
- **MovePort** (2 connections)

## Relationships

- [Live Port Listeners](Live_Port_Listeners.md) (12 shared connections)
- [Profile](Profile.md) (1 shared connections)

## Source Files

- `bin/lapidary-server/src/ports.rs`

## Audit Trail

- EXTRACTED: 26 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*