# Roadmap

Each phase has a hard exit criterion. Do not start the next phase until it passes.
Phases 1–4 are the product; everything after is expansion.

---

## Phase 0 — Foundation (days, not weekends)

Container-first removed the OCCT bundling gate. This is no longer a go/no-go risk.

- Cargo workspace with the crate graph from `docs/ARCHITECTURE.md`
- CI layering check: L2 crates may not depend on each other or on L3
- `Containerfile` builds OCCT from source, produces `occt-bridge`
- Compose stack up: `web`, `api`, `worker`, `db` (`postgres:18`)
- `cargo-deny` with `[sources]` allow-list, lockfiles committed, Actions pinned to SHAs
- `ts-rs` export pipeline wired into the frontend build

**Exit:** `podman compose up` on a clean machine serves a page, and `occt-bridge` converts
a 200-part STEP assembly to glTF + tree + entities in under 30 s.

**Measured 2026-09-13, both clauses pass.** Phase 0 was cut in two — 0a without OCCT, 0b with
it — and the halves passed eleven days apart.

| Clause | Measured | Verdict |
|---|---|---|
| `podman compose up` on a clean machine serves a page | Phase 0a, 8 of 8 exit criteria from a clean clone — `superpowers/plans/2026-09-01-phase-0a-verification.md` | pass |
| `occt-bridge` converts a 200-part STEP assembly to glTF + tree + entities in under 30 s | **111 ms**: `fixtures/step/fixture-plate-assembly-lp-9000-00.step` (190 KB, 200 placed parts, 8 prototypes) to an L0 GLB rung of 53.7 KB, the assembly tree, 75 entities and a thumbnail — 28,576 triangles | pass |

How it was measured: `cargo xtask verify occt`, which builds the `occt-test` stage of
`deploy/Containerfile` — OCCT 8.0.1 built from source, `occt-bridge`, and a release build of
`OcctKernel` — and runs `crates/lapidary-cad/tests/occt_bridge.rs` there. The timing runs from
the input bytes to the finished `KernelOutput`: the bridge process, its B-rep read, meshing and
JSON, then the mesh pipeline's clustering and GLB writer and the thumbnail. Kernel version
`occt-8.0.1-bridge-1+deflection-0.1+glb-1+cpu-1`, on the 12-core development machine.

**What the number does not say.** The fixture is generated, so it is licence-clean and
reproducible, and its parts are boxes, cylinders and booleans of them. A real assembly's
freeform and trimmed surfaces take OCCT far longer to read, heal and mesh, so 111 ms is where
the kernel starts on the simplest honest input, not what a user's file will take. The criterion
passes as written; the first corpus of real STEP files is the measurement worth taking next.
Same run, same stage: the 22 mm cylinder reads with its volume exact to 1e-9 and one
cylindrical face of radius 11; the same cylinder written in inches reads back in millimetres;
IGES reads with no volume claimed; half a STEP file is refused rather than crashing the kernel.

**Verify here, not later:** `pgvector` installs against `postgres:18`. The Turkish
snowball `tsvector` config was present and used, until Turkish search was removed (`8bb5ea4`).

---

## Phase 1 — Ingest and grid

- Blob CAS: BLAKE3, 2-level sharding, `ref_count`, zstd -3 on source
- Postgres job queue: `FOR UPDATE SKIP LOCKED` + `LISTEN/NOTIFY`, crash-resumable
- Upload: client-side WASM BLAKE3 → probe → chunked resumable transfer
- Mesh ingest (STL/3MF/OBJ) → thumbnail (per-library, on by default) + L0
<!--
  This line read "+ L0; L1/L2 on demand" until 2026-09-13, and the "on demand" half was
  never Phase 1's. Slice 4 moved it: ingest stores L0 only, and the route that would
  enqueue L1/L2 is assigned to **Phase 3's viewer** — see
  `superpowers/plans/2026-09-05-phase-1-slice-4-HANDOFF.md:255` ("the three trigger routes
  only render thumbnails, which is all any consumer needs today") and
  `superpowers/specs/2026-09-04-phase-1-slice-4-derivatives-design.md:46`. The amendment
  was recorded in `2026-09-05-phase-1-remaining-slices.md:103` and never reached this file,
  so a Phase 1 audit read it as an unbuilt row and nearly built it.

  The kernel produces all three rungs today (`lapidary-cad`); nothing asks it for the top
  two, which is why they are not written. Phase 3's prefetch line below is the consumer.
-->
- Virtualized grid, keyset pagination, inline `bytea` thumbnails
- SSE progress; UI never blocks
- Download `variant=original` with hash displayed
- First run seeds a bundled licence-clean example part — never an empty grid

**Exit:** drop a folder of 1,000 STLs, grid is interactive immediately, every part
appears — with a thumbnail where the library renders them automatically, and with "No
preview yet" plus a working `POST /api/libraries/{id}/thumbnails` where it does not —
re-dropping the same folder completes in seconds via hash short-circuit, and grid page
load is under 80 ms warm.

**Measured 2026-09-07. Three clauses passed as measured; the fourth failed, was fixed, and
passes on re-run.**

Corpus: `Bases/` from the owner's own library — **1,095 STL files, 15.67 GB**, nested two
to six directories deep, no basename collisions. A real folder rather than a generated one.
Ingested into a library of its own on the development machine (12 cores, 15 GB RAM,
PostgreSQL 18.6 in a container, worker concurrency 4).

| Clause | Measured | Verdict |
|---|---|---|
| A folder of 1,000 STLs in | **130.3 s** for 1,095 files / 15.67 GB — 8.4 files/s, ~120 MB/s | pass |
| Re-drop completes in seconds via hash short-circuit | **40.1 s**, 1,094 skipped, **0 re-ingested** | pass |
| Grid page load under 80 ms warm | **5.3 ms** median at page size 50 (p95 5.9 ms, 2.4 MB body). At 500: **54.7 ms** median, 28.8 MB body | pass |
| Every part appears | **1,094 of 1,095** at measurement; **1,095 of 1,095** after the fix below | pass, after a fix |

**The one that failed, and what it turned out to be.** `Trench battlefield-80mm(B).stl` is
635,470 triangles that parse cleanly and cluster to nothing. `MeshKernel::process` produced
each requested derivative with `?`, so a derivative that could not be made came back
indistinguishable from "this file is not readable" — the ingest job failed, **no part row
was written**, and the model was absent from the library. The criterion asks for the
opposite in as many words, and the machinery for it already existed: `auto_thumbnail =
false` leaves a part with no thumbnail and the grid renders "No preview yet". Only a
*failed* derivative was fatal where a *skipped* one was not.

Fixed in `490ba34`. Parsing stays fatal — a mesh nobody can read has no measurements and no
part to hang them on — and a derivative that cannot be made is recorded in
`KernelOutput::unproduced` with its kind and reason, which the handler logs at `warn`.
Re-run against the same file afterwards: **ingested, one part, 635,470 triangles.**

And the measurement corrected its own diagnosis. `CadError::Unrenderable` is raised by the
thumbnail rasterizer *and* the glTF writer, and its message said "Could not render a
thumbnail" for both — so this was written up as a thumbnail failure. It was the **L0
tessellation rung**. The re-run's log names `tessellation_l0`, and the part carries a
perfectly good thumbnail. The wording is about a view of the mesh now, and which view is
recorded where the caller asked for it.

Timing note: the two figures above measure the **scan** path — the worker walking a mounted
directory — rather than a browser drop, which hashes client-side and uploads. Both reach the
same ingest pipeline after the bytes are in reach; the drop adds transfer and client-side
BLAKE3 that this run did not measure. And "interactive immediately" was observed rather than
timed: the grid answered throughout the ingest, which is what the job queue is for, but no
number was taken for it.

Timed on 2026-09-15, in the correctness goal's record: a stand-in 150-file drop took 31.5 s from
handing over the folder to a finished batch. The grid's search answered in 18 ms at the median
while it ran.

---

## Phase 2 — CAD ingest and search

- `lapidary-cad` drives the sidecar with timeout and crash handling
- STEP + IGES; assembly tree persisted and navigable
- Metadata extraction stages 1–4, each committing independently
- `tsvector` + `pg_trgm` dual search with identifier-aware ranking
- Faceted filters with the 10k exact-count threshold
- Failed-file drawer with actionable errors

**Exit:** ingest a mixed folder of STEP and STL with no manual steps; searching a part
number like `A1234-56-B` by the fragment `1234` returns it at position one.

**Measured 2026-09-13, both clauses pass. The phase is not finished:** the facets are format,
material and tag (`0022`) — lifecycle waits for revision states, which are Phase 8's. An AP242
file's PMI is read since bridge 6 and stored as its own `pmi` derivative, not in stage 4's
`metadata_json`; Phase 5 records how it was checked. The failed files are listed inline under the progress line rather than in a drawer:
every failure, a page past the first hundred at a press, with a Retry per file and for the batch. Sorting by a measured figure shipped without an
index, for the reason `DATA.md` §3.2 records.

| Clause | Measured | Verdict |
|---|---|---|
| Ingest a mixed folder of STEP and STL with no manual steps | One scan of a folder holding `cad/` (three STEP files and one IGES, from `fixtures/step`) and `mesh/` (three STLs): **7 of 7 ingested, 0 failed, in 0.62 s** from the scan request to a finished batch. Each CAD part has its L0 rung, thumbnail, assembly tree, entities and header. The 200-part assembly's tree reads back with 200 parts and 8 prototypes, served as `application/json`. The 22 mm cylinder's volume (11,403.98 mm³), area and box are stored as exact | pass |
| Searching `A1234-56-B` by the fragment `1234` returns it at position one | Through the API: `PUT /api/parts/{id}/part-number` gave the cylinder the number `A1234-56-B`, and `GET /api/libraries/{id}/parts?q=1234` returned it first in 2.6 ms, ahead of `bracket-1234-mount.stl`, a part only named for the digits | pass |

How it was measured: `docker compose -p lapidaryphase2` built the `api` and `worker` targets of
`deploy/Containerfile` from commit `11d5f07`, with its own env file, storage and ingest
directories and database volume. `curl` drove the scan, the batch status, the detail and blob
routes and the search, and `psql` read the stored headers and derivative kinds. Worker
concurrency 2, kernel `occt-8.0.1-bridge-2+deflection-0.1+glb-1+cpu-1`, on the 12-core
development machine.

**Addendum, the same day.** The tree those 200 parts read back into was not yet navigable in the
sense the phase means: a browser check on an isolated stack found every placed part named
`=>[0:1:1:9]`, OCCT's name for an instance the file leaves unnamed. Bridge 3 falls back to the
prototype's name (`2152e3b`), and the kernel now reads
`occt-8.0.1-bridge-3+deflection-0.1+glb-1+cpu-1`. The measurement above stands as taken; the
names it did not check are what changed.

**Where the part number came from.** Nothing reads a part number out of a file. Ingest writes
none, because one made up from a filename is one nobody gave the part, and the fixtures' STEP
headers carry only OCCT's defaults. The number in the second clause was set by a request, which
is the only way one enters a library. The ranking is held in general by
`a_part_number_fragment_returns_the_part_at_position_one` in `crates/lapidary-db/tests/repo.rs`,
and through the router by `a_part_number_set_through_the_api_is_found_first_by_its_fragment`.

**What the numbers do not say.** The CAD files are small generated fixtures, so 0.62 s is the
pipeline's own overhead on honest input, not what a real assembly takes. The Phase 0 entry above
says the same of the kernel.

---

## Phase 3 — Viewer and measurement

- three.js + glTF/meshopt, LOD streaming, immutable blob caching
- Prefetch L0 on hover, L1 on inspector open, pool bounded at 2
- Measurement: point-to-point, edge, diameter, angle, wall thickness
- Snap to analytic entities; mesh values labelled approximate
- Derivative downloads with `.lapidary.` infix

**Exit:** measure a known cylinder from STEP and get the exact nominal diameter, not a
tessellated approximation. Part open to first paint under 120 ms warm.

**Measured 2026-09-13, both clauses pass. The phase is not finished:** the rungs moved to
`EXT_meshopt_compression` after this measurement, and the addendum below measures that against
these numbers. Opening the quick look prefetches its neighbours' L0, not their L1 (`routes/index.tsx` says
why). The assembly tree hides and isolates parts since bridge 5 and glb-3; the last addendum
below checks it.

| Clause | Measured | Verdict |
|---|---|---|
| Measure a known cylinder from STEP and get the exact nominal diameter | In Chrome, with real pointer events, Diameter on the side of `cylinder-d22-lp-9010-00.step` reads **22.000 mm**, titled as read from an analytic CAD entity, with no ≈. From its cap, Wall thickness reads 30.000 mm, exact; through its side, 21.874 mm ≈. On the 200-part assembly, diameters of 30.000 and 10.000 mm and walls of 30.000 and 6.000 mm read exact up to three levels down the tree. On an STL, a diameter takes three points and reads ≈ | pass |
| Part open to first paint under 120 ms warm | Hover a grid card, click it, and time `pointerdown` to the viewer's first frame with the part in it, over the library's ten parts, three rounds each. Parts opened before: **86.6 ms** median (p90 90.7, max 94.9) on SwiftShader, **54.5 ms** median (p90 65.3, max 70.7) on the GPU. A part's first open, its L0 prefetched by the hover: 100.5 ms median (max 141) on SwiftShader, 56.2 ms median on the GPU | pass, at the median |

How it was measured: `docker compose -p lapidaryviewer`, with its own env file, storage, ingest
directory and database volume, built `api` and `worker` from `c50df2c` and `web` from `d89af5a`;
nothing in Rust changed between the two. The ingest folder held `fixtures/step` under `cad/`
beside the seeded example STLs, and every part's L1 was built before timing. Kernel
`occt-8.0.1-bridge-4+deflection-0.1+glb-1+cpu-1`, worker concurrency 2. Chrome 152.0.7977.82,
headless, driven over the DevTools protocol at 1440 × 900, where the quick look is a pane beside
the grid, with a throwaway profile per run. WebGL ran twice: on SwiftShader (ANGLE on Vulkan, on
the CPU) and on the machine's GeForce RTX 3060 Ti (ANGLE on OpenGL 4.5). The 12-core development
machine: Ryzen 5 5600X, 15 GB RAM. The time is `pointerdown` to the
`lapidary:viewer-first-frame` mark, which `Viewer.tsx` sets on its first frame with a part in it.

**Why the exact values can be trusted.** A pick snaps when all three corners of the triangle it
hit lie on an entity's surface within 1e-3 mm, and the triangle faces the way the surface does.
Corners, not the clicked point: the mesher puts nodes on the B-rep, and a triangle's middle sags
inside a curved surface by up to the deflection. A script ran `measure.ts`'s own
`placeEntities` and `snap` over every triangle of both fixtures' L2 rungs. **All 128 of the
cylinder's and all 28,576 of the assembly's** landed on a placed entity. That exercises the
transforms three levels down, not just a part at the origin.

**Found by the exit.** Two fixes were needed before these numbers meant anything:
- **The first-frame mark** fired on the resize observer's first frame, before any part was in
  the scene. It now waits for the part (`d5e1edf`), and nothing timed before that commit counts.
- **The viewer was not keyed by part.** The quick look reused it when moving to a part whose
  detail was cached, and so did the part page when its URL changed. The camera stayed framed for
  the last part, and a measuring tool kept its picks for the next one (`65442a9`).

**What the numbers do not say.**
- **Cold is over DATA.md's 400 ms.** The first open in a session loads the 641 kB (161 kB gzip)
  viewer chunk and starts WebGL. It took 511 ms on SwiftShader and 826 ms on the GPU.
- **First opens have a tail above 120 ms.** After the chunk, the GPU's first two opens took 363
  and 158 ms, compiling shaders, and two of SwiftShader's first opens took 125 and 141 ms.
- **A URL typed straight into the browser** boots a whole document: 369 ms median to first frame
  with a warm HTTP cache.
- **The parts are small.** A warm open read its rung from the HTTP cache and its detail from a
  local API in under 4 ms, so these figures are the viewer's own cost. How long a million
  triangles take to arrive is what the meshopt step measures.
- **The frame was not presented.** Headless Chrome has no display, so the mark is when a frame
  was drawn, not when it reached a screen.

**Where measurement stops being exact, on purpose.** Point to point and edge length are always
≈: an edge is the straight line between the two triangle corners nearest the clicks. An angle is
exact only between two planes, and a wall only between two parallel planes. Cones, spheres and
tori are read but not snapped to. Surfaces match untrimmed, so a pick cannot say which of two
coplanar faces it hit; the value is the same from either.

**Addendum, the same day: meshopt, measured and kept.** `a591bf1` writes every rung with
`EXT_meshopt_compression`, losslessly. It does not use `KHR_mesh_quantization`, whose 16-bit grid
would move the assembly's corners 0.005 mm off the surfaces measurement snaps to. The kernel now
reads `…+glb-2+cpu-1`. The fixtures are too small for a codec to show anything, so one large real
mesh was added: `Gauss Vertical Arc.stl` from the owner's library, 432,344 triangles. It was timed
at glb-1 first; then the same stack was reset at `a591bf1`, re-ingested and timed again.

| | glb-1 | glb-2 |
|---|---|---|
| Gauss rungs, L0 / L1 / L2 | 81 kB / 339 kB / 7.78 MB | 26 kB / 101 kB / 2.19 MB |
| Assembly rungs, L0 / L1 / L2 | 54 kB / 174 kB / 518 kB | 15 kB / 45 kB / 125 kB |
| Gauss L2, cold, 100 Mbit | 867 / 863 ms | **268 / 261 ms** |
| Gauss L2, cold, unthrottled | 58 / 50 ms | 39 / 31 ms |
| Gauss L2, warm | 47 / 44 ms | 32 / 27 ms |
| Gauss open → first frame, cold, 100 Mbit | 619 / 405 ms | 380 / 379 ms |
| Gauss open → first frame, cold, unthrottled | 434 / 510 ms | 386 / 405 ms |
| Gauss open → first frame, warm | 88 / 46 ms | 93 / 45 ms |
| Ten parts reopened, warm (the clause above) | 86.6 / 54.5 ms | 84.1 / 45.6 ms |
| First open in a session | 511 / 826 ms | 587 / 820 ms |

How to read the table:
- **Timings** are SwiftShader / GPU medians: of three runs, of five for warm Gauss opens, and of
  twenty reopens for the ten parts.
- **L2** is the time from pressing a measuring tool to the moment the measuring line stops saying
  it is loading the full-detail mesh: fetched, decoded, parsed and drawn once.
- **100 Mbit** is Chrome's own network emulation, 12.5 MB/s with 2 ms of latency.

**What changed besides time.**
- **Sizes.** Every rung over 10 kB shrank to 0.24–0.36 of its glb-1 size, and the smaller ones to
  0.39–0.62. The 28-triangle bracket grew 7 %, from 1,096 to 1,168 bytes, to the codec's headers.
- **The viewer chunk** grew by the decoder, 641 → 668 kB (161 → 169 kB gzip). That is the likeliest
  cause of SwiftShader's slower first open in a session; the GPU's did not move.
- **Snapping still holds.** This time the rungs were decoded by meshoptimizer's JavaScript decoder
  rather than the Rust encoder's own: all 128 and all 28,576 L2 triangles land on an entity, and
  Chrome reads the cylinder at 22.000 mm, exact.

**Kept**, because the large mesh's L2 arrives three times sooner over a network. Two warm costs did
move, both on SwiftShader, and both are most likely the decoder's 26 kB: a session's first open,
511 → 587 ms, and the warm Gauss open, 88 → 93 ms.

**What it does not change.**
- **Old rungs stay until a worker restarts.** Rungs already stored as glb-1 still load: the decoder
  only runs when a file asks for it. `PgParts::derivative_hash` takes a kind's newest row whatever
  kernel wrote it, so when this was measured nothing rewrote them. A worker now queues a rebuild of
  every rung whose `kernel_version` differs from its own kernel's as it starts
  (`WorkerHandler::enqueue_stale_derivatives`), so a library ingested before `a591bf1` gets the smaller
  rungs after its next worker restart.
- **L0 and L1 could shrink further.** Nobody measures on them, so they could be quantized; they
  are not yet. `write_glb` does not know which rung it writes, so doing it means passing the
  `Lod` from `cluster()` down, and L2 must stay lossless.

**Addendum, the same day: the viewer warmed on hover.** The two points above that missed a target,
a session's first open over 400 ms and first opens with a tail over 120 ms, were the viewer starting
up: its chunk loaded on the first open, every open made a new WebGL renderer, and shaders compiled
on first draw. Hovering a card now also fetches the chunk and compiles the view's shaders
(`warmViewer` → `Viewer.prepare`), and every open reuses one renderer.

| Twelve parts, three rounds each | Before | After |
|---|---|---|
| First open in a session | 691 / 834 ms | 385 / 336 ms |
| Other parts' first opens, median (max) | 95 (186) / 55 (262) ms | 26 (27) / 25 (26) ms |
| Parts opened before, median (max) | 85 (105) / 52 (76) ms | 19 (20) / 18 (20) ms |
| Shaders linked during an open | not counted | none, on every open |
| The assembly, opened in a fresh session, median of three | 568 ms | 378 ms |

How to read it:
- **Timings** are SwiftShader / GPU, `pointerdown` to the first frame, with the pointer resting on
  the card for 250 ms before it presses. The assembly row is SwiftShader only.
- **Both targets are met** at that dwell, on both renderers: a session's first open under 400 ms,
  and every first open under 120 ms.
- **Shaders linked** counts WebGL `linkProgram` calls between `pointerdown` and the first frame. It
  caught the first attempt, whose first open still linked one: three compiles a separate program
  for points with no position attribute, and the view's marks gained one where the warm-up's did
  not. Both now start from the same empty buffer.
- **Reopens got faster as well**, because a reopen no longer creates a WebGL context.

How it was measured: `web/scripts/open-timing.mjs` (`DATA.md` §2.5) against
`docker compose -p lapidaryopen`, with `api` and `worker` from `528c186`, and `web` first as on
`main` and then rebuilt from this branch; nothing else changed between the columns. The ingest
folder held the two STEP fixtures and four fixture meshes beside the six seeded examples, and every
L1 was built before timing. Chrome 152.0.7977.82, headless at 1440 × 900 with a throwaway profile per
run, on the machine above.

**What it does not change.**
- **A press with no hover first is still cold.** With no dwell, a session's first open took 546 ms
  on SwiftShader and linked two shaders, because the warm-up had not finished. A touch screen, or a
  part page reached from a link, starts that way.
- **L2 did not move** beyond noise: 15–37 ms before and 11–38 ms after, over three fresh sessions
  each on the assembly.

**Addendum, the same day: isolate and hide, checked.** The bridge now meshes an assembly by
walking its tree and writes how many triangles each placed part has (`parts.json`, bridge 5). The
rung carries those counts as `extras.parts`, with each part one run of the index buffer (glb-3),
and the viewer leaves a hidden part's run out of what it draws and what a pick can meet. Checked in
Chrome against the 200-part fixture by reading how many triangles each frame drew:

| On the L1 rung: 9,476 triangles, 200 counts for 200 placed parts | Drawn | From `extras.parts` |
|---|---|---|
| Everything shown | 9,476 | 9,476 |
| Hide the first bracket station | 8,908 | 8,908 |
| Show only the V-block rail | 144 | 144 |
| Show all parts | 9,476 | 9,476 |

With every part but one stop pin hidden, the pin, 112 pixels of a 350-pixel view, was picked with
the Diameter tool and read **10.000 mm**, exact. Walking the tree meshes the fixture to the same
28,576 triangles at L2 as meshing the whole shape did, and `occt_bridge` checks that the counts
are one per placed part and add up to the rung.

How it was measured: `docker compose -p lapidaryopen` with `api`, `worker` and `web` from
`0c66256`, a fresh ingest of the two STEP fixtures and one STL, and Chrome headless over the
DevTools protocol on SwiftShader, reading `info.render.triangles` from the page's renderer.

**What it does not change.**
- **Rungs stored before glb-3 carry no counts,** so their tree offers no buttons until a worker
  restart rebuilds them, which the stale-rung sweep does.
- **A mesh file is one part,** and has nothing to hide.

**Addendum, 2026-09-14: the viewer warmed with no hover.** For the point above that a press with no
hover first is still cold, the grid now also warms the viewer once the browser is idle
(`warmViewerWhenIdle`). A part's own page starts the warm-up as it mounts, alongside its detail
fetch. Timed over the six example parts, medians of 18 opens each:

| | Before (`39ff56e`) | After (`cabddbc`) |
|---|---|---|
| A part's page from a link, navigation start to first frame, SwiftShader | 1,230 ms | 1,222 ms |
| The same on the GPU | 1,176 ms | 802 ms |
| The grid, pressed with no dwell, a session's first open, SwiftShader | 564 ms, 2 shaders linked in it | 583 ms, none |
| The same on the GPU | 335 ms, 2 shaders linked in it | 339 ms, none |

- **A link got faster on the GPU only**, by 374 ms at the median. SwiftShader did not move; why was
  not measured.
- **A press with no hover no longer compiles during the open, and is no faster for it.** Taking the
  two links out saved nothing measurable on either renderer, so a session's first open spends its
  time somewhere else, which was not measured. It stays over 400 ms on SwiftShader and under it on
  the GPU.
- **A link is over 400 ms on both.** That time runs from navigation start, so it includes loading
  the page and fetching the part. It is not the grid's open, and not the target's.
  The correctness goal's record splits it. Rung transfer and decode are small, and the viewer's
  shader warm-up is the largest block.
- **A grid visitor who never opens a part now pays for the viewer anyway:** its 669 kB chunk
  (167 kB gzipped) and a WebGL context.
- **Only before and after compare with each other.** The Phase 3 lines above were served through
  compose's `web` service. These came from `vite preview` in front of a natively run
  `lapidary-server` (`api` and `worker`, `mock-kernel`), which serves with different compression
  and caching.

How it was measured: `web/scripts/open-timing.mjs` against that stack, over the bundled example
parts, in headless Chrome on SwiftShader and on the machine's GPU, three rounds each, after one
throwaway pass that built every part's L1. `--direct` opened each part in a fresh session.
`--dwell 0` pressed right away, after the script's own 500 ms pause once the grid shows. Under
`--direct`, the shaders-linked count includes the warm-up's own compile, because in a fresh session
every link comes before the first frame, so it reads 2 before and after.

---

## Phase 4 — Versioning, agent, round-trip

**This phase is the differentiator. Everything before it is a file browser.**

- Immutable revisions, lineage DAG, `origin` tracking, pessimistic locks
- Geometric diff + visual overlay; version history strip in the inspector
- `Target` trait with automatic format negotiation
- **`lapidary` binary ships** — `agent`, `worker`, `up` subcommands
- `lapidary://` scheme, checkout to workspace, launch external tool
- Native watcher with debounce, write-settle, hash-before-believing, Windows buffer
  overflow rescan, macOS file-level FSEvents
- Storage tiering job, and the instance-wide storage view that can report quarantined
  bytes (a purged blob belongs to no library, so no library's panel can count it)
  <!-- Three-step deletion and quarantine landed early, in Phase 1 slice 7, on the
       owner's priority call: a library you can add to and never remove from was the
       more pressing gap. What stayed here is tiering, because tiering is what makes
       quarantine's physical layout matter, and building a layout before the job that
       uses it is building for a caller that does not exist. -->

**Exit:** open a STEP from Lapidary in FreeCAD, change it, save, and a new revision
appears automatically with a correct volume delta — on Linux, macOS and Windows.

Met on Linux in goal 4's stage 8 (2026-09-15, FreeCAD 0.21.2): revision 2 appeared 2.5 s after FreeCAD wrote
the file, with an exact volume delta. macOS and Windows are still open.

### Slice 1 — revisions, geometric diff, check-out locks, the Linux agent (2026-09-14)

Spec: `docs/superpowers/specs/2026-09-14-phase-4-slice-1-revisions-design.md` (`e4d7f49`).
Merged locally, not pushed.

**Why first.** A file whose bytes changed at a path a library already indexed was reported
"already here" and kept nowhere, in every library. That is the gap this slice closes.

- **Revisions** (`fa3300f`, `627c9ae`; merge `21bea70`).
  - In a controlled library, a changed file becomes the next revision. The part row is locked
    first. The previous file moves to `<model>/revisions/<its label>/`, the new bytes go on top,
    and `metadata.json` lists every revision.
  - A revert is a revision.
  - A hobby library answers `unkept` and writes nothing. The batch line says how to switch, and
    `POST /api/libraries/{id}/controlled` switches one way.
  - A History section on the part page.
- **Geometric diff** (`c1e23a9`; merge `6dbc49b`).
  - Figures: volume, surface area, bbox per axis and triangle count.
  - Each change is approximate when either figure is, and absent (never zero) when either
    revision did not record the figure.
  - History rows carry the change from their parent, and `GET /api/parts/{id}/diff` compares
    any two revisions.
- **Check-out locks** (`fed1ac9`, `efffd84`; merge `5135257`).
  - One active lock per part, held by free text, with no auth.
  - The revision transaction refuses a change that does not carry the lock, naming the holder,
    or naming who released it and when.
  - The part page shows the holder and can release the lock behind a dialog.
- **The Linux agent** (`a944037`; merge `ed5f016`).
  - `lapidary checkout`, `checkin` and `agent`.
  - Polls every 500 ms, waits for a 2 s settle, and hashes with BLAKE3 before believing anything.

**Exit check.** Native stack: a debug build with the mock kernel, database `lapidary_p4`, the six
example STLs, and headless Chrome.

| Step | Result |
|---|---|
| 1. Scan into a controlled library | 6 ingested, 0 failed |
| 2. `lapidary checkout` of the flange as `mira@workshop-pc`, agent running | the file and `.lapidary-checkout.json` in `flange-dn40-lp-3310-02_1/`, watched |
| 3. Scaled ×1.1 along X, saved as a temporary file renamed over | revision 2, 2.7 s after the save: origin `agent`, parent revision 1, volume 243.10 → 267.41 cm³ (+10.0%, ≈). `revisions/1/` and revision 1's original download are byte-identical to the example file. `metadata.json` lists 1 `ingest`, 2 `agent`. The page shows History and Compare with every mesh figure marked ≈ |
| 4. `touch` | no revision, no agent output |
| 5. `flange.tmp` and `flange.bak` beside it | nothing |
| 6. A second checkout as `jonas@laptop` | refused, naming mira and when she took it |
| 7. Forced release, then another save | refused, naming `jonas@laptop` and the time; still 2 revisions |
| 8. `lapidary checkin` | after the release: prints the server's answer and marks the folder checked in, files kept. A fresh vee-block checkout checked in: lock cleared |
| 9. Hobby library, flange changed, re-scanned | 5 skipped, 1 unkept, 0 failed |

**Not met, and not in this slice.**
- The phase exit is not met: the check ran on STL, on Linux, with the mock kernel. No STEP in
  FreeCAD, and no macOS or Windows.
- Slice 2 holds:
  - the overlay diff;
  - `lapidary://` and launching a tool;
  - the macOS and Windows watchers;
  - the `Target` trait;
  - storage tiering;
  - face and edge deltas, which need STEP entities and OCCT;
  - mass and centre of mass.

**Recorded rather than fixed.**
- Fixed in slice 2 (`b34e8b3`): a new part's first revision now records its route, not always
  `ingest`.
- Fixed in the correctness goal (`455609b`): two different jobs racing different bytes onto one *new*
  path.
- Known test weaknesses, found by mutation checks:
  - Fixed in slice 2 (`b34e8b3`): the rename and still-writing tests now assert the change poll too.
  - The database revision tests and every lock test were written alongside their code, and
    were mutation-checked instead of being seen failing first.
    Seen failing in the correctness goal: each fails when the line it guards is broken.
- The purge coverage test caught `part_lock`'s `ON DELETE CASCADE` before merge. Purge now
  deletes the rows by name.
- The old deleted-part test counted a rung the skip path leaked. It now counts one.

### Slice 2 — overlay, `lapidary://`, render cache, bundles (2026-09-15)

- **Spec:** `docs/superpowers/specs/2026-09-15-phase-4-slice-2-design.md`.
- **Goal:** `docs/superpowers/plans/2026-09-15-phase-4-slice-2-goal.md`.
- Merged locally, not pushed. This record is the goal's ledger, and grows as each stage merges.

**Overlay diff** (`88dd8cd`, `de6ee47`; merge `bbe33da`).
- **What it draws.** Compare's From revision can be drawn in the 3D view as a translucent amber ghost:
  - drawn through the part;
  - cut by the same section;
  - never picked.
- **Which mesh.**
  - `PartRevision` carries `tessellationL0` and `tessellationL1`.
  - The ghost is L1, else L0.
  - A coarse ghost says so, and a revision with no mesh says so.
- **Why amber.** DATA §6.1 says grey, but the first shot of a grey ghost over the grey part was barely
  visible.

**Checked** in headless Chrome on SwiftShader.
- **Setup:**
  - a native stack: a `mock-kernel` build, with STL through the mesh kernel;
  - the flange, in a controlled library;
  - the viewer shot at 350 × 350 px with the ghost off and then on;
  - "changed" means pixels that differ between the two shots by more than 12 in any channel.

| Current revision | Ghost | Part's width on screen | Width the ghost changed | Changed pixels outside the part |
|---|---|---|---|---|
| 2, ×1.1 in X (164.8 mm) | 1 (149.8 mm), its L0 | 235 px | 223 px, inside the part | 124, along antialiased edges |
| 3, ×0.9 in X (134.8 mm) | 1 (149.8 mm), its L0 | 235 px | 247 px, past the part | 3,025 |

- **The coarse-ghost line** showed in both cases, because revision 1 had only its L0.
- **Tests:**
  - The history's rung fields: seen failing first.
  - An earlier revision's rung is still served once a newer one is current: a guard, which already
    passed before the change.
  - The toggle, the coarse line and the no-mesh line: mutation-checked. A Compare that never hands the
    ghost up fails the test.
- **Not shot:** the ghost with a section cut on, and an assembly with hidden parts.

**`lapidary://` and launching a tool** (`84712df`).
- **Commands:** `lapidary register`, `unregister` and `open`.
  - `register` writes an XDG handler whose `Exec` carries the server and workspace, so a link chooses
    a part and nothing else.
  - `open` accepts only `lapidary://open?part=<uuid>`. It reuses this computer's checkout of the part,
    or takes one, and hands the file to `xdg-open`.
  - `unregister` removes only what `register` wrote.
- **The part page** links to it in a controlled library, with DATA §6.3's line on which tools save
  back.
- **The `Target` trait is not built.** Download and open both hand out `variant=original`, and
  neither negotiates a format, so the trait would have one caller. It arrives with the first target
  that needs a format the source is not in, which needs OCCT exports. Built in goal 4 (`22ce8ad`):
  downloads and `open` both negotiate through it, as goal 4's record says.
- **Found by the check:** quoted `Exec` arguments broke under `xdg-open`'s own launcher.
  - The quoting followed the Desktop Entry spec, but that launcher splits on spaces and keeps the
    quotes, so `env` was handed `"LAPIDARY_SERVER=…"` literally.
  - Arguments are now written unquoted, and `register` refuses a server, workspace or install path that
    would need quoting.

**Checked** on the native stack.
- **Setup:**
  - throwaway `HOME`, `XDG_DATA_HOME` and `XDG_CONFIG_HOME` under `target/`;
  - a stand-in editor registered for `model/stl` that saves the file 5% wider in X;
  - `lapidary agent` running.

| Step | Result |
|---|---|
| `lapidary register` | The handler was written, and `x-scheme-handler/lapidary=lapidary-url.desktop` set |
| Five hostile links: `&server=`, `part=../../.ssh/id_ed25519`, a value that is not an id, `lapidary://download?`, a fragment | Each refused, naming what was wrong. No folder was made, and the part still had 3 revisions |
| A part `jonas@laptop` has checked out | Refused, with the server's own message naming him and when |
| `xdg-open 'lapidary://open?part=<flange>'` | The checkout folder appeared and the stand-in editor ran. Revision 4, origin `agent`, parent 3; bbox X 134.84 → 141.59 mm, 3.8 s after the click |
| The same link again | The same folder was reused, with no second checkout |
| `lapidary unregister` | The handler and its default were removed; the stand-in editor's file and default were untouched |

- **Tests, mutation-checked** (every mutation was caught):
  - link parsing;
  - handler arguments;
  - removing the line from `mimeapps.list`;
  - reusing a checkout;
  - the part page's link, shown in controlled libraries only.
- **Not checked:**
  - a real desktop session's launcher (GNOME's `gio`, KDE);
  - a browser's own prompt before it hands a link over.

**Storage view and render cache** (`46945c4`).
- **`GET /api/storage` gains `renderCacheBytes`.** It counts blobs that only L1 or L2 rungs point at,
  once nobody has read them in 90 days.
  - A blob never read counts from when it was written.
  - A blob shared with L0, a file or any other row is never counted.
- **`POST /api/storage/render-cache`** is "Free cache space…", behind a dialog on the instance
  storage line.
  - It removes those rows and recounts their blobs through the statement purge uses, now one shared
    function.
  - It answers with the rungs it removed and the bytes that entered quarantine.
  - Nothing leaves the disk that day: the hourly sweep takes the bytes after 30 days.
- **Wording:**
  - "free cache space";
  - no model file is touched;
  - the space comes back when the quarantine ends;
  - never "freed" or "deleted" (a test checks the result line holds neither).

**Checked** live on the native stack.
- **Setup:**
  - a debug `mock-kernel` build;
  - 15 parts across two libraries;
  - every blob aged to 120 days in SQL;
  - the spur gear's L1 built first.

| Step | Result |
|---|---|
| `GET /api/storage` | `renderCacheBytes` 16,280: three L1 rungs |
| Free cache space | 3 rungs removed and 16,280 bytes into quarantine. Derivative bytes 49,356 → 33,076; `renderCacheBytes` 0 |
| What stayed | 15 L0 rows, 15 thumbnails, 15 source files |
| The spur gear opened again (`POST …/rungs/l1`) | Queued and rebuilt with the same hash. Its blob left quarantine, so quarantined bytes went 16,280 → 9,784 |

- **Tests:**
  - The figure and the eviction in `lapidary-db`, mutation-checked. Both mutations were caught:
    - dropping the shared-blob exclusion counts 57,350 bytes;
    - dropping the age condition evicts a rung read yesterday.
  - The route end to end, with the rebuild request, in the api tests.
  - The dialog and the result line in web, mutation-checked.
