//! `import_link` (F3): a model from the page a person pasted, through ordinary ingest. The sites are
//! a fixture server in the shapes `lapidary-sites`' own tests use; the bytes are real fixtures, so the
//! parse, the measurement and the picture's normalize all run for real.

use axum::Json;
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use lapidary_core::{BatchId, JobId, LibraryId, Outcome};
use lapidary_db::{JobRow, PgParts, PgSiteKeys};
use lapidary_ingest::WorkerHandler;
use lapidary_jobs::{HandlerError, JobHandler};
use lapidary_sites::Sites;
use serde_json::{Value, json};
use sqlx::PgPool;
use std::net::Ipv4Addr;

const STL: &[u8] = include_bytes!("../../../fixtures/bracket-lp-1042-03.stl");
/// What the owner saves over an imported file with.
const CUBE: &[u8] = include_bytes!("../../../fixtures/cube.stl");
/// The same file name re-exported by its creator: other bytes, a revision.
const STL_V2: &[u8] = include_bytes!("../../../fixtures/spacer-lp-2001-00.stl");
const PICTURE: &[u8] = include_bytes!("../../../fixtures/bracket-lp-1042-03.thumb.webp");
const PRINTABLES: &str = "https://www.printables.com/model/482910-motorcycle-throttle-stop";

fn seeded() -> LibraryId {
    LibraryId::from_uuid(
        "01931b6e-0000-7000-8000-000000000001"
            .parse()
            .expect("uuid"),
    )
}

fn job(url: &str) -> JobRow {
    JobRow {
        id: JobId::new(),
        batch_id: BatchId::new(),
        library_id: seeded(),
        kind: "import_link".to_owned(),
        payload: json!({ "url": url, "path": url }),
        attempts: 1,
        max_attempts: 3,
    }
}

async fn serve(stls: Value) -> String {
    serve_versions(stls, &[STL]).await
}

/// The site, answering each download of a file with the next of `versions`, and the last for good.
async fn serve_versions(stls: Value, versions: &'static [&'static [u8]]) -> String {
    let asked = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
    serve_with(stls, move |_| {
        let n = asked.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
        Some(versions[n.min(versions.len() - 1)].to_vec())
    })
    .await
}

/// The site, answering a download of file `id` with what `file` gives for it, and 404 when it gives nothing.
async fn serve_with(
    stls: Value,
    file: impl Fn(&str) -> Option<Vec<u8>> + Clone + Send + Sync + 'static,
) -> String {
    let listener = tokio::net::TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
        .await
        .expect("port");
    let base = format!(
        "http://127.0.0.1:{}",
        listener.local_addr().expect("addr").port()
    );
    let b = base.clone();
    let app = axum::Router::new()
        .route(
            "/printables/graphql/",
            post(move |Json(body): Json<Value>| {
                let (b, stls) = (b.clone(), stls.clone());
                async move {
                    let query = body["query"].as_str().unwrap_or_default();
                    Json(if query.contains("getDownloadLink") {
                        json!({"data": {"getDownloadLink": {"ok": true, "output": {"link": format!("{b}/files/{}", body["variables"]["id"].as_str().unwrap_or_default())}}}})
                    } else {
                        json!({"data": {"print": {
                            "id": "482910", "name": "Motorcycle Throttle Stop", "slug": "motorcycle-throttle-stop",
                            "summary": "After the original Go-Cruise.",
                            "license": {"name": "Creative Commons — Attribution"},
                            "user": {"publicUsername": "3Diocrity"},
                            "tags": [{"name": "Motorcycles"}, {"name": "cruisecontrol"}],
                            "images": [{"filePath": "media/prints/482910/images/go-cruise.webp"}, {"filePath": "media/prints/482910/images/fitted.webp"}],
                            "stls": stls
                        }}})
                    })
                }
            }),
        )
        .route("/printables-media/{*path}", get(|| async { ([(header::CONTENT_TYPE, "image/webp")], PICTURE) }))
        .route(
            "/files/{id}",
            get(move |axum::extract::Path(id): axum::extract::Path<String>| {
                let answer = file(&id);
                async move {
                    match answer {
                        Some(bytes) => bytes.into_response(),
                        None => StatusCode::NOT_FOUND.into_response(),
                    }
                }
            }),
        )
        .route("/thingiverse/{*path}", get(|_: HeaderMap| async { (StatusCode::UNAUTHORIZED, "{}").into_response() }))
        // The same maker on MyMiniFactory, spelt their way there (C1).
        .route(
            "/mmf/api/v2/objects/{id}",
            get({
                let b = base.clone();
                move || {
                    let b = b.clone();
                    async move {
                        Json(json!({
                            "id": 90210, "url": "https://www.myminifactory.com/object/3d-print-throttle-lock-90210",
                            "name": "Throttle Lock", "description": "A lock for the throttle stop.",
                            "license": "Download - Share - Credit", "tags": ["motorcycle"],
                            "categories": {"total_count": 0, "items": []},
                            "designer": {"id": 31337, "username": "3diocrity", "name": "3DIOCRITY "},
                            "images": [],
                            "files": {"total_count": 1, "items": [{"id": 141115, "filename": "throttle-lock.stl", "size": "35", "download_url": format!("{b}/files/141115")}]}
                        }))
                    }
                }
            }),
        );
    tokio::spawn(async move {
        let _ = axum::serve(listener, app).await;
    });
    base
}

