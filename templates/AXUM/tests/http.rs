//! Tests HTTP sin base de datos: health, envelope de errores, CORS, rate limit y validación de UUID.
mod common;

use app::security::jwt::{decode_refresh_token, generate_tokens};
use common::{
    assert_status, config_with_cors, get, get_with, post_json, post_raw_json, send, test_app,
};

#[tokio::test]
async fn health_endpoint_returns_ok() {
    let response = send(test_app(), get("/health")).await;
    assert_status(&response, 200);
    assert_eq!(response.body["status"], "ok");
}

#[tokio::test]
async fn invalid_json_returns_400_envelope() {
    let response = send(test_app(), post_raw_json("/auth/login", "{bad json")).await;
    assert_status(&response, 400);
    assert_eq!(response.body["code"], "BAD_REQUEST");
}

#[tokio::test]
async fn missing_login_fields_return_400_envelope() {
    let response = send(test_app(), post_json("/auth/login", &serde_json::json!({}))).await;
    assert_status(&response, 400);
    assert_eq!(response.body["code"], "BAD_REQUEST");
}

#[tokio::test]
async fn unknown_route_returns_404_envelope() {
    let response = send(test_app(), get("/nope")).await;
    assert_status(&response, 404);
    assert_eq!(response.body["code"], "NOT_FOUND");
}

#[tokio::test]
async fn invalid_uuid_params_return_400_before_the_auth_guard() {
    let roles = send(test_app(), get("/roles/not-a-uuid")).await;
    assert_status(&roles, 400);
    assert_eq!(roles.body["code"], "BAD_REQUEST");

    let users = send(test_app(), get("/users/not-a-uuid")).await;
    assert_status(&users, 400);
    assert_eq!(users.body["code"], "BAD_REQUEST");
}

#[tokio::test]
async fn auth_me_requires_a_token() {
    let response = send(test_app(), get("/auth/me")).await;
    assert_status(&response, 401);
    assert_eq!(response.body["code"], "UNAUTHORIZED");
}

#[tokio::test]
async fn cors_does_not_reflect_arbitrary_origins() {
    let response = send(
        test_app_without_origins(),
        get_with("/health", &[("origin", "http://evil.example")]),
    )
    .await;
    assert_status(&response, 200);
    assert!(response.header("access-control-allow-origin").is_none());
}

fn test_app_without_origins() -> axum::Router {
    test_app()
}

#[tokio::test]
async fn cors_allows_only_configured_origins() {
    let app = common::test_app_with_config(config_with_cors(
        "http://localhost:5173, http://admin.local:3000",
    ));

    let allowed = send(
        app.clone(),
        get_with("/health", &[("origin", "http://admin.local:3000")]),
    )
    .await;
    assert_status(&allowed, 200);
    assert_eq!(
        allowed.header("access-control-allow-origin"),
        Some("http://admin.local:3000")
    );

    let evil = send(
        app,
        get_with("/health", &[("origin", "http://evil.example")]),
    )
    .await;
    assert!(evil.header("access-control-allow-origin").is_none());
}

#[tokio::test]
async fn login_is_limited_to_five_attempts_per_minute() {
    let app = test_app();
    for _ in 0..5 {
        let response = send(
            app.clone(),
            post_json("/auth/login", &serde_json::json!({})),
        )
        .await;
        assert_status(&response, 400);
    }

    let blocked = send(app, post_json("/auth/login", &serde_json::json!({}))).await;
    assert_status(&blocked, 429);
    assert_eq!(blocked.body["code"], "TOO_MANY_REQUESTS");
    assert!(blocked.header("retry-after").is_some());
}

#[test]
fn refresh_tokens_rotate_even_inside_the_same_second() {
    let config = common::test_config(Vec::new());
    let first = generate_tokens(
        "u1",
        "admin@example.com",
        "admin",
        config.access_token_ttl_seconds,
        config.refresh_token_ttl_seconds,
        &config.jwt_secret,
        &config.jwt_refresh_secret,
    )
    .expect("tokens");
    let second = generate_tokens(
        "u1",
        "admin@example.com",
        "admin",
        config.access_token_ttl_seconds,
        config.refresh_token_ttl_seconds,
        &config.jwt_secret,
        &config.jwt_refresh_secret,
    )
    .expect("tokens");

    assert_ne!(first.refresh_token, second.refresh_token);
    let claims =
        decode_refresh_token(&first.refresh_token, &config.jwt_refresh_secret).expect("claims");
    assert_eq!(claims.user_id, "u1");
    assert!(claims.jti.is_some());
}
