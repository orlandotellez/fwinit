//! Extractores y helpers de validación del borde HTTP: JSON con envelope
//! `{code,message}`, query params tipados, path UUID validado y normalización de
//! emails/roles.

use axum::{
    body::Bytes,
    extract::{FromRequest, FromRequestParts, Path, Request},
    http::request::Parts,
};
use serde::de::DeserializeOwned;
use uuid::Uuid;

use crate::error::AppError;

pub const DEFAULT_PAGE: u32 = 1;
pub const DEFAULT_LIMIT: u32 = 50;
pub const MAX_LIMIT: u32 = 100;

#[derive(Debug, Clone)]
pub struct ValidatedJson<T>(pub T);

impl<T, S> FromRequest<S> for ValidatedJson<T>
where
    T: DeserializeOwned,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request(request: Request, state: &S) -> Result<Self, Self::Rejection> {
        let bytes = Bytes::from_request(request, state)
            .await
            .map_err(|_| AppError::validation("Invalid request body"))?;
        if bytes.is_empty() {
            return Err(AppError::validation("Request body is required"));
        }
        let value = serde_json::from_slice::<T>(&bytes)
            .map_err(|error| AppError::validation(serde_error_message(&error)))?;
        Ok(Self(value))
    }
}

#[derive(Debug, Clone)]
pub struct ValidatedQuery<T>(pub T);

impl<T, S> FromRequestParts<S> for ValidatedQuery<T>
where
    T: DeserializeOwned,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let query = parts.uri.query().unwrap_or("");
        let value = serde_urlencoded::from_str::<T>(query)
            .map_err(|_| AppError::validation("Invalid query parameters"))?;
        Ok(Self(value))
    }
}

/// Path `:id` validado como UUID antes de que corran los guards de la DB.
#[derive(Debug, Clone)]
pub struct ValidatedId(pub String);

impl<S> FromRequestParts<S> for ValidatedId
where
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let Path(raw) = Path::<String>::from_request_parts(parts, state)
            .await
            .map_err(|_| AppError::validation("Invalid id"))?;
        validate_uuid(&raw, "Invalid id")?;
        Ok(Self(raw))
    }
}

fn serde_error_message(error: &serde_json::Error) -> String {
    let message = error.to_string();
    if let Some(field) = message
        .split("missing field `")
        .nth(1)
        .and_then(|rest| rest.split('`').next())
    {
        return format!("The field \"{field}\" is required");
    }
    "Invalid request body".to_owned()
}

pub fn normalize_email(value: &str) -> String {
    value.trim().to_ascii_lowercase()
}

pub fn normalize_role_name(value: &str) -> String {
    value.trim().to_ascii_lowercase()
}

pub fn validate_email(value: &str) -> Result<(), AppError> {
    let trimmed = value.trim();
    if trimmed.is_empty() || trimmed.chars().any(char::is_whitespace) {
        return Err(AppError::validation("Invalid email format"));
    }
    let mut parts = trimmed.split('@');
    let local = parts.next().unwrap_or_default();
    let domain = parts.next().unwrap_or_default();
    if parts.next().is_some()
        || local.is_empty()
        || domain.is_empty()
        || !domain.contains('.')
        || domain.starts_with('.')
        || domain.ends_with('.')
    {
        return Err(AppError::validation("Invalid email format"));
    }
    Ok(())
}

pub fn validate_email_normalized(value: &str) -> Result<String, AppError> {
    let email = normalize_email(value);
    validate_email(&email)?;
    Ok(email)
}

pub fn validate_uuid(value: &str, message: &str) -> Result<(), AppError> {
    if Uuid::parse_str(value).is_err() {
        return Err(AppError::validation(message));
    }
    Ok(())
}

pub fn validate_min_length(value: &str, min: usize, message: &str) -> Result<(), AppError> {
    if value.chars().count() < min {
        return Err(AppError::validation(message));
    }
    Ok(())
}

pub fn validate_max_length(value: &str, max: usize, message: &str) -> Result<(), AppError> {
    if value.chars().count() > max {
        return Err(AppError::validation(message));
    }
    Ok(())
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Pagination {
    pub page: u32,
    pub limit: u32,
}

impl Pagination {
    pub fn offset(self) -> i64 {
        i64::from(self.page.saturating_sub(1)) * i64::from(self.limit)
    }
}

pub fn resolve_pagination(page: Option<u32>, limit: Option<u32>) -> Result<Pagination, AppError> {
    let page = page.unwrap_or(DEFAULT_PAGE);
    let limit = limit.unwrap_or(DEFAULT_LIMIT);
    if page == 0 || limit == 0 || limit > MAX_LIMIT {
        return Err(AppError::validation("Invalid pagination"));
    }
    Ok(Pagination { page, limit })
}

pub fn parse_optional_refresh_token(bytes: &Bytes) -> Result<Option<String>, AppError> {
    if bytes.is_empty() {
        return Ok(None);
    }
    let value: serde_json::Value =
        serde_json::from_slice(bytes).map_err(|_| AppError::validation("Invalid request body"))?;

    match value {
        serde_json::Value::Null => Ok(None),
        serde_json::Value::Object(map) => match map.get("refresh_token") {
            None | Some(serde_json::Value::Null) => Ok(None),
            Some(serde_json::Value::String(token)) => {
                if token.is_empty() {
                    return Err(AppError::validation("Refresh token is required"));
                }
                Ok(Some(token.clone()))
            }
            Some(_) => Err(AppError::validation("Invalid refresh_token")),
        },
        _ => Err(AppError::validation("Invalid request body")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_and_normalizes_emails() {
        assert_eq!(normalize_email("  Admin@Example.COM "), "admin@example.com");
        assert!(validate_email("admin@example.com").is_ok());
        assert!(validate_email("invalid").is_err());
        assert!(validate_email("a b@example.com").is_err());
        assert!(validate_email("a@b..com").is_ok());
    }

    #[test]
    fn validates_pagination_bounds() {
        assert_eq!(
            resolve_pagination(None, None).unwrap(),
            Pagination { page: 1, limit: 50 }
        );
        assert!(resolve_pagination(Some(0), None).is_err());
        assert!(resolve_pagination(Some(1), Some(101)).is_err());
        assert!(resolve_pagination(Some(1), Some(100)).is_ok());
    }

    #[test]
    fn validates_uuid() {
        assert!(validate_uuid("not-a-uuid", "Invalid id").is_err());
        assert!(validate_uuid("00000000-0000-4000-8000-000000000001", "Invalid id").is_ok());
    }
}