/// Make `ayse` and give her the seeded library, so a page's creator has somebody to belong to (A3).
async fn owned_by_ayse(pool: &PgPool) -> uuid::Uuid {
    let owner = uuid::Uuid::now_v7();
    sqlx::query(
        "INSERT INTO app_user (id, username, display_name, password_hash) VALUES ($1, 'ayse', 'Ayşe Kaya', 'x')",
    )
    .bind(owner)
    .execute(pool)
    .await
    .expect("an account");
    sqlx::query("UPDATE library SET owner_id = $1 WHERE id = $2")
        .bind(owner)
        .bind(seeded().as_uuid())
        .execute(pool)
        .await
        .expect("hers");
    owner
}

fn handler(pool: &PgPool, root: &std::path::Path, base: &str) -> WorkerHandler {
    WorkerHandler {
        db: pool.clone(),
        ingest_dir: root.join("ingest"),
        inbox_dir: root.join("inbox"),
        blob_root: root.to_path_buf(),
        pause: None,
        sites: Sites::local(base),
    }
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_printables_link_files_its_mesh_with_its_page_and_imports_again_as_a_rescan(
    pool: PgPool,
) {
    let root = tempfile::tempdir().expect("temp dir");
    let base = serve(json!([
        {"id": "2080405", "name": "Go-Cruise.stl", "fileSize": STL.len()},
        {"id": "2080406", "name": "Go-Cruise.f3d", "fileSize": 900}
    ]))
    .await;
    let worker = handler(&pool, root.path(), &base);

    assert_eq!(
        worker.handle(&job(PRINTABLES)).await.expect("imports"),
        Outcome::Ingested
    );
    let path = "printables/3Diocrity/Motorcycle Throttle Stop/Go-Cruise.stl";
    let part: uuid::Uuid = sqlx::query_scalar("SELECT id FROM part WHERE source_path = $1")
        .bind(path)
        .fetch_one(&pool)
        .await
        .expect("the mesh is a part; the .f3d is not");
    let part = lapidary_core::PartId::from_uuid(part);
    // (e) Written once into the inbox, under Lapidary's own `imports/`, and indexed from there.
    let inbox = root.path().join("inbox/imports").join(path);
    assert_eq!(std::fs::read(&inbox).expect("in the inbox"), STL);
    let (file_root, stored): (String, String) =
        sqlx::query_as("SELECT root, storage_path FROM file f JOIN revision r ON r.id = f.revision_id WHERE r.part_id = $1")
            .bind(part.as_uuid())
            .fetch_one(&pool)
            .await
            .expect("the file row");
    assert_eq!(
        (file_root.as_str(), stored),
        ("inbox", format!("imports/{path}"))
    );
    assert!(
        !root.path().join("libraries").exists(),
        "nothing went into the store"
    );
    let parts = PgParts(pool.clone());
    let sources = parts.part_sources(part).await.expect("sources");
    assert_eq!(sources.len(), 1);
    assert_eq!(sources[0].vendor.as_deref(), Some("Printables"));
    assert_eq!(sources[0].external_id.as_deref(), Some("482910"));
    assert_eq!(
        sources[0].license.as_deref(),
        Some("Creative Commons — Attribution")
    );
    assert_eq!(
        sources[0].url.as_deref(),
        Some("https://www.printables.com/model/482910-motorcycle-throttle-stop")
    );
    assert_eq!(
        parts
            .detail(part)
            .await
            .expect("reads")
            .expect("the part")
            .tags,
        ["motorcycles", "cruisecontrol"]
    );
    let gallery = || async {
        sqlx::query_as::<_, (String, Option<String>)>(
            "SELECT origin, source_url FROM part_image WHERE part_id = $1 ORDER BY position",
        )
        .bind(part.as_uuid())
        .fetch_all(&pool)
        .await
        .expect("gallery")
    };
    // (M5) Every picture on the page, in the page's order.
    let page: Vec<_> = gallery().await;
    assert_eq!(page.len(), 2);
    assert!(page.iter().all(|(origin, _)| origin == "url_supplied"));
    assert!(
        page[0]
            .1
            .as_deref()
            .is_some_and(|u| u.ends_with("go-cruise.webp"))
    );
    assert!(
        page[1]
            .1
            .as_deref()
            .is_some_and(|u| u.ends_with("fitted.webp"))
    );
    // A person adds one of their own; the re-import below must neither move it nor repeat the page's.
    let webp = lapidary_storage::images::normalize(PICTURE)
        .expect("normalizes")
        .webp;
    parts
        .add_part_image(
            part,
            lapidary_db::NewPartImage {
                bytes: lapidary_db::ImageBytes::Inline(&webp),
                origin: "uploaded",
                source_url: None,
            },
        )
        .await
        .expect("an upload");

    // The same link again is a re-scan: nothing new, and no second source row.
    assert_eq!(
        worker
            .handle(&job(PRINTABLES))
            .await
            .expect("imports again"),
        Outcome::Skipped
    );
    assert_eq!(parts.part_sources(part).await.expect("sources").len(), 1);
    let again: Vec<_> = gallery().await;
    assert_eq!(again[..2], page[..]);
    assert_eq!(again.len(), 3);
    assert_eq!(again[2].0, "uploaded");
}

/// A re-import of changed bytes is the part's next revision, and lands beside the first file rather than over it
/// (H2): the first revision keeps its file, so its download still answers.
#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_reimport_of_changed_bytes_keeps_the_first_revisions_file(pool: PgPool) {
    let root = tempfile::tempdir().expect("temp dir");
    let base = serve_versions(
        json!([{"id": "2080405", "name": "Go-Cruise.stl", "fileSize": STL.len()}]),
        &[STL, STL_V2],
    )
    .await;
    let worker = handler(&pool, root.path(), &base);
    assert_eq!(
        worker.handle(&job(PRINTABLES)).await.expect("imports"),
        Outcome::Ingested
    );
    assert_eq!(
        worker
            .handle(&job(PRINTABLES))
            .await
            .expect("imports again"),
        Outcome::Revised
    );

    let path = "printables/3Diocrity/Motorcycle Throttle Stop/Go-Cruise";
    let files: Vec<(String, bool, Option<i64>, String)> = sqlx::query_as(
        "SELECT f.storage_path, f.on_disk, f.mtime_ns, f.blake3 FROM file f \
         JOIN revision r ON r.id = f.revision_id JOIN part p ON p.id = r.part_id \
         WHERE p.source_path = $1 ORDER BY r.created_at",
    )
    .bind(format!("{path}.stl"))
    .fetch_all(&pool)
    .await
    .expect("both revisions' files");
    assert_eq!(files.len(), 2);
    assert_eq!(files[0].0, format!("imports/{path}.stl"));
    assert_eq!(files[1].0, format!("imports/{path} (2).stl"));
    let inbox = root.path().join("inbox");
    for ((at, on_disk, mtime_ns, hash), bytes) in files.iter().zip([STL, STL_V2]) {
        assert!(on_disk, "{at} is still where its row says");
        let there = std::fs::read(inbox.join(at)).expect("on disk");
        assert_eq!(there, bytes, "{at} holds its own revision's bytes");
        assert_eq!(blake3::hash(&there).to_hex().as_str(), hash);
        // The stat a download compares is the one recorded, so the first revision still downloads.
        let modified = std::fs::metadata(inbox.join(at))
            .expect("stat")
            .modified()
            .expect("mtime");
        let ns = modified
            .duration_since(std::time::UNIX_EPOCH)
            .expect("after 1970")
            .as_nanos() as i64;
        assert_eq!(*mtime_ns, Some(ns));
    }
}

