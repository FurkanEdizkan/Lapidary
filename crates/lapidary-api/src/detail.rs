//! One part, in full — the page a card links to.
//!
//! The grid answers "which of these is the one I want"; this answers "is this one right".
//! That is a different question and it wants different figures: the bounding box a part
//! has to fit in, whether the mesh is closed, what the file actually is, and where it came
//! from. None of that fits under a thumbnail, and putting it on `PartCard` would pay for
//! it fifty times per grid page to show it once.
//!
//! Still the open path. It reads `part`, `revision`, `derivative` and `file` rows and
//! never a source file, so nothing here needs a source-bytes handle at all and nothing
//! here parses geometry. (Naming that handle's type in this sentence is what
//! `check-deploy` refuses — it greps source text, deliberately.) Describing a source
//! file is not opening one: the hash and the sizes below come off `file` and `blob`
//! rows, which is the same thing a card already does.
//!
//! # Measurements go over the wire with their provenance attached
//!
//! `CLAUDE.md` is not negotiable about this: *"Mesh-derived measurements are labelled
//! 'approximate' in the UI, always."* So every figure that has a provenance travels as
//! `Approximate<f64>` — value and flag in one object — rather than as a bare number
//! beside a page-level boolean the renderer is trusted to consult.
//!
//! The difference is not stylistic and it arrives in Phase 2. A STEP part carries an
//! analytic volume and a tessellated triangle count on the *same revision*; a single
//! `approximate: true` on the page is then wrong about one figure whichever way it is
//! set. `PartCard.approximate` stays what it is — "any figure here is mesh-derived",
//! which is the honest thing a card has room for — and this page is where the per-figure
//! truth lives.

