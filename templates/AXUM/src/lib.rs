//! Raíz de la librería: expone los módulos del backend y el router para tests y binarios.
pub mod app;
pub mod config;
pub mod error;
pub mod features;
pub mod security;
pub mod state;
pub mod validation;

pub use app::build_router;
pub use config::{AppEnv, Config, ConfigError, SameSite};
pub use state::AppState;
