//! C1: one creator per person per name, kept on parts with its name, filled by ingest only where none is set, and
//! moved with an account's parts when the account is deleted.

use lapidary_core::{CreatorId, LibraryId, PartId, UserId};
use lapidary_db::{
    CreatorFilter, FacetValue, GridQuery, Merged, PartRepository, PgAccounts, PgCreators, PgParts,
    PgSavedFilters, Renamed, Sort,
};
use sqlx::PgPool;
use uuid::Uuid;

const SEEDED_LIBRARY: &str = "01931b6e-0000-7000-8000-000000000001";

async fn person(pool: &PgPool, username: &str) -> UserId {
    let id = UserId::new();
    sqlx::query("INSERT INTO app_user (id, username, password_hash) VALUES ($1, $2, 'x')")
        .bind(id.as_uuid())
        .bind(username)
        .execute(pool)
        .await
        .expect("an account");
    id
}

/// A library of `owner`'s.
async fn library_of(pool: &PgPool, owner: UserId, name: &str) -> LibraryId {
    let id = LibraryId::new();
    sqlx::query("INSERT INTO library (id, name, slug, owner_id) VALUES ($1, $2, $2, $3)")
        .bind(id.as_uuid())
        .bind(name)
        .bind(owner.as_uuid())
        .execute(pool)
        .await
        .expect("a library");
    id
}

async fn part(pool: &PgPool, library: LibraryId, owner: Option<UserId>, path: &str) -> PartId {
    let id = PartId::new();
    sqlx::query(
        "INSERT INTO part (id, library_id, name, source_path, owner_id) VALUES ($1, $2, $3, $4, $5)",
    )
    .bind(id.as_uuid())
    .bind(library.as_uuid())
    .bind(path.rsplit('/').next().expect("a file name"))
    .bind(path)
    .bind(owner.map(|o| o.as_uuid()))
    .execute(pool)
    .await
    .expect("a part");
    id
}

async fn creator_of(pool: &PgPool, part: PartId) -> (Option<Uuid>, Option<String>) {
    sqlx::query_as("SELECT creator_id, creator_name FROM part WHERE id = $1")
        .bind(part.as_uuid())
        .fetch_one(pool)
        .await
        .expect("the part")
}

async fn count(pool: &PgPool, sql: &'static str) -> i64 {
    sqlx::query_scalar(sql)
        .fetch_one(pool)
        .await
        .expect("a count")
}

#[sqlx::test(migrations = "./migrations")]
async fn one_creator_per_person_per_name_whatever_the_spelling(pool: PgPool) {
    let creators = PgCreators(pool.clone());
    let ayse = person(&pool, "ayse").await;
    let theo = person(&pool, "theo").await;
    let first = creators
        .resolve(ayse, "  3Diocrity ")
        .await
        .expect("resolves")
        .expect("a name");
    assert_eq!(
        creators.resolve(ayse, "3DIOCRITY").await.expect("resolves"),
        Some(first)
    );
    // Somebody else's 3Diocrity is theirs (A3).
    let theirs = creators
        .resolve(theo, "3diocrity")
        .await
        .expect("resolves")
        .expect("a name");
    assert_ne!(theirs, first);
    // A blank name is no creator, never an error.
    assert_eq!(creators.resolve(ayse, "   ").await.expect("resolves"), None);
    let kept: Vec<(String, String)> = sqlx::query_as(
        "SELECT c.name, a.key FROM creator c JOIN creator_alias a ON a.creator_id = c.id \
          WHERE c.owner_id = $1",
    )
    .bind(ayse.as_uuid())
    .fetch_all(&pool)
    .await
    .expect("rows");
    assert_eq!(kept, [("3Diocrity".to_owned(), "3diocrity".to_owned())]);
    // Past 120 characters the name is cut, not refused.
    let long = "Fotis Mint ".repeat(20);
    let cut = creators
        .resolve(ayse, &long)
        .await
        .expect("resolves")
        .expect("a name");
    let name: String = sqlx::query_scalar("SELECT name FROM creator WHERE id = $1")
        .bind(cut.as_uuid())
        .fetch_one(&pool)
        .await
        .expect("the creator");
    assert!(
        name.chars().count() <= 120 && name == name.trim(),
        "{name:?}"
    );
}

