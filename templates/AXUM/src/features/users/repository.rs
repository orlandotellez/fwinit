//! Repositorio SQLx de usuarios: consultas con rol, conteo de admins y escrituras.
use chrono::{DateTime, Utc};
use sqlx::PgPool;
use uuid::Uuid;

use crate::error::{AppError, is_foreign_key_violation, is_unique_violation};

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct UserRecord {
    pub id: String,
    pub name: String,
    pub email: String,
    pub password_hash: String,
    pub role_id: String,
    pub role_name: String,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

const USER_COLUMNS: &str = r#"u.id, u.name, u.email, u.password_hash, u.role_id, r.name AS role_name, u.is_active, u.created_at, u.updated_at"#;
const USER_FROM: &str = r#"FROM "user" u INNER JOIN role r ON r.id = u.role_id"#;

pub async fn list(
    pool: &PgPool,
    search: Option<&str>,
    limit: u32,
    offset: i64,
) -> Result<(Vec<UserRecord>, i64), AppError> {
    let filter = "u.deleted_at IS NULL AND r.deleted_at IS NULL AND ($1::text IS NULL OR u.name ILIKE '%' || $1 || '%' OR u.email ILIKE '%' || $1 || '%')";

    let query = format!(
        "SELECT {USER_COLUMNS} {USER_FROM} WHERE {filter} ORDER BY u.name ASC LIMIT $2 OFFSET $3"
    );
    let rows = sqlx::query_as::<_, UserRecord>(&query)
        .bind(search)
        .bind(i64::from(limit))
        .bind(offset)
        .fetch_all(pool)
        .await?;

    let count_query = format!("SELECT COUNT(*) {USER_FROM} WHERE {filter}");
    let total = sqlx::query_scalar::<_, i64>(&count_query)
        .bind(search)
        .fetch_one(pool)
        .await?;

    Ok((rows, total))
}

async fn fetch_by_id(pool: &PgPool, id: &str) -> Result<Option<UserRecord>, AppError> {
    let query = format!(
        "SELECT {USER_COLUMNS} {USER_FROM} WHERE u.id = $1 AND u.deleted_at IS NULL AND r.deleted_at IS NULL LIMIT 1"
    );
    let row = sqlx::query_as::<_, UserRecord>(&query)
        .bind(id)
        .fetch_optional(pool)
        .await?;
    Ok(row)
}

pub async fn find_by_id(pool: &PgPool, id: &str) -> Result<Option<UserRecord>, AppError> {
    fetch_by_id(pool, id).await
}

pub async fn find_by_email(pool: &PgPool, email: &str) -> Result<Option<UserRecord>, AppError> {
    let query = format!(
        "SELECT {USER_COLUMNS} {USER_FROM} WHERE u.email = $1 AND u.deleted_at IS NULL AND r.deleted_at IS NULL LIMIT 1"
    );
    let row = sqlx::query_as::<_, UserRecord>(&query)
        .bind(email)
        .fetch_optional(pool)
        .await?;
    Ok(row)
}

pub async fn find_role_name_by_id(
    pool: &PgPool,
    role_id: &str,
) -> Result<Option<String>, AppError> {
    let name = sqlx::query_scalar::<_, String>(
        "SELECT name FROM role WHERE id = $1 AND deleted_at IS NULL LIMIT 1",
    )
    .bind(role_id)
    .fetch_optional(pool)
    .await?;
    Ok(name)
}

pub async fn count_active_admins(
    pool: &PgPool,
    exclude_user_id: Option<&str>,
) -> Result<i64, AppError> {
    let total = sqlx::query_scalar::<_, i64>(
        r#"SELECT COUNT(*)
           FROM "user" u
           INNER JOIN role r ON r.id = u.role_id
           WHERE r.name = 'admin'
             AND u.is_active = TRUE
             AND u.deleted_at IS NULL
             AND r.deleted_at IS NULL
             AND ($1::text IS NULL OR u.id <> $1)"#,
    )
    .bind(exclude_user_id)
    .fetch_one(pool)
    .await?;
    Ok(total)
}

pub async fn create(
    pool: &PgPool,
    name: &str,
    email: &str,
    password_hash: &str,
    role_id: &str,
) -> Result<UserRecord, AppError> {
    let inserted = sqlx::query_scalar::<_, String>(
        r#"INSERT INTO "user" (id, name, email, password_hash, role_id)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id"#,
    )
    .bind(Uuid::new_v4().to_string())
    .bind(name)
    .bind(email)
    .bind(password_hash)
    .bind(role_id)
    .fetch_one(pool)
    .await;

    let id = match inserted {
        Ok(id) => id,
        Err(error) if is_unique_violation(&error) => {
            return Err(AppError::conflict("Email already registered"));
        }
        Err(error) if is_foreign_key_violation(&error) => {
            return Err(AppError::conflict("Role does not exist"));
        }
        Err(error) => return Err(error.into()),
    };

    fetch_by_id(pool, &id)
        .await?
        .ok_or_else(|| AppError::not_found("User not found"))
}

pub async fn update(
    pool: &PgPool,
    id: &str,
    name: &str,
    email: &str,
    role_id: &str,
    is_active: bool,
) -> Result<UserRecord, AppError> {
    let updated = sqlx::query_scalar::<_, String>(
        r#"UPDATE "user"
           SET name = $2, email = $3, role_id = $4, is_active = $5, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL
           RETURNING id"#,
    )
    .bind(id)
    .bind(name)
    .bind(email)
    .bind(role_id)
    .bind(is_active)
    .fetch_optional(pool)
    .await;

    let updated_id = match updated {
        Ok(Some(updated_id)) => updated_id,
        Ok(None) => return Err(AppError::not_found("User not found")),
        Err(error) if is_unique_violation(&error) => {
            return Err(AppError::conflict("Email already registered"));
        }
        Err(error) if is_foreign_key_violation(&error) => {
            return Err(AppError::conflict("Role does not exist"));
        }
        Err(error) => return Err(error.into()),
    };

    fetch_by_id(pool, &updated_id)
        .await?
        .ok_or_else(|| AppError::not_found("User not found"))
}

pub async fn soft_delete(pool: &PgPool, id: &str) -> Result<(), AppError> {
    let deleted = sqlx::query_scalar::<_, String>(
        r#"UPDATE "user" SET deleted_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL
           RETURNING id"#,
    )
    .bind(id)
    .fetch_optional(pool)
    .await?;

    if deleted.is_none() {
        return Err(AppError::not_found("User not found"));
    }
    Ok(())
}
