//! Who made a model (C1, migration `0071`): one creator per person per name, found by its aliases.
//!
//! An alias's key is `lower(btrim(name))`, worked out here in SQL and nowhere in Rust, so a name cannot fold one way in
//! Rust and another in the database. A creator's own name is one of its aliases, which makes "3Diocrity" from
//! Printables and "3diocrity" from MyMiniFactory the same creator.
//!
//! A part carries its creator's id and a copy of the name, which is how the name reaches the STORED `search` column; the
//! two are only ever written together, here. Every write checks that the creator and the part have the same owner.

use crate::DbError;
use lapidary_core::{CreatorId, LibraryId, PartId, UserId};
use sqlx::PgPool;
use uuid::Uuid;

/// The longest creator name kept, in characters (the column's own check).
const LONGEST: usize = 120;

/// How many parts one statement of [`PgCreators::fill_under`] fills: well inside the statement timeout on 2 CPUs.
const FILL_BATCH: i64 = 1_000;

/// A creator's name as somebody typed it or a page gave it, made fit to keep: trimmed and cut at 120 characters. `None`
/// for a blank one, which is "no creator", never an error: a missing creator never stops a model being filed.
pub fn creator_name(raw: &str) -> Option<String> {
    let cut: String = raw.trim().chars().take(LONGEST).collect();
    let name = cut.trim_end();
    (!name.is_empty()).then(|| name.to_owned())
}

pub struct PgCreators(pub PgPool);

/// One creator as its page shows it (C2).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CreatorRow {
    pub id: CreatorId,
    pub owner: UserId,
    pub name: String,
    /// Every spelling that lands on it, its own name's among them, as the keys they are matched by.
    pub aliases: Vec<String>,
    /// The model sites its parts were imported from, by name.
    pub sites: Vec<String>,
    /// How many parts it made, in all the owner's libraries.
    pub parts: i64,
}

/// What [`PgCreators::rename`] did.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Renamed {
    /// Renamed, to this name as kept.
    Done(String),
    /// The name is another of the owner's creators, by its name or an alias: a merge, not a rename.
    Taken(CreatorId),
    /// A blank name.
    Blank,
    NoSuchCreator,
}

/// What [`PgCreators::merge`] did.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Merged {
    Done,
    /// Either creator is not the person's, or there is no such creator.
    NoSuchCreator,
    /// A creator merged into itself.
    Same,
}

impl PgCreators {
    /// The person's creator that `name` is an alias of, made with `name` as its own name when there is none. `None`
    /// for a blank name.
    ///
    /// Two imports of one new creator can ask at once. Each looks, makes, and claims the alias in one transaction; the
    /// one that loses the alias rolls back, so it leaves no creator behind, and looks again, finding the winner's.
    pub async fn resolve(&self, owner: UserId, name: &str) -> Result<Option<CreatorId>, DbError> {
        let Some(name) = creator_name(name) else {
            return Ok(None);
        };
        for _ in 0..3 {
            let mut tx = self.0.begin().await?;
            let found: Option<Uuid> = sqlx::query_scalar(
                "SELECT creator_id FROM creator_alias WHERE owner_id = $1 AND key = lower(btrim($2))",
            )
            .bind(owner.as_uuid())
            .bind(&name)
            .fetch_optional(&mut *tx)
            .await?;
            if let Some(found) = found {
                tx.commit().await?;
                return Ok(Some(CreatorId::from_uuid(found)));
            }
            let made = CreatorId::new();
            sqlx::query("INSERT INTO creator (id, owner_id, name) VALUES ($1, $2, $3)")
                .bind(made.as_uuid())
                .bind(owner.as_uuid())
                .bind(&name)
                .execute(&mut *tx)
                .await?;
            let claimed = sqlx::query(
                "INSERT INTO creator_alias (owner_id, key, creator_id) VALUES ($1, lower(btrim($2)), $3) \
                 ON CONFLICT DO NOTHING",
            )
            .bind(owner.as_uuid())
            .bind(&name)
            .bind(made.as_uuid())
            .execute(&mut *tx)
            .await?
            .rows_affected();
            if claimed == 1 {
                tx.commit().await?;
                return Ok(Some(made));
            }
            tx.rollback().await?;
        }
        Err(DbError::CreatorRaced { name })
    }