/// Import workers and a bulk action can name one new creator at the same moment. Forced here: another writer has made
/// "Mz4250" and holds its alias uncommitted while `resolve` looks, finds nothing, makes its own and waits on the alias.
/// When the other commits, `resolve` answers the other's creator and leaves nothing of its own behind.
#[sqlx::test(migrations = "./migrations")]
async fn a_new_name_resolved_by_two_at_once_is_one_creator(pool: PgPool) {
    let ayse = person(&pool, "ayse").await;
    let mut other = pool.begin().await.expect("the other writer");
    let theirs = Uuid::now_v7();
    sqlx::query("INSERT INTO creator (id, owner_id, name) VALUES ($1, $2, 'Mz4250')")
        .bind(theirs)
        .bind(ayse.as_uuid())
        .execute(&mut *other)
        .await
        .expect("their creator");
    sqlx::query("INSERT INTO creator_alias (owner_id, key, creator_id) VALUES ($1, 'mz4250', $2)")
        .bind(ayse.as_uuid())
        .bind(theirs)
        .execute(&mut *other)
        .await
        .expect("their alias");
    let creators = PgCreators(pool.clone());
    let racing = tokio::spawn(async move { creators.resolve(ayse, "mz4250 ").await });
    // Until `resolve` is waiting on the alias the other holds.
    let waiting = async {
        loop {
            let blocked: i64 = sqlx::query_scalar(
                "SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND query LIKE 'INSERT INTO creator_alias%'",
            )
            .fetch_one(&pool)
            .await
            .expect("activity");
            if blocked > 0 {
                break;
            }
            tokio::time::sleep(std::time::Duration::from_millis(20)).await;
        }
    };
    tokio::time::timeout(std::time::Duration::from_secs(10), waiting)
        .await
        .expect("resolve reached the alias the other holds");
    other.commit().await.expect("the other commits");
    let got = racing
        .await
        .expect("ran")
        .expect("resolves")
        .expect("a name");
    assert_eq!(got.as_uuid(), theirs);
    assert_eq!(count(&pool, "SELECT count(*) FROM creator").await, 1);
    assert_eq!(count(&pool, "SELECT count(*) FROM creator_alias").await, 1);
}

#[sqlx::test(migrations = "./migrations")]
async fn ingest_fills_a_creator_only_where_none_is_set(pool: PgPool) {
    let creators = PgCreators(pool.clone());
    let ayse = person(&pool, "ayse").await;
    let library = library_of(&pool, ayse, "Tabletop").await;
    let open = part(&pool, library, Some(ayse), "bases/base-32mm.stl").await;
    let chosen = part(&pool, library, Some(ayse), "bases/base-40mm.stl").await;
    let seeded = LibraryId::from_uuid(Uuid::parse_str(SEEDED_LIBRARY).expect("parses"));
    let ownerless = part(&pool, seeded, None, "bases/base-50mm.stl").await;

    assert!(
        creators
            .fill_at(library, "bases/base-32mm.stl", "Fotis Mint")
            .await
            .expect("fills")
    );
    let (id, name) = creator_of(&pool, open).await;
    assert!(id.is_some());
    assert_eq!(name.as_deref(), Some("Fotis Mint"));

    // A person's choice stays, and filing again makes no creator nothing uses.
    assert_eq!(
        creators
            .set_name(chosen, Some("Loot Studios"))
            .await
            .expect("sets"),
        Some("Loot Studios".to_owned())
    );
    assert!(
        !creators
            .fill_at(library, "bases/base-40mm.stl", "Printed Obsession")
            .await
            .expect("asks")
    );
    assert_eq!(
        creator_of(&pool, chosen).await.1.as_deref(),
        Some("Loot Studios")
    );
    assert_eq!(
        count(
            &pool,
            "SELECT count(*) FROM creator WHERE name = 'Printed Obsession'"
        )
        .await,
        0
    );
    // No owner, a blank name, no such part: nothing written, nothing failed.
    assert!(
        !creators
            .fill_at(seeded, "bases/base-50mm.stl", "Fotis Mint")
            .await
            .expect("asks")
    );
    assert_eq!(creator_of(&pool, ownerless).await, (None, None));
    assert!(
        !creators
            .fill_at(library, "bases/base-32mm.stl", "  ")
            .await
            .expect("asks")
    );
    assert!(
        !creators
            .fill_at(library, "bases/no-such.stl", "Fotis Mint")
            .await
            .expect("asks")
    );
}

