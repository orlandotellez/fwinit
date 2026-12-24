//! Módulo de roles: CRUD con soft delete y protección del rol `admin`.

pub mod dto;
pub mod handler;
pub mod repository;
pub mod routes;
pub mod service;

pub use routes::routes;
