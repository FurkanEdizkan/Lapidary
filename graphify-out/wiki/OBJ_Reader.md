# OBJ Reader

> 22 nodes

## Key Concepts

- **obj.rs** (30 connections) — `crates/lapidary-cad/src/obj.rs`
- **parse()** (12 connections) — `crates/lapidary-cad/src/obj.rs`
- **parse_obj()** (11 connections) — `crates/lapidary-cad/src/obj.rs`
- **parse_face()** (5 connections) — `crates/lapidary-cad/src/obj.rs`
- **parse_vertex()** (5 connections) — `crates/lapidary-cad/src/obj.rs`
- **resolve()** (3 connections) — `crates/lapidary-cad/src/obj.rs`
- **a_face_with_two_vertices_is_an_error_not_a_skipped_line()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **a_file_with_no_faces_fails_with_an_actionable_message()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **a_non_finite_coordinate_is_rejected()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **a_quad_face_is_triangulated_into_two_triangles()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **a_triangle_face_parses()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **a_zero_index_is_rejected_rather_than_wrapping()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **an_out_of_range_index_names_how_many_vertices_exist()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **axis_name()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **negative_indices_count_back_from_the_end()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **the_real_fixture_parses_with_its_real_triangle_count()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **triangulate()** (2 connections) — `crates/lapidary-cad/src/obj.rs`
- **SplitWhitespace** (2 connections)
- **A_QUAD** (1 connections) — `crates/lapidary-cad/src/obj.rs`
- **comments_blank_lines_and_crlf_are_tolerated()** (1 connections) — `crates/lapidary-cad/src/obj.rs`
- **FORMAT** (1 connections) — `crates/lapidary-cad/src/obj.rs`
- **texture_and_normal_components_are_ignored()** (1 connections) — `crates/lapidary-cad/src/obj.rs`

## Relationships

- [STL Reader](STL_Reader.md) (11 shared connections)
- [Architecture](Architecture.md) (5 shared connections)
- [Lib (2)](Lib_2.md) (3 shared connections)
- [OCCT And Materials Plans](OCCT_And_Materials_Plans.md) (1 shared connections)

## Source Files

- `crates/lapidary-cad/src/obj.rs`

## Audit Trail

- EXTRACTED: 54 (95%)
- INFERRED: 3 (5%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*