#[sqlx::test(migrations = "./migrations")]
async fn a_part_takes_only_its_owners_creator_and_shows_its_kept_spelling(pool: PgPool) {
    let creators = PgCreators(pool.clone());
    let ayse = person(&pool, "ayse").await;
    let theo = person(&pool, "theo").await;
    let library = library_of(&pool, ayse, "Tabletop").await;
    let bracket = part(
        &pool,
        library,
        Some(ayse),
        "brackets/bracket-lp-1042-03.stl",
    )
    .await;
    let theirs = creators
        .resolve(theo, "Mz4250")
        .await
        .expect("resolves")
        .expect("a name");
    assert!(
        !creators
            .set_part(bracket, Some(theirs))
            .await
            .expect("asks"),
        "somebody else's creator"
    );
    assert_eq!(creator_of(&pool, bracket).await, (None, None));

    creators.resolve(ayse, "3Diocrity").await.expect("resolves");
    assert_eq!(
        creators
            .set_name(bracket, Some("3diocrity"))
            .await
            .expect("sets"),
        Some("3Diocrity".to_owned()),
        "the creator's own spelling, not the one typed"
    );
    assert_eq!(
        creators.set_name(bracket, None).await.expect("clears"),
        None
    );
    assert_eq!(creator_of(&pool, bracket).await, (None, None));
    assert!(matches!(
        creators.set_name(PartId::new(), Some("Mz4250")).await,
        Err(lapidary_db::DbError::NoSuchPart { .. })
    ));
}

