//! The port's wire shapes (A5). The routes themselves are `bin/lapidary-server`'s: this crate builds a
//! Router and never owns a socket, so the one thing that moves the app to another port lives with the
//! listeners it moves.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// The port the app answers on, and whether Settings may change it.
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct ServerPort {
    pub port: u16,
    /// The `deploy/.env` setting that fixes the port, when one does — `LAPIDARY_PORT` or
    /// `LAPIDARY_BIND` — and Settings then shows it instead of offering a change.
    pub locked_by: Option<String>,
}

#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct MovePort {
    pub port: u16,
}

/// The `instance_setting` key for how many imports run at once (A41), and the range offered: one is the
/// lightest, eight is past what the default 2 CPUs can use.
pub const IMPORT_WORKERS: &str = "import_workers";
pub const IMPORT_WORKERS_RANGE: std::ops::RangeInclusive<u16> = 1..=8;

/// How many files the job worker reads at once (A41), and whether Settings may change it. A change
/// restarts Lapidary, as a models folder change does.
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct ImportWorkers {
    pub workers: u16,
    /// `LAPIDARY_WORKER_CONCURRENCY` when `deploy/.env` fixes it.
    pub locked_by: Option<String>,
}

#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct SetImportWorkers {
    pub workers: u16,
}

/// The models folder (A6): where it is on the host, and whether the wizard and Settings may choose
/// another. Choosing one restarts Lapidary on it.
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct ModelsFolder {
    /// The folder on the host, when Lapidary knows it.
    pub path: Option<String>,
    /// Where Lapidary keeps its own files (pictures and the store) on the host, when known. Chosen in
    /// the wizard (A8): the store is copied there whole first.
    pub store: Option<String>,
    /// `LAPIDARY_MODELS_DIR` when `deploy/.env` fixes the folder.
    pub locked_by: Option<String>,
    /// `LAPIDARY_STORAGE_ROOT` when `deploy/.env` fixes where Lapidary's own files are (A8).
    pub store_locked_by: Option<String>,
    /// Whether this deployment mounts a browse root to choose from.
    pub can_choose: bool,
}

/// How this install is set up (H4), as the running process found it at start: the facts `deploy/.env` sets that
/// Settings showed nowhere else. Read-only, and for admins. The struct is the allowlist: a value that is not a field
/// here is never shown, and nothing here is read from the database URL or any other secret.
#[derive(Debug, Clone, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct InstallSettings {
    /// This build's version; the one row no variable sets.
    pub version: String,
    /// Who the server runs as (`LAPIDARY_UID`, `LAPIDARY_GID`, else whoever owns `deploy/`). 0 under rootless
    /// Podman, where the container's root is the person who started it.
    pub uid: u32,
    pub gid: u32,
    /// The CPUs the container may use (`LAPIDARY_CPUS`).
    pub cpus: Ceiling,
    /// The memory the container may use, in bytes (`LAPIDARY_MEMORY`).
    pub memory: Ceiling,
    /// What the models folder is chosen from, on the host (`LAPIDARY_BROWSE_ROOT`); `None` when nothing is
    /// mounted to choose from.
    pub browse_root: Option<String>,
    /// Whether the session cookie is sent over https only (`LAPIDARY_COOKIE_SECURE`).
    pub cookie_secure: bool,
    /// What the log records (`LAPIDARY_LOG`), as the server understood it.
    pub log: String,
    /// How long a job is held before another try may take it, in seconds (`LAPIDARY_JOB_LEASE_SECS`).
    pub job_lease_secs: u32,
    /// How often the worker looks for a job nothing woke it for, in seconds (`LAPIDARY_JOB_POLL_SECS`).
    pub job_poll_secs: u32,
}

/// A ceiling the container runs under, as its cgroup states it.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, TS)]
#[ts(export)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Ceiling {
    /// At most this many CPUs, or bytes.
    Limit { value: f64 },
    /// The cgroup says `max`.
    NoLimit,
    /// There is no cgroup v2 file to read it from (cgroup v1, or not in a container), so it is not known.
    Unknown,
}

/// One folder of the host, as the models-folder picker lists it.
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct HostFolders {
    pub path: String,
    /// The browse root: the top of what can be opened (A9).
    pub root: String,
    pub parent: Option<String>,
    /// The folders inside it, by name. Symbolic links are left out.
    pub folders: Vec<String>,
    /// Whether this folder can be the models folder.
    pub choosable: bool,
    /// Why it can't be opened or chosen, with what to run, when that is so.
    pub problem: Option<String>,
}

#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct ChooseModelsFolder {
    /// The models folder, or `null` to keep it.
    #[serde(default)]
    pub path: Option<String>,
    /// Lapidary's own files (A8), or `null` to keep them where they are.
    #[serde(default)]
    pub store: Option<String>,
}

/// New folder in the folder picker (A9): one folder named `name` inside `path`.
#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct MakeFolder {
    pub path: String,
    pub name: String,
}
