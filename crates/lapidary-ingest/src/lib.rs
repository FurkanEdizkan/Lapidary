//! Ingest: the worker-only scan route.
//!
//! A separate crate from `lapidary-api`, not a module inside it. Task 9 first tried
//! putting `scan.rs` in `lapidary-api` behind `Role::Worker`, on the reasoning that a
//! runtime role check keeps the open path from ever *invoking* the kernel. That is true
//! at the route level, but the open path also must never *link* the kernel — the whole
//! reason `deploy/Containerfile`'s `SERVER_FEATURES` build arg splits the `api` and
//! `worker` images in the first place — and a runtime check cannot express that:
//! `lapidary-api` depending on `lapidary-cad` at all makes the `api` image link it,
//! whether or not `Role::Api` ever mounts the route that uses it. Splitting the crate is
//! what lets `xtask/src/layers.rs`'s `FORBIDDEN_PAIRS` forbid `lapidary-api ->
//! lapidary-cad` again, unconditionally, while this crate depends on it freely.
//!
//! Since S1 (2026-10-16) there is one process and no `worker` Cargo feature or
//! `LAPIDARY_ROLE`: `bin/lapidary-server` links this crate unconditionally and runs its job
//! loop in the same process as the API, and since R2 `lapidary-cad` is mesh parsers, one
//! measurer and two export writers, with no kernel. The crate boundary still stands,
//! because `FORBIDDEN_PAIRS` still keeps the open path (`lapidary-api`) off `lapidary-cad`.
//! The server serves the scan from `lapidary-api`'s own route; [`router`] here is mounted
//! by this crate's tests only.
//!
//! No `Role` type here, and (per `docs/ARCHITECTURE.md`) no dependency on `lapidary-api`
//! either: this crate has exactly one router, always fully mounted, and the caller
//! decides whether to include it at all.

mod archive;
mod derive;
mod handler;
mod import;
mod link;
pub mod reap;
mod scan;
mod seed;

pub use handler::{Pause, WorkerHandler};
pub use seed::seed_examples;

use axum::Router;
use axum::routing::post;
use lapidary_db::PgPool;
use std::path::PathBuf;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    /// The read-only mounted ingest directory `scan` walks. Never a hardcoded container
    /// path: tests point it at a `TempDir`, and `deploy/compose.yaml` (Task 12) supplies
    /// the real `/ingest` mount.
    pub ingest_dir: PathBuf,
    /// Lapidary's own store.
    pub blob_root: PathBuf,
}

/// Build the ingest router. Always mounts `/api/libraries/{id}/scan` — there is no
/// internal role gate to bypass, because mounting this router at all is the caller's
/// decision. Since S1 nothing in `bin/lapidary-server` merges it: the one process serves
/// the scan from `lapidary-api`, and this router is mounted by `tests/scan.rs`.
pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/api/libraries/{id}/scan", post(scan::scan))
        .with_state(state)
}