/// Stage 5: an account's creators go to its heir with its parts. One the heir already has, by its name or by any of its
/// aliases, is merged into the heir's: its parts take the heir's creator and spelling, its other aliases join it.
#[sqlx::test(migrations = "./migrations")]
async fn deleting_an_account_moves_its_creators_and_merges_a_clash(pool: PgPool) {
    let creators = PgCreators(pool.clone());
    let admin = person(&pool, "furkan").await;
    let ayse = person(&pool, "ayse").await;
    let hers = library_of(&pool, ayse, "My models").await;
    let base = part(&pool, hers, Some(ayse), "bases/base-32mm.stl").await;
    let clip = part(&pool, hers, Some(ayse), "clips/cable-clip.stl").await;

    // The heir knows the name as "Fotis Mint"; Ayşe as "fotis mint", with a second alias (C2 makes those).
    let heirs = creators
        .resolve(admin, "Fotis Mint")
        .await
        .expect("resolves")
        .expect("a name");
    let clashing = creators
        .resolve(ayse, "fotis mint")
        .await
        .expect("resolves")
        .expect("a name");
    sqlx::query(
        "INSERT INTO creator_alias (owner_id, key, creator_id) VALUES ($1, 'fotismint', $2)",
    )
    .bind(ayse.as_uuid())
    .bind(clashing.as_uuid())
    .execute(&pool)
    .await
    .expect("a second alias");
    assert!(creators.set_part(base, Some(clashing)).await.expect("sets"));
    let only_hers = creators
        .resolve(ayse, "Mz4250")
        .await
        .expect("resolves")
        .expect("a name");
    assert!(
        creators
            .set_part(clip, Some(only_hers))
            .await
            .expect("sets")
    );
    // A filter of hers on the creator that clashes, which goes (C2).
    PgSavedFilters(pool.clone())
        .create(
            hers,
            "Fotis bases",
            &serde_json::json!({ "creator": clashing.as_uuid().to_string() }),
        )
        .await
        .expect("a filter");

    assert!(
        PgAccounts(pool.clone())
            .delete_into(ayse, admin)
            .await
            .expect("deletes")
    );
    let kept = PgSavedFilters(pool.clone())
        .list(hers)
        .await
        .expect("filters");
    let search: serde_json::Value = serde_json::from_str(&kept[0].search).expect("json");
    assert_eq!(
        search,
        serde_json::json!({ "creator": heirs.as_uuid().to_string() })
    );

    let (id, name) = creator_of(&pool, base).await;
    assert_eq!(id, Some(heirs.as_uuid()), "merged into the heir's");
    assert_eq!(name.as_deref(), Some("Fotis Mint"));
    let (id, name) = creator_of(&pool, clip).await;
    assert_eq!(id, Some(only_hers.as_uuid()), "moved whole");
    assert_eq!(name.as_deref(), Some("Mz4250"));
    let owned: Vec<(Uuid, String)> =
        sqlx::query_as("SELECT owner_id, name FROM creator ORDER BY name")
            .fetch_all(&pool)
            .await
            .expect("creators");
    assert_eq!(
        owned,
        [
            (admin.as_uuid(), "Fotis Mint".to_owned()),
            (admin.as_uuid(), "Mz4250".to_owned())
        ]
    );
    // The merged creator's second alias now finds the heir's.
    assert_eq!(
        creators
            .resolve(admin, "FotisMint")
            .await
            .expect("resolves"),
        Some(heirs)
    );
    assert_eq!(
        count(
            &pool,
            "SELECT count(*) FROM creator WHERE id NOT IN (SELECT creator_id FROM creator_alias)"
        )
        .await,
        0
    );
}

/// C1: a creator given to a whole added folder reaches every part already filed under it, however many, a batch at a
/// time — and only theirs: an ownerless part among them neither gets it nor stops the rest.
#[sqlx::test(migrations = "./migrations")]
async fn a_folders_creator_reaches_every_part_under_it_past_one_batch(pool: PgPool) {
    let ayse = person(&pool, "ayse").await;
    let library = library_of(&pool, ayse, "Minis").await;
    // First, so it falls in the first batch: one that skipped it would come back short and stop.
    let ownerless = part(&pool, library, None, "Loot/Knights/old-knight.stl").await;
    // 2,345 parts under the folder, as a scan would have filed them, and one beside it.
    sqlx::query(
        "INSERT INTO part (id, library_id, name, source_path, owner_id) \
         SELECT gen_random_uuid(), $1, 'knight-' || n || '.stl', 'Loot/Knights/knight-' || n || '.stl', $2 \
         FROM generate_series(1, 2345) n",
    )
    .bind(library.as_uuid())
    .bind(ayse.as_uuid())
    .execute(&pool)
    .await
    .expect("parts");
    let beside = part(&pool, library, Some(ayse), "Loot/Knights-v2/knight-1.stl").await;

    let filled = PgCreators(pool.clone())
        .fill_under(library, "Loot/Knights", "Loot Studios")
        .await
        .expect("fills");
    assert_eq!(filled, 2345);
    let named: i64 =
        sqlx::query_scalar("SELECT count(*) FROM part WHERE creator_name = 'Loot Studios'")
            .fetch_one(&pool)
            .await
            .expect("count");
    assert_eq!(named, 2345);
    assert_eq!(creator_of(&pool, beside).await, (None, None));
    assert_eq!(creator_of(&pool, ownerless).await, (None, None));
}

// C2: browsing by creator.

