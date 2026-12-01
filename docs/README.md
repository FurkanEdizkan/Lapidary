# Documentation map

| Doc | Contains | Read before |
|---|---|---|
| [`../CLAUDE.md`](../CLAUDE.md) | Non-negotiable product and technical rules, style | Always loaded |
| [`../README.md`](../README.md) | What Lapidary is, its status, and how to run the stack — including why the API and the job worker are one process, and what is left of the old split | Running it for the first time |
| [`../PRODUCT.md`](../PRODUCT.md) | Who the product is for, what it promises, and the WCAG 2.2 AA commitment | Any user-facing decision, and before trading accessibility for anything |
| [`../DESIGN.md`](../DESIGN.md) | The visual system: palette with measured contrast, type, radii, components, named rules. The live tokens are `web/src/styles.css`; this is why they are what they are | Any change to how the web app looks |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Checkout setup, the commit-message rules, the verification bar, what a PR needs. Not yet open to outside contributions | Your first commit |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Crate graph and layering, deployment topology, full tech stack, supply chain policy, licensing | Any structural work, new crate, dependency, or deployment change |
| [`DATA.md`](DATA.md) | Blob CAS, compression and tiering, deletion semantics, fast-open path, metadata extraction, schema, search, source links, upload/download, versioning | Anything touching storage, the database, ingest, search, or the round-trip |
| [`FEATURES.md`](FEATURES.md) | Complete feature list by area with phase tags and explicit non-goals; detailed build-graph spec | Scoping any feature, or checking whether something is deliberately excluded |
| [`ROADMAP.md`](ROADMAP.md) | Ten phases with hard exit criteria, commercial model, open items | Planning work order, or deciding whether something is in scope yet |
| [`prototype-notes.md`](prototype-notes.md) | What the deleted Node prototype established: domain shape, search payload, LOD approach | Designing `lapidary-core` types or search. Its LOD half is history: there is no ladder since 2026-10-03. Search lives in `lapidary-db` and migrations `0016`/`0020` today |
| [`goals/`](goals) | The work in flight: [`PROTOCOL.md`](goals/PROTOCOL.md) (how several sessions work at once), [`BOARD.md`](goals/BOARD.md) (who holds which goal), and one file per goal | **Before starting any work** — then the goal you claimed |
| [`superpowers/specs/`](superpowers/specs) | Per-slice design specs: the decisions, data flow, schema and testing plan for one slice | Working on a slice — the spec for it is the closest thing to a contract for what it does |
| [`superpowers/plans/`](superpowers/plans) | The execution plans those specs were built from, and historical handoffs | Tracing why something was built the way it was; not a description of the current system |

The docs above describe the system. `superpowers/` describes particular pieces of work
on it, so a spec is authoritative for its own slice and silent about everything else,
and a plan is a record of intent at a moment rather than of what shipped. Where a spec
and the code disagree, one of them is a defect — say which, in the spec.

## Working on a new machine

```sh
cargo xtask setup
```

Idempotent, and the one thing to run after cloning. It installs the commit-message hook,
reconciles the plugins below, and materializes this project's skills into `.agents/skills/`.
Every run reports what was already correct, so "already fine" is distinguishable from
"did not look".

`.claude/settings.json` is committed and declares the plugins this repo's workflow
assumes, plus the marketplaces they come from, and the impeccable design hooks (which do
nothing in a checkout without the impeccable engine; `.codex/hooks.json` carries the same two). Open the repo on a new machine and Claude
Code registers those marketplaces and enables the plugins; `/plugin` shows their state and
`/plugin update` refreshes them.

| Plugin | Why the repo needs it |
|---|---|
| `superpowers@claude-plugins-official` | The slice plans name `superpowers:subagent-driven-development` as a required sub-skill, and the handoffs call its `scripts/` to regenerate a task ledger |
| `my-skills@furkan-skills` | `conventional-branches`, `conventional-commits`, `modular-services` — this repo's commit and branch conventions |
| `rust-analyzer-lsp@claude-plugins-official` | A Rust workspace of nine library crates, `bin/lapidary-server` and `xtask` |
| `ponytail@ponytail` | Bias toward the smaller solution |

