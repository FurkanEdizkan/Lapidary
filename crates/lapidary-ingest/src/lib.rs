//! Ingest: the job handler that reads, hashes, measures and files a model, and the walk a scan
//! starts.
//!
//! A separate crate from `lapidary-api` so that `xtask/src/layers.rs`'s `FORBIDDEN_PAIRS` can keep
//! the open path off `lapidary-cad` unconditionally while this crate depends on it freely. Since S1
//! (2026-10-16) `bin/lapidary-server` links this crate into the one process and runs its job loop
//! beside the API. It has no routes: a scan is started by `lapidary-api`'s own route, which enqueues a
//! `scan_directory` job (H2 removed this crate's unscoped router, which nothing mounted).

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
