//! Inicialización de observabilidad: subscriber de `tracing` con filtro `RUST_LOG`
//! y JSON en producción.

use tracing_subscriber::{EnvFilter, fmt, layer::SubscriberExt, util::SubscriberInitExt};

use crate::config::AppEnv;

const DEFAULT_FILTER: &str = "info,sqlx::query=warn,hyper=warn";

pub fn init(app_env: AppEnv) {
    let filter =
        EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new(DEFAULT_FILTER));

    let registry = tracing_subscriber::registry().with(filter);

    if app_env.is_production() {
        registry.with(fmt::layer().json()).init();
    } else {
        registry.with(fmt::layer().compact()).init();
    }
}
