# Architecture

## Distribution model

**One codebase, two artifacts.** All of them are thin shells over `lapidary-api`,
which builds an axum `Router`. Never fork.

| Artifact | What it is | Ships when |
|---|---|---|
| **Container stack** | `app` and `db` via Compose Spec | Phase 1 (primary) |
| **Installer** | The app for one machine, without containers | later; its database is decided then |

Podman is the **recommended** runtime and leads all documentation; Docker is supported.
This is deliberate: Docker Desktop requires a paid subscription above 250 employees or
$10M revenue, and government entities are excluded from the free tier at any size. Our
industrial and defence buyers are exactly those cases.

## Deployment topology

```
          ┌────────────────────────────────────────────────────┐
          │  app   (lapidary-server, host network, :3000)      │
          │  the browser app, /api, the job loop and the       │
          │  hourly sweep, in one process                      │
          └──────────┬──────────────────────────┬──────────────┘
                     │ 127.0.0.1 only           │ mounts, read-write
          ┌──────────▼─────────┐     ┌──────────▼──────────────────┐
          │  db (postgres:18)  │     │ the models folder, the      │
          │  named volume      │     │ store, upload staging       │
          └────────────────────┘     └─────────────────────────────┘
```

**One process, two containers** (S1, 2026-10-16; `deploy/compose.yaml`). `app` runs with
host networking and owns its port (A5): 3000, or the first free port after it, moved live
from Settings (`bin/lapidary-server/src/ports.rs`). `db` is published on the host's loopback
only, so nothing off the machine reaches it. Until S1 this diagram had three containers —
`api`, `worker ×N` and a Caddy `web` in front — split so the `api` image never linked the
OCCT kernel; the kernel is gone and a mesh ingests in about 200 ms. The remote workers it also
drew, leasing jobs over HTTP and registered in Settings → Compute, were never built; they are
Phase 8 in `docs/ROADMAP.md`.

**Single origin, by construction.** The one process serves the browser app and `/api` on the
same port (`bin/lapidary-server/src/web.rs`): no CORS, no cookie-domain problems, no preflight
per request. There is no separate `/events` path: both streams live under `/api` — the
app-wide one at `/api/events` and the per-batch one at
`/api/libraries/{library}/jobs/{batch}/events` — so a proxy put in front needs one rule.

**SSE through a proxy needs `proxy_buffering off`** (nginx) or the Caddy equivalent,
plus `X-Accel-Buffering: no` on the response. No proxy ships since S1, but one an operator
puts in front (for https, say) buffers by default, holds progress events until the buffer
fills, and ingest appears frozen. This is the single most common "works in dev, breaks in
prod" bug in this stack. Both streams send that header and `Cache-Control: no-cache`, from
`no_buffering()` in `crates/lapidary-api/src/events.rs`. The server's own gzip (A34) is chosen
by content type — JSON, HTML, CSS and JavaScript, and nothing else (`textual` in `web.rs`) —
so an event stream is never compressed and never held back to fill a block. *(This paragraph
used to leave `deploy/web/Caddyfile`'s `encode gzip zstd` unmeasured; the Caddyfile went with
S1.)*

**Version skew:** one image carries the API and the browser app together, the app built by
`deploy/Containerfile`'s `web` stage, so the two always come from the same commit. What is
left is a tab opened before an upgrade, still running the old bundle against the new API.
**Planned, not built:** an `/api/version` route returning the build SHA, compared against a
value baked into the bundle, with a banner on mismatch. Today the server has
`/api/healthz` (database reachable, its major version) and no version route.

### Deployment modes

- **A. Server-managed** — IT runs the stack on one Linux host, users connect over the
  network. No container runtime on workstations. This is the enterprise shape and it is
  what sidesteps Docker Desktop licensing entirely.
- **B. Local** — `./install.sh` at the repository root (A8) writes `deploy/.env` the first
  time with a random database password, builds and starts the stack with Podman or Docker,
  waits for the app to log its address, and prints it with the setup code. Run again, it
  rebuilds and restarts and keeps `deploy/.env`. It replaced the desktop agent's
  `lapidary up`, which went with S4.
- **C. Air-gapped** — **planned, Phase 8:** `podman load` from an exported image bundle,
  Quadlet units for systemd, offline Ed25519 licence file. None of the three exists yet;
  `deploy/` holds no Quadlet unit and nothing reads a licence.

## Crate graph

Feature isolation enforced by the Cargo dependency graph and a CI check, not by network
boundaries. Modular monolith.