    /// Whose creator this is, or `None` for no such creator: what `auth::scope` checks a creator in a path against.
    pub async fn owner(&self, creator: CreatorId) -> Result<Option<UserId>, DbError> {
        let owner: Option<Uuid> = sqlx::query_scalar("SELECT owner_id FROM creator WHERE id = $1")
            .bind(creator.as_uuid())
            .fetch_optional(&self.0)
            .await?;
        Ok(owner.map(UserId::from_uuid))
    }

    /// One creator, with its aliases, the sites its parts came from and how many parts it made (C2).
    pub async fn get(&self, creator: CreatorId) -> Result<Option<CreatorRow>, DbError> {
        let row: Option<(Uuid, String)> =
            sqlx::query_as("SELECT owner_id, name FROM creator WHERE id = $1")
                .bind(creator.as_uuid())
                .fetch_optional(&self.0)
                .await?;
        let Some((owner, name)) = row else {
            return Ok(None);
        };
        let aliases: Vec<String> =
            sqlx::query_scalar("SELECT key FROM creator_alias WHERE creator_id = $1 ORDER BY key")
                .bind(creator.as_uuid())
                .fetch_all(&self.0)
                .await?;
        let sites: Vec<String> = sqlx::query_scalar(
            "SELECT DISTINCT s.vendor FROM part_source s JOIN part p ON p.id = s.part_id \
             WHERE p.creator_id = $1 AND s.vendor IS NOT NULL ORDER BY 1",
        )
        .bind(creator.as_uuid())
        .fetch_all(&self.0)
        .await?;
        let parts: i64 = sqlx::query_scalar("SELECT count(*) FROM part WHERE creator_id = $1")
            .bind(creator.as_uuid())
            .fetch_one(&self.0)
            .await?;
        Ok(Some(CreatorRow {
            id: creator,
            owner: UserId::from_uuid(owner),
            name,
            aliases,
            sites,
            parts,
        }))
    }

    /// Every creator of the library's owner, with how many of this library's parts each made: most first, then by
    /// name. Counted over the library's parts as the grid's creator facet counts them unfiltered, so the two agree.
    /// A creator with none here is listed with 0, for "Merge into…", which offers all of the person's.
    pub async fn in_library(
        &self,
        library: LibraryId,
    ) -> Result<Vec<(CreatorId, String, i64)>, DbError> {
        let rows: Vec<(Uuid, String, i64)> = sqlx::query_as(
            "SELECT c.id, c.name, count(p.id) FROM creator c \
             LEFT JOIN part p ON p.creator_id = c.id AND p.library_id = $1 \
             WHERE c.owner_id = (SELECT owner_id FROM library WHERE id = $1) \
             GROUP BY c.id, c.name ORDER BY count(p.id) DESC, lower(c.name), c.id",
        )
        .bind(library.as_uuid())
        .fetch_all(&self.0)
        .await?;
        Ok(rows
            .into_iter()
            .map(|(id, name, count)| (CreatorId::from_uuid(id), name, count))
            .collect())
    }

