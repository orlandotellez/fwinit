//! Cookies de sesión: `access_token` y `refresh_token`, HttpOnly, SameSite
//! configurable y Secure en producción o con SameSite=None.

use std::collections::HashMap;

use axum::http::{HeaderMap, HeaderValue, header};

use crate::config::{Config, SameSite};

pub const ACCESS_TOKEN_COOKIE: &str = "access_token";
pub const REFRESH_TOKEN_COOKIE: &str = "refresh_token";
pub const EXPIRED_COOKIE_DATE: &str = "Thu, 01 Jan 1970 00:00:00 GMT";
const COOKIE_PATH: &str = "/";

pub type RequestCookies = HashMap<String, String>;

pub fn parse_cookie_header(headers: &HeaderMap) -> RequestCookies {
    let mut cookies = HashMap::new();
    for header_value in headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
    {
        for pair in header_value.split(';') {
            if let Some((name, value)) = pair.split_once('=') {
                let name = name.trim();
                if !name.is_empty() {
                    cookies.insert(name.to_owned(), value.trim().to_owned());
                }
            }
        }
    }
    cookies
}

fn same_site_value(same_site: SameSite) -> &'static str {
    match same_site {
        SameSite::Lax => "Lax",
        SameSite::Strict => "Strict",
        SameSite::None => "None",
    }
}

fn serialize_cookie(name: &str, value: &str, max_age: i64, config: &Config) -> String {
    let secure = config.is_production() || config.cookie_samesite == SameSite::None;
    let same_site = same_site_value(config.cookie_samesite);
    let secure_attribute = if secure { "; Secure" } else { "" };
    format!(
        "{name}={value}; Max-Age={max_age}; Path={COOKIE_PATH}; HttpOnly{secure_attribute}; SameSite={same_site}"
    )
}

pub fn auth_cookies(config: &Config, access_token: &str, refresh_token: &str) -> Vec<HeaderValue> {
    [
        (
            ACCESS_TOKEN_COOKIE,
            access_token,
            config.access_token_ttl_seconds,
        ),
        (
            REFRESH_TOKEN_COOKIE,
            refresh_token,
            config.refresh_token_ttl_seconds,
        ),
    ]
    .into_iter()
    .filter_map(|(name, value, max_age)| {
        HeaderValue::from_str(&serialize_cookie(name, value, max_age, config)).ok()
    })
    .collect()
}

pub fn cleared_auth_cookies(config: &Config) -> Vec<HeaderValue> {
    [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE]
        .into_iter()
        .filter_map(|name| {
            let secure = config.is_production() || config.cookie_samesite == SameSite::None;
            let same_site = same_site_value(config.cookie_samesite);
            let secure_attribute = if secure { "; Secure" } else { "" };
            let value = format!(
                "{name}=; Path={COOKIE_PATH}; Max-Age=0; Expires={EXPIRED_COOKIE_DATE}; HttpOnly{secure_attribute}; SameSite={same_site}"
            );
            HeaderValue::from_str(&value).ok()
        })
        .collect()
}

pub fn append_cookies(headers: &mut HeaderMap, cookies: &[HeaderValue]) {
    for cookie in cookies {
        headers.append(header::SET_COOKIE, cookie.clone());
    }
}