#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_model_with_no_mesh_or_a_site_with_no_key_is_refused_with_what_to_do(pool: PgPool) {
    let root = tempfile::tempdir().expect("temp dir");
    let base = serve(json!([
        {"id": "1", "name": "go-cruise-assembly.pdf", "fileSize": 10},
        {"id": "2", "name": "Go-Cruise.f3d", "fileSize": 900}
    ]))
    .await;
    let worker = handler(&pool, root.path(), &base);

    match worker.handle(&job(PRINTABLES)).await {
        Err(HandlerError::Permanent { message }) => {
            assert!(
                message.contains("no STL, OBJ or 3MF file, and no archive")
                    && message.contains("go-cruise-assembly.pdf, Go-Cruise.f3d"),
                "{message}"
            );
        }
        other => panic!("{other:?}"),
    }
    match worker
        .handle(&job("https://www.thingiverse.com/thing:4049220"))
        .await
    {
        Err(HandlerError::Permanent { message }) => {
            assert!(message.contains("Settings"), "{message}")
        }
        other => panic!("{other:?}"),
    }
    // A saved key the site refuses says to check it in Settings. The key is the library owner's (A3).
    let owner = lapidary_core::UserId::new();
    sqlx::query(
        "INSERT INTO app_user (id, username, password_hash, is_admin) VALUES ($1, 'mira.okafor', 'x', true)",
    )
    .bind(owner.as_uuid())
    .execute(&pool)
    .await
    .expect("an owner");
    sqlx::query("UPDATE library SET owner_id = $1 WHERE id = $2")
        .bind(owner.as_uuid())
        .bind(seeded().as_uuid())
        .execute(&pool)
        .await
        .expect("the library is theirs");
    PgSiteKeys(pool.clone(), owner)
        .set("thingiverse", "expired-token")
        .await
        .expect("saves");
    match worker
        .handle(&job("https://www.thingiverse.com/thing:4049220"))
        .await
    {
        Err(HandlerError::Permanent { message }) => {
            assert!(
                message.contains("refused the key") && message.contains("Settings"),
                "{message}"
            )
        }
        other => panic!("{other:?}"),
    }
    match worker
        .handle(&job("https://makerworld.com/en/models/1234567"))
        .await
    {
        Err(HandlerError::Permanent { message }) => {
            assert!(message.contains("MakerWorld"), "{message}")
        }
        other => panic!("{other:?}"),
    }
}