use crate::AppState;
use crate::derive::internal_error;
use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use jiff::Timestamp;
use lapidary_core::{Approximate, BlobHash, LibraryId, PartId, Provenance, RevisionId};
use lapidary_db::{PartDetailRow, PgDensities, PgParts};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Everything one part's page shows.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PartDetail {
    pub id: PartId,
    pub library: LibraryId,
    /// The revision every figure below describes, and the one the download link names.
    /// Carried rather than re-resolved for the reason `PartCard` gives: resolving
    /// "latest" a second time could name a different revision than these numbers.
    pub revision: RevisionId,
    /// The revision's label — `1` for everything ingest writes today, because a second
    /// revision is Phase 4's. Shown rather than hidden so a part that *does* carry one
    /// does not silently look like a part that does not.
    pub rev_label: String,
    pub name: String,
    pub part_number: Option<String>,
    /// Who made it, as the owner's creator is spelt (C1). `None` is shown as "not recorded", never blocking anything;
    /// a person the part is shared with reads the owner's name as text.
    pub creator: Option<String>,
    /// That creator, for its page (C2). Sent to the owner only: a creator is the owner's, and its page is too.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub creator_id: Option<lapidary_core::CreatorId>,
    /// The tags a person gave the part, in their order. Empty when nobody has.
    pub tags: Vec<String>,
    /// What the part is made of: what a person typed, or else what its file states. The materials
    /// facet counts these.
    pub materials: Vec<String>,
    /// Whether a person typed `materials`, so a file's statement no longer replaces them.
    pub materials_typed: bool,
    /// The part's custom field values as stored, keyed by field (`docs/DATA.md` §3.5). A value
    /// whose field was since removed is still here, and the page shows it as no longer defined.
    #[ts(type = "Record<string, unknown>")]
    pub custom: serde_json::Value,
    /// The part's identity within its library since slice 6a: the path a scan found it
    /// at, or the path the browser reported when it was dropped. Two parts named
    /// `bracket` in two folders are told apart by this and by nothing else, which is
    /// exactly why the page shows it.
    pub source_path: String,
    /// Mesh facts. `None` on a revision whose measurements were never written.
    pub triangle_count: Option<u32>,
    /// Whether the mesh is closed. This is the reason `volume` may be absent on a part
    /// that plainly has one, so it is shown next to it rather than buried.
    pub is_watertight: Option<bool>,
    /// Extent in millimetres, all three axes or none — see `PartDetailRow::bbox_mm`.
    pub bbox_mm: Option<Approximate<[f64; 3]>>,
    /// **Absent for an open mesh, deliberately.** Signed-volume integration over a
    /// non-watertight mesh produces a plausible-looking number that means nothing, and
    /// `MeshMeasurements::volume_approximate` already refuses to answer for one.
    /// "Measurement must not lie" includes declining to measure.
    pub volume_mm3: Option<Approximate<f64>>,
    pub surface_area_mm2: Option<Approximate<f64>>,
    /// This revision's volume times the density of the part's one material as it is today, worked out
    /// when read and never stored — the same figure the history and the comparison show, on the page
    /// itself, so a hobby library that keeps no revisions is not the one place mass is invisible.
    ///
    /// **Always approximate, whatever the volume was.** A density is typed by a person, never
    /// measured, so a mass worked out from one is approximate by construction even where the volume
    /// came from a B-rep. `None` without a volume, or unless the part holds exactly one material and
    /// its library has a density for it — the page says which of those it is.
    pub mass_g: Option<Approximate<f64>>,
    pub source_hash: Option<BlobHash>,
    /// `stl`, `3mf`, `obj` — what the ingested file actually is, not what its name says.
    pub source_format: Option<String>,
    #[ts(type = "number | null")]
    pub source_bytes: Option<u64>,
    #[ts(type = "number | null")]
    pub stored_bytes: Option<u64>,
    pub compressed: Option<bool>,
    /// What a pack holds (A13): a zip, 7z, rar or tar (P1) kept as one item. `None` for a model.
    pub pack: Option<PackContents>,
    /// The directory holding the part's file, relative to its root (`file_root`).
    ///
    /// Relative and never an absolute host path: the api runs in a container and its view
    /// of the filesystem is not the operator's. The host root for `file_root`, when the
    /// deployment names it, is what turns this into something a person can paste, and the
    /// client joins them.
    ///
    /// `None` for a part whose bytes are still content-addressed — it has no directory of
    /// its own to show, and inventing one would be confidently wrong.
    pub directory: Option<String>,
    /// The directory above with the model's filename back on. `None` alongside `directory`.
    pub storage_path: Option<String>,
    /// Which directory `storagePath` is relative to, as `PartCard::file_root`.
    pub file_root: Option<lapidary_core::FileRoot>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    /// `false` for a model somebody shared with this person (A4): they may look and download, and
    /// the page offers nothing that changes it.
    pub yours: bool,
}

/// A pack's contents (A13), read once at ingest from the archive's index: up to 5,000 entries and how many
/// there are, or `unread` saying why there is no list (a RAR, an encrypted or unreadable index). `partial` says why
/// the list stops short (P1): a compressed tar read to its cap, or damaged part-way; `total` is then what was read.
#[derive(Debug, Clone, Default, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PackContents {
    #[serde(default)]
    pub entries: Vec<PackEntry>,
    #[serde(default)]
    pub total: u32,
    #[serde(default)]
    pub unread: Option<String>,
    #[serde(default)]
    pub partial: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PackEntry {
    pub path: String,
    #[ts(type = "number")]
    pub size: u64,
}

/// A pack's contents from its revision's column. A pack whose list was never written still says it is a pack.
fn pack(format: Option<&str>, contents: Option<serde_json::Value>) -> Option<PackContents> {
    if !format.is_some_and(|format| lapidary_core::PACK_EXTENSIONS.contains(&format)) {
        return None;
    }
    Some(
        contents
            .and_then(|value| serde_json::from_value(value).ok())
            .unwrap_or(PackContents {
                unread: Some(
                    "What is inside this pack hasn't been read yet. Scan its folder again."
                        .to_owned(),
                ),
                ..PackContents::default()
            }),
    )
}

