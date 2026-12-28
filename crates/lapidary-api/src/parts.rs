//! The grid: listing parts in a library.
//! `GET /api/libraries/{id}/parts?folderId=&after=&limit=`, `api` role only. The open
//! path's main read — this is what the grid renders from — and it reads metadata and
//! derivatives only, never a source file and never the CAD
//! kernel (structurally: this crate cannot link `lapidary-cad`, see `lib.rs`). The
//! storage figures on a card are `file` and `blob` rows — how large a source file is
//! and how it was stored — and reading a row about a file is not opening one; nothing
//! here ever asks the blob store for bytes.
//!
//! `GET /api/libraries/{id}/storage` is the same figures summed over the library, and it
//! lives here rather than in `derive.rs` because it is the per-card storage line's total,
//! not a trigger or a setting. It reads rows too, and no bytes.
//!
//! `after=` with nothing after the `=` is not a client bug: it is the literal shape of
//! `` `…/parts?after=${cursor ?? ''}&limit=${n}` ``, the natural way to build this URL
//! before a cursor exists, and this handler treats it the same as `after` being absent
//! entirely rather than rejecting it as an invalid id.

use crate::AppState;
use crate::filters::{CreatorChoice, FilterSearch};
use axum::Json;
use axum::extract::rejection::QueryRejection;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use jiff::Timestamp;
use lapidary_core::{BlobHash, FolderId, LibraryId, PartId, RevisionId};
use lapidary_db::{DbError, GridQuery, PartRepository, PartRow, PgParts, Sort};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Page size when the query string omits `limit`.
const DEFAULT_LIMIT: u16 = 50;

/// The hard ceiling on `limit`, regardless of what the query string asks for. Trusting
/// an unbounded `limit` is a trivial way to make one request materialise an entire
/// library — pictures and all — into memory.
///
/// Raised from 100 to 500 so the grid can offer the page sizes `FEATURES.md` names:
/// 50, 100, 250 and 500. The ceiling is still a ceiling — 500 is a number somebody chose,
/// not the absence of one — and it is what bounds the cost of a single request.
///
/// **What 500 actually costs, since the point of the limit is the memory:** a page carries
/// each card's picture inline as a `data:` URL when it is under `INLINE_LIMIT` (64 KB,
/// `images.rs`) and as a hash when it is over. So the worst case is around 32 MB of picture
/// bytes in one response, base64'd to roughly 43 MB on the wire — inside the api container's
/// 512 MB limit, and slow enough on a bad connection that it is a choice a user makes rather
/// than a default they get.
const MAX_LIMIT: u16 = 500;

