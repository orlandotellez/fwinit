//! Utilidades de seguridad: JWT, cookies, passwords, guards y hash de tokens.
pub mod auth_guard;
pub mod cookies;
pub mod jwt;
pub mod password;

use sha2::{Digest, Sha256};

/// Hash SHA-256 del refresh token; el token crudo nunca se persiste.
pub fn hash_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    hex::encode(hasher.finalize())
}
