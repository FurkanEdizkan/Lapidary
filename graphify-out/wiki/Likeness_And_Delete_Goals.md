# Likeness And Delete Goals

> 12 nodes

## Key Concepts

- **PgLikeness (shapes, parts, identical, links, folds; set_link, unlink, fold)** (7 connections) — `docs/goals/G3.md`
- **PgParts::delete and repo::delete_parts (child-first)** (5 connections) — `docs/goals/M3.md`
- **Fold (POST /api/parts/{id}/fold, folded_into)** (4 connections) — `docs/goals/G3.md`
- **web/src/lib/likeness.ts (five routes, newestFirst, justAdded)** (4 connections) — `docs/goals/G6.md`
- **part_share and part.shared_with_everyone** (2 connections) — `docs/goals/ACCOUNTS.md`
- **visible_to! predicate macro** (2 connections) — `docs/goals/ACCOUNTS.md`
- **two_libraries_never_see_each_other** (2 connections) — `docs/goals/G3.md`
- **ConfirmDelete dialog ('The file itself stays where it is on disk')** (2 connections) — `docs/goals/M3.md`
- **Invisible part is a 404, including blob reachability** (2 connections) — `docs/goals/ACCOUNTS.md`
- **Current profile = SHAPE_VERSION and no newer revision** (1 connections) — `docs/goals/G3.md`
- **PgJobs::record_seeded (seeder writes a history row)** (1 connections) — `docs/goals/M3.md`
- **Source blob ref_count left above true count** (1 connections) — `docs/goals/M3.md`

## Relationships

- [Accounts](Accounts.md) (3 shared connections)
- [G2](G2.md) (2 shared connections)
- [Phase 6](Phase_6.md) (2 shared connections)
- [Likeness Thresholds](Likeness_Thresholds.md) (1 shared connections)
- [Likeness UI Goals](Likeness_UI_Goals.md) (1 shared connections)

## Source Files

- `docs/goals/ACCOUNTS.md`
- `docs/goals/G3.md`
- `docs/goals/G6.md`
- `docs/goals/M3.md`

## Audit Trail

- EXTRACTED: 16 (76%)
- INFERRED: 5 (24%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*