/// One grid card — the wire shape, deliberately not `PartSummary`.
///
/// `PartSummary` is the domain shape the detail page shares; a card additionally carries the
/// picture, the source format and where the file sits, which are the grid's own transport
/// concerns. Widening `PartSummary` instead would put them into a type read for other reasons.
///
/// **No `thumbnail` since R3** — the field was `data:image/webp;base64,…` off the rendered
/// thumbnail derivative, and nothing renders. `image` below is the picture now.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PartCard {
    pub id: PartId,
    pub library: LibraryId,
    /// The revision this card's numbers describe, and the one its download link names.
    /// Carried verbatim from `PartSummary.revision` — see there for why the frontend
    /// must not resolve "latest" a second time of its own.
    pub revision: RevisionId,
    pub name: String,
    pub part_number: Option<String>,
    /// The path this part is known by — its identity since slice 6a, carried verbatim
    /// from `PartSummary`. A delete confirmation names a part by this, because two parts
    /// can share a name and only one of them is the one being deleted.
    pub source_path: String,
    pub triangle_count: Option<u32>,
    /// True when *any* geometric figure on this part is mesh-derived — carried
    /// verbatim from `PartSummary.approximate`, not narrowed to "every". Every figure
    /// on a slice-1 (STL-only) part is tessellated, so this reads `true` today, but the
    /// meaning must stay "any" for when analytic B-rep figures arrive alongside mesh
    /// ones on the same part.
    pub approximate: bool,
    /// The source file's hash, `None` when the revision has no source row. Rendered as
    /// a short hash beside the download link so a user can check what they got against
    /// what the card claimed (`DATA.md` §5.1) — holding it is not authorization to read
    /// it, as `blob.rs` says of every hash this application hands out.
    pub source_hash: Option<BlobHash>,
    /// Ingested size and size on disk, from `PartSummary`. `number | null`, not
    /// `bigint`, for the reason given there: it is what serde puts on the wire.
    #[ts(type = "number | null")]
    pub source_bytes: Option<u64>,
    #[ts(type = "number | null")]
    pub stored_bytes: Option<u64>,
    /// Whether the stored bytes are a zstd frame. `Some(false)` covers both "stored
    /// raw" and "level unrecorded" — see `PartSummary.compressed`.
    pub compressed: Option<bool>,
    /// `stl`, `obj`, `3mf`, `step` — what the ingested file actually is, not what its name
    /// says. A card with no picture names this instead of apologising for the picture it
    /// does not have.
    pub source_format: Option<String>,
    /// **The card's picture**, and the reason this is not the thumbnail: Lapidary is a
    /// visual library, so what a card shows is the part's own image rather than something
    /// we rendered (the owner's call, 2026-10-03).
    ///
    /// The part's first `part_image` in gallery order, read in the same query as the rest of
    /// the page — no request per card. `src` is a `data:` URL for an image under the 64 KB
    /// line and `/api/blob/{hash}` for one over it; the card does not need to know which,
    /// and holding that hash is not authorization, because `blob.rs` checks reachability
    /// before it serves anything.
    pub image: Option<crate::images::PartImage>,
    /// How many pictures the part has, `image` among them (M5). A card with more than one
    /// offers the rest, fetched from `/api/parts/{id}/images` only when a person asks.
    pub image_count: u32,
    /// The directory holding the part's file, relative to its root: the parent of
    /// `storagePath`. Shown, never opened, and never a move target — since M4 a move renames
    /// nothing.
    pub directory: Option<String>,
    /// The part's file, relative to the directory `fileRoot` names: for a file in the owner's
    /// folders, its path under the ingest mount. Shown as selectable text, prefixed with the
    /// matching host root from `InstanceStorageView` when the deployment has said where it is.
    /// `None` for a part from before the folder tree whose bytes are content-addressed.
    pub storage_path: Option<String>,
    /// Which directory `storagePath` is relative to: the owner's folders, Lapidary's inbox, or
    /// its store (a part indexed before M4).
    pub file_root: Option<lapidary_core::FileRoot>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

/// A keyset page of the grid.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PartsPage {
    pub parts: Vec<PartCard>,
    /// Pass back as `after` to fetch the next page. `None` when this page was not
    /// full — a short page proves there is nothing left, so there is no id to hand
    /// back that would not just fetch another empty page.
    pub next: Option<PartId>,
}

/// What a library costs, the library-level half of the figures on every card.
///
/// Both totals are bytes on disk after compression, deduplicated — see
/// `PgParts::storage_totals`, which is where the accounting is written down. `number`,
/// not `bigint`: serde puts a JSON number on the wire, and ts-rs 12 would otherwise
/// promise the frontend something `JSON.parse` never produces.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LibraryStorage {
    #[ts(type = "number")]
    pub source_bytes: u64,
    #[ts(type = "number")]
    pub derivative_bytes: u64,
    /// Derivative bytes ÷ source bytes. `None` for a library holding no source bytes,
    /// where the division has no answer — a library with nothing in it, and a `0` there
    /// would read as "derivatives cost nothing", which is a different claim.
    ///
    /// Sent rather than left to the client because the direction is the whole meaning:
    /// this is the figure that made slice 4's 92.5% drop legible (spec §4), and a second
    /// consumer dividing the other way would report the same library twice, differently.
    pub derivative_ratio: Option<f64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PageQuery {
    /// The previous page's last id, or absent/empty for the first page.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    after: Option<PartId>,
    /// One category, **and everything under it**. Absent is the whole library, which is
    /// what the sidebar's "All models" row selects — there is no id meaning "no category",
    /// so dropping the parameter is how the client says that.
    ///
    /// Subtree-inclusive is the route's own promise, not the client's: a client cannot
    /// walk the tree and send a list without racing every move and rename in flight, and
    /// two clients doing it would disagree. See `PartRepository::page`.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    folder_id: Option<FolderId>,
    /// Parsed as `i64`, not `u16`: the query string is untrusted text, and a value
    /// like `100000` must reach the `clamp` below and come out as `MAX_LIMIT`, not
    /// fail deserialization because it does not fit a 16-bit type before the clamp
    /// ever runs — `u16`'s serde impl rejects an out-of-range number outright rather
    /// than saturating.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    limit: Option<i64>,
    /// Free text to search for. Absent, empty or whitespace is the unfiltered grid.
    ///
    /// A parameter on this route rather than a `/search` route of its own. A separate one
    /// would duplicate the limit clamp, `empty_str_as_none`, the
    /// folder filter, `to_card` and the `next` computation — and hand the front end a
    /// second `useInfiniteQuery` to keep in step with the first. It answers the same
    /// question about the same library and returns the same cards.
    ///
    /// Empty means absent for the same reason `after` does: `` `…&q=${term}` `` is the
    /// natural shape of a URL before anything is typed, and 400ing a bookmark somebody
    /// cleared the box on would be answering a read with an error page.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    q: Option<String>,
    /// One source format, as ingest records it: the extension, lowercased. Absent is every
    /// format.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    format: Option<String>,
    /// One material, exactly as the file names it. Absent is every material.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    material: Option<String>,
    /// One tag, exactly as a person wrote it. Absent is every tag.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    tag: Option<String>,
    /// One custom field of this library, offered as a filter, and the value it must hold
    /// (`docs/DATA.md` §3.5). Both or neither: either alone is no filter.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field_value: Option<String>,
    /// With `field`, a number field's range in place of a value: either bound, or both.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field_min: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field_max: Option<String>,
    /// One creator's id, or `none` for the parts with no creator (C2). Anything else is a 400.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    creator: Option<CreatorChoice>,
    /// `volume`, `surface_area`, `longest_side` or `triangles`, largest first. Absent — or
    /// anything else, for the reason `state` gives — is newest first. A search ignores it:
    /// relevance is a search's order.
    #[serde(default)]
    sort: Option<String>,
}