- **Found by the check, and fixed on its own branch:** rebuilding the flange's L1 failed with
  "Unknown frame descriptor".
  - Revision 4 came in through the agent's upload. Its `file` row says raw (level 0), but its `blob`
    row still says zstd 3, from the upload's staging copy.
  - Two readers, `revision_source` and the detail's source lateral, still read the `blob` row's level,
    which migration `0013` retired.
  - **Fixed in `568d799`.** Both readers now take `file.zstd_level`, and the detail its size from `file`
    too. A `lapidary-db` test that stages a zstd copy and then files the bytes raw was seen failing
    first: it read level 3 where the file said 0.

**Slice 1's debts** (`b34e8b3`).
- **Origin.** `IngestRequest` carries the origin, so a part that arrives by upload says `upload` on
  its first revision, and a scanned one `ingest`. The handler test was seen failing first: the upload
  said `ingest`.
- **Watcher tests.** The rename and still-writing tests assert `Wait` on every change poll.
  - Mutation: a watcher that hashes a change at once.
  - Before, only the settle test caught it. Now all three watcher tests do.

**Bundle export** (`da9ff39`).
- **`POST /api/libraries/{id}/bundle`** streams the grid's selection as one ZIP:
  - every revision's original bytes;
  - the current one at the part's source path, earlier ones under `revisions/<label>/`;
  - a `manifest.json` with parts, sources and licences, and each revision's label, parent, origin,
    hash and path.
- **Integrity.** Each file is hashed as it goes out. A mismatch ends the body short of its exact
  `Content-Length`.
