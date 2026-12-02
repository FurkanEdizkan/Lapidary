# 2026 09 02 Phase 1 Slice 1 Ingest Design

> 18 nodes

## Key Concepts

- **DerivativeStore** (6 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **GET /api/blob/{blake3}** (6 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-3-lod-design.md`
- **Ingest Stores L0 Only** (6 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **library table** (4 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **blob.last_accessed_at** (4 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **PartSummary.tessellation_l0** (4 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6b-design.md`
- **LibraryMode (Hobby | Controlled)** (3 connections) — `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- **library.auto_thumbnail** (3 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **A User Image Is Bounded Inline WebP, Not a Blob** (3 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **HEAD Warms last_accessed_at** (3 connections) — `docs/superpowers/specs/2026-09-05-phase-1-slice-5-browser-design.md`
- **More Than One Library** (2 connections) — `docs/superpowers/plans/2026-09-07-after-the-folder-tree-what-is-next.md`
- **Migration-Seeded Default Library** (2 connections) — `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- **Blob Reachability Check** (2 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-3-lod-design.md`
- **A Small Mesh Still Gets Three Rungs** (2 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-3-lod-design.md`
- **The Cold Compression Tier Is Deliberately Not Built** (2 connections) — `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- **The part_image Gallery Leaves Phase 1** (2 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6b-design.md`
- **The Eviction Wording Boundary** (2 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`
- **Migration-Seeded Example Part** (1 connections) — `docs/superpowers/specs/2026-09-06-phase-1-slice-6b-design.md`

## Relationships

- [Architecture](Architecture.md) (6 shared connections)
- [Foundation Layering Spec](Foundation_Layering_Spec.md) (3 shared connections)
- [Storage Lifecycle Specs](Storage_Lifecycle_Specs.md) (2 shared connections)
- [LOD And 3MF Specs](LOD_And_3MF_Specs.md) (2 shared connections)
- [Browser Slice Specs](Browser_Slice_Specs.md) (2 shared connections)
- [Hash-First Identity](Hash-First_Identity.md) (1 shared connections)
- [Jobs And Foundation Specs](Jobs_And_Foundation_Specs.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-09-07-after-the-folder-tree-what-is-next.md`
- `docs/superpowers/specs/2026-09-01-phase-0a-foundation-design.md`
- `docs/superpowers/specs/2026-09-02-phase-1-slice-1-ingest-design.md`
- `docs/superpowers/specs/2026-09-04-phase-1-slice-3-lod-design.md`
- `docs/superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md`
- `docs/superpowers/specs/2026-09-05-phase-1-slice-5-browser-design.md`
- `docs/superpowers/specs/2026-09-06-phase-1-slice-6b-design.md`
- `docs/superpowers/specs/2026-09-06-phase-1-slice-7-storage-lifecycle-design.md`

## Audit Trail

- EXTRACTED: 36 (97%)
- INFERRED: 1 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*