/// Treats an empty query-string value the same as an absent key. `#[serde(default)]`
/// alone only covers the key being missing entirely — a key that is present with
/// nothing after the `=` still reaches the field's own deserializer as the empty
/// string, and `T::from_str("")` rejects it for every `T` this endpoint uses (`PartId`,
/// `i64`), which is what turned the documented `after=&limit=` URL shape into a 400.
fn empty_str_as_none<'de, D, T>(deserializer: D) -> Result<Option<T>, D::Error>
where
    D: serde::Deserializer<'de>,
    T: std::str::FromStr,
    T::Err: std::fmt::Display,
{
    let raw = String::deserialize(deserializer)?;
    if raw.is_empty() {
        Ok(None)
    } else {
        raw.parse().map(Some).map_err(serde::de::Error::custom)
    }
}

/// `GET /api/libraries/{id}/parts?after=&limit=` — the grid's one read. Keyset paged,
/// newest first, thumbnails inline.
pub async fn page(
    State(app): State<AppState>,
    Path(library): Path<LibraryId>,
    query: Result<Query<PageQuery>, QueryRejection>,
) -> Response {
    let PageQuery {
        after,
        folder_id,
        limit,
        q,
        format,
        material,
        tag,
        field,
        field_value,
        field_min,
        field_max,
        creator,
        sort,
    } = match query {
        Ok(Query(query)) => query,
        Err(rejection) => return bad_query(&rejection),
    };

    // Zero would ask PgParts::page for a LIMIT 0 query and then always report `next:
    // null` (a short page, by definition) even though more rows exist — clamp the
    // bottom as well as the top. The clamp runs on the widened `i64` so an
    // out-of-range value (too large *or* negative) lands inside [1, MAX_LIMIT] instead
    // of failing to parse; the cast back to `u16` afterward is safe because the value
    // is now guaranteed to fit.
    let limit = limit
        .unwrap_or(i64::from(DEFAULT_LIMIT))
        .clamp(1, i64::from(MAX_LIMIT)) as u16;

    let search = FilterSearch {
        q,
        folder_id,
        format,
        material,
        tag,
        field,
        field_value,
        field_min,
        field_max,
        creator,
    };
    let sort = sort
        .as_deref()
        .and_then(Sort::parse)
        .unwrap_or(Sort::Newest);
    match grid_rows(&app.db, library, &search, after, limit, sort).await {
        Ok(rows) => {
            // A page shorter than `limit` proves there is no further page. A full page
            // might or might not be the last one, so it hands back the last id and lets
            // the next request find out.
            let next = if rows.len() == usize::from(limit) {
                rows.last().map(|row| row.summary.id)
            } else {
                None
            };
            let parts = rows.into_iter().map(to_card).collect();
            Json(PartsPage { parts, next }).into_response()
        }
        Err(GridRefusal::Field(refusal)) => refusal,
        Err(GridRefusal::Db(err)) => internal_error(&err, "grid page query failed"),
    }
}

