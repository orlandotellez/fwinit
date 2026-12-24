//! Guards tipados de autenticación: `AuthUser` valida el JWT y recarga el usuario
//! activo y su rol desde Postgres; `AdminUser` exige rol `admin`.

use axum::{
    extract::FromRequestParts,
    http::{HeaderMap, header, request::Parts},
};

use crate::{
    error::AppError,
    security::{
        cookies::{ACCESS_TOKEN_COOKIE, parse_cookie_header},
        jwt::decode_access_token,
    },
    state::AppState,
};

pub const AUTH_REQUIRED_MESSAGE: &str = "Authentication required";
pub const ADMIN_ACCESS_REQUIRED_MESSAGE: &str = "Admin access required";
const BEARER_PREFIX: &str = "Bearer";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AuthUser {
    pub id: String,
    pub name: String,
    pub email: String,
    pub role: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AdminUser(pub AuthUser);

#[derive(sqlx::FromRow)]
struct AuthUserRow {
    id: String,
    name: String,
    email: String,
    role: String,
}

fn bearer_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::AUTHORIZATION)?.to_str().ok()?;
    let mut parts = raw.split(' ');
    let scheme = parts.next()?;
    let token = parts.next()?;
    if parts.next().is_some() || scheme != BEARER_PREFIX || token.is_empty() {
        return None;
    }
    Some(token.to_owned())
}

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let cookies = parse_cookie_header(&parts.headers);
        let token = cookies
            .get(ACCESS_TOKEN_COOKIE)
            .cloned()
            .or_else(|| bearer_token(&parts.headers))
            .ok_or_else(|| AppError::unauthorized(AUTH_REQUIRED_MESSAGE))?;

        let claims = decode_access_token(&token, &state.config.jwt_secret)
            .ok_or_else(|| AppError::unauthorized(AUTH_REQUIRED_MESSAGE))?;

        let row = sqlx::query_as::<_, AuthUserRow>(
            r#"SELECT u.id, u.name, u.email, r.name AS role
               FROM "user" u
               INNER JOIN role r ON r.id = u.role_id
               WHERE u.id = $1
                 AND u.deleted_at IS NULL
                 AND r.deleted_at IS NULL
                 AND u.is_active = TRUE
               LIMIT 1"#,
        )
        .bind(&claims.user_id)
        .fetch_optional(&state.db)
        .await?;

        let row = row.ok_or_else(|| AppError::unauthorized(AUTH_REQUIRED_MESSAGE))?;

        Ok(Self {
            id: row.id,
            name: row.name,
            email: row.email,
            role: row.role,
        })
    }
}

impl FromRequestParts<AppState> for AdminUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let user = AuthUser::from_request_parts(parts, state).await?;
        if user.role != "admin" {
            return Err(AppError::forbidden(ADMIN_ACCESS_REQUIRED_MESSAGE));
        }
        Ok(Self(user))
    }
}