```
crates/
├── lapidary-core/        L0  domain types, errors, ts-rs exports. Depends on nothing.
├── lapidary-db/          L1  sqlx, migrations, repository traits. ALL SQL lives here.
├── lapidary-storage/     L1  the three roots (the models folder, the inbox — the same
│                                     folder since A2 — and the store's CAS). LibraryReader
│                                     reads a model and cannot write; InboxWriter writes
│                                     only new files; move_to_removed moves a removed
│                                     model's file into `_removed/`, never an unlink (A2)
├── lapidary-cad/         L2  mesh parsers (stl, obj, 3mf), measurement, the two export writers
├── lapidary-jobs/        L2  Postgres queue, leases (not heartbeated yet), the worker loop
├── lapidary-targets/     L2  Target trait, format negotiation, export bundles
├── lapidary-sites/       L2  model-site clients (Printables, Thingiverse, MyMiniFactory)
│                                     for link import and Fetch details, and `fetch::Net`,
│                                     the outbound client that refuses private addresses
├── lapidary-api/         L3          axum Router: every route the browser calls — the
│                                     open path, uploads, downloads, accounts, sharing,
│                                     settings, and the scan trigger (scan.rs, which
│                                     enqueues a job and walks nothing). Depends on the
│                                     L2 crates it uses — never lapidary-cad. It names
│                                     InboxWriter only in upload.rs and move_to_removed
│                                     only in retire.rs; `cargo xtask check-deploy`
│                                     enforces both. A LIBRARY.
└── lapidary-ingest/      L3          the job handler: the scan walk, each file's parse
│                                     and figures, the slicer exports, packs, link and
│                                     bundle imports, the seeded examples, and the 30-day
│                                     sweep. The one crate allowed to depend on
│                                     lapidary-cad — see its module doc for why this is a
│                                     separate crate from lapidary-api rather than a role
│                                     check inside it. It reads each model where it is,
│                                     and writes only under Lapidary's own folders there
│                                     (InboxWriter) and into the store. It is also where a STEP
│                                     or IGES file is refused by name, since
│                                     `is_model_file` still admits one so that a scan
│                                     reports it rather than skipping it in silence. Its
│                                     own `router` (one scan route) is mounted by its
│                                     tests and by nothing else. A LIBRARY.
bin/
└── lapidary-server/          the one process in `app`: the API, the job loop, the sweep and the browser app
xtask/                        check-layers, check-deploy, check-strings, the verify gate
web/                          React SPA
deploy/                       Containerfile, compose.yaml, entrypoint.sh, .env.example
install.sh                    one command to write deploy/.env, build and start (A8)
```

**Layering rule, CI-enforced** (`cargo xtask check-layers`): L0 depends on no workspace
crate, L1 only on L0, and L2 crates on L0 and L1 and never on each other or on L3. L3 may
depend on anything below it. No library crate may depend on `bin/lapidary-server` or
`xtask`. If two L2 crates need to share something, it moves to `lapidary-core`. This is
what keeps the monolith from congealing. `lapidary-api -> lapidary-cad` is forbidden by
name, and every workspace member must carry `publish = false`; both are named-pair and
per-crate checks in `FORBIDDEN_PAIRS` and `check_publish` (`xtask/src/layers.rs`) rather
than restated here. *(Until S2, 2026-10-16, a wrapper tier, `Enterprise`, sat above L3 for a
placeholder `lapidary-enterprise` crate, and L3 was forbidden from depending on it so the
free application could never need it. S2 removed that placeholder with `lapidary-index` and
`lapidary-build`, and the tier with them.)*

