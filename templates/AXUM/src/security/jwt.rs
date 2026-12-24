//! JWT HS256 de acceso y refresh. El refresh lleva `jti` único para que cada
//! rotación genere un token distinto aunque ocurra en el mismo segundo.

use chrono::Utc;
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation, decode, encode};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::error::AppError;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AccessClaims {
    #[serde(rename = "userId")]
    pub user_id: String,
    pub email: String,
    pub role: String,
    pub iat: i64,
    pub exp: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RefreshClaims {
    #[serde(rename = "userId")]
    pub user_id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub jti: Option<String>,
    pub iat: i64,
    pub exp: i64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GeneratedTokens {
    pub access_token: String,
    pub refresh_token: String,
}

pub fn generate_tokens(
    user_id: &str,
    email: &str,
    role: &str,
    access_ttl_seconds: i64,
    refresh_ttl_seconds: i64,
    access_secret: &str,
    refresh_secret: &str,
) -> Result<GeneratedTokens, AppError> {
    let now = Utc::now().timestamp();
    let access_claims = AccessClaims {
        user_id: user_id.to_owned(),
        email: email.to_owned(),
        role: role.to_owned(),
        iat: now,
        exp: now + access_ttl_seconds,
    };
    let refresh_claims = RefreshClaims {
        user_id: user_id.to_owned(),
        jti: Some(Uuid::new_v4().to_string()),
        iat: now,
        exp: now + refresh_ttl_seconds,
    };

    let access_key = EncodingKey::from_secret(access_secret.as_bytes()).map_err(|error| {
        tracing::error!(error = %error, "invalid access token secret");
        AppError::internal()
    })?;
    let access_token = encode(&Header::new(Algorithm::HS256), &access_claims, &access_key)
        .map_err(|error| {
            tracing::error!(error = %error, "failed to encode access token");
            AppError::internal()
        })?;

    let refresh_key = EncodingKey::from_secret(refresh_secret.as_bytes()).map_err(|error| {
        tracing::error!(error = %error, "invalid refresh token secret");
        AppError::internal()
    })?;
    let refresh_token = encode(
        &Header::new(Algorithm::HS256),
        &refresh_claims,
        &refresh_key,
    )
    .map_err(|error| {
        tracing::error!(error = %error, "failed to encode refresh token");
        AppError::internal()
    })?;

    Ok(GeneratedTokens {
        access_token,
        refresh_token,
    })
}

pub fn decode_access_token(token: &str, secret: &str) -> Option<AccessClaims> {
    let key = DecodingKey::from_secret(secret.as_bytes()).ok()?;
    let validation = Validation::new(Algorithm::HS256);
    decode::<AccessClaims>(token, &key, &validation)
        .ok()
        .map(|data| data.claims)
}

pub fn decode_refresh_token(token: &str, secret: &str) -> Option<RefreshClaims> {
    let key = DecodingKey::from_secret(secret.as_bytes()).ok()?;
    let validation = Validation::new(Algorithm::HS256);
    decode::<RefreshClaims>(token, &key, &validation)
        .ok()
        .map(|data| data.claims)
}