/// Why a grid read could not be answered.
///
/// Two shapes because the two halves fail differently: a custom-field filter is refused by
/// `fields::filter_of`, which composes the whole response (its own status and remedy per reason), and
/// the query itself fails with a [`DbError`]. A caller that is not a route — the dashboard's widgets —
/// turns each into a message of its own.
pub(crate) enum GridRefusal {
    Field(Response),
    Db(DbError),
}

/// The grid's one read, shared by [`page`] and the dashboard's `recent` and `savedFilter` widgets
/// (`dashboard.rs`): the filters normalised, the custom-field filter resolved against this library,
/// then `search` when there is a query and `page` otherwise.
///
/// It takes [`FilterSearch`] — the shape a saved filter stores — rather than the query string's own
/// struct, because that is the one type both callers already hold.
pub(crate) async fn grid_rows(
    db: &lapidary_db::PgPool,
    library: LibraryId,
    search: &FilterSearch,
    after: Option<PartId>,
    limit: u16,
    sort: Sort,
) -> Result<Vec<PartRow>, GridRefusal> {
    // Trimmed, then checked for emptiness: a box holding three spaces is a box nobody has
    // typed in, and searching for them would answer an empty grid to somebody who thinks
    // they cleared it.
    let query = search.q.as_deref().map(str::trim).filter(|q| !q.is_empty());
    let format = search
        .format
        .as_deref()
        .map(|format| format.trim().to_ascii_lowercase())
        .filter(|format| !format.is_empty());
    // Trimmed and nothing else: a material is named as its file names it, capitals included.
    let material = search
        .material
        .as_deref()
        .map(str::trim)
        .filter(|material| !material.is_empty());
    let tag = search
        .tag
        .as_deref()
        .map(str::trim)
        .filter(|tag| !tag.is_empty());
    let field = crate::fields::filter_of(
        db,
        library,
        search.field.as_deref(),
        search.field_value.as_deref(),
        search.field_min.as_deref(),
        search.field_max.as_deref(),
    )
    .await
    .map_err(GridRefusal::Field)?;
    let grid = GridQuery {
        library,
        folder: search.folder_id,
        after,
        limit,
        format: format.as_deref(),
        material,
        tag,
        field: field.exact.as_deref(),
        field_range: field.range.as_deref(),
        creator: search.creator.map(|choice| choice.0),
    };
    let repository = PgParts(db.clone());
    match query {
        Some(q) => repository.search(&grid, q).await,
        None => repository.page(&grid, sort).await,
    }
    .map_err(GridRefusal::Db)
}

/// One source format, and how many of the grid's parts carry it. `count` is `null` past the
/// exact-count threshold, where only the values that occur are shown.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct FacetValue {
    pub value: String,
    #[ts(type = "number | null")]
    pub count: Option<u64>,
    /// What to call `value` where it is an id: a creator's name (C2). Absent elsewhere, and for `none`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub label: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct Facets {
    pub formats: Vec<FacetValue>,
    /// The materials the parts' files declare. Empty for a library of meshes, which declare none.
    pub materials: Vec<FacetValue>,
    /// The tags people gave the parts. Empty until somebody tags one.
    pub tags: Vec<FacetValue>,
    /// Who made the parts (C2): a creator's id labelled with its name, by name, then `none` for the parts with no
    /// creator. Never narrowed by its own choice.
    pub creators: Vec<FacetValue>,
    /// Each choice field offered as a filter, with how many of the parts hold each of its values. A field
    /// filter never narrows its own field's counts.
    pub fields: Vec<FieldFacet>,
}

