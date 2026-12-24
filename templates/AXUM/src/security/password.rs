//! Password hashing con bcrypt en `spawn_blocking` para no bloquear el runtime.

use crate::error::AppError;

pub const BCRYPT_COST: u32 = 10;

pub async fn hash_password(password: String) -> Result<String, AppError> {
    tokio::task::spawn_blocking(move || bcrypt::hash(password, BCRYPT_COST))
        .await
        .map_err(|error| {
            tracing::error!(error = %error, "bcrypt task failed");
            AppError::internal()
        })?
        .map_err(|error| {
            tracing::error!(error = %error, "bcrypt hash failed");
            AppError::internal()
        })
}

pub async fn verify_password(password: String, hash: String) -> Result<bool, AppError> {
    let result = tokio::task::spawn_blocking(move || bcrypt::verify(password, &hash))
        .await
        .map_err(|error| {
            tracing::error!(error = %error, "bcrypt task failed");
            AppError::internal()
        })?;

    match result {
        Ok(matches) => Ok(matches),
        Err(error) => {
            tracing::warn!(error = %error, "bcrypt verify failed");
            Ok(false)
        }
    }
}
