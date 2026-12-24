//! Handlers HTTP de auth: traducen requests a servicios y setean cookies.
use axum::{
    Json,
    body::Bytes,
    extract::State,
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
};
use serde::Serialize;

use crate::{
    error::AppError,
    security::{
        auth_guard::AuthUser,
        cookies::{
            REFRESH_TOKEN_COOKIE, append_cookies, auth_cookies, cleared_auth_cookies,
            parse_cookie_header,
        },
    },
    state::AppState,
    validation::{ValidatedJson, parse_optional_refresh_token, validate_email_normalized},
};

use super::{
    dto::{LoginRequest, LoginResponse, MessageResponse, RefreshResponse, UserSummary},
    service,
};

fn json_with_cookies<T: Serialize>(
    status: StatusCode,
    body: &T,
    cookies: Vec<axum::http::HeaderValue>,
) -> Response {
    let mut response = (status, Json(body)).into_response();
    append_cookies(response.headers_mut(), &cookies);
    response
}

pub async fn login(
    State(state): State<AppState>,
    ValidatedJson(body): ValidatedJson<LoginRequest>,
) -> Result<Response, AppError> {
    let email = validate_email_normalized(&body.email)?;
    if body.password.is_empty() {
        return Err(AppError::validation("Password is required"));
    }

    let outcome = service::login(&state.db, &state.config, &email, &body.password).await?;
    let cookies = auth_cookies(&state.config, &outcome.access_token, &outcome.refresh_token);
    Ok(json_with_cookies(
        StatusCode::OK,
        &LoginResponse { user: outcome.user },
        cookies,
    ))
}

pub async fn refresh(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Response, AppError> {
    let cookies = parse_cookie_header(&headers);
    let body_token = parse_optional_refresh_token(&body)?;
    let token = cookies
        .get(REFRESH_TOKEN_COOKIE)
        .cloned()
        .or(body_token)
        .filter(|value| !value.is_empty())
        .ok_or_else(|| AppError::unauthorized(service::ERROR_REFRESH_REQUIRED))?;

    let tokens = service::refresh(&state.db, &state.config, &token).await?;
    let cookie_headers = auth_cookies(&state.config, &tokens.access_token, &tokens.refresh_token);
    Ok(json_with_cookies(
        StatusCode::OK,
        &RefreshResponse {
            access_token: tokens.access_token,
        },
        cookie_headers,
    ))
}

pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Response, AppError> {
    let cookies = parse_cookie_header(&headers);
    let body_token = parse_optional_refresh_token(&body)?;
    let token = cookies.get(REFRESH_TOKEN_COOKIE).cloned().or(body_token);

    service::logout(&state.db, token.as_deref()).await?;
    let cleared = cleared_auth_cookies(&state.config);
    let mut response = (
        StatusCode::OK,
        Json(MessageResponse {
            message: "Logged out successfully".to_owned(),
        }),
    )
        .into_response();
    append_cookies(response.headers_mut(), &cleared);
    Ok(response)
}

pub async fn me(user: AuthUser) -> Json<UserSummary> {
    Json(UserSummary {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
    })
}
