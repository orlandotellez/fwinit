//! Servicio de roles: validación, normalización y protecciones del rol admin.
use sqlx::PgPool;

use crate::{
    error::AppError,
    features::roles::{
        dto::{CreateRoleRequest, RoleListResponse, RoleQuery, RoleResponse, UpdateRoleRequest},
        repository::{self, RoleRecord},
    },
    validation::{
        Pagination, normalize_role_name, resolve_pagination, validate_max_length,
        validate_min_length,
    },
};

pub const ERROR_ROLE_NOT_FOUND: &str = "Role not found";
pub const ERROR_ROLE_NAME_EXISTS: &str = "Role name already exists";
pub const ERROR_ADMIN_RENAME: &str = "Cannot rename the admin role";
pub const ERROR_ADMIN_DELETE: &str = "Cannot delete the admin role";
pub const ERROR_ROLE_ASSIGNED: &str = "Cannot delete a role assigned to users";

fn to_response(role: RoleRecord) -> RoleResponse {
    RoleResponse {
        id: role.id,
        name: role.name,
        description: role.description,
        created_at: role.created_at,
        updated_at: role.updated_at,
    }
}

fn validate_role_name(raw: &str) -> Result<String, AppError> {
    let name = normalize_role_name(raw);
    validate_min_length(&name, 2, "Name must be at least 2 characters")?;
    validate_max_length(&name, 50, "Name must be at most 50 characters")?;
    Ok(name)
}

fn validate_description(description: Option<&str>) -> Result<Option<String>, AppError> {
    match description {
        None => Ok(None),
        Some(value) => {
            validate_max_length(value, 255, "Description must be at most 255 characters")?;
            Ok(Some(value.to_owned()))
        }
    }
}

pub async fn list(pool: &PgPool, query: RoleQuery) -> Result<RoleListResponse, AppError> {
    let pagination: Pagination = resolve_pagination(query.page, query.limit)?;
    let search = query
        .search
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let (roles, total) =
        repository::list(pool, search, pagination.limit, pagination.offset()).await?;

    Ok(RoleListResponse {
        roles: roles.into_iter().map(to_response).collect(),
        total,
        page: pagination.page,
        limit: pagination.limit,
    })
}

pub async fn get_by_id(pool: &PgPool, id: &str) -> Result<RoleResponse, AppError> {
    let role = repository::find_by_id(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found(ERROR_ROLE_NOT_FOUND))?;
    Ok(to_response(role))
}

pub async fn create(pool: &PgPool, body: CreateRoleRequest) -> Result<RoleResponse, AppError> {
    let name = validate_role_name(&body.name)?;
    let description = validate_description(body.description.as_deref())?;

    if repository::find_by_name(pool, &name).await?.is_some() {
        return Err(AppError::conflict(ERROR_ROLE_NAME_EXISTS));
    }

    let role = repository::create(pool, &name, description.as_deref()).await?;
    Ok(to_response(role))
}

pub async fn update(
    pool: &PgPool,
    id: &str,
    body: UpdateRoleRequest,
) -> Result<RoleResponse, AppError> {
    let existing = repository::find_by_id(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found(ERROR_ROLE_NOT_FOUND))?;

    let next_name = match body.name {
        Some(raw) => validate_role_name(&raw)?,
        None => existing.name.clone(),
    };
    if existing.name == "admin" && next_name != "admin" {
        return Err(AppError::conflict(ERROR_ADMIN_RENAME));
    }
    if next_name != existing.name
        && let Some(owner) = repository::find_by_name(pool, &next_name).await?
        && owner.id != id
    {
        return Err(AppError::conflict(ERROR_ROLE_NAME_EXISTS));
    }

    let next_description = match body.description {
        Some(value) => validate_description(value.as_deref())?,
        None => existing.description.clone(),
    };

    let role = repository::update(pool, id, &next_name, next_description.as_deref()).await?;
    Ok(to_response(role))
}

pub async fn delete(pool: &PgPool, id: &str) -> Result<(), AppError> {
    let existing = repository::find_by_id(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found(ERROR_ROLE_NOT_FOUND))?;

    if existing.name == "admin" {
        return Err(AppError::conflict(ERROR_ADMIN_DELETE));
    }
    let assigned_users = repository::count_users_by_role(pool, id).await?;
    if assigned_users > 0 {
        return Err(AppError::conflict(ERROR_ROLE_ASSIGNED));
    }

    repository::soft_delete(pool, id).await
}
