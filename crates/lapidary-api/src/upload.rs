//! Files into a library from a browser.
//!
//! `DATA.md` §5.2 sets the contract — BLAKE3 on the client before transferring, a probe
//! so a re-import moves only what is new, resumable chunks because a 2 GB file over a VPN
//! as one POST fails at 90%, and a server-side re-verification of the assembled bytes
//! because the client's hash is the dedup key for the whole store and a wrong one
//! silently attaches one library's part to another library's bytes.
//!
//! # Where the bytes land
//!
//! In the inbox, once (M4): `uploads/<the path the browser reported>`, or `name (2).stl` beside
//! it when a file is already there — an upload never replaces a file an earlier one wrote. The
//! worker then indexes it from there with `JobPayload::IngestInbox`, exactly as a scan indexes a
//! file in the owner's folders. Nothing goes into Lapidary's store and nothing is copied twice.
//! The only other file-shaped state is the partial upload, in `upload_dir`.
//!
//! An imported bundle is the exception, and on purpose: it is Lapidary's own export, not a part,
//! so it is kept in the store under its hash until its job has unpacked it into the inbox.
//!
//! # The session is the file
//!
//! There is no session table, no session id, no expiry sweep and no in-memory map. The
//! client computed the hash before transferring, so both sides already share one
//! identifier; the chunks append to `<upload_dir>/<library>/<blake3>.part`, and **that
//! file's length is the session state**. Resuming is `offset = length`, and a wrong
//! offset is answered with the length the server actually has rather than guessed at. An
//! api restart costs nothing if `upload_dir` is a volume and costs a re-transfer if it is
//! not, which is what a session table would have said with a schema attached.
//!
//! The hash goes through `BlobHash::parse_hex` — 64 characters, lowercase, hex — before
//! it reaches the filesystem, so there is no client string in that path to traverse with.
//! `source_path` never reaches a filesystem here at all; it is checked because it becomes
//! `part.source_path` and from there a `Content-Disposition` filename on the download
//! route.

use crate::AppState;
use crate::derive::{accept, internal_error, no_such_library};
use axum::Json;
use axum::body::Bytes;
use axum::extract::rejection::{BytesRejection, FailedToBufferBody};
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use lapidary_core::{
    ARCHIVE_EXTENSIONS, BlobHash, CAD_FORMATS, JobPayload, LibraryId, MESH_EXTENSIONS, cad_refusal,
    path_escapes, source_format,
};
use lapidary_db::{PgBlobs, PgParts, StoredBlobRow};
use lapidary_storage::{DerivativeStore, InboxWriter, StorageError};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use ts_rs::TS;

/// The largest a single chunk may be. Generous enough that a 2 GB file is 128 requests
/// rather than 2,000, small enough that a chunk lost to a dropped connection is a second
/// of transfer rather than a minute — and small enough that the api holding one whole
/// chunk in memory per concurrent upload is bounded well under the 512 MB the container
/// is capped at.
pub(crate) const MAX_CHUNK_BYTES: usize = 16 * 1024 * 1024;

/// The largest manifest either JSON route will read. See `lib.rs` where it is applied:
/// axum's 2 MB default is about 16,000 files, which a real parts library passes.
pub(crate) const MAX_MANIFEST_BYTES: usize = 8 * 1024 * 1024;

/// `DATA.md` §1.2's stated upper bound for a source file. Enforced on the staged file
/// rather than on a declared size because a declared size is a claim: a client that lies
/// about it still cannot append past this.
const MAX_UPLOAD_BYTES: u64 = 2 * 1024 * 1024 * 1024;

/// One file the client is offering: the path it will be known by, and the hash it claims
/// the bytes have.
#[derive(Debug, Clone, Deserialize, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct UploadFile {
    /// Relative to the folder that was dropped, `/`-separated — the browser's own
    /// `webkitRelativePath`. This is the `source_path` that gives the part its identity
    /// within the library, which is what makes an uploaded folder and a scanned folder
    /// the same thing in the database.
    pub path: String,
    pub blake3: BlobHash,
}

