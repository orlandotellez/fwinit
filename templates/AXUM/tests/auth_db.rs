//! Test de integración contra Postgres real: auth, cookies, rotación de sesiones y CRUD admin.
mod common;

use std::path::Path;

use app::{
    app::build_router,
    security::{hash_token, password::hash_password},
    state::AppState,
};
use axum::Router;
use serde_json::json;
use sqlx::{PgPool, postgres::PgPoolOptions};
use uuid::Uuid;

use common::{
    assert_status, post_json, request_empty, request_json, send, test_config_with_database,
};

struct Fixture {
    app: Router,
    pool: PgPool,
    admin_role_id: String,
    staff_role_id: String,
    admin_id: String,
    admin_email: String,
    password: String,
}

async fn setup() -> Option<Fixture> {
    let url = std::env::var("TEST_DATABASE_URL").ok()?;
    let db_name = url
        .split('?')
        .next()
        .unwrap_or(&url)
        .rsplit('/')
        .next()
        .unwrap_or("");
    assert!(
        db_name.contains("test"),
        "Refusing to reset \"{db_name}\": database name must contain \"test\""
    );

    let pool = PgPoolOptions::new()
        .max_connections(10)
        .connect(&url)
        .await
        .expect("connect to test database");

    sqlx::query("DROP SCHEMA IF EXISTS public CASCADE")
        .execute(&pool)
        .await
        .expect("drop schema");
    sqlx::query("CREATE SCHEMA public")
        .execute(&pool)
        .await
        .expect("create schema");

    let migrations = sqlx::migrate::Migrator::new(Path::new("./migrations"))
        .await
        .expect("read migrations");
    migrations.run(&pool).await.expect("run migrations");

    let config = test_config_with_database(&url);
    let app = build_router(AppState::new(pool.clone(), config));

    let admin_role_id = upsert_role(&pool, "admin", "Full access to the system").await;
    let staff_role_id = upsert_role(&pool, "staff", "Staff role").await;
    let password = "password123".to_owned();
    let admin_id = seed_user(
        &pool,
        "Admin",
        "admin@example.com",
        &password,
        &admin_role_id,
    )
    .await;
    seed_user(
        &pool,
        "Staff",
        "staff@example.com",
        &password,
        &staff_role_id,
    )
    .await;

    Some(Fixture {
        app,
        pool,
        admin_role_id,
        staff_role_id,
        admin_id,
        admin_email: "admin@example.com".to_owned(),
        password,
    })
}

async fn upsert_role(pool: &PgPool, name: &str, description: &str) -> String {
    sqlx::query_scalar::<_, String>(
        "INSERT INTO role (id, name, description) VALUES ($1, $2, $3) RETURNING id",
    )
    .bind(Uuid::new_v4().to_string())
    .bind(name)
    .bind(description)
    .fetch_one(pool)
    .await
    .expect("insert role")
}

async fn seed_user(
    pool: &PgPool,
    name: &str,
    email: &str,
    password: &str,
    role_id: &str,
) -> String {
    let id = Uuid::new_v4().to_string();
    let password_hash = hash_password(password.to_owned())
        .await
        .expect("hash password");
    sqlx::query(
        r#"INSERT INTO "user" (id, name, email, password_hash, role_id)
           VALUES ($1, $2, $3, $4, $5)"#,
    )
    .bind(&id)
    .bind(name)
    .bind(email)
    .bind(password_hash)
    .bind(role_id)
    .execute(pool)
    .await
    .expect("insert user");
    id
}

async fn login(app: &Router, email: &str, password: &str) -> common::TestResponse {
    send(
        app.clone(),
        post_json(
            "/auth/login",
            &json!({ "email": email, "password": password }),
        ),
    )
    .await
}

fn cookie_header(name: &str, value: &str) -> String {
    format!("{name}={value}")
}

