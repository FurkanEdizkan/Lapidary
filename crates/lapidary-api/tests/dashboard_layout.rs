//! H5: a dashboard per person. `GET` and `PUT /api/dashboard/layout` keep one layout for each account, as the web
//! sent it once it is a version-1 object of at most 64 KiB; until somebody changes theirs there is none, and the page
//! draws the default.

use axum::body::Body;
use axum::http::{Request, StatusCode, header};
use lapidary_api::{AppState, router};
use serde_json::{Value, json};
use tower::ServiceExt;

const LENA: uuid::Uuid = uuid::uuid!("01931b6e-0000-7000-8000-00000000c001");
const MIRA: uuid::Uuid = uuid::uuid!("01931b6e-0000-7000-8000-00000000c002");
const OSKAR: uuid::Uuid = uuid::uuid!("01931b6e-0000-7000-8000-00000000c003");

fn state(pool: &sqlx::PgPool) -> AppState {
    AppState {
        db: pool.clone(),
        blob_root: "/nonexistent-blob-root".into(),
        upload_dir: "/nonexistent-upload-dir".into(),
        host_storage_root: None,
        ingest_dir: "/nonexistent-ingest".into(),
        inbox_dir: "/nonexistent-inbox".into(),
        host_ingest_root: None,
        host_inbox_root: None,
        touches: Default::default(),
    }
}

/// An account with a session, whose token is its id's last byte repeated.
async fn person(pool: &sqlx::PgPool, id: uuid::Uuid, username: &str) {
    sqlx::query(
        "INSERT INTO app_user (id, username, display_name, password_hash) VALUES ($1, $2, $2, 'not-a-password-hash')",
    )
    .bind(id)
    .bind(username)
    .execute(pool)
    .await
    .expect("an account");
    sqlx::query(
        "INSERT INTO session (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 day')",
    )
    .bind(&blake3::hash(&token(id)).as_bytes()[..])
    .bind(id)
    .execute(pool)
    .await
    .expect("a session");
}

fn token(id: uuid::Uuid) -> [u8; 32] {
    [id.as_bytes()[15]; 32]
}

/// As `who`, with a raw body: the size refusal has to see more bytes than any JSON helper would send.
async fn call(
    pool: &sqlx::PgPool,
    who: uuid::Uuid,
    method: &str,
    body: Option<String>,
) -> (StatusCode, Value) {
    let cookie = format!(
        "{}={}",
        lapidary_api::auth::COOKIE,
        token(who)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>()
    );
    let mut request = Request::builder()
        .method(method)
        .uri("/api/dashboard/layout")
        .header(header::COOKIE, cookie);
    if body.is_some() {
        request = request.header(header::CONTENT_TYPE, "application/json");
    }
    let response = router(state(pool))
        .oneshot(
            request
                .body(body.map_or(Body::empty(), Body::from))
                .expect("request"),
        )
        .await
        .expect("responds");
    let status = response.status();
    let bytes = axum::body::to_bytes(response.into_body(), 1 << 20)
        .await
        .expect("body");
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

fn layout_with(widget_key: &str) -> Value {
    json!({
        "version": 1,
        "groups": [{ "id": "g1", "name": "Workshop" }],
        "widgets": [{
            "key": widget_key,
            "widget": { "kind": "instanceStorage" },
            "group": "g1", "x": 0, "y": 0, "w": 4, "h": 2,
            "libraryName": null
        }]
    })
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn two_people_keep_two_layouts_and_a_third_has_none_yet(pool: sqlx::PgPool) {
    person(&pool, LENA, "lena.kowalski").await;
    person(&pool, MIRA, "mira.okafor").await;
    person(&pool, OSKAR, "oskar.lind").await;

    for (who, key) in [(LENA, "storage-lena"), (MIRA, "storage-mira")] {
        let (status, body) = call(&pool, who, "PUT", Some(layout_with(key).to_string())).await;
        assert_eq!(status, StatusCode::NO_CONTENT, "{body}");
    }
    for (who, key) in [(LENA, "storage-lena"), (MIRA, "storage-mira")] {
        let (status, body) = call(&pool, who, "GET", None).await;
        assert_eq!(status, StatusCode::OK, "{body}");
        assert_eq!(body["layout"], layout_with(key), "{body}");
    }
    let (status, body) = call(&pool, OSKAR, "GET", None).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(
        body["layout"],
        Value::Null,
        "nobody arranged Oskar's, so the page draws the default: {body}"
    );
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_layout_is_kept_as_sent_once_it_is_a_version_one_object_of_at_most_64_kib(
    pool: sqlx::PgPool,
) {
    person(&pool, LENA, "lena.kowalski").await;

    // Fields this build does not know are kept: the web's `sanitise` is the gate on shape, not this route.
    let mut sent = layout_with("storage-1");
    sent["arrangedOn"] = json!("2026-12-28");
    let (status, body) = call(&pool, LENA, "PUT", Some(sent.to_string())).await;
    assert_eq!(status, StatusCode::NO_CONTENT, "{body}");
    assert_eq!(call(&pool, LENA, "GET", None).await.1["layout"], sent);

    for (refused, why) in [
        ("[1, 2, 3]".to_owned(), "an array"),
        (
            json!({ "version": 2, "widgets": [] }).to_string(),
            "another version",
        ),
        (json!({ "widgets": [] }).to_string(), "no version"),
        ("{\"version\": 1,".to_owned(), "not JSON"),
    ] {
        let (status, body) = call(&pool, LENA, "PUT", Some(refused)).await;
        assert!(status.is_client_error(), "{why} was kept: {status}");
        assert!(
            body["message"].as_str().is_some_and(|m| !m.is_empty()),
            "{why} said nothing: {body}"
        );
    }
    let mut big = layout_with("storage-1");
    big["padding"] = json!("x".repeat(64 * 1024));
    let (status, body) = call(&pool, LENA, "PUT", Some(big.to_string())).await;
    assert_eq!(status, StatusCode::PAYLOAD_TOO_LARGE, "{body}");

    // None of the refusals touched what was kept.
    assert_eq!(call(&pool, LENA, "GET", None).await.1["layout"], sent);
}
