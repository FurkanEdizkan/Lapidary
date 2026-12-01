# Graph Report - Lapidary  (2026-12-01)

## Corpus Check
- Large corpus: 651 files · ~968,499 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 7557 nodes · 21154 edges · 251 communities (205 shown, 46 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 1436 edges (avg confidence: 0.85)
- Token cost: 1,515,364 input · 0 output

## Community Hubs (Navigation)
- Mesh3D
- Web Event Stream
- Dashboard.Test
- Library Grid Page
- Web API Client Types
- Dashboard Board UI
- Tags Pages And Routes
- Setup.Test
- Folder Tree UI
- Api
- Viewer Studio Lighting
- Viewer
- Architecture
- Part Detail Page
- Web Lint Tests
- Lists Have Roles.Test
- No Polling.Test
- Routes Are Titled.Test
- Grid Page Tests
- Motion React
- DerivativeKind Binding
- MeshMeasurements Binding
- Provenance Binding
- Topology Binding
- Index.Test
- Fields And Densities UI
- Browser Mesh Reader
- Viewer Interaction
- Grid Wiring
- Contrast Check
- Design Prototype Runtime
- Flows
- Example Parts Generator
- Design-Sync Previews
- Part Images Storage
- Material Densities API
- Job Resumption Tests
- Error
- Event Hub
- Sign-In Wall Tests
- Directory Scan
- Dashboard And Saved Filters
- Folders
- Part
- Repo (2)
- Grid Query
- Sharing Tests
- Library Sources Repository
- Machine Setup Plan
- 3MF Model Parsing
- Redirect-Safe Fetch
- Part Moves API
- Scan
- Job Worker Tests
- Download (2)
- Profile
- Thingiverse Client
- DB Connect Error Handling
- Dashboard Widget Types
- 
- Blob Access Touches
- Part (2)
- Error (2)
- Server Port Wire Types
- Repo
- Setup Actions
- Derivative Kinds
- DB Errors And Blob Repos
- Bundle Reader
- Job Outcomes
- Custom Fields
- Dashboard Results
- Upload
- Part Repository Tests
- Verify
- Capped 3MF Reads
- Built Downloads
- Events
- Models Folder Host
- Lib
- Auth And Sessions
- Ingest Handler Tests
- Download And Blob Tests
- 3MF Reader
- Download
- Job State Model
- Revision Repository
- Parts Grid API
- Commit Message Check
- Server Port And Events Wire
- Job Queue Tests
- Bundle Archive Writer
- Revisions And Detail API
- Site Import Settings
- Site Fetch Policy
- Dashboard Widget Resolve
- Bundle
- Deploy Check
- Tags
- Upload API Tests
- Archive Unpacking
- Format Negotiation Targets
- Layering Check
- Chunked Upload API
- Sign-In Wall API
-  (4)
- STL Reader
- Link Import Ingest
- Ingest Worker Handler
- Model Site Clients
- Folders And Moves
- Added Sources API
- People Admin API
- Live Port Listeners
- Slugs
- Bare Strings Check
- Derive And Export API
- Job Worker Policy
- Verify Gate Steps
- Ingest Error Classification
- Site Answers
- Worker Settings Knobs
- OCCT And Materials Plans
- Blob Reaper Tests
- Jobs API Tests
- Part Lifecycle Tests
- OBJ Reader
- Compose Environment
- Export API Tests
- Library Schema
- Parallel Lane Tooling
- Sources API Tests
- Detail API Tests
- Fields API Tests
- Model Site Tests
- Libraries API Tests
- Mesh Measurement
- Lib (2)
- Part Search Indexes
- Peer Sharing Schema
- Handler
- Core Parts Schema
- Containers Workflow
- Blob By Hash API
- UI Strings And People
- Added Sources Tests
-  (2)
- Import
- TypeScript Config
-  (5)
- Render Cache Tests
- Port Move Handlers
- Example Seed Tests
- Compose App Service
- Crate Manifests
- Accounts And Sharing Schema
- Schema Tests
- Compose DB Service
- Dashboard
- Migration 0009 Folders
- Images And Sources Migration
- Folders Migration
- Compose Resource Limits
- Web Scripts
- Peer Introductions Schema
- Compose Healthcheck
- E2E.Override
- Jobs And Change Events Schema
- Empty String Query Helper
- Parts
- Peak Memory Test
- Migration 0014 Quarantine
- Migration 0025 Part Lock
- Purge Renders Migration
- Site Keys Migration
- Profile Migration
- Accounts
- Xtask Manifest
- Parts API Tests
- Feature List Doc
- CI Workflow
- A41
- Blob Route Tests
- E2E Stack Script
- Pivot And Protocol Goals
- Xtask Entry Point
- Web Dependencies
- Job Repository
-  (6)
- Phase 6
- Migration Tests
- Static Web Serving
- Isolation Tests
- Revisions
- Overlay Diff And Bundles
- Jobs And Foundation Specs
- Access And Sharing Goals
- Foundation Layering Spec
- Data
- Storage Lifecycle Specs
- 2026 09 02 Phase 1 Slice 1 Ingest Design
- Roadmap
- Mesh Kernel Plans
- Browser Slice Specs
- File Roots And Downloads
- Likeness And Delete Goals
- Local Product Spec
- Storage Lifecycle Handoff
- Folder Schema Spec
- G2
- Dashboard Resolve Goals
- Event Stream Goals
- Query Ceilings Goals
- Likeness UI Goals
- Likeness Thresholds
- DB Error Classification
- DerivativeStore (M4)
- Architecture (2)
- Ingest Correctness Goals A33-A40
- Product And Working Rules
- Design
- 2026 09 03 Phase 1 Slice 2 Jobs
- Slice 4-5 Handoffs
- LOD And 3MF Specs
- Correctness And Revisions Plans
- Hash-First Identity

## God Nodes (most connected - your core abstractions)
1. `DbError` - 271 edges
2. `PgParts` - 219 edges
3. `AppState` - 191 edges
4. `PgIngest` - 123 edges
5. `Data architecture (DATA.md)` - 117 edges
6. `Roadmap` - 114 edges
7. `The board (goal tracking, lead-only)` - 111 edges
8. `Lapidary Working Rules` - 108 edges
9. `Feature list (FEATURES.md)` - 102 edges
10. `PgJobs` - 96 edges

## Surprising Connections (you probably didn't know these)
- `Phase 0a Follow-Ups Ledger` --references--> `seed_examples()`  [INFERRED]
  docs/superpowers/plans/2026-09-01-phase-0a-followups.md → crates/lapidary-ingest/src/seed.rs
- `Printed Results Image Slots` --semantically_similar_to--> `The Stage And Filmstrip`  [INFERRED] [semantically similar]
  design/Lapidary.dc.html → DESIGN.md
- `Model Detail Overlay (3D Canvas Viewer And Specs)` --semantically_similar_to--> `Quick Look (Pane At 1280+, Dialog Below)`  [INFERRED] [semantically similar]
  design/Lapidary.dc.html → DESIGN.md
- `Bracket LP-1042-03 thumbnail (isometric render)` --references--> `Cross-user isolation test (tests/isolation.rs)`  [INFERRED]
  fixtures/bracket-lp-1042-03.thumb.webp → docs/goals/A3.md
- `Design Token Tables (--color, --radius, --duration, --z)` --conceptually_related_to--> `The Pivot: Lapidary Is A Visual Library (2026-10-03)`  [AMBIGUOUS]
  .design-sync/conventions.md → CLAUDE.md

## Import Cycles
- 1-file cycle: `bin/lapidary-server/src/main.rs -> bin/lapidary-server/src/main.rs`
- 1-file cycle: `crates/lapidary-db/src/sources.rs -> crates/lapidary-db/src/sources.rs`
- 1-file cycle: `crates/lapidary-api/src/blob.rs -> crates/lapidary-api/src/blob.rs`
- 1-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/lib.rs`
- 1-file cycle: `crates/lapidary-api/src/error.rs -> crates/lapidary-api/src/error.rs`
- 1-file cycle: `crates/lapidary-core/src/part.rs -> crates/lapidary-core/src/part.rs`
- 1-file cycle: `xtask/src/main.rs -> xtask/src/main.rs`
- 2-file cycle: `crates/lapidary-db/src/accounts.rs -> crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/accounts.rs`
- 2-file cycle: `crates/lapidary-db/src/jobs.rs -> crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/jobs.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/repo.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/revisions.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/saved_filters.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/site_keys.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/sources.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/tags.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/touches.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/wall.rs -> crates/lapidary-db/src/lib.rs`
- 2-file cycle: `crates/lapidary-db/src/dashboard.rs -> crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/dashboard.rs`
- 2-file cycle: `crates/lapidary-db/src/densities.rs -> crates/lapidary-db/src/lib.rs -> crates/lapidary-db/src/densities.rs`
- 2-file cycle: `crates/lapidary-core/src/job.rs -> crates/lapidary-core/src/lib.rs -> crates/lapidary-core/src/job.rs`

## Hyperedges (group relationships)
- **Rules Rewritten By The 2026-10-03 Pivot** — claude_visual_library_pivot, claude_never_edit_geometry, claude_meshes_in_meshes_out, claude_figures_must_not_lie, claude_open_reads_metadata_and_pictures, docs_architecture_no_kernel [INFERRED 0.85]
- **WCAG 2.2 AA Enforcement In The Design System** — product_wcag_22_aa, design_fixed_greys_rule, design_operable_edge_rule, _impeccable_critique_2026_09_08t06_54_35z__web_src_routes_index_tsx_wcag_contrast_target_size, design_wall [INFERRED 0.85]
- **Claude Design Handoff Prototype Variants** — design_design_readme_handoff_bundle, design_lapidary_dc_prototype, design_lapidary_v1_dc_prototype, design_lapidary_v2_mono_dc_prototype [EXTRACTED 1.00]
- **Delete and cache-eviction safety machinery** — docs_data_deletion_is_one_step, docs_data_recount, docs_data_two_quarantines_one_timer, docs_data_reaper_sweep, docs_data_eviction_beats_compression, docs_data_part_image_fk_trap [EXTRACTED 1.00]
- **Peer Sharing Protocol (Goals 7 And 9)** — docs_roadmap_peer_role, docs_roadmap_device_id, docs_roadmap_share_category, docs_roadmap_share_mirror, docs_roadmap_pull, docs_roadmap_ask_first, docs_roadmap_share_members_roster, docs_roadmap_relay, docs_roadmap_seeding, docs_roadmap_one_part_discovery [EXTRACTED 1.00]
- **The Pivot's Removals R1-R5** — docs_roadmap_r1_viewer_loads_original, docs_roadmap_r2_kernel_goes, docs_roadmap_r3_production_stops, docs_roadmap_r4_dead_derivatives, docs_roadmap_r5_cad_parsers [EXTRACTED 1.00]
- **Phase 4 Round Trip: Open In Tool, Save, New Revision** — docs_roadmap_lapidary_url_scheme, docs_roadmap_lapidary_agent, docs_roadmap_check_out_locks, docs_roadmap_revisions, docs_roadmap_target_trait, docs_roadmap_geometric_diff [INFERRED 0.85]
- **One deterministic lattice drawing reused across sign-in, setup, cards and stages** — docs_goals_a19_lattice_geometry, docs_goals_a19_lattice_component, docs_goals_a20_setup_intro, docs_goals_a21_still_lattice_stand_in, docs_goals_a23_stage_preview, docs_goals_a26_turning_gear [INFERRED 0.85]
- **Mesh-read figures always labelled approximate** — claude_figures_must_not_lie, docs_data_extraction_stages, docs_goals_a12_figure_approx, docs_goals_a21_card_figures_line, docs_goals_a25_triangle_count_approx [INFERRED 0.85]
- **Sign-in wall visibility gate** — docs_goals_a28_wall_condition, docs_goals_a28_part_on_wall, docs_goals_a28_sign_in_wall_setting, docs_goals_a4_part_share, docs_goals_a36_wall_picture_addresses [EXTRACTED 1.00]
- **20k-part scale run measured on the check stack** — docs_goals_a30_check_stack, docs_goals_a30_windowed_grid, docs_goals_a31_stat_skip, docs_goals_a32_streamed_3mf_reader, docs_goals_a33_walk_diff, docs_goals_a34_single_query_facets, docs_goals_a35_window_fallback_bug [INFERRED 0.85]
- **Environment variable fixes an instance setting, Settings shows it locked** — docs_goals_a5_lapidary_port_fixed, docs_goals_a6_lapidary_models_dir_fixed, docs_goals_a8_lapidary_storage_root_fixed, docs_goals_a41_worker_concurrency_lock, docs_goals_a41_import_links_switch [INFERRED 0.85]
- **Likeness pipeline: profile, compare, cluster, show** — docs_goals_g2_shape_profile, docs_goals_g2_profile_shape_job, docs_goals_g3_pglikeness, docs_goals_g3_clusters_function, docs_goals_g6_likeness_component, docs_goals_g4_resolve_route [INFERRED 0.85]
- **Dashboard live-update flow (trigger -> hub -> SSE -> useAppEvents -> resolve)** — docs_goals_g1_change_events_trigger, docs_goals_g1_events_hub, docs_goals_g1_api_events_route, docs_goals_g5_use_app_events, docs_goals_g4_resolve_route [EXTRACTED 1.00]
- **Storage handles that can never unlink an owner file** — docs_goals_m4_library_reader, docs_goals_m4_inbox_writer, docs_goals_m4_derivative_store, docs_goals_accounts_modelstore [INFERRED 0.85]
- **The pivot to a visual library (R1–R6)** — docs_goals_r1_visual_library_pivot, docs_goals_r2_occt_removal, docs_goals_r3_similarity_removed, docs_goals_r4_migration_0055, docs_goals_r5_kernel_trait_deleted, docs_goals_r6_claude_md_false_rules [EXTRACTED 1.00]
- **Wave 6 simplification: one process, stock Postgres, no sharing, no governance** — docs_goals_s1_single_process_api_and_jobs, docs_goals_s2_stock_postgres, docs_goals_s3_sharing_removed, docs_goals_s4_migration_0057, docs_goals_s4_bin_lapidary_removed [INFERRED 0.85]
- **xtask as the Place Invariants Fail Loudly** — docs_superpowers_plans_2026_09_01_phase_0a_verification_check_layers, docs_superpowers_plans_2026_09_02_followup_15_deploy_check_check_deploy, docs_superpowers_plans_2026_09_02_phase_0a_followups_round_2_forbidden_pairs, docs_superpowers_plans_2026_09_02_phase_0a_followups_execution_enterprise_layer, docs_superpowers_plans_2026_09_05_phase_1_slice_5_browser_open_path_boundary, docs_superpowers_plans_2026_09_04_phase_1_slice_3_handoff_phase_1_slice_3 [INFERRED 0.85]
- **Slice 1 Ingest Pipeline** — docs_superpowers_plans_2026_09_02_phase_1_slice_1_ingest_hash_first, docs_superpowers_plans_2026_09_02_phase_1_slice_1_ingest_blob_cas, docs_superpowers_plans_2026_09_02_phase_1_slice_1_ingest_mesh_kernel, docs_superpowers_plans_2026_09_02_phase_1_slice_1_ingest_raster, docs_superpowers_plans_2026_09_02_phase_1_slice_1_ingest_grid_endpoint, docs_superpowers_plans_2026_09_02_phase_1_slice_1_ingest_role_aware_router [EXTRACTED 1.00]
- **Tests and checks that pass for the wrong reason, and their fixes** — docs_superpowers_plans_2026_09_02_phase_1_slice_1_handoff_mechanism_vs_outcome_tests, docs_superpowers_plans_2026_09_04_phase_1_slice_3b_handoff_tests_that_could_not_fail, docs_goals_r3_two_worker_starts_test, docs_goals_r6_restart_queues_one_export, docs_goals_t1_silent_pass_bugs [INFERRED 0.85]
- **Tenant and reachability guards (content addressing is not authorization)** — docs_superpowers_plans_2026_09_05_phase_1_slice_4_handoff_t3a_failure_join_leak, docs_superpowers_plans_2026_09_05_phase_1_slice_4_handoff_t7c_revision_source_scope, docs_superpowers_plans_2026_09_05_phase_1_slice_4_resume_t7c_scope_revision_source, docs_superpowers_plans_2026_09_17_shared_libraries_goal_s3_pull [INFERRED 0.85]
- **Storage lifecycle: remove, purge, quarantine, reap** — docs_superpowers_plans_2026_09_06_phase_1_slice_7_handoff_soft_delete, docs_superpowers_plans_2026_09_06_phase_1_slice_7_handoff_purge, docs_superpowers_plans_2026_09_06_phase_1_slice_7_handoff_quarantine_timestamp, docs_superpowers_plans_2026_09_06_phase_1_slice_7_handoff_reaper, docs_superpowers_specs_2026_09_15_phase_4_slice_2_design_render_cache_eviction [EXTRACTED 1.00]
- **2026-09-15 goal sequence (slice 2, correctness, local product, OCCT, materials, performance)** — docs_superpowers_plans_2026_09_15_phase_4_slice_2_goal, docs_superpowers_plans_2026_09_15_correctness_debt_goal, docs_superpowers_plans_2026_09_15_local_product_goal, docs_superpowers_plans_2026_09_15_occt_goal, docs_superpowers_plans_2026_09_15_materials_and_mass_goal, docs_superpowers_plans_2026_09_15_performance_debt_goal [EXTRACTED 1.00]
- **The Layered Rust Workspace (L0-L3)** — docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_core, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_db, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_storage, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_cad, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_jobs, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_api, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_lapidary_server_bin, docs_superpowers_specs_2026_09_01_phase_0a_foundation_design_crate_layering [EXTRACTED 1.00]
- **The Ingest Pipeline's Load-Bearing Ordering** — docs_superpowers_specs_2026_09_02_phase_1_slice_1_ingest_design_hash_first_short_circuit, docs_superpowers_specs_2026_09_02_phase_1_slice_1_ingest_design_library_holds, docs_superpowers_specs_2026_09_02_phase_1_slice_1_ingest_design_mesh_kernel, docs_superpowers_specs_2026_09_02_phase_1_slice_1_ingest_design_blob_cas, docs_superpowers_specs_2026_09_02_phase_1_slice_1_ingest_design_orphan_blob_reap, docs_superpowers_specs_2026_09_02_phase_1_slice_1_ingest_design_derivative_store, docs_superpowers_specs_2026_09_03_phase_1_slice_2_jobs_design_job_handler_trait [EXTRACTED 1.00]
- **The Three-Step Deletion Lifecycle** — docs_superpowers_specs_2026_09_06_phase_1_slice_7_storage_lifecycle_design_soft_delete_route, docs_superpowers_specs_2026_09_06_phase_1_slice_7_storage_lifecycle_design_purge_recomputes, docs_superpowers_specs_2026_09_06_phase_1_slice_7_storage_lifecycle_design_quarantine_timestamp, docs_superpowers_specs_2026_09_06_phase_1_slice_7_storage_lifecycle_design_reaper_sweep, docs_superpowers_specs_2026_09_07_purge_removes_the_model_directory_design_quarantined_file_table, docs_superpowers_specs_2026_09_06_phase_1_slice_7_storage_lifecycle_design_eviction_wording_boundary [EXTRACTED 1.00]

## Communities (251 total, 46 thin omitted)

### Community 16 - "Mesh3D"
Cohesion: 0.05
Nodes (69): ImageSlot, getSlot(), load(), save(), setSlot(), toDataUrl(), addMesh(), _b32() (+61 more)

### Community 100 - "Web Event Stream"
Cohesion: 0.11
Nodes (16): FakeSource, Subscriber, close(), flush(), open(), receive(), resync(), schedule() (+8 more)

### Community 4 - "Library Grid Page"
Cohesion: 0.03
Nodes (115): UploadResult, ScanAccepted, Place, BulkProgress, Window, BatchKind, UploadRefused, Density (+107 more)

### Community 0 - "Web API Client Types"
Cohesion: 0.02
Nodes (110): BatchStatus, ImportRequest, UploadFile, MoveSavedFilter, FilterSearch, ExportReady, FolderNode, LibrarySummary (+102 more)

### Community 5 - "Dashboard Board UI"
Cohesion: 0.04
Nodes (106): Draft, Limits, StoredWidget, WidgetRequest, ResolveRequest, Widget, Size, Tile (+98 more)

### Community 29 - "Tags Pages And Routes"
Cohesion: 0.05
Nodes (55): FileRouteTypes, RelatedTags, TagCount, TagIndex, RefusedError, FileRoutesByFullPath, FileRoutesByTo, RootRouteChildren (+47 more)

### Community 30 - "Setup.Test"
Cohesion: 0.05
Nodes (29): PartDetail, WallPicture, Harness(), renderGrid(), mount(), render(), pictureAt(), wall() (+21 more)

### Community 25 - "Folder Tree UI"
Cohesion: 0.05
Nodes (57): DraggedPart, TerminalRefusal, StubResponse, FolderWriteRefusal, MoveRefusalReason, Dialog(), carriesPart(), DeleteDialog() (+49 more)

### Community 2 - "Api"
Cohesion: 0.04
Nodes (109): Person, Marked, IconName, Refused, Register, DesignProviders(), AppFrame(), BrandMark() (+101 more)

### Community 82 - "Viewer Studio Lighting"
Cohesion: 0.12
Nodes (27): Kit, Framing, Readout, Tools, Vec3, loadMesh(), meshFrom(), contactShadow() (+19 more)

### Community 1 - "Architecture"
Cohesion: 0.03
Nodes (93): JobState, Outcome, Config, parsers_description(), refuse_old_role(), reset_password(), SEEDED_LIBRARY, shutdown_signal() (+85 more)

### Community 12 - "Part Detail Page"
Cohesion: 0.04
Nodes (86): FileRoot, HostRoots, breakable(), Card(), cardName(), Figures(), pictureStyle(), FacetBody() (+78 more)

### Community 131 - "Web Lint Tests"
Cohesion: 0.18
Nodes (18): Node, addFragment(), commonPrefix(), commonSuffix(), copyOfKnownString(), flattenStrings(), visit(), innermost() (+10 more)

### Community 185 - "Lists Have Roles.Test"
Cohesion: 0.28
Nodes (8): Node, isNode(), listsWithoutRole(), walk(), @babel/parser@7.29.8, LISTS, sources, @babel/parser

### Community 186 - "No Polling.Test"
Cohesion: 0.31
Nodes (7): Node, isNode(), nameOf(), polling(), walk(), files, sources

### Community 190 - "Routes Are Titled.Test"
Cohesion: 0.43
Nodes (7): Node, exportsRoute(), isNode(), rendersTitle(), some(), untitledRoute(), routes

### Community 21 - "Motion React"
Cohesion: 0.06
Nodes (62): Primitive, Tokens, At, Phase, Picking, FileRoutesById, Host(), AppSkeleton() (+54 more)

### Community 42 - "Index.Test"
Cohesion: 0.05
Nodes (31): StubResponse, detailByPart(), detailFor(), newClient(), ok(), page(), renderIndex(), renderIndexWithFolders() (+23 more)

### Community 77 - "Fields And Densities UI"
Cohesion: 0.11
Nodes (27): FieldSelect, FieldWritten, DensitiesDialog(), DensitiesMenuItem(), DensityRow(), gramsPerCm3(), kgPerM3(), FieldFilter() (+19 more)

### Community 84 - "Browser Mesh Reader"
Cohesion: 0.11
Nodes (25): Matrix, Object3mf, Unviewable, attribute(), compose(), concat(), finite(), flat() (+17 more)

### Community 141 - "Viewer Interaction"
Cohesion: 0.26
Nodes (12): disposeModel(), createView(), clearPicks(), draw(), fit(), mark(), onUp(), placeAids() (+4 more)

### Community 165 - "Grid Wiring"
Cohesion: 0.32
Nodes (3): useGridWiring(), go(), stay()

### Community 173 - "Contrast Check"
Cohesion: 0.24
Nodes (9): contrastFailures(), check(), luminance(), ratio(), themeColors(), EDGES, GROUNDS, TEXT (+1 more)

### Community 28 - "Design Prototype Runtime"
Cohesion: 0.06
Nodes (56): boot(), collectProps(), compileAttr(), compileTemplate(), createComponentFactory(), getDC(), createExternalModules(), ensureBabel() (+48 more)

### Community 34 - "Flows"
Cohesion: 0.04
Nodes (37): session(), sleep(), uploadThrough(), cards(), cardsSettled(), expect(), fail(), loaded() (+29 more)

### Community 41 - "Example Parts Generator"
Cohesion: 0.07
Nodes (29): bridge_hole(), check_watertight(), circle(), dedupe(), dist2(), ear_clip(), extrude(), hexagon() (+21 more)

### Community 48 - "Design-Sync Previews"
Cohesion: 0.06
Nodes (33): Ground(), Parts(), Sharing(), Detail(), Gallery(), Ground(), List(), Selected() (+25 more)

### Community 10 - "Part Images Storage"
Cohesion: 0.06
Nodes (78): FetchImageRequest, ImageOrder, PartImage, SetFraming, StoredImage, ImageError, NormalizedImage, BAD_FRAMING (+70 more)

### Community 101 - "Material Densities API"
Cohesion: 0.17
Nodes (11): MaterialDensity, SetDensity, DensityRow, PgDensities, bad_material(), DENSITY_MAX_KG_M3, list(), named_as_parts_hold_it() (+3 more)

### Community 105 - "Job Resumption Tests"
Cohesion: 0.13
Nodes (10): JobHandler, DiesHolding, a_worker_dying_mid_scan_loses_only_what_it_held(), count(), FIXTURES, handler_over(), REPORTED_BEFORE_DEATH, seeded() (+2 more)

### Community 106 - "Error"
Cohesion: 0.12
Nodes (4): Fields, Logged, a_cancelled_statement_is_one_warning_naming_the_widget_and_a_real_fault_is_still_an_error(), log_db_error()

### Community 107 - "Event Hub"
Cohesion: 0.19
Nodes (12): FailedQuery, FailurePage, RetryAccepted, RetryQuery, batch_events(), batch_status(), failed(), internal_error() (+4 more)

### Community 108 - "Sign-In Wall Tests"
Cohesion: 0.16
Nodes (11): BlobHash, a_stored_picture_is_read_by_its_id_only_while_the_wall_shows_it(), LENAS, lenas_bracket(), MIRA, mira(), MIRAS_TOKEN, send() (+3 more)

### Community 109 - "Directory Scan"
Cohesion: 0.17
Nodes (16): EntryReadFailure, a_3mf_is_a_mesh_candidate_and_a_readme_is_not(), an_unreadable_ingest_directory_is_permanent_so_the_browser_sees_it_at_once(), belongs_to(), candidates(), enqueue_failed(), entry_read_failure(), entry_read_failure_names_the_directory_and_does_not_invent_a_filename() (+8 more)

### Community 11 - "Dashboard And Saved Filters"
Cohesion: 0.07
Nodes (76): FilterSearch, MoveDirection, MoveSavedFilter, NewSavedFilter, RenameSavedFilter, SavedFilter, FilterMove, PgSavedFilters (+68 more)

### Community 111 - "Folders"
Cohesion: 0.26
Nodes (13): FolderNode, FolderPatch, NewFolder, create(), cross_library_parent(), delete(), folder_error(), internal_error() (+5 more)

### Community 113 - "Part"
Cohesion: 0.13
Nodes (16): PartSummary, a_b_rep_file_is_still_a_model_file_so_it_can_be_refused_out_loud(), a_model_file_is_known_by_its_extension_in_any_case(), absolute_and_parent_paths_escape(), an_ordinary_nested_path_does_not_escape(), ARCHIVE_EXTENSIONS, CAD_FORMATS, cad_refusal() (+8 more)

### Community 114 - "Repo (2)"
Cohesion: 0.15
Nodes (8): PgBlobs, ReapReport, StorageTotals, bytes_column(), EVERY, QUARANTINE, run(), sweep()

### Community 120 - "Grid Query"
Cohesion: 0.12
Nodes (12): GridQuery, PartRepository, PartRow, Sort, like_pattern(), sorted_page!, .ALL, LongestSide (+4 more)

### Community 121 - "Sharing Tests"
Cohesion: 0.18
Nodes (11): MeshMeasurements, Topology, a_shared_model_is_seen_and_downloadable_and_never_changed_by_its_reader(), LENAS, lenas_bracket(), MIRA, mira(), MIRAS_TOKEN (+3 more)

### Community 123 - "Library Sources Repository"
Cohesion: 0.22
Nodes (8): FolderUse, PgSources, SourceRow, Tuple, a_source_covers_itself_and_what_is_under_it_and_nothing_beside_it(), covers(), columns!, row()

### Community 124 - "Machine Setup Plan"
Cohesion: 0.28
Nodes (18): Marketplace, Plugin, a_bare_machine_registers_and_installs_everything(), a_fully_set_up_machine_only_reports(), a_marketplace_registered_from_a_different_repo_is_reported_and_left_alone(), a_non_github_marketplace_cannot_have_its_skills_materialized(), a_plugin_naming_an_undeclared_unregistered_marketplace_is_reported_not_guessed(), a_plugin_set_to_false_is_a_deliberate_opt_out_and_is_skipped() (+10 more)

### Community 126 - "3MF Model Parsing"
Cohesion: 0.15
Nodes (14): Model, Source, an_absent_unit_is_millimetres(), an_unrecognised_unit_is_refused_and_named(), attr(), every_unit_scales_to_millimetres(), index(), malformed() (+6 more)

### Community 128 - "Redirect-Safe Fetch"
Cohesion: 0.13
Nodes (16): FetchError, Net, a_public_name_that_resolves_into_private_space_is_refused(), fetch_image(), AnswerTooLarge, BadRedirect, NotAnImage, NotFetchable (+8 more)

### Community 132 - "Part Moves API"
Cohesion: 0.31
Nodes (10): MovePart, MoveRecord, duplicate(), history(), internal_error(), move_part(), no_such_folder(), no_such_part() (+2 more)

### Community 135 - "Scan"
Cohesion: 0.19
Nodes (9): Pause, AppState, router(), BRACKET_FIXTURE, queued(), scan(), scanning_enqueues_one_scan_directory_job_and_walks_nothing(), SEEDED_LIBRARY (+1 more)

### Community 136 - "Job Worker Tests"
Cohesion: 0.24
Nodes (10): BlockingHandler, CountingHandler, a_job_past_its_attempt_cap_is_abandoned_without_running_the_handler(), drain(), polling_discovers_work_enqueued_while_the_worker_sleeps(), seeded(), SEEDED_LIBRARY, shutdown_waits_for_a_job_in_flight_and_keeps_its_real_outcome() (+2 more)

### Community 142 - "Download (2)"
Cohesion: 0.12
Nodes (7): BundleEntry, Channel, Hashed, PlannedBundle, DownloadSource, stream_bundle(), stream_range()

### Community 146 - "Profile"
Cohesion: 0.39
Nodes (9): CurrentUser, ImportSettings, Profile, get(), import_settings(), MAX_NAME, refused(), set() (+1 more)

### Community 149 - "Thingiverse Client"
Cohesion: 0.21
Nodes (12): FileRef, Model, RemoteFile, bearer(), Printables, Url, Fetch, found() (+4 more)

### Community 15 - "DB Connect Error Handling"
Cohesion: 0.04
Nodes (47): PgDashboard, QueueCounts, Ceiling, FakeDbError, WithCode, saturate(), CHANGE_CHANNEL, listen_for_changes() (+39 more)

### Community 151 - "Dashboard Widget Types"
Cohesion: 0.14
Nodes (13): FacetKind, ResolveRequest, Widget, WidgetRequest, Format, Material, Tag, Facet (+5 more)

### Community 156 - ""
Cohesion: 0.27
Nodes (5): SetPartNumber, MAX_CHARS, refused(), set(), SEEDED_LIBRARY

### Community 161 - "Part (2)"
Cohesion: 0.18
Nodes (8): FileRoot, RevisionOrigin, Inbox, Library, Store, Agent, Ingest, Upload

### Community 168 - "Server Port Wire Types"
Cohesion: 0.18
Nodes (10): ChooseModelsFolder, HostFolders, ImportWorkers, MakeFolder, ModelsFolder, MovePort, ServerPort, SetImportWorkers (+2 more)

### Community 17 - "Repo"
Cohesion: 0.05
Nodes (41): MeasurementProvenance, BundleColumns, BundlePartRow, BundleRevisionRow, BundleSource, DetailColumns, Framing, GridRow (+33 more)

### Community 174 - "Setup Actions"
Cohesion: 0.18
Nodes (9): Action, AddMarketplace, AlreadyCorrect, EnablePlugin, InstallPlugin, MarketplaceMismatch, MaterializeSkills, UnknownMarketplace (+1 more)

### Community 176 - "Derivative Kinds"
Cohesion: 0.20
Nodes (4): DerivativeKind, .ALL, Export3mf, ExportStl

### Community 18 - "DB Errors And Blob Repos"
Cohesion: 0.04
Nodes (41): PgAccounts, UserRow, UserTuple, DbError, Access, FacetValue, GridFacets, LibraryRow (+33 more)

### Community 182 - "Bundle Reader"
Cohesion: 0.36
Nodes (3): Bundle, read_entry(), safe_name()

### Community 188 - "Job Outcomes"
Cohesion: 0.25
Nodes (8): Outcome, Described, Ingested, Migrated, Rendered, Revised, Scanned, Skipped

### Community 19 - "Custom Fields"
Cohesion: 0.06
Nodes (56): CustomField, CustomFieldChange, FieldFilter, FieldKind, NewCustomField, SetFieldValue, CustomFieldPatch, CustomFieldRow (+48 more)

### Community 193 - "Dashboard Results"
Cohesion: 0.33
Nodes (6): KeyResult, ResolveResponse, WidgetResult, Failed, Ok, TimedOut

### Community 194 - "Upload"
Cohesion: 0.40
Nodes (5): ChunkRefusal, append_chunk(), Io, TooLarge, WrongOffset

### Community 20 - "Part Repository Tests"
Cohesion: 0.12
Nodes (75): PgIngest, PgParts, a_cards_picture_is_the_parts_first_image_with_its_framing(), a_deleted_part_never_appears_in_the_grid(), a_derivative_naming_a_blob_that_does_not_exist_is_rejected(), a_derivative_of_a_different_kind_does_not_duplicate_the_grid_row(), a_derivative_stored_both_inline_and_by_hash_is_rejected(), a_derivative_stored_by_hash_against_a_real_blob_is_accepted() (+67 more)

### Community 202 - "Verify"
Cohesion: 0.33
Nodes (6): Check, Deploy, ExportAgentsMd, ExportBindings, Layers, Strings

### Community 210 - "Built Downloads"
Cohesion: 0.50
Nodes (3): Built, built_for(), unknown_variant()

### Community 23 - "Events"
Cohesion: 0.06
Nodes (40): Hub, Next, Tab, a_subscriber_that_fell_behind_is_asked_to_resync(), BACKLOG, events(), frame(), no_buffering() (+32 more)

### Community 24 - "Models Folder Host"
Cohesion: 0.08
Nodes (53): At, Chosen, Folder, Host, Picker, Which, a_folder_is_chosen_only_inside_the_root_and_never_the_root_itself(), a_new_folder_is_one_plain_name_and_never_over_anything() (+45 more)

### Community 26 - "Lib"
Cohesion: 0.08
Nodes (42): DerivativeStore, FileStat, HashingReader, LibraryReader, Placed, Roots, StorageError, StoredBlob (+34 more)

### Community 27 - "Auth And Sessions"
Cohesion: 0.07
Nodes (44): SessionUser, SetupRequest, SetupStatus, SignIn, a_setup_code_ignores_case_spaces_and_dashes(), a_token_survives_the_cookie_and_nothing_else_reads_as_one(), a_username_is_folded_and_a_strange_one_refused(), already_set_up() (+36 more)

### Community 3 - "Ingest Handler Tests"
Cohesion: 0.06
Nodes (125): JobRow, PartMeta, a_3mf_carrying_a_thumbnail_arrives_with_it_as_its_picture(), a_3mf_without_a_thumbnail_or_with_a_broken_one_ingests_with_no_picture(), a_bundle_import_keeps_each_parts_labels_parents_and_origins(), a_bundle_part_landing_on_another_parts_history_is_refused(), a_bundle_that_is_not_whole_queues_nothing(), a_changed_file_becomes_revision_two_beside_the_first() (+117 more)

### Community 31 - "Download And Blob Tests"
Cohesion: 0.13
Nodes (56): Compression, Seeded, Stored, a_3mf_stored_as_is_comes_back_byte_identical(), a_blob_with_no_recorded_compression_level_is_refused_by_name(), a_changed_file_of_the_same_size_never_arrives_whole(), a_compressed_source_comes_back_byte_identical(), a_deleted_or_unknown_parts_file_link_is_a_404_that_says_what_to_do() (+48 more)

### Community 33 - "3MF Reader"
Cohesion: 0.08
Nodes (57): Archive, Capped, Caps, ModelStream, Object, a_backslash_delimited_traversal_is_rejected(), a_build_items_transform_moves_the_geometry(), a_component_composes_its_transform_with_the_items() (+49 more)

### Community 36 - "Download"
Cohesion: 0.10
Nodes (40): BundleForm, BundlePlan, BundlePlanRequest, DownloadQuery, a_long_turkish_name_is_capped_in_bytes_without_splitting_a_character(), a_name_cannot_carry_a_path_a_quote_or_a_control_character(), a_turkish_name_survives_in_one_half_and_degrades_in_the_other(), ascii_fallback() (+32 more)

### Community 38 - "Job State Model"
Cohesion: 0.05
Nodes (39): BatchStatus, DerivePayload, DescribePagePayload, ImportBundlePayload, ImportLinkPayload, ImportPartPayload, IngestInboxPayload, JobFailure (+31 more)

### Community 39 - "Revision Repository"
Cohesion: 0.10
Nodes (25): StoredBlobRow, CurrentRevision, CurrentRow, HistoryColumns, PathRow, PgRevisions, RevisionRequest, RevisionRow (+17 more)

### Community 45 - "Parts Grid API"
Cohesion: 0.10
Nodes (29): FacetQuery, Facets, FacetValue, FieldFacet, GridRefusal, InstanceStorageQuery, InstanceStorageView, LibraryStorage (+21 more)

### Community 46 - "Commit Message Check"
Cohesion: 0.07
Nodes (45): Subject, Violation, a_body_run_into_the_subject_is_rejected(), a_body_separated_by_a_blank_line_passes(), a_breaking_change_marker_passes(), a_breaking_change_marker_with_a_scope_passes(), a_co_authored_by_trailer_is_rejected(), a_comma_separated_scope_passes() (+37 more)

### Community 47 - "Server Port And Events Wire"
Cohesion: 0.07
Nodes (17): Database, Health, Retired, NewSource, PartSource, Approximate, AppEvent, Approximate<T> (+9 more)

### Community 49 - "Job Queue Tests"
Cohesion: 0.15
Nodes (39): PgJobs, a_batch_id_from_another_library_does_not_resolve(), a_batch_is_unfinished_while_any_job_is_pending(), a_batch_with_no_jobs_has_no_status(), a_derive_job_naming_another_librarys_revision_does_not_leak_its_name(), a_failed_derive_job_reports_the_parts_name_not_a_missing_path(), a_failed_migration_is_not_retried_from_the_failure_list(), a_failed_upload_job_reports_its_source_path() (+31 more)

### Community 52 - "Bundle Archive Writer"
Cohesion: 0.08
Nodes (34): Manifest, ManifestLibrary, ManifestPart, ManifestRevision, ManifestSource, StoreZip, Written, a_bundle_opens_whole_and_hands_back_each_revisions_bytes() (+26 more)

### Community 53 - "Revisions And Detail API"
Cohesion: 0.09
Nodes (16): PackContents, PackEntry, PartDetail, PartRevision, Provenance, detail(), pack(), pair() (+8 more)

### Community 55 - "Site Import Settings"
Cohesion: 0.14
Nodes (23): CheckSiteKey, ImportLink, SetSiteKey, SiteCheck, SiteSetting, SiteSettings, SitesSwitch, KeyRow (+15 more)

### Community 56 - "Site Fetch Policy"
Cohesion: 0.10
Nodes (28): Ask, Policy, a_body_larger_than_the_cap_is_stopped_while_it_arrives(), a_header_is_dropped_on_a_redirect_to_another_host(), a_page_rather_than_an_image_says_so(), a_redirect_into_private_space_is_refused_and_a_relative_one_is_resolved(), a_redirect_into_the_metadata_endpoint_is_refused(), a_redirect_loop_stops_at_the_limit() (+20 more)

### Community 57 - "Dashboard Widget Resolve"
Cohesion: 0.14
Nodes (30): FilteredParts, QueueSummary, WidgetRefusal, WidgetValue, AT_ONCE, capped(), exists(), failed() (+22 more)

### Community 58 - "Bundle"
Cohesion: 0.11
Nodes (19): Statements, a_bundle_holds_every_revision_byte_identical_with_a_manifest_that_names_them(), a_bundle_that_cannot_be_made_whole_is_refused_before_a_byte_is_sent(), a_deleted_part_or_one_of_another_library_is_not_bundled(), a_file_that_no_longer_matches_its_hash_ends_the_bundle_short(), export(), filed(), FLANGE (+11 more)

### Community 59 - "Deploy Check"
Cohesion: 0.08
Nodes (36): ServiceBlock, Violation, a_column_zero_comment_banner_does_not_hide_the_services_below_it(), a_compose_file_this_parser_cannot_read_is_reported_not_passed(), a_named_volume_the_image_does_not_create_for_lapidary_is_refused(), check_open_path_boundary(), check_volume_ownership(), every_named_volume_in_the_real_deploy_files_is_created_for_lapidary() (+28 more)

### Community 60 - "Tags"
Cohesion: 0.13
Nodes (24): RelatedQuery, RelatedTags, SetMaterials, SetTags, TagCount, TagIndex, Words, PgTags (+16 more)

### Community 61 - "Upload API Tests"
Cohesion: 0.17
Nodes (22): Server, a_chunk_at_the_wrong_offset_is_refused_and_says_where_to_resume(), a_chunk_past_the_limit_is_refused_in_words_rather_than_by_the_framework(), a_drop_with_no_mesh_in_it_is_refused_before_a_byte_is_transferred(), a_drop_with_one_b_rep_file_among_meshes_still_takes_the_meshes(), a_hash_that_is_not_a_hash_never_reaches_the_filesystem(), a_path_that_escapes_is_refused_before_anything_is_written(), a_probe_holds_a_path_only_with_the_bytes_its_part_has() (+14 more)

### Community 62 - "Archive Unpacking"
Cohesion: 0.11
Nodes (30): Budget, Capped, Limits, Take, Unpacked, InboxWriter, a_7z_unpacks_like_a_zip(), a_folder_already_there_is_never_written_over() (+22 more)

### Community 63 - "Format Negotiation Targets"
Cohesion: 0.09
Nodes (23): Format, Handover, Target, TargetsError, Tool, a_mesh_format_lapidary_does_not_write_is_refused_as_one(), a_slicer_is_handed_a_cad_part_as_the_export_it_reads_first(), a_target_that_needs_b_rep_is_never_handed_a_mesh() (+15 more)

### Community 64 - "Layering Check"
Cohesion: 0.11
Nodes (34): Graph, Layer, Violation, accepts_a_legal_graph(), accepts_all_current_members_as_publishable_false(), allows_a_different_l3_to_l2_edge(), allows_bins_to_depend_on_everything(), allows_ingest_depending_on_cad_and_storage() (+26 more)

### Community 65 - "Chunked Upload API"
Cohesion: 0.18
Nodes (24): ChunkAccepted, ChunkQuery, ImportRequest, Placements, UploadFile, UploadManifest, UploadPlan, bad_request() (+16 more)

### Community 66 - "Sign-In Wall API"
Cohesion: 0.12
Nodes (17): WallPicture, WallSwitch, PgSettings, PgWall, WallBytes, WallPicture, NO_STORE, part() (+9 more)

### Community 71 - " (4)"
Cohesion: 0.09
Nodes (13): ApiError, Role, Answer, UnknownRole, guarded(), Api, Worker, router() (+5 more)

### Community 72 - "STL Reader"
Cohesion: 0.12
Nodes (33): CadError, Mesh, ArchiveRefused, ExportFailed, MalformedMesh, UnsupportedFormat, a_binary_stl_beginning_with_solid_is_not_mistaken_for_ascii(), a_binary_stl_with_a_non_finite_coordinate_is_rejected() (+25 more)

### Community 73 - "Link Import Ingest"
Cohesion: 0.12
Nodes (17): Page, Pages, HandlerError, source_format(), classify(), is_cad(), MAX_DESCRIPTION, MAX_PICTURES (+9 more)

### Community 74 - "Ingest Worker Handler"
Cohesion: 0.15
Nodes (8): Body, FileAt, WorkerHandler, a_reader_that_panics_fails_the_job_rather_than_retrying_it(), Mesh, Pack, refuse_escaping(), stopped()

### Community 75 - "Model Site Clients"
Cohesion: 0.14
Nodes (26): SiteError, Sites, BadKey, Cloudflare, MakerWorld, NoKey, NotAModelPage, NotFound (+18 more)

### Community 8 - "Folders And Moves"
Cohesion: 0.06
Nodes (74): FolderRow, PgFolders, a_category_from_another_library_is_not_kept(), a_filter_needs_a_name_and_something_to_keep(), a_filter_whose_category_is_deleted_is_marked_in_the_list(), a_saved_filter_is_listed_and_then_removed(), a_saved_filter_is_renamed_and_a_taken_name_is_refused(), a_saved_filter_moves_up_and_down_its_list() (+66 more)

### Community 80 - "Added Sources API"
Cohesion: 0.16
Nodes (21): BrowseEntry, BrowseListing, BrowseQuery, LibrarySource, Listed, NewSourceRequest, add_source(), add_source_picture() (+13 more)

### Community 81 - "People Admin API"
Cohesion: 0.20
Nodes (20): AppState, NewPassword, NewPerson, PasswordChange, Person, Shares, hash_password(), password_ok() (+12 more)

### Community 85 - "Live Port Listeners"
Cohesion: 0.15
Nodes (20): First, Move, Ports, Serving, absolute(), main(), a_busy_port_is_skipped_and_a_move_serves_the_new_port_beside_the_old(), a_port_the_operator_fixed_is_taken_as_it_is_and_said_so() (+12 more)

### Community 86 - "Slugs"
Cohesion: 0.11
Nodes (29): CoreError, BlobHashHex, BlobHashLength, IdParse, MalformedJobPayload, PathEscapes, ProvenanceUnknown, UnknownJobKind (+21 more)

### Community 87 - "Bare Strings Check"
Cohesion: 0.13
Nodes (25): Exemption, Scan, Violation, a_byte_string_is_checked_the_same_way(), a_comment_containing_a_space_run_is_never_flagged(), a_correct_continuation_collapses_to_clean_prose_and_is_not_flagged(), a_mangled_continuation_is_flagged(), a_raw_string_is_checked_but_cannot_hide_a_mangled_continuation() (+17 more)

### Community 88 - "Derive And Export API"
Cohesion: 0.17
Nodes (13): ExportReady, LibrarySummary, NewLibrary, accept(), build(), create_library(), internal_error(), list_libraries() (+5 more)

### Community 89 - "Job Worker Policy"
Cohesion: 0.12
Nodes (20): JobsError, Next, WorkerConfig, LeaseExpired, QueueUnavailable, a_permanent_failure_is_terminal_on_the_first_attempt(), a_success_carries_its_outcome_through(), a_transient_failure_backoff_clamps_to_the_last_table_entry() (+12 more)

### Community 92 - "Verify Gate Steps"
Cohesion: 0.14
Nodes (27): Step, Tier, a_lockfile_change_brings_deny_back(), a_member_manifest_change_brings_deny_back(), a_regenerated_binding_counts_as_a_web_change(), a_rust_only_change_skips_deny_and_the_web_suite(), a_web_change_brings_the_web_suite_back(), an_undeterminable_diff_runs_every_gate() (+19 more)

### Community 93 - "Ingest Error Classification"
Cohesion: 0.09
Nodes (12): ViolatedConstraint, a_meshs_parse_cost_follows_its_format_and_never_exceeds_the_budget(), classify_cad(), classify_write(), every_parser_verdict_is_permanent_rather_than_retried(), only_a_lost_race_for_the_same_path_is_a_skip_rather_than_an_error(), PARSE_BUDGET, PARSE_BUDGET_MIB (+4 more)

### Community 94 - "Site Answers"
Cohesion: 0.11
Nodes (20): Answer, Site, a_pasted_url_names_its_site_and_model(), a_site_that_needs_a_key_says_so_before_asking(), FILE_BUDGET, identify(), JSON_BUDGET, JSON_BYTES (+12 more)

### Community 97 - "Worker Settings Knobs"
Cohesion: 0.21
Nodes (14): Knob, Workers, a_saved_number_is_the_next_start_and_only_an_admin_changes_it(), describe(), first(), person(), put(), refused() (+6 more)

### Community 102 - "OCCT And Materials Plans"
Cohesion: 0.11
Nodes (21): part_materials, Custom fields (feat/custom-fields), Centre of mass in revision.mass_props_json, Counts per choice for custom fields, Number ranges for custom fields (fieldMin/fieldMax), material_density per library, Editable part materials (materials_typed flag), Explode view (+13 more)

### Community 110 - "Blob Reaper Tests"
Cohesion: 0.29
Nodes (19): a_blob_inside_its_thirty_days_is_not_touched(), a_blob_past_its_cutoff_loses_its_row_and_its_bytes(), a_blob_something_points_at_again_is_un_quarantined_rather_than_removed(), a_deleted_parts_file_in_the_owners_folders_is_beyond_every_sweep(), a_deleted_parts_model_file_survives_every_sweep_and_only_its_export_leaves(), a_live_parts_bytes_survive_a_counter_that_says_nothing_points_at_them(), bytes_exist(), hash_of() (+11 more)

### Community 112 - "Jobs API Tests"
Cohesion: 0.26
Nodes (17): a_batch_belonging_to_another_library_is_not_found(), a_batch_id_that_was_never_issued_is_not_found(), a_batch_in_another_library_streams_nothing(), a_batch_that_does_not_exist_ends_the_stream_rather_than_hanging(), a_batch_that_queued_nothing_has_no_status_resource(), a_finished_batch_streams_its_status_once_and_then_ends(), a_running_batch_reports_its_counts(), blob_root() (+9 more)

### Community 115 - "Part Lifecycle Tests"
Cohesion: 0.28
Nodes (16): a_second_delete_is_a_404_and_restore_and_purge_are_gone(), blob_state(), call(), call_with(), deleting_a_part_moves_its_model_file_into_removed(), deleting_a_part_never_touches_its_model_file(), deleting_a_part_takes_it_off_every_read_path_and_leaves_no_row(), deleting_one_of_two_parts_over_the_same_blob_leaves_the_other_whole() (+8 more)

### Community 116 - "OBJ Reader"
Cohesion: 0.16
Nodes (18): a_face_with_two_vertices_is_an_error_not_a_skipped_line(), a_file_with_no_faces_fails_with_an_actionable_message(), a_non_finite_coordinate_is_rejected(), A_QUAD, a_quad_face_is_triangulated_into_two_triangles(), a_triangle_face_parses(), a_zero_index_is_rejected_rather_than_wrapping(), an_out_of_range_index_names_how_many_vertices_exist() (+10 more)

### Community 117 - "Compose Environment"
Cohesion: 0.09
Nodes (22): environment, DATABASE_URL, LAPIDARY_BLOB_ROOT, LAPIDARY_COOKIE_SECURE, LAPIDARY_EXAMPLE_DIR, LAPIDARY_GID, LAPIDARY_HOST_BROWSE_ROOT, LAPIDARY_HOST_DIR (+14 more)

### Community 119 - "Export API Tests"
Cohesion: 0.28
Nodes (13): a_batch_is_enqueued_under_the_parts_own_library_and_no_other(), an_export_not_built_yet_is_queued_and_one_that_exists_answers_with_its_hash(), blob_root(), get_batch(), library(), measurements(), other_library(), post_export() (+5 more)

### Community 122 - "Library Schema"
Cohesion: 0.12
Nodes (13): library, library_name_unique, library_slug_unique, saved_filter, custom_field, part_custom_gin, material_density, library_source (+5 more)

### Community 125 - "Parallel Lane Tooling"
Cohesion: 0.15
Nodes (10): a_key_that_is_not_a_variable_name_is_refused(), a_lane_file_reads_as_its_variables_in_order(), a_line_that_is_not_an_assignment_is_refused_by_number(), a_value_may_hold_an_equals_sign(), heavy_lock(), LANE_ENV, LANE_VAR, lock_path() (+2 more)

### Community 127 - "Sources API Tests"
Cohesion: 0.35
Nodes (12): a_form_of_empty_boxes_records_nothing(), a_part_can_carry_more_than_one_source(), a_price_without_a_currency_is_refused_with_a_sentence(), a_source_is_recorded_and_read_back_whole(), a_source_with_no_url_is_still_a_source(), list(), post(), seed_part() (+4 more)

### Community 133 - "Detail API Tests"
Cohesion: 0.31
Nodes (13): a_deleted_part_and_a_part_that_never_existed_answer_alike(), a_figure_with_no_recorded_provenance_is_dropped_rather_than_guessed(), a_part_page_names_the_file_on_disk_and_the_directory_holding_it(), a_part_page_shows_every_figure_with_the_provenance_it_was_recorded_with(), a_part_whose_bytes_are_content_addressed_names_no_directory(), a_provenance_this_build_does_not_know_is_refused_rather_than_defaulted(), an_analytic_figure_is_not_labelled_approximate(), an_open_mesh_reports_no_volume_rather_than_a_meaningless_one() (+5 more)

### Community 134 - "Fields API Tests"
Cohesion: 0.35
Nodes (12): a_choice_takes_only_its_options_and_narrows_the_grid_its_facets_and_a_saved_filter(), a_field_not_offered_as_a_filter_filters_nothing(), a_key_and_its_options_are_checked_before_anything_is_written(), a_number_field_filters_by_a_range_and_refuses_one_it_cannot_hold(), a_number_field_refuses_words_and_keeps_numbers(), a_removed_field_keeps_its_values_and_takes_no_new_ones(), custom(), define() (+4 more)

### Community 137 - "Model Site Tests"
Cohesion: 0.24
Nodes (13): a_cloudflare_challenge_is_named_as_one_and_never_as_a_bad_key(), a_myminifactory_api_key_reads_the_object_but_cannot_download(), a_myminifactory_object_downloads_only_with_an_account_token(), a_printables_model_reads_whole_and_its_free_file_downloads_with_no_key(), a_thingiverse_thing_needs_its_token_and_reads_whole_with_it(), bearer(), keyed(), mmf_key() (+5 more)

### Community 139 - "Libraries API Tests"
Cohesion: 0.32
Nodes (11): a_created_library_joins_the_seeded_one_rather_than_replacing_it(), a_library_needs_a_name(), a_name_another_library_already_has_is_refused(), an_old_client_sending_a_mode_still_makes_a_library(), create(), list(), send(), state() (+3 more)

### Community 140 - "Mesh Measurement"
Cohesion: 0.25
Nodes (15): a_closed_cube_has_its_centre_of_mass_at_its_middle_whichever_way_it_is_wound(), a_closed_cube_measures_its_bbox_and_volume(), a_cube_whose_shared_corners_differ_in_the_last_float_bit_is_still_closed(), an_open_mesh_reports_no_volume(), cross(), d(), dot(), is_closed() (+7 more)

### Community 143 - "Lib (2)"
Cohesion: 0.21
Nodes (14): a_3mf_file_is_parsed_by_the_3mf_parser(), a_file_that_does_not_parse_is_an_error(), a_format_with_no_parser_is_an_error_rather_than_a_panic(), a_mesh_with_no_extent_still_yields_its_measurements(), a_real_stl_yields_its_measurements(), an_obj_file_is_parsed_by_the_obj_parser(), BRACKET, each_parser_reports_its_own_version() (+6 more)

### Community 144 - "Part Search Indexes"
Cohesion: 0.17
Nodes (11): part, part_library_id_desc, part_name_trgm, part_number_trgm, part_search_gin, part_source_path_trgm, part_tags, part_longest_side_order_idx (+3 more)

### Community 147 - "Peer Sharing Schema"
Cohesion: 0.17
Nodes (10): peer, peer_identity, peer_share, peer_share_part, part_provenance, pull, pull_unfinished, pull_unfinished (+2 more)

### Community 148 - "Handler"
Cohesion: 0.21
Nodes (5): WorkerHandler, a_query_failure_is_still_transient(), classify_db(), reap(), refuse_b_rep()

### Community 152 - "Core Parts Schema"
Cohesion: 0.24
Nodes (11): blob, derivative, derivative_revision_kind, file, file_blake3, file_revision_id, revision, revision_part_id (+3 more)

### Community 154 - "Containers Workflow"
Cohesion: 0.14
Nodes (12): runs-on, steps, jobs, build, name, on, push, workflow_dispatch (+4 more)

### Community 155 - "Blob By Hash API"
Cohesion: 0.29
Nodes (7): by_hash(), content_type(), each_stored_kind_is_named_for_what_it_is(), IMMUTABLE, internal_error(), not_found(), rebuild()

### Community 157 - "UI Strings And People"
Cohesion: 0.15
Nodes (12): dependencies, animejs@4.5.0, hash-wasm@^4.12.0, motion@13.5.1, react@19.2.8, react-dom@19.2.8, @tanstack/react-query@5.102.8, @tanstack/react-router@1.170.32 (+4 more)

### Community 159 - "Added Sources Tests"
Cohesion: 0.36
Nodes (7): a_path_is_checked_and_stored_as_one_spelling(), adding_records_a_file_or_folder_and_removing_one_leaves_its_files(), LIBRARY, models(), send(), state(), the_browser_lists_folders_then_models_and_never_removed()

### Community 160 - " (2)"
Cohesion: 0.36
Nodes (7): a_bundle_name_with_a_folder_in_it_is_refused(), a_bundle_this_library_never_uploaded_is_not_imported_by_its_hash(), an_uploaded_bundle_is_stored_and_queued_as_one_import_job_named_for_its_file(), import(), jobs(), SEEDED_LIBRARY, staged()

### Community 162 - "Import"
Cohesion: 0.41
Nodes (3): permanent(), transient(), WorkerHandler

### Community 166 - "TypeScript Config"
Cohesion: 0.17
Nodes (12): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noUncheckedIndexedAccess, skipLibCheck (+4 more)

### Community 169 - " (5)"
Cohesion: 0.45
Nodes (7): a_pasted_link_queues_one_import_or_is_refused_before_anything_is_queued(), a_saved_key_is_listed_by_its_last_four_characters_and_never_returned(), checking_a_site_with_no_key_says_to_add_one(), importing_is_switched_off_and_on_from_settings(), json_of(), LIBRARY, send()

### Community 170 - "Render Cache Tests"
Cohesion: 0.45
Nodes (7): blob(), export(), kinds(), only_old_exports_are_cache_and_an_unrebuildable_rung_is_left_alone(), part(), SEEDED_LIBRARY, stale_rung()

### Community 175 - "Port Move Handlers"
Cohesion: 0.29
Nodes (3): move_to(), refused(), status()

### Community 177 - "Example Seed Tests"
Cohesion: 0.51
Nodes (7): seed_examples(), a_first_run_lands_the_bundled_parts_with_real_measurements(), a_library_with_history_but_no_parts_is_not_seeded(), a_missing_examples_directory_is_not_a_failure(), a_second_start_seeds_nothing(), deleting_every_seeded_part_does_not_bring_them_back(), examples()

### Community 178 - "Compose App Service"
Cohesion: 0.20
Nodes (10): build, depends_on, network_mode, restart, volumes, context, dockerfile, condition (+2 more)

### Community 179 - "Crate Manifests"
Cohesion: 0.58
Nodes (10): lapidary-api, lapidary-cad, lapidary-core, lapidary-db, lapidary-ingest, lapidary-jobs, lapidary-server, lapidary-sites (+2 more)

### Community 180 - "Accounts And Sharing Schema"
Cohesion: 0.31
Nodes (7): app_user, instance_setting, session, session_user_id_idx, part_share, part_share_user_id_idx, part_shared_with_everyone_idx

### Community 181 - "Schema Tests"
Cohesion: 0.39
Nodes (7): a_blob_cannot_be_orphaned_by_deleting_it_out_from_under_a_file(), a_default_library_is_seeded(), each_search_predicate_can_be_served_by_its_index(), every_expected_table_exists(), no_table_holds_a_type_pg_upgrade_refuses(), search_has_the_three_indexes_it_needs_and_the_right_operator_class(), the_search_column_is_stored_not_virtual()

### Community 183 - "Compose DB Service"
Cohesion: 0.22
Nodes (9): environment, image, ports, volumes, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, services (+1 more)

### Community 187 - "Dashboard"
Cohesion: 0.43
Nodes (3): bad_body(), refused(), resolve()

### Community 195 - "Migration 0009 Folders"
Cohesion: 0.47
Nodes (5): _dirs, folder, _map, part_move, part_move_part_id

### Community 196 - "Images And Sources Migration"
Cohesion: 0.53
Nodes (5): part_image, part_image_blake3_idx, part_image_part_id_position_idx, part_source, part_source_part_id_idx

### Community 197 - "Folders Migration"
Cohesion: 0.47
Nodes (4): share, share_one_live_per_folder, share_member, share_member_live

### Community 198 - "Compose Resource Limits"
Cohesion: 0.33
Nodes (6): deploy, deploy, resources, cpus, memory, limits

### Community 200 - "Web Scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, preview, test, typecheck

### Community 204 - "Peer Introductions Schema"
Cohesion: 0.50
Nodes (3): peer_share_member, peer_share_member_device, peer_share_member_fresh

### Community 205 - "Compose Healthcheck"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 207 - "E2E.Override"
Cohesion: 0.40
Nodes (4): environment, LAPIDARY_PORT, services, app

### Community 211 - "Jobs And Change Events Schema"
Cohesion: 0.83
Nodes (3): job_finished, lapidary_changed(), part_changed

### Community 22 - "Accounts"
Cohesion: 0.04
Nodes (70): gone_blob, gone_folder, gone_part, app_user with argon2id passwords (0063), require_user guard via route_layer, lapidary-server reset-password, same_origin refusal of cross-site non-GET requests, session.gate and watchSession (web) (+62 more)

### Community 32 - "Parts API Tests"
Cohesion: 0.12
Nodes (54): a_card_carries_the_model_directory_or_null_while_it_has_none(), a_corrupt_rows_own_error_text_reaches_the_client_verbatim(), a_database_failure_returns_a_generic_scrubbed_message(), a_folder_id_that_is_not_an_id_is_a_400_that_says_what_one_is(), a_host_root_is_reported_only_when_the_deployment_gave_an_absolute_one(), a_malformed_query_string_gets_an_actionable_json_body(), a_part_in_another_library_never_appears(), a_part_number_for_no_part_or_past_the_limit_is_refused() (+46 more)

### Community 35 - "Feature List Doc"
Cohesion: 0.06
Nodes (39): Sharing removed (S3, migration 0056), Bambu Studio and Orca 3MF p:path components (F1), Board and Guide: two UIs on the same data, Build graph schema (process_type, build_graph, build_node, build_edge, build_run), Build graph (blueprint board) spec, Batched /api/dashboard/resolve endpoint, Explode view, Similarity search by a 35-float shape profile (+31 more)

### Community 43 - "CI Workflow"
Cohesion: 0.05
Nodes (48): runs-on, steps, runs-on, steps, concurrency, cancel-in-progress, group, run (+40 more)

### Community 50 - "A41"
Cohesion: 0.08
Nodes (36): die(), logs(), say(), install.sh script, LAPIDARY_CPUS container CPU limit setting, followRestart/followPort take a path and poll every 50 ms, Import-links switch in Settings (PUT /api/settings/sites, forcedOff), rustls-webpki 0.103.16 for RUSTSEC-2026-0382 (+28 more)

### Community 51 - "Blob Route Tests"
Cohesion: 0.13
Nodes (31): a_blob_on_disk_that_no_derivative_references_is_not_found(), a_blob_that_is_not_served_is_not_recorded_as_read(), a_head_request_warms_last_accessed_at_the_way_a_get_does(), a_missing_export_is_queued_for_rebuilding_and_says_so(), a_missing_rung_is_not_promised_a_rebuild_and_queues_nothing(), a_referenced_blob_is_served_with_immutable_caching_and_an_etag(), an_earlier_revisions_export_is_still_served_once_a_newer_one_is_current(), an_unknown_hash_is_not_found_with_the_same_body() (+23 more)

### Community 54 - "E2E Stack Script"
Cohesion: 0.16
Nodes (41): ask_owner(), assert_project(), build_ingest_tree(), check_worker_sees_ingest(), chown_store(), cmd_build(), cmd_down(), cmd_drive() (+33 more)

### Community 7 - "Pivot And Protocol Goals"
Cohesion: 0.03
Nodes (74): code_of(), docker_touched(), no(), ok(), run_stack(), check.sh script, Headless Chrome floors its window at 500 CSS px, scripts/claim-goal.sh (the claim is creating the branch) (+66 more)

### Community 70 - "Xtask Entry Point"
Cohesion: 0.13
Nodes (32): a_test_matching_only_by_its_module_name_is_not_counted_as_a_binding(), changed_paths(), check_commit_msg(), check_deploy(), check_generated(), check_layers(), check_strings(), claude_marketplaces() (+24 more)

### Community 76 - "Web Dependencies"
Cohesion: 0.08
Nodes (32): devDependencies, jsdom@27.0.0, tailwindcss@4.3.3, @tailwindcss/vite@4.3.3, @tanstack/router-plugin@1.168.35, @testing-library/dom@10.4.1, @testing-library/react@16.3.0, @types/react@19.2.2 (+24 more)

### Community 78 - "Job Repository"
Cohesion: 0.11
Nodes (4): FAILED_SAMPLE, JOB_CHANNEL, log_if_stale(), to_timestamp()

### Community 79 - " (6)"
Cohesion: 0.12
Nodes (14): a_density_is_replaced_by_setting_it_again_and_gone_once_removed(), a_density_out_of_bounds_or_not_a_number_is_refused_in_words(), a_material_named_as_a_cad_file_names_one_takes_a_density(), densities(), SEEDED_LIBRARY, send(), a_display_name_is_kept_trimmed_cleared_by_a_blank_and_refused_when_too_long(), send() (+6 more)

### Community 9 - "Phase 6"
Cohesion: 0.04
Nodes (83): part_link, part_link_other, free_gb(), claim-goal.sh script, usage(), release-goal.sh script, usage(), claim-goal.sh / release-goal.sh (+75 more)

### Community 90 - "Migration Tests"
Cohesion: 0.14
Nodes (26): a_done_job_that_claims_it_rendered_something_is_accepted(), a_job_claiming_an_unknown_outcome_is_still_refused(), a_job_that_claims_done_without_an_outcome_is_refused(), a_job_that_claims_failed_without_a_reason_is_refused(), a_pending_job_that_carries_its_last_error_is_accepted(), a_pending_job_that_claims_an_outcome_is_refused(), a_pending_job_that_claims_it_rendered_something_is_refused(), blob_state() (+18 more)

### Community 96 - "Static Web Serving"
Cohesion: 0.15
Nodes (12): a_hashed_asset_is_kept_for_a_year_and_a_top_level_file_is_not(), a_missing_asset_is_a_404_not_the_front_page(), app(), dist(), get_path(), IMMUTABLE, json_is_gzipped_and_a_model_file_is_not(), REVALIDATE (+4 more)

### Community 98 - "Isolation Tests"
Cohesion: 0.15
Nodes (15): ensure_session(), signed_in(), TOKEN, USER, USERNAME, an_id_written_any_other_way_is_refused_not_let_through(), another_persons_library_part_file_and_pictures_are_not_there(), as_mira() (+7 more)

### Community 99 - "Revisions"
Cohesion: 0.22
Nodes (17): a_deleted_part_and_one_that_never_existed_have_no_history(), a_parts_history_lists_every_revision_newest_first_with_its_provenance(), an_old_revision_no_longer_on_disk_answers_gone(), blob_row(), each_revision_keeps_its_own_centre_of_mass_and_an_older_one_may_have_none(), flange(), library(), mass_is_volume_times_the_density_of_the_parts_one_material() (+9 more)

### Community 103 - "Overlay Diff And Bundles"
Cohesion: 0.14
Nodes (19): Capped section cut (feat/section-cap), Bundle export (streamed STORE ZIP), Bundle import (ImportBundle job), lapidary:// and launching a tool (feat/lapidary-url), Overlay diff (feat/overlay-diff), Storage view and render cache (feat/storage-view), Stencil-buffer section cap (0xc4665a, closed meshes only), Bundle export routes (plan + form post) (+11 more)

### Community 104 - "Jobs And Foundation Specs"
Cohesion: 0.11
Nodes (14): web / api / worker / db Compose Topology, lapidary-api (L3), lapidary-db (L1), lapidary-jobs (L2), bin/lapidary-server, sqlx::migrate! Embedded Migrator, BatchStatus, JobHandler trait (+6 more)

### Community 118 - "Access And Sharing Goals"
Cohesion: 0.16
Nodes (19): Lattice component (Lattice.tsx, lib/lattice.ts), Round brilliant faceted wireframe, Still brilliant placeholder, Wall empty frames, GET /api/wall (signed out, up to 48 pictures, no-store), GET /api/wall/{hash}, Sign-in library wall, part.on_wall per-part switch (migration 0069) (+11 more)

### Community 129 - "Foundation Layering Spec"
Cohesion: 0.13
Nodes (14): Per-Library Page Size and Card Density, Approximate<T>, lapidary-core (L0), PartSummary, Vite + React + TanStack SPA, ts-rs Binding Export Pipeline, cargo xtask check-layers, derivative table (+6 more)

### Community 13 - "Data"
Cohesion: 0.04
Nodes (57): lapidary-index Crate (tsvector + Trigram Search), Batched access tracking (lapidary_db::Touches), Archive security: zip-bomb caps and path traversal, Content-addressed blobs/ store (BLAKE3, two-level hex sharding), blob table (ref_count, quarantined_at, last_accessed_at), Client-side BLAKE3 and upload probe, Custom fields: text, number, choice under one GIN index, derivative table (+49 more)

### Community 130 - "Storage Lifecycle Specs"
Cohesion: 0.15
Nodes (9): Blob CAS (BLAKE3, two-level hex sharding, ref_count), blob table, metadata.json — A Self-Describing Store, The 30-Day Reaper Sweep, POST /api/parts/{id}/restore, DELETE /api/parts/{id} — Soft Delete, Migration 0014 — quarantined_file, quarantined_file table (+1 more)

### Community 138 - "2026 09 02 Phase 1 Slice 1 Ingest Design"
Cohesion: 0.13
Nodes (8): More Than One Library, LibraryMode (Hobby | Controlled), DerivativeStore, library table, GET /api/blob/{blake3}, library.auto_thumbnail, blob.last_accessed_at, PartSummary.tessellation_l0

### Community 14 - "Roadmap"
Cohesion: 0.04
Nodes (93): Dashboard widget registry keyed off the Rust union, Snap To Analytic B-Rep Entities, Ask Me First And Taking It Back, Batched Access Tracking (Touches Flush), Blob CAS (BLAKE3, 2-Level Sharding, ref_count), Bundle Export And Import With manifest.json, check-deploy Rules (xtask), Check-Out Locks (Pessimistic) (+85 more)

### Community 145 - "Mesh Kernel Plans"
Cohesion: 0.12
Nodes (14): MeshMeasurements, MeshKernel, CPU Thumbnail Rasterizer, Vertex Clustering, derivative_storage_is_exclusive, KernelOutput, LOD Ladder, parse_obj (+6 more)

### Community 150 - "Browser Slice Specs"
Cohesion: 0.22
Nodes (9): lapidary-storage (L1), SourceStore, Compression::{Zstd, AsIs} Source Policy, check_open_path_boundary Grep Gate, RFC 5987 Content-Disposition Filename, GET /api/revisions/{id}/download?variant=original, SourceReader, SourceRelocator (+1 more)

### Community 153 - "File Roots And Downloads"
Cohesion: 0.16
Nodes (10): library_source table (file|folder, page_url), GET /api/storage/browse and POST /api/library/sources, GET /api/parts/{id}/file, serve_original (shared download path), Download pre-flight on size and mtime (409), file.root (library|inbox|store), on_disk, mtime_ns (0062), LibraryReader (read-only handle), lapidary_core::path_escapes root check (+2 more)

### Community 163 - "Likeness And Delete Goals"
Cohesion: 0.18
Nodes (8): part_share and part.shared_with_everyone, visible_to! predicate macro, Fold (POST /api/parts/{id}/fold, folded_into), PgLikeness (shapes, parts, identical, links, folds; set_link, unlink, fold), two_libraries_never_see_each_other, web/src/lib/likeness.ts (five routes, newestFirst, justAdded), ConfirmDelete dialog ('The file itself stays where it is on disk'), PgParts::delete and repo::delete_parts (child-first)

### Community 164 - "Local Product Spec"
Cohesion: 0.24
Nodes (12): Watched-folder ingest through the agent (lapidary watch), Saved filters finished: rename, reorder, deleted category, Turkish search (feat/turkish-search), Capital I folding under en_US.utf8 (recorded, not fixed), folderGone flag and the grid's deleted-category notice, Model formats moved to lapidary-core, Watch poll ceiling (12-13 ms warm over 2,778 files), Saved filter rename and position ordering (+4 more)

### Community 171 - "Storage Lifecycle Handoff"
Cohesion: 0.29
Nodes (7): Slice 7 mutations M7-1..M7-5, Hourly reaper (30-day quarantine), LibraryStorage.removed_bytes, Restore: POST /api/parts/{id}/restore, Remove: DELETE /api/parts/{id} sets deleted_at, Phantom blob bytes fix (PurgeReport/ReapReport, 12,976 B), Phase 1 Slice 7 Handoff (storage lifecycle)

### Community 172 - "Folder Schema Spec"
Cohesion: 0.25
Nodes (6): repath_category Job (proposed, later refused), LibraryStorage Totals Panel, file.storage_path, migrate_storage Job, Model Directory Naming and Slug Rules, LibraryStorage.removed_bytes

### Community 184 - "G2"
Cohesion: 0.22
Nodes (7): Backlog - recorded, not scheduled, Permanently-failing file re-attempted by every scan, JobPayload::ProfileShape and Outcome::Profiled, lapidary_cad::read_triangles (GLB decoder promoted), lapidary_cad::profile (35 floats: D2 histogram, axis ratios, ln area), PgShapes::stale_revisions / enqueue_stale_shapes, PgRevisions::centreless_revisions / enqueue_centreless_revisions

### Community 189 - "Dashboard Resolve Goals"
Cohesion: 0.25
Nodes (7): grid_rows helper shared by page, recent and savedFilter, PgDashboard::queue (one count(*) FILTER pass), POST /api/dashboard/resolve, Widget registry (mapped type over Widget kind), DbError::gave_up (SQLSTATE 57014, 55P03), error::log_db_error (warn when server stopped it), WidgetRefusal: server-cancelled read is timedOut, not failed

### Community 191 - "Event Stream Goals"
Cohesion: 0.33
Nodes (5): GET /api/events (events::router), events Hub (PgListener, 250 ms window, broadcast), PgListener permanently holds one of the pool's 8 connections, useAppEvents (one reference-counted EventSource per tab), ReviewOffer (finished-batch line, counts parts not groups)

### Community 192 - "Query Ceilings Goals"
Cohesion: 0.29
Nodes (4): JoinSet with a Semaphore of 4, per-key timeout after permit, Pulls per sharer (concurrent, queued_behind per sharer), Ceiling: INTERACTIVE 5 s/2 s, BACKGROUND 10 min/2 min, ceiling_of(role) in bin/lapidary-server

### Community 199 - "Likeness UI Goals"
Cohesion: 0.33
Nodes (4): /duplicates review queue, Likeness.tsx (Likeness, Clusters, ReviewOffer, fold dialog), folders_in_common never counts the owner of a held folder, impeccable-finish-reviewer pass over sharing captures

### Community 206 - "Likeness Thresholds"
Cohesion: 0.40
Nodes (4): NEAR_DUPLICATE_DISTANCE = 0.04 (kept), likeness::clusters and alike (pure ranking and clustering), Part link decisions: variant, distinct (PUT/DELETE links), Plus/minus 2% size band

### Community 37 - "Architecture (2)"
Cohesion: 0.05
Nodes (30): DCO, No CLA, lapidary_core::cad_refusal (STEP/IGES Refusal), Crate Graph (Modular Monolith, L0-L3), One Codebase, Two Artifacts, FORBIDDEN_PAIRS And check_publish (xtask/src/layers.rs), InboxWriter (Only Source-File Writer, upload.rs), lapidary-api Crate (L3 Router Library), lapidary-build Crate (Build Graph, Guide Linearization) (+22 more)

### Community 40 - "Ingest Correctness Goals A33-A40"
Cohesion: 0.07
Nodes (44): 20k-part check stack (owner's corpus plus hard-linked copies), GET /api/parts/{id}/images/{imageId}, Mesh read and hash in spawn_blocking, Big set benchmark (73 large meshes, 7.7 GB), Closed-ness from one sorted u64 per edge, Process-wide parse budget (PARSE_BUDGET 1536 MiB; 3MF x6, OBJ x3, STL x2), Worker concurrency four by default (LAPIDARY_WORKER_CONCURRENCY), job.unchanged count (migration 0070) in batch_status totals (+36 more)

### Community 44 - "Product And Working Rules"
Cohesion: 0.06
Nodes (29): P1: Quick-Look Cannot Be Closed With A Mouse, P0: Reveal Panel Clips Approximate Label And Download, P1: WCAG Non-Text Contrast And Target Size Failures, Pack: Archive As One Item (A13), anime.js Engine (motion.ts: arrive, tween, curve), Cards (Everything Shown At Rest), Empty Frame (A29), Add Model Modal (+21 more)

### Community 6 - "Design"
Cohesion: 0.04
Nodes (83): web/index.html (SPA entry), #root mount point loading /src/main.tsx, Arbitrary-Value Tailwind Over CSS Variables, Compiled Tailwind Subset Caveat, Design Token Tables (--color, --radius, --duration, --z), DesignProviders (web/.ds-providers.tsx), buildCmd Copies dist/ds.css, web/.ds-entry.tsx Re-Export Barrel (+75 more)

### Community 68 - "2026 09 03 Phase 1 Slice 2 Jobs"
Cohesion: 0.07
Nodes (25): cargo xtask check-layers, cargo xtask check-deploy, mock-kernel feature, FORBIDDEN_PAIRS, SERVER_FEATURES, Blob CAS, Role-Aware Router, Crash Resumption (+17 more)

### Community 69 - "Slice 4-5 Handoffs"
Cohesion: 0.08
Nodes (32): library.auto_thumbnail (migration 0005), Backgrounded tab progress line goes stale mid-sweep, Content-addressed re-derivation determinism, Slice 4 exit run (150 STLs, 84.1 files/s, 7.50 MB L0), JobPayload (typed, discriminated by job.kind column), CoreError::MalformedJobPayload message corrected, part_image as an ordered gallery (owner reversal), T3-A: unscoped batch-status failure join (cross-tenant leak) (+24 more)

### Community 83 - "LOD And 3MF Specs"
Cohesion: 0.08
Nodes (17): AGPL-3.0-only Single Workspace Licence, cargo-deny Source and Licence Gate, Kernel trait, lapidary-cad (L2), MockKernel, lapidary-ingest (L3), MeshKernel, HandlerError (Permanent | Transient) (+9 more)

### Community 91 - "Correctness And Revisions Plans"
Cohesion: 0.09
Nodes (27): Batched access tracking (fix/access-tracking), Re-parenting a category refused (PATCH /api/folders/{id}), Correctness goal measurements (drop path, folder fan-out, link open, quantization), Watch slice 1 mutation-checked tests fail, New-path race fix: create-new beside put_at via hard_link, touch_blob per-read UPDATE (violates DATA §1.4), Agent lock check moved into a tested function, Assembly tree lazy children (+19 more)

### Community 95 - "Hash-First Identity"
Cohesion: 0.10
Nodes (12): Catalogue Test — Every Table Referencing the Part Chain, Phase 1 Search Gap, No UI for Creating or Renaming a Category, lapidary-index (L2), PgBlobs::library_holds, part table, part_name_unique_per_library Constraint, folder table (+4 more)

## Ambiguous Edges - Review These
- `Design Token Tables (--color, --radius, --duration, --z)` → `The Pivot: Lapidary Is A Visual Library (2026-10-03)`  [AMBIGUOUS]
  .design-sync/conventions.md · relation: conceptually_related_to
- `Remove Is Remove; A File Is Moved, Never Deleted` → `Delete Is Delete (Never Touches Model File)`  [AMBIGUOUS]
  PRODUCT.md · relation: conceptually_related_to
- `Remove Is Remove; A File Is Moved, Never Deleted` → `Removing Is Reversible; Purging Is Separate`  [AMBIGUOUS]
  README.md · relation: conceptually_related_to
- `A Person Reaches Their Own Models And Shared Ones (A3, auth::scope)` → `Multi-User Committed But Not Built`  [AMBIGUOUS]
  PRODUCT.md · relation: conceptually_related_to
- `Two Containers: db And app (One Process)` → `Deployment Topology (web, api, db, workers)`  [AMBIGUOUS]
  README.md · relation: conceptually_related_to

## Knowledge Gaps
- **330 isolated node(s):** `Models`, `Store`, `Storage`, `InstanceStorage`, `Recent` (+325 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1533 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **46 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Roadmap` connect `Phase 6` to `Architecture`, `Api`, `Dashboard Board UI`, `Design`, `Pivot And Protocol Goals`, `Part Detail Page`, `Data`, `Roadmap`, `Part Repository Tests`, `Core Parts Schema`, `Setup.Test`, `Flows`, `Feature List Doc`, `Local Product Spec`, `Architecture (2)`, `Storage Lifecycle Handoff`, `Product And Working Rules`, `E2E Stack Script`, `Deploy Check`, `Layering Check`, `Chunked Upload API`, `Slice 4-5 Handoffs`, `Web Dependencies`, `Viewer Studio Lighting`, `Browser Mesh Reader`, `Correctness And Revisions Plans`, `Verify Gate Steps`, `Static Web Serving`, `OCCT And Materials Plans`, `Overlay Diff And Bundles`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Are the 120 inferred relationships involving `PgParts` (e.g. with `no_library()` and `by_hash()`) actually correct?**
  _`PgParts` has 120 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Models`, `Store`, `Storage` to the rest of the system?**
  _330 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Mesh3D` be split into smaller, more focused modules?**
  _Cohesion score 0.051770451770451774 - nodes in this community are weakly interconnected._
- **Why does `AppState` connect `People Admin API` to `Architecture`, `Part Moves API`, `Detail API Tests`, `Fields API Tests`, `Folders And Moves`, `Part Images Storage`, `Dashboard And Saved Filters`, `Libraries API Tests`, `Profile`, `Custom Fields`, `Blob By Hash API`, `Auth And Sessions`, ``, `Added Sources Tests`, `Download And Blob Tests`, ` (2)`, `Parts API Tests`, `Download`, ` (5)`, `Parts Grid API`, `Server Port And Events Wire`, `Blob Route Tests`, `Revisions And Detail API`, `Site Import Settings`, `Dashboard Widget Resolve`, `Bundle`, `Dashboard`, `Tags`, `Upload API Tests`, `Chunked Upload API`, `Sign-In Wall API`, ` (4)`, ` (6)`, `Added Sources API`, `Derive And Export API`, `Isolation Tests`, `Revisions`, `Material Densities API`, `Event Hub`, `Sign-In Wall Tests`, `Folders`, `Jobs API Tests`, `Part Lifecycle Tests`, `Export API Tests`, `Sharing Tests`, `Sources API Tests`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Design Token Tables (--color, --radius, --duration, --z)` and `The Pivot: Lapidary Is A Visual Library (2026-10-03)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Remove Is Remove; A File Is Moved, Never Deleted` and `Delete Is Delete (Never Touches Model File)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._