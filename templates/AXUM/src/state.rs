//! Estado compartido del servidor: pool de Postgres, configuración inmutable y
//! rate limit en memoria para el login.

use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use sqlx::PgPool;

use crate::config::Config;

pub const LOGIN_RATE_LIMIT_PER_MINUTE: u32 = 5;
pub const RATE_LIMIT_WINDOW: Duration = Duration::from_secs(60);
const WINDOW_PRUNE_THRESHOLD: usize = 4096;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<Config>,
    pub login_limiter: LoginRateLimiter,
}

impl AppState {
    pub fn new(db: PgPool, config: Config) -> Self {
        Self {
            db,
            config: Arc::new(config),
            login_limiter: LoginRateLimiter::new(LOGIN_RATE_LIMIT_PER_MINUTE),
        }
    }

    pub fn config(&self) -> &Config {
        &self.config
    }
}

#[derive(Debug)]
struct Window {
    started_at: Instant,
    count: u32,
}

#[derive(Clone)]
pub struct LoginRateLimiter {
    windows: Arc<Mutex<HashMap<String, Window>>>,
    max_per_window: u32,
    window: Duration,
}

impl LoginRateLimiter {
    pub fn new(max_per_window: u32) -> Self {
        Self {
            windows: Arc::new(Mutex::new(HashMap::new())),
            max_per_window,
            window: RATE_LIMIT_WINDOW,
        }
    }

    pub fn max_per_window(&self) -> u32 {
        self.max_per_window
    }

    /// Returns remaining requests, or the time left in the current window when limited.
    pub fn check(&self, key: &str) -> Result<u32, Duration> {
        let now = Instant::now();
        let mut windows = match self.windows.lock() {
            Ok(windows) => windows,
            Err(poisoned) => poisoned.into_inner(),
        };

        if windows.len() > WINDOW_PRUNE_THRESHOLD {
            windows.retain(|_, window| now.duration_since(window.started_at) < self.window);
        }

        let window = windows.entry(key.to_owned()).or_insert_with(|| Window {
            started_at: now,
            count: 0,
        });

        if now.duration_since(window.started_at) >= self.window {
            window.started_at = now;
            window.count = 0;
        }

        window.count += 1;
        if window.count > self.max_per_window {
            let elapsed = now.duration_since(window.started_at);
            return Err(self.window.saturating_sub(elapsed));
        }

        Ok(self.max_per_window - window.count)
    }
}