    /// Call a creator something else (C2). The old name stays an alias, so a page that still says it lands here; the new
    /// one becomes one, unless it is already another of the owner's creators, which is a merge. Every part's copy of
    /// the name changes in the same transaction, a batch a statement, so search finds the parts under the new name and
    /// no statement outruns the interactive ceiling.
    pub async fn rename(&self, creator: CreatorId, name: &str) -> Result<Renamed, DbError> {
        let Some(name) = creator_name(name) else {
            return Ok(Renamed::Blank);
        };
        let mut tx = self.0.begin().await?;
        let owner: Option<Uuid> =
            sqlx::query_scalar("SELECT owner_id FROM creator WHERE id = $1 FOR UPDATE")
                .bind(creator.as_uuid())
                .fetch_optional(&mut *tx)
                .await?;
        let Some(owner) = owner else {
            tx.rollback().await?;
            return Ok(Renamed::NoSuchCreator);
        };
        sqlx::query(
            "INSERT INTO creator_alias (owner_id, key, creator_id) VALUES ($1, lower(btrim($2)), $3) \
             ON CONFLICT DO NOTHING",
        )
        .bind(owner)
        .bind(&name)
        .bind(creator.as_uuid())
        .execute(&mut *tx)
        .await?;
        let holder: Uuid = sqlx::query_scalar(
            "SELECT creator_id FROM creator_alias WHERE owner_id = $1 AND key = lower(btrim($2))",
        )
        .bind(owner)
        .bind(&name)
        .fetch_one(&mut *tx)
        .await?;
        if holder != creator.as_uuid() {
            tx.rollback().await?;
            return Ok(Renamed::Taken(CreatorId::from_uuid(holder)));
        }
        sqlx::query("UPDATE creator SET name = $2 WHERE id = $1")
            .bind(creator.as_uuid())
            .bind(&name)
            .execute(&mut *tx)
            .await?;
        loop {
            let batch = sqlx::query(
                "UPDATE part SET creator_name = $2 WHERE id IN \
                   (SELECT id FROM part WHERE creator_id = $1 AND creator_name IS DISTINCT FROM $2 LIMIT $3)",
            )
            .bind(creator.as_uuid())
            .bind(&name)
            .bind(FILL_BATCH)
            .execute(&mut *tx)
            .await?
            .rows_affected();
            if batch < FILL_BATCH as u64 {
                break;
            }
        }
        tx.commit().await?;
        Ok(Renamed::Done(name))
    }

    /// Fold `from` into `into`, two names for one person (C2): its parts take `into` and its name, its aliases join
    /// `into`, so an import under any of its names lands on `into` from now on, a saved filter on it filters by `into`,
    /// and it goes. Both must be `owner`'s, checked here for `into`, which comes from a request body: either being
    /// somebody else's, or nobody's, is [`Merged::NoSuchCreator`] and changes nothing.
    pub async fn merge(
        &self,
        from: CreatorId,
        into: CreatorId,
        owner: UserId,
    ) -> Result<Merged, DbError> {
        if from == into {
            return Ok(Merged::Same);
        }
        let mut tx = self.0.begin().await?;
        // Both, locked in id order, so two merges of the same pair the other way round cannot deadlock.
        let locked: Vec<(Uuid, String)> = sqlx::query_as(
            "SELECT id, name FROM creator WHERE id = ANY($1) AND owner_id = $2 ORDER BY id FOR UPDATE",
        )
        .bind([from.as_uuid(), into.as_uuid()])
        .bind(owner.as_uuid())
        .fetch_all(&mut *tx)
        .await?;
        let survivor = locked
            .iter()
            .find(|(id, _)| *id == into.as_uuid())
            .map(|(_, name)| name.clone());
        let (2, Some(name)) = (locked.len(), survivor) else {
            tx.rollback().await?;
            return Ok(Merged::NoSuchCreator);
        };
        loop {
            let batch = sqlx::query(
                "UPDATE part SET creator_id = $2, creator_name = $3 WHERE id IN \
                   (SELECT id FROM part WHERE creator_id = $1 LIMIT $4)",
            )
            .bind(from.as_uuid())
            .bind(into.as_uuid())
            .bind(&name)
            .bind(FILL_BATCH)
            .execute(&mut *tx)
            .await?
            .rows_affected();
            if batch < FILL_BATCH as u64 {
                break;
            }
        }
        // Before the delete, which would take them with it.
        sqlx::query("UPDATE creator_alias SET creator_id = $2 WHERE creator_id = $1")
            .bind(from.as_uuid())
            .bind(into.as_uuid())
            .execute(&mut *tx)
            .await?;
        refile_filters(&mut tx, from.as_uuid(), into.as_uuid(), owner.as_uuid()).await?;
        sqlx::query("DELETE FROM creator WHERE id = $1")
            .bind(from.as_uuid())
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok(Merged::Done)
    }