/// A scan of the library, and every file it queues, handled.
async fn scan_whole(worker: &WorkerHandler, pool: &PgPool) {
    let batch = BatchId::new();
    let walk = JobRow {
        id: JobId::new(),
        batch_id: batch,
        library_id: seeded(),
        kind: lapidary_core::JobPayload::SCAN_DIRECTORY.to_owned(),
        payload: lapidary_core::JobPayload::ScanDirectory.to_json(),
        attempts: 1,
        max_attempts: 3,
    };
    worker.handle(&walk).await.expect("walks");
    let queued: Vec<(String, Value)> = sqlx::query_as(
        "SELECT kind, payload FROM job WHERE batch_id = $1 AND kind IN ('ingest_file', 'ingest_inbox')",
    )
    .bind(batch.as_uuid())
    .fetch_all(pool)
    .await
    .expect("queued");
    for (kind, payload) in queued {
        let job = JobRow {
            id: JobId::new(),
            batch_id: batch,
            library_id: seeded(),
            kind,
            payload,
            attempts: 1,
            max_attempts: 3,
        };
        worker.handle(&job).await.expect("files or skips");
    }
}

/// A library that holds the whole models folder, where the inbox is too (A2's default), scans the owner's own
/// `imports/` (A38). An imported model's files there — the current one, and since H2 the earlier revisions' beside it —
/// are the imported part's, not parts of their own.
#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_whole_folder_scan_does_not_file_an_imports_revisions_again(pool: PgPool) {
    let root = tempfile::tempdir().expect("temp dir");
    let base = serve_versions(
        json!([{"id": "2080405", "name": "Go-Cruise.stl", "fileSize": STL.len()}]),
        &[STL, STL_V2],
    )
    .await;
    let models = root.path().join("models");
    let worker = WorkerHandler {
        db: pool.clone(),
        ingest_dir: models.clone(),
        inbox_dir: models,
        blob_root: root.path().to_path_buf(),
        pause: None,
        sites: Sites::local(&base),
    };
    lapidary_db::PgSources(pool.clone())
        .add(seeded(), "", "folder", None, false, None)
        .await
        .expect("the whole folder");
    // Somebody's, so their own `imports/ayse/` is theirs to scan.
    let owner = uuid::Uuid::now_v7();
    sqlx::query(
        "INSERT INTO app_user (id, username, display_name, password_hash) VALUES ($1, 'ayse', 'Ayşe Kaya', 'x')",
    )
    .bind(owner)
    .execute(&pool)
    .await
    .expect("Ayşe");
    sqlx::query("UPDATE library SET owner_id = $1 WHERE id = $2")
        .bind(owner)
        .bind(seeded().as_uuid())
        .execute(&pool)
        .await
        .expect("hers");
    let parts = || async {
        sqlx::query_scalar::<_, i64>("SELECT count(*) FROM part")
            .fetch_one(&pool)
            .await
            .expect("counts")
    };
    let scan = || scan_whole(&worker, &pool);

    // A model the owner put in their imports folder by hand is theirs to scan, which is what proves the walk reaches it.
    let by_hand = root
        .path()
        .join("models/imports/ayse/by-hand/spacer-lp-2001-00.stl");
    std::fs::create_dir_all(by_hand.parent().expect("a folder")).expect("makes it");
    std::fs::write(&by_hand, STL_V2).expect("writes it");

    worker.handle(&job(PRINTABLES)).await.expect("imports");
    scan().await;
    assert_eq!(
        parts().await,
        2,
        "the hand-placed file, and the imported file as the imported part"
    );
    worker
        .handle(&job(PRINTABLES))
        .await
        .expect("imports again");
    scan().await;
    assert_eq!(
        parts().await,
        2,
        "and its earlier revision's file is still the imported part's"
    );

    // A part a scan filed at the import's own path before H2, as a second part, still follows that file.
    let imported = "printables/3Diocrity/Motorcycle Throttle Stop/Go-Cruise.stl";
    let in_inbox = "imports/ayse/printables/3Diocrity/Motorcycle Throttle Stop/Go-Cruise (2).stl";
    assert_eq!(
        worker
            .ingest_one(seeded(), in_inbox)
            .await
            .expect("filed as before H2"),
        Outcome::Ingested
    );
    // The owner saves over the current file: the imported part's next revision, and the older part's too.
    std::fs::write(root.path().join("models").join(in_inbox), CUBE).expect("saved over");
    scan().await;
    assert_eq!(parts().await, 3, "no part of its own");
    let history = |source_path: &'static str| {
        let pool = pool.clone();
        async move {
            sqlx::query_as::<_, (i64, String)>(
                "SELECT (SELECT count(*) FROM revision WHERE part_id = p.id), \
                        (SELECT f.blake3 FROM file f JOIN revision r ON r.id = f.revision_id \
                          WHERE r.part_id = p.id ORDER BY r.created_at DESC, r.id DESC LIMIT 1) \
                 FROM part p WHERE p.source_path = $1",
            )
            .bind(source_path)
            .fetch_one(&pool)
            .await
            .expect("the part")
        }
    };
    let cube = blake3::hash(CUBE).to_hex().to_string();
    assert_eq!(
        history(imported).await,
        (3, cube.clone()),
        "the imported part follows its file"
    );
    assert_eq!(
        history(in_inbox).await,
        (2, cube),
        "and so does the part filed at its path"
    );
}

