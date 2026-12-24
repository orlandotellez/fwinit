//! Tests unitarios de seguridad: JWT, cookies, hash/verify de passwords y parseo de cookies.
mod common;

use app::{
    config::SameSite,
    security::{
        cookies::{
            ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, auth_cookies, cleared_auth_cookies,
            parse_cookie_header,
        },
        jwt::{decode_access_token, generate_tokens},
        password::{hash_password, verify_password},
    },
};
use axum::http::{HeaderMap, HeaderValue};

#[test]
fn jwt_round_trips_claims_and_rejects_the_wrong_secret() {
    let config = common::test_config(Vec::new());
    let tokens = generate_tokens(
        "u1",
        "admin@example.com",
        "admin",
        config.access_token_ttl_seconds,
        config.refresh_token_ttl_seconds,
        &config.jwt_secret,
        &config.jwt_refresh_secret,
    )
    .expect("tokens");

    let claims = decode_access_token(&tokens.access_token, &config.jwt_secret).expect("claims");
    assert_eq!(claims.user_id, "u1");
    assert_eq!(claims.email, "admin@example.com");
    assert_eq!(claims.role, "admin");
    assert!(decode_access_token(&tokens.access_token, "wrong-secret").is_none());
}

#[test]
fn cookies_are_httponly_and_respect_same_site_and_production() {
    let dev = common::test_config(Vec::new());
    let dev_cookies = auth_cookies(&dev, "access-token", "refresh-token");
    let access = dev_cookies[0].to_str().expect("cookie");
    assert!(access.starts_with("access_token=access-token;"));
    assert!(access.contains("HttpOnly"));
    assert!(access.contains("SameSite=Lax"));
    assert!(!access.contains("Secure"));

    let prod = common::test_config(vec![("APP_ENV", "production"), ("COOKIE_SAMESITE", "none")]);
    let prod_cookies = auth_cookies(&prod, "a", "r");
    let cookie = prod_cookies[0].to_str().expect("cookie");
    assert!(cookie.contains("Secure"));
    assert!(cookie.contains("SameSite=None"));
}

#[test]
fn cleared_cookies_expire_immediately() {
    let config = common::test_config(Vec::new());
    let cleared = cleared_auth_cookies(&config);
    assert_eq!(cleared.len(), 2);
    let first = cleared[0].to_str().expect("cookie");
    assert!(first.contains("Max-Age=0"));
    assert!(first.contains("Expires=Thu, 01 Jan 1970 00:00:00 GMT"));
}

#[test]
fn parses_cookie_header_into_named_values() {
    let mut headers = HeaderMap::new();
    headers.insert(
        "cookie",
        HeaderValue::from_static("access_token=abc; refresh_token=def"),
    );
    let cookies = parse_cookie_header(&headers);
    assert_eq!(
        cookies.get(ACCESS_TOKEN_COOKIE).map(String::as_str),
        Some("abc")
    );
    assert_eq!(
        cookies.get(REFRESH_TOKEN_COOKIE).map(String::as_str),
        Some("def")
    );
    assert_eq!(SameSite::parse("STRICT"), Some(SameSite::Strict));
}

#[tokio::test]
async fn hashes_and_verifies_passwords() {
    let hash = hash_password("password123".to_owned()).await.expect("hash");
    assert_ne!(hash, "password123");
    assert!(
        verify_password("password123".to_owned(), hash.clone())
            .await
            .expect("verify")
    );
    assert!(
        !verify_password("wrong".to_owned(), hash)
            .await
            .expect("verify")
    );
}