    /// Set a part's creator by a person's choice, or clear it with `None`; the id and the copy of the name together.
    /// `false` when there is no such part, or the creator is somebody else's.
    pub async fn set_part(
        &self,
        part: PartId,
        creator: Option<CreatorId>,
    ) -> Result<bool, DbError> {
        let changed = match creator {
            Some(creator) => sqlx::query(
                "UPDATE part p SET creator_id = c.id, creator_name = c.name FROM creator c \
                 WHERE p.id = $1 AND c.id = $2 AND c.owner_id = p.owner_id",
            )
            .bind(part.as_uuid())
            .bind(creator.as_uuid())
            .execute(&self.0)
            .await?
            .rows_affected(),
            None => {
                sqlx::query("UPDATE part SET creator_id = NULL, creator_name = NULL WHERE id = $1")
                    .bind(part.as_uuid())
                    .execute(&self.0)
                    .await?
                    .rows_affected()
            }
        };
        Ok(changed == 1)
    }

    /// `PUT /api/parts/{id}/creator`: the part's creator by name, for its owner, or none. The name as it is kept,
    /// which for a creator already known is that creator's own spelling, not the one typed. `Ok(None)` with the part
    /// cleared; [`DbError::NoSuchPart`] for no such part or a part with no owner.
    pub async fn set_name(
        &self,
        part: PartId,
        name: Option<&str>,
    ) -> Result<Option<String>, DbError> {
        let owner: Option<Option<Uuid>> =
            sqlx::query_scalar("SELECT owner_id FROM part WHERE id = $1")
                .bind(part.as_uuid())
                .fetch_optional(&self.0)
                .await?;
        let Some(Some(owner)) = owner else {
            return Err(DbError::NoSuchPart { part });
        };
        let creator = match name {
            Some(name) => self.resolve(UserId::from_uuid(owner), name).await?,
            None => None,
        };
        self.set_part(part, creator).await?;
        Ok(
            sqlx::query_scalar("SELECT creator_name FROM part WHERE id = $1")
                .bind(part.as_uuid())
                .fetch_one(&self.0)
                .await?,
        )
    }

    /// Give the part at `source_path` the creator `name`, when it has none: what ingest does with what a page, an
    /// added folder, an upload or a bundle says (C1). Looked at before resolving, so filing a part again neither writes
    /// over a person's choice nor makes a creator nothing uses. `false` when nothing was written: no such part, a part
    /// with a creator already or with no owner, or a blank name.
    pub async fn fill_at(
        &self,
        library: LibraryId,
        source_path: &str,
        name: &str,
    ) -> Result<bool, DbError> {
        let part: Option<(Uuid, Option<Uuid>)> = sqlx::query_as(
            "SELECT id, owner_id FROM part WHERE library_id = $1 AND source_path = $2 AND creator_id IS NULL",
        )
        .bind(library.as_uuid())
        .bind(source_path)
        .fetch_optional(&self.0)
        .await?;
        let Some((part, Some(owner))) = part else {
            return Ok(false);
        };
        let Some(creator) = self.resolve(UserId::from_uuid(owner), name).await? else {
            return Ok(false);
        };
        Ok(sqlx::query(
            "UPDATE part p SET creator_id = c.id, creator_name = c.name FROM creator c \
             WHERE p.id = $1 AND c.id = $2 AND c.owner_id = p.owner_id AND p.creator_id IS NULL",
        )
        .bind(part)
        .bind(creator.as_uuid())
        .execute(&self.0)
        .await?
        .rows_affected()
            == 1)
    }

    /// Give every part of the library at `path` or under it the creator `name`, where it has none: an added folder's
    /// creator reaching the parts already filed from it, which a scan does not read again (C1). `''` is the whole
    /// models folder. How many parts were given it.
    pub async fn fill_under(
        &self,
        library: LibraryId,
        path: &str,
        name: &str,
    ) -> Result<u64, DbError> {
        let owner: Option<Option<Uuid>> =
            sqlx::query_scalar("SELECT owner_id FROM library WHERE id = $1")
                .bind(library.as_uuid())
                .fetch_optional(&self.0)
                .await?;
        let Some(Some(owner)) = owner else {
            return Ok(0);
        };
        let Some(creator) = self.resolve(UserId::from_uuid(owner), name).await? else {
            return Ok(0);
        };
        // A batch at a time, each its own statement: one UPDATE over a whole models folder outran the statement timeout
        // the request runs under, and left every part unfilled. Each batch fills only parts with none, so a retry
        // resumes where a failure stopped.
        let mut filled = 0;
        loop {
            let batch = sqlx::query(
                "UPDATE part p SET creator_id = c.id, creator_name = c.name FROM creator c \
                 WHERE c.id = $3 AND p.creator_id IS NULL AND p.owner_id = c.owner_id \
                   AND p.id IN (SELECT id FROM part \
                                 WHERE library_id = $1 AND creator_id IS NULL AND owner_id = $5 \
                                   AND ($2 = '' OR source_path = $2 OR left(source_path, length($2) + 1) = $2 || '/') \
                                 LIMIT $4)",
            )
            .bind(library.as_uuid())
            .bind(path)
            .bind(creator.as_uuid())
            .bind(FILL_BATCH)
            .bind(owner)
            .execute(&self.0)
            .await?
            .rows_affected();
            filled += batch;
            if batch < FILL_BATCH as u64 {
                return Ok(filled);
            }
        }
    }
}

