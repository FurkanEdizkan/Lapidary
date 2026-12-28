//! The job queue: PostgreSQL `FOR UPDATE SKIP LOCKED` plus `LISTEN`/`NOTIFY`, deliberately
//! with no Redis and no message broker. Workers take leases on jobs.
//!
//! A worker renews a job's lease every third of it while the job runs (P1, `worker::held`). A mesh
//! ingest takes about 200 ms, but a pack downloaded from a page or a compressed tar listed can take
//! minutes, and a lapsed lease lets the job be reclaimed and run again beside itself. A worker that
//! dies stops renewing, and its jobs are reclaimed once the lease runs out, as before.

use thiserror::Error;

mod handler;
mod policy;
mod worker;

pub use handler::{HandlerError, JobHandler};
pub use policy::{BACKOFF, Next, next_state};
pub use worker::{WorkerConfig, run};

#[derive(Debug, Error)]
pub enum JobsError {
    #[error(
        "The job queue is unreachable. Lapidary queues jobs in PostgreSQL itself, so this means the database connection is down, not a broker — check the `db` service."
    )]
    QueueUnavailable,
}