/// What the client is offering, whole. The probe and the commit take the same list — they
/// are the same question asked before and after the transfer — so they take the same
/// type rather than two that must be kept in step.
#[derive(Debug, Clone, Deserialize, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct UploadManifest {
    pub files: Vec<UploadFile>,
    /// Who made these, when the person said (C1): given to each part the upload files that has no creator. Only the
    /// commit reads it.
    #[serde(default)]
    #[ts(optional)]
    pub creator: Option<String>,
}

/// What the client has to do, per file, sorted into two answers (`DATA.md` §5.2).
///
/// There was a third, `needRows`, for bytes already in the store under another library or
/// path: their transfer was skipped and the worker read the stored copy. Since M4 there is no
/// stored copy to read — a file is wherever its owner keeps it — so every file a library does
/// not already hold is sent.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct UploadPlan {
    /// This library already indexes these bytes at this path. Nothing to send, nothing
    /// to commit.
    pub have: Vec<String>,
    /// Send these.
    pub need_bytes: Vec<String>,
}

/// How much of a staged file the server holds. The answer to a chunk, and the answer to
/// a rejected offset — a resuming client reads the same field either way.
#[derive(Debug, Clone, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ChunkAccepted {
    /// `number` on the wire, for the reason `PartSummary::source_bytes` gives: serde
    /// writes a JSON number and ts-rs would otherwise type a 64-bit integer as `bigint`,
    /// which `JSON.parse` never produces — so the client would compare an offset against
    /// a type it can never hold. The 2^53 ceiling this buys is far above the 2 GB one
    /// this route already enforces.
    #[ts(type = "number")]
    pub received: u64,
}

#[derive(Debug, Deserialize)]
pub struct ChunkQuery {
    offset: u64,
}

/// A manifest with nothing in it this library reads, refused before a byte moves.
///
/// Both routes call this, and the probe is the one that matters: it runs before a single byte is
/// transferred, so somebody who drops a folder of STEP assemblies is told at once rather than
/// after moving gigabytes and reading a failed job per file. The commit checks it again because
/// the probe is a courtesy a client can skip and this is the trust boundary.
///
/// **Only when the manifest holds no mesh at all**, which is the whole of this function's design.
/// Two wrong shapes were tried on the way here and both passed their tests.
///
/// Refusing a manifest that merely *contains* a B-rep file would upload nothing for a hobby corpus
/// of 400 meshes with one `.step` in it. (Until S4 it would also have failed every sync of a
/// watched folder holding one `.step` file, because the desktop agent sent a whole folder as one
/// manifest; the agent went in S4.)
///
/// Refusing only when *every* file is a B-rep file then never fires for a real folder drop:
/// `filesFromDrop` and `filesFromInput` (`web/src/lib/upload.ts`) send every file the browser
/// hands them, with no extension filter anywhere, so one `README.md` beside the assemblies is
/// enough to make a manifest "mixed" — and the up-front refusal this exists for would be skipped
/// in exactly the case it was written for.
///
/// So the question is whether there is a mesh to take. If there is, the manifest is taken and any
/// B-rep file in it is refused by its own job, with this same sentence, exactly as a scan refuses
/// one. If there is not, there is nothing to transfer and the refusal comes before the bytes do.
fn refuse_b_rep(manifest: &UploadManifest) -> Option<Response> {
    if manifest.files.iter().any(|file| {
        let format = source_format(&file.path);
        // An archive is opened by its job (A10), so it is something to take too.
        MESH_EXTENSIONS.contains(&format.as_str()) || ARCHIVE_EXTENSIONS.contains(&format.as_str())
    }) {
        return None;
    }
    let mut b_rep = manifest
        .files
        .iter()
        .filter(|file| CAD_FORMATS.contains(&source_format(&file.path).as_str()));
    let first = b_rep.next()?;
    let others = b_rep.count();
    let subject = if others == 0 {
        format!("Refused {:?}", first.path)
    } else {
        format!(
            "Refused {:?} and the {others} other file(s) in it this library cannot read",
            first.path
        )
    };
    Some(bad_request(format!(
        "{subject}: {}",
        cad_refusal(&source_format(&first.path))
    )))
}

