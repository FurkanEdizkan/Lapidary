# Architecture (2)

> 56 nodes

## Key Concepts

- **Crate Graph (Modular Monolith, L0-L3)** (16 connections) — `docs/ARCHITECTURE.md`
- **No CAD Kernel: parse() And measure() (2026-10-03)** (11 connections) — `docs/ARCHITECTURE.md`
- **FORBIDDEN_PAIRS And check_publish (xtask/src/layers.rs)** (8 connections) — `docs/ARCHITECTURE.md`
- **CI-Enforced Layering Rule** (8 connections) — `docs/ARCHITECTURE.md`
- **lapidary-api Crate (L3 Router Library)** (7 connections) — `docs/ARCHITECTURE.md`
- **lapidary-cad Crate (Mesh Parsers, Export Writers)** (7 connections) — `docs/ARCHITECTURE.md`
- **lapidary-ingest Crate (Worker-Only Scan Route)** (5 connections) — `docs/ARCHITECTURE.md`
- **AGPL-3.0-only For The Whole Workspace** (5 connections) — `docs/ARCHITECTURE.md`
- **derivative.kernel_version Frozen Cache Key** (5 connections) — `docs/ARCHITECTURE.md`
- **kernel_version frozen at mesh {format}-1+glb-3+cpu-1** (5 connections) — `docs/goals/R5.md`
- **lapidary_core::cad_refusal (STEP/IGES Refusal)** (4 connections) — `docs/ARCHITECTURE.md`
- **lapidary-enterprise Crate (Wrapper Tier)** (4 connections) — `docs/ARCHITECTURE.md`
- **ARCHITECTURE.md section 'No kernel at all'** (4 connections) — `docs/goals/R6.md`
- **Phase 8 — Enterprise And Fleet** (4 connections) — `docs/ROADMAP.md`
- **The Application Is Free And Complete** (4 connections) — `CLAUDE.md`
- **lapidary-api Is A Library That Builds A Router** (4 connections) — `CLAUDE.md`
- **No SQL Outside lapidary-db** (4 connections) — `CLAUDE.md`
- **Pin Everything** (4 connections) — `CLAUDE.md`
- **Supply Chain Policy (cargo-deny Sources, SBOM, cosign, vendor)** (4 connections) — `docs/ARCHITECTURE.md`
- **Why Not gRPC** (4 connections) — `docs/ARCHITECTURE.md`
- **Kernel trait deleted; handler calls parse then measure** (4 connections) — `docs/goals/R5.md`
- **lapidary-core Crate (L0)** (3 connections) — `docs/ARCHITECTURE.md`
- **lapidary-jobs Crate (Queue, Leases, SSE Progress)** (3 connections) — `docs/ARCHITECTURE.md`
- **lapidary-storage Crate (Three Roots, LibraryReader)** (3 connections) — `docs/ARCHITECTURE.md`
- **Postgres Job Queue (SKIP LOCKED + LISTEN/NOTIFY)** (3 connections) — `docs/ARCHITECTURE.md`
- *... and 31 more nodes in this community*

## Relationships

- [Architecture](Architecture.md) (27 shared connections)
- [Roadmap](Roadmap.md) (7 shared connections)
- [Pivot And Protocol Goals](Pivot_And_Protocol_Goals.md) (6 shared connections)
- [Product And Working Rules](Product_And_Working_Rules.md) (6 shared connections)
- [Data](Data.md) (3 shared connections)
- [Design](Design.md) (3 shared connections)
- [Feature List Doc](Feature_List_Doc.md) (2 shared connections)
- [Phase 6](Phase_6.md) (2 shared connections)
- [CI Workflow](CI_Workflow.md) (2 shared connections)

## Source Files

- `CLAUDE.md`
- `CONTRIBUTING.md`
- `PRODUCT.md`
- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/FEATURES.md`
- `docs/README.md`
- `docs/ROADMAP.md`
- `docs/goals/R5.md`
- `docs/goals/R6.md`
- `docs/goals/S2.md`
- `docs/prototype-notes.md`
- `docs/superpowers/plans/2026-09-01-phase-0a-followups.md`
- `docs/superpowers/plans/2026-09-01-phase-0a-foundation.md`
- `docs/superpowers/plans/2026-09-02-phase-1-slice-1-HANDOFF.md`

## Audit Trail

- EXTRACTED: 90 (70%)
- INFERRED: 38 (30%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*