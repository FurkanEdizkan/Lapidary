# STL Reader

> 34 nodes

## Key Concepts

- **CadError** (39 connections) — `crates/lapidary-cad/src/error.rs`
- **stl.rs** (34 connections) — `crates/lapidary-cad/src/stl.rs`
- **parse_stl()** (20 connections) — `crates/lapidary-cad/src/stl.rs`
- **Mesh** (19 connections) — `crates/lapidary-cad/src/stl.rs`
- **finish()** (9 connections) — `crates/lapidary-cad/src/stl.rs`
- **binary_stl_that_looks_ascii()** (6 connections) — `crates/lapidary-cad/src/stl.rs`
- **parse_binary()** (6 connections) — `crates/lapidary-cad/src/stl.rs`
- **parse_ascii()** (5 connections) — `crates/lapidary-cad/src/stl.rs`
- **write_stl()** (5 connections) — `crates/lapidary-cad/src/stl.rs`
- **write_3mf()** (5 connections) — `crates/lapidary-cad/src/tmf.rs`
- **a_binary_stl_beginning_with_solid_is_not_mistaken_for_ascii()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_binary_stl_with_a_non_finite_coordinate_is_rejected()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_binary_stl_with_bytes_after_its_last_triangle_is_read()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_binary_stl_with_whole_triangles_past_its_count_is_refused()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_mesh_with_no_triangles_is_rejected()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_truncated_binary_stl_says_what_broke_and_what_to_do()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_written_stl_reads_back_as_the_same_triangles()** (3 connections) — `crates/lapidary-cad/src/stl.rs`
- **a_facet_with_two_vertices_followed_by_another_facet_is_rejected()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **an_ascii_stl_parses()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **an_ascii_stl_with_a_non_finite_coordinate_is_rejected()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **an_ascii_vertex_outside_a_loop_is_rejected()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **an_empty_file_is_rejected_rather_than_read_as_zero_triangles()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **axis_name()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **binary_stl_with_vertex()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- **facet_normal()** (2 connections) — `crates/lapidary-cad/src/stl.rs`
- *... and 9 more nodes in this community*

## Relationships

- [3MF Reader](3MF_Reader.md) (17 shared connections)
- [OBJ Reader](OBJ_Reader.md) (11 shared connections)
- [Lib (2)](Lib_2.md) (8 shared connections)
- [3MF Model Parsing](3MF_Model_Parsing.md) (6 shared connections)
- [Mesh Measurement](Mesh_Measurement.md) (5 shared connections)
- [Architecture](Architecture.md) (5 shared connections)
- [Ingest Error Classification](Ingest_Error_Classification.md) (2 shared connections)
- [Job Worker Policy](Job_Worker_Policy.md) (1 shared connections)

## Source Files

- `crates/lapidary-cad/src/error.rs`
- `crates/lapidary-cad/src/stl.rs`
- `crates/lapidary-cad/src/tmf.rs`

## Audit Trail

- EXTRACTED: 120 (96%)
- INFERRED: 5 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*