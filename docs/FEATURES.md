# Feature list

Phase tags map to `docs/ROADMAP.md`. `[—]` means deliberately not planned.

---

## 1. Libraries and ingest

| Feature | Phase |
|---|---|
| Create libraries | 1 |
| Drag-drop upload: files, folders, mixed formats | 1 |
| Client-side BLAKE3 + probe → transfer only unknown blobs | 1 |
| Resumable chunked upload, server-verified hash | 1 |
| Non-blocking ingest with live SSE progress; UI stays interactive | 1 |
| Crash-resumable job queue (rows in Postgres, not memory) | 1 |
| Per-file upload stages; server work reported per batch, failures per file | 1 |
<!--
  **Half of this row is delivered and half of it is not**, recorded here on 2026-09-08
  after a Phase 1 audit rather than left for a reader to discover by looking for a stage
  name that is not there.

  *Delivered:* the upload half, per file, client-side. `web/src/lib/upload.ts` reports
  `hashing`, `probing`, `transferring` and `committing` for each file as it goes, which is
  the first noun in this row and the slowest part of a drag-drop of 1,700 meshes.

  *Not delivered:* the server half. `parsing`, `tessellating` and `rendering` all happen
  inside the worker, and what the worker publishes is a **batch** count by outcome —
  `pending`, `running`, `ingested`, `skipped`, `rendered`, `scanned` — plus a per-file list
  of the ones that *failed*, with the path and the reason. So a person watching a scan
  reads "Scanning — 320 of 1,703 files" and can see exactly which files broke, but cannot
  see that `nema-17-motor-mount.stl` is tessellating right now.

  The gap is not an oversight in a slice; it is a shape the job queue does not have. Per-
  file stages need a `stage` column on `job`, the worker writing it at each transition, the
  SSE stream carrying per-file rows rather than one aggregate, and a UI that can show a
  list that long without becoming the page. That is a slice, not a fix.

  **Decided 2026-09-13: the row is amended rather than the slice built**, and the row's
  wording above now says what ships. The reason is which half an operator acts on. Nobody
  watches a 1,700-file scan to learn that one file is tessellating — they watch to know it
  is moving, which the batch count says, and to find out what broke, which the failure list
  says per file with a path and a reason. A live per-file stage is the half that reads well
  in a demonstration and the half nobody acts on.

  Left as written above: what building it would cost, so nobody has to re-derive it. Add to
  that a caution the audit turned up — `job` has `state` with four *lifecycle* values
  (`pending`, `running`, `done`, `failed`) under a CHECK constraint, and a stage is not one
  of those. It is a second axis inside `running`, so it wants its own column and its own
  CHECK rather than four more values in that one.
