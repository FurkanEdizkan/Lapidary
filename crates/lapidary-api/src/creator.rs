//! `PUT /api/parts/{id}/creator`: who made a part (C1).
//!
//! The name is resolved among the owner's own creators, so any spelling of one they already have is that one, and the
//! answer is the name as it is kept. `null` or a blank clears it. `auth::scope` lets only the owner here.

use crate::AppState;
use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use lapidary_core::PartId;
use lapidary_db::{DbError, PgCreators, creator_name};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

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
