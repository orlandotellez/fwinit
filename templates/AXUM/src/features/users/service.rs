//! Servicio de usuarios: normalización, protección del último admin y hash de passwords.
use sqlx::PgPool;

use crate::{
    error::AppError,
    features::users::{
        dto::{
            CreateUserRequest, RoleRef, UpdateUserRequest, UserListResponse, UserQuery,
            UserResponse,
        },
        repository::{self, UserRecord},
    },
    security::password::hash_password,
    validation::{
        resolve_pagination, validate_email_normalized, validate_min_length, validate_uuid,
    },
};

pub const ERROR_USER_NOT_FOUND: &str = "User not found";
pub const ERROR_EMAIL_EXISTS: &str = "Email already registered";
pub const ERROR_ROLE_NOT_FOUND: &str = "Role does not exist";
pub const ERROR_LAST_ADMIN: &str = "Cannot remove the last admin";

fn to_response(user: UserRecord) -> UserResponse {
    UserResponse {
        id: user.id,
        name: user.name,
        email: user.email,
        role: RoleRef {
            id: user.role_id,
            name: user.role_name,
        },
        is_active: user.is_active,
        created_at: user.created_at,
        updated_at: user.updated_at,
    }
}

fn validate_name(raw: &str) -> Result<String, AppError> {
    let name = raw.trim().to_owned();
    validate_min_length(&name, 2, "Name must be at least 2 characters")?;
    Ok(name)
}

pub async fn list(pool: &PgPool, query: UserQuery) -> Result<UserListResponse, AppError> {
    let pagination = resolve_pagination(query.page, query.limit)?;
    let search = query
        .search
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let (users, total) =
        repository::list(pool, search, pagination.limit, pagination.offset()).await?;

    Ok(UserListResponse {
        users: users.into_iter().map(to_response).collect(),
        total,
        page: pagination.page,
        limit: pagination.limit,
    })
}

pub async fn get_by_id(pool: &PgPool, id: &str) -> Result<UserResponse, AppError> {
    let user = repository::find_by_id(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found(ERROR_USER_NOT_FOUND))?;
    Ok(to_response(user))
}

pub async fn create(pool: &PgPool, body: CreateUserRequest) -> Result<UserResponse, AppError> {
    let name = validate_name(&body.name)?;
    let email = validate_email_normalized(&body.email)?;
    validate_min_length(&body.password, 8, "Password must be at least 8 characters")?;
    validate_uuid(&body.role_id, "Invalid role id")?;

    if repository::find_role_name_by_id(pool, &body.role_id)
        .await?
        .is_none()
    {
        return Err(AppError::conflict(ERROR_ROLE_NOT_FOUND));
    }
    if repository::find_by_email(pool, &email).await?.is_some() {
        return Err(AppError::conflict(ERROR_EMAIL_EXISTS));
    }

    let password_hash = hash_password(body.password).await?;
    let user = repository::create(pool, &name, &email, &password_hash, &body.role_id).await?;
    Ok(to_response(user))
}

struct UpdateData {
    name: Option<String>,
    email: Option<String>,
    role_id: Option<String>,
    is_active: Option<bool>,
}

async fn apply_update(pool: &PgPool, id: &str, data: UpdateData) -> Result<UserResponse, AppError> {
    let existing = repository::find_by_id(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found(ERROR_USER_NOT_FOUND))?;

    let next_name = match data.name {
        Some(name) => validate_name(&name)?,
        None => existing.name.clone(),
    };
    let next_email = match data.email {
        Some(email) => validate_email_normalized(&email)?,
        None => existing.email.clone(),
    };
    if next_email != existing.email
        && let Some(owner) = repository::find_by_email(pool, &next_email).await?
        && owner.id != id
    {
        return Err(AppError::conflict(ERROR_EMAIL_EXISTS));
    }

    let next_role_id = match data.role_id {
        Some(role_id) => {
            validate_uuid(&role_id, "Invalid role id")?;
            role_id
        }
        None => existing.role_id.clone(),
    };
    let next_role_name = if next_role_id != existing.role_id {
        repository::find_role_name_by_id(pool, &next_role_id)
            .await?
            .ok_or_else(|| AppError::conflict(ERROR_ROLE_NOT_FOUND))?
    } else {
        existing.role_name.clone()
    };

    let next_is_active = data.is_active.unwrap_or(existing.is_active);
    let removes_last_admin = existing.role_name == "admin"
        && existing.is_active
        && (!next_is_active || next_role_name != "admin");
    if removes_last_admin {
        let other_admins = repository::count_active_admins(pool, Some(id)).await?;
        if other_admins == 0 {
            return Err(AppError::conflict(ERROR_LAST_ADMIN));
        }
    }

    let user = repository::update(
        pool,
        id,
        &next_name,
        &next_email,
        &next_role_id,
        next_is_active,
    )
    .await?;
    Ok(to_response(user))
}

pub async fn update(
    pool: &PgPool,
    id: &str,
    body: UpdateUserRequest,
) -> Result<UserResponse, AppError> {
    apply_update(
        pool,
        id,
        UpdateData {
            name: body.name,
            email: body.email,
            role_id: body.role_id,
            is_active: None,
        },
    )
    .await
}

pub async fn toggle_active(
    pool: &PgPool,
    id: &str,
    is_active: bool,
) -> Result<UserResponse, AppError> {
    apply_update(
        pool,
        id,
        UpdateData {
            name: None,
            email: None,
            role_id: None,
            is_active: Some(is_active),
        },
    )
    .await
}

pub async fn delete(pool: &PgPool, id: &str) -> Result<(), AppError> {
    let existing = repository::find_by_id(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found(ERROR_USER_NOT_FOUND))?;

    if existing.role_name == "admin" && existing.is_active {
        let other_admins = repository::count_active_admins(pool, Some(id)).await?;
        if other_admins == 0 {
            return Err(AppError::conflict(ERROR_LAST_ADMIN));
        }
    }

    repository::soft_delete(pool, id).await
}
