//! Handlers HTTP de usuarios: CRUD admin y toggle de activo.
use axum::{Json, extract::State, http::StatusCode};

use crate::{
    error::AppError,
    security::auth_guard::AdminUser,
    state::AppState,
    validation::{ValidatedId, ValidatedJson, ValidatedQuery},
};

use super::{
    dto::{
        CreateUserRequest, ToggleActiveRequest, UpdateUserRequest, UserListResponse, UserQuery,
        UserResponse,
    },
    service,
};

pub const ERROR_DELETE_SELF: &str = "You cannot delete your own account";

pub async fn list(
    _admin: AdminUser,
    ValidatedQuery(query): ValidatedQuery<UserQuery>,
    State(state): State<AppState>,
) -> Result<Json<UserListResponse>, AppError> {
    Ok(Json(service::list(&state.db, query).await?))
}

pub async fn get_by_id(
    ValidatedId(id): ValidatedId,
    _admin: AdminUser,
    State(state): State<AppState>,
) -> Result<Json<UserResponse>, AppError> {
    Ok(Json(service::get_by_id(&state.db, &id).await?))
}

pub async fn create(
    _admin: AdminUser,
    State(state): State<AppState>,
    ValidatedJson(body): ValidatedJson<CreateUserRequest>,
) -> Result<(StatusCode, Json<UserResponse>), AppError> {
    let user = service::create(&state.db, body).await?;
    Ok((StatusCode::CREATED, Json(user)))
}

pub async fn update(
    ValidatedId(id): ValidatedId,
    _admin: AdminUser,
    State(state): State<AppState>,
    ValidatedJson(body): ValidatedJson<UpdateUserRequest>,
) -> Result<Json<UserResponse>, AppError> {
    Ok(Json(service::update(&state.db, &id, body).await?))
}

pub async fn delete(
    ValidatedId(id): ValidatedId,
    admin: AdminUser,
    State(state): State<AppState>,
) -> Result<Json<serde_json::Value>, AppError> {
    if id == admin.0.id {
        return Err(AppError::validation(ERROR_DELETE_SELF));
    }
    service::delete(&state.db, &id).await?;
    Ok(Json(
        serde_json::json!({ "message": "User deleted successfully" }),
    ))
}

pub async fn toggle_active(
    ValidatedId(id): ValidatedId,
    _admin: AdminUser,
    State(state): State<AppState>,
    ValidatedJson(body): ValidatedJson<ToggleActiveRequest>,
) -> Result<Json<UserResponse>, AppError> {
    Ok(Json(
        service::toggle_active(&state.db, &id, body.is_active).await?,
    ))
}
