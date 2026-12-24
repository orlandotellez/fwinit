//! Módulo de usuarios: CRUD administrativo con protección del último admin y
//! normalización de emails.

pub mod dto;
pub mod handler;
pub mod repository;
pub mod routes;
pub mod service;

pub use routes::routes;