/// `POST /api/libraries/{id}/uploads/probe` — which of these files does this library
/// still need, and which of those need their bytes.
pub async fn probe(
    State(state): State<AppState>,
    Path(library): Path<LibraryId>,
    Json(manifest): Json<UploadManifest>,
) -> Response {
    if let Err(response) = library_exists(&state, library).await {
        return response;
    }
    // Before the two queries, and long before a byte moves.
    if let Some(refusal) = refuse_b_rep(&manifest) {
        return refusal;
    }
    let blobs = PgBlobs(state.db.clone());
    // Two queries for the whole manifest, however many files it names.
    let files: Vec<(&str, BlobHash)> = manifest
        .files
        .iter()
        .map(|file| (file.path.as_str(), file.blake3))
        .collect();
    let held = match blobs.library_holds_each(library, &files).await {
        Ok(held) => held,
        Err(err) => return internal_error(&err, "upload probe failed"),
    };
    let mut plan = UploadPlan {
        have: Vec::new(),
        need_bytes: Vec::new(),
    };
    for (file, held) in manifest.files.into_iter().zip(held) {
        if held {
            plan.have.push(file.path);
        } else {
            plan.need_bytes.push(file.path);
        }
    }
    Json(plan).into_response()
}

/// `PUT /api/libraries/{id}/uploads/{blake3}?offset=N` — one chunk, appended.
///
/// `offset` is checked rather than trusted, and a mismatch is a `409` carrying the length
/// the server actually holds. A client that lost track of where it was is told; a client
/// that retried a chunk that had in fact landed is told that too, and does not duplicate
/// it. Nothing here is trusted to be right about the bytes — the assembled file is
/// verified against the hash at commit, and only then does anything enter the store.
pub async fn chunk(
    State(state): State<AppState>,
    Path((library, hex)): Path<(LibraryId, String)>,
    Query(query): Query<ChunkQuery>,
    body: Result<Bytes, BytesRejection>,
) -> Response {
    let hash = match BlobHash::parse_hex(&hex) {
        Ok(hash) => hash,
        Err(err) => return bad_request(err.to_string()),
    };
    // The size limit is `DefaultBodyLimit` on this route and not a length test here,
    // because a test here has already lost: reading the body to measure it is the memory
    // the limit exists to bound. What this arm does is replace the rejection's message.
    // axum answers "Failed to buffer the request body: length limit exceeded", which
    // names our framework rather than the caller's mistake and says nothing about what
    // to send instead.
    //
    // An earlier version kept a `body.len() > MAX_CHUNK_BYTES` check with the layer set
    // one byte above it, so that ours would fire "first". It fired for exactly one body
    // size and every genuinely oversized chunk got axum's line -- which a live 35 MB PUT
    // is what showed.
    let body = match body {
        Ok(body) => body,
        Err(rejection) => return refuse_chunk(&rejection),
    };

    let path = staged_path(&state.upload_dir, library, &hash);
    let offset = query.offset;
    let appended = tokio::task::spawn_blocking(move || append_chunk(&path, offset, &body)).await;
    match appended {
        Ok(Ok(received)) => Json(ChunkAccepted { received }).into_response(),
        Ok(Err(refusal)) => refusal.into_response(),
        Err(err) => {
            tracing::error!(error = %err, "the upload chunk writer panicked");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({
                    "message": "Could not store that chunk. Retry the upload; if it keeps \
                                failing, check the server's upload volume has space."
                })),
            )
                .into_response()
        }
    }
}

/// A chunk the server would not read at all.
///
/// Only one rejection is reachable in practice — the body over `MAX_CHUNK_BYTES` — but
/// the others (a client that hung up mid-body, an unreadable stream) are real and get a
/// sentence rather than being flattened into the size message, which would tell someone
/// whose connection dropped to send smaller chunks.
fn refuse_chunk(rejection: &BytesRejection) -> Response {
    let (status, message) = match rejection {
        BytesRejection::FailedToBufferBody(FailedToBufferBody::LengthLimitError(_)) => (
            StatusCode::PAYLOAD_TOO_LARGE,
            format!(
                "That chunk is larger than the {} MB limit. Send the file in smaller chunks.",
                MAX_CHUNK_BYTES / 1024 / 1024
            ),
        ),
        other => (
            StatusCode::BAD_REQUEST,
            format!("Could not read that chunk: {other}. Send it again."),
        ),
    };
    (status, Json(serde_json::json!({ "message": message }))).into_response()
}

