//! Router de /users: CRUD admin y activación/desactivación.
use axum::{
    Router,
    routing::{get, patch},
};

use crate::{features::users::handler, state::AppState};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/users", get(handler::list).post(handler::create))
        .route(
            "/users/{id}",
            get(handler::get_by_id)
                .put(handler::update)
                .delete(handler::delete),
        )
        .route("/users/{id}/active", patch(handler::toggle_active))
}
