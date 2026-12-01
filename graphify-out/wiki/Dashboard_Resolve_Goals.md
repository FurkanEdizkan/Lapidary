# Dashboard Resolve Goals

> 8 nodes

## Key Concepts

- **POST /api/dashboard/resolve** (8 connections) — `docs/goals/G4.md`
- **Widget registry (mapped type over Widget kind)** (2 connections) — `docs/goals/G5.md`
- **DbError::gave_up (SQLSTATE 57014, 55P03)** (2 connections) — `docs/goals/L4.md`
- **WidgetRefusal: server-cancelled read is timedOut, not failed** (2 connections) — `docs/goals/L4.md`
- **grid_rows helper shared by page, recent and savedFilter** (1 connections) — `docs/goals/G4.md`
- **PgDashboard::queue (one count(*) FILTER pass)** (1 connections) — `docs/goals/G4.md`
- **error::log_db_error (warn when server stopped it)** (1 connections) — `docs/goals/L4.md`
- **sanitise: stored-layout trust boundary** (1 connections) — `docs/goals/G5.md`

## Relationships

- [Phase 6](Phase_6.md) (2 shared connections)
- [Likeness Thresholds](Likeness_Thresholds.md) (1 shared connections)
- [Query Ceilings Goals](Query_Ceilings_Goals.md) (1 shared connections)

## Source Files

- `docs/goals/G4.md`
- `docs/goals/G5.md`
- `docs/goals/L4.md`

## Audit Trail

- EXTRACTED: 9 (82%)
- INFERRED: 2 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*