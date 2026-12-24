//! Módulo de configuración: reexporta entorno validado, CORS, logger y apagado ordenado.
pub mod cors;
pub mod env;
pub mod logger;
pub mod shutdown;

pub use env::{AppEnv, Config, ConfigError, SameSite};