/// A recorded part of `library`'s owner, with a revision and an STL source, so the grid, search and the facets see it.
async fn recorded(pool: &PgPool, library: LibraryId, path: &str, seed: u8) -> PartId {
    let blob = lapidary_db::StoredBlobRow {
        hash: lapidary_core::BlobHash::from_bytes([seed; 32]),
        size_bytes: 48_684,
        stored_bytes: 21_302,
        zstd_level: 3,
    };
    lapidary_db::PgIngest(pool.clone())
        .record(lapidary_db::IngestRequest {
            origin: lapidary_core::RevisionOrigin::Ingest,
            folder: None,
            storage_path: None,
            root: lapidary_core::FileRoot::Store,
            mtime_ns: None,
            library,
            name: path.rsplit('/').next().expect("a file name"),
            source_path: path,
            blob: &blob,
            measurements: None,
            provenance: lapidary_core::MeasurementProvenance::TESSELLATED,
            format: "stl",
        })
        .await
        .expect("records")
}

async fn tag(pool: &PgPool, part: PartId, tag: &str) {
    sqlx::query("UPDATE part SET tags = array_append(tags, $2) WHERE id = $1")
        .bind(part.as_uuid())
        .bind(tag)
        .execute(pool)
        .await
        .expect("tagged");
}

/// Ayşe's minis: two by Fotis Mint, one tagged `base`; one with no creator, also tagged `base`.
struct Minis {
    pool: PgPool,
    library: LibraryId,
    ayse: UserId,
    fotis: CreatorId,
    knight: PartId,
    base: PartId,
    loose: PartId,
}

async fn minis(pool: &PgPool) -> Minis {
    let ayse = person(pool, "ayse").await;
    let library = library_of(pool, ayse, "Minis").await;
    let knight = recorded(pool, library, "Fotis/knight-32mm.stl", 1).await;
    let base = recorded(pool, library, "Fotis/base-32mm.stl", 2).await;
    let loose = recorded(pool, library, "loose/base-round-25mm.stl", 3).await;
    tag(pool, base, "base").await;
    tag(pool, loose, "base").await;
    let creators = PgCreators(pool.clone());
    let fotis = creators
        .resolve(ayse, "Fotis Mint")
        .await
        .expect("resolves")
        .expect("a name");
    for part in [knight, base] {
        assert!(creators.set_part(part, Some(fotis)).await.expect("sets"));
    }
    Minis {
        pool: pool.clone(),
        library,
        ayse,
        fotis,
        knight,
        base,
        loose,
    }
}

impl Minis {
    async fn facets(
        &self,
        tag: Option<&str>,
        creator: Option<CreatorFilter>,
    ) -> lapidary_db::GridFacets {
        PgParts(self.pool.clone())
            .facets(
                self.library,
                None,
                None,
                None,
                None,
                tag,
                None,
                None,
                creator,
            )
            .await
            .expect("facets")
    }

    async fn page(
        &self,
        query: Option<&str>,
        sort: Sort,
        creator: Option<CreatorFilter>,
    ) -> Vec<PartId> {
        let parts = PgParts(self.pool.clone());
        let grid = GridQuery {
            creator,
            ..GridQuery::new(self.library, 2000)
        };
        let mut ids: Vec<PartId> = match query {
            Some(query) => parts.search(&grid, query).await,
            None => parts.page(&grid, sort).await,
        }
        .expect("a page")
        .into_iter()
        .map(|row| row.summary.id)
        .collect();
        ids.sort_by_key(|id| id.as_uuid());
        ids
    }
}

fn counted(values: &[FacetValue]) -> Vec<(String, Option<u64>, Option<String>)> {
    values
        .iter()
        .map(|v| (v.value.clone(), v.count, v.label.clone()))
        .collect()
}

fn sorted(mut ids: Vec<PartId>) -> Vec<PartId> {
    ids.sort_by_key(|id| id.as_uuid());
    ids
}

