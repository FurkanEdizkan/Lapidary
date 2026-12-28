//! Starting a scan from the browser.
//!
//! This route walks nothing. It writes one `scan_directory` job row, and the job loop — in the same
//! process since S1, linking `lapidary-ingest` — does the walk and enqueues the per-file jobs into the
//! same batch. See `lapidary_ingest::scan`'s module doc for why the walk is a job.

use crate::AppState;
use crate::derive::{accept, internal_error, no_such_library};
use axum::extract::{Path, State};
use axum::response::Response;
use lapidary_core::{JobPayload, LibraryId};
use lapidary_db::PgParts;

/// `POST /api/libraries/{id}/scan` — walk the worker's ingest directory into this
/// library.
///
/// Answers `202` with `ScanAccepted { queued: 1 }`: the one `scan_directory` job. The
/// batch's `total` then climbs past 1 as the walk enqueues what it found, which is the
/// whole reason the walk uses `enqueue_into` rather than minting a batch of its own.
///
/// A library that does not exist is a `404`, as it is on the thumbnail sweep next door
/// and for the same reason: the walk would otherwise run, find files, enqueue them, and
/// fail every one of them against a library id that names nothing — a hundred and fifty
/// identical failures for one mistyped id. The probe is `PgParts::library_exists`, which was
/// `auto_thumbnail` until R3 dropped the setting and kept the question.
pub async fn scan(State(state): State<AppState>, Path(library): Path<LibraryId>) -> Response {
    match PgParts(state.db.clone()).library_exists(library).await {
        Ok(true) => {}
        Ok(false) => return no_such_library(),
        Err(err) => return internal_error(&err, "library lookup failed"),
    }
    accept(state.db, library, &[JobPayload::ScanDirectory]).await
}
