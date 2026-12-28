# The board

**Only the lead edits this file, on `main`.** Lanes claim a goal with `scripts/claim-goal.sh` (the branch is the
claim) and tell the lead; see [`PROTOCOL.md`](PROTOCOL.md). A goal may be claimed when every goal in its **Depends
on** is `merged`. At most two **Rust** goals are `claimed` at once.

Status: `open` → `claimed (lane n)` → `ready` → `merged <sha>`.

## Phase 6 and the loose ends (planned 2026-09-21)

| Id | Goal | Wave | Kind | Depends on | Owns | Migrations | Status | Branch |
|---|---|---|---|---|---|---|---|---|
| [B0](B0.md) | Several sessions at once | 0 | lead | — | `docs/goals/`, `scripts/`, `xtask/src/lane.rs`, `CLAUDE.md`, `.claude/settings.json` | — | merged `31f282c` | `chore/parallel-sessions` |
| [W0](W0.md) | Phase 6 contracts | 0 | lead, Rust | B0 | `lapidary-core/src/{shape,event,link}.rs`, `lapidary-db/src/shapes.rs`, `repo.rs` purge + `rows_by_id`, `lapidary-api/src/{likeness,dashboard}.rs` (types only), `strings.ts` blocks | 0047, 0048 | merged `322d382` | `feat/phase-6-contracts` |
| [G2](G2.md) | Shape profiles in the worker | 1 | Rust | W0 | `lapidary-cad/src/{shape,glb}.rs`, `JobPayload::ProfileShape`, `lapidary-ingest/src/shape.rs`, dispatch in `handler.rs`/`derive.rs`, `lapidary-db/src/shapes.rs` reads | — | merged `5fdd5af` | `feat/shape-profiles` |
| [G3](G3.md) | Likeness API | 1 | Rust | W0 | `lapidary-db/src/likeness.rs`, `lapidary-api/src/likeness.rs` handlers, `crates/lapidary-api/tests/likeness.rs` | — | merged `f18e0f0` | `feat/likeness-api` |
| [G6](G6.md) | Likeness UI | 1 | web | W0, G3 | `web/src/lib/likeness.ts`, `routes/duplicates.tsx`, `components/Likeness.tsx`, its mount in `PartDetail.tsx`, "folded into" on `removed.tsx`, the look-alike line in `index.tsx`, `likeness` strings block | — | merged `4479e1b` | `feat/likeness-ui` |
| [T1](T1.md) | The whole app, up and driven | 1 | tooling (Docker allowed) | B0 | `scripts/e2e/**` | — | merged `9818ad2` | `test/e2e-rig` |
| [L1](L1.md) | Sharing screens, seen and finished | 2 | web (+ one db read) | B0, T1 | `routes/sharing*.tsx`, `components/ShareDialog.tsx`, `sharing` strings block, `PgShares::requests` | — | merged `8602d52` | `fix/sharing-screens` |
| [G4](G4.md) | Dashboard resolve | 2 | Rust | W0, G3 | `lapidary-api/src/dashboard.rs` handler, the grid helper in `parts.rs`, `lapidary-db/src/dashboard.rs` | — | merged `36a0ad2` | `feat/dashboard-resolve` |
| [G1](G1.md) | App-wide event stream | 2 | Rust | W0 | `lapidary-db/src/events.rs`, `lapidary-api/src/events.rs`, the headers in `jobs.rs`, `bin/lapidary-server/src/main.rs`, `deploy/web/Caddyfile` if needed | 0049 | merged `8b9f94c` | `feat/events-stream` |
| [G5](G5.md) | Dashboard UI | 2 | web | W0 | `web/src/routes/dashboard.tsx`, `components/dashboard/*`, `lib/{dashboard,events}.ts`, the nav in `AppFrame.tsx`, `dashboard` strings block | — | merged `a20b3aa` | `feat/dashboard-ui` |
| [L2](L2.md) | Sharing protocol debt | 3 | Rust | B0, L1 | `lapidary-peer/src/{pull,sync,shares}.rs`, `lapidary-db/src/{mirror,pulls}.rs`, `bin/lapidary-server/tests/peer_*.rs`, the asks-first line on the shared folder's page | 0052 | merged `bac30be` | `fix/sharing-protocol-debt` |
| [L3](L3.md) | Mass and materials leftovers | 3 | Rust + web | B0, G2 | `lapidary-api/src/densities.rs`, the part page's mass section, `repo.rs` (wave 3 only), a re-derive path in `lapidary-ingest` | 0051 | merged `3866a62` | `fix/mass-and-materials` |
| [L4](L4.md) | A query that gave up stops running | 3 | Rust (small) | G4 | `lapidary-db/src/lib.rs`'s pool (`statement_timeout`, `lock_timeout`) | — | merged `fd5c7dd` | `fix/statement-timeouts` |
| [P3](P3.md) | Tags as places | 3 | web | W0 | `web/src/routes/tags*.tsx`, the tags read, `tags` strings block | — | merged `bd362e4` | `feat/tag-browse` |
| [P1](P1.md) | ~~Creator releases and packs~~ — rewritten 2026-12-01 as tar packs and link-import archives; its row is in "Local, safe, yours" below | 4 | Rust (ingest) | — | — | ~~0053~~ released, stays a gap | rewritten | — |
| [P2](P2.md) | Browse by creator | 4 | Rust + web | W0, P1 | — | — | superseded by C1, C2 (2026-12-01) | — |
| [P4](P4.md) | The explore landing | 5 | web | G3, G4, G5, P2, P3 | — | — | superseded by H5 (2026-12-01) | — |
| [R1](R1.md) | The card shows a picture; the viewer loads the original | 4 | web (+ one db read) | — | the page query's card picture, `Card.tsx`, `Viewer.tsx`, the engine half of the frontend | — | merged `c96a5a1` | `feat/picture-first` |
| [R2](R2.md) | OCCT out, STEP and IGES refused by name | 4 | Rust + deploy | — | `sidecar/`, `lapidary-cad/src/occt.rs`, `deploy/Containerfile`, `xtask/src/{verify,deploy}.rs`, `kernel_for` | — | merged `43e7932` | `chore/remove-occt` |
| [R3](R3.md) | Production stops, and similarity goes with it | 4 | Rust | R1, R2 | `DerivativeKind`, the four producers, `shapes.rs`/`likeness.rs` and their api | 0054 | merged `76eec33` | `chore/stop-rendering` |
| [R4](R4.md) | Purge the rendered derivatives | 5 | Rust + ops | R3 | migration 0055, `cache_kinds`, `Storage.tsx` | 0055 | merged `4b9f856` | `chore/purge-renders` |
| [R5](R5.md) | Trim `lapidary-cad` to parsers and measurement | 5 | Rust | R2, R3 | `lapidary-cad/src/*`, the `Kernel` trait, the worker-router gate | — | merged `270309a` | `refactor/mesh-facts-only` |
| [R6](R6.md) | The rig, and the documents | 5 | tooling + lead | R1, R2, R3 | `scripts/e2e/`, `CLAUDE.md`, `PRODUCT.md`, `FEATURES.md`, `DATA.md`, `ARCHITECTURE.md` | — | merged `06b0d01` | `docs/visual-library` |