/// Why a chunk was not appended. Separate from the handler so the blocking half can be
/// written as ordinary synchronous code and still say precisely what went wrong.
enum ChunkRefusal {
    WrongOffset { expected: u64, got: u64 },
    TooLarge,
    Io(std::io::Error),
}

impl IntoResponse for ChunkRefusal {
    fn into_response(self) -> Response {
        match self {
            // The length is in the body as `received`, the same field a successful chunk
            // answers with, so a resuming client reads one field rather than parsing a
            // sentence.
            ChunkRefusal::WrongOffset { expected, got } => (
                StatusCode::CONFLICT,
                Json(serde_json::json!({
                    "received": expected,
                    "message": format!(
                        "This upload is at byte {expected}, not {got}. Resume from \
                         {expected} — the `received` field is where to continue."
                    )
                })),
            )
                .into_response(),
            ChunkRefusal::TooLarge => (
                StatusCode::PAYLOAD_TOO_LARGE,
                Json(serde_json::json!({
                    "message": format!(
                        "That file is larger than the {} GB limit for a single source \
                         file.",
                        MAX_UPLOAD_BYTES / 1024 / 1024 / 1024
                    )
                })),
            )
                .into_response(),
            ChunkRefusal::Io(err) => {
                tracing::error!(error = %err, "could not append to a staged upload");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({
                        "message": "Could not store that chunk. Retry the upload; if it \
                                    keeps failing, check the server's upload volume has \
                                    space."
                    })),
                )
                    .into_response()
            }
        }
    }
}

/// Append one chunk to the staged file, refusing an offset that is not its current end.
///
/// Blocking, and called from `spawn_blocking` for the reason `download.rs` streams that
/// way: a 16 MB write is not something to do on a runtime thread that is also serving the
/// grid.
fn append_chunk(path: &std::path::Path, offset: u64, body: &[u8]) -> Result<u64, ChunkRefusal> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(ChunkRefusal::Io)?;
    }
    let held = match std::fs::metadata(path) {
        Ok(meta) => meta.len(),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => 0,
        Err(e) => return Err(ChunkRefusal::Io(e)),
    };
    if offset != held {
        return Err(ChunkRefusal::WrongOffset {
            expected: held,
            got: offset,
        });
    }
    if held + body.len() as u64 > MAX_UPLOAD_BYTES {
        return Err(ChunkRefusal::TooLarge);
    }
    let mut file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)
        .map_err(ChunkRefusal::Io)?;
    std::io::Write::write_all(&mut file, body).map_err(ChunkRefusal::Io)?;
    Ok(held + body.len() as u64)
}

/// `POST /api/libraries/{id}/uploads/commit` — verify what was staged, store it, and
/// queue the meshing.
///
/// One batch for the whole manifest, not one per file: a folder of 500 parts committed
/// file by file would give the grid 500 progress bars. That is also why the transfer has
/// to finish before anything is committed — the batch appears when the bytes are in, and
/// tracks the work that is left.
///
/// Every file is enqueued, including one whose bytes and path this library already holds.
/// The worker's `library_holds` short-circuit answers that with `Outcome::Skipped`
/// without parsing anything, which is the same answer a re-scan gives and keeps the
/// batch's total equal to the number of files the user actually dropped.
pub async fn commit(
    State(state): State<AppState>,
    axum::Extension(user): axum::Extension<crate::auth::CurrentUser>,
    Path(library): Path<LibraryId>,
    Json(manifest): Json<UploadManifest>,
) -> Response {
    if let Err(response) = library_exists(&state, library).await {
        return response;
    }
    // Every path first, before a single blob is written. A manifest with one bad path in
    // it is a mistake about the whole drop, and answering it after storing the first
    // four hundred files leaves the user to work out which ones landed.
    if let Some(bad) = manifest.files.iter().find(|f| path_escapes(&f.path)) {
        return bad_request(format!(
            "Refused the file path {:?}: a file's path must be relative to the folder you \
             dropped, and may not be absolute or contain `..`.",
            bad.path
        ));
    }
    // Again, for a client that did not probe.
    if let Some(refusal) = refuse_b_rep(&manifest) {
        return refusal;
    }

    let creator = manifest
        .creator
        .as_deref()
        .and_then(lapidary_db::creator_name);
    let jobs = match place_all(
        &state,
        library,
        &manifest.files,
        &user.username,
        creator.as_deref(),
    )
    .await
    {
        Ok(jobs) => jobs,
        Err(response) => return response,
    };
    accept(state.db, library, &jobs).await
}

