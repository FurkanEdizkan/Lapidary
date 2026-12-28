//! `PUT /api/parts/{id}/creator`: who made a part (C1), and the creators' own pages (C2).
//!
//! The name is resolved among the owner's own creators, so any spelling of one they already have is that one, and the
//! answer is the name as it is kept. `null` or a blank clears it. `auth::scope` lets only the owner here, and only a
//! creator's owner reach `/api/creators/{id}`.

use crate::AppState;
use crate::folders::refused;
use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use lapidary_core::{CreatorId, LibraryId, PartId};
use lapidary_db::{DbError, Merged, PgCreators, Renamed, creator_name};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// One of a library owner's creators, and how many of this library's parts it made (C2).
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct CreatorCount {
    pub id: CreatorId,
    pub name: String,
    #[ts(type = "number")]
    pub count: i64,
}

/// One creator's page (C2).
#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct Creator {
    pub id: CreatorId,
    pub name: String,
    /// Every spelling that lands on it, lowercased as they are matched, its own name's among them.
    pub aliases: Vec<String>,
    /// The model sites its parts came from.
    pub sites: Vec<String>,
    /// How many parts it made, in all its owner's libraries.
    #[ts(type = "number")]
    pub parts: i64,
}

#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct RenameCreator {
    pub name: String,
}

#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MergeCreator {
    /// The creator this one joins. Checked against the signed-in person here: it comes from the body, where
    /// `auth::scope` does not look.
    pub into: CreatorId,
}

/// The routes under `/api/creators` and a library's creator index, in a router of their own for the reason
/// `tags::reads` gives.
pub(crate) fn routes() -> axum::Router<AppState> {
    axum::Router::new()
        .route("/api/libraries/{id}/creators", axum::routing::get(index))
        .route("/api/creators/{id}", axum::routing::get(one).patch(rename))
        .route("/api/creators/{id}/merge", axum::routing::post(merge))
}

/// A creator that is not the signed-in person's, or is nobody's: one answer for both, so nobody learns which ids
/// are somebody else's.
pub(crate) fn no_such_creator() -> Response {
    refused(
        StatusCode::NOT_FOUND,
        "noSuchCreator",
        "That creator is not one of yours, or no longer exists. Open Creators again to see the ones you have.",
    )
}

/// `GET /api/libraries/{id}/creators`: every creator of the library's owner, most parts here first.
pub async fn index(State(app): State<AppState>, Path(library): Path<LibraryId>) -> Response {
    match PgCreators(app.db).in_library(library).await {
        Ok(rows) => Json(
            rows.into_iter()
                .map(|(id, name, count)| CreatorCount { id, name, count })
                .collect::<Vec<_>>(),
        )
        .into_response(),
        Err(err) => crate::folders::internal_error(&err, "creator index failed"),
    }
}

/// `GET /api/creators/{id}`: one creator, its aliases, its sites and how many parts it made.
pub async fn one(State(app): State<AppState>, Path(creator): Path<CreatorId>) -> Response {
    match PgCreators(app.db).get(creator).await {
        Ok(Some(row)) => Json(Creator {
            id: row.id,
            name: row.name,
            aliases: row.aliases,
            sites: row.sites,
            parts: row.parts,
        })
        .into_response(),
        Ok(None) => no_such_creator(),
        Err(err) => crate::folders::internal_error(&err, "creator read failed"),
    }
}

/// `PATCH /api/creators/{id}`: call it something else. A name another of the person's creators answers to is a
/// `409` naming that creator, since that is a merge.
pub async fn rename(
    State(app): State<AppState>,
    Path(creator): Path<CreatorId>,
    Json(body): Json<RenameCreator>,
) -> Response {
    match PgCreators(app.db.clone()).rename(creator, &body.name).await {
        Ok(Renamed::Done(_)) => one(State(app), Path(creator)).await,
        Ok(Renamed::Taken(other)) => (
            StatusCode::CONFLICT,
            Json(serde_json::json!({
                "reason": "creatorNameTaken",
                "creator": other,
                "message": "Another of your creators already goes by that name. Merge this one into it instead.",
            })),
        )
            .into_response(),
        Ok(Renamed::Blank) => refused(
            StatusCode::BAD_REQUEST,
            "creatorNameBlank",
            "A creator needs a name. Type one and save again.",
        ),
        Ok(Renamed::NoSuchCreator) => no_such_creator(),
        Err(err) => crate::folders::internal_error(&err, "renaming a creator failed"),
    }
}

/// `POST /api/creators/{id}/merge {into}`: fold this creator into `into`. Somebody else's `into` is the same `404` as
/// one that does not exist, and changes nothing.
pub async fn merge(
    State(app): State<AppState>,
    axum::Extension(user): axum::Extension<crate::auth::CurrentUser>,
    Path(creator): Path<CreatorId>,
    Json(body): Json<MergeCreator>,
) -> Response {
    match PgCreators(app.db).merge(creator, body.into, user.id).await {
        Ok(Merged::Done) => StatusCode::NO_CONTENT.into_response(),
        Ok(Merged::NoSuchCreator) => no_such_creator(),
        Ok(Merged::Same) => refused(
            StatusCode::BAD_REQUEST,
            "mergeIntoItself",
            "A creator cannot be merged into itself. Choose another creator to merge it into.",
        ),
        Err(err) => crate::folders::internal_error(&err, "merging creators failed"),
    }
}

#[derive(Debug, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct SetCreator {
    pub name: Option<String>,
}

#[derive(Debug, Serialize, TS)]
#[ts(export)]
#[serde(rename_all = "camelCase")]
pub struct PartCreator {
    /// The creator's name as kept, which may be spelt otherwise than what was sent.
    pub name: Option<String>,
}

pub async fn set(
    State(state): State<AppState>,
    Path(part): Path<PartId>,
    Json(body): Json<SetCreator>,
) -> Response {
    let name = body.name.as_deref().and_then(creator_name);
    match PgCreators(state.db).set_name(part, name.as_deref()).await {
        Ok(name) => Json(PartCreator { name }).into_response(),
        Err(DbError::NoSuchPart { .. }) => crate::derive::no_such_part(),
        Err(err) => crate::derive::internal_error(&err, "setting a part's creator failed"),
    }
}