**Wave 1 is closed** (2026-09-26): G3 `f18e0f0`, G6 `4479e1b`, G2 `5fdd5af`, T1 `9818ad2`, each gated on its merged
tree. Phase 6's second exit is met and measured through containers.

**Wave 2 is closed** (2026-09-27): G4 `36a0ad2`, G1 `8b9f94c`, L1 `8602d52`, G5 `a20b3aa`. **Both Phase 6 exits are
met**, measured on one stack built from `main` — see the ROADMAP.

**Wave 3 is closed** (2026-09-28): L2 `bac30be`, L3 `3866a62`, P3 `bd362e4`, L4 `fd5c7dd`.

**Wave 4 — the pivot** (owner, 2026-10-03). Lapidary becomes a **visual library**: you look through pictures
and search metadata, and the 3D view is something you ask for. The render pipeline, the CAD kernel, the
measurement and assembly machinery and shape similarity all come out — about 10,000 lines and 250 tests. The
plan and the owner's decisions are in the goal files R1–R6; `docs/ROADMAP.md` carries the ledger.

**The ordering trap, read it before claiming R3:** the viewer must stop needing rungs (R1) *before* rung
production stops (R3). A part with no rung is **silently un-viewable** — `Viewer.tsx`'s rung effect returns
early on a null hash, with no error and no spinner.

R1 lane 1 and R2 lane 2 are claimed and disjoint. R3 waits for both. **P1, P2 and P4 stay open**, and R6
re-scopes P1 (it loses its dependency on shape profiles) and P4 (it loses the near-duplicate line). **Only one stack may be up at a time** — the machine has about 4 GiB of RAM free and `/` is at 9.6 GB, so G1 and
L1 ask the lead before `scripts/e2e/stack.sh up`. Phase 6's **first** exit (12 widgets in one round trip) is the lead's
to measure through the rig once G4 and G5 are both merged. Read [`W0.md`](W0.md)'s Record before building
against the contracts — it says where they differ from W0's stage text.