#[sqlx::test(migrations = "./migrations")]
async fn the_creator_facet_follows_the_other_filters_and_never_its_own(pool: PgPool) {
    let m = minis(&pool).await;
    let fotis = m.fotis.as_uuid().to_string();
    let both = vec![
        (fotis.clone(), Some(2), Some("Fotis Mint".to_owned())),
        ("none".to_owned(), Some(1), None),
    ];
    assert_eq!(counted(&m.facets(None, None).await.creators), both);

    // Its own choice never narrows it, or nobody could choose a second creator.
    let chosen = m.facets(None, Some(CreatorFilter::Is(m.fotis))).await;
    assert_eq!(counted(&chosen.creators), both);
    assert_eq!(
        counted(&m.facets(None, Some(CreatorFilter::None)).await.creators),
        both
    );
    // It narrows the other three.
    assert_eq!(
        counted(&chosen.tags),
        vec![("base".to_owned(), Some(1), None)]
    );
    assert_eq!(
        counted(&chosen.formats),
        vec![("stl".to_owned(), Some(2), None)]
    );
    let nobodys = m.facets(None, Some(CreatorFilter::None)).await;
    assert_eq!(
        counted(&nobodys.tags),
        vec![("base".to_owned(), Some(1), None)]
    );
    assert_eq!(
        counted(&nobodys.formats),
        vec![("stl".to_owned(), Some(1), None)]
    );
    // And the other three narrow it.
    assert_eq!(
        counted(&m.facets(Some("base"), None).await.creators),
        vec![
            (fotis, Some(1), Some("Fotis Mint".to_owned())),
            ("none".to_owned(), Some(1), None),
        ]
    );
}

#[sqlx::test(migrations = "./migrations")]
async fn one_creator_or_none_narrows_the_page_the_sorted_page_and_search(pool: PgPool) {
    let m = minis(&pool).await;
    let fotis = Some(CreatorFilter::Is(m.fotis));
    let none = Some(CreatorFilter::None);
    for sort in [Sort::Newest, Sort::Volume] {
        assert_eq!(
            m.page(None, sort, fotis).await,
            sorted(vec![m.knight, m.base])
        );
        assert_eq!(m.page(None, sort, none).await, vec![m.loose]);
        assert_eq!(m.page(None, sort, None).await.len(), 3);
    }
    assert_eq!(
        m.page(Some("base"), Sort::Newest, fotis).await,
        vec![m.base]
    );
    assert_eq!(
        m.page(Some("base"), Sort::Newest, none).await,
        vec![m.loose]
    );
    // A creator's name is searchable on its parts (C1), weight B.
    assert_eq!(
        m.page(Some("Fotis"), Sort::Newest, None).await,
        sorted(vec![m.knight, m.base])
    );
}

#[sqlx::test(migrations = "./migrations")]
async fn the_creator_index_counts_as_the_facet_does_and_lists_every_creator(pool: PgPool) {
    let m = minis(&pool).await;
    let creators = PgCreators(pool.clone());
    // One with nothing in this library, offered still, for "Merge into…".
    let elsewhere = creators
        .resolve(m.ayse, "Loot Studios")
        .await
        .expect("resolves")
        .expect("a name");
    assert_eq!(
        creators.in_library(m.library).await.expect("the index"),
        vec![
            (m.fotis, "Fotis Mint".to_owned(), 2),
            (elsewhere, "Loot Studios".to_owned(), 0),
        ]
    );
}

