//! "This install" (H4): what shapes the running install that `deploy/.env` sets and Settings showed nowhere
//! else. Who it runs as, the container's CPU and memory ceilings, the browse root, cookie security, the log
//! level and the job timing.
//!
//! Built once at start from what the process actually uses, not from what was asked for: the uid after
//! `deploy/entrypoint.sh` dropped to it, the ceilings the cgroup enforces, the log filter as it was parsed,
//! the worker's timing after its defaults. `InstallSettings` is the allowlist, and the route is for admins.

use axum::extract::State;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::{Extension, Json, Router};
use lapidary_api::auth::CurrentUser;
use lapidary_api::server_port::{Ceiling, InstallSettings};
use lapidary_db::PgPool;
use std::sync::Arc;
use std::time::Duration;

/// Where cgroup v2 states the container's ceilings. Docker and Podman mount the container's own cgroup here.
const CPU_MAX: &str = "/sys/fs/cgroup/cpu.max";
const MEMORY_MAX: &str = "/sys/fs/cgroup/memory.max";

/// What this process runs under, read once. `browse_root` is the host path the models folder is chosen from,
/// when one is mounted; `log` is the filter as the subscriber parsed it.
pub fn read(
    worker: &lapidary_jobs::WorkerConfig,
    browse_root: Option<String>,
    log: String,
) -> InstallSettings {
    InstallSettings {
        version: env!("CARGO_PKG_VERSION").to_owned(),
        uid: rustix::process::getuid().as_raw(),
        gid: rustix::process::getgid().as_raw(),
        cpus: std::fs::read_to_string(CPU_MAX).map_or(Ceiling::Unknown, |text| cpus(&text)),
        memory: std::fs::read_to_string(MEMORY_MAX).map_or(Ceiling::Unknown, |text| memory(&text)),
        browse_root,
        cookie_secure: lapidary_api::auth::cookie_secure(),
        log,
        job_lease_secs: seconds(worker.lease),
        job_poll_secs: seconds(worker.poll_interval),
    }
}

/// `cpu.max` is `<quota> <period>` in microseconds, or `max <period>`: the CPUs are their ratio.
fn cpus(text: &str) -> Ceiling {
    let mut words = text.split_whitespace();
    let quota = words.next();
    let period = words.next().and_then(|word| word.parse::<f64>().ok());
    match (quota, period) {
        (Some("max"), _) => Ceiling::NoLimit,
        (Some(quota), Some(period)) if period > 0.0 => {
            quota
                .parse::<f64>()
                .map_or(Ceiling::Unknown, |quota| Ceiling::Limit {
                    value: quota / period,
                })
        }
        _ => Ceiling::Unknown,
    }
}

/// `memory.max` is a byte count, or `max`.
fn memory(text: &str) -> Ceiling {
    match text.trim() {
        "max" => Ceiling::NoLimit,
        bytes => bytes
            .parse::<f64>()
            .map_or(Ceiling::Unknown, |value| Ceiling::Limit { value }),
    }
}

fn seconds(duration: Duration) -> u32 {
    u32::try_from(duration.as_secs()).unwrap_or(u32::MAX)
}

/// `GET /api/settings/install`, signed in, answered to admins only.
pub fn routes(db: PgPool, install: InstallSettings) -> Router {
    Router::new()
        .route("/api/settings/install", get(show))
        .route_layer(axum::middleware::from_fn_with_state(
            db,
            lapidary_api::auth::require_user,
        ))
        .layer(axum::middleware::from_fn(lapidary_api::auth::same_origin))
        .with_state(Arc::new(install))
}

async fn show(
    State(install): State<Arc<InstallSettings>>,
    Extension(user): Extension<CurrentUser>,
) -> Response {
    if !user.is_admin {
        return refused(StatusCode::FORBIDDEN, ADMINS_ONLY);
    }
    Json(install.as_ref()).into_response()
}

const ADMINS_ONLY: &str = "Only an admin can see how this install is set up.";

fn refused(status: StatusCode, message: &str) -> Response {
    (status, Json(serde_json::json!({ "message": message }))).into_response()
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::http::Request;
    use tower::ServiceExt;

    fn person(is_admin: bool) -> CurrentUser {
        CurrentUser {
            id: lapidary_core::UserId::new(),
            username: "mara".to_owned(),
            display_name: None,
            is_admin,
        }
    }

    fn install() -> InstallSettings {
        read(
            &lapidary_jobs::WorkerConfig::default(),
            Some("/srv".to_owned()),
            "info".to_owned(),
        )
    }

    #[test]
    fn the_cgroup_says_a_ceiling_no_ceiling_or_nothing_readable() {
        assert_eq!(cpus("200000 100000\n"), Ceiling::Limit { value: 2.0 });
        assert_eq!(cpus("150000 100000"), Ceiling::Limit { value: 1.5 });
        assert_eq!(cpus("max 100000\n"), Ceiling::NoLimit);
        assert_eq!(cpus(""), Ceiling::Unknown);
        assert_eq!(cpus("200000 0"), Ceiling::Unknown);
        assert_eq!(cpus("lots 100000"), Ceiling::Unknown);
        assert_eq!(
            memory("3221225472\n"),
            Ceiling::Limit {
                value: 3_221_225_472.0
            }
        );
        assert_eq!(memory("max\n"), Ceiling::NoLimit);
        assert_eq!(memory("plenty"), Ceiling::Unknown);
    }

    /// The allowlist, as the browser receives it: exactly these keys, so a field added to the struct is a
    /// decision this test makes somebody take rather than something that leaks.
    #[test]
    fn only_the_allowlisted_rows_are_sent() {
        let sent = serde_json::to_value(install()).expect("serialises");
        let mut keys: Vec<&str> = sent
            .as_object()
            .expect("an object")
            .keys()
            .map(String::as_str)
            .collect();
        keys.sort_unstable();
        assert_eq!(
            keys,
            [
                "browseRoot",
                "cookieSecure",
                "cpus",
                "gid",
                "jobLeaseSecs",
                "jobPollSecs",
                "log",
                "memory",
                "uid",
                "version"
            ]
        );
        assert_eq!(sent["jobLeaseSecs"], 60, "the worker's default lease");
        assert_eq!(sent["jobPollSecs"], 5, "the worker's default poll");
        assert_eq!(sent["uid"], rustix::process::getuid().as_raw());
    }

    #[tokio::test]
    async fn an_admin_sees_it_and_a_member_is_refused() {
        let install = Arc::new(install());
        let admin = show(State(install.clone()), Extension(person(true))).await;
        assert_eq!(admin.status(), StatusCode::OK);
        let member = show(State(install), Extension(person(false))).await;
        assert_eq!(member.status(), StatusCode::FORBIDDEN);
    }

    #[sqlx::test(migrations = "../../crates/lapidary-db/migrations")]
    async fn nobody_signed_in_is_told_to_sign_in(pool: PgPool) {
        // Somebody has an account, so the answer is "sign in" rather than "set up first".
        lapidary_db::PgAccounts(pool.clone())
            .create("mara", None, "not-a-password-hash", true)
            .await
            .expect("an account");
        let answer = routes(pool, install())
            .oneshot(
                Request::get("/api/settings/install")
                    .body(Body::empty())
                    .expect("a request"),
            )
            .await
            .expect("an answer");
        assert_eq!(answer.status(), StatusCode::UNAUTHORIZED);
    }
}