**Why ingest is its own crate, not a role inside `lapidary-api`.** An earlier pass put the
scan handler in `lapidary-api` behind a runtime `Role::Worker` check, reasoning that the
open path never *mounting* the route was enough. It was not: the `api` and `worker`
container images were also split at build time by `deploy/Containerfile`'s
`SERVER_FEATURES` arg, specifically so the `api` image never *linked* the parsers — and
`lapidary-api` depending on `lapidary-cad` at all, even for a route `Role::Api` never
mounted, made the `api` image link it regardless. `cargo tree -p lapidary-server -e
normal | grep lapidary-cad` is what caught it. **Since S1 (2026-10-16) there is one image
and one process**: `bin/lapidary-server` links `lapidary-cad`, `lapidary-ingest` and
`lapidary-jobs` unconditionally, and `SERVER_FEATURES`, the `worker` Cargo feature and
`LAPIDARY_ROLE` are gone — an old `LAPIDARY_ROLE` is refused by name at start. The crate
boundary stays for the reason that outlived the image split: `FORBIDDEN_PAIRS` forbids
`lapidary-api -> lapidary-cad` unconditionally, so nothing on the open path can reach a
parser, while the code that reads model files sits in a crate that may depend on it freely.
*(H2, 2026-12-28, removed what was left: `Role` and its `router(state, role)` argument, and
`lapidary-ingest`'s own unscoped router and scan handler, which nothing mounted. A scan is started
only by `lapidary-api`'s route, which checks the person and enqueues the job.)*

## No kernel at all (owner, 2026-10-03)

**There is no CAD kernel, no `Kernel` trait and no sidecar.** This section used to print
the trait's signature, a seven-field `KernelOutput`, `OcctKernel` and `occt-bridge
convert`; `docs/ROADMAP.md` § "The pivot" carries the shas where each of them left. What
replaced all of it is two free functions in `lapidary-cad`:

```rust
pub fn parse(bytes: &[u8], format: &str) -> Result<Mesh, CadError>;
pub fn measure(mesh: &Mesh) -> (MeshMeasurements, Option<[f64; 3]>);
```

Bytes, not a path, for the reason that always held: ingest has already hashed them, and
anything that re-opened the path could read something different from what was recorded.
`lapidary-ingest`'s handler calls the two in order and writes the figures; it produces no
derivative at all. A parser's verdict on immutable bytes is always `Permanent` — there is
nothing left that could be a timeout, a crash or an unavailable process, so `CadError` is
four variants and `classify_cad` has no `Transient` arm.

**A STEP or IGES file is refused by name**, in `lapidary_core::cad_refusal`, from three
paths with one sentence: a scan's per-file job (which also takes a STEP file unpacked from
an uploaded archive), and an upload's probe and commit. The desktop agent's manifest was a
fourth until S4 removed the agent. It is never skipped in silence, which is why
`CAD_FORMATS` is still chained into `is_model_file`.

**`derivative.kernel_version` is now a cache key for the two export writers**, and it is
frozen at `mesh {format}-1+glb-3+cpu-1` with the dead `glb-3` and `cpu-1` tokens inlined
(R5). The column's contract is "the bytes this build would write could differ", nothing in
the pivot changed `write_stl` or `write_3mf` by a byte, and
`PgJobs::enqueue_stale_derivatives` compares the string against every stored export row —
so bumping it would queue a byte-identical rebuild of every export in the corpus at the
next worker start. The reason is in the function's own doc; read it before touching it.

## Tech stack

### Backend — Rust

| Concern | Choice | Note |
|---|---|---|
| HTTP | `axum` (as a library), `tower-http`, `hyper` | Router built by `lapidary-api` |
| Async | `tokio` | |
| DB | `sqlx` + **PostgreSQL 18.6** | official `postgres:18` image; no SQLite |
| Object storage | the local filesystem | `lapidary-storage` reads and writes plain files. `object_store` (for S3 or R2) was declared and never imported; it was removed on 2026-12-02 with the two unmaintained crates it carried (`chrono`, `humantime`). S3 or R2 brings it back as part of that goal |
| Hashing | **BLAKE3** | not SHA-256; ingest is hash-bound |
| Compression | `zstd`, decode only | reads source files a pre-M4 install stored compressed; nothing compresses now, and the dictionaries are retired (`docs/DATA.md` §1.2) |
| TS types | **`ts-rs`** | one source of truth. **No gRPC** — see below |
| Streaming | SSE (`axum::response::sse`) | identical in every distribution |
| Jobs | Postgres `FOR UPDATE SKIP LOCKED` + `LISTEN/NOTIFY` | no Redis, no broker |
| Archives | `zip`, `sevenz-rust2` | reading only: a 3MF, a bundle being imported, and a `.zip` or `.7z` pack or upload. A `.rar` is never opened: the only RAR reader is not free software. A bundle is written by a hand-rolled STORE writer in `lapidary-targets` (`docs/DATA.md` §5.3); `async-zip` was planned for it and is not in the tree |
| Graphs | none yet | `petgraph` is the planned choice for the Phase 7 build graph's cycle detection, and is not a dependency |
| Config | `figment` | `LAPIDARY_*` env prefix |
| Errors | `thiserror` / `anyhow` | |
| Tracing | `tracing` | |
| IDs | uuid v7 | time-ordered |

### Frontend

| Concern | Choice |
|---|---|
| Framework | React + Vite + TypeScript. **No meta-framework** |
| Routing | TanStack Router — typed search params carry filter state |
| Data | TanStack Query |
| Styling | Tailwind v4 (`@tailwindcss/vite`, CSS-first) |
| Components | Hand-written, in `web/src/components/`; no component library. shadcn/ui (new-york, copy-in source) was the plan, and no copy of it is in the tree |
| 3D | three.js, loading the part's **original** mesh on a **view** press — `STLLoader`, `OBJLoader`, `ThreeMFLoader` (`web/src/components/mesh.ts`). No glTF, no meshopt: nothing produces either |
| Grid | Hand-rolled row window (A30, `useRowWindow` in `web/src/components/Grid.tsx`): one measured row, the rows in view plus a margin drawn, the rest stood in as padding. No virtualisation library; `@tanstack/react-virtual` was the plan and is not installed |
| Node editor | None yet. `@xyflow/react` (React Flow) is the planned choice for the Phase 7 build-graph board, and is not installed |
| Layout | Hand-rolled, on a 12-column CSS grid (`web/src/components/dashboard/layout.ts`, pure and unit-tested). Not `react-grid-layout`: its CSS transitions fight the motion rules, and the keyboard move/resize WCAG needs is code we would write anyway (G5, 2026-09-27) |
| Motion | CSS transitions for everything a single element does; **anime.js (pinned)** for sequences, staggers and SVG drawing, imported by `web/src/lib/motion.ts` and nowhere else; and **`motion`** (motion.dev, MIT, pinned exactly) for presence and layout, imported by `web/src/lib/motion-react.tsx` and `web/src/lib/motion-features.ts` and nowhere else. `motion` is a deliberate addition (owner, 2026-10-18): anime.js cannot see React's tree, so it cannot animate something leaving it or changing place in it. It is bundled by Vite, so an air-gapped install needs no CDN, and it replaces nothing. Its paid Motion+ components are not used. `CLAUDE.md` § Style and `DESIGN.md` § Motion hold the durations, the curve and the reduced-motion rule |

### Why not gRPC

Considered and rejected for the browser path.

- `ts-rs` already gives typed contracts from one source of truth. `.proto` would be a
  third schema alongside SQL and Rust.
- Blobs must stay on plain HTTP for range requests and `Cache-Control: immutable`, so
  we would run both protocols anyway.
- `protoc` becomes a build dependency for every contributor.
- proto3 field presence blurs "volume is 0.0" and "volume was never computed", which are
  genuinely different states here.
- Tonic is in the CNCF gRPC project and not accepting significant new features.

**Revisit only** when building the second native plugin (Rhino `.rhp`, Blender addon),
and then mount it on a separate port alongside axum. Add `utoipa` → OpenAPI first if a
public API contract is needed — it generates C#/Python clients without protoc.

## Supply chain

There is no official embedded PostgreSQL, which is why we abandoned that path. Container
mode uses the official `postgres:18` Docker Official Image and the problem disappears.

Policy. **Enforced on every push and pull request** (`.github/workflows/ci.yml`):

- `cargo-deny` with a **`[sources]` allow-list**, not just advisories and licences.
  Without it a transitive dependency can silently come from an arbitrary git URL.
  `deny.toml` denies unknown registries and git sources and allows crates.io alone.
- The npm lockfile committed: the web job runs `npm ci`, which fails when
  `package-lock.json` is out of step with `package.json`.

**Checked only at release, or done by hand:**

- `Cargo.lock` committed. `deploy/Containerfile` builds with `cargo build --locked`, so an
  out-of-step lockfile fails the image build — but `containers.yml` runs only on a `v*` tag
  or by hand, and the per-PR jobs build without `--locked`.
- GitHub Actions pinned to commit SHAs, not tags. Tags are mutable and this is actively
  exploited. Every `uses:` in both workflows is a SHA today; nothing fails if one is not.
- Base images pinned by digest in `deploy/Containerfile` and `deploy/compose.yaml`.

**Planned, not built:**

- `cargo vendor` for release builds — a regulated customer will ask whether you can build
  without internet access. The answer must be demonstrably yes.
- SBOM generated per release: CycloneDX for the crate graph, `syft` for images.
- Sign everything: cosign for images, and Authenticode + Apple notarization once the
  Tauri app ships.

**No bundled C++ in the tree.** OCCT was built from source in our own CI and `meshopt`'s
build script compiled bundled C++; both left with the pivot. **C is still compiled**, and
this used to say it was not: `ring` (rustls's cryptography, C and assembly), `zstd-sys`
(bundled libzstd, which only reads pre-M4 store files now) and `blake3`'s x86 SIMD
assembly, each built through `cc`. A new dependency that compiles native code is a
supply-chain decision, not a convenience.

## Licensing — decided: AGPL-3.0-only

The plan was AGPL-3.0-only app plus a proprietary `lapidary-enterprise`. **These
conflict.** A proprietary crate linking AGPL crates must itself be AGPL, and DCO-signed
community contributions cannot be relicensed by us.

Two coherent options were considered:

1. **Everything AGPL, sell the licence contractually.** The Ed25519 file gates fleet size
   and support entitlement as a contractual and support boundary, not technical DRM.
   AGPL already blocks a competitor from hosting without publishing changes. No CLA
   fight, no relicensing problem. **Recommended, and decided.**
2. CLA instead of DCO, keeping copyright assignment so `lapidary-enterprise` could stay
   proprietary — considered and rejected for the goodwill and contributor friction it
   would cost.

Option 1 stands: the entire workspace is AGPL-3.0-only, and so is any enterprise crate
added to it later. None exists today — the `lapidary-enterprise` placeholder went in S2
(2026-10-16), and Phase 8 in `docs/ROADMAP.md` is where enterprise work would start.
Contributions are taken under the DCO.
