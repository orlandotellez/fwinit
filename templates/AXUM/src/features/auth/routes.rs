//! Router de /auth: login con rate limit, refresh, logout y me.
use axum::{
    Router, middleware,
    routing::{get, post},
};

use crate::{features::auth::handler, state::AppState};

use super::rate_limit::login_rate_limit;

pub fn routes(state: &AppState) -> Router<AppState> {
    Router::new()
        .route(
            "/auth/login",
            post(handler::login).layer(middleware::from_fn_with_state(
                state.clone(),
                login_rate_limit,
            )),
        )
        .route("/auth/refresh", post(handler::refresh))
        .route("/auth/logout", post(handler::logout))
        .route("/auth/me", get(handler::me))
}