#[sqlx::test(migrations = "./migrations")]
async fn a_merge_moves_parts_aliases_and_filters_past_one_batch(pool: PgPool) {
    let m = minis(&pool).await;
    let creators = PgCreators(pool.clone());
    let twin = creators
        .resolve(m.ayse, "FotisMint")
        .await
        .expect("resolves")
        .expect("a name");
    // 1,234 parts under the other spelling: more than one batch.
    sqlx::query(
        "INSERT INTO part (id, library_id, name, source_path, owner_id, creator_id, creator_name) \
         SELECT gen_random_uuid(), $1, 'hero-' || n || '.stl', 'heroes/hero-' || n || '.stl', $2, $3, 'FotisMint' \
         FROM generate_series(1, 1234) n",
    )
    .bind(m.library.as_uuid())
    .bind(m.ayse.as_uuid())
    .bind(twin.as_uuid())
    .execute(&pool)
    .await
    .expect("parts");
    let filters = PgSavedFilters(pool.clone());
    filters
        .create(
            m.library,
            "Fotis heroes",
            &serde_json::json!({ "creator": twin.as_uuid().to_string(), "tag": "hero" }),
        )
        .await
        .expect("a filter");

    assert_eq!(
        creators.merge(twin, m.fotis, m.ayse).await.expect("merges"),
        Merged::Done
    );

    let left: i64 = sqlx::query_scalar(
        "SELECT count(*) FROM part WHERE creator_id = $1 AND creator_name = 'Fotis Mint'",
    )
    .bind(m.fotis.as_uuid())
    .fetch_one(&pool)
    .await
    .expect("count");
    assert_eq!(left, 1236);
    assert_eq!(creators.owner(twin).await.expect("reads"), None);
    // An import under the merged-away name lands on the survivor.
    assert_eq!(
        creators
            .resolve(m.ayse, " fotismint ")
            .await
            .expect("resolves"),
        Some(m.fotis)
    );
    let row = creators
        .get(m.fotis)
        .await
        .expect("reads")
        .expect("the survivor");
    assert_eq!(
        row.aliases,
        vec!["fotis mint".to_owned(), "fotismint".to_owned()]
    );
    assert_eq!(row.parts, 1236);
    let kept = filters.list(m.library).await.expect("filters");
    let search: serde_json::Value = serde_json::from_str(&kept[0].search).expect("json");
    assert_eq!(
        search,
        serde_json::json!({ "creator": m.fotis.as_uuid().to_string(), "tag": "hero" })
    );
}

#[sqlx::test(migrations = "./migrations")]
async fn merging_into_somebody_elses_creator_or_itself_changes_nothing(pool: PgPool) {
    let m = minis(&pool).await;
    let creators = PgCreators(pool.clone());
    let furkan = person(&pool, "furkan").await;
    let his = creators
        .resolve(furkan, "Fotis Mint")
        .await
        .expect("resolves")
        .expect("a name");
    assert_eq!(
        creators.merge(m.fotis, his, m.ayse).await.expect("answers"),
        Merged::NoSuchCreator
    );
    assert_eq!(
        creators.merge(his, m.fotis, m.ayse).await.expect("answers"),
        Merged::NoSuchCreator
    );
    assert_eq!(
        creators
            .merge(m.fotis, CreatorId::new(), m.ayse)
            .await
            .expect("answers"),
        Merged::NoSuchCreator
    );
    assert_eq!(
        creators
            .merge(m.fotis, m.fotis, m.ayse)
            .await
            .expect("answers"),
        Merged::Same
    );
    assert_eq!(creators.owner(m.fotis).await.expect("reads"), Some(m.ayse));
    assert_eq!(creators.owner(his).await.expect("reads"), Some(furkan));
    assert_eq!(creator_of(&pool, m.knight).await.0, Some(m.fotis.as_uuid()));
}

