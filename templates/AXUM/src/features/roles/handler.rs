//! Handlers HTTP de roles: CRUD admin con validación de id y envelope JSON.
use axum::{Json, extract::State, http::StatusCode};

use crate::{
    error::AppError,
    security::auth_guard::AdminUser,
    state::AppState,
    validation::{ValidatedId, ValidatedJson, ValidatedQuery},
};

use super::{
    dto::{CreateRoleRequest, RoleListResponse, RoleQuery, RoleResponse, UpdateRoleRequest},
    service,
};

pub async fn list(
    _admin: AdminUser,
    ValidatedQuery(query): ValidatedQuery<RoleQuery>,
    State(state): State<AppState>,
) -> Result<Json<RoleListResponse>, AppError> {
    Ok(Json(service::list(&state.db, query).await?))
}

pub async fn get_by_id(
    ValidatedId(id): ValidatedId,
    _admin: AdminUser,
    State(state): State<AppState>,
) -> Result<Json<RoleResponse>, AppError> {
    Ok(Json(service::get_by_id(&state.db, &id).await?))
}

pub async fn create(
    _admin: AdminUser,
    State(state): State<AppState>,
    ValidatedJson(body): ValidatedJson<CreateRoleRequest>,
) -> Result<(StatusCode, Json<RoleResponse>), AppError> {
    let role = service::create(&state.db, body).await?;
    Ok((StatusCode::CREATED, Json(role)))
}

pub async fn update(
    ValidatedId(id): ValidatedId,
    _admin: AdminUser,
    State(state): State<AppState>,
    ValidatedJson(body): ValidatedJson<UpdateRoleRequest>,
) -> Result<Json<RoleResponse>, AppError> {
    Ok(Json(service::update(&state.db, &id, body).await?))
}

pub async fn delete(
    ValidatedId(id): ValidatedId,
    _admin: AdminUser,
    State(state): State<AppState>,
) -> Result<Json<serde_json::Value>, AppError> {
    service::delete(&state.db, &id).await?;
    Ok(Json(
        serde_json::json!({ "message": "Role deleted successfully" }),
    ))
}
