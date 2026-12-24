//! Repositorio SQLx de roles: consultas CRUD con soft delete y conteo de usuarios.
use chrono::{DateTime, Utc};
use sqlx::PgPool;
use uuid::Uuid;

use crate::error::{AppError, is_unique_violation};

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct RoleRecord {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

const ROLE_COLUMNS: &str = "id, name, description, created_at, updated_at";

pub async fn list(
    pool: &PgPool,
    search: Option<&str>,
    limit: u32,
    offset: i64,
) -> Result<(Vec<RoleRecord>, i64), AppError> {
    let filter = "deleted_at IS NULL AND ($1::text IS NULL OR name ILIKE '%' || $1 || '%')";

    let query = format!(
        "SELECT {ROLE_COLUMNS} FROM role WHERE {filter} ORDER BY name ASC LIMIT $2 OFFSET $3"
    );
    let rows = sqlx::query_as::<_, RoleRecord>(&query)
        .bind(search)
        .bind(i64::from(limit))
        .bind(offset)
        .fetch_all(pool)
        .await?;

    let count_query = format!("SELECT COUNT(*) FROM role WHERE {filter}");
    let total = sqlx::query_scalar::<_, i64>(&count_query)
        .bind(search)
        .fetch_one(pool)
        .await?;

    Ok((rows, total))
}

pub async fn find_by_id(pool: &PgPool, id: &str) -> Result<Option<RoleRecord>, AppError> {
    let query =
        format!("SELECT {ROLE_COLUMNS} FROM role WHERE id = $1 AND deleted_at IS NULL LIMIT 1");
    let row = sqlx::query_as::<_, RoleRecord>(&query)
        .bind(id)
        .fetch_optional(pool)
        .await?;
    Ok(row)
}

pub async fn find_by_name(pool: &PgPool, name: &str) -> Result<Option<RoleRecord>, AppError> {
    let query =
        format!("SELECT {ROLE_COLUMNS} FROM role WHERE name = $1 AND deleted_at IS NULL LIMIT 1");
    let row = sqlx::query_as::<_, RoleRecord>(&query)
        .bind(name)
        .fetch_optional(pool)
        .await?;
    Ok(row)
}

pub async fn create(
    pool: &PgPool,
    name: &str,
    description: Option<&str>,
) -> Result<RoleRecord, AppError> {
    let query = format!(
        "INSERT INTO role (id, name, description) VALUES ($1, $2, $3) RETURNING {ROLE_COLUMNS}"
    );
    let result = sqlx::query_as::<_, RoleRecord>(&query)
        .bind(Uuid::new_v4().to_string())
        .bind(name)
        .bind(description)
        .fetch_one(pool)
        .await;

    match result {
        Ok(row) => Ok(row),
        Err(error) if is_unique_violation(&error) => {
            Err(AppError::conflict("Role name already exists"))
        }
        Err(error) => Err(error.into()),
    }
}

pub async fn update(
    pool: &PgPool,
    id: &str,
    name: &str,
    description: Option<&str>,
) -> Result<RoleRecord, AppError> {
    let query = format!(
        "UPDATE role SET name = $2, description = $3, updated_at = NOW()
         WHERE id = $1 AND deleted_at IS NULL
         RETURNING {ROLE_COLUMNS}"
    );
    let result = sqlx::query_as::<_, RoleRecord>(&query)
        .bind(id)
        .bind(name)
        .bind(description)
        .fetch_optional(pool)
        .await;

    match result {
        Ok(Some(row)) => Ok(row),
        Ok(None) => Err(AppError::not_found("Role not found")),
        Err(error) if is_unique_violation(&error) => {
            Err(AppError::conflict("Role name already exists"))
        }
        Err(error) => Err(error.into()),
    }
}

pub async fn soft_delete(pool: &PgPool, id: &str) -> Result<(), AppError> {
    let deleted = sqlx::query_as::<_, (String,)>(
        "UPDATE role SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?;

    if deleted.is_none() {
        return Err(AppError::not_found("Role not found"));
    }
    Ok(())
}

pub async fn count_users_by_role(pool: &PgPool, role_id: &str) -> Result<i64, AppError> {
    let total = sqlx::query_scalar::<_, i64>(
        r#"SELECT COUNT(*) FROM "user" WHERE role_id = $1 AND deleted_at IS NULL"#,
    )
    .bind(role_id)
    .fetch_one(pool)
    .await?;
    Ok(total)
}