Merge order the lead follows: B0 → W0 → **G3 → G2 → G6** (T1 whenever it is ready — it owns only new files) → G4 → G1
→ G5 → L1 → L2 → L3 → L4 → P3 → P1 → P2 → P4 → close (W3).

**W3, the close (lead, after L3):** both Phase 6 exits measured on the merged `main` through a compose stack on a lane
port block; the ROADMAP Phase 6 ledger; FEATURES rows for similarity and near-duplicates and §8 ("per browser until
auth"); DATA.md §3.8 (`part_shape`, `part_link`, the profile version rule); ARCHITECTURE's layout and events rows.

**Migration numbers:** 0047–0048 W0 · 0049 G1 · 0050 spare (lead) · 0051 L3 · 0052 L2 · 0053 unused (P1 takes the next free at claim) · 0054 R3 · 0055 R4. Nobody takes the next free
number. `0047` restated `job_outcome_known` to add `profiled`: a later migration that restates it again keeps
`profiled` and every value before it.

## Slimming, and the creator library (planned 2026-10-16)

The owner kept Lapidary over Manyfold and PrintStash and narrowed it to **hobbyist models and creator libraries**:
pictures, search, a link to the file, and import from a creator's page. Container first — the app and Postgres; the
installer is a later phase. The research and the decisions are in the plan these goals were cut from; the lead copies
them into `docs/ROADMAP.md` with the first merge.

| Id | Goal | Wave | Kind | Depends on | Owns | Migrations | Status | Branch |
|---|---|---|---|---|---|---|---|---|
| [S1](S1.md) | One process, two containers | 6 | Rust + deploy | — | `bin/lapidary-server/src/main.rs`, `deploy/`, `xtask/src/{deploy,layers}.rs`, `scripts/e2e/stack.sh` | — | merged `958024f` | `chore/one-process` |
| [S2](S2.md) | Empty crates and pgvector | 6 | Rust (small) | — | the three placeholder crates, `deploy/db/` | — | merged `89961ab` | `chore/drop-placeholders` |
| [S3](S3.md) | Peer sharing out | 6 | Rust + web | S1 | `lapidary-peer`, the sharing modules in db/api/web, `repo.rs` (wave 6) | 0056 | merged `188a830` | `chore/remove-sharing` |
| [S4](S4.md) | Governance, locks and the desktop agent out | 6 | Rust + web | S3 | `lapidary-vcs`, `bin/lapidary`, locks/states/approvals in db/api/web | 0057 | merged `c6534a0` | `chore/remove-governance` |
| [F1](F1.md) | Pictures without rendering | 7 | Rust + web | S4 | `lapidary-cad/src/tmf.rs` thumbnail read, `images.rs::normalize`'s new home, `Viewer.tsx` snapshot | 0058 | merged `4fc86b9` | `feat/embedded-thumbnails` |
| [F2](F2.md) | A stable file link | 7 | Rust + web | S4 | `download.rs`, the copy-link action | — | merged `04a6087` | `feat/stable-file-link` |
| [F3](F3.md) | Import from a creator link (Printables, Thingiverse, MyMiniFactory) | 7 | Rust + web | S1, S4 | `fetch.rs`'s new home, the link-import job and route, the paste-a-link field, the settings page for site keys, the triangle cap | 0059 | merged `9de07b8` | `feat/link-import` |

**P1** (creator packs) follows F3 and keeps its own row above; its G2 and L3 dependencies are both merged.
**P2 and P4** wait for the owner. *(2026-12-01: the owner rewrote P1 and replaced P2 and P4 — see "Local, safe,
yours" below.)* **S1 and S2 are disjoint** and may run at once; everything after is sequential
through `repo.rs` and `lib.rs`'s route list.

**Migration numbers:** 0056 S3 · 0057 S4 · 0058 F1 · 0059 F3. · 0067 A13 · 0068 A15.

## The MVP: a hobbyist library, dashboard and search first (planned 2026-10-17)

The owner's first look at the running install. The aim is an MVP whose main goal is **the dashboard and
efficient search** for a hobbyist models library. Decisions: files are read **in place** with an inbox for
uploads and imports; **delete removes from the library and never touches the file**, with no restore;
**PostgreSQL stays** for the MVP; a model's pictures are a **set**.

| Id | Goal | Wave | Kind | Depends on | Owns | Migrations | Status | Branch |
|---|---|---|---|---|---|---|---|---|
| [M1](M1.md) | What the owner saw first: stale card picture, overlapping part page, home link | 8 | web | — | `PartDetail.tsx` picture mutations and layout, `AppFrame.tsx` mark | — | merged `b421948` | `fix/first-look` |
| [M2](M2.md) | A user menu (Profile, Settings) and an MVP header | 8 | web + API | M1 | `AppFrame.tsx` places and menu, a profile route | 0060 | merged `ca87e42` | `feat/user-menu` |
| [M3](M3.md) | Delete is delete: no restore, purge or quarantine | 8 | Rust + web | M1 | `lifecycle.rs`, `removed.tsx`, `repo.rs` delete, the reaper's quarantine | 0061 | merged `fd6886a` | `chore/delete-is-final` |
| [M4](M4.md) | Your folders, read where they are, and an inbox | 9 | Rust + deploy | M3 | `lapidary-ingest` scan/handler, `lapidary-storage` source half, `download.rs`, `moves.rs`, compose mounts | 0062 | merged `8c8df96` | `feat/index-in-place` |
| [M5](M5.md) | A model's pictures, as a set | 9 | Rust + web | M1 | `link.rs` pictures, `Card.tsx` | — | merged `a0814f9` | `feat/picture-sets` |

**Migration numbers:** 0060 M2 · 0061 M3 · 0062 M4.

## Accounts — several people, one install

Owner, 2026-10-17: local accounts set up by a first-run wizard; every person starts with an empty library and sees
only their own models and the ones shared with them; one read-write storage location where removed files are moved
to `_removed/` and never deleted; the port is picked at first start and moved live from Settings. The approved plan
is [`ACCOUNTS.md`](ACCOUNTS.md).

| Id | Goal | Wave | Kind | Depends on | Owns | Migrations | Status | Branch |
|---|---|---|---|---|---|---|---|---|
| [A1](A1.md) | Accounts, sign-in and the setup wizard | 10 | Rust + web | M5 | see [ACCOUNTS.md](ACCOUNTS.md) | 0063 | merged `d1458e1` | `feat/accounts` |
| [A2](A2.md) | One storage location: browse, add, remove to `_removed/` | 10 | Rust + web + deploy | A1 | see [ACCOUNTS.md](ACCOUNTS.md) | 0064 | merged `13feff4` | `feat/one-storage` |
| [A3](A3.md) | Models per person | 11 | Rust + web | A2 | see [ACCOUNTS.md](ACCOUNTS.md) | 0065 | merged `e71a5ee` | `feat/models-per-person` |
| [A4](A4.md) | Sharing and the accounts admin | 11 | Rust + web | A3 | see [ACCOUNTS.md](ACCOUNTS.md) | 0066 | merged `ad97e81` | `feat/sharing-users` |
| [A5](A5.md) | The port, moved live, and skeleton pages | 10 | Rust + web + deploy | A1 | see [ACCOUNTS.md](ACCOUNTS.md) | — | merged `d23e3ca` | `feat/live-port` |
| [A6](A6.md) | The models folder, chosen in the wizard and Settings | 12 | Rust + web + deploy | A5 | see [A6.md](A6.md) | — | merged `20322ba` | `feat/models-folder-picker` |
| [A7](A7.md) | Lapidary runs as the person who installed it | 12 | deploy + Rust | A6 | see [A7.md](A7.md) | — | merged `201bfb9` | `feat/run-as-owner` |
| [A8](A8.md) | One-command install, and Lapidary's own files chosen in the wizard | 12 | deploy + Rust + web | A7 | see [A8.md](A8.md) | — | merged `d9436ac` | `feat/install-and-store` |
| [A9](A9.md) | A folder browser worth the name, and New folder | 12 | Rust + web | A8 | see [A9.md](A9.md) | — | merged `30aca80` | `feat/folder-browser` |
| [A10](A10.md) | Upload single files, and zip and 7z archives | 12 | Rust + web | A9 | see [A10.md](A10.md) | — | merged `419f300` | `feat/upload-archives` |
| [A11](A11.md) | The viewer reads models off the page's thread | 12 | web | A10 | see [A11.md](A11.md) | — | merged `222578c` | `feat/viewer-worker` |
| [A12](A12.md) | Grid, size, measure and axes in the 3D view | 12 | web | A11 | see [A12.md](A12.md) | — | merged `26b1632` | `feat/viewer-tools` |
| [A13](A13.md) | Packs: archives in the library, kept packed | 12 | Rust + web | A12 | see [A13.md](A13.md) | 0067 | merged `b5e01c7` | `feat/packs` |
| [A14](A14.md) | MyMiniFactory answers to its API key | 12 | Rust + web | A13 | see [A14.md](A14.md) | — | merged `ea073a3` | `fix/mmf-api-key` |
| [A15](A15.md) | A page's description and categories, pictures first, gallery order | 12 | Rust + web | A14 | see [A15.md](A15.md) | 0068 | merged `0c684d1` | `feat/picture-order` |
| [A16](A16.md) | The part page shows the whole picture | 13 | web | A15 | see [A16.md](A16.md) | — | merged `f96bcf8` | `fix/hero-whole-picture` |
| [A17](A17.md) | Redesign direction: audit, DESIGN.md, motion doctrine | 13 | docs | — | see [A17.md](A17.md) | — | merged `9c373c3` | `docs/redesign-direction` |
| [A18](A18.md) | Motion foundation: `motion` pinned beside anime.js | 13 | web | A17 | see [A18.md](A18.md) | — | merged `c544d6d` | `feat/motion-foundation` |
| [A19](A19.md) | Sign-in: split layout and the drawn lattice | 13 | web | A18 | see [A19.md](A19.md) | — | merged `13bb83d` | `feat/sign-in-lattice` |
| [A20](A20.md) | Setup: intro, stepper wizard, done moment | 13 | web | A19 | see [A20.md](A20.md) | — | merged `b8b37de` | `feat/setup-stepper` |
| [A21](A21.md) | App shell, grid cards, route enter | 13 | web | A18 | see [A21.md](A21.md) | — | merged `d17330b` | `feat/shell-and-cards` |
| [A22](A22.md) | Dialogs with presence | 13 | web | A18 | see [A22.md](A22.md) | — | merged `53f935b` | `feat/dialog-presence` |
| [A23](A23.md) | Part page: stage overlay and filmstrip | 13 | web | A16, A21 | see [A23.md](A23.md) | — | merged `f9813ee` | `feat/part-stage` |
| [A24](A24.md) | Dashboard, settings, people, profile, tags, shared | 13 | web | A21 | see [A24.md](A24.md) | — | merged `ffa5e36` | `feat/pages-pass` |
| [A25](A25.md) | Redesign finish pass: screenshots, reviews, budget | 13 | web + docs | all | see [A25.md](A25.md) | — | merged `eac0123` | `feat/redesign-finish` |
| [A26](A26.md) | The sign-in drawing keeps moving | 13 | web + docs | A25 | see [A26.md](A26.md) | — | merged `0a58dc1` | `feat/living-lattice` |
| [A27](A27.md) | The cut: the sign-in drawing becomes a gem | 13 | web + docs | A26 | see [A27.md](A27.md) | — | merged `a78e68b` | `feat/the-cut` |
| [A28](A28.md) | The library wall: sign-in shows the library's own pictures | 14 | api + db + web + docs | A27 | see [A28.md](A28.md) | 0069 | merged `bc1f7ad` | `feat/the-wall` |
| [A29](A29.md) | The empty frame: the diamond goes | 14 | web + docs | A28 | see [A29.md](A29.md) | — | merged `68af7c9` | `feat/the-empty-frame` |
| [A30](A30.md) | A grid that holds twenty thousand parts | 15 | api + web | A29 | see [A30.md](A30.md) | — | merged `2e82a8f` | `perf/windowed-grid` |
| [A31](A31.md) | A rescan reads only what changed | 15 | ingest + db | A30 | see [A31.md](A31.md) | — | merged `e0220ca` | `perf/rescan-unchanged` |
| [A32](A32.md) | Ingest within its memory, four at a time | 15 | ingest + deploy | A31 | see [A32.md](A32.md) | — | merged `609e202` | `perf/ingest-budget` |
| [A33](A33.md) | A rescan queues only what changed | 16 | ingest + db | A32 | see [A33.md](A33.md) | 0070 | merged `688de57` | `perf/scan-diff` |
| [A34](A34.md) | Counts that do not slow down with the library | 16 | db + api + web | A33 | see [A34.md](A34.md) | — | merged `8d5d51a` | `perf/counts` |
| [A35](A35.md) | Grid pages land equally fast at card 10,000 | 16 | web | A34 | see [A35.md](A35.md) | — | merged `d31a41f` | `perf/grid-pages` |
| [A36](A36.md) | Small fixes from the scale run | 16 | api + db + cad + deploy | A35 | see [A36.md](A36.md) | — | merged `2e42490` | `fix/scale-small` |
| [A37](A37.md) | Follow-ups from A33–A36 | 16 | web + docs | A36 | see [A37.md](A37.md) | — | merged `fbef537` | `fix/scale-followups` |
| [A38](A38.md) | Access and data safety | 17 | api + core + db + ingest | A37 | see [A38.md](A38.md) | — | merged `c5bbba4` | `fix/access-safety` |
| [A39](A39.md) | Ingest and count correctness | 17 | ingest + db + cad | A38 | see [A39.md](A39.md) | — | merged `efad46f` | `fix/ingest-counts` |
| [A40](A40.md) | Grid and quick look, made whole | 17 | web | A39 | see [A40.md](A40.md) | — | merged `228234a` | `fix/grid-look` |
| [A41](A41.md) | First-run setup, filled in and driven end to end | 18 | Rust + web | A40 | see [A41.md](A41.md) | — | merged `14681f8` | `feat/setup-whole` |
| [A42](A42.md) | Library page, made whole | 19 | web | A41 | see [A42.md](A42.md) | — | merged `acf37c6` | `fix/library-page` |
| [A43](A43.md) | Part, people, settings and session, made whole | 19 | web | A41 | see [A43.md](A43.md) | — | merged `f05db37` | `fix/pages-session` |
| [A45](A45.md) | Two leftovers from A42 | 19 | web | A42 | see [A45.md](A45.md) | — | merged `428ff84` | `fix/add-leftovers` |
| [A46](A46.md) | A45's review, answered | 19 | web | A45 | see [A46.md](A46.md) | — | merged `c14770e` | `fix/a45-review` |

**Migration numbers:** 0063 A1 · 0064 A2 · 0065 A3 · 0066 A4.

## Local, safe, yours (planned 2026-12-01)

Owner, 2026-12-01: "Our goal is to have a local deployable and configurable self-hosted asset management tool first;
we want local users and protection of our files first; goals can be updated accordingly." The same day's read of the
code and docs found a member landing on a library that is not theirs, four ways a file's bytes can still be lost,
no backup or restore, half the configuration invisible, no creator anywhere, and about forty stale statements in the
docs. Decided in the same planning round: every ingest fills a metadata set and creators are one unified, searchable
record (C1, C2 — replacing P2); the explore landing becomes the dashboard's default layout (H5 — replacing P4); P1 is
rewritten small (tar packs, link-import archives kept as packs).

Defaults the owner approved with the plan: creators are **per person**, like parts (A3); a missing creator is
**shown, never blocking**; a filesystem that can neither hard-link nor rename without replacing makes Lapidary
**refuse to write** rather than risk an overwrite; a restore takes a **safety backup first**; a downloaded pack caps
at **4 GiB**.

| Id | Goal | Wave | Kind | Depends on | Owns | Migrations | Status | Branch |
|---|---|---|---|---|---|---|---|---|
| [D1](D1.md) | Docs and board tell the truth | 19 | lead, docs | — | `docs/`, README, PRODUCT, CLAUDE.md, DESIGN.md, `.design-sync/`, false code comments | — | merged `8a7f0bb` | `docs/local-safe-yours` |
| [H1](H1.md) | A member lands in their own library | 20 | Rust (small) + web | — | `SessionUser.home_library`, `PgAccounts::home_library`, `web/src/lib/session.ts`, the `DEFAULT_LIBRARY_ID` fallbacks, the rig's `member` flow | — | merged `1781cbd` | `fix/member-home-library` |
| [H2](H2.md) | Files are never overwritten or lost | 20 | Rust | — | `lapidary-storage/src/lib.rs` placement, `InboxWriter`, `recount`/`reap` in `repo.rs`, the ingest router and `Role`, the parse budget, `Sites::download_to`, bundle open | — | merged `7803ade` | `fix/never-over-a-file` |
| [H3](H3.md) | Backup, restore and upgrade for a local install | 21 | deploy + Rust (small) | — | `install.sh` subcommands, `lapidary-server paths`, `stack.sh roundtrip`, README's backup section | — | merged `8062c45` | `feat/backup-restore` |
| [C1](C1.md) | Ingest metadata and the unified creator | 21 | Rust + web | H2 | `creator`, `creator_alias`, `part.creator_*`, the search expression, `PgCreators`, the ingest paths' creator, the part page's creator, `creator` strings block | 0071 | merged `4db5170` | `feat/creators` |
| [H4](H4.md) | Configuration you can see, and the deploy gate | 22 | Rust (small) + web + CI | H3 | `bin/lapidary-server/src/install.rs`, Settings › Server's install list, `deploy/` comments, `ci.yml`'s check step | — | merged `5f43e59` | `feat/install-settings` |
| [H5](H5.md) | A dashboard per person, with a default layout | 22 | Rust + web | H1 | `app_user.dashboard`, `/api/dashboard/layout`, the `random` and `categories` widgets, `defaultLayout`, `web/src/lib/dashboard.ts` storage | 0072 | merged `ae0ff83` | `feat/dashboard-per-person` |
| [C2](C2.md) | Browse by creator | 23 | Rust + web | C1, H5 | the creator filter and facet in `repo.rs`, `/api/creators`, `routes/creators*.tsx`, `creators` strings block, `FacetKind::Creator` | — | merged `bab8ba3` | `feat/creator-browse` |
| [P1](P1.md) | Tar packs, and link-import archives kept as packs | 23 | Rust | H2, after C1 | `core/src/part.rs` pack formats, `archive::contents` tar, `link.rs`'s archive path, the tar fixtures | — | merged `36049c8` | `feat/tar-packs` |

**Order:** D1 first (the lanes read the docs) → **H2 ∥ H1** → **C1 ∥ H3** → **H5 ∥ H4** → **C2 ∥ P1**. Each pair has
at most two Rust goals. `repo.rs` passes H2 → C1 → H5 → C2; `crates/lapidary-api/src/lib.rs`'s router H2 → C1 → C2;
`link.rs` H2 → C1 → P1; `bin/lapidary-server/src/main.rs` H2 → H3 → H4.

**Migration numbers:** 0071 C1 · 0072 H5. **0050 and 0053 stay gaps** — 0053 was reserved for the old P1 and never
written; filling it now would apply after 0070 on deployed databases and before 0054 on fresh ones. If H5 is ready
before C1 merges, the lead swaps the two numbers at merge.

**Done when (the wave):** a member signs in to their own library and their own dashboard; no test can make Lapidary
write over a file; a backup restores on a fresh stack with the same parts, pictures and downloads; an admin can see
how the install is configured; a part's creator is recorded at ingest, searchable and browsable; every archive in the
corpus is visible.

## Find it, filter it, tidy it (planned 2026-12-29)

Owner, 2026-12-29: "plan a wave from the search and grid backlog." Decided in the same round:
- **Several values per filter.** Several tags mean **all of them**; several formats, materials or creators mean **any
  of them**.
- **Tag spelling.** A new tag that differs only in capitals takes the **library's existing spelling**, and existing
  pairs are merged by hand. This replaces "kept as written, capitals included".
- **What search reaches.** It also reaches a model page's **title and description**, **custom-field text**, the
  **files inside a pack**, and **category names**.

Checked the same day on PG 18:
- `simple` does not split paths on `/`, `_` or `-`.
- A tsvector stops at 1 MiB.
- A pack's words repeated 200 times would outrank a part's name, so Q2 stores them once each, capped.

| Id | Goal | Wave | Kind | Depends on | Owns | Migrations | Status | Branch |
|---|---|---|---|---|---|---|---|---|
| [Q1](Q1.md) | The grid says how many, and Shared with me pages | 24 | Rust (small) + web | — | `GridFacets.total`, the grid's count line, `shared_with`'s paging, `routes/shared.tsx` | — | open | `feat/grid-total` |
| [Q2](Q2.md) | Search reaches what you wrote down | 24 | Rust + web (small) | — | the `search` expression, `part.source_text` and `pack_words`, the one match fragment in `repo.rs`, the category-name arm | 0073 | open | `feat/search-reaches` |
| [Q3](Q3.md) | Several values per filter, and choosing a tag keeps your place | 25 | Rust + web | Q1, Q2 | `FilterSearch`/`GridQuery` lists, the facets' tag-group exception, `saved_filter.search` lists, `validateGridSearch`, the tag click in `index.tsx` | 0074 | open | `feat/many-values` |
| [Q4](Q4.md) | Tags you can tidy | 26 | Rust + web | Q3 | `PATCH /api/parts/{id}/tags`, the one-spelling lookup, `/tags/rename`, the bulk bar's tag actions, `tagTidy` strings block | — | open | `feat/tidy-tags` |

**Order:** **Q1 ∥ Q2** → **Q3** → **Q4**. The shared files are handed on in this order:
- `repo.rs`: the facets query Q1 → Q3, the match fragment Q2 → Q3, and the tag writers Q4;
- `web/src/routes/index.tsx`: Q1 → Q3 → Q4;
- `filters.rs` and `saved_filter`: Q3 → Q4.

If Q2 is ready before Q1, the lead merges it first; Q1's total then counts through Q2's fragment.

**Migration numbers:** 0073 Q2 · 0074 Q3.

**Measured the same way as C1 and C2:** at about 20,000 parts on the check stack, against a same-day `main` baseline,
because the corpus keeps changing.

**Done when (the wave):**
- the grid says how many parts match;
- Shared with me pages past 500;
- search finds a model by its page, its fields, its pack's files and its category;
- every filter takes several values;
- choosing a tag keeps a selection;
- tags can be added in bulk, renamed and merged, and new ones keep one spelling.

## Backlog — recorded, not scheduled

Each is a candidate goal for a later board; the source is `docs/ROADMAP.md`, a `ponytail:` comment, or the
2026-12-01 read. Re-pointed to current lines on 2026-12-01; bullets about removed code (peer sharing, near-duplicates,
OCCT, `bin/lapidary`, quarantine, `write_manifest`, `measure.ts`) were dropped, and those H2 and H4 close are listed
under them instead.

- **Search and grid** — scheduled as Q1–Q4 (2026-12-29), every item below. No hit count: `PartsPage` carries no total (`crates/lapidary-api/src/parts.rs:133`), the "50 of
  405" line open since A21. Search does not cover a source's title or description, category names, custom-field text
  or what is inside a pack (C1 adds the creator). One value per facet, no OR or multi-tag filter, no bulk tagging, no
  tag rename or merge (`dragon` and `Dragon` are two tags). Shared-with-me stops at 500 with no paging or notice
  (`crates/lapidary-api/src/people.rs:296`).
- **Choosing a tag unmounts the grid** — scheduled in Q3 (P3, 2026-09-27): `/` and `/tags/{tag}` are two routes, so a selection in
  progress is lost; it wants the selection lifted out of `routes/index.tsx`'s local state. Check it in a browser first.
- **Categories:** re-parenting is refused for a reason M4 removed — the categories were directories
  (`crates/lapidary-api/src/folders.rs:201-215`); `PgFolders::reparent` exists.
- **Tags at ingest — the owner's call:** link import writes a page's tags (F3, A15); a scan writes none. Tags from
  folder names would duplicate the category tree, which folder names already build.
- **Performance:** a facet rollup table (`crates/lapidary-db/src/repo.rs:1573`); an expression index per custom number
  field (`repo.rs:267`); a stale-export rebuild trickled rather than queued at once (`crates/lapidary-db/src/jobs.rs:301`);
  failed jobs have no partial index (`crates/lapidary-db/src/dashboard.rs:29`); the sign-in wall's `ORDER BY random()`
  reads every shared part (`crates/lapidary-db/src/wall.rs:42`).
- **Ingest:** the parse budget is a fixed 1536 MiB while the CPU ceiling is a setting
  (`crates/lapidary-ingest/src/handler.rs:151`); a 3MF whose parts use different units is refused
  (`crates/lapidary-cad/src/tmf.rs:425`); a permanently failing file keeps one failure row (A33) but is parsed again
  by every scan — a `refused` outcome keyed on (path, hash) would settle it. From P1 (2026-12-28):
  - A PAX record over 4 KiB is skipped, and its file is listed by its header's stand-in name. 64 KiB would do, because
    the 16 MiB budget for names already bounds memory.
  - Printables can't give packs yet.
  - A pack whose download keeps timing out fails its page's import after the retries, even with the meshes in.
- **Bundles:** ZIP64 past 4 GiB (`crates/lapidary-targets/src/bundle.rs:21`); an import's `created_at` becomes the
  import time.
- **The stable file link needs a signed-in browser since A1** — the per-link download token is the recorded follow-up
  (`docs/goals/ACCOUNTS.md`).
- **Five handlers log a cancelled statement at error** rather than warn, outside `log_db_error`:
  `crates/lapidary-api/src/tags.rs:166,306`, `part_number.rs:52`, `jobs.rs:105` and `blob.rs:116,126`
  (`error.rs` names them). Wants one pass over all five.
- **Dashboard:** a key stopped by `statement_timeout` can outlive its request (`crates/lapidary-api/src/dashboard.rs:215`);
  a library made after the page opened is heard only after the event stream reconnects (`events.rs:218`); the phone
  layout is unverified — G5's 390px screenshot was taken with `--window-size`, which headless Chrome floors at 500;
  take it through `scripts/e2e/cdp.mjs`'s `session()`.
- **Accessibility:** regions labelled only through `useId()` ids — `Dialog`, `QuickLook`, `FirstRun`,
  `routes/index.tsx:1313` — are reachable only by heading text.
- **Web:** pictures stored lossless (`crates/lapidary-storage/src/images.rs:173`); the 1,000-part UI sweep
  (`CORPUS_SLICE=1000`) and GPU frame times.
- **Release:** image signing, SBOM and `cargo vendor` (ARCHITECTURE's supply-chain policy), the Tauri app, the Turkish
  locale, an audit log and roles beyond admin and member, the AGPL source link in the UI.

Closed by this wave when it merges: the `renameat2` fallback, the picture-blob reap trap, the bundle and link-import
reads held in memory (H2); `scripts/e2e/check.sh` in no gate (H4).

## Phase 7 — build graph (outline only)

The roadmap says it is comparable in size to everything before it and **do not start early**. It gets its own plan and
board once Phase 6 is closed.
