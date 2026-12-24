//! Montaje del router: features bajo la raíz, fallback JSON para 404/405, límites
//! de body, compresión, timeouts, CORS y trazas.

use std::time::Duration;

use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Request},
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde::Serialize;
use tower_http::{compression::CompressionLayer, timeout::TimeoutLayer, trace::TraceLayer};

use crate::{config::cors::cors_layer, features, state::AppState};

pub const MAX_BODY_BYTES: usize = 1024 * 1024;
pub const REQUEST_TIMEOUT_SECONDS: u64 = 30;

#[derive(Debug, Serialize)]
struct RouteNotFoundBody {
    code: String,
    message: String,
}

async fn route_not_found(request: Request) -> Response {
    let method = request.method().as_str().to_owned();
    let path = request.uri().path().to_owned();
    (
        StatusCode::NOT_FOUND,
        Json(RouteNotFoundBody {
            code: "NOT_FOUND".to_owned(),
            message: format!("Route {method}:{path} not found"),
        }),
    )
        .into_response()
}

pub fn build_router(state: AppState) -> Router {
    let cors = cors_layer(state.config());
    let router = Router::new()
        .merge(features::health::routes())
        .merge(features::auth::routes(&state))
        .merge(features::roles::routes())
        .merge(features::users::routes())
        .fallback(route_not_found)
        .method_not_allowed_fallback(route_not_found)
        .with_state(state);

    router
        .layer(TraceLayer::new_for_http())
        .layer(TimeoutLayer::with_status_code(
            StatusCode::REQUEST_TIMEOUT,
            Duration::from_secs(REQUEST_TIMEOUT_SECONDS),
        ))
        .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
        .layer(CompressionLayer::new())
        .layer(cors)
}