/// C1: the same maker from two sites is one creator. Printables says "3Diocrity", MyMiniFactory "3DIOCRITY ": both
/// parts name one creator, kept as it was first spelt, and the site's name stays the source's vendor.
#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn two_sites_naming_one_maker_give_one_creator(pool: PgPool) {
    let root = tempfile::tempdir().expect("temp dir");
    let base =
        serve(json!([{"id": "2080405", "name": "Go-Cruise.stl", "fileSize": STL.len()}])).await;
    let owner = owned_by_ayse(&pool).await;
    PgSiteKeys(pool.clone(), lapidary_core::UserId::from_uuid(owner))
        .set("myminifactory", "mmf-token")
        .await
        .expect("her key");
    let worker = handler(&pool, root.path(), &base);
    worker.handle(&job(PRINTABLES)).await.expect("imports");
    worker
        .handle(&job(
            "https://www.myminifactory.com/object/3d-print-throttle-lock-90210",
        ))
        .await
        .expect("imports");

    let named: Vec<(String, Option<uuid::Uuid>, Option<String>)> = sqlx::query_as(
        "SELECT source_path, creator_id, creator_name FROM part ORDER BY source_path",
    )
    .fetch_all(&pool)
    .await
    .expect("parts");
    assert_eq!(named.len(), 2, "{named:?}");
    // In a library somebody owns, a link import is still known as `<site>/<creator>/…` (its file sits under
    // `imports/<owner>/` in the inbox), which is the shape 0071's backfill reads.
    assert!(
        named[0].0.starts_with("myminifactory/3DIOCRITY/"),
        "{named:?}"
    );
    assert!(named[1].0.starts_with("printables/3Diocrity/"), "{named:?}");
    assert!(
        named[0].1.is_some() && named[0].1 == named[1].1,
        "{named:?}"
    );
    assert_eq!(named[0].2.as_deref(), Some("3Diocrity"));
    assert_eq!(named[1].2.as_deref(), Some("3Diocrity"));
    let creators: i64 = sqlx::query_scalar("SELECT count(*) FROM creator")
        .fetch_one(&pool)
        .await
        .expect("count");
    assert_eq!(creators, 1);
    let vendors: Vec<Option<String>> =
        sqlx::query_scalar("SELECT vendor FROM part_source ORDER BY vendor")
            .fetch_all(&pool)
            .await
            .expect("sources");
    assert_eq!(
        vendors,
        [
            Some("MyMiniFactory".to_owned()),
            Some("Printables".to_owned())
        ]
    );
}