/// One choice field's values among the grid's parts, each as a [`FacetValue`]. A value no part holds is left
/// out.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[ts(export)]
pub struct FieldFacet {
    pub key: String,
    pub values: Vec<FacetValue>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FacetQuery {
    #[serde(default, deserialize_with = "empty_str_as_none")]
    folder_id: Option<FolderId>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    q: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    format: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    material: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    tag: Option<String>,
    /// One custom field of this library, offered as a filter, and the value it must hold
    /// (`docs/DATA.md` §3.5). Both or neither: either alone is no filter.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field_value: Option<String>,
    /// With `field`, a number field's range in place of a value: either bound, or both.
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field_min: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    field_max: Option<String>,
    #[serde(default, deserialize_with = "empty_str_as_none")]
    creator: Option<CreatorChoice>,
}

/// `GET /api/libraries/{id}/facets` — the formats, materials and tags among the parts `page`
/// would show for the same category, query and state. Each list is narrowed by the others' choices
/// and never by its own: counts that obeyed their own choice would show every other value as zero
/// and nobody could choose a second one, while counts that ignored the other choice would offer
/// parts the grid is not showing.
pub async fn facets(
    State(app): State<AppState>,
    Path(library): Path<LibraryId>,
    query: Result<Query<FacetQuery>, QueryRejection>,
) -> Response {
    let FacetQuery {
        folder_id,
        q,
        format,
        material,
        tag,
        field,
        field_value,
        field_min,
        field_max,
        creator,
    } = match query {
        Ok(Query(query)) => query,
        Err(rejection) => return bad_query(&rejection),
    };
    let creator = creator.map(|choice| choice.0);
    // The field a field filter is on, whose own counts it never narrows.
    let filtered = field
        .as_deref()
        .map(str::trim)
        .filter(|key| !key.is_empty())
        .map(str::to_owned);
    let field = match crate::fields::filter_of(
        &app.db,
        library,
        field.as_deref(),
        field_value.as_deref(),
        field_min.as_deref(),
        field_max.as_deref(),
    )
    .await
    {
        Ok(field) => field,
        Err(refusal) => return refusal,
    };
    let q = q.as_deref().map(str::trim).filter(|q| !q.is_empty());
    let format = format
        .map(|format| format.trim().to_ascii_lowercase())
        .filter(|format| !format.is_empty());
    let material = material
        .map(|material| material.trim().to_owned())
        .filter(|material| !material.is_empty());
    let tag = tag
        .map(|tag| tag.trim().to_owned())
        .filter(|tag| !tag.is_empty());
    let parts = PgParts(app.db);
    let values = |values: Vec<lapidary_db::FacetValue>| {
        values
            .into_iter()
            .map(|value| FacetValue {
                value: value.value,
                count: value.count,
                label: value.label,
            })
            .collect()
    };
    // The grid's three groups in one read (A34), and the choice fields beside it at the same time.
    let choices = async {
        // The choice fields offered as filters: the only fields whose values are a list to count.
        let keys: Vec<String> = lapidary_db::PgCustomFields(parts.0.clone())
            .list(library)
            .await?
            .into_iter()
            .filter(|one| one.indexed && one.kind == "choice")
            .map(|one| one.key)
            .collect();
        let counted = if keys.is_empty() {
            std::collections::BTreeMap::new()
        } else {
            parts
                .choice_facet(
                    library,
                    folder_id,
                    q,
                    format.as_deref(),
                    material.as_deref(),
                    tag.as_deref(),
                    field.exact.as_deref(),
                    field.range.as_deref(),
                    filtered.as_deref(),
                    &keys,
                    creator,
                )
                .await?
        };
        Ok::<_, lapidary_db::DbError>((keys, counted))
    };
    let (grid, choices) = tokio::join!(
        parts.facets(
            library,
            folder_id,
            q,
            format.as_deref(),
            material.as_deref(),
            tag.as_deref(),
            field.exact.as_deref(),
            field.range.as_deref(),
            creator,
        ),
        choices,
    );
    let (
        lapidary_db::GridFacets {
            formats,
            materials,
            tags,
            creators,
        },
        (keys, mut counted),
    ) = match (grid, choices) {
        (Ok(grid), Ok(choices)) => (grid, choices),
        (Err(err), _) | (_, Err(err)) => return internal_error(&err, "facet query failed"),
    };
    Json(Facets {
        formats: values(formats),
        materials: values(materials),
        tags: values(tags),
        creators: values(creators),
        fields: keys
            .into_iter()
            .map(|key| FieldFacet {
                values: values(counted.remove(&key).unwrap_or_default()),
                key,
            })
            .collect(),
    })
    .into_response()
}

/// `GET /api/libraries/{id}/storage` — source total, derivative total, and the ratio.
///
/// A library that does not exist is a `404`, as it is on every other library route. The
/// grid deliberately answers an unknown id with an empty page — an empty library and an
/// id that names nothing look alike to someone browsing — but a storage panel reporting
/// `0 B` for a mistyped id is a number a person would believe.
pub async fn storage(State(state): State<AppState>, Path(library): Path<LibraryId>) -> Response {
    match PgParts(state.db).storage_totals(library).await {
        Ok(Some(totals)) => Json(library_storage(totals)).into_response(),
        Ok(None) => no_such_library(),
        Err(err) => internal_error(&err, "library storage query failed"),
    }
}

/// The totals as the wire carries them, for this route and the dashboard's `storage` widget. One
/// function because the ratio is a derived figure and `StorageTotals` deliberately does not carry it:
/// two callers dividing for themselves is the second place it could be computed differently.
pub(crate) fn library_storage(totals: lapidary_db::StorageTotals) -> LibraryStorage {
    LibraryStorage {
        source_bytes: totals.source_bytes,
        derivative_bytes: totals.derivative_bytes,
        // Both casts are lossless below 2^53 bytes, which is 9 petabytes in one
        // library; a ratio is a display figure and does not need more than that.
        derivative_ratio: (totals.source_bytes > 0)
            .then(|| totals.derivative_bytes as f64 / totals.source_bytes as f64),
    }
}

/// What the whole store holds, and where it is.
///
/// The question `LibraryStorage` cannot answer. That one is per library and deliberately
/// **not** `du`: it charges a blob two libraries share to both of them, and it can show
/// quarantined bytes to nobody because a quarantined blob is keyed by hash and nothing
/// points at it any more to say which library it belonged to. So a person adding
/// up the panels and comparing the result to their disk finds a discrepancy, and
/// `PgParts::storage_totals`'s own doc predicts it: *"someone will eventually run `du`."*
///
/// This is the answer to that, and it reports both halves rather than picking one:
/// `tracked*` is what the database knows, exactly and instantly; `on_disk_bytes` is a real
/// walk of the root, which is the number `du` gives. Neither is wrong and they do not
/// agree, and the difference is what a person actually wants to see.
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct InstanceStorageView {
    /// Source files in Lapidary's own store: parts indexed before M4, whose files stayed where
    /// they were. A file in the owner's folders or the inbox is not on this volume and is not
    /// counted here.
    #[ts(type = "number")]
    pub source_bytes: u64,
    /// What Lapidary wrote **on the storage volume** — the slicer exports — each blob counted
    /// once however many libraries point at it, where the per-library figure charges it to
    /// each of them in full.
    ///
    /// **There is no inline figure beside it since R4.** `inlinePreviewBytes` carried the
    /// thumbnails, which were in Postgres and not on the volume, and had to be kept apart so
    /// that the figures here could be compared with `on_disk_bytes` and add up — folded in,
    /// the tracked total exceeded a walk of the storage root by exactly that amount, measured
    /// at 5,745,760 bytes on the library it was written against. Migration `0055` deleted
    /// every one of those rows, so the field could only ever report zero and the panel was
    /// printing a row that said nothing.
    #[ts(type = "number")]
    pub derivative_bytes: u64,
    /// Inside the thirty-day hold. Bytes no per-library panel can admit to — a cached export
    /// that lost its last reference (evicted, or its part deleted), which since `0055` also
    /// includes the render derivatives Lapidary deleted on its own behalf. Never a deleted
    /// part's model file: delete leaves that on the disk.
    #[ts(type = "number")]
    pub quarantined_bytes: u64,
    /// Slicer exports nobody has downloaded in 90 days, which "free cache space" would put
    /// into quarantine. Lapidary writes each one again when it is next asked for.
    #[ts(type = "number")]
    pub render_cache_bytes: u64,
    /// A real walk of the storage root, or `None` when one was not asked for.
    ///
    /// Behind `?onDisk=true` because it costs a `stat` per file: instant on the 156-part
    /// library this was written against, seconds on a corpus. The default answer is the
    /// one that is free.
    #[ts(type = "number | null")]
    pub on_disk_bytes: Option<u64>,
    /// Where the store is **on the host**, when the deployment has said.
    ///
    /// `None` unless `LAPIDARY_HOST_STORAGE_ROOT` names an absolute path, and the reason is
    /// that this process genuinely cannot work it out. The api sees the store at
    /// `/var/lib/lapidary`, which is a bind mount and a path that exists nowhere on the
    /// machine the user is sitting at. Reporting it would be worse than reporting nothing:
    /// they would paste it into a file manager and find no such directory.
    pub host_storage_root: Option<String>,
    /// Where the owner's folders (the ingest mount) are on the host, when the deployment has
    /// said — `LAPIDARY_HOST_INGEST_ROOT`. What a `library` file's path is joined to.
    pub host_ingest_root: Option<String>,
    /// Where Lapidary's inbox is on the host — `LAPIDARY_HOST_INBOX_ROOT`. What an `inbox`
    /// file's path is joined to.
    pub host_inbox_root: Option<String>,
}

/// `GET /api/storage` — the instance total, and where the store is.
///
/// Instance-wide and so not under `/api/libraries/{id}`: two of the four figures below
/// belong to no library, and the derivative figure is deliberately *not* what you get by
/// adding the libraries up.
pub async fn instance_storage(
    State(state): State<AppState>,
    axum::Extension(user): axum::Extension<crate::auth::CurrentUser>,
    Query(query): Query<InstanceStorageQuery>,
) -> Response {
    // Walking the whole store, and where it is on the host, are the admin's (A38).
    if query.on_disk.unwrap_or(false) && !user.is_admin {
        return admin_only();
    }
    // The render cache figure reads `last_accessed_at`, so the reads not yet written go first.
    if let Err(err) = state.touches.flush(&state.db).await {
        tracing::warn!(
            error = %err,
            "could not record recent reads; the render cache figure may count parts opened in the last five minutes"
        );
    }
    let totals = match PgParts(state.db.clone()).instance_storage().await {
        Ok(totals) => totals,
        Err(err) => return internal_error(&err, "instance storage query failed"),
    };

    // Walked before the response is built and only when asked. A failure here is not a
    // failure of the route: the four tracked figures are still true, and an operator whose
    // storage root has become unreadable is better served by seeing them plus a missing
    // walk than by a 500 that hides them.
    let on_disk = query.on_disk.unwrap_or(false).then(|| {
        walk_bytes(&state.blob_root).unwrap_or_else(|err| {
            tracing::warn!(
                root = %state.blob_root.display(),
                error = %err,
                "could not walk the storage root for an on-disk total; reporting the \
                 tracked figures without it"
            );
            None
        })
    });

    Json(instance_storage_view(totals, on_disk.flatten(), &state)).into_response()
}

/// The instance figures as the wire carries them, for this route and the dashboard's `instanceStorage`
/// widget. The widget passes `on_disk: None`: the walk costs a `stat` per file and a dashboard opens
/// with twelve widgets at once.
pub(crate) fn instance_storage_view(
    totals: lapidary_db::InstanceStorage,
    on_disk: Option<u64>,
    state: &AppState,
) -> InstanceStorageView {
    InstanceStorageView {
        source_bytes: totals.source_bytes,
        derivative_bytes: totals.derivative_bytes,
        quarantined_bytes: totals.quarantined_bytes,
        render_cache_bytes: totals.render_cache_bytes,
        on_disk_bytes: on_disk,
        host_storage_root: state.host_storage_root.clone(),
        host_ingest_root: state.host_ingest_root.clone(),
        host_inbox_root: state.host_inbox_root.clone(),
    }
}

/// What `POST /api/storage/render-cache` answers: the rows it removed, and the bytes that entered
/// the thirty-day quarantine. Named for what happened, never "freed".
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct RenderCacheFreedView {
    #[ts(type = "number")]
    pub removed: u64,
    #[ts(type = "number")]
    pub quarantined_bytes: u64,
}

/// `POST /api/storage/render-cache` — "free cache space" (`DATA.md` §1.5). Instance-wide, as
/// the figure it acts on is.
pub async fn free_render_cache(
    State(state): State<AppState>,
    axum::Extension(user): axum::Extension<crate::auth::CurrentUser>,
) -> Response {
    // It empties everybody's cache, so it is the admin's (A38).
    if !user.is_admin {
        return admin_only();
    }
    // Reads this process has not written yet are reads all the same: a part opened a moment ago must
    // not lose its previews to when the next flush happens to be due.
    if let Err(err) = state.touches.flush(&state.db).await {
        return internal_error(
            &err,
            "recording recent reads before freeing the render cache failed",
        );
    }
    match PgParts(state.db).free_render_cache().await {
        Ok(freed) => Json(RenderCacheFreedView {
            removed: freed.removed,
            quarantined_bytes: freed.quarantined_bytes,
        })
        .into_response(),
        Err(err) => internal_error(&err, "freeing the render cache failed"),
    }
}

/// `?onDisk=true` asks for the walk. Anything else, including absent, does not.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstanceStorageQuery {
    #[serde(default)]
    on_disk: Option<bool>,
}

