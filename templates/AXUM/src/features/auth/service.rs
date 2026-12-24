//! Servicio de auth: login, rotación atómica de refresh, logout y generación de tokens.
use chrono::{Duration, Utc};
use sqlx::PgPool;

use crate::{
    config::Config,
    error::AppError,
    features::auth::{
        dto::UserSummary,
        repository::{self, AuthUserRecord},
    },
    security::{
        hash_token,
        jwt::{GeneratedTokens, decode_refresh_token, generate_tokens},
        password::verify_password,
    },
    validation::normalize_email,
};

pub const ERROR_INVALID_CREDENTIALS: &str = "Invalid credentials";
pub const ERROR_INVALID_REFRESH: &str = "Invalid or expired refresh token";
pub const ERROR_REFRESH_REQUIRED: &str = "Refresh token is required";
pub const ERROR_USER_NOT_FOUND: &str = "User not found";

#[derive(Debug, Clone)]
pub struct LoginOutcome {
    pub access_token: String,
    pub refresh_token: String,
    pub user: UserSummary,
}

fn user_summary(user: &AuthUserRecord) -> UserSummary {
    UserSummary {
        id: user.id.clone(),
        name: user.name.clone(),
        email: user.email.clone(),
        role: user.role.clone(),
    }
}

pub async fn login(
    pool: &PgPool,
    config: &Config,
    email: &str,
    password: &str,
) -> Result<LoginOutcome, AppError> {
    let normalized_email = normalize_email(email);
    let user = repository::find_user_by_email(pool, &normalized_email)
        .await?
        .ok_or_else(|| AppError::unauthorized(ERROR_INVALID_CREDENTIALS))?;

    if user.deleted_at.is_some() || !user.is_active {
        return Err(AppError::unauthorized(ERROR_INVALID_CREDENTIALS));
    }

    let matches = verify_password(password.to_owned(), user.password_hash.clone()).await?;
    if !matches {
        return Err(AppError::unauthorized(ERROR_INVALID_CREDENTIALS));
    }

    let tokens = generate_tokens(
        &user.id,
        &user.email,
        &user.role,
        config.access_token_ttl_seconds,
        config.refresh_token_ttl_seconds,
        &config.jwt_secret,
        &config.jwt_refresh_secret,
    )?;
    let expires_at = Utc::now() + Duration::seconds(config.refresh_token_ttl_seconds);
    repository::create_session(
        pool,
        &user.id,
        &hash_token(&tokens.refresh_token),
        expires_at,
    )
    .await?;

    Ok(LoginOutcome {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        user: user_summary(&user),
    })
}

pub async fn refresh(
    pool: &PgPool,
    config: &Config,
    refresh_token: &str,
) -> Result<GeneratedTokens, AppError> {
    if refresh_token.is_empty() {
        return Err(AppError::unauthorized(ERROR_REFRESH_REQUIRED));
    }

    let payload = decode_refresh_token(refresh_token, &config.jwt_refresh_secret)
        .ok_or_else(|| AppError::unauthorized(ERROR_INVALID_REFRESH))?;

    let token_hash = hash_token(refresh_token);
    let session = repository::find_session_by_token(pool, &token_hash)
        .await?
        .ok_or_else(|| AppError::unauthorized(ERROR_INVALID_REFRESH))?;

    if session.expires_at < Utc::now() {
        return Err(AppError::unauthorized(ERROR_INVALID_REFRESH));
    }

    let user = repository::find_user_by_id(pool, &payload.user_id)
        .await?
        .ok_or_else(|| AppError::unauthorized(ERROR_USER_NOT_FOUND))?;
    if user.deleted_at.is_some() || !user.is_active {
        return Err(AppError::unauthorized(ERROR_USER_NOT_FOUND));
    }

    // Atomic single-use rotation: only the request that deletes the old session issues a new one.
    let revoked = repository::delete_session(pool, &token_hash).await?;
    if !revoked {
        return Err(AppError::unauthorized(ERROR_INVALID_REFRESH));
    }

    let new_tokens = generate_tokens(
        &user.id,
        &user.email,
        &user.role,
        config.access_token_ttl_seconds,
        config.refresh_token_ttl_seconds,
        &config.jwt_secret,
        &config.jwt_refresh_secret,
    )?;
    let expires_at = Utc::now() + Duration::seconds(config.refresh_token_ttl_seconds);
    repository::create_session(
        pool,
        &user.id,
        &hash_token(&new_tokens.refresh_token),
        expires_at,
    )
    .await?;

    Ok(new_tokens)
}

pub async fn logout(pool: &PgPool, refresh_token: Option<&str>) -> Result<(), AppError> {
    if let Some(token) = refresh_token.filter(|token| !token.is_empty()) {
        repository::delete_session(pool, &hash_token(token)).await?;
    }
    Ok(())
}