/// A zip of `entries`, as a creator's release is packed.
fn zip_of(entries: &[(&str, &[u8])]) -> Vec<u8> {
    use std::io::Write;
    let mut zip = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
    for (name, bytes) in entries {
        zip.start_file(*name, zip::write::SimpleFileOptions::default())
            .expect("entry");
        zip.write_all(bytes).expect("bytes");
    }
    zip.finish().expect("zipped").into_inner()
}

/// P1: a page's archive is a pack (A13) — one part, its contents listed from the archive, described from the page like
/// a mesh — and is never unpacked: not when it is imported, and not when a whole-folder scan finds it saved over.
#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn a_pages_archive_is_one_pack_with_its_page_and_stays_one(pool: PgPool) {
    owned_by_ayse(&pool).await;
    let kit = zip_of(&[
        ("Go-Cruise/Go-Cruise.stl", STL),
        ("Go-Cruise/fitted (photo).webp", PICTURE),
    ]);
    let served = kit.clone();
    let base = serve_with(
        json!([{"id": "7", "name": "Go-Cruise kit (all parts).zip", "fileSize": kit.len()}]),
        move |id| (id == "7").then(|| served.clone()),
    )
    .await;
    let root = tempfile::tempdir().expect("temp dir");
    let models = root.path().join("models");
    let worker = WorkerHandler {
        db: pool.clone(),
        ingest_dir: models.clone(),
        inbox_dir: models.clone(),
        blob_root: root.path().to_path_buf(),
        pause: None,
        sites: Sites::local(&base),
    };
    lapidary_db::PgSources(pool.clone())
        .add(seeded(), "", "folder", None, false, None)
        .await
        .expect("the whole folder");

    assert_eq!(
        worker.handle(&job(PRINTABLES)).await.expect("imports"),
        Outcome::Ingested
    );
    let path = "printables/3Diocrity/Motorcycle Throttle Stop/Go-Cruise kit (all parts).zip";
    let (part, name): (uuid::Uuid, String) =
        sqlx::query_as("SELECT id, name FROM part WHERE source_path = $1")
            .bind(path)
            .fetch_one(&pool)
            .await
            .expect("the archive is one part");
    assert_eq!(name, "Go-Cruise kit (all parts)");
    let (format, contents): (String, serde_json::Value) = sqlx::query_as(
        "SELECT f.format, r.contents FROM file f JOIN revision r ON r.id = f.revision_id WHERE r.part_id = $1",
    )
    .bind(part)
    .fetch_one(&pool)
    .await
    .expect("its file");
    assert_eq!(format, "zip");
    assert_eq!(contents["total"], 2);
    assert_eq!(contents["entries"][0]["path"], "Go-Cruise/Go-Cruise.stl");
    let part = lapidary_core::PartId::from_uuid(part);
    let parts = PgParts(pool.clone());
    let sources = parts.part_sources(part).await.expect("sources");
    assert_eq!(sources.len(), 1);
    assert_eq!(sources[0].external_id.as_deref(), Some("482910"));
    let pictures: i64 = sqlx::query_scalar("SELECT count(*) FROM part_image WHERE part_id = $1")
        .bind(part.as_uuid())
        .fetch_one(&pool)
        .await
        .expect("pictures");
    assert_eq!(pictures, 2, "the page's pictures");
    let creator: Option<String> = sqlx::query_scalar("SELECT creator_name FROM part WHERE id = $1")
        .bind(part.as_uuid())
        .fetch_one(&pool)
        .await
        .expect("creator");
    assert_eq!(creator.as_deref(), Some("3Diocrity"));

    // A scan leaves it to its part; saved over in place, it is that part's next revision, and still one pack.
    scan_whole(&worker, &pool).await;
    let in_inbox = models.join("imports/ayse").join(path);
    std::fs::write(
        &in_inbox,
        zip_of(&[
            ("Go-Cruise/Go-Cruise.stl", STL_V2),
            ("Go-Cruise/Go-Cruise lever.stl", CUBE),
            ("Go-Cruise/README.txt", b"Print in PETG."),
        ]),
    )
    .expect("saved over");
    scan_whole(&worker, &pool).await;
    let (parts_now, revisions, total): (i64, i64, serde_json::Value) = sqlx::query_as(
        "SELECT (SELECT count(*) FROM part), \
                (SELECT count(*) FROM revision WHERE part_id = $1), \
                (SELECT r.contents->'total' FROM revision r WHERE r.part_id = $1 ORDER BY r.created_at DESC, r.id DESC LIMIT 1)",
    )
    .bind(part.as_uuid())
    .fetch_one(&pool)
    .await
    .expect("counts");
    assert_eq!(
        (parts_now, revisions, total),
        (1, 2, json!(3)),
        "never unpacked"
    );
}