/// Every byte under `root`, following no symlinks.
///
/// `metadata` and not `symlink_metadata` would follow a link out of the store and count a
/// file that is not ours — or loop. This walks what is actually there, which is the whole
/// point of the figure: it is the one number that includes `metadata.json`, a stray file
/// somebody dropped in, and anything a crash left behind.
///
/// Returns `Ok(None)` for a root that is not there yet, which is a fresh install rather
/// than a fault.
fn walk_bytes(root: &std::path::Path) -> std::io::Result<Option<u64>> {
    if !root.exists() {
        return Ok(None);
    }
    let mut total = 0u64;
    let mut stack = vec![root.to_path_buf()];
    while let Some(directory) = stack.pop() {
        for entry in std::fs::read_dir(&directory)? {
            let entry = entry?;
            let meta = entry.metadata()?;
            if meta.is_dir() {
                stack.push(entry.path());
            } else if meta.is_file() {
                total = total.saturating_add(meta.len());
            }
        }
    }
    Ok(Some(total))
}

/// The storage route's `404`. Its own message rather than `derive.rs`'s: that one tells a
/// writer nothing was changed, which is an answer to a question a reader did not ask.
fn no_such_library() -> Response {
    (
        StatusCode::NOT_FOUND,
        Json(serde_json::json!({
            "message": "No library with that id exists, so there is nothing stored under \
                        it. Check the id against the library list."
        })),
    )
        .into_response()
}