#[tokio::test]
async fn auth_and_admin_flows_against_postgres() {
    let Some(fixture) = setup().await else {
        eprintln!("skipping Postgres integration test: TEST_DATABASE_URL is not set");
        return;
    };
    let Fixture {
        app,
        pool,
        admin_role_id,
        staff_role_id,
        admin_id,
        admin_email,
        password,
    } = fixture;

    // Login normalizes the email, sets httpOnly cookies and stores only the refresh hash.
    let login_response = login(&app, "  ADMIN@Example.COM ", &password).await;
    assert_status(&login_response, 200);
    assert_eq!(login_response.body["user"]["email"], admin_email);
    assert_eq!(login_response.body["user"]["role"], "admin");
    assert!(login_response.body.get("accessToken").is_none());
    let access_cookie = login_response
        .cookie("access_token")
        .expect("access cookie");
    let refresh_cookie = login_response
        .cookie("refresh_token")
        .expect("refresh cookie");
    assert!(
        login_response
            .cookie_headers()
            .iter()
            .all(|cookie| cookie.contains("HttpOnly") && cookie.contains("SameSite=Lax"))
    );
    assert_ne!(refresh_cookie, hash_token(&refresh_cookie));
    let stored_sessions =
        sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM session WHERE refresh_token = $1")
            .bind(hash_token(&refresh_cookie))
            .fetch_one(&pool)
            .await
            .expect("count session");
    assert_eq!(stored_sessions, 1);

    // /auth/me accepts both cookie and Bearer tokens and uses the DB user.
    let me_cookie = send(
        app.clone(),
        request_empty(
            "GET",
            "/auth/me",
            &[("cookie", &cookie_header("access_token", &access_cookie))],
        ),
    )
    .await;
    assert_status(&me_cookie, 200);
    assert_eq!(me_cookie.body["email"], admin_email);
    let bearer = format!("Bearer {access_cookie}");
    let me_bearer = send(
        app.clone(),
        request_empty("GET", "/auth/me", &[("authorization", &bearer)]),
    )
    .await;
    assert_status(&me_bearer, 200);
    assert_eq!(me_bearer.body["role"], "admin");

    // Refresh rotates the session; the old token cannot be reused.
    let refresh_request = || {
        request_json(
            "POST",
            "/auth/refresh",
            &json!({}),
            &[("cookie", &cookie_header("refresh_token", &refresh_cookie))],
        )
    };
    let refreshed = send(app.clone(), refresh_request()).await;
    assert_status(&refreshed, 200);
    assert!(refreshed.body["accessToken"].is_string());
    let new_refresh = refreshed
        .cookie("refresh_token")
        .expect("new refresh cookie");
    assert_ne!(new_refresh, refresh_cookie);
    let stored_new =
        sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM session WHERE refresh_token = $1")
            .bind(hash_token(&new_refresh))
            .fetch_one(&pool)
            .await
            .expect("count rotated session");
    assert_eq!(stored_new, 1);

    let reused = send(
        app.clone(),
        post_json("/auth/refresh", &json!({ "refresh_token": refresh_cookie })),
    )
    .await;
    assert_status(&reused, 401);
    assert_eq!(reused.body["code"], "UNAUTHORIZED");

    // Concurrent refreshes of the same token: only one wins.
    let second_login = login(&app, &admin_email, &password).await;
    assert_status(&second_login, 200);
    let second_refresh = second_login
        .cookie("refresh_token")
        .expect("refresh cookie");
    let concurrent_request = || {
        request_json(
            "POST",
            "/auth/refresh",
            &json!({}),
            &[("cookie", &cookie_header("refresh_token", &second_refresh))],
        )
    };
    let (first, second) = tokio::join!(
        send(app.clone(), concurrent_request()),
        send(app.clone(), concurrent_request())
    );
    let mut statuses = [first.status, second.status];
    statuses.sort_unstable();
    assert_eq!(statuses, [200, 401]);

    // Deactivated users are rejected by the auth guard even with a valid access token.
    let staff_login = login(&app, "staff@example.com", &password).await;
    assert_status(&staff_login, 200);
    let staff_access = staff_login
        .cookie("access_token")
        .expect("staff access cookie");
    sqlx::query(r#"UPDATE "user" SET is_active = FALSE WHERE email = 'staff@example.com'"#)
        .execute(&pool)
        .await
        .expect("deactivate staff");
    let disabled_me = send(
        app.clone(),
        request_empty(
            "GET",
            "/auth/me",
            &[("cookie", &cookie_header("access_token", &staff_access))],
        ),
    )
    .await;
    assert_status(&disabled_me, 401);

    let admin_cookie = cookie_header(
        "access_token",
        &login_response.cookie("access_token").expect("admin cookie"),
    );

    // Roles CRUD guards and normalization.
    let roles = send(
        app.clone(),
        request_empty("GET", "/roles", &[("cookie", &admin_cookie)]),
    )
    .await;
    assert_status(&roles, 200);
    assert_eq!(roles.body["total"], 2);

    let created_role = send(
        app.clone(),
        request_json(
            "POST",
            "/roles",
            &json!({ "name": "  Cashier " }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&created_role, 201);
    let cashier_role_id = created_role.body["id"]
        .as_str()
        .expect("role id")
        .to_owned();
    assert_eq!(created_role.body["name"], "cashier");

    let duplicate_role = send(
        app.clone(),
        request_json(
            "POST",
            "/roles",
            &json!({ "name": "CASHIER" }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&duplicate_role, 409);

    let rename_admin = send(
        app.clone(),
        request_json(
            "PUT",
            &format!("/roles/{admin_role_id}"),
            &json!({ "name": "superadmin" }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&rename_admin, 409);

    let delete_admin = send(
        app.clone(),
        request_empty(
            "DELETE",
            &format!("/roles/{admin_role_id}"),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&delete_admin, 409);

    // Users CRUD: normalization, conflicts, role validation and last-admin protection.
    let created_user = send(
        app.clone(),
        request_json(
            "POST",
            "/users",
            &json!({
                "name": "Cashier One",
                "email": "  Cashier@Example.COM ",
                "password": "password123",
                "role_id": cashier_role_id
            }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&created_user, 201);
    let cashier_id = created_user.body["id"]
        .as_str()
        .expect("user id")
        .to_owned();
    assert_eq!(created_user.body["email"], "cashier@example.com");

    let duplicate_user = send(
        app.clone(),
        request_json(
            "POST",
            "/users",
            &json!({
                "name": "Duplicated",
                "email": "cashier@example.com",
                "password": "password123",
                "role_id": staff_role_id
            }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&duplicate_user, 409);

    let missing_role = send(
        app.clone(),
        request_json(
            "POST",
            "/users",
            &json!({
                "name": "No Role",
                "email": "norole@example.com",
                "password": "password123",
                "role_id": Uuid::new_v4().to_string()
            }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&missing_role, 409);

    let delete_assigned_role = send(
        app.clone(),
        request_empty(
            "DELETE",
            &format!("/roles/{cashier_role_id}"),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&delete_assigned_role, 409);

    let deactivate_last_admin = send(
        app.clone(),
        request_json(
            "PATCH",
            &format!("/users/{admin_id}/active"),
            &json!({ "is_active": false }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&deactivate_last_admin, 409);

    let demote_last_admin = send(
        app.clone(),
        request_json(
            "PUT",
            &format!("/users/{admin_id}"),
            &json!({ "role_id": staff_role_id }),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&demote_last_admin, 409);

    let delete_self = send(
        app.clone(),
        request_empty(
            "DELETE",
            &format!("/users/{admin_id}"),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&delete_self, 400);

    let delete_cashier = send(
        app.clone(),
        request_empty(
            "DELETE",
            &format!("/users/{cashier_id}"),
            &[("cookie", &admin_cookie)],
        ),
    )
    .await;
    assert_status(&delete_cashier, 200);

    // Logout clears cookies and revokes the refresh session.
    let logout = send(
        app.clone(),
        request_json(
            "POST",
            "/auth/logout",
            &json!({}),
            &[("cookie", &cookie_header("refresh_token", &new_refresh))],
        ),
    )
    .await;
    assert_status(&logout, 200);
    assert!(
        logout
            .cookie_headers()
            .iter()
            .all(|cookie| cookie.contains("Max-Age=0"))
    );
    let sessions_after_logout =
        sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM session WHERE refresh_token = $1")
            .bind(hash_token(&new_refresh))
            .fetch_one(&pool)
            .await
            .expect("count sessions after logout");
    assert_eq!(sessions_after_logout, 0);

    pool.close().await;
}