/// P1: an archive refused by its site (gone, paid, too large) does not cost the page's meshes their import; it is named in
/// the log. A page with only an archive that is refused fails as a page with nothing to import does.
#[sqlx::test(migrations = "../lapidary-db/migrations")]
async fn an_archive_its_site_refuses_leaves_the_pages_meshes_imported(pool: PgPool) {
    let base = serve_with(
        json!([
            {"id": "1", "name": "Go-Cruise.stl", "fileSize": STL.len()},
            {"id": "gone", "name": "Go-Cruise kit.zip", "fileSize": 4096}
        ]),
        |id| (id == "1").then(|| STL.to_vec()),
    )
    .await;
    let root = tempfile::tempdir().expect("temp dir");
    let worker = handler(&pool, root.path(), &base);
    assert_eq!(
        worker
            .handle(&job(PRINTABLES))
            .await
            .expect("imports the mesh"),
        Outcome::Ingested
    );
    let names: Vec<String> = sqlx::query_scalar("SELECT name FROM part")
        .fetch_all(&pool)
        .await
        .expect("parts");
    assert_eq!(names, ["Go-Cruise"]);

    // Two archives and no mesh, the first refused: the second is still filed, whichever the page lists first.
    let kit = zip_of(&[("Go-Cruise/Go-Cruise.stl", STL)]);
    let base = serve_with(
        json!([
            {"id": "gone", "name": "Go-Cruise kit (paid).zip", "fileSize": 4096},
            {"id": "8", "name": "Go-Cruise kit (free).zip", "fileSize": kit.len()}
        ]),
        move |id| (id == "8").then(|| kit.clone()),
    )
    .await;
    let worker = handler(&pool, root.path(), &base);
    assert_eq!(
        worker
            .handle(&job(PRINTABLES))
            .await
            .expect("imports the second"),
        Outcome::Ingested
    );
    let packs: Vec<String> = sqlx::query_scalar("SELECT name FROM part WHERE name LIKE '%kit%'")
        .fetch_all(&pool)
        .await
        .expect("parts");
    assert_eq!(packs, ["Go-Cruise kit (free)"]);

    let base = serve_with(
        json!([{"id": "gone", "name": "Go-Cruise kit.zip", "fileSize": 4096}]),
        |_| None,
    )
    .await;
    let worker = handler(&pool, root.path(), &base);
    assert!(matches!(
        worker.handle(&job(PRINTABLES)).await,
        Err(HandlerError::Permanent { .. })
    ));
}