/// The query string failed to parse — a malformed (non-empty) `after` or a `limit`
/// that isn't a number. axum's default rejection body is a bare, unstructured line of
/// text; wrap it so the response says what broke and what a client can send instead.
fn bad_query(rejection: &QueryRejection) -> Response {
    (
        StatusCode::BAD_REQUEST,
        Json(serde_json::json!({
            "message": format!(
                "Could not read the query string: {rejection}. `after` must be a part id \
                 from a previous page (or omitted/empty for the first page); `folderId` \
                 must be a category id from this library's folder tree (or omitted for the \
                 whole library); `limit` must be a whole number; `q` is free text and is \
                 never a reason to land here."
            )
        })),
    )
        .into_response()
}

/// The query itself failed. Every `DbError` variant already carries its own
/// operator-facing remedy via `Display` — appending fixed connectivity advice on top,
/// as this handler once did, points a `TimestampOutOfRange` (a corrupt row, nothing to
/// do with connectivity) at the wrong system. `client_message` is what decides which
/// variants' text is safe to hand back verbatim; the ones that are not (an upstream
/// `sqlx`/migration error this crate did not compose) get a generic message here while
/// the real detail still reaches the operator, through the log line below rather than
/// the response body — the same asymmetry `health::healthz` already keeps by never
/// putting a live error's text in its response at all.
fn internal_error(err: &DbError, what: &'static str) -> Response {
    crate::error::log_db_error(err, what);
    (
        StatusCode::INTERNAL_SERVER_ERROR,
        Json(serde_json::json!({ "message": err.client_message() })),
    )
        .into_response()
}

pub(crate) fn to_card(row: PartRow) -> PartCard {
    let summary = row.summary;
    PartCard {
        id: summary.id,
        library: summary.library,
        revision: summary.revision,
        name: summary.name,
        part_number: summary.part_number,
        source_path: summary.source_path,
        triangle_count: summary.triangle_count,
        approximate: summary.approximate,
        source_hash: summary.source_hash,
        source_bytes: summary.source_bytes,
        stored_bytes: summary.stored_bytes,
        compressed: summary.compressed,
        source_format: row.source_format,
        image: row
            .image
            .map(|image| crate::images::card_image(summary.id, image)),
        image_count: row.image_count,
        directory: row.directory,
        storage_path: row.storage_path,
        file_root: row.root,
        created_at: summary.created_at,
        updated_at: summary.updated_at,
    }
}

/// An install-wide action only an admin may take (A38).
fn admin_only() -> Response {
    (
        StatusCode::FORBIDDEN,
        Json(serde_json::json!({ "message": "Only an admin can do that. Ask the person who runs this Lapidary." })),
    )
        .into_response()
}
