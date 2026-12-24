//! Configuración tipada del backend: lee las variables de entorno, las valida y
//! expone un único struct inmutable. Una variable faltante o mal formada detiene el
//! arranque con un error accionable.

use std::{collections::HashMap, env, fmt};

pub const DEFAULT_PORT: u16 = 3000;
pub const DEFAULT_HOST: &str = "0.0.0.0";
pub const DEFAULT_ACCESS_TOKEN_TTL: &str = "15m";
pub const DEFAULT_REFRESH_TOKEN_TTL: &str = "7d";
pub const DEFAULT_CORS_ORIGIN: &str = "";
pub const MIN_SECRET_LENGTH: usize = 32;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AppEnv {
    Development,
    Test,
    Production,
}

impl AppEnv {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "development" => Some(Self::Development),
            "test" => Some(Self::Test),
            "production" => Some(Self::Production),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Development => "development",
            Self::Test => "test",
            Self::Production => "production",
        }
    }

    pub fn is_production(self) -> bool {
        matches!(self, Self::Production)
    }
}

impl fmt::Display for AppEnv {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SameSite {
    Lax,
    Strict,
    None,
}

impl SameSite {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "lax" => Some(Self::Lax),
            "strict" => Some(Self::Strict),
            "none" => Some(Self::None),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Lax => "Lax",
            Self::Strict => "Strict",
            Self::None => "None",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Config {
    pub app_env: AppEnv,
    pub port: u16,
    pub host: String,
    pub database_url: String,
    pub jwt_secret: String,
    pub jwt_refresh_secret: String,
    pub access_token_ttl_seconds: i64,
    pub refresh_token_ttl_seconds: i64,
    pub cors_origins: Vec<String>,
    pub cookie_samesite: SameSite,
    pub trust_proxy: bool,
    pub run_migrations: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ConfigError {
    problems: Vec<String>,
}

impl ConfigError {
    pub fn new(problems: Vec<String>) -> Self {
        Self { problems }
    }

    pub fn problems(&self) -> &[String] {
        &self.problems
    }
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.problems.join("; "))
    }
}

impl std::error::Error for ConfigError {}

struct Source {
    vars: HashMap<String, String>,
}

impl Source {
    fn new<I>(vars: I) -> Self
    where
        I: IntoIterator<Item = (String, String)>,
    {
        Self {
            vars: vars.into_iter().collect(),
        }
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.vars.get(key).map(String::as_str)
    }

    fn filled(&self, key: &str) -> Option<&str> {
        self.get(key).filter(|value| !value.is_empty())
    }

    fn or_default(&self, key: &str, default: &str) -> String {
        self.filled(key).unwrap_or(default).to_owned()
    }

    fn required(&self, key: &str) -> Result<String, String> {
        self.filled(key)
            .map(ToOwned::to_owned)
            .ok_or_else(|| format!("{key} is required"))
    }

    fn required_secret(&self, key: &str) -> Result<String, String> {
        let value = self.required(key)?;
        if value.chars().count() < MIN_SECRET_LENGTH {
            return Err(format!(
                "{key} must be at least {MIN_SECRET_LENGTH} characters"
            ));
        }
        Ok(value)
    }

    fn number<T>(&self, key: &str, default: T) -> Result<T, String>
    where
        T: std::str::FromStr + Copy,
    {
        match self.filled(key) {
            Some(value) => value
                .parse::<T>()
                .map_err(|_| format!("{key} must be a valid number")),
            None => Ok(default),
        }
    }

    fn boolean(&self, key: &str, default: bool) -> Result<bool, String> {
        match self.filled(key) {
            Some("true") => Ok(true),
            Some("false") => Ok(false),
            Some(other) => Err(format!("{key} must be true or false (received: {other})")),
            None => Ok(default),
        }
    }
}

pub fn parse_duration_seconds(raw: &str) -> Result<i64, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("duration must not be empty".to_owned());
    }

    let (number_part, multiplier) = if let Some(value) = trimmed.strip_suffix('s') {
        (value, 1_i64)
    } else if let Some(value) = trimmed.strip_suffix('m') {
        (value, 60)
    } else if let Some(value) = trimmed.strip_suffix('h') {
        (value, 60 * 60)
    } else if let Some(value) = trimmed.strip_suffix('d') {
        (value, 24 * 60 * 60)
    } else {
        (trimmed, 1)
    };

    let value = number_part
        .parse::<i64>()
        .map_err(|_| format!("invalid duration: {raw}"))?;
    if value <= 0 {
        return Err(format!("duration must be greater than zero: {raw}"));
    }

    value
        .checked_mul(multiplier)
        .ok_or_else(|| format!("duration is too large: {raw}"))
}

