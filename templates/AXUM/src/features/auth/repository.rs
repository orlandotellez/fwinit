//! Repositorio SQLx de auth: consultas de usuarios y sesiones en Postgres.
use chrono::{DateTime, Utc};
use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppError;

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct AuthUserRecord {
    pub id: String,
    pub name: String,
    pub email: String,
    pub password_hash: String,
    pub role: String,
    pub is_active: bool,
    pub deleted_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct SessionRecord {
    pub id: String,
    pub user_id: String,
    pub refresh_token: String,
    pub expires_at: DateTime<Utc>,
}

const AUTH_USER_COLUMNS: &str =
    r#"u.id, u.name, u.email, u.password_hash, r.name AS role, u.is_active, u.deleted_at"#;

pub async fn find_user_by_email(
    pool: &PgPool,
    email: &str,
) -> Result<Option<AuthUserRecord>, AppError> {
    let query = format!(
        r#"SELECT {AUTH_USER_COLUMNS}
           FROM "user" u
           INNER JOIN role r ON r.id = u.role_id
           WHERE u.email = $1 AND r.deleted_at IS NULL
           LIMIT 1"#
    );
    let row = sqlx::query_as::<_, AuthUserRecord>(&query)
        .bind(email)
        .fetch_optional(pool)
        .await?;
    Ok(row)
}

pub async fn find_user_by_id(
    pool: &PgPool,
    user_id: &str,
) -> Result<Option<AuthUserRecord>, AppError> {
    let query = format!(
        r#"SELECT {AUTH_USER_COLUMNS}
           FROM "user" u
           INNER JOIN role r ON r.id = u.role_id
           WHERE u.id = $1 AND r.deleted_at IS NULL
           LIMIT 1"#
    );
    let row = sqlx::query_as::<_, AuthUserRecord>(&query)
        .bind(user_id)
        .fetch_optional(pool)
        .await?;
    Ok(row)
}

pub async fn create_session(
    pool: &PgPool,
    user_id: &str,
    refresh_token_hash: &str,
    expires_at: DateTime<Utc>,
) -> Result<(), AppError> {
    sqlx::query(
        "INSERT INTO session (id, user_id, refresh_token, expires_at) VALUES ($1, $2, $3, $4)",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(refresh_token_hash)
    .bind(expires_at)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn find_session_by_token(
    pool: &PgPool,
    refresh_token_hash: &str,
) -> Result<Option<SessionRecord>, AppError> {
    let row = sqlx::query_as::<_, SessionRecord>(
        "SELECT id, user_id, refresh_token, expires_at FROM session WHERE refresh_token = $1 LIMIT 1",
    )
    .bind(refresh_token_hash)
    .fetch_optional(pool)
    .await?;
    Ok(row)
}

pub async fn delete_session(pool: &PgPool, refresh_token_hash: &str) -> Result<bool, AppError> {
    let deleted =
        sqlx::query_as::<_, (String,)>("DELETE FROM session WHERE refresh_token = $1 RETURNING id")
            .bind(refresh_token_hash)
            .fetch_optional(pool)
            .await?;
    Ok(deleted.is_some())
}