/// Every file of a commit into the inbox, a few at a time, and the job that indexes each one.
///
/// Grouped by hash: two paths with the same bytes share one staged file, which goes only once
/// both are placed. A file the browser did not send — its staged file is missing — refuses the
/// whole commit before anything is placed or queued.
async fn place_all(
    state: &AppState,
    library: LibraryId,
    files: &[UploadFile],
    owner: &str,
    creator: Option<&str>,
) -> Result<Vec<JobPayload>, Response> {
    let mut by_hash: Vec<(BlobHash, Vec<String>)> = Vec::new();
    for file in files {
        match by_hash.iter_mut().find(|(hash, _)| *hash == file.blake3) {
            Some((_, paths)) => paths.push(file.path.clone()),
            None => by_hash.push((file.blake3, vec![file.path.clone()])),
        }
    }
    // Every file sent before any is placed, so a commit missing one places nothing and a retry
    // does not leave a second copy of the others beside the first.
    if let Some((_, paths)) = by_hash
        .iter()
        .find(|(hash, _)| !staged_path(&state.upload_dir, library, hash).exists())
    {
        return Err(not_sent(&paths[0]));
    }
    // As many at a time as there are cores, less one: hashing the copy is a commit's cost.
    let at_once = std::thread::available_parallelism()
        .map_or(1, |cores| cores.get().saturating_sub(1).max(1));
    let mut running = tokio::task::JoinSet::new();
    let mut placed: Vec<(String, String)> = Vec::new();
    let mut refused = None;
    for (hash, paths) in by_hash {
        while running.len() >= at_once {
            if let Some(result) = running.join_next().await {
                collect(result, &mut placed, &mut refused);
            }
        }
        if refused.is_some() {
            break;
        }
        let staged = staged_path(&state.upload_dir, library, &hash);
        let inbox = state.inbox_dir.clone();
        let under = format!("uploads/{owner}");
        running.spawn_blocking(move || place_staged(&inbox, &under, &staged, &hash, &paths));
    }
    while let Some(result) = running.join_next().await {
        collect(result, &mut placed, &mut refused);
    }
    if let Some(response) = refused {
        return Err(response);
    }
    // In the order the browser listed them, so the batch's jobs read as the drop did.
    Ok(files
        .iter()
        .filter_map(|file| {
            placed
                .iter()
                .position(|(source_path, _)| *source_path == file.path)
                .map(|at| placed.remove(at))
        })
        .map(|(source_path, path)| JobPayload::IngestInbox {
            path,
            source_path,
            creator: creator.map(str::to_owned),
        })
        .collect())
}

type Placements = Result<Vec<(String, String)>, Box<Response>>;

fn collect(
    result: Result<Placements, tokio::task::JoinError>,
    placed: &mut Vec<(String, String)>,
    refused: &mut Option<Response>,
) {
    match result {
        Ok(Ok(more)) => placed.extend(more),
        Ok(Err(response)) => {
            refused.get_or_insert(*response);
        }
        Err(error) => {
            tracing::error!(%error, "placing an uploaded file stopped");
            refused.get_or_insert(
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({
                        "message": "Placing an uploaded file stopped unexpectedly. Commit the upload again; the server log has the cause."
                    })),
                )
                    .into_response(),
            );
        }
    }
}

