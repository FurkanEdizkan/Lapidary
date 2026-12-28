//! C2: browsing by creator over HTTP. Lena (the test account, an admin) owns the seeded library and a bracket by Fotis
//! Mint; Mira is a second, ordinary account with her own session and a creator of her own.

mod common;
use axum::body::Body;
use axum::http::{Request, StatusCode, header};
use lapidary_api::{AppState, router};
use lapidary_core::{BlobHash, LibraryId, MeshMeasurements, PartId, UserId};
use lapidary_db::{IngestRequest, PgCreators, PgIngest, StoredBlobRow};
use serde_json::{Value, json};
use tower::ServiceExt;

const LENAS: &str = "01931b6e-0000-7000-8000-000000000001";
const MIRA: uuid::Uuid = uuid::uuid!("01931b6e-0000-7000-8000-00000000b002");
const MIRAS_TOKEN: [u8; 32] = [0x6b; 32];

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

async fn send(
    pool: &sqlx::PgPool,
    as_mira: bool,
    method: &str,
    uri: &str,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut request = Request::builder().method(method).uri(uri);
    if as_mira {
        request = request.header(
            header::COOKIE,
            format!(
                "{}={}",
                lapidary_api::auth::COOKIE,
                MIRAS_TOKEN
                    .iter()
                    .map(|b| format!("{b:02x}"))
                    .collect::<String>()
            ),
        );
    }
    if body.is_some() {
        request = request.header(header::CONTENT_TYPE, "application/json");
    }
    let app = if as_mira {
        router(state(pool))
    } else {
        common::router(state(pool))
    };
    let response = app
        .oneshot(
            request
                .body(body.map_or(Body::empty(), |b| Body::from(b.to_string())))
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

async fn lenas_bracket(pool: &sqlx::PgPool) -> PartId {
    let bytes = b"solid bracket_lp_1042_03\nendsolid bracket_lp_1042_03\n";
    PgIngest(pool.clone())
        .record(IngestRequest {
            origin: lapidary_core::RevisionOrigin::Ingest,
            library: LibraryId::from_uuid(uuid::Uuid::parse_str(LENAS).expect("uuid")),
            name: "Bracket, LP-1042-03",
            source_path: "brackets/bracket-lp-1042-03.stl",
            folder: None,
            storage_path: Some("brackets/bracket-lp-1042-03.stl"),
            root: lapidary_core::FileRoot::Library,
            mtime_ns: Some(1),
            blob: &StoredBlobRow {
                hash: BlobHash::from_bytes(*blake3::hash(bytes).as_bytes()),
                size_bytes: bytes.len() as u64,
                stored_bytes: bytes.len() as u64,
                zstd_level: 0,
            },
            measurements: Some(&MeshMeasurements {
                bbox_mm: [61.0, 42.0, 18.5],
                triangle_count: 48_112,
                surface_area_mm2: 9_804.25,
                volume_mm3: Some(21_478.5),
                is_watertight: true,
            }),
            provenance: lapidary_core::MeasurementProvenance::TESSELLATED,
            format: "stl",
        })
        .await
        .expect("Lena's bracket")
}

async fn mira(pool: &sqlx::PgPool) {
    sqlx::query(
        "INSERT INTO app_user (id, username, display_name, password_hash) \
         VALUES ($1, 'mira.okafor', 'Mira Okafor', 'not-a-password-hash')",
    )
    .bind(MIRA)
    .execute(pool)
    .await
    .expect("Mira");
    sqlx::query(
        "INSERT INTO session (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 day')",
    )
    .bind(&blake3::hash(&MIRAS_TOKEN).as_bytes()[..])
    .bind(MIRA)
    .execute(pool)
    .await
    .expect("Mira's session");
}

/// Lena's bracket, by Fotis Mint, set the way the part page sets it; and the creator's id, from the part page.
async fn by_fotis(pool: &sqlx::PgPool) -> (PartId, String) {
    common::ensure_session(pool).await;
    let part = lenas_bracket(pool).await;
    let (status, _) = send(
        pool,
        false,
        "PUT",
        &format!("/api/parts/{part}/creator"),
        Some(json!({ "name": "Fotis Mint" })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, detail) = send(pool, false, "GET", &format!("/api/parts/{part}"), None).await;
    let creator = detail["creatorId"]
        .as_str()
        .expect("the owner gets the creator's id")
        .to_owned();
    (part, creator)
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn the_facets_the_grid_and_the_index_take_a_creator(pool: sqlx::PgPool) {
    let (part, fotis) = by_fotis(&pool).await;
    let (status, facets) = send(
        &pool,
        false,
        "GET",
        &format!("/api/libraries/{LENAS}/facets"),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        facets["creators"],
        json!([{ "value": fotis, "count": 1, "label": "Fotis Mint" }])
    );
    // The creator narrows the other groups and never its own.
    let (_, nobodys) = send(
        &pool,
        false,
        "GET",
        &format!("/api/libraries/{LENAS}/facets?creator=none"),
        None,
    )
    .await;
    assert_eq!(nobodys["formats"], json!([]));
    assert_eq!(nobodys["creators"], facets["creators"]);
    let ids = |page: &Value| -> Vec<String> {
        page["parts"]
            .as_array()
            .expect("parts")
            .iter()
            .map(|card| card["id"].as_str().expect("an id").to_owned())
            .collect()
    };
    let grid = |creator: &str| format!("/api/libraries/{LENAS}/parts?creator={creator}");
    assert_eq!(
        ids(&send(&pool, false, "GET", &grid(&fotis), None).await.1),
        vec![part.to_string()]
    );
    assert_eq!(
        ids(&send(&pool, false, "GET", &grid("none"), None).await.1),
        Vec::<String>::new()
    );
    assert_eq!(
        ids(&send(
            &pool,
            false,
            "GET",
            &format!("{}&q=bracket", grid("none")),
            None
        )
        .await
        .1),
        Vec::<String>::new()
    );
    // Neither an id nor `none` is refused, not read as no filter.
    assert_eq!(
        send(&pool, false, "GET", &grid("fotis"), None).await.0,
        StatusCode::BAD_REQUEST
    );
    assert_eq!(
        send(
            &pool,
            false,
            "GET",
            &format!("/api/libraries/{LENAS}/facets?creator=fotis"),
            None
        )
        .await
        .0,
        StatusCode::BAD_REQUEST
    );
    assert_eq!(
        send(
            &pool,
            false,
            "GET",
            &format!("/api/libraries/{LENAS}/creators"),
            None
        )
        .await
        .1,
        json!([{ "id": fotis, "name": "Fotis Mint", "count": 1 }])
    );
    // The dashboard's creator tile counts the same.
    let (status, board) = send(
        &pool,
        false,
        "POST",
        "/api/dashboard/resolve",
        Some(json!({ "widgets": [{ "key": "c", "widget": { "kind": "facet", "library": LENAS, "facet": "creator", "limit": 8 } }] })),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{board}");
    assert_eq!(
        board["results"][0]["result"]["value"]["value"], facets["creators"],
        "{board}"
    );
    // A saved filter keeps a creator.
    let (status, _) = send(
        &pool,
        false,
        "POST",
        &format!("/api/libraries/{LENAS}/filters"),
        Some(json!({ "name": "Fotis Mint's", "search": { "creator": fotis } })),
    )
    .await;
    assert!(status.is_success(), "{status}");
    let (_, saved) = send(
        &pool,
        false,
        "GET",
        &format!("/api/libraries/{LENAS}/filters"),
        None,
    )
    .await;
    assert_eq!(saved[0]["search"], json!({ "creator": fotis }));
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_creator_is_its_owners_alone(pool: sqlx::PgPool) {
    let (part, fotis) = by_fotis(&pool).await;
    mira(&pool).await;
    let miras = PgCreators(pool.clone())
        .resolve(UserId::from_uuid(MIRA), "Loot Studios")
        .await
        .expect("resolves")
        .expect("a name")
        .as_uuid()
        .to_string();

    // Mira has no library here to save a filter in; Lena saving one on Mira's creator is the same 404.
    let (status, _) = send(
        &pool,
        false,
        "POST",
        &format!("/api/libraries/{LENAS}/filters"),
        Some(json!({ "name": "Loot Studios'", "search": { "creator": miras } })),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    for (method, uri, body) in [
        ("GET", format!("/api/creators/{fotis}"), None),
        (
            "PATCH",
            format!("/api/creators/{fotis}"),
            Some(json!({ "name": "Mira's now" })),
        ),
        (
            "POST",
            format!("/api/creators/{fotis}/merge"),
            Some(json!({ "into": miras })),
        ),
        // Her own creator into Lena's: the id in the body is checked too.
        (
            "POST",
            format!("/api/creators/{miras}/merge"),
            Some(json!({ "into": fotis })),
        ),
        ("GET", format!("/api/libraries/{LENAS}/creators"), None),
        ("GET", "/api/creators/not-a-creator".to_owned(), None),
    ] {
        let (status, _) = send(&pool, true, method, &uri, body).await;
        assert_eq!(status, StatusCode::NOT_FOUND, "{method} {uri}");
    }
    // An admin manages accounts, not other people's creators.
    assert_eq!(
        send(&pool, false, "GET", &format!("/api/creators/{miras}"), None)
            .await
            .0,
        StatusCode::NOT_FOUND
    );
    // Nothing changed.
    let (status, lenas) = send(&pool, false, "GET", &format!("/api/creators/{fotis}"), None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        lenas,
        json!({ "id": fotis, "name": "Fotis Mint", "aliases": ["fotis mint"], "sites": [], "parts": 1 })
    );
    assert_eq!(
        send(&pool, true, "GET", &format!("/api/creators/{miras}"), None)
            .await
            .0,
        StatusCode::OK
    );

    // A part shared with her shows its creator's name, and not the creator, which stays Lena's.
    let (status, _) = send(
        &pool,
        false,
        "PUT",
        &format!("/api/parts/{part}/shares"),
        Some(json!({ "everyone": false, "people": [MIRA] })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (status, detail) = send(&pool, true, "GET", &format!("/api/parts/{part}"), None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(detail["creator"], json!("Fotis Mint"));
    assert_eq!(detail.get("creatorId"), None);
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_creator_is_renamed_and_merged_over_http(pool: sqlx::PgPool) {
    let (part, fotis) = by_fotis(&pool).await;
    let creator = |id: &str| format!("/api/creators/{id}");
    let (status, renamed) = send(
        &pool,
        false,
        "PATCH",
        &creator(&fotis),
        Some(json!({ "name": " Fotis Miniatures " })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(renamed["name"], json!("Fotis Miniatures"));
    assert_eq!(
        renamed["aliases"],
        json!(["fotis miniatures", "fotis mint"])
    );
    let (_, found) = send(
        &pool,
        false,
        "GET",
        &format!("/api/libraries/{LENAS}/parts?q=miniatures"),
        None,
    )
    .await;
    assert_eq!(found["parts"][0]["id"], json!(part.to_string()));

    let lena = UserId::from_uuid(common::USER);
    let twin = PgCreators(pool.clone())
        .resolve(lena, "FotisMint")
        .await
        .expect("resolves")
        .expect("a name")
        .as_uuid()
        .to_string();
    // A name another creator answers to is a merge.
    let (status, taken) = send(
        &pool,
        false,
        "PATCH",
        &creator(&fotis),
        Some(json!({ "name": "fotismint" })),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(taken["creator"], json!(twin));
    assert_eq!(
        send(
            &pool,
            false,
            "PATCH",
            &creator(&fotis),
            Some(json!({ "name": "  " }))
        )
        .await
        .0,
        StatusCode::BAD_REQUEST
    );
    assert_eq!(
        send(
            &pool,
            false,
            "POST",
            &format!("{}/merge", creator(&fotis)),
            Some(json!({ "into": fotis }))
        )
        .await
        .0,
        StatusCode::BAD_REQUEST
    );

    let (status, _) = send(
        &pool,
        false,
        "POST",
        &format!("{}/merge", creator(&twin)),
        Some(json!({ "into": fotis })),
    )
    .await;
    assert_eq!(status, StatusCode::NO_CONTENT);
    assert_eq!(
        send(&pool, false, "GET", &creator(&twin), None).await.0,
        StatusCode::NOT_FOUND
    );
    // An import under the merged-away name lands on the survivor.
    assert_eq!(
        PgCreators(pool.clone())
            .resolve(lena, "fotismint")
            .await
            .expect("resolves")
            .map(|c| c.as_uuid().to_string()),
        Some(fotis)
    );
}
