//! Router de /roles: listar, obtener, crear, actualizar y borrar roles.
use axum::{Router, routing::get};

use crate::{features::roles::handler, state::AppState};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/roles", get(handler::list).post(handler::create))
        .route(
            "/roles/{id}",
            get(handler::get_by_id)
                .put(handler::update)
                .delete(handler::delete),
        )
}