/// One staged file into the inbox at each of `paths` — `<under>/<path>`, where `under` is
/// `uploads/<the uploader>` (A2), or the next free name beside it — verified against `hash` on the
/// way, then the staged file removed. Answers each `(source path, inbox path)`.
fn place_staged(
    inbox: &std::path::Path,
    under: &str,
    staged: &std::path::Path,
    hash: &BlobHash,
    paths: &[String],
) -> Placements {
    if !staged.exists() {
        return Err(Box::new(not_sent(&paths[0])));
    }
    let writer = InboxWriter::open(inbox);
    let mut placed = Vec::with_capacity(paths.len());
    for path in paths {
        match writer.put_new_file(&format!("{under}/{path}"), staged, hash) {
            Ok(at) => placed.push((path.clone(), at.path)),
            // The staged bytes are not the file the browser hashed: they go, so the retry
            // sends them again.
            Err(err @ StorageError::HashMismatch { .. }) => {
                let _ = std::fs::remove_file(staged);
                return Err(Box::new(bad_request(err.to_string())));
            }
            Err(err) => {
                tracing::error!(error = %err, "could not place an uploaded file in the inbox");
                return Err(Box::new(
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        Json(serde_json::json!({ "message": err.to_string() })),
                    )
                        .into_response(),
                ));
            }
        }
    }
    if let Err(err) = std::fs::remove_file(staged) {
        tracing::warn!(
            path = %staged.display(),
            error = %err,
            "failed to remove a staged upload after placing it; it is now wasted disk"
        );
    }
    Ok(placed)
}

fn not_sent(path: &str) -> Response {
    (
        StatusCode::CONFLICT,
        Json(serde_json::json!({
            "message": format!(
                "The bytes for {path:?} have not been uploaded yet. Send the file's \
                 chunks before committing it."
            )
        })),
    )
        .into_response()
}

/// `POST /api/libraries/{id}/imports`'s body: a bundle already sent through the chunked upload.
#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct ImportRequest {
    pub blake3: BlobHash,
    /// The file's own name, which the batch names a refused bundle by.
    pub name: String,
}

/// `POST /api/libraries/{id}/imports` — store an uploaded bundle and queue the job that checks
/// and unpacks it (Phase 4 slice 2 spec §7).
///
/// The api does not open the archive: reading stored source bytes is the worker's, and
/// `download.rs` is this crate's one exception. So a file that is not a bundle is refused by its
/// job, in the batch the browser follows, before any part of it is written.
pub async fn import_bundle(
    State(state): State<AppState>,
    Path(library): Path<LibraryId>,
    Json(request): Json<ImportRequest>,
) -> Response {
    if let Err(response) = library_exists(&state, library).await {
        return response;
    }
    if request.name.is_empty() || request.name.contains('/') || path_escapes(&request.name) {
        return bad_request(format!(
            "Refused the bundle name {:?}: send the file's own name, with no folder in it.",
            request.name
        ));
    }
    let file = UploadFile {
        path: request.name.clone(),
        blake3: request.blake3,
    };
    // Always from this library's own staged upload, never from bytes the store already holds:
    // content addressing is not authorization, and a bundle's hash alone must not import another
    // library's export here.
    if let Err(response) = store_bundle(&state, library, &file).await {
        return response;
    }
    accept(
        state.db,
        library,
        &[JobPayload::ImportBundle {
            blake3: request.blake3,
            path: request.name,
        }],
    )
    .await
}

