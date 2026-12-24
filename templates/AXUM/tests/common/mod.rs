//! Helpers compartidos por los tests de integración: configuración de prueba, requests y lectura de respuestas.
#![allow(dead_code)]

use app::{app::build_router, config::Config, state::AppState};
use axum::{Router, body::Body, http::Request};
use serde_json::Value;
use tower::ServiceExt;

pub const TEST_JWT_SECRET: &str = "test-jwt-secret-0123456789abcdef0123456789";
pub const TEST_JWT_REFRESH_SECRET: &str = "test-refresh-secret-0123456789abcdef0123456";

pub fn test_config(extra: Vec<(&str, &str)>) -> Config {
    let mut vars = vec![
        (
            "DATABASE_URL".to_owned(),
            "postgresql://test:test@localhost:5432/test".to_owned(),
        ),
        ("JWT_SECRET".to_owned(), TEST_JWT_SECRET.to_owned()),
        (
            "JWT_REFRESH_SECRET".to_owned(),
            TEST_JWT_REFRESH_SECRET.to_owned(),
        ),
        ("APP_ENV".to_owned(), "test".to_owned()),
    ];
    vars.extend(
        extra
            .into_iter()
            .map(|(key, value)| (key.to_owned(), value.to_owned())),
    );
    Config::from_vars(vars).expect("valid test config")
}

pub fn test_config_with_database(database_url: &str) -> Config {
    Config::from_vars(vec![
        ("DATABASE_URL".to_owned(), database_url.to_owned()),
        ("JWT_SECRET".to_owned(), TEST_JWT_SECRET.to_owned()),
        (
            "JWT_REFRESH_SECRET".to_owned(),
            TEST_JWT_REFRESH_SECRET.to_owned(),
        ),
        ("APP_ENV".to_owned(), "test".to_owned()),
    ])
    .expect("valid test config")
}

pub fn lazy_state(config: Config) -> AppState {
    let pool = sqlx::postgres::PgPoolOptions::new()
        .connect_lazy("postgresql://test:test@localhost:5432/test")
        .expect("lazy pool");
    AppState::new(pool, config)
}

pub fn test_app_with_config(config: Config) -> Router {
    build_router(lazy_state(config))
}

pub fn test_app() -> Router {
    test_app_with_config(test_config(Vec::new()))
}

pub fn get(uri: &str) -> Request<Body> {
    Request::builder()
        .uri(uri)
        .body(Body::empty())
        .expect("request")
}

pub fn get_with(uri: &str, headers: &[(&str, &str)]) -> Request<Body> {
    let mut builder = Request::builder().uri(uri);
    for (name, value) in headers {
        builder = builder.header(*name, *value);
    }
    builder.body(Body::empty()).expect("request")
}

pub fn post_json(uri: &str, body: &Value) -> Request<Body> {
    Request::builder()
        .method("POST")
        .uri(uri)
        .header("content-type", "application/json")
        .body(Body::from(body.to_string()))
        .expect("request")
}

pub fn post_raw_json(uri: &str, body: &str) -> Request<Body> {
    Request::builder()
        .method("POST")
        .uri(uri)
        .header("content-type", "application/json")
        .body(Body::from(body.to_owned()))
        .expect("request")
}

pub fn request_json(
    method: &str,
    uri: &str,
    body: &Value,
    headers: &[(&str, &str)],
) -> Request<Body> {
    let mut builder = Request::builder()
        .method(method)
        .uri(uri)
        .header("content-type", "application/json");
    for (name, value) in headers {
        builder = builder.header(*name, *value);
    }
    builder.body(Body::from(body.to_string())).expect("request")
}

pub fn request_empty(method: &str, uri: &str, headers: &[(&str, &str)]) -> Request<Body> {
    let mut builder = Request::builder().method(method).uri(uri);
    for (name, value) in headers {
        builder = builder.header(*name, *value);
    }
    builder.body(Body::empty()).expect("request")
}

pub struct TestResponse {
    pub status: u16,
    pub body: Value,
    pub raw_body: String,
    pub headers: Vec<(String, String)>,
}

impl TestResponse {
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers
            .iter()
            .find(|(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }

    pub fn cookie(&self, name: &str) -> Option<String> {
        self.headers
            .iter()
            .filter(|(key, _)| key.eq_ignore_ascii_case("set-cookie"))
            .filter_map(|(_, value)| value.strip_prefix(&format!("{name}=")))
            .filter_map(|value| value.split(';').next())
            .map(ToOwned::to_owned)
            .next()
    }

    pub fn cookie_headers(&self) -> Vec<&str> {
        self.headers
            .iter()
            .filter(|(key, _)| key.eq_ignore_ascii_case("set-cookie"))
            .map(|(_, value)| value.as_str())
            .collect()
    }
}

pub async fn send(app: Router, request: Request<Body>) -> TestResponse {
    let response = app.oneshot(request).await.expect("response");
    let status = response.status().as_u16();
    let headers = response
        .headers()
        .iter()
        .filter_map(|(name, value)| {
            value
                .to_str()
                .ok()
                .map(|value| (name.as_str().to_owned(), value.to_owned()))
        })
        .collect();
    let bytes = axum::body::to_bytes(response.into_body(), 1024 * 1024)
        .await
        .expect("body");
    let raw_body = String::from_utf8_lossy(&bytes).to_string();
    let body = serde_json::from_str(&raw_body).unwrap_or(Value::Null);
    TestResponse {
        status,
        body,
        raw_body,
        headers,
    }
}

pub fn assert_status(response: &TestResponse, expected: u16) {
    assert_eq!(
        response.status, expected,
        "unexpected status; body: {}",
        response.raw_body
    );
}

pub fn config_with_cors(origins: &str) -> Config {
    test_config(vec![("CORS_ORIGIN", origins)])
}