-->
| Mesh formats: STL, 3MF, OBJ | 1 |
| Folder tree per library: categories kept in the database, not directories — your folders on disk stay as they are (M4; until M4 the tree was mirrored on disk, one directory per part) | 1 |
| Move a part between folders: a database change only, nothing renamed or moved on disk (M4), `source_path` unchanged | 1 |
| Select many parts on the grid and move or delete them together, each part it could not change named with why | 2 |
| Delete is final: one Delete behind a confirmation, the part leaves the library at once and its file is moved into `_removed/<who>/` in the models folder, never deleted (A2); no removed list, restore or purge (owner, 2026-10-17) | M3, built |
| Your folders are indexed where they are: nothing in them is copied, edited or written over, and the one move is a removed model's file into `_removed/` (A2). Lapidary writes only its own folders there (`uploads/`, `imports/`, `examples/`, `_removed/`) and a New folder you ask for (A9); since A2 the inbox that uploads and link imports go to is the models folder itself; a changed file is refused on download until re-scanned; a revision whose file its owner saved over keeps its figures, not its bytes (`on_disk` false, its download a 410) | M4, built |
| A model's pictures as a set: an import brings every picture on the page (up to 12) to each part, and a card with several flips through them without opening the part | M5, built |
| A part's pictures in its owner's order, by drag and drop or move buttons, the first on the card edge to edge; a photograph goes ahead of a 3D-view snapshot or a 3MF thumbnail; Fetch details keeps the page's description and adds the site's categories to the tags | A15, built |
| The redesign: a split sign-in with a drawn wireframe part, an intro into a stepper setup, a one-row header that marks the current page, cards and a part page where a still wireframe stands in for a missing picture, the whole picture on the stage with a filmstrip, dialogs that arrive and leave, and every page on one anatomy; Motion (pinned) beside anime.js, each behind one door. *Since then the sign-in shows the library wall (A28) and an empty frame stands in for a missing picture (A29); the wireframe is gone* | A16–A25, built |
| Accounts: a first-run setup wizard (with a setup code from the server log), sign-in and sign-out, and every route behind a session; `reset-password` for a lost admin password | A1, built |
| One models folder: Import browses it and adds files or folders (with a page link, its details and your pictures) without copying; removing a model moves its file into `_removed/`, never deletes it; "Fetch details" fills a part from its page | A2, built |
| Models per person: each person sees their own libraries, models, pictures and site keys; somebody else's is a 404 like an unknown id | A3, built |
| A member lands in their own library: a page not told a library opens the one the server names as the person's (their oldest), not the admin's | H1, built |
| Nothing Lapidary does writes over a file: a re-import's changed bytes land beside the old as `name (2).ext`, so every revision still downloads; a folder whose filesystem can't place a file safely is refused; a whole-folder library no longer lists its own uploads and imports twice | H2, built |
| Backups: `./install.sh backup` copies the database, Lapidary's own files and its folders in the models folder (never your models), checksummed, even with the app gone; `restore` checks it, backs up what is there first and never replaces a file; `upgrade` backs up, builds and tells you the way back; a database from a newer Lapidary is refused with the version to install; the database comes back after a reboot | H3, built |
| How this install is set up, for an admin in Settings › Server: the version, who Lapidary runs as, its CPU and memory ceilings, the folders the models folder is chosen from, the session cookie, the log level and the job timing, each with the deploy/.env variable that sets it; `LAPIDARY_MEMORY` sets the memory ceiling | H4, built |
| A dashboard per person: your arrangement is kept on your account, the same in any browser; until you change it, a default of your library's newest parts, a few at random (they hold still for the visit), its categories and tags, its storage and jobs; a layout an older version kept in this browser moves to your account once | H5, built |
| Every model by one creator: a Creator group beside the grid's other filters, with No creator; a list of your creators by count or A to Z; a page per creator with the other spellings it is known by and the sites its models came from, where you can rename it or merge it into another (its models, spellings and saved filters follow); the part page and the dashboard link there | C2, built |
| Who made a part: one creator per name for each person, whatever the spelling or site; taken from a model's page, or given when adding a folder or uploading ("Who made these?"); set on the part page ("Creator not recorded" until then) or for a selection; a search for the creator finds their parts; bundles carry it | C1, built |
| Sharing and people: share a model (or a selection) with chosen people or everybody, to look and download; Shared with me; the admin adds, resets and removes accounts (a removed person's models become the admin's); change your own password | A4, built |
| The port: 3000 or the first free one at first start, remembered, and moved from Settings with no restart (the old port answers a minute more); fixed by LAPIDARY_PORT when set. Skeleton pages while loading | A5, built |
| The models folder: chosen in the setup wizard and Settings › Server from a folder picker over the machine (LAPIDARY_BROWSE_ROOT), Lapidary restarting on it; fixed by LAPIDARY_MODELS_DIR when set. Refused while models are read from the current folder | A6, built |
| Runs as the person who installed it (the owner of deploy/, or LAPIDARY_UID/GID), so their folders open with no permission command and what Lapidary writes is theirs; never root | A7, built |
| `./install.sh`: Podman or Docker, deploy/.env written once with a random password, built, started, and the address and setup code printed. Lapidary's own files chosen in the wizard beside the models folder, copied there whole | A8, built |
| The folder picker as a dialog: a path field, the path bar from the browse root, folders with icons, and New folder (one plain-named empty folder, never over anything, only where Lapidary may write) | A9, built |
| Upload single files, and zip and 7z archives: kept as sent, their stl, obj and 3mf unpacked beside them into parts, never over a file; encrypted archives refused by name; an uploaded RAR kept as a pack (A13) | A10, built |
| View in 3D reads the model in a worker, so the page never freezes; a 3MF reader of our own that follows the server's (projects with components in other model parts, transforms, units) | A11, built |
| The 3D view's tools: a millimetre grid, the part's box and size, a measurement between two clicked points with their coordinates, each figure with its ≈, and an X/Y/Z axis gizmo | A12, built |
| Packs: a zip, 7z, rar or tar (plain, gzipped or xz'd) in the models folder, or on a model's page, kept as one item — read where it is, never unpacked, filed under its folder's category, its contents listed from the archive (a compressed tar to its first 4 GB, and the page says when a list stops short), downloaded byte for byte | A13, P1, built |
| First-run setup offers the sign-in pictures and how many imports run at once (1–8, 2 by default; fixed by LAPIDARY_WORKER_CONCURRENCY when set), and Settings changes either afterwards, with the import switch; a changed count restarts Lapidary, and the page follows it back. Every fresh rig stack is set up through the wizard in a browser | A41, built |
| Move history per part, newest first — route only, deliberately unread ([—] UI) | 1 |
<!--
  The move-history row keeps its Phase 1 tag because `GET /api/parts/{id}/moves` shipped
  with the folder tree and answers correctly. What was decided on 2026-09-07 is that
  **nothing displays it**, and that is a product call rather than an oversight: a "moved
  from" line in the inspector is history about a thing whose current location the card
  already shows, and nobody asked where a part used to be.

  Recorded here so the next reader does not file it as unfinished. The route stays, and so
  does its `[]` answer for a part id that names nothing — which is the same answer as "this
  part has never moved", deliberately, because nothing acts differently on the two. If a UI
  ever reads it, that 404 starts to matter and belongs in the same change.
-->
| B-rep formats: STEP, IGES | **[—]** removed, R2 — refused at ingest by name, permanently; the library takes STL, 3MF and OBJ (and archives of them) |
| Failed-file drawer with actionable errors and per-file retry | 2, built — the scan’s progress lists each failed file with its reason, a Retry per file and Retry all (`web/src/components/Upload.tsx`) |
| Watched-folder ingest (agent) | **[—]** removed, S4 — the scan folder covers it |
| Auto-detect and offer duplicate merge on ingest | **[—]** removed, R3 — went with shape similarity; identity is the content hash, and no file is refused for sharing a name |

## 2. Browse, search, triage

| Feature | Phase |
|---|---|
| Virtualized part grid, keyset pagination | 1 |
<!--
  "Virtualized" shipped as `content-visibility: auto` plus a 500-row ceiling on a page,
  not as a windowing library, and that substitution is argued in `index.tsx` but was never
  recorded here — amended for the same reason "per library" below was.

  What the row asks for is that a page of cards stays cheap when most of them are off
  screen. One CSS property gets that: the browser skips layout, paint and image decode for
  a card outside the viewport, which is what a virtualizer buys, without a component that
  has to be told the viewport's size and re-measured whenever the density control changes
  it. The keyset pagination half is delivered as written.

  The ceiling is what makes it hold: `MAX_LIMIT` is 500 (`parts.rs`), so a page is bounded
  even though the DOM is not windowed. A library of 100,000 parts is 200 pages, not one
  enormous one. If a page size ever exceeds what the DOM can hold, this row needs the real
  thing rather than another amendment.
-->
| Page size 50/100/250/500 and card density, both persisted per viewer, per library | 1 |
<!--
  "per library" was the original wording and would have meant a column. There is no user
  table, no session table and no auth in Phase 1, so a column would make one operator's
  choice everybody's — and be wrong the moment auth arrives. These live in the browser's own
  storage keyed by library id: each library remembers its own setting, which is the intent,
  and the memory is that browser's, which is the limit. Amended rather than left to read as
  met by something narrower than it says.
-->
| Thumbnails inline from Postgres `bytea`, rendered at ingest or on demand per library | **[—]** removed, R3 — nothing renders; the old renders purged in R4 |
| A card shows the part's own first picture, framed as its row says: inline with the page under 64 KB, else one `/api/blob/{hash}` load; a part with none shows an empty frame (A29) | R1, built |
| Full-text search over names, tags, materials | 1 |
<!--
  **Names only.** Recorded 2026-09-08, from the same audit as the stage-names row above.

  `part.search` is `setweight(part_number, 'A') || setweight(name, 'B')` and has been since
  `0002`. Tags and materials are not missing from the tsvector — they do not exist: there
  is no `tag` table, no `material` column, and nothing anywhere in the tree writes either.
  `part.classification` and `part.metadata_json` exist and are likewise unwritten.

  So this is a dependency rather than a gap. Phase 2's metadata extractor is what produces
  tags and materials, and the search that indexes them belongs in the same slice as the
  thing that fills them — indexing an empty column now would be `0016`'s `part_number_trgm`
  again, which is a defensible thing to build early but not a feature anyone can use.

  The names half is delivered and does the work the row is really about: multi-word AND
  over names, either order, neither adjacent, plus the trigram half for fragments.

  **Tags and materials since `0022`.** Recorded 2026-09-13. `part.materials` (`0021`) and
  `part.tags` (`0022`) exist now, and `search` indexes both at weight C, below the part number
  (A) and the name (B), through `lapidary_words`: an IMMUTABLE wrapper, because a generated
  column takes no STABLE function and `array_to_string` is one. A word of either finds the part.
-->
| Trigram search for part numbers and filenames | 1 |
| Faceted filters: format, material, library, tags. *Lifecycle was never built and went with the revision states, S4* | 2 |
<!--
  **Tags since `0022`.** Recorded 2026-09-13. Format, material and tag are facets beside the grid,
  each counted over what the grid shows and narrowed by the others' choices, never its own. Tags
  are given on the part's own page, the whole list in one write (`PUT /api/parts/{id}/tags`), and
  listed in the quick look. Library is the switcher above the grid rather than a facet. Lifecycle
  is not here yet: it filters by revision states, which are Phase 8's and controlled libraries'.
-->
| Sort by any promoted geometric column | 2 |
| Quick look beside the grid at 1280px and up, a dialog below it; the open part rides in the URL | 2 |
| Saved filters / smart collections. Built (`ce894a6`): saved, renamed, reordered, and a deleted category said out loud | 5 |
<!--
  **Early, recorded 2026-09-14.** Named per library in the grid's rail, above the facets: the search,
  category, format, material and tag, put back in one step and marked while the grid shows them.
  Shared by everyone who opens the library, because there are no users yet. `ROADMAP.md` Phase 5
  records the check.
-->
| User-defined custom fields, max 8 offered as grid filters. Built (`2484c17`): text, number and choice, one GIN index; a number field filters by a range since goal 5 (`870ac66`), and each choice shows how many parts hold it (`0a193c4`) | 5 |
| Turkish text search config per library. Built (`aad407e`), then removed at the owner's word (`8bb5ea4`): search is `simple` for every library | 5 |
| Near-duplicate clustering with fold-into-or-link-as-variant. *"Fold into" is Phase 6's name for merging a duplicate — a soft delete that records the part kept; CLAUDE.md reserves "no merge" for versioning* | **[—]** removed, R3 — `0054` dropped `part_link` |
| Similarity search by geometry: a 35-float shape profile per part in a plain `real[]`, compared exactly in Rust. *Decided 2026-09-21: no pgvector in Phase 6; the ceiling is about 100k parts a library and the upgrade is one `ALTER`* | **[—]** removed, R3 — `0054` dropped `part_shape`; the size, volume, area and triangle count stay |

## 3. Viewer and measurement

**Narrowed on 2026-10-03** (the pivot, R1–R6, the owner's decision): nothing renders, the CAD kernel is
gone, and the viewer is three.js on the part's original file when somebody presses **View in 3D**.
Most of what this section listed was built, measured and then removed; those rows stay below, marked,
so the history reads. `docs/ROADMAP.md` § "The pivot" has what went and why.

| Feature | Phase |
|---|---|
| three.js viewer on the part's original STL, OBJ or 3MF, loaded only when somebody presses View in 3D; nothing loads a mesh because a page opened or a pointer moved | R1, built |
| The viewer reads the model in a worker, off the page's thread, so a large model never freezes the page; a 3MF reader of our own that follows the server's (components, transforms, units) | A11, built |
| The view's tools: a millimetre grid, the part's box and its size, and the distance between two points clicked on the mesh with their coordinates and ΔX/ΔY/ΔZ — every figure read from the mesh and marked ≈ (approximate); an X/Y/Z axis gizmo | A12, built |
| three.js viewer, glTF + meshopt, LOD streaming | **[—]** removed, R1 — no glTF, no meshopt, no ladder; the original file is read instead |
| Prefetch L0 and warm the viewer on hover, L1 on inspector open; the viewer's code also loads once the grid is idle, and the viewer warms as a part's page opens | **[—]** removed, R1 — nothing prefetches and nothing warms |
| Assembly tree navigation, isolate and hide | **[—]** removed, R1 and R3 — went with the GLB's `extras.parts` |
<!--
  **Isolate and hide since glb-3.** Recorded 2026-09-13. The tree offers Hide/Show and Isolate per
  node, and Show all parts, when the view drew a rung that counts triangles per placed part
  (`extras.parts`). A branch acts on all of its placed parts. A hidden part is neither drawn nor
  picked, so one part among 200 can be measured with the rest hidden. `ROADMAP.md` records the
  check.
-->
| Point-to-point, edge length, diameter, angle | **[—]** removed, R1 — two-point distance on the mesh came back in A12, above |
| Snap to analytic B-rep entities; exact nominal values | **[—]** removed, R1 and R3 — no B-rep is read since R2 |
<!--
  Planes, cylinders and circular edges since bridge 6. Spheres, tori and cones since goal 4 (`2b19af8`):
  - exact: a sphere's diameter, a torus's tube diameter, and a cone's included angle;
  - approximate: a cone's diameter where it was clicked.
-->
| Mesh-derived values visibly labelled "approximate" — every figure on a part's page and in the view's tools carries its ≈ | 3 |
| Wall thickness | **[—]** removed, R1 |
| Section plane. Capped (`13fd3bf`): a closed mesh's cut face is filled, and an open one says why not | **[—]** removed, R1 |
<!--
  **Early, recorded 2026-09-14.** A cut along X, Y or Z across the part's box, moved with a slider
  and flipped. Picks and wall-thickness rays count only what the cut left drawn. `ROADMAP.md` Phase 5
  records the check, which was run while the cut was still open — a solid read as its outline and the
  walls of its holes. **Capping came after it** (`13fd3bf`): a closed mesh's cut face is filled through
  the stencil buffer, and an open one says why it cannot be.
-->
| PMI / GD&T display from AP242 | **[—]** removed, R1 and R3 — no STEP file is read since R2 |
<!--
  **Listed since bridge 6.** Recorded 2026-09-13. Dimensions with their bounds, geometric
  tolerances with the datums they refer to, and datums, read from an AP242 file's semantic PMI and
  listed on the part's page, each on its face. Drawn in the 3D view beside analytic faces since goal 4
  (`d0a9a86`), and checked only against a fixture
  OCCT wrote. `ROADMAP.md` Phase 5 records the check and the limits.
-->
| Explode view | **[—]** removed, R1 |
<!--
  Built in goal 4 (`f128516`), for a rung that counts its placed parts (`extras.parts`):
  - a slider moves each part straight out from the assembly's centre;
  - hidden parts stay hidden;
  - measuring is off while the parts are apart, and says why.
-->


## 4. Versioning

| Feature | Phase |
|---|---|
| Immutable revisions, content-addressed | 4 |
| Lineage DAG with `origin` on each revision | 4 |
| Version history: every revision, its figures, and a download of its own file while it is still on disk — a file overwritten in place keeps its figures, and its download answers 410 (M4) | 4 |
| Geometric diff: Δ volume, bbox, mass, counts | **[—]** removed, S4 |
| Visual overlay diff (grey ghost vs solid) | **[—]** removed, R3 |
| Pessimistic check-out / check-in locks | **[—]** removed, S4 |
<!--
  Every library keeps a part's history since S4 (2026-10-16): a changed file is the next revision. At S4
  the previous file was kept under `revisions/<label>/`; since M4 nothing is copied, so a revision whose
  file was overwritten in place keeps its hash and figures, is marked `on_disk = false`, and its download
  answers 410 (an earlier file somewhere else, such as an upload under another name, stays downloadable).
  `origin` is `ingest` or `upload`; `agent` is read from older rows. Each revision shows its own figures,
  always ≈, mass from today's density, and centre of mass. The diff, the locks and the library modes that
  gated revisions were removed with S4.
-->


| Lifecycle states + approvals | **[—]** removed, S4 — never built |
| Per-face Hausdorff heatmap, async | **[—]** removed with the geometric diff, S4 — never built |
| Merge, branches, textual diff | **[—]** |

## 5. External tools

| Feature | Phase |
|---|---|
| `Target` trait with automatic format negotiation | 4 |
| Download `variant=original` (byte-identical, hash shown) | 1 |
| A stable link per part, `/api/parts/{id}/file`: always the current file, Range and `If-Range`, a Copy link that works on plain http. Signed in only since A1, like every route that reads a library: a browser with a session gets the file, a slicer or script without one does not | F2, built |
| Download derivatives, `.lapidary.` infix | 3 |
<!--
  Built: `variant=3mf|stl` since goal 4 (DATA §5.1). `variant=l0|l1|l2` was built too and went with
  the rungs in R3; a stale link gets a sentence naming the variants that exist.
  - A format negotiates through `Target`: the original when the file is already in it, else a
    mesh export the job loop wrote (`POST /api/parts/{id}/exports/{format}`), and a 400 for a B-rep
    format on a mesh part.
  - The part page offers "3MF for a slicer" on a part no slicer reads as it is.
-->
| Streaming ZIP bundle + `manifest.json` | 5 |
<!--
  Export built in Phase 4 slice 2: POST /api/libraries/{id}/bundle, planned first.
  - STORE entries written by hand, with every revision still on disk (M4) and a manifest.
  - At most 500 parts, and under 4 GiB (no ZIP64).
  - Import built too: POST /api/libraries/{id}/imports.
    - The worker checks the whole bundle, then replays each part's revisions.
    - Every library gets each part's whole history.
    - A part the import creates arrives with its number, tags and sources, licence included; one
      the library already holds keeps what was typed here.
    - Checked with 40 parts, lineage identical.
-->
| `lapidary://` URI scheme + agent launch | **[—]** removed, S4 |
| Native watcher → automatic new revision on external save | **[—]** removed, S4 |

| Time-limited supplier share links | 9 |
| Rhino `.rhp` / Blender addon | **[—]** until a customer asks by name |
| Direct-to-printer sending | **[—]** we hand off, never print |
| Geometry editing | **[—]** ever |

## 6. Source links and images

Pulled forward from Phase 5 by owner decision, 2026-09-07 — a part with a photograph and a
link to where it came from is most of what makes a library worth sitting in front of, and
none of it depends on anything Phase 2 onwards adds.

| Feature | Phase |
|---|---|
| A 3MF’s own thumbnail as its picture, through the package’s relationship, never over one somebody chose (84 of the owner’s 89 3MFs; the other 5 exceed the triangle cap) | F1, built |
| Keep the 3D view on screen as the picture of a part that has none | F1, built |
| Bambu Studio and Orca 3MFs (Production extension `p:path` components) ingest | F1, built |
| Import a model from its Printables, Thingiverse or MyMiniFactory page: its meshes, name, licence, tags and pictures, with a source row naming the page and the site (`part_source.vendor` holds the site's name). The creator is used only as a folder name, `imports/<owner>/<site>/<creator>/<model>/`; nothing records them — a creator record is planned goal C1 | F3, built (Printables checked live; MyMiniFactory's details and pictures checked live with an API key, A14 — its downloads need an OAuth token; Thingiverse awaits a key) |
| A Settings page for each site's key: saved, shown by its last four characters only, and checked against the site | F3, built |
| MakerWorld import | **[—]** its files sit behind a browser check a server cannot pass |
| Attach product/source URL, vendor, SKU, price | 1 |
| Licence field surfaced on the **detail page and quick-look**, not the card | 1 |
| Image: upload file | 1 |
| Image: paste URL, cached locally, never hotlinked | 1 |
| Image: adjust the framing, non-destructively, with size bounds both ends | 1 |
| Image: fetch OpenGraph preview on explicit button press | **[—]** |
| SSRF controls + bounded image decode + EXIF strip | 1 |
| Catalogue scraping | **[—]** |

Three rows changed meaning rather than only phase, and each is a decision:

- **The licence is not on the grid card.** `DATA.md` §4 asks for it there and the reason is
  good — somebody selling prints needs to see `CC-BY-NC` before they print. The grid query
  is at its 16-column `FromRow` ceiling, and reworking that tuple to put a sentence on a tile
  somebody is scanning at a glance is the wrong trade. It is one click away, on the detail
  page and in the quick-look, which is where the decision to print is actually made.
- **Framing is a new row, and it is what "adjust the image view" turned into.** The framing
  is three columns on `part_image` applied by the browser as `object-fit` and
  `object-position` — so nothing is re-encoded, the adjustment is free and reversible, and
  the picture never loses a generation of quality to being re-cropped. Bounds are 64 px
  minimum edge (below that it is an icon somebody dragged off a web page), 2048 px maximum
  (over which it is resized, not refused), 10 MB input.
- **OpenGraph fetching is out**, by owner decision, and `DATA.md` §4 is emphatic about where
  that road ends: do not build a scraper. `part_image.origin` still carries `og_fetched`, so
  adding it later stays additive. Phase 5's exit was rewritten to match on 2026-09-15 (`ROADMAP.md`,
  Phase 5).

A grid card shows the part's **own first image** since R1 (2026-10-03), framed as its row says, or —
with none — an empty frame (A29); the rendered thumbnails were purged in R4. The grid carries only
inline bytes, so an image over `INLINE_LIMIT` arrives as a hash and the card emits `/api/blob/{hash}` —
one immutable image load, never a second API request. *(The line here used to say this needed "a 17th
column". That premise died when `GridRow` became a named `FromRow` struct: a column is a field, and the
grid now carries nine more than it did.)*

## 7. Build graph (blueprint board)

The largest subsystem. Detailed spec below.

| Feature | Phase |
|---|---|
| Node board: pan, zoom, connect, auto-layout | 7 |
| Node kinds: part, operation, assembly, purchase, consumable | 7 |
| Process types with JSON Schema params (print, mold, cut, mill…) | 7 |
| User-defined process types per library | 7 |
| Edges carry quantity; cycle rejection at write time | 7 |
| Import BOM from CAD assembly tree to seed a graph | **[—]** — no CAD assembly is read since R2 and R3 (STEP is refused at ingest, the tree went with `extras.parts`) |
| Graph versioned like a part | 7 |
| Build runs separate from graphs | 7 |
| Ready-set: "what do I make next", critical path + batch affinity | 7 |
| Guide view — queue mode and sequential mode, mobile-shaped | 7 |
| Auto-generated first-draft steps from process templates | 7 |
| Photo capture on step completion | 7 |
| PDF export of the guide with thumbnails | 7 |
| Subgraph references (reusable sub-assemblies) | 8 |
| Full MRP: lead times, POs, inventory netting | **[—]** |

## 8. Dashboard

| Feature | Phase |
|---|---|
| Widget registry with sizing constraints and config schema. Built (`a20b3aa`): `Record<Widget['kind'], WidgetSpec>` keyed off the Rust union, so a kind added in Rust fails `tsc` until the web draws it | 6 |
| Drag-resize grid layout, **hand-rolled** on a 12-column grid with arrow-key move and Shift+arrow resize, persisted **per person** on their account since H5 (it was per browser until then). Built (`a20b3aa`, `ae0ff83`) | 6 |
| Named groups / sections. Built (`a20b3aa`) | 6 |
| Single batched `/api/dashboard/resolve` endpoint. Built (`c686b46`): 1–32 keys, always 200, `ok`/`timedOut`/`failed` a key, four at a time with each key's two seconds starting after its permit | 6 |
| Live patches over the existing SSE stream. Built (`8b9f94c`, `a20b3aa`) **as a re-resolve, not a patch**: the stream carries only a library id, so the browser is told which library changed and asks again for what it shows. One upload is several events — the part, then each job finishing — so a busy library re-resolves a few times, each time only its own keys | 6 |
| Per-widget polling | **[—]** self-inflicted DoS — and enforced since `a20b3aa`: a test fails if `refetchInterval` appears under the dashboard's directory, and the page's one request on load is counted |

## 9. Server, fleet, enterprise

| Feature | Phase |
|---|---|
| Multi-user auth: local accounts, a first-run setup wizard, sign-in on every route, models per person, sharing between people on one install, an admin who adds, resets and removes people | A1–A4, built |
| RBAC beyond the admin and everybody else | 8 |
| Audit log | 8 |
| Settings → Compute: enrol, list, drain, revoke worker nodes | 8 |
| Remote worker lease protocol with heartbeats | 8 |
| Kernel-version pinning across the fleet | **[—]** removed, R2 — never built; there is no kernel; `kernel_version` is the export writers' cache key, frozen |
| Ed25519 offline licence, `max_workers`, grace period on expiry | 8 |
| Air-gapped install: image bundle + Quadlet units | 8 |
| Export-everything bundle (non-lock-in) | 8 |
| Cloud sync, per-GB, zero-egress storage | 9 |
| Phone-home licence checks | **[—]** ever |

## 10. Shared libraries

**Removed on 2026-10-16** (S3, the owner's decision): sharing between installations was built in full (S1b–S10)
and taken out with the move to a hobbyist and creator library. Migration `0056` dropped its tables;
`docs/ROADMAP.md` has what it was and why it went.

| Feature | Phase |
|---|---|
| Every sharing feature above S1b–S10 | **[—]** removed, S3 |

---

## Build graph — detailed spec

### Two graphs, not one

Conflating these is what makes assembly tools unusable.

| | **BOM tree** | **Process graph** |
|---|---|---|
| Answers | What is it made of? | How do I make it? |
| Shape | Hierarchy | DAG |
| Source | Imported from CAD structure | Authored by the user |
| Changes when | The design changes | The method changes |

The board edits the **process graph**. A BOM can seed one, but the same BOM has different
process graphs for FDM versus injection moulding — which is exactly the
hobbyist/industrial overlap, and it only works if they are separate objects.

### Schema

```sql
process_type(
  id, key, label, icon,
  params_schema_json,       -- JSON Schema; drives the node's form UI
  default_instruction_md,   -- template for auto-generated guide steps
  is_builtin bool, library_id uuid   -- null library_id = shipped builtin
);

build_graph(id, library_id, name, description, created_at, updated_at);

build_graph_revision(
  id, graph_id, parent_revision_id,
  blake3,                   -- content-addressed serialized graph
  author, message, created_at
);

build_node(
  id, graph_id,
  kind text,                -- part|operation|assembly|purchase|consumable|subgraph
  part_id uuid, revision_id uuid,   -- revision_id null = "latest" (floating)
  subgraph_id uuid,         -- reserved; phase 8
  process_type_id uuid,
  label text, position_json jsonb, params_json jsonb,
  est_duration_s integer, qty_produced integer DEFAULT 1
);

build_edge(id, graph_id, from_node, to_node, kind, qty integer DEFAULT 1);
  -- kind: consumes | precedes

build_step(id, node_id, seq, instruction_md, image_blake3, tool, torque_spec);

build_run(id, graph_revision_id, name, qty, status, started_at, finished_at);
  -- status: planned|active|paused|done|abandoned

build_run_node(
  run_id, node_id,
  state text,               -- blocked|ready|in_progress|done|failed|skipped
  qty_required, qty_done,
  started_at, finished_at, notes, operator, photo_blake3,
  PRIMARY KEY (run_id, node_id)
);
```

**Ship ~15 builtin process types:** `print_fdm`, `print_resin`, `mold_injection`, `cast`,
`cnc_mill`, `cnc_turn`, `laser_cut`, `sheet_bend`, `weld`, `assemble`, `finish`,
`heat_treat`, `purchase`, `inspect`, `manual`. Each carries its own params schema —
printing needs printer/material/layer height, moulding needs tool number/shot
weight/cycle time/cavities. A free-text tag loses all of it; a fixed enum locks out
workflows we did not predict. Filter the palette by library type so a hobbyist does not
scroll past injection moulding to find FDM.

**Runs are instances, graphs are templates.** Without this split you cannot build the
same assembly twice, cannot track two units in parallel, and editing a graph destroys the
history of what was already built.

**Pinned vs floating revisions.** A node with `revision_id` null silently changes what
gets built when someone uploads a new revision. Support both, show the difference
clearly, default to pinned in `controlled` libraries and floating in hobby libraries.

### Ready-set

```
ready(run) = { n : state(n) ∈ {blocked, ready}
                 ∧ ∀ p ∈ predecessors(n): qty_done(p) ≥ qty_required(p) }
```

Ordering — this is what makes it useful rather than merely correct:

1. **Critical path first** — longest weighted path from the node to the root using
   `est_duration_s`. Anything on it delays the whole build.
2. **Batch affinity** — group ready nodes sharing material, colour and machine profile.
   For FDM this is enormous: five ready parts in the same filament is one plate, not five.
3. **Shortest first** among ties, so progress feels visible.

Quantities multiply through the graph:
`qty_required(n) = Σ over outgoing edges (qty(edge) × qty_required(target))`, seeded by
`build_run.qty` at the root. This is MRP-lite and must stay that way.

**Cycles are rejected at write time**, via `petgraph::is_cyclic_directed` before commit,
returning which edge closed the loop so the UI can highlight it. A cycle reaching the
database makes the ready-set query loop forever. When subgraphs land in phase 8, cycle
detection must span graphs.

### Two UIs on the same data

| | Board | Guide |
|---|---|---|
| Purpose | Design the process | Follow the process |
| Shape | Spatial DAG (React Flow) | Linear, one step at a time |
| Device | Desk, mouse | **Phone or tablet, at the bench** |
| Writes | `build_graph` | `build_run_node` |

The guide is a **linearization of the DAG** using the same ranking as the ready-set. But
allow marking any *ready* step done out of order — no real shop works strictly
sequentially.

Guide screen needs: large touch targets, one step at a time, the part thumbnail inline
("which bracket is this" is the actual question), the local slice of the graph (what
feeds in, what this feeds), a timer for print/cure/cool durations, and photo capture on
completion. That photo is a build log for hobbyists and inspection evidence for industry.

Two modes: **queue** (ready-set, grouped by material and machine — for a printer farm)
and **sequential** (step 1..n, IKEA-style — for assembly).

**Auto-generate the first draft** from each process type's `default_instruction_md` with
quantities and parameters interpolated. Nobody writes forty steps from a blank page — if
the guide starts empty it stays empty and the feature dies.

### Board implementation

`@xyflow/react`. Do not hand-roll a node editor.

- `onlyRenderVisibleElements` past ~300 nodes
- Debounce position persistence to ~800 ms after drag end, never per frame
- Custom node component per `kind`; part nodes show their thumbnail, which makes the
  board legible at a glance
- `dagre` or `elkjs` auto-layout for imported BOMs — 200 nodes at random coordinates is
  unusable