/// Point every saved filter in `owner`'s libraries that names `from` at `into`, before `from` goes (C2). The one place
/// this crate reads inside a saved filter besides its category: a filter naming a creator that is gone would filter by
/// nobody and show an empty grid.
async fn refile_filters(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    from: Uuid,
    into: Uuid,
    owner: Uuid,
) -> Result<(), DbError> {
    sqlx::query(
        "UPDATE saved_filter SET search = jsonb_set(search, '{creator}', to_jsonb($2::text)) \
         WHERE search->>'creator' = $1::text \
           AND library_id IN (SELECT id FROM library WHERE owner_id = $3)",
    )
    .bind(from)
    .bind(into)
    .bind(owner)
    .execute(&mut **tx)
    .await?;
    Ok(())
}

/// Move every creator of `from` to `heir`, in the account deletion's own transaction (C1 stage 5). A creator whose name
/// or alias the heir already has is merged into the heir's: its parts point at the heir's creator, with its name, its
/// aliases the heir lacks join it, and it goes. The rest move whole. In the transaction that moves the parts, so nobody
/// sees a part naming a creator of another owner.
pub(crate) async fn move_creators(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    from: UserId,
    heir: UserId,
) -> Result<(), DbError> {
    // Each of `from`'s creators that clashes, and the heir's creator it joins: the one holding its own name's key, else
    // the one holding its first clashing alias.
    let merges: Vec<(Uuid, Uuid)> = sqlx::query_as(
        "SELECT DISTINCT ON (d.id) d.id, h.creator_id FROM creator d \
           JOIN creator_alias da ON da.creator_id = d.id \
           JOIN creator_alias h ON h.owner_id = $2 AND h.key = da.key \
          WHERE d.owner_id = $1 \
          ORDER BY d.id, (da.key = lower(btrim(d.name))) DESC, da.key",
    )
    .bind(from.as_uuid())
    .bind(heir.as_uuid())
    .fetch_all(&mut **tx)
    .await?;
    for (gone, into) in merges {
        sqlx::query(
            "UPDATE part p SET creator_id = c.id, creator_name = c.name FROM creator c \
             WHERE p.creator_id = $1 AND c.id = $2",
        )
        .bind(gone)
        .bind(into)
        .execute(&mut **tx)
        .await?;
        sqlx::query(
            "INSERT INTO creator_alias (owner_id, key, creator_id) \
             SELECT $3, key, $2 FROM creator_alias WHERE creator_id = $1 \
             ON CONFLICT DO NOTHING",
        )
        .bind(gone)
        .bind(into)
        .bind(heir.as_uuid())
        .execute(&mut **tx)
        .await?;
        // The person's libraries are the heir's by now (`delete_into` moves them first), and so are their filters.
        refile_filters(tx, gone, into, heir.as_uuid()).await?;
        sqlx::query("DELETE FROM creator WHERE id = $1")
            .bind(gone)
            .execute(&mut **tx)
            .await?;
    }
    sqlx::query("UPDATE creator_alias SET owner_id = $2 WHERE owner_id = $1")
        .bind(from.as_uuid())
        .bind(heir.as_uuid())
        .execute(&mut **tx)
        .await?;
    sqlx::query("UPDATE creator SET owner_id = $2 WHERE owner_id = $1")
        .bind(from.as_uuid())
        .bind(heir.as_uuid())
        .execute(&mut **tx)
        .await?;
    Ok(())
}