impl Config {
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_vars(env::vars())
    }

    pub fn from_vars<I>(vars: I) -> Result<Self, ConfigError>
    where
        I: IntoIterator<Item = (String, String)>,
    {
        let source = Source::new(vars);
        let mut problems = Vec::new();

        let app_env = match source
            .filled("APP_ENV")
            .or_else(|| source.filled("NODE_ENV"))
        {
            None => AppEnv::Development,
            Some(raw) => match AppEnv::parse(raw) {
                Some(value) => value,
                None => {
                    problems.push(format!(
                        "APP_ENV must be development, test or production (received: {raw})"
                    ));
                    AppEnv::Development
                }
            },
        };

        let database_url = source.required("DATABASE_URL").unwrap_or_else(|problem| {
            problems.push(problem);
            String::new()
        });
        let jwt_secret = source
            .required_secret("JWT_SECRET")
            .unwrap_or_else(|problem| {
                problems.push(problem);
                String::new()
            });
        let jwt_refresh_secret =
            source
                .required_secret("JWT_REFRESH_SECRET")
                .unwrap_or_else(|problem| {
                    problems.push(problem);
                    String::new()
                });

        let port = source
            .number("PORT", DEFAULT_PORT)
            .unwrap_or_else(|problem| {
                problems.push(problem);
                DEFAULT_PORT
            });
        let host = source.or_default("HOST", DEFAULT_HOST);

        let access_token_ttl_seconds = match parse_duration_seconds(
            source
                .filled("JWT_EXPIRES_IN")
                .unwrap_or(DEFAULT_ACCESS_TOKEN_TTL),
        ) {
            Ok(value) => value,
            Err(problem) => {
                problems.push(format!("JWT_EXPIRES_IN: {problem}"));
                900
            }
        };
        let refresh_token_ttl_seconds = match parse_duration_seconds(
            source
                .filled("JWT_REFRESH_EXPIRES_IN")
                .unwrap_or(DEFAULT_REFRESH_TOKEN_TTL),
        ) {
            Ok(value) => value,
            Err(problem) => {
                problems.push(format!("JWT_REFRESH_EXPIRES_IN: {problem}"));
                604_800
            }
        };

        let cors_origins = match source.filled("CORS_ORIGIN") {
            None => Vec::new(),
            Some(raw) => raw
                .split(',')
                .map(str::trim)
                .filter(|origin| !origin.is_empty())
                .map(ToOwned::to_owned)
                .collect(),
        };
        if cors_origins.iter().any(|origin| origin == "*") {
            problems.push(
                "CORS_ORIGIN wildcard is not allowed while credentials are enabled; list explicit origins"
                    .to_owned(),
            );
        }

        let cookie_samesite = match source.filled("COOKIE_SAMESITE") {
            None => SameSite::Lax,
            Some(raw) => match SameSite::parse(raw) {
                Some(value) => value,
                None => {
                    problems.push(format!(
                        "COOKIE_SAMESITE must be lax, strict or none (received: {raw})"
                    ));
                    SameSite::Lax
                }
            },
        };

        let trust_proxy = source
            .boolean("TRUST_PROXY", false)
            .unwrap_or_else(|problem| {
                problems.push(problem);
                false
            });
        let run_migrations = source
            .boolean("RUN_MIGRATIONS", true)
            .unwrap_or_else(|problem| {
                problems.push(problem);
                true
            });

        if !problems.is_empty() {
            return Err(ConfigError::new(problems));
        }

        Ok(Self {
            app_env,
            port,
            host,
            database_url,
            jwt_secret,
            jwt_refresh_secret,
            access_token_ttl_seconds,
            refresh_token_ttl_seconds,
            cors_origins,
            cookie_samesite,
            trust_proxy,
            run_migrations,
        })
    }

    pub fn is_production(&self) -> bool {
        self.app_env.is_production()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn base_vars() -> Vec<(String, String)> {
        vec![
            (
                "DATABASE_URL".to_owned(),
                "postgresql://u:p@localhost/db".to_owned(),
            ),
            ("JWT_SECRET".to_owned(), "x".repeat(32)),
            ("JWT_REFRESH_SECRET".to_owned(), "y".repeat(32)),
        ]
    }

    #[test]
    fn requires_database_and_secrets() {
        assert!(Config::from_vars(Vec::<(String, String)>::new()).is_err());

        let config = Config::from_vars(base_vars()).expect("valid config");
        assert_eq!(config.port, 3000);
        assert_eq!(config.access_token_ttl_seconds, 900);
        assert_eq!(config.refresh_token_ttl_seconds, 7 * 24 * 60 * 60);
        assert!(config.cors_origins.is_empty());
        assert_eq!(config.cookie_samesite, SameSite::Lax);
        assert!(!config.trust_proxy);
    }

    #[test]
    fn rejects_wildcard_cors() {
        let mut vars = base_vars();
        vars.push(("CORS_ORIGIN".to_owned(), "*".to_owned()));
        assert!(Config::from_vars(vars).is_err());
    }

    #[test]
    fn parses_origin_list_and_durations() {
        let mut vars = base_vars();
        vars.push((
            "CORS_ORIGIN".to_owned(),
            "http://localhost:5173, http://localhost:3000".to_owned(),
        ));
        vars.push(("JWT_EXPIRES_IN".to_owned(), "5m".to_owned()));
        vars.push(("JWT_REFRESH_EXPIRES_IN".to_owned(), "2d".to_owned()));
        vars.push(("COOKIE_SAMESITE".to_owned(), "none".to_owned()));
        vars.push(("TRUST_PROXY".to_owned(), "true".to_owned()));

        let config = Config::from_vars(vars).expect("valid config");
        assert_eq!(
            config.cors_origins,
            vec!["http://localhost:5173", "http://localhost:3000"]
        );
        assert_eq!(config.access_token_ttl_seconds, 300);
        assert_eq!(config.refresh_token_ttl_seconds, 2 * 24 * 60 * 60);
        assert_eq!(config.cookie_samesite, SameSite::None);
        assert!(config.trust_proxy);
    }
}