#[sqlx::test(migrations = "./migrations")]
async fn a_renamed_creator_is_found_by_search_under_its_new_name(pool: PgPool) {
    let m = minis(&pool).await;
    let creators = PgCreators(pool.clone());
    // Past one batch, so a rename that stopped after the first would leave parts under the old name.
    sqlx::query(
        "INSERT INTO part (id, library_id, name, source_path, owner_id, creator_id, creator_name) \
         SELECT gen_random_uuid(), $1, 'hero-' || n || '.stl', 'heroes/hero-' || n || '.stl', $2, $3, 'Fotis Mint' \
         FROM generate_series(1, 1234) n",
    )
    .bind(m.library.as_uuid())
    .bind(m.ayse.as_uuid())
    .bind(m.fotis.as_uuid())
    .execute(&pool)
    .await
    .expect("parts");

    assert_eq!(
        creators
            .rename(m.fotis, "  Fotis Miniatures ")
            .await
            .expect("renames"),
        Renamed::Done("Fotis Miniatures".to_owned())
    );
    let stale: i64 =
        sqlx::query_scalar("SELECT count(*) FROM part WHERE creator_name = 'Fotis Mint'")
            .fetch_one(&pool)
            .await
            .expect("count");
    assert_eq!(stale, 0);
    assert_eq!(
        m.page(Some("Miniatures"), Sort::Newest, Some(CreatorFilter::None))
            .await,
        Vec::<PartId>::new()
    );
    let found = m
        .page(
            Some("Miniatures"),
            Sort::Newest,
            Some(CreatorFilter::Is(m.fotis)),
        )
        .await;
    // The 1,234 have no revision, so the grid never shows them; `stale` above is what proves they were renamed.
    assert_eq!(found, sorted(vec![m.knight, m.base]));
    // The old name still lands here; the new one does too.
    assert_eq!(
        creators
            .resolve(m.ayse, "fotis mint")
            .await
            .expect("resolves"),
        Some(m.fotis)
    );
    assert_eq!(
        creators
            .resolve(m.ayse, "FOTIS MINIATURES")
            .await
            .expect("resolves"),
        Some(m.fotis)
    );

    // A name another creator already answers to is a merge, not a rename, and changes nothing.
    let loot = creators
        .resolve(m.ayse, "Loot Studios")
        .await
        .expect("resolves")
        .expect("a name");
    assert_eq!(
        creators
            .rename(m.fotis, "loot studios")
            .await
            .expect("answers"),
        Renamed::Taken(loot)
    );
    assert_eq!(
        creators
            .get(m.fotis)
            .await
            .expect("reads")
            .expect("kept")
            .name,
        "Fotis Miniatures"
    );
    assert_eq!(
        creators.rename(m.fotis, "   ").await.expect("answers"),
        Renamed::Blank
    );
    assert_eq!(
        creators
            .rename(CreatorId::new(), "Anyone")
            .await
            .expect("answers"),
        Renamed::NoSuchCreator
    );
}

#[sqlx::test(migrations = "./migrations")]
async fn a_creator_narrows_the_material_and_choice_field_counts(pool: PgPool) {
    let m = minis(&pool).await;
    // Resin for the knight (Fotis Mint) and the loose base (nobody); a supplier on all three.
    sqlx::query("UPDATE part SET materials = ARRAY['resin'] WHERE id = ANY($1)")
        .bind([m.knight.as_uuid(), m.loose.as_uuid()])
        .execute(&pool)
        .await
        .expect("materials");
    sqlx::query(
        "UPDATE part SET metadata_json = coalesce(metadata_json, '{}'::jsonb) \
           || jsonb_build_object('custom', jsonb_build_object('supplier', 'MyMiniFactory')) \
         WHERE library_id = $1",
    )
    .bind(m.library.as_uuid())
    .execute(&pool)
    .await
    .expect("a supplier");

    let resin = vec![("resin".to_owned(), Some(1), None)];
    assert_eq!(
        counted(
            &m.facets(None, Some(CreatorFilter::Is(m.fotis)))
                .await
                .materials
        ),
        resin
    );
    assert_eq!(
        counted(&m.facets(None, Some(CreatorFilter::None)).await.materials),
        resin
    );
    let suppliers = |creator| {
        let pool = pool.clone();
        let library = m.library;
        async move {
            PgParts(pool)
                .choice_facet(
                    library,
                    None,
                    None,
                    None,
                    None,
                    None,
                    None,
                    None,
                    None,
                    &["supplier".to_owned()],
                    creator,
                )
                .await
                .expect("counts")
                .remove("supplier")
                .unwrap_or_default()
                .into_iter()
                .map(|value| (value.value, value.count))
                .collect::<Vec<_>>()
        }
    };
    assert_eq!(
        suppliers(None).await,
        vec![("MyMiniFactory".to_owned(), Some(3))]
    );
    assert_eq!(
        suppliers(Some(CreatorFilter::Is(m.fotis))).await,
        vec![("MyMiniFactory".to_owned(), Some(2))]
    );
    assert_eq!(
        suppliers(Some(CreatorFilter::None)).await,
        vec![("MyMiniFactory".to_owned(), Some(1))]
    );
}