- **The ZIP writer** (`lapidary-targets`' `bundle`) is hand-rolled: STORE entries with data
  descriptors, because `zip` 2.4.2 needs a seekable writer. It has no ZIP64, marked `ponytail:`. The plan
  refuses past an import's own limits, 2 GiB and 10,000 files (the review fixes).
- **`POST …/bundle/plan`** makes the download's checks first:
  - at most 500 parts;
  - all of them in this library and not removed;
  - no two files at one path;
  - under 4 GiB.

  The selection bar plans, then posts the form the browser saves, and shows a refusal in the
  server's words.
- **Tests:**
  - The writer, read back by `zip::ZipArchive`: STORE entries, their bytes, and the promised length.
  - The route: three revisions byte-identical, the manifest's labels, parents, origins and licence,
    `Content-Length` equal to the plan's figure, the refusals, and a changed file ending the body in
    an error.
  - Mutation-checked, and every mutation was caught: dropping the hash check, dropping the collision
    check, and downloading before planning.
- **Not in the manifest:** materials. Import runs the kernel, which reads them from the file again.
- **The live check** runs with import: 40 parts exported, then imported into a fresh library.

**Bundle import** (`4d3e05c`).
- **The route.** `POST /api/libraries/{id}/imports` stores a bundle sent through the chunked upload and
  queues one `import_bundle` job. The api never opens the archive: reading stored source bytes is the
  worker's.
- **The bundle job** reads the archive back and checks it whole before anything is written:
  - safe names;
  - STORE entries only;
  - a manifest format and version it knows;
  - every revision's file present at the size and BLAKE3 the manifest names.

  It then queues one `import_part` per part into the same batch, as a scan does.
- **A part's job** replays its revisions through `index`, oldest first.
  - Labels, parents and origins survive, and every figure and rung is this library's own.
  - A hobby library gets each part's newest revision.
  - A part already holding one of the bundle's revisions resumes after it, so a stopped or repeated
    import finishes.
  - A part holding anything else is refused rather than grafted.
- **The grid's toolbar** gains Import a bundle.

**Checked** on the native stack, with a debug `mock-kernel` build.
- **The source library:** 40 mesh parts in a controlled library, the six examples scaled by part.
- **Revision 2 of each:** the file scaled ×1.05 and re-scanned.
- **Export:** through the plan and form routes.
- **Import:** the bundle uploaded in 8 MiB chunks, then imported into a fresh controlled library.

| Step | Result |
|---|---|
| Scans | 40 ingested, then 40 revised, 0 failed |
| Plan | 40 parts, 80 revisions, 2,520,335 bytes |
| Export | 200, a body of 2,520,335 bytes (its `Content-Length`) in 0.19 s. 81 entries, every one STORE; Python's `zipfile.testzip` reports no bad CRC |
| Import | 202 with one job queued. The batch finished in 4.0 s: 40 ingested, 1 scanned, 0 failed |
| Lineage | All 40 parts identical, row by row: labels, parent labels, origins and source hashes |

- **Tests:**
  - The reader's refusals, in `lapidary-targets`: an escaping name, no manifest, a wrong hash, a newer
    version, an unknown origin, not a ZIP.
  - The handler, all seen passing after being written with the code, then mutation-checked (every
    mutation caught):
    - labels, parents and origins kept, and a second import all skipped;
    - a hobby library gets the newest revision only;
    - a graft is refused;
    - a tampered bundle queues nothing.
  - The api route, and the client's upload-then-import order.
  - Mutations: dropping the graft refusal, importing every revision into a hobby library, and
    resuming from the start.
- **What this does not cover:**
  - Phase 5's exit asks for a 40-part STEP *assembly*, which needs OCCT.
  - `created_at` becomes the time of import.
  - The bundle is read whole into the worker's memory, marked `ponytail:`.
  - A hobby import does not count the earlier revisions it left out.
  - The lineage check's revisions all came by scan, so agent origins were checked only by the
    handler test.

**Review fixes** (`3ef304a`). A fresh reader reviewed the whole slice (`f1f6ae8..50d9099`) and found the
following, all fixed on one branch.
- **Bugs:**
  - **The render cache could not see a part in daily use.** Rungs are served `immutable`, so a
    browser that holds one never asks the blob route again, and after 90 days the rungs looked cold.
    Opening a part (`GET /api/parts/{id}`, not cached) now records its rungs as read.
  - **An uploaded bundle stayed on disk, uncounted:** its blob had `ref_count` 0, and nothing ever
    quarantined it. The unpacking job now releases it into the 30-day quarantine, whether the bundle
    imports or is refused.
  - **A bundle's hash alone imported it:** the route skipped the staged upload when the store already
    held those bytes. It now reads only this library's own upload, and the client always sends the
    bundle.
  - **Import resumed from the first matching hash.** A history with a revert imported twice, and a
    part whose history began elsewhere was grafted onto. Import now resumes only after a matching
    prefix of the bundle's history, and refuses anything else.
- **Risks:**
  - `lapidary open` reused a checkout whose lock had been released. It now checks the part's lock
    against the folder's first.
  - "Free cache space" removed rows its own figure never counted, such as an L2 sharing L0's blob.
    The removal now has the figure's two exclusions.
  - Every part job hashed the whole bundle. The unpacking job now hashes every file once, and each
    part job hashes its own.
  - Export could make a bundle that import refuses (4 GiB and 65,534 files, against 2 GiB and
    10,000). The plan now refuses at the import's limits.
- **Smaller:**
  - The 500-part cap is checked before de-duplicating.
  - `register` refuses an install path holding `=`.
  - An export refused with no message says `exportFailed` rather than an HTTP status.
  - The bundle downloads into a hidden frame, so a late refusal never replaces the grid.
  - The path guard now runs inside `index`, where every route into the pipeline passes.
- **Tests:**
  - New: the rungs an open records; the bundle's release; a revert imported twice; a graft by
    prefix; an import by hash alone refused; the cap checked before de-duplication.
  - Mutation-checked, all caught: the prefix, the open's touch, the staged-only import, the release.
  - The render cache test now keeps the L2 that shares L0's blob.
- **Not covered:** the agent's lock check has no automated test. The agent's HTTP half is still the
  exit check's.

---

## Phase 5 — Source links, bundles, collections

- `part_source` + `part_image` with the full SSRF control set
- OpenGraph preview fetch: out, by owner decision (FEATURES §6)
- Streaming ZIP bundles with `manifest.json`
- Saved filters, custom fields, section plane, PMI display
- Turkish search config (built, then removed at the owner's word: `8bb5ea4`)

**Early, 2026-09-13: PMI listed on the part.** The bridge reads an AP242 file's semantic PMI
(`pmi.json`, bridge 6) and ingest stores it as the `pmi` derivative. The part's page lists it under
Dimensions and tolerances, each annotation on the face measurement reads there, said as specified
and never marked exact or approximate. Checked in Chrome on an isolated stack built from `786af76`,
against the generated `cylinder-d22-pmi-lp-9012-00.step`: the page listed ⌀22 mm +0.05 / 0 on a
cylindrical face, ⏥ Flatness 0.02 mm on a planar face, ⟂ Perpendicularity 0.05 mm to A on a
cylindrical face and Datum A on a planar face, with no ≈, and the plain cylinder showed no section.
`occt_bridge` checks that each annotation lands on the face it was written on.

What it does not do:
- **No 3D annotation.** The viewer draws nothing for PMI; that needs per-face triangle ranges. Since goal 4
  (`d0a9a86`), annotations on analytic faces are drawn beside them; a freeform face's still need those ranges.
- **One writer.** The fixture is OCCT reading what OCCT wrote, so AP242 files from other CAD
  systems are untested.
- **Datums through tolerances only.** OCCT reads a datum while reading a tolerance that refers to
  it, so a datum nothing refers to is not listed. OCCT's writer likewise drops a tolerance whose
  datum has no place in its reference frame, which the fixture generator had to set.
- **Parts ingested before bridge 6 have none.** The stale-rung sweep rebuilds rungs, not PMI, and
  a known file's hash skips the kernel, so nothing re-reads a stored file for it yet. Fixed since goal 4
  (`bc4f06e`): a worker reads an older CAD part's tree, entities and PMI again as it starts.

**Early, 2026-09-14: section plane.** The viewer cuts the part along X, Y or Z, anywhere across its
box, and keeps either side (`SectionBar`, and `sectionPlane` in `viewer-math.ts`). The cut clips the
part's material. three's raycaster ignores clipping, so a pick and the wall-thickness ray count a
hit only on the side still drawn (`kept`).

Checked in Chrome on SwiftShader, on a natively run stack built from `148e73a`, against
`flange-dn40-lp-3310-02.stl`, 16 mm thick. Wall thickness was clicked at 81 points on a 9 × 9 grid
over the view, once uncut and once with a cut at Z = 8 mm:
- 26 points met the part uncut. The 5 whose picks both lay below the cut read the same with it, to
  the last digit. The 21 that had landed on the removed half met nothing.
- Of all 81 clicks with the cut on, none picked a point above it.

What it does not do:
- **The cut is open.** Behind it, only surfaces facing the viewer are drawn and can be picked, so a
  cut solid reads as its outline and the walls of its holes rather than as a filled face.
  - A cap needs the stencil buffer.
  - Drawing back faces as well would need picks kept off them, since their normals point away
    from the viewer.
- **One mesh.** A cut together with an assembly's hidden parts, and a STEP part's exact readings
  under a cut, need OCCT, which this check did not have.
- **The first cut in a session compiles a program** for the clipped material, and how long that
  takes was not measured. Turning the cut off, or leaving the part, should cost no compile on the
  next open.
  - three 0.186 keeps each material's programs by configuration until the material is disposed
    (`WebGLRenderer.getProgram`), and the session's material never is.
  - That was read from three's source, not timed.

**Early, 2026-09-14: saved filters.** The grid's filters (search, category, format, material and
tag) save under a name per library (`saved_filter`, `0023`). They are listed in the grid's rail
above the facets, and the one the grid is showing is marked.

Checked in Chrome on a natively run stack built from `6e59072`, over the six example parts with two
of them tagged `stock`:
1. Filtered to `stl` and `stock`, the grid showed two cards. Saved as "Stock STL", the filter was
   listed and marked.
2. With the filters cleared, all six cards showed, and the filter was listed and not marked.
3. Reopened from the list, the URL read `?format=stl&tag=stock`, the same two cards showed, and it
   was marked again.
4. It was still listed after a reload.
5. Once removed, it was gone from the list and from the API.

What it does not do:
- **No users.** A library's saved filters are everyone's who opens it.
- **A saved category does not follow its deletion.** A filter saved on a category that is then
  deleted still opens to it: an empty grid saying nothing is filed in that category yet, though
  the category is gone from the tree.
- **No rename or reordering.** To change one, remove it and save again. *(Overtaken: both shipped with
  `ce894a6` — `PATCH /api/libraries/{library}/filters/{filter}` renames and `…/move` reorders.)*

**Exit:** keep a part's source URL with a title and licence typed in, and an image fetched from a pasted
image URL; export a 40-part assembly as a bundle another user can import with full lineage intact.
Rewritten 2026-09-15 by the owner's answer, since OpenGraph fetching is out (FEATURES §6). The first clause
is met. The bundle is met for 40 mesh parts, and in goal 4's stage 2 for an OCCT assembly of 200 placed
parts, exported and imported with its lineage identical; read as the exit met, without the owner.

---

## Open points, 2026-09-15

These were swept from this file's records, FEATURES and DATA, and checked against the code at
`4aaef44`.
- **Exits.** Phases 0–3 are met. Phase 4's and Phase 5's are not. *(Overtaken: Phase 4's was met on
  Linux in goal 4's stage 8 and what remains of it needs a macOS or Windows machine; Phase 5's was
  rewritten to what already works, and is met.)*
- **Features.** Of the Phase 1–5 feature rows, 36 are done, 7 are partial and 8 are missing.

**Goals, run in this order.** Each goal is one long `/goal` session with its own file under
`docs/superpowers/plans/`, and keeps its record below as it merges. Goals 1–6 are merged. Goals 4–6 were planned after goal 3's code review, from the owner's answers
below.

| Order | Goal file | Holds |
|---|---|---|
| 1 | `2026-09-15-phase-4-slice-2-goal.md` | overlay diff; `lapidary://` and launching a tool; render cache and quarantined directories in the storage view; slice 1's debts; bundles if time remains |
| 2 | `2026-09-15-correctness-debt-goal.md` | batched access tracking (DATA §1.4); phantom bytes in the purge and sweep reports; two jobs racing onto one new path; re-parenting a category; tests never seen failing; the untimed drop path, tree fan-out and link open |
| 3 | `2026-09-15-local-product-goal.md` | custom fields; Turkish search; saved-filter rename, reorder and deleted categories; a capped section cut; watched-folder ingest through the agent; bundles if slice 2 did not reach them |
| 4 | `2026-09-15-occt-goal.md` | the OCCT image and a real kernel beside the native stack; fixture timings, the assembly's section cut and bundle; CAD derivatives on demand; face and edge counts; snapping to cones, spheres and tori; PMI in the view; explode view; Phase 4's exit on Linux; the `Target` trait if time remains |
| 5 | `2026-09-15-materials-and-mass-goal.md` | editable materials; density per material; mass; centre of mass; number ranges and counts per choice for custom fields |
| 6 | `2026-09-15-performance-debt-goal.md` | grid sort off the part row; the job index; idle warm-up loads code only; lazy folder and assembly trees; bundle planning in one query; a file that fails every attempt; watch and symlinks; the menu beside a dialog; the agent's lock test; step 10's manifest; two measurements; housekeeping |

**Decided by the owner, 2026-09-15.**
- **Tiering.** Source tiering is retired, and library files stay raw (DATA §1.2, §1.3).
- **OCCT and FreeCAD wait.** Checks stay on mesh parts with the mock kernel.
- **macOS and Windows watchers** wait for a machine to run them on.

**Decided by the owner after goal 3's code review, 2026-09-15.**
- **Build the OCCT image now** (goal 4). Only its stages are built, after `df -h /` shows 15 GB free, and
  only its own leftover `occt-test` images are removed.
- **STEP timings run on the repo's fixtures**, since the STL corpus holds no STEP or IGES file. Real-file
  timing stays open.
- **The owner installs FreeCAD** for Phase 4's exit.
- **Phase 5's exit is rewritten** (below): typed title and licence, not OpenGraph.
- **Mass:** a density per material, typed in, and a part's material editable like its tags; a file's
  material fills it only while nobody has typed one. Mass is always ≈.
- **The grid's idle warm-up loads the viewer's code only**; the renderer starts on hover.
- **Custom fields get number ranges and counts per choice.**
- **`lapidary up` stays a stub** until the managed-local or Tauri work.
- **The local commits stay unpushed** (210 on 2026-09-15). *(No longer true: goals 1–6 were pushed at
  02:18 on 2026-09-16, leaving `origin/main` at `07b78fc`. A goal is pushed once it merges, when the
  owner asks for it.)*

**Blocked, and what unblocks each.**

| Unblocked by | Items |
|---|---|
| Real-world STEP files on this machine; OCCT itself was **built in goal 4**, which did the rest of this row | Timing Phase 0 and Phase 2 on real STEP files and assemblies; datums no tolerance refers to (OCCT's reader creates only a datum a tolerance refers to) |
| Licence-clean AP242 files from other CAD tools. Phase 4's exit on Linux, which needed FreeCAD, was **met in goal 4's stage 8** | AP242 files written by other CAD tools |
| A macOS or Windows machine | The FSEvents and `ReadDirectoryChangesW` watchers, the Windows overflow rescan, and the rest of Phase 4's exit |
| Phase 8 | The lifecycle facet, per-user saved filters, auth on locks, `lapidary worker` |

**Open questions, answered 2026-09-15.**
- **Phase 5's exit** is rewritten to what already works; see Phase 5.
- **Mass and centre of mass:** goal 5, with a density per material entered by hand.
- **`lapidary up`** stays a stub.
- **A grid visitor who never opens a part** will load the viewer's code but no WebGL context: goal 6,
  stage 3.
- **Unpushed commits** stay local, by the owner's answer. *(Reversed 2026-09-16: goals 1–6 are on
  `origin/main`, and a goal is pushed once it merges, when the owner asks.)*
- **Old housekeeping:** goal 6, stage 13, rechecks `storage/` (155 MB, now mode 755) and the
  `lapidary_lapidary-blobs` volume read-only, and asks before removing anything.

### Goal 2: correctness and debt (2026-09-15)

- **Goal file:** `docs/superpowers/plans/2026-09-15-correctness-debt-goal.md`.
- Merged locally, not pushed. This record is the goal's ledger.

**Batched access tracking** (`812567e`).
- **Recording.** A read records its blob in `lapidary_db::Touches`, in the api process.
- **The flush** runs every five minutes, and once when the server stops. It is one
  `UPDATE … FROM unnest`, writing only rows more than a day stale.
- **What went.** `PgBlobs::touch_blob` and its `UPDATE` per read.
- **Tests:**
  - A flush writes only the blobs that were read.
  - 300 reads of one blob are one write.
  - A row read today is not rewritten; one two days stale is.
  - Mutation: dropping the day filter was caught by both the db test and the api test.
  - The blob and download tests now flush before they read the column.
  - "A second read moves the timestamp forward" became "a second read the same day writes nothing",
    which is what §1.4 asks for.
- **Not measured:** how long a flush takes on a real corpus.

**Phantom blob bytes** (`5da147f`).
- **The cause.** A blob row's `stored_bytes` describes its content-addressed copy. Ingest, a revision
  and `migrate_storage` still wrote a filed file's size onto the blob row of a hash that had no such
  copy, so purge, the sweep and the instance figure counted a phantom copy beside the real model file.
- **The fix.**
  - Those writers write 0.
  - Migration `0026` corrects the rows already written.
  - Purge now counts the model files it quarantines, once each.
- **Test:** a filed source plus one rung; purge, the instance figure and the sweep must all report the
  bytes that leave the disk.
  - Seen failing first: the instance figure counted 11,484 bytes for 7,388 on disk.
  - Mutation: writing the file's size onto the blob row again was caught.
- **Checked live** on the native stack's database, against parts imported by the bundle check.

| Step | Result |
|---|---|
| Old build: purge of a two-revision filed part | Reported 0 bytes, though its two model files went into quarantine |
| New build: migration `0026` | 86 blob rows now hold no copy |
| New build: purge of another two-revision part | 2 files and 60,968 bytes (2 × 30,484); the instance quarantine figure rose by exactly 60,968 |

- **Under-counts, recorded:** a 3MF upload's staged copy under `blobs/` is real, but reads as phantom
  to the migration and becomes 0.

**Two jobs, one new path** (`455609b`).
- **The race** (slice 1 spec §3.3). Two jobs with different bytes both found no part at one path.
  - If both resolved the same directory, the loser's `put_at` renamed its file over the winner's.
    Its insert then failed, and it settled as `skipped`.
  - If the winner's directory came first, the loser took a disambiguated one, and still settled as
    `skipped`, beside an orphan copy.
- **The fix.**
  - `SourceStore::put_new_at` hard-links its temp file to the name, which fails if the name is
    taken. Only a new part's file uses it. `metadata.json`, a revision's file and the migration
    still replace.
  - Other bytes already at the path are left alone, and the job is retried. The same bytes are this
    file, left by an attempt that stopped before its row, so they are used as written.
  - A lost insert with other bytes reaps the loser's own file, and the job is retried. The retry
    reads the winner's part: `unkept` in a hobby library, a revision in a controlled one. The same
    bytes still settle as `skipped`.
- **Tests:**
  - Seen failing first:
    - other bytes already at the path were replaced, reported `Ingested`;
    - a loser held in the kernel while the winner filed was `skipped`, in both library modes.
  - `put_new_at` refuses an existing file and leaves no temp file. Seen failing against a stub.
  - Mutation-checked, all caught:
    - the hard link swapped for a rename;
    - the same bytes refused;
    - the loser keeping its own file;
    - other bytes skipped.
- **Decided without the owner:**
  - The loser decides again by being retried, not inline, since the winner may not have committed
    yet. A lost race costs one of the job's three attempts.
  - A race's rungs are never reaped, since the winner may serve the same ones. A loser's own rungs
    stay on disk with no row.
  - A filesystem that refuses hard links (FAT, exFAT, some network mounts) gets a check then a
    rename. That narrows the race to the gap between them and does not close it, marked
    `ponytail:`, with `renameat2(RENAME_NOREPLACE)` as the upgrade. No test covers that fallback.

**Re-parenting refused** (`ae4c298`).
- **The route.** `PATCH /api/folders/{id}` answers `400 cannotMove` to any `parentId`, `null`
  included, before it writes anything.
  - A name sent beside it is not applied either.
  - The message says what to do instead: move the category's models.
- **What went:**
  - `renamedAfterMove`;
  - the `wouldCycle` refusal;
  - the route's move-then-rename branch, which no client ever reached.

  `parentId` is gone from the TypeScript `FolderPatch`, so no client here can send one.
- **What stays:** `PgFolders::reparent`, its cycle check and its tests, for when each folder stores
  its own directory path (DATA, "Re-parenting a category").
- **Tests:**
  - A move carrying a rename, and a move to the root, are both refused, and the tree is unchanged.
    Seen failing first, as a 200.
  - The cross-library refusal is now tested through create, the only route left that reaches it.

**Slice 1's revision and lock tests, seen failing** (no code change). For each test, the line it
guards was broken once, the test run, and the line restored. All eight failed as expected, so none
needed a `test/` branch.

| Test | Line broken | Failed with |
|---|---|---|
| `a_revision_goes_on_top_and_the_previous_file_is_set_aside_under_its_own_label` | the aside path takes the new label | `revisions/2/` where `revisions/1/` was expected |
| `a_parent_that_is_no_longer_current_is_a_conflict_and_moves_no_file` | the stale-parent check skipped | no conflict returned |
| `a_failed_file_move_records_nothing` | a failed move commits | 2 revisions where 1 was expected |
| `a_part_deleted_while_its_change_was_measured_is_not_revised` | the deleted-part filter dropped | the deleted part revised |
| `a_part_is_checked_out_once_and_the_next_asker_is_told_by_whom` | a held lock ignored | the second check-out errored instead of naming the holder |
| `a_hobby_library_and_a_missing_part_have_nothing_to_check_out` | the hobby refusal skipped | `Taken` in a hobby library |
| `only_the_held_lock_checks_in_and_then_the_part_is_free` | check-in without `released_at IS NULL` | a second check-in succeeded |
| `a_forced_release_is_recorded_as_forced_and_by_whom` | `forced = false` | `(false, "jonas@laptop")` |

**Measurements** (no code change).
- **The stack:** `lapidary-server` (`mock-kernel`, debug build) as `api` on 8080 and `worker` on
  8081, with `vite preview` in front.
- **Data:** a scratch database, and headless Chrome with a throwaway profile, driven over CDP.
- **The scripts** stay out of the repository, in `target/goal2-check/`.

*Phase 1's drop path.*
- **The corpus.** The 150-file corpus the Phase 1 exit ran on (`/home/jbo/lapidary-ingest-real`) no
  longer exists. The stand-in is the first 150 uniquely named STLs between 20 kB and 3 MB in the
  owner's STL corpus, 270,719,950 bytes. These figures do not compare file for file with the 3.124 s
  scan.
- **How.** `DOM.setFileInputFiles` handed the folder to the grid's `webkitdirectory` input. Handed
  a list of files instead, that input silently does nothing. Each phase is read from the page's
  own requests, and the batch's `startedAt` and `finishedAt` from the API.

| Phase | Time |
|---|---|
| BLAKE3 in the browser, 150 files | 826 ms |
| Probe, to the first chunk sent | 82 ms |
| Transfer, over loopback | 913 ms |
| The commit route | 9,808 ms |
| The batch, started to finished | 19,895 ms |
| **Folder handed over, to the batch finished** | **31,519 ms**: 150 ingested, 0 failed |

- **"Interactive immediately", timed.** While the batch ran, the grid's search was typed once a
  second.
  - 43 round trips: median 18 ms, p95 85 ms, max 117 ms, all 200.
  - With the worker idle afterwards: median 51 ms, p95 101 ms. Slower, because the library by then
    held 150 parts with their thumbnails inline.
- **Found, not fixed:** the commit route verifies and stores each staged file in turn, inside the
  request. That is `store_staged`, then `put_file`: BLAKE3, then zstd. It runs on the async runtime,
  not in `spawn_blocking`. At 9.8 s it is nearly a third of the drop, and the largest phase before
  the worker starts.
  - **Fixed since** (goal 3's open points, `588b0ca`): the files are stored in parallel on the blocking
    pool, and the commit took 1.5 s on the same 150 files.

*The folder tree's fan-out.*
- **How.** Categories were created through `POST /api/libraries/{id}/folders` into fresh libraries,
  flat and as a ten-way tree (depth 2 to 4).
  - The tree fetch was timed from Node, median of 10.
  - First render runs from navigation start to the frame where the sidebar holds a row for every
    category, median of 3.

| Categories | Shape | Tree fetch | Response | First render |
|---|---|---|---|---|
| 100 | flat | 2 ms | 12 kB | 53 ms |
| 100 | ten-way | 2 ms | 15 kB | 60 ms |
| 1,000 | flat | 11 ms | 122 kB | 127 ms |
| 1,000 | ten-way | 13 ms | 156 kB | 131 ms |
| 10,000 | flat | 111 ms | 1.2 MB | 1,389 ms |
| 10,000 | ten-way | 119 ms | 1.6 MB | 1,676 ms |

- **Where it degrades:** between 1,000 and 10,000 categories.
  - The fetch grows with the count, and barely with depth, so the recursive CTE is not the ceiling
    at these sizes.
  - The sidebar puts every category's row in the page at once, and at 10,000 that first render
    takes more than a second.
- **Nothing changed.** A library with thousands of categories would want a lazily rendered tree
  before it wants a closure table.

*A link open.*
- **How.**
  - Nine runs per renderer. Each run is a fresh profile that opens one part cold, then the next
    part warm.
  - The split comes from Resource Timing and the viewer's `lapidary:viewer-first-frame` mark.
  - One Chrome trace per renderer.
  - `WEBGL_debug_renderer_info` confirmed both renderers: SwiftShader, and the RTX 3060 Ti through
    ANGLE's OpenGL backend.
- **Not comparable with the addendum.** These parts are small bases, not the six example parts.
- **Every figure below is a median, measured from navigation start.**

| Navigation start to | SwiftShader, cold | GPU, cold | SwiftShader, warm | GPU, warm |
|---|---|---|---|---|
| HTML received | 126 ms | 121 ms | 4 ms | 3 ms |
| Part fetch sent (it takes 5 to 8 ms) | 165 ms | 158 ms | 28 ms | 23 ms |
| Viewer chunk sent (1 to 13 ms) | 341 ms | 377 ms | 35 ms | 28 ms |
| First rung sent (3 to 4 ms) | 611 ms | 678 ms | 83 ms | 67 ms |
| **First frame** | **671 ms** | **706 ms** | **114 ms** | **76 ms** |

- **A cold link stays over 400 ms on both renderers.** A warm one is well under.
- **Rung transfer and decode do not dominate.**
  - A rung takes 3 to 4 ms to arrive.
  - From its arrival to the first frame takes 59 ms on SwiftShader and 26 ms on the GPU.
  - So L0 and L1 stay unquantized.
- **The largest block is the viewer's shader warm-up,** 270 to 300 ms between the chunk being sent
  and the rung being asked for.
  - The part page calls `warmViewer()` as it mounts.
  - In the GPU trace that block is one task on a fully busy main thread. 225 ms of it is a
    synchronous wait on the GPU process, inside `GLES2::GetGLError`.
  - The log says this Chrome has no `KHR_parallel_shader_compile`.
  - Nothing changed. That warm-up is what made a GPU link 374 ms faster in the addendum, and
    compiling after the rung would spend the same time before the first frame.
- **Not established:** the 170 to 210 ms between the part fetch returning and the viewer chunk
  being sent. The traced run cannot answer it: `vite preview` held its part fetch for 230 ms, a
  stall no other run had, and its main thread was idle.

**Review fixes** (`b8ef753`).
- **What was reviewed.** A fresh reader went through the goal's four code changes. Phantom bytes and
  the re-parenting refusal were clean. The other two had five findings, and four are fixed here.
- **The race fix: an adopted file could be reaped.**
  - **What happened.** A job that adopts identical bytes (step 8) could commit a row naming a file
    that the job which wrote it then reaped, because that job's own insert had failed for another
    reason.
  - **The fix.** A job now reaps its own file only when no live part at its path names that file. If
    that check's query fails, the file stays.
  - **The other side.** The adopter also writes the file back if it is gone after its commit.
  - **Both narrow the window without closing it,** marked `ponytail:`. A lock across both jobs would
    close it.
  - **No test.** The window sits between one job's write and another's commit, which no test can reach
    without a hook.
- **The race fix: an orphan copy.**
  - **What happened.** A lost race with the same bytes, after writing under the disambiguated name,
    settled `skipped` and left that copy behind.
  - **The fix.** The copy now goes, by the same check.
  - **Test:** a loser held in the kernel, with the same bytes, leaves no copy. Seen failing first, with
    "the loser's copy … is left".
- **Access tracking: reads lost at shutdown.**
  - **What happened.** The last flush ran as soon as the signal arrived, while requests were still
    draining. It did not run at all when `serve` returned an error.
  - **The fix.** `main` now flushes after `serve` returns, however it returned.
  - **No test:** this is the server binary's shutdown path.
- **Access tracking: Free cache space.**
  - **What happened.** It read `last_accessed_at` without the reads the api still held in memory, so a
    part opened within the flush interval could lose its L1 and L2.
  - **The fix.** It now flushes first, and refuses if that flush fails.
  - **The storage figure flushes too, on a `GET`, deliberately.** A failure there only warns, because
    the figure is still worth showing.
  - **Test:** open an aged part, then free cache space with no explicit flush; the L1 stays. Seen
    failing first, as `removed: 1`.
- **Recorded, not fixed: a file that fails every attempt.**
  - **The state.** A controlled part in a disambiguated directory is revised, then purged. Its newest
    file then waits at that path, in quarantine, for 30 days.
  - **Why it fails.** Dropping the part's first revision back at the same source path resolves to the
    same directory and finds other bytes there. Every scan fails its three attempts until the sweep
    removes those bytes.
  - **Why that is better than before.** Before the race fix, the write replaced those quarantined bytes
    without a word, so a visible failure is the better of the two.
  - **What would fix it:** when the bytes differ and no part row exists at the path, take a longer
    disambiguated name.
- **No mutation runs.** Both new tests were seen failing first, which the goal accepts in their place.

### Goal 3: the local product (2026-09-15)

- **Goal file:** `docs/superpowers/plans/2026-09-15-local-product-goal.md`.
- Merged locally, not pushed. This record is the goal's ledger.

**Preflight.** The test database was up, and `cargo deny check` was green on `main` (the gate's
`deny` step on `b31ad4f`).

**The spec** (`bc0a464`): `docs/superpowers/specs/2026-09-15-local-product-design.md`.
- It settles all five stages from the goal's defaults, with 15 decisions made without the owner.
- **Checked on `postgres:18` before building on it:**
  - A STORED column may use `to_tsvector(regconfig, …)` over its own row's config.
  - Over 22 real inflection pairs, the `turkish` config matched 12. The `ILIKE` search already there
    covers the prefix cases, so there is no prefix matching.
  - Capital I folds the English way under `en_US.utf8`. Recorded, not fixed.
- **A listing-only poll over the STL corpus** took 109 ms cold and 12 to 13 ms warm.
- **DATA:** §3.3, §3.5 (amended to one GIN index), §3.6 and §6.2 carry the decisions.

**Custom fields** (`2484c17`).
- **Schema.**
  - `custom_field` (`0027`).
  - Values under `part.metadata_json->'custom'`.
  - One GIN index over that object, `jsonb_path_ops`, and filters written as `@>`.
- **Rules.**
  - Keys are `[a-z0-9_]{1,40}` and never renamed.
  - Kinds are text, number and choice.
  - A library holds 32 fields, 8 of them offered as filters, counted under the library's row lock.
  - An option some part holds is not removed.
  - A removed field's values stay.
- **API.**
  - Routes: `GET` and `POST /api/libraries/{id}/fields`, `PATCH` and `DELETE …/fields/{key}`, and
    `PUT /api/parts/{id}/fields/{key}`.
  - The grid, its facets and saved filters take `field` and `fieldValue`, and refuse a field not
    offered as a filter.
  - The part detail carries `custom`.
  - `set_metadata` now merges `cad` instead of replacing the object, so a value survives the file's
    own statement.
- **UI.**
  - A Fields dialog in the library menu.
  - A Fields section on the part page.
  - A filter for each offered field beside the facets, carried in the URL.
- **Tests:**
  - **db:**
    - the cap of 8;
    - a duplicate key;
    - an option in use;
    - a removed field's values;
    - `set_metadata` leaving `custom` alone;
    - the `@>` filter through page, sort, search and a facet.
  - **api:**
    - a number field refusing "twelve";
    - a choice narrowing the grid, the facets and a saved filter;
    - a field not offered as a filter;
    - key and option checks;
    - a removed field.
  - **web:**
    - a refused number shown in the server's words, then 12 kept;
    - a key proposed from a Turkish label.
  - **Mutation-checked instead of seen failing first,** since they were written with the code. All six
    were caught:
    - the cap;
    - the option guard;
    - `set_metadata`'s merge;
    - the grid's predicate;
    - a number field's type check;
    - the filter check.
- **Browser check,** on the native stack in headless Chrome, through the UI only. No page errors.
  1. Supplier (a choice, offered as a filter) and Stock count (a number) were defined in the dialog.
  2. They were set on two example parts' pages: `hex-spacer-m4x20-lp-2145-01` got Misumi and 12, and
     `flange-dn40-lp-3310-02` got Hoffmann.
  3. The grid, filtered by Supplier → Misumi, showed one card. Its URL carried
     `field=supplier&fieldValue=Misumi`.
  4. The filter was saved as "From Misumi".
  5. Reopened from the unfiltered grid, it showed the same one card.
- **Noticed, not changed:** the library menu stays open beside a dialog it opened, as it already does
  for a new library.
- **Not in this stage** (spec §1.5):
  - number ranges;
  - facet counts per value;
  - `metadata.json`, which learned an edited value only on its next rewrite; fixed since (`fd3c018`).

**Turkish search** (`aad407e`).
- **Removed since** (`8bb5ea4`, migration `0031`), at the owner's word. What follows is what was built.
- **Schema** (`0028`).
  - `library.language`, `simple` or `turkish`.
  - `part.search_config`, copied from the library by the insert that makes a part.
  - `part.search` recomputed over it with `SET EXPRESSION`, as `0022` did. The column stays STORED
    and its index stays.
- **Queries.** Search and the three facets build their `tsquery` with the library's own language.
  The `ILIKE` substring search is unchanged.
- **API and UI.** `POST /api/libraries` takes `language`, defaulting to `simple`, and refuses an
  unknown one. The create-library dialog asks for it.
- **Tests:**
  - **db:**
    - a Turkish library finds "Şaft yatağı kapağı" by "yatak kapak" and by "yataklar kapakları";
    - a `simple` library finds it by neither;
    - the part holds its library's config;
    - a facet counts what search finds.

    Seen failing first: while the queries still used `simple`, the inflected query found nothing and
    the facet counted 0.
  - **api:** a library made with `turkish`, `simple` when none is asked for, and an unknown language
    refused.
  - **web:** the dialog sends the chosen language. Mutation-checked: dropping it was caught.
  - The existing search tests ran unchanged.
- **Corrected in the spec:**
  - The column is not dropped and re-added.
  - The base-form query passes before the change, so the inflected one is the test.
  - No move writes `search_config`, so there is no move test.
- **No browser check.** The goal names tests and the dialog choice for this stage.
- **Not in this stage:**
  - changing a library's language after it is made;
  - capital I under `en_US.utf8`, recorded in the spec's §2.1.

**Found by the gate, and not reproduced** (`621f57f`).
- **What failed.** The Turkish search branch's first gate run failed one test,
  `losing_the_race_for_a_file_is_a_skip_rather_than_a_failure`. Both concurrent jobs ingesting one
  file succeeded, and neither was `skipped`.
- **The reasoning.** The only outcome left is `unkept`. Step 3b gives it when step 3 asked before the
  other job committed and step 3b read after. Two queries leave that window open.
- **The guard.** Step 3b now skips a part whose current revision already holds these bytes, which is
  step 3's own answer. No other outcome changes.
- **Not reproduced.** Without the guard the test passed 30 runs alone and 10 runs of the whole handler
  file, and it passed as many with the guard. The guard rests on the reasoning, not on a measured fix.
- **Next time.** The test now prints both outcomes when it fails.

**Saved filters, finished** (`ce894a6`).
- **Order** (`0029`).
  - `saved_filter.position`, backfilled in the order filters were made.
  - A new filter goes last.
  - A move swaps one place under the library's row lock, renumbering first, and does nothing at either
    end.
- **Rename.** `PATCH /api/libraries/{library}/filters/{filter}`, by the rules a new filter's name
  follows, and still unique in the library.
- **A deleted category.**
  - The list route reports `folderGone`. It is read on every list, so a restored category clears it.
  - The list marks the filter.
  - A grid opened on a category the live tree does not hold says the category was deleted, and offers
    the same filters without it, instead of an empty grid.
  - The check is the grid's, so an old link is covered too.
- **Tests:**
  - **db:**
    - the list in saved order;
    - rename, and a taken name;
    - moves in the middle and at both ends;
    - a deleted category marked, and a restored one not.
  - **api:**
    - rename, a taken name, and an unknown filter;
    - moves up, and at the top;
    - `folderGone` after the category is deleted through its route.
  - **web:**
    - rename and move send their requests;
    - the arrows at either end are disabled;
    - the mark shows;
    - the grid's notice clears only the category.
  - **Mutation-checked, all seven caught:**
    - the list order;
    - the move's swap;
    - the deleted-category mark;
    - rename's taken-name refusal;
    - the API's `folderGone`;
    - the grid's notice;
    - the up button's direction.
- **Browser check,** on the native stack in headless Chrome. No page errors.
  1. A category, and a flange filed in it, were set up through the API.
  2. "Flanges in STL" and "All STL" were saved through the list.
  3. "All STL" was moved up and renamed "Every STL".
  4. The category was deleted, and the list marked "Flanges in STL".
  5. Opening it showed the notice, not "Nothing filed here yet".
  6. The notice's way out dropped the category, kept `format=stl`, and showed the 5 parts left.
- **Found by the browser check, and fixed.** Beside the mark, the filter's name was cut to "Flang…" in
  the narrow list. The mark now sits under the name, and the name shows in full.

**A capped section cut** (`13fd3bf`).
- **The cap** uses three's clipping-stencil technique, over the current rung.
  - The renderer now asks for a stencil buffer, which three 0.186 no longer gives by default.
  - Each mesh gets two stencil passes sharing its geometry, clipped by the section's plane: back faces
    count up, front faces count down. Neither writes colour or depth, and a raycast passes through
    them.
  - A flat plane on the cut, placed by `capPlacement`, is drawn where the count is not zero, in
    `0xc4665a`.
  - Draw order: the stencil passes, the cap, the part, the ghost, the marks.
- **Only closed meshes.** A part whose `isWatertight` is not `true` gets no cap. The section bar says
  why, in words that tell "the mesh is open" from "whether it is closed was not measured".
- **Not picked, and not on the ghost.** The cap lies outside the model that picks and wall rays are cast
  at, and the ghost stays uncapped.
- **Tests:**
  - `capPlacement` puts the cap on the cut, over the whole box, whichever side is kept and whichever
    axis.
  - The bar's note for an open mesh, for an unmeasured one, and none for a closed one.
  - Mutation-checked, both caught: the cap left at the box's middle, and the note suppressed.
- **Browser check,** on SwiftShader with the native stack, cutting the flange at Z = 8 mm:

| | Result |
|---|---|
| Cap-coloured pixels: uncut, cut, off, cut again | 0, 21,567, 0, 21,567 (of 350 × 350) |
| The bore, at the middle of the cap's ring | 0 of 49 sampled pixels cap-coloured |
| Shader programs linked: by the first cut, by cutting again | 4, then 0 (2 before cutting) |
| Click to the next frame: first cut, cutting again | 41 ms, 21 ms |

  - Programs were counted by wrapping WebGL's `linkProgram` from outside the page, so nothing in the
    product exposes its renderer.
  - The screenshots show a brick-coloured ring with the bore and all four bolt holes open.
  - No page errors.
- **Not checked: a part hidden in an assembly.** Its stencil passes draw the whole mesh, so a cap likely
  shows across a hidden part's section. Cutting assemblies still needs OCCT.
  - **Fixed since** (`8a1c239`): the passes leave a hidden part out. Seeing it in a browser still needs an
    assembly, and so OCCT.

**Watched-folder ingest through the agent** (`f737b6b`).
- **The command:** `lapidary watch <folder> --library <id>`, on Linux.
  - Every 2 s the folder is listed recursively, without following symlinks.
  - DATA §6.2's ignore list applies whole. What a model file is now lives in `lapidary-core`, so the
    scan and the agent read one list.
  - A change settles for 2 s and is hashed before anything is believed. A hash equal to the one last
    sent is not a change.
- **Uploads.**
  - The probe, the 8 MiB chunks and the commit came out of check-in, which now shares them. Watch
    sends no lock.
  - Files that settle in the same poll go up together, in uploads of at most 64 MiB each, so a first
    run over a large folder does not hold it all in memory.
  - The source path is the file's path under the folder.
  - The agent prints the batch's counts, and each failure with its path.
- **A deletion** is printed once and forgotten. Nothing is sent.
- **State:** `$XDG_STATE_HOME/lapidary/watch-<library>.json` keeps each path's size, mtime and BLAKE3
  as last sent. Nothing is written inside the watched folder. A first run uploads the whole folder,
  and the probe skips the bytes the server already holds.
- **The ceiling,** marked `ponytail:`, is the spec's measurement above: 12 to 13 ms a poll, warm, over
  the corpus's 2,778 files. `notify` replaces the poll when a tree is large enough for that to matter.
- **Tests:**
  - the ignore list;
  - source paths, nested, and never leaving the folder;
  - a deletion that sends nothing;
  - after a restart, an unchanged file sends nothing, and a file changed while stopped is hashed;
  - uploads split under 64 MiB;
  - a model file known by its extension in any case.
  - Mutation-checked, all 7 caught: `.lck` dropped from the ignore list, a `..` skipped instead of
    refused, the deletion filter inverted, deleted paths sent, every file starting unseen after a
    restart, an upload's running total ignored, and extensions compared case-sensitively.
- **Check,** on the native stack with the mock kernel. A copy of `example/parts` in `target/` was
  watched into a new controlled library:

| Step | Result |
|---|---|
| Start, with no state | all 6 files in one upload: ingested 6, parts listed 3.1 s after start |
| Add `hex-spacer-m4x30-lp-2146-01.stl` | ingested 1; 7 parts, 3.6 s after the copy |
| Change `hex-spacer-m4x20-lp-2145-01.stl`, bore 4.2 → 4.5 mm | revised 1; revision 1 → 2, 4.7 s after the copy |
| Write `flange-dn40-lp-3310-02.stl.tmp` | nothing printed or sent in 10 s; 7 parts |
| Delete `vee-block-lp-3072-02.stl` | printed once; the part is still on the server; 7 parts |
| Restart over the same state | nothing printed but the start line in 12 s; 7 parts |

  - The state file named the six files still present, and the watched folder held only the files put
    there.
- **Found by the review, and fixed below:** a file the library refused, such as a change to a part
  checked out to somebody, was recorded as sent, so neither the next poll nor a restart sent it again.

**Bundles** (the goal's stage 7). Slice 2 shipped export (`da9ff39`) and import (`4d3e05c`), so this goal
builds nothing for them.

**The review.** A fresh reader went over `bc0a464..f737b6b`. It found five defects and one minor one, and
each was checked against the code before anything changed.
- **Fixed:**
  - **A refused file was recorded as sent** (`3c3ce5f`). `lapidary watch` recorded every file of an accepted
    upload, the ones the batch failed included.
    - Now a refused file stays out of the state and is sent again after 5 minutes, sooner if it
      changes, and on a restart.
    - Refusals are matched by path. When the batch lists fewer failures than it has, or a failure names
      a path not sent, the whole upload counts as refused, and the probe skips what the server holds.
    - Tests: a refused file is not recorded, and is sent again only once the wait is over; failures
      that cannot all be matched refuse the whole upload. Mutation-checked, all 4 caught.
    - A test pins that a failed upload names its path, which the matching reads. It passed before any
      change, because an upload's payload already writes `source_path` as `path`.
    - **Check,** on the native stack. The flange was checked out, then changed in the watched folder.
      The refusal was printed with its path, the state kept the old hash, and the part stayed at
      revision 1. After check-in and a restart of the watch, the change went up: revised 1, revision 2.
  - **A field filter the library no longer takes broke the grid** (`d9d3147`). A saved filter or link naming
    a field no longer offered as a filter, or a value that no longer fits it, is refused by the server.
    - The grid said "check that the api service is running", which was untrue. The facets failed with
      it, and the facets are where the filter is cleared.
    - Now the grid says the field no longer filters it, and offers the same filters without the field,
      as it does for a deleted category. The server's refusal is unchanged.
    - Test: the notice shows instead of the failure line, and its way out clears the field. With the
      check disabled, the test fails.
  - **An option only removed parts hold** (`2450275`). The refusal said to change those parts' values, which
    a removed part does not allow. It now says how many are removed, and to restore them first.
    - Removed parts still count, because a restored part brings its value back.
    - Test: a removed part holding the option. With removed parts not counted, the test fails.
  - **The minor** (`d9d3147`). A field's filter box kept old text after the filter was cleared or another
    was applied. It is now keyed by the value in force.
- **Recorded at first, and fixed afterwards** (see the open points below): setting a value raced
  removing its option, and a field defined again under a removed field's key adopted its values whatever
  their kind.

**The open points.** The goal stayed open on the two findings above and on the known gaps. Each is built
with a test that a mutation turned red, or left with its reason.
- **Setting a value no longer races removing its option** (`6113ae2`).
  - `set_value` share-locks the field's row, reads it again, and writes only while the field is what the
    value was checked against. `update` locks the same row before it counts the parts holding an option.
  - A value that loses answers 409 `fieldChanged`.
  - Tests: a write waits for a removal's lock, then finds the field changed; a removal waits for a
    write's lock, then counts the part. Mutation-checked, all 3 caught: the share lock, the re-check and
    the removal's lock.
- **A field defined again takes back only the values it can show** (`6113ae2`). Values it could not show
  refuse the key with 409 `valuesDoNotFit`, naming how many parts hold them. Nothing is converted or
  removed.
  - Test: text values refuse a choice and a number under their key, and come back under a choice that
    offers them. Mutation-checked.
- **A section's cap leaves out a hidden part** (`8a1c239`). The stencil passes share each mesh's geometry
  but kept a single material, and three draws a mesh's groups only for an array.
  - Test: on the scene graph, a hidden part's passes take the array its mesh draws with. Mutation-checked.
  - Not seen in a browser: an assembly needs OCCT.
- **A custom value reaches `metadata.json` when it is set** (`fd3c018`). Setting a value queues a
  `describe_part` job, and the worker writes the file again from the rows. Outcome `described`, `0030`.
  - Tests: the job writes the value and refuses another library's part; the route queues the job.
    Mutation-checked, both caught.
- **The upload commit stores a drop's files in parallel** (`588b0ca`). Each file's hashing and
  compression run on the blocking pool, as many at once as there are cores (one fewer since the code
  review below), and each set of bytes is stored once.
  - Test: 13 files, one a copy, store 12 blobs and queue 13 jobs. With copies stored twice it failed 2
    runs of 3, since that is a race.
  - Measured on the Phase 1 stand-in, 150 STLs and 270,719,950 bytes, with the api alone on a debug build
    over 12 cores. Two of the before runs were meant as after runs, but a failed build left the old binary
    in place, so they timed the old code.

| The commit route | Runs |
|---|---|
| Before | 9,849 ms, 9,552 ms, 9,709 ms, 9,666 ms |
| After, as many at once as cores (`588b0ca`) | 1,525 ms, 1,516 ms |
| At most 4 at once (`f67184c`) | 2,634 ms, 2,708 ms |
| One fewer than the cores, 11 here (`455876b`) | 1,609 ms, 1,571 ms |

- **Capital I in Turkish search: not fixed, by the owner's answer.** Asked on 2026-09-15, the owner said
  Turkish search is not needed and regular word search is fine. Spec §2.1's record stands, and nothing was
  built for it. After the code review they chose to remove Turkish search itself (`8bb5ea4`).

**The code review.** A background reviewer went over goal 3 (`ae0cdbc..80db719`), looking for code that
is wrong, redundant, or slower or larger than it needs to be. It returned 15 findings, and each was
checked against the code first. Each fix has a test that a mutation turned red, or a check that was run.
- **Turkish search, removed at the owner's word** (`8bb5ea4`, `0031`). This closed two findings.
  - `pg_upgrade` refuses `0028`'s `regconfig` column in a user table.
  - A `tsquery` built from a library's language could not fold to a constant, so it was parsed again for
    every candidate row.

  Search is `simple` again. Test: no user table holds a `reg*` type; with `0031`'s drops taken out, it
  fails on `part.search_config`.
- **Fixed:**
  - **A field's box kept the first value it showed** (`16009d4`). A value changed elsewhere and read back
    left the old draft in the box, and a blur wrote it back.
    - The draft now follows the stored value, and the row is keyed by part and field.
    - Test: saving another field reads the part again, and the box shows the new value. Mutation-checked.
  - **A field whose key is all digits lost its filter from the URL** (`9aad6eb`). Mutation-checked.
  - **Locking a library's row blocked every insert that references it** (`8bd1234`).
    - Defining a field and moving a saved filter held the row `FOR UPDATE`, which waits out every part,
      job and folder insert's `FOR KEY SHARE`.
    - They now take `FOR NO KEY UPDATE`. The two lock-order tests pass unchanged, but no test shows an
      insert getting through.
  - **Two watches into one library shared a state file** (`fd084ab`). It is now named by library and
    folder. Test on the name, mutation-checked.
  - **One stuck batch stopped a whole watch** (`9cef484`).
    - The watch now asks about each batch once a round.
    - A send the server did not answer, and a batch whose status did not arrive, wait 30 s.
    - **Check,** against an api with no worker, so no batch finished:
      - A second file was sent while the first batch was still pending.
      - After the api stopped, each batch and the new file printed one error and waited, rather than
        retrying every round.
    - The loop itself has no unit test.
  - **The probe made two queries per file, and the commit one** (`f67184c`, `ece82e0`).
    - Both now take two queries and one, whatever the manifest's size.
    - The first version matched held files by path, so one path named twice with different bytes had
      both entries answered as held. It answers per entry now.
    - Test: a held path with its own bytes, with other bytes, and its bytes under another path. Taking
      the hash match out fails it, and 6 ingest tests.
    - Into an empty library, the batched probe took 78 ms and 76 ms over the 150 files above, and 74 ms
      and 83 ms once it answered per entry. The per-file version was never timed, so there is no
      comparison.
  - **A commit could take every core** (`f67184c`, `455876b`).
    - The first fix stored at most 4 files at once. On this 12-core machine that cost about a second
      over 150 files (the table above). What it was for was never measured: how much a busy commit slows
      the rest of what the api serves.
    - A commit now stores one fewer file at once than there are cores, which gave most of that second
      back. Whether the core left over helps is not measured either.
    - Under compose's one-CPU api, `available_parallelism` is 1, so a commit there stores one file at a
      time either way. Raising that limit is a deployment decision, not made here.
  - **Every value saved queued its own description** (`28e0324`). Only one is queued while it waits; a
    running one does not count, since it may have read the rows before the value.
    - Tests: in the db, pending and running; in the api, two values give one job. Mutation-checked, both
      caught.
  - **A description could overwrite a newer one** (`f68818f`).
    - `describe_part` and the rewrite after a revision now read the manifest and write the file while
      the part's row is held.
    - Test: the read waits for a write to the part and holds its value. Mutation-checked.
    - Not held: step 10's first manifest for a new part, which is built from the ingest's own ids.
  - **A scan and a watch ignored different files** (`e9bdb1f`). By the owner's answer, a scan skips DATA
    §6.2's whole list too.
    - Test: a scan skips a `~$` file and a `.bak` folder holding a model. Mutation-checked.
    - Not changed: the watch does not follow a symlinked file, and a scan does.
  - **Bare glyphs on small buttons** (`7205a34`). `↑ ↓ ✎ ×` now come from `strings.glyphs`.
- **Recorded, not fixed:**
  - **A matching hash alone attaches stored bytes to a library** (the upload commit). By the owner's
    answer, this is recorded under Phase 8: with auth, the commit must require the bytes, or a hash the
    caller can reach.
  - **`detail()` reads custom values as text and falls back to `{}`.** Not changed: `jsonb` rendered as
    text is JSON by construction, so the fallback cannot be reached. `PgRevisions::manifest` reads
    `metadata_json::text` the same way, and says so.

### Goal 4: OCCT, and what it unblocks (2026-09-15)

- **Goal file:** `docs/superpowers/plans/2026-09-15-occt-goal.md`.
- Merged locally, not pushed. This record is the goal's ledger.

**Preflight.** The test database was up, `cargo deny check` was green on `main` (`19f2c3f`), and root had
24 GB free.

**The image, and a real kernel beside the native stack** (no code).
- **`cargo xtask verify occt`** built OCCT 8.0.1 and the bridge from source, then ran the kernel tests in
  `occt-test`. It took 849 s, of which OCCT's compile was 766 s, and all 7 tests passed.
  - Root went from 24 GB to 20 GB free. The two pinned base images were pulled as part of the build.
  - **The Phase 0 exit, again:** 113 ms for the 200-part fixture, against 111 ms on 2026-09-13. Kernel
    `occt-8.0.1-bridge-6+deflection-0.1+glb-3+cpu-1`.
- **Copied out, the kernel runs on this host.** `/opt/occt/lib` (74 MB, 148 files) and `occt-bridge` went to
  `target/occt/`.
  - The newest glibc symbol any of them needs is `GLIBC_2.38`, and the host has 2.39. The newest `GLIBCXX`
    is 3.4.33, which the host's libstdc++ has.
  - `occt-bridge version` and `selftest` pass natively with `LD_LIBRARY_PATH=target/occt/lib`.
  - **So the goal's checks run a native worker**, not the compose fallback:
    `lapidary-server --features mock-kernel,occt-kernel` as `LAPIDARY_ROLE=worker`, with `target/occt/bin`
    first on its `PATH` and `LD_LIBRARY_PATH=target/occt/lib`. `target/goal4-check/stack.sh` starts it with
    an api and `vite preview`.

**Checks on the fixtures** (no code).
- **The stack:** the api, a worker with the copied-out kernel, `vite preview` (all debug builds), a scratch
  database, and headless Chrome with a throwaway profile. The scripts stay in `target/goal4-check/`.
- **The files:** the repo's generated fixtures, not real-world files, by the owner's answer.

| Check | Result |
|---|---|
| Phase 0 exit, `verify occt` | 113 ms; 118 ms and 117 ms on stage 4's rebuilds |
| Scan of `fixtures/step` (4 STEP, 1 IGES) into a controlled library, request to finished batch | 754 ms: 5 ingested, 0 failed |
| Each STEP file saved again (its header's time stamp changed), scanned | 458 ms: 4 revised, 1 skipped |
| Bundle of those 5 parts and 9 revisions | 455,560 bytes, exported in 22 ms |
| Imported into another controlled library | 1,115 ms: 5 ingested, 0 failed |
| Lineage, row by row | identical: labels, parents, origins and source hashes; each current revision's derivative kinds too |
| Section cut along Z through the imported 200-part assembly: cap pixels on a 350 × 350 canvas | 0 uncut, 4,389 with every part shown, 2 with one stop pin isolated, 4,389 with every part shown again |

- **Phase 5's "40-part assembly"** is read as met by one assembly of 200 placed parts, exported and imported
  with its lineage. Decided without the owner.
- **A hidden part's section is not filled** (`8a1c239`, now seen). With 199 of 200 parts hidden, 2 cap
  pixels were left where 4,389 had been. The screenshots show the pin alone and uncapped. SwiftShader, no
  page errors.

**CAD derivatives on demand** (`bc4f06e`).
- **The sweep.** `enqueue_stale_rungs` is now `enqueue_stale_derivatives`. Besides the rungs, it queues a
  CAD source's `structure` row when a different kernel version wrote it.
- **The derive.** A derive of structure, entities or PMI asks the kernel for all three, since one bridge run
  reads them together. It writes whichever came back, `structure` last, so a job that stops partway is found
  again.
- **Why `structure`, not a missing `pmi` row.** A STEP file that specifies no PMI has no PMI row, as ingest
  writes it. So a sweep for missing rows would queue such a file at every start, and its job would fail as a
  bug. The `structure` row carries the version of the bridge that read the file, and the stale-rung sweep
  never rewrote it. Once it is rewritten at the current version, a file with no PMI is not queued again.
- **Tests:**
  - **db:** the sweep queues an old STEP read by its `structure` row, beside its old rung, and never an
    entities row on its own.
  - **ingest:** a part whose PMI row is gone and whose tree an older bridge wrote gets all three back from one
    job, at this kernel's version, and is not queued again.
  - **Mutation-checked, all 3 caught:** `structure` dropped from the sweep (both tests), and the derive
    writing only the kind it was asked for.
- **Checked on the native stack** with the OCCT worker.
  - On the AP242 cylinder's current revision, the PMI row was deleted and the tree and entities were aged to a
    `bridge-5` version, so the part's page served no PMI.
  - After a worker restart, the sweep queued 1 read, and its job finished 326 ms after the restart.
  - All three rows came back at `bridge-6`. The page's PMI hash was the one it had before, listing ⌀22
    +0.05/0, flatness 0.02 and perpendicularity 0.05 to A.

**Face and edge counts** (`718d8ad`, `3fceac7`).
- **The bridge,** now bridge 7, counts every face and edge of the placed shape into `measurements.json`:
  analytic or not, and once per placed instance.
  - Read natively: the ⌀22 cylinder has 3 faces and 3 edges, and the 200-part assembly has
    1011 faces and 1437 edges.
- **Stored on the revision** (`0032`: `face_count` and `edge_count`, both or neither).
  - Written after the revision commits, for a new part and for a revision, warn-only as the header is.
- **Read again for older parts.** Bridge 7 makes the stale sweep read every older CAD part again, and that
  read now writes the counts too, so a part ingested earlier gets them without a new ingest.
- **The diff** compares them exactly, and the Compare table has Faces and Edges rows. A mesh has no counts,
  and a pair missing them says so.
- **The two count errors** now say "count", since they guard faces and edges as well as triangles.
- **Tests:**
  - the fake bridge's counts reach the kernel output;
  - counts compare exactly, and only between two B-reps;
  - a revision's counts come back with its history;
  - a STEP ingest writes them, and an STL's revision has none;
  - the re-read of a part with no counts brings them back;
  - the Compare table shows both rows.
- **Mutation-checked, all 5 caught:** the new part's write skipped, the bridge's counts dropped, the face
  delta left out, the Faces row removed, and the re-read's write taken out.
- **On the real bridge** (`verify occt`, 39 s): all 7 tests pass, including the cylinder's counts.

**Snapping to cones, spheres and tori** (`2b19af8`, `b58d4f2`; fixture `95370a0`, `a43bc98`).
- **What each reads:**
  - a sphere, its diameter, exact;
  - a torus, its tube's diameter, the size a fillet or an O-ring groove is drawn with, exact;
  - a cone, its included angle, exact, from the click on it;
  - a cone's diameter at the height of the click, approximate, since the height comes from the mesh.
- **Decided without the owner:** a cone reads its included angle, not the goal's default half-angle, since a
  drawing states a countersink as 90°, not 45°.
- **A fixture with those surfaces.** `generate-fixtures` now also writes `ball-knob-d20-lp-9020-00.step`: a
  ⌀20 ball on a ⌀12 shaft, a 90° countersunk tip and an O-ring groove of ⌀3 section. The other fixtures were
  not regenerated. The native bridge reads 5 faces and 11 edges, and 7,571.5 mm³.
- **Tests:**
  - **web:** a ball's and a tube's diameters; a countersink's angle, and its diameter at the click; a cone
    clicked after another face; a triangle off a surface snapping to nothing.
  - **kernel** (`verify occt`, 40 s, 8 tests): the knob reads a sphere of radius 10, a cone at 45° to its
    axis, and a torus of 1.5 mm section on a 6 mm ring.
  - **Mutation-checked, all 6 caught:** sphere snapping dropped, the ring read for the tube, the half-angle
    reported, a cone snapping from anywhere, a cone's diameter called exact, and the angle asked of the first
    click only.
- **Checked in Chrome** on the native stack, clicking down the middle of the knob (SwiftShader, no page
  errors):

| Tool, where | Reading |
|---|---|
| Diameter, the ball | 20.000 mm |
| Diameter, the shaft | 12.000 mm |
| Diameter, the O-ring groove | 3.000 mm |
| Diameter, the countersunk tip | 2.389 mm ≈ |
| Angle, the countersunk tip | 90.000° |

- **Found by that check, and fixed** (`b58d4f2`). The angle tool asked only its first click whether it was on a
  cone, so a click on the cone that came second was measured against the first, approximately. The latest
  click decides now.

**PMI drawn in the view, on analytic faces** (`d0a9a86`).
- **A toggle** beside the Dimensions and tolerances list, "Show in the 3D view", off by default, draws each
  annotation beside the face it names.
- **Where a label sits:**
  - a plane, at its origin;
  - a cylinder, cone or torus, at a point on the rim it starts from;
  - a sphere, at its top.

  Each is placed through the assembly tree as measurement places entities, once per placed instance.
  Annotations on one face share one label, a line each.
- **Not drawn:** an annotation on a freeform face, which has no entity to say where it is, and one on the whole
  part. Once the toggle is on, the list says which and why.
  - Recorded: per-face triangle ranges in the GLB would place a freeform face's annotations.
- **How:** DOM elements that three's `CSS2DRenderer` keeps over the canvas. No new dependency, and a label never
  takes a click.
- **Tests:**
  - labels grouped per face and placed per instance;
  - an anchor for each surface kind;
  - an annotation on the whole part, and one on a face with no entity, not drawn;
  - the toggle handing the view its choice, while the list marks what was not placed.
- **Mutation-checked, all 4 caught:** a cylinder's label at its origin, a label per annotation, the whole part
  counted as drawn, and the note shown before the toggle.
- **Checked in Chrome** on the native stack, with `cylinder-d22-pmi-lp-9012-00.step` (SwiftShader, no page
  errors):
  - no labels before the toggle, and none once it was turned off again;
  - with it on, three labels, each inside the view: "⌀22 mm +0.05 / 0" with "⟂ Perpendicularity 0.05 mm to A"
    on the cylinder, "⏥ Flatness 0.02 mm" on the top face, and "Datum A" on the base;
  - the list marked nothing as not drawn, since every face of that part is analytic.
- **Seen, not changed:** a label is drawn over the part whether or not its face is turned towards the viewer, as
  a measure mark is. So "Datum A", at the base face's origin, shows through the cylinder.

**An assembly drawn apart** (`f128516`).
- **A slider,** "Explode", under the section controls, offered only for a rung that counts its parts
  (`extras.parts`). At full, each placed part moves straight out from the assembly's centre, by as far again as
  it already is.
- **How:** a mesh per placed part that shares the rung's buffers and draws only its own run of the index, so
  nothing is copied. The pieces are built on a rung's first explode and dropped with the rung.
- **While the parts are apart:**
  - hidden parts stay hidden;
  - measuring is off, and the bar says why: a distance between moved parts is not one on the assembly;
  - a section's cap is not drawn, since it fills the assembly's section and not where the parts are. Decided
    without the owner.
- **Tests:** a part's centre from its own triangles; offsets at none, half and full; the tools off, with their
  reason, while apart; and the slider's scale.
- **Mutation-checked, all 4 caught:** every centre at the origin, the amount ignored, the tools left on while
  apart, and the slider's scale.
- **Checked in Chrome** on the native stack with the 200-part fixture assembly (SwiftShader, no page errors).
  Pixels not in the view's background, of 122,500:

| Slider | Drawn pixels | Measuring |
|---|---|---|
| 0, assembled | 34,456 | on |
| 0.5 | 46,135 | off, with its note |
| 1 | 47,806 | off, with its note |
| Back to 0 | 34,456 | on |

  - Put back, the view draws exactly as many pixels as assembled.
  - The screenshots show the brackets, screws, dowels, V-blocks, pins and feet each moved out along its own line.
- **Seen, not changed:** the camera keeps the assembled framing, so at full some parts leave the view until it is
  zoomed out.

**Slicers get 3MF or STL, through the `Target` trait** (`600f745`, `22ce8ad`, `de9ea24`, `82e88d0`, `aa1bb18`).
- **Exports are derivatives.** `export_stl` and `export_3mf` are written in Rust from the mesh the kernel read (the
  bridge's own for a CAD file), never from a rung:
  - a binary STL;
  - a 3MF with shared vertices, stored ZIP entries and `unit="millimeter"`.
  - Written when asked, at `POST /api/parts/{id}/exports/{format}`, answered as a rung request is. The stale sweep
    rebuilds one an older kernel wrote.
  - Decided without the owner: no bridge `export` command, which the plan named. The mesh the bridge already hands
    over is the one a slicer would get either way.
- **Negotiation,** in `lapidary-targets`: a `Target` reads some formats, and `negotiate` hands it the original when
  it reads the part's format, else the first mesh export it reads, else a refusal naming what there is. A tool that
  reads only B-rep is never handed a mesh.
- **Two callers:**
  - **Downloads.** A format is a one-format `Target` (DATA §5.1):
    - the part's own file when it is already in that format;
    - else a `*.lapidary.*` export, a 404 naming its route until it is written;
    - and a 400 for a B-rep format on a mesh part.
  - **`lapidary open`.** This computer's apps are the target, as `xdg-mime query default` names them. When none
    opens the part's format but one opens 3MF or STL:
    - the export is written, checked against its hash, and opened read-only from `exports/` in the workspace;
    - no lock is taken, since nothing saved from it can come back. Decided without the owner;
    - the agent says, and notifies, that nothing saved from it comes back.
- **Part page:** "3MF for a slicer" beside Download, on a part whose file is neither STL nor 3MF. It asks, watches
  the batch, then links to the download.
- **Found and fixed:** serde's `snake_case` spelled `Export3mf` as `export3mf` in the job payload and the bindings,
  where `derivative.kind` holds `export_3mf`. It is named by hand now, and a test pins every kind's serde name to
  its database string.
- **Tests:**
  - negotiation's outcomes, OBJ refused as a mesh Lapidary does not write, every extension ingest records being a
    named format, and each format's MIME types;
  - the download: the original in its own format, the export, the 404, and the B-rep and OBJ refusals;
  - the export route's queue and refusal;
  - a derive job writing both files with every triangle, counted by readers that share nothing with the writers;
  - `open`'s hand-over for each set of apps;
  - the part page's button, batch and link;
  - an old export freed with the render cache.
- **Mutation-checked, all 10 caught:** the original handed over whatever the tool reads, the apps ignored, the
  original refused in its own format, every format queued as an STL, the button on an STL part, every export stored
  as an STL, the rename removed, OBJ refused as needing B-rep, `application/step` dropped from STEP's types, and
  exports left out of the cache.
- **Checked on the native stack** with the real bridge, on `ball-knob-d20-lp-9020-00.step`:

| Export | Before it is written | Ask to finished batch | Download | Read back by Python's zip and XML readers |
|---|---|---|---|---|
| 3MF | 404 naming `exports/3mf` | 192 ms | 107,669 bytes, `ball-knob-d20-lp-9020-00.lapidary.3mf`, BLAKE3 as answered | 1,686 triangles, millimetres, 19.893 × 19.941 × 54.000 mm |
| STL | 404 naming `exports/stl` | 191 ms | 84,384 bytes, `ball-knob-d20-lp-9020-00.lapidary.stl`, BLAKE3 as answered | 1,686 triangles, 19.893 × 19.941 × 54.000 mm |

  - Ingest recorded 1,686 triangles and an exact 20 × 20 × 54 mm box. The mesh's box is up to 0.11 mm under 20
    because the ball is drawn with chords.
  - `variant=step` on the same part: the fixture, byte for byte, under its own name.
  - `lapidary open` under throwaway XDG dirs, never the real `mimeapps.list`, with stand-in apps that record what
    they were started on:
    - a slicer for 3MF and no app for STEP: the 3MF at `exports/ball-knob-d20-lp-9020-00_1.lapidary.3mf`, mode
      `r--r--r--`, BLAKE3 as the server answered, in 289 ms. No lock was taken, and the agent printed its note;
    - a CAD app beside the slicer, declaring STEP only as `application/step`: a check-out of the `.step` file,
      opened in the CAD app with its lock taken, then checked in. Before the fix below, that computer was handed the
      3MF;
    - the same app declaring `model/step`: the same.
  - In Chrome, on the PMI cylinder: "Writing the 3MF…", then "Download the 3MF" 1,217 ms after the press. The link
    answered 200 with `cylinder-d22-pmi-lp-9012-00.lapidary.3mf`, 8,518 bytes. No page errors.
- **Found in review, and fixed** (`82e88d0`, `aa1bb18`):
  - `open` asked for an app under `model/step` alone, and this desktop's MIME database (shared-mime-info 2.4) has no
    STEP type at all. A CAD app declaring `application/step` went unseen, so a slicer beside it was handed the 3MF.
    `open` now asks under every spelling on record for each format, and hands over the part's own file when any
    answers.
  - `variant=obj` on an STL part was refused as needing B-rep. OBJ is a mesh Lapidary does not write, and is now
    refused for that.
  - Nothing could ever free an export. "Free cache space" now takes 3MF and STL exports nobody has read in 90 days,
    as it takes L1 and L2, and its wording names slicer files beside the previews (DATA §1.5). Decided without the
    owner.
- **Still true:**
  - an app declaring STEP under a spelling not on that list is missed;
  - `xdg-open` reads a `.step` file as `text/plain` here, whatever the agent decides. Stage 8 met this, and
    `open` now starts the app it found by name (`57598c8`).

**Phase 4's exit on Linux, met** (stage 8; `57598c8`).
- **When:** FreeCAD was not installed when stage 8 first came up, so the goal went on to stage 9 by the owner's
  answer. The owner installed it at the end of the goal: FreeCAD 0.21.2 from the distribution, whose desktop file
  declares `model/step`.
- **Found, and fixed** (`57598c8`): the link's check-out would have opened in GNOME Text Editor.
  - `xdg-open` picks an app by the type it detects in the file, and this desktop's MIME database has no STEP type,
    so a `.step` file is `text/plain` whichever app declares STEP.
  - `open` now starts the app it found for the format by its desktop file, with `gio launch`, and falls back to
    `xdg-open` when it found none or `gio` cannot start it.
- **The check:** on the native stack with the OCCT worker. The desktop side ran under throwaway XDG folders that
  still see the system's apps (`target/goal4-check/stage8.sh`).

| Step | Result |
|---|---|
| `lapidary register` | `lapidary://` links to `lapidary-url.desktop`, `model/step` to FreeCAD's desktop file; a `.step` file still reads as `text/plain` |
| The part's `lapidary://open` link, handed to `xdg-open` as a browser hands it over | a check-out of `cylinder-d22-lp-9010-00.step` with its lock taken, and FreeCAD started on that file, in the same second: the lock at 15:41:44.561, the file at .608 |
| FreeCAD's own STEP exporter bores a ⌀8 mm hole through and writes over the checked-out file | FreeCAD read 11,403.981 → 9,896.017 mm³, 3 → 4 faces, 3 → 6 edges |
| `lapidary agent`, running | "was saved; sending it back". Revision 2, origin `agent`, parent revision 1, listed 2,503 ms after the write |
| Revision 2 against 1 | volume −1,507.964 mm³ (−13.2%), surface area +653.451 mm², box unchanged, 3 → 4 faces, 3 → 6 edges; every figure exact |
| `lapidary checkin` | lock released; the folder keeps its files |

- The new volume is π·(11² − 4²)·30 mm³ to every digit shown.
- **Not by hand:** the change was written by FreeCAD's exporter from its command line (`freecadcmd`), not in the
  window the link opened, so the check could run unattended. Decided without the owner; the window's File → Export
  does the same.
- macOS and Windows are still open.

**Decided without the owner, across the goal.**
- The stale sweep queues a CAD part by its `structure` row's kernel version, not by a missing `pmi` row.
- Phase 5's "40-part assembly" is read as met by one assembly of 200 placed parts.
- A cone reads its included angle, where the plan said its half-angle.
- No section cap while an assembly is drawn apart.
- Exports are written in Rust from the mesh the kernel read, with no bridge `export` command.
- An export `lapidary open` hands out takes no lock.
- Exports are render cache, freed with L1 and L2.
- `lapidary open` starts the app it found for a format by name, with `gio launch`, rather than letting `xdg-open`
  pick one by the file's detected type.
- Stage 8's change was written by FreeCAD's exporter from its command line, not by hand in its window.

**Recorded, not built.**
- Datums no tolerance refers to: OCCT's STEP reader creates only a datum a tolerance refers to.
- AP242 files written by other CAD tools: there are no licence-clean files here.
- Timing Phase 0 and Phase 2 on real-world STEP files: none on this machine.
- The macOS and Windows parts of Phase 4's exit.
- A freeform face's PMI drawn in the view, which needs per-face triangle ranges.
- An app that declares STEP under a MIME type `open` does not ask for.
- A plane's or cylinder's PMI label on the face itself. It sits where the surface is defined from, which some CAD
  tools put far from the face, and a point on the face needs the bridge to write one.
- An older revision's export: the export route builds the newest revision's, as the rung route does.

**Teardown.**
- **Review.**
  - The advisor reviewed stage 9 before its merge: three findings, all fixed above.
  - A fresh reader, a subagent, then read the whole goal's code (`19f2c3f..62b69e0`): five findings, none high.
    The last two are recorded above. The first three were fixed (`b3ed99f`):
    - **The diameter tool read a rim, exact, from a triangle on the ball or torus beside it:** ⌀6 for a ⌀10 ball,
      because the two tied and the circle came later. A round face now wins, and a ring reads only from a triangle
      on no round face, such as the flat face around a hole.
    - **PMI labels stayed where the assembly drew their faces** while its parts were apart, and on parts hidden in
      the tree. They are off while the parts are apart, and the explode note says so; a hidden part's are not
      drawn. The tree labels are placed from is tested without its hidden parts. Turning labels off while apart is
      not tested, and was not seen in a browser, since no fixture assembly carries PMI.
    - **While a part's faces were loading, or could not be read,** the list said every annotation's face was not one
      the view draws. It now says nothing until they arrive, and says once when they could not be read.
- **Images:** this goal's four dangling `occt-test` images, 2.92 GB each, were removed. `lapidary-occt:goal4`
  (1.14 GB) was kept for the kernel it carries, then removed on 2026-09-16 along with goal 5's: the copy
  at `target/occt/` (74 MB, `bin/` and `lib/`) is what everything actually reads. Root has 18 GB free.

### Goal 5: materials, mass and field filters (2026-09-15)

- **Goal file:** `docs/superpowers/plans/2026-09-15-materials-and-mass-goal.md`.
- Merged locally, not pushed. This record is the goal's ledger, updated as each stage merges.

**Preflight.** The test database was up, `cargo deny check` was green on `main` (`459001b`), goal 4 was merged, and
the copied-out OCCT bridge answered `occt 8.0.1 bridge 7` natively. Each stage's check starts the stack from that
stage's own build.

**A part's material, editable** (`a7b4399`).
- **The route:** `PUT /api/parts/{id}/materials` takes the whole list, cleaned as tags are: trimmed, blanks and
  repeats dropped, at most 8 materials each. *(Amended by L3, 2026-09-27: a material now takes **200** characters
  where a tag still takes 64 — "Stainless steel, AISI 316L, annealed, cold drawn bar to ASTM A276/A276M" is 71, and
  a name that could not be stored could never have a density, so that part could never have a mass.)*
- **`part.materials_typed`** (`0033`) is set by the route. *(Amended by L3, 2026-09-27: an empty list no longer
  clears it — it now says **this part holds no material**, and is kept as firmly as any other answer.
  `DELETE /api/parts/{id}/materials` is the reset that hands the part back to what its file stated
  (`metadata_json.cad.materials`). The old conflation was the API's alone: typed-and-empty was already expressible
  and `set_metadata` already respected it.)*
- **The guard:** `set_metadata` fills `materials` from a file only while `materials_typed` is false.
- **Found:** only a new part recorded what its file says. A revised CAD file's header and materials were never
  recorded, so the guard alone would never have been reached. A revision now records them too, under the same guard.
  Decided without the owner.
- **The part page** lists and edits materials beside tags, in hobby and controlled libraries alike, with the same
  list editor, and says when the list is what the file states. The facet is unchanged.
- **Tests:**
  - an ingest test: a typed material outlasts a revision whose file states another, the revision records the file's
    header again, and clearing the list brings the file's material back;
  - an api test: cleaned as tags are, marked typed, counted by the facet, refused past 8, and handed back by an empty
    list;
  - a web test: edited as tags are, with the file's note on a list nobody typed.
- **Mutation-checked, all 5 caught:** the guard removed, clearing handing back nothing, the revision not recording
  its file, the limit raised, and the note never shown.
- **Checked in Chrome** on the native stack, on `bracket-lp-1042-03.stl` in a hobby library (no page errors):
  - before: no materials, and none in the facet;
  - "EN AW-6082 T6" typed and added through the page: listed, marked typed, and counted once by the facet;
  - removed again: the list and the facet were empty.

**Density per material** (`fefc8c4`).
- **The table:** `material_density (library_id, material, density_kg_m3 numeric)` (`0034`), keyed by the material
  exactly as parts hold it and removed with its library. Its check refuses a density outside 0 to 25,000 kg/m³.
- **The routes:** `GET /api/libraries/{id}/densities`, and `PUT` and `DELETE` on
  `/api/libraries/{library}/densities/{material}`. A density that is not a finite number above 0 and below 25,000
  kg/m³ is refused in words, and so is a material no part could hold (blank, padded, or past 64 characters).
  Setting a density in a library that does not exist is a 404; listing one answers an empty list, as the category
  tree does.
- **The Densities dialog,** from the library menu: a box for each material the library's parts hold, and for each
  material that has a density though no part holds it now. Typed and shown in g/cm³, stored in kg/m³, a comma taken
  for the point.
- **Tests:** the bounds and a non-number, with nothing written; an upsert; a removal and a second one; a material no
  part holds; a padded name; a missing library; and the dialog's listing and its g/cm³ to kg/m³.
- **Mutation-checked, all 5 caught:** each bound loosened by one comparison, the upsert made `DO NOTHING`, the
  library check dropped, and the conversion left in g/cm³.
- **Checked in Chrome** on the native stack, with a bracket given "AISI 1045 steel" (no page errors):
  - 30 g/cm³ was refused in the server's words, and nothing was stored;
  - 7.85 g/cm³ was stored as 7850 kg/m³;
  - removed, nothing was stored and the box was empty.

**Mass** (`dc8238e`).
- **Worked out when read, never stored:** a revision's volume times the density of the part's one material as it is
  today (`PgDensities::of_part`), in grams. No mass unless the part holds exactly one material and its library has a
  density for it.
- **Always ≈:** a density is typed, not measured, so even an exact STEP volume gives an approximate mass.
- **The diff** carries the mass change, worked out from the same density on both sides. The history strip shows it
  beside volume's, and the comparison gains a Mass row, with a note saying both revisions use today's material and
  density. The row appears only when there is a mass: a part without one material and its density has no mass to
  compare, which is not a figure "not measured in both". Decided without the owner.
- **Tests:** a 21,478.5 mm³ part of a 7,850 kg/m³ steel reads ≈ 168.6 g, marked approximate; two materials, none,
  or a material with no density give none; a 21,478 mm³ widening changes mass by 168.602 g, approximate; and the
  page shows the change in the history, the comparison and the note.
- **Mutation-checked, all 5 caught:** the one-material rule loosened, mass reported as exact, the gram factor
  wrong, the history's mass change dropped, and the Mass row dropped.
- **Checked in Chrome** on the native stack: a controlled library's bracket (21,472 mm³), rescanned with a spacer's
  bytes (615.88 mm³), given "S235JR steel" at 7,850 kg/m³ (no page errors):
  - the history API read 168.555 g for revision 1 and 4.835 g for revision 2, both approximate;
  - the comparison's Mass row read "−163.72 g (−97.1%) ≈", under volume's "−20.86 cm³ (−97.1%)";
  - revision 2's history line showed the mass change beside the volume change, and the note was there.

**Centre of mass** (`1204353`, `bf2ba27`).
- **Mesh:** summed over the same signed tetrahedra as the volume and divided by the signed total, so a mesh wound
  inside out has the same centre. Closed meshes only, and ≈.
- **STEP:** bridge 8 writes OCCT's `CentreOfMass()` beside the volume, exact. `cargo xtask verify occt` was green
  (bridge 8, 8 tests, its test image removed), and the copied-out bridge answers `occt 8.0.1 bridge 8`.
- **Stored** when a new part, a revision or a derive is recorded, in `revision.mass_props_json` as
  `{"centre_mm": [x, y, z], "source": …}` with the volume's provenance. It needs no density. The kernel hands it
  back beside its measurements rather than inside `MeshMeasurements`, which every kernel and fixture builds.
  Decided without the owner.
- **The diff** carries a change per axis, approximate when either centre is. The comparison gains Centre of mass X,
  Y and Z rows; a revision recorded before centres has none, and its rows say "Not measured in both".
- **Found on the stack:** a cylinder revised into a knob showed its centre X moving "−0 mm (−34,741.9%)", a centre on
  its axis at float noise. A coordinate's percentage says only where the origin is, so a centre's change carries
  none. Any figure's change too small for two places now reads "under 0.01" rather than a signed zero, which "No
  change" would have hidden. Decided without the owner.
- **Tests:**
  - a unit cube moved by (10, 20, 30) centres at (10.5, 20.5, 30.5) whichever way it is wound, and an open one has
    no centre;
  - the bridge's plain cylinder centres at (0, 0, 15);
  - ingest records a closed mesh's centre as tessellated;
  - the api reads a centre back with its provenance, and a revision without one has no change;
  - the diff is exact only between two B-reps, with no percent;
  - the page shows the rows, and "under 0.01 mm".
- **Mutation-checked, all 10 caught:**
  - the signed volume made absolute;
  - each tetrahedron centred at a third;
  - the closed-mesh gate dropped;
  - the change approximate only when both centres are;
  - a new part not recording its centre;
  - the api dropping the centre;
  - the database not reading its source;
  - the rows relabelled;
  - the percent kept;
  - the "under 0.01" wording dropped.
- **Checked in Chrome** on the native stack with the OCCT worker, in a controlled library (no page errors, none
  logged):
  - `cylinder-d22-lp-9010-00.step`, rescanned with the ball knob's bytes: centres (0, 0, 15) then (0, 0, 27.01),
    exact. The rows read "under 0.01 mm", "under 0.01 mm" and "+12.01 mm", with no ≈.
  - The bracket, rescanned with the spacer's bytes: (44, 13.8, 6.3) then (0, 0, 0), tessellated. The rows read
    "−44 mm", "−13.8 mm" and "−6.3 mm", each ≈.

**Number ranges for custom fields** (`870ac66`, `8978484`).
- **The routes:** the grid, its facets and saved filters take `fieldMin` and `fieldMax` beside `field`, either or
  both and each inclusive, carried in the URL. Refused in words:
  - a value beside a range;
  - a range that runs backwards;
  - a range on a field that is not a number;
  - a bound that is not a number.
- **The query:** `@?` over the jsonpath `$."<key>" ? (@ >= min && @ <= max)`, one more parameter in each of the
  six grid, sort, search and facet queries. The goal's default was a `::numeric` cast between the bounds, but a cast
  behind a type check can still fail the query, since Postgres does not promise which side of an AND it evaluates
  first; `@?` passes over a value that is not a number by definition. Decided without the owner. The GIN index
  cannot serve a range, and the `ponytail:` note names an expression index per field as the upgrade.
- **The grid:** a number field's filter is two boxes, from and to, in place of its one value box.
  - A range typed backwards is written forwards.
  - A value from an older link fills both boxes.
  - A link holding a value beside a range, or a range that runs backwards, says the filter is not one the grid can
    use and offers the filters without it.

  Decided without the owner.
- **Found on the stack:** a refused field filter also failed the facets rail, which said to reload, and reloading
  could not help. It was already so for a field no longer offered. The rail now says nothing, and the grid says
  what is wrong.
- **Tests:**
  - db: a range through the page, a sort, a search and the format facet, passing over words stored under the key;
  - api: either bound or both, inclusive, a negative decimal, the facets, a saved filter, and the four refusals;
  - web: bounds kept in the URL as digits, negative and decimal; the two boxes start from the URL, write a
    backwards range forwards, and clear; the rail stays quiet on a refused filter.
- **Mutation-checked, all 15 caught:**
  - each bound made exclusive;
  - the backwards, number-only and value-beside-range refusals dropped;
  - a saved filter's range tidied away;
  - the range dropped from the page, the search, the sort and the format facet;
  - the page's range swapped for the goal's `::numeric` cast, which failed on the words ("invalid input syntax");
  - the boxes' swap dropped;
  - the bounds dropped from the request, and from the URL;
  - the rail's quiet dropped.
- **Recorded, not built:** the material and tag facets carry the range as the format facet does, and only the
  format facet's is tested.
- **Checked in Chrome** on the native stack, in a library whose three parts hold a hole diameter of 8.5, 10.5 and
  20 mm (no page errors, none logged):
  - 12 typed in From and 9 in To: the URL held 9 to 12, the boxes read 9 and 12, only the spacer (10.5) was left,
    and the format facet counted 1;
  - a link with `fieldMin=10` as bare digits: the boxes read 10 and nothing, and the spacer and the locating block
    were left;
  - a link from 22 to 8: the grid said the filter is not one it can use, and the rail said nothing.

**Counts per choice** (`0a193c4`).
- **The facets answer** carries `fields`: each choice field offered as a filter, with how many of the grid's parts
  hold each option. One query counts every such field, over the parts' values where they are an object, under the
  grid's category, search, format, material and tag.
- **A field's own filter never narrows its counts.** A field filter narrows every other field's counts, as the
  format, material and tag lists already do for each other, so another option can still be chosen.
- **The grid** shows each option's count beside it as the facets do, and names the button with the count for a
  screen reader. An option no part holds reads 0, and a count withheld past the threshold stays withheld.
- **Tests:**
  - db: a choice counted plainly, under a range on another field, and under a filter on itself;
  - api: the facets' counts under the supplier's own filter;
  - web: each option's count, none included.
- **Mutation-checked, all 5 caught:**
  - the own-field exemption dropped;
  - the other field's range ignored;
  - the api naming no filtered field;
  - an option no part holds shown without a count;
  - the counts not handed to the filter.
- **Checked in Chrome** on the native stack, in a library of three parts with a hole diameter and a supplier (no
  page errors, none logged):
  - the whole library: Hoffmann 1, Misumi 2, Norelem 0;
  - a link with the hole diameter from 10: Hoffmann 1, Misumi 1, Norelem 0, and two cards;
  - Misumi clicked: Hoffmann 1, Misumi 2 and pressed, Norelem 0, and the bracket and the spacer left.

**Decided without the owner, across the goal.**
- Clearing a part's typed materials hands it back to its file's at once, where the goal said on the next ingest.
  *(Superseded by L3, 2026-09-27: clearing is `DELETE`; an empty `PUT` means the part holds none.)*
- A revised CAD file records its header and materials, under the same guard, as a new part's always did.
- The comparison's Mass row appears only when there is a mass to compare.
- The kernel hands the centre of mass back beside its measurements, not inside `MeshMeasurements`.
- A centre's change carries no percent, and any change too small for two places reads "under 0.01".
- A range is `@?` over a jsonpath, where the goal's default was a `::numeric` cast between the bounds.
- A number field's filter is two boxes in place of its value box.
  - A range typed backwards is written forwards, and a comma is taken for the point.
  - A value from an older link fills both boxes.
  - A link holding a value beside a range, a range that runs backwards, or a bound that is not a number says the
    grid cannot use it.

**Recorded, not built.**
- A centre of mass for revisions recorded before bridge 8 and this goal: they have none until re-ingested, and the
  comparison says so.
- The material and tag facets' range is not tested; only the format facet's is.
- A part's own mass on its page. Only its change is shown, beside volume's in the history and in the comparison, so
  a hobby library, which keeps no revisions, shows no mass anywhere.
- Marking a part as holding no material where its file names one: the × on its only material hands it straight
  back, and the page says nothing.
- A STEP material named in more than 64 characters: its density box cannot save.

**Teardown.**
- **Review.** A fresh reader, a subagent, read the whole goal's code (`459001b..9a047b0`). It found nothing wrong in
  the SQL, the binds or the arithmetic, and four medium findings, six low ones and one record that said more than
  the code. The last three items above came from it. The rest were fixed (`b5688f5`), each mutation-checked:
  - The Densities dialog showed the server's refusal in kg/m³ under boxes typed in g/cm³, so following it asked for
    a density a thousand times too large. It now gives the range in g/cm³.
  - An open part's mass kept its old value after its materials or a density changed. Its history and comparison
    now read again.
  - The facets rail went blank on any failure while a field filter was set, which stage 5's fix made too broad.
    Only the field filter's own refusals quiet it now.
  - A bound typed into the range boxes that is not a number said the field was gone. It now says the filter is not
    one the grid can use.
  - Past the count threshold, the options no part held were the only ones showing a number. They show none either.
  - A file naming one material twice gave its part two, and so no mass. The bridge's list is read once per name.
  - Refusals that did not say what to do now do, the densities record no longer claims a 404 on a list, and
    FEATURES no longer says mass sits beside volume.

### Goal 6: performance and debt (2026-09-15)

- **Goal file:** `docs/superpowers/plans/2026-09-15-performance-debt-goal.md`.
- Merged locally, not pushed. This record is the goal's ledger, updated as each stage merges.

**Preflight.** The test database was up and `cargo deny check` was green on `main` (`d07629e`). Each timing runs a
debug `lapidary-server` as the api alone, over a scratch database inside `lapidary-test-db`, dropped afterwards.

**Grid sort off the part row** (`a7fc268`).
- **Before, on `main`:** 20,000 parts seeded in one library, one revision each, every tenth an open mesh.
  - Through the api, median of 31 requests after 3 warm-ups: 2.8 ms a page newest first, and 45–47 ms for every
    sort key, on the first page and the next alike.
  - The query alone, as prepared, under `EXPLAIN ANALYZE`: 65 ms. It scanned all of `part`, looked up 20,000
    latest revisions and sorted them.
- **The copy.** `0035` adds `latest_volume`, `latest_surface_area`, `latest_longest_side` and
  `latest_triangle_count` to `part`, backfilled from each part's latest revision, and one index per key on
  `(library_id, coalesce(key, '-infinity') DESC, id DESC)`. `insert_revision_chain` writes the copy in the same
  transaction. It is the only writer of a revision row, so a scan, an upload, the agent and a revision all keep it.
- **The query:** one per key, spelled as its index is, so a page is read off the index. Its filters are the
  newest-first query's.
- **After, on the same data by the same method:**
  - every sort key 3.0–3.2 ms a page, first and next, against 2.8 ms newest first;
  - the query 1.6 ms for the first page and 0.8 ms for the next, each an index scan with the keyset as its
    index condition;
  - on a fresh copy of the 20,000 parts, the api answered 1.2 s after it started, backfill included, and every
    part's copy matched its revision.
- **Tests,** beside the existing sort tests, unchanged and green:
  - a revision that widens a part moves it from second to first in volume order, paging one part at a time lists
    each part once before and after, and the part row holds the new revision's figures;
  - the migration copies the latest revision's figures, not an older one's, the longest side as the largest
    extent, and no volume for an open mesh.
- **Mutation-checked, all 4 caught:**
  - the copy never written (caught by the sort tests, and by the revision test run alone);
  - the longest side written as the smallest extent;
  - surface area's query reading volume;
  - the backfill taking the oldest revision.
- **Decided without the owner:**
  - The copies are named `latest_*`, so no query joining `part` and `revision` meets an ambiguous column.
  - A missing figure stays NULL on the row. The index and the query read it as `-infinity`, as the query did.
  - The copy is written by the one function every revision write goes through, not by a trigger; the schema has
    none.
  - The anchor reads the previous page's last part by id, filters aside. A part removed since that page no longer
    ends the paging early; one purged still does.

**The if-absent enqueues' index** (`4196010`).
- **The index:** `0036` adds `job_active_idx` on `job (library_id, kind)` where the state is pending or running.
  The `ponytail:` on `enqueue_if_absent` is gone.
- **Checked** with `EXPLAIN ANALYZE` over 10,001 done jobs (5,000 ingests and 5,001 rung builds) and three active
  ones, each check prepared and planned both for its values and generically:
  - **`enqueue_if_absent`'s `existing`,** for a pending build, an absent one, and a description that does not
    count a running job: 0.010–0.045 ms before, and 0.011–0.057 ms after. It was never a table scan: the
    planner already combined `job_dequeue_idx` (pending) and `job_expired_lease_idx` (running). After, it reads
    the new index in both plans.
  - **`enqueue_migration_if_absent`'s `state IN ('pending', 'running')`** scanned all 10,004 rows in 1.4 ms.
    After, it is an index-only scan, 0.009 ms.
- **Found:** the `ponytail:` said the enqueue's check had no index. It had none of its own, but two indexes
  served it together. The gain is the migration check's, and the migration's comment says so.
- No test: the goal asked for the `EXPLAIN` check, and every database test applies the migration.

**The grid's idle warm-up, code only** (`1320876`).
- **The change.** `loadViewerWhenIdle` takes `warmViewerWhenIdle`'s place on the grid. It imports the viewer's
  chunk and stops, so a visitor who never opens a part holds no WebGL context, as the owner decided. A hovered card
  and a part's page still call `warmViewer`, which prepares the renderer. `hasWebGL()` lets its probe context go
  once it has asked.
- **Measured** on the native stack (mock kernel, three fixture STLs) in headless Chrome on SwiftShader, a fresh
  profile per session: `main`'s web build first, then this branch's over the same stack. Medians of nine:

| | Before | After |
|---|---|---|
| Grid idle 4 s, nothing hovered: WebGL contexts made, still live | 2, 2 | 1, 0 |
| The same: shader programs linked, viewer chunk fetched | 2, yes | 0, yes |
| The same, then a press with no rest: pointerdown to first frame | 398 ms | 396 ms |
| `open-timing.mjs`, the grid then an open after a 250 ms rest | 393 ms | 393 ms |
| `open-timing.mjs`, the grid then an open with no rest | 393 ms | 399 ms |
| `open-timing.mjs --direct`, a cold link: navigation start to first frame | 668 ms | 676 ms |

- **What the numbers say:**
  - No open linked a shader program during itself, before or after.
  - Every grid open here begins with the pointer moving onto the card, which is a hover, so the renderer starts
    there and is ready before the open draws.
  - The differences sit inside each row's own spread: 387 to 407 ms for the grid, 650 to 697 ms for a link.
  - A link is unchanged by design, since a part's page warms as it mounts.
- **Not measured:** a touch tap with no hover at all, which now compiles as it opens, and a GPU renderer.
- **Tests:**
  - an idle grid loads the viewer's chunk, prepares nothing, and can be called off;
  - a hover prepares;
  - the probe's context is let go.
  - The two warm tests moved from `PartDetail.test.tsx` into `warm.test.ts`, where nothing else loads the viewer,
    so the chunk's load can be counted.
- **Mutation-checked, all 4 caught:** idle preparing the renderer, idle loading nothing, a hover preparing nothing,
  and the probe's context kept.
- **Decided without the owner:** `warmViewerWhenIdle` is renamed `loadViewerWhenIdle`, since it no longer warms.

**The folder tree, grouped once and drawn lazily** (`ba382d7`).
- **The change.**
  - The sidebar groups the categories by parent once per tree (`groupByParent`). Before, every row filtered the
    whole list for its children.
  - The top level is always drawn. Every branch below it starts closed, with a disclosure button beside each
    category that has children, and renders its rows only once opened.
  - The selected category's ancestors open as it is selected, during render, so the first frame already shows it.
    What is open is not remembered.
  - The move chooser uses the same grouping and still lists every category.
- **Measured** by goal 2's method on the native stack. Four libraries were made through
  `POST /api/libraries/{id}/folders`: 1,000 and 10,000 categories, each flat and as a ten-way tree. The time is from
  navigation start to the first frame whose sidebar holds the rows asked for, median of three fresh headless
  sessions, `main` and then this branch over the same libraries:

| Categories | Shape | Before: every row, the top level with it | After: the top level | After: every row | Opening a closed branch |
|---|---|---|---|---|---|
| 1,000 | flat | 366 ms | 399 ms | 399 ms | none is closed |
| 1,000 | ten-way | 362 ms | 330 ms | not drawn | 12 ms |
| 10,000 | flat | 1,113 ms | 490 ms | 490 ms | none is closed |
| 10,000 | ten-way | 1,368 ms | 528 ms | not drawn | 12 ms |

- **What the numbers say:**
  - A flat 10,000 still draws every row, in 490 ms against 1,113 ms: that gain is the grouping alone.
  - A ten-way 10,000 draws its top ten in 528 ms, against 1,368 ms for all of it, and a branch opens in 12 ms.
  - At 1,000 the page's own load dominates. The ten-way tree drew 32 ms sooner. The flat one drew 33 ms later: its
    runs took 383 to 408 ms, against 359 to 395 ms before.
  - Goal 2 measured 127, 131, 1,389 and 1,676 ms for the same shapes. The page loads more before its sidebar now,
    so these numbers compare with each other, not with those.
- **Tests:**
  - the categories are grouped under each parent in name order;
  - a closed branch draws no rows, and opens and closes;
  - the selected category's path is open, and nothing else is.
  - Seven existing tests now open `Terrain` before they reach `Rocks`; one of them is in `index.test.tsx`.
- **Mutation-checked, all 4 caught:** a closed branch drawn anyway, the selected path left closed, groups left
  unsorted, and a toggle that only opens.
- **Decided without the owner:**
  - The move chooser keeps every category listed. A closed category cannot take a drop, so the chooser is the path
    to one.
  - A drag held over a closed branch does not open it.
  - The disclosure is a button of its own beside the row, so selecting a category and opening it stay two actions.

**The assembly tree, drawn as it opens** (`27121e4`).
- **The change.** A branch of the part page's assembly tree renders its rows only once it is opened. Its native
  `<details>` opens and closes as before, and its `toggle` event now draws or drops the rows. The root opens as
  before. The `ponytail:` is gone.
- **Checked in Chrome** on the native stack with the OCCT worker, on `fixture-plate-assembly-lp-9000-00.step` (200
  placed parts), opening a closed branch by clicking its summary as a person would:
  - on `main`: 215 rows in the page and 15 branches, the root open. Opening `bracket-station-lp-9100-00` added no
    rows, since every row was already there.
  - on this branch: 20 rows, the same 15 branches, the root open. Opening the same station drew its 12 rows in the
    next frame, 32 rows in all.
  - No page errors either time.
- **Tests:**
  - a closed branch draws none of its rows, and opening it draws them inside it;
  - the hide and isolate test now opens the station before isolating a part inside it.
- **Mutation-checked, both caught:** a closed branch drawn anyway, and an opened branch never drawn.
- **Decided without the owner:** a branch closed again drops its rows rather than keeping them, so what is in the
  page is what is open.

**Bundle planning in one query** (`27ad4c7`).
- **The change.** `PgParts::bundle_parts` reads the whole selection in one query: each part that is in the library
  and not removed, in the order asked, with its sources and every revision's download source, oldest revision
  first. Before, `plan_bundle` called `library_of`, `detail`, `part_sources` and `history` for each part, and
  `source_for_download` for each revision. It now makes the same checks over the one answer, in the same order and
  words. The `ponytail:` is gone.
- **Counted:** planning 40 parts, one of them revised, ran 202 statements on `main` and runs 2 now: the library's
  row and the selection's. They are counted from sqlx's `sqlx::query` events on the request's thread.
- **Measured** through a debug api over 500 seeded parts, three revisions and two sources each, on the same data
  before and after. Median of 21 requests after 3 warm-ups:
  - 40 parts: 76.9 ms before, 6.9 ms after;
  - 500 parts, the cap: 947 ms before, 72.5 ms after.
- **Tests:**
  - the existing bundle tests, unchanged and green;
  - the statement count, which failed first at 202;
  - a removed part and a part of another library are refused. This one was written with the change and
    mutation-checked.
- **Mutation-checked, all 6 caught:** the library filter dropped, removed parts let in, revisions newest first, a
  source's licence read from its title, the missing-part check skipped, and a parent's label lost.
- **Decided without the owner:** a part's sources travel as one array per field, all in one order, rather than as
  JSON, so there is nothing new to fail decoding.

**A file that no longer fails past a purged part's bytes** (`c909d6b`).
- **The failure, as goal 2 recorded it.** A controlled part in a disambiguated directory is revised, then purged, so
  its newest file waits out its quarantine at that path. The part's first file, dropped back at the same source
  path, resolved to the same directory, met those bytes, and failed every attempt until the sweep removed them.
- **The change.** A new part's file that meets other bytes at a path `quarantined_file` records takes a longer name
  beside them: `{slug}_{12 hex}`, then the whole hash (`disambiguate_with`). Other bytes that are not quarantined
  are left alone and the job is decided again, as before. Nothing already on disk is replaced either way.
- **Test:** goal 2's state, built through the handler: a part filed under a disambiguated name, revised, removed
  and purged, then its first file dropped again. It failed first with the recorded message ("Another job wrote
  other bytes to libraries/default/bracket-lp-1042-03_5a36c0/bracket-lp-1042-03.stl…"). It now ingests under 12
  digits of its hash, and the purged part's bytes are still where they were.
- **Mutation-checked, all 5 caught:**
  - no longer name tried;
  - a longer name taken for bytes that are not quarantined, caught by the existing race test;
  - the directory left at six digits;
  - every path read as quarantined;
  - a suffix cut to six digits.
- **Decided without the owner:**
  - The goal said "no live part names that path". Bytes no row names include a racing job's file whose row has not
    committed yet, and `a_new_file_never_replaces_other_bytes_already_at_its_path` decides that job again. So the
    longer name is taken only for a path `quarantined_file` records, which is the state goal 2 recorded.
  - A quarantined path a part has claimed again takes a longer name too, rather than being decided again forever,
    since nothing there is replaced. The sweep's own guard for that case was tried here first, its mutation
    survived, and it was dropped as a rule with nothing to protect.

**The watch follows a symlinked file** (`db4729c`).
- **The change.** The agent's folder listing reads a model file's metadata with `std::fs::metadata`, which follows
  a symlink, so a symlinked STL is watched as a scan ingests it. Directories are still typed by
  `DirEntry::file_type`, which does not follow one, so a symlinked directory is not descended.
- **Test:** a folder holding a symlinked STL, and a symlinked directory with an STL inside, lists the one file at
  its target's size. It failed first, listing nothing.
- **Mutation-checked, both caught:** the link not followed, and a linked directory descended.

**The library menu closes for its dialogs** (`8ea41bc`).
- **The change.** The toolbar's menus are native popovers, which a click inside never dismisses, and the dialogs
  their items open are drawn outside them, so the library menu stayed open beside a dialog. A menu now carries
  `data-menu`. The four items that open a dialog (New library, Keep every change…, Fields… and Densities…) call
  `closeMenu`, which hides the popover they sit in. Scan, Sweep and the thumbnail setting act in place and leave
  the menu open, as before.
- **Test:** choosing each of the four closes the library menu and opens its dialog. It failed first for all four:
  the menu was never hidden. jsdom has no popovers, so the test stubs the menu's `hidePopover`.
- **Mutation-checked, all 4 caught:** `closeMenu` closing nothing, the menu left unmarked, New library leaving the
  menu open, and Fields leaving it open.
- **Decided without the owner:** only the items that open a dialog close the menu. A scan or a sweep reports on
  the page beside it, and the view menu's layout buttons are chosen while watching the grid.

**The agent's lock check, tested** (`8d1df2a`).
- **The change.** `lapidary open` reuses a checkout only while its lock is the part's active one, and compared the
  two inline in `main.rs`, which has no tests. The comparison is now `Checkout::holds` in `checkout.rs`, beside the
  checkout tests, and `open` calls it.
- **Test:** a checkout holds its part while its own lock is active, and not once that lock is released or another
  holder's is active.
- **Mutation-checked, all 3 caught:** any lock passing, every lock passing, and the held lock refused.

**Step 10's first manifest, held** (`d868210`).
- **The change.** A new part's first `metadata.json` was built by hand from the ingest's own ids and what the
  handler had recorded, and written without the part-row hold the other two writers take. It is now written
  through `PgRevisions::write_manifest`, from the rows, while the part's row is held, in the revision writer's
  shape. The hand-built manifest, its imports and the handler's local copy of the file's statement are gone.
- **Test:** a new part's `metadata.json` is the manifest its rows give. It passed on `main` too, since for an STL
  the hand-built manifest already matched the rows, so it was mutation-checked instead.
- **Mutation-checked, both caught:** another part's manifest asked for, so no file is written, and a manifest that
  is not the rows'.

**Two measurements** (no code).
- **An access-tracking flush.** `Touches::flush`'s statement, prepared, over 20,000 blob rows in a scratch
  database. Each run was rolled back; the figure is the median of five, server time from `EXPLAIN ANALYZE`:
  - 150 reads, every row stale, for a busy interval over the stand-in's 150 parts: 3.5 ms;
  - 20,000 reads, every row stale: 136 ms, plus 7 ms planning a statement that carries 20,000 hashes inline, which
    sqlx's binary binds do not;
  - 20,000 reads, every row already read today: 53 ms, writing nothing.
  - Nothing changed. A repeat flush still joins every hash, but a flush runs every five minutes, off any request.
- **Leaving a core free during a commit.** A 150-file commit through a debug api on 12 cores, into a scratch
  library of 20,000 parts, with the grid's search asked back to back while it ran. `main`, which stores 11 files at
  once, was alternated for three rounds with a local build storing 12, which was never committed:

| | 11 at once (`main`) | 12 at once |
|---|---|---|
| The commit | 1,425, 1,372, 1,358 ms | 1,377, 1,385, 1,351 ms |
| Search, api idle, median | 37 ms each round | 37 ms each round |
| Search during the commit, median | 72.2, 69.0, 65.2 ms | 72.5, 72.0, 68.8 ms |
| Search during the commit, p95 | 83.2, 79.8, 78.2 ms | 86.1, 81.0, 79.6 ms |

  - **The default stays one fewer than the cores.** Leaving a core free is 0.3 to 3.6 ms better at the median,
    inside the spread between rounds, and the commit takes the same time either way.
  - The stand-in is the first 150 uniquely named STLs between 20 kB and 3 MB in the owner's corpus, sorted by path:
    237,251,150 bytes, not goal 2's 270,719,950. The corpus has changed since.

**Housekeeping** (read only; nothing removed).
- **`storage/` in the repo root:** 155 MB, 484 files owned by the container's uid 10001, written from 2026-09-05 to
  2026-09-13, and ignored by git. It is still the compose stack's storage root: `compose.yaml` mounts
  `${LAPIDARY_STORAGE_ROOT:-../storage}`, and `deploy/.env` leaves that unset. Its rows are in
  `lapidary_lapidary-db`.
- **`lapidary_lapidary-db`:** 185.8 MB, the compose stack's Postgres, still declared.
- **`lapidary_lapidary-uploads`:** empty, still declared.
- **`lapidary_lapidary-blobs`:** 80 MB, 312 files under `blobs/`, written on 2026-09-05 and 2026-09-07.
  `compose.yaml` no longer declares it; its note calls it the store of a deployment from before the folder layout,
  which nothing copies across.
- **Answered, and carried out (2026-09-16).**
  - `lapidary_lapidary-blobs` (80.7 MB) and an orphaned test-database volume (116.3 MB) are gone.
  - The compose stack's store is kept: `storage/` (155 MB) and `lapidary_lapidary-db` stay together, with
    `lapidary_lapidary-uploads` beside them.
  - `lapidary-occt:goal4` and `lapidary-occt:goal5` are gone, about 1.14 GB between them. The kernel the
    build needs is the copy at `target/occt/`.
  - Left alone deliberately: another project's 15.2 GB builder image, the build cache, `postgres:18`, and the
    running test database's own anonymous volume. Nothing was pruned — every removal named its object.

**Recorded, not built.**
- **From the goal file,** until a real library needs each:
  - streaming bundle import, and ZIP64;
  - `notify` in place of the watch's poll;
  - per-file job stages, decided against (FEATURES §1);
  - the `renameat2(RENAME_NOREPLACE)` fallback;
  - a lock across the adopting and reaping jobs;
  - a 3MF upload's staged copy counted as phantom by `0026`.
- **Found along the way:**
  - A touch tap on the grid with no hover at all, which now compiles the viewer as it opens, was not measured,
    and neither was the warm-up on a GPU renderer.
  - A drag held over a closed category does not open it.
  - A new file whose 12-digit and whole-hash names are both held by quarantined bytes fails transiently until
    the sweep, and no test reaches that.
  - `write_manifest` still writes `metadata.json` with blocking file I/O while the part's row is held.

**Teardown.**
- **Review.** A fresh reader, a subagent, read the goal's code (`d07629e..08d7d69`, docs aside). It found nothing
  high. It found these sound: the copy's writers, `sorted_page!`'s binds, `bundle_parts`' refusals and order, step
  8's names and reaps, the watch, the menu and the lock check. It raised seven findings, all acted on
  (`1556601`), each fix's test seen failing first or mutation-checked:
  - **A category created inside the selected one stayed hidden** in its closed branch. That branch now opens. Seen
    failing first.
  - **A selected category the tree did not yet hold was never opened to** once a later read brought it. The
    sidebar now waits until it holds the category. Seen failing first.
  - **A part row with no revision ended a sorted grid early.** It took a place on the page, the cards' join dropped
    it, and the short page read as the last. `top` now leaves it out. Seen failing first. The check costs sorted
    pages over 20,000 parts about 0.2 ms: 3.1 ms against 2.9 to 3.0 ms.
  - **`write_manifest` read on a second pooled connection while holding the first,** so writers that filled the
    pool stalled it, and every ingest now writes its first manifest there. It reads on the held connection. Seen
    failing first, on a pool of one, as `PoolTimedOut`.
  - **`bundle_parts` aggregated a part's sources once per revision.** Now once per part. Over three alternated
    rounds on the same data, planning 500 parts went from 70.9–71.5 ms to 66.0–67.3 ms, and 40 parts from
    6.8–7.0 ms to 6.4–6.5 ms.
  - **The sorted anchor's doc** said a part revised since the last page still marks where the next one starts. It
    now says the anchor moves with it, so the next page repeats rows or skips them.
  - **Tests that proved less than they claimed:**
    - the first-manifest test now also checks the file against the fixture: its hash, its name and the triangle
      count;
    - a new test takes the whole-hash name past two quarantined names;
    - the bundle refusal test covers a part with no revision.
  - **Mutation-checked, all 6 caught:** the new branch left closed, a category opened to before the tree holds it,
    the revision check dropped, the second connection, a part with no revision bundled, and the 12-digit name
    alone.

---

## Shared libraries (2026-09-16)

Sharing models between people who already know each other, decided with the owner on 2026-09-16 and
sequenced ahead of Phase 8. What the work is built on:

- people who know each other, paired by hand: no public directory, no tracker, no swarm;
- a LAN, or a VPN they already run: no hole punching and no relay;
- a share is a category and everything under it, including parts added later;
- everyone paired sees every share, and a request is granted unless that share says ask first;
- the package is pulled straight from the sharer, in hash-checked pieces that resume;
- licences travel and are shown, with a warning to the sharer, and never a block;
- a `peer` role beside `api` and `worker`, off until switched on. `PRODUCT.md`'s line that the image
  fetch is the only outbound request is rewritten when that role lands, not before.

**What a bundle carries, carried** (`634df2c`).
- **The hole.** `import_part` replayed a part's revisions and read nothing else from the manifest, so
  a part's number, its tags and its sources — the licence among them — were dropped on every import.
  The export has written all three since Phase 4 slice 2, so the loss showed only on the receiving
  side.
- **The change.** A part the import creates is given its number, its tags and each of its sources,
  through `PgParts::set_part_number`, `set_tags` and `add_part_source`. A part this library already
  holds is left alone. Prices stay out, as they stay out of a manifest.
- **Tests:** an imported part arrives with its number, its tags and its source licence, seen failing
  first with `part_number` still `None`; a second import leaves a part's own tags alone.
- **Mutation-checked, all 5 caught:** the number never written, the tags never written, the sources
  never written, the licence dropped while the rest of a source travels, and the guard widened so a
  part already held has what was typed here overwritten — which only the second test catches.
- **Decided without the owner:**
  - Metadata is written for a part the import creates and not for one it revises. Nothing records
    whether a local value was typed here or imported, so the safe half is the one taken.
  - A part's *name* is still not taken from the manifest. `part_name()` derives it from the file name
    on every path into ingest, and changing that reaches scans and uploads too.

**Two installations that can tell each other apart** (`a62d133`, `3237f5c`).
- **The device id** (`crates/lapidary-core/src/device.rs`): the BLAKE3 of the public key an
  installation presents, in Crockford base32, in groups of five. It is what two people paste to each
  other, and it is the whole of the credential — an identifier, never a secret, exactly as a blob
  hash is.
- **The listener** (`crates/lapidary-peer`): an Ed25519 keypair per installation at
  `$LAPIDARY_PEER_DIR/identity.pkcs8`, written `0600` as it is created; RFC 7250 raw public keys on
  both ends, so no certificate is generated and no X.509 is parsed anywhere in the trust path; and a
  `GET /peer/v1/hello` that answers what this installation is called. A machine nobody paired with is
  refused *during the handshake*, so it reaches no route and learns nothing beyond this one's id.
- **No new dependency.** `rustls`, `tokio-rustls` and `ring` were already in the tree through
  reqwest's `rustls-tls-native-roots`, and are now named directly in `[workspace.dependencies]`.
  axum 0.8's `Listener` trait takes the TLS listener, so the peer role serves through the same
  `axum::serve` and the same shutdown token as the api and the worker. No `rcgen`, no
  `ed25519-dalek`, no `axum-server`. `cargo deny check licenses` is green with `ring` direct.
- **Two bugs, both in the trust path, both found by the tests rather than by reading.**
  - The id hashed `ring`'s raw 32-byte key while rustls presents a `SubjectPublicKeyInfo`, so the
    digests were of different bytes and *every* connection was refused. Both ends now hash exactly
    what goes on the wire, which is also why no DER has to be unwrapped to check it.
  - The signature check then delegated to `rustls::crypto::verify_tls13_signature`, which parses its
    argument as an X.509 certificate: handing it a bare key failed as `BadEncoding` on every
    connection. It now calls `verify_tls13_signature_with_raw_key`. There is no TLS 1.2 equivalent
    in rustls, so that arm refuses rather than falling back to the certificate path — both configs
    pin TLS 1.3, so it is unreachable, and a later version change must not quietly turn the pinning
    into something else.
- **`LAPIDARY_ROLE=peer`** serves the peer protocol and nothing else: the router `lapidary-api`
  builds for it is empty, and `lapidary-api` may never depend on `lapidary-peer`
  (`xtask/src/layers.rs`'s `FORBIDDEN_PAIRS`, by name). `lapidary-peer` is L3 rather than L2 because
  it reaches `lapidary-targets`, and an L2 crate may not depend on another.
- **Off unless asked for.** The service is in `deploy/compose.sharing.yaml`, an overlay, so the
  plain stack still opens no listener. `check-deploy` learned to read it: the per-service rules are
  split into `per_service`, and `check_overlay` applies those without the two whole-file rules that
  would fail an overlay for having no worker of its own. The two files cannot simply be concatenated
  — `parse_services` stops at the second `services:` key.
- **Tests, each seen failing first against `todo!()` bodies:** an identity is named by the digest of
  what it presents, two installations differ, an installation keeps its id across a restart, the
  handshake alone succeeds between paired installations with each end's answer read separately, and
  a paired installation is answered while a stranger never reaches a route. Four `check_overlay`
  tests, including one asserting that `check_compose` *would* refuse the overlay — which is why that
  function exists.
- **Mutation-checked, all 4 caught:** any key allowed, the paired list emptied, the digest taken over
  the wrong bytes, and raw-public-key negotiation switched off. Six more on the device id, all
  caught — one of which, a surviving mutation, is what found that a non-canonical last character let
  two different-looking ids name one machine.
- **The refusal names the machine** (`3e335a3`). S1a's own exit asked for this and the first cut did
  not do it: `PeerListener::accept` threw the error away and the test asserted only that the failure
  was not a status, so two people who mistyped one device id between them got silence at both ends.
  Each end now logs the id it turned away, once, and says which end it is — the accepting side was
  never paired with it, the connecting side expected somebody else at that address. The wording
  belongs to `Pinned::accepting` and `Pinned::connecting` rather than to each call site, so the test
  builds the same two ends the configs build. A second test covers the connecting end refusing a
  machine that answers at a right-looking address, which is what a wrong address actually produces
  and which nothing exercised before. Mutation-checked, all 4 caught: the line removed, the id
  dropped from it, and each end handed the other's wording.
- **Measured, but statically.** `deploy/compose.yaml` publishes 8080, 8081 and 3000 and holds the
  string `peer` nowhere; the peer role, its bind on 8082 and its port exist only in the overlay. The
  live `ss -ltn` check the plan asked for needs `compose up`, which builds images, which needs the
  owner's word — so it is recorded as not done rather than reported as done.
- **Decided without the owner:**
  - **Migration `0037` is deferred to S1b.** The plan put `peer_identity` and `peer` here, but the
    identity lives on disk by design and nothing reads those tables until S1b adds the routes. A
    table with no reader is what the ladder says to skip.
  - The peer service builds the `api` target of `deploy/Containerfile`: the peer role links no CAD
    kernel, so it must not build the target that carries OCCT.
  - The identity key is on disk rather than in Postgres, for `upload_dir`'s reason — a key in the
    database is a key the api's own credentials can read.
  - **Left for S4, recorded rather than fixed.** `PeerListener::accept` awaits the handshake inline,
    so one connection that opens TCP and never finishes holds up every other; and a `tcp.accept()`
    error that persists spins the loop rather than backing off. Both are the same subject as S4's
    rate and concurrency limits and are picked up there, so S4 inherits them instead of finding them
    again. Neither is exposed today: the role is off until an owner switches it on.

**The list of people you share with** (`b6bab3c`, `eb21f24`, `4dd9e6f`, `0271ebc`, `2c2d3d1`, `0035756`).
- **Tables** (`0037`): `peer_identity`, one row naming this installation, and `peer`, one row per installation
  paired by hand. The key stays on disk and only its digest is stored. Removal is soft. See `DATA.md` §7.1.
- **The hello round** (`crates/lapidary-peer/src/sync.rs`). Every 15 s the peer role reads who is paired and
  what this installation is called, brings its roster up to date, then asks each paired installation what it
  is and records the answer: seen, with the name it gave, or why not, in words. The TLS verifier reads that
  same roster at every handshake, so a pairing or a removal made through the api takes effect within a round,
  with no restart.
- **The api** (`crates/lapidary-api/src/sharing.rs`): `GET` and `PUT /api/sharing/identity`, `GET` and
  `POST /api/sharing/peers`, `DELETE /api/sharing/peers/{device}`. A mistyped id is refused in the id parser's
  own words, an address is a host and a port with no scheme or path, and this installation's own id is refused.
- **The page** (`web/src/routes/sharing.tsx`), linked as "Shared libraries" beside Removed. `LAPIDARY_API` now
  points the dev and preview proxy at another api, so two stacks on one machine each get their own page.
- **A bug the tests found.** A refusal from this end's own verifier reaches reqwest inside two nested
  `io::Error`s, and an `io::Error`'s `source` skips the error it carries, so the wrong machine at an address
  was first reported as nothing answering there. The walker now opens each `io::Error` it meets.
- **Tests.** Seen failing first against stubs: 7 for the tables, 5 hello rounds against real loopback
  listeners, 7 api routes and 7 page tests. The live-roster unit test and the name-cleaning test arrived with
  their code; the mutations below are what cover them.
- **The hello-round tests live in `bin/lapidary-server/tests/peer_sync.rs`,** not in the peer crate.
  `cargo deny` refused them there: `deny.toml` lets only a fixed list of crates take `sqlx`, and says that a
  longer list means SQL has leaked. `lapidary-peer` holds no SQL and now takes no `sqlx`; the binary that wires
  the peer role is already on the list for exactly these tests' reason.
- **Mutation-checked, 23 of 23 caught** across the four layers (`target/sharing-check/mutate-s1b.sh`), and
  S1a's four re-run against the roster, all caught. The script's first run reported seven caught while testing
  nothing: `timeout` cannot run a shell function, and its "No such file" exit read as a failure. It now counts
  a mutation caught only when a test or the compiler is seen failing, and says so when the tests did not run.
  One mutation, a host allowed to hold `/`, would have survived; `nas.local/lapidary:8082` is the test case
  added for it.
- **Measured, two stacks on one machine** (`target/sharing-check/two-stacks.sh`: one binary, two scratch
  databases, no image build).
  - Each pasted the other's id and address through its api. Both showed the other online **28 s** later —
    two hello rounds, as the order of the rounds predicts: the first hello can arrive before the other side's
    round has taken up the pairing.
  - A removed B. A's list emptied, and A's `peer` table still held the row, marked removed.
  - **16 s** later B showed A offline, with "turned this one away" as the reason, and A's peer log named B's
    device id as refused.
  - A paired with B again. Both were back online **13 s** later — B included, which happens only once A's
    listener stops refusing B — and A's `peer` table held the one row, no longer removed. So a removal both
    takes effect in the listener and comes undone there, not only in the tables.
  - All seven figures are one run from fresh databases. Screenshots of both pages, paired, after the
    removal, and after pairing again, in `target/sharing-check/shots/`.
- **Decided without the owner:**
  - **The hello round runs in the peer role, not as a worker job.** The plan put outbound peer requests in the
    worker, which would mean mounting the identity key into a second container. The round is a timer with no
    row to lease, the quarantine sweep's reason for not being a job either.
  - **`PUT /api/sharing/identity` sets this installation's name,** which its hello carries, so each list shows
    what the other side calls itself rather than a bare id. The plan did not say what it set.
  - **`last_error` beside `last_seen_at`:** "offline" alone cannot tell a machine that is switched off from one
    that has not added this one.
  - `PRODUCT.md`'s outbound-request line is rewritten here rather than later, because the hello is the first
    outbound peer request.
- **Left for later:**
  - 28 s from pairing to online is two rounds. A `NOTIFY` when a row is added would start a round at once.
  - **For S4:** a connection already open outlives a removal until it closes. Each hello builds its own client,
    so it does not show today; a long pull would. *Closed in S4:* every share and file route asks the database at
    every request, and a test keeps one connection open across a removal and sees its next request refused.
  - Hellos go one at a time, each allowed 5 s. Past about six machines that do not answer, a round outlasts the
    online window. *Closed in S2b:* eight at a time (`HELLOS_AT_ONCE` in `sync.rs`), and the `ponytail:` is gone.

**The listener, hardened** (goal 7 stage 1, `5be7d13`). What S1a recorded for S4, done first so everything after it
measures the listener that ships (`docs/superpowers/plans/2026-09-17-shared-libraries-goal.md`).
- **The bug, confirmed:** `PeerListener::accept` awaited each TLS handshake where it accepted the connection, so one
  connection that opened the peer port and said nothing held up every connection after it for as long as it stayed
  open. Each handshake now runs in a task of its own, allowed 10 s, and only finished connections reach axum.
- **A failing `accept()`** backs off, 100 ms doubling to 1 s and back to 100 ms after a success, instead of retrying at
  once for ever. The refusal comment is narrowed: the verifier's log line records a *pinning* refusal; a handshake
  that dies before any key is presented leaves no record.
- **Tests, each seen failing first for its own reason:** a paired hello behind a silent connection timed out
  (`Err(Elapsed)`); a silent connection was never closed (`Err(Elapsed)`); the backoff was a `todo!()`.
- **Mutation-checked, 4 of 4 caught** (`target/sharing-check/mutate-g7-s1.sh`): handshakes awaited inline, a handshake
  allowed a day, a backoff that never grows, a backoff with no ceiling. Not mutated, and said so in the script: the
  backoff's reset after a success and the accepting task's exit when the listener is dropped — no test can make
  `accept()` fail persistently or watch the task end.
- **Measured, two stacks, four TCP connections held open against A's peer port and re-opened every 12 s**
  (`target/sharing-check/silent.py`), the S1b binary against this one:

  | | S1b listener | hardened listener | S1b, no silent connections |
  |---|---|---|---|
  | pairing to both online | 36 s | 27 s | 28 s |
  | a removal seen by B | 34 s | 15 s | 16 s |
  | pairing again to online | 35 s | 13 s | 13 s |

  The live run shows a slowdown rather than a hang, because each silent connection closes every 12 s and the old
  listener's stuck handshake then fails and moves on. A silent connection that stays open indefinitely does hang the
  old listener; the first test above is that case.
- **Decided without the owner:** 10 s for a handshake; the backoff's 100 ms and 1 s; finished connections queued 64
  deep before `accept` takes them.
- **Closes** S1a's two items left for S4: the stalled handshake and the spinning accept.

**Share a category** (goal 7 stage 2, S2a: `913c7ee`, `788ad55`, `62d3631`, `a1d05d0`, `5ec4f0c`).
- **Tables** (`0038`): `share`, one live share per category, removed softly. Nothing lists parts: a share is the
  category and everything under it, so the catalogue walks the folder tree at read time, with the grid's own
  joins for a part's current file and thumbnail. Every read that follows a share requires the share and its
  category to be live, so deleting a shared category withdraws it.
- **The peer routes** (`crates/lapidary-peer/src/shares.rs`): `GET /peer/v1/shares`, a share's catalogue in pages
  keyed by `source_path`, and a part's thumbnail. Each asks which installation is asking before it reads
  anything, and the answer is the key the TLS handshake verified — `PeerDevice`, carried to the route through
  axum's connect info (`into_make_service_with_connect_info`), never anything the request says. A test serves a
  route through the real listener and checks it sees the guest's id.
- **The api** (`crates/lapidary-api/src/shares.rs`): a library's shares, a preview counting parts with no licence
  recorded and parts licensed non-commercially, sharing, everything shared, and stopping. The warning is shown
  and never blocks.
- **The page:** a Share action beside Rename and Delete, a "Shared" mark on the tree, a dialog that shows the
  counts before anything is sent, and the sharing page's list of what this installation shares.
- **Found by the tests and gates, not by reading:** a `use` of a `macro_rules!` macro is dead when the macro is
  defined above its uses (textual scope); ts-rs types an `i64` as `bigint` unless it carries
  `#[ts(type = "number")]`; the bare-strings lint keeps every strings.ts template segment of five characters or
  more, so `` `${n} parts` `` made the grid's `['parts', library]` query keys read as copied strings; and two test
  stubs that reject unknown requests needed a `/shares` arm.
- **Two test holes found while writing the mutations, closed before running them** (`5ec4f0c`): sharing another
  library's category was checked only by the value returned, not by what was written, and the preview's
  library check had no test.
- **Mutation-checked, 18 of 18 caught** (`target/sharing-check/mutate-g7-s2a.sh`, in the gates' own build
  configuration): the subtree, removed parts, removed peers, stopped shares, thumbnails outside the share, `NC`
  inside a word, the unrecorded count, a share across libraries, the device read from TLS, both route gates, the
  catalogue's `next`, the preview's library, and five in the page. Four not mutated, with reasons in the script.
- **Not measured live on its own:** S2b's exit browses a 1,000-part share on two stacks, which exercises these
  routes over TLS end to end.
- **Decided without the owner:**
  - a stranger and somebody whose share was withdrawn get the same answer (`404 notShared`), so nobody learns
    what is shared by asking;
  - non-commercial is `NC` as a token of its own, or the words spelled out, never `nc` inside a word;
  - sharing a category that is already shared answers with the same share;
  - the dialog opens on Cancel, as the delete confirmation does;
  - a catalogue page is 200 parts unless asked, and never more than 500;
  - a share's digest is its part count and the newest `part.updated_at` under it. S2b relies on it and must
    check that a new revision moves `updated_at`.

**Browse what somebody shares** (goal 7 stage 3, S2b: `17ac18b`, `2261583`, `ac8c4fd`, `b89ca31`, `0a5486e`).
- **The mirror** (`0039`): `peer_share` and `peer_share_part`, a cache of another installation's list and never this
  installation's data. Taking up an offer adds shares, keeps names and counts current, deletes with their parts the
  shares no longer offered, and answers only the shares never read or read under another digest. A catalogue is
  replaced whole in one transaction, so a read that fails part-way leaves the mirror as it was.
- **The hello round** (`sync.rs`): hellos go out eight at a time — three machines that accept and never answer cost a
  round 6 s rather than 15 s — and every installation that answered is then mirrored, beside the rounds rather than
  inside one, never twice at once. The round wakes on the sharing channel as well as the tick.
- **Browsing** (`crates/lapidary-api/src/sharing.rs`, `web/src/routes/sharing_.shares.$shareId.tsx`): under each person,
  what they share; a shared library's page with who shares it, when it was last read, and its parts in pages — each
  with a preview, its licence or that none is recorded, and its format and size. All read from the mirror.
- **A bug in S2a, confirmed and fixed:** recording a revision leaves `part.updated_at` alone, so S2a's digest never
  moved for a revised part and a puller would have kept a stale hash. The digest now counts revisions; a test saw it
  not move first.
- **Mutation-checked, 14 of 14 caught by tests** (`target/sharing-check/mutate-g7-s2b.sh`). One first counted only as
  "caught by the compiler" — pushing `None` for every thumbnail broke type inference, which proves nothing about the
  tests — and was rewritten to store empty thumbnails instead, which a test catches. Not mutated: reading every
  catalogue page rather than the first, which a unit test would need 500 parts for; the measurement below read 998
  across 2 pages.
- **Measured, two stacks** (`target/sharing-check/seed-a.sh`, `measure-s2b.sh`, `measure-s2b.log`):
  - **The sharer's library:** the 1,000 smallest loose STLs of the corpus (6.09 GB), scanned by a worker at concurrency
    2 in 435 s. **998 ingested**: two files were refused, rightly, for non-finite vertex coordinates
    (`BWB1_10_SUP.stl`, `GotNML3_1_SUP.stl`). Store 5.7 GB; all 998 with thumbnails.
  - **Pairing to both online: 15 s** with the notification, against S1b's 28 s.
  - **The licence preview** for sharing `STL Files`: 998 parts, 998 with no licence recorded, none non-commercial —
    a scan records no licences.
  - **A shared it; B had mirrored all of it 19 s later.** B's read: 2 catalogue pages, 391,764 bytes (about 196 KB a
    page of 500), 998 parts, 38,522,502 bytes of thumbnails, none skipped. The largest thumbnail was 65,532 bytes,
    just under the 64 KB cap.
  - **B browses all 998** through its api in 2 pages of 500 (270,008 bytes of JSON); a thumbnail answers
    `200 image/webp`, 30,626 bytes.
  - **An unchanged share is not read again:** 45 s later B had still read the catalogue once.
  - Screenshots: `target/sharing-check/shots/s2b-b-sharing.png`, `s2b-b-library.png`.
- **Decided without the owner:**
  - the mirror deletes what a sharer stops offering, as a cache may; the page says the sharer stopped offering it;
  - a thumbnail is kept only below 64 KB, the inline limit a sharer stores it under;
  - eight hellos at once; one mirror a device at a time; 30 s a mirror request;
  - a shared library's page is 100 parts unless asked, never more than 500;
  - one insert a part while replacing a catalogue (`ponytail:` in `mirror.rs`), about a second for 1,000.
- **Left for later:**
  - Sharing a category wakes only the sharer's own peer role; the other side reads it on its next tick, which is most
    of the 19 s. Telling a paired installation at once needs a request from sharer to puller, and belongs with S3.
  - Part names are still derived from file names, so a corpus library reads as file stems.

**Pull it** (goal 7 stage 4, S3: `4eb607d`, `f343622`, `4f28a6b`, `c569248`, `44b9574`, `31cef9d`, `0500139`).
- **The sharer's file route** (`crates/lapidary-peer/src/blob.rs`): `GET /peer/v1/shares/{id}/blob/{blake3}` asks who is
  asking first, then whether the hash is the source file of a live part inside the share, walked as the catalogue walks
  it (`PgShares::blob`) — content addressing is not authorization. `Range: bytes=N-` resumes; stored bytes may be
  compressed, so the route reads and throws away the first N and logs how many (`skipped_bytes`). A range past the end
  is `416`.
- **`check-deploy` learns the peer role:** it may name `SourceReader` only in `blob.rs`, `SourceWriter` only in
  `pull.rs`, and never `SourceStore` or `SourceRelocator` (`check_peer_boundary`, tested the way the api's rules are).
- **The puller** (`0040`, `crates/lapidary-db/src/pulls.rs`, `crates/lapidary-peer/src/pull.rs`): the api records a pull
  and wakes the peer role. Each file the destination does not already hold at its place is staged as `<blake3>.part`,
  resumed from the staged length, and checked against its BLAKE3 when whole; wrong bytes are dropped and fail the pull.
  The files go into bundles of at most 64 MiB and 1,000 files, stored with `SourceWriter` and queued as `ImportBundle`
  into one batch. Parts land at `Shared/<sharer's name> (<first group of their device id>)/<their source path>`, so
  import files them in categories by their directories, and once the batch settles each part is named with its sharer
  (`part_provenance`). A pull is a row, so a peer role stopped part-way picks the same pull up and fetches the rest.
- **The overlay** mounts the store and a second named volume, `lapidary-peer-staging`; the key's volume still holds the
  key alone.
- **The page:** Pull all on a shared library, into a chosen library, with fetching progress, the import batch, and what
  the pull moved or why it stopped; the picker offers the library the share was last pulled into. A pulled part's page
  says who it came from (`sharedBy`).
- **A bug found by the measurement, fixed:** B's peer role was killed after a file's last byte was staged and before its
  check. The restart asked for a range starting at the end, A rightly answered `416`, and the file was dropped and
  fetched whole a round later — 14,999,984 bytes more than the catalogue predicted. A staged file of the full length is
  now checked without a request (`44b9574`); a test saw the `416` first. The screenshot of the first run also showed the
  picker offering the wrong library after a pull (`31cef9d`).
- **Found by the tests and gates:** `verify slice`'s catalogue test, that every table referencing the part chain is one
  purge deletes from, caught `part_provenance` cascading instead (`0500139`); purge now deletes it by name. A type added
  to the part detail needs every derive the detail has (`Clone`,
  `Deserialize`); and the bare-strings lint reads `'refused'` in a JSX ternary as a rendered string, so the refusal is
  worked out above the markup.
- **Mutation-checked, 21 of 21 caught by tests** (`target/sharing-check/mutate-g7-s3.sh`, the gates' own build
  configuration): reachability, the access check, the skipped bytes, the `416`, the peer's deploy rule; resuming from
  zero, a `206` overwriting what was staged, the whole-staged-file check, the hash check, a mismatch kept, placement
  without the device group, a slash kept, placement bypassed, held files fetched again, provenance unwritten, a
  finished pull picked up again; the api's library check and `sharedBy`; the chosen library, the pulled library, and the
  part page's line. One (`range-past-end-served`) is caught by the handler panicking on the subtraction the refusal
  guards, not by a refusal.
- **Measured, two stacks with a worker each** (`target/sharing-check/measure-s3.sh`, `measure-s3.log`; the run before
  the fix is `measure-s3-first.log`):
  - **A** scanned corpus-1g (138 STLs) into a controlled library in 74 s, gave three parts a licence, and shared
    `STL Files`. **B's mirror predicted 138 files, 1,077,177,442 bytes.**
  - **B pulled all of it cold** into a hobby library, and its peer role was killed with `kill -9` once the pull said half
    its bytes were fetched: 81 files and 615,029,404 bytes reported, 630,029,388 bytes staged whole and 417,792 in one
    part file. Started again, it fetched the other 446,730,262 bytes in 56 requests — **one resumed with
    `skipped_bytes=417792`**, no stall, no refusal. **Moved in all: 630,029,388 + 417,792 + 446,730,262 = 1,077,177,442
    bytes, the prediction to the byte.** The fetch took about 2 s over the loopback on each side of the kill; the pull
    was done 147 s after it was asked for, almost all of it the worker importing 138 parts at concurrency 2
    (155 jobs, 138 ingested, none failed). Staging was left empty.
  - **Where they landed:** 138 parts, all under `Shared/Furkan’s workbench (4TQN0)/`, in 32 categories 7 deep, the three
    licences on their parts, and every part named with its sharer; a licensed part's page answers `sharedBy` with the
    sharer's name and device id.
  - **A recorded one new revision** (a rescan with one file changed: 137 skipped, 1 revised) and **B's mirror took it up
    1 s later. B pulled again: 1 file, 4,576,184 bytes, one request.** The import counted it unkept — B's library is a
    hobby library, which keeps no revisions — and B still holds 138 parts at 138 paths, none duplicated.
  - Screenshots: `target/sharing-check/shots/s3-b-library.png`, `s3-b-library-again.png`, `s3-b-part.png`. The part
    page's "From" line is below the shot's fold; the api answer above is its check.
- **Decided without the owner:**
  - a pull is of a whole share; the api takes no selection yet;
  - the destination for the measurement is a hobby library, where a changed file is counted unkept, as a rescan counts
    one. A controlled destination refuses a changed file, because a bundle carries only the sharer's current revision
    and import will not graft it onto a history it does not start with;
  - a sharer's segment of the path replaces `/`, `\` and control characters with `-`, and is the device group alone when
    they gave no name;
  - bundles of at most 64 MiB and 1,000 files, compressed in the store as an uploaded bundle is; each part's one
    revision is labelled `A`, came by `ingest`, and carries no date, which the catalogue does not have;
  - a pulled part's sources carry only its licences; the mirror holds no url or vendor;
  - one pull at a time, oldest first (`ponytail:` in `pull.rs`); a pull that stalls tries again on the hello tick, and
    wrong bytes or a refusal fail it;
  - staged files are deleted once the batch is recorded, so a restart between storing the bundles and recording the
    batch bundles again, which import skips.
- **Left for later:**
  - Choosing which parts to pull, in the api and on the page.
  - A controlled destination taking a sharer's new revision: the bundle would need the history the destination holds.
  - A part the sharer moves to another category is pulled again at its new path as a new part, and a sharer who
    renames themselves gets a new folder.
  - A pull whose sharer is removed is left unfinished, since the peer role no longer picks it up; S4's taking it back
    should fail it with a message. *Closed in S4:* it is picked up and fails, saying so.
  - Progress moves a file at a time.
  - Still from S2b: sharing a category wakes only the sharer's own peer role.

**Ask me first, and taking it back** (goal 7 stage 5, S4: `9f379fe`, `ad6d60e`, `31e6f37`, `35bf13e`, `6b37546`,
`46c6b10`).
- **Tables** (`0041`): `share.mode` (`open` or `ask`) and `share_grant`, one row a person a share, `asked`, `granted` or
  `denied`, with `decided_by` null — the seam Phase 8's users fill. `pull` gains `waiting` and `paused`.
- **Asking first, end to end.** A share that asks first stays browsable to everyone paired; only its files need a grant.
  `POST /peer/v1/shares/{id}/request` records a request once and answers where the asker stands. The puller asks before
  every attempt, so a pull waits — saying whose permission it waits for — until the owner lets them pull, then carries
  on; a decline fails it saying so. The owner sees who asked on the sharing page, with Let them pull and Decline, and can
  change an answer later. The blob route checks the grant on every file request (`askFirst`, `denied`).
- **Taking it back.** Stopping a share, or removing somebody, refuses the next request, on a connection already open
  too — which closes S1b's open connection outliving a removal. The sharer's refusal stays undistinguished, as S2a
  decided; the puller names the share it was pulling from its own copy of the name. A pull whose sharer was removed here
  fails, saying so. Parts already pulled stay.
- **Pause** on the puller's side: the peer role stops after the file it is fetching, and resuming carries on from what is
  staged. A pause that arrives after the peer role read the pull still stops it.
- **Limits:** at most two files at once to one installation and eight in all; past either, `429 busy` and try again,
  which a pull treats as a stall. A file's count is held until its body is sent or dropped.
- **Your pulls** on the sharing page: the newest pulls by the share they were of — added when the measurement showed that
  once the mirror lets a stopped share go, the share's page can no longer find its pull, and the message naming the
  share was shown nowhere (`6b37546`).
- **Found while writing the mutations, closed first** (`35bf13e`): nothing tested a stream released when its handler
  returned rather than when its body was sent, or a pause the peer role had not yet read.
- **Mutation-checked, 24 of 24 caught by tests** (`target/sharing-check/mutate-g7-s4.sh`): the grant states (open,
  asked, granted, denied; a removed person's grant; answering on a stopped share; files for a denial; the blob route
  skipping the grant), the per-request guard on an open connection, both limits, releasing a stream early and never;
  a waiting pull fetching, a denial waiting, a removed sharer unsaid, a stopped share unnamed, a pause overwritten, a
  paused pull picked up; the api's unknown request, ask-first dropped, the pulls list losing a withdrawn share's pull;
  and four in the pages. Not mutated: the page polling a waiting pull, and asking again after a denial.
- **Measured, two stacks with a worker each** (`target/sharing-check/measure-s4.sh`, `measure-s4.log`; the run before the
  pulls list is `measure-s4-first.log`):
  - **A shared corpus-1g (138 parts, 1,077,177,442 bytes) asking first.** B's pull was waiting at once — "Waiting for
    Furkan’s workbench to let you pull STL Files." — and 20 s later was still waiting with **0 bytes staged and 0 file
    requests to A**; A's page listed Ayşe’s workshop asking for STL Files.
  - **A granted; 10 s later B was fetching** — the hello tick, since a grant wakes only A.
  - **Paused at half way:** 75 files and 555,158,100 bytes reported, 76 files and 562,657,884 bytes staged (the file in
    flight finished), none partial; 5 s later nothing more had moved. **Resumed:** 514,519,558 bytes in 62 more
    requests. **76 + 62 = 138 requests, 562,657,884 + 514,519,558 = 1,077,177,442 bytes — nothing moved twice.**
  - **A stopped sharing mid-pull:** B pulled into a second library, paused at 49 of 138 files, A stopped sharing, and B
    resumed. **1 s later the pull had failed: "Furkan’s workbench no longer shares STL Files with you. Parts already
    pulled stay."** B still holds its 138 parts; the sharing page lists the stopped pull above the finished one.
  - Screenshots: `target/sharing-check/shots/s4-a-sharing.png`, `s4-b-stopped.png`.
- **Decided without the owner:**
  - asking first closes the files, not the catalogue, so a share that asks first can be seen and asked for;
  - asking again changes nothing, a denial included; only the owner changes an answer;
  - the share is named by the puller, not by the sharer's refusal, which stays the same for everyone;
  - two files at once a person and eight in all, counted in memory: a restart forgets the counts, which are only in
    flight anyway;
  - a pull is paused between files, not mid-file;
  - the sharing page lists the newest twenty pulls.
- **Left for later:**
  - A grant wakes only the sharer; the puller notices on its next tick, which is the 10 s above.
  - A failed pull's staged files stay (50 files, 378,474,850 bytes after the stop above) until a pull of the same files
    uses them; nothing clears staging on its own.
  - A waiting pull at the head of the queue holds the pulls behind it, as any stalled pull does (`ponytail:` in
    `pull.rs`).
  - Switching an existing share to ask first is the api's (sharing it again with `asksFirst`); the page offers it only
    when sharing.
  - The puller's page does not yet say, before pulling, that a share asks first.
  - A share switched back to open still lists its old requests on the sharing page (`PgShares::requests` reads every
    grant row as though its share asked first). Files are unaffected: the blob route reads the share's real mode.
  - `0040` and `0041` have only been applied to fresh databases, by the tests and both two-stack runs. Both are safe on
    an existing one as written: `0040` adds tables, and `0041` adds a defaulted column and widens a CHECK.

**Goal 7 closed** (2026-09-17). The listener hardening, S2a, S2b, S3 and S4 are each merged `--no-ff` with `cargo xtask
verify slice` green on the merged tree, mutation-checked (4, 18, 14, 21 and 24 caught), and measured on two stacks as
recorded above. `docs/DATA.md` §7, `docs/FEATURES.md` §10 and `docs/ARCHITECTURE.md` describe what was built, and
`PRODUCT.md` says what the peer role now sends to the installations paired with it. Nothing was pushed.

---

## Containers (2026-09-17)

Goal 8 builds `deploy/`'s images from `main` and runs them: the plain stack, sharing between two compose projects, an
upgrade from the code before goal 7, and the Containers workflow. Goal file:
`docs/superpowers/plans/2026-09-17-container-images-goal.md`. This section is its ledger.

**Preflight** (2026-09-17, 11:59; `main` at `41afd3e`, two plan commits ahead of `origin/main` at `d353d70`).
- `lapidary-test-db` and another project's `trench-bot` running; nothing on 3000, 8080–8082, 13000 or 18080–18082.
- **Disk:** root 18 GB free and `/mnt/Storage` 50 GB. Docker held 16.0 GB of images (15.2 GB another project's), 21.2 GB
  of build cache (6 GB reclaimable) and 4 volumes.
- **`docker builder prune -f`** (unused cache only, by the owner's answer) freed 5.96 GB: build cache 15.2 GB after, and
  root **24 GB free**.
- **The old install, recorded to compare at teardown** (`target/docker-check/old-install-before.txt`):
  `lapidary_lapidary-db` 185,823,724 bytes, newest file `pg_wal/…0A`; `lapidary_lapidary-uploads` empty; repo `storage/`
  158,835,582 bytes in 484 files, newest a `metadata.json` of 2026-09-07. The two volumes were read through a read-only
  mount of the local `postgres:18` image to take their size, which the goal file's "never mount, otherwise" did not
  allow for; nothing was written.

**Stage 1: the images** (no code; `target/docker-check/build.sh`, `build-summary.txt`, `build-<service>.log`).
- Built one service at a time from `main`, project `lapidary-check`, with the disk guard before each:

  | Image | Build | Size | Root free after | Build cache after |
  |---|---|---|---|---|
  | `db` | 7 s | 647 MB | 24 GB | 15.4 GB |
  | `web` | 18 s | 90 MB | 22 GB | 17.5 GB |
  | `api` | 119 s (its release `cargo build` 104 s) | 158 MB | 18 GB | 21.1 GB |
  | `peer` | 2 s, from `api`'s layers | 158 MB | 18 GB | 21.1 GB |
  | `worker` | 916 s: OCCT's compile 861 s (goal 4: 766 s), `cargo build` with both kernels 142 s | 268 MB | 16 GB | 23.3 GB |

- No prune was needed during the build; root never went under 16 GB.
- **What each image is:**
  - `api` and `peer` run as `lapidary` and hold no `/opt/occt` and no `occt-bridge`.
  - `worker` holds the bridge: `occt-bridge version` answers `occt 8.0.1 bridge 8`, and `selftest` writes and reads back
    a solid at the expected volume.
  - Run with `LAPIDARY_ROLE=worker` against a scratch database, the `api` image refuses — "this binary was built without
    ingest support" — and the `worker` image starts its job worker. The first is what the Containers workflow's untargeted
    build produces (stage 5).

**Stage 2: the plain stack in containers** (no code; project `lapidary-check`, its own env and store;
`target/docker-check/check-plain.sh` and `check-plain-part{1,2,3}.log`).
- **Up:** every service healthy 7 s after `up`. The database reports `vector 0.8.6`, `pg_trgm 1.6` and the `turkish`
  config, and holds all 41 migrations. **That answers ROADMAP's open point on pgvector against `postgres:18`** before
  Phase 6.
- **A store without sudo:** the api image chowned the empty store directory to uid 10001 (`docker run --rm --user 0
  --entrypoint chown …`), and every service wrote to it.
- **First start:** the 6 example parts, all with thumbnails, through Caddy on 3000.
- **The real kernel:** a scan of `fixtures/step` (5 STEP, 1 IGES) into a controlled library ingested all 6 in about 1 s,
  none failed, the worker peaking at 51 MiB of its 2 GiB. The PMI cylinder has its tree, entities and PMI (⌀22 +0.05/0,
  flatness 0.02, perpendicularity 0.05 to A, datum A) at `occt-8.0.1-bridge-8`, and its page shows them
  (`target/docker-check/shots/plain-step-part.png`). The assembly counts 1011 faces and 1437 edges, as in goal 4.
- **Upload and download:** a chunked upload (probe, chunk, commit) ingested, and `variant=original` came back
  byte-identical, again through Caddy after the restart.
- **Bundle:** 6 parts exported as 256,415 bytes and imported into another controlled library: 6 ingested, the same six
  source hashes, the PMI row with them.
- **Restart:** `down` and `up` kept 13 parts, 13 revisions and 13 thumbnails, with no failed job.
- **Harness slips, not product bugs:** the bundle export takes the form field `parts` (comma-separated), not JSON, and a
  re-run met its own library name, rightly refused `409 nameTaken`. Both are fixed in the scripts.

**Stage 3: sharing between two compose projects** (`48f77e0`, `69486e2`; projects `lapidary-share-a` and `lapidary-share-b`
with the sharing overlay and a ports-only override each; `target/docker-check/share/measure-share.sh`,
`measure-share.log`, the first attempt in `measure-share-first.log`).
- **A bug no native run could find, fixed.** The overlay mounts the named volumes `lapidary-peer` and
  `lapidary-peer-staging` over paths the image never created, so both came up owned by root, and each peer container —
  running as `lapidary`, uid 10001 — exited writing its identity key. Its message read "Could not read the identity key …
  If it is gone, removing what is left there makes a new one", which is the wrong remedy for a directory it cannot write.
  - The runtime stage now creates both directories owned by `lapidary` (the key's 0700).
  - `check-deploy` holds every named volume a `lapidary-server` service mounts to a directory the Containerfile creates
    owned by `lapidary`; its test over the real deploy files saw both missing first.
  - A key the peer cannot write has its own error naming the directory's ownership, and an unreadable one says to check
    ownership before it mentions removing anything; its test saw the old message first.
  - **Mutation-checked, 6 of 6 caught** (`target/docker-check/mutate-g8-peer-volumes.sh`): counting a bind mount,
    holding every service, any owner counting, a volumes block that never closes, the real key directory made for root,
    and the unwritable key read as unreadable. Two YAML fixtures joined `check-strings`' exemptions.
  - `api`, `peer` and `worker` were rebuilt from the fix in 166 s (OCCT from cache); the three superseded images were
    removed by id.
- **Addressing between two projects on one machine:** each peer's override adds `host.docker.internal:host-gateway`, and
  each pastes the other as `host.docker.internal:<its peer port>`. This is the one-machine harness; installations on a LAN
  paste each other's address as they are.
- **Measured, beside goal 7's native runs:**

  | | Containers | Native (goal 7) |
  |---|---|---|
  | Both online after pasting | 16 s | 15 s |
  | A's scan of corpus-1g, 138 parts | 12 s (release images) | 74 s (debug) |
  | B's mirror after A shared | 3 s | — |
  | Ask first: B's pull | waiting, 0 bytes staged, 0 requests to A after 20 s | the same |
  | Fetching after A granted | 10 s | 10 s |
  | **Moved across a kill at half way** | **583,555,942 staged + 493,621,500 after = 1,077,177,442, the prediction** | the prediction |
  | Re-pull after one revision on A | 1 file, 4,576,184 bytes, 1 request; 138 parts at 138 paths | the same |
  | A stops sharing while B's pull is paused | failed 1 s after resuming, naming STL Files; B's 138 parts stay | 1 s |
  | Peer memory, peak sampled | A 4.75 MiB, B 27.2 MiB, of 512 MiB | — |

  - **The kill was `docker kill` of B's peer container**, and `docker compose start peer` resumed it: the staging volume
    held 79 files at the kill, the one partly fetched resumed with `skipped_bytes=5898240`, and 60 more requests brought the
    rest. Staging was empty after the import.
  - Parts landed under `Shared/Furkan’s workbench (1YV8Z)/` with their three licences, all 138 named with their sharer.
  - **Down and up, both projects:** each kept its device id (the `lapidary-peer` volume) and its pairing; both online again
    9 s after `up`, and B's 144 parts (6 examples, 138 pulled) there.

**Stage 4: upgrading an install made before sharing** (no code; `target/docker-check/upgrade/old-install.sh`,
`upgrade-check.sh` and their logs).
- **The old install:** `5724553`'s own debug `lapidary-server --features mock-kernel`, built from a detached worktree
  (its binary holds 0036's job index and neither `peer_identity` nor `share_grant`), ran natively against a scratch
  database `lapidary_upgrade` and a store of its own. It seeded the example parts into its hobby library, scanned the repo's
  STL, OBJ and 3MF fixtures into a controlled library in a category tree, took a second revision of the spacer (1 revised,
  3 skipped), and gave the bracket tags, a part number and a licensed source. Then it stopped: 36 migrations, 17 tables,
  2 libraries, 10 parts, 11 revisions.
- **The goal file was wrong about one thing:** `0037_sharing` came with S1b (`b6bab3c`), not goal 7. Both reached
  `origin` only on 2026-09-17, so `5724553` stops at `0036` and the upgrade covers `0037`–`0041` as planned.
- **The new images over it** (project `lapidary-upgrade`, `api`, `worker`, `web` and `peer` started with `--no-deps`, their
  `DATABASE_URL` pointed at `lapidary-test-db` through `host.docker.internal`; no `db` service ran):
  - the api answered 1 s after `up`; `0037`–`0041` applied in 7.5, 4.4, 7.1, 6.5 and 6.5 ms;
  - **no row changed in any of the 17 tables that existed**, besides `_sqlx_migrations` going from 36 to 41; the 8 new
    tables arrived empty but for this installation's `peer_identity`;
  - each of the 10 parts' current source hash unchanged, and all 10 part pages answer 200;
  - the bracket kept its number `LP-1042-03`, its tags and its `CC BY 4.0` source, and its original downloads
    byte-identical; the spacer keeps revisions 2 and 1;
  - no failed job, and a rescan by the new worker skipped all 4 files.
- **Sharing from the upgraded data:** its peer claimed a device id, paired with stage 3's project B (both online 16 s after
  pasting), shared the `Brackets` category, and B pulled it in 3 s: both parts under `Shared/Upgraded workshop (BNRNG)/Brackets/`.

**Stage 5: the Containers workflow** (`476a392`).
- **The bug, as stage 1 showed it:** `.github/workflows/containers.yml` built `deploy/Containerfile` with no `--target` and no
  `SERVER_FEATURES`, which builds the worker stage around a binary that refuses to run as a worker. It had never run: it
  triggers only on `workflow_dispatch` and `v*` tags.
- **Now** it builds the `api` target, the `worker` target with `SERVER_FEATURES=mock-kernel,occt-kernel`, and the `web` and
  `db` images, and prints the runner's free disk around the worker build.
- **`check-deploy` reads the workflow:** every build of `deploy/Containerfile` names a target, `api` with no
  `SERVER_FEATURES`, `worker` with both kernels, and nothing else. Its test over the real file saw the old build first.
- **Mutation-checked, 6 of 6 caught** (`target/docker-check/mutate-g8-containers-workflow.sh`): an untargeted build
  passing, one kernel enough, an api with a kernel, any target, the web image held to the server's rules, and the real
  worker losing its kernels. Two of the first attempts did not test what they claimed — one pattern no longer matched
  after `rustfmt`, and one only broke compilation — and were rewritten before they counted.

**Close.**
- **Deploy docs the checks proved incomplete:** `deploy/compose.sharing.yaml` says what the peer sends now and how a pasted
  address resolves inside its container, two installations on one machine included; `deploy/.env.example` names the peer
  among the store's writers and gives the api image's own `chown` for a host without sudo.
- **Teardown:** `down -v` for `lapidary-check`, `lapidary-share-a`, `lapidary-share-b` and `lapidary-upgrade`, their stores
  emptied, `lapidary_upgrade` dropped, the per-project tags removed. The five `lapidary-check-*` images stay: `api` and `peer`
  158 MB each, `worker` 268 MB, `web` 90 MB, `db` 647 MB. Root 14 GB free, `/mnt/Storage` 49 GB.
- **The old install is unchanged** (`target/docker-check/old-install-after.txt` against `-before.txt`): the two volumes'
  sizes and newest files, and `storage/`'s bytes, file count and newest file, identical.
- **Decided without the owner:**
  - the sharing and upgrade checks' per-project overrides add `extra_hosts`, and the upgrade's `DATABASE_URL`, beside ports;
    none sets a build, target or role;
  - images for other projects' checks are tags of `lapidary-check-*`, not builds of their own;
  - stage 0 read the old install's volumes through a read-only mount to take their size.
- **Left for later:**
  - Starting the owner's old install on the new images, on copies, which would exercise a real upgrade with its own data.
  - The worker image carries the whole OCCT build (OCCT's compile is 861 s cold here); a cached or prebuilt OCCT layer
    would make the workflow's worker build much shorter.
  - `docker compose build` builds `api` and `peer` as two images of the same layers (158 MB each, shared).

**The workflow's run** ([35208374456](https://github.com/FurkanEdizkan/Lapidary/actions/runs/35208374456), dispatched on
`main` at `a19a503` after the push). **Succeeded in 44 min:** `api` 238 s, `worker` 2,351 s (OCCT from source on the
runner), `web` 28 s, `db` 10 s. The runner had 87 GB free before and 82 GB after, so the fallback the goal file planned for
a runner short of disk was not needed; the goal file's "about 14 GB" was wrong.

**Goal 8 closed** (2026-09-17). The images build from `main`, locally and in the workflow; the plain stack, sharing
between two compose projects and an upgrade from `5724553` pass in containers; the two bugs running them found — the peer's
named volumes owned by root, and the workflow's untargeted build — are fixed, each with a `check-deploy` rule,
mutation-checked (6 and 6 caught), and merged with `verify slice` green; `main` is pushed.

---

## Web UI refinement (2026-09-17)

The owner asked for an industry-standard UI, analysed with the impeccable and taste skills, with anime.js and three.js
doing meaningful work. They chose to refine "The Lit Bench" rather than replace it, with anime.js kept inside the
mechanical motion rule, three.js in four places, and every surface in scope. Plan: `/home/jbo/.claude/plans/shimmying-cooking-yeti.md`
(approved). Nine stages, each a branch merged `--no-ff` with `cargo xtask verify slice` green. This section is their
ledger.

**Stages** (merge commits):
1. **`85abe7b`, split `routes/index.tsx`** (3,623 lines) into Card, Grid, QuickLook, Storage, Toolbar, Menu and Upload,
   with no behaviour change. `web/package.json` declares CSS as the only side-effect import. Without it, the route file
   the router leaves in the entry hoisted the new modules into the entry chunk (322 KB rather than 266 KB).
2. **`e66a4f6`, foundations.**
   - anime.js 4.5.0, pinned exact. `lib/motion.ts` is its only importer, and a test holds that.
   - Tokens: `--color-lamp`, `.stage-lamp`, `--shadow-overlay`.
   - `Icon.tsx`, vendored Phosphor glyphs.
3. **`907fec9`, one header on every page** (`AppFrame`):
   - Places, search, the library menu, and Upload with no accent at rest.
   - A drawer under `md`.
   - A full-window drop overlay in place of the dashed strip.
   - A z scale.
4. **`6c9cd02`, the grid.**
   - A scope row; cards with no hover shadow, names that break at separators, and one mono figures line with a quiet
     "approximate".
   - Twelve card-shaped skeletons.
   - Storage and server state in a closed rail disclosure.
   - `arrive()` on a card's first appearance only.
   - `contain-intrinsic-size` re-measured in Chrome: 18.5 rem comfortable, 15 rem compact.
5. **`115dd96`, the turntable.** A card turns its part after 150 ms of mouse rest or on focus, with one renderer and
   canvas for the page.
   - It starts on the thumbnail exactly: `thumbnailFrame` and `rasterLights` reproduce `raster.rs`'s framing and
     shading.
   - It holds still for the 180 ms crossfade, steps back over 280 ms, then turns once per 8 s.
6. **`351770c`, the stage.** Space on a card's name opens the live view at most of the window. The arrows step through
   the cards, and Escape returns to the card now on screen.
7. **`8a03d3a`, the part page as a studio.**
   - Two zones at `lg`, with the stage sticky and its tools docked.
   - Download is the one standing control; the rest sit in a ⋯ menu.
   - Measurement callouts are drawn in the view with `tween()`.
   - The view fits the part across its shorter side.
8. **`432f626`, the first run and the remaining surfaces.**
   - An empty library opens on a lit bench of three example parts (the worker's own L0 rungs, 11 KB,
     `web/scripts/first-run-assets.mjs`).
   - Removed, sharing, a shared library and the crash page share one anatomy (`Page.ts`).
   - Purge confirms in a `Dialog` with Cancel focused, not `window.confirm`.
9. **Verification and docs** (this section, the finish review's fix round, DESIGN.md, and the anime.js rule in
   CLAUDE.md and AGENTS.md).

**Left out at first, then done** (the owner asked for all three on 2026-09-17; branch `feat/ui-leftovers`):
- **A removal date on removed rows** (`d4ea8ec`). The time had to reach the page first: `PartSummary` and `PartCard`
  carry `removed_at` from `part.deleted_at`, `None` for a live part and cleared by a restore. That was the grid select's
  seventeenth column, past sqlx's sixteen-tuple `FromRow` ceiling, so `GridRow` became a named struct with every column
  aliased, as its own ponytail note said to. Rows read "Removed Sep 10, 2026". `updatedAt` was never that time: a rename
  moves it too, which the new `lapidary-db` test pins.
- **An anchor bar on the part page** (`42b7f75`). The worry was links to sections that render nothing (assembly, PMI
  and history do for some parts, two only once their data arrives). The index is built from the sections that rendered,
  watched with a `MutationObserver`, and labelled with each section's own heading. It is hidden when there are fewer
  than two.
- **Studio lights for the part view** (this branch's third commit). The earlier worry applied only to the raster shading
  with its linear output; lights under sRGB output leave the unlit marks, ghost and cap alone. A hemisphere fill, the
  key along `LIGHT_DIR` and a faint rim from behind now light the view. The top face samples (173, 178, 188) against
  the thumbnail's (169, 172, 181), with the sides darker than before. The poster fades out over the first frame instead
  of cutting. Opens, 3 rounds over the dev stack: first 385 ms, round-0 median 35.5 ms, later median 16.7 ms, and no
  shader linked during any open.

**Not taken:** the finish review's call to round callout readings. Readings are formatted to the thousandth by the
Phase 3 exit, and ≈ marks them approximate in the same line.

**Measured** (2026-09-17, `vite preview` of the build over the dev stack from binaries: six example parts, one empty
library, one part soft-removed for the removed page's captures and restored after; headless Chrome with SwiftShader;
`target/ui-verify/verify.mjs`, `report.json`, captures at 1440 and 390 px):
- **Bundle.** The entry chunk is 252 KB (266 KB before the redesign).
  - JavaScript loaded at start (the entry and its static imports) is 379 KB in 4 chunks, against 438 KB in 5.
  - three.js is in exactly one lazy chunk (641 KB, shared by the viewer and the turntable).
  - anime.js is in a lazy chunk, not the entry.
- **Contexts and memory.**
  - One canvas while a card turns, and none once the pointer leaves; one with the stage open.
  - JS heap 6.0 MB → 6.5 MB after 50 hovers across the cards, with a ceiling: the turntable caches at most 16 parsed
    models and frees their geometry on eviction.
  - The plan's sweep over the 1,000-part corpus and GPU frame times were not run: this stack has six parts and draws
    in software.
- **Opens** (`node web/scripts/open-timing.mjs --gl swiftshader --rounds 3`, the same stack, against a build of
  `67e758f`, dwell 250 ms):

  | | Before | After |
  |---|---|---|
  | First open in the session | 401 ms | 346 ms |
  | Round 0, other parts' first opens (median, n=5) | 33.7 ms | 31.1 ms |
  | Later rounds (median, n=12) | 15.5 ms | 15.6 ms |
  | Shaders linked during an open | 0 | 0 |

  Headless Chrome reports a screen that cannot hover, so the turntable does not run during these opens.
- **Reduced motion** (emulated): no turntable, the first-run bench draws one frame, and no flight.
- **Layout Blue at rest.** A pixel scan for `#2cb4f5` outside the brand mark found it on one control: the section bar's
  Off button, pressed by default (fixed in `debaf96`). After that, the at-rest captures carry none. The stage capture
  carries it only as the close button's focus ring.
- **Impeccable.** The detector found nothing on any changed component. The finish reviewer first returned `recapture`:
  the callout capture's clicks missed the part, and three captures predated the Off fix. On the retaken packet it
  returned `fix` with eight material fixes. `26551e8` takes seven, the removed rows' fix without its date; the callout rounding is declined above.

---

## Shared folders with several holders (2026-09-17)

The owner asked for the torrent-shaped version of sharing: a folder offered to chosen people, everyone in it seeing
its contents without holding the bytes, one holder enough for the content to be there, several allowed to hold the
same content, and opening a part you do not hold downloading it from whoever has it. It stays inside the product's
rule — people who know each other only, no tracker, no public directory. Plan:
`/home/jbo/.claude/plans/shimmying-cooking-yeti.md` (approved, with the owner's ten decisions in it). Six stages
(S5–S10), each a branch merged `--no-ff` with `cargo xtask verify slice` green. This section is their ledger.

**Who a folder goes to** (stage S5).
- **Table** (`0042`): `share_member`, one row a person a folder, soft-removed like everything else, and
  `share.audience` (`everyone` or `members`). Every folder shared before this migration comes out `everyone`, which
  keeps the owner's decision that they go on reaching whoever is paired — people paired later included — until their
  owner picks. Saying who a folder goes to is what moves it off `everyone`, for good.
- **One rule, four reads.** `reaches!` in `lapidary-db::shares` is the membership condition, and the list a peer is
  offered (`offered_to`), whether it may read a folder (`access`), where it stands with the files (`grant`, which the
  blob route calls) and the requests its owner still sees (`requests`) all carry it. A folder taken off somebody
  answers them the `notShared` a stranger gets, on the catalogue, the thumbnails, the files and the ask alike.
- **No wire change.** The peer role's `GET /peer/v1/shares` answers the asking device its own shorter list; older
  installations need nothing.
- **Api and pages.** `GET`/`PUT /api/shares/{id}/members`, and `ShareCategory.memberDeviceIds`, so the share dialog
  offers a folder and names its people in one call. The dialog ticks everybody paired to begin with; the sharing page
  says who each folder goes to and changes it.
- **Decided without the owner:** a list sent with nobody in it reaches nobody, and the row says so rather than reading
  like a folder nobody has picked for — `ShareSummary.reachesEveryone` is what tells those two empty lists apart, and
  the page and the picker both read it; a dialog confirmed before the people arrived, or with nobody paired yet, sends
  no list and the folder reaches whoever is paired, as it always did; sharing a folder that is already shared — the way
  asking first is switched on — sends no list either and says who it goes to is changed on the sharing page, so it can
  never widen one somebody picked; an id that is not one is refused (`badMember`) before anything is shared, so a typo
  leaves nothing shared.
- **Left for later:** taking somebody off a folder does not touch what they already pulled — that is S10's subject,
  and their copies stay by decision.

**The folder's people know each other** (stage S6).
- **Table and columns** (`0043`): `peer_share_member`, a mirrored folder's roster as its owner published it —
  device, name, address, whether its owner lets them fetch — with no foreign key to `peer`, since the whole point
  of a row there is a machine nobody has paired with yet. `peer.introduced_by` records who published the roster
  somebody arrived on, and `peer.features` what their last hello said they answer.
- **The protocol number does not move.** `Hello` gains `features` with `#[serde(default)]`: an installation from
  before rosters sends none and is never asked for one — not once, and not once a round for ever — and reads this
  hello with a field it ignores. Bumping `PROTOCOL` would instead make every older installation mark this one
  permanently unreachable, which `sync.rs`'s equality check is the reason for.
- **`GET /peer/v1/shares/{share}/members`** answers the folder's roster behind the same question the catalogue
  asks, so somebody the folder does not reach is told it is not shared with them and learns nothing about who is
  in it. It is not the owner's own member list: it leaves out when somebody joined and whether they are online,
  and carries `mayFetch` instead — the ask-first answer, which is what another holder needs before serving a file.
- **Mirrored beside the catalogue**, for every folder rather than only the ones whose digest moved: who a folder
  goes to changes without a part changing. Somebody the roster stops naming leaves it.
- **Answered once, on the sharing page.** `GET /api/sharing/introductions` and
  `POST /api/sharing/introductions/{share}/{device}`. Accepting is the pairing pasting an id by hand makes, at
  the address the folder's owner published — never one the page could have been told — with the introducer kept.
  Turning it down keeps the answer rather than offering it again next round. The card says who introduced them
  and that accepting lets them reach what you share with them and nothing else.
- **A folder nobody has picked people for publishes nobody**, though it reaches everyone paired. Those are the
  same set of machines and not the same statement: a roster is the one thing in Lapidary that hands one
  installation another's name and address, and an owner who never named anybody never said to tell their people
  about each other. Picking is what says it, as it is what moves a folder off "everyone" everywhere else.
- **Decided without the owner:** an introduction is one answer a person a folder, since accepting is about the
  folder they were introduced in; somebody already paired with, and this installation itself, are never offered;
  an introduction already answered is refused both ways (`noIntroduction`), so a stale page cannot decline
  somebody it just paired with; and somebody removed later is offered again, because removing is a person's own
  act and re-offering is what the roster still saying their name means.
- **Left for later:** `peer.introduced_by` is written and not yet read — S10's People list is what says where
  somebody came from. A roster is read from its owner only; reading one from another member is S7's relay.

**The folder stays browsable when its owner is away** (stage S7).
- **What `peer_share.device_id` means** (`0044`): it was "who told us about this folder" and is now "whose folder
  it is", which is what makes one folder one row however many of its people pass it on. `catalogue_from` is who
  this copy was read from — null is the owner — and `catalogue_as_of` is when it was read **from the owner**, by
  whoever read it. `synced_at` keeps its own meaning: when this installation last wrote the row.
- **Freshness alone decides.** A relayed copy is taken only when its as-of beats the one held here. There is no
  round barrier — a mirror of the owner and a mirror of a member are separate tasks and finish in either order —
  so a direct read does not win by being direct. It wins by being newer, which it nearly always is.
- **Relayed knowledge only ever adds.** A list from a member says what that member holds, never what somebody
  else still shares, so the delete that takes up a list is scoped to the folders that installation owns. A
  folder goes when its own owner stops offering it, which is the one installation entitled to say so.
- **`GET /peer/v1/shares`** also carries the folders held here whose roster names the caller, each marked with
  its owner and when it was read; `catalogue` and `thumbnail` take `?owner=` and answer from the copy held here.
  A relayed part keeps the owner's id for it, so a reader cannot tell the copies apart. The gate is the mirrored
  roster: holding a folder's bytes entitles nobody to them, being on its owner's list does.
- **`relay` in `Hello.features`**, so an installation from before this is never sent a relayed folder — it would
  record one as this installation's own and then ask this installation for its files. A reader this installation
  has never said hello to is sent none either, which errs the same way.
- **The page says whose reading it is showing** — "As *Mira's studio* read it, 17 Sep 2026, 09:12" — rather than
  letting a relayed copy pass for a reading of this installation's own.
- **Files still come from the folder's owner.** The blob route answers only about folders this installation
  shares itself, so a file of a folder merely held here is the refusal a stranger gets — with a test holding
  that, because S8's safety property is that its own branch is the only way a relayed file is ever served.
- **Known ceiling, recorded now:** who a folder may be passed on to is decided by the roster its owner
  published, and that roster can only be read from its owner. An owner who takes somebody off a folder and then
  goes offline leaves the other holders passing that folder on to them, and serving its catalogue, until the
  owner answers again. `peer_share_member.seen_at` says how old the answer is; nothing refuses an old one yet.
  Bounding it belongs with S10, where taking a folder back is the subject. **Closed by L2 on 2026-09-27:** seven days,
  and a roster older than that is refused by all three reads.
- **Left for later:** fetching a file from whoever holds it is S8's seeding switch and S9's discovery.

**Seeding what you pulled** (stage S8).
- **`peer_share.seeding`** (`0045`), on by default: pulling a folder and then refusing to pass it on is not what
  anybody means by joining one. Per folder, because a machine on a metered link may want to hold one without
  serving it.
- **The blob route's second branch, and no fallback between them.** `GET /peer/v1/shares/{share}/blob/{blake3}`
  takes `?owner=`; naming somebody else's folder commits the request to the mirror path and it is never tried
  the other way. Four things, all four: the folder is mirrored here, its owner is still paired with, seeding is
  on, and the caller is on the roster its owner published **with leave to fetch** — then the hash must be in
  **that folder's** catalogue and a live part here must hold it. `Range`, `416` and the in-flight limits are
  shared by both branches, so a relayed file resumes exactly as an owned one does.
- **The refusal that matters** is the last: serving a hash this installation holds but that folder does not list
  would make knowing a hash enough to be given the bytes. Mutation-checked — widening `held` to any hash held
  here fails that test and nothing else.
- **`PUT /api/sharing/shares/{id}/seeding`**, and the folder's page carries the switch and "1 of 2 files here
  can be served from this installation". Off says what actually changes: the folder stays, what was pulled
  stays, and its people fetch from its owner or from somebody else who holds them.
- **Decided without the owner:** a list of folders does not count what is held of each — a list of ten folders
  is not worth ten counting queries — so the count is the folder's own page's, answered beside it. And any live
  part here holding a file satisfies "held", not only the one pulled from that folder: the file is the same
  file, and the folder listing it is what says the caller may have it.
- **What the tests cover, and what they do not.** The four refusals and the count are unit-tested, against a
  file this installation ingested itself. Pulling a folder and then serving it — the same bytes arriving by a
  pull and leaving by the blob route — is proved end to end in S10's three-installation run.
- **Left for later:** a pull still asks the folder's owner for every file. Choosing a holder, and doing it one
  part at a time, is S9.

**Open one part, and find who has it** (stage S9).
- **`pull.source_path`** (`0046`): null is the whole folder, which is every pull before this and every "Pull
  all" since; set is one part. A pull of one part is the same pull — same queue, same staging, same import —
  with one file in it, so nothing downstream of the fetch changed.
- **`GET /peer/v1/shares/{share}/have?owner=&blake3=`**, behind the very gates the blob route is behind, so it
  tells nobody anything the catalogue does not. A folder that asks first and has not answered yet says `false`
  rather than refusing, which saves the asker a fetch it would only be refused.
- **Whoever has it.** The folder's owner and the people on the roster its owner published that this
  installation is paired with, ordered by who answered a hello most recently, the owner first while they are
  online. Each is asked `/have` in turn and the first yes is fetched from; a holder that is busy, refuses or
  does not answer is passed over, and this one is asked again on the next attempt. Nobody reachable leaves the
  pull to say so — "Nobody reachable has *Cliff face, LP-TR-0112* yet" — and it is tried again shortly.
- **Only the owner answers asking first**, so an owner who is **away** — silent for three hello rounds, as the
  People list means by offline — is no longer a refusal when somebody else in the folder holds the files: the
  other holders were told the owner's answer with the roster, and enforce it themselves (S8's `may_fetch`). An
  owner who is still answering hellos and misses one request is waited for instead, because the roster's answer
  about fetching is a snapshot, and an owner who has just closed a folder's files would otherwise be gone
  around. Tested both ways in one run: the pull waits, the hello round finds her away, and it carries on.
- **The page.** Download on a part this installation does not hold, "In your library" on one it does, and the
  library the whole-folder pull is set to is the one a part lands in. One pull runs at a time, so a part opened
  while another is fetching says how many are ahead of it.
- **Decided without the owner:** one part at a time from one holder, never two halves from two — the ordering
  is by who was seen last, and at these sizes a second connection buys less than it costs. `pull.device_id`
  stays the folder's owner whatever machine the bytes came from, so provenance names the folder, as decided.
  Downloading the same part twice queues a second pull, which finds the file already held and finishes having
  fetched nothing: a queue is a list of what somebody asked for, and two asks are two answers.
- **Tests:** a one-part pull brings that part alone; a path the folder does not list finishes rather than
  waiting; and, with the owner's address answering nothing, a pull completes from another holder — the file
  could have come from nowhere else.

**Taking it back** (stage S10).
- **Nothing new is needed to take a folder back.** Removing somebody from it (S5) stops their list carrying it,
  and on their side the next round deletes the folder, its parts and its roster — a cache catching up, which
  the page has said since S2b. Serving stops with it, because what may be served is decided by the roster, and
  discovery stops asking, because holders are read from the same rows. **What they pulled stays**, filed under
  the folder's owner with its provenance, as the owner decided.
- **A pairing with nothing left in it.** `peer.folders_in_common` counts the folders this installation offers
  somebody and the mirrored folders whose owner's roster names them. Zero says so on the People list — "No
  folder in common any more. They stay on this list until you remove them, and removing them keeps everything
  you pulled." — and `introduced_by` finally has its reader: the row says who introduced them. Removing anybody
  stays a person's own act; nothing here removes anybody.
- **The three-installation proof** (`bin/lapidary-server/tests/peer_group.rs`), the plan's run, as a test rather
  than as three containers — each installation has **its own database**, made beside the test's and dropped
  afterwards, because the whole subject is what one installation knows about another's folder and when it stops
  knowing it:
  - Ayşe owns Terrain (two parts) and picks Burak and Cem. Both read it; each is offered an introduction to the
    other, published by Ayşe, and accepts it. Cem is offered Burak and nobody else.
  - Burak pulls Terrain whole: `done`, 2 files.
  - Ayşe adds a third part, Burak reads it, and Ayşe stops answering Cem. **The round that fails to reach her
    takes Terrain from Burak instead** — three parts, `read_from` Burak, with the as-of of Burak's reading.
  - Cem opens one part he does not hold. With Ayşe's address answering nothing, it can only come from Burak: it
    lands as `Shared/Ayşe’s workshop (<group>)/Terrain/cliff-face.stl`, under the folder's owner.
  - Ayşe comes back and takes Cem off Terrain. Burak reads her roster, Cem reads her list: the folder leaves
    Cem's list with its parts, **the part he pulled stays**, Burak's `serves` answers Cem `notShared` — the gate
    the blob route's second branch reads, whose refusal `peer_blob.rs` covers — and Burak is still on Cem's
    People list with nothing in common.
  - The three databases are named for their roles and dropped-then-made as the test starts, so a run that fails
    part-way is cleared by the next run rather than by hand.
- **Known ceiling, recorded twice** (here and in `0044`): who a folder may be passed on to is decided by the
  roster its owner published, and that roster can only be read from its owner. An owner who takes somebody off
  a folder and then goes offline leaves the other holders serving them until the owner answers again. Bounding
  it wants a staleness window on `peer_share_member.seen_at`. **Built by L2 on 2026-09-27** (`ROSTER_TRUSTED_FOR_SECS`,
  seven days): `relayable_to`, `relayed_to` and `serves` each require the roster row to have been seen inside the
  window, so an owner who goes offline stops being able to authorise relays through anybody else within a week.
- **And in containers** (owner asked on 2026-09-18), three compose projects — `lapidary-group-a`, `-b`, `-c`,
  each with its own database, store, ingest directory and ports — from `deploy/`'s own images rebuilt from this
  goal's code (db 3 s, web 9 s, api 119 s, peer 4 s, worker 125 s; root 14 → 11 GB free). Harness:
  `target/docker-check/group/run-group.sh`, log `run-relay.log`:
  - A scanned three parts into Terrain and shared it with B and C by device id. **B read it in 2 s, C at once**,
    and each was offered an introduction to the other — "Burak's bench is in Terrain, introduced by Ayşe's
    workshop" — and accepted.
  - **B pulled Terrain whole in 4 s**: 3 files, 51,275 bytes; its page then said it could serve 3 of 3.
  - C's peer was stopped, A added a fourth part, and **B read the change in 10 s**. A's peer was stopped and
    C's started.
  - **C read Terrain through B in 2 s** — "as Burak's bench read it, 2026-09-17T23:23:45Z" — four parts, from
    an installation that does not own the folder.
  - **C downloaded one part in 4 s** while A was stopped: `Terrain/bracket-lp-1042-03.stl`, landing as
    `Shared/Ayşe’s workshop (4JVST)/Terrain/bracket-lp-1042-03.stl`. B's peer log says **one file served** in
    the whole run — the only one anybody asked it for, and the one that could have come from nowhere else.
  - A came back and took C off Terrain. **The folder left C's list 49 s later** (a hello round and a mirror),
    his pulled part stayed, his folder page answered 404, and **Burak's roster stopped naming him**, so Burak
    refuses his next file. Both people stay on C's list with no folder in common, Burak marked as introduced.
  - One harness bug, fixed in the script and not in the code: the assertion after C's download read `total`
    from a parts page, which answers `parts` and `next`. The part had landed; the last phase of that run was
    driven by hand, and the log says which lines those are.

**Goal 9 closed** (2026-09-18). S5–S10 are each merged `--no-ff` with `cargo xtask verify slice` green on the
merged tree, and the whole run is proved twice: in-process with three databases, and in containers with three
compose projects. `docs/DATA.md` §7 describes the tables and the rules they carry, `docs/FEATURES.md`'s sharing table
gains the six built rows and narrows the non-goal to a public directory and to relaying between machines that
cannot reach each other, and `PRODUCT.md` says what the peer role now sends and to whom. Nothing was pushed.

## Phase 6 — Dashboard and similarity

- Widget registry, drag-resize layout, named groups
- Single batched `/api/dashboard/resolve` with per-key timeouts and partial results
- Live patches over the existing SSE stream
- Geometry embeddings + pgvector; near-duplicate clustering with merge/link-as-variant. *Decided 2026-09-21:* a shape
  profile per part in a plain `real[]`, compared exactly in Rust — no pgvector in Phase 6, and "merge" is called
  **fold into** (a soft delete that records where the part went). Design: `docs/goals/phase-6.md`.

**Exit:** a 12-widget dashboard settles in one round trip; uploading a known part surfaces
its near-duplicates. *(2026-10-03: the second exit was met on 2026-09-27, then removed with the
similarity machinery by R3 — see "The pivot".)*

### Wave 0: several sessions at once, and the contracts (2026-09-21)

The owner asked for Phase 6 and the loose ends to be built by several Claude Code sessions at once, one goal each, with
one lead merging. The plan is `docs/goals/` — [`PROTOCOL.md`](goals/PROTOCOL.md) for how, [`BOARD.md`](goals/BOARD.md)
for what, [`phase-6.md`](goals/phase-6.md) for the design every goal shares.

- **B0, the machinery** (merged `31f282c`). The working rules moved out of one session's memory into the repository
  (`PROTOCOL.md`, `CLAUDE.md` § "Working in this repository", `AGENTS.md`). A lane is a worktree with its own
  `target/`, its own test database (`lapidary-test-db-<n>` on `55432+n`) and its own ports, written to an untracked
  `.lane.env` that every `cargo xtask` command applies by re-running itself; the compiling gates and `cargo xtask
  heavy -- …` take one machine-wide lock (`std::fs::File::lock` on the git common dir), so two sessions never compile
  at once. `scripts/claim-goal.sh` makes the branch — the claim — and `scripts/release-goal.sh` takes it all down.
  Housekeeping with the owner's leave: `target/debug` (134 GB) cleared, `origin/feat/v2-shell` deleted, the
  `design-sync-import` worktree removed, goal 9's `lapidary-group-*` stacks and volumes removed. Gate: 14 green in
  273.08 s (`target/verify-b0.log`).
- **The dry run** was W0 itself, claimed as lane 1: a second claim of it was refused, a compiling run waited 10 s on
  the lock and said so, the lane's build went to its own `target/` and its tests to `55433`, the commit hooks passed
  inside the worktree, and `release-goal.sh W0` removed the worktree and branch and stopped `lapidary-test-db-1`.
- **W0, the contracts** (merged `322d382`): the shape profile, event and link types in `lapidary-core`; `part_shape`
  and `part_link` (`0047`, `0048`), both purged with the part; `PgShapes`, `PgParts::rows_by_id`; the likeness and
  dashboard wire types with empty routers; the `dashboard` and `likeness` string blocks. Where the result differs from
  the goal's text — `size_band()` is a function, `rows_by_id` takes `Shows`, `Fold` and `WidgetValue` were added — is
  in [`W0.md`](goals/W0.md)'s Record. Gate on the merged tree: 14 green in 230.81 s (`target/verify-W0-merged.log`).
  Nothing was pushed.

### Wave 1 (2026-09-26): one agent a lane, the lead merging

Four goals were handed to four background agents at once, each claiming its own worktree, database and port block
through `scripts/claim-goal.sh`, with this session merging serially and gating each merged tree. The compile lock did
its job: every gate log carries `lock … another session is compiling; waiting`, and no build clobbered another.

- **G3, the likeness API** (merged `f18e0f0`, gate 14 green in 390.24 s on the merged tree). `PgLikeness` with five
  reads and three writes, and the handlers filling W0's empty `routes()`: `GET /api/parts/{id}/likeness?limit=`
  (default 24, clamped 1–96), `GET /api/libraries/{id}/duplicates?since=`, `PUT`/`DELETE
  /api/parts/{id}/links/{other}`, `POST /api/parts/{id}/fold`, `GET /api/libraries/{id}/folds`. Ranking and clustering
  are pure functions unit-tested beside the SQL; A like B and B like C is one group of three, not two overlapping
  questions. **No wire type changed**, so G6 built against W0's types while this was written.
  - **Measured** (10,000 synthetic profiles, release, warm, median of seven through `router().oneshot` so card building
    counts): **`/likeness` 26.6 ms** against a 50 ms budget, **`/duplicates` 234.0 ms** against 300 ms.
  - **That duplicates figure is an upper bound, and says so.** The synthetic corpus puts nearly every part within the
    band of its neighbour — 119 clusters holding 9,991 of 10,000 parts — so the time is mostly building and serialising
    9,991 cards, not the reads or the ranking. A real library does strictly less work. The measurement is `#[ignore]`d
    so the gate does not pay 12 s of seeding for a number that belongs here.
  - **"Current profile" means this build's `SHAPE_VERSION` and no newer revision, not the L0 hash.** The hash half
    needs the current revision's L0 derivative — a second lateral per row on the 50 ms path — and catches only an L0
    rebuilt for one revision without a version bump, which is the worker's to notice. The spelling is load-bearing:
    `NOT EXISTS (… n.id > ps.revision_id)` on the UUID v7 ordering, where the obvious `ORDER BY created_at DESC LIMIT
    1` cost 29 ms of a 52 ms answer and a `DISTINCT ON` CTE 77 ms.
  - **A fold's removal and its link share one transaction stamp**, and the folds list reads that equality back — so
    fold, Restore, then an ordinary removal no longer leaves the removed page claiming the part was folded somewhere.
    That was a hole in the goal's own design, closed without touching `repo.rs` or `lifecycle.rs`.
  - A `distinct` pair leaves the queue for good but stays reachable through "more like this"; one row a pair whichever
    way it was decided; a `folded_into` row is undone by Restore, never by `DELETE …/links/{other}`; the folds list
    still names a kept part that was itself removed since.
  - **Eight mutation checks**, each rule broken then restored. The tenant test was rewritten after the first version
    proved nothing: it had used an id naming no library, so dropping either write guard left it green. It now puts the
    same file name, the same bytes and the same profile in two libraries. The reads' `library_id` filters remain
    defence in depth rather than a tested rule, because `rows_by_id` filters a foreign card out downstream — recorded
    rather than glossed.
- **G6, the likeness UI** (merged `4479e1b`, gate 14 green in 148.33 s on the merged tree; the
  lane's own run on `main` merged in was 352 s). `web/src/lib/likeness.ts`, `components/Likeness.tsx` and the
  `/duplicates` route, mounted with one line each into the part page, the grid and the removed page. Web suite 441 in 34
  files, up from 399 in 31. Built entirely against W0's bindings with `fetch` mocked while G3 was being written, then
  gated again with G3 merged in — the two never blocked each other.
  - **The three decisions are offered on Identical as well as Near-duplicates.** Withholding them from identical pairs
    would leave the case where folding is most obviously right reachable only from the queue. `distinct` on a
    byte-identical pair reads oddly and is kept, because without it two deliberate copies can never leave the queue.
  - **The finished line counts parts, not groups:** eleven copies of one bracket is one group, and reporting "1" would
    understate it. `justAdded` counts the parts added since the batch began that are in a group with something else.
  - **No "approximate" note anywhere in it**, and that is the rule rather than an omission: no score is shown, so there
    is no mesh-derived figure to label. The one figure on a row is the part's own triangle count, which carries the
    label it always has.
  - **"Folded into X" is a link only while X is in the library.** The api answers with a kept part that was itself
    removed since — deliberately, since the sentence stays true — so the words stay and the link goes, and a purged X
    drops the line entirely. Found by the lane asking rather than by anybody clicking it.
  - `Date.parse`, not string order, for both the queue's order and the finished count: one server sending `+03:00`
    where another sends `Z` names the same instant and sorts wrongly as text.
  - **21 mutations, all caught** (`target/likeness-check/mutate-g6.sh`, kept in the main checkout). Two survived the
    first pass and the *tests* were strengthened rather than the harness weakened: a fixture had one just-added part per
    group, so two different counts agreed by accident, and a stub already handed groups over in the order under test.
  - **Accessibility, taken on the way past:** `ScanProgress` now carries `role="status"`, and its unknown-batch sentence
    `role="alert"` — on the line, not the block, because a live region around the failure list would re-read a hundred
    filenames per poll. No id was added: one existing only for a test driver is scaffolding. The consequence is recorded
    for whoever writes the next harness — the grid page can hold four `role="status"` regions at once, so a bare role
    query there matches the wrong one.
  - **Left for later, named so it does not vanish:** a `variant` or `distinct` decision can be taken back through the
    api and there is no screen that offers it, because the queue lists undecided pairs only; no paging on the queue (the
    wire carries no cursor); no bulk fold, so a group of eleven is ten presses; and `ReviewOffer` reads the queue once
    at `finishedAt` rather than resyncing, which is what ties Phase 6's second exit to the worker enqueuing a profile
    inside the ingest batch.
- **G2, shape profiles in the worker** (merged `5fdd5af`, gate 14 green in 294.57 s on the merged tree).
  `lapidary_cad::profile` over the stored L0 — area-weighted principal axes, a 65,536-pair D2 distribution stored as
  square roots, and `ln(area/m²)` — plus `glb::read_triangles` (the GLB tests' own decoder promoted, so there is one
  reader), `JobPayload::ProfileShape`, `Outcome::Profiled`, `PgShapes::l0_of_revision` and `stale_revisions`, and a
  backfill sweep capped at 5,000 parts a worker start. 20 new tests; 10 mutations, 10 caught — and the first run's two
  survivors were both real test gaps, fixed rather than explained away.
  - **Profiling is in line, inside the ingest job, and enqueues nothing.** `record_shape` runs beside `record_topology`
    on both commit paths, before the job reports its outcome, so **a batch cannot reach `finishedAt` with its parts
    unprofiled** — which is what Phase 6's second exit rests on. A test asserts zero `profile_shape` jobs after an
    ingest, so it cannot drift; the job kind exists for backfill alone. A rebuilt L0 re-profiles in line inside the
    derive job. Warn-only, like topology: if profiling itself fails the ingest still succeeds and the next worker start
    sweeps the part up.
  - **Per L0, release, idle: median 4.33 ms, p95 4.77 ms, worst 6.82 ms** (GLB decode 0.03 ms of it) against a 5 ms
    target — met at median and p95, over at the worst case.
  - **`NEAR_DUPLICATE_DISTANCE` stays 0.04, and nothing in `lapidary-core` changed.** There is **no gap above the
    sampler's noise floor**, the case the goal pre-agreed the tight number for. Over 966 corpus parts the in-band
    nearest-neighbour distances run 5% at 0.0188, 10% at 0.0289, 25% at 0.0496, 50% at 0.0942; parts with an in-band
    neighbour under 0.04 are 170, or 17.6%. The floor is arithmetic rather than luck: storing √p makes each bin's
    deviation about 1/(2√N), so `√(BINS/(4·PAIRS))` = **0.011**, measured 0.013 on a reordered cylinder. Nothing below
    that can mean anything, and halving it costs four times the pairs — which is why the design's 65,536 stayed.
  - The closest non-identical pairs in the corpus are `_L`/`_R` mirror halves of one model at 0.0113–0.0169: the
    documented mirror behaviour turning up in real data rather than in a fixture.
  - **The area term makes the profile sensitive to re-tessellation, and `phase-6.md` claimed the opposite.** Calibrated
    over 974 corpus meshes, both sides through L0: a copy moved 250 mm scores 0.0002, scaled 1% 0.0001, **turned a
    quarter about z 0.0000** — but the **same surface subdivided four times scores 0.0509** and a **37° off-axis turn
    0.0907**, against a 0.04 threshold, with about a quarter of those copies falling outside the ±2% size band and so
    never becoming candidates at all. It is not rotation that fails: an off-axis turn or a finer triangulation changes
    L0's clustering, its area differs by a few per cent, and `ln(area/m²)` carries that straight into the descriptor
    (0.1024 of a 0.111 total). No threshold repairs it. Simple parts are unaffected and tested — the bracket fixture
    turned 37° and ingested at another path **is** a near-duplicate — so Phase 6's exit holds as written, because the
    exit names that fixture. Left as the owner's decision with its cost measured: dropping `ln(area/m²)` brings the 37°
    turn to 0.0354 and the subdivision to 0.0284, both inside the threshold, but takes parts with an in-band neighbour
    under 0.04 from **170 to 368** — roughly twice the review queue — and it is a `SHAPE_VERSION` bump against a
    contract G3 already reads.
  - **Decided by the owner, 2026-09-26: accept it for now and revisit once the rig has run.** Identical files, mirror
    halves and genuinely similar parts are all served well; a re-exported or re-tessellated copy of a dense mesh is not
    caught, and that is written down rather than hidden. The other two options and their costs stay in
    [`G2.md`](goals/G2.md)'s Record — dropping the area term (34 floats, twice the queue, a version bump) and profiling a
    finer rung (which would stop profiling being free at ingest). T1's run is to report how often the miss actually
    bites on real corpus parts, as an observation beside the exit rather than as a pass or a failure, so the revisit has
    a number behind it. `phase-6.md`'s claim that L0 smooths a re-tessellation is corrected in place.
- **T1, the end-to-end rig** (merged `9818ad2`, gate 14 green in 184.62 s on the merged tree). `scripts/e2e/` — committed,
  not another scratch harness: `stack.sh` (`build | up | seed | drive | exit2 | down | status`) running compose under its
  own project name on a lane port block, `cdp.mjs`, `flows.mjs`, `skew-stl.py`, `exit2.py`, and `check.sh`, which the
  design did not ask for and which turned out to be the point — nothing in `verify slice` lints a shell or an `.mjs`
  file, so **69 assertions with a 12-mutation harness behind them are all the checking this rig has**.
  - **31 of 31 flows `ok`, twice, every status identical, 50.6 s and 50.3 s, 30 screenshots**, across the five routes at
    desktop and phone widths. Verified from the reports rather than the summary. `--compare` prints per-flow deltas and
    which sha moved; the two runs are kept at `target/e2e-baseline/` as the first baseline.
  - **Two estimates in the goal file were wrong and the rig corrected both:** the seed is **41–52 s**, not "well over
    12 minutes" (the scan is 22–32 s, and six B-rep parts are a rounding error beside 400 meshes), and the store is
    **926 MB**, not 1.7 GB. Bring-up is healthy in **6–7 s** against an estimated 90; teardown 1.8 s; images 3 min 52 s;
    411 parts, 411 thumbnails, 116 categories, five formats, worker peak 71.7 MiB of its 2 GiB ceiling.
  - **Phase 6 exit 2 passes against real geometry**, which is the first time rotation invariance has been checked on
    anything but synthetic profiles: the bracket turned 37° off-axis scores **distance 0.000000** with `size_mm`
    identical to four decimals, and comes back under `nearDuplicates`. All 421 live parts profiled at version 1 with
    **zero profiling jobs left behind**, confirming G2's in-line profiling from outside the process.
  - **The owner's observation, and it is worse than "the area term".** Two dense corpus meshes turned 37° off-axis:
    `GONML_N2_SHTG` (84,164 triangles) came back at 0.022775 and was recognised; `GONML_N5_mace_SUP` (84,418) scored
    **0.104507**, 2.6× the threshold, and was listed only as `similar`. The miss is **on distance, not the band**, so
    widening the band would not help — and the rig measured something the calibration could not: **`size_mm` moves by
    up to 1.55 % under a rigid turn, 78 % of the whole ±2 % band**, which it cannot legitimately do. A rigid rotation
    changes no distance on the surface, so **the hypothesis — recorded as a hypothesis, with no per-term breakdown
    behind it — is that L0's mesh itself depends on orientation**, which would feed every term rather than one, and
    would move the fix from the descriptor to the tessellation. Re-runnable as `stack.sh exit2 <part.stl>`.
  - **Thirteen bugs, all in the rig, three of which made it report success while testing nothing** — the exact failure
    this goal exists to prevent. An edit deleted four seed helpers and `bash -n` cannot see a missing function, so the
    seed ran to the end and wrote a report with **zero checks in it**; `drive` defaulted its flow list to empty and
    exited 0; one flow read its "before" state after the change and compared 50 cards against nothing. Also: two flows
    compared `undefined` with `undefined` because `GET …/parts` carries no `total`; `rm -rf` on a bind-mount source
    replaces the inode, so the worker kept seeing an empty directory; and **`DOM.setFileInputFiles` does nothing to this
    app's inputs** — a real upload needs chooser interception plus a dispatched click for user activation, and takes a
    *directory*, which incidentally makes folder uploads with categories drivable after all. Two assertions were wrong
    about correct behaviour and were fixed against the code, not the code against them.
  - **The interactive pass became a measurement**, because the extension's tab is `hidden` and fired **0 rAF callbacks
    in 1,200 ms** — so the GPU half went through the headless rig with `--gl gpu`. On an RTX 3060 Ti a 411-card grid
    scrolled 16,192 px at a **locked 60 fps** (median 16.7 ms, one frame over 32 ms in 173), the turntable creates one
    canvas and releases it, and **the real GPU and SwiftShader agree within 10 %** — so the open path is not GPU-bound
    and the headless numbers Phase 3 recorded are representative. The motion rule measured across 234 elements: only
    120/180 ms, one easing curve, transform and opacity only. All 11 contrast pairs pass AA, worst 5.07:1.
  - **Wave 1 closes here.** Four goals, four agents at once, each in its own worktree with its own database and ports,
    merged one at a time with the gate green on every merged tree. The compile lock held throughout — every gate log
    carries a wait — and no lane clobbered another's build.

**Wave 1 closed** (2026-09-26). G3 `f18e0f0`, G6 `4479e1b`, G2 `5fdd5af`, T1 `9818ad2`. Phase 6's **second exit is met**
and measured through containers; the first (a 12-widget dashboard in one round trip) waits on G4 and G5. Nothing pushed.

### Wave 2 (2026-09-27)

- **G4, the dashboard's one answer** (merged `36a0ad2`, gate 14 green in 533.08 s on the merged tree — slower than Wave 1's
  because three lanes were competing for the compile lock). `POST /api/dashboard/resolve` fills W0's empty `routes()`:
  1–32 widgets, each key once or 422 with nothing answered, always 200 once the body reads cleanly, one result a key in
  the order asked, a panicking resolver failing only its key. A `JoinSet` spawns every key, a `Semaphore` of 4 says how
  many run, and **each key's two seconds start after it has its permit** — without that a key would time out waiting for
  the pool rather than for its own query. New `PgDashboard::queue`; in `parts.rs` the grid's row reader and the two
  storage views were pulled out so the ratio and the instance figures have one definition each. **No wire type changed**,
  so G5 kept building beside it.
  - **Measured:** a **12-widget resolve at p50 122.3 ms** over 10,000 parts, each with a 3 KB inline preview and a
    current profile. The corpus is deliberately duplicate-free — descriptors 0.05 apart against a 0.04 threshold, sizes
    0.05 mm apart — so the near-duplicate sweep compares every neighbour in the band and finds nothing; that makes 122 ms
    a **floor** for the duplicates tile and fair for the other eleven, and the Record says so rather than quoting it as
    the number.
  - **A locked table fails one key only:** `LOCK TABLE job IN ACCESS EXCLUSIVE MODE` on another connection leaves the
    queue tile `timedOut` while eleven answer, the whole response in 1.9–4 s rather than eleven keys' worth. Twelve
    blocked keys take at least 3.5 s — three rounds of four — which is the elapsed-time signature the semaphore mutation
    breaks.
  - **The hole it found, in a file it did not own** (now [`L4`](goals/L4.md)): **a Rust timeout bounds how long a key
    waits, not how long its statement runs.** Cancelling the future cancels nothing on the server, and sqlx cannot
    return that connection to the pool until Postgres answers — proved on a pool of one. So the semaphore bounds waiting
    keys, not connections held by keys that already gave up, and a long-held lock plus repeated resolves can drain the
    pool of eight and stall the grid, the open path and downloads with it. The fix is a server-side `statement_timeout`
    and `lock_timeout` where the pool is built, which is why it is its own goal rather than a patch here.
  - **Eight mutation checks**, each broken then restored, including one it refused to overstate: the semaphore's row is
    measured as elapsed time, not as "a fast key times out on the pool", because the direct form cannot be made
    deterministic — for the pinned-connection reason above. Nine decisions are in the Record with their reasons; the ones
    worth knowing are that a limit past its cap is **clamped, not refused**; that only the four widgets which cannot
    otherwise tell probe the library's existence, which is where G3's empty-for-a-missing-library trap was closed; that
    `instanceStorage` skips both the disk walk and the touches flush, so its render-cache figure is at most five minutes
    old; and that a saved filter whose category was deleted **fails its key** rather than showing an empty tile.
- **G1, the app-wide event stream** (merged `8b9f94c`, gate 14 green in 762.21 s on the merged tree — the wall clock is lock
  wait behind two other lanes, not work). Migration `0049` adds this repository's **first trigger function**,
  `lapidary_changed()`, running `pg_notify('lapidary_events', library_id::text)` after each row change on `part` and on a
  `job` reaching `done` or `failed`, so every writer notifies without remembering to. One `PgListener` a process fans out
  over a `broadcast` through a hub that groups per library over 250 ms; `GET /api/events` is merged for the api role in
  `bin/lapidary-server`, with `X-Accel-Buffering: no` and `Cache-Control: no-cache` on it and on the older batch stream.
  - **Measured in process, and labelled as that:** insert to event on an open stream **250.7 / 251.4 / 251.5 / 251.9 /
    252.3 ms** — the 250 ms window plus about 1.5 ms. The test writes immediately after the hub starts, so it lands just
    after a tick and waits nearly a whole window: **that is the window's ceiling, not its average**, which is what makes
    it the useful figure against the 1 s bound. And **five open streams, one LISTEN backend**, from `pg_stat_activity`.
  - **Two of the goal's own stated tests would have passed on broken code, so the lane changed them.** "100 inserts in one
    transaction gives exactly one event" does not test grouping at all — Postgres collapses that case itself, so it passes
    with the hub's window deleted; the replacement uses ten *separate* transactions per library with the ceiling **timed
    from the burst** rather than fixed, so a busy machine cannot turn it red. And the lagging-subscriber case became a
    unit test, because overflowing the production buffer through an integration test would spend 256 windows of wall
    time. It also added the seam nobody had covered: the header test builds the router **`bin/lapidary-server` actually
    serves**, since axum panics at merge time on a claimed path and the first place that shows is a container that will
    not start.
  - **Decisions with reasons:** the hub holds a `broadcast::Receiver` and clones by `resubscribe()`, so the hub task owns
    the only sender and its return on shutdown closes the channel and ends every stream — no second signal threaded
    through the router. `Hub::spawn` is `async` and opens the first listener **before** it returns, or it races the
    caller's next write. `try_recv`, never `recv`: `recv` reconnects silently and the notifications lost in that gap are
    gone, and `Ok(None)` is what makes `Resync` possible — checked against sqlx 0.9's source, including that
    `recv_unchecked` is written to be cancel-safe, which is what lets the timer and the listener share one `select!`.
  - **The api now serves on seven of its eight connections:** `PgListener::connect_with` acquires from the pool and holds
    that connection for the life of the process. G4's semaphore of four was sized against eight. Folded into
    [`L4`](goals/L4.md)'s arithmetic rather than left as a surprise.
  - **Its container measurement is deferred to the close, and that is an improvement.** `0049` means any image built from
    an older `main` refuses to start against a migrated database (`sqlx::migrate!` runs for every role with no
    `ignore_missing`), so the existing images cannot measure this goal; and "five tabs" needs G5's `EventSource`, which
    was not merged, so the lane's own plan was five `curl` clients. Measuring it at the close with G5 in gives the real
    thing instead of a proxy. `ARCHITECTURE.md` now says whether Caddy's `encode gzip zstd` holds an event stream is
    **not yet measured** — the lane first wrote it as fact and corrected itself.
  - **15 mutations, 15 caught**, including a listener opened late and a one-millisecond window. `0049` restates no
    constraint on `job`, so `0047`'s `profiled` is untouched.
- **L1, the sharing screens seen and finished** (merged `8602d52`, gate 14 green in 731.27 s on the merged tree). Goal 9
  shipped a dozen sharing screens with component tests and nobody had ever looked at them rendered. Now somebody has,
  through three installations on one machine, at 1440 and 390 widths, before and after — **the captures are kept at
  `target/l1-captures/`**, because a worktree takes its `target/` with it.
  - **The rig grew instead of being copied.** `scripts/e2e/` gained `AS=a|b|c` — project, work directory, images and
    ports suffixed and shifted 100 a letter — and `group.sh`, which is goal 9's `run-group.sh` moved onto the committed
    rig: three installations, the whole scenario, a capture wherever a screen exists, `peer stop|start` for the relay
    case. Three installations healthy in 6–7 s each; the whole scenario with 24 captures in **1 min 41 s**. Widening the
    project pattern meant the lane **narrowed the lane assertion to one digit**, so `LAPIDARY_LANE=4a` is refused where
    it would have slipped through; `check.sh` went 69 → **83 assertions**. It also fixed a T1-era bug: `up` printed
    `--compare: command not found` on every run, from an unquoted heredoc expanding a backticked word in a comment.
  - **The impeccable detector found nothing on all three files**, so the ten fixes that followed are judgement rather
    than lint. The sharpest: **a card whose "Download" does not download — it pulls** (`parts.download3d` and
    `revisions.original` are the two strings in this product that really do hand a file over); a peer card that
    contradicted itself, saying "No folder in common any more" directly above what that peer shares; three strings
    promising "everyone you are paired with" beside a picker that chooses who it goes to; a pull status line set in the
    mono face `styles.css` reserves for a part number or a dimension **rather than prose**; and Share enabled before the
    people arrived, so a fast hand shared with everyone paired, silently.
  - **Stage 3's gap was not where the goal said it was.** `shareCategory` sent `asksFirst` only when it was true, and
    the api reads absent as *keep what it had* — so switching a share back to open was unreachable from every page while
    the api was innocent all along. Each share's row now carries the switch; `PgShares::requests` filters
    `s.mode = 'ask'` and **deletes nothing**, so asking first again brings every request back with what was answered.
    Driven end to end through the three installations, not only tested: the api agreed within a second each way. Six
    mutations, six caught. The lane also caught the regression its own fix created — once `false` can be sent, a
    re-share from a dialog whose box starts unticked would silently turn an ask-first folder open — and closed it in the
    same commit.
  - **Decided without the owner:** Download became **Pull** on the shared-folder cards; the "Asks first" badge gave way
    to the switch; the asking-to-pull section hides when no folder asks first; `--min-ram 3`, printed into the log of any
    run that uses it. Seven reviewer findings were left undone **with reasons in the Record**, two of them copy
    decisions the lane judged to be the owner's rather than a lane's.
  - **One claim of its Record corrected here:** it says `tsc --noEmit` is run by nothing in the gate. The gate's web
    build step is `npm run build`, which is `tsc --noEmit && vite build`, so the gate has been type-checking all along.
  - Web tests 441 → **451**. Nothing was built, pulled or pruned: the captures are T1's images at `93b87eb` — verified
    byte-identical to current `main`'s application — plus this branch's bundle copied into the running web containers.
- **G5, the dashboard that asks once** (merged `a20b3aa`, gate 14 green in 167.68 s on the merged tree). `lib/{dashboard,events}.ts`,
  `components/dashboard/{layout.ts,registry.tsx,widgets.tsx,Board.tsx,AddWidget.tsx}`, `routes/dashboard.tsx`, a fourth
  nav place, and the `dashboard` strings block at 71 entries. Web suite **527 in 39 files**, up from 441.
  - **The assertion the goal exists for: twelve widgets, one `fetch`, to `/api/dashboard/resolve`, counted directly.**
    Beside it, the tests that give it meaning: an empty dashboard makes **no** request; four moves and a resize make
    none; returning to the tab makes none; the first widget on an empty board makes exactly one; a retry asks for one
    key. The no-polling rule is now a test rather than a promise.
  - **Vertical position is derived, never chosen.** `settle()` computes rows from order, so a board cannot hold a gap —
    which turns arrow up and down into *reorderings*, since `y + 1` on a compacted board is undone by the next settle.
  - **31 mutations, all caught, and two survivors were real test gaps** rather than harness noise: a focus test
    dispatched `visibilitychange` on `document` while TanStack Query listens on `window`, so the "does not refetch on
    focus" guarantee was never being tested; and `focus-lost-on-move-down` **jsdom cannot show at all**, because it does
    not blur an element whose node React relocates — that one is checked in a real browser by a separate script. A third
    is caught by the suite *never finishing*: `Number.MAX_SAFE_INTEGER` is how a caller says "last row", and before the
    clamp the settle loop counted down from it one row at a time.
  - **It answered G1's warning by reading the code.** Frames carry no event name, so they arrive as `message`; the
    stream pushes nothing on connect, so a page load still costs exactly one resolve; and a re-resolve is a POST that
    writes nothing and enqueues nothing — the feedback loop needs a POST that enqueues, which this is not.
  - **Decided alone:** `flipFrom` gained an optional duration defaulting to what it had, because it hard-coded 280 ms
    where `phase-6.md` names 180 for a widget changing places — one new test pins both and no existing caller moved. A
    widget snapshots its library's **name** at add time, because no `WidgetValue` but `FilteredParts` carries one and
    reading `/api/libraries` on load would be the second request this page does not have. A `changed{A}` re-resolves
    A's keys **and** every whole-store widget, since a part added anywhere moves the instance figures. And a facet
    widget's heading names its facet, found at 1440 where a board with all three read "Value counts" three times — the
    screenshot kept at `target/dashboard-check/dashboard-1440.png` is the **before** of that finding, not the after.
  - **Its heads-up for the exit, which is the honest shape of the thing:** one upload produces several events — the part
    insert, then each job reaching `done` — spaced wider than the coalescing window, so "an upload updates the widgets
    through one re-resolve" will read as *a few* re-resolves, each limited to that library's keys. That is the design
    working, not polling.
  - **Left for later:** a position is written to `localStorage` on every drag frame that changes a cell; a partial
    resolve failure after the first load is silent; the board is one column under `md` with no touch-sized arrangement;
    `layout.ts` has no horizontal compaction; and a library renamed after a widget was added shows the old name until a
    library's name travels on the wire.

### Phase 6's exits, measured on the merged `main` through containers (2026-09-27)

A stack built from `main` at `1a7f1ab` — five images, the rig's own project and port block, 411 parts in `Sweep` from
the corpus slice, plus `Governed`, `Empty` and the six untouched example parts. Both exits measured on the same stack,
in the same session, and the scripts kept at `target/close/`.

**Exit 1 — a 12-widget dashboard settles in one round trip: met.** Twelve widgets, every kind Phase 6 defines, across
two named groups: **one `POST /api/dashboard/resolve`**, 12 widgets drawn, **settled 2.21 s** from navigation (22
requests in all, the other 21 being the page's own assets). Repeated with the registry's own widget heights: the same
one request, 2.21 s.

- **Five browser tabs, one LISTEN backend.** `pg_stat_activity` reports 1 before the tabs, 1 with five dashboards open,
  and 1 after they close — G1's fan-out doing what it claimed, now measured through containers rather than in process.
- **A change reaches an open page in 206 ms**, measured from the POST that caused it to the browser's re-resolve. G1's
  bound was one second; its own in-process figure was the 250 ms window's ceiling, and 206 ms is that window landing
  mid-cycle.
- **An upload is two or three re-resolves, not one, and that is the design.** A scan produces several events — the part
  rows, then each job reaching `done` — spaced wider than the 250 ms coalescing window, so the page asks again for each,
  each time only for the changed library's keys. G5 predicted this before it was measured. Every request the page made
  after the change was a resolve: **no polling, at all.**

**Exit 2 — uploading a known part surfaces its near-duplicates: met, again, with all of Wave 2 merged.** The bracket
turned 37° off-axis and ingested at another path: **descriptor distance 0.000000** against the 0.04 threshold,
`size_mm` 38.5639 mm against 38.5639 mm, band position 0.0 of 0.0198, listed under `nearDuplicates`, **0 unprofiled in
the library and 0 profile jobs left behind**.

**Two observations from the run, neither a failure:**

- **The corpus holds a corrupt STL, and the application says so precisely:** "Could not read this STL — triangle 49957
  has a non-finite x coordinate on vertex 1 — the file is likely corrupt. Re-export it from your CAD or slicing tool and
  retry." That is the error rule working on a real file (`Creators/Wargames Crew/… /GotNML3_1_SUP.stl`) rather than on a
  fixture.
- **A permanently-failing file is re-attempted by every scan**, adding a `failed` job row each time — six rows for one
  file across three scans. Defensible, since a corrected re-export should be picked up, but it means the dashboard's
  "N failed" grows with each scan of an unchanged, unfixable file. Filed.

**Phase 6 is met.** What remains before it is closed: the loose ends (L2, L3, L4) and the discovery goals (P1–P4), all
on the board.

### Wave 3 (2026-09-27)

- **L2, the sharing protocol's debt** (merged `bac30be`, gate 14 green in 480.48 s on the merged tree). Migration `0052`,
  one column and one index. **The roster cutoff is seven days** (`ROSTER_TRUSTED_FOR_SECS`): `relayable_to`,
  `relayed_to` and `serves` each require `peer_share_member.seen_at` inside it, so an owner who takes somebody off a
  folder and goes offline stops authorising relays through everybody else within a week. In `serves` the age sits inside
  the `LEFT JOIN`'s `ON`, so a stale row reads as `NotShared` — the refusal a stranger gets — rather than as a third
  answer that would tell the caller they were once on the list. **Nothing expires in the table**: the reads refuse, so
  the people, introductions and declined pages read exactly as before. The two "known ceiling" paragraphs above now say
  when it was built.
  - **One running pull per sharer**, so a waiting pull no longer holds the others (`pull.rs:254`'s ponytail, gone):
    `sharers_waiting()`, a task a sharer guarded by a `HashSet<DeviceId>`, each working its own queue.
  - **That change opened a data-corruption path, and the lane closed it in the same goal.** Staging was keyed by hash
    and shared by every pull, so two sharers offering the same file meant one fetch truncating `<hash>.part` while
    another appended — and the loser's BLAKE3 check would have told the person **the sharer's store needs checking**,
    for a file that was never wrong. A fetch now claims `<staging>/<hash>` by path; the second stalls, which already
    means "try again shortly". Found because two of three existing fetch tests failed on the hash key, and followed
    rather than adjusted.
  - **Staging cleanup** hangs off `work` as a wrapper rather than off the five places a pull can finish, because the
    question is "what does anybody still want" and not "how did this one end". The old post-import delete loop is gone:
    it took files that a second pull of the same folder into another library was resuming from.
  - **Asks-first on the wire** (`Share.asks_first` with `serde(default)`, `peer_share.asks_first`,
    `MirroredShare.asksFirst`). A relayed offer may **seed** the flag and never change it, because a member from before
    the field sends none and last-writer-wins would flicker the line on the page every hello round. L1's web half was
    not re-fixed.
  - **12 mutations, 12 caught — after two corrections that are the point of doing this at all.** One mutation deleted a
    whole SQL line, leaving a bare `\` in every query the macro built, so three tests "caught" a **Postgres syntax
    error** rather than the number they claimed; it was rewritten to `AND TRUE` on the same line, and every other
    mutation's failure message was then read rather than merely watched to go red. And one rule the lane had written
    **survived** its mutation, because no test had ever staged a file under a paused pull — the test now pauses the
    second pull before failing the first. `docs/goals/PROTOCOL.md` carries both lessons now, and stops pointing lanes at
    `mutate-s1b.sh`, which predates these rules and breaks three of them.
  - **`0044`'s comment was deliberately not edited** to close its ceiling note: sqlx records a checksum per applied
    migration, so changing it would break the next start of every existing installation. `0052` closes it by name.
  - **Reviewed and kept:** `Pull.queuedBehind` is now per sharer. It is a shipped number on a shipped screen, but with
    pulls running per sharer a global count told a person to wait for something not in their way; the visible sentence
    is unchanged and still true.
  - **Left for later:** a bundle zip can leak up to 64 MB if the process dies between writing and storing it (the sweep
    only knows names that are a hash); **nothing caps how many sharers are worked at once**, and the peer's pool is
    `max_connections(8)` with two held for good by its own listeners — recorded for L4 rather than fixed here; a pull
    stalled by another's claim waits a whole 15 s hello round; `peer_share.asks_first` is never cleared where a folder
    survives only as a relay.
- **L3, mass and materials' leftovers** (merged `3866a62`, gate 14 green in 358.84 s on the merged tree). Goal 5's five
  remaining items, migration `0051`.
  - **A part's own mass on its page**, always approximate — and the interesting part is *why*: the server marks it
    `Approximate::tessellated` **even when the volume is analytic**, because a typed density is not a measurement, so
    their product cannot be exact. Checked in the merged code rather than taken on report. Five distinct reasons when it
    is absent, ordered so an open mesh is not told to set a density and a part that holds none is not told to give it one.
  - **"Holds no material" is now sayable, and needed no schema change.** `PUT /api/parts/{id}/materials` with an empty
    list used to hand the part back to its file; it now means *this part holds none*, kept as firmly as any other answer,
    and `DELETE` is the reset. Typed-and-empty was already expressible and `set_metadata` already respected it — only
    the API conflated the two. Goal 5's record said otherwise in two places and now says what changed.
  - **A material takes 200 characters where a tag still takes 64** (`0051` raises `material_density`'s check, and
    `MATERIAL_MAX` splits out of `tags.rs`). "Stainless steel, AISI 316L, annealed, cold drawn bar to ASTM A276/A276M"
    is 71 characters, so it could never have had a density, so that part could never have had a mass. Saved rather than
    refused, decided by the lane.
  - **The goal's own premise was half wrong, and the lane said so.** It was told to re-derive centre of mass for
    revisions from before bridge 8; those are **already** swept, because the bridge version is inside the kernel version
    the existing sweep keys on. The population nothing sweeps is **meshes** — `MeshKernel::version` names the format and
    the rasteriser and nothing about how it measures. So the re-derive is scoped to mesh formats, and the reasoning is
    the part worth keeping: a CAD revision in that queue would fail `Permanent` on a kernel-less worker **at every
    worker start**, which is the board's "re-attempted by every scan" bug reappearing somewhere new.
  - **Another stated test that passed on broken code**, the twelfth goal running to find one:
    `a_revision_with_no_centre_of_mass_is_queued_for_one_when_a_worker_starts` had *two* vacuous legs, because
    `enqueue_if_absent` declines while the job the test had already dequeued is still `running`, so neither "nothing is
    queued" leg ever reached the predicate. Breaking `volume > 0` into `volume IS NOT NULL` left it green.
  - **Eighteen mutations, eighteen caught** — and three further bugs were found in *review* rather than by mutation (a
    CAD re-queue loop, the order of the mass reasons, and a comparison promising a re-read for revisions nothing would
    re-read), with mutations written afterwards so each fails without its fix.
  - **Left for later:** a bridge-8 STEP revision whose warn-only centre write failed is now reachable by neither sweep
    (rare and log-visible); mass only for a part of exactly one material; `part.materials` unbounded while a density key
    stops at 200.
- **P3, tags as places** (merged `%s`, gate 14 green in 367.46 s on the merged tree; the merge took three conflicts,
  every one of them two goals adding something different in the same spot, and all three kept both sides). The first of
  the discovery goals: `PgTags::index` and `::related` (**no tag table** — tags live on the part and an index is a
  read), two handlers in a router of their own so `lib.rs`'s chain gains one line, `/tags?library=&order=` by count or
  A to Z with a letter jump past 40, and `/tags/{tag}` which **is `<Index>` itself** with the tag arriving through the
  same prop `?tag=` feeds. Web tests 539 → **573**; 28 mutations, all caught, three of which survived first and had the
  *tests* strengthened.
  - **The read is not the facet, deliberately:** the facet counts within the grid a person has narrowed and withholds
    counts past `EXACT_FACET_ROWS`, while an index wants the whole library and cannot drop the number its order is
    built on. That diverges from `DATA.md` §3.4 and is marked with a `ponytail:` naming the rollup as the upgrade.
  - **One URL for one view.** Choosing a tag in the facet panel now goes to that tag's page, carrying the query,
    category, format and field filters with it; `?tag=` on `/` still works, for the links people have already sent and
    for saved filters, but it is no longer what the app writes. **It costs a remount**, so a bulk selection in progress
    and a scan this page started are lost — a batch in the URL survives. Kept, with the loss filed.
  - **`related` takes `?tag=` rather than a path segment**, because a tag may hold a slash and a slash inside a path
    segment is a fight with every proxy in between. Five awkward tags were driven through a real URL — `28 mm`,
    `jig/fixture`, `100% infill`, `d&d 5e`, `#wip` — and the one in doubt survived. `.` and `..` have no page, measured
    and recorded: a dot segment is stripped before any router sees it.
  - **The screens were looked at, at a true 390** — and that is how the phone-width problem above came to light.
  - **The empty room, which is the finding that matters.** Nothing in this product writes `part.tags` except the tags
    editor and the bundle importer: no migration seeds one, ingest never reads one off a file, the rig writes none. So
    on a stack built from `main` today, every library's `/tags` correctly says nobody has tagged anything. The pages,
    the reads and the chips are right and empty. **The discovery half has no data until a release import brings tags in
    with a pack (P1), or somebody types them** — which is the owner's call, and it shapes what P1 should do.
  - **Left for later:** no paging on `/tags`; the related read is not shared between tag pages; no tag rename or merge,
    and this page makes `dragon` and `Dragon` being two tags visible for the first time; nothing here has met a running
    server, since every web test mocks `fetch` and the Rust read is exercised only through the router.
- **L4, a query that gave up stops running** (merged `fd5c7dd`, gate 14 green in 337.04 s on the merged tree). The hole G4
  found, closed where it belonged: a Rust timeout bounds how long a caller *waits*, never how long a statement *runs*,
  so a key that gave up went on pinning its connection until PostgreSQL finished. Ceilings now ride in on the
  connection's startup options — **api and peer 5 s `statement_timeout` / 2 s `lock_timeout`, worker 10 min / 2 min** —
  appended so an operator's own `options=` survives while ours still wins, because PostgreSQL takes the last `-c`. As
  the lane put it: a ceiling you can raise from a connection string is not a ceiling.
  - **Measured.** A read blocked on `LOCK TABLE job IN ACCESS EXCLUSIVE MODE` is cancelled by the server at
    **2.0005 s**, and the next resolve on that same connection answers in **8.3 ms** where it used to wait for the lock
    to clear. Across sixteen keys giving up over four rounds, with a listener holding one of the eight connections, the
    worst an unrelated `SELECT 1` waited was **162 ms** against 2.222 s before.
  - **The design's "2 s per key" had to be split, and the measurement is why.** With the key's own budget and the
    lock ceiling both at 2 s, which one fires is a coin flip — a locked tile reported `failed` once in sixteen runs
    instead of `timedOut`. So the **read** keeps exactly two seconds, now enforced by PostgreSQL rather than by our
    clock, and the per-key bound is **3 s**, covering only the wait for a permit or a connection where there is no
    statement to abandon. A person still waits at most two seconds for a widget. `phase-6.md` carries the amendment.
  - **The ceilings were chosen against measurements, not taste:** 5 s is twenty times the slowest api read anybody has
    recorded (`/duplicates` at 234 ms over 10,000 near-duplicate parts), and 2 s *is* the dashboard's per-widget budget,
    which is what makes a locked table something a widget reports rather than waits through. The lock ceiling sits below
    the statement ceiling on both roles because `statement_timeout` counts a lock wait too, and an equal one could never
    fire. `migrate()` is outside both, which is now load-bearing: `0002_parts.sql` is about 1.4 s of DDL and the
    migrator's advisory lock waits about 2.1 s. The peer takes the api's ceiling, decided by the lane, because a remote
    installation is waiting at the other end of every statement.
  - Every path L4.md named was checked rather than assumed: the bundle plan is capped at 500 ids, `instance_storage`'s
    walk is Rust behind a flag the dashboard skips, the purge is scoped to one part, and `enqueue_stale_shapes` is the
    worker's. The one library-wide api write — the bulk thumbnail enqueue — was **measured at 50.4 / 49.1 / 53.8 ms for
    10,000 rows**, a hundredth of the ceiling.
  - **`DbError::gave_up()`** reads `57014`/`55P03` off the SQLSTATE and reaches every caller through `?` without
    touching `repo.rs`; a cancelled statement now logs once at warn with its route named, and nobody sees a bare
    `query_canceled`. **14 mutations, 14 caught, every one of the fourteen logs read for its panic message** rather than
    its exit code — and G4's own two were re-run and still catch.
  - **It changed two of G4's tests and said so:** one needed eight blocked keys rather than four, because with four
    G4's own mutation slipped through; the other's threshold moved 3.5 s → 5 s, because without the semaphore the run
    now lands at 3.006 s and the old threshold had half a second of margin. It also made the role→ceiling mapping a
    plain unit-tested function **specifically to avoid L2's "a rule I had written and never broken"** trap.
  - **Left for later:** a key stopped by `statement_timeout` rather than `lock_timeout` still pins its connection for up
    to two seconds past the per-key bound — the slow-read path, now bounded where it was open-ended; closing it needs the
    resolvers to hold a connection rather than take the pool, which is `repo.rs`'s signatures. `acquire_timeout` is
    still sqlx's default 30 s. Nothing measures the ceilings through a running stack.

**Wave 3 closed** (2026-09-28): L2 `bac30be`, L3 `3866a62`, P3 `bd362e4`, L4 `fd5c7dd`. Thirteen goals merged since the
board was written; what remains is the discovery half — P1, P2 and P4 — and P1's shape waits on the owner, because
nothing in this product writes a tag today.

## The pivot: Lapidary becomes a visual library (2026-10-03)

**The owner's call.** Lapidary grew a CAD-grade middle — a tessellation ladder, a CPU rasteriser making a thumbnail per
part, a three.js viewer with measurement, section planes, explode, PMI and an assembly tree, an OCCT kernel in a sidecar
to feed all of it, and near-duplicate detection computed from the stored meshes. That middle is not what the product is
for. The aim is **a library you can look through and search**: pictures, metadata, downloads. Rendering a preview of
every model is complexity bought for a picture we can simply store.

Decided with the owner: the viewer stays but **only when somebody presses view**, loading the original mesh in the
browser; pictures are uploaded or fetched from the source link, and ingest just makes the card; similarity is removed
entirely and **identity stays the content hash** — no file is ever refused for sharing a name; **the kernel goes** and
STEP and IGES are refused at ingest; the cheap mesh facts (size, volume, area, triangles) are kept, because the size in
millimetres is what decides whether something is 28 mm scale; the old renders are purged; sharing stays, off by default.

About **10,000 lines and 250 tests** come out. Phase 3's measurement, Phase 4's geometric diff and overlay, and Phase 6's
similarity exit were built, measured and recorded, and are now deliberately removed — the shas are recorded as each
goal lands, so the history stays legible. The plan is the goal files R1–R6 on [`BOARD.md`](goals/BOARD.md).

- **R2, the kernel goes** (merged `43e7932`, gate 14 green in 242.26 s on the merged tree). OCCT, the 1,092-line
  `occt-bridge` sidecar, the `occt-kernel` feature in three manifests, both Containerfile stages, and the four
  `check-deploy` rules that policed them: **39 files, +494 / −3,386**.
  - **Measured in one unit — content bytes (`du -sbx` inside the image) — because Docker's reported size runs about
    1.37 times that here, and mixing the two overstated an earlier draft by 30 MB.** The worker image goes from
    **177,756,182 B to at most 100,351,564 B: a saving of at least 77,404,618 B, or 43.5 per cent**, of which OCCT's
    libraries were 77,171,690 B across 64 files and the bridge 232,928 B. The cold worker build goes from **916 s to
    about 155 s**, since 861 s of it was OCCT compiling itself. The `occt-test` image was **2.92 GB**; its stage no
    longer exists. The before-figures check out exactly: the worker-minus-api content gap was 79,949,258 B =
    77,171,690 + 232,928 + 2,544,640.
  - **Half of "builds and starts" is proven, half is owed.** Building the image to weigh it needs the pinned
    `rust:1.95-trixie` and a release layer — about 7 GB against 8.4 GB free — so the lane stopped at the disk floor
    rather than risk filling `/`, which on this machine loses all tool output. The kernel-less binary **was** built and
    **does** start as a worker, logging `kernel=mesh, for stl, obj and 3mf`. The image goes on the scale at the next
    container run.
  - **The refusal is the product change, and where it fires took three tries — two wrong shapes passed every test.**
    Refusing a manifest that *contains* a B-rep file wedges `bin/lapidary`'s folder agent into retrying a `.step` file
    **every 30 seconds for ever, unattended**; refusing only when *every* file is a B-rep file never fires, because a
    folder drop sends everything the browser hands it and one `README.md` makes the manifest mixed. Shipped: **refuse
    when there is no mesh to take**, and otherwise let the B-rep file's own job refuse it. One sentence in
    `lapidary_core::cad_refusal` serves all four paths; the folder agent leaves such files out of its manifest and says
    so once per path rather than skipping in silence; and `CAD_FORMATS` stays inside `is_model_file`, so a scan
    *reports* a `.step` file instead of quietly passing over it. 13 mutations, 13 caught, including all three upload
    shapes and both agent failure modes.
  - **It corrected the lead twice.** The gate is **14, not 13**: `Tier::Occt` was never part of the bar — `verify.rs`'s
    own doc said so and `steps()` returned early for it — so it refused to delete a real gate to make the lead's number
    come true. And it weighed nothing it could not weigh, deriving the "after" from the api image's layers and saying
    plainly which figure is a bound and why.
  - **Nothing was left to delete:** goal 9's prune had already taken every `lapidary-occt` and `occt-test` image, and
    `docker buildx du` holds no OCCT cache record. This goal's saving is every future build, not reclaimed disk.
  - **Left for the lead:** weigh the worker image on the next container run; the rig stages `fixtures/step/` into its
    ingest directory in two places (`stack.sh`, `group.sh`) and those now produce refused jobs, which is R6's to
    retarget. **For the owner:** a `refused` list on the upload probe, so a folder drop can be told which files will
    not be taken before their bytes are transferred.
- **R1, the card shows a picture and the viewer loads the original** (merged `c96a5a1`, gate 14 green in 237.09 s on
  the merged tree). **56 files, +1,537 / −5,640.** `Viewer.tsx` goes from **1,034 lines to 294** and fetches
  `?variant=original`, parsed by a new `mesh.ts`; the grid query gained one LATERAL for the part's first `part_image`,
  and the card draws it with `0019`'s `fit`/`focus`, the render behind it only until R4, and an empty state naming the
  format. **view** is offered for the three mesh formats where WebGL exists. Gone: the rung ladder, `requestRung`,
  measurement, section, explode, hide, the ghost overlay, PMI labels, the hover turntable, likeness, the duplicates page
  and widget, every prefetch and warm-up, and the first-run bench.
  - **It found a bug in three.js, not in us.** `ThreeMFLoader` reads a 3MF's `<model unit>` attribute **and then
    ignores it**, so a centimetre file loaded **ten times too small** while every figure printed beside it read
    correctly — those come from our own Rust parser, which honours the unit. `mesh.ts` puts the scale back for all six
    units. The orientation guard is `fixtures/bbox-mm.json`, asserted from **both** sides — `lapidary-cad/src/measure.rs`
    and `web/src/components/mesh.test.ts` — so correcting one side breaks the other's test.
  - **The goal file's own stated test would have passed on that bug**, because the committed 3MF fixture is in
    millimetres. The lane replaced it with one that builds a plate in four units inline, and said so. That is the
    thirteenth goal in this effort to find a test that proved nothing — this time one the lead had specified.
  - **15 mutations, 15 caught.** One survived its first valid run: the card's "picture first, render as fallback" rule,
    because every card in the test had `thumbnail: null`, so `image ?? thumbnail` and `thumbnail ?? image` were
    indistinguishable. Two more exist only because `PartDetail.test.tsx` mocks the viewer out — swapping
    `?variant=original` back to a rung's blob URL survived the whole suite until `Viewer.test.tsx` was written.
  - **A warning now in `PROTOCOL.md`:** its first mutation script restored files with `git checkout --`, which restores
    to HEAD and so **destroyed the goal's own uncommitted work in four files mid-run**. A mutation script restores from
    a copy it made and checks the sha256 back, never from git.
  - **Said plainly, not glossed:** nothing has painted in a browser yet. The evidence stops at `fetch` → `parseMesh` →
    `show()` with the renderer stubbed, because a lane cannot bring a stack up. First real paint is the lead's stack or
    R6's rig. And a large mesh is now a large download with nothing to paint first — there is no coarse rung, so a
    200 MB STL is 200 MB before anything appears; the picture holds the frame and a failure says to download the file
    and open it in a real tool.
  - **`FEATURES.md`'s "a 17th column" line is corrected** where it was written: the premise died when `GridRow` became a
    named `FromRow` struct, and the grid now carries nine more fields than it did.
- **R3, production stops and similarity goes with it** (merged `76eec33`, gate 14 green in 251.07 s on the merged
  tree; the lane's own gate was 14 green in 220.04 s with `main` merged in). **128 files, +2,223 / −11,884, 31 files
  deleted.** `DerivativeKind` is `ExportStl` and `Export3mf`; ingest's `produce` list is empty — measurements only.
  Migration **0054** takes the pending and running render jobs, `part_shape`, `part_link` and `library.auto_thumbnail`.
  - **The assertion the goal rests on:** two worker starts over a library seeded with every shape of corpse — a stale
    thumbnail, all three stale rungs, structure, entities and PMI rows, a mesh revision with a volume and no centre, and
    a part with no L0 at all — queue **zero** jobs, both times. It was red at 8 before the deletions. **Its positive
    control is not decoration:** `enqueue_stale_derivatives` logs and swallows every database error, so a sweep whose
    SQL no longer parses is exactly as silent as a sweep with nothing to do. A stale export must still queue exactly one
    rebuild, and two mutations prove that control works.
  - **It corrected the goal file's first stated fact.** `revisions_missing(Thumbnail)` is *not* in the worker-start
    sweep — `main.rs` calls `enqueue_stale_derivatives` and nothing else, and the real caller was the thumbnails
    route. It went either way, and the lane said the lead's fact was wrong.
  - **A hole no compiler could see: `PgJobs::retry` resurrected jobs nothing can run.** `0054` leaves *failed* rows
    alone on purpose, because deleting them would change the totals of a batch somebody had already read — so pressing
    Retry on a dead `profile_shape` row set it pending, the worker refused it, and the person read "this job's payload
    is malformed" about work removed from the product. The filter is positive now, keyed off the job-kind constants, so
    deleting another variant is a compile error there.
  - **The migration deletes pending *and running* rows.** `dequeue` reclaims a running row whose lease expired — that
    is reclamation without a sweeper, by design — so one left behind is claimed by the next worker and dies on a payload
    `from_row` cannot parse. `job_outcome_known` is deliberately **not** restated: finished rows hold `profiled`,
    and `batch_status` counts by name and never had such a column.
  - **Fourteen mutations, fourteen caught — and the fifteenth was deleted rather than counted.**
    `rebuild-promises-a-rung` survived because it was **vacuous**: it ended by rebinding `rebuildable` to
    `DerivativeKind::ALL`, so the mutated code behaved identically. It could not have been written otherwise —
    `DerivativeKind` has two variants now, both exports, so **there is no rung to name**. That rule is held by the type
    rather than by a test, which is the strongest place to hold it, and a mutation that cannot express its violation is
    noise. Deleted with the reason written where it stood. Two of the fourteen turn R1's parting warning — that removing
    the thumbnail and L0 LATERALs renumbers every later bind across three query sites — into a test.
  - **Three tests that would have passed on broken code**, all changed: the sweep test without its control; the
    migration's totals checked against a *copy* of `batch_status`'s SQL rather than through the aggregate itself; and
    one that could never have passed at all — `!body.contains("l0")` against a refusal that quotes the requested
    variant back.
  - **Left for R4, and it matters:** the kernel version string is **unchanged on purpose**, because
    `enqueue_stale_derivatives` compares it against every stored export row — changing it would re-queue every export
    in the corpus at the next worker start. R4.md's stage 1 had assumed R3 changed it.
- **R5, `lapidary-cad` is parsers and measurement** (merged `270309a`, gate 14 green in 271.44 s on the merged tree).
  **33 files, +513 / −2,559.** The crate's `src` goes from **4,483 lines in 11 files to 2,496 in 6**, its public API
  from 23 items to **8**, its dependencies from 9 to **4**, and its inline tests from 100 to 64. `Cargo.lock` loses
  `meshopt` and `float-cmp`. What is left is what the product needs: parse an `stl`, `obj` or `3mf`, and say how big
  it is.
  - **The `Kernel` trait is gone and both race tests kept** — the question the goal file posed, answered by noticing
    the races never needed a kernel. They need an **await point** between the read that finds no part at a path and the
    insert that claims it. So `WorkerHandler.pause: Option<Pause>` is that await point and nothing else: two
    `Arc<Notify>` in a named struct, awaited exactly where the old double suspended. Every assertion survives, and a
    24-line double became a 4-line struct literal. Gone with the trait: `KernelParams`, `KernelOutput`,
    `KernelVersion`, `MockKernel`, `async_trait` on the hot path, and `derive.rs`'s `missing()` — a runtime branch
    for "the kernel returned nothing it was asked for" that one exhaustive `match` now makes a compile error.
  - **A test that could hang instead of fail.** Awaiting the race's notify bare meant a failure blocked for ever —
    under the compile lock, with no message. It is bounded at ten seconds now, and the mutation reports
    `WorkerHandler::pause never fired: Elapsed(())`.
  - **The kernel version string is frozen deliberately** at `mesh {format}-1+glb-3+cpu-1`, now one function with the
    reason in its doc and a test of three literals so a bump goes red. Nothing R5 removed can change an export's bytes,
    so by the column's own contract the string must not move — and moving it would queue a rebuild of every export in
    the corpus to produce byte-identical files.
  - **`mock-kernel` became an explicit `worker` feature**, gating the same optional dependencies so `check-deploy`
    reads the same shape. **Stage 2's second half is invisible to the gate** — `--all-features` never builds the
    `not(feature)` arms — so it was run by hand: the `worker` build starts and logs `parsers=mesh, for stl, obj and
    3mf`; the default build refuses with *"Rebuild with `--features worker`"* and exits 1.
  - **Eleven mutations, eleven caught**, each failure message read. One was split in two because `$A && $B` stopped at
    the first red and left the stored-column layer untested; and "a derive writes the kind it was asked for" is now
    **held by the type**, so it is described that way rather than counted — the same discipline R3 applied one goal
    earlier.
  - **It flagged its own commit message as overstating** and did not amend it, because that would have changed the
    gated sha: the message says splitting `kernel_for` exposed an unprotected path, where the truth is R2 already
    refused there and R5 found the path reachable but **untested**. The Record carries the corrected wording.
  - **For R6:** `docs/ARCHITECTURE.md` now holds the most false text in the repository — line 81's "Kernel trait +
    OCCT sidecar driver", line 142's `mock-kernel` feature, and the whole of § "The kernel simplification", which
    prints a trait signature, a seven-field `KernelOutput`, `OcctKernel` and `occt-bridge convert`. None of it
    exists. Two one-token staleness bugs are left named rather than fixed, because each would cost a full gate and a
    turn of the compile lock: a test comment in `xtask/src/layers.rs` and a changed-file fixture string in
    `verify.rs` naming `raster.rs`, a path that is gone (it is only ever treated as text).
- **R4, the dead derivatives go and their blobs go on hold** (merged `4b9f856`, gate 14 green in 239.78 s on the
  merged tree). Migration **0055** deletes every row of a kind nothing can rebuild and quarantines the blobs that
  leaves orphaned; the hourly reaper unlinks them thirty days later with no new code.
  - **The migration is two statements and it cannot be one — measured, not assumed.** Every sub-statement of a query
    sees one snapshot, so a data-modifying CTE's deletions are invisible to the counting subqueries beside it. Folded
    into one, the recount reads the four rows it has just deleted, the orphan comes back at `ref_count = 4`,
    **nothing is quarantined at all, and the migration reports success.** So: a temp table, a `DELETE … RETURNING`,
    then `recount`'s own statement with one line changed.
  - **The exports stay, decided against the goal file's assumption and checked both ways.** Deleting them would *not*
    have triggered R3's corpus-wide re-queue — `enqueue_stale_derivatives` selects `FROM derivative`, so a deleted
    row is never swept. They were kept anyway: `free_render_cache` already exists to evict one *with a promise
    attached*, and an unconditional sweep of rebuildable rows is that button without the wording that makes it honest.
    The predicate is `kind NOT IN ('export_stl', 'export_3mf')`, which states the invariant rather than listing seven
    kinds somebody must keep in step.
  - **A mutation survived and taught it something it wrote into the SQL.** Widening `free_render_cache`'s kind filter
    alone changed nothing, because a row of an unrebuildable kind is itself a row the `NOT EXISTS` guard finds on its
    own blob — so the second clause declines it whatever the first matches. **Two clauses name a kind there, and
    dropping either alone is a no-op, which is exactly how both come to be dropped.** The mutation replaces both now.
    6 of 6 caught; a seventh was **not written rather than padded**, because no case in this build can reach
    `coalesce(b.quarantined_at, now())` and it is `recount`'s own clause, held by `recount`'s tests.
  - **Measured on a fixture and labelled as one** — the owner's installation was not this lane's to touch. 500 inline
    thumbnails and 500 hash-addressed rungs: `derivative` **11,739,136 B → 11,739,136 after the migration** (the
    delete returns nothing) **→ 32,768 after `VACUUM FULL derivative`**, with 500 blobs / **102,400,000 B**
    quarantined. The five queries for the owner's real figure are in the Record. `VACUUM FULL derivative`
    is a post-deploy command — it cannot run in a transaction and takes `ACCESS EXCLUSIVE`, so export reads and writes
    wait while it runs.
  - **A latent trap, named after being overstated once and corrected.** `recount` and `reap` count `file` and
    `derivative` references, but `part_image.blake3` also references `blob`. **No reachable path today** — nothing
    has ever written a picture from a render, and `purge`'s doomed set cannot contain a picture's hash. But if such a
    blob were ever quarantined, the reaper's delete is *refused* by the foreign key rather than declined, and since the
    sweep is one transaction **the whole hourly sweep would roll back every hour, for ever**. A trap for whoever adds a
    remove-a-picture route or widens `purge`.
  - **`inlinePreviewBytes` is gone from `GET /api/storage`** — field, binding, panel, widget and string. It read
    `derivative.thumb_bytes`, `0055` deleted every row, and the string printed it unconditionally: every
    installation would have read "0 B of thumbnails in the database" for ever. Four more strings were reworded, three
    of them false since R3.
  - **A shared library's page now has no pictures at all.** `PgShares::catalogue` and `::thumbnail` read
    `kind = 'thumbnail'` as a SQL literal. Nothing breaks — the lateral is a `LEFT JOIN`, so a part is still listed
    and the route 404s rather than 500s — but **sharing should mirror `part_image`**, which is new work rather than a
    regression to patch.

**The pivot's removals are complete** (2026-10-04): R1 `c96a5a1`, R2 `43e7932`, R3 `76eec33`, R5 `270309a`,
R4 `4b9f856`. Roughly **19,000 lines** and the whole render-and-kernel column of the stack. R6 — the rig and the
documents — closes it.
  - **Left for later:** the STEP-against-STL pair from `fixtures/step` needs `occt-bridge`, which this lane had no
    permission to build; the subdivided-surface row above is the closest proxy and is not reassuring. Two `ponytail:`
    notes name a shapeless rung re-queued every worker start and the 5,000-a-start backfill cap.

---

## Slimming: a hobbyist and creator library (2026-10-16)

**The owner's decision.** Asked whether the stack was right for "hold our models, search them, attach
pictures, get the file from a link, deploy as a container", and whether another tool already does it,
the research (three agents, 2026-10-16) found Manyfold (Rails + Sidekiq + Redis, AGPL) the closest
match, PrintStash second (expiring share links) and Thingport for import from model sites — and
Lapidary's search, store and picture pipeline already better than theirs. **The owner kept Lapidary**
and narrowed it to hobbyist models and creator libraries; container first, installer later; links for
a local install, so no auth yet; "export from the source" means **import from a creator's page**.
Everything built before the pivot that served the industrial half came out. Goals on `BOARD.md`.

| Goal | Merged | What | Diff |
|---|---|---|---|
| S2 | `89961ab` | the three placeholder crates; pgvector and the custom db image — `db` is stock `postgres:18` at its pinned digest. The gate also forced **rustls 0.23.46** (four advisories) and **zip 9.0.4** (every earlier release yanked) | small |
| S1 | `958024f` | **one process**: the API, the job loop, the sweep and the browser app (`bin/lapidary-server/src/web.rs`, `ServeDir` + SPA fallback, immutable `assets/`). `api`, `worker` and Caddy `web` became `app`; a minimal install is **db + app** on port 3000. `LAPIDARY_ROLE=api\|worker` refused by name. `check-deploy` 2,146 → 832 lines | +442 / −2,237 |
| S3 | `188a830` | **sharing between installations**: `lapidary-peer`, four db and two api modules, 26 routes, the peer mode, the overlay, the screens; `0056` drops ten tables. No core table had a sharing column | +278 / −19,343 |
| S4 | `c6534a0` | **governance**: check-out locks, the hobby/controlled modes, the revision diff, `lapidary-vcs`, the desktop agent `bin/lapidary` (the owner ruled the whole binary goes, `watch` included); `0057` drops `part_lock`, `library.mode`, `revision.lifecycle_state`. **Every library now keeps a part's history** — the hobby path recorded nothing, so the controlled path is what stayed | +369 / −5,991 |

**Measured, through the rig on each branch.** One image, **159 MB**, built cold in **95 s** (the api
image alone was 158 MB before, beside a worker and a Caddy image). Healthy **7 s** after `up`, two
containers, memory ceilings 3 GB (was 4.3). Seed 13 of 13 and **26 of 26 flows** after S4 (28 before
S3; the two sharing rows went with the flow). Workspace now **8 crates and 1 binary** (was 13 and 2):
33,448 lines of Rust under `src/`, 27,515 under `tests/` — about 14,000 and 8,000 fewer than before S1.

**Then the features (same day):** F2 `/api/parts/{id}/file`, one link per part with Range and
`If-Range`, and a Copy link that works on plain http; F1 embedded 3MF thumbnails and a view kept from the
viewer, which found and fixed Bambu/Orca 3MFs not ingesting at all (`p:path` components) — 84 of the
owner's 89 3MFs then ingested with their pictures, and the last five once F3 raised the triangle cap to
20 M (owner's call) and the app's ceiling to 3g (measured peak 2.41 GiB); F3 import by link from
Printables (checked live), Thingiverse and MyMiniFactory (built from recorded responses; both sat behind
Cloudflare during research), with a Settings page for their keys. Records in `docs/goals/F1–F3.md`.

**Left after those:** P1 (creator packs), which opens the archives an import skips. The rig's corpus was remade after `target/` was wiped at the owner's request; it is
the same recipe, not byte-identical.

## The MVP and accounts (2026-10-17 → 2026-11-30)

**The owner's first look at the running install** (2026-10-17) set the MVP's aim — the dashboard and efficient search
for a hobbyist models library — and its decisions: files read **in place** with an inbox for uploads and imports
(M4), **delete is final** with no restore (M3), PostgreSQL stays, a model's pictures are a **set** (M5). The same day
brought **local accounts** (`docs/goals/ACCOUNTS.md`): a first-run wizard, every person with their own library and
the models shared with them (`auth::scope`), one read-write models folder where a removed file is moved to
`_removed/` and never deleted (A2), the port moved live. Then the models folder chosen in the wizard (A6), running as
the person who installed it (A7), a one-command install (A8), uploads and packs (A10, A13), the viewer's own thread
and tools (A11, A12), the redesign (A16–A29), a grid for twenty thousand parts and rescans that read only what
changed (A30–A37), an access-and-safety sweep (A38–A40), the setup wizard driven end to end (A41) and the pages made whole (A42–A46). Each goal's
Record, in `docs/goals/`, has its measurements; this is the ledger.

| Goal | Merged | What |
|---|---|---|
| M1 | `b421948` | What the owner saw first: stale card picture, overlapping part page, home link |
| M2 | `ca87e42` | A user menu (Profile, Settings) and an MVP header |
| M3 | `fd6886a` | Delete is delete: no restore, purge or quarantine |
| M4 | `8c8df96` | Your folders, read where they are, and an inbox |
| M5 | `a0814f9` | A model's pictures, as a set |
| A1 | `d1458e1` | Accounts, sign-in and the setup wizard |
| A2 | `13feff4` | One storage location: browse, add, remove to `_removed/` |
| A3 | `e71a5ee` | Models per person |
| A4 | `ad97e81` | Sharing and the accounts admin |
| A5 | `d23e3ca` | The port, moved live, and skeleton pages |
| A6 | `20322ba` | The models folder, chosen in the wizard and Settings |
| A7 | `201bfb9` | Lapidary runs as the person who installed it |
| A8 | `d9436ac` | One-command install, and Lapidary's own files chosen in the wizard |
| A9 | `30aca80` | A folder browser worth the name, and New folder |
| A10 | `419f300` | Upload single files, and zip and 7z archives |
| A11 | `222578c` | The viewer reads models off the page's thread |
| A12 | `26b1632` | Grid, size, measure and axes in the 3D view |
| A13 | `b5e01c7` | Packs: archives in the library, kept packed |
| A14 | `ea073a3` | MyMiniFactory answers to its API key |
| A15 | `0c684d1` | A page's description and categories, pictures first, gallery order |
| A16 | `f96bcf8` | The part page shows the whole picture |
| A17 | `9c373c3` | Redesign direction: audit, DESIGN.md, motion doctrine |
| A18 | `c544d6d` | Motion foundation: `motion` pinned beside anime.js |
| A19 | `13bb83d` | Sign-in: split layout and the drawn lattice |
| A20 | `b8b37de` | Setup: intro, stepper wizard, done moment |
| A21 | `d17330b` | App shell, grid cards, route enter |
| A22 | `53f935b` | Dialogs with presence |
| A23 | `f9813ee` | Part page: stage overlay and filmstrip |
| A24 | `ffa5e36` | Dashboard, settings, people, profile, tags, shared |
| A25 | `eac0123` | Redesign finish pass: screenshots, reviews, budget |
| A26 | `0a58dc1` | The sign-in drawing keeps moving |
| A27 | `a78e68b` | The cut: the sign-in drawing becomes a gem |
| A28 | `bc1f7ad` | The library wall: sign-in shows the library's own pictures |
| A29 | `68af7c9` | The empty frame: the diamond goes |
| A30 | `2e82a8f` | A grid that holds twenty thousand parts |
| A31 | `e0220ca` | A rescan reads only what changed |
| A32 | `609e202` | Ingest within its memory, four at a time |
| A33 | `688de57` | A rescan queues only what changed |
| A34 | `8d5d51a` | Counts that do not slow down with the library |
| A35 | `d31a41f` | Grid pages land equally fast at card 10,000 |
| A36 | `2e42490` | Small fixes from the scale run |
| A37 | `fbef537` | Follow-ups from A33–A36 |
| A38 | `c5bbba4` | Access and data safety |
| A39 | `efad46f` | Ingest and count correctness |
| A40 | `228234a` | Grid and quick look, made whole |
| A41 | `14681f8` | First-run setup, filled in and driven end to end |
| A42 | `acf37c6` | Library page, made whole |
| A43 | `f05db37` | Part, people, settings and session, made whole |
| A45 | `428ff84` | Two leftovers from A42: a part-way add scans, a drop during a bundle import is refused |
| A46 | `c14770e` | A45's review answered: one transfer flag, a refusal naming what runs, a part-way add that un-ticks; CI green again (serde_json advisories, `localhost` as ::1) |

**Phase 6's close never happened as planned:** its second exit (near-duplicates on upload) was met on 2026-09-27 and
then removed with the machinery by R3 on 2026-10-03, and its last three goals — P1, P2, P4 — were rewritten or
replaced on 2026-12-01, below.

## Local, safe, yours (2026-12-01)

**The owner's priority:** "Our goal is to have a local deployable and configurable self-hosted asset management tool
first; we want local users and protection of our files first; goals can be updated accordingly." A read of the code,
docs and backlog the same day (three research passes, a design pass) found: a member lands on the admin's library and
cannot reach their own; `InboxWriter::put` writes over the previous revision's file on a re-import of a changed
model, and three more places can lose or overwrite bytes; no backup, restore or upgrade; half the configuration
shown nowhere; no creator recorded anywhere (link import stores the site's name as the vendor); about forty stale
statements in the docs. The owner decided: every ingest fills a metadata set and creators are one unified, searchable
record; the explore landing becomes the dashboard's default layout; P1 shrinks to tar packs and link-import archives.
Goals and their order on [`BOARD.md`](goals/BOARD.md).

| Goal | What | Migration |
|---|---|---|
| D1 | the docs and the board tell the truth (this section, the ledger above, the rewrites across `docs/`) | — |
| H1 | a member lands in their own library; a rig flow signs in as a member | — |
| H2 | no step writes over a file; picture blobs counted; dead unscoped routes out; ingest within its memory | — |
| H3 | `install.sh backup`, `restore`, `upgrade`, proved by a round trip through the rig | — |
| H4 | the install's configuration shown to an admin; `check.sh` in CI | — |
| C1 | creators recorded at every ingest, unified across sites, searchable | 0071 |
| H5 | a dashboard per person, with a default layout | 0072 |
| C2 | browse by creator: facet, index, page, merge | — |
| P1 | `.tar`, `.tar.gz`, `.tar.xz` as packs; link-import archives kept as packs | — |

**MVP exit:** a fresh install from `install.sh`, two local accounts, the owner's corpus scanned — and a member signs
in to their own library and dashboard; a creator's name finds their parts; every archive in the corpus is visible;
`install.sh backup` then `restore` on a fresh stack gives back the same parts, pictures and downloads; and no test can
make Lapidary write over a file. Measured through the rig and recorded here when the wave closes.

Each goal's Record, in `docs/goals/`, has its measurements; this is the wave's ledger.

| Goal | Merged | What |
|---|---|---|
| H2 | `7803ade` | Nothing written over a file (rename-noreplace, else a hard link, else a refusal); an import's changed bytes land beside the old; picture blobs counted by the reaper; `Role` and the unscoped ingest route out; the parse budget taken before a file is read; link downloads and bundles streamed, never held whole |
| H1 | `1781cbd` | A member lands in their own library: the session names it, every page's fallback asks for it, and a rig `member` flow signs in as a second person |
| C1 | `4db5170` | Creators: one per person per name, unified across sites and found by search; filled from link pages, added folders, uploads and bundles; set on the part page or for a selection; backfilled from link-import paths (0071). Also fixed: the api's facets timing out at 19k parts, by planning each statement for its values |
| H3 | `8062c45` | `install.sh backup`, `restore`, `upgrade` and `paths`: the database, the store and Lapidary's own folders, checksummed; a backup works with the database alone; a restore checks everything first, takes a backup, never replaces a file, and goes back through a build; a newer database stops an older server with the version to install; `db` restarts with the machine. Round trip on the rig: 416 parts, a stored picture and an upload's download identical, backup 2 s and 3.5 MB |
| H5 | `ae0ff83` | A dashboard per person: the layout is kept on the account (0072), so two people on one browser keep two boards; somebody who never arranged theirs sees a default of their home library's newest parts, a few at random, its categories and tags, its storage and jobs, drawn in one resolve and kept only once changed; a layout this browser kept moves to the account once, without anybody else's tiles; two new tiles, random and categories. The random read took 0.22 ms over the rig's 405-part library |
| H4 | `5f43e59` | Configuration you can see: Settings › Server shows an admin how the install is set up — version, who it runs as, the CPU and memory ceilings from its cgroup (no limit, or not known), the browse root, the session cookie, the log level and the job timing — each beside the deploy/.env variable that sets it (`GET /api/settings/install`; members 403). `LAPIDARY_MEMORY` moves the 3g ceiling. The deploy comments say what the entrypoint does since A7; the two inbox variables nothing set are gone. CI's web job runs `scripts/e2e/check.sh`, whose stale checks were fixed |
| C2 | `bab8ba3` | Browse by creator: a creator filter (`?creator=` an id or `none`) on every page, search and count; a fourth facet group, narrowed by the other three and never itself; `/creators` by count or A to Z; a page per creator with its other spellings and sites, rename (the old name kept as an alias, a taken name a 409 that says merge) and merge (parts, aliases and saved filters move in one transaction, in batches); the part page links there; a creator tile on the default dashboard. The fourth group costs about 3.5 ms at 19,488 parts (facets 56 ms median); a merge of 1,241 parts takes 170 ms |
| P1 | `36049c8` | Tar packs: a `.tar`, `.tar.gz` or `.tar.xz` is a pack like a zip, 7z or rar — one item, never unpacked, its files listed (a compressed tar decompressed to 4 GiB, names read to a bound, a partial list said so); a part and its download keep both of a tar's extensions; a page's archives are imported as packs after its meshes, a refused one leaving the rest imported; an upload's archive is opened only under `uploads/`. A worker now renews a job's lease while it runs, so a long job is no longer run twice. 165 of the corpus's 170 `.tar.xz` list whole, 3 stop at the cap, 2 had gone; the median lists in 7.8 s on 2 CPUs. New crates: `tar` 0.4.47, `filetime`, `const-oid` (accepted by the owner) |

## Phase 7 — Build graph

Comparable in size to everything before it. **Do not start early.** A half-working
planner attached to a good browser makes the whole app feel unfinished.

- Process types with JSON Schema params; ~15 builtins + user-defined
- Board on `@xyflow/react`, auto-layout, cycle rejection at write
- Graph versioning; runs separate from graphs; quantity multiplication
- Ready-set with critical path + batch affinity
- Guide view: queue and sequential modes, mobile-shaped, photo capture
- Auto-generated draft steps; PDF export

**Exit:** model a three-level assembly where sub-parts are printed and moulded, start a
run of 4 units, and the queue correctly answers what to make next with correct quantities
— then follow it to completion on a phone.

---

## Phase 8 — Enterprise and fleet

- Auth, RBAC, audit log, lifecycle states and approvals *(2026-12-01: local accounts, sign-in and per-person models
  are built — A1–A4; roles beyond admin and member and an audit log are open; lifecycle states and approvals were
  removed by S4)*
- **An upload's hash must be reachable, once there is auth.**
  - An upload commit attaches bytes some library already holds on a matching hash alone
    (`crates/lapidary-api/src/upload.rs`, `commit`). That is sound only while one owner holds every
    library.
  - With auth, the commit must require one of two things: the bytes uploaded by this caller, or a hash
    reachable from a library the caller may read. `import_bundle` already refuses a bundle's hash alone.
  - Recorded at the owner's word from the 2026-09-15 code review.
  - *Settled (checked 2026-12-01):* a commit now places only files staged into this library's own upload folder and
    refuses one the browser did not send (`place_all`, `crates/lapidary-api/src/upload.rs`); a hash alone attaches
    nothing.
- Settings → Compute: enrolment tokens, worker registry, drain, revoke
- Lease protocol with heartbeats *(kernel-version pinning went with the kernel, R5)*
- Ed25519 offline licence with `max_workers` and grace-period expiry
- Air-gapped image bundle + Quadlet units
- Export-everything bundle
- Subgraph references *(Hausdorff diff removed with geometry, S4)*

**Exit:** register three remote workers on separate machines, process a 500-part library
across the fleet, revoke one mid-run and watch its leases expire and requeue cleanly.

---

## Phase 9 — Cloud

Only after the local product has users.

- Zero-egress object storage (R2 or B2 behind Cloudflare) — **day one, not an
  optimization**
- Per-tenant dedup only; never cross-tenant
- Egress instrumented per tenant from the first beta day
- Share links, remote viewer access, lock authority
- Lapsed subscription → read-only with full download, never deletion

---

## Phase 10 — Tauri shell

- Three connection modes: remote server, managed local stack, embedded (never built)
- Bundles **only our own binaries**. If you are tempted to bundle Postgres or OCCT, stop
- Authenticode + Apple notarization

---

# Commercial model

## Shape

| Tier | What | Price mechanism |
|---|---|---|
| **Local** | Everything, unlimited, single machine | Free, AGPL |
| **Team** | Self-hosted server, worker fleet up to N | Annual, MoR checkout |
| **Enterprise** | Large/unlimited fleet, air-gapped, support SLA | Invoice + wire, perpetual + maintenance option |
| **Cloud** | Hosted, per-GB | Subscription |

## Why the worker fleet is the right gate

Distributed compute is **inherently multi-machine**. A hobbyist on one laptop loses
nothing. A shop with eight workstations gets real value. Near-perfect price/value
alignment with zero crippling of the free app.

**Meter per worker node, not per seat.** Seats are annoying to administer, easy to fudge
and resented. Worker count is a hard number the coordinator already knows, scales with
delivered value, and drops into `max_workers` in an offline signed licence.

**Grace period, never a hard stop.** An industrial customer whose line halts over a
lapsed licence will not renew, and will tell people.

## Two payment rails, both required

- **MoR** (Paddle, Polar, Stripe Managed Payments) for cloud and small self-hosted card
  purchases. Note Stripe acquired Lemon Squeezy and is folding it into Stripe Managed
  Payments. Confirm current Turkey payout support directly with each provider — this
  changes often.
- **Invoice + purchase order + e-fatura + wire.** A €5,000 self-hosted licence does not
  go through a checkout page. This is where the highest-value customers live and it is
  the rail solo developers forget to build.

## Structural lever

Erciyes Teknopark is in Kayseri. Under law 4691, earnings derived exclusively from
software, design and R&D activity within a technology development zone are exempt from
income and corporate tax until 31/12/2028, with a matching VAT exemption on qualifying
software deliveries plus income tax withholding relief and SGK employer-share support on
R&D personnel.

Conditions are strict: `münhasıran` (only in-zone activity qualifies), management-company
approval and registration are prerequisites, IP-derived income is subject to a qualified-
expenditure ratio, and above 1M TL of exempt earnings 2% must go to venture capital funds
or forfeit 20% of the exemption.

Combined with the software export deduction on foreign-currency invoices, this is
plausibly worth more in year one than any pricing decision. **Take it to a mali müşavir
before incorporating** — some of it depends on day-one entity structure.

---

# Open items

- **Trademark.** "Lapidary" is a common English word — check TÜRKPATENT and EUIPO in the
  relevant software classes before registering a domain.
- **`pgvector` and Turkish `tsvector`** against `postgres:18`. Both are settled. Turkish: checked on 2026-09-14,
  `postgres:18`'s `pg_ts_config` lists `turkish` (and Turkish search was since removed, `0031`). pgvector: goal 8's
  stack database reports `vector 0.8.6`, from `deploy/db/Containerfile`'s package and
  `deploy/db/init/10-extensions.sql`. **Phase 6 does not use it** (owner's decision, 2026-09-21): at the sizes this app
  serves, an exact scan over a `real[]` beats an approximate index, and the test databases — stock `postgres:18`,
  with no `vector` — stay as they are. The ceiling is about 100k parts a library; the upgrade is one
  `ALTER TABLE part_shape ALTER descriptor TYPE vector(35) USING descriptor::vector`, plus the test databases moving to
  `deploy/db`'s image. Nothing tests the extension, because nothing uses it.
- **zstd dictionary gain** — moot while library files stay raw: tiering and dictionaries were
  retired on 2026-09-15 (DATA §1.2, §1.3). Measure on a real STEP corpus only if a raw-plus-compressed
  store is ever proposed.
- **MoR Turkey payout support** — confirm directly, do not rely on this document.
- **WebKitGTK variance** — test the Tauri shell on at least two Linux distros.