Skills are **declared, not vendored**. The three in `my-skills` used to be copied into
`.claude/skills/`, which forked them from `FurkanEdizkan/My-Skills` — edit one and the
other silently stops matching, on every machine independently. Editing them upstream and
running `/plugin update` is the supported path; a copy in this repo would shadow it.

`.claude/settings.local.json` is for per-machine overrides and is gitignored, so nothing
you put there travels. To turn one of the above off on a single machine, set it to `false`
there — local settings win over project settings.

### Agents other than Claude Code

`AGENTS.md` carries the same rules as `CLAUDE.md` under the filename other tools read. It
is generated by `cargo xtask export-agents-md` and gated in CI, the same way
`web/src/bindings` is — edit `CLAUDE.md`, never `AGENTS.md`.

`.agents/skills/` holds the project's skills for tools that cannot install a Claude Code
plugin. `cargo xtask setup` clones them from the declared marketplaces with plain git, and
the directory is gitignored: it is a materialized cache of another repository, not a copy
this one owns. Committing it would fork the skills, which is what moving them out of
`.claude/skills/` was meant to stop.

## Fast answers

- **Which database?** PostgreSQL 18.6, official `postgres:18` image. No SQLite, no
  embedded Postgres, no Mongo.
- **Which container runtime?** Podman leads the docs, Docker is supported. Compose Spec
  syntax, `Containerfile` naming, `:Z` labels, Quadlet for systemd.
- **REST or gRPC?** REST + `ts-rs` + SSE. gRPC was evaluated and rejected —
  `ARCHITECTURE.md` has the reasoning.
- **Where does the CAD kernel run?** Nowhere — there is none (owner, 2026-10-03). The
  worker parses `stl`, `obj` and `3mf` with `lapidary-cad`'s own parsers and refuses a STEP
  or IGES file by name. `ARCHITECTURE.md` § "No kernel at all" has what left and why.
- **Can I add a dependency?** Check `cargo-deny`'s `[sources]` allow-list, and prefer the
  boring multi-maintainer option.
- **Is this feature planned?** `FEATURES.md`. Items marked `[—]` are deliberate
  non-goals, not oversights.

## Things that look like bugs but are decisions

- Generated columns are explicitly `STORED` — PG 18 defaults to virtual, and virtual
  columns cannot be indexed.
- `blob.last_accessed_at` is updated in batches every 5 minutes, not per read.
- Bundle ZIPs use STORE, not DEFLATE.
- A part's picture under 64 KB lives in Postgres as `bytea` on its `part_image` row,
  deliberately — there is no `images/` directory in the store, and no config file in it
  either. `derivative.thumb_bytes` was the same trick for rendered thumbnails and the column
  survives with no writer; `DATA.md` §1.5 says why dropping it costs more than it returns.
- The derivative cache is `<storage-root>/blobs/`, a sibling of `libraries/`, not
  `cache/blobs/` as the slice spec drew it. This is the one entry in this list that is a
  gap rather than a decision: `DATA.md` §1.1 says what the name costs and why renaming it
  is a follow-up.
- `recount` and `reap` count `file` and `derivative` and **not** `part_image`, so a
  gallery blob is never quarantined and never reaped. Latent, checked rather than assumed,
  and the first route that removes a picture lands in it (`DATA.md` §1.6).
- `derivative` holds only `export_stl` and `export_3mf`, and `0055`'s predicate says
  `kind NOT IN (those two)` rather than naming the seven kinds it deleted — so a kind nobody
  thought to list is settled too.
- A card shows no picture for many parts, because nothing renders one. That is the product,
  not a missing feature: a picture is one a person added, the thumbnail inside a 3MF (read at
  ingest, F1), the view somebody kept from the 3D viewer, or one a link import brought.
- There is no file watcher: the scan button walks the mounted folder. The desktop agent that watched a
  folder went with S4 (inotify does not propagate through Docker Desktop bind mounts on macOS or
  Windows, which is why it was never in a container).