/// `GET /api/parts/{id}` — one part, in full.
///
/// A part that does not exist and a part that has been deleted answer the same `404`,
/// undistinguished. That is the same answer `derive.rs`'s `no_such_part` gives and for the
/// same reason: distinguishing them would confirm that a part exists to someone who
/// cannot see it.
pub async fn detail(
    State(state): State<AppState>,
    axum::Extension(user): axum::Extension<crate::auth::CurrentUser>,
    Path(part): Path<PartId>,
) -> Response {
    let yours = matches!(
        PgParts(state.db.clone()).part_access(part, user.id).await,
        Ok(Some(lapidary_db::Access::Owner))
    );
    match PgParts(state.db.clone()).detail(part).await {
        Ok(Some(row)) => {
            // Opening a part no longer touches a derivative: it has none to touch. An export's
            // read is recorded by the blob route that serves it.
            let mut detail = to_detail(row);
            detail.yours = yours;
            if !yours {
                detail.creator_id = None;
            }
            // One more `part` row read, not a source file: still the open path. `of_part` answers
            // only where the part holds exactly one material with a density, which is the only
            // case a single mass means anything at all.
            match PgDensities(state.db.clone()).of_part(part).await {
                Ok(density) => {
                    detail.mass_g = density.zip(detail.volume_mm3).map(|(density, volume)| {
                        // `tessellated`, never the volume's own provenance: a typed density is not
                        // a measurement, so the product of the two is never exact.
                        Approximate::tessellated(volume.value() * density * 1e-6)
                    });
                }
                Err(err) => return internal_error(&err, "part density lookup failed"),
            }
            Json(detail).into_response()
        }
        Ok(None) => (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({
                "message": "No part with that id exists here, or it has been deleted. \
                            Go back to the grid and open the part from there."
            })),
        )
            .into_response(),
        Err(err) => internal_error(&err, "part detail query failed"),
    }
}

/// A row into the wire shape.
///
/// The three measurement fields are each a value and a provenance that are *independently*
/// nullable in the schema, and this is where that is collapsed into one object or nothing.
/// A value with no provenance is dropped rather than guessed at, for the reason
/// `detail_provenance` refuses an unknown word: there is no safe default, because one
/// default hedges and the other lies.
fn to_detail(row: PartDetailRow) -> PartDetail {
    PartDetail {
        id: row.id,
        library: row.library,
        revision: row.revision,
        rev_label: row.rev_label,
        name: row.name,
        part_number: row.part_number,
        creator: row.creator,
        creator_id: row.creator_id,
        tags: row.tags,
        materials: row.materials,
        materials_typed: row.materials_typed,
        custom: row.custom,
        source_path: row.source_path,
        triangle_count: row.triangle_count,
        is_watertight: row.is_watertight,
        // The box has no provenance column of its own: it is derived from the same
        // geometry as the surface area, so it carries that figure's provenance. Falling
        // back to tessellated when even that is absent is safe in the one direction that
        // matters — it can only over-label, never present a mesh figure as exact.
        bbox_mm: row.bbox_mm.map(|bbox| {
            wrap(
                bbox,
                row.surface_area_source.unwrap_or(Provenance::Tessellated),
            )
        }),
        volume_mm3: pair(row.volume_mm3, row.volume_source),
        surface_area_mm2: pair(row.surface_area_mm2, row.surface_area_source),
        // Filled in once the part's density is read, as `revisions.rs` fills a revision's.
        mass_g: None,
        source_hash: row.source_hash,
        pack: pack(row.source_format.as_deref(), row.contents),
        source_format: row.source_format,
        source_bytes: row.source_bytes,
        stored_bytes: row.stored_bytes,
        compressed: row.compressed,
        directory: row.directory,
        storage_path: row.storage_path,
        file_root: row.root,
        created_at: row.created_at,
        updated_at: row.updated_at,
        yours: true,
    }
}

/// A figure and its provenance, or nothing. Both halves or neither: a number whose
/// provenance was never recorded is a number nobody can say is exact, and the UI has no
/// third rendering for it.
pub(crate) fn pair(value: Option<f64>, source: Option<Provenance>) -> Option<Approximate<f64>> {
    Some(wrap(value?, source?))
}

pub(crate) fn wrap<T>(value: T, source: Provenance) -> Approximate<T> {
    match source {
        Provenance::Analytic => Approximate::analytic(value),
        Provenance::Tessellated => Approximate::tessellated(value),
    }
}
