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