/// Move a staged bundle into Lapidary's store, and record it.
///
/// The `blob` row is the point of the second half. Between this commit and the worker's
/// job there are bytes on disk that no `part` references, and if that job fails
/// permanently nothing would ever reap them — the worker did not write them and must not
/// assume it may delete them. A row with `ref_count = 0` makes those bytes *known*: slice
/// 7's reference-counted reaper is defined over exactly that row, and an orphan with no
/// row at all is invisible to it forever. See the slice 6a design §4.2.
///
/// Order matters and is the same order ingest uses: bytes to disk, then the row. A
/// filesystem write cannot be rolled back by Postgres, so the bytes must be there before
/// anything is allowed to point at them. If the row fails the staged file is left alone,
/// so the client can commit again rather than re-transfer.
async fn store_bundle(
    state: &AppState,
    library: LibraryId,
    file: &UploadFile,
) -> Result<(), Response> {
    let staged = staged_path(&state.upload_dir, library, &file.blake3);
    if !staged.exists() {
        return Err(not_sent(&file.path));
    }

    // Hashing blocks, so it runs on the blocking pool instead of holding one of the runtime's
    // threads for the length of the file.
    let (root, path, expect) = (state.blob_root.clone(), staged.clone(), file.blake3);
    let put =
        tokio::task::spawn_blocking(move || DerivativeStore::open(&root).put_file(&path, &expect))
            .await
            .unwrap_or_else(|error| {
                Err(StorageError::Io {
                    path: staged.display().to_string(),
                    source: std::io::Error::other(error),
                })
            });
    let stored = match put {
        Ok(stored) => stored,
        Err(err) => {
            // A hash mismatch is the client's problem and the client's message: the
            // transfer corrupted, or the file changed under it. Everything else is ours.
            // Either way the staged file is removed — it is known-bad under this hash,
            // and leaving it means the retry resumes from the end of bytes that will
            // never verify.
            let _ = std::fs::remove_file(&staged);
            return Err(match err {
                StorageError::HashMismatch { .. } => bad_request(err.to_string()),
                other => {
                    tracing::error!(error = %other, "could not store an uploaded blob");
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        Json(serde_json::json!({ "message": other.to_string() })),
                    )
                        .into_response()
                }
            });
        }
    };

    if let Err(err) = PgBlobs(state.db.clone())
        .record_unreferenced(&StoredBlobRow {
            hash: stored.hash,
            size_bytes: stored.size_bytes,
            stored_bytes: stored.stored_bytes,
            zstd_level: stored.zstd_level,
        })
        .await
    {
        return Err(internal_error(&err, "recording an uploaded blob failed"));
    }

    // Best-effort, and warn-only for the reason ingest's reaps are: the bytes are safely
    // in the store and the user's file is committed, so a staged copy left behind is
    // wasted disk rather than a failure worth refusing the upload over. It is still worth
    // a line, because nothing else will ever look at that file.
    if let Err(err) = std::fs::remove_file(&staged) {
        tracing::warn!(
            path = %staged.display(),
            error = %err,
            "failed to remove a staged upload after committing it; it is now wasted disk"
        );
    }
    Ok(())
}

/// Where a library's partial upload of these bytes lives.
///
/// The hash has already been through `BlobHash::parse_hex`, so the file name is 64
/// characters of lowercase hex and cannot traverse. The library scopes the directory,
/// which is not an authorization check — Phase 1 has no principal — but removes the
/// question of two libraries uploading the same bytes interleaving into one partial file
/// and failing each other's verification.
fn staged_path(upload_dir: &std::path::Path, library: LibraryId, hash: &BlobHash) -> PathBuf {
    upload_dir
        .join(library.to_string())
        .join(format!("{}.part", hash.to_hex()))
}

/// The same existence probe `scan.rs` makes, for the same reason: without it a manifest
/// against a mistyped library id writes blobs, fails the enqueue on a foreign key, and
/// reports a database error for what is one wrong character in a URL.
async fn library_exists(state: &AppState, library: LibraryId) -> Result<(), Response> {
    match PgParts(state.db.clone()).library_exists(library).await {
        Ok(true) => Ok(()),
        Ok(false) => Err(no_such_library()),
        Err(err) => Err(internal_error(&err, "library lookup failed")),
    }
}

/// The client sent something this route cannot act on, and the message says what to send
/// instead. Every caller here already has a full sentence, so this only puts it in the
/// envelope the rest of the api uses.
fn bad_request(message: String) -> Response {
    (
        StatusCode::BAD_REQUEST,
        Json(serde_json::json!({ "message": message })),
    )
        .into_response()
}
